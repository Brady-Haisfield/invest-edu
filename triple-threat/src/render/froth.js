/** Froth Bros Unite on the canvas: stout running down someone, someone running down the floor, and what stays of them. */
import { glow } from './textures.js';

const SCALE = 2, HALF = 170, HIGH = 262, LOW = 12; // the small canvas a drawing is soaked on, in world units
const STRIP = 3;
const STOUT = '#1c0c07', RUBY = '#5a2110', CREAM = '#f3e3c0';
const ease = k => k * k * (3 - 2 * k), clamp = k => Math.max(0, Math.min(1, k));
let bath;

/** The drawing with stout running down it. `wet`: how far it has come, from 0 (the head) to 1 (the feet). */
function soaked(p, wet, t) {
  bath ??= Object.assign(document.createElement('canvas'), { width: HALF * 2 * SCALE, height: (HIGH + LOW) * SCALE });
  const ctx = bath.getContext('2d'), top = p.y, end = top + p.h * wet * 1.08;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, bath.width, bath.height);
  ctx.setTransform(SCALE, 0, 0, SCALE, HALF * SCALE, HIGH * SCALE);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(p.img, p.x, p.y, p.w, p.h);
  if (wet <= 0) return bath;
  const runs = (down, color, alpha) => { // an edge of long and short drips
    ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-HALF, top - 4); ctx.lineTo(-HALF, down);
    for (let x = -HALF; x <= HALF; x += 5) ctx.lineTo(x, down + (Math.sin(x * 0.31) + Math.sin(x * 0.83 + 2)) * 8 * wet + Math.sin(x * 1.7 + t * 0.05) * 2);
    ctx.lineTo(HALF, top - 4); ctx.fill();
  };
  // He disappears under thick foam, never under a tint: opaque cream, bubbles all over it, and thin streams of stout between them.
  runs(end + 3, '#b99a63', 0.9); runs(end, CREAM, 0.97);
  ctx.save(); ctx.beginPath(); ctx.rect(-HALF, top - 6, HALF * 2, end - top + 4); ctx.clip();
  const round = ctx.createLinearGradient(p.x, 0, p.x + p.w, 0); // lit from the left, like everything else
  round.addColorStop(0.25, 'rgba(160, 118, 62, 0)'); round.addColorStop(0.9, 'rgba(160, 118, 62, .5)');
  ctx.globalAlpha = 1; ctx.fillStyle = round; ctx.fillRect(p.x, top, p.w, p.h);
  for (let i = 0; i < 210; i++) {
    const x = p.x + p.w * ((i * 0.7549) % 1), y = top + p.h * ((i * 0.5698 + t * 0.0016) % 1), r = 1.6 + (i * 7) % 6 * 0.9;
    ctx.fillStyle = 'rgba(172, 134, 78, .7)'; ctx.beginPath(); ctx.arc(x + 0.5, y + 0.9, r, 0, 7); ctx.fill();
    ctx.fillStyle = i % 3 ? '#f8ecd2' : '#fffaf0'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = RUBY; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const x = p.x + p.w * (0.26 + i * 0.12), down = top + (end - top) * (0.3 + (i * 3) % 5 * 0.16);
    ctx.lineWidth = 1 + i % 2 * 0.7; ctx.beginPath(); for (let y = top; y <= down; y += 6) ctx.lineTo(x + Math.sin(y * 0.08 + i * 2 - t * 0.12) * 3.5, y); ctx.stroke();
  }
  ctx.restore();
  return bath;
}

/** Draw someone who is being poured over. The origin is the ground under them. */
export function drawMelting(ctx, p, { wet, melt, face, t }) {
  const img = soaked(p, wet, t), tall = -p.y, left = 1 - ease(melt) * 0.97, soft = Math.min(1, melt * 3);
  ctx.save();
  ctx.globalAlpha *= clamp((1 - melt) * 9); ctx.scale(face, 1);
  for (let y = 0; y < tall; y += STRIP) { // from the feet up; the lower, the wider it spreads
    const u = y / tall, wide = 1 + ease(melt) * (0.2 + 1.5 * (1 - u) ** 2), sway = Math.sin(u * 7 + t * 0.17) * 6 * soft * u * left, high = Math.min(STRIP, tall - y);
    ctx.drawImage(img, 0, (HIGH - y - high) * SCALE, img.width, high * SCALE, -HALF * wide + sway, -(y + high) * left - 0.4, HALF * 2 * wide, high * left + 0.8);
  }
  if (p.y + p.h > 0) ctx.drawImage(img, 0, HIGH * SCALE, img.width, LOW * SCALE, -HALF, 0, HALF * 2, LOW * left);
  ctx.restore();
}

