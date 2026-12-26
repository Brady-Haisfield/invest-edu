/** Everything the code asks for is really in the assets folder. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { cuesFor } from '../src/audio/cues.js';
import { MOVES } from '../src/game/moves.js';
import { FIGHTERS, ROSTER } from '../src/game/rules.js';

const asset = name => new URL(`../assets/${name}`, import.meta.url), json = name => JSON.parse(readFileSync(asset(name), 'utf8'));
const sounds = json('sound/index.json');

test('every sound in the list has a file, and the loops are sane', () => {
  for (const name of sounds.clips) assert.ok(statSync(asset(`sound/${name}.mp3`)).size > 300, name);
  for (const name of ['title', 'gym', 'temple', 'dock', 'win']) assert.ok(existsSync(asset(`sound/music-${name}.mp3`)), name);
  for (const [name, [start, end]] of Object.entries(sounds.music)) assert.ok(start > 0 && end > start + 20, name);
});

test('every event of a match has sounds that exist', () => {
  const people = FIGHTERS.map(id => ({ id, x: 500, name: ROSTER[id].name })), known = new Set(sounds.clips);
  const types = ['round', 'fight', 'swing', 'special', 'super', 'power', 'transform', 'powerdown', 'hit', 'block', 'armor', 'shield', 'clash', 'shatter', 'mark', 'bolt', 'bow', 'command', 'castLine', 'hooked', 'quake', 'splash', 'surge', 'pillar', 'rush', 'dash', 'jump', 'land', 'crash', 'grab', 'drop', 'pickup', 'froth', 'gulp', 'call', 'swoop', 'pour', 'melt', 'melted', 'tick', 'timeup', 'ko', 'winner'];
  for (const type of types) for (const who of people) for (const move of Object.values(MOVES)) for (const kind of ['punch', 'kick', 'special', 'wheel', 'hook', 'wave', 'bolt', 'smite', 'fish']) for (const big of [false, true]) {
    const cues = cuesFor({ type, who, to: who, move, kind, big, n: 1, x: 500, size: big ? 16 : 6, both: big, final: big, perfect: big });
    assert.ok(cues.length, type);
    for (const cue of cues) assert.ok(known.has(cue.voice ? `say-${cue.name}` : cue.name), `${type}: ${cue.name}`);
  }
});

test('pictures: fighters, stages, things, portraits, fonts', () => {
  for (const id of FIGHTERS) for (const form of [id, `${id}-power`]) { assert.ok(existsSync(asset(`fighters/${form}.pack`)), form); for (const view of ['bust', 'roar', 'face']) assert.ok(existsSync(asset(`portraits/${form}-${view}.webp`)), `${form} ${view}`); }
  for (const id of ['dock', 'gym', 'temple']) for (const layer of ['far', 'floor', 'set']) assert.ok(existsSync(asset(`stages/${id}-${layer}.webp`)), `${id} ${layer}`);
  for (const font of ['anton', 'barlow-condensed-600', 'barlow-condensed-800']) assert.ok(existsSync(asset(`fonts/${font}.woff2`)), font);
});

test('every drawing is inside its pack and has a second outfit', () => {
  const index = json('fighters/index.json');
  for (const id of FIGHTERS) for (const form of [id, `${id}+`]) {
    const { draw, order, outfit } = index[form], file = form.replace('+', '-power'), last = draw.at(-1);
    assert.equal(last[0] + last[1], statSync(asset(`fighters/${file}.pack`)).size, form);
    assert.equal(outfit.length, draw.length, form);
    assert.equal(outfit.reduce((sum, size) => sum + size, 0), statSync(asset(`fighters/${file}-outfit.pack`)).size, `${form} outfit`);
    for (const [anim, list] of Object.entries(order)) for (const i of list) assert.ok(draw[i], `${form} ${anim} ${i}`);
  }
});
