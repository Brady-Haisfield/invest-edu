/**
 * Draws a dressed fighter from a pose. What a fighter wears and how they are
 * built comes from a "look" (see looks/); this file only knows bodies.
 *
 * Body space: 1 unit is 1/360 of the screen height, feet on y = 0, y points UP,
 * the fighter faces +x.
 */
import { Shape, blob, brush, ellipse, line, mat, poly, rgba, stroke } from './ink.js';
import { band, limb, localTo, solve } from './rig.js';
import { headSprite } from './heads/index.js';

const RAD = Math.PI / 180;
const OUTLINE = '#170c10';
const OUTER = 1.15;              // width of the line around the whole figure
const LIGHT = [0.5, 0.87];       // toward the light
const DARK = '#230a24', GLOW = '#fff2d2';

/* ------------------------------------------------------------------ easel */

/** Collects the parts of one figure, then inks and paints them back to front. */
export class Easel {
  constructor(whole) { this.ops = []; this.whole = whole; }

  /**
   * @param {Shape} shape
   * @param {{base:string, ink:string}} m  material
   * @param {object} [o]
   * @param {number} [o.width]   paint the shape as a line this thick
   * @param {number} [o.line]    inner contour, 0 for none
   * @param {Shape[]} [o.open]   places where the contour is left out
   * @param {number} [o.shade]   depth of the shadow on the side away from the light
   * @param {number} [o.lit]     depth of the light rim
   * @param {number} [o.dim]     0..1, pushes the part into the background
   * @param {number} [o.cast]    strength of the shadow dropped on what is behind
   * @param {(d:Detail)=>void} [o.detail]  painted inside the shape
   */
  put(shape, m, o = {}) { this.ops.push({ shape, m, o }); }
  sprite(img, at, deg) { this.ops.push({ img, at, deg }); }

  paint(ctx) {
    ctx.save();
    if (this.whole) ctx.transform(...this.whole);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = OUTLINE;
    const rims = new Map();
    for (const { shape, o } of this.ops) {
      if (!shape || o.bare) continue;
      const w = (o.width || 0) + OUTER * 2;
      if (!rims.has(w)) rims.set(w, []);
      rims.get(w).push(shape.cmds);
    }
    for (const [w, cmds] of rims) { ctx.lineWidth = w; ctx.stroke(new Shape([].concat(...cmds)).path); }
    for (const op of this.ops) op.img ? this.#sprite(ctx, op) : this.#part(ctx, op);
    ctx.restore();
  }

  #sprite(ctx, { img, at, deg }) {
    ctx.save();
    ctx.translate(...at);
    ctx.rotate(deg * RAD);
    ctx.scale(1, -1);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.globalCompositeOperation = 'source-atop'; // soft shadow on neck and shoulders
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = DARK;
    ctx.fill(ellipse(1, 4, 15, 9).path);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(img.canvas, img.x, img.y, img.w, img.h);
    ctx.restore();
  }

  #part(ctx, { shape, m, o }) {
    const { width = 0, line: contour = 0.62, open, shade = 2.8, lit = 0.9, dim = 0, cast = 1, detail } = o;
    const path = shape.path;
    if (cast) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = 0.3;
      ctx.translate(-1.2 * cast, -2.4 * cast);
      ctx.fillStyle = ctx.strokeStyle = DARK;
      if (width) { ctx.lineWidth = width; ctx.stroke(path); } else ctx.fill(path);
      ctx.restore();
    }
    if (contour) {
      ctx.save();
      if (open) {
        const [x0, y0, x1, y1] = shape.box;
        ctx.clip(poly([[x0 - 9, y0 - 9], [x1 + 9, y0 - 9], [x1 + 9, y1 + 9], [x0 - 9, y1 + 9]]).plus(...open).path, 'evenodd');
      }
      ctx.strokeStyle = m.ink;
      ctx.lineWidth = width + contour * 2;
      ctx.stroke(path);
      ctx.restore();
    }
    if (width) {
      ctx.strokeStyle = m.base; ctx.lineWidth = width; ctx.stroke(path);
      if (lit) { ctx.save(); ctx.translate(-0.12 * width, 0.22 * width); ctx.globalAlpha = 0.5; ctx.strokeStyle = m.light || GLOW; ctx.lineWidth = width * 0.26; ctx.stroke(path); ctx.restore(); }
      return;
    }
    ctx.fillStyle = m.base;
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    if (detail) { const d = new Detail(ctx, m); detail(d); d.flush(); }
    const [x0, y0, x1, y1] = shape.box;
    const frame = poly([[x0 - 40, y0 - 40], [x1 + 40, y0 - 40], [x1 + 40, y1 + 40], [x0 - 40, y1 + 40]]);
    const rim = (dx, dy, color, alpha) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fill(frame.plus(shape.xf(mat.move(dx, dy))).path, 'evenodd');
    };
    if (shade) { rim(LIGHT[0] * shade, LIGHT[1] * shade, m.shade || DARK, m.shade ? 0.85 : 0.32); rim(LIGHT[0] * shade * 0.45, LIGHT[1] * shade * 0.45, DARK, 0.16); }
    if (lit) rim(-LIGHT[0] * lit, -LIGHT[1] * lit, m.light || GLOW, m.light ? 0.9 : 0.34);
    if (dim) { ctx.globalAlpha = dim; ctx.fillStyle = '#1c0a2c'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); }
    ctx.restore();
  }
}

