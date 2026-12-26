/**
 * Everything a fighter can be doing. `tick` runs once per tick.
 *
 * guard        can block from here
 * throwable    can be grabbed
 * hurt         reeling from a hit, so another hit makes it a combo
 * untouchable  nothing can hit
 */
import { HITS, MOVES, SUPERS } from './moves.js';
import { GRAVITY, METER } from './rules.js';
import { SHOTS } from './shots.js';

const BREAK = 14; // ticks after being grabbed in which a tap on block still breaks free

/** The three legs of Swim Bike Run. The last one ends in a flying kick. */
const LEGS = [
  { anim: 'crawl', speed: 9.6, reach: 44, hit: HITS.swim, area: [-10, 10, 74, 140], start: 'surf', event: 'surge' },
  { anim: 'rush', speed: 11, reach: 42, hit: HITS.bike, area: [8, 12, 88, 150], event: 'rush' },
  { anim: 'sprint', speed: 9.6, reach: 26, event: 'dash' },
];

/** On to the next leg, facing whichever way the opponent went. */
function nextLeg(f, m) {
  if (LEGS[f.leg]?.anim === 'rush') SHOTS.bike.cast(f, m);
  Object.assign(f, { leg: f.leg + 1, touched: null, vx: 0 });
  f.faceTo(m.foe(f));
  f.heading = f.face;
  const leg = LEGS[f.leg];
  if (!leg) { f.play('finish'); m.emit('jump', { who: f }); return; }
  f.play(leg.anim);
  if (leg.start) SHOTS[leg.start].cast(f, m);
  m.emit(leg.event, { who: f });
}

/** Start a move. */
export function begin(f, m, move) {
  Object.assign(f, { move, touched: null, hits: move.hits || 1, gap: 0, low: !!move.crouch });
  if (move.safe) f.safe = Math.max(f.safe, move.safe);
  if (!move.air) f.vx = 0;
  f.enter(move.air ? 'air' : move.state || 'attack', move.anim);
  if (move.super) { f.gain(-METER.super); f.safe = 60; m.cutIn(f, move.freeze); }
  m.emit(move.super ? 'super' : move.special ? 'special' : 'swing', { who: f, move });
}

/** The hit button: whatever makes sense from here. */
function bestHit(f, foe) {
  const { down, dir } = f.controls.aim.hit, far = Math.abs(foe.x - f.x), ahead = dir === f.face;
  if (down) return MOVES.sweep;
  if (ahead && far < 84 && STATES[foe.state].throwable && foe.guards(f) && !foe.airborne && foe.safe <= 0) return MOVES.grab;
  if (ahead) return far < 128 ? MOVES.heavy : MOVES.lunge;
  return far < 112 ? MOVES.jab : MOVES.kick;
}

/**
 * Turn button presses into moves. Returns true when something started.
 * @param {boolean} [cancel] interrupting a normal that connected: only specials and supers
 */
function act(f, m, cancel = false) {
  const c = f.controls, foe = m.foe(f), able = !cancel && !f.powered && f.meter >= METER.power;
  const start = move => { f.faceTo(foe); begin(f, m, move); return true; };
  if (f.meter >= METER.super && (c.take('super') || c.take('big'))) return start(MOVES[SUPERS[f.id]]);
  if (able && (c.take('power') || c.take('big'))) {
    f.gain(-METER.power);
    Object.assign(f, { move: null, vx: 0, safe: 50 });
    f.enter('power', 'power');
    m.emit('power', { who: f });
    return true;
  }
  const special = c.has('special') && f.specialFor(foe);
  if (special && !(special.shot && m.shotOf(f))) { c.take('special'); return start(special); }
  if (cancel) return false;
  if (c.both('punch', 'kick')) { c.take('punch'); c.take('kick'); return start(MOVES.grab); }
  const pick = (button, low, ahead, plain) => MOVES[c.aim[button].down ? low : c.aim[button].dir === f.face ? ahead : plain];
  if (c.has('hit') && !c.now.up) { c.take('hit'); return start(bestHit(f, foe)); } // with up: jump first, then hit
  if (c.take('kick')) return start(pick('kick', 'sweep', 'lunge', 'kick'));
  if (c.take('punch')) return start(pick('punch', 'low', 'heavy', 'jab'));
  return false;
}

