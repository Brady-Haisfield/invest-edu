/**
 * Max's head, facing right in three-quarter view.
 * Sketch space, about 720 units tall, y pointing down.
 */
import { blob, brush, ellipse, seeded } from '../ink.js';
import { comb, grow, paintLocks } from '../hair.js';

const SKIN = { base: '#e6ae88', shade: '#bf7f5e', deep: '#94573f', light: '#fbd3ae', blush: '#d9705c', ink: '#46211a' };
const HAIR = { base: '#46332a', dark: '#2b1d17', mid: '#5f473a', light: '#8b6c57', ink: '#1a100c' };
const BROW = { base: '#3d2a21', dark: '#291a14' };
const LIP = { base: '#c57b69', dark: '#97503f', light: '#dda18d' };
const FINE = '#85452f';
const BEARD = '#6b4636';

const FACE = blob([
  [1166, 420], [1140, 480], [1128, 560], [1126, 640], [1130, 716], [1138, 786], [1152, 846], [1180, 896], [1222, 934], [1276, 958], [1332, 966], [1384, 956], [1426, 928], [1456, 886],
  [1474, 830], [1486, 760], [1494, 690], [1496, 630], [1490, 580], [1494, 520], [1484, 460], [1450, 410], [1300, 360],
]);
const EAR = blob([[1130, 660], [1106, 646], [1084, 656], [1074, 690], [1080, 736], [1092, 776], [1108, 798], [1130, 794], [1140, 760]]);

const SIDES = blob([
  [1176, 420], [1150, 456], [1136, 510], [1132, 570], [1130, 630], [1126, 678], [1108, 660], [1090, 636], [1078, 592], [1070, 546], [1076, 496], [1092, 448], [1118, 408], [1152, 370],
  [1300, 330], [1440, 380], [1478, 412], [1502, 452], [1514, 506], [1514, 552], [1504, 592], [1494, 570], [1490, 510], [1478, 466], [1450, 432], [1330, 400],
]);
// hairline dips back at both temples and points down in the middle
const TOP = blob([
  [1162, 452], [1136, 434], [1118, 412], [1130, 386], [1158, 358], [1182, 330], [1214, 304], [1250, 286], [1292, 274], [1334, 270], [1372, 284], [1402, 308], [1436, 338], [1464, 372], [1488, 406],
  [1502, 440], [1486, 462], [1460, 452], [1436, 440], [1406, 434], [1376, 416], [1346, 398], [1312, 390], [1274, 392], [1240, 402], [1206, 420], [1182, 442],
]);
const UPSWEEP = [
  [[1168, 450], [1138, 424], [1130, 392], [1150, 356]], [[1190, 434], [1164, 398], [1168, 360], [1198, 316]], [[1220, 414], [1200, 374], [1212, 332], [1248, 288]], [[1256, 400], [1244, 356], [1262, 314], [1304, 274]],
  [[1296, 394], [1294, 350], [1318, 308], [1362, 280]], [[1336, 398], [1346, 356], [1376, 324], [1416, 314]], [[1376, 418], [1396, 380], [1426, 356], [1458, 352]], [[1414, 438], [1440, 408], [1466, 394], [1490, 400]], [[1456, 454], [1476, 440], [1492, 436], [1506, 444]],
];
const NEAR_SIDE = [
  [[1174, 420], [1136, 420], [1100, 452], [1074, 512]], [[1160, 446], [1122, 462], [1092, 512], [1076, 576]], [[1148, 480], [1116, 512], [1098, 566], [1092, 626]], [[1140, 530], [1120, 566], [1112, 614], [1112, 664]], [[1136, 590], [1128, 622], [1126, 652], [1128, 682]],
];
const FAR_SIDE = [[[1450, 420], [1484, 420], [1508, 460], [1518, 520]], [[1466, 450], [1488, 466], [1502, 506], [1510, 566]], [[1482, 490], [1492, 516], [1498, 550], [1502, 590]]];

