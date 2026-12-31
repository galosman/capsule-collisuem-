// Capsule Coliseum — the newer capsules: 5 elemental monsters plus the rare Solarion.
// Imports nothing from the game. rules.js merges NEW_MONSTERS_CONFIG into CONFIG.monsters,
// models.js builds their meshes with buildNewMonsterMesh(THREE, type, team).
// Abilities (`ability`) are resolved in rules.js; only Wraith keeps a movement move (`special`).
//
// Grid conventions match rules.js: 8x8, board[z][x], terrain names 'Plains' | 'Forest' | 'Lava' | 'Water'.
// Units are plain objects with { x, z } and an optional `alive` flag (dead units never block).

export let GRID_SIZE = 8;   // follows the live board size (rules.js setBoardSize)
export const setGridSize = (n) => { GRID_SIZE = n; };
export const PURPLE_MOVE_COST = 2;

const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Same rule as CONFIG.terrain.Water.impassableTo in rules.js.
const WATER_BLOCKS = ['Fire', 'Light', 'Dark', 'Wood'];

/* ------------------------------ pure grid helpers ------------------------------ */

export const inBounds = (x, z, size = GRID_SIZE) => x >= 0 && z >= 0 && x < size && z < size;

const terrainOf = (board, x, z) => (board && board[z] && board[z][x]) || 'Plains';

const occupied = (units, x, z, self) =>
  (units || []).some((u) => u !== self && u.alive !== false && u.x === x && u.z === z);

const occupant = (units, x, z, self) =>
  (units || []).find((u) => u !== self && u.alive !== false && u.x === x && u.z === z) || null;

// Can a monster with this config stand on that terrain?
export function canEnterTerrain(cfg, terrain) {
  if (terrain === 'Pillar' || terrain === 'Crate' || terrain === 'Void' || terrain === 'Steam') return false;   // v2.11 obstacles and gaps
  if (terrain === 'Water') return !!cfg.waterWalk || !WATER_BLOCKS.includes(cfg.element);
  return true;
}

// Empty, in-bounds tile whose terrain the monster may stand on.
function canLand(cfg, pos, ctx, x, z) {
  if (!inBounds(x, z)) return false;
  if (occupied(ctx.units, x, z, pos)) return false;
  return canEnterTerrain(cfg, terrainOf(ctx.board, x, z));
}

const sortTiles = (tiles) => tiles.sort((a, b) => a.z - b.z || a.x - b.x);

/* ------------------------------ purple-move calculators ------------------------------ */
// Each takes (pos, ctx) where pos = { x, z } (the unit itself, so it never blocks itself)
// and ctx = { board, units }. Each returns [{ x, z, path: [{x,z}...] }] sorted by z then x.

// Wraith — Phase Step: phases through an orthogonally adjacent unit (ally or enemy)
// and lands on the tile directly behind it.
export function shadowStepTiles(pos, ctx = {}) {
  const cfg = NEW_MONSTERS.wraith;
  const out = [];
  for (const [dx, dz] of ORTH) {
    const mx = pos.x + dx, mz = pos.z + dz;
    if (!inBounds(mx, mz) || !occupant(ctx.units, mx, mz, pos)) continue;
    const x = pos.x + dx * 2, z = pos.z + dz * 2;
    if (canLand(cfg, pos, ctx, x, z)) out.push({ x, z, path: [{ x: mx, z: mz }, { x, z }], through: { x: mx, z: mz } });
  }
  return sortTiles(out);
}

// Pyroclast passive: +2 flat damage when attacking from a Lava tile.
export function magmaSurgeBonus(board, attackerPos) {
  return terrainOf(board, attackerPos.x, attackerPos.z) === 'Lava' ? NEW_MONSTERS.pyroclast.lavaAttackBonus : 0;
}

/* ------------------------------ monster definitions ------------------------------ */
// Stats sit inside the existing roster's ranges: hp 70-130, atk 18-30, def 8-25, move 1-4, range 1-3.
// Monsters without an ability get a little more raw stats instead (Tidewarden).
const NO_PERKS = { waterWalk: false, lavaImmune: false, forestHeal: 0, lavaAttackBonus: 0 };

