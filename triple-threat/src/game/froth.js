/**
 * Froth Bros Unite. Whoever catches the can drinks it, and the friend who is
 * not in this fight flies in, pours his own over the opponent and melts them.
 * That ends the round. While it runs, nobody else can do anything and the clock
 * stands still.
 */
import { Fighter } from './fighter.js';
import { STAGE } from './rules.js';

const ROOM = 205;           // the friend needs this much space between the two
const FLY = 34;             // ticks from the edge of the screen to above the opponent
const MELT = { from: 20, ticks: 92 };
const OVER = 26;            // how far above the head he pours
const REST = 14;            // height at which he hovers when it is done
const AWAY = 40;            // practice only: ticks until he has flown off again
const ease = k => k * k * (3 - 2 * k);
const inside = x => Math.max(STAGE.edge, Math.min(STAGE.w - STAGE.edge, x));

export class Froth {
  /**
   * @param {Fighter} by    caught the can
   * @param {Fighter} to    is in trouble
   * @param {string} friend  the fighter who flies in
   */
  constructor(by, to, friend) {
    Object.assign(this, { by, to, stage: 'gather', t: 0, melt: 0, dir: to.x >= by.x ? 1 : -1, busy: true });
    this.friend = new Fighter(friend, by.side);
    this.friend.x = -999; // not here yet
    const hp = to.hp;
    this.drain = k => { to.hp = Math.max(1, hp * (1 - k)); };
  }

  #next(stage) { this.stage = stage; this.t = 0; }

  begin(m) {
    const { by, to, dir } = this;
    for (const f of [by, to]) { f.letGo(); f.holder?.letGo(); Object.assign(f, { move: null, vx: 0, low: false, combo: 0 }); f.enter('spellbound', f.airborne ? 'fall' : 'idle'); }
    by.face = dir; to.face = -dir;
    m.shots = [];
    m.cutIn(by, 74, this.friend.id);
    m.emit('froth', { who: by, to, friend: this.friend });
  }

  /** One tick, in place of everything else the match does. */
  tick(m) {
    const { by, to, friend } = this;
    this.t++;
    for (const f of [by, to, friend]) f.advance();
    this[this.stage](m);
  }

  /** Both come down to the ground and make some room. */
  gather() {
    const { by, to, dir, t } = this, short = ROOM - Math.abs(to.x - by.x);
    let landed = true;
    for (const f of [by, to]) if (f.airborne) { f.vx = 0; f.show('fall'); if (f.fall()) f.show('land'); else landed = false; }
    if (short > 0.5) {
      const step = Math.min(short, 9), before = to.x;
      to.x = inside(to.x + dir * step);
      const rest = step - Math.abs(to.x - before);
      if (rest > 0.01) by.x = inside(by.x - dir * rest);
      if (!to.airborne) to.show('dashB');
      if (!by.airborne && rest > 0.01) by.show('dashB');
    } else if (landed && t > 8) { by.play('drink'); to.show('idle'); this.#next('drink'); }
  }

  drink(m) {
    const { by, to, friend, dir } = this;
    if (to.anim === 'dashB' && to.finished) to.show('idle');
    if ([12, 28, 44].includes(this.t)) m.emit('gulp', { who: by });
    if (!by.releases) return;
    m.emit('call', { who: by, friend });
    friend.face = dir;
    friend.play('swoop');
    this.from = [m.middle - dir * 470, 176];
    this.#aim();
    this.#next('fly');
    this.fly(m);
  }

  /** Where he has to be for the can to end up right above the opponent's head. */
  #aim() {
    const { friend, to, dir } = this, pour = friend.sheetOf('pour'), [x, y] = pour.frames.at(-1).tips.lip;
    this.spot = [to.x - dir * x, to.frame.tips.hd[1] + 18 + OVER - y];
  }

  fly(m) {
    const { friend, from, spot, to, t } = this, k = ease(Math.min(1, t / FLY));
    friend.x = from[0] + (spot[0] - from[0]) * k;
    friend.y = from[1] + (spot[1] - from[1]) * k + Math.sin(k * Math.PI) * 14;
    if (t === 1) m.emit('swoop', { who: friend });
    if (t === FLY - 16) to.show('guard');
    if (t < FLY) return;
    friend.play('pour');
    this.#next('pour');
  }

  pour(m) {
    const { friend, to, spot, t } = this;
    friend.y = spot[1] + Math.sin(t * 0.13) * 2;
    if (t === 12) { m.emit('pour', { who: friend, to }); to.show('hitHigh'); }
    if (t === MELT.from + 6) { to.play('slump'); m.emit('melt', { who: to }); }
    this.melt = Math.max(0, Math.min(1, (t - MELT.from) / MELT.ticks));
    this.drain(ease(this.melt));
    if (this.melt < 1) return;
    Object.assign(to, { hp: m.practice ? 1 : 0, ko: true });
    to.enter('melted');
    friend.play('cheers');
    m.emit('melted', { who: to });
    this.#next('cheers');
  }

  /** The stream runs from the tick the can is tipped until there is nobody left to pour it over. */
  get pouring() { return this.stage === 'pour' && this.t >= 10; }

  /** Raises what is left. From here on the referee has the round back. */
  cheers(m) {
    const { by, to, friend, spot, dir, t } = this, low = spot[1] + (REST - spot[1]) * ease(Math.min(1, t / 80)); // down, clear of the big letters
    friend.y = low + Math.sin(t * 0.08) * 4;
    if (t === 30) { this.busy = m.practice; by.relax(); }
    if (!m.practice || t < 90) return;
    if (t === 90) { friend.play('swoop'); to.reset(to.x, -dir); to.enter('getup', 'getup'); this.melt = 0; this.busy = false; }
    const k = (t - 90) / AWAY; // practice goes on: he leaves the way he was going
    friend.x = spot[0] + dir * 640 * k * k; friend.y = low + 150 * k * k;
    if (k >= 1) m.froth = null;
  }
}
