/** Sparks, dust, water, lightning: short-lived things that only exist to be looked at. World units, y up. */
import { Dice } from '../game/rules.js';
import { glow, puff, star } from './textures.js';
import { lettering, widthOf } from './lettering.js';

const TAU = Math.PI * 2;

export class Effects {
  constructor(seed = 11) {
    Object.assign(this, { dice: new Dice(seed), bits: [], bolts: [], beams: [], flash: 0, flashColor: '#ffffff', shake: 0, sky: 0, skyGoal: 0, gentle: false, still: false }); // gentle: soft flashes, still: no shaking
  }

  /** Add one particle. Sizes run from `r` to `r2` over its life, brightness fades from `a`. */
  add(kind, x, y, o = {}) { this.bits.push({ kind, x, y, vx: 0, vy: 0, g: 0, drag: 1, age: 0, life: 20, r: 8, r2: o.r ?? 8, a: 1, spin: 0, turn: 0, n: 0, ...o }); }

  /** Throw `count` particles outward from a point. */
  burst(kind, count, x, y, { angle = 90, spread = 180, speed = [2, 6], life = [12, 24], r = [1, 2], ...rest }) {
    for (let i = 0; i < count; i++) {
      const a = (angle + this.dice.range(-spread, spread)) * Math.PI / 180, v = this.dice.range(...speed);
      this.add(kind, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: this.dice.range(...life), r: this.dice.range(...r), n: this.dice.int(0, 9), spin: this.dice.range(-0.3, 0.3), ...rest });
    }
  }

  rattle(size) { this.shake = Math.max(this.shake, size); }
  light(amount, color = '#ffffff') { if (amount >= this.flash) { this.flash = amount; this.flashColor = color; } }

  update() {
    for (const b of this.bits) {
      b.age++; b.x += b.vx; b.y += b.vy; b.vy -= b.g; b.vx *= b.drag; b.vy *= b.drag; b.turn += b.spin;
      if (b.floor && b.y < 0 && b.vy < 0) { b.y = 0; b.vy *= -0.34; b.vx *= 0.6; b.spin *= 0.5; }
    }
    this.bits = this.bits.filter(b => b.age < b.life);
    for (const list of ['bolts', 'beams']) { for (const s of this[list]) s.age++; this[list] = this[list].filter(s => s.age < s.life); }
    this.flash = Math.max(0, this.flash - 0.055);
    this.shake = this.shake < 0.3 ? 0 : this.shake * 0.88;
    this.sky += (this.skyGoal - this.sky) * 0.12;
  }

  /**
   * @param {'back'|'front'} depth  behind or in front of the fighters
   * @param {number} cam  middle of the screen, so that words can be kept inside it
   */
  draw(ctx, depth, cam) {
    ctx.save();
    for (const add of [false, true]) {
      ctx.globalCompositeOperation = add ? 'lighter' : 'source-over';
      for (const b of this.bits) if ((b.back ? 'back' : 'front') === depth && BRIGHT.has(b.kind) === add) paint[b.kind](ctx, b, b.age / b.life, cam);
    }
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1;
    if (depth === 'back') for (const s of this.beams) beam(ctx, s);
    else for (const s of this.bolts) strike(ctx, s);
    ctx.restore();
  }
}

/* ---------------------------------------------------------------- painting */

const BRIGHT = new Set(['glow', 'streak', 'star', 'ring', 'spark']);
const size = (b, k) => b.r + (b.r2 - b.r) * (1 - (1 - k) ** 2);

