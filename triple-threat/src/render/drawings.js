/**
 * The fighters' drawings. A full set for one match would fill most of a
 * gigabyte once opened, so pictures stay compressed and are opened just before
 * they are shown; the ones not seen for longest are dropped again.
 */
import { bytes, json } from './files.js';

const LANES = 6; // pictures being opened at the same time

/**
 * Second outfit, for a fighter facing their own double. The dye picture has
 * colour only where there is cloth, so face, hair and skin stay as they are.
 */
function dress(img, dye) {
  const { width, height } = img, canvas = new OffscreenCanvas(width, height), ctx = canvas.getContext('2d');
  const paint = (picture, how, strength) => { ctx.globalCompositeOperation = how; ctx.globalAlpha = strength; ctx.drawImage(picture, 0, 0, width, height); };
  for (let k = 0; k < 4; k++) paint(img, 'source-over', 1); // makes the half see-through edge solid, or the dye would spill over it
  paint(dye, 'color', 1);
  paint(dye, 'source-over', 0.2);
  paint(img, 'destination-in', 1); // and gives the edge back
  img.close(); dye.close();
  return canvas.transferToImageBitmap();
}

/** One look of one fighter, for example Max in Race Mode. */
class Form {
  /** @param {Uint8Array} data  all drawings, end to end   @param {Uint8Array} [dyes]  the same for the second outfit, if it is wanted */
  constructor(shelf, { px, draw, order, extra, outfit }, data, dyes) {
    Object.assign(this, { shelf, px, draw, order, extra, data, dyes, open: new Map(), pending: new Set(), kept: new Set() });
    let at = 0;
    if (dyes) this.outfit = outfit.map(size => dyes.subarray(at, at += size));
    // the first drawing of everything must be there the moment it starts
    for (const [name, list] of Object.entries(order)) {
      const all = ['idle', 'walkF', 'guard', 'jab'].includes(name);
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
  ahead(anim, index, loop, count = 6) {
    const list = this.order[anim];
    for (let k = 1; k <= count; k++) this.want(list[loop ? (index + k) % list.length : index + k]);
  }

  /** Open whole animations that are about to be needed. */
  fetch(...anims) { for (const anim of anims) for (const i of this.order[anim]) this.want(i); }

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

  /** @param {string} name  "max", or "max+" for the powered-up look   @param {boolean} [alt]  in the second outfit */
  async form(name, alt = false) {
    const key = alt ? `${name}/alt` : name;
    if (!this.forms.has(key)) {
      const file = name.replace('+', '-power');
      this.forms.set(key, Promise.all([json('fighters/index.json'), bytes(`fighters/${file}.pack`), alt ? bytes(`fighters/${file}-outfit.pack`) : null]).then(([index, data, dyes]) => new Form(this, index[name], data, dyes)));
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
    const webp = part => new Blob([part], { type: 'image/webp' });
    const smaller = this.shrink < 1 ? { resizeWidth: Math.ceil(w * this.shrink), resizeHeight: Math.ceil(h * this.shrink), resizeQuality: 'high' } : undefined;
    let img = await createImageBitmap(webp(form.data.subarray(at, at + size)), smaller);
    if (form.outfit) img = dress(img, await createImageBitmap(webp(form.outfit[i])));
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