export const NEW_MONSTERS = {
  valkyrie: {
    id: 'valkyrie', movement: 'stride', flying: true, name: 'Valkyrie', element: 'Light', role: 'Guardian Striker',
    hp: 94, atk: 22, def: 15, move: 3, range: 2, crit: 0.06, model: 'valkyrie',
    terrain: { ...NO_PERKS },
    trait: 'Strikes from 2 tiles away, flies over water, trees and low walls (it can stop over water for 1 turn), and shields allies.',
    ability: { id: 'aegis', name: 'Aegis', kind: 'ally', cost: 2, range: 2, desc: 'Shields an ally within 2 tiles: the next hit on them does half damage (lasts until your next turn).' }
  },
  wraith: {
    id: 'wraith', movement: 'stride', name: 'Wraith', element: 'Dark', role: 'Assassin',
    hp: 76, atk: 28, def: 9, move: 4, range: 1, crit: 0.22, model: 'wraith',
    terrain: { ...NO_PERKS },
    trait: 'Fast and deadly, but fragile. 22% critical chance.',
    purpleMove: { name: 'Phase Step', kind: 'phaseThrough', cost: PURPLE_MOVE_COST, desc: 'Phases through an adjacent unit to land on its far side.' },
    purpleMoveTiles: shadowStepTiles
  },
  pyroclast: {
    id: 'pyroclast', name: 'Pyroclast', element: 'Fire', role: 'Heavy Artillery',
    hp: 100, atk: 30, def: 14, move: 2, range: 2, crit: 0.05, model: 'pyroclast',
    terrain: { ...NO_PERKS, lavaImmune: true, lavaAttackBonus: 2 },
    trait: 'Slow, hard-hitting, immune to lava. +2 damage when attacking from lava.',
    ability: { id: 'eruption', name: 'Eruption', kind: 'enemy', cost: 4, range: 3, mult: 1.1, splash: 0.3, desc: 'Blasts an enemy up to 3 tiles away for 1.1× damage and splashes 30% onto enemies next to it. No counter.' }
  },
  tidewarden: {
    id: 'tidewarden', name: 'Tidewarden', element: 'Water', role: 'Bruiser',
    hp: 128, atk: 25, def: 25, move: 2, range: 1, crit: 0.04, model: 'tidewarden',
    terrain: { ...NO_PERKS, waterWalk: true },
    trait: 'No ability — just enormous HP and DEF, and it can cross water.'
  },
  briarbow: {
    id: 'briarbow', movement: 'hop', name: 'Briarbow', element: 'Wood', role: 'Ranger',
    hp: 78, atk: 22, def: 10, move: 3, range: 3, crit: 0.07, model: 'briarbow',
    terrain: { ...NO_PERKS, forestHeal: 8 },
    trait: 'Shoots from 3 tiles away. Heals 8 HP when entering a forest. Root Breaker: ignores half the DEF of Water monsters.',
    ability: { id: 'volley', name: 'Piercing Volley', kind: 'line', cost: 4, length: 5, mult: 1.25, desc: 'Fires down a straight line 5 tiles long and hits every enemy in it for 1.25× damage. No counter.' }
  },
  solarion: {
    id: 'solarion', name: 'Solarion', element: 'Light', role: 'Rare · Siege Cannon', rare: true,
    hp: 110, atk: 18, def: 16, move: 1, range: 1, crit: 0.03, model: 'solarion',
    terrain: { ...NO_PERKS },
    trait: 'Rare. Slow, but its Nova Cannon can wipe out a whole lane.',
    ability: { id: 'nova', name: 'Nova Cannon', kind: 'line', cost: 6, charge: 2, power: 70, desc: 'Costs all 6 AP. Charges for 2 turns: it can still move (double AP, the lane moves with it) but cannot attack. Then it blasts everything in that straight line to the edge — allies too.' }
  }
};

// Flat perk fields on each monster too, so cfg.waterWalk / cfg.forestHeal work like the originals.
for (const m of Object.values(NEW_MONSTERS)) Object.assign(m, m.terrain);

export const NEW_MONSTER_IDS = Object.keys(NEW_MONSTERS);
export const NEW_SPECIAL_KINDS = NEW_MONSTER_IDS.filter((id) => NEW_MONSTERS[id].purpleMove).map((id) => NEW_MONSTERS[id].purpleMove.kind);
export const RARE_MONSTERS = NEW_MONSTER_IDS.filter((id) => NEW_MONSTERS[id].rare);

