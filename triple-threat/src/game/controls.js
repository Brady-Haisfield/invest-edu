/** Turns raw buttons into fighting-game input: presses are remembered for a moment, taps become dashes. */

/**
 * People have four buttons besides the directions: block, hit, special and big.
 * `hit` picks the right punch, kick or throw by itself, and `big` is the super
 * move or the power-up, whichever the bar allows. The computer player presses
 * the finer ones behind them: punch, kick, power and super.
 */
export const BUTTONS = ['left', 'right', 'up', 'down', 'block', 'hit', 'special', 'big', 'punch', 'kick', 'power', 'super'];
const ACTIONS = ['block', 'hit', 'special', 'big', 'punch', 'kick', 'power', 'super'];
const REMEMBER = 8;    // ticks a press stays valid
const LATE = 4;        // ticks a direction may arrive after the button it belongs to
const DOUBLE_TAP = 13; // ticks between two taps for a dash

export const noInput = () => Object.fromEntries(BUTTONS.map(b => [b, false]));

export class Controls {
  constructor() { this.clear(); }

  clear() {
    this.now = noInput();
    this.fresh = Object.fromEntries(ACTIONS.map(a => [a, 0]));
    this.aim = Object.fromEntries(ACTIONS.map(a => [a, { dir: 0, up: false, down: false }])); // direction held with each press
    this.tap = { dir: 0, age: 99 };
    this.dash = { dir: 0, age: 99 };
  }

  /**
   * @param {Record<string, boolean>} raw  buttons held this tick
   * @param {boolean} frozen  the action is paused by an impact; keep presses fresh
   */
  feed(raw, frozen = false) {
    const was = this.now, now = noInput();
    for (const b of BUTTONS) now[b] = !!raw[b];
    if (now.left && now.right) now.left = now.right = false;
    if (now.up && now.down) now.up = now.down = false;
    this.now = now;

    for (const a of ACTIONS) {
      const held = { dir: this.dir, up: now.up, down: now.down };
      if (now[a] && !was[a]) { this.fresh[a] = REMEMBER; this.aim[a] = held; continue; }
      if (!this.fresh[a]) continue;
      const { dir, up, down } = this.aim[a];
      if (!dir && !up && !down && this.fresh[a] > REMEMBER - LATE) this.aim[a] = held;
      if (!frozen) this.fresh[a]--;
    }

    this.tap.age++; this.dash.age++;
    for (const [b, dir] of [['left', -1], ['right', 1]]) {
      if (!now[b] || was[b]) continue;
      if (this.tap.dir === dir && this.tap.age <= DOUBLE_TAP) { this.dash = { dir, age: 0 }; this.tap = { dir: 0, age: 99 }; } else this.tap = { dir, age: 0 };
    }
  }

  /** -1 left, 1 right, 0 neither. */
  get dir() { return (this.now.right ? 1 : 0) - (this.now.left ? 1 : 0); }

  has(action) { return this.fresh[action] > 0; }
  take(action) { const ok = this.has(action); this.fresh[action] = 0; return ok; }

  /** Both buttons pressed within a few ticks of each other. */
  both(a, b) { return this.fresh[a] > 0 && this.fresh[b] > 0 && Math.abs(this.fresh[a] - this.fresh[b]) <= 4; }

  takeDash() { if (this.dash.age > 6) return 0; const { dir } = this.dash; this.dash = { dir: 0, age: 99 }; return dir; }
}
