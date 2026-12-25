/**
 * Things that act on their own once a fighter lets go of them: wheels, bolts,
 * waves, hooks, and the enormous objects of the supers.
 *
 * Each kind has `cast` (create it) and `tick` (one step). `t` counts ticks
 * since creation; set `dead` to remove a shot. `tame` ones cannot hurt anybody.
 */
import { HITS } from './moves.js';
import { STAGE } from './rules.js';

const clampX = x => Math.max(STAGE.edge, Math.min(STAGE.w - STAGE.edge, x));

export const SHOTS = {
  /** Max: a spinning race wheel. */
  wheel: {
    cast(f, m) {
      const [x, y] = f.point('nh');
      m.launch({ type: 'wheel', by: f, x: x + f.face * 4, y: y - 4, vx: f.face * 6.8, vy: 0.5, solid: true });
    },
    tick(s, m) {
      s.x += s.vx; s.y += s.vy; s.vy -= 0.035;
      const box = [s.x - 16, s.y - 16, s.x + 16, s.y + 16], foe = m.foe(s.by);
      const other = m.shots.find(o => o !== s && o.solid && !o.dead && o.by !== s.by && Math.abs(o.x - s.x) < 30);
      if (other) { s.dead = other.dead = true; m.emit('clash', { x: (s.x + other.x) / 2, y: s.y }); return; }
      if (m.touches(foe, box) && m.strike(s.by, foe, HITS.wheel, [s.x, s.y], s)) { s.dead = true; m.emit('shatter', { kind: 'wheel', x: s.x, y: s.y, dir: Math.sign(s.vx) }); }
      if (s.x < -30 || s.x > STAGE.w + 30 || Math.abs(s.x - m.middle) > 390) s.dead = true;
    },
  },

  /** Max has jumped off: the bike rolls on by itself and falls over. Hurts nobody. */
  bike: {
    over: 34,
    cast(f, m) { m.launch({ type: 'bike', by: f, x: f.x, y: 0, vx: f.face * (f.touched ? 1.5 : 5), face: f.face, tame: true }); },
    tick(s) { s.x += s.vx; s.vx *= 0.93; if (s.t > SHOTS.bike.over) s.dead = true; },
  },

  /** The wave Max swims on. It follows him, then runs out. */
  surf: {
    over: 18,
    cast(f, m) { m.launch({ type: 'surf', by: f, x: f.x, y: 0, vx: f.face * 9, left: SHOTS.surf.over, tame: true }); },
    tick(s) {
      if (s.by.anim === 'crawl' && s.left === SHOTS.surf.over) { s.x = s.by.x; return; }
      s.x += s.vx * 0.5; s.vx *= 0.9;
      if (--s.left <= 0) s.dead = true;
    },
  },

  /** Brady: follows the target for a moment, locks on, then strikes. */
  bolt: {
    follow: 7, lock: 16, over: 32,
    cast(f, m) { m.launch({ type: 'bolt', by: f, x: clampX(m.foe(f).x), y: 0 }); m.emit('mark', { x: m.foe(f).x }); },
    tick(s, m) {
      const foe = m.foe(s.by), { follow, lock, over } = SHOTS.bolt;
      if (s.t < follow) s.x = clampX(foe.x);
      if (s.t === lock) {
        m.emit('bolt', { x: s.x, big: false });
        if (Math.abs(foe.x - s.x) < 31) m.strike(s.by, foe, HITS.bolt, [foe.x, foe.y + 110], s);
      }
      if (s.t > over) s.dead = true;
    },
  },

  /** Brady: a wave of golden light that puts people on their knees. */
  wave: {
    cast(f, m) { m.launch({ type: 'wave', by: f, x: f.x + f.face * 44, y: 0, vx: f.face * (f.powered ? 12 : 9), left: f.powered ? 820 : 185, whole: f.powered }); },
    tick(s, m) {
      s.x += s.vx; s.left -= Math.abs(s.vx);
      const foe = m.foe(s.by);
      if (!s.spent && m.touches(foe, [s.x - 20, 0, s.x + 20, 96])) {
        const again = foe.bowRest > 0 || foe.airborne;
        if (m.strike(s.by, foe, again ? HITS.waveAgain : HITS.wave, [foe.x, foe.y + 90], s)) s.spent = true;
      }
      if (s.left < 0 || s.x < -40 || s.x > STAGE.w + 40) s.dead = true;
    },
  },

  /** Jon: a hook on a line. Out it goes, and back with whatever it caught. */
  hook: {
    cast(f, m, big = false) {
      const [x, y] = f.point('tip'), far = big || f.powered;
      m.launch({ type: 'hook', by: f, x, y, back: f.x + f.face * 20, vx: f.face * (big ? 17 : far ? 15 : 12), left: far ? 900 : 262, phase: 'out', big, heavy: f.powered });
      m.emit('castLine', { who: f, big });
    },
    tick(s, m) {
      const f = s.by, foe = m.foe(f);
      if (f.state !== 'cast' && f.state !== 'bigCast') { s.dead = true; return; }
      const [tx, ty] = f.point(f.frame.tips.tip ? 'tip' : 'nh');
      if (s.phase === 'out') {
        s.x += s.vx; s.y += (112 - s.y) * 0.14; s.left -= Math.abs(s.vx);
        // the whole stretch covered this tick counts, and at first everything between Jon and the end of his rod
        const caught = m.touches(foe, [Math.min(s.back, s.x) - 12, s.t < 2 ? 50 : s.y - 26, Math.max(s.back, s.x) + 12, s.y + 14]);
        s.back = s.x;
        if (caught) {
          const hit = s.heavy && !s.big ? { ...HITS.hook, unblockable: true } : HITS.hook;
          const got = m.strike(f, foe, hit, [s.x, s.y], s);
          if (got === 'hit' && foe.alive) { s.phase = 'stuck'; s.t = 0; f.hold(foe); f.play(s.big ? 'yank' : 'reel'); m.emit('hooked', { who: f, to: foe }); }
          else if (got) { s.phase = 'in'; if (s.big && got === 'block') f.play('yank'); }
        }
        if (s.phase === 'out' && (s.left < 0 || s.x < -20 || s.x > STAGE.w + 20)) s.phase = 'in';
      } else if (s.phase === 'stuck') {
        if (f.grip !== foe) { s.dead = true; return; }
        [s.x, s.y] = foe.heart;
        if (s.big) { foe.y += (24 - foe.y) * 0.12; return; }
        foe.y = Math.max(0, foe.y - 7);
        foe.x -= f.face * 9.5;
        if (Math.abs(foe.x - f.x) < 72 || Math.sign(foe.x - f.x) !== f.face) {
          f.letGo(); foe.y = 0; foe.enter('hurt', 'stagger', 38); f.relax(); s.dead = true;
          m.emit('landed', { who: f, to: foe });
        }
      } else {
        const d = Math.hypot(tx - s.x, ty - s.y);
        if (d < 24) { s.dead = true; return; }
        s.x += (tx - s.x) / d * 22; s.y += (ty - s.y) / d * 22;
      }
    },
  },

  /** Judgment Day: a storm of lightning that follows the target. */
  smite: {
    beats: [0, 7, 14, 21, 28], last: 38, over: 58,
    cast(f, m) { m.launch({ type: 'smite', by: f, x: m.foe(f).x, y: 0, struck: -99 }); },
    tick(s, m) {
      const foe = m.foe(s.by), { beats, last, over } = SHOTS.smite, final = s.t === last;
      if (beats.includes(s.t) || final) {
        s.x = foe.x; s.struck = s.t; s.final = final;
        m.emit('bolt', { x: s.x, big: final });
        m.strike(s.by, foe, final ? HITS.judgmentEnd : HITS.judgment, [foe.x, foe.y + 100], s);
      }
      if (s.t > over) s.dead = true;
    },
  },

  /** Catch of the Day: a fish the size of a car. */
  fish: {
    flight: 50, rest: 58,
    cast(f, m, caught) {
      const foe = m.foe(f), side = f.face;
      m.launch({ type: 'fish', by: f, ox: foe.x + side * 170, x: foe.x + side * 170, y: -60, dir: -side, caught, landed: false });
      m.emit('splash', { x: foe.x + side * 170 });
    },
    tick(s, m) {
      const foe = m.foe(s.by), { flight, rest } = SHOTS.fish;
      if (!s.landed) {
        const k = s.t / flight;
        s.x = s.ox + (foe.x - s.ox) * k;
        s.y = -60 + Math.sin(k * Math.PI * 0.86) * 330;
        if (s.t < flight) return;
        Object.assign(s, { landed: true, t: 0, y: 0 });
        s.by.letGo();
        m.emit('quake', { size: 16, x: s.x });
        m.strike(s.by, foe, s.caught ? HITS.fish : { ...HITS.fish, sure: false }, [foe.x, foe.y + 80], s);
      } else if (s.t > rest) s.dead = true;
    },
  },
};
