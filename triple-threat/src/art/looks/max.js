/** Max, the lifter: chunky ribbed sweater, lifting belt, a watch on each wrist and a yellow wristband. */
import { blob, brush, ellipse, poly, stroke } from '../ink.js';
import { GEAR, barbell, plate, ram } from './props.js';
import { bareArm, bareLeg, cuffRibs, drawCollar, drawNeck, sleeveRibs, sneaker, trunkFolds, trunkRibs } from './common.js';

const mats = {
  ...GEAR,
  skin: { base: '#e6ae88', ink: '#46211a', shade: '#bf7f5e', light: '#fbd3ae' },
  knit: { base: '#b9ab90', ink: '#33271d', shade: '#7f715b', light: '#ddd2bb' },
  rib: { base: '#a89a7e', ink: '#33271d', shade: '#72654f', light: '#cdc0a6' },
  belt: { base: '#7c3b22', ink: '#200c06', shade: '#4a1f10', light: '#c1713f' },
  buckle: { base: '#d5dbe6', ink: '#2b313d', shade: '#8a94a8', light: '#ffffff' },
  shorts: { base: '#272d40', ink: '#06070c', shade: '#12151f', light: '#4e587a' },
  trim: { base: '#e0402f', ink: '#5a120c', shade: '#97211a', light: '#ff8a70' },
  sock: { base: '#eef1f6', ink: '#464a58', shade: '#a9afbf', light: '#ffffff' },
  shoe: { base: '#d8342c', ink: '#2c070a', shade: '#8f1a1b', light: '#ff8570' },
  sole: { base: '#f2f4f8', ink: '#3b3e4a', shade: '#aab0be', light: '#ffffff' },
  watch: { base: '#1d212c', ink: '#040507', shade: '#0b0d13', light: '#5b677d' },
  yellow: { base: '#f7d11e', ink: '#5a4400', shade: '#c0930a', light: '#fff3a0' },
};

/** Rectangular smartwatch and yellow band on one wrist, a round watch on the other. */
function wristwear({ put, band }, side, L, dim) {
  const near = side === 'near', T = near ? 0.85 : 0.88;
  put(band(L, T, near ? 0.04 : 0.032, 1.1), 'watch', { shade: 1.2, lit: 0.5, line: 0.5, dim });
  if (near) {
    const face = poly([L.at(T - 0.062, 0.95, 1.5), L.at(T + 0.062, 0.95, 1.5), L.at(T + 0.062, -0.4), L.at(T - 0.062, -0.4)]);
    put(face, 'watch', {
      shade: 0.8, lit: 0.6, line: 0.6,
      detail: d => { d.fill(poly([L.at(T - 0.042, 0.75, 1), L.at(T + 0.042, 0.75, 1), L.at(T + 0.042, -0.15), L.at(T - 0.042, -0.15)]), '#0e2030'); d.line([L.at(T - 0.02, 0.45), L.at(T + 0.02, 0.45)], '#59e08a', 0.7); d.line([L.at(T - 0.02, 0.1), L.at(T + 0.01, 0.1)], '#ff5c5c', 0.7); },
    });
    put(band(L, 0.955, 0.024, 1.4), 'yellow', { shade: 1, lit: 0.6, line: 0.5 });
  } else {
    const [x, y] = L.at(T, 0.35);
    put(ellipse(x, y, 4, 3.8), 'watch', { shade: 1, lit: 0.6, line: 0.6, dim, detail: d => { d.fill(ellipse(x, y, 2.6, 2.4), '#2c3545'); d.line([[x, y], [x + 1.4, y + 1.2]], '#e8eef8', 0.45); d.line([[x, y], [x - 0.4, y + 1.7]], '#e8eef8', 0.45); } });
  }
}

