/** Title picture and main menu. */
import { FIGHTERS } from '../game/rules.js';
import { lettering, widthOf } from '../render/lettering.js';
import { INK, THEME } from '../render/theme.js';
import { List } from '../ui/list.js';
import { bust, ease, hint, mix, streaks, themed } from '../ui/paint.js';
import { Guide } from './guide.js';
import { optionsList } from './options.js';
import { Select } from './select.js';

const DROP = 26, SLAM = 44; // ticks: panels arriving, logo landing

export class Title {
  /** @param {import('../app.js').App} app  @param {boolean} menu  skip straight to the menu */
  constructor(app, menu = false) {
    Object.assign(this, { app, t: menu ? 200 : 0, open: menu ? 1 : 0, menu, page: 'main' });
    const pick = mode => () => app.go(new Select(app, mode));
    this.main = new List([
      { text: '1 PLAYER', note: 'FIGHT THE COMPUTER', act: pick('solo') },
      { text: '2 PLAYERS', note: 'TWO PEOPLE, ONE KEYBOARD (OR TWO CONTROLLERS)', act: pick('duel') },
      { text: 'PRACTICE', note: 'TRY EVERY MOVE WITH ENDLESS POWER', act: pick('practice') },
      { text: 'WATCH A FIGHT', note: 'SIT BACK WHILE THE COMPUTER PLAYS ITSELF', act: pick('watch') },
      { text: 'HOW TO PLAY', note: 'KEYS, MOVES AND POWERS', act: () => app.go(new Guide(app, () => app.go(new Title(app, true)))) },
      { text: 'OPTIONS', note: 'SOUND, MUSIC AND FLASHES', act: () => { this.page = 'options'; } },
    ], { x: 26, y: 142, w: 208, h: 25, gap: 5 });
    this.options = optionsList(app, () => { this.page = 'main'; }, { x: 26, y: 126, w: 222, h: 21, gap: 3.6 });
  }

  get list() { return this.page === 'main' ? this.main : this.options; }

  enter() { this.app.sound.music('title'); this.app.art.rest(); }

  #start() { this.menu = true; this.t = Math.max(this.t, 200); this.app.sound.play('ok'); this.app.sound.music('title'); }

