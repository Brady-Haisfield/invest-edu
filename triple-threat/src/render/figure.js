/** Draws one fighter: shadow on the floor, glow when powered up, afterimages when fast, and the picture itself. */
import { drawMelting } from './froth.js';
import { THEME } from './theme.js';
import { glow } from './textures.js';

// a tiny picture of the outline; blown up again it is a naturally soft shadow or glow
const Q = 0.42, HALF = 170, HIGH = 262, LOW = 22;
let outlineCanvas;

/** Paint the shape of a drawing in one colour onto the tiny canvas. */
function outline(p, color) {
  outlineCanvas ??= Object.assign(document.createElement('canvas'), { width: Math.ceil(HALF * 2 * Q), height: Math.ceil((HIGH + LOW) * Q) });
  const ctx = outlineCanvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, outlineCanvas.width, outlineCanvas.height);
  ctx.setTransform(Q, 0, 0, Q, HALF * Q, HIGH * Q);
  ctx.imageSmoothingQuality = 'medium';
  ctx.drawImage(p.img, p.x, p.y, p.w, p.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, outlineCanvas.width, outlineCanvas.height);
  return outlineCanvas;
}

const QUICK = new Set(['rush', 'sprint', 'dashF', 'dashB', 'ascend']);

export class Figure {
  /** @param {{base:object, power:object}} forms  drawings for the normal and powered-up look */
  constructor(fighter, forms) {
    Object.assign(this, { f: fighter, forms, last: null, trail: [], flash: 0, t: 0, soak: null }); // soak: { wet, melt } while stout is being poured over him
  }

  /** Judgment Day shows Brady as the god he is, powered up or not. */
  get godly() { return this.f.powered || this.f.state === 'judge'; }
  get form() { return this.godly ? this.forms.power : this.forms.base; }

  /** The picture for this moment. While one is still being opened, the previous one stays up. */
  picture() {
    const { f, form } = this;
    const list = form?.order[f.anim];
    const p = list && form.get(list[f.index]);
    if (p) this.last = p;
    return p || (this.last?.img.width ? this.last : null);
  }

  /** Once per tick: look ahead, leave a trail. */
  update(moving) {
    const { f } = this;
    this.t++;
    this.form?.ahead(f.anim, f.index, f.timeline.loop);
    if (this.flash > 0) this.flash--;
    if (this.shown !== this.form) { if (this.shown) this.flash = 7; this.shown = this.form; }
    if (!moving) return;
    if (QUICK.has(f.anim) && this.t % 3 === 0) { const p = this.picture(); if (p) this.trail.push({ p, x: f.x, y: f.y, face: f.face, left: 13 }); }
    for (const s of this.trail) s.left--;
    this.trail = this.trail.filter(s => s.left > 0);
  }

  /** Shadow and reflection. The canvas origin is the ground at x = 0, y points down. */
  drawFloor(ctx, plan) {
    const { f } = this, p = this.picture();
    if (!p || f.state === 'melted') return;
    const [slide, squash, dark] = plan.shadow;
    ctx.save();
    ctx.translate(f.x, 0);
    if (plan.shine && f.y < 46) {
      ctx.save();
      ctx.beginPath(); ctx.rect(-HALF, 0, HALF * 2, 60); ctx.clip();
      ctx.globalAlpha = plan.shine;
      ctx.transform(f.face, 0, 0, -1, 0, f.y);
      ctx.drawImage(p.img, p.x, p.y, p.w, p.h);
      ctx.restore();
    }
    const fade = Math.max(0.35, 1 - f.y / 260) * (1 - (this.soak?.melt ?? 0));
    ctx.save();
    ctx.globalAlpha = dark * fade;
    ctx.transform(f.face, 0, -slide, squash, slide * f.y, -squash * f.y);
    ctx.drawImage(outline(p, '#120914'), -HALF, -HIGH, outlineCanvas.width / Q, outlineCanvas.height / Q);
    ctx.restore();
    const { nf, ff, hip } = f.frame.tips; // darker right under the feet
    for (const [x, y, w] of [[nf[0] + 5, nf[1] + f.y - 9, 25], [ff[0] + 5, ff[1] + f.y - 9, 25], [hip[0], hip[1] + f.y - 52, 48]]) {
      const near = 1 - Math.max(0, y) / 42;
      if (near <= 0) continue;
      ctx.globalAlpha = 0.62 * near;
      ctx.drawImage(glow('#0c0610'), x * f.face - w, -4.6, w * 2, 9.2);
    }
    ctx.restore();
  }

