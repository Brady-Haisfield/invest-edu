/**
 * Brady's head, facing right in three-quarter view.
 * Points are in sketch space: about 900 units tall, y pointing down.
 */
import { blob, brush, ellipse, sample, seeded } from '../ink.js';
import { grow, paintLocks } from '../hair.js';

const SKIN = { base: '#f0b99a', shade: '#cf8a70', deep: '#a45a48', light: '#ffdcc4', blush: '#e4776c', ink: '#4d211b' };
const HAIR = { base: '#432f24', dark: '#2b1c15', mid: '#5a4131', light: '#876750', ink: '#1a100b' };
const GILT = { base: '#5e4121', dark: '#38240f', mid: '#94692c', light: '#f0c458', ink: '#211305' };
const GOLD = { base: '#f0b92e', shade: '#b67a14', light: '#fff2b0', ink: '#5b3708' };
const LIP = { base: '#d57f77', dark: '#a9544f', light: '#efa69a' };

const FACE = blob([
  [1034, 840], [1032, 980], [1030, 1080], [1037, 1150], [1047, 1214], [1068, 1276], [1102, 1334], [1150, 1386], [1204, 1424], [1254, 1444], [1300, 1450],
  [1346, 1444], [1390, 1420], [1422, 1378], [1444, 1326], [1464, 1262], [1486, 1198], [1499, 1130], [1499, 1062], [1490, 1000], [1492, 910], [1470, 820], [1250, 780],
]);
const EAR = blob([[1040, 1060], [1006, 1022], [972, 1004], [950, 1022], [944, 1062], [956, 1112], [978, 1158], [1000, 1190], [1024, 1200], [1046, 1188], [1052, 1130]]);

// the outline of the curls, clockwise from the sideburn
const MASS = [
  [1040, 1096], [1016, 1064], [990, 1014], [956, 998], [940, 950], [914, 908], [898, 856], [892, 800], [900, 742], [922, 690], [952, 642], [994, 604], [1040, 578],
  [1086, 558], [1134, 546], [1184, 540], [1238, 552], [1294, 546], [1350, 564], [1404, 584], [1448, 622], [1484, 668], [1520, 712], [1550, 760], [1566, 812], [1558, 868],
  [1548, 920], [1532, 966], [1502, 990], [1494, 950], [1490, 904],
];
// ragged fringe across the forehead, right to left
const FRINGE = [[1478, 884], [1440, 896], [1402, 882], [1376, 908], [1330, 916], [1294, 902], [1254, 912], [1214, 894], [1176, 916], [1150, 928], [1122, 904], [1090, 922], [1062, 930], [1046, 980], [1048, 1040]];

const CROWN = [1238, 652];

/** Loose waves that fall outward from the crown to the edge of the hair. */
const WAVES = (() => {
  const rnd = seeded(77), out = [], rim = sample([...MASS, ...FRINGE.slice(0, -1), MASS[0]], 4);
  // [how far out the roots sit, how many locks, how far past the rim they reach, width]
  for (const [f, n, reach, w] of [[0.84, 54, 0.24, 30], [0.68, 48, 0.4, 33], [0.5, 40, 0.42, 35], [0.34, 34, 0.42, 36], [0.18, 26, 0.42, 36], [0.05, 15, 0.4, 34]]) {
    const ring = [];
    for (let i = 0; i < n; i++) {
      const [bx, by] = rim[Math.floor((i + rnd() * 0.8) / n * (rim.length - 1))];
      const dx = bx - CROWN[0], dy = by - CROWN[1], d = Math.hypot(dx, dy);
      const k = f + (rnd() - 0.5) * 0.12;
      const x = CROWN[0] + dx * k, y = CROWN[1] + dy * k;
      const lit = 0.4 + (x - 1160) / 900 - (y - 690) / 700 + (rnd() - 0.5) * 0.36;
      // locks heading for the face stop at the fringe; the rest may stick out a little
      const front = by > 860 && bx > 1040 && bx < 1492;
      const len = Math.max(front ? 30 : 76, Math.min(190, d * reach, front ? d * ((bx > 1380 ? 0.9 : 0.97) - k) : 999)) * (front ? 1 : 0.85 + rnd() * 0.4);
      ring.push({
        pts: grow(x, y, Math.atan2(dy, dx) * 180 / Math.PI + (rnd() - 0.5) * 50, len, { wave: 46 + rnd() * 22, turns: 1.1 + rnd() * 0.5, phase: rnd() * 6.3, curl: (rnd() - 0.5) * 130 }),
        w: w * (0.7 + rnd() * 0.55), lit: Math.max(0.08, Math.min(0.95, lit)),
      });
    }
    out.push(...ring.sort(() => rnd() - 0.5));
  }
  return out;
})();