function dash(f, m, dir) {
  const ahead = dir === f.face;
  Object.assign(f, { vx: 0, heading: dir });
  if (!ahead) f.safe = Math.max(f.safe, 7);
  f.enter('dash', ahead ? 'dashF' : 'dashB');
  m.emit('dash', { who: f });
}

function land(f, m) {
  f.vx = 0; f.move = null;
  f.enter('land', 'land');
  m.emit('land', { who: f });
}

export const STATES = {
  /** Standing, walking, crouching: ready for anything. */
  free: {
    guard: true, throwable: true,
    tick(f, m) {
      const c = f.controls, foe = m.foe(f);
      f.slide();
      f.combo = f.hurtFor = f.juggle = 0;
      f.faceTo(foe);
      f.low = m.live && c.now.down;
      if (!m.live) { f.show('idle'); return; }
      if (act(f, m)) return;
      const tapped = c.takeDash();
      if (c.now.block) { f.show(f.low ? 'guardLow' : 'guard'); return; }
      if (tapped && !f.low) { dash(f, m, tapped); return; }
      if (c.now.up) { f.heading = c.dir; f.enter('crouchJump', 'jumpIn'); return; }
      if (f.guards(foe) && m.threatens(foe, f)) { f.show(f.low ? 'guardLow' : 'guard'); return; }
      if (f.low) {
        if (f.anim === 'crouchIn' ? f.finished : f.anim === 'guardLow') f.play('crouch');
        else if (f.anim !== 'crouch' && f.anim !== 'crouchIn') f.play('crouchIn');
        return;
      }
      if (!c.dir) { f.show('idle'); return; }
      const ahead = c.dir === f.face;
      f.x += c.dir * (ahead ? f.stats.walk : f.stats.back) * f.speed;
      f.show(ahead ? 'walkF' : 'walkB');
    },
  },

  crouchJump: {
    tick(f, m) {
      if (f.controls.has('special') && act(f, m, true)) return; // up + special
      if (!f.finished) return;
      Object.assign(f, { vy: f.stats.jump, vx: f.heading * f.stats.leap * f.speed, y: 0.1, move: null });
      f.enter('air', 'rise');
      m.emit('jump', { who: f });
    },
  },

  air: {
    tick(f, m) {
      const c = f.controls;
      if (!f.move && m.live) {
        if (c.take('hit') || c.take('kick')) begin(f, m, MOVES.airkick);
        else if (c.take('punch')) begin(f, m, MOVES.airpunch);
      }
      if (!f.move) f.show(Math.abs(f.vx) > 1 && f.vy < 10 && f.vy > -7.5 ? 'flip' : f.vy > 3 ? 'rise' : f.vy > -3 ? 'peak' : 'fall');
      if (f.fall()) land(f, m);
    },
  },

  land: { guard: true, throwable: true, tick(f, m) { if (f.t >= 4 && m.live && act(f, m)) return; if (f.finished) f.relax(); } },

  dash: {
    throwable: true,
    tick(f, m) {
      const ahead = f.heading === f.face;
      if (f.t < (ahead ? 11 : 14)) f.x += f.heading * f.stats.dash * f.speed * (f.t < 6 ? 1 : 0.55);
      if (ahead && f.t > 5 && act(f, m)) return;
      if (f.finished) f.relax();
    },
  },

  /** Punches, kicks, throw attempts, and specials that need nothing extra. */
  attack: {
    throwable: true,
    tick(f, m) {
      const { move, controls: c } = f;
      f.slide();
      if (f.releases && move.shot) SHOTS[move.shot].cast(f, m);
      if (f.releases && move.bursts) m.emit(move.bursts, { who: f });
      if (move.step) { // spread over the wind-up
        const windup = f.timeline.frames.find(d => d.hit).at;
        if (f.at < windup) f.x += f.face * move.step / windup * f.speed;
      }
      if (move.normal && f.touched && !f.frame.hit) {
        if (act(f, m, true)) return;
        if (move.chain && c.take('hit')) { begin(f, m, MOVES[c.aim.hit.down ? 'sweep' : move.crouch ? 'jab' : move.chain]); return; }
        if (move.chain && c.take('punch')) { begin(f, m, MOVES[c.aim.punch.down ? 'low' : move.crouch ? 'jab' : move.chain]); return; }
      }
      if (f.finished) f.relax();
    },
  },

  /** Bike Charge and Tackle: go until something gets in the way. */
  charge: {
    tick(f, m) {
      if (f.anim === 'rushEnd') { f.slide(); if (f.finished) f.relax(); return; }
      if (f.anim !== 'rush') { if (f.finished) { f.play('rush'); m.emit('rush', { who: f }); } return; }
      f.x += f.face * f.move.speed * f.speed;
      if (f.touched || f.at >= f.move.reach || m.atWall(f, f.face)) {
        f.vx = f.face * (f.touched && f.touched !== 'hit' ? -5 : 3);
        if (f.move.leaves) SHOTS[f.move.leaves].cast(f, m);
        f.play('rushEnd');
      }
    },
  },

  /** Brady rises on a pillar of light. */
  ascend: {
    tick(f, m) {
      if (f.anim === 'special3') {
        if (f.finished) { f.play('ascend'); f.vy = 10.4; f.vx = f.face * 1.2; f.y = 0.1; m.emit('pillar', { who: f }); }
        return;
      }
      if (f.vy < 1) { f.move = null; f.show('fall'); }
      if (f.fall(GRAVITY * 0.92)) land(f, m);
    },
  },

  /** Jon has a line out. The hook is a shot; it reels people in by itself. */
  cast: {
    tick(f, m) {
      if (f.releases) SHOTS.hook.cast(f, m);
      if (f.anim === 'castEnd') { if (f.finished) f.relax(); return; }
      if (f.anim === f.move.anim) { if (f.finished) f.play('hold'); return; }
      if (!m.shotOf(f)) { f.letGo(); f.play('castEnd'); }
    },
  },

  /** Jon slams down someone he snagged out of the air. */
  flySlam: {
    tick(f, m) {
      const foe = f.grip;
      if (foe) {
        const k = Math.min(1, f.at / f.timeline.frames.find(d => d.go).at), [x, y] = f.from;
        foe.x = x + (f.x + f.face * 118 - x) * k * k;
        foe.y = Math.max(0, y * (1 - k * k) + Math.sin(k * Math.PI) * 46);
        if (f.releases) {
          f.letGo(); foe.y = 0.1;
          m.strike(f, foe, HITS.slam, foe.heart);
          m.emit('quake', { size: 7, x: foe.x });
        }
      }
      if (f.finished) f.relax();
    },
  },

  /** The thrower. The victim follows their hands. */
  toss: {
    tick(f, m) {
      const foe = f.grip;
      if (foe) {
        const [ax, ay] = f.point('nh'), [bx, by] = f.point('fh'), hands = (ay + by) / 2;
        const up = Math.max(0, Math.min(1, (hands - 118) / 50));
        foe.x = (ax + bx) / 2 + f.face * 22 * (1 - up);
        foe.y = up * Math.max(0, hands - 60);
        foe.show(up > 0.25 ? 'launch' : 'hitHigh');
        if (f.releases) { f.letGo(); foe.y = Math.max(foe.y, 60); m.strike(f, foe, HITS.toss, foe.heart); }
      }
      if (f.finished) f.relax();
    },
  },

  /** Powering up: the change happens partway through the pose. */
  power: { tick(f, m) { if (f.t === 14) f.empower(m); if (f.finished) f.relax(); } },

  /* --------------------------------------------------------------- supers */

  /** Swim Bike Run: three legs, one after the other, each with a hit of its own. */
  triathlon: {
    tick(f, m) {
      const foe = m.foe(f);
      if (f.t === 0) f.leg = -1;
      if (f.anim === 'finish') {
        if (f.frame.hit && !f.touched) { f.x += f.face * 7; m.ram(f, foe, HITS.finish, [10, 40, 112, 150]); }
        f.slide();
        if (f.finished) f.relax();
        return;
      }
      if (!m.live) { f.relax(); return; }
      f.safe = Math.max(f.safe, 2);
      if (f.leg < 0) { if (f.finished) nextLeg(f, m); return; }
      const { speed, reach, hit, area } = LEGS[f.leg];
      f.x += f.face * speed;
      if (hit && !f.touched && m.ram(f, foe, hit, area)) f.at = Math.max(f.at, reach - 5); // carries on for a moment
      const near = (foe.x - f.x) * f.face;
      if (f.at >= reach || m.atWall(f, f.face) || (!hit && near < 104)) nextLeg(f, m);
    },
  },

  /** Judgment Day. */
  judge: {
    tick(f, m) {
      if (f.t === 6) m.command(f, m.foe(f));
      if (f.releases) SHOTS.smite.cast(f, m);
      if (f.finished) f.relax();
    },
  },

  /** Catch of the Day: a cast that ends with a giant fish. */
  bigCast: {
    tick(f, m) {
      if (f.releases) SHOTS.hook.cast(f, m, true);
      if (f.anim === 'castEnd') { if (f.finished) f.relax(); return; }
      if (f.anim === f.move.anim) { if (f.finished) f.play('hold'); return; }
      if (f.anim === 'yank') {
        if (f.at === 10) SHOTS.fish.cast(f, m, !!f.grip);
        if (f.at > 10 && !m.shots.some(s => s.type === 'fish' && s.by === f && !s.landed)) { f.letGo(); f.play('castEnd'); }
        return;
      }
      if (!m.shotOf(f)) f.play('castEnd');
    },
  },

  /* ------------------------------------------------------ on the wrong end */

  block: {
    guard: true,
    tick(f) { f.slide(); f.combo = f.hurtFor = 0; f.low = f.controls.now.down; if (f.finished) f.relax(); },
  },

  hurt: { hurt: true, tick(f) { f.slide(); if (f.finished) f.relax(); } },

  /** Lit up like an X-ray, then dropped. */
  shocked: {
    hurt: true,
    tick(f) {
      if (f.t < f.stun) return;
      Object.assign(f, { vx: -f.face * 1.6, vy: 3.4, y: Math.max(f.y, 0.1) });
      f.enter('flying', 'launch');
    },
  },

  /** On their knees. */
  bow: {
    hurt: true,
    tick(f) {
      f.slide();
      if (f.anim === 'bowIn' && f.finished) f.play('bow');
      if (f.anim === 'bowOut') { if (f.finished) f.relax(); } else if (f.t >= f.stun - 13) f.play('bowOut');
    },
  },

  /** On the end of Jon's line. */
  hooked: { hurt: true, tick(f) { if (!f.holder) { f.y = 0; f.enter('hurt', 'stagger', 30); } } },

  /** In someone's hands. */
  held: {
    untouchable: true,
    tick(f, m) {
      if (f.holder?.state === 'toss' && f.t < BREAK && (f.controls.has('block') || f.controls.both('punch', 'kick'))) { m.breakFree(f.holder, f); return; }
      if (!f.holder) { f.vy = 2; f.y = Math.max(f.y, 0.1); f.enter('flying', 'launch'); }
    },
  },

  /** Knocked off their feet. */
  flying: {
    hurt: true,
    tick(f, m) {
      if (!f.fall()) return;
      f.vx *= 0.45;
      f.enter('down', 'crash');
      m.emit('crash', { who: f });
    },
  },

  /** Under something enormous. */
  squashed: { untouchable: true, tick(f) { f.y = f.vx = 0; if (f.t >= f.stun) f.enter('down', 'lying'); } },

  down: {
    untouchable: true,
    tick(f) {
      f.slide();
      if (f.anim === 'crash' && f.finished) f.play('lying');
      if (f.alive && f.t > 26) { f.enter('getup', 'getup'); f.safe = 34; }
    },
  },

  getup: { untouchable: true, tick(f) { if (f.finished) f.relax(); } },

  /** Part of Froth Bros Unite, which moves everyone itself; see froth.js. */
  spellbound: { untouchable: true, tick() {} },
  /** Nothing left but a puddle. */
  melted: { untouchable: true, tick() {} },

  /* ------------------------------------------------------------ ceremonies */

  intro: { untouchable: true, tick(f) { if (f.finished) f.relax(); } },
  win: { untouchable: true, tick() {} },
  lose: { untouchable: true, tick(f) { f.slide(); } },
};
