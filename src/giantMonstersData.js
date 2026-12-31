// Capsule Coliseum — Colossus units: monsters that cover more than one tile.
// First giant: the Enforcer (1x2, Light). Standalone: imports nothing from the game and is not wired in yet.
//
// Conventions
// - Coordinates in this file's API are [row, col]. In rules.js terms: row = z, col = x (board[z][x]).
// - "board" arguments accept any of:
//     * the rules.js game state            { board: terrain[z][x], units: [{ id, x, z, ... }] }
//     * a plain grid object                 { tiles: terrain[row][col], units: [...] }
//     * a bare terrain array                terrain[row][col]   (no units, so nothing blocks)
//   Terrain names match rules.js: 'Plains' | 'Forest' | 'Lava' | 'Water'.
// - Units are { id, team, x, z } (x = col, z = row) with optional: alive, hp, def, element, footprint.
//   A unit without `footprint` is a normal 1x1 capsule. A giant's (x, z) is its ANCHOR: the top-left tile.
// - Footprint = { rows, cols }. The Enforcer is { rows: 1, cols: 2 }: [row, col] and [row, col + 1].
// - Attack range uses the same rule as rules.js (Chebyshev distance, so diagonals count),
//   measured from the nearest tile of each footprint.

export let GRID_SIZE = 8;   // follows the live board size (rules.js setBoardSize)
export const setGridSize = (n) => { GRID_SIZE = n; };
export const TILE_SIZE = 1.35;                    // = TS in models.js, so meshes span whole tiles
const TERRAIN_COST = { Plains: 1, Forest: 2, Lava: 1, Water: 1 };
const WATER_BLOCKS = ['Fire', 'Light', 'Dark', 'Wood']; // = CONFIG.terrain.Water.impassableTo
const ELEMENTS = {                                // = CONFIG.elements strong/weak in rules.js
  Fire: { strong: ['Wood'], weak: ['Water'] }, Wood: { strong: ['Water'], weak: ['Fire'] },
  Water: { strong: ['Fire'], weak: ['Wood'] }, Light: { strong: ['Dark'], weak: ['Dark'] },
  Dark: { strong: ['Light'], weak: ['Light'] }
};
export const DIRECTIONS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };

/* ---------------------------------- the Enforcer ---------------------------------- */

export const ENFORCER = {
  id: 'enforcer',
  name: 'Enforcer',
  element: 'Light',
  role: 'Colossus',
  colossus: true,
  footprint: { rows: 1, cols: 2 },
  squadCost: 2,                                  // takes 2 of the 5 Edit Team slots
  hp: 190, atk: 25, def: 30, move: 2, range: 1, crit: 0.05,
  model: 'enforcer',
  trait: 'Twin-shield sentinel that covers two tiles. Hits anything touching either half.',
  ability: {
    id: 'lockdownSlam',
    name: 'Lockdown Slam',
    cost: 4,                                     // AP
    power: 1.35,                                 // damage multiplier vs. a normal attack
    knockback: 1,
    crashBonus: 2,                               // extra damage when the knockback is blocked
    text: 'Slam the 2 tiles in front: heavy damage and knock enemies back 1 tile. Blocked by an edge, water or a unit? +2 crash damage.'
  }
};

export const GIANT_MONSTERS = { enforcer: ENFORCER };
export const GIANT_MONSTER_IDS = Object.keys(GIANT_MONSTERS);

// How many Edit Team slots a monster type takes (1 for normal capsules).
export const squadCostOf = (typeOrCfg) => {
  const cfg = typeof typeOrCfg === 'string' ? GIANT_MONSTERS[typeOrCfg] : typeOrCfg;
  return (cfg && cfg.squadCost) || 1;
};
// A team fits if its slot total is exactly `slots` (default 5), e.g. Enforcer + 3 capsules.
export const teamSlotsUsed = (types) => types.reduce((n, t) => n + squadCostOf(t), 0);
export const isTeamWithinSlots = (types, slots = 5) => teamSlotsUsed(types) === slots;

/* --------------------------------- grid normalizing --------------------------------- */