// a few curls that hang over the forehead and temple: [x, y, direction, length, width, swing, tip]
const TIPS = [
  [1000, 890, 96, 150, 34, 16, -10], [1026, 960, 88, 136, 26, 8, 8], [966, 890, 100, 106, 30, 26, 30], [1046, 868, 98, 84, 28, 26, 30],
  [1098, 852, 100, 62, 28, 40, -80], [1136, 856, 92, 74, 28, 46, 90], [1190, 850, 82, 58, 28, 46, 100], [1246, 846, 100, 62, 28, 46, -100], [1300, 850, 84, 62, 28, 46, 90], [1352, 838, 98, 60, 28, 44, -90],
  [1400, 822, 80, 48, 26, 44, 90], [1514, 850, 86, 128, 34, 30, 40], [1536, 880, 98, 96, 28, 34, 50], [1502, 900, 86, 84, 24, 26, -20],
].map(([x, y, dir, len, w, wave, curl], i) => ({ pts: grow(x, y, dir, len, { wave, turns: 1.1, phase: i * 1.7, curl }), w, lit: Math.min(0.7, 0.28 + (x - 1000) / 1100) }));

function hair(p, C) {
  const mass = blob([...MASS, ...FRINGE]);
  p.stroke(mass, C.ink, 14);
  p.fill(mass, C.dark);
  paintLocks(p, WAVES, C, { edge: 6, strands: 5 });
  paintLocks(p, TIPS, C, { edge: 4, strands: 5, seed: 4 });
}

/** Golden laurel tucked into the curls. */
function laurel(p) {
  const leaf = (x, y, deg, len) => {
    const a = deg * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), at = (u, v) => [x + c * u - n * v, y + n * u + c * v];
    const s = blob([at(0, 0), at(len * 0.35, -len * 0.24), at(len * 0.75, -len * 0.17), at(len, 0), at(len * 0.72, len * 0.17), at(len * 0.32, len * 0.2)]);
    p.stroke(s, GOLD.ink, 9); p.fill(s, GOLD.base);
    p.within(s, () => { p.fill(blob([at(0, 0), at(len, 0), at(len * 0.7, len * 0.3), at(len * 0.2, len * 0.3)]), GOLD.shade, 0.75); });
    p.brush([at(len * 0.1, -len * 0.04), at(len * 0.5, -len * 0.1), at(len * 0.85, -len * 0.05)], 6, GOLD.light, {}, 0.95);
  };
  const band = [[984, 960], [1010, 880], [1076, 826], [1160, 800], [1250, 796], [1340, 800], [1420, 812], [1484, 842]];
  p.brush(band, 16, GOLD.ink, { from: 0.7, to: 0.7 }); p.brush(band, 9, GOLD.base, { from: 0.7, to: 0.7 });
  for (const [x, y, d] of [[986, 950, -108], [1000, 894, -84], [1040, 848, -62], [1096, 818, -44], [1154, 804, -30], [1212, 798, -18]]) { leaf(x, y, d, 74); leaf(x + 6, y + 6, d + 62, 60); }
  for (const [x, y, d] of [[1486, 848, 204], [1448, 822, 208], [1398, 808, 202], [1342, 800, 198], [1290, 798, 192]]) { leaf(x, y, d + 6, 70); leaf(x - 4, y + 6, d - 56, 54); }
  const gem = ellipse(1250, 800, 21, 21); p.stroke(gem, GOLD.ink, 10); p.fill(gem, '#9a4ed2'); p.fill(ellipse(1244, 793, 7, 6), '#f0dcff');
}

/** Ring of light above the crown. */
export function drawHalo(p) {
  const ring = ellipse(1222, 452, 236, 48, -0.05);
  p.stroke(ring, '#ffb52e', 58, 0.22); p.stroke(ring, '#ffcf4a', 40, 0.45); p.stroke(ring, '#8a5a0c', 27); p.stroke(ring, '#ffd95a', 19); p.stroke(ring, '#fffbe2', 7);
}