/** Fine hairs that will not stay down: [x, y, direction, length]. */
const WISPS = [
  [1226, 306, -66, 62], [1246, 296, -58, 78], [1268, 288, -50, 88], [1292, 282, -40, 92], [1316, 278, -30, 84], [1340, 280, -18, 74], [1196, 328, -106, 60], [1180, 342, -118, 66], [1160, 362, -132, 62], [1146, 376, -146, 70],
  [1132, 394, -158, 62], [1122, 408, -172, 56], [1112, 424, 172, 46], [1436, 342, -18, 60], [1456, 366, -8, 64], [1474, 386, 2, 62], [1490, 412, 14, 54], [1500, 436, 26, 46], [1390, 300, -24, 60], [1366, 288, -26, 66],
];
function wisps(p) {
  WISPS.forEach(([x, y, dir, len], i) => {
    const out = grow(x, y, dir, len, { wave: 8, curl: i < 7 || i > 12 ? 70 : -40, phase: i });
    p.brush(out, 7, i % 3 ? HAIR.base : HAIR.dark, { from: 0.9, peak: 0.05 });
    p.brush(grow(x + 7, y + 3, dir + 16, len * 0.8, { wave: 10, curl: 60, phase: i * 2 }), 5, HAIR.dark, { from: 0.9, peak: 0.05 }, 0.9);
  });
}
/** The bit that falls across the hairline. */
const FORELOCK = [
  [1352, 352, 62, 104, 24, 12, -22, 0.6], [1380, 356, 54, 108, 24, 12, -16, 0.5], [1410, 366, 52, 96, 22, 12, -10, 0.4], [1322, 350, 80, 70, 22, 12, -40, 0.55], [1440, 384, 58, 80, 20, 10, 0, 0.35],
].map(([x, y, dir, len, w, wave, curl, lit], i) => ({ pts: grow(x, y, dir, len, { wave, curl, phase: i }), w, lit }));

function hair(p) {
  p.stroke(SIDES, HAIR.ink, 11); p.fill(SIDES, HAIR.base);
  p.within(SIDES, () => {
    p.soft(1120, 620, 46, 120, HAIR.dark, 0.8);
    comb(p, NEAR_SIDE, HAIR, { per: 9, w: 7, seed: 3, shine: 0.45, band: 0.16, glow: 0.5, jitter: 4 });
    comb(p, FAR_SIDE, HAIR, { per: 7, w: 6, seed: 4, shine: 0.4, band: 0.16, glow: 0.5, jitter: 3 });
  });
  wisps(p);
  p.stroke(TOP, HAIR.ink, 8); p.fill(TOP, HAIR.base);
  p.within(TOP, () => {
    p.soft(1310, 410, 200, 46, HAIR.dark, 0.9);
    comb(p, UPSWEEP, HAIR, { per: 12, w: 8, seed: 6, shine: 0.6, band: 0.16, glow: 0.7, jitter: 7 });
  });
  paintLocks(p, FORELOCK, HAIR, { edge: 0, strands: 5 });
}

function brows(p, { lift = 0, tilt = 0 } = {}) {
  const near = [[1162, 562], [1186, 538], [1222, 524], [1262, 528], [1298, 544]], far = [[1366, 542], [1396, 524], [1434, 518], [1464, 530], [1482, 552]];
  const move = (pts, inner, reach) => pts.map(([x, y]) => [x, y - lift + tilt * (1 - Math.min(1, Math.abs(x - inner) / reach))]);
  for (const [pts, inner, o] of [[move(near, 1298, 130), 4, { from: 0.08, to: 0.62, peak: 0.62 }], [move(far, 1366, 110), 0, { from: 0.62, to: 0.08, peak: 0.38 }]]) {
    p.fill(brush(pts, 27, o), BROW.base, 0.94);
    p.fill(brush(pts.map(([x, y]) => [x, y + 3]), 14, o), BROW.dark, 0.7);
    const [ix, iy] = pts[inner], s = inner ? 1 : -1;
    p.soft(ix, iy - 2, 20, 14, BROW.base, 0.7);
  }
}

