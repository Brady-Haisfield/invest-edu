/**
 * Jon's head. Sketch space, about 1000 units tall, y pointing down.
 * Sketched facing left; FRAME.flip turns him to face right.
 */
import { blob, brush, ellipse, seeded } from '../ink.js';
import { comb, grow, paintLocks } from '../hair.js';

const SKIN = { base: '#f3bfa3', shade: '#d08d74', deep: '#a65f4d', light: '#ffe3d0', blush: '#e5685f', ink: '#552620' };
const HAIR = { base: '#5b3f2d', dark: '#38251a', mid: '#7b583f', light: '#ab8160', ink: '#23150e' };
const BROW = '#8f684b';
const LIP = { base: '#cc7672', dark: '#a04f50', light: '#e9a29b' };
const FINE = '#94493c';
const BEARD = '#a87556';

const FACE = blob([
  [1030, 330], [984, 412], [958, 490], [948, 560], [944, 620], [938, 680], [933, 740], [935, 800], [944, 870], [956, 930], [974, 988], [1000, 1044], [1034, 1094],
  [1076, 1132], [1130, 1152], [1190, 1154], [1252, 1144], [1322, 1118], [1390, 1074], [1444, 1010], [1476, 936], [1494, 860], [1500, 760], [1490, 640], [1450, 480], [1400, 340], [1200, 300],
]);
const EAR = blob([[1494, 730], [1520, 694], [1558, 668], [1582, 688], [1588, 738], [1572, 794], [1546, 842], [1514, 872], [1484, 872], [1472, 846], [1482, 800]]);

/** Swept up off the forehead and back over the ears. */
const SIDES = blob([
  [1050, 346], [1006, 392], [970, 470], [954, 550], [946, 640], [926, 664], [902, 636], [884, 594], [872, 548], [882, 506], [876, 470], [904, 438], [916, 398], [936, 350], [990, 300],
  [1250, 250], [1480, 300], [1518, 346], [1560, 380], [1598, 424], [1622, 474], [1632, 528], [1654, 556], [1640, 584], [1634, 618], [1604, 654], [1574, 676], [1540, 690], [1512, 712], [1500, 752],
  [1484, 742], [1474, 690], [1460, 610], [1438, 520], [1408, 430], [1392, 380], [1240, 360],
]);
const WAVE = blob([
  [1040, 356], [1000, 340], [962, 322], [946, 288], [962, 250], [990, 218], [1032, 196], [1080, 184], [1130, 172], [1178, 164], [1226, 152], [1282, 156], [1336, 170], [1390, 188], [1438, 218], [1474, 258],
  [1494, 304], [1502, 344], [1478, 364], [1440, 380], [1410, 402], [1390, 384], [1346, 364], [1296, 352], [1240, 356], [1188, 350], [1146, 336], [1100, 346], [1066, 356],
]);
// guide curves, root to tip
const FAR_SIDE = [
  [[1046, 350], [992, 372], [932, 420], [880, 486]], [[1014, 384], [962, 424], [910, 488], [876, 556]], [[982, 440], [944, 484], [906, 552], [886, 616]], [[960, 510], [938, 556], [920, 610], [918, 660]],
];
const NEAR_SIDE = [
  [[1404, 380], [1470, 350], [1546, 376], [1606, 440], [1644, 540]], [[1406, 412], [1474, 394], [1544, 430], [1600, 506], [1632, 596]], [[1416, 456], [1476, 450], [1534, 496], [1580, 572], [1600, 652]],
  [[1430, 508], [1478, 514], [1522, 560], [1554, 622], [1564, 680]], [[1446, 570], [1480, 584], [1508, 628], [1524, 668], [1528, 696]], [[1462, 630], [1478, 660], [1490, 700], [1498, 746]],
];
const UPSWEEP = [
  [[1044, 352], [990, 326], [958, 284], [980, 224]], [[1070, 350], [1020, 304], [1006, 240], [1048, 190]], [[1104, 344], [1068, 286], [1068, 222], [1116, 174]], [[1146, 338], [1122, 276], [1134, 210], [1184, 160]],
  [[1194, 348], [1176, 280], [1196, 208], [1248, 152]], [[1246, 354], [1236, 284], [1260, 212], [1312, 160]], [[1298, 354], [1296, 290], [1324, 222], [1374, 180]], [[1346, 362], [1354, 300], [1384, 240], [1432, 210]],
  [[1386, 380], [1404, 322], [1434, 274], [1474, 250]], [[1408, 400], [1438, 356], [1470, 322], [1500, 312]],
];

