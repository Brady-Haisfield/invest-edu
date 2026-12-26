/** One match: two fighters, everything flying around them, the referee and the clock. No drawing, no sound. */
import { CHIP, HITS } from './moves.js';
import { BOW_REST, CAN, Dice, FIGHTERS, MAX_JUGGLE, MAX_ROUNDS, METER, PICKUPS, PICKUP_GAP, PICKUP_LIFE, RACE, ROUND_SECONDS, SCALING, STAGE, WINS_NEEDED } from './rules.js';
import { Fighter } from './fighter.js';
import { Froth } from './froth.js';
import { SHOTS } from './shots.js';
import { STATES } from './states.js';

const GAP = 50;          // how close two standing fighters can get
const THROW_RANGE = 90;  // generous, so that backing away does not always escape
const overlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

export class Match {
  /**
   * @param {{ids:[string,string], seed?:number, seconds?:number, practice?:boolean, pickups?:boolean}} o
   */
  constructor({ ids, seed = 1, seconds = ROUND_SECONDS, practice = false, pickups = true }) {
    this.dice = new Dice(seed);
    this.fighters = [new Fighter(ids[0], 0), new Fighter(ids[1], 1, ids[0] === ids[1])];
    Object.assign(this, { seconds, practice, usePickups: pickups, round: 0, results: [], events: [], clock: 0, canFell: false });
    this.#startRound();
  }

  /* ----------------------------------------------------------- information */

  foe(f) { return this.fighters[1 - f.side]; }
  /** Fighters can act and the clock runs. */
  get live() { return this.phase === 'fight'; }
  get middle() { return (this.fighters[0].x + this.fighters[1].x) / 2; }
  get winner() { const [a, b] = this.fighters; return a.wins === b.wins ? null : a.wins > b.wins ? a : b; }
  /** The shot a fighter still has out; most moves allow only one. */
  shotOf(f) { return this.shots.find(s => s.by === f && !s.dead && (s.type === 'wheel' || s.type === 'hook' || s.type === 'wave' || (s.type === 'bolt' && s.t < SHOTS.bolt.lock))); }

  touches(f, box) { return f.bodies.some(b => overlap(b, box)); }

  atWall(f, dir) {
    if (dir > 0 ? f.x >= STAGE.w - STAGE.edge - 1 : f.x <= STAGE.edge + 1) return true;
    const gap = (f.x - this.foe(f).x) * dir;
    return gap >= STAGE.spread - 1;
  }

  /** Is there something about to hit `f` that is worth raising the arms for? */
  threatens(foe, f) {
    const near = Math.abs(foe.x - f.x);
    if (foe.move && !foe.move.grab && !foe.touched && near < (foe.move.special || foe.move.super ? 300 : 175)) return true;
    return this.shots.some(s => s.by === foe && !s.dead && !s.tame && (s.type === 'bolt' || s.type === 'smite' || Math.abs(s.x - f.x) < 150));
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }
  launch(shot) { this.shots.push({ t: -1, dead: false, ...shot }); }
  /** Everything holds its breath while a super is announced. `friend`: id of someone joining in. */
  cutIn(who, length, friend = null) { this.cut = { who, t: 0, length, friend }; }

  /* ------------------------------------------------------------------- tick */

  /**
   * Advance one tick (1/60 s).
   * @param {[object, object]} inputs buttons held by each player, see controls.js
   * @returns {object[]} what happened, for sound and effects
   */
  step(inputs) {
    this.events = [];
    this.clock++;
    const frozen = !!this.cut || this.stop > 0;
    this.fighters.forEach((f, i) => f.controls.feed(inputs[i], frozen));
    if (this.cut) { if (++this.cut.t >= this.cut.length) this.cut = null; return this.events; }
    if (this.stop > 0) { this.stop--; return this.events; }
    if (this.slow > 0 && --this.slow % 3) return this.events;

    this.age++;
    if (this.froth) {
      this.froth.tick(this);
      if (this.froth?.busy) return this.events;
    }
    this.#referee();
    for (const f of this.fighters) { f.before = f.x; f.advance(); f.wearOff(this); }
    // whoever is holding someone moves first, so the one being held can follow
    const order = this.fighters[1].grip ? [1, 0] : [0, 1];
    for (const i of order) { const f = this.fighters[i]; STATES[f.state].tick(f, this); }
    this.#contact();
    for (const s of this.shots) { s.t++; if (!s.dead) SHOTS[s.type].tick(s, this); }
    this.shots = this.shots.filter(s => !s.dead);
    this.#makeRoom();
    this.#deliver();
    return this.events;
  }

