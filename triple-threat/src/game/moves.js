/**
 * What every move does. Timing comes from the animation (see art/anims.js):
 * drawings marked `hit` can connect, drawings marked `go` release something.
 *
 * dmg     damage on hit
 * stun    ticks the victim reels          guard  ticks they are stuck when blocking
 * push    how hard the victim slides      stop   ticks everything freezes on impact
 * level   mid | low (block crouching) | high (block standing)
 * react   animation the victim plays      knock  [vx, vy] sends the victim flying
 * tip     limb that hits: nh/fh hands, nf/ff feet; ext = reach past it, tall = half height
 * area    fixed box [x0, y0, x1, y1] in front of the fighter instead of a limb
 * step    distance moved forward during the wind-up
 * bursts  event sent out at the moment of release
 * leaves  shot left behind at the end of a charge
 * chain   move that follows when the button is pressed again
 */
const HAND = { ext: 16, tall: 12 }, FOOT = { ext: 17, tall: 14 };

export const MOVES = {
  /* ------------------------------------------------------------- everyone */
  jab: { anim: 'jab', dmg: 32, stun: 15, guard: 10, push: 4.6, stop: 5, tip: 'fh', ...HAND, react: 'hitHigh', chain: 'cross', normal: true },
  cross: { anim: 'cross', dmg: 42, stun: 19, guard: 12, push: 5, stop: 6, tip: 'nh', ...HAND, react: 'hitHigh', step: 14, chain: 'heavy', normal: true },
  heavy: { anim: 'heavy', dmg: 74, stun: 27, guard: 16, push: 9.5, stop: 9, tip: 'nh', ext: 16, tall: 18, react: 'stagger', step: 18, normal: true, big: true },
  kick: { anim: 'kick', dmg: 56, stun: 20, guard: 13, push: 7, stop: 7, tip: 'nf', ...FOOT, react: 'hitHigh', normal: true },
  lunge: { anim: 'lunge', dmg: 68, stun: 22, guard: 15, push: 9, stop: 8, tip: 'nf', ...FOOT, react: 'hitGut', step: 38, normal: true, big: true },
  low: { anim: 'low', dmg: 30, stun: 15, guard: 10, push: 4.6, stop: 5, tip: 'fh', ...HAND, react: 'hitGut', level: 'low', crouch: true, chain: 'low', normal: true },
  sweep: { anim: 'sweep', dmg: 60, stun: 20, guard: 15, push: 5, stop: 8, tip: 'ff', ext: 17, tall: 12, knock: [2.4, 4.6], level: 'low', crouch: true, normal: true, big: true },
  airpunch: { anim: 'airpunch', dmg: 52, stun: 21, guard: 14, push: 5, stop: 7, tip: 'nh', ext: 15, tall: 20, react: 'hitHigh', level: 'high', air: true, normal: true },
  airkick: { anim: 'airkick', dmg: 58, stun: 22, guard: 15, push: 6, stop: 8, tip: 'ff', ext: 16, tall: 18, react: 'hitHigh', level: 'high', air: true, normal: true },
  grab: { anim: 'grab', grab: true, dmg: 108, area: [4, 40, 62, 150] },

  /* ------------------------------------------------------------------ Max */
  discWheel: { name: 'DISC WHEEL', blurb: 'Hurls a spinning race wheel across the screen.', anim: 'special1', special: true, shot: 'wheel' },
  bikeCharge: { name: 'BIKE CHARGE', blurb: 'Jumps on his race bike and rides straight into them.', anim: 'special2', special: true, state: 'charge', leaves: 'bike', speed: 7.8, reach: 32, dmg: 80, guard: 18, push: 9, stop: 10, area: [8, 12, 84, 150], knock: [6.4, 6], big: true },
  butterfly: { name: 'BUTTERFLY', blurb: 'Bursts out of the water. Beats jump-ins.', anim: 'special3', special: true, bursts: 'surge', safe: 11, dmg: 84, guard: 18, push: 8, stop: 11, area: [-52, 60, 62, 262], knock: [1.8, 11.6], big: true },

  /* ---------------------------------------------------------------- Brady */
  thunderbolt: { name: 'THUNDERBOLT', blurb: 'Calls lightning down on the opponent.', anim: 'special1', special: true, shot: 'bolt' },
  bowDown: { name: 'BOW DOWN', blurb: 'A golden wave that forces them to their knees.', anim: 'special2', special: true, shot: 'wave' },
  ascend: { name: 'ASCEND', blurb: 'Rises to the heavens in a pillar of light.', anim: 'special3', special: true, state: 'ascend', safe: 14, dmg: 33, hits: 3, every: 6, guard: 14, push: 6, stop: 5, area: [-46, -260, 58, 190], knock: [1.2, 9.4], big: true },

  /* ------------------------------------------------------------------ Jon */
  castHook: { name: 'CAST AND HOOK', blurb: 'Hooks them and reels them in.', anim: 'special1', special: true, state: 'cast', shot: 'hook' },
  tackle: { name: 'TACKLE', blurb: 'Shoulder first, straight through them.', anim: 'special2', special: true, state: 'charge', speed: 8.6, reach: 27, dmg: 76, guard: 17, push: 9, stop: 10, area: [6, 40, 52, 160], knock: [5.6, 6.6], big: true },
  flyCast: { name: 'FLY CAST', blurb: 'Whips the rod overhead. Snags jumpers.', anim: 'special3', special: true, safe: 8, dmg: 54, stun: 24, guard: 14, push: 8, stop: 8, area: [6, 70, 74, 200], react: 'hitHigh', snag: [10, 104, 196, 330] },

  /* --------------------------------------------------------------- supers */
  swimBikeRun: { anim: 'super', super: true, state: 'triathlon', freeze: 48 },
  judgmentDay: { anim: 'super', super: true, state: 'judge', freeze: 40 },
  catchOfTheDay: { anim: 'super', super: true, state: 'bigCast', freeze: 46 },
};
export const SUPERS = { max: 'swimBikeRun', brady: 'judgmentDay', jon: 'catchOfTheDay' };

