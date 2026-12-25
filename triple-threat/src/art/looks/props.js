/** Things fighters hold. They are painted as part of the figure so hands wrap around them. */
import { blob, brush, ellipse, line, mat, poly, stroke } from '../ink.js';

export const GEAR = {
  iron: { base: '#343b4b', ink: '#0a0c12', shade: '#1c212d', light: '#6d7a96' },
  steel: { base: '#b4bfd1', ink: '#242a36', shade: '#6f7b91', light: '#f4f8ff' },
  bumper: { base: '#cf322c', ink: '#2c070a', shade: '#861a1a', light: '#ff8a72' },
  rod: { base: '#1f8f9e', ink: '#06191d', shade: '#0f5562', light: '#8fe6ea' },
  wrap: { base: '#e8452f', ink: '#2c0a06', shade: '#96261a', light: '#ffa08a' },
  wire: { base: '#e6d08a', ink: '#3a2a10' },
  nylon: { base: '#f4fbff', ink: '#f4fbff' },
  bobber: { base: '#e8352c', ink: '#1a0c0a', shade: '#9a9fae', light: '#ffffff' },
  cork: { base: '#cda168', ink: '#452a13', shade: '#94683a', light: '#f6e0ba' },
  reel: { base: '#b9c4d6', ink: '#2b313d', shade: '#7a8598', light: '#ffffff' },
  brass: { base: '#d9ab3c', ink: '#3a2a10', shade: '#8f6c24', light: '#fff0a8' },
  scale: { base: '#3f98a6', ink: '#0a222c', shade: '#1f6173', light: '#9fe0d6' },
};

const BARE = { line: 0.4, cast: 0 };

/** Weight plate seen face-on, squashed by `tilt` when it turns. */
export function plate(put, [x, y], r, tilt = 1, spin = 0) {
  put(ellipse(x, y, r * tilt, r), 'bumper', {
    shade: r * 0.2, lit: r * 0.08, line: 0.7,
    detail: d => {
      d.line(ellipse(x, y, r * 0.86 * tilt, r * 0.86), '#2c070a', 0.5, 0.5);
      for (let i = 0; i < 3; i++) { const a = spin + i * 2.094; d.line([[x + Math.cos(a) * r * 0.73 * tilt, y + Math.sin(a) * r * 0.73], [x + Math.cos(a + 0.5) * r * 0.76 * tilt, y + Math.sin(a + 0.5) * r * 0.76]], '#ffffff', r * 0.13, 0.9); }
    },
  });
  put(ellipse(x, y, r * 0.6 * tilt, r * 0.6), 'iron', { shade: r * 0.12, lit: r * 0.06, line: 0.5, cast: 0 });
  put(ellipse(x, y, r * 0.24 * tilt, r * 0.24), 'steel', { shade: r * 0.08, lit: 0.5, line: 0.5, cast: 0 });
  put(ellipse(x, y, r * 0.11 * tilt, r * 0.11), 'iron', { ...BARE, shade: 0, lit: 0 });
}

/** Loaded barbell through a centre point, seen from the front. `stack` = plates per side as [radius, width, material]. */
export function barbell(put, c, half, r, deg = 0, stack = [[1, 6, 'bumper'], [0.86, 5, 'iron'], [0.62, 4, 'bumper']]) {
  const m = mat.chain(mat.move(...c), mat.rot(deg));
  const at = (x, y) => mat.apply(m, [x, y]);
  const wide = stack.reduce((w, s) => w + s[1] + 0.6, 0);
  put(line([at(-half - wide - 2, 0), at(half + wide + 2, 0)]), 'steel', { width: 3.4, line: 0.5 });
  for (const s of [-1, 1]) {
    let x = half;
    const slab = (w, rr, material) => {
      const a = x; x += w + 0.6;
      const b = a + w, e = Math.min(1.4, w * 0.3);
      put(poly([at(s * (a + e), rr), at(s * (b - e), rr), at(s * b, rr - e), at(s * b, e - rr), at(s * (b - e), -rr), at(s * (a + e), -rr), at(s * a, e - rr), at(s * a, rr - e)]), material, {
        shade: 1.6, lit: 0.8, line: 0.6,
        detail: d => { d.line([at(s * (a + w * 0.3), rr), at(s * (a + w * 0.3), -rr)], '#ffffff', w * 0.18, 0.22); },
      });
    };
    for (const [k, w, material] of stack) slab(w, r * k, material);
    slab(3, 3.4, 'steel');
  }
}

/** Barbell carried across the chest in three-quarter view. */
export function ram(put, a, b) {
  const d = [b[0] - a[0], b[1] - a[1]], n = Math.hypot(...d) || 1, u = [d[0] / n, d[1] / n];
  const at = k => [a[0] + u[0] * k, a[1] + u[1] * k];
  const turn = Math.atan2(u[1], u[0]);
  put(line([at(-16), at(n + 28)]), 'steel', { width: 3.6, line: 0.5 });
  const disc = (k, r, w, material) => {
    put(ellipse(...at(k), w, r, turn), 'iron', { shade: 1, line: 0.6 });
    put(ellipse(...at(k + 3), w, r, turn), material, { shade: r * 0.16, lit: 1, line: 0.6, cast: 0 });
    put(ellipse(...at(k + 3.4), w * 0.55, r * 0.56, turn), 'iron', { shade: 1.2, lit: 0.6, line: 0.5, cast: 0 });
  };
  disc(-14, 16, 4.6, 'bumper');
  disc(n + 15, 20, 6.4, 'bumper');
  put(ellipse(...at(n + 21), 2.4, 3.8, turn), 'steel', { shade: 1, line: 0.5, cast: 0 });
}

