/** Brady, the god: waffle-knit and jeans on earth, robe and gold above it. */
import { blob, ellipse, line, poly, stroke } from '../ink.js';
import { GEAR } from './props.js';
import { OUTSOLE, UPPER, bareArm, bareLeg, cuffRibs, drawCollar, drawNeck, sleeveRibs, sneaker, trouser, trunkFolds, trunkRibs } from './common.js';

const mats = {
  ...GEAR,
  skin: { base: '#f0b99a', ink: '#4d211b', shade: '#cf8a70', light: '#ffdcc4' },
  knit: { base: '#7a674a', ink: '#1c140c', shade: '#4a3c29', light: '#a89573' },
  rib: { base: '#6d5b41', ink: '#1c140c', shade: '#413423', light: '#968362' },
  jean: { base: '#2b3a58', ink: '#080b14', shade: '#151e33', light: '#5a70a0' },
  shoe: { base: '#eff1f5', ink: '#3a3e4c', shade: '#adb4c3', light: '#ffffff' },
  sole: { base: '#dfe3ea', ink: '#3b3e4a', shade: '#9aa1b1', light: '#ffffff' },
  silver: { base: '#d3dbe8', ink: '#4a5364', shade: '#8f9aad', light: '#ffffff' },
  gold: { base: '#f0b92e', ink: '#5b3708', shade: '#b57914', light: '#fff2b0' },
  robe: { base: '#f4f1fa', ink: '#4c4668', shade: '#b4acd0', light: '#ffffff' },
  sash: { base: '#8a3fc4', ink: '#2a0f48', shade: '#5a2389', light: '#c98bf2' },
};

/** Waffle-knit texture: ribs one way, faint rows the other. */
function waffle(c, d) {
  trunkRibs(c, d, 15, { a: 0.18, w: 0.45 });
  for (let s = -0.08; s < 0.98; s += 0.052) d.line(c.arc(s, 2), '#1c140c', 0.35, 0.3);
}

