/**
 * Ink and paint: the small vector drawing kit everything in the game is drawn
 * with. Runs in the browser and, for previews and tests, in Node.
 */

/* ------------------------------------------------------------------ affine */

/** 2x3 matrices [a, b, c, d, e, f], same order as canvas transforms. */
export const mat = {
  mul: (m, n) => [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]],
  move: (x, y) => [1, 0, 0, 1, x, y],
  rot: deg => {
    const a = deg * Math.PI / 180;
    return [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0];
  },
  scale: (x, y = x) => [x, 0, 0, y, 0, 0],
  apply: (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
  chain: (...ms) => ms.reduce(mat.mul),
};

/* ------------------------------------------------------------------ shapes */

/** An immutable outline: a list of M/L/C/Z path commands. */
export class Shape {
  constructor(cmds = []) { this.cmds = cmds; }

  xf(m) {
    return new Shape(this.cmds.map(([op, ...n]) => {
      const out = [op];
      for (let i = 0; i < n.length; i += 2) {
        out.push(m[0] * n[i] + m[2] * n[i + 1] + m[4], m[1] * n[i] + m[3] * n[i + 1] + m[5]);
      }
      return out;
    }));
  }

  /** Join shapes so they fill as one. */
  plus(...others) { return new Shape(this.cmds.concat(...others.map(o => o.cmds))); }

  get path() {
    if (!this._path) {
      const p = this._path = new globalThis.Path2D();
      for (const c of this.cmds) {
        if (c[0] === 'M') p.moveTo(c[1], c[2]);
        else if (c[0] === 'L') p.lineTo(c[1], c[2]);
        else if (c[0] === 'C') p.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
        else p.closePath();
      }
    }
    return this._path;
  }

  /** Loose bounds [x0, y0, x1, y1] (control points included). */
  get box() {
    if (!this._box) {
      const b = [Infinity, Infinity, -Infinity, -Infinity];
      for (const [, ...n] of this.cmds) {
        for (let i = 0; i < n.length; i += 2) {
          b[0] = Math.min(b[0], n[i]); b[2] = Math.max(b[2], n[i]);
          b[1] = Math.min(b[1], n[i + 1]); b[3] = Math.max(b[3], n[i + 1]);
        }
      }
      this._box = b;
    }
    return this._box;
  }
}

export const poly = pts => new Shape([['M', ...pts[0]], ...pts.slice(1).map(p => ['L', ...p]), ['Z']]);
export const line = pts => new Shape([['M', ...pts[0]], ...pts.slice(1).map(p => ['L', ...p])]);

/** Smooth curve through points (Catmull-Rom). */
export function curve(pts, closed = true, k = 1 / 6) {
  const n = pts.length;
  const at = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  const cmds = [['M', ...pts[0]]];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    cmds.push(['C', b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]]);
  }
  if (closed) cmds.push(['Z']);
  return new Shape(cmds);
}
export const blob = pts => curve(pts, true);
export const stroke = pts => curve(pts, false);

const KAPPA = 0.5523;
export function ellipse(cx, cy, rx, ry = rx, rot = 0) {
  const kx = rx * KAPPA, ky = ry * KAPPA;
  return new Shape([
    ['M', rx, 0], ['C', rx, ky, kx, ry, 0, ry], ['C', -kx, ry, -rx, ky, -rx, 0],
    ['C', -rx, -ky, -kx, -ry, 0, -ry], ['C', kx, -ry, rx, -ky, rx, 0], ['Z'],
  ]).xf([Math.cos(rot), Math.sin(rot), -Math.sin(rot), Math.cos(rot), cx, cy]);
}

/** Points along a smooth open curve. */
export function sample(pts, per = 6) {
  const n = pts.length, out = [];
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(n - 1, i + 2)]];
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
    }
  }
  out.push(pts[n - 1]);
  return out;
}

/**
 * A brush stroke: swells to full width at `peak` and tapers toward both ends.
 * @param {number[][]} pts  centre line
 * @param {number} w        full width
 * @param {{from?:number, to?:number, peak?:number, per?:number}} [o] end widths as a share of w
 */
export function brush(pts, w, { from = 0, to = 0, peak = 0.5, per = 6 } = {}) {
  const c = sample(pts, per), n = c.length;
  const left = [], right = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const u = t < peak ? t / peak : (1 - t) / (1 - peak);
    const edge = t < peak ? from : to;
    const h = (edge + (1 - edge) * Math.sin(Math.min(1, u) * Math.PI / 2)) * w / 2;
    const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
    left.push([c[i][0] + nx * h, c[i][1] + ny * h]);
    right.push([c[i][0] - nx * h, c[i][1] - ny * h]);
  }
  return poly([...left, ...right.reverse()]);
}

/* ------------------------------------------------------------------ colour */

const cache = new Map();
export function rgb(hex) {
  if (!cache.has(hex)) cache.set(hex, [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
  return cache.get(hex);
}
export const rgba = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
export const mix = (a, b, k) => {
  const p = rgb(a), q = rgb(b);
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join('');
};

/** Small seeded random generator, so drawings come out the same every time. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* --------------------------------------------------------------------- pen */

/** Painting helpers bound to a canvas context. */
export class Pen {
  constructor(ctx) { this.ctx = ctx; }

  fill(shape, color, alpha = 1) {
    const { ctx } = this;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fill(shape.path);
    ctx.globalAlpha = 1;
  }

  stroke(shape, color, width, alpha = 1) {
    const { ctx } = this;
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.stroke(shape.path);
    ctx.globalAlpha = 1;
  }

  /** Brush stroke through points. */
  brush(pts, w, color, o = {}, alpha = 1) { this.fill(brush(pts, w, o), color, alpha); }

  /** Paint only inside a shape. */
  within(shape, paint) {
    const { ctx } = this;
    ctx.save();
    ctx.clip(shape.path);
    paint();
    ctx.restore();
  }

  /** Airbrush: a soft oval of colour. */
  soft(x, y, rx, ry, color, alpha = 0.5, rot = 0, core = 0) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, core, 0, 0, 1);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(0.5, rgba(color, alpha * 0.5));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
}