/**
 * Fishing rod from grip to tip along a bow. Returns the tip position.
 * @param {{len?:number, bow?:number, lure?:boolean}} [o] lure = line reeled in, lure hanging from the tip
 */
export function drawRod(put, grip, deg, { len = 96, bow = 0, lure = false } = {}) {
  const a = deg * Math.PI / 180, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]];
  const p = (along, side) => [grip[0] + d[0] * along + n[0] * side, grip[1] + d[1] * along + n[1] * side];
  const blank = u => p(len * u, bow * u * u), ring = u => p(len * u, bow * u * u - 2.6 + u * 1.2);
  const pts = [0.06, 0.2, 0.4, 0.6, 0.8, 1].map(blank), guides = [0.3, 0.48, 0.66, 0.82, 0.99];
  put(brush(pts, 2.6, { from: 1, to: 0.36, peak: 0.02 }), 'rod', { shade: 0.5, lit: 0.4, line: 0.45, cast: 0 });
  for (const u of guides) {
    put(line([blank(u - 0.012), blank(u + 0.012)]), 'wrap', { width: 2.4 - u * 1.1, line: 0.3, lit: 0, cast: 0 });
    put(ellipse(...ring(u), 1.7 - u * 0.8), 'wire', { width: 0.55, line: 0.3, lit: 0, cast: 0 });
  }
  put(line([p(8, -8), ...guides.map(ring)]), 'nylon', { width: 0.45, line: 0, lit: 0, cast: 0, bare: true });
  if (lure) {
    const [x, y] = blank(1);
    put(line([[x, y], [x - 0.6, y - 13]]), 'nylon', { width: 0.45, line: 0, lit: 0, cast: 0, bare: true });
    put(ellipse(x - 0.8, y - 16.4, 3.4, 3.4), 'bobber', { shade: 0.8, lit: 0.6, line: 0.55, cast: 0, detail: q => { q.fill(poly([[x - 5, y - 16.6], [x + 4, y - 16.6], [x + 4, y - 12], [x - 5, y - 12]]), '#f4f6fa'); q.line([[x - 5, y - 16.6], [x + 4, y - 16.6]], '#1a0c0a', 0.5); } });
  }
  put(stroke([p(-20, 0), p(-8, 0), p(4, 0)]), 'cork', { width: 4.2, line: 0.55, cast: 0 });
  put(stroke([p(4, 0), p(12, 0)]), 'cork', { width: 3.4, line: 0.5, cast: 0 });
  put(line([p(-21.4, 0), p(-20, 0)]), 'iron', { width: 4.4, line: 0.4, cast: 0 });
  put(line([p(12.6, 0), p(14.6, 0)]), 'brass', { width: 3, line: 0.4, cast: 0 });
  put(line([p(6, -1), p(6, -5)]), 'steel', { width: 1.8, line: 0.4, cast: 0 });
  put(ellipse(...p(6, -7), 5.6), 'reel', { shade: 1.4, lit: 0.7, line: 0.6, cast: 0.4, detail: q => { for (const r of [4.2, 3.3, 2.4]) q.line(ellipse(...p(6, -7), r), '#5a6577', 0.35, 0.7); } });
  put(ellipse(...p(6, -7), 1.7), 'wrap', { ...BARE, shade: 0.4, lit: 0.3 });
  put(line([p(6, -7), p(10.5, -10)]), 'steel', { width: 1.3, line: 0.35, cast: 0 });
  put(ellipse(...p(11, -10.4), 1.7), 'cork', { ...BARE, shade: 0.4 });
  return pts[5];
}

/** A fish hanging by its mouth. k = size. */
export function hangingFish(put, [x, y], k = 1) {
  const p = (a, b) => [x + a * k, y + b * k];
  put(blob([p(-1, -36), p(6, -44), p(12, -53), p(5, -51), p(0, -46), p(-5, -51), p(-11, -53), p(-5, -43)]), 'scale', { shade: 1.4, line: 0.6, detail: d => { for (const s of [-7, -3.4, 3.4, 7]) d.line([p(0, -40), p(s, -51)], '#0a222c', 0.4, 0.5); } });
  put(blob([p(-6, -14), p(-14, -21), p(-15, -28), p(-6, -27)]), 'scale', { shade: 1, line: 0.6 });
  put(blob([p(0, 3), p(4.6, -2), p(8.4, -11), p(8.6, -22), p(5, -33), p(0, -40), p(-4.6, -33), p(-8, -22), p(-8.2, -11), p(-4.6, -2)]), 'scale', {
    shade: 1.8, lit: 0.8,
    detail: d => {
      d.fill(blob([p(3, 3), p(9, -10), p(9, -23), p(5, -34), p(1, -39), p(3.6, -24), p(3, -12)]), '#f3efc4');
      d.line([p(-5.6, -9), p(0, -11.6), p(5.6, -9.4)], '#0a222c', 0.6, 0.8);
      for (let r = 0; r < 6; r++) for (let q = 0; q < 3; q++) d.line([p(-6 + q * 3, -15 - r * 3.4), p(-4.6 + q * 3, -16.6 - r * 3.4), p(-3.2 + q * 3, -15 - r * 3.4)], '#0d3a48', 0.4, 0.45);
    },
  });
  put(ellipse(...p(-2.6, -4.6), 2 * k), 'belly', { ...BARE, shade: 0, lit: 0, line: 0.5 });
  put(ellipse(...p(-2.3, -4.6), 1 * k), 'iron', { ...BARE, shade: 0, lit: 0 });
  put(blob([p(-2.4, 2.4), p(0, 4.4), p(2.6, 2.2), p(0, 0.6)]), 'iron', { ...BARE, shade: 0, lit: 0 });
}
