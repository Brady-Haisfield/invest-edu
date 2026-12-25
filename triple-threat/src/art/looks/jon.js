/** Jon, the angler: cream sweater over a white tee, olive waders, rubber boots and a rod on his back. */
import { blob, ellipse, poly, stroke } from '../ink.js';
import { GEAR, drawRod, hangingFish } from './props.js';
import { UPPER, bareArm, collarArc, cuffRibs, drawCollar, drawNeck, sleeveRibs, trouser, trunkFolds, trunkRibs } from './common.js';

const mats = {
  ...GEAR,
  skin: { base: '#f3bfa3', ink: '#552620', shade: '#d08d74', light: '#ffe3d0' },
  knit: { base: '#eae1cf', ink: '#4a3f34', shade: '#b0a28c', light: '#fffdf6' },
  rib: { base: '#ddd2bc', ink: '#4a3f34', shade: '#a19179', light: '#f9f3e6' },
  tee: { base: '#f7f9fc', ink: '#5a6070', shade: '#b9c1cf', light: '#ffffff' },
  wader: { base: '#5b6e3c', ink: '#11190b', shade: '#33421f', light: '#93aa66' },
  strap: { base: '#5d4629', ink: '#130c06', shade: '#33230f', light: '#a5814f' },
  boot: { base: '#38483c', ink: '#070b08', shade: '#1a251d', light: '#74917c' },
  tread: { base: '#b98a4e', ink: '#2d1c0d', shade: '#7a5429', light: '#ecc890' },
  belly: { base: '#f3efc4', ink: '#4a4730', shade: '#c2bb7c', light: '#ffffff' },
};

