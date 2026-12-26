/**
 * Animation timelines, in ticks (60 per second).
 *
 * K(pose, ticks, options) is a key pose. `tw: n` adds n in-between drawings on
 * the way into it. `hit` marks the ticks where the move connects, `go` marks
 * the tick where something is released (a wheel, a cast, a bolt).
 */
import { blend, pose } from './rig.js';
import { lookupPose, idlePose, hoverPose, walkPose, runPose, ridePose, crawlPose, sprintPose, TACKLE } from './poses.js';

const K = (p, t, o = {}) => ({ p, t, ...o });
const cycle = (n, t, make, o = {}) => Object.assign(Array.from({ length: n }, (_, i) => K(make(i / n), t, o)), { loop: true });
const loop = keys => Object.assign(keys, { loop: true });
/** Drawings are spread over however long the state lasts (hit stun, block stun). */
const fit = keys => Object.assign(keys, { fit: true });
const spin = (name, n, t, from, step) => id => loop(Array.from({ length: n }, (_, i) => K(pose({ rot: from + step * i }, lookupPose(id, name)), t)));

const BODY = {
  idle: id => cycle(12, 4, u => idlePose(id, u)),
  walkF: id => cycle(12, 2, u => walkPose(id, u)),
  walkB: id => cycle(16, 2, u => walkPose(id, 1 - u)),
  crouchIn: [K('squat', 3)],
  crouch: id => cycle(6, 6, u => {
    const c = lookupPose(id, 'crouch'), d = Math.sin(u * Math.PI * 2);
    return pose({ p: [c.p[0], c.p[1] - 0.7 + d * 0.8], na: [c.na[0], c.na[1] - d], fa: [c.fa[0], c.fa[1] - d * 1.2] }, c);
  }),
  jumpIn: [K('squat', 4)],
  rise: [K('rise', 6), K(blend(lookupPose('', 'rise'), lookupPose('', 'peak'), 0.45), 60, { tw: 2, tt: 3 })],
  peak: [K('peak', 60)],
  fall: [K(blend(lookupPose('', 'peak'), lookupPose('', 'drop'), 0.6), 3), K('drop', 60, { tw: 1, tt: 3 })],
  flip: spin('tuck', 16, 2, 0, -22.5),
  land: [K('squat', 4), K('stance', 2, { tw: 1 })],
  dashF: [K('dash', 9, { tw: 1 }), K('stance', 2, { tw: 1 })],
  dashB: [K('hop', 10, { tw: 1 }), K('stance', 2, { tw: 1 })],

  jab: [K('jab0', 3), K('jab1', 4, { hit: true }), K('jab1', 2), K('jab0', 3, { tw: 1 })],
  cross: [K('cross0', 4), K('cross1', 5, { hit: true, tw: 1 }), K('cross1', 4), K('stance', 2, { tw: 3 })],
  heavy: [K('heavy0', 7, { tw: 2 }), K('heavy1', 5, { hit: true }), K('heavy1', 9), K('stance', 2, { tw: 3 })],
  low: [K('low0', 3), K('low1', 4, { hit: true }), K('low0', 5, { tw: 1 })],
  kick: [K('kick0', 5, { tw: 1 }), K('kick1', 5, { hit: true, tw: 1 }), K('kick1', 4), K('kick0', 3, { tw: 1 }), K('stance', 2, { tw: 1 })],
  lunge: [K('lunge0', 6, { tw: 1 }), K('lunge1', 6, { hit: true, tw: 1 }), K('lunge1', 5), K('lunge0', 4, { tw: 1 }), K('stance', 2, { tw: 1 })],
  sweep: [K('sweep0', 5), K('sweep1', 5, { hit: true, tw: 1 }), K('sweep1', 7), K('crouch', 3, { tw: 2 })],
  airpunch: [K('airpunch0', 4), K('airpunch1', 12, { hit: true, tw: 1 }), K('airpunch1', 60)],
  airkick: [K('airkick0', 4), K('airkick1', 16, { hit: true, tw: 1 }), K('airkick1', 60)],
  grab: [K('grab', 3, { tw: 1 }), K('grab', 3, { hit: true }), K('grab', 9), K('stance', 2, { tw: 3 })],
  toss: [K('grab', 8), K('heave', 8, { tw: 2 }), K('toss', 3, { go: true, tw: 1 }), K('toss', 13), K('stance', 2, { tw: 3 })],

  guard: [K('guard', 60)],
  guardHit: fit([K('guardHit', 3), K('guard', 1, { tw: 1 })]),
  guardLow: [K('guardLow', 60)],
  guardLowHit: fit([K('guardLowHit', 3), K('guardLow', 1, { tw: 1 })]),
  hitHigh: fit([K('hitHigh', 5), K('stance', 1, { tw: 2, ease: 1 })]),
  hitGut: fit([K('hitGut', 5), K('stance', 1, { tw: 2, ease: 1 })]),
  hitLow: fit([K('hitLow', 5), K('crouch', 1, { tw: 2, ease: 1 })]),
  stagger: fit([K('hitHigh', 1), K('knockback', 6, { tw: 1 }), K('stance', 1, { tw: 3, ease: 1 })]),
  launch: [K('launch', 7), K('sail', 60, { tw: 2, tt: 4 })],
  crash: [K('crash', 5)],
  lying: [K('lying', 60)],
  getup: [K('rollup', 5, { tw: 1 }), K('kneel', 5, { tw: 2 }), K('stance', 2, { tw: 2 })],
  tumble: spin('tumble', 12, 2, 0, 30),

  hooked: loop([K('hooked', 4), K(pose({ na: [-42, -12], fa: [-20, -24], nl: [-42, 6, -58], fl: [-22, 4, -40] }, lookupPose('', 'hooked')), 4)]),
  shock: loop([
    K('shock', 3), K(pose({ xray: true }, lookupPose('', 'shock')), 3),
    K(pose({ na: [-50, 10], fa: [44, 28], nl: [-22, 9, -40], fl: [32, 5, -24] }, lookupPose('', 'shock')), 3),
    K(pose({ na: [-50, 10], fa: [44, 28], nl: [-22, 9, -40], fl: [32, 5, -24], xray: true }, lookupPose('', 'shock')), 3)]),
  bowIn: [K('awe', 9, { tw: 1 }), K('drop1', 7, { tw: 2 })],
  bow: loop([K('worship', 8, { tw: 1, tt: 3 }), K('bow', 13, { tw: 2, tt: 3 }), K('worship', 0, { tw: 1, tt: 3 })]),
  bowOut: [K('kneel', 5, { tw: 1 }), K('stance', 2, { tw: 2 })],
  slump: [K('slump', 60, { tw: 3, tt: 4 })],
  drink: [K('can', 9, { tw: 2 }), K('gulp', 9, { tw: 3 }), K(pose({ hd: [-1, 0, -32], na: [12, 17], prop: { type: 'can', ang: 222 } }, lookupPose('', 'gulp')), 9), K('gulp', 9), K(pose({ hd: [-1, 0, -32], na: [12, 17], prop: { type: 'can', ang: 222 } }, lookupPose('', 'gulp')), 9), K('call', 200, { tw: 3, go: true })],
};

