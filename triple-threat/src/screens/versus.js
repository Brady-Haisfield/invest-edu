/** Face-off picture shown while the drawings for the match are fetched. */
import { ROSTER } from '../game/rules.js';
import { label, lettering } from '../render/lettering.js';
import { STAGES } from '../render/stage.js';
import { INK, THEME } from '../render/theme.js';
import { bust, ease, streaks, themed } from '../ui/paint.js';
import { Fight } from './fight.js';
import { Title } from './title.js';

const LEAST = 104; // ticks the picture stays up even when everything is ready

export class Versus {
  /** @param {{mode:string, ids:string[], stage:string, level:string}} setup */
  constructor(app, setup) { Object.assign(this, { app, setup, t: 0, ready: null, failed: null }); }

  enter() {
    const { app, setup } = this, { art } = app;
    app.sound.music(null); app.sound.play('versus');
    Promise.all([art.fighters(setup.ids), art.stage(setup.stage), art.rest(), app.sound.prepare(setup.stage)])
      .then(([looks, stage]) => { this.ready = { ...looks, stage }; })
      .catch(error => { console.error(error); this.failed = this.t; });
  }

  update(leaving) {
    const { app } = this;
    this.t++;
    if (leaving) return;
    if (this.ready && this.t >= LEAST) app.go(new Fight(app, this.setup, this.ready));
    else if (this.failed && (app.input.any || this.t > this.failed + 300)) app.go(new Title(app, true));
  }

  draw(ctx) {
    const { t, setup, app } = this, { ids } = setup;
    ctx.fillStyle = INK; ctx.fillRect(0, 0, 640, 360);
    ids.forEach((id, side) => {
      const into = ease(t / 16), same = side === 1 && ids[0] === id, art = app.art.roars[id] ?? app.art.busts[id];
      ctx.save();
      if (side) { ctx.translate(640, 0); ctx.scale(-1, 1); }
      ctx.translate((1 - into) * -360, 0);
      const cut = grow => { ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo((side ? 254 : 384) + grow, -10); ctx.lineTo((side ? 386 : 252) + grow, 370); ctx.lineTo(-10, 370); ctx.closePath(); };
      cut(0); ctx.fillStyle = '#fff3d6'; ctx.fill();
      cut(-4); ctx.clip();
      ctx.fillStyle = themed(ctx, id, 0, 340, same); ctx.fillRect(-10, -10, 420, 380);
      streaks(ctx, t * 3 + side * 300, 22, 2);
      if (art) bust(ctx, art, side ? 132 : 142, 118 - t * 0.04, 2.7 + t * 0.0012);
      const floor = ctx.createLinearGradient(0, 200, 0, 360); floor.addColorStop(0, 'rgba(12, 4, 12, 0)'); floor.addColorStop(1, 'rgba(12, 4, 12, .9)');
      ctx.fillStyle = floor; ctx.fillRect(-10, 190, 420, 180);
      ctx.restore();
      const x = side ? 616 : 24, align = side ? 'right' : 'left', slide = (1 - ease((t - 10) / 14)) * (side ? 300 : -300);
      lettering(ctx, ROSTER[id].name, x + slide, 290, { size: 62, fill: ['#ffffff', THEME[id].light, THEME[id].main], edge: INK, width: 11, align, lean: 0.14 });
      label(ctx, ROSTER[id].title, x + slide, 326, { size: 15, fill: '#fff3d6', edge: INK, width: 3, align, space: 1.6 });
    });
    if (t > 16) {
      const slam = 1 + Math.max(0, 1 - (t - 16) / 8) ** 2 * 3;
      lettering(ctx, 'VS', 320, 176, { size: 104, fill: ['#fffdf0', '#ffd23c', '#ff6a1a', '#d4240e'], edge: INK, width: 20, align: 'center', lean: 0.14, grow: slam, alpha: Math.min(1, (t - 16) / 4) });
    }
    if (t > 16 && t < 26) { ctx.save(); ctx.globalAlpha = (1 - (t - 16) / 10) * (app.options.flashes ? 0.7 : 0.2); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 640, 360); ctx.restore(); }
    const text = this.failed ? 'COULD NOT LOAD THE FIGHT. PLEASE TRY AGAIN.' : this.ready || t < LEAST ? STAGES[setup.stage].name : `LOADING${'.'.repeat(1 + Math.floor(t / 20) % 3)}`;
    lettering(ctx, text, 278, 346, { size: 14, fill: '#fff6e0', edge: INK, width: 4, space: 1.2 }); // just right of the divider
  }
}