/**
 * Painting inside a part: folds, ribs, stripes. Runs of similar strokes are
 * gathered and painted in one go, which is several times faster.
 */
export class Detail {
  constructor(ctx, m = {}) {
    this.ctx = ctx;
    this.deep = m.shade || DARK; this.glow = m.light || GLOW; this.ink = m.ink || DARK;
    this.kind = null; // what is being gathered
  }

  #paint(shape, color, alpha, width) {
    const { ctx } = this;
    ctx.globalAlpha = alpha;
    if (width) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(shape.path); } else { ctx.fillStyle = color; ctx.fill(shape.path); }
    ctx.globalAlpha = 1;
  }

  /** Add a stroke to the current run, starting a new one when the style changes. */
  #gather(kind, style, ...cmds) {
    if (this.kind !== kind) { this.flush(); this.kind = kind; this.style = style; this.runs = style.map(() => []); }
    cmds.forEach((c, i) => this.runs[i].push(c));
  }

  flush() {
    if (!this.kind) return;
    this.runs.forEach((run, i) => this.#paint(new Shape([].concat(...run)), ...this.style[i]));
    this.kind = null;
  }

  fill(shape, color, alpha = 1) { this.flush(); this.#paint(shape, color, alpha); }

  line(pts, color, width, alpha = 1) {
    const s = pts instanceof Shape ? pts : stroke(pts);
    this.#gather(`l${color}${width}/${alpha}`, [[color, alpha, width]], s.cmds);
  }

  /** A crease in cloth: dark in the valley, light on the lip below it. */
  fold(pts, w = 1.7, a = 0.34) {
    const k = Math.round(a * 14) / 14, o = { per: 3 };
    this.#gather(`f${k}`, [[this.deep, Math.min(1, k * 2.2)], [this.ink, k], [this.glow, Math.min(1, k * 1.5)]],
      brush(pts, w * 1.25, o).cmds, brush(pts, w * 0.5, o).cmds, brush(pts.map(([x, y]) => [x - 0.2 * w, y - 0.95 * w]), w * 0.7, o).cmds);
  }

  /** One knitted rib. */
  rib(pts, a = 0.24, w = 0.5) {
    const s = stroke(pts);
    this.#gather(`r${a}/${w}`, [[this.ink, a, w], [this.glow, a * 1.1, w * 0.8]], s.cmds, s.xf(mat.move(w * 0.95, 0)).cmds);
  }

  soft(x, y, rx, ry, color, alpha) {
    this.flush();
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y); ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rgba(color, alpha)); g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
}

/* ------------------------------------------------------------------- trunk */

/** Cross-sections: [spine position, half-width, half-depth, forward bulge]. */
const TRUNK = [
  [-0.17, 15.5, 12, 0], [-0.08, 17, 13.2, 0], [0.06, 17, 13.4, 0.5], [0.28, 16.6, 12.8, 0.5],
  [0.52, 20.5, 14.2, 1.5], [0.72, 24, 15.2, 2.5], [0.87, 23.5, 12.6, 1.5], [0.96, 17.5, 10.6, 0.6], [1.02, 11.4, 9, 0], [1.07, 8.6, 7.8, 0],
];

