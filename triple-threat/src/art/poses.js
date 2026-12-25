/**
 * Key poses. Names are shared by all fighters; "max.jab" overrides "jab" for Max.
 * Hand targets are measured from the base of the neck, feet from the ground
 * under the fighter. See STANCE in rig.js for what each field means.
 */
import { pose, STANCE } from './rig.js';

const CROUCH = pose({ p: [-6, 47], ln: 20, cv: 10, na: [16, -12], fa: [36, -8], nl: [-30, 0, -26], fl: [27, 0, 0] });
const AIR = pose({ p: [0, 96], ln: 4, na: [4, -26], fa: [32, -6], nl: [-14, 12, -40], fl: [14, 26, -30], face: 'grit' });

/** Feet for a shuffling walk, phase 0..1. */
function walkFeet(phase, reach = 17) {
  const foot = (base, ph, flat) => {
    const u = ((ph % 1) + 1) % 1;
    if (u < 0.6) return [base + reach - 2 * reach * (u / 0.6), 0, flat];
    const k = (u - 0.6) / 0.4;
    return [base - reach + 2 * reach * (k * k * (3 - 2 * k)), Math.sin(k * Math.PI) * 9, flat - 18 + 26 * k];
  };
  return { nl: foot(-29, phase + 0.5, -10), fl: foot(25, phase, 0) };
}

/** Both feet turned out, for poses that face the viewer. */
const SQUARE = { hy: 88, cy: 88, nk: -1, nflip: true };
const KNEELING = { nl: [-32, -4, -165], fl: [-25, -4, -165] };

function runLegs(phase) {
  const a = phase * Math.PI * 2;
  const leg = t => {
    const s = Math.sin(t), c = Math.cos(t);
    return [s * 36, Math.max(0, c) * 24, -20 - s * -18 - Math.max(0, c) * 25];
  };
  return { nl: leg(a), fl: leg(a + Math.PI) };
}