/** Froth Bros Unite, for whoever flies in to help; he comes as he is, without a power-up. */
const HELPER = {
  swoop: loop([K('swoop', 5), K(pose({ p: [-6, 76], fa: [58, 24], nl: [-84, 44, -80], fl: [-72, 48, -76] }, lookupPose('', 'swoop')), 5)]),
  pour: [K('pour', 60, { tw: 4 })],
  cheers: [K('cheers', 60, { tw: 4, tt: 3 })],
};

const MOVES = {
  max: {
    special1: [K('toss0', 8, { tw: 3 }), K('toss1', 3, { go: true, tw: 1, tt: 1 }), K('toss1', 11), K('stance', 2, { tw: 4 })],
    special2: [K('mount', 3, { tw: 2 })],
    rush: () => cycle(9, 2, ridePose, { hit: true }),
    rushEnd: [K('dismount', 7), K('stance', 2, { tw: 4 })],
    special3: [K('fly0', 3, { tw: 1 }), K('fly1', 2, { go: true, tw: 1, tt: 1 }), K('fly2', 8, { hit: true, tw: 2, tt: 1 }), K('fly3', 6, { tw: 2 }), K('squat', 3, { tw: 1 }), K('stance', 2, { tw: 2 })],
    super: [K('dive0', 12, { tw: 3 }), K('dive1', 6, { go: true, tw: 3, tt: 1 })],
    crawl: () => cycle(12, 2, crawlPose),
    sprint: () => cycle(10, 2, sprintPose),
    finish: [K('kickoff', 3, { tw: 1 }), K('flykick', 10, { hit: true, tw: 2, tt: 1 }), K('squat', 6, { tw: 2 }), K('stance', 2, { tw: 3 })],
    power: [K('gear0', 8, { tw: 2 }), K('gear1', 26, { tw: 2 }), K('stance', 2, { tw: 3 })],
    win: [K('intro', 14, { tw: 2 }), K('gear1', 7, { tw: 2 }), K('win', 90, { tw: 2 })],
    intro: [K('intro', 20), K(pose({ p: [0, 89.5], fa: [16, -16], hd: [0, 0, 14] }, lookupPose('max', 'intro')), 8, { tw: 1 }), K('intro', 16), K('stance', 2, { tw: 4 })],
  },
  brady: {
    special1: [K('bolt0', 10, { tw: 3 }), K('bolt1', 4, { go: true, tw: 1, tt: 1 }), K('bolt1', 14), K('stance', 2, { tw: 4 })],
    special2: [K('decree0', 9, { tw: 3 }), K('decree1', 8, { hit: true, go: true, tw: 1, tt: 1 }), K('decree1', 12), K('stance', 2, { tw: 4 })],
    special3: [K('ascend0', 5, { tw: 1 })],
    ascend: loop([K('ascend1', 4, { hit: true }), K(pose({ na: [-37, 42], fa: [41, 42], sway: 0.6 }, lookupPose('brady', 'ascend1')), 4, { hit: true })]),
    super: [K('ascend0', 6, { tw: 2 }), K('float', 26, { tw: 3 }), K('smite', 8, { hit: true, go: true, tw: 1 }), K('smite', 34), K('stance', 2, { tw: 4, tt: 3 })],
    power: [K('ascend0', 8, { tw: 2 }), K('float', 28, { tw: 2 }), K('stance', 2, { tw: 3 })],
    win: [K('intro', 14, { tw: 2 }), K('win', 90, { tw: 3 })],
    intro: [K('intro', 34), K('stance', 2, { tw: 5, tt: 3 })],
  },
  jon: {
    special1: [K('cast0', 7, { tw: 3 }), K('cast1', 3, { go: true, tw: 1, tt: 1 }), K('cast1', 3)],
    hold: loop([K('hold', 5), K(pose({ p: [4, 77], na: [42, -11] }, lookupPose('jon', 'hold')), 5)]),
    reel: loop([K('reel0', 4), K('reel1', 4)]),
    castEnd: [K('hold', 4), K('stance', 2, { tw: 4 })],
    special2: [K(TACKLE, 6, { tw: 2 })],
    rush: () => cycle(9, 2, u => runPose(TACKLE, u), { hit: true }),
    rushEnd: [K(TACKLE, 6), K('stance', 2, { tw: 4 })],
    special3: [K('fly0', 4, { tw: 1 }), K('fly1', 9, { hit: true, go: true, tw: 1, tt: 1 }), K('fly1', 10), K('stance', 2, { tw: 4 })],
    flySlam: [K('fly1', 6), K('fly2', 5, { go: true, tw: 2 }), K('fly2', 12), K('stance', 2, { tw: 3 })],
    super: [K('cast0', 9, { tw: 3 }), K('cast1', 3, { go: true, tw: 1, tt: 1 }), K('cast1', 3)],
    yank: [K('reel1', 8), K('yank', 60, { tw: 2 })],
    power: [K('intro', 6, { tw: 2 }), K('raise', 28, { tw: 2 }), K('stance', 2, { tw: 3 })],
    win: [K('intro', 12, { tw: 2 }), K('win', 90, { tw: 3 })],
    intro: [K('intro', 30), K('stance', 2, { tw: 5, tt: 3 })],
  },
};

