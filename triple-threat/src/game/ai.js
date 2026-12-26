/**
 * Computer opponents. They press the same buttons a person would, and only
 * react to what they saw a moment ago, so they can be fooled.
 */
import { noInput } from './controls.js';
import { Dice, METER, STAGE } from './rules.js';
import { STATES } from './states.js';

/**
 * delay   ticks before something is noticed     rest   ticks of doing little between ideas
 * attack  how often an idea is an attack        guard  chance to block something seen in time
 * combo   chance to follow up a hit             wits   chance to pick the right answer
 */
export const LEVELS = {
  easy: { name: 'EASY', delay: 21, rest: [10, 34], attack: 0.56, guard: 0.34, combo: 0.4, wits: 0.3, hurry: 0.45 },
  normal: { name: 'NORMAL', delay: 12, rest: [2, 13], attack: 0.77, guard: 0.68, combo: 0.82, wits: 0.7, hurry: 0.85 },
  hard: { name: 'HARD', delay: 7, rest: [0, 5], attack: 0.89, guard: 0.9, combo: 0.97, wits: 0.93, hurry: 1 },
};

/** Ideas are lists of [buttons, ticks]. "in" and "out" mean toward and away from the opponent. */
const DO = {
  jab: [['punch', 2], ['', 3]],
  heavy: [['in punch', 2], ['', 4]],
  kick: [['kick', 2], ['', 4]],
  lunge: [['in kick', 2], ['', 4]],
  low: [['down', 2], ['down punch', 2], ['down', 4]],
  sweep: [['down', 2], ['down kick', 2], ['down', 6]],
  grab: [['punch kick', 2], ['', 6]],
  dashIn: [['in', 2], ['', 2], ['in', 2], ['', 8]],
  dashOut: [['out', 2], ['', 2], ['out', 2], ['', 12]],
  hopIn: [['in up', 4], ['', 24], ['kick', 2], ['', 12]],
  hopPunch: [['in up', 4], ['', 26], ['punch', 2], ['', 12]],
  neutral: [['', 1], ['special', 2], ['', 6]],
  forward: [['in special', 2], ['', 6]],
  updown: [['down special', 2], ['', 6]],
  power: [['power', 2], ['', 4]],
  super: [['super', 2], ['', 4]],
};

/** What each fighter likes to do at a distance: [idea, weight], by range. */
const TASTE = {
  max: {
    far: [['neutral', 5], ['walk', 4], ['dashIn', 3], ['hopIn', 1]],
    mid: [['forward', 4], ['walk', 4], ['dashIn', 3], ['hopIn', 3], ['neutral', 2], ['lunge', 1]],
    near: [['jab', 5], ['heavy', 3], ['lunge', 3], ['grab', 3], ['sweep', 2], ['low', 2], ['kick', 2], ['updown', 1]],
    antiAir: 'updown',
  },
  brady: {
    far: [['neutral', 6], ['walk', 3], ['dashIn', 2], ['hopIn', 1]],
    mid: [['forward', 6], ['neutral', 3], ['walk', 2], ['hopIn', 2], ['dashIn', 2]],
    near: [['jab', 5], ['kick', 3], ['forward', 3], ['heavy', 2], ['lunge', 2], ['sweep', 2], ['low', 2], ['grab', 1], ['dashOut', 2]],
    antiAir: 'updown',
  },
  jon: {
    far: [['neutral', 5], ['walk', 5], ['dashIn', 3], ['hopIn', 1]],
    mid: [['neutral', 6], ['forward', 3], ['walk', 2], ['hopIn', 2], ['dashIn', 2]],
    near: [['jab', 5], ['heavy', 3], ['kick', 2], ['lunge', 2], ['sweep', 2], ['low', 2], ['forward', 2], ['grab', 2], ['dashOut', 1]],
    antiAir: 'updown',
  },
};
/** How far a move carries. Past that, get closer first. */
const REACH = { max: { forward: 290 }, brady: { forward: 240 }, jon: { neutral: 330, forward: 270 } };
/** What to do with a power-up while it lasts. */
const POWERED = { max: 'forward', brady: 'forward', jon: 'neutral' };
/** Best way to end a string of punches, by fighter. */
const FINISH = { max: ['updown', 'forward', 'forward'], brady: ['forward', 'neutral', 'updown'], jon: ['forward', 'neutral', 'forward'] };

/** States in which the opponent is out of reach of everything. */
const FLOORED = new Set(['flying', 'down', 'squashed', 'getup']);
/** The enormous things supers throw: hard to believe, so harder to block. */
const GIANT = new Set(['smite', 'fish']);

export class Brain {
  /** @param {'easy'|'normal'|'hard'} level */
  constructor(level = 'normal', seed = 7) {
    this.skill = LEVELS[level];
    this.dice = new Dice(seed);
    this.plan = [];
    this.memory = [];
    this.serial = 0;
    this.rest = 20;
    this.answers = new Map(); // one decision per attack or shot
  }