function brows(p, { lift = 0, tilt = 0 } = {}) {
  const L = [[1106, 988], [1136, 972], [1184, 965], [1234, 968], [1272, 981]], R = [[1366, 990], [1392, 964], [1430, 941], [1468, 935], [1489, 949]];
  const move = (pts, inner) => pts.map(([x, y]) => [x, y - lift + tilt * (1 - Math.min(1, Math.abs(x - inner) / 150))]);
  for (const [pts, inner, o] of [[move(L, 1272), 4, { from: 0.1, to: 0.5, peak: 0.62 }], [move(R, 1366), 0, { from: 0.5, to: 0.1, peak: 0.38 }]]) {
    p.fill(brush(pts, 21, o), HAIR.base, 0.92);
    p.fill(brush(pts.map(([x, y]) => [x, y + 3]), 11, o), HAIR.dark, 0.6);
    // the inner ends grow upward and fade out
    const [ix, iy] = pts[inner], s = inner ? 1 : -1;
    p.soft(ix - s * 6, iy - 3, 20, 11, HAIR.base, 0.6);
    for (const [dx, dy] of [[-20, -8], [-8, -4], [4, 2]]) p.brush([[ix + s * dx, iy + dy + 8], [ix + s * (dx + 5), iy + dy - 4], [ix + s * (dx + 13), iy + dy - 13]], 6, HAIR.base, { from: 0.4, peak: 0.3 }, 0.55);
  }
}

const L_EYE = { out: [1128, 1056], in: [1250, 1044], iris: [1198, 1037] };
const R_EYE = { in: [1360, 1038], out: [1462, 1040], iris: [1417, 1030] };

const LASH = '#35201a';

function closedEyes(p) {
  p.soft(1186, 1034, 78, 38, SKIN.light, 0.6); p.soft(1418, 1018, 60, 34, SKIN.light, 0.65);
  p.brush([[1112, 1038], [1144, 1010], [1192, 1000], [1244, 1026]], 5, SKIN.deep, {}, 0.6);
  p.brush([[1366, 1018], [1400, 992], [1444, 990], [1474, 1010]], 5, SKIN.deep, {}, 0.6);
  p.brush([[1134, 1052], [1166, 1069], [1206, 1064], [1248, 1037]], 10, LASH, { from: 0.35, to: 0.1, peak: 0.35 });
  p.brush([[1362, 1035], [1396, 1049], [1434, 1053], [1462, 1041]], 10, LASH, { from: 0.1, to: 0.35, peak: 0.65 });
  // short lashes that merge into a soft fringe
  for (let i = 0; i < 9; i++) { const t = i / 8, x = 1144 + t * 62, y = 1060 + Math.sin(t * 2.6) * 9; p.brush([[x, y], [x - 5 + t * 5, y + 11 - t * 3]], 4, LASH, { from: 0.9 }, 0.75); }
  for (let i = 0; i < 8; i++) { const t = i / 7, x = 1404 + t * 50, y = 1052 + Math.sin(1 + t * 2) * 3; p.brush([[x, y], [x + 2 + t * 5, y + 9 + t * 2]], 4, LASH, { from: 0.9 }, 0.75); }
  // soft hollows under the eyes
  p.brush([[1144, 1096], [1192, 1104], [1240, 1078]], 5, SKIN.shade, {}, 0.6); p.brush([[1372, 1076], [1412, 1092], [1454, 1084]], 5, SKIN.shade, {}, 0.6);
}

function openEye(p, e, { top = 27, low = 15, look = 0, glow = false }) {
  const { out, in: inn, iris } = e, mx = (out[0] + inn[0]) / 2, my = (out[1] + inn[1]) / 2, s = Math.sign(inn[0] - out[0]), w = Math.abs(inn[0] - out[0]);
  const lid = [out, [mx - s * w * 0.24, my - top * 0.86], [mx + s * w * 0.12, my - top], [inn[0] - s * w * 0.12, my - top * 0.5], inn];
  const ball = blob([...lid, [mx + s * w * 0.2, my + low], [mx - s * w * 0.2, my + low * 0.8]]);
  if (glow) { p.soft(mx, my - 4, 96, 66, '#ffd24a', 0.85); }
  p.fill(ball, glow ? '#fffbe0' : '#f7f3f0');
  if (!glow) p.within(ball, () => {
    const [ix, iy] = [iris[0] + look, iris[1] + 2];
    p.fill(ellipse(ix, iy, 23, 25), '#2a1610'); p.fill(ellipse(ix, iy + 2, 19, 20), '#6b4329'); p.soft(ix, iy + 12, 17, 12, '#b07a48', 0.8);
    p.fill(ellipse(ix, iy, 10, 11), '#120907'); p.fill(ellipse(ix + 7, iy - 8, 5.5, 6), '#ffffff');
    p.fill(brush(lid.map(([x, y]) => [x, y + 8]), 14), '#8d6a68', 0.45);
  });
  p.brush(lid, 13, LASH, { from: 0.35, to: 0.2, peak: 0.4 });
  p.brush([[out[0] + s * 14, my + low * 0.6], [mx, my + low], [inn[0] - s * 16, my + low * 0.7]], 4.4, SKIN.deep);
  p.brush([[out[0] - s * 2, my - top * 0.7], [mx - s * 12, my - top - 17], [inn[0] - s * 14, my - top * 0.8]], 5, SKIN.deep, {}, 0.85);
}

