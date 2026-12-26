/** Puts a match on the canvas: camera, stage, fighters, everything flying around, in the right order. */
import { STAGE } from '../game/rules.js';
import { drawCutIn, drawFrothCutIn } from './cutin.js';
import { Effects } from './effects.js';
import { Figure } from './figure.js';
import { drawPuddle, drawStream, frothNow } from './froth.js';
import { REACTIONS, smoulder, splatter } from './reactions.js';
import { GROUND } from './stage.js';
import { vignette } from './textures.js';

const LOOKS = [320, STAGE.w - 320]; // how far the camera may go
const approach = (now, goal, share) => now + (goal - now) * share;

export class Arena {
  /**
   * @param {import('../game/match.js').Match} match
   * @param {{stage:import('./stage.js').Stage, things:import('./things.js').Things, forms:{base:object, power:object}[], friends:Record<string, object>, roars:Record<string, ImageBitmap>, seed?:number}} o  friends: drawings of whoever may fly in to help, roars: portraits for super moves
   */
  constructor(match, { stage, things, forms, friends, roars, seed }) {
    Object.assign(this, { match, stage, things, friends, helper: null, roars, t: 0, age: -1, cam: match.middle, zoom: 1, focus: [320, 200], front: 0 });
    this.fx = new Effects(seed);
    this.figures = match.fighters.map((f, i) => new Figure(f, forms[i]));
  }

  figure(f) { return this.figures[f.side]; }

  /** After every tick of the match. */
  update(events) {
    const { match: m, fx, stage } = this, moved = m.age !== this.age, slowed = m.slow > 0 && !moved && m.stop <= 0;
    this.age = m.age; this.t++;
    const scene = { dust: stage.plan.dust, match: m, figure: f => this.figure(f) };
    for (const e of events) {
      if (['swing', 'special', 'super'].includes(e.type)) this.front = e.who.side;
      else if (e.type === 'hit') this.front = 1 - e.to.side;
      if (e.type === 'drop' && e.kind === 'can') for (const form of Object.values(this.friends)) form.fetch('swoop', 'pour', 'cheers');
      REACTIONS[e.type]?.(fx, e, scene);
    }
    this.#unite(moved);
    if (m.cut) return;
    if (!slowed) fx.update();
    stage.update();
    for (const f of m.fighters) {
      this.figure(f).update(moved);
      if (f.powered && moved) smoulder(fx, f);
      if (f.meter > 34 || f.powered) this.figure(f).forms.power?.warm();
    }
    if (!m.shots.some(s => s.type === 'smite') && !m.fighters.some(f => f.state === 'judge')) fx.skyGoal = 0;
    this.#follow();
  }

