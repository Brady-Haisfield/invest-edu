/** Heads, scaled from sketch space to the fighter's own units and cached per expression. */
import { Pen } from '../ink.js';
import { drawMax, MAX_FRAME } from './max.js';
import { drawBrady, drawHalo, BRADY_FRAME } from './brady.js';
import { drawJon, JON_FRAME } from './jon.js';

/** Chin to crown, in body units (a fighter stands about 200 tall). */
const TALL = { max: 47, brady: 50, jon: 49 };

export const HEADS = {
  max: { draw: drawMax, frame: MAX_FRAME },
  brady: { draw: drawBrady, frame: BRADY_FRAME, behind: drawHalo },
  jon: { draw: drawJon, frame: JON_FRAME },
};

/** Run `paint` in a head's sketch space: chin at the origin, `tall` units from chin to crown. */
function sketch(ctx, { frame }, tall, paint) {
  const k = tall / (frame.chin - frame.top);
  ctx.save();
  ctx.scale(frame.flip ? -k : k, k);
  ctx.translate(-frame.cx, -frame.chin);
  paint(new Pen(ctx));
  ctx.restore();
}

/**
 * Paint a head with its chin at the origin, `tall` units from chin to crown,
 * facing right, y pointing down.
 */
export function paintHead(ctx, id, face, power, tall) {
  const head = HEADS[id];
  if (power && head.behind) sketch(ctx, head, tall, head.behind);
  sketch(ctx, head, tall, p => head.draw(p, face, power ? { pump: true, god: true, line: true } : {}));
}

const cache = new Map();
/** Sprite box around a head, in body units. */
const BOX = { x: -46, y: -66, w: 92, h: 78 };
/** Extra ink around the head, in body units. */
const RIM = 0.75;

/**
 * A head as a ready-made picture.
 * @param {number} px pixels per body unit
 * @param {(w:number, h:number) => HTMLCanvasElement} makeCanvas
 */
export function headSprite(id, face, power, px, makeCanvas) {
  const key = `${id}|${face}|${power ? 1 : 0}|${px}`;
  let hit = cache.get(key);
  if (!hit) {
    const w = Math.ceil(BOX.w * px), h = Math.ceil(BOX.h * px), head = HEADS[id];
    const layer = paint => {
      const c = makeCanvas(w, h), x = c.getContext('2d');
      x.scale(px, px);
      x.translate(-BOX.x, -BOX.y);
      paint(x);
      return c;
    };
    const face0 = layer(x => sketch(x, head, TALL[id], p => head.draw(p, face, power ? { pump: true, god: true, line: true } : {})));
    // the same heavy outline the body has: the silhouette, thickened and inked
    const rim = makeCanvas(w, h), r = rim.getContext('2d');
    for (let i = 0; i < 16; i++) r.drawImage(face0, Math.cos(i * Math.PI / 8) * RIM * px, Math.sin(i * Math.PI / 8) * RIM * px);
    r.globalCompositeOperation = 'source-in';
    r.fillStyle = '#170c10';
    r.fillRect(0, 0, w, h);
    const canvas = layer(x => { if (power && head.behind) sketch(x, head, TALL[id], head.behind); });
    const c = canvas.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(rim, 0, 0);
    c.drawImage(face0, 0, 0);
    hit = { canvas, ...BOX };
    cache.set(key, hit);
  }
  return hit;
}
