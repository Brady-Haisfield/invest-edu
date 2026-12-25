/**
 * Backgrounds. Each stage is three pictures at different depths, painted for a
 * camera standing in front of x = 560: the far view, the floor, and the things
 * standing at the back of the floor.
 */
import { STAGE } from '../game/rules.js';
import { picture } from './files.js';
import { glow, soft } from './textures.js';

const EYE = 110, AWAY = 900;    // the painter's camera: height, distance
export const GROUND = 316;      // screen height of y = 0
const HOME = STAGE.w / 2;
/** How fast something at depth z slides past when the camera moves. */
const pace = z => AWAY / (AWAY - z);

/**
 * far/set: half width, bottom and top of the picture in world units
 * shadow:  [slide, squash, darkness] of a fighter's shadow for each unit of height
 */
export const STAGES = {
  gym: {
    name: 'IRON HOUSE GYM', home: 'max', far: { k: pace(-420), y0: 30 }, set: { k: pace(-250), y0: 0 }, floor: { y0: -46, y1: 38 },
    shadow: [0.1, 0.035, 0.5], shine: 0.13, dust: [150, 146, 150], air: gymAir,
  },
  temple: {
    name: 'TEMPLE OF BRADY', home: 'brady', far: { k: 0.1, y0: -20 }, set: { k: pace(-290), y0: 20 }, floor: { y0: -46, y1: 45 },
    shadow: [-0.62, 0.1, 0.3], shine: 0.2, dust: [240, 230, 214], air: templeAir,
  },
  dock: {
    name: 'LAKESIDE DOCK', home: 'jon', far: { k: 0.12, y0: -20 }, set: { k: pace(-235), y0: -14 }, floor: { y0: -46, y1: 28 },
    shadow: [-0.78, 0.12, 0.4], shine: 0.05, dust: [196, 164, 132], air: dockAir,
  },
};
const TOP = 320, FLOOR = 668;
const halfWidth = k => 320 + 240 * k;

export class Stage {
  static async load(id) {
    const [far, floor, set] = await Promise.all(['far', 'floor', 'set'].map(part => picture(`stages/${id}-${part}.webp`)));
    return new Stage(id, { far, floor, set });
  }

  constructor(id, pictures) { this.id = id; this.plan = STAGES[id]; this.pictures = pictures; this.t = 0; this.light = 1; }

  update() { this.t++; }

  #layer(ctx, part, cam) {
    const { k, y0 } = this.plan[part], w = halfWidth(k);
    ctx.drawImage(this.pictures[part], 320 - w + (HOME - cam) * k, GROUND - TOP, w * 2, TOP - y0);
  }

  /** Far view and floor; shadows go on top of this. */
  drawBack(ctx, cam) {
    this.#layer(ctx, 'far', cam);
    this.plan.air(ctx, this, cam, 'far');
    // the floor leans as the camera moves: near boards slide faster than far ones
    const { y0, y1 } = this.plan.floor, shift = HOME - cam;
    ctx.save();
    ctx.transform(1, 0, shift / EYE, 1, 320 - FLOOR + shift * (1 - y1 / EYE), GROUND - y1);
    ctx.drawImage(this.pictures.floor, 0, 0, FLOOR * 2, y1 - y0);
    ctx.restore();
  }

  /** Whatever stands at the back of the floor. */
  drawSet(ctx, cam) {
    this.#layer(ctx, 'set', cam);
    this.plan.air(ctx, this, cam, 'set');
  }

  /** Light and dust between the fighters and the viewer. */
  drawFront(ctx, cam) { this.plan.air(ctx, this, cam, 'front'); }

  /** Screen position of a point the painter placed at x, y, z. */
  place(cam, x, y, z) { const k = pace(z); return [320 + (x - HOME) * k + (HOME - cam) * k, GROUND - EYE - (y - EYE) * k, k]; }
}

const wobble = (t, seed) => Math.sin(t * 0.031 + seed) * 0.5 + Math.sin(t * 0.047 + seed * 2.3) * 0.3 + Math.sin(t * 0.113 + seed * 4.1) * 0.2;
const scatter = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };

/* -------------------------------------------------------------- what moves */

function dockAir(ctx, stage, cam, when) {
  const { t } = stage;
  if (when === 'far') { // sunlight glinting on the lake
    const slide = (HOME - cam) * stage.plan.far.k;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) {
      const depth = scatter(i), y = 206 + depth * depth * 88, path = 415 + (scatter(i + 500) - 0.5) * (scatter(i + 900) < 0.6 ? 70 + depth * 130 : 720);
      const shine = Math.max(0, Math.sin(t * (0.03 + scatter(i + 200) * 0.05) + i * 2.4)) ** 6;
      if (shine < 0.03) continue;
      ctx.globalAlpha = shine * 0.75;
      const w = 3 + depth * 9;
      ctx.drawImage(glow('#ffdca0'), path + slide - w, y - 0.8 - depth, w * 2, 1.6 + depth * 2);
    }
    ctx.restore();
    gulls(ctx, t, slide);
  } else if (when === 'set') { // warm halos round the lamps
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [i, x] of [372, 760, 1085].entries()) {
      const [sx, sy] = stage.place(cam, x, 186, -204), r = 44 + wobble(t, i) * 3;
      ctx.globalAlpha = 0.5; ctx.drawImage(glow('#ff9a3c'), sx - r, sy - r, r * 2, r * 2);
    }
    const [wx, wy] = stage.place(cam, 272, 92, -255);
    ctx.globalAlpha = 0.32; ctx.drawImage(glow('#ffb24d'), wx - 60, wy - 46, 120, 92);
    ctx.restore();
  }
}

