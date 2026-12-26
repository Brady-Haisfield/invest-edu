/**
 * The running order of the demo video. Everything happens in the real game:
 * real key presses in the menus, real matches, and scripted thumbs in the
 * fights (see fights.js). The only thing added is a caption for each special.
 *
 * `step` moves everything on by 1/60 s; the same steps always give the same
 * pictures, so several browsers can each film a part.
 */
import { Sound } from '../../src/audio/sound.js';
import { lettering } from '../../src/render/lettering.js';
import { THEME, INK } from '../../src/render/theme.js';
import { Fight } from '../../src/screens/fight.js';
import { Select } from '../../src/screens/select.js';
import { Title } from '../../src/screens/title.js';
import { Versus } from '../../src/screens/versus.js';
import { FIGHTS, players } from './fights.js';

const SCENES = ['max', 'brady', 'jon', 'froth'];
const CAPTION = { x: 320, y: 340, life: 84 };

/** Writes down what would have been played. */
class Tape extends Sound {
  constructor(options, now) { super(options); this.now = now; this.ctx = { currentTime: 0 }; this.log = []; }
  play(...what) { this.log.push([this.now(), 'play', what]); return null; }
  say(...what) { this.log.push([this.now(), 'say', what]); }
  async music(...what) { this.log.push([this.now(), 'music', what]); }
  async prepare() {}
  wake() {}
  asleep() {}
  quiet() {}
}

export class Show {
  /** Load everything first, so that nothing has to be waited for later. */
  static async open(game) {
    const { art } = game, ready = {};
    art.drawings.keepOnly = () => {}; // several fights in a row share the drawings
    await art.rest();
    for (const name of SCENES) { const { ids, stage } = FIGHTS[name]; ready[name] = { ...await art.fighters(ids), stage: await art.stage(stage) }; }
    return new Show(game, ready);
  }

  constructor(game, ready) {
    Object.assign(this, { game, ready, t: 0, caption: null, clock: -1, over: false });
    game.sound = new Tape(game.options, () => this.t);
    game.input.onUse = () => {};
    this.play = this.#script();
  }

  /* ---------------------------------------------------------- running order */