const NEAR = { out: [1186, 612], in: [1286, 608], iris: [1238, 602] };
const FAR = { in: [1380, 602], out: [1468, 598], iris: [1428, 594] };
const LASH = '#38211a';

/** Hazel-green eyes under heavy, hooded lids. */
function openEye(p, e, { top, low, look = 0 }) {
  const { out, in: inn, iris } = e, s = Math.sign(inn[0] - out[0]), w = Math.abs(inn[0] - out[0]), r = 19;
  const mx = (out[0] + inn[0]) / 2, my = (out[1] + inn[1]) / 2;
  const lid = [out, [mx - s * w * 0.26, my - top * 0.84], [mx + s * w * 0.06, my - top], [mx + s * w * 0.3, my - top * 0.6], inn];
  const ball = blob([...lid, [mx + s * w * 0.2, my + low * 0.9], [mx - s * w * 0.2, my + low]]);
  p.fill(ball, '#f1ece6');
  p.within(ball, () => {
    const [x, y] = [iris[0] + look, iris[1] + 1];
    p.fill(ellipse(x, y, r, r), '#3a4035'); p.fill(ellipse(x, y, r - 3, r - 3), '#7e846a'); p.soft(x, y + 6, r - 5, r - 9, '#aeb091', 0.9);
    p.fill(ellipse(x, y, 7.6, 7.6), '#12100c'); p.fill(ellipse(x + 5, y - 6, 4, 4.4), '#ffffff');
    p.fill(brush(lid.map(([a, b]) => [a, b + 6]), 11), '#7d5f56', 0.45);
  });
  p.brush(lid, 9, LASH, { from: 0.4, to: 0.2, peak: 0.4 });
  p.brush([[out[0] + s * 10, my + low * 0.7], [mx, my + low + 1], [inn[0] - s * 10, my + low * 0.6]], 3.6, SKIN.deep, {}, 0.8);
  // the fold of the hooded lid sits close above the lashes
  p.brush([[out[0] - s * 8, my - top * 0.4 - 4], [mx - s * 18, my - top - 11], [mx + s * 18, my - top - 11], [inn[0], my - top * 0.8]], 5, SKIN.deep, {}, 0.85);
  p.brush([[out[0] + s * 10, my + low + 13], [mx, my + low + 18], [inn[0] - s * 8, my + low + 8]], 4, SKIN.shade, {}, 0.8);
}

function shutEyes(p, hurt) {
  if (hurt) {
    p.brush([[1188, 594], [1240, 608], [1286, 604]], 10, LASH, { from: 0.4 }); p.brush([[1194, 630], [1238, 618], [1286, 604]], 7, LASH, { from: 0.4 });
    p.brush([[1378, 602], [1424, 604], [1470, 586]], 10, LASH, { to: 0.4 }); p.brush([[1378, 602], [1424, 612], [1464, 622]], 7, LASH, { to: 0.4 });
    return;
  }
  p.brush([[1188, 612], [1216, 622], [1252, 622], [1286, 610]], 8, LASH, { from: 0.3 }); p.brush([[1380, 606], [1410, 616], [1442, 614], [1468, 602]], 8, LASH, { to: 0.3 });
  p.brush([[1186, 594], [1220, 580], [1260, 584], [1286, 598]], 4.6, SKIN.deep, {}, 0.7); p.brush([[1380, 592], [1410, 576], [1444, 576], [1470, 590]], 4.6, SKIN.deep, {}, 0.7);
}