export const POSES = {
  /* ------------------------------------------------------------- standing */
  stance: STANCE,
  'max.stance': pose({ na: [18, -9], fa: [36, -5], p: [-3, 82], ln: 8 }),
  'brady.stance': pose({ na: [-3, -31], nh: 'open', nha: 28, fa: [45, -20], fh: 'open', fha: 12, p: [-3, 87], ln: 0, cv: 2, nl: [-24, 0, -10], fl: [22, 0, 0] }),
  'jon.stance': pose({ na: [-2, -30], fa: [40, -17], ln: 4, p: [-3, 83] }),

  crouch: CROUCH,
  'brady.crouch': pose({ na: [2, -26], nh: 'open', nha: 30, fa: [42, -14], fh: 'open', fha: 20 }, CROUCH),
  squat: pose({ p: [-4, 62], ln: 16, na: [-2, -34], fa: [24, -34], nl: [-28, 0, -20], fl: [25, 0, 0] }),
  dash: pose({ p: [8, 78], ln: 24, cv: 4, na: [4, -28], fa: [36, -10], nl: [-46, 5, -52], fl: [34, 7, 6], face: 'grit', sway: 0.8 }),
  hop: pose({ p: [-8, 84], ln: -10, na: [12, -16], fa: [36, -8], nl: [-32, 9, -14], fl: [32, 4, 12], sway: -0.5 }),

  /* ------------------------------------------------------------------ air */
  rise: AIR,
  peak: pose({ p: [0, 98], na: [10, -20], fa: [38, 2], nl: [-15, 36, -34], fl: [20, 42, -24] }, AIR),
  drop: pose({ p: [0, 95], na: [-30, 6], ne: -1, fa: [40, 12], nl: [-13, 15, -24], fl: [17, 11, -14], sway: -0.6 }, AIR),
  tuck: pose({ p: [0, 88], ln: 34, cv: 30, hd: [0, 0, 16], na: [22, -34], fa: [30, -36], nl: [4, 58, -40], fl: [16, 63, -36], face: 'grit' }),

  /* -------------------------------------------------------------- normals */
  jab0: pose({ p: [-5, 83], cy: 66, fa: [22, -14], na: [14, -12] }),
  jab1: pose({ p: [5, 82], cy: 40, ln: 9, fa: [76, -4], fha: 0, na: [12, -11], nl: [-31, 0, -26], fl: [32, 0, 0], face: 'grit' }),
  cross0: pose({ p: [-6, 82], cy: 82, na: [-26, -14], fa: [32, -8] }),
  cross1: pose({ p: [12, 80], hy: 4, cy: -32, ln: 15, na: [80, -4], nha: 0, fa: [2, -18], nl: [-36, 0, -46], fl: [33, 0, 0], face: 'shout', sway: 0.6 }),

  'max.heavy0': pose({ p: [-8, 86], cy: 72, ln: -10, cv: -8, na: [-31, 40], nha: 96, fa: [-12, 48], fha: 110, ne: -1, fe: -1, face: 'grit', nl: [-28, 0, -20], fl: [28, 8, 10] }),
  'max.heavy1': pose({ p: [12, 72], cy: 30, ln: 36, cv: 14, na: [48, -36], fa: [53, -32], nl: [-36, 0, -44], fl: [36, 0, 0], face: 'shout', front: ['fa', 'na'], sway: 0.7 }),
  'brady.heavy0': pose({ p: [-9, 80], cy: 88, ln: -6, na: [-30, -18], nh: 'open', nha: 40, fa: [40, -8], fh: 'open', fha: 60, face: 'closed' }),
  'brady.heavy1': pose({ p: [17, 72], hy: 8, cy: -20, ln: 13, na: [80, -6], nh: 'open', nha: 62, fa: [-20, -22], fh: 'open', fha: 200, nl: [-44, 0, -40], fl: [38, 0, 0], face: 'grit', sway: 0.7 }),
  'jon.heavy0': pose({ p: [-8, 82], cy: 80, ln: -8, na: [-36, 18], ne: -1, fa: [36, -6], prop: { type: 'rod', ang: 146, len: 84, bow: -5, under: 'na' }, face: 'grit' }),
  'jon.heavy1': pose({ p: [12, 78], hy: 6, cy: -14, ln: 16, na: [58, -10], fa: [-4, -26], prop: { type: 'rod', ang: -9, len: 84, bow: 12, under: 'na' }, nl: [-36, 0, -42], fl: [34, 0, 0], face: 'shout', sway: 0.6 }),

  kick0: pose({ p: [-2, 88], hy: 18, cy: 44, ln: -6, na: [2, -26], fa: [30, -6], nl: [16, 50, -46], fl: [5, 0, 0], front: ['nl', 'na'], face: 'grit' }),
  kick1: pose({ p: [4, 90], hy: -6, cy: 12, ln: -26, cv: 4, na: [-26, -30], fa: [24, -6], nl: [76, 100, 74], fl: [2, 0, -8], front: ['nl', 'na'], face: 'shout', sway: 0.5 }),
  lunge0: pose({ p: [4, 86], hy: 14, cy: 36, ln: -2, na: [4, -24], fa: [32, -8], nl: [22, 46, -20], fl: [9, 0, 0], front: ['nl', 'na'] }),
  lunge1: pose({ p: [18, 84], hy: -6, cy: 14, ln: -20, na: [-22, -28], fa: [26, -8], nl: [100, 74, 82], fl: [6, 0, -14], front: ['nl', 'na'], face: 'shout', sway: 0.7 }),

  low0: pose({ fa: [22, -18], na: [12, -14] }, CROUCH),
  low1: pose({ p: [2, 46], cy: 40, ln: 24, fa: [72, -16], fha: -4, na: [12, -12], face: 'grit' }, CROUCH),
  sweep0: pose({ p: [-8, 44], fl: [20, 8, -10], na: [4, -20] }, CROUCH),
  sweep1: pose({ p: [-12, 38], ln: -4, cv: 14, naw: [-36, 12], nh: 'flat', nha: 180, fa: [26, -14], nl: [-24, 0, -30], fl: [68, 3, 14], face: 'grit' }, CROUCH),

  airpunch0: pose({ na: [-24, 12], ne: -1, fa: [30, 0], nl: [-16, 40, -34], fl: [18, 44, -24] }, AIR),
  airpunch1: pose({ hy: 10, cy: -14, ln: 24, na: [48, -46], fa: [4, -10], nl: [-24, 38, -44], fl: [14, 48, -30], face: 'shout', sway: -0.6 }, AIR),
  airkick0: pose({ nl: [-14, 46, -40], fl: [22, 52, -20], ln: 6 }, AIR),
  airkick1: pose({ p: [0, 98], hy: 10, cy: 30, ln: -16, na: [-22, -28], fa: [26, -16], nl: [-10, 54, -50], fl: [62, 44, 34], face: 'shout', front: ['fl', 'na'], sway: -0.6 }, AIR),

  /* --------------------------------------------------------------- throws */
  grab: pose({ p: [10, 80], ln: 18, cy: 34, na: [42, -16], nh: 'claw', fa: [54, -12], fh: 'claw', nl: [-32, 0, -34], fl: [34, 0, 0], face: 'grit' }),
  heave: pose({ p: [2, 78], ln: -12, cv: -8, cy: 82, na: [-28, 44], nha: 88, nh: 'open', fa: [22, 48], fha: 88, fh: 'open', ne: -1, fe: 1, face: 'shout', nl: [-30, 0, 0], fl: [28, 0, 0] }),
  toss: pose({ p: [10, 72], ln: 34, cv: 14, cy: 10, na: [50, -30], nh: 'open', fa: [56, -28], fh: 'open', nl: [-36, 0, -44], fl: [36, 0, 0], face: 'shout', sway: 0.7 }),

  /* ------------------------------------------------------------- defending */
  guard: pose({ p: [-9, 82], ln: -4, cy: 34, na: [23, 6], fa: [31, 10], face: 'grit', front: ['fa', 'na'] }),
  guardHit: pose({ p: [-15, 81], ln: -11, cy: 30, na: [19, 4], fa: [26, 8], face: 'hurt', front: ['fa', 'na'], sway: -0.4 }),
  guardLow: pose({ p: [-10, 45], ln: 10, na: [24, 2], fa: [32, 6], face: 'grit', front: ['fa', 'na'] }, CROUCH),
  guardLowHit: pose({ p: [-15, 44], ln: 4, na: [20, 0], fa: [28, 4], face: 'hurt', front: ['fa', 'na'] }, CROUCH),

  hitHigh: pose({ p: [-10, 83], ln: -14, cv: -14, hd: [-4, 1, -24], na: [-22, -26], nh: 'open', fa: [22, -28], fh: 'open', face: 'hurt', sway: -0.8 }),
  hitGut: pose({ p: [-15, 79], ln: 30, cv: 26, hd: [2, -2, 8], na: [20, -40], fa: [26, -34], nh: 'open', fh: 'open', nl: [-32, 0, -20], fl: [24, 0, 8], face: 'hurt', front: ['fa', 'na'], sway: 0.6 }),
  hitLow: pose({ p: [-12, 45], ln: -6, cv: -6, hd: [-3, 0, -18], na: [-16, -22], fa: [20, -24], nh: 'open', fh: 'open', face: 'hurt' }, CROUCH),
  reel1: pose({ p: [-18, 81], ln: -28, cv: -14, hd: [-4, 0, -20], na: [-34, 4], nh: 'open', fa: [18, 14], fh: 'open', nl: [-38, 0, -10], fl: [20, 10, 24], face: 'hurt', sway: -1 }),

  launch: pose({ p: [0, 88], ln: -12, cv: -18, hd: [-3, 0, -18], rot: 38, na: [18, 18], nh: 'open', fa: [36, 22], fh: 'open', ne: -1, nl: [10, 18, -40], fl: [30, 28, -26], face: 'hurt', sway: -1 }),
  sail: pose({ p: [0, 72], ln: -8, cv: -14, hd: [-2, 0, -14], rot: 74, na: [22, 26], nh: 'open', fa: [38, 26], fh: 'open', ne: -1, nl: [4, 4, -44], fl: [22, 14, -30], face: 'hurt', sway: -1 }),
  crash: pose({ p: [0, 17], ln: 4, cv: 10, hy: 14, cy: 12, rot: 86, na: [6, -40], nh: 'open', fa: [30, 26], fh: 'open', nl: [2, -52, -40], fl: [30, -32, -30], face: 'hurt' }),
  lying: pose({ p: [0, 13], ln: 0, cv: 2, hd: [0, 0, -4], rot: 90, hy: 14, cy: 12, na: [2, -50], nh: 'open', nha: -80, ne: -1, fa: [4, 40], fh: 'open', nl: [0, -70, -40], fl: [20, -60, -30], face: 'ko' }),
  rollup: pose({ p: [-10, 26], ln: -34, cv: 24, naw: [-52, 10], nh: 'flat', nha: 180, fa: [26, -28], nl: [24, 0, 0], fl: [36, 8, 10], face: 'grit' }),
  kneel: pose({ p: [-10, 42], ln: 26, cv: 14, na: [24, -40], fa: [32, -26], nl: [-40, 5, -58], fl: [20, 0, 0], face: 'grit' }),

  tumble: pose({ p: [0, 84], ln: 12, cv: 10, na: [-24, -30], nh: 'open', fa: [38, -10], fh: 'open', nl: [-16, 22, -40], fl: [24, 28, -20], face: 'hurt' }),

  /* ------------------------------------------------------- special states */
  hooked: pose({ p: [-6, 82], ln: 30, cv: -34, hd: [-4, 2, -30], cy: 40, na: [-38, -20], nh: 'open', fa: [-24, -16], fh: 'open', ne: -1, nl: [-46, 4, -52], fl: [-16, 3, -46], face: 'shock', sway: 0.9 }),
  shock: pose({ p: [0, 86], hy: 80, cy: 84, ln: 0, cv: 0, na: [-46, 20], nh: 'open', fa: [48, 22], fh: 'open', ne: -1, nl: [-26, 6, -30], fl: [28, 6, -30], nk: -1, nflip: true, face: 'shock' }),
  awe: pose({ p: [-12, 80], ln: -10, cv: -6, na: [24, -10], nh: 'open', nha: 84, fa: [38, 2], fh: 'open', fha: 76, face: 'shock' }),
  drop1: pose({ ...KNEELING, p: [10, 51], ln: 2, cv: 8, na: [24, -8], nh: 'open', nha: 80, fa: [36, 2], fh: 'open', fha: 74, face: 'shock' }),
  worship: pose({ ...KNEELING, p: [2, 48], ln: 14, cv: 8, na: [44, 6], nh: 'open', nha: 44, fa: [52, 14], fh: 'open', fha: 48, ne: 1, face: 'closed' }),
  bow: pose({ ...KNEELING, p: [-22, 32], ln: 74, cv: 26, hd: [2, -3, 24], naw: [62, 6], nh: 'flat', nha: 0, ne: -1, faw: [70, 7], fh: 'flat', fha: 0, fe: -1, face: 'closed' }),
  slump: pose({ p: [-6, 80], ln: 16, cv: 26, hd: [1, -1, 20], na: [-6, -54], fa: [24, -52], nl: [-22, 0, 0], fl: [18, 0, 0], face: 'closed' }),

  /* ------------------------------------------------------------- Max moves */
  'max.toss0': pose({ p: [-10, 78], cy: 104, ln: -4, na: [-48, -22], nh: 'grip', fa: [34, 2], prop: { type: 'plate', r: 13 }, face: 'grit' }),
  'max.toss1': pose({ p: [14, 76], hy: 6, cy: -20, ln: 18, na: [74, -8], nh: 'open', nha: 6, fa: [-18, -20], nl: [-38, 0, -46], fl: [36, 0, 0], face: 'shout', sway: 0.8 }),
  'max.lift0': pose({ ...SQUARE, p: [0, 48], tl: 0.82, ln: 4, cv: 6, hd: [0, 0, 10], naw: [-22, 31], faw: [24, 31], nh: 'grip', fh: 'grip', nha: -90, fha: -90, nl: [-26, 0, 0], fl: [26, 0, 0], prop: { type: 'barbell', half: 50, r: 18, under: 'na' }, front: ['fa', 'na'], face: 'grit' }),
  'max.lift1': pose({ ...SQUARE, p: [0, 76], ln: 2, cv: 0, na: [-19, -10], fa: [23, -10], nh: 'grip', fh: 'grip', nha: 90, fha: 90, nl: [-25, 0, 0], fl: [25, 0, 0], prop: { type: 'barbell', half: 50, r: 18, under: 'na' }, front: ['fa', 'na'], face: 'grit' }),
  'max.lift2': pose({ ...SQUARE, p: [0, 90], ln: 0, cv: 0, na: [-24, 50], fa: [26, 50], nh: 'grip', fh: 'grip', nha: 90, fha: 90, ne: -1, nl: [-22, 0, 0], fl: [22, 0, 0], prop: { type: 'barbell', half: 50, r: 18, under: 'na' }, front: ['fa', 'na'], face: 'shout' }),
  'max.rush0': pose({ p: [-8, 72], ln: 20, cy: 56, na: [4, -28], fa: [36, -20], nh: 'grip', fh: 'grip', prop: { type: 'ram' }, face: 'grit' }),
  'max.strain0': pose({ ...SQUARE, p: [0, 46], tl: 0.82, ln: 4, cv: 6, hd: [0, 0, 10], naw: [-26, 30], faw: [28, 30], nh: 'grip', fh: 'grip', nha: -90, fha: -90, nl: [-29, 0, 0], fl: [29, 0, 0], front: ['fa', 'na'], face: 'grit' }),
  'max.strain1': pose({ ...SQUARE, p: [0, 64], ln: 2, cv: 0, na: [-25, 6], fa: [29, 6], nh: 'grip', fh: 'grip', nha: 90, fha: 90, ne: -1, nl: [-31, 0, 0], fl: [31, 0, 0], front: ['fa', 'na'], face: 'grit' }),
  'max.strain2': pose({ ...SQUARE, p: [0, 86], ln: 0, cv: 0, na: [-28, 50], fa: [30, 50], nh: 'grip', fh: 'grip', nha: 90, fha: 90, ne: -1, nl: [-29, 0, 0], fl: [29, 0, 0], front: ['fa', 'na'], face: 'shout' }),
  'max.slam': pose({ p: [14, 66], hy: 20, cy: 26, ln: 42, cv: 14, na: [44, -40], fa: [52, -36], nh: 'grip', fh: 'grip', nl: [-38, 0, -48], fl: [38, 0, 0], front: ['fa', 'na'], face: 'shout', sway: 0.9 }),
  'max.flex0': pose({ ...SQUARE, p: [0, 76], tl: 0.9, ln: 3, na: [-16, -38], fa: [20, -38], nl: [-26, 0, 0], fl: [26, 0, 0], ne: 1, fe: -1, front: ['fa', 'na'], face: 'grit' }),
  'max.flex1': pose({ ...SQUARE, p: [0, 88], ln: -2, na: [-38, 20], fa: [42, 20], nh: 'fist', fh: 'fist', nha: 60, fha: 120, ne: -1, fe: 1, nl: [-26, 0, 0], fl: [26, 0, 0], front: ['fa', 'na'], face: 'shout' }),
  'max.win': pose({ ...SQUARE, p: [0, 92], ln: 0, cv: 0, na: [-15, -29], nh: 'thumb', nha: 6, fa: [25, -29], fh: 'thumb', fha: 174, ne: 1, fe: -1, nl: [-15, 0, 0], fl: [15, 0, 0], front: ['fa', 'na'], face: 'smug' }),
  'max.intro': pose({ ...SQUARE, p: [0, 91], ln: 2, na: [-4, -27], nh: 'fist', nha: 0, fa: [21, -27], fh: 'open', fha: 178, fe: -1, nl: [-17, 0, 0], fl: [17, 0, 0], front: ['na', 'fa'], face: 'grit' }),

  /* ----------------------------------------------------------- Brady moves */
  'brady.decree0': pose({ p: [-5, 88], ln: -6, cv: -4, cy: 74, na: [-31, 48], nh: 'open', nha: 100, ne: -1, fa: [16, -34], fh: 'open', fha: 200, fe: 1, face: 'closed' }),
  'brady.decree1': pose({ p: [4, 85], ln: 4, cv: -6, hd: [0, 0, -8], cy: 10, na: [64, -10], nh: 'open', nha: -22, fa: [-20, -34], fh: 'open', fha: 200, nl: [-30, 0, -20], fl: [28, 0, 0], face: 'grit', sway: 0.4 }),
  'brady.bolt0': pose({ p: [-4, 88], ln: -6, cv: -6, hd: [0, 0, -10], cy: 78, na: [-29, 50], nh: 'point', nha: 92, ne: -1, fa: [36, -24], fh: 'open', fha: 10, face: 'closed' }),
  'brady.bolt1': pose({ p: [8, 82], hy: 10, cy: -8, ln: 10, na: [74, 2], nh: 'point', nha: -4, fa: [-18, -24], nl: [-34, 0, -34], fl: [32, 0, 0], face: 'grit', sway: 0.5 }),
  'brady.ascend0': pose({ p: [-4, 58], ln: 16, cv: 12, na: [26, -22], fa: [10, -20], nh: 'open', fh: 'open', nha: 50, fha: 120, fe: -1, nl: [-22, 0, -26], fl: [20, 0, -10], front: ['fa', 'na'], face: 'closed' }),
  'brady.ascend1': pose({ p: [0, 94], hy: 60, cy: 74, ln: -4, cv: -6, hd: [0, 0, -12], na: [-34, 44], nh: 'open', nha: 104, fa: [38, 44], fh: 'open', fha: 76, ne: -1, nl: [-6, 12, -62], fl: [8, 18, -56], face: 'closed', sway: 1 }),
  'brady.float': pose({ p: [0, 94], hy: 80, cy: 86, ln: -4, cv: -6, hd: [0, 0, -12], na: [-50, 4], nh: 'open', nha: 168, fa: [54, 6], fh: 'open', fha: 14, ne: -1, nl: [-6, 10, -58], fl: [9, 16, -52], face: 'closed', sway: 0.6 }),
  'brady.smite': pose({ p: [2, 92], hy: 30, cy: 14, ln: 10, na: [54, -26], nh: 'open', nha: -40, fa: [-22, 6], fh: 'open', fha: 150, fe: -1, nl: [-14, 12, -58], fl: [12, 18, -50], face: 'shout', sway: 0.8 }),
  'brady.win': pose({ ...SQUARE, p: [0, 93], ln: -3, cv: -4, hd: [0, 0, -8], na: [-25, 34], nh: 'claw', nha: 56, fa: [30, 35], fh: 'claw', fha: 124, ne: -1, fe: 1, nl: [-13, 0, 0], fl: [13, 0, 0], front: ['fa', 'na'], face: 'closed' }),
  'brady.intro': pose({ ...SQUARE, p: [0, 93], ln: -2, na: [-50, -42], nh: 'open', nha: 222, fa: [56, -42], fh: 'open', fha: -42, fe: -1, nl: [-12, 0, 0], fl: [12, 0, 0], face: 'closed' }),

  /* ------------------------------------------------------------- Jon moves */
  'jon.cast0': pose({ p: [-12, 80], ln: -14, cy: 84, na: [-36, 20], ne: -1, fa: [36, 4], prop: { type: 'rod', ang: 146, len: 100, bow: -8, under: 'na' }, fl: [28, 7, 14], face: 'grit' }),
  'jon.cast1': pose({ p: [12, 78], hy: 10, cy: 0, ln: 16, na: [56, 2], fa: [20, -26], prop: { type: 'rod', ang: 14, len: 100, bow: 8, under: 'na' }, nl: [-36, 0, -42], fl: [34, 0, 0], face: 'shout', sway: 0.7 }),
  'jon.hold': pose({ p: [4, 78], cy: 34, ln: 4, na: [42, -10], fa: [44, -19], prop: { type: 'rod', ang: 28, len: 100, bow: -12, under: 'na' }, nl: [-32, 0, -20], fl: [32, 0, 0], front: ['fa', 'na'], face: 'grit' }),
  'jon.reel0': pose({ p: [-8, 74], cy: 46, ln: -14, na: [30, -12], fa: [36, -20], prop: { type: 'rod', ang: 58, len: 100, bow: -30, under: 'na' }, nl: [-34, 0, -10], fl: [34, 0, 10], front: ['fa', 'na'], face: 'grit' }),
  'jon.reel1': pose({ p: [-11, 73], cy: 46, ln: -18, na: [29, -10], fa: [38, -11], prop: { type: 'rod', ang: 62, len: 100, bow: -34, under: 'na' }, nl: [-34, 0, -10], fl: [34, 0, 12], front: ['fa', 'na'], face: 'grit' }),
  'jon.fly0': pose({ p: [-8, 66], ln: 14, cy: 74, na: [-26, -30], fa: [34, -10], prop: { type: 'rod', ang: 206, len: 92, bow: 6, under: 'na' }, face: 'grit' }),
  'jon.fly1': pose({ p: [6, 88], ln: -8, cy: 14, na: [45, 32], fa: [10, -28], prop: { type: 'rod', ang: 62, len: 100, bow: 10, under: 'na' }, nl: [-28, 0, -34], fl: [28, 0, 0], face: 'shout', sway: -0.4 }),
  'jon.fly2': pose({ p: [10, 72], ln: 30, cy: 0, na: [54, -26], fa: [6, -24], prop: { type: 'rod', ang: -28, len: 100, bow: 22, under: 'na' }, nl: [-36, 0, -44], fl: [36, 0, 0], face: 'shout', sway: 0.8 }),
  'jon.yank': pose({ p: [-16, 74], ln: -28, cv: -8, cy: 60, na: [24, 14], fa: [33, 6], prop: { type: 'rod', ang: 108, len: 100, bow: -40, under: 'na' }, nl: [-38, 0, 0], fl: [30, 0, 18], front: ['fa', 'na'], face: 'shout', sway: -0.8 }),
  'jon.raise': pose({ ...SQUARE, p: [0, 92], ln: -3, na: [-29, 44], ne: -1, fa: [44, 12], fh: 'fist', fha: 98, fe: 1, prop: { type: 'rod', ang: 84, len: 96, bow: -8, under: 'na' }, nl: [-16, 0, 0], fl: [16, 0, 0], front: ['fa', 'na'], face: 'smug' }),
  'jon.win': pose({ ...SQUARE, p: [0, 93], ln: -2, na: [-24, -30], ne: 1, fa: [46, 20], fh: 'grip', fha: 80, prop: { type: 'catch', ang: 118, len: 96, under: 'na' }, nl: [-15, 0, 0], fl: [15, 0, 0], front: ['fa', 'na'], face: 'smug' }),
  'jon.intro': pose({ p: [0, 92], hy: 60, cy: 74, ln: 0, na: [14, -20], fa: [26, -28], prop: { type: 'rod', ang: 64, len: 96, bow: 0, under: 'na' }, nl: [-16, 0, 0], fl: [16, 0, 0], front: ['fa', 'na'], face: 'calm' }),
};