  /** @returns {Record<string, boolean>} buttons to hold this tick */
  next(m, f) {
    const foe = m.foe(f), { skill, dice } = this;
    this.#watch(m, foe);
    const { hurt, untouchable } = STATES[f.state];
    if (f.state === 'held' && f.t === 4 && dice.chance(skill.wits * 0.4)) return this.#press('punch kick', f, foe);
    if (!m.live || hurt || untouchable) { this.plan = []; this.rest = Math.min(this.rest, 8); return noInput(); }

    const seen = this.memory[0], dist = Math.abs(foe.x - f.x);
    if (['free', 'block', 'land'].includes(f.state)) {
      const guard = this.#defend(m, f, foe, seen, dist);
      if (guard) { this.plan = []; return this.#press(guard, f, foe); }
      if (f.state === 'block') { this.guarded = true; return this.#press('out', f, foe); }
    }
    // whoever just hit a raised guard is open for a moment
    if (this.guarded && f.state === 'free') {
      this.guarded = false;
      if (dist < 128 && foe.move && dice.chance(skill.wits)) { this.plan = [...DO[dice.pick(['jab', 'jab', 'low', 'grab'])]]; return this.#run(f, foe); }
    }
    // follow up what just connected
    if (f.state === 'attack' && f.move?.normal && f.touched && this.chained !== f.move + f.t && !this.plan.length) {
      this.chained = f.move + f.t;
      if (!f.frame.hit && this.string !== f.move) {
        this.string = f.move;
        if (dice.chance(skill.combo)) this.plan = this.#followUp(f);
      }
    }
    if (f.state === 'free') this.string = null;
    if (this.plan.length) return this.#run(f, foe);
    if (f.state !== 'free' && f.state !== 'land') return noInput();

    const helpless = seen && ['bow', 'hurt', 'shocked'].includes(seen.state) && foe.state === seen.state;
    if (this.rest > 0 && !(helpless && dice.chance(skill.hurry))) { this.rest--; return this.#idle(f, foe, dist); }
    this.rest = dice.int(...skill.rest);
    this.plan = this.#idea(m, f, foe, seen, dist, helpless);
    return this.#run(f, foe);
  }

  /** Keep a short memory of the opponent; only the oldest entry may be acted on. */
  #watch(m, foe) {
    if (foe.move && (foe.move !== this.lastMove || foe.t < this.lastT)) this.serial++;
    this.lastMove = foe.move; this.lastT = foe.t;
    this.memory.push({ state: foe.state, move: foe.touched ? null : foe.move, guard: foe.anim.startsWith('guard'), serial: this.serial, high: foe.airborne, vy: foe.vy, y: foe.y, x: foe.x });
    if (this.memory.length > this.skill.delay) this.memory.shift();
  }

  /** Decide once per threat. */
  #answer(key, decide) {
    if (!this.answers.has(key)) {
      if (this.answers.size > 40) this.answers.clear();
      this.answers.set(key, decide());
    }
    return this.answers.get(key);
  }

  #defend(m, f, foe, seen, dist) {
    if (!seen) return null;
    const { skill, dice } = this;
    const shot = m.shots.find(s => s.by === foe && !s.dead && !s.tame && s.t > skill.delay * 0.6 && (s.type === 'bolt' || s.type === 'smite' || s.type === 'fish' || (Math.abs(s.x - f.x) < 120 && s.phase !== 'in' && s.phase !== 'stuck')));
    if (shot) {
      const how = this.#answer(shot, () => dice.chance(skill.guard * (GIANT.has(shot.type) || shot.big ? 0.55 : 1)) ? (shot.type === 'bolt' && dice.chance(0.5) ? 'dodge' : (shot.type === 'wheel' || shot.type === 'wave') && dice.chance(0.3) ? 'hop' : 'block') : 'miss');
      if (how === 'dodge') return shot.t % 5 < 3 ? 'out' : '';
      if (how === 'hop' && Math.abs(shot.x - f.x) < 105 && f.state === 'free') return 'in up';
      if (how === 'block') return 'out';
    }
    if (seen.high && seen.vy < 5 && dist < 150 && f.state === 'free' && !seen.move?.grab) {
      const how = this.#answer(`air${seen.serial}|${Math.round(foe.vx)}|${foe.t > 60}`, () => dice.chance(skill.wits) ? 'swat' : dice.chance(skill.guard) ? 'block' : 'miss');
      if (how === 'swat' && dist < 135 && f.state === 'free') return this.memory.length % 2 ? 'down special' : 'down';
      if (how === 'block') return 'out';
    }
    // what flies through the air was judged above
    if (seen.move && !seen.move.grab && !seen.move.shot && seen.move.state !== 'bigCast' && dist < (seen.move.special || seen.move.super ? 320 : 190)) {
      const how = this.#answer(seen.serial, () => dice.chance(skill.guard * (seen.move.super ? 0.55 : 1)) ? (dice.chance(skill.wits) || !seen.move.level ? 'right' : 'wrong') : 'miss');
      if (how !== 'miss') return (seen.move.level === 'low') === (how === 'right') ? 'out down' : 'out';
    }
    return null;
  }

  #followUp(f) {
    const { dice } = this;
    if (f.meter >= METER.super && dice.chance(0.75)) return [...DO.super];
    if (f.move.chain && f.move.anim !== 'cross' && dice.chance(0.85)) return [...DO.jab];
    if (f.move.anim === 'cross' && dice.chance(0.5)) return [...DO.jab];
    return dice.chance(0.8) ? [...DO[dice.pick(FINISH[f.id])]] : [];
  }