function gridOf(board) {
  if (Array.isArray(board)) return { terrain: board, units: [] };
  if (!board) return { terrain: [], units: [] };
  return { terrain: board.tiles || board.terrain || board.board || [], units: board.units || [] };
}
const terrainAt = (terrain, r, c) => (terrain[r] && terrain[r][c]) || 'Plains';
export const inBounds = (r, c, size = GRID_SIZE) => r >= 0 && c >= 0 && r < size && c < size;
const footprintOf = (unit) => normFootprint(unit && (unit.footprint || (GIANT_MONSTERS[unit.type] || {}).footprint));
function normFootprint(fp) {
  if (!fp) return { rows: 1, cols: 1 };
  if (Array.isArray(fp)) return { rows: fp[0] || 1, cols: fp[1] || 1 };
  return { rows: fp.rows || 1, cols: fp.cols || 1 };
}
const isAlive = (u) => u.alive !== false && !(typeof u.hp === 'number' && u.hp <= 0);
const elementOf = (u) => (u && (u.element || (GIANT_MONSTERS[u.type] || {}).element)) || null;

// Can this element stand on that terrain? (Water blocks Fire/Light/Dark/Wood, like rules.js.)
export function canStandOn(element, terrain, opts = {}) {
  if (terrain === 'Pillar' || terrain === 'Crate' || terrain === 'Void' || terrain === 'Steam') return false;   // v2.11 obstacles and gaps
  if (terrain === 'Water') return !!opts.waterWalk || !WATER_BLOCKS.includes(element);
  return true;
}

/* -------------------------------- multi-tile helpers -------------------------------- */

// Every [row, col] a unit covers, anchor first, row by row.
export function getFootprintTiles(anchorRow, anchorCol, footprint) {
  const fp = normFootprint(footprint), out = [];
  for (let dr = 0; dr < fp.rows; dr++) for (let dc = 0; dc < fp.cols; dc++) out.push([anchorRow + dr, anchorCol + dc]);
  return out;
}
// Tiles a unit currently covers.
export const unitTiles = (unit) => getFootprintTiles(unit.z, unit.x, footprintOf(unit));

// The living unit covering [row, col], or null. Pass ignoreId to skip one unit (usually the mover).
export function unitOnTile(board, row, col, ignoreId = null) {
  for (const u of gridOf(board).units) {
    if (!isAlive(u) || (ignoreId != null && u.id === ignoreId)) continue;
    if (unitTiles(u).some(([r, c]) => r === row && c === col)) return u;
  }
  return null;
}

// Fits on the board, every tile's terrain allows the unit, and no tile overlaps another unit.
// The unit's own current tiles never block it (so a 1-tile slide sideways is allowed).
export function canOccupy(board, anchorRow, anchorCol, footprint, unitId = null, opts = {}) {
  const g = gridOf(board);
  const self = unitId != null ? g.units.find((u) => u.id === unitId) : null;
  const element = opts.element || elementOf(self) || ENFORCER.element;
  for (const [r, c] of getFootprintTiles(anchorRow, anchorCol, footprint)) {
    if (!inBounds(r, c)) return false;
    if (!canStandOn(element, terrainAt(g.terrain, r, c), opts)) return false;
    if (unitOnTile(g, r, c, unitId)) return false;
  }
  return true;
}

// Move cost for the footprint to step onto an anchor: the costliest terrain among the tiles it newly enters.
function stepCost(terrain, fromTiles, toTiles) {
  const had = new Set(fromTiles.map(([r, c]) => r + ',' + c));
  let cost = 1;
  for (const [r, c] of toTiles) if (!had.has(r + ',' + c)) cost = Math.max(cost, TERRAIN_COST[terrainAt(terrain, r, c)] || 1);
  return cost;
}

// Anchor destinations reachable this turn: [{ row, col, cost, path: [[row, col], ...] }], sorted by row then col.
// One step = shift the whole footprint 1 tile orthogonally; Forest costs 2; units and water block.
export function getValidGiantMoves(board, unit, opts = {}) {
  const g = gridOf(board), fp = footprintOf(unit);
  const budget = opts.move != null ? opts.move : (unit.move != null ? unit.move : ENFORCER.move);
  const element = opts.element || elementOf(unit) || ENFORCER.element;
  const start = [unit.z, unit.x], key = (r, c) => r + ',' + c;
  const best = new Map([[key(...start), { cost: 0, path: [start] }]]);
  const queue = [{ r: start[0], c: start[1], cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(key(cur.r, cur.c)).cost) continue;
    for (const [dr, dc] of Object.values(DIRECTIONS)) {
      const r = cur.r + dr, c = cur.c + dc;
      if (!canOccupy(g, r, c, fp, unit.id, { ...opts, element })) continue;
      const cost = cur.cost + stepCost(g.terrain, getFootprintTiles(cur.r, cur.c, fp), getFootprintTiles(r, c, fp));
      if (cost > budget) continue;
      const k = key(r, c), prev = best.get(k);
      if (prev && prev.cost <= cost) continue;
      best.set(k, { cost, path: [...best.get(key(cur.r, cur.c)).path, [r, c]] });
      queue.push({ r, c, cost });
    }
  }
  best.delete(key(...start));
  return [...best.entries()]
    .map(([k, v]) => { const [row, col] = k.split(',').map(Number); return { row, col, cost: v.cost, path: v.path }; })
    .sort((a, b) => a.row - b.row || a.col - b.col);
}

