/** Body parts and clothing pieces more than one fighter uses. */
import { blob, ellipse, poly, stroke } from '../ink.js';

/** Neck column, from inside the collar up under the jaw. */
export function drawNeck({ put, j, mats }, k = 1, chain = null) {
  const A = j.beside(0.9, 0), B = j.HC;
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = [(B[0] - A[0]) / len, (B[1] - A[1]) / len];
  // t runs up the neck, s forward; the jaw hides its front edge
  const at = (t, s) => [A[0] + u[0] * t * len + u[1] * (s * k - 2.6), A[1] + u[1] * t * len - u[0] * (s * k - 2.6)];
  put(blob([at(0, -11), at(0.35, -8.8), at(0.7, -8), at(1.2, -7.4), at(1.7, -5), at(1.7, 5), at(1.2, 7.4), at(0.7, 7.2), at(0.35, 8.6), at(0, 11)]), 'skin', {
    shade: 2.4, lit: 0.5, line: 0.5, cast: 0,
    detail: d => {
      d.fill(blob([at(1.2, -9), at(1.2, 9), at(0.86, 8), at(0.66, 1), at(0.8, -9)]), mats.skin.shade, 0.4);
      d.line([at(0.95, -4), at(0.5, 0.5), at(0.12, 3.6)], mats.skin.ink, 0.5, 0.45);
      d.line([at(0.2, 6), at(0.1, 4), at(0.16, 2)], mats.skin.ink, 0.45, 0.4);
      if (chain) { const c = stroke([at(0.62, -9), at(0.34, -5), at(0.2, 1.5), at(0.34, 6), at(0.56, 9)]); d.line(c.xf([1, 0, 0, 1, 0, -0.5]), mats.skin.shade, 1.6, 0.8); d.line(c, chain.ink, 1.5); d.line(c, chain.base, 1); d.line(c, chain.light, 0.4); }
    },
  });
}

/** Points along a crew-neck collar edge. */
export const collarArc = (j, s, w, dip) => [-1, -0.7, 0, 0.7, 1].map(k => j.beside(s, k * w + 0.4, -dip * (1 - k * k)));

/** Ribbed crew-neck collar. */
export function drawCollar({ put, j }, m, { w = 9.4, s = 1.035, deep = 0.066, dip = 5 } = {}) {
  const top = collarArc(j, s, w, dip), low = collarArc(j, s - deep, w + 2.6, dip + 1.6);
  put(blob([...top, ...low.reverse()]), m, {
    shade: 0.9, lit: 0.5, line: 0.55, cast: 0.7,
    detail: d => { for (let i = 0; i <= 14; i++) { const k = -1 + i / 7; d.rib([j.beside(s + 0.02, k * w + 0.4, -dip * (1 - k * k)), j.beside(s - deep - 0.02, k * (w + 2.8) + 0.4, -(dip + 1.6) * (1 - k * k))], 0.3, 0.45); } },
  });
}

/** Vertical ribs of a knit, following the trunk from hem to shoulder. */
export function trunkRibs(c, d, n, { from = -0.12, to = 1, a = 0.2, w = 0.5 } = {}) {
  for (let i = 0; i < n; i++) {
    const k = -0.94 + 1.88 * i / (n - 1);
    d.rib([0, 0.25, 0.5, 0.75, 1].map(u => { const s = from + (to - from) * u; return c.on(s, k * (s > 0.88 ? 0.82 : 1)); }), a, w);
  }
}

/** Ribs running along a sleeve. */
export function sleeveRibs(L, d, n, from, to, a = 0.2, w = 0.5) {
  for (let i = 0; i < n; i++) {
    const k = -0.86 + 1.72 * i / (n - 1);
    d.rib([0, 0.33, 0.66, 1].map(u => L.at(from + (to - from) * u, k)), a, w);
  }
}

/** Short ribs across a cuff that runs from t0 to t1. */
export function cuffRibs(L, d, t0, t1, grow = 2, a = 0.34) {
  for (let i = 0; i <= 8; i++) { const k = -1 + i / 4; d.rib([L.across(t0, k, grow), L.across(t1, k, grow)], a, 0.45); }
}