/** Curls that escape below the ear. */
const NAPE = [
  [1560, 740, 60, 120, 34, 40, 110, 0.4], [1580, 780, 80, 120, 34, 50, 130, 0.5], [1556, 830, 70, 110, 34, 50, 140, 0.4], [1530, 860, 88, 110, 36, 40, 120, 0.3], [1508, 880, 100, 90, 34, 30, 90, 0.25],
].map(([x, y, dir, len, w, wave, curl, lit], i) => ({ pts: grow(x, y, dir, len, { wave, turns: 1.1, phase: i * 2, curl }), w, lit }));

/** Loose ends around the outline. */
const WISPS = [
  [1420, 210, 20, 90, 9, 10, 60], [1450, 236, 40, 80, 8, 10, 80], [1000, 212, 150, 70, 8, 10, -60], [1600, 470, 70, 80, 14, 20, -70], [1626, 560, 30, 44, 14, 10, -60], [1606, 610, 60, 60, 16, 20, -90], [894, 470, 140, 50, 12, 20, -60], [886, 560, 120, 60, 12, 20, -70],
].map(([x, y, dir, len, w, wave, curl]) => ({ pts: grow(x, y, dir, len, { wave, curl }), w, lit: 0.4 }));

function sides(p) {
  p.stroke(SIDES, HAIR.ink, 14); p.fill(SIDES, HAIR.base);
  p.within(SIDES, () => {
    p.soft(1470, 640, 90, 190, HAIR.dark, 0.9); p.soft(950, 560, 70, 150, HAIR.dark, 0.8);
    comb(p, FAR_SIDE, HAIR, { per: 9, w: 9, seed: 2, shine: 0.45, glow: 0.45 });
    comb(p, NEAR_SIDE, HAIR, { per: 11, w: 10, seed: 3, shine: 0.52, band: 0.18, glow: 0.7 });
    p.fill(brush([[1040, 372], [1200, 392], [1400, 408], [1500, 372], [1530, 356]], 34, { from: 0.6 }), HAIR.ink, 0.45);
  });
}

function hair(p) {
  paintLocks(p, WISPS, HAIR, { edge: 3, strands: 2 });
  sides(p);
  p.stroke(WAVE, HAIR.ink, 13); p.fill(WAVE, HAIR.base);
  p.within(WAVE, () => {
    p.soft(1220, 366, 260, 60, HAIR.dark, 0.9);
    comb(p, UPSWEEP, HAIR, { per: 12, w: 10, seed: 6, shine: 0.6, band: 0.16, glow: 0.8 });
  });
}

function brows(p, { lift = 0, tilt = 0 } = {}) {
  const far = [[952, 606], [980, 590], [1014, 590], [1054, 602], [1084, 622]], near = [[1160, 616], [1192, 598], [1240, 591], [1296, 594], [1350, 606], [1376, 614]];
  const move = (pts, inner, reach) => pts.map(([x, y]) => [x, y - lift + tilt * (1 - Math.min(1, Math.abs(x - inner) / reach))]);
  const f = move(far, 1084, 120), n = move(near, 1160, 180);
  p.fill(brush(f, 17, { from: 0.1, to: 0.45, peak: 0.6 }), BROW, 0.85);
  p.fill(brush(n, 20, { from: 0.45, to: 0.05, peak: 0.35 }), BROW, 0.9);
  // sparse, fair brow hairs
  for (const [pts, d] of [[f, -1], [n, 1]]) for (let i = 1; i < pts.length - 1; i++) { const [x, y] = pts[i]; p.brush([[x - d * 14, y + 5], [x, y - 2], [x + d * 18, y - 5]], 4, '#6d4a34', {}, 0.5); }
}

const FAR = { out: [982, 654], in: [1088, 672], iris: [1040, 656], r: 26 };
const NEAR = { in: [1192, 682], out: [1312, 678], iris: [1262, 666], r: 27 };
const LASH = '#4a2c22';

