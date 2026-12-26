/** The match itself, with pause menu and result. */
import { Brain } from '../game/ai.js';
import { noInput } from '../game/controls.js';
import { Match } from '../game/match.js';
import { METER } from '../game/rules.js';
import { CAPS } from '../input/keys.js';
import { Arena } from '../render/arena.js';
import { Hud } from '../render/hud.js';
import { label, lettering, widthOf, wrap } from '../render/lettering.js';
import { INK, THEME } from '../render/theme.js';
import { List } from '../ui/list.js';
import { bust, ease, heading, hint, keycap } from '../ui/paint.js';
import { Guide } from './guide.js';
import { optionsList } from './options.js';
import { Select } from './select.js';
import { Title } from './title.js';
import { Versus } from './versus.js';

const AFTER = 50;      // ticks before the list under the result listens: Space and Enter may still be going
const REMINDER = 620; // ticks the keys stay on screen in the first round

/** What the opponent does in practice. */
const DUMMY = {
  'STANDS STILL': () => noInput(),
  CROUCHES: () => ({ ...noInput(), down: true }),
  JUMPS: () => ({ ...noInput(), up: true }),
  BLOCKS: () => ({ ...noInput(), block: true }),
  'FIGHTS BACK': (m, f, brain) => brain.next(m, f),
};