/** What is left on the floor: dark in the middle, foam around the edge, bubbles that come and go. */
export function drawPuddle(ctx, x, size, t) {
  if (size <= 0.02) return;
  const r = 26 + 74 * ease(size), flat = 0.17, edge = a => 1 + Math.sin(a * 3 + 1) * 0.07 + Math.sin(a * 5) * 0.05;
  const blob = grow => { ctx.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; ctx.lineTo(Math.cos(a) * r * edge(a) * grow, Math.sin(a) * r * edge(a) * flat * grow); } ctx.closePath(); };
  ctx.save();
  ctx.translate(x, 3); ctx.globalAlpha = Math.min(1, size * 4);
  ctx.fillStyle = 'rgba(8, 3, 6, .4)'; ctx.save(); ctx.translate(0, 2); blob(1.05); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#c9ae7c'; blob(1.02); ctx.fill(); ctx.fillStyle = CREAM; ctx.save(); ctx.translate(0, -1.2); blob(1); ctx.fill(); ctx.restore();
  const dark = ctx.createRadialGradient(-r * 0.2, -3, 4, 0, 0, r); dark.addColorStop(0, '#4a1c0e'); dark.addColorStop(0.6, '#250f08'); dark.addColorStop(1, '#170905');
  ctx.fillStyle = dark; blob(0.86); ctx.fill();
  ctx.fillStyle = 'rgba(255, 236, 200, .28)'; ctx.beginPath(); ctx.ellipse(-r * 0.34, -r * 0.06, r * 0.3, r * 0.022, -0.06, 0, 7); ctx.fill();
  for (let i = 0; i < 26; i++) { // foam
    const a = i * 2.4, out = i % 3 ? 0.93 : 0.4 + (i % 7) * 0.06, b = (1.6 + (i * 7) % 5 * 0.7) * (0.7 + 0.3 * Math.sin(t * 0.07 + i * 1.9));
    ctx.fillStyle = i % 4 ? CREAM : '#fff8e6'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * out, Math.sin(a) * r * out * flat - 1, b, b * 0.6, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}

/** The stout on its way from the can to whoever is below it. */
export function drawStream(ctx, [x0, y0], [x1, y1], { strength, t }) {
  const w = 3 + 7.5 * strength, long = y0 - y1;
  if (long <= 0) return;
  const at = (k, side, wide) => [x0 + (x1 - x0) * Math.sqrt(k) + side * wide * (0.62 + k * 0.6) + Math.sin(k * 9 - t * 0.55) * 1.6 * k, -(y0 - long * k)];
  const body = (wide, color) => {
    ctx.fillStyle = color; ctx.beginPath();
    for (let i = 0; i <= 14; i++) ctx.lineTo(...at(i / 14, -1, wide * (1 + 0.14 * Math.sin(i * 1.7 - t * 0.6))));
    for (let i = 14; i >= 0; i--) ctx.lineTo(...at(i / 14, 1, wide * (1 + 0.14 * Math.sin(i * 1.3 - t * 0.5 + 1))));
    ctx.fill();
  };
  ctx.save();
  body(w, '#d9bf8d'); body(w * 0.82, RUBY); body(w * 0.62, STOUT);
  ctx.strokeStyle = 'rgba(255, 226, 180, .55)'; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; ctx.setLineDash([16, 11]); ctx.lineDashOffset = -t * 9;
  ctx.beginPath(); for (let i = 0; i <= 14; i++) ctx.lineTo(...at(i / 14, -0.3, w)); ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < 11; i++) { // foam where it lands
    const a = i * 2.4, r = 3.4 + ((i * 5 + (t >> 2)) % 4) * 1.5 * strength;
    ctx.fillStyle = i % 3 ? CREAM : '#fffaf0'; ctx.beginPath(); ctx.arc(x1 + Math.cos(a) * w * 1.7, -y1 - Math.abs(Math.sin(a + t * 0.2)) * 5, r, 0, 7); ctx.fill();
  }
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.2; ctx.drawImage(glow('#ffcf7a'), x1 - 44, -y1 - 44, 88, 88);
  ctx.restore();
}

/** Everything about this moment the painters need. */
export function frothNow({ stage, t, melt, friend, to }) {
  const pouring = stage === 'pour' && t >= 10, since = stage === 'pour' ? t - 13 : stage === 'cheers' ? 999 : 0;
  return { melt, wet: clamp(since / 32), puddle: stage === 'cheers' && melt ? 1 : clamp((since - 10) / 90), pouring, strength: clamp((t - 10) / 16), friend, to };
}
