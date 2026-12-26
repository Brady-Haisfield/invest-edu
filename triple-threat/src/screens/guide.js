/** How to play: the keys, the basics, and each fighter's moves. */
import { MOVES } from '../game/moves.js';
import { FIGHTERS, ROSTER } from '../game/rules.js';
import { CAPS } from '../input/keys.js';
import { label, lettering, widthOf, wrap } from '../render/lettering.js';
import { INK, THEME } from '../render/theme.js';
import { backdrop, bust, heading, hint, keycap, panel, themed } from '../ui/paint.js';

const PAGES = ['KEYS', 'BASICS', ...FIGHTERS];
const BASICS = [
  ['HIT', 'Keep tapping for a combo, then press power to finish it. Jump, crouch or lean in for other hits.'],
  ['BLOCK', 'Hold it to stop punches, kicks and most powers. Grabbed? Tap it quickly to break free.'],
  ['THROW', 'Opponent hiding behind a block? Go up close, hold toward them and hit.'],
  ['BIG POWER', 'Your bar fills as you fight. Half a bar: power-up. A full bar: super move.'],
  ['ITEMS', 'Walk into what drops for health, power, damage, speed or a shield. Tap left or right twice to dash.'],
  ['THE CAN', 'Rare! Drink it and your friend flies in, pours his over them, and the round is yours.'],
];
const ACTIONS = [['block', 'BLOCK', 'HOLD IT'], ['hit', 'HIT', 'KEEP TAPPING FOR A COMBO'], ['special', 'POWER', 'ADD AN ARROW FOR OTHER POWERS'], ['big', 'BIG POWER', 'WHEN YOUR BAR GLOWS']];
const tabX = i => 98 + i * 92;

export class Guide {
  /** @param {() => void} close  @param {string} [who] fighter to open on */
  constructor(app, close, who) { Object.assign(this, { app, close, at: who ? PAGES.indexOf(who) : 0, t: 0 }); }

  #turn(dir) { this.at = (this.at + dir + PAGES.length) % PAGES.length; this.app.sound.play('move'); }
  #leave() { this.app.sound.play('back'); this.close(); }

  update(leaving) {
    this.t++;
    if (leaving) return;
    const { menu } = this.app.input;
    if (menu.back || menu.ok) this.#leave(); else if (menu.left) this.#turn(-1); else if (menu.right) this.#turn(1);
  }

  pointer({ type, x, y }) {
    if (y < 32 && x < 90) { if (type === 'down') this.#leave(); return true; }
    const i = PAGES.findIndex((_, k) => x > tabX(k) - 4 && x < tabX(k) + 88 && y > 38 && y < 66);
    if (i >= 0 && type === 'down' && i !== this.at) { this.at = i; this.app.sound.play('move'); }
    return i >= 0;
  }

  draw(ctx) {
    const page = PAGES[this.at], { app, t } = this;
    if (THEME[page]) { ctx.fillStyle = themed(ctx, page, 0, 640); ctx.fillRect(0, 0, 640, 360); ctx.fillStyle = 'rgba(12, 4, 12, .62)'; ctx.fillRect(0, 0, 640, 360); } else backdrop(ctx, t);
    heading(ctx, 'HOW TO PLAY', 322, 20, { size: 21, align: 'center' });
    label(ctx, '‹ BACK', 16, 16, { size: 12, fill: 'rgba(255, 246, 224, .8)' });
    PAGES.forEach((name, i) => {
      const on = i === this.at;
      panel(ctx, tabX(i), 40, 80, 22, { fill: on ? '#ffc93a' : 'rgba(14, 6, 14, .7)', edge: on ? '#fff' : 'rgba(255, 243, 214, .3)' });
      lettering(ctx, name.toUpperCase(), tabX(i) + 42, 51.6, { size: 13.5, fill: on ? INK : '#fff3d6', align: 'center', lean: 0.12 });
    });
    if (page === 'KEYS') this.#keys(ctx); else if (page === 'BASICS') this.#basics(ctx); else this.#moves(ctx, page);
    hint(ctx, `${THEME[page] ? '→ MEANS TOWARD YOUR OPPONENT   ·   ' : ''}${app.fingers ? 'TAP A TAB TO TURN THE PAGE' : '← / → TO TURN THE PAGE   ·   ESC TO GO BACK'}`);
  }

  #keys(ctx) {
    const easy = CAPS.solo;
    panel(ctx, 32, 76, 336, 258, { lean: 0.03 });
    lettering(ctx, 'ONE PLAYER', 54, 97, { size: 21, fill: '#ff9a7a', lean: 0.12 });
    for (const [key, x, y] of [['up', 90, 124], ['left', 64, 148], ['down', 90, 148], ['right', 116, 148]]) keycap(ctx, easy[key], x, y, { align: 'center', h: 21 });
    label(ctx, 'MOVE, JUMP, CROUCH', 146, 137, { size: 17, fill: '#fff6e0', space: 0.5 });
    ACTIONS.forEach(([key, name, note], i) => {
      const y = 189 + i * 39;
      keycap(ctx, easy[key], 90, y, { align: 'center', h: 25 });
      lettering(ctx, name, 146, y - 5, { size: 19, fill: i > 1 ? ['#fffbe6', '#ffc93a'] : '#ffffff', lean: 0.12 });
      label(ctx, note, 147, y + 11, { size: 11, fill: 'rgba(255, 246, 224, .8)', space: 0.5 });
    });

    panel(ctx, 382, 76, 238, 258, { lean: 0.03 });
    lettering(ctx, 'TWO PLAYERS', 402, 97, { size: 21, fill: '#8fb2ff', lean: 0.12 });
    label(ctx, 'PLAYER 1', 492, 122, { size: 10.5, fill: '#ff9a7a', align: 'center', weight: 800, space: 0.5 });
    label(ctx, 'PLAYER 2', 564, 122, { size: 10.5, fill: '#8fb2ff', align: 'center', weight: 800, space: 0.5 });
    const line = (name, y, caps) => { label(ctx, name, 400, y, { size: 13, fill: '#fff6e0', space: 0.4 }); caps.forEach((cap, p) => keycap(ctx, cap, 492 + p * 72, y, { align: 'center', h: 16.5 })); };
    line('MOVE', 145, ['W A S D', '↑ ← ↓ →']);
    ACTIONS.forEach(([key, name], i) => line(name, 173 + i * 28, CAPS.duel.map(c => c[key])));
    label(ctx, 'PLAYER 2 CAN ALSO USE', 501, 287, { size: 10.5, fill: 'rgba(255, 246, 224, .7)', align: 'center', space: 0.4 });
    label(ctx, '0  1  2  3  ON THE NUMBER PAD.', 501, 301, { size: 10.5, fill: 'rgba(255, 246, 224, .7)', align: 'center', space: 0.4 });
    label(ctx, 'CONTROLLERS WORK TOO.', 501, 315, { size: 10.5, fill: 'rgba(255, 246, 224, .7)', align: 'center', space: 0.4 });
  }