  * #script() {
    const { game } = this;
    game.go(new Title(game), { quick: true });
    yield* this.#wait(112);
    yield* this.#press('Enter', 32);
    yield* this.#press('Enter');                                                     // 1 PLAYER
    yield* this.#until(() => game.screen instanceof Select && !game.wipe);
    yield* this.#wait(20);
    for (const [key, pause] of [['KeyD', 27], ['KeyD', 27], ['KeyD', 5], ['KeyD', 14], ['Enter', 28], ['Enter', 24], ['KeyS', 8], ['KeyA', 18], ['KeyW', 8], ['Enter', 1]]) yield* this.#press(key, pause);
    yield* this.#until(() => game.next instanceof Fight);
    this.#cast(game.next, FIGHTS.opening);
    yield* this.#until(() => game.screen instanceof Fight);
    yield* this.#watch(FIGHTS.opening);
    for (const name of SCENES) {
      const scene = this.#scene(name);
      game.go(scene);
      yield* this.#until(() => game.screen === scene);
      yield* this.#watch(FIGHTS[name]);
    }
    yield* this.#until(() => game.screen.result);
    yield* this.#wait(138);
    game.go(new Title(game));
    yield* this.#until(() => game.screen instanceof Title);
    yield* this.#wait(176);
  }

  * #wait(n) { for (let i = 0; i < n; i++) yield; }
  * #until(test, most = 900) { for (let i = 0; !test(); i++) { if (i > most) throw new Error(`The demo is stuck at ${this.t}: ${test}`); yield; } }

  * #press(code, pause = 0) {
    dispatchEvent(new KeyboardEvent('keydown', { code }));
    yield* this.#wait(3);
    dispatchEvent(new KeyboardEvent('keyup', { code }));
    yield* this.#wait(pause);
  }

  /** Stay with a fight until its scene is over. */
  * #watch(plan) {
    const { match } = this.game.screen; let ko = null;
    for (let t = 1; ; t++) {
      yield;
      if (ko == null && match.phase === 'ko') ko = t;
      if (plan.end(match, t, ko == null ? -1 : t - ko)) return;
    }
  }

  #cast(fight, plan) { fight.human = [false, false]; fight.brains = players(plan, fight.match); }

  /** A fight that is already under way. */
  #scene(name) {
    const { game } = this, plan = FIGHTS[name], { ids, stage, start, skip = 0 } = plan;
    const fight = new Fight(game, { mode: 'solo', ids, stage, level: 'normal', seed: 7 }, this.ready[name]), { match } = fight;
    fight.human = [false, false];
    const idle = { next: () => ({}) };
    fight.brains = [idle, idle];
    while (match.phase !== 'fight') match.step([{}, {}]);
    match.fighters.forEach(f => f.relax());
    start(match);
    fight.arena.cam = match.middle;
    for (const s of fight.hud.sides) { s.lag = s.f.hp / s.f.stats.hp; s.meter = s.f.meter; }
    this.#cast(fight, plan);
    const { sound } = game;
    game.sound = new Tape(game.options, () => 0);
    for (let i = 0; i < skip; i++) fight.update(false);
    game.sound = sound;
    return fight;
  }

  /* ------------------------------------------------------------------ clock */

  /** @returns {Promise<boolean>} false once the show is over */
  async step() {
    const { game } = this;
    while (game.screen instanceof Versus && !game.screen.ready) { if (game.screen.failed) throw new Error('A fight could not be loaded'); await new Promise(done => setTimeout(done, 5)); }
    if (this.play.next().done) { this.over = true; return false; }
    game.sound.ctx.currentTime = this.t / 60;
    game.tick();
    this.#notice();
    this.t++;
    return true;
  }

  /** Look out for specials worth a caption. */
  #notice() {
    const { match } = this.game.screen;
    if (this.caption && ++this.caption.t > CAPTION.life) this.caption = null;
    if (!match) { this.caption = null; return; }
    if (match.clock === this.clock) return;
    this.clock = match.clock;
    for (const e of match.events) {
      if (e.type === 'special') this.caption = { text: e.move.name, who: e.who, t: 0 };
      if (e.type === 'super' || e.type === 'froth' || e.type === 'ko') this.caption = null;
    }
  }

  /** @returns {Promise<void>} once the picture is complete */
  async draw() {
    const { game } = this, { drawings } = game.art;
    for (let i = 0; i < 6; i++) {
      await drawings.settled();
      game.draw();
      this.#subtitle(game.ctx);
      if (!drawings.busy && !drawings.waiting.length) return;
    }
  }

  #subtitle(ctx) {
    if (!this.caption || this.game.wipe) return;
    const { text, who, t } = this.caption, { x, y, life } = CAPTION, theme = THEME[who.id];
    const into = Math.min(1, t / 7), alpha = Math.min(1, t / 4, (life - t) / 10), grow = 1 + (1 - into) ** 2 * 0.7;
    lettering(ctx, text, x, y, { size: 21, fill: ['#ffffff', theme.light, theme.main], edge: INK, width: 6, align: 'center', lean: 0.14, space: 0.6, alpha, grow });
  }
}

/**
 * Play the tape back through the game's own sound code, faster than real time.
 * @returns {Promise<AudioBuffer>}
 */
export async function soundtrack(options, log, seconds) {
  const rate = 48000, room = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
  globalThis.AudioContext = function Room() { return room; };
  const sound = new Sound(options), ticks = new Map();
  sound.wake();
  await sound.prepare();
  for (const [, what, [name]] of log) if (what === 'music' && name) await sound.prepare(name);
  for (const [t, what, args] of log) { if (!ticks.has(t)) ticks.set(t, []); ticks.get(t).push([what, args]); }
  for (const [t, calls] of ticks) {
    if (t / 60 >= seconds) continue;
    room.suspend(t / 60).then(async () => { for (const [what, args] of calls) await sound[what](...args); room.resume(); });
  }
  return room.startRendering();
}