function hurtEyes(p) {
  p.brush([[1130, 1030], [1190, 1048], [1248, 1040]], 12, LASH, { from: 0.4 });
  p.brush([[1136, 1070], [1186, 1056], [1248, 1040]], 8, LASH, { from: 0.4 });
  p.brush([[1360, 1036], [1412, 1044], [1464, 1024]], 12, LASH, { to: 0.4 });
  p.brush([[1360, 1036], [1410, 1052], [1460, 1062]], 8, LASH, { to: 0.4 });
}

const FINE = '#8a4436';

function nose(p) {
  // shaded near side, long straight bridge, rounded tip
  p.within(FACE, () => {
    p.fill(blob([[1296, 985], [1304, 1060], [1302, 1130], [1292, 1168], [1266, 1190], [1254, 1168], [1272, 1100], [1268, 1030], [1254, 1000]]), SKIN.shade, 0.6);
    p.soft(1328, 1090, 20, 120, SKIN.light, 1); p.soft(1346, 1166, 38, 34, SKIN.light, 0.85);
    p.soft(1330, 1190, 70, 50, SKIN.blush, 0.42);
    p.soft(1322, 1238, 58, 24, SKIN.shade, 0.75);
    p.soft(1276, 1180, 24, 26, SKIN.shade, 0.5);
  });
  p.brush([[1262, 1152], [1249, 1178], [1256, 1203], [1276, 1211]], 7, FINE, { from: 0.1, to: 0.5, peak: 0.6 });
  p.brush([[1274, 1206], [1292, 1201], [1310, 1213], [1332, 1222], [1354, 1218], [1370, 1207]], 7.5, FINE, { from: 0.3, to: 0.3 });
  p.fill(ellipse(1290, 1207, 13, 6, 0.28), SKIN.ink); p.fill(ellipse(1371, 1203, 10, 5, -0.5), SKIN.ink);
  p.brush([[1386, 1158], [1397, 1180], [1385, 1201]], 6.4, FINE, { from: 0.1, to: 0.3 });
  p.brush([[1354, 1004], [1362, 1070], [1372, 1130], [1379, 1156]], 4.4, SKIN.shade, { from: 0.1, to: 0.2, peak: 0.8 }, 0.9);
}

function mouth(p, face) {
  if (face === 'shout' || face === 'hurt' || face === 'shock') {
    const o = blob([[1236, 1298], [1290, 1278], [1326, 1284], [1362, 1274], [1412, 1282], [1404, 1336], [1366, 1376], [1310, 1384], [1262, 1358]]);
    p.fill(o, '#4f1518');
    p.within(o, () => { p.fill(ellipse(1326, 1372, 54, 30), '#c0504e'); if (face !== 'shock') p.fill(blob([[1236, 1286], [1326, 1282], [1414, 1272], [1408, 1300], [1326, 1312], [1244, 1312]]), '#fbf6ef'); });
    p.stroke(o, LIP.dark, 9); p.stroke(o, SKIN.ink, 4);
    return;
  }
  if (face === 'grit') {
    const o = blob([[1236, 1296], [1290, 1284], [1330, 1286], [1372, 1276], [1412, 1276], [1406, 1318], [1360, 1336], [1300, 1340], [1250, 1326]]);
    p.fill(o, '#fbf6ef'); p.stroke(o, LIP.dark, 11); p.stroke(o, SKIN.ink, 5);
    p.brush([[1242, 1312], [1320, 1314], [1408, 1296]], 4.6, SKIN.ink, { from: 0.6, to: 0.6 });
    for (const x of [1274, 1304, 1334, 1364, 1390]) p.brush([[x, 1290], [x + 1, 1332]], 2.6, SKIN.ink, { from: 0.6, to: 0.4 }, 0.7);
    return;
  }
  const up = face === 'smug' ? 12 : 0;
  const mid = [[1234, 1300 + up * 0.2], [1284, 1304], [1322, 1309], [1364, 1300], [1412, 1281 - up]];
  p.fill(blob([[1234, 1300 + up * 0.2], [1284, 1286], [1318, 1279], [1336, 1286], [1356, 1277], [1396, 1277 - up * 0.6], [1412, 1281 - up], [1364, 1302], [1322, 1310], [1284, 1306]]), LIP.dark, 0.85);
  const low = blob([[1240, 1302], [1284, 1305], [1322, 1310], [1364, 1301], [1408, 1284 - up], [1394, 1318], [1362, 1346], [1320, 1354], [1280, 1342], [1254, 1322]]);
  p.fill(low, LIP.base);
  p.within(low, () => { p.soft(1336, 1326, 46, 16, LIP.light, 0.95); p.soft(1300, 1352, 80, 14, LIP.dark, 0.6); });
  p.brush(mid, 7.5, SKIN.ink, { from: 0.3, to: 0.3 });
  p.brush([[1276, 1364], [1320, 1374], [1364, 1360]], 6, SKIN.shade, {}, 0.9);
}

