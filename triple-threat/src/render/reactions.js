/** What each event of a match looks like: which sparks, dust and flashes it sets off. */
import { PICKUPS } from '../game/rules.js';
import { THEME } from './theme.js';

const SPARKS = {
  punch: ['#ffe58a', '#ff8a1c'], kick: ['#ffd7a1', '#ff4c1c'], special: ['#fff4bd', '#ffab1a'], wheel: ['#eaf4ff', '#7fb2ff'],
  hook: ['#d9fbff', '#1fb2d6'], wave: ['#fff6cf', '#ffc22e'], bolt: ['#fff6cf', '#ffc22e'], smite: ['#fff6cf', '#ffc22e'], fish: ['#e4fbff', '#3fb6e6'],
};
export const ITEM_COLORS = { shake: '#ff7fb0', energy: '#ffd23a', glove: '#ff5a2a', kicks: '#6be87a', shield: '#62c8ff', can: '#ffcf7a' };
const WATER = ['#dff6ff', '#9fdcf5', '#5fb4dc'], STOUT = ['#2a120a', '#4a1f10', '#f3e3c0'], FOAM = [243, 230, 200];

function dust(fx, x, color, count = 6, push = 2.2, size = 1) {
  for (let i = 0; i < count; i++) {
    const side = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2;
    fx.add('puff', x + side * 12, 4 + fx.dice.range(0, 5), { vx: side * push * fx.dice.range(0.6, 1.3), vy: fx.dice.range(0.2, 0.9), drag: 0.92, life: fx.dice.range(20, 34), r: 7 * size, r2: 19 * size, a: 0.62, n: i, color });
  }
}

function impact(fx, { x, y, dir, kind, big }) {
  const [color, edge] = SPARKS[kind] || SPARKS.punch;
  fx.add('star', x, y, { r: big ? 64 : 42, life: big ? 13 : 9, turn: fx.dice.range(0, 6), n: fx.dice.int(0, 4), color, edge });
  fx.add('glow', x, y, { r: big ? 70 : 42, r2: big ? 110 : 62, life: big ? 14 : 9, a: 0.9, color: edge });
  fx.burst('streak', big ? 18 : 9, x, y, { angle: dir > 0 ? 12 : 168, spread: big ? 75 : 52, speed: big ? [5, 15] : [4, 11], life: [9, 18], r: big ? [1.4, 2.8] : [1, 2], drag: 0.9, color });
  fx.burst('drop', big ? 11 : 5, x, y, { angle: dir > 0 ? 55 : 125, spread: 55, speed: [2, 7], life: [18, 30], r: [0.8, 1.5], g: 0.36, a: 0.7, color: '#eaf6ff' }); // sweat
  if (big) { fx.add('ring', x, y, { r: 14, r2: 78, life: 15, w: 6, a: 0.8, color }); fx.rattle(6); }
}

