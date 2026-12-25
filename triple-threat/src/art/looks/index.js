import max from './max.js';
import brady from './brady.js';
import jon from './jon.js';

export const LOOKS = { max, brady, jon };

/** Second-player colours, for mirror matches. Only the clothes change. */
const ALT = {
  max: {
    knit: { base: '#5c6f8c', ink: '#141b28', shade: '#35445c', light: '#93a8c8' }, rib: { base: '#4f617c', ink: '#141b28', shade: '#2d3b50', light: '#8296b5' },
    shorts: { base: '#8a2430', ink: '#22060a', shade: '#520f18', light: '#d05a62' }, shoe: { base: '#2f7fd6', ink: '#081a30', shade: '#174a86', light: '#8cc4ff' },
  },
  brady: {
    knit: { base: '#9b3f45', ink: '#260a0e', shade: '#5e2027', light: '#d67d7c' }, rib: { base: '#873339', ink: '#260a0e', shade: '#4f181e', light: '#c06a6b' },
    jean: { base: '#4a4a52', ink: '#0d0d11', shade: '#29292f', light: '#83838f' }, robe: { base: '#ffe9ef', ink: '#6b3048', shade: '#e0a6bb', light: '#ffffff' }, sash: { base: '#c43f57', ink: '#480f1e', shade: '#89233a', light: '#f28ba0' },
  },
  jon: {
    knit: { base: '#5f8f95', ink: '#112427', shade: '#35595e', light: '#9ccbd0' }, rib: { base: '#527f85', ink: '#112427', shade: '#2d4e53', light: '#8abac0' },
    wader: { base: '#7d5a36', ink: '#1e1207', shade: '#4d351b', light: '#bd9464' }, boot: { base: '#4a3f38', ink: '#0d0907', shade: '#28211c', light: '#8b7a6e' },
  },
};

const cache = new Map();

/** A fighter's look: base clothes or power-up form, in first- or second-player colours. */
export function loadLook(id, power = false, alt = false) {
  const key = `${id}${power ? '+' : ''}${alt ? '/2' : ''}`;
  if (!cache.has(key)) {
    const base = LOOKS[id];
    if (!base) throw new Error(`Unknown fighter "${id}"`);
    const look = power ? base.power : base;
    cache.set(key, { ...look, key, mats: alt ? { ...look.mats, ...ALT[id] } : look.mats });
  }
  return cache.get(key);
}
