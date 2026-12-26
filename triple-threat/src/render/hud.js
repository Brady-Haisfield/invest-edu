/** Health, time, power, combos and the big words in the middle of the screen. */
import { METER, POWER_TICKS, WINS_NEEDED } from '../game/rules.js';
import { label, lettering, widthOf } from './lettering.js';
import { INK, THEME } from './theme.js';

const BAR = { x: 50, y: 11, w: 236, h: 13, lean: 0.42 };
const METER_BAR = { x: 16, y: 338, w: 168, h: 9, lean: 0.42 };
const RAISE = 270; // how far up the power bars move to make room for thumbs
const pop = (t, n = 7) => 1 + Math.max(0, 1 - t / n) ** 2;

/** A slanted box; the slant mirrors on the right half of the screen. */
function slab(ctx, x, y, w, h, lean) {
  ctx.beginPath(); ctx.moveTo(x + h * lean, y); ctx.lineTo(x + w + h * lean, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
}

export class Hud {
  /**
   * Set `raised` to show the power bars at the top, clear of the on-screen buttons.
   * @param {{faces:Record<string, ImageBitmap>, hints?:[object, object]}} o  hints: key names shown when a power is ready
   */
  constructor(match, { faces, things, hints = [{}, {}] }) {
    Object.assign(this, { match, faces, things, hints, t: 0, words: [], raised: false });
    this.sides = match.fighters.map(f => ({ f, lag: 1, wait: 0, meter: 0, combo: null, ready: 99 }));
  }

  say(text, o = {}) { this.words.push({ text, t: 0, life: 70, size: 74, fill: ['#fff8d0', '#ffc02e', '#f0581a'], ...o }); }

  update(events) {
    this.t++;
    const m = this.match;
    for (const e of events) this.#hear(e);
    if (m.cut) return;
    for (const s of this.sides) {
      const share = Math.max(0, s.f.hp / s.f.stats.hp);
      if (share > s.lag) s.lag = share; else if (['hurt', 'shocked', 'bow', 'hooked', 'held', 'flying', 'squashed'].includes(s.f.state)) s.wait = 16; else if (s.wait > 0) s.wait--; else s.lag = Math.max(share, s.lag - 0.009);
      s.meter += (s.f.meter - s.meter) * 0.2;
      s.ready = s.f.meter >= METER.power ? s.ready + 1 : 0;
      if (s.combo && --s.combo.left <= 0) s.combo = null;
      if (s.combo) s.combo.t++;
    }
    for (const w of this.words) w.t++;
    this.words = this.words.filter(w => w.t < w.life);
  }

  #hear(e) {
    const { round, winner } = { round: e.n, winner: e.who };
    if (e.type === 'round') this.say(e.final ? 'FINAL ROUND' : `ROUND ${round}`, { life: 66, enter: 'slide' });
    else if (e.type === 'fight') this.say('FIGHT!', { size: 104, life: 46, enter: 'slam' });
    else if (e.type === 'ko') { this.words = []; this.say(e.both ? 'DOUBLE K.O.' : 'K.O.', { size: e.both ? 92 : 148, life: 128, enter: 'slam', fill: ['#fff2c0', '#ff8a1e', '#d81414'] }); }
    else if (e.type === 'timeup') this.say('TIME UP', { life: 90, enter: 'slam' });
    else if (e.type === 'super' || e.type === 'froth') this.words = []; // time stands still now: a word would stay on top of the cut-in
    else if (e.type === 'winner') {
      this.words = [];
      this.say(winner ? `${winner.stats.name} WINS` : 'DRAW', { life: 165, enter: 'slide', y: 116, size: 66, fill: winner ? ['#ffffff', THEME[winner.id].light, THEME[winner.id].main] : undefined });
      if (e.perfect) this.say('PERFECT!', { life: 165, enter: 'slam', y: 172, size: 38 });
    } else if (e.type === 'transform') {
      const y = this.words.some(w => w.y === 104) ? 158 : 104; // both may power up at once: the second goes below the first
      this.say(`${e.who.stats.power.name}!`, { life: 58, enter: 'slam', y, size: 48, fill: ['#ffffff', ...THEME[e.who.id].aura.slice().reverse()] });
    } else if (e.type === 'hit' && e.combo > 1) {
      const s = this.sides[1 - e.to.side];
      s.combo = { hits: e.combo, damage: Math.round(e.total), left: 74, t: 0 };
    }
  }

  draw(ctx) {
    const m = this.match, veil = ctx.createLinearGradient(0, 0, 0, 58);
    ctx.save();
    veil.addColorStop(0, 'rgba(6, 2, 10, .62)'); veil.addColorStop(1, 'rgba(6, 2, 10, 0)');
    ctx.fillStyle = veil; ctx.fillRect(0, 0, 640, 58);
    this.sides.forEach((s, i) => {
      ctx.save();
      if (i) { ctx.translate(640, 0); ctx.scale(-1, 1); }
      this.#health(ctx, s, i);
      if (this.raised) ctx.translate(0, -RAISE);
      this.#meter(ctx, s, i);
      ctx.restore();
      this.#combo(ctx, s, i);
    });
    this.#clock(ctx, m);
    for (const w of this.words) this.#word(ctx, w);
    ctx.restore();
  }

  /** Text inside the mirrored half has to be mirrored back. */
  #write(ctx, i, text, x, y, o, small = false) {
    ctx.save();
    if (i) { ctx.translate(x, 0); ctx.scale(-1, 1); ctx.translate(-x, 0); if (o.align !== 'center') o = { ...o, align: o.align === 'right' ? 'left' : 'right' }; }
    (small ? label : lettering)(ctx, text, x, y, o);
    ctx.restore();
  }

  #health(ctx, s, i) {
    const { f } = s, { x, y, w, h, lean } = BAR, share = Math.max(0, f.hp / f.stats.hp), theme = THEME[f.id];
    // face
    ctx.save();
    slab(ctx, 6, 7, 38, 36, 0.12); ctx.fillStyle = INK; ctx.fill(); ctx.save(); ctx.clip();
    const back = ctx.createLinearGradient(0, 7, 0, 43); back.addColorStop(0, f.alt ? '#7fa4ff' : theme.light); back.addColorStop(1, f.alt ? '#1b2f86' : theme.main); ctx.fillStyle = back; ctx.fillRect(0, 0, 60, 50);
    const face = this.faces[f.powered ? `${f.id}+` : f.id]; if (face) ctx.drawImage(face, 5, 6, 42, 42);
    ctx.restore();
    slab(ctx, 6, 7, 38, 36, 0.12); ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
    // bar: full length runs toward the clock
    slab(ctx, x - 2, y - 2, w + 4, h + 4, lean); ctx.fillStyle = '#fff3d6'; ctx.fill();
    slab(ctx, x - 0.6, y - 0.6, w + 1.2, h + 1.2, lean); ctx.fillStyle = '#26080c'; ctx.fill();
    const part = (k, fill) => { if (k <= 0.001) return; slab(ctx, x + w * (1 - k), y, w * k, h, lean); ctx.fillStyle = fill; ctx.fill(); };
    part(s.lag, '#ff4a36');
    const low = share < 0.26, beat = low && this.t % 24 < 12, tone = ctx.createLinearGradient(0, y, 0, y + h);
    for (const [at, c] of low ? [[0, beat ? '#ffd0a0' : '#ff8a5a'], [0.5, beat ? '#ff6a3a' : '#e23020'], [1, '#a01410']] : [[0, '#fff6b8'], [0.42, '#ffd23c'], [1, '#f08a12']]) tone.addColorStop(at, c);
    part(share, tone);
    ctx.save(); slab(ctx, x + w * (1 - share), y, w * share, h, lean); ctx.clip(); ctx.fillStyle = 'rgba(255, 255, 255, .34)'; ctx.fillRect(x, y + 1.4, w + 8, 2.6); ctx.restore();
    // name, round wins, items
    this.#write(ctx, i, f.stats.name, 52, 35, { size: 13, fill: '#fff', edge: INK, width: 3, lean: 0.1 });
    const nameWide = widthOf(ctx, f.stats.name, 13);
    this.#write(ctx, i, f.stats.title, 58 + nameWide, 35.6, { size: 8.6, fill: '#ffe2ae', space: 0.6 }, true);
    for (let k = 0; k < WINS_NEEDED; k++) {
      const px = 279 - k * 13, won = f.wins > k;
      ctx.save(); ctx.translate(px, 35); ctx.rotate(Math.PI / 4); ctx.fillStyle = won ? '#ffc93a' : 'rgba(20, 8, 14, .8)'; ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1; ctx.fillRect(-3.7, -3.7, 7.4, 7.4); ctx.strokeRect(-3.7, -3.7, 7.4, 7.4);
      ctx.restore();
    }
    let ix = this.raised ? 208 : 52; const iy = this.raised ? 71 : 53;
    for (const [kind, left] of [['glove', f.buffs.glove / 360], ['kicks', f.buffs.kicks / 360], ['shield', f.buffs.shield ? 1 : 0]]) {
      if (left <= 0) continue;
      ctx.save(); ctx.globalAlpha = left < 0.25 && this.t % 14 < 7 ? 0.35 : 1; ctx.fillStyle = 'rgba(12, 5, 12, .66)'; ctx.beginPath(); ctx.arc(ix + 8, iy, 8.5, 0, 7); ctx.fill();
      this.things?.put(ctx, kind, ix + 8, iy, { scale: 0.42 }); ctx.strokeStyle = '#ffe28a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(ix + 8, iy, 8.5, -1.571, -1.571 + 6.283 * left); ctx.stroke(); ctx.restore();
      ix += 21;
    }
  }

  #meter(ctx, s, i) {
    const { f } = s, { x, y, w, h, lean } = METER_BAR, theme = THEME[f.id], full = f.meter >= METER.super, ready = f.meter >= METER.power, blink = this.t % 30 < 18, keys = this.hints[i];
    slab(ctx, x - 1.8, y - 1.8, w + 3.6, h + 3.6, lean); ctx.fillStyle = full && blink ? '#ffffff' : '#fff3d6'; ctx.fill();
    slab(ctx, x - 0.5, y - 0.5, w + 1, h + 1, lean); ctx.fillStyle = '#120a1c'; ctx.fill();
    const k = Math.min(1, s.meter / METER.max), tone = ctx.createLinearGradient(x, 0, x + w, 0);
    tone.addColorStop(0, theme.main); tone.addColorStop(1, theme.light);
    if (k > 0.004) { slab(ctx, x, y, w * k, h, lean); ctx.fillStyle = tone; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = `rgba(255, 255, 255, ${full ? 0.35 + 0.3 * Math.sin(this.t * 0.3) : 0.25})`; ctx.fillRect(x, y + 1, w + 6, 2); ctx.restore(); }
    ctx.fillStyle = INK; slab(ctx, x + w / 2 - 0.9, y, 1.8, h, lean); ctx.fill();
    if (f.powered) { // time left on the power-up
      slab(ctx, x + 4, y - 7.5, (w - 4) * f.power / POWER_TICKS, 3, lean); ctx.fillStyle = f.power < 120 && this.t % 14 < 7 ? '#fff' : theme.aura[1]; ctx.fill();
      this.#write(ctx, i, f.stats.power.name, x + 6, y - 16, { size: 11, fill: theme.light, edge: INK, width: 3, lean: 0.1 });
    } else if (full || ready) {
      const [key, name] = [keys.big, full ? f.stats.super.name : f.stats.power.name];
      const grow = pop(s.ready, 10); let at = x + 4;
      if (key) { const wide = widthOf(ctx, key, 9) + 8; ctx.fillStyle = blink ? '#fff' : theme.light; ctx.beginPath(); ctx.roundRect(at, y - 21, wide, 12.5, 2.6); ctx.fill(); this.#write(ctx, i, key, at + wide / 2, y - 14.4, { size: 9, fill: INK, align: 'center' }); at += wide + 5; }
      this.#write(ctx, i, `${name}${full ? '!' : ''}`, at, y - 14.6, { size: 11.5, fill: full && blink ? '#ffffff' : theme.light, edge: INK, width: 3, lean: 0.1, grow });
    } else this.#write(ctx, i, 'POWER', x + 4, y - 7.8, { size: 8, fill: '#f4e6cf', edge: 'rgba(16, 6, 14, .7)', width: 2.2, space: 1.4 }, true);
  }

  #combo(ctx, { combo }, i) {
    if (!combo) return;
    ctx.save(); if (this.raised) ctx.translate(0, 26);
    const x = i ? 616 : 24, align = i ? 'right' : 'left', slide = Math.max(0, 1 - combo.left / 10) * (i ? 90 : -90);
    lettering(ctx, String(combo.hits), x + slide, 98, { size: 46, fill: ['#fffbe0', '#ffc93a', '#ff7a1e'], edge: INK, width: 7, align, lean: 0.14, grow: pop(combo.t, 6) });
    const wide = widthOf(ctx, String(combo.hits), 46) + 8;
    lettering(ctx, 'HITS', x + (i ? -wide : wide) + slide, 92, { size: 21, fill: '#fff', edge: INK, width: 5, align, lean: 0.14 });
    label(ctx, `${combo.damage} DAMAGE`, x + (i ? -wide : wide) + slide, 111, { size: 11.5, fill: '#ffe2ae', edge: INK, width: 3, align });
    ctx.restore();
  }

  #clock(ctx, m) {
    const left = m.practice ? null : Math.ceil(m.left / 60), rush = left != null && left <= 10 && m.live;
    ctx.save(); ctx.translate(320, 23);
    ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-17, -17); ctx.lineTo(17, -17); ctx.lineTo(26, 0); ctx.lineTo(17, 17); ctx.lineTo(-17, 17); ctx.closePath();
    ctx.fillStyle = 'rgba(16, 7, 14, .92)'; ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1.8; ctx.fill(); ctx.stroke(); ctx.restore();
    lettering(ctx, left == null ? '∞' : String(left).padStart(2, '0'), 320, 24, { size: 25, fill: rush ? (this.t % 30 < 15 ? '#ff5a3a' : '#ffd0a0') : ['#ffffff', '#ffdf8a'], align: 'center', grow: rush ? pop(60 - (m.left % 60 || 60), 9) * 0.92 : 1 });
  }

  #word(ctx, { text, t, life, size, fill, enter, y = 158 }) {
    const out = Math.max(0, (t - life + 10) / 10); let x = 320, grow = 1, alpha = 1 - out;
    if (enter === 'slide') { x = 320 - Math.max(0, 1 - t / 9) ** 2 * 500 + out ** 2 * 460 + (t - life / 2) * 0.22; } else { grow = 1 + Math.max(0, 1 - t / 7) ** 2 * 2.2 + out * 0.4; alpha *= Math.min(1, t / 3); }
    lettering(ctx, text, x + 3, y + 5, { size, fill: 'rgba(10, 2, 8, .55)', align: 'center', lean: 0.14, grow, alpha });
    lettering(ctx, text, x, y, { size, fill, edge: INK, width: size * 0.17, align: 'center', lean: 0.14, grow, alpha });
  }
}
