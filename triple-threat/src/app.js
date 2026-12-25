/** The frame around the game: canvas size, the 60-per-second clock, switching between screens. */
import { INK } from './render/theme.js';

const TICK = 1000 / 60, MOST = 5; // never catch up more than this many ticks at once
const WIPE = 13;
const LOOK = 90;                // frames between two checks of how well the computer keeps up
const SLOW = 20.5;              // milliseconds a frame; more than this and the game feels slow

export class App {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{input:object, sound:object, art:object, options:object, touch:object}} parts
   */
  constructor(canvas, parts) {
    Object.assign(this, parts, { canvas, ctx: canvas.getContext('2d', { alpha: false }), screen: null, next: null, wipe: 0, t: 0, owed: 0, last: 0, fingers: false, detail: 1, watch: { frames: 0, time: 0, before: 0, done: false } });
    this.layout();
    addEventListener('resize', () => this.layout());
    for (const [event, type] of [['pointermove', 'move'], ['pointerdown', 'down']]) canvas.addEventListener(event, e => this.#pointer(e, type));
    for (const type of ['pointerup', 'touchend']) addEventListener(type, () => this.input.onUse('pointer')); // phones allow sound only once the finger lifts
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.screen?.away?.(); this.sound.asleep(document.hidden); });
    addEventListener('blur', () => this.screen?.away?.());
    requestAnimationFrame(now => this.#frame(now));
  }

  /** The largest 16:9 picture that fits; in portrait it sits at the top with room for the buttons below. */
  layout() {
    const { innerWidth: w, innerHeight: h } = window, tall = h > w * 1.05, wide = Math.min(w, h * 16 / 9), high = wide * 9 / 16, sharp = Math.max(1, Math.min(4, wide * Math.min(2, devicePixelRatio || 1) / 640) * this.detail);
    document.body.classList.toggle('tall', tall);
    Object.assign(this.canvas.style, { width: `${wide}px`, height: `${high}px`, left: `${(w - wide) / 2}px`, top: `${tall ? Math.min(h * 0.1, h - high) : (h - high) / 2}px` });
    document.body.style.setProperty('--below', `${(tall ? Math.min(h * 0.1, h - high) : 0) + high}px`);
    this.canvas.width = Math.round(640 * sharp); this.canvas.height = Math.round(360 * sharp);
    this.scale = this.canvas.width / 640;
  }

  /** Change screen behind a wipe. */
  go(screen, { quick = false } = {}) {
    if (this.next) return;
    this.next = screen;
    if (quick || !this.screen) this.#swap();
    else this.wipe = 1;
  }

  #swap() {
    this.screen?.leave?.();
    this.screen = this.next; this.next = null;
    this.screen.enter?.(this);
  }

  #pointer(e, type) {
    if (e.pointerType === 'touch' && !this.fingers) { this.fingers = true; document.body.classList.add('touch'); }
    if (type === 'down') this.input.onUse('pointer');
    if (this.wipe || !this.screen) return;
    const box = this.canvas.getBoundingClientRect();
    const over = this.screen.pointer?.({ type, pointerType: e.pointerType, x: (e.clientX - box.left) / box.width * 640, y: (e.clientY - box.top) / box.height * 360 });
    this.canvas.style.cursor = over ? 'pointer' : 'default';
  }

  #frame(now) {
    requestAnimationFrame(next => this.#frame(next));
    let gone = now - this.last; this.last = now;
    if (gone > 400) gone = TICK; else this.#keepUp(gone); // more than that: back from another tab
    if (Math.abs(gone - TICK) < 2.5) gone = TICK;        // smooth on 60 Hz screens
    this.owed += gone;
    let ticks = 0;
    while (this.owed >= TICK - 0.01 && ticks < MOST) { this.tick(); this.owed -= TICK; ticks++; }
    if (ticks === MOST) this.owed = 0;
    if (ticks) this.draw();
  }

  /** On a slow computer, draw with fewer pixels. If that does not help, the pixels were not the problem. */
  #keepUp(gone) {
    const { watch } = this;
    if (watch.done || !this.screen?.heavy) return;
    watch.time += gone;
    if (++watch.frames < LOOK && watch.time < 2000) return;
    const now = watch.time / watch.frames;
    watch.frames = watch.time = 0;
    if (watch.before && now > watch.before * 0.93) { this.detail = watch.detail; watch.done = true; this.layout(); return; }
    if (now < SLOW) return;
    if (this.canvas.width <= 640) { watch.done = true; return; }
    Object.assign(watch, { before: now, detail: this.detail });
    this.detail *= 0.75;
    this.layout();
  }

  tick() {
    this.t++;
    this.input.poll();
    if (this.wipe) {
      if (this.wipe === WIPE && this.next) this.#swap();
      if (++this.wipe > WIPE * 2) this.wipe = 0;
    }
    this.screen?.update(this.wipe > 0 && this.wipe <= WIPE);
    this.input.done();
  }

  draw() {
    const { ctx, scale } = this;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (this.screen) this.screen.draw(ctx); else { ctx.fillStyle = INK; ctx.fillRect(0, 0, 640, 360); }
    if (this.wipe) this.#shutters(ctx);
  }

  /** Slanted bars closing and opening again. */
  #shutters(ctx) {
    const closing = this.wipe <= WIPE, k = closing ? this.wipe / WIPE : 2 - this.wipe / WIPE, bars = 8, w = 760 / bars;
    ctx.save(); ctx.transform(1, 0, -0.35, 1, 0, 0);
    for (let i = 0; i < bars; i++) {
      const own = Math.max(0, Math.min(1, k * 1.9 - (closing ? i : bars - i) / bars * 0.9)), x = i * w - 4;
      if (!own) continue;
      ctx.fillStyle = '#ff7a1e'; ctx.fillRect(closing ? x : x + w * (1 - own) - 3, -2, w * own + 3, 364);
      ctx.fillStyle = INK; ctx.fillRect(closing ? x : x + w * (1 - own), -2, w * own + 1, 364);
    }
    ctx.restore();
  }
}
