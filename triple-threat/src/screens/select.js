/** Choosing fighters, then the stage and how good the computer is. */
import { LEVELS } from '../game/ai.js';
import { FIGHTERS, ROSTER } from '../game/rules.js';
import { label, lettering, wrap } from '../render/lettering.js';
import { STAGES } from '../render/stage.js';
import { INK, THEME } from '../render/theme.js';
import { List } from '../ui/list.js';
import { bust, ease, heading, hint, panel, streaks, themed } from '../ui/paint.js';
import { Title } from './title.js';
import { Versus } from './versus.js';

const CELLS = [...FIGHTERS, 'random'], CELL = 50, GAP = 9, ROW = 262;
const cellX = i => 320 + (i - (CELLS.length - 1) / 2) * (CELL + GAP) - CELL / 2;
const TAGS = { solo: ['1P', 'CPU'], duel: ['1P', '2P'], practice: ['1P', 'DUMMY'], watch: ['CPU', 'CPU'] };
const PLAYER = ['#ff5a3a', '#4f86ff'];
const spin = (at, dir, count) => (at + dir + count) % count;

export class Select {
  /** @param {'solo'|'duel'|'practice'|'watch'} mode  @param {{ids:string[], stage:string}} [last] what was played before */
  constructor(app, mode, last) {
    const at = last ? last.ids.map(id => CELLS.indexOf(id)) : [0, 1];
    Object.assign(this, { app, mode, t: 0, at, set: [false, false], slide: [0, 0], shown: [null, null], stage: last?.stage ?? null, phase: 'fighters' });
  }

  enter() { this.app.sound.music('title'); this.app.sound.say('choose'); }

  /** Whose turn it is to choose; in a duel both at once. */
  get turn() { return this.set[0] ? 1 : 0; }
  id(side) { const id = CELLS[this.at[side]]; return id === 'random' ? null : id; }