/** Hits that do not come straight from a fighter's body. */
export const HITS = {
  wheel: { dmg: 66, stun: 21, guard: 15, push: 7, stop: 8, react: 'hitGut', chip: true },
  bolt: { dmg: 88, stun: 26, guard: 15, push: 4, stop: 9, react: 'shock', chip: true, big: true },
  wave: { dmg: 36, stun: 92, guard: 15, push: 5, stop: 7, react: 'bow', chip: true },
  waveAgain: { dmg: 46, stun: 24, guard: 15, push: 8, stop: 8, react: 'stagger', chip: true },
  hook: { dmg: 40, stun: 60, guard: 14, push: 4, stop: 7, react: 'hooked', chip: true },
  slam: { dmg: 112, stop: 12, knock: [1.5, 5], big: true, sure: true },
  swim: { dmg: 88, stun: 58, guard: 20, push: 9, stop: 9, react: 'stagger', chip: true, big: true, super: true },
  bike: { dmg: 98, stun: 58, guard: 20, push: 10, stop: 11, react: 'stagger', chip: true, big: true, super: true },
  finish: { dmg: 124, guard: 26, push: 11, stop: 18, knock: [7, 8], chip: true, big: true, super: true },
  judgment: { dmg: 58, guard: 12, push: 1, stop: 3, react: 'smitten', chip: true, big: true, super: true },
  judgmentEnd: { dmg: 74, guard: 20, push: 6, stop: 14, knock: [3.4, 10], chip: true, big: true, super: true },
  fish: { dmg: 310, guard: 24, push: 7, stop: 18, react: 'squash', chip: true, big: true, super: true, sure: true },
  toss: { dmg: 108, stop: 8, knock: [3, 4.4], big: true, sure: true },
};
/** Share of a special's damage that gets through a block. */
export const CHIP = 0.12;