/** @param {import('../ink.js').Pen} p */
export function drawBrady(p, face, { god = false } = {}) {
  p.stroke(EAR, SKIN.ink, 13); p.fill(EAR, SKIN.base);
  p.within(EAR, () => {
    p.soft(1000, 1100, 60, 100, SKIN.shade, 0.75);
    p.brush([[1030, 1064], [992, 1030], [966, 1040], [968, 1090], [988, 1140]], 9, SKIN.deep, { from: 0.2 }, 0.8);
    p.brush([[1022, 1080], [1000, 1072], [996, 1108], [1018, 1140]], 12, SKIN.deep, {}, 0.7);
  });
  p.stroke(FACE, SKIN.ink, 13); p.fill(FACE, SKIN.base);
  p.within(FACE, () => {
    // the near side of the face turns away from the light
    p.fill(blob([[1000, 800], [1090, 860], [1084, 1000], [1070, 1120], [1088, 1230], [1140, 1320], [1210, 1384], [1300, 1424], [1300, 1480], [1000, 1480]]), SKIN.shade, 0.5);
    p.soft(1060, 1180, 120, 280, SKIN.shade, 0.5);
    p.soft(1140, 1186, 120, 92, SKIN.blush, 0.55); p.soft(1462, 1180, 66, 88, SKIN.blush, 0.55);
    p.soft(1196, 1006, 100, 46, SKIN.shade, 0.75); p.soft(1424, 988, 78, 44, SKIN.shade, 0.7);
    p.soft(1290, 1010, 40, 40, SKIN.shade, 0.5);
    p.soft(1330, 1410, 80, 34, SKIN.light, 0.7); p.soft(1430, 1110, 44, 44, SKIN.light, 0.6);
    // shadow under the fringe
    p.fill(blob([...FRINGE.map(([x, y]) => [x + 2, y + 34]), [1000, 700], [1500, 700]]), SKIN.shade, 0.75);
  });
  nose(p);
  const st = {
    calm: ['closed', {}], closed: ['closed', { lift: 4 }], smug: ['half', { lift: 8 }], grit: ['open', { tilt: 22 }], shout: ['open', { tilt: 24 }],
    hurt: ['hurt', { lift: 6, tilt: -8 }], ko: ['closed', { lift: 10 }], shock: ['wide', { lift: 26, tilt: -8 }],
  }[face] || ['closed', {}];
  if (god && st[0] === 'closed' && face === 'calm') st[0] = 'half';
  const opts = { open: { top: 22, low: 13 }, half: { top: 15, low: 14 }, wide: { top: 38, low: 20 } }[st[0]];
  if (opts) { openEye(p, L_EYE, { ...opts, look: 4, glow: god }); openEye(p, R_EYE, { ...opts, look: 2, glow: god }); } else if (st[0] === 'hurt') hurtEyes(p); else closedEyes(p);
  brows(p, st[1]);
  mouth(p, face);
  hair(p, god ? GILT : HAIR);
  if (god) laurel(p);
}

export const BRADY_FRAME = { cx: 1230, cy: 1090, top: 540, chin: 1450 };