  draw(ctx, { shake = 0 } = {}) {
    const { f } = this, p = this.picture();
    if (!p || f.state === 'melted') return;
    this.#trail(ctx);
    ctx.save();
    ctx.translate(f.x + shake, -f.y);
    if (this.soak?.wet) { drawMelting(ctx, p, { ...this.soak, face: f.face, t: this.t }); ctx.restore(); return; }
    if (this.godly) this.#aura(ctx, p);
    if (f.id === 'brady' && this.godly) this.#halo(ctx);
    ctx.save();
    ctx.scale(f.face, 1);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(p.img, p.x, p.y, p.w, p.h);
    if (this.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.6, this.flash * 0.12); ctx.drawImage(p.img, p.x, p.y, p.w, p.h); }
    ctx.restore();
    this.#extras(ctx);
    ctx.restore();
  }

  #trail(ctx) {
    for (const { p, x, y, face, left } of this.trail) {
      if (!p.img.width) continue; // already closed
      ctx.save();
      ctx.globalAlpha = left / 13 * 0.3;
      ctx.translate(x, -y); ctx.scale(face, 1);
      ctx.drawImage(p.img, p.x, p.y, p.w, p.h);
      ctx.restore();
    }
  }

  /** Light hugging the body. Flickers during the last two seconds of a power-up. */
  #aura(ctx, p) {
    const { f, t } = this, [deep, bright] = THEME[f.id].aura;
    const ending = f.powered && f.power < 120 && f.power % 16 < 7 ? 0.35 : 1, beat = 1 + Math.sin(t * 0.16) * 0.12, [hx, hy] = f.frame.tips.ch;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.scale(f.face, 1);
    ctx.globalAlpha = 0.34 * ending * beat;
    ctx.drawImage(glow(deep), hx - 128, -hy - 122, 256, 262);
    for (const [color, grow, alpha] of [[deep, 1.1, 0.75], [bright, 1.035, 0.6]]) {
      const shape = outline(p, color), g = grow + Math.sin(t * 0.21 + grow * 9) * 0.012;
      ctx.save();
      ctx.globalAlpha = alpha * ending;
      ctx.translate(hx, -hy); ctx.scale(g, g); ctx.translate(-hx, hy);
      ctx.drawImage(shape, -HALF, -HIGH, shape.width / Q, shape.height / Q);
      ctx.restore();
    }
    ctx.restore();
  }

  /** God Mode: a ring of light behind the head with slowly turning rays. */
  #halo(ctx) {
    const { f, t } = this, [x, y] = f.frame.tips.hd;
    ctx.save();
    ctx.translate(x * f.face, -y - 1);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.6; ctx.drawImage(glow('#ffc743'), -58, -58, 116, 116);
    ctx.globalAlpha = 0.85; ctx.rotate(t * 0.006);
    ctx.fillStyle = 'rgba(255, 214, 112, .8)';
    for (let i = 0; i < 16; i++) {
      const long = i % 2 ? 46 : 39;
      ctx.rotate(Math.PI / 8);
      ctx.beginPath(); ctx.moveTo(-1.7, -31); ctx.lineTo(0, -long); ctx.lineTo(1.7, -31); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const [r, w, color] of [[29.5, 4.2, 'rgba(255, 176, 40, .55)'], [29.5, 2, '#ffe9a8']]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.lineWidth = w; ctx.strokeStyle = color; ctx.stroke(); }
    ctx.restore();
  }

  /** Signs of pickups still working. */
  #extras(ctx) {
    const { f, t } = this, { tips } = f.frame, { glove, kicks, shield } = f.buffs;
    if (!glove && !kicks && !shield) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const spots = [...(glove ? [['#ff7a1e', tips.nh, 24], ['#ff7a1e', tips.fh, 24]] : []), ...(kicks ? [['#58e06a', tips.nf, 25], ['#58e06a', tips.ff, 25]] : [])];
    for (const [color, [x, y], r] of spots) { ctx.globalAlpha = 0.55 + Math.sin(t * 0.25) * 0.2; ctx.drawImage(glow(color), x * f.face - r, -y - r, r * 2, r * 2); }
    if (shield) {
      const [x, y] = tips.ch, cy = -y + 26, rx = 62, ry = 98 + Math.sin(t * 0.08) * 2, film = ctx.createRadialGradient(x * f.face, cy, 20, x * f.face, cy, ry);
      film.addColorStop(0, 'rgba(90, 200, 255, 0)'); film.addColorStop(0.72, 'rgba(90, 200, 255, .1)'); film.addColorStop(1, 'rgba(170, 236, 255, .5)');
      ctx.globalAlpha = 0.8; ctx.fillStyle = film; ctx.strokeStyle = 'rgba(200, 244, 255, .8)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(x * f.face, cy, rx, ry, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(255, 255, 255, .65)'; ctx.beginPath(); ctx.ellipse(x * f.face, cy, rx * 0.86, ry * 0.88, 0, 3.6, 4.4); ctx.stroke();
    }
    ctx.restore();
  }
}