const look = {
  id: 'brady', mats,
  build: { arm: 0.92, leg: 0.96, trunk: 0.95, hand: 0.97, neck: 7, bones: { shoulder: 21 } },

  arm({ put, band }, side, L, dim) {
    put(L.shape(0, 0.965, t => 1.5 + (t > 0.86 ? 0.8 : 0)), 'knit', {
      dim, shade: 2.6, lit: 0.9, open: [ellipse(...L.at(0.02), 8.4, 7)],
      detail: d => {
        sleeveRibs(L, d, 7, 0.02, 0.9, 0.2, 0.45);
        for (let t = 0.05; t < 0.88; t += 0.045) d.line([L.at(t, 1, 1), L.at(t + 0.008, 0), L.at(t, -1, 1)], '#1c140c', 0.35, 0.28);
        d.fold([L.at(0.41, 1, 1), L.at(0.455, 0.2), L.at(0.44, -0.9)], 1.7, 0.4); d.fold([L.at(0.55, 0.9), L.at(0.555, 0), L.at(0.53, -1, 1)], 1.7, 0.4);
        d.fold([L.at(0.12, -1, 1), L.at(0.18, -0.3), L.at(0.16, 0.3)], 1.5, 0.3); d.fold([L.at(0.78, 1, 1), L.at(0.8, 0.1), L.at(0.79, -0.7)], 1.5, 0.34); d.fold([L.at(0.85, -1, 1), L.at(0.86, 0), L.at(0.85, 0.7)], 1.4, 0.34);
        cuffRibs(L, d, 0.895, 0.97, 1.6, 0.42);
        d.line([L.at(0.895, 1, 2), L.at(0.9, 0), L.at(0.895, -1, 2)], '#1c140c', 0.5, 0.7);
      },
    });
    if (side === 'near') put(band(L, 0.985, 0.013, 1.3), 'silver', { shade: 0.6, lit: 0.4, line: 0.4, cast: 0, detail: d => { for (let k = -0.8; k <= 0.8; k += 0.32) d.line([L.at(0.97, k), L.at(1, k)], '#4a5364', 0.35, 0.7); } });
  },

  leg(c, side, L, dim, m) {
    sneaker(c, m, dim, { stripe: '#7a674a', lace: '#c9cfdb' });
    trouser(c, L, 'jean', dim, { to: 0.965, grow: 1.4 });
    const hem = t => [L.across(t, 1, 3.4), L.across(t + 0.006, 0), L.across(t, -1, 3.4)];
    c.put(poly([...hem(0.93), ...hem(0.97).reverse()]), 'jean', { dim, shade: 1, lit: 0.5, line: 0.45, cast: 0, detail: d => d.line(hem(0.94), '#d9a45a', 0.4, 0.8) });
  },

  trunk(c) {
    const { put, j, on } = c;
    put(c.trunkShape(-0.2, 0.08, 0), 'jean', {
      line: 0, shade: 0, lit: 0, cast: 0,
      detail: d => { d.line([on(-0.1, 0.32), on(-0.24, 0.26)], '#d9a45a', 0.4, 0.8); d.line([on(-0.06, 0.5), on(-0.12, 0.72), on(-0.14, 0.98)], '#080b14', 0.5, 0.7); },
    });
    drawNeck(c, 0.98, mats.silver);
    put(c.trunkShape(-0.08, 1.03, 1.1), 'knit', { shade: 4, lit: 1, detail: d => { waffle(c, d); trunkFolds(c, d, 0.34); } });
    put(c.belt(-0.17, -0.05, 2.5, 1.5), 'rib', { shade: 1.3, line: 0.55, detail: d => { for (let i = 0; i <= 18; i++) { const k = -1 + i / 9; d.rib([on(-0.04, k), on(-0.18, k)], 0.34, 0.45); } } });
    drawCollar(c, 'rib', { w: 9 });
  },
};