/** @type {Record<string, (fx:import('./effects.js').Effects, e:object, scene:{dust:number[], match:object, figure:(f:object)=>object})=>void>} */
export const REACTIONS = {
  hit(fx, e, { figure }) { figure(e.to).flash = 6; if (e.kind !== 'bolt' && e.kind !== 'smite') impact(fx, e); else fx.burst('streak', 16, e.x, e.y, { spread: 180, speed: [4, 12], r: [1, 2.4], drag: 0.9, color: '#fff0b8' }); },
  block(fx, { x, y, dir }) {
    fx.add('star', x, y, { r: 30, life: 8, turn: fx.dice.range(0, 6), n: 2, color: '#e6f5ff', edge: '#5aa2ff' });
    fx.add('ring', x, y, { r: 9, r2: 36, life: 11, w: 3.4, color: '#a8d2ff' });
    fx.burst('streak', 7, x, y, { angle: dir > 0 ? 150 : 30, spread: 60, speed: [3, 8], life: [7, 13], r: [0.9, 1.6], drag: 0.9, color: '#cfe6ff' });
  },
  armor(fx, e) {
    fx.add('star', e.x, e.y, { r: 44, life: 11, color: '#ffd9a0', edge: '#ff4c1c', n: 1 }); fx.add('ring', e.x, e.y, { r: 12, r2: 66, life: 16, w: 6, color: '#ff7a2e' });
    fx.add('text', e.to.x, e.to.y + 214, { text: 'SHRUGGED OFF!', r: 13, life: 46, vy: 0.35, color: '#ffb35c' }); fx.rattle(3);
  },
  shield(fx, e) {
    fx.add('ring', e.to.x, e.to.y + 100, { r: 60, r2: 118, life: 18, w: 8, color: '#9fe6ff' });
    fx.burst('shard', 14, e.to.x, e.to.y + 100, { spread: 180, speed: [3, 8], life: [20, 34], r: [3, 7], g: 0.3, color: '#a9e4ff' });
    fx.add('text', e.to.x, e.to.y + 214, { text: 'BLOCKED!', r: 13, life: 46, vy: 0.35, color: '#9fe6ff' });
  },
  clash(fx, { x, y }) {
    fx.add('star', x, y, { r: 58, life: 13, color: '#ffffff', edge: '#8fd0ff', n: 3 }); fx.add('ring', x, y, { r: 14, r2: 96, life: 17, w: 6, color: '#d6efff' });
    fx.burst('streak', 18, x, y, { spread: 180, speed: [5, 12], r: [1, 2.2], drag: 0.9, color: '#e8f6ff' }); fx.rattle(4);
  },
  shatter(fx, { x, y, dir }) { fx.burst('shard', 9, x, y, { angle: 90 + dir * 30, spread: 70, speed: [2, 7], life: [26, 44], r: [2, 5.5], g: 0.34, floor: true, color: '#1b1d22' }); fx.burst('shard', 5, x, y, { angle: 90, spread: 80, speed: [2, 6], life: [26, 44], r: [2, 4], g: 0.34, floor: true, color: '#c9d0d8' }); },

  bolt(fx, { x, big }, { dust: color }) {
    fx.bolts.push({ x, big, age: 0, life: big ? 20 : 15, seed: fx.dice.int(0, 9999) });
    fx.light(big ? 0.85 : 0.4, '#fff0c4'); fx.rattle(big ? 11 : 5);
    fx.add('ring', x, 2, { r: 12, r2: big ? 150 : 88, life: 20, w: 7, flat: 0.2, color: '#ffd884' });
    fx.burst('streak', big ? 26 : 14, x, 8, { angle: 90, spread: 72, speed: [4, big ? 15 : 10], life: [12, 24], r: [1.1, 2.4], g: 0.3, color: '#fff0b8' });
    dust(fx, x, color, big ? 9 : 6, 3, big ? 1.4 : 1);
  },
  bow(fx, { who }) {
    fx.add('ring', who.x, 3, { r: 16, r2: 92, life: 26, w: 5, flat: 0.22, color: '#ffd45a' });
    fx.burst('spark', 18, who.x, 60, { spread: 180, speed: [0.6, 3], life: [26, 50], r: [2, 5], drag: 0.95, color: '#ffe28a' });
    fx.add('text', who.x, 150, { text: 'BOW DOWN!', r: 19, life: 58, vy: 0.4, color: '#ffe28a' });
  },
  command(fx, { who }) { fx.light(0.5, '#ffe9a8'); fx.add('ring', who.x, 110, { r: 20, r2: 330, life: 30, w: 10, color: '#ffd45a' }); fx.skyGoal = 1; },
  hooked(fx, { to }) {
    const [x, y] = to.heart;
    fx.add('star', x, y, { r: 46, life: 11, color: '#d9fbff', edge: '#1fb2d6', n: 4 });
    fx.add('text', to.x, to.y + 206, { text: 'HOOKED!', r: 19, life: 50, vy: 0.4, color: '#a9f0ff' });
  },
  landed(fx, { to }, { dust: color }) { dust(fx, to.x, color, 5); },
  castLine(fx, { who }) { const [x, y] = who.point(who.frame.tips.tip ? 'tip' : 'nh'); fx.burst('streak', 6, x, y, { angle: who.face > 0 ? 0 : 180, spread: 22, speed: [5, 10], life: [6, 11], r: [0.7, 1.3], color: '#c9f6ff' }); },

  quake(fx, { size, x }, { dust: color }) {
    fx.rattle(size); dust(fx, x, color, size > 10 ? 16 : 8, size > 10 ? 6.5 : 3.4, size > 10 ? 1.7 : 1.1);
    fx.add('ring', x, 2, { r: 20, r2: size * 14, life: 24, w: 8, flat: 0.2, a: 0.7, color: '#ffe0b0' });
    if (size > 10) { fx.light(0.45); fx.burst('shard', 20, x, 6, { angle: 90, spread: 62, speed: [4, 12], life: [34, 60], r: [1.5, 5], g: 0.4, floor: true, color: '#5d4a3e' }); }
  },
  splash(fx, { x }) {
    for (const color of WATER) fx.burst('drop', 26, x, 4, { angle: 90, spread: 26, speed: [6, 17], life: [34, 62], r: [1.4, 3.6], g: 0.46, color });
    for (let i = 0; i < 12; i++) fx.add('puff', x + fx.dice.range(-34, 34), 10, { vy: fx.dice.range(2, 7), drag: 0.92, life: fx.dice.range(22, 40), r: 12, r2: 36, a: 0.7, n: i, color: [214, 240, 250] });
    fx.add('ring', x, 2, { r: 24, r2: 150, life: 32, w: 7, flat: 0.2, color: '#c6efff' }); fx.rattle(5);
  },
  /** Max comes up out of the water. */
  surge(fx, { who }) {
    fx.beams.push({ who, age: 0, life: 30, wide: 40, color: ['64, 170, 226', '226, 248, 255'] });
    for (const color of WATER) fx.burst('drop', 24, who.x, 6, { angle: 90, spread: 24, speed: [5, 15], life: [28, 52], r: [1.3, 3.2], g: 0.44, color });
    for (let i = 0; i < 10; i++) fx.add('puff', who.x + fx.dice.range(-30, 30), 10, { vy: fx.dice.range(2, 6.5), drag: 0.92, life: fx.dice.range(20, 34), r: 11, r2: 32, a: 0.62, n: i, color: [214, 240, 250] });
    fx.add('ring', who.x, 2, { r: 20, r2: 118, life: 26, w: 6, flat: 0.2, color: '#c6efff' }); fx.rattle(3);
  },
  pillar(fx, { who }) {
    fx.beams.push({ who, age: 0, life: 40, wide: 46, color: ['255, 196, 74', '255, 246, 214'] });
    fx.add('ring', who.x, 2, { r: 14, r2: 104, life: 24, w: 7, flat: 0.22, color: '#ffe08a' });
    fx.burst('spark', 34, who.x, 12, { angle: 90, spread: 24, speed: [3, 12], life: [22, 46], r: [2, 5], drag: 0.96, color: '#ffe9a8' });
  },

  rush(fx, { who }, { dust: color }) { dust(fx, who.x - who.face * 24, color, 6, 2.6, 1.15); fx.burst('streak', 8, who.x, 90, { angle: who.face > 0 ? 180 : 0, spread: 12, speed: [5, 11], life: [8, 14], r: [0.8, 1.6], color: THEME[who.id].light }); },
  dash(fx, { who }, { dust: color }) { dust(fx, who.x - who.heading * 14, color, 3, 1.6, 0.8); },
  jump(fx, { who }, { dust: color }) { dust(fx, who.x, color, 4, 1.8, 0.75); },
  land(fx, { who }, { dust: color }) { dust(fx, who.x, color, 5, 2.2, 0.8); },
  crash(fx, { who }, { dust: color }) { dust(fx, who.x, color, 9, 3.4, 1.15); fx.rattle(4.5); },
  grab(fx, { who }) { const [x, y] = who.point('fh'); fx.add('ring', x, y, { r: 8, r2: 34, life: 10, w: 3, color: '#ffffff' }); },

  drop(fx, { x, kind }) {
    fx.add('glow', x, 318, { r: 20, r2: 60, life: 24, color: ITEM_COLORS[kind] });
    if (kind === 'can') fx.add('text', x, 210, { text: 'GRAB THE CAN!', r: 19, life: 90, vy: -0.1, color: '#ffe2ae' });
  },

  /* Froth Bros Unite */
  gulp(fx, { who }) { const [x, y] = who.point('hd'); fx.burst('drop', 4, x + who.face * 8, y - 6, { angle: 270, spread: 60, speed: [0.5, 2], life: [18, 30], r: [1, 2], g: 0.2, color: STOUT[2] }); fx.add('text', who.x - who.face * 44, 188, { text: 'GLUG', r: 14, life: 26, vy: 0.9, color: '#ffe2ae' }); },
  call(fx, { who }) { const [x, y] = who.point('nh'); fx.light(0.35, '#ffe2ae'); fx.add('ring', x, y, { r: 10, r2: 240, life: 28, w: 9, color: '#ffe2ae' }); fx.add('star', x, y, { r: 60, life: 15, color: '#fffaf0', edge: '#ffb83a', n: 2 }); fx.burst('spark', 26, x, y, { spread: 180, speed: [2, 8], life: [22, 44], r: [2, 5], drag: 0.94, color: '#ffe2ae' }); fx.rattle(3); },
  melt(fx, { who }) { fx.add('text', who.x + 46, 170, { text: 'NOOOO!', r: 17, life: 60, vy: 0.2, color: '#ffffff' }); },
  melted(fx, { who }) {
    for (const color of STOUT) fx.burst('drop', 22, who.x, 6, { angle: 90, spread: 58, speed: [3, 9], life: [26, 46], r: [1.4, 3.6], g: 0.42, color });
    for (let i = 0; i < 12; i++) fx.add('puff', who.x + fx.dice.range(-50, 50), 8, { vy: fx.dice.range(0.6, 2.6), drag: 0.94, life: fx.dice.range(24, 42), r: 8, r2: 24, a: 0.7, n: i, color: FOAM });
    fx.add('ring', who.x, 2, { r: 24, r2: 170, life: 26, w: 7, flat: 0.2, color: '#ffe2ae' }); fx.add('text', who.x, 96, { text: 'MELTED!', r: 24, life: 60, vy: 0.4, color: '#ffe2ae' }); fx.rattle(6);
  },
  pickup(fx, { who, kind, x, y }) {
    const color = ITEM_COLORS[kind];
    fx.add('ring', x, y + 18, { r: 10, r2: 62, life: 18, w: 5, color }); fx.add('star', x, y + 18, { r: 40, life: 11, color: '#ffffff', edge: color, n: 2 });
    fx.burst('spark', 18, x, y + 18, { spread: 180, speed: [1, 5], life: [18, 36], r: [2, 5], drag: 0.93, color });
    fx.add('text', who.x, who.y + 212, { text: PICKUPS[kind].effect, r: 14, life: 58, vy: 0.45, color });
  },

  power(fx, { who }) { // light rushing in toward the fighter
    const [cx, cy] = who.heart, [deep, bright] = THEME[who.id].aura;
    for (let i = 0; i < 30; i++) { const a = fx.dice.range(0, 6.28), d = fx.dice.range(80, 150), life = fx.dice.range(9, 15); fx.add('streak', cx + Math.cos(a) * d, cy + Math.sin(a) * d, { vx: -Math.cos(a) * d / life, vy: -Math.sin(a) * d / life, life, r: 1.5, color: i % 2 ? deep : bright }); }
  },
  transform(fx, { who }) {
    const [cx, cy] = who.heart, [deep, bright] = THEME[who.id].aura;
    fx.light(0.6, bright); fx.rattle(8);
    fx.add('star', cx, cy, { r: 120, life: 18, color: bright, edge: deep, n: 0 }); fx.add('ring', cx, cy, { r: 20, r2: 190, life: 24, w: 12, color: bright }); fx.add('ring', who.x, 2, { r: 20, r2: 170, life: 26, w: 8, flat: 0.2, color: deep });
    fx.burst('spark', 40, cx, cy, { spread: 180, speed: [2, 9], life: [24, 50], r: [2, 6], drag: 0.94, color: bright });
  },
  powerdown(fx, { who }) { for (let i = 0; i < 7; i++) fx.add('puff', who.x + fx.dice.range(-26, 26), 60 + fx.dice.range(0, 100), { vy: 0.8, life: 30, r: 9, r2: 24, a: 0.4, n: i, color: [220, 214, 214] }); },
  ko(fx) { fx.light(1); fx.rattle(13); },
};