/** Blue-grey eyes under relaxed lids. */
function openEye(p, e, { top, low, look = 0 }) {
  const { out, in: inn, iris, r } = e, s = Math.sign(inn[0] - out[0]), w = Math.abs(inn[0] - out[0]);
  const mx = (out[0] + inn[0]) / 2, my = (out[1] + inn[1]) / 2;
  const lid = [out, [mx - s * w * 0.27, my - top * 0.82], [mx, my - top], [mx + s * w * 0.27, my - top * 0.66], inn];
  const ball = blob([...lid, [mx + s * w * 0.22, my + low * 0.9], [mx - s * w * 0.16, my + low]]);
  p.fill(ball, '#f6f3f2');
  p.within(ball, () => {
    const [x, y] = [iris[0] + look, iris[1]];
    p.fill(ellipse(x, y, r, r), '#2f4252'); p.fill(ellipse(x, y, r - 4, r - 4), '#62849c'); p.soft(x, y + 9, r - 6, r - 12, '#9fc0d4', 0.9);
    p.fill(ellipse(x, y, r * 0.42, r * 0.42), '#10151b'); p.fill(ellipse(x - 6, y - 9, 6, 6.4), '#ffffff');
    p.fill(brush(lid.map(([a, b]) => [a, b + 8]), 15), '#8b6f74', 0.42);
  });
  p.brush(lid, 10.5, LASH, { from: 0.4, to: 0.15, peak: 0.4 });
  p.brush([[out[0] + s * 12, my + low * 0.7], [mx, my + low + 1], [inn[0] - s * 14, my + low * 0.6]], 4, SKIN.deep, {}, 0.8);
  p.brush([[out[0] - s * 6, my - top * 0.55 - 6], [mx - s * 14, my - top - 17], [mx + s * 20, my - top - 14], [inn[0] - s * 2, my - top * 0.8]], 5, SKIN.deep, {}, 0.75);
}

function shutEyes(p, hurt) {
  if (hurt) {
    p.brush([[984, 640], [1036, 660], [1088, 664]], 11, LASH, { from: 0.4 }); p.brush([[992, 684], [1036, 672], [1088, 664]], 8, LASH, { from: 0.4 });
    p.brush([[1192, 672], [1250, 666], [1312, 644]], 11, LASH, { to: 0.4 }); p.brush([[1192, 672], [1250, 678], [1306, 694]], 8, LASH, { to: 0.4 });
    return;
  }
  p.soft(1036, 646, 58, 30, SKIN.light, 0.6); p.soft(1252, 652, 68, 32, SKIN.light, 0.6);
  p.brush([[984, 664], [1016, 680], [1052, 682], [1086, 672]], 9, LASH, { from: 0.3 }); p.brush([[1194, 682], [1230, 694], [1276, 694], [1312, 678]], 9.5, LASH, { to: 0.3 });
  p.brush([[984, 640], [1024, 624], [1064, 632], [1088, 652]], 5, SKIN.deep, {}, 0.6); p.brush([[1190, 664], [1226, 640], [1276, 638], [1316, 660]], 5, SKIN.deep, {}, 0.6);
}

function nose(p) {
  p.within(FACE, () => {
    // light catches the far side and tip; the near side falls into shadow
    p.fill(blob([[1140, 610], [1146, 700], [1152, 770], [1180, 800], [1202, 826], [1194, 856], [1164, 858], [1140, 800], [1124, 720], [1116, 640]]), SKIN.shade, 0.5);
    p.soft(1106, 730, 22, 110, SKIN.light, 0.95); p.soft(1098, 812, 38, 32, SKIN.light, 0.8);
    p.soft(1110, 830, 76, 50, SKIN.blush, 0.4); p.soft(1124, 880, 70, 24, SKIN.shade, 0.75);
  });
  p.brush([[1098, 640], [1092, 700], [1078, 756], [1060, 800], [1052, 828], [1062, 846], [1080, 850]], 6.4, FINE, { from: 0.1, to: 0.5, peak: 0.75 });
  p.brush([[1072, 848], [1096, 862], [1122, 858], [1142, 848]], 7, FINE, { from: 0.3, to: 0.3 });
  p.fill(ellipse(1158, 846, 19, 7.4, -0.12), SKIN.ink); p.fill(ellipse(1068, 846, 9, 4.6, 0.6), SKIN.ink, 0.85);
  p.brush([[1186, 796], [1202, 820], [1198, 848], [1176, 860]], 7, FINE, { from: 0.1, to: 0.4 });
}