function nose(p) {
  p.within(FACE, () => {
    p.fill(blob([[1316, 548], [1328, 600], [1334, 650], [1318, 680], [1296, 702], [1286, 690], [1300, 650], [1304, 600], [1296, 566]]), SKIN.shade, 0.55);
    p.soft(1352, 610, 15, 78, SKIN.light, 0.95); p.soft(1368, 672, 28, 24, SKIN.light, 0.75);
    p.soft(1356, 684, 58, 36, SKIN.blush, 0.4); p.soft(1350, 722, 54, 18, SKIN.shade, 0.8);
  });
  p.brush([[1298, 664], [1284, 686], [1288, 706], [1306, 712]], 6.4, FINE, { from: 0.1, to: 0.5, peak: 0.6 });
  p.brush([[1304, 708], [1322, 702], [1342, 712], [1362, 716], [1382, 710], [1398, 700]], 6.6, FINE, { from: 0.3, to: 0.3 });
  p.fill(ellipse(1321, 706, 13, 6.2, 0.12), SKIN.ink); p.fill(ellipse(1390, 700, 10, 5.2, -0.35), SKIN.ink);
  p.brush([[1406, 662], [1416, 680], [1408, 698]], 5.6, FINE, { from: 0.1, to: 0.3 });
  p.brush([[1372, 560], [1380, 602], [1394, 640], [1402, 662]], 4, SKIN.shade, { from: 0.1, to: 0.2, peak: 0.8 }, 0.9);
}

function mouth(p, face) {
  if (face === 'shout' || face === 'hurt' || face === 'shock') {
    const o = blob([[1278, 774], [1316, 758], [1350, 762], [1384, 754], [1428, 762], [1422, 806], [1388, 840], [1340, 846], [1300, 824]]);
    p.fill(o, '#4d1716');
    p.within(o, () => { p.fill(ellipse(1352, 838, 46, 25), '#b84c47'); if (face !== 'shock') p.fill(blob([[1274, 762], [1350, 756], [1432, 746], [1428, 776], [1350, 786], [1284, 788]]), '#fbf6ef'); });
    p.stroke(o, LIP.dark, 7); p.stroke(o, SKIN.ink, 3.6);
    return;
  }
  if (face === 'grit') {
    const o = blob([[1276, 774], [1316, 762], [1354, 764], [1394, 756], [1428, 758], [1424, 792], [1382, 808], [1330, 812], [1288, 800]]);
    p.fill(o, '#fbf6ef'); p.stroke(o, LIP.dark, 9); p.stroke(o, SKIN.ink, 4.4);
    p.brush([[1280, 788], [1350, 788], [1426, 776]], 4, SKIN.ink, { from: 0.6, to: 0.6 });
    for (const x of [1306, 1330, 1354, 1378, 1402]) p.brush([[x, 768], [x + 1, 804]], 2.3, SKIN.ink, { from: 0.6, to: 0.4 }, 0.7);
    return;
  }
  const up = face === 'smug' ? 10 : 0;
  p.fill(blob([[1276, 782], [1312, 768], [1338, 759], [1352, 763], [1368, 758], [1402, 766 - up * 0.5], [1430, 774 - up], [1392, 779], [1350, 782], [1310, 783]]), LIP.dark, 0.8);
  const low = blob([[1286, 783], [1314, 783], [1350, 783], [1392, 780], [1422, 777 - up], [1402, 796], [1372, 806], [1338, 807], [1308, 798]]);
  p.fill(low, LIP.base);
  p.within(low, () => { p.soft(1356, 794, 34, 9, LIP.light, 0.9); });
  p.brush([[1272, 784], [1300, 781], [1350, 783], [1394, 779], [1434, 772 - up]], 6, SKIN.ink, { from: 0.35, to: 0.35 });
  p.brush([[1318, 822], [1350, 828], [1384, 820]], 6, SKIN.shade, {}, 0.95);
}

function stubble(p) {
  // heaviest under the chin, fading up the jaw, a shadow on the lip and a tuft below it
  p.soft(1300, 930, 150, 66, BEARD, 0.8); p.soft(1190, 850, 70, 100, BEARD, 0.5, -0.4); p.soft(1420, 900, 80, 80, BEARD, 0.6, 0.5);
  p.soft(1350, 742, 82, 20, BEARD, 0.6); p.soft(1286, 760, 26, 30, BEARD, 0.35); p.soft(1352, 830, 24, 13, BEARD, 0.7);
  const rnd = seeded(8);
  for (let i = 0; i < 420; i++) {
    const a = 0.1 + rnd() * 2.9, d = 1 - rnd() * rnd() * 0.38;
    const x = 1312 + Math.cos(a) * 176 * d, y = 776 + Math.sin(a) * 186 * d;
    p.brush([[x, y], [x + (rnd() - 0.5) * 4, y + 6.5]], 2.1, '#4c2f24', { from: 0.7 }, 0.5);
  }
  for (let i = 0; i < 46; i++) { const x = 1290 + rnd() * 124, y = 734 + rnd() * 18; p.brush([[x, y], [x + (x < 1350 ? -2 : 2), y + 6]], 1.9, '#4c2f24', { from: 0.7 }, 0.45); }
}

