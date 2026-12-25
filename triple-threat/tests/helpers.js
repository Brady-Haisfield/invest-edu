/** Shared by the tests: set up a fight, press buttons, collect what happened. */
import { noInput } from '../src/game/controls.js';
import { Match } from '../src/game/match.js';

export const press = (...buttons) => ({ ...noInput(), ...Object.fromEntries(buttons.map(b => [b, true])) });

/** A match past the opening ceremony, with the fighters `gap` apart in the middle of the stage. */
export function ready({ gap = 100, ids = ['max', 'brady'], ...options } = {}) {
  const m = new Match({ ids, seed: 3, pickups: false, ...options });
  while (m.phase !== 'fight') m.step([noInput(), noInput()]);
  const [a, b] = m.fighters;
  a.relax(); b.relax();
  a.x = 560 - gap / 2; b.x = 560 + gap / 2;
  return m;
}

/** "special+right:3 -:20" = hold special and right for 3 ticks, then nothing for 20. */
function* script(text) {
  for (const word of text.split(' ').filter(Boolean)) {
    const [buttons, ticks] = word.split(':');
    for (let i = 0; i < +ticks; i++) yield buttons === '-' ? noInput() : press(...buttons.split('+'));
  }
}

/** Play both scripts, then keep going for `after` ticks (the right side holds its last buttons). @returns all events */
export function play(m, left, right = '', after = 0) {
  const events = [], a = script(left), b = script(right);
  let held = noInput(), more = after;
  for (;;) {
    const x = a.next(), y = b.next();
    if (!y.done) held = y.value;
    if (x.done && y.done && more-- <= 0) return events;
    events.push(...m.step([x.value ?? noInput(), held]));
  }
}

export const count = (events, type, test = () => true) => events.filter(e => e.type === type && test(e)).length;