// Shortest Chebyshev distance between any tile of a and any tile of b (diagonal neighbours = 1).
export function footprintDistance(a, b) {
  let d = Infinity;
  for (const [r1, c1] of unitTiles(a)) for (const [r2, c2] of unitTiles(b)) d = Math.min(d, Math.max(Math.abs(r1 - r2), Math.abs(c1 - c2)));
  return d;
}

// Enemies the unit can attack: within range of EITHER of its tiles (shared hitbox both ways).
export function getGiantAttackTargets(board, unit, range = unit.range != null ? unit.range : ENFORCER.range) {
  return gridOf(board).units.filter((v) => isAlive(v) && v.id !== unit.id && v.team !== unit.team && footprintDistance(unit, v) <= range);
}

/* ---------------------------------- Lockdown Slam ---------------------------------- */

// Players attack toward row 0, enemies toward row 7 (spawns in rules.js).
export const defaultSlamDirection = (unit) => (unit.team === 'enemy' ? 'down' : 'up');

// The 2 tiles the slam hits. Up/down: the 2 tiles directly in front of both halves.
// Left/right: the 2 tiles in a line off that end (nearest first).
export function slamTargetTiles(unit, direction = defaultSlamDirection(unit)) {
  const d = DIRECTIONS[direction];
  if (!d) throw new Error('bad slam direction: ' + direction);
  const tiles = unitTiles(unit), fp = footprintOf(unit);
  const top = unit.z, left = unit.x, bottom = top + fp.rows - 1, right = left + fp.cols - 1;
  let out;
  if (direction === 'up' || direction === 'down') {
    const r = direction === 'up' ? top - 1 : bottom + 1;
    out = tiles.filter(([tr]) => tr === top).map(([, c]) => [r, c]);
  } else {
    const c0 = direction === 'left' ? left - 1 : right + 1;
    out = [[top, c0], [top, c0 + d[1]]];
  }
  return out.filter(([r, c]) => inBounds(r, c));
}

const elementMult = (a, d) => (!a || !d || !ELEMENTS[a]) ? 1 : ELEMENTS[a].strong.includes(d) ? 1.3 : ELEMENTS[a].weak.includes(d) ? 0.75 : 1;

// Slam damage before crash bonus. Same shape as rules.js previewDamage (DEF * 0.42, min 3), times the ability power.
export function slamDamage(attacker, target, ability = ENFORCER.ability) {
  const atk = attacker.atk != null ? attacker.atk : ENFORCER.atk;
  const def = target.def != null ? target.def : 15;
  const raw = Math.max(3, atk * ability.power - def * 0.42) * elementMult(elementOf(attacker) || ENFORCER.element, elementOf(target));
  return Math.max(1, Math.round(raw));
}

