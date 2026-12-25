/** Pieces shared by the menus: moving backdrops, portraits, keycaps, headings. */
import { HEAVY, label, lettering, widthOf } from '../render/lettering.js';
import { INK, THEME } from '../render/theme.js';

const noise = i => { const s = Math.sin(i * 78.233 + 1.7) * 43758.5453; return s - Math.floor(s); };
export const ease = k => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3;
export const mix = (a, b, k) => a + (b - a) * k;

/** Dark backdrop with slanted light streaks drifting across. */
export function backdrop(ctx, t, left = '#5a1408', right = '#0a3550') {
  const base = ctx.createLinearGradient(0, 0, 640, 360);
  base.addColorStop(0, left); base.addColorStop(0.5, '#120a16'); base.addColorStop(1, right);
  ctx.fillStyle = base; ctx.fillRect(0, 0, 640, 360);
  streaks(ctx, t, 26);
}

export function streaks(ctx, t, count, alpha = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.transform(1, 0, -0.42, 1, 76, 0);
  for (let i = 0; i < count; i++) {
    const w = 3 + noise(i) * 34, x = ((noise(i + 40) * 900 + t * (0.25 + noise(i + 80) * 0.9)) % 900) - 150;
    ctx.globalAlpha = (0.02 + noise(i + 120) * 0.05) * alpha; ctx.fillStyle = i % 3 ? '#ffffff' : '#ffb45a'; ctx.fillRect(x, 0, w, 360);
  }
  ctx.restore();
}

/**
 * A big portrait, placed by the middle of the head.
 * @param {{img:ImageBitmap, px:number, hx:number, hy:number}} art
 */
export function bust(ctx, art, x, y, scale, { flip = 1, alpha = 1, shade = 0 } = {}) {
  const k = scale / art.px;
  ctx.save();
  ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(flip * k, k); ctx.imageSmoothingQuality = 'high';
  if (shade) ctx.filter = `brightness(${1 - shade})`;
  ctx.drawImage(art.img, -art.hx, -art.hy);
  ctx.restore();
}

/** Slanted panel with a light edge. */
export function panel(ctx, x, y, w, h, { fill = 'rgba(14, 6, 14, .78)', edge = 'rgba(255, 243, 214, .5)', lean = 0.2, line = 1.4 } = {}) {
  const s = h * lean;
  ctx.beginPath(); ctx.moveTo(x + s, y); ctx.lineTo(x + w + s, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = line; ctx.stroke(); }
}

export function heading(ctx, text, x, y, { size = 30, align = 'left', fill = ['#fffbe6', '#ffc93a', '#ff7a1e'], ...rest } = {}) {
  lettering(ctx, text, x, y, { size, fill, edge: INK, width: size * 0.2, align, lean: 0.14, ...rest });
}

/** A key as it looks on a keyboard. Returns its width. */
export function keycap(ctx, text, x, y, { h = 17, tone = '#fff6e0', align = 'left' } = {}) {
  const size = h * (text.length > 2 ? 0.5 : 0.62), w = Math.max(h, widthOf(ctx, text, size, HEAVY) + h * 0.6), left = align === 'center' ? x - w / 2 : x;
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, .55)'; ctx.beginPath(); ctx.roundRect(left - 0.6, y - h / 2 + 1.4, w + 1.2, h + 1.4, h * 0.22); ctx.fill();
  ctx.fillStyle = '#9b8f86'; ctx.beginPath(); ctx.roundRect(left, y - h / 2, w, h + 1.6, h * 0.2); ctx.fill();
  ctx.fillStyle = tone; ctx.beginPath(); ctx.roundRect(left, y - h / 2, w, h - 0.6, h * 0.2); ctx.fill();
  ctx.restore();
  lettering(ctx, text, left + w / 2, y + 0.2, { size, fill: INK, align: 'center' });
  return w;
}

/** Small line of help at the bottom of a menu. */
export function hint(ctx, text, x = 320, y = 349, align = 'center') { label(ctx, text, x, y, { size: 10.5, fill: 'rgba(255, 246, 224, .75)', align, space: 0.7 }); }

/** Panel in a fighter's colours, tinted from dark to bright. */
export function themed(ctx, id, x0, x1, blue = false) {
  const { main, dark, light } = blue ? { main: '#3d6bff', dark: '#0a1440', light: '#a9c1ff' } : THEME[id], fill = ctx.createLinearGradient(x0, 0, x1, 360);
  fill.addColorStop(0, light); fill.addColorStop(0.35, main); fill.addColorStop(1, dark);
  return fill;
}
