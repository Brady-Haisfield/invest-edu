/** Settings that are remembered between visits, where the browser allows it. */
import { LEVELS } from './game/ai.js';

const KEY = 'triple-threat';
const DEFAULTS = { music: 6, sounds: 8, shake: true, flashes: true, items: true, seconds: 60, level: 'normal' };
export const ROUND_TIMES = [30, 60, 99];

const loudness = v => Number.isInteger(v) && v >= 0 && v <= 10;
const CHECKS = { music: loudness, sounds: loudness, seconds: v => ROUND_TIMES.includes(v), level: v => Object.hasOwn(LEVELS, v) };

export class Options {
  constructor() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* storage may be switched off */ }
    for (const [name, value] of Object.entries(DEFAULTS)) {
      const kept = saved[name], fine = typeof kept === typeof value && (CHECKS[name]?.(kept) ?? true);
      this[name] = fine ? kept : value;
    }
  }

  set(name, value) {
    this[name] = value;
    try { localStorage.setItem(KEY, JSON.stringify(this)); } catch { /* fine, they just last until the page is closed */ }
  }
}