function trunkShape(j, ps, build, from = -0.17, to = 1.06, grow = 0) {
  const g = typeof grow === 'function' ? grow : () => grow;
  const kw = build.trunk ?? 1;
  const half = s => {
    let i = 1;
    while (i < TRUNK.length - 1 && TRUNK[i][0] < s) i++;
    const [p, q] = [TRUNK[i - 1], TRUNK[i]];
    const k = Math.max(0, Math.min(1, (s - p[0]) / (q[0] - p[0])));
    const v = n => p[n] + (q[n] - p[n]) * k;
    const yaw = (ps.hy + (ps.cy - ps.hy) * Math.max(0, Math.min(1, s))) * RAD;
    const chest = s > 0.35 && s < 0.98 ? (build.chest ?? 1) : 1;
    return [Math.hypot(v(1) * Math.sin(yaw), v(2) * Math.cos(yaw)) * kw * chest + g(s), v(3) * Math.cos(yaw)];
  };
  const stops = [from, ...TRUNK.map(t => t[0]).filter(s => s > from + 0.03 && s < to - 0.03), to];
  const right = stops.map(s => { const [e, f] = half(s); return j.beside(s, f + e); });
  const left = stops.map(s => { const [e, f] = half(s); return j.beside(s, f - e); });
  return { shape: blob([...right, ...left.reverse()]), half };
}

/* ------------------------------------------------------------------- limbs */

const ARM = {
  outer: [[0, 7.6], [0.12, 9.6], [0.3, 8.2], [0.5, 7], [0.62, 7.6], [0.8, 6], [1, 4.7]],
  inner: [[0, 7], [0.16, 7.4], [0.3, 8.2], [0.46, 6.2], [0.62, 7], [0.82, 5.4], [1, 4.5]],
};
const LEG = {
  outer: [[0, 11], [0.14, 13], [0.34, 11.2], [0.5, 8.8], [0.6, 7.6], [0.8, 6.2], [1, 5]],
  inner: [[0, 12], [0.14, 12.5], [0.34, 10.2], [0.5, 7.8], [0.64, 9.4], [0.82, 6.6], [1, 5]],
};
const scaled = (stops, k) => stops.map(([t, w]) => [t, w * k]);

/* ------------------------------------------------------------------- hands */

/** Outline points running out along a finger, round its tip and back. */
const digit = (ax, ay, bx, by, w) => {
  const d = Math.hypot(bx - ax, by - ay), u = [(bx - ax) / d, (by - ay) / d], n = [-u[1], u[0]];
  const at = (k, s, e = 0) => [ax + (bx - ax) * k + n[0] * w * s + u[0] * e, ay + (by - ay) * k + n[1] * w * s + u[1] * e];
  return [at(0, -1), at(0.55, -1.02), at(0.95, -0.85), at(1, 0, w * 0.75), at(0.95, 0.85), at(0.55, 1.02), at(0, 1)];
};
const FIST = [[-2.6, -4.6], [1.4, -5.8], [5, -7], [9.6, -7.2], [12.8, -5.8], [13.8, -3.6], [14.1, -0.6], [13.9, 2.4], [12.8, 5.2], [9.4, 6.9], [5, 6.6], [1.4, 5.6], [-2.6, 4.6]];
const THUMB = blob([[1.6, 6], [5.6, 6.2], [9.4, 4.4], [11.8, 1.4], [11.4, -1.2], [9.4, -1.2], [7.2, 1], [3.6, 2]]);
const GAPS = [[[9.2, 3.8], [12, 3.7], [14, 3]], [[9, 0.4], [12, 0.3], [14.2, 0]], [[8.8, -3.2], [12, -3.4], [14, -3.6]]];