// Entries shaped like CONFIG.monsters in rules.js (purpleMove is mirrored as `special`).
export const NEW_MONSTERS_CONFIG = Object.fromEntries(NEW_MONSTER_IDS.map((id) => {
  const { purpleMoveTiles, terrain, ...rest } = NEW_MONSTERS[id];
  return [id, rest.purpleMove ? { ...rest, special: { ...rest.purpleMove } } : rest];
}));

export function purpleMoveTilesFor(id, pos, ctx) {
  const m = NEW_MONSTERS[id];
  if (!m) throw new Error('unknown new monster: ' + id);
  return m.purpleMoveTiles ? m.purpleMoveTiles(pos, ctx) : [];
}

/* ------------------------------ 3D meshes ------------------------------ */
// THREE is passed in, so this file has no import and loads in Node tests.
// Geometries and materials are cached and shared across all units (low segment counts,
// no per-unit allocations beyond Mesh objects) to keep iPhone Safari at 60 FPS.

const ELEMENT_COLORS = { Fire: 0xff633d, Wood: 0x72c77c, Water: 0x55b9f2, Light: 0xffdf8a, Dark: 0xa98aff };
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
    sphere: () => geo('sphere', () => new THREE.SphereGeometry(1, 12, 8)),
    cone: () => geo('cone', () => new THREE.ConeGeometry(1, 1, 6)),
    tri: () => geo('tri', () => new THREE.ConeGeometry(1, 1, 3)),
    cyl: () => geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 8)),
    box: () => geo('box', () => new THREE.BoxGeometry(1, 1, 1)),
    torus: () => geo('torus', () => new THREE.TorusGeometry(1, 0.12, 6, 16)),
    mat
  };
}