  /* -------------------------------------------------------------- contact */

  /** Find everything that connects this tick, then resolve it, so both can hit at once. */
  #contact() {
    const found = [];
    for (const f of this.fighters) {
      const foe = this.foe(f), { move, frame } = f;
      if (!move || f.hits <= 0) continue;
      if (f.gap > 0) { f.gap--; continue; }
      if (move.snag && frame.hit && foe.airborne && ['air', 'flying'].includes(foe.state) && foe.safe <= 0 && foe.juggle < MAX_JUGGLE && this.touches(foe, f.place(move.snag))) { found.push(() => this.#snag(f, foe)); continue; }
      if (move.grab) { if (frame.hit) found.push(() => this.#grab(f, foe)); continue; }
      const reach = f.reach, at = reach && f.bodies && foe.bodies.find(b => overlap(b, reach));
      if (!at) continue;
      const x = (Math.max(at[0], reach[0]) + Math.min(at[2], reach[2])) / 2, y = (Math.max(at[1], reach[1]) + Math.min(at[3], reach[3])) / 2;
      const spot = move.tip ? [f.face > 0 ? Math.min(reach[2], at[2]) - 8 : Math.max(reach[0], at[0]) + 8, y] : [x, y];
      found.push(() => {
        const got = this.strike(f, foe, move, spot);
        if (!got) return;
        f.touched = got; f.hits--; f.gap = move.every || 0;
      });
    }
    for (const resolve of found) resolve();
  }

  #grab(f, foe) {
    if (f.hits <= 0 || !STATES[foe.state].throwable || foe.airborne || foe.safe > 0 || Math.abs(foe.x - f.x) > THROW_RANGE) return;
    f.hits = 0;
    if (foe.move?.grab || foe.controls.both('punch', 'kick')) { this.breakFree(f, foe); return; }
    f.hold(foe);
    f.move = null;
    foe.face = -f.face;
    f.enter('toss', 'toss');
    foe.enter('held', 'hitHigh');
    foe.controls.take('block'); // only a press from now on breaks the hold
    this.emit('grab', { who: f });
  }

  /** Two people had the same idea: both let go and stumble back. */
  breakFree(f, foe) {
    f.letGo();
    foe.y = 0;
    for (const [a, dir] of [[f, -f.face], [foe, f.face]]) { a.move = null; a.vx = dir * 7; a.enter('hurt', 'hitHigh', 16); }
    this.stop = 8;
    this.emit('clash', { x: (f.x + foe.x) / 2, y: 120 });
  }

  #snag(f, foe) {
    f.hold(foe);
    f.move = null; f.from = [foe.x, foe.y];
    f.enter('flySlam', 'flySlam');
    foe.enter('held', 'tumble');
    this.stop = 7;
    this.emit('hooked', { who: f, to: foe });
  }

  /** Judgment Day opens with an order. Only a raised guard or being in the air gets around it. */
  command(by, to) {
    this.emit('command', { who: by });
    const { guard, untouchable } = STATES[to.state];
    if (to.ko || untouchable || to.airborne || to.safe > 0 || (guard && to.guards(by))) return;
    Object.assign(to, { move: null, vx: 0, low: true, stun: 84 });
    to.enter('bow', 'bowIn');
  }

  /**
   * One thing hits one fighter.
   * @param {Fighter} by
   * @param {Fighter} to
   * @param {object} hit    entry of MOVES or HITS
   * @param {number[]} at   where the sparks fly
   * @param {object} [shot]
   * @returns {'hit'|'block'|'shrug'|null} null when it passed through
   */
  strike(by, to, hit, [x, y], shot = null) {
    const state = STATES[to.state];
    if (to.ko || !this.live) return null;
    if (!hit.sure && (state.untouchable || to.safe > 0 || (to.airborne && to.juggle >= MAX_JUGGLE))) return null;
    const dir = shot?.vx ? Math.sign(shot.vx) : to.x === by.x ? by.face : to.x > by.x ? 1 : -1;
    const spot = { who: by, to, x, y, dir, big: !!hit.big, kind: shot?.type || (hit.special ? 'special' : hit.tip?.[1] === 'f' ? 'kick' : 'punch') };
    const soft = !hit.sure && !hit.super;

    if (to.buffs.shield && !hit.sure) {
      to.buffs.shield = false; to.vx = dir * 3;
      this.#freeze(8);
      this.emit('shield', spot);
      return 'shrug';
    }
    if (this.#blocks(to, by, hit, state)) {
      if (hit.chip || hit.special) to.hp = Math.max(hit.super ? 0 : 1, to.hp - hit.dmg * CHIP * by.damage);
      to.vx = dir * (hit.push || 4) * 0.9;
      to.enter('block', to.low ? 'guardLowHit' : 'guardHit', hit.guard || 14);
      by.gain(hit.dmg * METER.deal * 0.4); to.gain(hit.dmg * METER.take * 0.6);
      this.#recoil(by, to, dir, hit, shot);
      this.#freeze(Math.max(3, hit.stop - 2));
      this.emit('block', spot);
      if (to.hp > 0) return 'block';
    } else if (to.id === 'max' && to.powered && to.armor <= 0 && soft) {
      const dmg = hit.dmg * RACE.take * by.damage;
      to.hp = Math.max(1, to.hp - dmg); to.armor = RACE.armor;
      to.gain(dmg * METER.take);
      this.#freeze(hit.stop);
      this.emit('armor', { ...spot, dmg });
      return 'shrug';
    } else {
      const n = to.combo, share = SCALING[Math.min(n, SCALING.length - 1)];
      const dmg = hit.dmg * Math.max(hit.super ? 0.8 : 0, share) * by.damage;
      to.hp = Math.max(this.practice ? 1 : 0, to.hp - dmg);
      to.combo++; to.hurtFor += dmg;
      if (!hit.super) by.gain(dmg * METER.deal);
      to.gain(dmg * METER.take);
      this.#recoil(by, to, dir, hit, shot);
      this.#freeze(hit.stop);
      this.emit('hit', { ...spot, dmg, combo: to.combo, total: to.hurtFor, react: hit.react });
    }
    this.#react(to, by, hit, dir);
    return 'hit';
  }

  #blocks(to, by, hit, state) {
    if (hit.sure || hit.unblockable || !state.guard || to.airborne || !to.guards(by)) return false;
    if (to.controls.now.block) return true; // the block button takes care of high and low
    return hit.level === 'low' ? to.low : hit.level === 'high' ? !to.low : true;
  }