  #basics(ctx) {
    panel(ctx, 62, 80, 512, 252, { lean: 0.03 });
    BASICS.forEach(([name, text], i) => {
      const y = 102 + i * 40;
      lettering(ctx, name, 84, y, { size: 18, fill: ['#fffbe6', '#ffc93a'], lean: 0.12 });
      wrap(ctx, text, 366, 14).forEach((line, k, all) => label(ctx, line, 190, y + (k - (all.length - 1) / 2) * 15, { size: 14, fill: '#fff6e0' }));
    });
  }

  #moves(ctx, id) {
    const { name, title, moves, power, super: ultra } = ROSTER[id], theme = THEME[id], art = this.app.art.busts[id], cap = CAPS.solo;
    ctx.save(); ctx.beginPath(); ctx.rect(0, 66, 250, 294); ctx.clip(); if (art) bust(ctx, art, 104, 154, 2.0); ctx.restore();
    const floor = ctx.createLinearGradient(0, 260, 0, 360); floor.addColorStop(0, 'rgba(12, 4, 12, 0)'); floor.addColorStop(1, 'rgba(12, 4, 12, .9)'); ctx.fillStyle = floor; ctx.fillRect(0, 250, 640, 110);
    lettering(ctx, name, 24, 306, { size: 42, fill: ['#ffffff', theme.light, theme.main], edge: INK, width: 8, lean: 0.14 });
    label(ctx, title, 26, 331, { size: 13, fill: '#fff3d6', edge: INK, width: 3, space: 1.4 });
    panel(ctx, 212, 76, 404, 258, { lean: 0.03 });
    const special = cap.special, rows = [
      [[special], MOVES[moves.neutral]], [['→', '+', special], MOVES[moves.forward]], [['↑', '/', '↓', '+', special], MOVES[moves.updown]],
      [[cap.big], { ...power, tag: 'HALF A BAR' }], [[cap.big], { ...ultra, tag: 'FULL BAR' }],
    ];
    rows.forEach(([keys, move], i) => {
      const y = 100 + i * 48; let x = 230;
      for (const k of keys) { if (k === '+' || k === '/') { label(ctx, k, x + 1, y, { size: 13, fill: '#fff3d6' }); x += 10; } else x += keycap(ctx, k, x, y, { h: 17 }) + 4; }
      lettering(ctx, move.name, 326, y - 1, { size: 17.5, fill: i > 2 ? ['#fffbe6', theme.light] : '#ffffff', lean: 0.12 });
      if (move.tag) label(ctx, move.tag, 334 + widthOf(ctx, move.name, 17.5), y - 0.4, { size: 10, fill: theme.main, weight: 800, space: 0.8 });
      wrap(ctx, move.blurb, 268, 11.5).forEach((line, k) => label(ctx, line, 326, y + 14.5 + k * 12, { size: 11.5, fill: 'rgba(255, 246, 224, .85)' }));
    });
  }
}
