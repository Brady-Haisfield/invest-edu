/**
 * Skeleton: turns a compact pose description into joint positions.
 *
 * Poses are authored facing right with the ground at y = 0 and y pointing up.
 * "near" limbs are on the viewer's side, "far" limbs on the other side.
 */
import { Shape, curve, mat, poly } from './ink.js';

const RAD = Math.PI / 180;

export const BONES = { thigh: 44, shin: 42, ankle: 9, torso: 49, upper: 30, fore: 28, shoulder: 22, hip: 6.5 };

/** Neutral fighting stance. Every pose is written as changes from this. */
export const STANCE = {
  p: [-3, 84],            // hips
  hy: 42, cy: 60,         // hip and chest yaw: 0 = side-on, 90 = square to the viewer
  ln: 5, cv: 6,           // spine lean at the hips, extra bend by the neck (degrees, + = forward)
  hd: [0, 0, 0],          // head shift x, y and nod (degrees, + = chin down)
  na: [15, -15], fa: [38, -11],   // hand targets, measured from the base of the neck
  nh: 'fist', fh: 'fist',         // hand shapes
  nha: null, fha: null,           // hand angles (null = follow the forearm)
  ne: 1, fe: 1,                   // elbow direction: 1 = down/back, -1 = up
  nl: [-31, 0, -16], fl: [27, 0, 0], // feet: x, y, angle (- = heel up)
  nk: 1, fk: 1,                   // knee direction
  nflip: false,                   // point the near foot the other way
  tl: 1,                          // trunk length, < 1 when folded toward the viewer
  rot: 0,                         // whole-body turn about the hips (degrees, + = falling back)
  face: 'calm',
  front: [],                      // limbs to draw over the torso/head: 'fa', 'fl'
  prop: null,
  sway: 0,                        // hair and cloth drag, -1..1
};

export const pose = (over, base = STANCE) => ({ ...base, ...over });

/** Blend two poses. Hands shapes, faces and props switch over at the halfway point. */
export function blend(a, b, k) {
  const rel = p => {
    if (!p.naw && !p.faw) return p;
    const { N } = solve(p);
    const q = { ...p };
    if (p.naw) q.na = [p.naw[0] - N[0], p.naw[1] - N[1]];
    if (p.faw) q.fa = [p.faw[0] - N[0], p.faw[1] - N[1]];
    delete q.naw; delete q.faw;
    return q;
  };
  const [p, q] = [rel(a), rel(b)];
  const pick = k < 0.5 ? p : q;
  const out = { ...pick };
  const num = (x, y) => x + (y - x) * k;
  for (const key of ['hy', 'cy', 'ln', 'cv', 'rot', 'sway', 'tl']) out[key] = num(p[key], q[key]);
  for (const key of ['p', 'hd', 'na', 'fa', 'nl', 'fl']) out[key] = p[key].map((v, i) => num(v ?? 0, q[key][i] ?? 0));
  for (const key of ['nha', 'fha']) {
    out[key] = p[key] == null || q[key] == null ? null : num(p[key], q[key]);
  }
  if (p.prop && q.prop && p.prop.type === q.prop.type) {
    out.prop = { ...q.prop };
    for (const f of ['ang', 'len', 'bow']) if (p.prop[f] != null && q.prop[f] != null) out.prop[f] = num(p.prop[f], q.prop[f]);
  }
  return out;
}

/** Two-bone IK. Returns the middle joint and the reachable end point. */
function reach(a, t, l1, l2, sign) {
  let dx = t[0] - a[0], dy = t[1] - a[1];
  let d = Math.hypot(dx, dy) || 1e-3;
  const max = (l1 + l2) * 0.998, min = Math.abs(l1 - l2) + 4;
  const c = Math.max(min, Math.min(max, d));
  dx *= c / d; dy *= c / d; d = c;
  const end = [a[0] + dx, a[1] + dy];
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * sign;
  return [[a[0] + (dx * k + dy * h) / d, a[1] + (dy * k - dx * h) / d], end];
}