const paint = {
  glow(ctx, b, k) { const r = size(b, k); ctx.globalAlpha = b.a * (1 - k); ctx.drawImage(glow(b.color), b.x - r, -b.y - r, r * 2, r * 2); },
  /** A tiny point of light that twinkles. */
  spark(ctx, b, k) { const r = b.r * (0.6 + 0.4 * Math.sin(b.age * 0.9 + b.n)); ctx.globalAlpha = b.a * Math.min(1, (1 - k) * 2.2); ctx.drawImage(glow(b.color), b.x - r, -b.y - r, r * 2, r * 2); },
  puff(ctx, b, k) { const r = size(b, k); ctx.globalAlpha = b.a * (1 - k) * Math.min(1, b.age / 2); ctx.drawImage(puff(b.n, b.color), b.x - r, -b.y - r, r * 2, r * 2); },
  streak(ctx, b, k) {
    ctx.globalAlpha = b.a * (1 - k * k); ctx.strokeStyle = b.color; ctx.lineWidth = b.r * (1 - k * 0.6); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b.x, -b.y); ctx.lineTo(b.x - b.vx * 1.9, -(b.y - b.vy * 1.9)); ctx.stroke();
  },
  star(ctx, b, k) {
    const r = b.r * (0.55 + 0.45 * Math.min(1, b.age / 2.5)) * (1 + k * 0.16);
    ctx.save(); ctx.globalAlpha = b.a * (1 - k ** 2.4); ctx.translate(b.x, -b.y); ctx.rotate(b.turn); ctx.drawImage(star(b.n, b.color, b.edge), -r, -r, r * 2, r * 2); ctx.restore();
  },
  ring(ctx, b, k) {
    ctx.globalAlpha = b.a * (1 - k); ctx.strokeStyle = b.color; ctx.lineWidth = (b.w ?? 5) * (1 - k * 0.8);
    ctx.beginPath(); ctx.ellipse(b.x, -b.y, size(b, k), size(b, k) * (b.flat ?? 1), 0, 0, TAU); ctx.stroke();
  },
  drop(ctx, b, k) {
    ctx.globalAlpha = b.a * Math.min(1, (1 - k) * 2.5); ctx.strokeStyle = b.color; ctx.lineWidth = b.r; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b.x, -b.y); ctx.lineTo(b.x - b.vx * 0.7, -(b.y - b.vy * 0.7)); ctx.stroke();
  },
  shard(ctx, b, k) {
    ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 3); ctx.translate(b.x, -b.y); ctx.rotate(b.turn); ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.moveTo(-b.r, -b.r * 0.6); ctx.lineTo(b.r * 0.9, -b.r * 0.4); ctx.lineTo(b.r * 0.4, b.r * 0.8); ctx.lineTo(-b.r * 0.7, b.r * 0.5); ctx.fill(); ctx.restore();
  },
  text(ctx, b, k, cam) {
    const room = 314 - widthOf(ctx, b.text, b.r) / 2;
    lettering(ctx, b.text, Math.max(cam - room, Math.min(cam + room, b.x)), -Math.min(b.y, 238), { size: b.r, fill: b.color, edge: '#170b10', width: 3, align: 'center', lean: 0.16, alpha: Math.min(1, (1 - k) * 3), grow: 1 + Math.max(0, 1 - b.age / 5) * 0.7 });
  },
};

/** Jagged line from a to b, the same for the same seed. */
function jag(dice, a, b, rough) {
  let line = [a, b];
  for (let step = 0, sway = rough; step < 5; step++, sway *= 0.52) {
    line = line.flatMap((p, i) => { if (!i) return [p]; const q = line[i - 1]; return [[(p[0] + q[0]) / 2 + dice.range(-sway, sway), (p[1] + q[1]) / 2 + dice.range(-sway, sway) * 0.3], p]; });
  }
  return line;
}

/** Lightning from the sky to the ground. */
function strike(ctx, { x, big, age, life, seed }) {
  const k = age / life, dice = new Dice(seed + Math.floor(age / 2) * 97), flicker = (1 - k) * (age % 4 === 3 ? 0.45 : 1);
  const trunk = jag(dice, [x + dice.range(-70, 70), 340], [x, 0], big ? 62 : 46);
  const branches = [0.25, 0.45, 0.62, 0.78].map(at => { const p = trunk[Math.floor(at * (trunk.length - 1))]; return jag(dice, p, [p[0] + dice.range(-95, 95), p[1] - dice.range(40, 110)], 16); });
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [w, color, a] of [[26, '#ff9d1e', 0.13], [12, '#ffc45a', 0.3], [5, '#ffe9ac', 0.85], [2.2, '#ffffff', 1]]) {
    ctx.strokeStyle = color; ctx.globalAlpha = a * flicker;
    for (const [i, line] of [trunk, ...branches].entries()) {
      ctx.lineWidth = w * (big ? 1.5 : 1) * (i ? 0.38 : 1);
      ctx.beginPath(); line.forEach(([px, py], j) => (j ? ctx.lineTo(px, -py) : ctx.moveTo(px, -py))); ctx.stroke();
    }
  }
  const r = (big ? 120 : 82) * (1 + k * 0.4);
  ctx.globalAlpha = flicker; ctx.drawImage(glow('#ffe0a0'), x - r, -r * 0.62, r * 2, r * 1.1);
}

/** A column of light standing around a fighter. */
function beam(ctx, { who, age, life, color, wide }) {
  const k = age / life, a = Math.min(1, age / 5) * (1 - k), w = wide * (1 - k * 0.55);
  const side = ctx.createLinearGradient(who.x - w, 0, who.x + w, 0), [c0, c1] = color;
  side.addColorStop(0, `rgba(${c0}, 0)`); side.addColorStop(0.32, `rgba(${c0}, .5)`); side.addColorStop(0.5, `rgba(${c1}, .95)`); side.addColorStop(0.68, `rgba(${c0}, .5)`); side.addColorStop(1, `rgba(${c0}, 0)`);
  ctx.globalAlpha = a; ctx.fillStyle = side; ctx.fillRect(who.x - w, -330, w * 2, 334);
}
