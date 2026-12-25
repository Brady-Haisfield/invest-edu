/** Small pictures made once and reused: glows, puffs and stars. */
import { Dice } from '../game/rules.js';

const made = new Map();
function once(key, size, paint) {
  if (!made.has(key)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    paint(canvas.getContext('2d'), size);
    made.set(key, canvas);
  }
  return made.get(key);
}

export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

/** A ball of light that fades out evenly in every direction. */
export const glow = color => once(`glow${color}`, 64, (ctx, s) => {
  const [r, g, b] = rgb(color), fade = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  for (let i = 0; i <= 10; i++) { const d = i / 10; fade.addColorStop(d, `rgba(${r}, ${g}, ${b}, ${((1 - d) ** 2 * (1 + 0.6 * d)).toFixed(3)})`); }
  ctx.fillStyle = fade; ctx.fillRect(0, 0, s, s);
});

/** Lumpy puff of dust or cloud in a colour; `n` picks one of a few shapes. */
export const puff = (n, [r, g, b] = [255, 255, 255]) => once(`puff${n % 4}/${r},${g},${b}`, 128, (ctx, s) => {
  const dice = new Dice(77 + (n % 4) * 13);
  for (let i = 0; i < 46; i++) {
    const a = dice.next() * 6.283, d = Math.sqrt(dice.next()) * s * 0.27, x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d * 0.85, size = s * dice.range(0.09, 0.2);
    const light = 0.78 + 0.34 * (1 - (y / s)), c = [r, g, b].map(v => Math.min(255, Math.round(v * light))), fade = ctx.createRadialGradient(x - size * 0.2, y - size * 0.25, 0, x, y, size);
    fade.addColorStop(0, `rgba(${c}, .2)`); fade.addColorStop(0.6, `rgba(${c}, .1)`); fade.addColorStop(1, `rgba(${c}, 0)`);
    ctx.fillStyle = fade; ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }
});
/** Long faint streak of cloud. */
export const soft = n => puff(n, [255, 250, 244]);

/** The flash where a blow lands: a ball of light with ragged spikes. */
export const star = (n, inner, outer) => once(`star${n % 5}${inner}${outer}`, 256, (ctx, s) => {
  const dice = new Dice(400 + (n % 5) * 7), c = s / 2, spikes = 15;
  ctx.translate(c, c);
  for (const [scale, tone, alpha] of [[1, outer, 0.85], [0.72, inner, 0.95], [0.42, '#ffffff', 1]]) {
    const [r, g, b] = rgb(tone), fade = ctx.createRadialGradient(0, 0, 0, 0, 0, c * scale);
    fade.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha})`); fade.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${alpha * 0.8})`); fade.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
    ctx.fillStyle = fade; ctx.beginPath();
    for (let i = 0; i < spikes; i++) {
      const a = (i + dice.range(-0.25, 0.25)) / spikes * 6.283, long = c * scale * dice.range(0.55, 1), short = c * scale * dice.range(0.16, 0.24), half = 3.1416 / spikes;
      ctx.lineTo(Math.cos(a) * long, Math.sin(a) * long); ctx.lineTo(Math.cos(a + half) * short, Math.sin(a + half) * short);
    }
    ctx.fill();
  }
});

/** Darkened corners, to pull the eye toward the fight. */
export const vignette = () => once('vignette', 256, (ctx, s) => {
  const fade = ctx.createRadialGradient(s / 2, s * 0.52, s * 0.34, s / 2, s * 0.5, s * 0.74);
  fade.addColorStop(0, 'rgba(8, 3, 14, 0)'); fade.addColorStop(1, 'rgba(8, 3, 14, .58)');
  ctx.fillStyle = fade; ctx.fillRect(0, 0, s, s);
});