  #freeze(ticks) { this.stop = Math.max(this.stop, ticks); }

  /** A fighter runs into someone with their whole body: `area` as in MOVES. */
  ram(f, foe, hit, area) {
    const box = f.place(area);
    if (!this.touches(foe, box)) return null;
    f.touched = this.strike(f, foe, hit, [foe.x - f.face * 12, Math.min(box[3], foe.heart[1])]);
    return f.touched;
  }

  /** With their back to the wall, it is the attacker who slides away. */
  #recoil(by, to, dir, hit, shot) {
    if (!shot && !by.airborne && hit.push && this.atWall(to, dir)) by.vx = -dir * hit.push * 0.9;
  }

  #react(to, by, hit, dir) {
    to.letGo();
    if (to.holder && hit.react !== 'hooked') to.holder.letGo();
    to.move = null;
    if (!to.airborne || to.state !== 'flying') to.face = -dir;
    const fly = (vx, vy) => { Object.assign(to, { vx: dir * vx, vy, y: Math.max(to.y, 0.1), low: false }); to.enter('flying', 'launch'); };

    if (hit.react === 'squash') { to.stun = 46; to.y = 0; to.enter('squashed', 'crash'); if (!to.alive) to.ko = true; return; }
    if (!to.alive) { to.ko = true; fly(3.6, 8.4); return; }
    if (hit.react === 'shock' || hit.react === 'smitten') { to.stun = hit.stun || 13; to.vx = to.vy = 0; to.enter('shocked', 'shock'); return; }
    if (hit.react === 'hooked') { to.vx = to.vy = 0; to.low = false; to.enter('hooked', 'hooked'); return; }
    if (hit.react === 'bow' && !to.airborne) {
      Object.assign(to, { stun: hit.stun, vx: 0, low: true, bowRest: BOW_REST + hit.stun });
      to.enter('bow', 'bowIn');
      this.emit('bow', { who: to, by });
      return;
    }
    if (hit.knock || to.airborne) {
      to.juggle++;
      const [vx, vy] = hit.knock || [2.6, 5.6];
      fly(vx, vy * (1 - 0.12 * (to.juggle - 1)));
      return;
    }
    to.vx = dir * hit.push;
    to.enter('hurt', to.low ? 'hitLow' : hit.react, hit.stun);
  }

  /* ----------------------------------------------------------------- space */

  /** Keep fighters apart, on the stage and on the same screen. */
  #makeRoom() {
    const [a, b] = this.fighters;
    const solid = f => !['held', 'flySlam', 'toss', 'flying', 'down', 'squashed', 'getup', 'hooked'].includes(f.state);
    if (solid(a) && solid(b) && Math.abs(a.y - b.y) < 84) {
      const d = b.x - a.x, lap = GAP - Math.abs(d);
      if (lap > 0) {
        const dir = d === 0 ? a.face : Math.sign(d), push = Math.min(lap, 7) / 2;
        const stuckA = this.#inside(a.x - dir * push) !== a.x - dir * push, stuckB = this.#inside(b.x + dir * push) !== b.x + dir * push;
        a.x -= dir * push * (stuckB ? 2 : stuckA ? 0 : 1);
        b.x += dir * push * (stuckA ? 2 : stuckB ? 0 : 1);
      }
    }
    for (const f of this.fighters) f.x = this.#inside(f.x);
    const far = Math.abs(a.x - b.x) - STAGE.spread;
    if (far > 0) {
      const dir = Math.sign(b.x - a.x), outA = Math.max(0, (a.before - a.x) * dir), outB = Math.max(0, (b.x - b.before) * dir);
      const share = outA + outB > 0 ? outA / (outA + outB) : 0.5;
      a.x += dir * far * share; b.x -= dir * far * (1 - share);
    }
  }

  #inside(x) { return Math.max(STAGE.edge, Math.min(STAGE.w - STAGE.edge, x)); }

  /* --------------------------------------------------------------- pickups */

  #deliver() {
    if (!this.pickup) {
      if (this.usePickups && this.live && --this.nextDrop <= 0) {
        const x = this.#inside(this.middle + this.dice.range(-190, 190));
        this.dropItem(!this.canFell && this.dice.chance(CAN.chance) ? 'can' : this.dice.pick(Object.keys(PICKUPS)), x);
        this.nextDrop = this.dice.int(...PICKUP_GAP);
      }
    }
    if (!this.pickup) return;
    const p = this.pickup;
    if (p.t++ === 0) this.emit('drop', { x: p.x, kind: p.kind });
    p.y = Math.max(0, p.y - 1.7);
    if (p.t > PICKUP_LIFE) { this.pickup = null; return; }
    if (!this.live) return;
    const able = f => !STATES[f.state].hurt && !STATES[f.state].untouchable && Math.abs(f.x - p.x) < 40 && p.y < f.y + 150 && p.y + 30 > f.y;
    const taker = this.fighters.filter(able).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    if (!taker) return;
    this.pickup = null;
    if (p.kind === 'can') { this.unite(taker); return; }
    const item = PICKUPS[p.kind];
    if (item.heal) taker.heal(taker.stats.hp * item.heal);
    if (item.meter) taker.gain(item.meter);
    if (item.ticks) taker.buffs[p.kind] = item.ticks;
    if (p.kind === 'shield') taker.buffs.shield = true;
    this.emit('pickup', { who: taker, kind: p.kind, x: p.x, y: p.y });
  }

  /** Let something fall from the sky. */
  dropItem(kind, x = this.middle) {
    this.pickup = { kind, x, y: 330, t: 0 };
    if (kind === 'can') this.canFell = true;
  }

  /** Froth Bros Unite: the friend is whoever is not in this fight. */
  unite(taker) {
    this.froth = new Froth(taker, this.foe(taker), this.dice.pick(FIGHTERS.filter(id => this.fighters.every(f => f.id !== id))));
    this.froth.begin(this);
  }

  /* --------------------------------------------------------------- referee */

  #startRound() {
    this.round++;
    Object.assign(this, { phase: 'intro', age: 0, stop: 0, slow: 0, cut: null, shots: [], pickup: null, froth: null, left: this.seconds * 60, nextDrop: this.dice.int(420, 620) });
    this.fighters.forEach((f, i) => {
      f.reset(STAGE.w / 2 + (i ? 1 : -1) * STAGE.start, i ? -1 : 1);
      if (this.round === 1) f.enter('intro', 'intro');
    });
  }

  #enterPhase(phase) { this.phase = phase; this.age = 0; }

  #referee() {
    const [a, b] = this.fighters, first = this.round === 1;
    if (this.phase === 'intro') {
      if (this.age === (first ? 34 : 14)) this.emit('round', { n: this.round, final: a.wins === WINS_NEEDED - 1 && b.wins === WINS_NEEDED - 1 });
      if (this.age === (first ? 104 : 84)) { this.emit('fight'); this.#enterPhase('fight'); }
    } else if (this.phase === 'fight') {
      if (this.practice) { this.#refill(); return; }
      this.left--;
      if (!a.alive || !b.alive) {
        this.stop = 20; this.slow = 84;
        this.emit('ko', { both: !a.alive && !b.alive, who: a.alive ? b : a });
        this.#enterPhase('ko');
      } else if (this.left <= 0) { this.emit('timeup'); this.#enterPhase('ko'); }
      else if (this.left <= 600 && this.left % 60 === 0) this.emit('tick', { left: this.left / 60 });
    } else if (this.phase === 'ko') {
      const settled = f => f.state === 'free' || (f.ko && (f.state === 'down' || f.state === 'melted'));
      if (this.age > 46 && settled(a) && settled(b)) this.#judge();
    } else if (this.phase === 'after' && this.age > 176) {
      const over = a.wins >= WINS_NEEDED || b.wins >= WINS_NEEDED || this.round >= MAX_ROUNDS;
      if (over) { this.#enterPhase('over'); this.emit('over', { winner: this.winner }); } else { this.emit('next'); this.#startRound(); }
    }
  }

  /** Decide the round by what is left of each health bar. */
  #judge() {
    const share = f => Math.ceil(f.hp) / f.stats.hp, [a, b] = this.fighters;
    const best = share(a) === share(b) ? null : share(a) > share(b) ? a : b;
    for (const f of this.fighters) {
      if (f === best || !best) f.wins++;
      if (f === best) f.enter('win', 'win');
      else if (f.alive) f.enter('lose', 'slump');
    }
    this.results.push(best ? best.side : -1);
    this.emit('winner', { who: best, perfect: !!best && best.hp >= best.stats.hp });
    this.#enterPhase('after');
  }

  /** Practice: nobody runs out of anything. */
  #refill() {
    for (const f of this.fighters) {
      if (f.state === 'free' && f.t > 40) f.heal(12);
      f.gain(0.5);
    }
  }
}
