/** The rules around the moves: guarding, throwing, rounds, items, the clock. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { count, play, press, ready } from './helpers.js';
import { noInput } from '../src/game/controls.js';
import { Match } from '../src/game/match.js';
import { CAN, Dice, FIGHTERS, METER, PICKUPS, STAGE } from '../src/game/rules.js';

test('holding away blocks', () => {
  const m = ready({ gap: 80 });
  const events = play(m, 'punch:2 -:20', 'right:22');
  assert.equal(count(events, 'block'), 1); assert.equal(count(events, 'hit'), 0);
  assert.equal(m.fighters[1].hp, m.fighters[1].stats.hp);
});

test('sweeps must be blocked low, jump attacks high', () => {
  const sweep = guard => count(play(ready({ gap: 70 }), 'down:3 down+kick:2 -:20', guard), 'hit');
  assert.equal(sweep('right:30'), 1); assert.equal(sweep('right+down:30'), 0);
  const jump = guard => count(play(ready({ gap: 170 }), 'right+up:4 -:24 kick:2 -:20', guard), 'hit');
  assert.equal(jump('right+down:60'), 1); assert.equal(jump('right:60'), 0);
});

test('a blocked special still chips, but never finishes anyone', () => {
  const m = ready({ gap: 170 }), foe = m.fighters[1]; foe.hp = 2;
  assert.equal(count(play(m, 'right+special:2', 'right:90'), 'block'), 1);
  assert.equal(foe.hp, 1); assert.ok(foe.alive);
});

test('throws beat blocking, and can be broken', () => {
  const thrown = ready({ gap: 60 });
  assert.equal(count(play(thrown, 'punch+kick:2', 'right:70', 40), 'grab'), 1);
  assert.ok(thrown.fighters[1].hp < thrown.fighters[1].stats.hp);
  for (const late of [3, 9]) { // before and just after being caught
    const m = ready({ gap: 60 }), events = play(m, 'punch+kick:2', `-:${late} punch+kick:2`, 60);
    assert.equal(count(events, 'clash'), 1, `pressed at ${late}`); assert.equal(m.fighters[1].hp, m.fighters[1].stats.hp);
  }
});

test('the block button stops high and low, and holds its ground', () => {
  const sweep = ready({ gap: 70 }), events = play(sweep, 'down:3 down+kick:2 -:20', 'block:30');
  assert.equal(count(events, 'block'), 1); assert.equal(count(events, 'hit'), 0);
  assert.equal(count(play(ready({ gap: 170 }), 'right+up:4 -:24 kick:2 -:20', 'block:60'), 'hit'), 0);
  const still = ready({ gap: 300 }), { x } = still.fighters[0]; play(still, 'block+right:30');
  assert.equal(still.fighters[0].x, x); assert.equal(still.fighters[0].anim, 'guard');
});

test('one hit button: combo, kick from further away, sweep, jump kick, and a throw against a guard', () => {
  const first = (gap, keys, foe = '') => play(ready({ gap }), keys, foe).find(e => e.type === 'swing')?.move.anim;
  assert.equal(count(play(ready({ gap: 74 }), 'hit:2 -:8 hit:2 -:12 hit:2 -:30'), 'hit'), 3);
  assert.equal(first(74, 'hit:2 -:4'), 'jab'); assert.equal(first(130, 'hit:2 -:4'), 'kick'); assert.equal(first(74, 'down+hit:2 -:4'), 'sweep');
  assert.equal(first(74, 'right+hit:2 -:4'), 'heavy'); assert.equal(first(160, 'right+hit:2 -:4'), 'lunge'); assert.equal(first(200, 'up+hit:3 -:14'), 'airkick');
  const thrown = ready({ gap: 60 }); assert.equal(count(play(thrown, 'right+hit:2 -:60', 'block:62'), 'grab'), 1);
  const free = ready({ gap: 60 }); assert.equal(count(play(free, 'right+hit:2 -:60', 'block:9 -:4 block:2 -:40'), 'clash'), 1);
});

test('one big button: power-up from half a bar, super at a full one', () => {
  for (const [meter, type] of [[30, null], [60, 'power'], [100, 'super']]) {
    const m = ready({ gap: 120 }); m.fighters[0].meter = meter; const events = play(m, 'big:2 -:4');
    for (const t of ['power', 'super']) assert.equal(count(events, t), t === type ? 1 : 0, `${meter} ${t}`);
  }
});

test('two taps dash, slow taps walk', () => {
  assert.equal(count(play(ready({ gap: 300 }), 'right:2 -:3 right:2', '', 5), 'dash'), 1);
  assert.equal(count(play(ready({ gap: 300 }), 'right:2 -:30 right:2', '', 5), 'dash'), 0);
});

test('the direction counts from the moment a button goes down', () => {
  const m = ready({ gap: 74 }); play(m, 'punch:2 -:6 right+special:1', '', 9); // pressed too early, and already let go
  assert.equal(m.fighters[0].move?.name, 'BIKE CHARGE');
  const late = ready({ gap: 74 }); play(late, 'punch:2 -:6 special:2 right+special:1', '', 9); // direction a hair after the button
  assert.equal(late.fighters[0].move?.name, 'BIKE CHARGE');
});

test('later hits of a combo hurt less', () => {
  const hits = play(ready({ gap: 74 }), 'punch:2 -:8 punch:2 -:12 punch:2', '', 40).filter(e => e.type === 'hit');
  assert.equal(hits[2].dmg.toFixed(1), (74 * 0.88).toFixed(1));
});

test('hits fill both bars', () => {
  const m = ready({ gap: 80 }); play(m, 'right+punch:2', '', 30);
  assert.ok(m.fighters[0].meter > 0 && m.fighters[1].meter > 0 && m.fighters[0].meter > m.fighters[1].meter);
});

test('a match runs from the first bell to the last', () => {
  const m = new Match({ ids: ['max', 'jon'], seed: 5, pickups: false }), events = [], idle = [noInput(), noInput()];
  for (let round = 1; round <= 2; round++) {
    while (m.phase !== 'fight') events.push(...m.step(idle));
    m.fighters[1].hp = 0;
    while (m.phase === 'fight' || m.phase === 'ko' || (m.phase === 'after' && m.round === round)) events.push(...m.step(idle));
  }
  for (let i = 0; i < 400 && m.phase !== 'over'; i++) events.push(...m.step(idle));
  assert.equal(m.phase, 'over'); assert.equal(m.winner, m.fighters[0]);
  assert.deepEqual(events.filter(e => e.type === 'round').map(e => e.n), [1, 2]);
  assert.equal(count(events, 'ko'), 2); assert.equal(count(events, 'winner', e => e.perfect), 2); assert.equal(count(events, 'over'), 1);
});

test('time up: whoever has more left wins; exactly even counts for both', () => {
  for (const [hp, wins] of [[500, [0, 1]], [null, [1, 1]]]) {
    const m = ready({ gap: 300, ids: ['max', 'max'], seconds: 2 }); if (hp) m.fighters[0].hp = hp;
    const events = play(m, '-:400');
    assert.equal(count(events, 'timeup'), 1); assert.deepEqual(m.fighters.map(f => f.wins), wins);
  }
});

test('one win each makes it the final round', () => {
  const m = ready({ gap: 300 }); m.fighters[0].wins = 1; m.fighters[1].hp = 0; m.fighters[1].wins = 0;
  const b = new Match({ ids: ['max', 'jon'], pickups: false }); b.fighters[0].wins = b.fighters[1].wins = 1;
  assert.equal(count(play(b, '-:60'), 'round', e => e.final), 1);
});

test('both can fall at once', () => {
  const m = ready({ gap: 80 }); m.fighters.forEach(f => { f.hp = 1; });
  const events = play(m, 'punch:2', 'punch:2', 300);
  assert.equal(count(events, 'ko', e => e.both), 1); assert.deepEqual(m.fighters.map(f => f.wins), [1, 1]);
});

for (const kind of Object.keys(PICKUPS)) test(`item: ${kind}`, () => {
  const m = ready({ gap: 300, pickups: true }), f = m.fighters[0]; m.nextDrop = 9999; f.hp = 400; f.meter = 0;
  m.pickup = { kind, x: f.x, y: 0, t: 0 };
  assert.equal(count(play(m, '-:2'), 'pickup'), 1); assert.equal(m.pickup, null);
  if (kind === 'shake') assert.ok(f.hp > 500);
  if (kind === 'energy') assert.equal(f.meter, 35);
  if (kind === 'glove') assert.equal(f.damage, 1.3);
  if (kind === 'kicks') assert.ok(f.speed > 1.2);
  if (kind === 'shield') {
    const hp = f.hp; m.fighters[1].x = f.x + 80;
    assert.equal(count(play(m, '-:20', 'punch:2 -:18'), 'shield'), 1); assert.equal(f.hp, hp); assert.ok(!f.buffs.shield);
  }
});

test('items drop during a round and vanish if nobody wants them', () => {
  const m = ready({ gap: 900, pickups: true, seconds: 99 }); m.fighters[0].x = 60; m.fighters[1].x = 590;
  let drops = 0, most = 0; for (let i = 0; i < 3000; i++) { drops += count(m.step([noInput(), noInput()]), 'drop'); if (m.pickup) { m.pickup.x = 325; most = Math.max(most, m.pickup.t); } }
  assert.ok(drops >= 2); assert.ok(most > 500);
});

test('Froth Bros Unite: the third man melts the opponent and the round is over', () => {
  for (const ids of [['max', 'jon'], ['jon', 'brady'], ['brady', 'brady']]) for (const [mine, theirs] of [[500, 560], [1030, 980], [90, 150], [300, 840]]) {
    const m = ready({ ids }), [me, foe] = m.fighters; me.x = mine; foe.x = theirs; foe.y = 80; foe.enter('flying', 'launch');
    m.pickup = { kind: 'can', x: mine, y: 0, t: 0 }; const { left } = m;
    const events = play(m, '-:480', 'special:2 -:3 punch:2'), who = `${ids} ${mine}`;
    for (const type of ['froth', 'call', 'swoop', 'pour', 'melted', 'ko', 'winner']) assert.equal(count(events, type), 1, `${who} ${type}`);
    assert.ok(!ids.includes(events.find(e => e.type === 'froth').friend.id), who);
    assert.ok(Math.abs(me.x - foe.x) > 200, who); assert.equal(foe.hp, 0); assert.deepEqual([me.wins, foe.wins], [1, 0]); assert.ok(left - m.left < 5, 'the clock stands still');
    while (m.phase !== 'fight') m.step([noInput(), noInput()]);
    assert.equal(m.froth, null); assert.equal(foe.hp, foe.stats.hp);
  }
});

test('in practice the melted one comes back', () => {
  const m = ready({ practice: true }); m.dropItem('can', m.fighters[0].x);
  assert.equal(count(play(m, '-:900'), 'melted'), 1);
  assert.equal(m.froth, null); assert.ok(m.live); assert.ok(m.fighters.every(f => f.alive && f.state === 'free' && !f.ko));
});

test('the can is rare: never two in a match, and not in every match', () => {
  const idle = [noInput(), noInput()], cans = [];
  for (let seed = 1; seed <= 60; seed++) {
    const m = new Match({ ids: ['max', 'jon'], seed, seconds: 60 }); let n = 0;
    for (let i = 0; i < 9000; i++) { for (const e of m.step(idle)) if (e.type === 'drop' && e.kind === 'can') n++; m.fighters.forEach((f, k) => { f.x = k ? 1030 : 490; }); if (m.pickup) m.pickup.x = 700; }
    cans.push(n);
  }
  const some = cans.filter(Boolean).length;
  assert.ok(Math.max(...cans) === 1, 'never two'); assert.ok(some > 15 && some < 57, `${some} of 60`); assert.ok(CAN.chance < 0.2);
});

test('practice never ends and nobody runs dry', () => {
  const m = ready({ gap: 80, practice: true });
  for (let i = 0; i < 60; i++) play(m, 'punch:2 -:20 special:2 -:80');
  assert.equal(m.phase, 'fight'); assert.ok(m.fighters.every(f => f.alive)); assert.equal(m.fighters[0].meter, METER.max);
});

test('the same seed and the same buttons give the same fight', () => {
  const story = seed => { const m = new Match({ ids: ['jon', 'brady'], seed }), d = new Dice(9), log = []; for (let i = 0; i < 2500; i++) { const keys = ['left', 'right', 'up', 'down', 'punch', 'kick', 'special', 'super', 'power']; for (const e of m.step([press(d.pick(keys)), press(d.pick(keys))])) log.push(e.type); log.push(m.fighters.map(f => f.x.toFixed(3) + f.hp.toFixed(2)).join()); } return log.join(); };
  assert.equal(story(4), story(4)); assert.notEqual(story(4), story(5));
});

test('mashing every button never breaks anything', () => {
  const keys = ['left', 'right', 'up', 'down', 'block', 'hit', 'big', 'punch', 'kick', 'special', 'super', 'power'];
  for (let seed = 1; seed <= 18; seed++) {
    const ids = [FIGHTERS[seed % 3], FIGHTERS[(seed / 3 | 0) % 3]], m = new Match({ ids, seed, seconds: 30 }), d = new Dice(seed);
    let held = [noInput(), noInput()], still = 0, last = '';
    for (let i = 0; i < 9000 && m.phase !== 'over'; i++) {
      if (i % 3 === 0) held = held.map(() => press(...keys.filter(() => d.chance(0.22))));
      if (seed % 2) m.fighters.forEach(f => f.gain(0.4));
      m.step(held);
      for (const f of m.fighters) {
        assert.ok([f.x, f.y, f.vx, f.vy, f.hp, f.meter].every(Number.isFinite), `${f.id} ${f.state}`);
        assert.ok(f.x >= STAGE.edge - 1 && f.x <= STAGE.w - STAGE.edge + 1 && f.y >= 0, `${f.id} left the stage in ${f.state}`);
        assert.ok(!f.grip || f.grip.holder === f);
      }
      const now = m.fighters.map(f => f.state).join(); still = now === last && !now.includes('free') ? still + 1 : 0; last = now;
      assert.ok(still < 420, `stuck in ${now}`);
    }
  }
});