/** Resolve a pose into joints. */
export function solve(ps, build = {}) {
  const B = { ...BONES, ...build.bones };
  B.torso *= ps.tl;
  const P = ps.p;

  // spine as a bending rod
  const steps = 16;
  const pts = [[P[0], P[1], ps.ln]];
  for (let i = 1; i <= steps; i++) {
    const ang = ps.ln + ps.cv * (i / steps) * 1.6;
    const [x, y] = pts[i - 1];
    const seg = B.torso / steps;
    pts.push([x + Math.sin(ang * RAD) * seg, y + Math.cos(ang * RAD) * seg, ang]);
  }
  const spine = s => {
    if (s <= 0) {
      const [x, y, a] = pts[0];
      return [x + Math.sin(a * RAD) * s * B.torso, y + Math.cos(a * RAD) * s * B.torso, a];
    }
    const f = Math.min(s, 1) * steps, i = Math.min(steps - 1, Math.floor(f)), k = f - i;
    const [p, q] = [pts[i], pts[i + 1]];
    const extra = Math.max(0, s - 1) * B.torso;
    const a = p[2] + (q[2] - p[2]) * k;
    return [p[0] + (q[0] - p[0]) * k + Math.sin(a * RAD) * extra, p[1] + (q[1] - p[1]) * k + Math.cos(a * RAD) * extra, a];
  };
  /** Point beside the spine: `side` px along the body's own horizontal, `up` px along the spine. */
  const beside = (s, side, up = 0) => {
    const [x, y, a] = spine(s);
    const c = Math.cos(a * RAD), n = Math.sin(a * RAD);
    return [x + side * c + up * n, y - side * n + up * c];
  };

  const N = spine(1);
  const W = B.shoulder * Math.sin(ps.cy * RAD);
  const nudge = (s, t) => { // shoulders follow the hand a little, like real ones
    const [dx, dy] = [t[0] - s[0], t[1] - s[1]];
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.max(0, Math.min(1, (d - 26) / 30));
    return [s[0] + dx / d * 5 * k, s[1] + dy / d * (dy > 0 ? 7 : 3) * k];
  };
  // broader shoulders carry the hands further apart, or the elbows would flip
  const wide = (B.shoulder - BONES.shoulder) * Math.sin(ps.cy * RAD);
  const target = (t, side) => [N[0] + t[0] + side * wide, N[1] + t[1]];
  const na = ps.naw || target(ps.na, -1), fa = ps.faw || target(ps.fa, 1);
  const SN = nudge(beside(0.81, -W, -1), na), SF = nudge(beside(0.81, W, 1), fa);
  const [EN, WN] = reach(SN, na, B.upper, B.fore, ps.ne);
  const [EF, WF] = reach(SF, fa, B.upper, B.fore, ps.fe);

  const HW = B.hip * Math.sin(ps.hy * RAD) + 1.5;
  const HN = [P[0] - HW, P[1]], HF = [P[0] + HW, P[1] + 1];
  const foot = ([x, y, a = 0]) => [x, y + B.ankle + (a < 0 ? Math.sin(-a * RAD) * 14 : Math.sin(a * RAD) * 5)];
  const [KN, AN] = reach(HN, foot(ps.nl), B.thigh, B.shin, -ps.nk);
  const [KF, AF] = reach(HF, foot(ps.fl), B.thigh, B.shin, -ps.fk);

  // the head sits on the neck at the jaw hinge and nods around it
  const headTurn = -(N[2] * 0.4 + ps.hd[2]);
  const neckDir = N[2] * 0.75 + ps.hd[2] * 0.35;
  const up = (build.neck ?? 7) + 6;
  const HC = [
    N[0] + Math.sin(neckDir * RAD) * up + 1 + ps.hd[0] * 0.8,
    N[1] + Math.cos(neckDir * RAD) * up + ps.hd[1] * 0.8];

  const whole = ps.rot ? mat.chain(mat.move(P[0], P[1]), mat.rot(ps.rot), mat.move(-P[0], -P[1])) : null;

  return {
    P, N, HC, headTurn, spine, beside, whole,
    near: { S: SN, E: EN, W: WN, H: HN, K: KN, A: AN, footAng: ps.nl[2] || 0 },
    far: { S: SF, E: EF, W: WF, H: HF, K: KF, A: AF, footAng: ps.fl[2] || 0 },
  };
}

/* ------------------------------------------------------------------- limbs */

const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

function profile(stops, t) {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [t1, w1] = stops[i], [t0, w0] = stops[i - 1];
    if (t <= t1) {
      const k = (t - t0) / (t1 - t0);
      const e = k * k * (3 - 2 * k);
      return w0 + (w1 - w0) * e;
    }
  }
  return stops[stops.length - 1][1];
}

/**
 * A bendable tapered limb along A-B-C. The middle joint always sits at t = 0.5,
 * so clothing and accessories can be placed by position along the limb.
 * @param {Array} outer  half-widths on the elbow/knee side as [t, width]
 * @param {Array} inner  half-widths on the other side
 */