/** Creases every knit gets at the waist and under the arms. */
export function trunkFolds(c, d, a = 0.3) {
  const { on, ps } = c, bend = Math.max(0, Math.min(1, (Math.abs(ps.ln) + Math.abs(ps.cv)) / 60));
  d.fold([on(0.66, -0.94), on(0.58, -0.62), on(0.55, -0.3)], 1.9, a);
  d.fold([on(0.67, 0.96), on(0.58, 0.72), on(0.56, 0.4)], 1.9, a);
  d.fold([on(0.34, 0.98), on(0.28, 0.5), on(0.31, 0.05)], 1.8 + bend * 1.4, a);
  d.fold([on(0.24, -0.98), on(0.19, -0.45), on(0.22, 0)], 1.7 + bend * 1.2, a);
  // shadow under the chest gives the body some depth
  const [x, y] = on(0.44, 0.1);
  d.soft(x, y, 17, 8, '#230a24', 0.2);
  const [a0, b0] = on(0.76, 0.35);
  d.soft(a0, b0, 13, 11, '#fff2d2', 0.22);
}

/** Bare leg from the thigh down to the ankle. */
export function bareLeg({ put, mats }, L, dim) {
  const { ink, shade, light } = mats.skin;
  put(L.shape(0.1, 1, 0), 'skin', {
    dim, shade: 3, lit: 0.9,
    detail: d => {
      const [kx, ky] = L.at(0.49, 0.45); d.soft(kx, ky, 6, 6.4, light, 0.7);
      d.fill(blob([L.at(0.53, 0.9), L.at(0.545, 0.1), L.at(0.56, -0.5), L.at(0.6, 0.1), L.at(0.58, 0.8)]), shade, 0.55);
      d.line([L.at(0.45, 0.95), L.at(0.475, 0.2), L.at(0.51, 0), L.at(0.54, 0.35), L.at(0.545, 0.9)], ink, 0.55, 0.55);
      d.line([L.at(0.57, -0.25), L.at(0.68, -0.32), L.at(0.79, -0.05)], ink, 0.55, 0.5);
      d.fill(blob([L.at(0.6, -0.95), L.at(0.62, -0.35), L.at(0.72, -0.42), L.at(0.8, -0.2), L.at(0.86, -0.6), L.at(0.78, -1)]), shade, 0.5);
      const [sx, sy] = L.at(0.68, 0.45); d.soft(sx, sy, 3, 11, light, 0.5);
      d.line([L.at(0.9, 0.2), L.at(0.96, -0.1)], ink, 0.45, 0.4);
    },
  });
}

/** Bare arm; from = 0 for the whole arm, 0.5 for the forearm only. */
export function bareArm({ put, mats }, L, dim, from = 0) {
  const { ink, shade, light } = mats.skin, whole = from === 0;
  put(L.shape(from, 1, 0, { round0: whole }), 'skin', {
    dim, shade: 2.6, lit: 0.9, open: whole ? [ellipse(...L.at(0.01), 7.5, 6.4)] : undefined,
    detail: d => {
      if (whole) {
        const [x, y] = L.at(0.1, 0.25); d.soft(x, y, 7, 7, light, 0.6);
        d.fill(blob([L.at(0.18, 1), L.at(0.21, 0.2), L.at(0.23, -0.5), L.at(0.27, 0.1), L.at(0.25, 1)]), shade, 0.55);
        d.line([L.at(0.17, 0.95), L.at(0.215, 0.3), L.at(0.2, -0.4)], ink, 0.6, 0.6);
        d.line([L.at(0.24, 0.3), L.at(0.33, 0.12), L.at(0.44, 0.25)], ink, 0.5, 0.5);
        const [bx, by] = L.at(0.32, -0.45); d.soft(bx, by, 4.6, 6.5, light, 0.55);
      }
      d.fill(blob([L.at(0.53, 0.95), L.at(0.6, 0.35), L.at(0.76, 0.3), L.at(0.9, 0.5), L.at(0.92, 1), L.at(0.7, 1)]), shade, 0.45);
      d.line([L.at(0.545, -0.05), L.at(0.64, -0.3), L.at(0.76, -0.25), L.at(0.86, -0.02)], ink, 0.5, 0.5);
      d.line([L.at(0.47, 0.5), L.at(0.5, 0.15), L.at(0.525, 0.45)], ink, 0.45, 0.45);
      const [fx, fy] = L.at(0.66, -0.35); d.soft(fx, fy, 4, 6, light, 0.45);
    },
  });
}