function trunk(c) {
  const { put, on } = c;
  put(c.trunkShape(-0.2, 0.08, 0), 'shorts', { line: 0, shade: 0, lit: 0, cast: 0 });
  drawNeck(c, 1.14);
  put(c.trunkShape(-0.07, 1.03, 1.4), 'knit', {
    shade: 4.6, lit: 1.1,
    detail: d => {
      trunkRibs(c, d, 17, { a: 0.24, w: 0.6 });
      trunkFolds(c, d);
      // raglan seams run from the collar to under the arm
      for (const k of [-1, 1]) { const pts = [on(1.0, k * 0.5), on(0.86, k * 0.62), on(0.66, k * 0.93)]; d.line(pts, '#33271d', 0.6, 0.6); d.line(pts.map(([x, y]) => [x + 0.7, y]), '#efe6d2', 0.4, 0.5); }
      if (c.build.chest > 1.1) { d.fold([on(0.6, -0.8), on(0.52, -0.3), on(0.56, 0.02)], 2.4, 0.4); d.fold([on(0.56, 0.06), on(0.52, 0.4), on(0.6, 0.86)], 2.4, 0.4); }
    },
  });
  put(c.belt(-0.2, -0.04, 2.5, 1.3), 'rib', { shade: 1.8, line: 0.6, detail: d => { for (let i = 0; i <= 18; i++) { const k = -1 + i / 9; d.rib([on(-0.03, k), on(-0.22, k)], 0.34, 0.5); } } });
  drawCollar(c, 'rib', { w: 10.2 });
  // lifting belt
  put(c.belt(-0.06, 0.18, 3, 2.4), 'belt', {
    shade: 2, lit: 0.9, line: 0.7, cast: 0.8,
    detail: d => {
      for (const s of [0.16, -0.035]) d.line(c.arc(s, 3, 0.6), '#e0a060', 0.45, 0.8);
      d.line(c.arc(0.095, 3, 0.6), '#200c06', 0.4, 0.6); d.line(c.arc(0.03, 3, 0.6), '#200c06', 0.4, 0.6);
      for (const k of [-0.05, 0.02]) d.fill(ellipse(...on(0.062, k, -3), 0.7), '#200c06');
    },
  });
  const [e, f] = c.half(0.06), x = f + e * 0.42;
  const box = (s0, s1, w, dx = 0) => blob([c.j.beside(s0, x - w + dx, -2.4), c.j.beside(s0, x + w + dx, -2.2), c.j.beside(s1, x + w + dx, -2.2), c.j.beside(s1, x - w + dx, -2.4)]);
  put(box(-0.025, 0.155, 5), 'buckle', { shade: 1.1, lit: 0.7, line: 0.6 });
  put(box(0.02, 0.11, 2.7), 'belt', { shade: 0.7, lit: 0, line: 0.5, cast: 0 });
  put(stroke([c.j.beside(0.065, x - 2.6, -2.4), c.j.beside(0.065, x + 4.6, -2.4)]), 'buckle', { width: 1.2, line: 0.4, cast: 0 });
}

function leg(c, side, L, dim, m) {
  const { put, j } = c;
  bareLeg(c, L, dim);
  put(L.shape(0.76, 1, 1.1, { round0: false }), 'sock', { shade: 1.6, line: 0.5, dim, detail: d => { cuffRibs(L, d, 0.77, 0.97, 1, 0.2); for (const t of [0.8, 0.83]) d.line([L.at(t, 1, 1), L.at(t, 0, 0), L.at(t, -1, 1)], '#d8342c', 1.1); } });
  sneaker(c, m, dim);
  const s = side === 'near' ? 1 : -1;
  put(L.shape(0, 0.35, t => 1.4 + t * 11, { round1: false }), 'shorts', {
    dim, shade: 3.2, lit: 0.9, open: [ellipse(...j.P, 16, 11)],
    detail: d => {
      d.fill(brush([L.at(0.0, 0.2 * s, 2), L.at(0.18, 0.28 * s, 3), L.at(0.36, 0.34 * s, 5)], 3.6, { from: 1, to: 1 }), '#e0402f');
      d.line([L.at(0.0, 0.2 * s, 2), L.at(0.18, 0.28 * s, 3), L.at(0.36, 0.34 * s, 5)], '#ffffff', 0.7, 0.9);
      d.fold([L.at(0.08, 0.95), L.at(0.17, 0.5), L.at(0.27, 0.15)], 2, 0.34); d.fold([L.at(0.12, -0.95), L.at(0.2, -0.6), L.at(0.31, -0.5)], 1.9, 0.32); d.fold([L.at(0.22, 1), L.at(0.29, 0.75), L.at(0.35, 0.7)], 1.7, 0.3);
      d.line([L.at(0.33, 1, 8), L.at(0.335, 0, 0), L.at(0.33, -1, 8)], '#5a648a', 0.45, 0.8);
    },
  });
}

