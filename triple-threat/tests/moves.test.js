/** Every move does what the move list promises. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { count, play, ready } from './helpers.js';
import { METER, POWER_TICKS, ROSTER } from '../src/game/rules.js';

const other = { max: 'brady', brady: 'jon', jon: 'max' };
const hurtBy = (m, i = 1) => m.fighters[i].stats.hp - m.fighters[i].hp;

for (const id of Object.keys(ROSTER)) {
  const ids = [id, other[id]];

  test(`${id}: punches and kicks hurt someone who stands there`, () => {
    for (const [keys, gap] of [['punch:2', 80], ['right+punch:2', 90], ['kick:2', 80], ['right+kick:2', 110], ['down:3 down+punch:2', 80], ['down:3 down+kick:2', 70]]) {
      const m = ready({ ids, gap });
      assert.ok(count(play(m, keys, '', 40), 'hit') >= 1, `${keys} at ${gap} missed`);
      assert.ok(hurtBy(m) > 0);
    }
  });

  test(`${id}: punch, punch, punch is a combo`, () => {
    const events = play(ready({ ids, gap: 74 }), 'punch:2 -:8 punch:2 -:12 punch:2', '', 40);
    assert.ok(Math.max(...events.filter(e => e.type === 'hit').map(e => e.combo)) >= 3);
  });

  test(`${id}: jump kicks connect`, () => {
    assert.ok(count(play(ready({ ids, gap: 190 }), 'right+up:4 -:24 kick:2', '', 40), 'hit') >= 1);
  });

  test(`${id}: every special connects from its own distance`, () => {
    const gaps = { max: [260, 170, 70], brady: [260, 170, 50], jon: [230, 170, 80] }[id];
    for (const [i, keys] of ['special:2', 'right+special:2', 'down+special:2'].entries()) {
      const m = ready({ ids, gap: gaps[i] }), events = play(m, keys, '', 110);
      assert.equal(count(events, 'special'), 1, keys);
      assert.ok(count(events, 'hit') >= 1, `${keys} at ${gaps[i]} missed`);
    }
  });

  test(`${id}: the super takes a full bar and a big bite`, () => {
    for (const gap of [70, 200, 330]) {
      const m = ready({ ids, gap }); m.fighters[0].meter = METER.super;
      const events = play(m, 'super:2', '', 330);
      assert.equal(count(events, 'super'), 1);
      assert.ok(hurtBy(m) > 240, `only ${hurtBy(m)} at ${gap}`);
      assert.ok(m.fighters[0].meter < 10);
      for (const f of m.fighters) assert.equal(f.state, 'free', `${f.id} is stuck in ${f.state}`);
    }
  });

  test(`${id}: no super without a full bar`, () => {
    const m = ready({ ids }); m.fighters[0].meter = METER.super - 1;
    assert.equal(count(play(m, 'super:2', '', 60), 'super'), 0);
  });

  test(`${id}: powering up takes half a bar and wears off`, () => {
    const m = ready({ ids, gap: 400 }), f = m.fighters[0]; f.meter = 60;
    const events = play(m, 'power:2', '', 60);
    assert.equal(count(events, 'transform'), 1);
    assert.ok(f.powered && f.meter < 11);
    assert.equal(count(play(m, '', '', POWER_TICKS), 'powerdown'), 1);
    assert.ok(!f.powered);
  });
}

test('Brady makes people kneel, but not twice in a row', () => {
  const m = ready({ ids: ['brady', 'max'], gap: 170 });
  const events = play(m, 'right+special:2 -:60 right+special:2', '', 60);
  assert.equal(count(events, 'bow'), 1);
  assert.equal(count(events, 'hit'), 2);
});

test('Ascend carries people up through all three hits', () => {
  for (const id of ['max', 'brady', 'jon']) {
    const m = ready({ ids: ['brady', id], gap: 70 });
    assert.equal(count(play(m, 'down+special:2', '', 110), 'hit'), 3, id);
  }
});

test('in God Mode Brady heals and his wave crosses the screen', () => {
  const m = ready({ ids: ['brady', 'max'], gap: 500 }), f = m.fighters[0];
  assert.equal(count(play(m, 'right+special:2', '', 100), 'bow'), 0);
  f.hp = 500; f.meter = 50;
  const events = play(m, 'power:2 -:60 right+special:2', '', 100);
  assert.equal(count(events, 'bow'), 1);
  assert.ok(f.hp > 530);
});

test('Judgment Day puts the opponent on their knees first', () => {
  const m = ready({ ids: ['brady', 'max'], gap: 260 }); m.fighters[0].meter = 100;
  play(m, 'super:2', '', 60);
  assert.equal(m.fighters[1].state, 'bow');
});

test('Jon reels people in', () => {
  const m = ready({ ids: ['jon', 'max'], gap: 250 });
  const events = play(m, 'special:2', '', 70);
  assert.equal(count(events, 'hooked'), 1);
  assert.equal(count(events, 'landed'), 1);
  assert.ok(Math.abs(m.fighters[0].x - m.fighters[1].x) < 110);
});

test('the heavy line goes further and through a raised guard', () => {
  for (const [power, guard, hooked] of [[0, '-:80', 0], [400, '-:80', 1]]) {
    const m = ready({ ids: ['jon', 'max'], gap: 500 }); m.fighters[0].power = power;
    assert.equal(count(play(m, 'special:2', guard, 70), 'hooked'), hooked, 'far');
  }
  for (const [power, hooked] of [[0, 0], [400, 1]]) {
    const m = ready({ ids: ['jon', 'max'], gap: 220 }); m.fighters[0].power = power;
    assert.equal(count(play(m, 'special:2', 'right:80', 0), 'hooked'), hooked, 'blocking');
  }
});

test('Catch of the Day hooks first, then the fish lands', () => {
  const m = ready({ ids: ['jon', 'brady'], gap: 240 }); m.fighters[0].meter = 100;
  const events = play(m, 'super:2', '', 330), order = ['super', 'hooked', 'splash', 'quake'].map(t => events.findIndex(e => e.type === t));
  assert.ok(order.every((n, i) => n >= 0 && (i === 0 || n > order[i - 1])), String(order));
});

test('Race Mode shrugs off a hit without stopping', () => {
  const m = ready({ ids: ['max', 'jon'], gap: 80 }), f = m.fighters[0]; f.power = 300;
  const events = play(m, '-:20', 'punch:2 -:20');
  assert.equal(count(events, 'armor'), 1);
  assert.equal(f.state, 'free');
  assert.ok(f.hp < f.stats.hp);
});

test('Swim Bike Run hits three times, and three times into a guard', () => {
  for (const [guard, kind] of [['', 'hit'], ['right:260', 'block']]) {
    for (const gap of [90, 260]) {
      const m = ready({ ids: ['max', 'jon'], gap }), [f, foe] = m.fighters; f.meter = 100;
      const events = play(m, 'super:2', guard, 260);
      assert.equal(count(events, kind), 3, `${kind} from ${gap}`);
      assert.equal(f.state, 'free');
      assert.ok(kind === 'hit' ? foe.hp < 760 : foe.hp > 940, String(foe.hp));
    }
  }
});

test('Max gets off his bike, and the empty bike hurts nobody', () => {
  const m = ready({ ids: ['max', 'jon'], gap: 480 });
  play(m, 'right+special:2', '', 44);
  assert.ok(m.shots.some(s => s.type === 'bike'));
  const events = play(m, '', '', 60);
  assert.equal(count(events, 'hit'), 0);
  assert.equal(m.shots.length, 0);
});

test('two wheels smash each other', () => {
  const events = play(ready({ ids: ['max', 'max'], gap: 330 }), 'special:2', 'special:2 -:90');
  assert.equal(count(events, 'clash'), 1);
  assert.equal(count(events, 'hit'), 0);
});

test('Fly Cast snags someone out of the air', () => {
  let snagged = 0;
  for (let wait = 6; wait < 30; wait += 2) snagged += count(play(ready({ ids: ['jon', 'max'], gap: 210 }), `-:${wait} down+special:2`, 'left+up:4 -:80'), 'hooked');
  assert.ok(snagged >= 1);
});

test('specials cancel a normal that connected, and only then', () => {
  const near = ready({ gap: 74 }), far = ready({ gap: 260 });
  play(near, 'punch:2 -:9 right+special:2', '', 6); assert.equal(near.fighters[0].move?.name, 'BIKE CHARGE');
  play(far, 'punch:2 -:4 right+special:2', '', 1); assert.notEqual(far.fighters[0].move?.name, 'BIKE CHARGE');
});
