// v2.251 (Justin 2026-12-31: "spread out players for cut scenes, shouldn't be overlapping"): where everybody stands in a talk scene.
// Pure. The city camera looks along the diagonal, so two people can be a whole step apart and still cover each other on the
// screen: distances here are measured the way the camera sees them (`cover`), not on the floor.
import { isSolid, findPath, moveCircle } from './hubZones.js';

export const STAGE = { wide: 1.25, tall: 1.65, reach: 3.2, near: 1.7 };   // a figure on the screen in cells; how far a companion may go, and where they like to be
const R2 = Math.SQRT1_2, LEAN = 0.63;   // LEAN = how much of a step away from the camera is seen as height (CAM_DIR in explore.js)
export const seen = (a) => ({ u: (a.x - a.z) * R2, v: (a.x + a.z) * R2 * LEAN });
// 0 = side by side with air between them, 1 = one exactly behind the other.
export function cover(a, b) { const p = seen(a), q = seen(b); return Math.max(0, 1 - Math.abs(p.u - q.u) / STAGE.wide) * Math.max(0, 1 - Math.abs(p.v - q.v) / STAGE.tall); }
export const covered = (a, list) => list.reduce((s, b) => s + cover(a, b), 0);

const cell = (p) => ({ x: Math.floor(p.x), z: Math.floor(p.z) });
const fits = (grid, p) => { if (isSolid(grid, p.x, p.z)) return false; for (const [dx, dz] of [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]]) if (isSolid(grid, p.x + dx, p.z + dz)) return false; return true; };
// The way there as points; the last one is the exact spot (which may be a chair, so not a free cell).
export function wayTo(grid, from, to) {
  if (Math.hypot(to.x - from.x, to.z - from.z) < 0.9 && !isSolid(grid, to.x, to.z)) { const p = moveCircle(grid, from, to.x - from.x, to.z - from.z, 0.2); if (Math.hypot(p.x - to.x, p.z - to.z) < 0.05) return [{ x: to.x, z: to.z }]; }
  const path = findPath(grid, cell(from), cell(to)); if (!path) return null;
  const pts = path.map((c) => ({ x: c.x + 0.5, z: c.z + 0.5 })); if (pts.length && !isSolid(grid, to.x, to.z)) pts.pop();
  return [...pts, { x: to.x, z: to.z }];
}
function best(grid, from, home, reach, cost) {
  let top = null, low = Infinity;
  for (let i = -Math.ceil(reach * 2); i <= reach * 2; i++) for (let j = -Math.ceil(reach * 2); j <= reach * 2; j++) {
    const p = { x: home.x + i / 2, z: home.z + j / 2 }; if (Math.hypot(i, j) / 2 > reach || !fits(grid, p)) continue;
    const c = cost(p); if (c < low - 1e-9 && wayTo(grid, from, p)) { low = c; top = p; }
  }
  return top;
}
// The player: stays, or takes a step or two aside when somebody covers them.
export function stagePlayer(grid, me, others) {
  if (covered(me, others) < 0.12) return null;
  const p = best(grid, me, me, 2, (q) => 8 * covered(q, others) + Math.hypot(q.x - me.x, q.z - me.z));
  return p && covered(p, others) < covered(me, others) - 0.05 ? p : null;
}
// The companions, one after the other. `keep` on a mate = the spot they already have; they stay there while it is still a good one.
export function stageMates(grid, me, mates, others) {
  const taken = [me, ...others], out = [];
  for (const m of mates) {
    let p = m.keep && Math.hypot(m.keep.x - me.x, m.keep.z - me.z) < STAGE.reach + 0.5 && covered(m.keep, taken) < 0.12 ? m.keep : null;
    if (!p) p = best(grid, m, me, STAGE.reach, (q) => {
      const d = Math.hypot(q.x - me.x, q.z - me.z), hid = isSolid(grid, q.x + 0.7, q.z + 0.7) ? 0.35 : 0;   // something stands between them and the camera
      return 8 * covered(q, taken) + 0.8 * Math.abs(d - STAGE.near) + 0.12 * Math.hypot(q.x - m.x, q.z - m.z) + hid;
    }) || { x: m.x, z: m.z };
    out.push(p); taken.push(p);
  }
  return out;
}
