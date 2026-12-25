/** How to play: the keys, the basics, and each fighter's moves. */
import { MOVES } from '../game/moves.js';
import { FIGHTERS, ROSTER } from '../game/rules.js';
import { CAPS } from '../input/keys.js';
import { label, lettering, widthOf, wrap } from '../render/lettering.js';
import { INK, THEME } from '../render/theme.js';
import { backdrop, bust, heading, hint, keycap, panel, themed } from '../ui/paint.js';

const PAGES = ['KEYS', 'BASICS', ...FIGHTERS];
const BASICS = [
  ['BLOCK', 'Hold away from your opponent. Crouch to block sweeps, stand to block jump attacks.'],
  ['DASH', 'Tap left or right twice, quickly.'],
  ['THROW', 'Press punch and kick together, up close. It beats blocking.'],
  ['COMBO', 'Keep tapping punch, then finish with a special move before they recover.'],
  ['POWER', 'Your bar fills as you land hits and take them. Half a bar: power-up. A full bar: super move.'],
  ['ITEMS', 'Things drop in during a round. Walk into them first for health, power, speed or a shield.'],
];
const ROWS = [['left', 'MOVE LEFT'], ['right', 'MOVE RIGHT'], ['up', 'JUMP'], ['down', 'CROUCH'], ['punch', 'PUNCH'], ['kick', 'KICK'], ['special', 'SPECIAL MOVE'], ['power', 'POWER-UP'], ['super', 'SUPER MOVE']];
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
    for (const p of [0, 1]) {
      const x = 46 + p * 284;
      panel(ctx, x - 14, 80, 262, 238, { lean: 0.03 });
      lettering(ctx, `PLAYER ${p + 1}`, x + 6, 97, { size: 19, fill: p ? '#8fb2ff' : '#ff9a7a', lean: 0.12 });
      ROWS.forEach(([key, text], i) => { const y = 121 + i * 22; keycap(ctx, CAPS[p][key], x + 24, y, { align: 'center', h: 16.5 }); label(ctx, text, x + 48, y + 0.4, { size: 13.5, fill: i > 5 ? '#ffd98a' : '#fff6e0', space: 0.5 }); });
      if (!p) continue;
      label(ctx, 'OR ON THE NUMBER PAD', x + 132, 190, { size: 9.5, fill: 'rgba(255, 246, 224, .65)' });
      ['1', '2', '3', '4', '5'].forEach((k, i) => keycap(ctx, k, x + 168, 209 + i * 22, { align: 'center', h: 16.5, tone: '#e3dcd0' }));
    }
    label(ctx, 'PLAYING ALONE? BOTH SETS OF KEYS WORK. CONTROLLERS WORK TOO.', 320, 332, { size: 10.5, fill: '#ffd98a', align: 'center', space: 0.5 });
  }

  #basics(ctx) {
    panel(ctx, 62, 80, 512, 252, { lean: 0.03 });
    BASICS.forEach(([name, text], i) => {
      const y = 102 + i * 40;
      lettering(ctx, name, 84, y, { size: 18, fill: ['#fffbe6', '#ffc93a'], lean: 0.12 });
      wrap(ctx, text, 380, 14).forEach((line, k, all) => label(ctx, line, 176, y + (k - (all.length - 1) / 2) * 15, { size: 14, fill: '#fff6e0' }));
    });
  }

  #moves(ctx, id) {
    const { name, title, moves, power, super: ultra } = ROSTER[id], theme = THEME[id], art = this.app.art.busts[id], cap = CAPS[0];
    ctx.save(); ctx.beginPath(); ctx.rect(0, 66, 250, 294); ctx.clip(); if (art) bust(ctx, art, 104, 154, 2.0); ctx.restore();
    const floor = ctx.createLinearGradient(0, 260, 0, 360); floor.addColorStop(0, 'rgba(12, 4, 12, 0)'); floor.addColorStop(1, 'rgba(12, 4, 12, .9)'); ctx.fillStyle = floor; ctx.fillRect(0, 250, 640, 110);
    lettering(ctx, name, 24, 306, { size: 42, fill: ['#ffffff', theme.light, theme.main], edge: INK, width: 8, lean: 0.14 });
    label(ctx, title, 26, 331, { size: 13, fill: '#fff3d6', edge: INK, width: 3, space: 1.4 });
    panel(ctx, 212, 76, 404, 258, { lean: 0.03 });
    const special = cap.special, rows = [
      [[special], MOVES[moves.neutral]], [['→', '+', special], MOVES[moves.forward]], [['↑', '/', '↓', '+', special], MOVES[moves.updown]],
      [[cap.power], { ...power, tag: 'HALF A BAR' }], [[cap.super], { ...ultra, tag: 'FULL BAR' }],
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