export class Fight {
  /**
   * @param {{mode:'solo'|'duel'|'practice'|'watch', ids:string[], stage:string, level:string, seed?:number}} setup
   * @param {{forms:object[], friends:object, stage:object}} ready  drawings and stage, already loaded
   */
  constructor(app, setup, ready) {
    Object.assign(this, { app, setup, ready });
    const { mode, ids, stage, level } = setup, { options, art, sound } = app, seed = setup.seed ?? Math.floor(Math.random() * 1e9), human = [mode !== 'watch', mode === 'duel'];
    this.human = human;
    this.match = new Match({ ids, seed, seconds: options.seconds, practice: mode === 'practice', pickups: options.items && mode !== 'practice' });
    this.arena = new Arena(this.match, { stage: ready.stage, things: art.things, forms: ready.forms, friends: ready.friends, roars: Object.fromEntries(Object.entries(art.roars).map(([k, v]) => [k, v.img])), seed });
    this.hud = new Hud(this.match, { faces: art.faces, things: art.things, hints: human.map((h, i) => (h && !app.fingers ? (mode === 'duel' ? CAPS.duel[i] : CAPS.solo) : {})) });
    this.brains = [new Brain(level, seed ^ 0x5bd1), new Brain(level, seed ^ 0x9e37)];
    Object.assign(this, { t: 0, paused: false, page: 'pause', dummy: Object.keys(DUMMY)[0], result: null });
    const again = () => app.go(new Versus(app, setup)), choose = () => app.go(new Select(app, mode, { ids, stage })), leave = () => app.go(new Title(app, true));
    this.menu = new List([
      { text: 'CARRY ON', act: () => this.#pause(false) },
      ...(mode === 'practice' ? [{ text: 'OPPONENT', value: () => this.dummy, turn: dir => { const all = Object.keys(DUMMY); this.dummy = all[(all.indexOf(this.dummy) + dir + all.length) % all.length]; } }, { text: 'DROP THE CAN', act: () => { if (!this.match.froth) this.match.dropItem('can'); this.#pause(false); } }] : []),
      { text: 'HOW TO PLAY', act: () => { this.page = 'guide'; this.guide = new Guide(app, () => { this.page = 'pause'; }, ids[0]); } },
      { text: 'OPTIONS', act: () => { this.page = 'options'; } },
      { text: 'START AGAIN', act: again }, { text: 'CHANGE FIGHTERS', act: choose }, { text: 'MAIN MENU', act: leave },
    ], { x: 204, y: 104, w: 224, h: 25, gap: 6, size: 16 });
    this.options = optionsList(app, () => { this.page = 'pause'; }, { x: 200, y: 96, w: 232, h: 22, gap: 4 });
    this.after = new List([{ text: 'REMATCH', act: again }, { text: 'CHANGE FIGHTERS', act: choose }, { text: 'MAIN MENU', act: leave }], { y: 226, w: 206, h: 27, gap: 6 });
    this.say = name => sound.play(name);
  }

  /** Worth watching whether the computer keeps up. */
  get heavy() { return !this.paused && !this.result; }

  enter() { this.app.sound.music(this.setup.stage); }
  leave() { this.app.touch?.show(false); this.app.sound.hush(); }
  /** The window lost focus. */
  away() { if (this.human[0] && !this.result && !this.paused) this.#pause(true); }

  #pause(on) {
    if (this.result) return;
    this.paused = on; this.page = 'pause'; this.menu.at = 0;
    this.app.sound.quiet(on);
  }

  #inputs() {
    const { app, match, human, brains, setup } = this;
    return match.fighters.map((f, i) => {
      if (human[i]) return app.input.held(i, setup.mode !== 'duel');
      return setup.mode === 'practice' ? DUMMY[this.dummy](match, f, brains[i]) : brains[i].next(match, f);
    });
  }

  update(leaving) {
    const { app, match } = this, { input, sound } = app;
    this.t++;
    const nav = input.menu, playing = !this.paused && !this.result, [me] = match.fighters;
    app.touch?.show(app.fingers && playing && this.human[0], { big: me.meter >= METER.super ? 'SUPER' : me.meter >= METER.power && !me.powered ? 'POWER UP' : null });
    if (leaving) return;
    if (this.result) { if (this.t - this.result.since > AFTER) this.after.update(nav, this.say); this.#play(); return; }
    if (this.paused) {
      if (this.page === 'guide') { this.guide.update(false); return; }
      if (nav.back || input.pause) { if (this.page === 'options') this.page = 'pause'; else this.#pause(false); sound.play('back'); return; }
      (this.page === 'options' ? this.options : this.menu).update(nav, this.say);
      return;
    }
    if (input.pause) { this.#pause(true); sound.play('ok'); return; }
    this.#play();
  }

  #play() {
    const { match, arena, hud, app } = this;
    hud.raised = app.fingers;
    arena.fx.gentle = !app.options.flashes; arena.fx.still = !app.options.shake;
    const events = match.phase === 'over' ? [] : match.step(this.#inputs());
    arena.update(events); hud.update(events); app.sound.follow(events, match, arena.cam);
    for (const e of events) if (e.type === 'over') this.#finish(e.winner);
  }

  #finish(winner) {
    this.result = { winner, since: this.t };
    const { side = 0 } = winner ?? {};
    Object.assign(this.after, { x: side ? 28 : 394 });
    this.app.sound.music('win');
  }

  pointer(e) {
    if (this.result) return this.t - this.result.since > AFTER && this.after.pointer(e, this.say);
    if (!this.paused) return false;
    if (this.page === 'guide') return this.guide.pointer(e);
    return (this.page === 'options' ? this.options : this.menu).pointer(e, this.say);
  }

  draw(ctx) {
    this.arena.draw(ctx);
    if (this.result) { this.#ending(ctx); return; }
    this.hud.draw(ctx);
    this.#reminder(ctx);
    if (this.setup.mode === 'practice' && !this.paused) hint(ctx, this.app.fingers ? 'PRACTICE  ·  II FOR THE MENU' : 'PRACTICE  ·  ESC FOR THE MENU', 320, 52);
    if (!this.paused) return;
    ctx.fillStyle = 'rgba(10, 4, 12, .72)'; ctx.fillRect(0, 0, 640, 360);
    if (this.page === 'guide') { this.guide.draw(ctx); return; }
    heading(ctx, this.page === 'options' ? 'OPTIONS' : 'PAUSED', 324, 64, { size: 40, align: 'center' });
    const list = this.page === 'options' ? this.options : this.menu;
    list.draw(ctx);
    hint(ctx, list.item.note ?? '');
  }

  /** The four buttons, for the first seconds of a match. */
  #reminder(ctx) {
    const { match, human, setup, app } = this, left = REMINDER - match.clock;
    if (app.fingers || !human[0] || match.round > 1 || left <= 0 || match.cut || match.froth || this.paused) return;
    const rows = setup.mode === 'duel' ? CAPS.duel : [CAPS.solo];
    ctx.save(); ctx.globalAlpha = Math.min(1, left / 40, match.clock / 20);
    rows.forEach((caps, i) => {
      const y = 343 - (rows.length - 1 - i) * 17; let x = 212;
      for (const [key, name] of [['block', 'BLOCK'], ['hit', 'HIT'], ['special', 'POWER'], ['big', 'BIG POWER']]) {
        x += keycap(ctx, caps[key], x, y, { h: 12.5, tone: rows.length > 1 ? ['#ffc3ae', '#bcd0ff'][i] : undefined }) + 3.5;
        label(ctx, name, x, y + 0.3, { size: 10, fill: '#fff6e0', edge: INK, width: 2.6 }); x += widthOf(ctx, name, 10, 'Barlow Condensed', 600) + 9;
      }
    });
    ctx.restore();
  }

  #ending(ctx) {
    const { result, t, app, match } = this, { winner } = result, k = ease((t - result.since) / 20), side = winner?.side ?? 0;
    ctx.save();
    ctx.globalAlpha = 0.66 * k; ctx.fillStyle = '#0a040c'; ctx.fillRect(0, 0, 640, 360); ctx.globalAlpha = 1;
    if (winner) {
      const { main, dark, light } = THEME[winner.id];
      ctx.save(); if (side) { ctx.translate(640, 0); ctx.scale(-1, 1); }
      ctx.translate((1 - k) * -340, 0);
      ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(372, -10); ctx.lineTo(262, 370); ctx.lineTo(-10, 370); ctx.closePath();
      const fill = ctx.createLinearGradient(0, 0, 330, 360); fill.addColorStop(0, light); fill.addColorStop(0.4, main); fill.addColorStop(1, dark);
      ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#fff3d6'; ctx.stroke(); ctx.clip();
      bust(ctx, app.art.busts[winner.powered || winner.id === 'brady' ? `${winner.id}+` : winner.id], 142, 130 + Math.sin(t * 0.03) * 1.4, 2.7);
      ctx.restore();
    }
    const x = side ? 28 : 394, room = 220;
    heading(ctx, winner ? `${winner.stats.name} WINS!` : 'A DRAW!', x, 58, { size: 48, alpha: k, fill: winner ? ['#ffffff', THEME[winner.id].light, THEME[winner.id].main] : undefined });
    if (winner) wrap(ctx, `“${winner.stats.quote}”`, room, 19, 'Barlow Condensed', 800).forEach((line, i) => label(ctx, line, x + 2, 106 + i * 21, { size: 19, weight: 800, fill: '#fff6e0', edge: INK, width: 3.5, alpha: k }));
    const [a, b] = match.fighters;
    lettering(ctx, `${a.stats.name}  ${a.wins} – ${b.wins}  ${b.stats.name}`, x + 2, 196, { size: 15, fill: '#ffd98a', alpha: k, space: 0.6 });
    this.after.draw(ctx, k);
    ctx.restore();
  }
}