export function limb(A, B, C, outer, inner, defaultSide = 1) {
  const soft = 0.085;
  const raw = t => t < 0.5 ? mix(A, B, t * 2) : mix(B, C, t * 2 - 1);
  const center = t => {
    if (Math.abs(t - 0.5) >= soft) return raw(t);
    const k = (t - 0.5 + soft) / (2 * soft);
    const [p, q] = [raw(0.5 - soft), raw(0.5 + soft)];
    return mix(mix(p, B, k), mix(B, q, k), k);
  };
  const normal = t => {
    const e = 0.02;
    const [p, q] = [center(Math.max(0, t - e)), center(Math.min(1, t + e))];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [-(q[1] - p[1]) / d, (q[0] - p[0]) / d];
  };
  const mid = mix(A, C, 0.5);
  const n = normal(0.5);
  const poke = (B[0] - mid[0]) * n[0] + (B[1] - mid[1]) * n[1];
  const side = Math.abs(poke) > 1.5 ? Math.sign(poke) : defaultSide;

  // the inside of a bent elbow or knee folds into a crease; nothing may cross it
  const unit = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / d, (q[1] - p[1]) / d, d]; };
  const [ua, uc] = [unit(B, A), unit(B, C)];
  const half = Math.acos(Math.max(-1, Math.min(1, ua[0] * uc[0] + ua[1] * uc[1]))) / 2;
  const sum = Math.hypot(ua[0] + uc[0], ua[1] + uc[1]);
  const fold = sum > 0.08 ? [(ua[0] + uc[0]) / sum, (ua[1] + uc[1]) / sum] : [-n[0] * side, -n[1] * side];
  /** Offset square to the straight bone, ignoring the bend. w > 0 is the outer side. */
  const square = (t, w) => {
    const [u, sign] = t < 0.5 ? [ua, 1] : [uc, -1], c = raw(t);
    return [c[0] + u[1] * side * w * sign, c[1] - u[0] * side * w * sign];
  };
  const inside = (t, w) => {
    const along = Math.abs(t - 0.5) * 2 * (t < 0.5 ? ua : uc)[2], h = Math.max(half, 0.3);
    if (along < w / Math.tan(h) + 0.01) return [B[0] + fold[0] * w / Math.sin(h), B[1] + fold[1] * w / Math.sin(h)];
    return square(t, -w);
  };

  /** Point at t, offset `k` times the half-width toward the outer (+) or inner (-) side. */
  const at = (t, k = 0, grow = 0) => {
    if (k < 0 && sum > 0.08) return inside(t, -k * (profile(inner, t) + grow));
    const c = center(t), m = normal(t);
    const w = (k >= 0 ? profile(outer, t) : profile(inner, t)) + grow;
    return [c[0] + m[0] * side * w * k, c[1] + m[1] * side * w * k];
  };
  /** Like `at`, but straight across the limb: for cuffs and hems next to a bent joint. */
  const across = (t, k = 0, grow = 0) => square(t, k * ((k >= 0 ? profile(outer, t) : profile(inner, t)) + grow));
  /** Outline of the stretch t0..t1; `grow` may be a number or a function of t. */
  const shape = (t0, t1, grow = 0, { round0 = true, round1 = true } = {}) => {
    const g = typeof grow === 'function' ? grow : () => grow;
    const n = Math.max(5, Math.round((t1 - t0) * 20));
    const up = [], down = [];
    for (let i = 0; i <= n; i++) {
      const t = t0 + (t1 - t0) * (i / n), p = at(t, 1, g(t)), q = at(t, -1, g(t)), last = down[down.length - 1];
      up.push(p);
      if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) > 0.05) down.push(q);
    }
    const cap = (from, to, dir) => {
      const c = mix(from, to, 0.5), r = Math.hypot(to[0] - from[0], to[1] - from[1]) / 2;
      const a0 = Math.atan2(from[1] - c[1], from[0] - c[0]);
      return [1, 2, 3, 4].map(i => {
        const a = a0 + dir * Math.PI * i / 5;
        return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
      });
    };
    if (!round1) { up[up.length - 1] = across(t1, 1, g(t1)); down.push(across(t1, -1, g(t1))); }
    const spin = side > 0 ? -1 : 1, back = [...down].reverse();
    const tip = round1 ? cap(up[n], back[0], spin) : [], root = round0 ? cap(down[0], up[0], spin) : [];
    if (round0 && round1) return curve([...up, ...tip, ...back, ...root]);
    if (round1) return closed([...up, ...tip, ...back]);
    if (round0) return closed([...back, ...root, ...up]);
    return closed(up, back);
  };
  const angle = t => { const m = normal(t); return Math.atan2(-m[0], m[1]) / RAD; };
  return { at, across, shape, center, angle, side };
}

/** Closed outline made of smooth runs joined by straight cuts. */
function closed(...runs) {
  const cmds = [];
  for (const run of runs) cmds.push(...curve(run, false).cmds.map((c, i) => (i || !cmds.length ? c : ['L', c[1], c[2]])));
  return new Shape([...cmds, ['Z']]);
}

/** Rounded box used for bands, soles and buckles. */
export function band(l, t, half, grow) {
  return poly([l.across(t - half, 1, grow), l.across(t + half, 1, grow), l.across(t + half, -1, grow), l.across(t - half, -1, grow)]);
}

export const localTo = (origin, deg, flipY = 1) => mat.chain(mat.move(...origin), mat.rot(deg), mat.scale(1, flipY));
