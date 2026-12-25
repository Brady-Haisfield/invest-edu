/** A column of slanted choices, worked by keys, controllers, mouse or touch. */
import { HEAVY, lettering, widthOf } from '../render/lettering.js';
import { INK } from '../render/theme.js';

/**
 * @typedef {object} Choice
 * @property {string} text
 * @property {() => string} [value]        shown on the right, between arrows
 * @property {(dir:-1|1) => void} [turn]   left/right pressed
 * @property {() => void} [act]            chosen
 * @property {() => boolean} [off]         cannot be chosen right now
 * @property {string} [note]               one line of help
 */
export class List {
  /** @param {Choice[]} items */
  constructor(items, { x = 28, y = 120, w = 214, h = 27, gap = 5, size = 17, color = '#ffc02e', light = '#fff1b8', align = 'left', at = 0 } = {}) {
    Object.assign(this, { items, x, y, w, h, gap, size, color, light, align, at, t: 0, glow: items.map(() => 0) });
  }

  get item() { return this.items[this.at]; }
  get bottom() { return this.y + this.items.length * (this.h + this.gap); }

  #step(dir, sound) {
    for (let k = 1; k <= this.items.length; k++) {
      const i = (this.at + dir * k + this.items.length * k) % this.items.length;
      if (!this.items[i].off?.()) { if (i !== this.at) sound('move'); this.at = i; return; }
    }
  }

  /** @param {{up,down,left,right,ok}} nav  @param {(name:string)=>void} sound */
  update(nav, sound) {
    this.t++;
    this.glow = this.glow.map((g, i) => g + ((i === this.at ? 1 : 0) - g) * 0.3);
    if (nav.up) this.#step(-1, sound);
    if (nav.down) this.#step(1, sound);
    const { item } = this;
    if (item.turn && (nav.left || nav.right)) { item.turn(nav.right ? 1 : -1); sound('move'); }
    if (nav.ok) this.#choose(sound);
  }

  #choose(sound) {
    const { item } = this;
    if (item.off?.()) return;
    if (item.act) { sound('ok'); item.act(); } else if (item.turn) { sound('move'); item.turn(1); }
  }

  /** @returns {boolean} whether the pointer is on one of the choices */
  pointer({ type, x, y }, sound) {
    const i = this.items.findIndex((_, k) => { const top = this.y + k * (this.h + this.gap); return x >= this.x - 4 && x <= this.x + this.w + 12 && y >= top - this.gap / 2 && y <= top + this.h + this.gap / 2; });
    if (i < 0 || this.items[i].off?.()) return false;
    if (i !== this.at) { this.at = i; sound('move'); }
    if (type !== 'down') return true;
    const { item } = this, edge = this.x + this.w * 0.5;
    if (item.turn && item.value) { item.turn(x < edge + this.w * 0.24 && x > edge ? -1 : 1); sound('move'); } else this.#choose(sound);
    return true;
  }

  draw(ctx, alpha = 1) {
    this.items.forEach((item, i) => {
      const g = this.glow[i], top = this.y + i * (this.h + this.gap), x = this.x + g * 7, lean = this.h * 0.34, dead = item.off?.();
      ctx.save();
      ctx.globalAlpha *= alpha * (dead ? 0.4 : 1);
      const shape = grow => { ctx.beginPath(); ctx.moveTo(x + lean - grow, top - grow); ctx.lineTo(x + this.w + lean + grow, top - grow); ctx.lineTo(x + this.w + grow, top + this.h + grow); ctx.lineTo(x - grow, top + this.h + grow); ctx.closePath(); };
      shape(1.4); ctx.fillStyle = g > 0.5 ? '#ffffff' : 'rgba(255, 243, 214, .28)'; ctx.fill();
      shape(0); ctx.fillStyle = INK; ctx.fill();
      if (g > 0.02) {
        const fill = ctx.createLinearGradient(x, 0, x + this.w, 0); fill.addColorStop(0, this.color); fill.addColorStop(1, this.light);
        ctx.save(); ctx.globalAlpha *= g; ctx.fillStyle = fill; ctx.fill();
        ctx.clip(); ctx.globalAlpha *= 0.35; ctx.fillStyle = '#fff'; const sweep = (this.t * 5) % (this.w * 3); ctx.fillRect(x + sweep, top, 16, this.h); ctx.restore();
      }
      const ink = g > 0.5 ? INK : '#fff6e0', mid = top + this.h / 2 + 0.6, size = this.size;
      if (item.value) {
        lettering(ctx, item.text, x + 16, mid, { size: size * 0.9, fill: ink, lean: 0.12 });
        const half = x + this.w * 0.72 + 4, text = item.value();
        lettering(ctx, text, half, mid, { size: Math.min(size * 0.9, size * 0.9 * (this.w * 0.4) / widthOf(ctx, text, size * 0.9, HEAVY)), fill: ink, align: 'center', lean: 0.12 });
        for (const dir of [-1, 1]) { const ax = half + dir * (this.w * 0.225 + (g > 0.5 ? Math.sin(this.t * 0.15) * 1.4 : 0)); ctx.fillStyle = ink; ctx.beginPath(); ctx.moveTo(ax + dir * 5, mid); ctx.lineTo(ax - dir * 2, mid - 5); ctx.lineTo(ax - dir * 2, mid + 5); ctx.fill(); }
      } else lettering(ctx, item.text, this.align === 'center' ? x + this.w / 2 + lean / 2 : x + 16, mid, { size, fill: ink, lean: 0.12, align: this.align });
      ctx.restore();
    });
  }
}