  /** Froth Bros Unite: bring in the friend and soak the one below him. */
  #unite(moved) {
    const { froth } = this.match;
    if (!froth) { this.helper = null; for (const g of this.figures) g.soak = null; return; }
    const { friend, to } = froth;
    if (this.helper?.f !== friend) { const base = this.friends[friend.id]; base.fetch('swoop', 'pour', 'cheers'); this.helper = new Figure(friend, { base, power: base }); }
    if (this.match.cut) return;
    this.froth = frothNow(froth);
    this.figure(to).soak = this.froth;
    if (friend.x > -900) this.helper.update(moved);
    if (this.froth.pouring && moved) splatter(this.fx, to, froth.melt);
  }

  #follow() {
    const { match: m } = this, [a, b] = m.fighters;
    this.cam = approach(this.cam, Math.max(LOOKS[0], Math.min(LOOKS[1], m.middle)), 0.14);
    const down = m.slow > 0 && (a.ko || b.ko) ? (a.ko ? a : b) : null, big = m.fighters.find(f => f.state === 'win');
    const star = down || big;
    this.zoom = approach(this.zoom, down ? 1.24 : big ? 1.14 : 1, down ? 0.1 : 0.05);
    if (star) this.focus = [approach(this.focus[0], star.x - this.cam + 320, 0.2), approach(this.focus[1], GROUND - star.y - 78, 0.2)];
  }

  /** @param {CanvasRenderingContext2D} ctx  scaled so that the screen is 640 x 360 units */
  draw(ctx) {
    const { match: m, stage, fx, things, cam, t } = this, [back, front] = this.front ? this.figures : [this.figures[1], this.figures[0]];
    const jolt = m.cut || fx.still ? 0 : fx.shake, sx = Math.sin(t * 2.9) * jolt, sy = Math.cos(t * 3.7) * jolt * 0.7, scale = this.zoom * (1 + jolt / 110);
    const world = paint => { ctx.save(); ctx.translate(320 - cam, GROUND); paint(); ctx.restore(); };
    ctx.save();
    ctx.translate(320 + sx, 180 + sy); ctx.scale(scale, scale); ctx.translate(-320, -180);
    if (this.zoom > 1.001) { const k = (this.zoom - 1) / this.zoom, [x, y] = this.focus; ctx.translate(-(x - 320) * k, -(y - 180) * k); }

    stage.light = 1 - Math.min(1, fx.sky * 1.15);
    stage.drawBack(ctx, cam);
    const { helper } = this, froth = helper && !m.cut && this.froth, here = helper && helper.f.x > -900;
    world(() => { for (const g of here ? [...this.figures, helper] : this.figures) g.drawFloor(ctx, stage.plan); if (froth) drawPuddle(ctx, froth.to.x, froth.puddle, t); });
    stage.drawSet(ctx, cam);
    if (fx.sky > 0.01) this.#night(ctx, fx.sky);
    world(() => {
      if (m.pickup) things.drawPickup(ctx, m.pickup, t);
      things.drawBehind(ctx, m.shots, t);
      fx.draw(ctx, 'back', cam);
      for (const g of [back, front]) g.draw(ctx, { shake: this.#shiver(g.f) });
      if (here) {
        const { to } = froth, top = to.frame.tips.hd[1] + 14;
        if (froth.pouring) drawStream(ctx, helper.f.point('lip'), [to.x + to.frame.tips.hd[0] * to.face * (1 - froth.melt), Math.max(4, top * (1 - froth.melt ** 2 * (3 - 2 * froth.melt) * 0.97))], { strength: froth.strength, t });
        helper.draw(ctx);
      }
      things.draw(ctx, m.shots, t);
      fx.draw(ctx, 'front', cam);
    });
    stage.drawFront(ctx, cam);
    ctx.drawImage(vignette(), -10, -6, 660, 372);
    ctx.restore();
    if (fx.flash > 0.01) { ctx.save(); ctx.globalAlpha = fx.flash * (fx.gentle ? 0.14 : 0.7); ctx.fillStyle = fx.flashColor; ctx.fillRect(0, 0, 640, 360); ctx.restore(); }
    if (!m.cut) return;
    const { who, friend } = m.cut, look = f => this.roars[f.powered || f.id === 'brady' ? `${f.id}+` : f.id];
    if (friend) drawFrothCutIn(ctx, m.cut, [this.roars[who.powered ? `${who.id}+` : who.id], this.roars[friend]], fx.gentle); else drawCutIn(ctx, m.cut, look(who), fx.gentle);
  }

  /** Whoever was just hit trembles while the action is frozen by the impact. */
  #shiver(f) {
    const { match: m } = this;
    return m.stop > 0 && ['hurt', 'shocked', 'flying', 'squashed', 'hooked'].includes(f.state) ? (m.clock % 4 < 2 ? 1 : -1) * Math.min(3.2, 0.8 + m.stop * 0.3) : 0;
  }

  /** The sky goes dark for Judgment Day. */
  #night(ctx, k) {
    const veil = ctx.createLinearGradient(0, 0, 0, 360), tint = (r, g, b) => `rgb(${[r, g, b].map(v => Math.round(255 + (v - 255) * k))})`;
    veil.addColorStop(0, tint(16, 8, 58)); veil.addColorStop(0.7, tint(52, 26, 96)); veil.addColorStop(1, tint(88, 58, 120));
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = veil; ctx.fillRect(-20, -20, 680, 400); ctx.restore();
  }

  /** True when every picture needed right now is open. */
  get complete() { return this.figures.every(g => { const list = g.form?.order[g.f.anim]; return list && g.form.open.has(list[g.f.index]); }); }
}