/** God Mode: white robe over one shoulder, gold cuffs, violet cape. */
look.power = {
  ...look,
  powered: true,
  mats: { ...mats, skin: { base: '#f7c79f', ink: '#5a2a18', shade: '#d99a66', light: '#fff0cc' } },
  back({ put, j, ps }) {
    const s = 10 + (ps.sway || 0) * 14, [x, y] = j.beside(0.92, -9);
    const cape = blob([[x + 13, y + 4], [x - 6, y + 4], [x - 14 - s * 0.6, y - 28], [x - 20 - s, y - 64], [x - 15 - s * 1.1, y - 84], [x - 8 - s * 0.8, y - 79], [x - 3 - s * 0.6, y - 86], [x + 4 - s * 0.3, y - 74], [x + 9, y - 62], [x + 14, y - 28]]);
    put(cape, 'sash', {
      shade: 4, lit: 1,
      detail: d => {
        d.fold([[x - 1, y], [x - 9 - s * 0.4, y - 36], [x - 12 - s * 0.9, y - 80]], 3.4, 0.5); d.fold([[x + 5, y - 2], [x - 1 - s * 0.2, y - 40], [x - 4 - s * 0.6, y - 80]], 3.4, 0.5); d.fold([[x + 9, y - 6], [x + 5, y - 42], [x + 4 - s * 0.3, y - 72]], 2.8, 0.45);
      },
    });
    put(stroke([[x - 20 - s, y - 64], [x - 15 - s * 1.1, y - 82.6], [x - 8 - s * 0.8, y - 77.6], [x - 3 - s * 0.6, y - 84.6], [x + 4 - s * 0.3, y - 72.6], [x + 8.6, y - 61]]), 'gold', { width: 2, line: 0.45, cast: 0.3 });
  },
  arm(c, side, L, dim) {
    const { put, band } = c;
    bareArm(c, L, dim, 0);
    put(band(L, 0.87, 0.075, 1.4), 'gold', { shade: 1.6, lit: 0.8, line: 0.6, dim, detail: d => { for (const t of [0.81, 0.93]) d.line([L.at(t, 1, 2), L.at(t, -1, 2)], '#5b3708', 0.45, 0.8); d.fill(ellipse(...L.at(0.87, 0.1), 1.7), '#8a3fc4'); } });
    if (side === 'near') put(band(L, 0.25, 0.028, 1), 'gold', { shade: 1.2, lit: 0.6, line: 0.5 });
    else put(L.shape(0, 0.22, 2.8, { round1: false }), 'robe', { dim, shade: 2.4, open: [ellipse(...L.at(0), 9, 7)], detail: d => { d.fold([L.at(0.02, 0.6), L.at(0.12, 0.2), L.at(0.22, 0.3)], 1.8, 0.24); d.fold([L.at(0.02, -0.4), L.at(0.12, -0.5), L.at(0.22, -0.3)], 1.8, 0.24); d.line([L.across(0.203, 1, 4), L.across(0.203, -1, 4)], '#f0b92e', 2.2); } });
  },
  leg(c, side, L, dim, m) {
    const { put, band } = c;
    bareLeg(c, L, dim);
    put(UPPER.xf(m), 'skin', { dim, shade: 1.6, lit: 0.6, open: [ellipse(...L.at(0.98), 5, 4)], detail: d => { for (const x of [13.6, 15.6, 17.6]) d.line(stroke([[x, -2.6], [x + 1.4, -5.6]]).xf(m), '#5a2a18', 0.45, 0.7); } });
    put(OUTSOLE.xf(m), 'gold', { dim, shade: 0.9, line: 0.5, cast: 0 });
    for (const pts of [[[-7, 0.6], [0, -2.6], [7, -6.4]], [[0.4, 5], [6, -1], [11.6, -6.4]], [[10.6, -0.6], [13, -3.4], [13.4, -6.6]]]) put(stroke(pts).xf(m), 'gold', { width: 1.9, line: 0.4, cast: 0.3 });
    for (const t of [0.72, 0.83]) put(band(L, t, 0.015, 0.9), 'gold', { shade: 0.6, line: 0.45, cast: 0.4, dim });
    put(line([L.at(0.72, 0.5), L.at(0.83, -0.5), L.at(0.94, 0.4)]), 'gold', { width: 1.5, line: 0.4, cast: 0 });
  },
  trunk(c) {
    const { put, j, on, half, nearLeg, farLeg } = c;
    const w0 = half(0.05);
    // skirt: spans both thighs down to the knee
    const hem = [nearLeg.at(0.44, 1, 4), nearLeg.at(0.46, -1, 4), farLeg.at(0.44, 1, 4), farLeg.at(0.46, -1, 4)].sort((a, b) => a[0] - b[0]);
    const low = Math.min(...hem.map(p => p[1])), L = hem[0], R = hem[3];
    // follow the outside of whichever thigh sticks out further
    const flank = (t, sign) => [nearLeg, farLeg].flatMap(l => [l.at(t, 1, 3), l.at(t, -1, 3)]).sort((a, b) => (b[0] - a[0]) * sign)[0];
    const across = u => [L[0] + (R[0] - L[0]) * u, low - 3 - Math.sin(u * Math.PI) * 1.5 + (u < 0.5 ? L[1] - low : R[1] - low) * Math.pow(Math.abs(u - 0.5) * 2, 2)];
    const edge = [0, 0.2, 0.4, 0.6, 0.8, 1].map(across);
    const skirt = blob([j.beside(0.12, w0[1] - w0[0]), j.beside(0.12, w0[1] + w0[0]), flank(0.06, 1), flank(0.15, 1), flank(0.27, 1), ...[...edge].reverse(), flank(0.27, -1), flank(0.13, -1)]);
    put(skirt, 'robe', {
      shade: 4, lit: 1, line: 0.65,
      detail: d => {
        for (const k of [-0.75, -0.42, -0.1, 0.22, 0.5, 0.8]) d.fold([on(0.06, k), [(on(0, k)[0] + across(0.5 + k * 0.46)[0]) / 2 + 1, (on(0, k)[1] + low) / 2], across(0.5 + k * 0.48)], 2.6, 0.24);
      },
    });
    put(stroke(edge.map(([x, y]) => [x, y + 0.8])), 'gold', { width: 2.3, line: 0.45, cast: 0.4 });
    drawNeck(c, 0.98);
    put(c.trunkShape(0, 1.05, 0), 'skin', {
      shade: 4, lit: 1,
      detail: d => {
        const { ink, shade, light } = look.power.mats.skin;
        const [x, y] = on(0.74, -0.35); d.soft(x, y, 12, 9, light, 0.8);
        d.fill(blob([on(0.62, -0.95), on(0.6, -0.4), on(0.63, 0), on(0.57, -0.1), on(0.53, -0.9)]), shade, 0.6);
        d.line([on(0.66, -0.92), on(0.6, -0.5), on(0.62, -0.05), on(0.7, 0.06)], ink, 0.6, 0.6); d.line([on(0.92, 0.02), on(0.8, 0.06), on(0.62, 0.04), on(0.3, 0.04)], ink, 0.45, 0.4);
        d.line([on(0.96, -0.62), on(0.92, -0.3), on(0.93, -0.04)], ink, 0.5, 0.5); d.fill(ellipse(...on(0.67, -0.55), 1.1, 0.9), shade);
        for (const s of [0.44, 0.33]) d.line([on(s, -0.5), on(s - 0.02, -0.2), on(s, 0)], ink, 0.4, 0.35);
      },
    });
    // cloth from the far shoulder across to the near hip
    const top = [on(0.99, 0.36, 1.5), on(0.82, 0.05), on(0.62, -0.46), on(0.43, -1.04)];
    put(blob([on(1, 0.38, 2), on(0.93, 1.03), on(0.6, 1.07), on(0.2, 1.07), on(0, 1.02), on(0, -1.06), on(0.2, -1.07), ...[...top].reverse().slice(0, 3)]), 'robe', {
      shade: 4, lit: 1, line: 0.65,
      detail: d => {
        d.fold([on(0.92, 0.42), on(0.55, -0.12), on(0.22, -0.92)], 2.8, 0.26); d.fold([on(0.92, 0.62), on(0.5, 0.22), on(0.14, -0.5)], 2.8, 0.26); d.fold([on(0.86, 0.86), on(0.42, 0.56), on(0.1, 0)], 2.8, 0.26); d.fold([on(0.6, 0.98), on(0.32, 0.86), on(0.1, 0.5)], 2.4, 0.24);
      },
    });
    put(stroke(top.map(([x, y]) => [x + 0.7, y - 0.7])), 'gold', { width: 2.6, line: 0.5, cast: 0.6 });
    put(c.belt(0.02, 0.17, 3, 1.9), 'gold', { shade: 1.6, lit: 0.8, line: 0.65, detail: d => { for (let k = -0.9; k <= 0.95; k += 0.23) d.line(ellipse(...on(0.095, k, -2.6), 1.5), '#5b3708', 0.4, 0.7); } });
    put(ellipse(...on(0.095, 0.3, -2.6), 4.4, 4), 'gold', { shade: 0.9, lit: 0.6, line: 0.6, detail: d => { d.fill(ellipse(...on(0.095, 0.3, -2.6), 2.5, 2.3), '#8a3fc4'); d.fill(ellipse(...on(0.105, 0.27, -2.4), 0.8, 0.7), '#f0dcff'); } });
    const p = on(0.95, 0.42, 1); put(ellipse(...p, 3.2, 3), 'gold', { shade: 0.9, lit: 0.6, line: 0.55 });
  },
};

export default look;