  update(leaving) {
    const { app } = this, nav = app.input.menu;
    this.t++;
    if (this.t === SLAM && !this.menu) { app.sound.play('bigHit'); app.sound.say('title'); }
    this.open += ((this.menu ? 1 : 0) - this.open) * 0.14;
    if (leaving) return;
    if (!this.menu) { if (app.input.any) this.#start(); return; }
    if (nav.back) { if (this.page !== 'main') this.page = 'main'; else { this.menu = false; this.t = 200; } app.sound.play('back'); return; }
    this.list.update(nav, name => app.sound.play(name));
  }

  pointer(e) {
    if (!this.menu) { if (e.type === 'down') this.#start(); return true; }
    return this.list.pointer(e, name => this.app.sound.play(name));
  }

  draw(ctx) {
    const { app, t, open } = this, k = open;
    ctx.fillStyle = INK; ctx.fillRect(0, 0, 640, 360);
    const x0 = mix(-30, 252, k), wide = mix(213, 118, k);
    FIGHTERS.forEach((id, i) => {
      const drop = 1 - ease((t - i * 7) / DROP), from = x0 + i * wide, dy = drop * (i % 2 ? 380 : -380), lean = 72;
      const shape = grow => { ctx.beginPath(); ctx.moveTo(from + lean - grow, -10); ctx.lineTo(from + wide + lean + grow + (i === 2 ? 120 : 0), -10); ctx.lineTo(from + wide + grow + (i === 2 ? 120 : 0), 370); ctx.lineTo(from - grow, 370); ctx.closePath(); };
      ctx.save(); ctx.translate(0, dy);
      shape(2); ctx.fillStyle = '#fff3d6'; ctx.fill();
      shape(0); ctx.save(); ctx.clip();
      ctx.fillStyle = themed(ctx, id, from, from + wide + lean); ctx.fillRect(-60, -10, 780, 380);
      const back = app.art.previews.get(THEME[id].stage);
      if (back) { ctx.globalAlpha = 0.3; ctx.globalCompositeOperation = 'multiply'; ctx.drawImage(back, from - 60 + lean / 2, -6, 380, 214); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
      streaks(ctx, t + i * 300, 16, 1.6);
      const art = app.art.busts[id];
      if (art) bust(ctx, art, from + wide * 0.5 + lean * 0.68, mix(104, 122, k) + Math.sin(t * 0.03 + i * 2) * 1.2, mix(2.2, 1.66, k));
      const floor = ctx.createLinearGradient(0, mix(160, 230, k), 0, 360); floor.addColorStop(0, 'rgba(12, 4, 12, 0)'); floor.addColorStop(1, 'rgba(12, 4, 12, .92)');
      ctx.fillStyle = floor; ctx.fillRect(-60, 150, 780, 220);
      ctx.restore();
      const name = id.toUpperCase(), show = Math.max(0, k * 2 - 1);
      if (show > 0) lettering(ctx, name, from + wide * 0.5 + 8, 330, { size: 25, fill: ['#ffffff', THEME[id].light], edge: INK, width: 5, align: 'center', lean: 0.14, alpha: show });
      ctx.restore();
    });
    this.#logo(ctx, k);
    if (this.menu) {
      const shade = ctx.createLinearGradient(0, 0, 300, 0); shade.addColorStop(0, `rgba(10, 4, 12, ${0.55 * k})`); shade.addColorStop(1, 'rgba(10, 4, 12, 0)');
      ctx.save(); ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = shade; ctx.fillRect(0, 0, 300, 360); ctx.restore();
      this.list.draw(ctx, Math.min(1, k * 1.4));
      hint(ctx, this.list.item.note ?? '', 28, 341, 'left');
    } else if (t > SLAM + 30 && t % 70 < 46) lettering(ctx, app.fingers ? 'TAP TO START' : 'PRESS ANY KEY', 320, 326, { size: 17, fill: '#fff6e0', edge: INK, width: 5, align: 'center', space: 2.5 });
  }

  #logo(ctx, k) {
    const { t } = this, land = this.menu ? 1 : Math.min(1, Math.max(0, (t - SLAM + 9) / 9)), grow = 1 + (1 - land) ** 2 * 2.4, size = mix(98, 53, k);
    if (!land) return;
    const a = widthOf(ctx, 'TRIPLE', 98), b = widthOf(ctx, 'THREAT', 98), gap = 26, left = 320 - (a + gap + b) / 2;
    const words = [['TRIPLE', mix(left, 30, k), mix(262, 40, k)], ['THREAT', mix(left + a + gap, 44, k), mix(262, 92, k)]];
    ctx.save(); ctx.translate(320, 262); ctx.scale(mix(grow, 1, k), mix(grow, 1, k)); ctx.translate(-320, -262);
    for (const [text, x, y] of words) {
      lettering(ctx, text, x + size * 0.03, y + size * 0.075, { size, fill: '#12060c', edge: '#12060c', width: size * 0.24, lean: 0.14, alpha: 0.6 * land });
      lettering(ctx, text, x, y, { size, fill: '#fff3d6', edge: '#fff3d6', width: size * 0.225, lean: 0.14, alpha: land });
      lettering(ctx, text, x, y, { size, fill: ['#fffdf0', '#ffd23c', '#ff6a1a', '#d4240e'], edge: INK, width: size * 0.17, lean: 0.14, alpha: land });
    }
    ctx.restore();
    if (t >= SLAM && t < SLAM + 14 && !this.menu) { ctx.save(); ctx.globalAlpha = (1 - (t - SLAM) / 14) * (this.app.options.flashes ? 0.8 : 0.25); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 640, 360); ctx.restore(); }
  }
}
