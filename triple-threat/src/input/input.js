/** Collects keyboard, game controllers and the touch pad into one set of buttons for each player. */
import { BUTTONS, noInput } from '../game/controls.js';
import { KEYS, MENU_KEYS, PAD } from './keys.js';

const STICK = 0.45;                 // how far a controller stick must lean
const WAIT = 22, EVERY = 6;         // ticks before a held direction repeats in menus, and between repeats
const NAV = ['up', 'down', 'left', 'right', 'ok', 'back'];
const used = new Set([KEYS.solo, ...KEYS.duel, ...Object.values(MENU_KEYS)].flatMap(map => Object.values(map).flat()));

export class Input {
  /** @param {Window} target  @param {{held:object}|null} touch the on-screen pad */
  constructor(target, touch = null) {
    Object.assign(this, { touch, down: new Set(), tapped: new Set(), pads: [], age: {}, nav: [this.#still(), this.#still()], pause: false, typed: false, onUse: () => {} });
    target.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (used.has(e.code)) e.preventDefault(); // no scrolling with the arrow keys
      if (e.repeat) return;
      this.down.add(e.code); this.tapped.add(e.code); this.typed = true;
      this.onUse('keys');
    });
    target.addEventListener('keyup', e => this.down.delete(e.code));
    target.addEventListener('blur', () => this.down.clear());
  }

  #still() { return Object.fromEntries(NAV.map(n => [n, false])); }
  #key(codes) { return !!codes && codes.some(c => this.down.has(c) || this.tapped.has(c)); }

  /** Call at the start of every tick. */
  poll() {
    this.pads = [...(globalThis.navigator?.getGamepads?.() ?? [])].filter(p => p?.connected && p.buttons.length > 9).map(pad => {
      const on = name => !!PAD[name]?.some(i => pad.buttons[i]?.pressed), out = noInput(), [x = 0, y = 0] = pad.axes;
      for (const b of BUTTONS) out[b] = on(b);
      out.left ||= x < -STICK; out.right ||= x > STICK; out.up ||= y < -STICK; out.down ||= y > STICK;
      return { out, start: !!pad.buttons[9]?.pressed };
    });
    for (const side of [0, 1]) {
      const own = MENU_KEYS[side], pad = this.pads[side]?.out, now = this.#still();
      for (const n of NAV) now[n] = this.#key(own[n]) || (side === 0 && this.#key(MENU_KEYS.both[n]));
      if (pad) { for (const d of ['up', 'down', 'left', 'right']) now[d] ||= pad[d]; now.ok ||= pad.hit || this.pads[side].start; now.back ||= pad.special; }
      for (const n of NAV) {
        const id = `${side}${n}`, held = now[n] ? (this.age[id] ?? 0) + 1 : 0;
        this.age[id] = held;
        const repeats = n !== 'ok' && n !== 'back' && held > WAIT && (held - WAIT) % EVERY === 0;
        this.nav[side][n] = held === 1 || repeats;
      }
    }
    const pause = this.#key(['Escape']) || this.pads.some(p => p.start) || !!this.touch?.pause;
    this.pause = pause && !this.wasPause;
    this.wasPause = pause;
    this.any = [0, 1].some(s => NAV.some(n => this.nav[s][n])) || this.typed;
    this.typed = false;
  }

  /** Call at the end of every tick: quick taps have been seen by then. */
  done() { this.tapped.clear(); if (this.touch) this.touch.pause = false; }

  /** Menu buttons pressed this tick by either player. */
  get menu() { return Object.fromEntries(NAV.map(n => [n, this.nav[0][n] || this.nav[1][n]])); }

  /**
   * Fighting buttons held by a player.
   * @param {0|1} side
   * @param {boolean} alone  only one person is playing: the easy keys, and any controller
   */
  held(side, alone = false) {
    const out = noInput(), keys = alone ? KEYS.solo : KEYS.duel[side], sides = alone ? [0, 1] : [side];
    for (const b of BUTTONS) {
      out[b] = this.#key(keys[b]) || sides.some(s => this.pads[s]?.out[b]);
      if (side === 0 && this.touch?.held[b]) out[b] = true;
    }
    return out;
  }
}
