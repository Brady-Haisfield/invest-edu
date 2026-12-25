/** Animation sheets: every drawing's timing, plus where its limbs and body are for the rules. */
import { buildAnims } from '../art/anims.js';
import { anchorsOf } from '../art/body.js';
import { loadLook } from '../art/looks/index.js';

const cache = new Map();

/** Boxes [x0, y0, x1, y1] that can be hit, in the fighter's own space. */
function bodyOf(t) {
  const feet = Math.max(0, Math.min(t.nf[1], t.ff[1]) - 9);
  return [
    [t.hd[0] - 14, t.hd[1] - 20, t.hd[0] + 14, t.hd[1] + 22],
    [Math.min(t.hip[0], t.ch[0]) - 16, feet, Math.max(t.hip[0], t.ch[0]) + 17, t.ch[1] + 8],
  ];
}

/** @returns {Record<string, {loop:boolean, fit:boolean, len:number, frames:object[]}>} */
export function sheet(id, power = false) {
  const key = power ? `${id}+` : id;
  if (!cache.has(key)) {
    const anims = buildAnims(id, power ? 'power' : 'base'), look = loadLook(id, power);
    for (const a of Object.values(anims)) {
      let at = 0;
      for (const f of a.frames) { f.at = at; at += f.t; f.tips = anchorsOf(look, f.ps); f.body = bodyOf(f.tips); }
      a.len = at;
    }
    cache.set(key, anims);
  }
  return cache.get(key);
}