/** Hand shapes: wrist at 0,0, fingers toward +x, thumb side +y. */
const HANDS = {
  fist: { shape: blob(FIST), gaps: GAPS, thumb: THUMB },
  grip: { shape: blob(FIST), gaps: GAPS, thumb: THUMB },
  open: { shape: blob([[-2.6, -4.4], [2, -5.6], ...digit(7, -5, 15, -9.6, 1.9), ...digit(9.6, -2.6, 18.6, -4.6, 2.05), ...digit(10.2, 0.8, 19.8, 0.9, 2.1), ...digit(9.4, 3.9, 18, 6.2, 2.05), [6.6, 6.2], ...digit(4.6, 5.4, 10.4, 12.6, 2.2), [1, 5.4], [-2.6, 4.4]]), gaps: [[[3, 1.4], [6, 2.6], [9, 2.4]], [[3.4, -2], [6.6, -1.6], [9, -1.8]]] },
  flat: { shape: blob([[-2.6, -3.8], [6, -4], [15, -3], [18.6, -1.2], [15.4, 1], [9.4, 2.2], [11.6, 4.4], [9.6, 5.6], [4, 4.6], [-2.6, 4]]), gaps: [[[8.4, -0.8], [13, -0.8], [17, -1]]] },
  point: { shape: blob([[-2.6, -4.6], [1.4, -5.8], [5, -7], [9.6, -7.2], [12.6, -5.6], [13.4, -2.6], [13, 0.4], ...digit(9.6, 3.6, 21, 4.4, 2.2), [5, 6.6], [1.4, 5.6], [-2.6, 4.6]]), gaps: [[[8.8, -3.2], [11, -3.4], [13.4, -3.6]], [[9, 0.6], [11, 0.4], [13.4, 0.2]]], thumb: blob([[1.6, 4.6], [5.6, 4.6], [9, 2.4], [10.4, -0.4], [9.2, -1.8], [7, 0], [3.6, 1]]) },
  thumb: { shape: blob([[-2.6, -4.6], [1.4, -5.8], [5, -7], [9.6, -7.2], [12.8, -5.8], [13.8, -3.6], [14.1, -0.6], [13.6, 2.4], [11.6, 4.6], [8.6, 5.6], ...digit(5, 5.8, 5.6, 17, 2.7), [1, 5.8], [-2.6, 4.6]]), gaps: [[[6.4, 2.2], [11, 2.2], [14, 1.6]], [[6.2, -1], [11, -1], [14.2, -1.2]], [[6, -4], [11, -4.2], [13.8, -4.4]]] },
  claw: { shape: blob([[-2.6, -4.4], [2, -5.6], ...digit(7, -4.6, 12.4, -10, 1.9), ...digit(9.2, -2.2, 16.4, -6.4, 2), ...digit(10, 0.9, 18, -2, 2.05), ...digit(9.6, 3.6, 17.4, 2.6, 2), [6.6, 6], ...digit(4.6, 5.2, 11, 10.6, 2.1), [1, 5.4], [-2.6, 4.4]]), gaps: [[[3, 1], [6, 1.8], [9, 1.4]]] },
};

/* ------------------------------------------------------------------ figure */

/**
 * Lay out one figure.
 * @param {object} look
 * @param {object} ps    pose
 * @param {{px?:number, makeCanvas?:Function, headless?:boolean}} [o]
 * @returns {{easel:Easel, anchors:object}}
 */