/** Knit sleeve pushed up to the elbow, bunched where it stops. */
function arm(c, side, L, dim) {
  bareArm(c, L, dim, 0.5);
  wristwear(c, side, L, dim);
  const puff = t => 1.5 + (t > 0.4 ? 1.9 * Math.sin(Math.min(1, (t - 0.4) / 0.215) * Math.PI * 0.8) : 0);
  c.put(L.shape(0, 0.615, puff, { round1: false }), 'knit', {
    dim, shade: 3, lit: 1, open: [ellipse(...L.at(0.02), 9, 7.4)],
    detail: d => {
      sleeveRibs(L, d, 9, 0.02, 0.53, 0.26, 0.55);
      for (const [t, a] of [[0.35, 0.3], [0.42, 0.38], [0.485, 0.42]]) d.fold([L.at(t, 1, 2), L.at(t + 0.03, 0.2), L.at(t + 0.012, -1, 2)], 1.8, a);
      d.fold([L.at(0.12, -1, 1), L.at(0.17, -0.3), L.at(0.15, 0.3)], 1.6, 0.26);
      d.fill(poly([L.across(0.565, 1.1, 4), L.across(0.565, -1.1, 4), L.across(0.63, -1.1, 4), L.across(0.63, 1.1, 4)]), c.mats.rib.base);
      cuffRibs(L, d, 0.567, 0.62, 3, 0.4);
      d.line([L.across(0.565, 1, 4), L.across(0.565, -1, 4)], c.mats.knit.ink, 0.6, 0.8);
    },
  });
}

const gripOf = (L, deg, reach) => { const [x, y] = L.center(1), a = (deg ?? L.angle(1)) * Math.PI / 180; return [x + Math.cos(a) * reach, y + Math.sin(a) * reach]; };

const look = {
  id: 'max', mats,
  build: { arm: 1.1, leg: 1.08, trunk: 1.04, chest: 1.05, hand: 1.04, neck: 7 },
  trunk, leg, arm,
  props: {
    plate: ({ put, nearArm }, p) => plate(put, gripOf(nearArm, null, 14), p.r, 0.92),
    barbell: ({ put, nearArm, farArm, ps }, p) => {
      const a = gripOf(nearArm, ps.nha, 8), b = gripOf(farArm, ps.fha, 8);
      barbell(put, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], p.half - 10, p.r, Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, p.stack);
    },
    ram: ({ put, nearArm, farArm }) => ram(put, gripOf(nearArm, null, 9), gripOf(farArm, null, 9)),
  },
};

/** The Pump: sleeves burst, arms and chest swell, veins stand out. */
look.power = {
  ...look,
  powered: true,
  mats: { ...mats, skin: { base: '#ec9a74', ink: '#4f1a16', shade: '#c4603f', light: '#ffd0a8' } },
  build: { arm: 1.5, leg: 1.2, trunk: 1.12, chest: 1.2, hand: 1.18, neck: 6, bones: { shoulder: 26 } },
  arm(c, side, L, dim) {
    bareArm(c, L, dim, 0);
    const vein = (pts, w) => c.put(stroke(pts), { base: '#d8664a', ink: '#d8664a' }, { width: w, line: 0, lit: 0, cast: 0, bare: true });
    vein([L.at(0.22, -0.55), L.at(0.29, -0.2), L.at(0.36, -0.5), L.at(0.43, -0.25)], 0.85);
    vein([L.at(0.57, 0.1), L.at(0.65, 0.35), L.at(0.72, 0.05), L.at(0.79, 0.2)], 0.75);
    wristwear(c, side, L, dim);
    // what is left of the sleeve: a torn cap on the shoulder
    const tear = [];
    for (let i = 0; i <= 10; i++) tear.push(L.at(i % 2 ? 0.17 : 0.1 + (i % 4) * 0.008, 1 - i / 5, 1.8));
    c.put(poly([L.at(-0.05, -1, 1.6), L.at(-0.07, 0, 0), L.at(-0.05, 1, 1.6), ...tear]), 'knit', { dim, shade: 2.4, open: [ellipse(...L.at(-0.02), 10, 8)], detail: d => sleeveRibs(L, d, 8, -0.04, 0.16, 0.3, 0.55) });
  },
};

export default look;