const look = {
  id: 'jon', mats,
  build: { arm: 1, leg: 1.02, trunk: 1.03, chest: 1.02, hand: 1.02, neck: 7 },

  back(c) {
    if (!c.ps.prop) drawRod(c.put, c.j.beside(0.3, -13), 90 - c.j.N[2] + 34, { len: 100, bow: -16, lure: true });
  },

  arm(c, side, L, dim) {
    bareArm(c, L, dim, 0.5);
    const puff = t => 1.8 + (t > 0.4 ? 2 * Math.sin(Math.min(1, (t - 0.4) / 0.225) * Math.PI * 0.8) : 0);
    c.put(L.shape(0, 0.625, puff, { round1: false }), 'knit', {
      dim, shade: 3, lit: 1, open: [ellipse(...L.at(0.02), 9, 7.4)],
      detail: d => {
        for (const [t, a] of [[0.34, 0.3], [0.41, 0.36], [0.48, 0.38]]) d.fold([L.at(t, 1, 2), L.at(t + 0.035, 0.2), L.at(t + 0.014, -1, 2)], 2, a);
        d.fold([L.at(0.1, -1, 1), L.at(0.17, -0.3), L.at(0.14, 0.4)], 1.8, 0.26); d.fold([L.at(0.22, 1, 1), L.at(0.27, 0.4), L.at(0.26, -0.2)], 1.6, 0.24);
        sleeveRibs(L, d, 5, 0.04, 0.52, 0.12, 0.45);
        d.fill(poly([L.across(0.575, 1.1, 4), L.across(0.575, -1.1, 4), L.across(0.64, -1.1, 4), L.across(0.64, 1.1, 4)]), c.mats.rib.base);
        cuffRibs(L, d, 0.577, 0.63, 3, 0.36);
        d.line([L.across(0.575, 1, 4), L.across(0.575, -1, 4)], c.mats.knit.ink, 0.55, 0.7);
      },
    });
  },

  leg(c, side, L, dim, m) {
    const { put, band } = c;
    trouser(c, L, 'wader', dim, { to: 0.8, grow: 2.6 });
    const shaft = L.shape(0.69, 1, t => 2.8 - (t - 0.7) * 3, { round0: false });
    put(shaft, 'boot', { dim, shade: 2.6, lit: 1, line: 0.6 });
    put(UPPER.xf(m), 'boot', {
      dim, shade: 1.8, lit: 0.9, open: [ellipse(...L.at(0.965), 8, 5.4)],
      detail: d => { d.line(stroke([[13.6, 0], [15, -3.4], [14.4, -7]]).xf(m), '#070b08', 0.5, 0.7); d.line(stroke([[4, 4], [9, 0.6], [17, -1.8]]).xf(m), '#a9c4b0', 0.7, 0.6); d.fold([[-4, 3], [1, 0.6], [5.6, 2]].map(p => poly([p]).xf(m).cmds[0].slice(1)), 1.4, 0.4); },
    });
    put(band(L, 0.705, 0.024, 3.4), 'tread', { dim, shade: 0.9, line: 0.5, cast: 0.6 });
    put(poly([[-8.8, -6.8], [-4, -6.2], [10, -5.8], [21.6, -5.4], [22.6, -7], [21.4, -9.2], [17, -9.2], [16, -8.4], [13, -8.4], [12, -9.2], [8, -9.2], [7, -8.4], [2, -8.4], [1, -9.2], [-8.6, -9.2]]).xf(m), 'tread', { dim, shade: 0.8, lit: 0.4, line: 0.5, cast: 0 });
  },

  trunk(c) {
    const { put, j, on } = c;
    drawNeck(c, 1.08);
    put(c.trunkShape(0.12, 1.03, 1.4), 'knit', { shade: 4.4, lit: 1.1, detail: d => { trunkRibs(c, d, 9, { from: 0.45, a: 0.12 }); trunkFolds(c, d, 0.26); d.fold([on(0.98, -0.55), on(0.86, -0.62), on(0.7, -0.9)], 1.6, 0.24); d.fold([on(0.98, 0.6), on(0.86, 0.68), on(0.72, 0.94)], 1.6, 0.24); } });
    put(blob([...collarArc(j, 1.1, 8.4, 4.4), ...collarArc(j, 1.0, 9.8, 6).reverse()]), 'tee', { shade: 0.8, lit: 0.4, line: 0.5 });
    drawCollar(c, 'rib', { w: 9.8, s: 1.03, deep: 0.07, dip: 6.4 });
    // waders: straps, bib, pocket, belt
    const strap = pts => put(stroke(pts), 'strap', { width: 3.6, line: 0.5, cast: 0.8 });
    strap([on(0.58, -0.52), on(0.8, -0.64), on(0.965, -0.62)]); strap([on(0.58, 0.62), on(0.8, 0.74), on(0.955, 0.64)]);
    const bib = blob([on(-0.06, -1.04), on(0.08, -1.08), on(0.34, -1.08), on(0.47, -1), on(0.585, -0.74), on(0.615, 0, -1.4), on(0.6, 0.84), on(0.47, 1.05), on(0.34, 1.08), on(0.08, 1.08), on(-0.06, 1.04)]);
    put(c.trunkShape(-0.2, 0.08, 1), 'wader', { line: 0, shade: 0, lit: 0, cast: 0, detail: d => { d.line([on(-0.02, 0.2), on(-0.12, 0.16), on(-0.24, 0.1)], '#11190b', 0.5, 0.7); d.fold([on(-0.05, 0.9), on(-0.12, 0.5), on(-0.16, 0.2)], 1.9, 0.34); d.fold([on(-0.05, -0.9), on(-0.11, -0.4), on(-0.15, 0)], 1.9, 0.34); } });
    put(bib, 'wader', {
      shade: 3.4, lit: 1.1, line: 0.65, open: [poly([on(0.03, -1.3), on(0.03, 1.3), on(-0.2, 1.3), on(-0.2, -1.3)])],
      detail: d => {
        d.fold([on(0.33, -0.95), on(0.25, 0), on(0.32, 0.9)], 2.4, 0.34); d.fold([on(0.2, 1), on(0.16, 0.5), on(0.19, 0)], 2, 0.3); 
        d.line([on(0.545, -0.86), on(0.578, 0, -1.4), on(0.56, 0.95)], '#93aa66', 0.45, 0.8);
      },
    });
    put(blob([on(0.525, -0.26), on(0.53, 0.44), on(0.4, 0.46), on(0.33, 0.1), on(0.395, -0.28)]), 'wader', { shade: 1.4, lit: 0.6, line: 0.55, cast: 0.7, detail: d => { d.line([on(0.475, -0.3), on(0.48, 0.5)], '#11190b', 0.5, 0.8); d.line([on(0.505, -0.3), on(0.51, 0.5)], '#93aa66', 0.4, 0.7); d.fill(ellipse(...on(0.455, 0.1), 1), '#d9ab3c'); } });
    // two lures hooked on the bib
    for (const [s, k, col, dot] of [[0.5, -0.6, '#e8432f', '#fff3e2'], [0.5, 0.72, '#2f8fd8', '#ffe26a']]) { const [x, y] = on(s, k); put(ellipse(x, y, 1.6, 2.7, 0.3), { base: col, ink: '#1a0c0a', light: '#ffffff' }, { shade: 0.6, lit: 0.4, line: 0.45, cast: 0.5, detail: d => d.fill(ellipse(x + 0.3, y + 1, 0.8), dot) }); }
    for (const [s, k] of [[0.578, -0.55], [0.572, 0.64]]) put(ellipse(...on(s, k), 2.2), 'brass', { shade: 0.7, lit: 0.5, line: 0.45, cast: 0.4 });
    put(c.belt(0.02, 0.12, 3, 1.9), 'strap', { shade: 1.2, lit: 0.7, line: 0.6, detail: d => d.line(c.arc(0.1, 3, 0.6), '#d9ab7a', 0.4, 0.7) });
    const [bx, by] = on(0.07, 0.3, -2.8); put(poly([[bx - 3.4, by - 3], [bx + 3.4, by - 2.8], [bx + 3.4, by + 3], [bx - 3.4, by + 2.8]]), 'brass', { shade: 0.9, lit: 0.6, line: 0.55, detail: d => d.fill(poly([[bx - 1.8, by - 1.5], [bx + 1.8, by - 1.4], [bx + 1.8, by + 1.5], [bx - 1.8, by + 1.4]]), '#33230f') });
  },

  props: {
    /** Rod held in one hand: {type:'rod', ang, bow, len, hand}. */
    rod(c, p) {
      const L = c[`${p.hand || 'near'}Arm`], w = L.center(1), a = L.angle(1) * Math.PI / 180;
      c.tip = drawRod(c.put, [w[0] + Math.cos(a) * 7, w[1] + Math.sin(a) * 7], p.ang, p);
    },
    /** Rod on the shoulder and the catch of the day in the other hand. */
    catch(c, p) {
      const w = c.nearArm.center(1), f = c.farArm.center(1);
      drawRod(c.put, [w[0] + 3, w[1] + 8], p.ang, { len: p.len, bow: -10 });
      hangingFish(c.put, [f[0] + 5, f[1] + 2], 1.05);
    },
  },
};

/** Heavy Line: same clothes; the lucky hat and shades are part of the head. */
look.power = { ...look, powered: true };

export default look;