/** @param {import('../ink.js').Pen} p */
export function drawMax(p, face, { pump = false } = {}) {
  p.stroke(EAR, SKIN.ink, 10); p.fill(EAR, SKIN.base);
  p.within(EAR, () => {
    p.soft(1100, 720, 46, 90, SKIN.blush, 0.65);
    p.brush([[1128, 676], [1104, 662], [1092, 690], [1096, 736], [1106, 770]], 7, SKIN.deep, { from: 0.2 }, 0.85);
    p.brush([[1130, 694], [1114, 690], [1112, 722], [1124, 746]], 12, SKIN.deep, {}, 0.65);
  });
  p.stroke(FACE, SKIN.ink, 10); p.fill(FACE, SKIN.base);
  p.within(FACE, () => {
    p.fill(blob([[1110, 400], [1180, 440], [1170, 560], [1164, 680], [1176, 790], [1210, 866], [1270, 912], [1340, 934], [1340, 1000], [1100, 1000]]), SKIN.shade, 0.5);
    p.soft(1150, 740, 92, 210, SKIN.shade, 0.45);
    p.soft(1214, 700, 84, 66, SKIN.blush, 0.45); p.soft(1462, 690, 48, 60, SKIN.blush, 0.42);
    p.soft(1236, 580, 82, 38, SKIN.shade, 0.85); p.soft(1426, 572, 62, 36, SKIN.shade, 0.8); p.soft(1336, 570, 30, 40, SKIN.shade, 0.5);
    p.soft(1310, 470, 130, 56, SKIN.light, 0.7); p.soft(1448, 650, 32, 32, SKIN.light, 0.5); p.soft(1360, 880, 52, 26, SKIN.light, 0.45);
    if (pump) p.soft(1310, 660, 260, 330, '#e0402a', 0.42);
    stubble(p);
    p.fill(brush([[1172, 462], [1220, 424], [1290, 404], [1350, 412], [1410, 446], [1470, 462], [1490, 520]], 24, { from: 0.4, to: 0.3 }), SKIN.shade, 0.6);
  });
  nose(p);
  const st = {
    calm: ['easy', {}], closed: ['shut', {}], smug: ['easy', { lift: 5, tilt: -3 }], grit: ['narrow', { tilt: 17, lift: -5 }], shout: ['open', { tilt: 18, lift: -3 }],
    hurt: ['hurt', { lift: 5, tilt: -6 }], ko: ['shut', { lift: 8 }], shock: ['wide', { lift: 22, tilt: -6 }],
  }[face] || ['easy', {}];
  const opts = { easy: { top: 15, low: 13 }, narrow: { top: 13, low: 11 }, open: { top: 19, low: 14 }, wide: { top: 29, low: 18 } }[st[0]];
  if (opts) { openEye(p, NEAR, { ...opts, look: face === 'calm' ? 2 : 6 }); openEye(p, FAR, { ...opts, look: face === 'calm' ? 0 : 3 }); } else shutEyes(p, st[0] === 'hurt');
  brows(p, st[1]);
  mouth(p, face);
  if (pump) {
    p.brush([[1200, 470], [1214, 496], [1206, 520]], 7, '#a8402f', {}, 0.8); p.brush([[1214, 496], [1232, 506]], 5, '#a8402f', {}, 0.8); p.brush([[1420, 480], [1432, 500], [1424, 516]], 6, '#a8402f', {}, 0.7);
  }
  hair(p);
}

export const MAX_FRAME = { cx: 1310, cy: 700, top: 270, chin: 966 };
