/** One fighter: position, health, power, and which drawing is showing. What they are doing lives in states.js. */
import { Controls } from './controls.js';
import { MOVES } from './moves.js';
import { GOD, GRAVITY, METER, POWER_TICKS, RACE, ROSTER } from './rules.js';
import { sheet } from './sheet.js';

/** Index of the drawing showing `at` ticks into an animation. */
export function drawingAt({ frames, len, loop, fit }, at, span) {
  let t = Math.max(0, at);
  if (fit && span) t = Math.min(len - 1, t * len / span);
  else if (loop) t %= len;
  let i = frames.length - 1;
  while (i > 0 && frames[i].at > t) i--;
  return i;
}

const FRICTION = 0.84;

export class Fighter {
  /**
   * @param {string} id    one of FIGHTERS
   * @param {0|1} side     0 = starts on the left
   * @param {boolean} alt  second set of colours, for mirror matches
   */
  constructor(id, side, alt = false) {
    this.id = id; this.side = side; this.alt = alt;
    this.stats = ROSTER[id];
    this.controls = new Controls();
    this.wins = 0;
    this.meter = 0; // carries over between rounds
    this.reset(0, side ? -1 : 1);
  }

  /** Fresh start of a round. */
  reset(x, face) {
    Object.assign(this, {
      x, y: 0, vx: 0, vy: 0, face,
      hp: this.stats.hp, power: 0, armor: 0, bowRest: 0,
      buffs: { glove: 0, kicks: 0, shield: false },
      safe: 0,          // ticks during which nothing can hit
      combo: 0,         // hits taken without getting back to normal
      hurtFor: 0,       // damage taken in that combo
      juggle: 0,
      move: null,       // entry in MOVES while attacking
      touched: null,    // what the move ran into: 'hit', 'block' or 'shrug'
      hits: 0, gap: 0,  // hits left in the move, ticks until the next one
      heading: 0,       // direction of a jump or dash
      stun: 0,
      grip: null,       // the fighter this one is holding, hooking or dragging
      holder: null,     // and the other way round
      ko: false, low: false,
    });
    this.controls.clear();
    this.enter('free', 'idle');
  }

  /* --------------------------------------------------------------- timeline */

  enter(state, anim, span) {
    this.state = state;
    this.t = -1;
    if (anim) this.play(anim, span);
  }

  /** Start an animation. `span` stretches hit and block reactions to the time they last. */
  play(anim, span = 0) {
    this.anim = anim; this.span = span; this.at = -1; this.seen = -1; this.fresh = false;
  }

  /** Keep an animation running, starting it only when it is not already playing. */
  show(anim) { if (this.anim !== anim) this.play(anim); }

  /** Move the clock forward one tick. */
  advance() {
    this.t++; this.at++;
    const i = this.index;
    this.fresh = i !== this.seen; // did a new drawing just come up?
    this.seen = i;
  }

  get timeline() { return this.sheetOf(this.anim); }
  get index() { return drawingAt(this.timeline, this.at, this.span); }
  get frame() { return this.timeline.frames[this.index]; }
  get finished() { return this.at >= (this.span || this.timeline.len); }
  /** True on the tick a move lets go of something. */
  get releases() { return this.fresh && this.frame.go; }

  /** Any animation of the look he has right now, playing or not. */
  sheetOf(anim) { return sheet(this.id, this.power > 0)[anim]; }

  /** Back to standing around, ready for the next command. */
  relax() { this.move = null; this.enter('free'); this.show(this.controls.now.down ? 'crouch' : 'idle'); }

  /* --------------------------------------------------------------- movement */

  faceTo(foe) { if (Math.abs(foe.x - this.x) > 6) this.face = foe.x > this.x ? 1 : -1; }

  slide() { this.x += this.vx; this.vx = Math.abs(this.vx) < 0.1 ? 0 : this.vx * FRICTION; }

  /** One tick of falling or flying. Returns true on landing. */
  fall(pull = GRAVITY) {
    this.x += this.vx; this.y += this.vy; this.vy -= pull;
    if (this.y > 0 || this.vy > 0) return false;
    this.y = this.vy = 0;
    return true;
  }

  /** Take someone by the collar, or by the hook. */
  hold(foe) { this.grip = foe; foe.holder = this; foe.vx = foe.vy = 0; foe.move = null; }
  letGo() { if (this.grip) { this.grip.holder = null; this.grip = null; } }

  /* --------------------------------------------------------------- geometry */

  /** A box [x0, y0, x1, y1] in front of the fighter, placed in the world. */
  place([x0, y0, x1, y1]) {
    const a = this.x + x0 * this.face, b = this.x + x1 * this.face;
    return [Math.min(a, b), this.y + y0, Math.max(a, b), this.y + y1];
  }

  /** Where a hand, foot or the rod tip is right now. */
  point(name) { const [x, y] = this.frame.tips[name]; return [this.x + x * this.face, this.y + y]; }

  get bodies() { return this.frame.body.map(b => this.place(b)); }
  /** Middle of the chest. */
  get heart() { return this.point('ch'); }

  /** The part of the world this fighter's current move reaches, or null. */
  get reach() {
    const { move, frame } = this;
    if (!move || !frame.hit) return null;
    if (move.area) return this.place(move.area);
    if (!move.tip) return null;
    const [x, y] = frame.tips[move.tip], from = Math.min(frame.tips.ch[0], x - 26);
    return this.place([from, y - move.tall, x + move.ext, y + move.tall]);
  }

  /* ------------------------------------------------------------- conditions */

  get alive() { return this.hp > 0; }
  get airborne() { return this.y > 0.5; }
  get powered() { return this.power > 0; }
  get racing() { return this.id === 'max' && this.powered; }
  get damage() { return (this.racing ? RACE.damage : 1) * (this.buffs.glove > 0 ? 1.3 : 1); }
  get speed() { return (this.racing ? RACE.speed : 1) * (this.buffs.kicks > 0 ? 1.28 : 1); }
  /** Trying to block: with the button, or by holding away from the opponent. */
  guards(foe) { return this.controls.now.block || (this.controls.dir !== 0 && this.controls.dir === (this.x < foe.x ? -1 : 1)); }

  gain(amount) { this.meter = Math.max(0, Math.min(METER.max, this.meter + amount)); }
  heal(amount) { this.hp = Math.min(this.stats.hp, this.hp + amount); }

  /** Power-ups, pickups and other things that run out. */
  wearOff(m) {
    if (this.safe > 0) this.safe--;
    if (this.bowRest > 0) this.bowRest--;
    if (this.armor > 0) this.armor--;
    for (const k of ['glove', 'kicks']) if (this.buffs[k] > 0) this.buffs[k]--;
    if (this.power > 0 && this.alive) {
      if (this.id === 'brady') this.heal(GOD.heal);
      if (--this.power === 0) m.emit('powerdown', { who: this });
    }
  }

  empower(m) {
    this.power = POWER_TICKS;
    this.armor = 0;
    m.emit('transform', { who: this });
  }

  /** The special move for the direction being held. */
  specialFor(foe) {
    const { up, down, dir } = this.controls.aim.special, { moves } = this.stats;
    if (up || down) return MOVES[moves.updown];
    return MOVES[dir === (this.x < foe.x ? 1 : -1) ? moves.forward : moves.neutral];
  }
}
