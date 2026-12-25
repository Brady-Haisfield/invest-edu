/**
 * Skeleton: turns a compact pose description into joint positions.
 *
 * Poses are authored facing right with the ground at y = 0 and y pointing up.
 * "near" limbs are on the viewer's side, "far" limbs on the other side.
 */

const RAD = Math.PI / 180;

/** Small 2D matrix helpers, laid out like canvas transforms: [a, b, c, d, e, f]. */
export const mat = {
  mul: (m, n) => [
    m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]],
  move: (x, y) => [1, 0, 0, 1, x, y],
  rot: deg => [Math.cos(deg * RAD), Math.sin(deg * RAD), -Math.sin(deg * RAD), Math.cos(deg * RAD), 0, 0],
  apply: (m, [x, y]) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]],
  chain: (...ms) => ms.reduce(mat.mul),
};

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
