/**
 * Which sounds go with which events of a match. Used by the game and by the
 * demo recorder, so both sound the same.
 *
 * A cue is { name, volume, rate, x, voice }: x = where in the world it happens,
 * voice = spoken by the announcer.
 */
const HITS = {
  punch: ['punch1', 'punch2', 'punch3'], kick: ['kick1', 'kick2'], special: ['heavy1', 'heavy2'], wheel: ['clang'], hook: ['hook'], wave: ['chime'],
  bolt: ['zap'], smite: ['zap'], fish: ['heavy1', 'slap'],
};
const SPECIALS = { 'DISC WHEEL': 'throw', 'BIKE CHARGE': 'bike', BUTTERFLY: 'lift', THUNDERBOLT: 'spark', 'BOW DOWN': 'wave', ASCEND: 'rise', 'CAST AND HOOK': 'cast', TACKLE: 'charge', 'FLY CAST': 'whip' };
const POWERS = { max: 'powerMax', brady: 'powerBrady', jon: 'powerJon' };
const SUPERS = { max: 'swimBikeRun', brady: 'judgmentDay', jon: 'catchOfTheDay' }, POWER_WORDS = { max: 'raceMode', brady: 'godMode', jon: 'heavyLine' };

let turn = 0;
/** Never the same punch twice in a row. */
const vary = list => list[turn++ % list.length];
const at = (name, x, volume = 1, rate = 1) => ({ name, x, volume, rate });
const say = name => ({ name, voice: true });

/** @type {Record<string, (e:object)=>object[]>} */
const CUES = {
  round: e => [say(e.final ? 'finalRound' : `round${Math.min(e.n, 5)}`)],
  fight: () => [say('fight'), at('gong', null, 0.7)],
  swing: e => [at(e.move.big ? 'swishBig' : 'swish', e.who.x, e.move.big ? 0.7 : 0.55, 0.94 + (turn++ % 5) * 0.03)],
  special: e => [at(SPECIALS[e.move.name] ?? 'swishBig', e.who.x)],
  super: e => [at('cutIn', null), say(SUPERS[e.who.id])],
  power: e => [at('gather', e.who.x)],
  transform: e => [at(POWERS[e.who.id], null), say(POWER_WORDS[e.who.id])],
  powerdown: e => [at('fade', e.who.x, 0.7)],
  hit: e => [at(vary(HITS[e.kind] ?? HITS.punch), e.x, e.big ? 1 : 0.85, e.big ? 0.94 : 1), ...(e.big && e.kind !== 'wheel' ? [at('thud', e.x, 0.8)] : [])],
  block: e => [at('block', e.x, 0.8)],
  armor: e => [at('clang', e.x, 0.7, 0.8), at('block', e.x, 0.8, 0.8)],
  shield: e => [at('glass', e.x)],
  clash: e => [at('clang', e.x, 1, 1.15)],
  shatter: e => [at('rubble', e.x, 0.6)],
  mark: e => [at('charge2', e.x, 0.5)],
  bolt: e => [at(e.big ? 'thunderBig' : 'thunder', e.x, e.big ? 1 : 0.85)],
  bow: e => [at('choir', e.who.x, 0.9), say('bowDown')],
  command: () => [at('choirBig', null)],
  castLine: e => [at('reel', e.who.x, 0.6)],
  hooked: e => [at('reel', e.who.x, 0.9, 1.25)],
  quake: e => [at(e.size > 10 ? 'quakeBig' : 'quake', e.x)],
  splash: e => [at('splash', e.x)],
  surge: e => [at('splash', e.who.x, 0.9, 1.1)],
  pillar: e => [at('pillar', e.who.x, 0.9)],
  rush: e => [at('dash', e.who.x, 0.9, 0.85), ...(e.who.id === 'max' && e.who.state === 'triathlon' ? [at('bike', e.who.x)] : [])],
  dash: e => [at('dash', e.who.x, 0.5)],
  jump: e => [at('jump', e.who.x, 0.45)],
  land: e => [at('step', e.who.x, 0.5)],
  crash: e => [at('fall', e.who.x, 0.9)],
  grab: e => [at('grab', e.who.x, 0.8)],
  drop: e => [at('drop', null, 0.6), ...(e.kind === 'can' ? [at('chime', e.x, 0.8, 0.8)] : [])],
  froth: e => [at('canOpen', e.who.x), at('cutIn', null, 0.8), say('frothBros')],
  gulp: e => [at('gulp', e.who.x, 1, 0.94 + (turn++ % 3) * 0.06)],
  call: e => [at('rise', e.who.x, 0.8, 1.2)],
  swoop: e => [at('dash', e.who.x, 1, 0.6), at('swishBig', null, 0.8, 0.7)],
  pour: e => [at('pour', e.to.x)],
  melt: e => [at('melt', e.who.x)],
  melted: e => [at('slap', e.who.x, 0.9, 0.7), at('splash', e.who.x, 0.8, 0.8)],
  pickup: () => [at('pickup', null, 0.8)],
  tick: () => [at('tick', null, 0.7)],
  timeup: () => [at('gong', null, 0.8), say('timeUp')],
  ko: e => [at('ko', null), say(e.both ? 'doubleKo' : 'ko')],
  winner: e => [say(e.perfect ? 'perfect' : e.who ? `${e.who.id}Wins` : 'draw')],
};

/** @returns {{name:string, volume?:number, rate?:number, x?:number|null, voice?:boolean}[]} */
export const cuesFor = e => CUES[e.type]?.(e) ?? [];
