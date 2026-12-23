// The ground giving way (v2.85, Return to Aethel). Pure logic, no DOM: which cells of a walkable place fall, in what order,
// and what is left. The one promise it makes: there is always a way ahead. Every cell knows how many steps it is from the
// safe end, cells far from it go first, and a cell never falls before the ones behind it are due.
import { buildGrid, isSolid } from './hubZones.js';

const key = (x, z) => x + ',' + z;
const noise = (x, z) => { const s = Math.sin(x * 91.7 + z * 57.3) * 24634.6345; return s - Math.floor(s); };
export const RAGGED = 1.8;   // how much earlier than its turn a cell may go, so the edge looks torn
export const SHAKE = 2.6;    // a cell shakes this many steps before it falls

// Steps from `to` over walkable cells (4 directions). `holes` = cells to walk around. -> Map "x,z" -> steps
export function stepsFrom(grid, to, holes = []) {
  const shut = new Set(holes.map(([x, z]) => key(x, z))), d = new Map([[key(to[0], to[1]), 0]]), q = [[to[0], to[1]]];
  for (let i = 0; i < q.length; i++) {
    const [x, z] = q[i], n = d.get(key(x, z)) + 1;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(x + a, z + b); if (d.has(k) || shut.has(k) || isSolid(grid, x + a, z + b)) continue; d.set(k, n); q.push([x + a, z + b]); }
  }
  return d;
}
// flee = { to: [x, z], keep, holes: [{ at, cells }] }. A hole opens in front of you once you are `at` steps from the end.
export function createCollapse(grid, flee) {
  const holes = (flee.holes || []).flatMap((h) => h.cells), steps = stepsFrom(grid, flee.to, holes);
  const all = stepsFrom(grid, flee.to), cells = [];
  for (const [k, n] of all) { const [x, z] = k.split(',').map(Number), own = steps.get(k); cells.push({ x, z, k, n: own === undefined ? n : own, due: (own === undefined ? n : own) + noise(x, z) * RAGGED, hole: own === undefined }); }
  const far = Math.max(...cells.map((c) => c.n));
  return {
    cells, far, steps: (x, z) => { const k = key(Math.floor(x), Math.floor(z)); return steps.has(k) ? steps.get(k) : all.has(k) ? all.get(k) : null; },
    // `front` = everything due at or beyond it is gone. Safe cells never go.
    falls: (c, front) => c.n > flee.keep && c.due >= front, shakes: (c, front) => c.n > flee.keep && c.due >= front - SHAKE,
    // How fast the edge comes, by how far ahead you are: it hurries after a fast runner and holds its breath for a slow one.
    speed: (ahead) => (ahead > 11 ? 9 : ahead > 7 ? 6 : ahead > 3.5 ? 4.6 : 3)
  };
}
// Every cell that is gone once the run is over (zoneView turns them into water).
const memo = new WeakMap();
export function sunkCells(zone) {
  if (!memo.has(zone)) { const c = createCollapse(buildGrid({ ...zone, npcs: [], caches: [] }), zone.sink); memo.set(zone, c.cells.filter((q) => q.n > zone.sink.keep).map((q) => [q.x, q.z, '~'])); }
  return memo.get(zone);
}