/* ------------------------------------------------ poses made by a function */

export function lookupPose(fighter, name) {
  if (typeof name === 'object') return name;
  const ps = POSES[`${fighter}.${name}`] || POSES[name];
  if (!ps) throw new Error(`Unknown pose "${name}" for ${fighter}`);
  return ps;
}

/** Breathing stance, phase 0..1. */
export function idlePose(fighter, phase) {
  const s = lookupPose(fighter, 'stance');
  const a = phase * Math.PI * 2;
  const dip = (1 - Math.cos(a)) / 2;
  const bounce = { max: 2.6, brady: 1.5, jon: 2 }[fighter];
  const lag = Math.sin(a - 0.8);
  return pose({
    p: [s.p[0] + Math.sin(a) * 0.6, s.p[1] - dip * bounce],
    ln: s.ln + dip * 1.4, cv: s.cv + dip * 1.2,
    na: [s.na[0] + lag * 0.7, s.na[1] - lag * 1.4], fa: [s.fa[0] + lag * 0.9, s.fa[1] - lag * 1.7],
    sway: lag * 0.25,
  }, s);
}

/** Gentle hover used for Brady's God Mode idle, phase 0..1. */
export function hoverPose(phase) {
  const a = phase * Math.PI * 2, s = Math.sin(a);
  return pose({
    p: [0, 97 + s * 3], hy: 50, cy: 66, ln: -2, cv: -2, hd: [0, 0, -4],
    na: [-26, -26 + s * 2], nh: 'open', nha: 215 - s * 8, fa: [44, -16 + s * 3], fh: 'open', fha: 24 + s * 8,
    nl: [-15, 14 + s * 3, -54], fl: [10, 20 + s * 2, -46], face: 'calm', sway: 0.45 + s * 0.3,
  });
}

export function walkPose(fighter, phase) {
  const s = lookupPose(fighter, 'stance');
  const bob = Math.abs(Math.sin(phase * Math.PI * 2));
  return pose({ ...walkFeet(phase), p: [s.p[0] + 1, s.p[1] - 1 + bob * 2.4], ln: s.ln + 3, na: [s.na[0], s.na[1] - bob * 1.5], fa: [s.fa[0], s.fa[1] - bob * 1.5], sway: 0.35 }, s);
}

/** Running cycle that keeps the upper body of another pose. */
export function runPose(base, phase) {
  const bob = Math.abs(Math.sin(phase * Math.PI * 2));
  return pose({ ...runLegs(phase), p: [base.p[0], base.p[1] + 4 + bob * 5] }, base);
}

export const TACKLE = pose({ p: [6, 74], hy: -10, cy: -44, ln: 40, cv: 4, hd: [2, 0, -14], na: [16, -34], fa: [-26, -24], face: 'grit', sway: 1 });
export const RUSH = pose({ p: [4, 76], cy: 50, ln: 24, cv: 2, na: [8, -26], fa: [38, -18], nh: 'grip', fh: 'grip', prop: { type: 'ram' }, front: ['fa', 'na'], face: 'shout', sway: 0.9 });
