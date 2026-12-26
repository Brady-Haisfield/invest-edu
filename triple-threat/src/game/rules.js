/**
 * Numbers that shape the whole game.
 *
 * World units: the screen shows 640 x 360 of them, the ground is y = 0 and y
 * points up. Time is counted in ticks, 60 per second.
 */
export const VIEW = { w: 640, h: 360 };
export const STAGE = { w: 1120, edge: 90, spread: 540, start: 118 }; // `edge` leaves room to be knocked down without falling off the screen

export const GRAVITY = 0.62;
export const ROUND_SECONDS = 60;
export const WINS_NEEDED = 2;
export const MAX_ROUNDS = 5;

export const METER = { max: 100, power: 50, super: 100, deal: 0.1, take: 0.08 };
export const POWER_TICKS = 480;
export const RACE = { damage: 1.08, speed: 1.1, armor: 200, take: 0.7 };  // shrugs off one hit every `armor` ticks
export const GOD = { heal: 0.3 };
export const BOW_REST = 210; // ticks before the same fighter can be made to bow again

/** Every extra hit of a combo hurts a little less. */
export const SCALING = [1, 1, 0.88, 0.78, 0.68, 0.58, 0.5, 0.42, 0.36];
export const MAX_JUGGLE = 3;

export const ROSTER = {
  max: {
    name: 'MAX', title: 'THE TRIATHLETE', hp: 965, walk: 2.9, back: 2.3, dash: 7.6, jump: 12.5, leap: 3.6,
    moves: { neutral: 'discWheel', forward: 'bikeCharge', updown: 'butterfly' },
    power: { name: 'RACE MODE', blurb: 'Race suit on: faster, stronger, and shrugs off a hit every few seconds.' },
    super: { name: 'SWIM BIKE RUN', blurb: 'A whole triathlon, straight through the opponent.' },
    quote: 'THAT WAS JUST THE WARM-UP LAP.',
  },
  brady: {
    name: 'BRADY', title: 'THE GOD', hp: 1030, walk: 3.1, back: 2.6, dash: 8, jump: 13.2, leap: 3.8,
    moves: { neutral: 'thunderbolt', forward: 'bowDown', updown: 'ascend' },
    power: { name: 'GOD MODE', blurb: 'Halo, robe and golden glow. Heals slowly, and everyone must bow.' },
    super: { name: 'JUDGMENT DAY', blurb: 'The sky goes dark, the opponent bows, and Brady smites them.' },
    quote: 'YOU MAY RISE... NOW.',
  },
  jon: {
    name: 'JON', title: 'THE ANGLER', hp: 1020, walk: 3.2, back: 2.6, dash: 8.2, jump: 12.9, leap: 3.9,
    moves: { neutral: 'castHook', forward: 'tackle', updown: 'flyCast' },
    power: { name: 'HEAVY LINE', blurb: 'The line reaches the whole screen and cannot be blocked.' },
    super: { name: 'CATCH OF THE DAY', blurb: 'Hooks the opponent, then drops a giant fish on them.' },
    quote: "SHOULD'VE SEEN THE ONE THAT GOT AWAY.",
  },
};
export const FIGHTERS = Object.keys(ROSTER);

/** Shared items that drop in mid-round. `ticks` = how long the effect lasts. */
export const PICKUPS = {
  shake: { name: 'PROTEIN SHAKE', effect: '+12% HEALTH', heal: 0.12 },
  energy: { name: 'ENERGY DRINK', effect: '+35 POWER', meter: 35 },
  glove: { name: 'POWER GLOVE', effect: 'DAMAGE UP', ticks: 360, damage: 1.3 },
  kicks: { name: 'WINGED KICKS', effect: 'SPEED UP', ticks: 360, speed: 1.28 },
  shield: { name: 'SHIELD', effect: 'BLOCKS ONE HIT' },
};
export const PICKUP_GAP = [640, 1000]; // ticks between drops
export const PICKUP_LIFE = 620;

/** The rare one: ends the round, so at most one falls in a match. `chance` = share of drops that are the can. */
export const CAN = { name: 'FROTH BROS UNITE', chance: 0.13 };

/** Small repeatable random generator, so a match replays the same from the same seed. */
export class Dice {
  constructor(seed = 1) { this.s = seed >>> 0; }
  next() {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  chance(p) { return this.next() < p; }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
}
