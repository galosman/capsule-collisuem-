// Capsule Coliseum — exploration hub zones (v2.13). Pure data + grid helpers (no DOM, no Three.js), unit-testable.
// A zone is a grid of 1x1 cells built from rectangles, plus entities (wild encounters, caches, trader, NPCs, exits).
// Add Khemet / Azurea / the Cyber-District later as more entries in ZONES with their own `build` and `look`.
//
// Cell glyphs: '.' street  'D' danger-zone yard  'P' station platform  '=' footbridge   (walkable)
//              '#' tall building  'W' low wall + railing  'F' iron fence  '~' frozen canal  'G' locked gate
//              'R' locked station barrier  'T' trader stall  'L' gaslamp  'x' crate  'b' barrel
//              'c' capsule cache  'n' townsperson                                     (solid)

export const WALKABLE = new Set(['.', 'D', 'P', '=']);

const ASHFORD = {
  id: 'ashford', name: 'Ashford – Slum Sector 3', short: 'ASHFORD', theme: 'ashford', w: 34, h: 26,
  spawn: { x: 13.5, z: 8.5, face: 0 },
  // Each rect: [x0, z0, x1, z1, glyph] (inclusive). Later rects overwrite earlier ones.
  rects: [
    [0, 25, 33, 25, 'W'], [33, 0, 33, 25, 'W'],        // south + east edges: low wall, so nothing blocks the view
    [0, 0, 33, 1, '#'], [0, 0, 1, 24, '#'],              // north + west edges: tall brick terraces
    [4, 1, 6, 1, 'G'],                                   // Khemet Border Gate (north wall)
    [9, 2, 14, 4, '#'],                                  // "Slum Sector 3" hall
    [16, 4, 18, 5, 'T'],                                 // trader stall
    [23, 2, 32, 9, 'D'], [22, 2, 22, 10, 'F'], [22, 10, 32, 10, 'F'], [22, 5, 22, 6, 'D'],   // fenced wild yard
    [2, 17, 24, 19, '~'], [2, 16, 24, 16, 'F'], [10, 16, 13, 16, '.'], [11, 17, 12, 19, '='],   // canal + footbridge
    [30, 19, 32, 23, 'P'], [33, 20, 33, 22, 'R']        // Train to Azurea platform
  ],
  cells: [
    [3, 2, 'x'], [2, 4, 'x'], [3, 4, 'b'],              // NW cache nook
    [30, 11, 'x'], [30, 12, 'x'], [32, 13, 'x'],         // NE cache nook
    [3, 24, 'x'], [2, 22, 'b'],                          // SW cache nook
    [15, 4, 'b'], [19, 4, 'b'], [19, 5, 'x'],            // around the stall
    [7, 3, 'L'], [15, 7, 'L'], [21, 7, 'L'], [8, 11, 'L'], [17, 13, 'L'], [25, 14, 'L'], [5, 15, 'L'],
    [9, 21, 'L'], [20, 21, 'L'], [28, 17, 'L'], [14, 23, 'L'], [26, 8, 'L']
  ],
  encounters: [
    { id: 'ash-ember', type: 'flameDragon', x: 25.5, z: 4.5, name: 'Ember Pack', gold: 60,
      team: ['flameDragon', 'pyroclast', 'shadowFiend', 'forestGolem', 'seaSerpent'], blurb: 'A wild Flame Dragon and its pack.' },
    { id: 'ash-tide', type: 'seaSerpent', x: 30.5, z: 4.5, name: 'Canal Brood', gold: 80,
      team: ['seaSerpent', 'tidewarden', 'briarbow', 'ironKnight', 'wraith'], cards: [], blurb: 'A Sea Serpent that crawled out of the canal.' },
    { id: 'ash-enforcer', type: 'enforcer', x: 28.5, z: 7.5, name: 'Rogue Enforcer', gold: 120,
      team: ['enforcer', 'valkyrie', 'shadowFiend', 'forestGolem'], cards: [{ id: 'sharpened', level: 2 }, { id: 'vitality', level: 2 }, { id: 'bulwark', level: 1 }], blurb: 'An Enforcer gone rogue, with escorts.' },
    // v2.19 Quota humans: beat the gang and its leader joins your roster (`recruit`).
    { id: 'ash-scrappers', type: 'scrapper', x: 5.5, z: 21.5, name: 'Scrapper Gang', gold: 50, recruit: 'scrapper', human: true,
      team: ['scrapper', 'enforcerRecruit', 'seaSerpent', 'shadowFiend', 'briarbow'], cards: [], blurb: 'Slum scrappers guarding their turf. Win and one joins you.' },
    { id: 'ash-blackmarket', type: 'thug', x: 21.5, z: 13.5, name: 'Black Market Crew', gold: 90, recruit: 'thug', human: true,
      team: ['thug', 'bountyHunter', 'wraith', 'pyroclast', 'tidewarden'], cards: [{ id: 'sharpened', level: 1 }], blurb: 'A Thug and his hired gun. Win and the Thug works for you.' }
  ],
  caches: [
    { id: 'ash-c1', x: 2, z: 2, reward: { gold: 50 } },
    { id: 'ash-c2', x: 32, z: 11, reward: { card: true } },
    { id: 'ash-c3', x: 2, z: 24, reward: { gold: 80 } }
  ],
  trader: { x: 17.5, z: 5, face: 0, name: 'Bronze & Capsules', line: 'Gold for cards, friend. No refunds.' },
  npcs: [
    { id: 'n1', x: 7, z: 8, coat: 0x5b4636, hat: 0x2a2420, lines: ['Enforcers at the gate…', 'They say Khemet shut its border for good.'] },
    { id: 'n2', x: 17, z: 22, coat: 0x3d4a5c, hat: 0x6b2a2a, lines: ['Canal froze solid again.', 'Mind the ice by the bridge.'] },
    { id: 'n3', x: 25, z: 12, coat: 0x4a5236, hat: 0x26302a, lines: ['Wild capsules got loose in the yard.', 'Don’t go in that yard without a full squad.'] }
  ],
  exits: [
    { id: 'khemet', x: 5.5, z: 2.5, label: 'KHEMET BORDER GATE', msg: 'Khemet Border Gate — sealed by Enforcers. Coming soon.' },
    { id: 'azurea', x: 32, z: 21.5, label: 'TRAIN TO AZUREA', msg: 'Train to Azurea — the line is frozen. Coming soon.' }
  ],
  signs: [{ text: 'SLUM SECTOR 3', x: 11.5, z: 5, y: 2.3 }]
};