function gulls(ctx, t, slide) {
  ctx.save();
  ctx.strokeStyle = 'rgba(62, 34, 58, .75)'; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const x = ((t * (0.16 + i * 0.022) + i * 231) % 820) - 90 + slide, y = 66 + i * 17 + Math.sin(t * 0.012 + i) * 7, s = 4.2 - i * 0.55, flap = Math.sin(t * 0.13 + i * 1.9) * s * 0.7;
    ctx.lineWidth = 0.95;
    ctx.beginPath(); ctx.moveTo(x - s * 1.6, y - flap); ctx.quadraticCurveTo(x - s * 0.6, y - s * 0.55, x, y); ctx.quadraticCurveTo(x + s * 0.6, y - s * 0.55, x + s * 1.6, y - flap); ctx.stroke();
  }
  ctx.restore();
}

function gymAir(ctx, stage, cam, when) {
  const { t } = stage;
  if (when === 'far') {
    const [x, y] = stage.place(cam, 560, 232, -412), flicker = scatter(Math.floor(t / 3)) < 0.035 ? 0.35 : 1;
    ctx.save();
    if (flicker < 1) { ctx.globalAlpha = 0.4; ctx.fillStyle = '#0c0a0d'; ctx.fillRect(x - 93, y - 22, 186, 44); }
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (0.3 + wobble(t, 2) * 0.04) * flicker;
    ctx.drawImage(glow('#ff3a16'), x - 165, y - 78, 330, 156);
    ctx.restore();
  } else if (when === 'front') { // cones of lamplight with dust turning in them
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const [x, y] = stage.place(cam, 250 + 310 * i, 280, -205);
      const cone = ctx.createLinearGradient(0, y, 0, y + 250);
      ctx.globalAlpha = stage.light;
      cone.addColorStop(0, 'rgba(255, 214, 150, .17)'); cone.addColorStop(1, 'rgba(255, 214, 150, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath(); ctx.moveTo(x - 15, y); ctx.lineTo(x + 15, y); ctx.lineTo(x + 104, y + 250); ctx.lineTo(x - 104, y + 250); ctx.fill();
      ctx.globalAlpha = 0.55 * stage.light; ctx.drawImage(glow('#ffd79a'), x - 34, y - 20, 68, 40);
      for (let d = 0; d < 9; d++) {
        const id = i * 20 + d, fall = (scatter(id) + t * 0.00075 * (0.6 + scatter(id + 40))) % 1, spread = 15 + fall * 82;
        ctx.globalAlpha = 0.5 * Math.sin(fall * Math.PI) * (0.5 + 0.5 * Math.sin(t * 0.05 + id));
        ctx.drawImage(glow('#ffe6bf'), x + Math.sin(t * 0.011 + id * 2.1) * spread - 1.3, y + fall * 230 - 1.3, 2.6, 2.6);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
}

function templeAir(ctx, stage, cam, when) {
  const { t } = stage;
  if (when === 'far') { // wisps of cloud drifting past below the terrace
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const w = 210 + scatter(i) * 170, x = ((t * (0.1 + scatter(i + 9) * 0.13) + i * 173) % (900 + w)) - w - 60 + (HOME - cam) * 0.2, y = 205 + scatter(i + 3) * 62;
      ctx.globalAlpha = 0.42; ctx.drawImage(soft(i), x, y, w, 40 + scatter(i + 5) * 34);
    }
    ctx.restore();
  } else if (when === 'set') {
    for (const [i, x] of [436, 684].entries()) {
      const [sx, sy, k] = stage.place(cam, x, 79, -228);
      fire(ctx, sx, sy, k, t, i);
    }
  } else { // shafts of light
    ctx.save();
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = stage.light;
    for (let i = 0; i < 4; i++) {
      const x = 90 + i * 178 + (HOME - cam) * 0.86, w = 34 + scatter(i) * 40, beam = ctx.createLinearGradient(0, 40, 0, 330);
      const a = 0.075 + wobble(t * 0.5, i * 3) * 0.03;
      beam.addColorStop(0, `rgba(255, 236, 190, ${Math.max(0, a)})`); beam.addColorStop(1, 'rgba(255, 236, 190, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(x + 150, 0); ctx.lineTo(x + 150 + w, 0); ctx.lineTo(x + w - 40, 330); ctx.lineTo(x - 40, 330); ctx.fill();
    }
    ctx.restore();
  }
}

/** A bowl of fire: tongues of light rising, shrinking and cooling. */
export function fire(ctx, x, y, size, t, seed = 0) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.42 + wobble(t * 2, seed) * 0.08;
  ctx.drawImage(glow('#ff8a2a'), x - 62 * size, y - 74 * size, 124 * size, 112 * size);
  for (let i = 0; i < 22; i++) {
    const life = (scatter(i + seed * 31) + t * 0.021 * (0.8 + scatter(i + 60) * 0.5)) % 1, cool = life ** 0.8;
    const r = (11.5 - 8.5 * life) * size * (0.8 + scatter(i + 7) * 0.5), side = (scatter(i + 90 + seed) - 0.5) * 27 * (1 - life * 0.75);
    const px = x + (side + Math.sin(t * 0.11 + i * 1.7) * 3.2 * life) * size, py = y - life * (30 + scatter(i + 15) * 17) * size;
    ctx.globalAlpha = 0.62 * (1 - life) ** 0.7 * Math.min(1, life * 7);
    ctx.drawImage(glow(cool < 0.3 ? '#ffe9a6' : cool < 0.6 ? '#ff9b2e' : '#e23c0e'), px - r, py - r * 1.5, r * 2, r * 3);
  }
  ctx.restore();
}