/** Stout splashing off whoever stands under it. */
export function splatter(fx, f, melt) {
  const { dice } = fx, y = Math.max(8, 176 * (1 - melt));
  for (let i = 0; i < 3; i++) fx.add('drop', f.x + dice.range(-10, 10), y, { vx: dice.range(-4.5, 4.5), vy: dice.range(1, 5), g: 0.36, life: dice.range(18, 34), r: dice.range(1.2, 3), color: dice.pick(STOUT) });
  if (dice.chance(0.5)) fx.add('puff', f.x + dice.range(-40, 40) * (0.4 + melt), dice.range(2, 14), { vy: dice.range(0.2, 0.9), life: dice.range(20, 34), r: 4, r2: 13, a: 0.75, n: dice.int(0, 3), color: FOAM });
}

/** Small steady effects: sparks around Race Mode, sparkles in God Mode, spray around Heavy Line. */
export function smoulder(fx, f) {
  const [x, y] = f.heart, { dice } = fx;
  if (f.id === 'max') {
    if (dice.chance(0.5)) fx.add('spark', x + dice.range(-38, 38), dice.range(10, 150) + f.y, { vy: dice.range(1, 2.6), vx: dice.range(-0.4, 0.4), life: dice.range(18, 36), r: dice.range(1.6, 3.6), n: dice.int(0, 9), color: dice.pick(['#d6f53a', '#fff6b0']) });
    if (dice.chance(0.14)) fx.add('puff', x + dice.range(-22, 22), y + 34, { vy: dice.range(0.8, 1.5), life: 38, r: 7, r2: 21, a: 0.3, n: dice.int(0, 3), color: [240, 246, 214], back: true });
  } else if (f.id === 'brady') {
    if (dice.chance(0.42)) fx.add('spark', x + dice.range(-52, 52), f.y + dice.range(6, 200), { vy: dice.range(0.3, 1.1), life: dice.range(24, 46), r: dice.range(1.6, 4), n: dice.int(0, 9), color: '#ffe59a' });
  } else if (dice.chance(0.55)) {
    const a = dice.range(0, 6.28);
    fx.add('drop', x + Math.cos(a) * 34, f.y + dice.range(20, 170), { vx: Math.sin(a) * 1.2, vy: dice.range(0.6, 2.4), g: 0.08, life: dice.range(16, 30), r: dice.range(0.9, 1.9), color: dice.pick(WATER) });
  }
}
