/** Turns raw buttons into fighting-game input: presses are remembered for a moment, taps become dashes. */

export const BUTTONS = ['left', 'right', 'up', 'down', 'punch', 'kick', 'special', 'power', 'super'];
const ACTIONS = ['punch', 'kick', 'special', 'power', 'super'];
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
    this.trail = [];
  }

  /**
   * @param {Record<string, boolean>} raw  buttons held this tick
   * @param {number} face  1 when the fighter faces right, -1 when left
   * @param {boolean} frozen  the action is paused by an impact; keep presses fresh
   */
  feed(raw, face, frozen = false) {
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

    const x = this.dir * face, y = (now.up ? 1 : 0) - (now.down ? 1 : 0);
    this.trail.push(5 + x + y * 3); // phone-pad notation: 2 = down, 6 = forward
    if (this.trail.length > 16) this.trail.shift();
  }

  /** -1 left, 1 right, 0 neither. */
  get dir() { return (this.now.right ? 1 : 0) - (this.now.left ? 1 : 0); }

  has(action) { return this.fresh[action] > 0; }
  take(action) { const ok = this.has(action); this.fresh[action] = 0; return ok; }

  /** Both buttons pressed within a few ticks of each other. */
  both(a, b) { return this.fresh[a] > 0 && this.fresh[b] > 0 && Math.abs(this.fresh[a] - this.fresh[b]) <= 4; }

  takeDash() { if (this.dash.age > 6) return 0; const { dir } = this.dash; this.dash = { dir: 0, age: 99 }; return dir; }

  /** Classic motions, for players who know them: did the stick roll through these directions? */
  motion(steps) {
    let i = 0;
    for (const d of this.trail) if (d === steps[i] && ++i === steps.length) return true;
    return false;
  }
}