export const ZONES = { ashford: ASHFORD };
export const zoneOf = (id) => ZONES[id] || ASHFORD;

// Grid of single-character strings, rows indexed by z. Entities that block (caches, NPCs) are stamped in.
export function buildGrid(zone) {
  const g = Array.from({ length: zone.h }, () => Array(zone.w).fill('.'));
  for (const [x0, z0, x1, z1, ch] of zone.rects) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) g[z][x] = ch;
  for (const [x, z, ch] of zone.cells) g[z][x] = ch;
  for (const c of zone.caches) g[c.z][c.x] = 'c';
  for (const n of zone.npcs) g[n.z][n.x] = 'n';
  return g.map((r) => r.join(''));
}

export const cellAt = (grid, x, z) => (z < 0 || z >= grid.length || x < 0 || x >= grid[0].length ? '#' : grid[z][x]);
export const isSolid = (grid, x, z) => !WALKABLE.has(cellAt(grid, Math.floor(x), Math.floor(z)));

// Circle (radius r, in cells) vs solid cells.
function blocked(grid, x, z, r) {
  for (let cz = Math.floor(z - r); cz <= Math.floor(z + r); cz++)
    for (let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++) {
      if (!isSolid(grid, cx, cz)) continue;
      const nx = Math.max(cx, Math.min(x, cx + 1)), nz = Math.max(cz, Math.min(z, cz + 1));
      if ((x - nx) ** 2 + (z - nz) ** 2 < r * r - 1e-9) return true;
    }
  return false;
}
// Moves {x, z} by (dx, dz) with wall sliding: each axis is tried on its own. Returns the new position.
export function moveCircle(grid, pos, dx, dz, r = 0.3) {
  let { x, z } = pos;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.2));
  for (let i = 0; i < steps; i++) {
    const sx = dx / steps, sz = dz / steps;
    if (!blocked(grid, x + sx, z, r)) x += sx;
    if (!blocked(grid, x, z + sz, r)) z += sz;
  }
  return { x, z };
}

