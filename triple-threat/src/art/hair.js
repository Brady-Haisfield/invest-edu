/** Hair painted strand by strand. */
import { brush, mix, sample, seeded } from './ink.js';

/**
 * Grow one lock from its root.
 * @param {number} dir    starting direction in degrees (0 = right, 90 = down)
 * @param {{wave?:number, turns?:number, phase?:number, curl?:number}} [o]
 *   wave = how far it swings (degrees), turns = swings along its length, curl = extra bend at the tip (degrees)
 */
export function grow(x, y, dir, len, { wave = 0, turns = 1, phase = 0, curl = 0 } = {}) {
  const n = 9, pts = [[x, y]];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const a = (dir + wave * Math.sin(phase + t * turns * Math.PI * 2) + curl * t * t) * Math.PI / 180;
    const [px, py] = pts[i - 1];
    pts.push([px + Math.cos(a) * len / n, py + Math.sin(a) * len / n]);
  }
  return pts;
}

/** A path moved sideways, fanning out in the middle and closing at the tip. */
function beside(c, off) {
  return c.map(([x, y], j) => {
    const a = c[Math.max(0, j - 1)], b = c[Math.min(c.length - 1, j + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const k = off * Math.sin(Math.PI * Math.min(1, 0.18 + (j / (c.length - 1)) * 0.78));
    return [x - (b[1] - a[1]) / d * k, y + (b[0] - a[0]) / d * k];
  });
}

/**
 * Tousled locks, each a bundle of fine strands.
 * @param {import('./ink.js').Pen} p
 * @param {{pts:number[][], w:number, lit:number}[]} locks back to front; lit 0..1
 * @param {{ink:string, dark:string, base:string, mid:string, light:string}} C
 * @param {{edge?:number, strands?:number, seed?:number}} [o] edge = outline around the whole bunch
 */
export function paintLocks(p, locks, C, { edge = 8, strands = 6, seed = 9 } = {}) {
  const rnd = seeded(seed);
  const o = { from: 0.12, to: 0, peak: 0.42, per: 3 };
  const shapes = locks.map(l => brush(l.pts, l.w, o));
  if (edge) shapes.forEach(s => p.stroke(s, C.ink, edge * 2));
  locks.forEach((l, i) => {
    const body = l.lit < 0.5 ? mix(C.dark, C.base, l.lit * 2) : mix(C.base, C.mid, l.lit * 2 - 1);
    const c = sample(l.pts, 2);
    p.fill(brush(l.pts.map(([x, y]) => [x + 2, y + 7]), l.w * 1.12, o), C.ink, 0.42);
    p.fill(shapes[i], body);
    for (let k = 0; k < strands; k++) {
      const off = (k + 0.5) / strands - 0.5;
      const a = Math.floor(rnd() * c.length * 0.3), b = c.length - Math.floor(rnd() * c.length * 0.25);
      const s = beside(c, l.w * off * 0.92).slice(a, b);
      if (s.length < 4) continue;
      const bright = l.lit - 0.28 - off * 0.9 + (rnd() - 0.5) * 0.4;
      p.fill(brush(s, l.w * (0.07 + rnd() * 0.09), { per: 2 }), bright > 0.2 ? C.light : bright > -0.05 ? C.mid : C.dark, bright > 0.2 ? 0.4 + bright * 0.4 : 0.75);
    }
  });
}

/**
 * Combed hair: fine strands blended between guide curves that run root to tip.
 * @param {{per?:number, w?:number, seed?:number, shine?:number, band?:number, jitter?:number, glow?:number}} [o]
 *   shine = where along the hair the highlight sits, band = how wide it is
 */
export function comb(p, guides, C, { per = 10, w = 8, seed = 1, shine = 0.5, band = 0.2, jitter = 5, glow = 0.7 } = {}) {
  const rnd = seeded(seed), G = guides.map(g => even(g, 13)), n = (G.length - 1) * per;
  const strand = (i, from, to, width, color, alpha) => {
    const u = Math.max(0, Math.min(n, i + (rnd() - 0.5) * 1.6)) / per, a = Math.min(G.length - 2, Math.floor(u)), f = u - a;
    const k0 = Math.max(0, Math.round(from * 12)), k1 = Math.min(12, Math.round(to * 12));
    if (k1 - k0 < 2) return;
    const jx = (rnd() - 0.5) * jitter, jy = (rnd() - 0.5) * jitter;
    const pts = [];
    for (let k = k0; k <= k1; k++) pts.push([0, 1].map(d => G[a][k][d] + (G[a + 1][k][d] - G[a][k][d]) * f + (d ? jy : jx)));
    p.fill(brush(pts, width * (0.6 + rnd() * 0.8), { per: 2 }), color, alpha);
  };
  for (let i = 0; i <= n; i++) { strand(i, 0, 0.3 + rnd() * 0.25, w, C.dark, 0.85); strand(i, 0.68 + rnd() * 0.15, 1, w, C.dark, 0.7); }
  for (let i = 0; i <= n; i++) strand(i, 0.1 + rnd() * 0.3, 0.6 + rnd() * 0.4, w * 0.8, rnd() < 0.7 ? C.mid : C.base, 0.8);
  for (let i = 0; i <= n; i++) { const c = shine + (rnd() - 0.5) * 0.14, b = band * (0.6 + rnd() * 0.8); strand(i, c - b, c + b, w * 0.55, C.light, glow * (0.5 + rnd() * 0.5)); }
  for (let i = 0; i <= n; i += 2) strand(i, rnd() * 0.4, 0.6 + rnd() * 0.4, w * 0.4, C.ink, 0.6);
}

/** Resample a guide to a fixed number of points. */
function even(pts, n) {
  const c = sample(pts, 8), out = [];
  for (let i = 0; i < n; i++) out.push(c[Math.round(i / (n - 1) * (c.length - 1))]);
  return out;
}