export function pose3(look, ps, o = {}) {
  const { build, powered } = look;
  const j = solve(ps, build);
  const easel = new Easel(j.whole);
  const put = (shape, m, opts) => {
    const mats = typeof m === 'string' ? look.mats[m] : m;
    if (!mats) throw new Error(`No material "${m}" for ${look.id}`);
    easel.put(shape, mats, opts);
  };
  const limbs = {};
  for (const side of ['near', 'far']) {
    const q = j[side];
    limbs[`${side}Arm`] = limb(q.S, q.E, q.W, scaled(ARM.outer, build.arm ?? 1), scaled(ARM.inner, build.arm ?? 1), 1);
    limbs[`${side}Leg`] = limb(q.H, q.K, q.A, scaled(LEG.outer, build.leg ?? 1), scaled(LEG.inner, build.leg ?? 1), 1);
  }
  const trunk = trunkShape(j, ps, build);
  const half = trunk.half;
  const c = {
    put, easel, j, ps, look, build, band, half, ...limbs, tip: null, mats: look.mats,
    trunkShape: (from, to, grow) => trunkShape(j, ps, build, from, to, grow).shape,
    /** Point on the front of the trunk: spine position, -1..1 across, and up/down. */
    on: (s, k, up = 0) => { const [e, f] = half(s); return j.beside(s, f + e * k, up); },
  };
  /** Curve across the front of the trunk, sagging by `dip`. */
  c.arc = (s, dip = 2.5, grow = 0) => { const [e, f] = half(s); return [-1, -0.6, 0, 0.6, 1].map(k => j.beside(s, f + k * (e + grow), -dip * (1 - k * k))); };
  c.belt = (s0, s1, dip = 2.5, grow = 1) => blob2(c.arc(s1, dip, grow), c.arc(s0, dip, grow));

  const hand = (side, dim) => {
    const kind = side === 'near' ? ps.nh : ps.fh;
    if (kind === 'none') return;
    const L = limbs[`${side}Arm`];
    const deg = (side === 'near' ? ps.nha : ps.fha) ?? L.angle(1);
    const up = Math.cos(deg * RAD) >= -0.15 ? 1 : -1; // keep the thumb on top whichever way the arm points
    const m = mat.chain(localTo(L.center(1), deg, up), mat.scale(build.hand ?? 1));
    const H = HANDS[kind];
    put(H.shape.xf(m), 'skin', {
      dim, shade: 1.7, lit: 0.6, line: 0.6, open: [ellipse(...L.center(0.96), 4)],
      detail: d => {
        for (const g of H.gaps) d.line(g.map(p => mat.apply(m, p)), look.mats.skin.ink, 0.62, 0.85);
        if (kind === 'fist' || kind === 'grip') { d.line([[8.2, 5.8], [7.8, 1], [8, -6]].map(p => mat.apply(m, p)), look.mats.skin.ink, 0.5, 0.35); }
        const [kx, ky] = mat.apply(m, [11, 1]); d.soft(kx, ky, 7, 7, '#e0604c', 0.28);
      },
    });
    if (H.thumb) put(H.thumb.xf(m), 'skin', { dim, shade: 1, lit: 0.5, line: 0.5, cast: 0.4 });
  };
  const arm = side => {
    const dim = side === 'far' ? 0.17 : 0;
    look.arm(c, side, limbs[`${side}Arm`], dim);
    hand(side, dim);
    look.overHand?.(c, side, limbs[`${side}Arm`], dim);
  };
  const leg = side => {
    const q = j[side], flip = side === 'near' && ps.nflip ? -1 : 1;
    look.leg(c, side, limbs[`${side}Leg`], side === 'far' ? 0.2 : 0, mat.chain(localTo(q.A, q.footAng * flip), mat.scale(flip, 1)));
  };
  const steps = {
    back: () => look.back?.(c),
    fa: () => arm('far'), fl: () => leg('far'), nl: () => leg('near'), na: () => arm('near'),
    trunk: () => look.trunk(c),
    head: () => o.makeCanvas && easel.sprite(headSprite(look.id, ps.face, powered, o.px || 4, o.makeCanvas), headBase(j), j.headTurn),
  };
  const order = ['back', 'fa', 'fl', 'nl', 'trunk', 'head', 'na'];
  const front = ps.front || [];
  const prop = ps.prop && look.props?.[ps.prop.type];
  for (const step of [...order.filter(s => !front.includes(s)), ...front]) {
    if (prop && ps.prop.under === step) prop(c, ps.prop);
    steps[step]();
  }
  if (prop && !ps.prop.under) prop(c, ps.prop);
  if (ps.xray) skeleton(easel, j, limbs);

  const world = p => j.whole ? mat.apply(j.whole, p) : [p[0], p[1]];
  return {
    easel,
    anchors: {
      nh: world(limbs.nearArm.at(1)), fh: world(limbs.farArm.at(1)), nf: world(j.near.A), ff: world(j.far.A),
      hd: world(headCentre(j)), ch: world(j.beside(0.7, 0)), hip: world(j.P), tip: c.tip && world(c.tip),
    },
  };
}

const blob2 = (top, bottom) => poly([...top, ...[...bottom].reverse()]);

/** Where the head picture's origin (under the skull, level with the chin) goes. */
function headBase({ HC, headTurn }) {
  const a = headTurn * RAD; // HC is the jaw hinge, 6 units above that origin
  return [HC[0] + Math.sin(a) * 6, HC[1] - Math.cos(a) * 6];
}
function headCentre({ HC, headTurn }) {
  const a = headTurn * RAD;
  return [HC[0] - Math.sin(a) * 16, HC[1] + Math.cos(a) * 16];
}

/** Everything the rules need to know about a pose, without drawing it. */
export function anchorsOf(look, ps) {
  const j = solve(ps, look.build);
  const world = p => j.whole ? mat.apply(j.whole, p) : [p[0], p[1]];
  const out = { nh: world(j.near.W), fh: world(j.far.W), nf: world(j.near.A), ff: world(j.far.A), hd: world(headCentre(j)), ch: world(j.beside(0.7, 0)), hip: world(j.P) };
  if (ps.prop?.type === 'rod') {
    const w = j.near.W, e = j.near.E, d = Math.atan2(w[1] - e[1], w[0] - e[0]), a = ps.prop.ang * RAD, b = ps.prop.bow || 0;
    out.tip = world([w[0] + Math.cos(d) * 7 + Math.cos(a) * ps.prop.len - Math.sin(a) * b, w[1] + Math.sin(d) * 7 + Math.sin(a) * ps.prop.len + Math.cos(a) * b]);
  }
  return out;
}

