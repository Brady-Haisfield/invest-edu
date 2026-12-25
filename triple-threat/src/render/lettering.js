/** Big arcade lettering, and small plain labels. */
export const HEAVY = 'Anton', LIGHT = 'Barlow Condensed';

/**
 * @param {object} o
 * @param {number} o.size        letter height in units
 * @param {string|string[]} o.fill  one colour, or a run of colours from top to bottom
 * @param {string} [o.edge]      outline colour
 * @param {number} [o.width]     outline thickness
 * @param {'left'|'center'|'right'} [o.align]
 * @param {number} [o.lean]      slant to the right, 0 = upright
 * @param {number} [o.grow]      scale around the anchor point
 * @param {number} [o.space]     extra room between letters
 */
export function lettering(ctx, text, x, y, { size, fill = '#fff', edge, width = size * 0.16, align = 'left', lean = 0, grow = 1, space = 0, alpha = 1, font = HEAVY, weight = 400, glowing }) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.transform(grow, 0, -lean * grow, grow, 0, 0);
  ctx.font = `${weight} ${size}px "${font}", Impact, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${space}px`;
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  if (glowing) { ctx.shadowColor = glowing; ctx.shadowBlur = size * 0.6; }
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = width; ctx.strokeText(text, 0, 0); ctx.shadowBlur = 0; }
  if (Array.isArray(fill)) {
    const run = ctx.createLinearGradient(0, -size * 0.48, 0, size * 0.48);
    fill.forEach((c, i) => run.addColorStop(i / (fill.length - 1), c));
    fill = run;
  }
  ctx.fillStyle = fill;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/** Small text in the lighter face. */
export const label = (ctx, text, x, y, o) => lettering(ctx, text, x, y, { font: LIGHT, weight: 600, ...o });

/** Width of a piece of text in units. */
export function widthOf(ctx, text, size, font = HEAVY, weight = 400, space = 0) {
  ctx.save();
  ctx.font = `${weight} ${size}px "${font}", Impact, sans-serif`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${space}px`;
  const { width } = ctx.measureText(text);
  ctx.restore();
  return width;
}

/** Split text into lines no wider than `room`. */
export function wrap(ctx, text, room, size, font = LIGHT, weight = 600) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines[lines.length - 1] && widthOf(ctx, longer, size, font, weight) > room) lines.push(word); else lines[lines.length - 1] = longer;
  }
  return lines;
}
