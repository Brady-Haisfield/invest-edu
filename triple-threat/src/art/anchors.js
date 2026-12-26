/** Where a fighter's hands, feet, head and body are in a pose. The rules hit and aim with these. */
import { mat, solve } from './rig.js';

const RAD = Math.PI / 180;

/** Proportions used both by the rules and by the 3D sculpting that produced the drawings. */
export const BUILDS = {
  max: { base: { bones: { shoulder: 25.5 }, neck: 8 }, power: { bones: { shoulder: 27.5 }, neck: 8.5 } },
  brady: { base: { bones: { shoulder: 24 }, neck: 8 }, power: { bones: { shoulder: 24 }, neck: 8 } },
  jon: { base: { bones: { shoulder: 25 }, neck: 8 }, power: { bones: { shoulder: 25 }, neck: 8 } },
};

/**
 * @returns {Record<string, number[]>} points in the fighter's own space:
 *   nh/fh near and far hand, nf/ff feet, hd head, ch chest, hip, tip of the fishing rod and lip of the can when one is held
 */
export function anchorsOf(build, ps) {
  const j = solve(ps, build), { near, far, HC, headTurn } = j, a = headTurn * RAD;
  const world = p => (j.whole ? mat.apply(j.whole, p) : [p[0], p[1]]);
  const out = {
    nh: world(near.W), fh: world(far.W), nf: world(near.A), ff: world(far.A),
    hd: world([HC[0] - Math.sin(a) * 16, HC[1] + Math.cos(a) * 16]), ch: world(j.beside(0.7, 0)), hip: world(j.P),
  };
  if (ps.prop?.type === 'rod') {
    const { W, E } = near, grip = Math.atan2(W[1] - E[1], W[0] - E[0]), rod = ps.prop.ang * RAD, bow = ps.prop.bow || 0;
    out.tip = world([
      W[0] + Math.cos(grip) * 7 + Math.cos(rod) * ps.prop.len - Math.sin(rod) * bow,
      W[1] + Math.sin(grip) * 7 + Math.sin(rod) * ps.prop.len + Math.cos(rod) * bow]);
  }
  if (ps.prop?.type === 'can') {
    const { W, E } = near, grip = Math.atan2(W[1] - E[1], W[0] - E[0]), can = ps.prop.ang * RAD;
    out.lip = world([W[0] + Math.cos(grip) * 9 + Math.cos(can) * 9, W[1] + Math.sin(grip) * 9 + Math.sin(can) * 9]);
  }
  return out;
}
