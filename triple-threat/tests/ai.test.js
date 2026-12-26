/** The computer fights fair, fights to the end, and gets better level by level. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Brain, LEVELS } from '../src/game/ai.js';
import { Match } from '../src/game/match.js';
import { FIGHTERS } from '../src/game/rules.js';

function fight(ids, levels, seed) {
  const m = new Match({ ids, seed }), brains = levels.map((l, i) => new Brain(l, seed * 7 + i));
  let ticks = 0; const seen = new Set();
  while (m.phase !== 'over' && ticks++ < 40000) for (const e of m.step(m.fighters.map((f, i) => brains[i].next(m, f)))) if (['special', 'super', 'transform', 'grab', 'block'].includes(e.type)) seen.add(e.type + (e.who?.id ?? ''));
  return { m, ticks, seen };
}

test('every pairing plays to the end at every level', () => {
  for (const level of Object.keys(LEVELS)) for (const a of FIGHTERS) for (const b of FIGHTERS) {
    const { m, ticks } = fight([a, b], [level, level], 11);
    assert.equal(m.phase, 'over', `${a} ${b} ${level}`); assert.ok(ticks < 60 * 60 * 6);
  }
});

test('it uses everything a fighter has', () => {
  const seen = new Set(); for (let s = 1; s <= 6; s++) for (const x of fight([FIGHTERS[s % 3], FIGHTERS[(s + 1) % 3]], ['normal', 'normal'], s).seen) seen.add(x);
  for (const id of FIGHTERS) for (const what of ['special', 'super', 'transform', 'grab']) assert.ok(seen.has(what + id), `${id} never used ${what}`);
});

test('a better level beats a worse one', () => {
  for (const [weak, strong] of [['easy', 'normal'], ['normal', 'hard']]) {
    let wins = 0; for (let s = 1; s <= 15; s++) if (fight([FIGHTERS[s % 3], FIGHTERS[s % 3]], [weak, strong], s).m.winner?.side === 1) wins++;
    assert.ok(wins >= 12, `${strong} won only ${wins} of 15`);
  }
});

test('no fighter is hopeless', () => {
  const wins = { max: 0, brady: 0, jon: 0 }, played = 24;
  for (let s = 1; s <= played; s++) for (const ids of [['max', 'brady'], ['brady', 'jon'], ['jon', 'max']]) { const w = fight(ids, ['normal', 'normal'], s + 100).m.winner; if (w) wins[w.id]++; }
  for (const [id, n] of Object.entries(wins)) assert.ok(n > played * 2 * 0.3 && n < played * 2 * 0.7, `${id} won ${n} of ${played * 2}`);
});
