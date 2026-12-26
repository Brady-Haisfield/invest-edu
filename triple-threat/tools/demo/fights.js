/**
 * The fights of the demo video. They run in the real game under the real
 * rules; only the thumbs belong to a script. Each actor is a generator that
 * yields the buttons held during one tick. "in" and "out" mean toward and away
 * from the opponent.
 */
import { noInput } from '../../src/game/controls.js';

/** The words an actor can use, bound to one fighter. */
function hands(m, me) {
  const foe = m.foe(me);
  const hold = text => {
    const out = noInput(), right = foe.x > me.x;
    for (const b of text.split('+')) out[b === 'in' ? (right ? 'right' : 'left') : b === 'out' ? (right ? 'left' : 'right') : b] = true;
    return out;
  };
  const kit = {
    foe,
    gap: () => Math.abs(me.x - foe.x),
    /** Nothing, for `n` ticks. */
    * wait(n) { for (let i = 0; i < n; i++) yield noInput(); },
    * tap(text, n = 3) { for (let i = 0; i < n; i++) yield hold(text); yield noInput(); },
    /** Hold buttons until something is true. */
    * keep(text, test, most = 240) { for (let i = 0; i < most && !test(); i++) yield hold(text); },
    * until(test, most = 400) { for (let i = 0; i < most && !test(); i++) yield noInput(); },
    * free(most = 400) { yield* kit.until(() => me.state === 'free', most); },
    * dash(way = 'in') { yield* kit.tap(way, 2); yield* kit.wait(1); yield* kit.tap(way, 2); },
    /** One press after another, each as soon as the hit before it allows. */
    * string(...presses) {
      for (const p of presses) { yield* kit.tap(p, 2); yield* kit.until(() => me.touched && me.move && !me.frame.hit && m.stop <= 0, 26); }
    },
  };
  return kit;
}

/** Let one item fall where it is wanted instead of somewhere random. */
export function drop(m, kind, x, after = 1) {
  m.usePickups = true; m.nextDrop = after;
  m.dice = { range: () => x - m.middle, pick: list => list.includes(kind) ? kind : list[0], int: () => 1e6, chance: () => kind === 'can' };
}

/**
 * ids, stage   who and where
 * start        how things stand when we look in; leave it out to begin with the round
 * skip         ticks that pass before we look in
 * left, right  what the two players do
 * end          is it over? (called every tick)
 */