function mouth(p, face) {
  if (face === 'shout' || face === 'hurt' || face === 'shock') {
    const o = blob([[1030, 946], [1070, 926], [1100, 932], [1144, 926], [1214, 950], [1206, 1004], [1166, 1044], [1108, 1052], [1056, 1022]]);
    p.fill(o, '#521619');
    p.within(o, () => { p.fill(ellipse(1118, 1040, 56, 30), '#c4524f'); if (face !== 'shock') p.fill(blob([[1026, 930], [1110, 922], [1220, 936], [1214, 968], [1110, 962], [1036, 966]]), '#fbf6ef'); });
    p.stroke(o, LIP.dark, 9); p.stroke(o, SKIN.ink, 4);
    return;
  }
  if (face === 'grit') {
    const o = blob([[1028, 944], [1080, 932], [1140, 934], [1214, 952], [1206, 988], [1140, 1000], [1080, 994], [1038, 974]]);
    p.fill(o, '#fbf6ef'); p.stroke(o, LIP.dark, 11); p.stroke(o, SKIN.ink, 5);
    p.brush([[1034, 958], [1110, 964], [1210, 970]], 4.6, SKIN.ink, { from: 0.6, to: 0.6 });
    for (const x of [1058, 1086, 1114, 1142, 1172]) p.brush([[x, 938], [x + 1, 992]], 2.6, SKIN.ink, { from: 0.6, to: 0.4 }, 0.7);
    return;
  }
  const up = face === 'smug' ? 14 : 0;
  p.fill(blob([[1028, 950], [1054, 932], [1076, 924], [1096, 931], [1116, 926], [1154, 938], [1216, 961 - up], [1160, 962], [1108, 960], [1072, 954]]), LIP.dark, 0.85);
  const low = blob([[1032, 952], [1074, 955], [1110, 960], [1162, 962], [1212, 963 - up], [1186, 984], [1148, 1000], [1106, 1004], [1070, 996], [1044, 974]]);
  p.fill(low, LIP.base);
  p.within(low, () => { p.soft(1096, 978, 44, 15, LIP.light, 0.95); p.soft(1130, 1004, 70, 13, LIP.dark, 0.6); });
  p.brush([[1028, 950], [1074, 953], [1110, 960], [1162, 962], [1216, 961 - up]], 7, SKIN.ink, { from: 0.25, to: 0.3 });
  p.brush([[1066, 1020], [1106, 1032], [1156, 1022]], 7, SKIN.shade, {}, 0.95);
}

/** @param {import('../ink.js').Pen} p */
export function drawJon(p, face, { line = false } = {}) {
  paintLocks(p, NAPE, HAIR, { edge: 7 });
  p.stroke(FACE, SKIN.ink, 13);
  p.stroke(EAR, SKIN.ink, 13); p.fill(EAR, SKIN.base);
  p.within(EAR, () => {
    p.soft(1530, 780, 70, 120, SKIN.blush, 0.6);
    p.brush([[1500, 730], [1540, 692], [1566, 704], [1564, 756], [1538, 814]], 9, SKIN.deep, { from: 0.2 }, 0.85);
    p.brush([[1508, 760], [1530, 736], [1540, 762], [1518, 806], [1500, 818]], 16, SKIN.deep, {}, 0.65);
  });
  p.fill(FACE, SKIN.base);
  p.within(FACE, () => {
    p.fill(blob([[1400, 300], [1420, 480], [1430, 640], [1424, 800], [1390, 920], [1330, 1010], [1250, 1070], [1170, 1104], [1100, 1130], [1100, 1200], [1540, 1200], [1540, 300]]), SKIN.shade, 0.5);
    p.soft(1430, 820, 130, 290, SKIN.shade, 0.45);
    p.soft(1320, 800, 150, 120, SKIN.blush, 0.62); p.soft(966, 800, 78, 104, SKIN.blush, 0.55);
    p.soft(1036, 616, 90, 44, SKIN.shade, 0.55); p.soft(1250, 626, 110, 46, SKIN.shade, 0.6); p.soft(1138, 640, 36, 46, SKIN.shade, 0.5);
    p.soft(1140, 450, 170, 90, SKIN.light, 0.75); p.soft(1110, 1070, 80, 40, SKIN.light, 0.55); p.soft(1010, 740, 46, 40, SKIN.light, 0.5);
    // light stubble along the jaw and lip
    p.soft(1250, 1090, 190, 74, BEARD, 0.5, -0.36); p.soft(1130, 1140, 120, 40, BEARD, 0.45); p.soft(1400, 980, 90, 90, BEARD, 0.35); p.soft(1130, 902, 100, 26, BEARD, 0.35);
    const rnd = seeded(3);
    for (let i = 0; i < 260; i++) {
      const t = rnd(), x = 1070 + t * 400, y = 1146 - t * t * 220 - rnd() * rnd() * 110;
      p.fill(ellipse(x, y, 1.7, 2.6), '#7d5038', 0.38);
    }
    p.fill(brush([[1040, 344], [1130, 352], [1240, 366], [1340, 366], [1400, 392], [1440, 520], [1470, 640]], 30, { from: 0.4, to: 0.2 }), SKIN.shade, 0.5);
  });
  nose(p);
  const st = {
    calm: ['easy', {}], closed: ['shut', {}], smug: ['easy', { lift: 6, tilt: -4 }], grit: ['narrow', { tilt: 22, lift: -6 }], shout: ['open', { tilt: 24, lift: -4 }],
    hurt: ['hurt', { lift: 6, tilt: -8 }], ko: ['shut', { lift: 10 }], shock: ['wide', { lift: 28, tilt: -8 }],
  }[face] || ['easy', {}];
  const opts = { easy: { top: 21, low: 19 }, narrow: { top: 18, low: 15 }, open: { top: 26, low: 18 }, wide: { top: 38, low: 24 } }[st[0]];
  if (line) shades(p);
  else if (opts) { openEye(p, FAR, { ...opts, look: face === 'calm' ? 0 : -6 }); openEye(p, NEAR, { ...opts, look: face === 'calm' ? 0 : -8 }); } else shutEyes(p, st[0] === 'hurt');
  brows(p, st[1]);
  mouth(p, face);
  if (line) { sides(p); hat(p); }
  else hair(p);
}