// Works out the whole slam without changing anything. Returns
// { ability, cost, direction, tiles, hits: [{ unitId, damage, crashDamage, total, from:[r,c], to:[r,c], crashed, crashReason, killed }] }.
// crashReason: 'edge' | 'terrain' | 'unit' | null. A pushed unit that crashes stays where it was.
// Targets are pushed farthest-first, so a unit behind another moves out of the way before the front one is pushed.
export function resolveLockdownSlam(board, unit, direction = defaultSlamDirection(unit), opts = {}) {
  const g = gridOf(board), ability = opts.ability || ENFORCER.ability, d = DIRECTIONS[direction];
  const tiles = slamTargetTiles(unit, direction);
  const seen = new Set(), targets = [];
  for (const [r, c] of tiles) {
    const v = unitOnTile(g, r, c, unit.id);
    if (v && v.team !== unit.team && !seen.has(v.id)) { seen.add(v.id); targets.push(v); }
  }
  // farthest along the push direction first
  const along = (v) => Math.max(...unitTiles(v).map(([r, c]) => r * d[0] + c * d[1]));
  targets.sort((a, b) => along(b) - along(a));

  const view = { tiles: g.terrain, units: g.units.slice() };   // board as it looks after each push
  const hits = [];
  for (const v of targets) {
    const damage = slamDamage(unit, v, ability);
    const from = [v.z, v.x], to = [v.z + d[0] * ability.knockback, v.x + d[1] * ability.knockback];
    const fp = footprintOf(v);
    let crashReason = null;
    const dest = getFootprintTiles(to[0], to[1], fp);
    if (dest.some(([r, c]) => !inBounds(r, c))) crashReason = 'edge';
    else if (dest.some(([r, c]) => !canStandOn(elementOf(v), terrainAt(g.terrain, r, c), { waterWalk: v.waterWalk }))) crashReason = 'terrain';
    else if (dest.some(([r, c]) => unitOnTile(view, r, c, v.id))) crashReason = 'unit';
    const crashDamage = crashReason ? ability.crashBonus : 0;
    const total = damage + crashDamage;
    const killed = typeof v.hp === 'number' && v.hp - total <= 0;
    const final = crashReason || killed ? from : to;
    if (!crashReason && !killed) {
      const i = view.units.findIndex((u) => u.id === v.id);
      view.units[i] = { ...v, z: final[0], x: final[1] };
    }
    if (killed) { const i = view.units.findIndex((u) => u.id === v.id); view.units[i] = { ...v, alive: false }; }
    hits.push({ unitId: v.id, damage, crashDamage, total, from, to: final, crashed: !!crashReason, crashReason, killed });
  }
  return { ability: ability.id, cost: ability.cost, direction, tiles, hits };
}

// Applies a resolveLockdownSlam result to unit objects (mutates hp / alive / x / z). Returns the units touched.
export function applyLockdownSlam(units, result) {
  const touched = [];
  for (const h of result.hits) {
    const u = units.find((x) => x.id === h.unitId);
    if (!u) continue;
    if (typeof u.hp === 'number') u.hp = Math.max(0, u.hp - h.total);
    if (h.killed) u.alive = false;
    u.z = h.to[0]; u.x = h.to[1];
    touched.push(u);
  }
  return touched;
}

/* ------------------------------------ mesh builder ------------------------------------ */
// Shared geometries/materials per THREE instance, so many Enforcers cost almost nothing extra.

const caches = new WeakMap();
function cacheFor(THREE) {
  let c = caches.get(THREE);
  if (!c) { c = { geo: new Map(), mat: new Map() }; caches.set(THREE, c); }
  const geo = (k, make) => { if (!c.geo.has(k)) c.geo.set(k, make()); return c.geo.get(k); };
  const mat = (color, roughness = 0.45, metalness = 0.3, emissive = 0x000000) => {
    const k = [color, roughness, metalness, emissive].join('|');
    if (!c.mat.has(k)) c.mat.set(k, new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity: 0.45 }));
    return c.mat.get(k);
  };
  return {
    box: () => geo('box', () => new THREE.BoxGeometry(1, 1, 1)),
    sphere: () => geo('sphere', () => new THREE.SphereGeometry(1, 12, 8)),
    cyl: () => geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 8)),
    cone: () => geo('cone', () => new THREE.ConeGeometry(1, 1, 6)),
    mat
  };
}

// Offset from the anchor tile's centre to the middle of the footprint (in world units).
// Place the mesh at world(anchorX, anchorZ) + this offset.
export const giantCenterOffset = (footprint = ENFORCER.footprint, tileSize = TILE_SIZE) => {
  const fp = normFootprint(footprint);
  return { x: ((fp.cols - 1) / 2) * tileSize, z: ((fp.rows - 1) / 2) * tileSize };
};

