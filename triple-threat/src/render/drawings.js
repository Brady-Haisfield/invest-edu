/**
 * The fighters' drawings. A full set for one match would fill most of a
 * gigabyte once opened, so pictures stay compressed and are opened just before
 * they are shown; the ones not seen for longest are dropped again.
 */
import { bytes, json } from './files.js';

const LANES = 6; // pictures being opened at the same time

/** Second set of colours for a fighter facing their own double. */
function recolour(img) {
  const canvas = new OffscreenCanvas(img.width, img.height), ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.globalAlpha = 0.34; ctx.fillStyle = '#1d3fae'; ctx.fillRect(0, 0, img.width, img.height);
  ctx.globalAlpha = 0.16; ctx.fillStyle = '#8fd0ff'; ctx.fillRect(0, 0, img.width, img.height);
  img.close();
  return canvas.transferToImageBitmap();
}

/** One look of one fighter, for example Max with The Pump on. */
class Form {
  constructor(shelf, { px, draw, order, extra }, data, alt) {
    Object.assign(this, { shelf, px, draw, order, extra, data, alt, open: new Map(), pending: new Set(), kept: new Set() });
    // the first drawing of everything must be there the moment it starts
    for (const [name, list] of Object.entries(order)) {
      const all = ['idle', 'walkF', 'walkB', 'guard', 'hitHigh', 'hitGut', 'jab'].includes(name);
      for (const i of all ? list : list.slice(0, 1)) this.kept.add(i);
    }
  }

  /** Ask for a drawing. `now` jumps the queue. */
  want(i, now = false) {
    if (i == null || this.open.has(i) || this.pending.has(i)) return;
    this.pending.add(i);
    this.shelf.queue(this, i, now);
  }

  /** @returns {{img:ImageBitmap, x:number, y:number, w:number, h:number}|null} picture and its place, in world units */
  get(i) {
    const found = this.open.get(i);
    if (!found) { this.want(i, true); return null; }
    if (!this.kept.has(i)) this.shelf.touch(found);
    return found;
  }

  /** Look a few drawings ahead in an animation. */
  ahead(anim, index, loop, count = 3) {
    const list = this.order[anim];
    for (let k = 1; k <= count; k++) this.want(list[loop ? (index + k) % list.length : index + k]);
  }

  warm() { for (const i of this.kept) this.want(i); }
}

export class Drawings {
  /**
   * @param {object} [o]
   * @param {number} [o.budget]  pixels that may stay open besides the ones always kept
   * @param {number} [o.shrink]  open pictures smaller than they are, for small screens
   */
  constructor({ budget = 40e6, shrink = 1 } = {}) {
    Object.assign(this, { budget, shrink, used: 0, seen: new Set(), waiting: [], busy: 0, idle: [] });
    this.forms = new Map();
  }

  /** @param {string} name  "max", or "max+" for the powered-up look */
  async form(name, alt = false) {
    const key = alt ? `${name}/alt` : name;
    if (!this.forms.has(key)) {
      const file = name.replace('+', '-power');
      this.forms.set(key, Promise.all([json('fighters/index.json'), bytes(`fighters/${file}.pack`)]).then(([index, data]) => new Form(this, index[name], data, alt)));
    }
    return this.forms.get(key);
  }

  /** Forget everything except these forms. */
  keepOnly(forms) {
    for (const [key, promise] of this.forms) {
      promise.then(form => {
        if (forms.includes(form)) return;
        this.forms.delete(key);
        for (const p of form.open.values()) { this.#drop(p); }
        form.open.clear();
      }, () => this.forms.delete(key));
    }
  }

  queue(form, i, now) { this.waiting[now ? 'unshift' : 'push']({ form, i }); this.#next(); }
  touch(p) { this.seen.delete(p); this.seen.add(p); }

  /** Resolves once everything asked for is open. */
  settled() { return this.busy || this.waiting.length ? new Promise(done => this.idle.push(done)) : Promise.resolve(); }

  #next() {
    while (this.busy < LANES && this.waiting.length) {
      const { form, i } = this.waiting.shift();
      this.busy++;
      this.#open(form, i).catch(error => console.error('Could not open a drawing', error)).finally(() => {
        form.pending.delete(i);
        this.busy--;
        this.#next();
        if (!this.busy && !this.waiting.length) for (const done of this.idle.splice(0)) done();
      });
    }
  }

  async #open(form, i) {
    const [at, size, ox, oy, w, h] = form.draw[i], { px } = form;
    const file = new Blob([form.data.subarray(at, at + size)], { type: 'image/webp' });
    const smaller = this.shrink < 1 ? { resizeWidth: Math.ceil(w * this.shrink), resizeHeight: Math.ceil(h * this.shrink), resizeQuality: 'high' } : undefined;
    let img = await createImageBitmap(file, smaller);
    if (form.alt) img = recolour(img);
    const p = { img, x: -ox / px, y: -oy / px, w: w / px, h: h / px, form, i };
    form.open.set(i, p);
    if (form.kept.has(i)) return;
    this.used += img.width * img.height;
    this.seen.add(p);
    for (const old of this.seen) {
      if (this.used <= this.budget || old === p) break;
      old.form.open.delete(old.i);
      this.#drop(old);
    }
  }

  #drop(p) {
    if (this.seen.delete(p)) this.used -= p.img.width * p.img.height;
    p.img.close();
  }
}