/** Polarized fishing shades. */
function shades(p) {
  const far = blob([[958, 632], [1020, 624], [1090, 634], [1094, 668], [1066, 712], [1010, 716], [968, 688]]), near = blob([[1176, 640], [1250, 628], [1340, 634], [1352, 672], [1320, 722], [1246, 730], [1192, 700]]);
  p.brush([[1340, 652], [1420, 668], [1510, 700]], 18, '#14181f', { from: 0.8, to: 0.7 });
  p.brush([[1086, 646], [1134, 632], [1182, 648]], 14, '#14181f', { from: 0.8, to: 0.8 });
  for (const lens of [far, near]) {
    p.stroke(lens, '#0b0d12', 16); p.fill(lens, '#17324e');
    p.within(lens, () => {
      const [x0, y0, x1] = lens.box;
      p.soft((x0 + x1) / 2, y0 + 84, 110, 50, '#e2862f', 0.95); p.soft((x0 + x1) / 2, y0 + 20, 120, 40, '#2f7fd0', 0.9);
      p.brush([[x0 + 26, y0 + 66], [x0 + 60, y0 + 14]], 14, '#ffffff', { from: 0.6, to: 0.6 }, 0.6);
    });
  }
}

/** Lucky bucket hat with lures on the band. */
function hat(p) {
  const C = { base: '#a59a58', shade: '#7b7038', deep: '#575026', light: '#cfc588', ink: '#29250f' };
  const crown = blob([[950, 430], [958, 320], [990, 236], [1060, 184], [1180, 160], [1310, 160], [1424, 188], [1490, 252], [1530, 350], [1544, 450], [1240, 500]]);
  const brim = blob([[826, 566], [874, 482], [956, 424], [1100, 428], [1280, 436], [1450, 430], [1586, 440], [1676, 520], [1716, 612], [1624, 594], [1480, 556], [1270, 540], [1060, 536], [930, 556]]);
  p.stroke(crown, C.ink, 15); p.fill(crown, C.base);
  p.within(crown, () => {
    p.fill(blob([[1400, 150], [1440, 280], [1460, 490], [1600, 500], [1600, 150]]), C.shade, 0.8); p.soft(1120, 240, 160, 70, C.light, 0.8);
    p.fill(brush([[930, 410], [1100, 436], [1300, 442], [1560, 424]], 62, { from: 1, to: 1 }), C.deep);
    p.brush([[1030, 200], [1016, 300], [996, 380]], 6, C.deep, {}, 0.7); p.brush([[1376, 178], [1430, 280], [1454, 392]], 6, C.deep, {}, 0.7);
  });
  p.stroke(brim, C.ink, 15); p.fill(brim, C.base);
  p.within(brim, () => { p.fill(blob([[820, 580], [980, 508], [1260, 500], [1500, 516], [1730, 624], [1500, 620], [900, 600]]), C.shade, 0.85); p.brush([[880, 486], [1100, 448], [1420, 452], [1640, 498]], 8, C.light, {}, 0.8); });
  // lures
  const lure = (x, y, c1, c2, r) => { p.brush([[x + 26, y + 6], [x + 44, y + 22], [x + 30, y + 34]], 6, '#d9dde4', { from: 0.7, to: 0.4 }); const f = ellipse(x, y, 32, 14, r); p.stroke(f, C.ink, 8); p.fill(f, c1); p.within(f, () => p.fill(ellipse(x + 20, y, 20, 18), c2)); p.fill(ellipse(x - 17, y - 3, 4.6, 4.6), '#0e0e12'); };
  lure(1080, 418, '#e8432f', '#fff3e2', 0.1); lure(1210, 430, '#2f8fd8', '#ffe26a', -0.12); lure(1340, 422, '#f0b429', '#e8432f', 0.14);
}

export const JON_FRAME = { cx: 1230, cy: 760, top: 150, chin: 1150, flip: true };
