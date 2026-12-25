/** Settings that are remembered between visits, where the browser allows it. */
const KEY = 'triple-threat';
const DEFAULTS = { music: 6, sounds: 8, shake: true, flashes: true, items: true, seconds: 60, level: 'normal' };

export class Options {
  constructor() {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* storage may be switched off */ }
    for (const [name, value] of Object.entries(DEFAULTS)) this[name] = typeof saved[name] === typeof value ? saved[name] : value;
  }

  set(name, value) {
    this[name] = value;
    try { localStorage.setItem(KEY, JSON.stringify(this)); } catch { /* fine, they just last until the page is closed */ }
  }
}