/** Brady floats instead of standing while God Mode is on. */
const GOD = {
  idle: () => cycle(12, 5, u => hoverPose(u)),
  walkF: () => cycle(8, 4, u => pose({ ln: 12, sway: 0.9, nl: [-26, 16, -56], fl: [-6, 24, -52] }, hoverPose(u))),
  walkB: () => cycle(8, 4, u => pose({ ln: -10, sway: -0.2, nl: [-2, 14, -44], fl: [18, 20, -40] }, hoverPose(u))),
};

const smooth = k => k * k * (3 - 2 * k);

/**
 * Expand every animation of a fighter into drawings.
 * @returns {Record<string, {loop:boolean, fit:boolean, frames:{ps:object, t:number, hit:boolean, go:boolean}[]}>}
 */
export function buildAnims(id, variant = 'base') {
  const table = { ...BODY, ...MOVES[id], ...(variant === 'base' ? HELPER : {}), ...(id === 'brady' && variant === 'power' ? GOD : {}) };
  const out = {};
  for (const [name, def] of Object.entries(table)) {
    const keys = typeof def === 'function' ? def(id) : def;
    const frames = [];
    let prev = keys.loop ? resolve(id, keys[keys.length - 1].p) : startPose(id, name);
    keys.forEach(({ p, t, tw = 0, tt = 2, hit = false, go = false, ease }) => {
      const ps = resolve(id, p);
      for (let i = 1; i <= tw; i++) {
        const k = i / (tw + 1);
        frames.push({ ps: blend(prev, ps, ease ? k : smooth(k)), t: tt, hit: false, go: false });
      }
      if (t) frames.push({ ps, t, hit, go });
      prev = ps;
    });
    out[name] = { loop: !!keys.loop, fit: !!keys.fit, frames };
  }
  return out;
}

const resolve = (id, p) => lookupPose(id, p);

/** Pose a one-shot animation blends out of. */
function startPose(id, name) {
  const from = {
    low: 'crouch', sweep: 'crouch', guardLow: 'crouch', guardLowHit: 'crouch', getup: 'lying', bowOut: 'bow', flySlam: 'fly1',
    airpunch: 'peak', airkick: 'peak', pour: 'swoop', cheers: 'pour', yank: 'reel1', rushEnd: 'stance', finish: 'kickoff', launch: 'knockback', toss: 'grab',
  }[name] || 'stance';
  return lookupPose(id, from);
}
