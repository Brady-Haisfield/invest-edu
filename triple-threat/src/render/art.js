/** Every picture the screens need, loaded once and shared. */
import { FIGHTERS } from '../game/rules.js';
import { Drawings } from './drawings.js';
import { font, json, picture } from './files.js';
import { Stage, STAGES } from './stage.js';
import { Things } from './things.js';

const FONTS = [['Anton', 'fonts/anton.woff2', '400'], ['Barlow Condensed', 'fonts/barlow-condensed-600.woff2', '600'], ['Barlow Condensed', 'fonts/barlow-condensed-800.woff2', '800']];
const LOOKS = FIGHTERS.flatMap(id => [[id, id], [`${id}+`, `${id}-power`]]);

export class Art {
  /** @param {{shrink?:number, budget?:number}} [o] see Drawings */
  constructor(o) { Object.assign(this, { drawings: new Drawings(o), busts: {}, roars: {}, faces: {}, stages: new Map(), previews: new Map(), things: null }); }

  /** What the title screen needs. */
  async first() { await Promise.all([...FONTS.map(f => font(...f)), ...LOOKS.map(([key, file]) => this.#portrait(this.busts, key, `${file}-bust`))]); }

  /** Everything else that is always needed. */
  rest() {
    this.later ??= Promise.all([
      Things.load().then(things => { this.things = things; }),
      ...LOOKS.map(([key, file]) => this.#portrait(this.roars, key, `${file}-roar`)),
      ...LOOKS.map(async ([key, file]) => { this.faces[key] = await picture(`portraits/${file}-face.webp`); }),
      ...Object.keys(STAGES).map(id => this.stage(id)),
    ]);
    return this.later;
  }

  async #portrait(shelf, key, file) {
    const [index, img] = await Promise.all([json('portraits/index.json'), picture(`portraits/${file}.webp`)]), [px, hx, hy] = index[file];
    shelf[key] = { img, px, hx, hy };
  }

  /** @returns {Promise<Stage>} */
  stage(id) {
    if (!this.stages.has(id)) this.stages.set(id, Stage.load(id).then(stage => { this.previews.set(id, preview(stage)); return stage; }));
    return this.stages.get(id);
  }

  /**
   * The drawings of both fighters, normal and powered up, and of whoever could fly in to help one of them.
   * The most used ones are already open when this resolves.
   * @returns {Promise<{forms:{base:object, power:object}[], friends:Record<string, object>}>}
   */
  async fighters(ids) {
    const looks = await Promise.all(ids.map(async (id, i) => {
      const alt = i === 1 && ids[0] === ids[1], [base, power] = await Promise.all([this.drawings.form(id, alt), this.drawings.form(`${id}+`, alt)]);
      return { base, power };
    }));
    const friends = Object.fromEntries(await Promise.all(FIGHTERS.filter(id => !ids.includes(id)).map(async id => [id, await this.drawings.form(id)])));
    this.drawings.keepOnly([...looks.flatMap(l => [l.base, l.power]), ...Object.values(friends)]);
    for (const { base } of looks) base.warm();
    await this.drawings.settled();
    return { forms: looks, friends };
  }
}

/** Small picture of a whole stage for the menus. */
function preview(stage) {
  const canvas = document.createElement('canvas'), scale = 0.8;
  canvas.width = 640 * scale; canvas.height = 360 * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  stage.drawBack(ctx, 560); stage.drawSet(ctx, 560); stage.drawFront(ctx, 560);
  return canvas;
}