export function buildNewMonsterMesh(THREE, id, team = 'player') {
  const m = NEW_MONSTERS[id];
  if (!m) throw new Error('unknown new monster: ' + id);
  const K = cacheFor(THREE);
  const primary = K.mat(ELEMENT_COLORS[m.element], 0.35, 0.35, ELEMENT_COLORS[m.element]);
  const accent = team === 'player' ? K.mat(0x7bc7ff, 0.28, 0.6, 0x0c5cbb) : K.mat(0xff8995, 0.28, 0.6, 0x790d25);
  const dark = K.mat(0x172033, 0.48, 0.4);
  const gold = K.mat(0xffd77b, 0.3, 0.65, 0x8a5412);

  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const anim = [];
  const add = (geo, material, [x, y, z], [sx, sy, sz], rot = [0, 0, 0]) => {
    const o = new THREE.Mesh(geo, material);
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rot[0], rot[1], rot[2]);
    o.castShadow = true; body.add(o); return o;
  };
  add(K.sphere(), dark, [0, 0.25, 0], [0.28, 0.19, 0.24]); // capsule base, same as the originals

  switch (id) {
    case 'valkyrie': { // tall armored figure with spread wings and a spear
      add(K.cyl(), primary, [0, 0.6, 0], [0.2, 0.55, 0.2]);
      add(K.sphere(), primary, [0, 1.0, 0], [0.18, 0.18, 0.18]);
      add(K.cone(), gold, [0, 1.22, 0], [0.12, 0.28, 0.12]);
      for (const s of [-1, 1]) {
        const wing = add(K.tri(), K.mat(0xf6f2e4, 0.4, 0.1), [s * 0.38, 0.8, -0.12], [0.3, 0.75, 0.06], [-0.2, 0, s * -1.0]);
        anim.push({ o: wing, kind: 'flap', s });
      }
      add(K.cyl(), gold, [0.32, 0.72, 0.1], [0.025, 0.95, 0.025]);
      add(K.cone(), accent, [0.32, 1.25, 0.1], [0.06, 0.18, 0.06]);
      break;
    }
    case 'wraith': { // floating hooded cone with a tattered hem and glowing eyes
      add(K.cone(), primary, [0, 0.7, 0], [0.32, 0.95, 0.32], [Math.PI, 0, 0]);
      add(K.sphere(), dark, [0, 1.08, 0.02], [0.2, 0.22, 0.2]);
      add(K.cone(), primary, [0, 1.3, -0.05], [0.16, 0.3, 0.16], [-0.35, 0, 0]);
      for (const s of [-1, 1]) add(K.sphere(), accent, [s * 0.07, 1.1, 0.17], [0.04, 0.03, 0.03]);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        add(K.cone(), primary, [Math.cos(a) * 0.22, 0.42, Math.sin(a) * 0.22], [0.08, 0.22, 0.08], [Math.PI, 0, 0]);
      }
      anim.push({ o: body, kind: 'hover' });
      break;
    }
    case 'pyroclast': { // squat boulder body with a smoking mortar barrel
      add(K.sphere(), K.mat(0x4a2a22, 0.8, 0.1), [0, 0.55, 0], [0.42, 0.34, 0.38]);
      add(K.sphere(), primary, [0, 0.55, 0.12], [0.3, 0.2, 0.3]);
      add(K.cyl(), dark, [0, 0.95, -0.05], [0.13, 0.42, 0.13], [-0.35, 0, 0]);
      add(K.torus(), primary, [0, 1.15, -0.12], [0.13, 0.13, 0.13], [Math.PI / 2 - 0.35, 0, 0]);
      for (const s of [-1, 1]) add(K.box(), accent, [s * 0.4, 0.32, 0], [0.16, 0.2, 0.34]);
      for (const s of [-1, 1]) add(K.cone(), primary, [s * 0.22, 0.85, 0.12], [0.07, 0.2, 0.07]);
      break;
    }
    case 'tidewarden': { // wide shell-backed guardian with a round shield
      add(K.sphere(), primary, [0, 0.6, 0], [0.36, 0.38, 0.32]);
      add(K.sphere(), K.mat(0x2b5f86, 0.35, 0.4), [0, 0.68, -0.14], [0.4, 0.4, 0.26]);
      add(K.sphere(), primary, [0, 1.04, 0.05], [0.18, 0.16, 0.18]);
      for (let i = -1; i <= 1; i++) add(K.cone(), K.mat(0xe8f2ff, 0.3, 0.15), [i * 0.12, 0.98, -0.32], [0.06, 0.24, 0.06], [-0.7, 0, 0]);
      add(K.cyl(), accent, [0.4, 0.6, 0.12], [0.22, 0.05, 0.22], [0, 0, Math.PI / 2]);
      add(K.sphere(), gold, [0.44, 0.6, 0.12], [0.06, 0.06, 0.06]);
      break;
    }
    case 'briarbow': { // slim leafy archer with a curved bow
      add(K.cyl(), K.mat(0x6b4a2b, 0.7, 0.05), [0, 0.6, 0], [0.14, 0.5, 0.14]);
      add(K.sphere(), primary, [0, 0.98, 0], [0.16, 0.16, 0.16]);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        add(K.cone(), primary, [Math.cos(a) * 0.1, 1.15, Math.sin(a) * 0.1], [0.08, 0.26, 0.04], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]);
      }
      add(K.torus(), K.mat(0x6b4a2b, 0.7, 0.05), [-0.3, 0.7, 0.1], [0.32, 0.32, 0.32], [0, Math.PI / 2, 0]).scale.z = 0.6;
      add(K.cyl(), accent, [-0.3, 0.7, 0.1], [0.008, 0.62, 0.008]);
      add(K.sphere(), accent, [0.13, 0.62, 0], [0.12, 0.2, 0.1]);
      break;
    }
    case 'solarion': { // rare: armoured pedestal, blazing sun-core, forward cannon, orbiting rings
      const core = K.mat(0xffc23a, 0.2, 0.2, 0xff8a00);
      add(K.cyl(), dark, [0, 0.42, 0], [0.3, 0.3, 0.3]);
      add(K.cyl(), gold, [0, 0.6, 0], [0.22, 0.08, 0.22]);
      add(K.sphere(), core, [0, 0.92, 0], [0.27, 0.27, 0.27]);
      add(K.cyl(), gold, [0, 0.92, 0.3], [0.08, 0.36, 0.08], [Math.PI / 2, 0, 0]);
      add(K.torus(), accent, [0, 0.92, 0.48], [0.09, 0.09, 0.09]);
      const ring1 = add(K.torus(), gold, [0, 0.92, 0], [0.42, 0.42, 0.42], [Math.PI / 2, 0, 0]);
      const ring2 = add(K.torus(), primary, [0, 0.92, 0], [0.36, 0.36, 0.36], [0.6, 0, 0.5]);
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; add(K.cone(), gold, [Math.cos(a) * 0.3, 0.3, Math.sin(a) * 0.3], [0.07, 0.2, 0.07]); }
      anim.push({ o: ring1, kind: 'spin', speed: 1.4 }, { o: ring2, kind: 'spin', speed: -2.1 });
      break;
    }
  }

  root.userData = { monsterId: id, element: m.element, anim };
  return root;
}
