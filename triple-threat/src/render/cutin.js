/** The super announcement: the world stops, a band sweeps across, and the fighter fills the screen. */
import { lettering } from './lettering.js';
import { INK, THEME } from './theme.js';

const ease = k => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3;
const stripe = i => { const s = Math.sin(i * 91.7) * 9371.3; return s - Math.floor(s); };

/** @param {{who:object, t:number, length:number}} cut  @param {ImageBitmap} portrait  @param {boolean} gentle  no bright flash */
export function drawCutIn(ctx, { who, t, length }, portrait, gentle = false) {
  const { main, light, dark } = THEME[who.id], into = ease(t / 9), out = ease((t - length + 7) / 7), dir = who.side ? -1 : 1;
  const tall = 82 * into * (1 - out);
  ctx.save();
  ctx.globalAlpha = 0.72 * into * (1 - out); ctx.fillStyle = '#05020a'; ctx.fillRect(0, 0, 640, 360);
  ctx.globalAlpha = 1;
  if (tall > 0.5) {
    const slope = 26 * dir, band = grow => { ctx.beginPath(); ctx.moveTo(-10, 180 - tall - grow + slope); ctx.lineTo(650, 180 - tall - grow - slope); ctx.lineTo(650, 180 + tall + grow - slope); ctx.lineTo(-10, 180 + tall + grow + slope); ctx.closePath(); };
    ctx.fillStyle = light; band(4); ctx.fill(); ctx.fillStyle = INK; band(1.6); ctx.fill();
    ctx.save(); band(0); ctx.clip();
    const paint = ctx.createLinearGradient(0, 0, 640, 0); for (const [at, c] of dir > 0 ? [[0, dark], [0.55, main], [1, light]] : [[0, light], [0.45, main], [1, dark]]) paint.addColorStop(at, c);
    ctx.fillStyle = paint; ctx.fillRect(0, 0, 640, 360);
    for (let i = 0; i < 44; i++) { // speed lines
      const y = 84 + stripe(i) * 192, long = 90 + stripe(i + 50) * 240, x = ((stripe(i + 90) * 1100 + t * (34 + stripe(i + 20) * 40)) % 1100) - 260;
      ctx.globalAlpha = 0.13 + stripe(i + 7) * 0.3; ctx.fillStyle = i % 3 ? '#ffffff' : INK; ctx.fillRect(dir > 0 ? 640 - x - long : x, y - slope * 0.4, long, 0.7 + stripe(i + 33) * 2.4);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (portrait) { // the head breaks out over the top edge
      const h = 232, w = h * portrait.width / portrait.height, slide = (1 - into) * 260 - t * 0.5, x = 172 - slide;
      ctx.save(); ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(650, 0); ctx.lineTo(650, 180 + tall - slope); ctx.lineTo(-10, 180 + tall + slope); ctx.closePath(); ctx.clip();
      if (dir < 0) { ctx.translate(640, 0); ctx.scale(-1, 1); }
      ctx.globalAlpha = Math.min(1, into * 1.6) * (1 - out); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(portrait, x - w / 2, 180 - h * 0.41, w, h); ctx.restore();
    }
    const words = who.stats.super.name.split(' '), half = words.length > 3 ? 2 : Math.ceil(words.length / 2), lines = words.length > 1 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : words;
    lines.forEach((line, i) => lettering(ctx, line, 320 + dir * 128 + (1 - ease((t - 4 - i * 3) / 8)) * 420 * dir, 180 + (i - (lines.length - 1) / 2) * 56, { size: 56, fill: ['#ffffff', light], edge: INK, width: 9, align: 'center', lean: 0.18 }));
  }
  if (t < 5) { ctx.globalAlpha = (1 - t / 5) * (gentle ? 0.15 : 0.8); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 640, 360); }
  ctx.restore();
}

/** Froth Bros Unite: two friends, one band of stout with a head of foam. @param {ImageBitmap[]} portraits  who drinks, who flies in */
export function drawFrothCutIn(ctx, { t, length }, portraits, gentle = false) {
  const into = ease(t / 9), out = ease((t - length + 7) / 7), tall = 88 * into * (1 - out), top = 180 - tall, end = 180 + tall;
  ctx.save();
  ctx.globalAlpha = 0.76 * into * (1 - out); ctx.fillStyle = '#05020a'; ctx.fillRect(0, 0, 640, 360);
  ctx.globalAlpha = 1;
  if (tall > 0.5) {
    ctx.fillStyle = '#d9aa4c'; ctx.fillRect(-10, top - 4, 660, tall * 2 + 8);
    const stout = ctx.createLinearGradient(0, top, 0, end); stout.addColorStop(0, '#6b2a12'); stout.addColorStop(0.3, '#2c1109'); stout.addColorStop(1, '#0e0504');
    ctx.fillStyle = stout; ctx.fillRect(-10, top, 660, tall * 2);
    ctx.save(); ctx.beginPath(); ctx.rect(-10, top, 660, tall * 2); ctx.clip();
    for (let i = 0; i < 60; i++) { // bubbles on their way up
      const x = stripe(i) * 660 - 10, up = (stripe(i + 40) + t * (0.008 + stripe(i + 9) * 0.014)) % 1, r = 1 + stripe(i + 70) * 3.4;
      ctx.globalAlpha = 0.18 + stripe(i + 5) * 0.35; ctx.fillStyle = '#e8c890'; ctx.beginPath(); ctx.arc(x + Math.sin(t * 0.1 + i) * 3, end - up * tall * 2, r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.restore();
    for (let i = 0; i < 40; i++) { ctx.fillStyle = i % 3 ? '#f3e3c0' : '#fffaf0'; ctx.beginPath(); ctx.arc(i * 17 - 8, top + 2 + Math.sin(i * 2.1 + t * 0.09) * 3, (11 + stripe(i) * 8) * into * (1 - out), 0, 7); ctx.fill(); }
    portraits.forEach((portrait, i) => {
      if (!portrait) return;
      const h = 236, w = h * portrait.width / portrait.height, late = ease((t - i * 9) / 10);
      ctx.save(); ctx.beginPath(); ctx.rect(-10, 0, 660, end); ctx.clip();
      if (i) { ctx.translate(640, 0); ctx.scale(-1, 1); }
      ctx.globalAlpha = Math.min(1, late * 1.6) * (1 - out); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(portrait, 104 - (1 - late) * 240 + t * 0.12 - w / 2, 180 - h * 0.41, w, h); ctx.restore();
    });
    ['FROTH BROS', 'UNITE!'].forEach((line, i) => {
      const k = ease((t - 12 - i * 16) / 8);
      if (k > 0) lettering(ctx, line, 320, 162 + i * 60, { size: i ? 68 : 50, fill: ['#fffdf4', '#f3e3c0', '#d9aa4c'], edge: INK, width: 11, align: 'center', lean: 0.16, alpha: k * (1 - out), grow: 1 + (1 - k) * 1.4 });
    });
  }
  if (t < 5) { ctx.globalAlpha = (1 - t / 5) * (gentle ? 0.15 : 0.8); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 640, 360); }
  ctx.restore();
}