  #choose(side) {
    if (this.set[side]) return;
    const { app } = this;
    if (CELLS[this.at[side]] === 'random') this.at[side] = Math.floor(Math.random() * FIGHTERS.length);
    this.set[side] = true; this[`lock${side}`] = this.t;
    app.sound.play('lock'); app.sound.say(this.id(side));
    if (this.set[0] && !this.set[1] && this.mode !== 'duel' && this.at[1] === this.at[0]) this.at[1] = (this.at[0] + 1) % FIGHTERS.length;
    if (this.set[0] && this.set[1]) this.#setup();
  }

  #back(side) {
    this.app.sound.play('back');
    if (this.phase === 'setup') { this.phase = 'fighters'; this.set = this.mode === 'duel' ? [false, false] : [true, false]; return; }
    const undo = this.mode === 'duel' ? side : this.set[0] ? 0 : -1;
    if (undo >= 0 && this.set[undo]) this.set[undo] = false; else this.app.go(new Title(this.app, true));
  }

  #setup() {
    const { app } = this, { options } = app, stages = Object.keys(STAGES), levels = Object.keys(LEVELS);
    this.phase = 'setup'; this.since = this.t;
    this.stage ??= THEME[this.id(1)].stage;
    this.list = new List([
      { text: 'FIGHT!', act: () => this.#go() },
      { text: 'STAGE', value: () => STAGES[this.stage].name, turn: dir => { this.stage = stages[spin(stages.indexOf(this.stage), dir, stages.length)]; } },
      ...(this.mode === 'solo' || this.mode === 'watch' ? [{ text: 'COMPUTER', value: () => LEVELS[options.level].name, turn: dir => options.set('level', levels[spin(levels.indexOf(options.level), dir, levels.length)]) }] : []),
    ], { x: 206, y: 212, w: 218, h: 25, gap: 6, size: 16 });
  }

  #go() { this.app.go(new Versus(this.app, { mode: this.mode, ids: [this.id(0), this.id(1)], stage: this.stage, level: this.app.options.level })); }

  update(leaving) {
    const { app, mode } = this, { input, sound } = app;
    this.t++;
    for (const s of [0, 1]) {
      if (this.shown[s] !== this.at[s]) { this.shown[s] = this.at[s]; this.slide[s] = 0; }
      this.slide[s] = Math.min(1, this.slide[s] + 0.09);
    }
    if (leaving) return;
    if (this.phase === 'setup') { if (input.menu.back) this.#back(0); else this.list.update(input.menu, name => sound.play(name)); return; }
    const move = (side, nav) => {
      if (nav.back) { this.#back(side); return; }
      if (this.set[side]) return;
      if (nav.left || nav.right) { this.at[side] = spin(this.at[side], nav.right ? 1 : -1, CELLS.length); sound.play('move'); }
      if (nav.ok) this.#choose(side);
    };
    if (mode === 'duel') { move(0, input.nav[0]); if (this.phase === 'fighters') move(1, input.nav[1]); } else move(this.turn, input.menu);
  }

  pointer(e) {
    if (e.y < 30 && e.x < 90) { if (e.type === 'down') this.#back(0); return true; }
    if (this.phase === 'setup') return this.list.pointer(e, name => this.app.sound.play(name));
    const i = CELLS.findIndex((_, k) => e.x >= cellX(k) - 4 && e.x <= cellX(k) + CELL + 4 && e.y >= ROW - 6 && e.y <= ROW + CELL + 12);
    if (i < 0) return false;
    const side = this.turn;
    if (this.at[side] !== i) { this.at[side] = i; this.app.sound.play('move'); if (e.pointerType === 'touch') return true; }
    if (e.type === 'down') this.#choose(side);
    return true;
  }

  draw(ctx) {
    const { t, mode } = this, ids = [this.id(0), this.id(1)], waiting = !this.set[0] && mode !== 'duel';
    ctx.fillStyle = INK; ctx.fillRect(0, 0, 640, 360);
    for (const side of [0, 1]) this.#half(ctx, side, ids[side], side === 1 && waiting);
    // dark middle column
    const mid = ctx.createLinearGradient(150, 0, 490, 0);
    for (const [at, a] of [[0, 0], [0.2, 0.86], [0.8, 0.86], [1, 0]]) mid.addColorStop(at, `rgba(12, 5, 14, ${a})`);
    ctx.fillStyle = mid; ctx.fillRect(150, 0, 340, 360);
    for (const side of [0, 1]) this.#name(ctx, side, ids[side], side === 1 && waiting);
    if (this.phase === 'setup') this.#setupPanel(ctx); else this.#cells(ctx);
    label(ctx, '‹ BACK', 16, 16, { size: 12, fill: 'rgba(255, 246, 224, .8)' });
    if (!this.app.fingers) hint(ctx, this.phase === 'setup' ? 'UP / DOWN TO MOVE   ·   LEFT / RIGHT TO CHANGE   ·   ENTER TO FIGHT' : mode === 'duel' ? 'PLAYER 1: A / D, THEN F     ·     PLAYER 2: ← / →, THEN K' : 'LEFT / RIGHT TO LOOK   ·   ENTER TO CHOOSE   ·   ESC TO GO BACK');
  }

  #half(ctx, side, id, hidden) {
    const { t } = this, same = side === 1 && id && id === this.id(0), into = ease(this.slide[side]);
    ctx.save();
    if (side) { ctx.translate(640, 0); ctx.scale(-1, 1); }
    ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(330, -10); ctx.lineTo(210, 370); ctx.lineTo(-10, 370); ctx.closePath(); ctx.clip();
    if (id && !hidden) {
      ctx.fillStyle = themed(ctx, id, 0, 300, same); ctx.fillRect(-10, -10, 360, 380);
      streaks(ctx, t + side * 400, 18, 1.5);
      const art = this.app.art.busts[id], lock = this.set[side] ? Math.max(0, 1 - (t - this[`lock${side}`]) / 12) : 0;
      if (art) bust(ctx, art, 104 - (1 - into) * 130, 104 + Math.sin(t * 0.03 + side) * 1.3, 2.3 + lock * 0.18, { alpha: into });
      if (lock) { ctx.globalAlpha = lock * 0.7; ctx.fillStyle = '#fff'; ctx.fillRect(-10, -10, 360, 380); ctx.globalAlpha = 1; }
    } else {
      ctx.fillStyle = '#1c1020'; ctx.fillRect(-10, -10, 360, 380); streaks(ctx, t, 14, 1);
      lettering(ctx, '?', 104, 170, { size: 190, fill: 'rgba(255, 243, 214, .16)', align: 'center' });
    }
    const floor = ctx.createLinearGradient(0, 210, 0, 360); floor.addColorStop(0, 'rgba(12, 4, 12, 0)'); floor.addColorStop(1, 'rgba(12, 4, 12, .94)');
    ctx.fillStyle = floor; ctx.fillRect(-10, 200, 360, 170);
    ctx.restore();
  }

  #name(ctx, side, id, hidden) {
    const x = side ? 618 : 22, align = side ? 'right' : 'left', [tag] = [TAGS[this.mode][side]];
    lettering(ctx, tag, x, side ? 24 : 40, { size: 15, fill: PLAYER[side], edge: '#fff3d6', width: 4, align, lean: 0.12 });
    if (hidden) return;
    const { name, title } = id ? ROSTER[id] : { name: 'RANDOM', title: 'ANYBODY AT ALL' };
    lettering(ctx, name, x, 296, { size: 50, fill: id ? ['#ffffff', THEME[id].light, THEME[id].main] : ['#fff', '#aaa'], edge: INK, width: 9, align, lean: 0.14 });
    label(ctx, title, x + (side ? -2 : 2), 326, { size: 14, fill: '#fff3d6', edge: INK, width: 3, align, space: 1.4 });
    if (this.set[side]) lettering(ctx, 'READY!', x + (side ? -2 : 2), 262, { size: 15, fill: '#fff', edge: PLAYER[side], width: 6, align, lean: 0.14 });
  }

  #cells(ctx) {
    const { t, mode, app } = this, side = this.turn, id = this.id(side);
    heading(ctx, mode === 'duel' ? 'CHOOSE YOUR FIGHTERS' : side ? 'CHOOSE THE OPPONENT' : 'CHOOSE YOUR FIGHTER', 324, 34, { size: 21, align: 'center' });
    if (id) this.#powers(ctx, id);
    CELLS.forEach((cell, i) => {
      const x = cellX(i), here = [0, 1].filter(s => this.at[s] === i && !this.set[s] && (mode === 'duel' || s === side)), face = app.art.faces[cell], up = here.length ? Math.sin(t * 0.14) * 1.2 + 2 : 0;
      ctx.save(); ctx.translate(0, -up);
      const box = grow => { ctx.beginPath(); ctx.moveTo(x + 7 - grow, ROW - grow); ctx.lineTo(x + CELL + 7 + grow, ROW - grow); ctx.lineTo(x + CELL + grow, ROW + CELL + grow); ctx.lineTo(x - grow, ROW + CELL + grow); ctx.closePath(); };
      box(here.length ? 3.6 : 1.4); ctx.fillStyle = here.length ? (t % 20 < 10 ? PLAYER[here[0]] : '#ffffff') : 'rgba(255, 243, 214, .5)'; ctx.fill();
      box(0); ctx.save(); ctx.clip();
      if (cell === 'random') { ctx.fillStyle = '#2b1a2e'; ctx.fillRect(x - 4, ROW, CELL + 16, CELL); lettering(ctx, '?', x + CELL / 2 + 3, ROW + CELL / 2 + 1, { size: 36, fill: '#fff3d6', align: 'center' }); } else {
        ctx.fillStyle = themed(ctx, cell, x, x + CELL); ctx.fillRect(x - 4, ROW, CELL + 16, CELL);
        if (face) ctx.drawImage(face, x, ROW - 3, CELL + 6, CELL + 6);
      }
      ctx.restore();
      here.forEach((s, k) => lettering(ctx, TAGS[mode][s], x + CELL / 2 + 4 + (here.length > 1 ? (k ? 16 : -16) : 0), ROW - 9, { size: 12, fill: PLAYER[s], edge: '#fff', width: 4, align: 'center' }));
      ctx.restore();
    });
  }

  #powers(ctx, id) {
    const { power, super: ultra } = ROSTER[id]; let y = 74;
    for (const [tag, { name, blurb }] of [['POWER-UP', power], ['SUPER MOVE', ultra]]) {
      panel(ctx, 214, y - 10, 212, 70, { lean: 0.1, fill: 'rgba(255, 243, 214, .07)', edge: 'rgba(255, 243, 214, .22)', line: 1 });
      label(ctx, tag, 320, y + 2, { size: 10.5, fill: THEME[id].main, align: 'center', space: 1.6, weight: 800 });
      lettering(ctx, name, 320, y + 18, { size: 19, fill: ['#ffffff', THEME[id].light], align: 'center', lean: 0.12 });
      wrap(ctx, blurb, 184, 10.5).forEach((line, i) => label(ctx, line, 320, y + 35 + i * 11.5, { size: 10.5, fill: '#fff3d6', align: 'center' }));
      y += 80;
    }
  }

  #setupPanel(ctx) {
    const k = ease((this.t - this.since) / 14), art = this.app.art.previews.get(this.stage);
    ctx.save(); ctx.globalAlpha = k; ctx.translate(0, (1 - k) * 18);
    heading(ctx, 'READY TO FIGHT?', 322, 34, { size: 21, align: 'center' });
    const x = 208, y = 60, w = 224, h = 126;
    ctx.fillStyle = '#fff3d6'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4); ctx.fillStyle = INK; ctx.fillRect(x, y, w, h);
    if (art) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(art, x, y, w, h); }
    ctx.fillStyle = 'rgba(12, 5, 14, .78)'; ctx.fillRect(x, y + h - 20, w, 20);
    lettering(ctx, STAGES[this.stage].name, 320, y + h - 9.4, { size: 13, fill: '#fff6e0', align: 'center', space: 0.8 });
    this.list.draw(ctx);
    ctx.restore();
  }
}