/** Long trouser leg with knee and ankle creases and a side seam. */
export function trouser({ put, j, mats }, L, m, dim, { to = 0.96, grow = 1.6, seam = true } = {}) {
  put(L.shape(0, to, t => grow + (t > 0.8 ? (t - 0.8) * 8 : 0), { round1: false }), m, {
    dim, shade: 3.4, lit: 0.9, open: [ellipse(...j.P, 15, 11)],
    detail: d => {
      d.fold([L.at(0.44, 1), L.at(0.485, 0.2), L.at(0.47, -0.9)], 1.7, 0.36);
      d.fold([L.at(0.55, 0.95), L.at(0.56, 0), L.at(0.535, -0.95)], 1.8, 0.36);
      d.fold([L.at(0.5, -1), L.at(0.515, -0.4), L.at(0.5, 0.1)], 1.6, 0.34);
      d.fold([L.at(0.07, 0.95), L.at(0.17, 0.4), L.at(0.24, -0.2)], 2, 0.3);
      d.fold([L.at(0.13, -0.95), L.at(0.2, -0.5), L.at(0.24, 0)], 1.7, 0.28);
      d.fold([L.at(0.84, 1), L.at(0.875, 0.1), L.at(0.86, -0.9)], 1.7, 0.34);
      d.fold([L.at(0.9, -1), L.at(0.92, -0.2), L.at(0.91, 0.6)], 1.5, 0.32);
      if (seam) d.line([0.05, 0.25, 0.5, 0.75, 0.97].map(t => L.at(t, -0.18)), mats[m].ink, 0.45, 0.55);
      const [x, y] = L.at(0.48, 0.5); d.soft(x, y, 6, 7, mats[m].light, 0.4);
    },
  });
}

/* -------------------------------------------------------------------- feet
 * Foot space: ankle at 0,0, ground at y = -9, toe toward +x. */

const UPPER = blob([[-7.4, -6.4], [-8.4, -2], [-7.6, 2.6], [-5.2, 5], [-1, 5.6], [2.6, 5.8], [6, 3.4], [9.6, 0.4], [14, -1.2], [18.6, -2.4], [21, -4.6], [20.8, -7]]);
const OUTSOLE = blob([[-8.8, -6.8], [-4, -6], [3, -6.2], [10, -5.6], [16, -5.4], [21.4, -5.4], [22.4, -7], [21.2, -9], [14, -9.2], [4, -9], [-4, -9.2], [-8.6, -8.8]]);

/** Trainer. m = foot matrix. */
export function sneaker({ put, mats }, m, dim, { upper = 'shoe', sole = 'sole', lace = '#ffffff', stripe = '#ffffff', toe = null } = {}) {
  put(UPPER.xf(m), upper, {
    dim, shade: 1.8, lit: 0.7,
    detail: d => {
      if (toe) d.fill(blob([[13.4, 1], [14.6, -3], [14, -8], [24, -8], [24, 1]]).xf(m), toe);
      d.line(stroke([[13.4, -0.6], [14.4, -3.4], [13.8, -7]]).xf(m), mats[upper].ink, 0.45, 0.7);
      d.fill(poly([[-3.8, -6.6], [-1.4, -6.6], [4, 0.4], [2, 1.2]]).xf(m), stripe);
      d.fill(poly([[0.2, -6.6], [2.2, -6.6], [6.6, -1.2], [5, -0.4]]).xf(m), stripe);
      d.line(stroke([[-8, 1.6], [-5, 1], [-4.4, -2], [-5, -6.6]]).xf(m), mats[upper].ink, 0.45, 0.6);
      for (const [x, y] of [[3.6, 4.4], [6.2, 2.6], [8.8, 0.8], [11.2, -0.4]]) d.line(stroke([[x - 2.2, y - 2], [x + 0.6, y + 0.2]]).xf(m), lace, 0.95);
    },
  });
  put(OUTSOLE.xf(m), sole, { dim, shade: 1, lit: 0.4, line: 0.5, cast: 0, detail: d => d.line(stroke([[-9, -7.6], [6, -7.4], [22, -7.2]]).xf(m), mats[sole].ink, 0.35, 0.5) });
}

export { UPPER, OUTSOLE };