export const FIGHTS = {
  /* ---------------------------------------------- round one, and an even start */
  opening: {
    ids: ['max', 'brady'], stage: 'gym',
    * left(m, me) {
      const h = hands(m, me), { foe } = h;
      yield* h.until(() => m.live);
      yield* h.tap('special');                                                       // Disc Wheel
      yield* h.until(() => me.combo > 0, 120);                                       // gets kicked for it
      yield* h.until(() => me.state === 'free' && foe.airborne && foe.vy < 3 && h.gap() < 130, 200);
      yield* h.tap('down+special');                                                  // Butterfly
      yield* h.wait(600);
    },
    * right(m, me) {
      const h = hands(m, me), { foe } = h;
      yield* h.until(() => m.live);
      yield* h.wait(12); yield* h.tap('up+in', 5); yield* h.wait(24); yield* h.tap('kick'); // over the wheel, feet first
      yield* h.until(() => me.state === 'free', 60); yield* h.tap('in+kick');
      yield* h.until(() => foe.combo > 1, 40); yield* h.free(); yield* h.until(() => foe.state === 'free', 60);
      yield* h.tap('up+in', 5);                                                      // once too often
      yield* h.wait(600);
    },
    end: (m, t) => t > 104 + 230,
  },

  /* -------------------------------------------------------- Max shows his powers */
  max: {
    ids: ['max', 'brady'], stage: 'gym',
    start(m) {
      const [max, brady] = m.fighters;
      Object.assign(max, { x: 380, hp: 470, meter: 100, wins: 1 }); Object.assign(brady, { x: 700, hp: 440, meter: 30, wins: 1 });
      m.left = 27 * 60; drop(m, 'energy', 745, 4);
    },
    * left(m, me) {
      const h = hands(m, me), { foe } = h;
      yield* h.wait(3); yield* h.tap('power');                                       // Race Mode
      yield* h.until(() => me.powered); yield* h.free(); yield* h.wait(1);
      yield* h.until(() => me.armor > 0, 50);                                        // shrugs off the thunderbolt…
      yield* h.tap('in+special');                                                    // …Bike Charge
      yield* h.until(() => foe.state === 'flying', 60); yield* h.free();
      yield* h.keep('in', () => me.meter > 90, 60);                                  // collects the drink on the way
      yield* h.keep('in', () => h.gap() < 74, 60); yield* h.until(() => foe.state === 'free' && foe.safe <= 0, 90);
      yield* h.string('punch', 'punch'); yield* h.tap('super');                      // Swim Bike Run
      yield* h.wait(600);
    },
    * right(m, me) {
      const h = hands(m, me), { foe } = h;
      yield* h.until(() => foe.powered); yield* h.wait(12); yield* h.tap('special'); // Thunderbolt
      yield* h.wait(600);
    },
    end: (m, t, since) => since > 96,
  },

  /* ------------------------------------------------------ Brady shows his powers */
  brady: {
    ids: ['brady', 'jon'], stage: 'temple',
    start(m) {
      const [brady, jon] = m.fighters;
      Object.assign(brady, { x: 400, hp: 430, meter: 100, wins: 1 }); Object.assign(jon, { x: 690, hp: 490, meter: 30, wins: 1 });
      m.left = 33 * 60;
    },
    * left(m, me) {
      const h = hands(m, me), { foe } = h;
      yield* h.wait(3); yield* h.tap('power');                                       // God Mode
      yield* h.until(() => me.powered); yield* h.free();
      yield* h.until(() => foe.anim === 'rush' && h.gap() < 150, 90); yield* h.tap('down+special'); // Ascend
      yield* h.until(() => me.state === 'land', 200); drop(m, 'energy', me.x + 10); yield* h.free();
      yield* h.wait(4); yield* h.dash('out');
      yield* h.until(() => foe.state === 'free' && foe.safe <= 4, 120); yield* h.tap('in+special'); // Bow Down
      yield* h.until(() => foe.state === 'bow', 90); yield* h.free();
      yield* h.keep('in', () => h.gap() < 96, 90);                                   // walks up to someone on their knees, past the drink
      yield* h.until(() => me.meter > 90, 60); yield* h.string('in+punch'); yield* h.tap('super'); // Judgment Day
      yield* h.wait(600);
    },
    * right(m, me) {
      const h = hands(m, me), { foe } = h;
      yield* h.wait(6); yield* h.keep('in', () => foe.powered && foe.state === 'free', 90); yield* h.tap('in+special'); // Tackle, a bad idea
      yield* h.until(() => me.state === 'down', 200); yield* h.free(); yield* h.keep('out', () => me.state !== 'free', 14);
      yield* h.wait(600);
    },
    end: (m, t, since) => since > 96,
  },

  /* -------------------------------------------------------- Jon shows his powers */
  jon: {
    ids: ['jon', 'max'], stage: 'dock', skip: 22,
    start(m) {
      const [jon, max] = m.fighters;
      Object.assign(jon, { x: 400, hp: 480, meter: 88, wins: 1 }); Object.assign(max, { x: 640, hp: 640, meter: 40, wins: 1 });
      m.left = 21 * 60;
    },
    * left(m, me) {
      const h = hands(m, me), { foe } = h;
      yield* h.until(() => me.combo > 0, 60); yield* h.free(); yield* h.wait(2); yield* h.tap('special'); // Cast and Hook
      yield* h.until(() => me.state === 'free' && foe.state === 'hurt', 120); yield* h.string('in+punch'); yield* h.tap('in+special'); // Tackle
      yield* h.until(() => me.state === 'free', 90); yield* h.tap('power');          // Heavy Line
      drop(m, 'energy', me.x + 6);
      yield* h.until(() => me.powered); yield* h.free();
      yield* h.until(() => foe.airborne && foe.state === 'air' && h.gap() < 175, 200); yield* h.tap('down+special'); // Fly Cast
      yield* h.wait(20); yield* h.free();
      yield* h.until(() => foe.state === 'free' && me.meter >= 90, 160); yield* h.tap('special'); // the long line, through a raised guard
      yield* h.until(() => me.state === 'free' && foe.state === 'hurt', 160); yield* h.string('in+punch'); yield* h.tap('super'); // Catch of the Day
      yield* h.wait(900);
    },
    * right(m, me) {
      const h = hands(m, me), { foe } = h;
      yield* h.tap('special');                                                       // a wheel to begin with
      yield* h.until(() => me.state === 'down', 400); yield* h.free(); yield* h.until(() => foe.powered && foe.state === 'free', 90);
      yield* h.tap('in+up', 5);
      yield* h.until(() => me.state === 'down', 200); yield* h.free(); yield* h.keep('out', () => me.state === 'hooked', 200);
      yield* h.wait(900);
    },
    end: (m, t, since) => since > 96,
  },

  /* ------------------------------- nearly beaten, Jon gets to the can: Brady flies in */
  froth: {
    ids: ['jon', 'max'], stage: 'temple',
    start(m) {
      const [jon, max] = m.fighters;
      Object.assign(jon, { x: 470, hp: 130, meter: 40, wins: 1 }); Object.assign(max, { x: 608, hp: 760, meter: 60, wins: 1 });
      m.left = 14 * 60; drop(m, 'can', 590, 60);
    },
    * left(m, me) {
      const h = hands(m, me);
      yield* h.tap('block', 40);                                                     // a raised guard holds
      yield* h.keep('in', () => h.gap() < 76, 60); yield* h.string('hit', 'hit', 'hit'); // answers with a combo
      yield* h.free(); yield* h.keep('in', () => me.x > 588, 60); yield* h.until(() => m.froth); // and gets to the can first
      yield* h.wait(900);
    },
    * right(m, me) {
      const h = hands(m, me);
      yield* h.wait(6); yield* h.tap('in+hit'); yield* h.free(); yield* h.wait(900);
    },
    end: m => m.phase === 'over',
  },
};

/** Two players who already know what they are going to do; they take the place of the computer's. */
export const players = (fight, match) => [fight.left, fight.right].map((role, i) => {
  const run = role(match, match.fighters[i]);
  return { next: () => run.next().value ?? noInput() };
});