// Armored twin-shield sentinel spanning 2 tiles along X. Origin = centre of the footprint, front faces +Z.
// About 40 meshes on 4 shared geometries and 5 shared materials.
export function buildEnforcerMesh(THREE, team = 'player', tileSize = TILE_SIZE) {
  const K = cacheFor(THREE);
  const light = K.mat(0xffdf8a, 0.35, 0.45, 0x7a5a12);
  const steel = K.mat(0xc9d2e3, 0.3, 0.75);
  const dark = K.mat(0x172033, 0.5, 0.4);
  const gold = K.mat(0xffd77b, 0.3, 0.65, 0x8a5412);
  const accent = team === 'player' ? K.mat(0x7bc7ff, 0.28, 0.6, 0x0c5cbb) : K.mat(0xff8995, 0.28, 0.6, 0x790d25);

  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const s = tileSize / TILE_SIZE;                 // keeps proportions if the board tile size changes
  body.scale.setScalar(s);
  const add = (geo, material, [x, y, z], [sx, sy, sz], rot = [0, 0, 0], parent = body) => {
    const o = new THREE.Mesh(geo, material);
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rot[0], rot[1], rot[2]);
    o.castShadow = true; parent.add(o); return o;
  };
  const half = TILE_SIZE / 2;                     // tile centres at x = -half and x = +half

  // wide base plate covering both tiles
  add(K.box(), dark, [0, 0.12, 0], [TILE_SIZE * 1.75, 0.18, TILE_SIZE * 0.7]);
  add(K.box(), accent, [0, 0.23, TILE_SIZE * 0.34], [TILE_SIZE * 1.6, 0.05, 0.05]);
  // two legs, one per tile
  for (const side of [-1, 1]) {
    add(K.box(), steel, [side * half * 0.75, 0.45, 0], [0.34, 0.5, 0.42]);
    add(K.box(), dark, [side * half * 0.75, 0.24, 0.08], [0.42, 0.16, 0.56]);
  }
  // hull
  add(K.box(), light, [0, 1.0, 0], [1.25, 0.75, 0.7]);
  add(K.box(), steel, [0, 1.42, -0.02], [1.0, 0.2, 0.6]);
  add(K.box(), gold, [0, 1.0, 0.36], [0.55, 0.42, 0.04]);
  add(K.sphere(), accent, [0, 1.02, 0.39], [0.12, 0.12, 0.06]);          // core light
  // head with visor
  add(K.box(), steel, [0, 1.72, 0.02], [0.38, 0.3, 0.38]);
  add(K.box(), accent, [0, 1.74, 0.22], [0.3, 0.07, 0.03]);
  add(K.cone(), gold, [0, 1.98, 0], [0.1, 0.24, 0.1]);
  // shoulders + arms + the twin tower shields, one over each tile
  const shields = [];
  for (const side of [-1, 1]) {
    add(K.sphere(), steel, [side * 0.72, 1.3, 0], [0.26, 0.22, 0.26]);
    add(K.cyl(), dark, [side * 0.82, 0.98, 0.05], [0.1, 0.5, 0.1]);
    const shield = new THREE.Group();
    shield.position.set(side * half * 0.95, 0.95, 0.4);
    body.add(shield);
    add(K.box(), steel, [0, 0, 0], [0.55, 1.15, 0.09], [0, 0, 0], shield);
    add(K.box(), light, [0, 0, 0.05], [0.42, 0.98, 0.03], [0, 0, 0], shield);
    add(K.box(), gold, [0, 0, 0.075], [0.08, 0.8, 0.02], [0, 0, 0], shield);
    add(K.box(), gold, [0, 0.12, 0.075], [0.34, 0.08, 0.02], [0, 0, 0], shield);
    add(K.sphere(), accent, [0, 0.12, 0.09], [0.07, 0.07, 0.03], [0, 0, 0], shield);
    add(K.cone(), gold, [0, 0.66, 0], [0.12, 0.18, 0.05], [0, 0, 0], shield);
    shields.push(shield);
  }
  // back vents
  for (const side of [-1, 1]) add(K.cyl(), dark, [side * 0.3, 1.25, -0.4], [0.08, 0.5, 0.08], [Math.PI / 2.4, 0, 0]);

  // Cheap idle animation hooks (the game's animation loop can read these):
  //  hover = body bobs; brace = shields tilt forward for Lockdown Slam.
  root.userData = {
    monsterId: 'enforcer', element: 'Light', colossus: true, footprint: { ...ENFORCER.footprint },
    centerOffset: giantCenterOffset(ENFORCER.footprint, tileSize),
    anim: [{ o: body, kind: 'hover' }, ...shields.map((o) => ({ o, kind: 'brace' }))]
  };
  return root;
}

// Per-frame idle animation: call with the mesh and elapsed seconds. `slam` (0..1) drives the slam pose.
export function animateEnforcer(root, t, slam = 0) {
  for (const a of root.userData.anim || []) {
    if (a.kind === 'hover') a.o.position.y = Math.sin(t * 1.6) * 0.03 - slam * 0.12;
    if (a.kind === 'brace') a.o.rotation.x = 0.06 + slam * 0.6;
  }
}