/* ---------------------------------------------------------------- skeleton */

const BONE = { base: '#f2fdff', ink: '#2c5a80', shade: '#9fd4ee' };
const VOID = { base: '#141f52', ink: '#0a1030' };

/** Cartoon X-ray: a dark figure with the bones lit up. */
function skeleton(easel, j, limbs) {
  easel.ops = easel.ops.filter(op => op.shape && !op.o.width).map(op => ({ ...op, m: VOID, o: { ...op.o, detail: null, shade: 0, lit: 0, cast: 0, dim: 0, line: 0 } }));
  const O = { cast: 0, line: 0.5, shade: 0.8, lit: 0, bare: true };
  const put = (s, o = {}) => easel.put(s, BONE, { ...O, ...o });
  const bone = (a, b, w) => {
    const d = Math.atan2(b[1] - a[1], b[0] - a[0]), at = (k, s) => [a[0] + (b[0] - a[0]) * k - Math.sin(d) * s * w, a[1] + (b[1] - a[1]) * k + Math.cos(d) * s * w];
    put(blob([at(-0.05, 0), at(-0.03, 0.9), at(0.08, 0.95), at(0.2, 0.45), at(0.8, 0.45), at(0.92, 0.95), at(1.03, 0.9), at(1.05, 0), at(1.03, -0.9), at(0.92, -0.95), at(0.8, -0.45), at(0.2, -0.45), at(0.08, -0.95), at(-0.03, -0.9)]));
  };
  const spine = [0.05, 0.3, 0.6, 0.85, 1.12].map(s => j.beside(s, 0));
  for (const side of ['far', 'near']) {
    const q = j[side], L = limbs[`${side}Arm`], a = L.angle(1) * RAD, w = L.center(1);
    bone(q.S, q.E, 3.4); bone(q.E, q.W, 3); bone(q.H, q.K, 4.2); bone(q.K, q.A, 3.7);
    for (const f of [-0.55, -0.2, 0.15, 0.55]) put(line([[w[0] + Math.cos(a) * 3, w[1] + Math.sin(a) * 3], [w[0] + Math.cos(a + f) * 15, w[1] + Math.sin(a + f) * 15]]), { width: 1.7 });
    const f = q.footAng * RAD; put(line([[q.A[0], q.A[1] - 4], [q.A[0] + Math.cos(f) * 15, q.A[1] - 6 + Math.sin(f) * 15]]), { width: 3 });
  }
  put(stroke(spine), { width: 3.8 });
  for (const s of [0.42, 0.53, 0.64, 0.75, 0.86]) {
    const w = s < 0.5 ? 11 : 16;
    put(stroke([j.beside(s - 0.08, -w), j.beside(s + 0.02, -w * 0.72), j.beside(s + 0.03, 0), j.beside(s + 0.02, w * 0.72), j.beside(s - 0.08, w)]), { width: 2.2 });
  }
  put(blob([j.beside(0.12, -14), j.beside(0.05, -5), j.beside(0.05, 5), j.beside(0.12, 14), j.beside(-0.06, 11), j.beside(-0.16, 3), j.beside(-0.16, -3), j.beside(-0.06, -11)]));
  const h = s => s.xf(mat.chain(localTo(headBase(j), j.headTurn), mat.scale(1.12)));
  put(h(blob([[-12, 20], [-11, 31], [-2, 38.5], [8, 36.5], [13.6, 28], [13, 18], [11, 12.6], [1, 11.6], [-8, 14]])), { shade: 2.4 });
  put(h(blob([[-3, 11], [11, 11.4], [10.4, 3.6], [4, 0.8], [-2, 3.6]])), { shade: 1.6 });
  const hole = s => easel.put(h(s), VOID, { cast: 0, line: 0, shade: 0, lit: 0, bare: true });
  hole(ellipse(2.2, 21.4, 4, 4.6)); hole(ellipse(10.6, 21.4, 2.6, 4.2)); hole(poly([[6, 15], [8.6, 15], [7.6, 18.4]]));
  for (const x of [0.4, 3.4, 6.4, 9]) hole(poly([[x - 0.45, 11.4], [x + 0.45, 11.4], [x + 0.45, 6.4], [x - 0.45, 6.4]]));
}

/** @param {CanvasRenderingContext2D} ctx positioned at the fighter's feet, y pointing up */
export function drawFigure(ctx, look, ps, o) {
  const fig = pose3(look, ps, o);
  fig.easel.paint(ctx);
  return fig.anchors;
}