// A* over walkable cells, 8 directions, no cutting corners past solid cells. from/to are cell coordinates.
// If `to` is solid, heads for the nearest walkable cell next to it. Returns cell centres [{x, z}] (excluding the start) or null.
export function findPath(grid, from, to, maxNodes = 4000) {
  const W = grid[0].length, H = grid.length, walk = (x, z) => !isSolid(grid, x, z);
  let tx = to.x, tz = to.z;
  if (!walk(tx, tz)) {
    let best = null, bd = Infinity;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const x = tx + dx, z = tz + dz;
      if (!walk(x, z)) continue;
      const d = (x - from.x) ** 2 + (z - from.z) ** 2;
      if (d < bd) { bd = d; best = { x, z }; }
    }
    if (!best) return null;
    tx = best.x; tz = best.z;
  }
  if (!walk(from.x, from.z)) return null;
  const id = (x, z) => z * W + x, goal = id(tx, tz);
  const g = new Map([[id(from.x, from.z), 0]]), came = new Map(), open = [[0, from.x, from.z]];
  const h = (x, z) => { const ax = Math.abs(x - tx), az = Math.abs(z - tz); return Math.max(ax, az) + 0.414 * Math.min(ax, az); };
  let n = 0;
  while (open.length && n++ < maxNodes) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [, x, z] = open.splice(bi, 1)[0], cur = id(x, z);
    if (cur === goal) {
      const path = []; let k = cur;
      while (k !== id(from.x, from.z)) { path.push({ x: k % W, z: Math.floor(k / W) }); k = came.get(k); }
      return path.reverse();
    }
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= H || !walk(nx, nz)) continue;
      if (dx && dz && (!walk(x + dx, z) || !walk(x, z + dz))) continue;
      const ng = g.get(cur) + (dx && dz ? 1.414 : 1), k = id(nx, nz);
      if (ng < (g.has(k) ? g.get(k) : Infinity)) { g.set(k, ng); came.set(k, cur); open.push([ng + h(nx, nz), nx, nz]); }
    }
  }
  return null;
}

// Every walkable cell reachable from (x, z) as a Set of "x,z".
export function floodFrom(grid, x, z) {
  const seen = new Set(), q = [[x, z]];
  if (isSolid(grid, x, z)) return seen;
  seen.add(x + ',' + z);
  while (q.length) {
    const [cx, cz] = q.shift();
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, nz = cz + dz, k = nx + ',' + nz;
      if (seen.has(k) || isSolid(grid, nx, nz)) continue;
      seen.add(k); q.push([nx, nz]);
    }
  }
  return seen;
}

// Interaction ranges (cells, from the entity centre to the player).
export const RANGE = { encounter: 2.3, aggro: 1.15, cache: 1.7, trader: 2.0, npc: 1.9, exit: 2.2, bubble: 3.4 };
const centre = (e, solidCell) => (solidCell ? { x: e.x + 0.5, z: e.z + 0.5 } : { x: e.x, z: e.z });
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// The closest thing the player can interact with, or null. done: { cache(id), cleared(id) } from the save.
export function nearestInteractable(zone, pos, done) {
  let best = null;
  const consider = (kind, e, c, r) => { const d = dist(pos, c); if (d <= r && (!best || d < best.d)) best = { kind, e, d }; };
  for (const e of zone.encounters) if (!done.cleared(e.id)) consider('encounter', e, centre(e), RANGE.encounter);
  for (const c of zone.caches) if (!done.cache(c.id)) consider('cache', c, centre(c, true), RANGE.cache);
  if (zone.trader) consider('trader', zone.trader, centre(zone.trader), RANGE.trader);
  for (const n of zone.npcs) consider('npc', n, centre(n, true), RANGE.npc);
  for (const x of zone.exits) consider('exit', x, centre(x), RANGE.exit);
  return best;
}
// A wild encounter close enough to start a fight by walking into it.
export function aggroEncounter(zone, pos, done) {
  for (const e of zone.encounters) if (!done.cleared(e.id) && dist(pos, centre(e)) <= RANGE.aggro) return e;
  return null;
}
export const entityCentre = centre;
