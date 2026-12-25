/** Objects that are not people: plates, the giant barbell, the giant fish, the hook, and items to pick up. */
import { SHOTS } from '../game/shots.js';
import { json, picture } from './files.js';
import { glow } from './textures.js';
import { ITEM_COLORS } from './reactions.js';

export class Things {
  static async load() {
    const index = await json('things/index.json'), out = new Things();
    await Promise.all(Object.entries(index).map(async ([name, [px, ox, oy]]) => { const img = await picture(`things/${name}.webp`); out[name] = { img, x: -ox / px, y: -oy / px, w: img.width / px, h: img.height / px }; }));
    return out;
  }

  /** Draw one thing centred on its own origin; y points down here. */
  put(ctx, name, x, y, { turn = 0, scale = 1, flip = 1, alpha = 1 } = {}) {
    const p = this[name];
    ctx.save();
    ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(turn); ctx.scale(scale * flip, scale);
    ctx.drawImage(p.img, p.x, p.y, p.w, p.h);
    ctx.restore();
  }

  /* ------------------------------------------------------------- in flight */

  /** Things that belong behind the fighters, such as a barbell in someone's hands. */
  drawBehind(ctx, shots, t) {
    for (const s of shots) {
      if (s.type === 'barbell' && s.phase === 'held') this.#held(ctx, s);
      if (s.type === 'bolt' && s.t < SHOTS.bolt.lock) mark(ctx, s, t);
    }
  }

  draw(ctx, shots, t) {
    for (const s of shots) {
      if (s.type === 'plate') this.#plate(ctx, s);
      else if (s.type === 'wave') wave(ctx, s, t);
      else if (s.type === 'hook') this.#line(ctx, s, t);
      else if (s.type === 'barbell' && s.phase !== 'held') this.put(ctx, 'barbell', s.x, -s.y + (s.phase === 'down' ? Math.max(0, 6 - s.t) * -1.2 : 0), { turn: s.turn * Math.PI / 180, alpha: s.phase === 'down' ? Math.min(1, (SHOTS.barbell.rest - s.t) / 10) : 1 });
      else if (s.type === 'fish') this.#fish(ctx, s, t);
    }
  }

  #plate(ctx, s) {
    const turn = s.t * 0.46 * Math.sign(s.vx);
    for (const k of [3, 2, 1]) this.put(ctx, 'plate', s.x - s.vx * k * 1.7, -s.y + s.vy * k * 1.7, { turn: turn - k * 0.5, alpha: 0.13 * (4 - k) });
    this.put(ctx, 'plate', s.x, -s.y, { turn });
  }

  /** The bar grows out of a flash as Max takes hold of it, and trembles under its own weight. */
  #held(ctx, s) {
    const k = Math.min(1, s.t / 10), shiver = s.t > 34 ? Math.sin(s.t * 2.3) * 1.3 : 0;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.max(0, 1 - s.t / 22); ctx.drawImage(glow('#ffb03a'), s.x - 190, -s.y - 60, 380, 120); ctx.restore();
    this.put(ctx, 'barbell', s.x, -s.y + shiver, { scale: 0.3 + 0.7 * k * (2 - k), turn: shiver * 0.006 });
  }

  #line(ctx, s, t) {
    const f = s.by, [tx, ty] = f.point(f.frame.tips.tip ? 'tip' : 'nh'), taut = s.phase === 'stuck';
    const far = Math.hypot(s.x - tx, s.y - ty), sag = taut ? Math.sin(t * 1.7) * 1.6 : s.phase === 'out' ? -far * 0.1 : far * 0.09;
    ctx.save();
    ctx.lineCap = 'round';
    const strong = s.heavy || s.big;
    const path = () => { ctx.beginPath(); ctx.moveTo(tx, -ty); ctx.quadraticCurveTo((tx + s.x) / 2, -(ty + s.y) / 2 + sag, s.x, -s.y); ctx.stroke(); };
    if (strong) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(38, 178, 230, .4)'; ctx.lineWidth = 6; path(); ctx.globalCompositeOperation = 'source-over'; }
    ctx.strokeStyle = 'rgba(20, 40, 54, .5)'; ctx.lineWidth = strong ? 2.6 : 1.7; path();
    ctx.strokeStyle = strong ? '#e8fdff' : '#fbfdf4'; ctx.lineWidth = strong ? 1.5 : 0.85; path();
    ctx.restore();
    if (!taut) this.put(ctx, 'lure', s.x, -s.y, { flip: s.phase === 'in' ? -f.face : f.face, turn: Math.sin(t * 0.5) * 0.16 });
  }

  #fish(ctx, s, t) {
    const { flight, rest } = SHOTS.fish;
    if (!s.landed) {
      const k = Math.max(0, s.t) / flight, climb = Math.cos(k * Math.PI * 0.86) * 0.86;
      this.put(ctx, t % 14 < 7 ? 'fish0' : 'fish1', s.x, -s.y - 40, { flip: s.dir, turn: -climb * 1.05 * s.dir });
    } else { // slaps the ground a couple of times, then sinks out of sight
      const flop = Math.abs(Math.sin(s.t * 0.3)) * 15 * Math.exp(-s.t / 18), gone = Math.max(0, s.t - rest + 14) / 14;
      this.put(ctx, s.t % 18 < 9 && s.t < 40 ? 'fish1' : 'fish0', s.x, -42 - flop, { flip: s.dir, turn: Math.sin(s.t * 0.3) * 0.07 * Math.exp(-s.t / 20), alpha: 1 - gone });
    }
  }

  /* --------------------------------------------------------------- pickups */

  drawPickup(ctx, p, t) {
    const color = ITEM_COLORS[p.kind], bob = p.y > 0 ? 0 : Math.sin(t * 0.09) * 3 + 3, y = -p.y - 19 - bob, blink = p.t > 520 && p.t % 14 < 6 ? 0.25 : 1;
    ctx.save();
    ctx.globalAlpha = blink; ctx.globalCompositeOperation = 'lighter';
    const beam = ctx.createLinearGradient(0, y - 110, 0, 0); beam.addColorStop(0, 'rgba(255, 255, 255, 0)'); beam.addColorStop(1, color);
    ctx.globalAlpha = 0.3 * blink; ctx.fillStyle = beam; ctx.fillRect(p.x - 13, y - 110, 26, -y + 110);
    ctx.globalAlpha = 0.8 * blink; ctx.drawImage(glow(color), p.x - 38, y - 38, 76, 76);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = blink;
    this.put(ctx, p.kind, p.x, y, { turn: Math.sin(t * 0.06) * 0.13 });
    ctx.restore();
  }
}

