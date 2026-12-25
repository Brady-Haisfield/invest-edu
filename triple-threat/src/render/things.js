/** Objects that are not people: race wheels, the bike, the giant fish, the hook, and items to pick up. */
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

  /** Things that belong behind the fighters. */
  drawBehind(ctx, shots, t) {
    for (const s of shots) {
      if (s.type === 'bolt' && s.t < SHOTS.bolt.lock) mark(ctx, s, t);
      else if (s.type === 'bike') this.#bike(ctx, s);
      else if (s.type === 'surf') surf(ctx, s, t, false);
    }
  }

  draw(ctx, shots, t) {
    for (const s of shots) {
      if (s.type === 'wheel') this.#wheel(ctx, s);
      else if (s.type === 'surf') surf(ctx, s, t, true);
      else if (s.type === 'wave') wave(ctx, s, t);
      else if (s.type === 'hook') this.#line(ctx, s, t);
      else if (s.type === 'fish') this.#fish(ctx, s, t);
    }
  }

  #wheel(ctx, s) {
    const turn = s.t * 0.52 * Math.sign(s.vx);
    for (const k of [3, 2, 1]) this.put(ctx, 'wheel', s.x - s.vx * k * 1.7, -s.y + s.vy * k * 1.7, { turn: turn - k * 0.5, alpha: 0.13 * (4 - k), scale: 0.9 });
    this.put(ctx, 'wheel', s.x, -s.y, { turn, scale: 0.9 });
  }

  /** Rolls on without its rider, wobbles, tips over and fades. */
  #bike(ctx, s) {
    const k = s.t / SHOTS.bike.over, fall = Math.max(0, k - 0.3) / 0.7;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, (1 - k) * 2.6);
    ctx.translate(s.x, 0); ctx.scale(s.face, 1 - fall * fall * 0.62);
    this.put(ctx, 'bike', 0, 0, { turn: Math.sin(s.t * 0.55) * 0.04 });
    ctx.restore();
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

/**
 * Swim Bike Run: the breaking wave Max swims on, in two halves so that he is in
 * the water and not in front of it.
 */
function surf(ctx, s, t, front) {
  const { over } = SHOTS.surf, dir = Math.sign(s.vx), fade = Math.min(1, (s.t + 2) / 6) * Math.min(1, s.left / over), tall = (front ? 50 : 92) * (0.45 + 0.55 * fade);
  const crest = x => { // height of the water at x, the wave moving toward +x
    const k = (x + 190) / 290;
    return tall * Math.max(0, Math.sin(Math.min(1, k) * Math.PI * 0.5) ** 1.7) * (x > 62 ? Math.max(0, 1 - ((x - 62) / 40) ** 2) : 1) + Math.sin(x * 0.075 - t * 0.42 + (front ? 0 : 2)) * 3.2 * Math.min(1, k * 2);
  };
  ctx.save();
  ctx.translate(s.x, 0); ctx.scale(dir, 1); ctx.globalAlpha = fade * (front ? 0.82 : 0.94);
  const body = ctx.createLinearGradient(0, -tall, 0, 4);
  for (const [at, color] of front ? [[0, 'rgba(196, 240, 252, .86)'], [0.3, 'rgba(70, 178, 222, .78)'], [1, 'rgba(18, 92, 156, .9)']] : [[0, '#d8f6ff'], [0.22, '#5cc0e6'], [1, '#0f5a98']]) body.addColorStop(at, color);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.moveTo(-190, 5);
  for (let x = -190; x <= 102; x += 6) ctx.lineTo(x, -crest(x));
  ctx.lineTo(102, 5); ctx.fill();
  ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255, 255, 255, .92)'; ctx.lineWidth = front ? 3 : 4;
  ctx.beginPath(); for (let x = -120; x <= 96; x += 6) ctx[x > -120 ? 'lineTo' : 'moveTo'](x, -crest(x)); ctx.stroke();
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255, 255, 255, .5)';
  for (let i = 1; i < 4; i++) { ctx.beginPath(); for (let x = -90 + i * 16; x <= 70 - i * 6; x += 8) ctx[x > -90 + i * 16 ? 'lineTo' : 'moveTo'](x, -crest(x) * (1 - i * 0.22) + Math.sin(x * 0.12 + t * 0.3 + i) * 1.6); ctx.stroke(); }
  ctx.fillStyle = '#ffffff'; // foam tumbling over the front
  for (let i = 0; i < 26; i++) {
    const u = ((i * 0.618 + t * 0.021) % 1), x = 44 + u * 56, r = 2.4 + ((i * 7) % 5) * (1 - u * 0.4);
    ctx.globalAlpha = fade * 0.72; ctx.beginPath(); ctx.arc(x + Math.sin(t * 0.5 + i) * 2, -crest(x) * (0.35 + 0.65 * ((i * 0.37) % 1)) - 2, r, 0, 7); ctx.fill();
  }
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