  /** Something new to do. */
  #idea(m, f, foe, seen, dist, helpless) {
    const { skill, dice } = this, taste = TASTE[f.id];
    const item = m.pickup;
    if (helpless && dist < 330) return dist > 110 ? (dist > 190 ? [...DO.dashIn] : [['in', 8]]) : [...DO[dice.pick(['jab', 'heavy', 'jab', 'lunge'])]];
    if (item && item.y < 90 && Math.abs(item.x - f.x) < Math.abs(item.x - foe.x) + 30 && dice.chance(0.4 + skill.wits / 2)) return [[item.x > f.x === foe.x > f.x ? 'in' : 'out', Math.min(34, Math.ceil(Math.abs(item.x - f.x) / 3))]];
    if (seen?.guard && dist < 150 && dice.chance(skill.wits * 0.7)) return dist > 80 ? [['in', 8], ...DO.grab] : [...DO.grab]; // whoever hides behind a guard gets thrown
    if (FLOORED.has(foe.state)) { // nothing can hit them now: use the time
      if (f.meter >= METER.power && f.meter < 88 && !f.powered && dice.chance(0.35 + skill.wits * 0.4)) return [...DO.power];
      return dist > 185 ? [['in', dice.int(8, 18)]] : dist < 92 ? [['out', dice.int(6, 14)]] : [['', dice.int(4, 10)]];
    }
    if (f.meter >= METER.super && dist < 420 && !foe.airborne && dice.chance(0.25 + skill.wits * 0.35)) return [...DO.super];
    if (f.meter >= METER.power && f.meter < 88 && !f.powered && dist > 120 && dice.chance(0.3 + skill.wits * 0.2)) return [...DO.power];
    const wall = f.x < STAGE.edge + 60 || f.x > STAGE.w - STAGE.edge - 60;
    if (!dice.chance(skill.attack)) return dist < 130 && !wall ? [['out', dice.int(8, 22)]] : dice.chance(0.5) ? [['in', dice.int(6, 20)]] : [['', dice.int(4, 14)]];
    if (f.powered && dist > 120 && dice.chance(0.45)) return [...DO[POWERED[f.id]]];
    const list = dist > 290 ? taste.far : dist > 128 ? taste.mid : taste.near;
    const sum = list.reduce((t, [, w]) => t + w, 0);
    let roll = dice.next() * sum;
    const [pick] = list.find(([, w]) => (roll -= w) < 0) || list[0];
    if (pick === 'walk') return [['in', dice.int(10, 26)]];
    if (!f.powered && dist > (REACH[f.id][pick] ?? 999)) return [['in', dice.int(8, 18)]];
    // hop attacks only make sense when the arc lands on someone
    if (pick === 'hopIn' && (dist < 110 || dist > 260)) return [['in', 10]];
    return [...DO[pick]];
  }

  /** Between ideas: hold ground, shuffle a little. */
  #idle(f, foe, dist) {
    const k = this.rest % 24;
    if (dist > 210) return this.#press(k < 15 ? 'in' : '', f, foe);
    if (dist < 70) return this.#press(k < 10 ? 'out' : '', f, foe);
    return this.#press(k < 7 ? 'in' : k > 17 ? 'out' : '', f, foe);
  }

  #run(f, foe) {
    if (!this.plan.length) return noInput();
    const [buttons, ticks] = this.plan[0];
    if (ticks <= 1) this.plan.shift(); else this.plan[0] = [buttons, ticks - 1];
    return this.#press(buttons, f, foe);
  }

  #press(words, f, foe) {
    const out = noInput(), right = foe.x >= f.x;
    for (const w of words.split(' ')) {
      if (w === 'in') out[right ? 'right' : 'left'] = true;
      else if (w === 'out') out[right ? 'left' : 'right'] = true;
      else if (w) out[w] = true;
    }
    return out;
  }
}