/** Circle on the ground where a thunderbolt is about to land. */
function mark(ctx, s, t) {
  const k = Math.max(0, s.t) / SHOTS.bolt.lock, r = 56 - 26 * k;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.35 + 0.6 * k; ctx.drawImage(glow('#ffb61e'), s.x - 60, -14, 120, 28);
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(s.x, 0, r, r * 0.21, 0, 0, 7); ctx.stroke();
  ctx.setLineDash([7, 6]); ctx.lineDashOffset = t * 1.5; ctx.beginPath(); ctx.ellipse(s.x, 0, r * 0.72, r * 0.15, 0, 0, 7); ctx.stroke();
  ctx.globalAlpha = 0.25 * k; ctx.fillStyle = '#ffe28a'; ctx.fillRect(s.x - 1.5 - 5 * k, -330, 3 + 10 * k, 330);
  ctx.restore();
}

/** Bow Down: crescents of light racing along the ground. */
function wave(ctx, s, t) {
  const dir = Math.sign(s.vx), fade = Math.min(1, s.left / 60, (s.t + 2) / 4), tall = s.whole ? 1.22 : 1;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(s.x, 0); ctx.scale(dir, 1);
  ctx.globalAlpha = 0.62 * fade; ctx.drawImage(glow('#ffae1e'), -86, -124 * tall, 128, 150 * tall);
  for (let i = 0; i < 4; i++) {
    const back = -i * 15, h = (104 - i * 13) * tall + Math.sin(t * 0.6 + i) * 3, w = 25 - i * 3;
    ctx.globalAlpha = fade * (0.95 - i * 0.24);
    const fill = ctx.createLinearGradient(back - w, 0, back + w * 0.7, 0); fill.addColorStop(0, 'rgba(255, 170, 30, 0)'); fill.addColorStop(0.75, 'rgba(255, 214, 96, .9)'); fill.addColorStop(1, '#fffbe2');
    ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(back - w, 2); ctx.quadraticCurveTo(back + w * 1.5, -h * 0.45, back - w * 0.8, -h); ctx.quadraticCurveTo(back + w * 0.35, -h * 0.45, back - w, 2); ctx.fill();
  }
  ctx.globalAlpha = fade * 0.8; ctx.fillStyle = 'rgba(255, 232, 150, .8)'; ctx.fillRect(-95, -1.6, 112, 2.4);
  ctx.restore();
}
