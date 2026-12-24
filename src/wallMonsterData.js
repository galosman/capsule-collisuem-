// Capsule Coliseum — Rimeback, the wall builder (v2.31, Justin: "a monster that can make a blockade or walls on
// command"). The Slum Scrapper drops ONE scrap barricade next to himself; Rimeback raises a whole 3-tile Glacier
// Wall in front of itself (it can even freeze water), and the wall melts on its own after two enemy turns.
// Fire attacks melt ice walls faster (meltBy). Walls reuse the barricade prop rules in rules.js (isProp: blocks
// movement and ranged shots, never counts as a monster).
// Imports nothing from the game; THREE is passed in for the meshes, so this file also loads in Node tests.

export const WALL_MONSTERS = {
  rimeback: {
    name: 'Rimeback', element: 'Water', hp: 104, atk: 20, def: 20, move: 2, range: 1, crit: 0.05, model: 'rimeback', waterWalk: true,
    role: 'Wall builder', trait: 'Glacier tortoise. Swims through water. Raises ice walls, or locks somebody inside a ring of ice.',
    ability: {
      id: 'glacierWall', name: 'Glacier Wall', kind: 'wall', cost: 3, length: 3, minTiles: 2, life: 2, once: true, cage: 3, cageHp: 10,
      desc: 'Once per turn, your choice. WALL: tap an empty tile beside it for a 3-tile ice wall (24 HP a block, it can freeze water). CAGE: tap anyone within 3 tiles, friend, foe or your own commander, and thin ice (10 HP a block) closes every free tile around them. Ice blocks movement and ranged shots and melts after 2 enemy turns. One wall or cage at a time.'
    }
  }
};

// One block of a Glacier Wall. Not a monster: not in the roster, never counts for a wipeout, cannot act.
export const ICE_WALL = {
  name: 'Glacier Wall', element: 'Neutral', hp: 24, atk: 0, def: 10, move: 0, range: 0, crit: 0, model: 'iceWall',
  isProp: true, lavaImmune: true, meltBy: 'Fire', meltMult: 1.5, role: 'Cover',
  trait: 'Blocks movement and ranged shots. Fire melts it (+50% damage). Melts by itself after 2 enemy turns.'
};

export const WALL_CONFIG = { ...WALL_MONSTERS, iceWall: ICE_WALL };

// The 3 tiles of a wall built on side d = [dx, dz] of a unit at (x, z): the neighbour on that side plus the two
// tiles beside it (perpendicular). Pure, [{x, z}] (may be out of bounds; rules.js filters).
export function wallLine(x, z, [dx, dz], length = 3) {
  const cx = x + dx, cz = z + dz, px = dz ? 1 : 0, pz = dx ? 1 : 0, half = Math.floor(length / 2), out = [];
  for (let i = -half; i <= half; i++) out.push({ x: cx + px * i, z: cz + pz * i });
  return out;
}

// The ring of an Ice Cage: every tile that touches one of `tiles` (the person inside, 2 tiles for a Colossus). Same rules as above.
export function cageRing(tiles) {
  const out = [], has = (list, x, z) => list.some((t) => t.x === x && t.z === z);
  for (const t of tiles) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const x = t.x + dx, z = t.z + dz;
    if (!has(tiles, x, z) && !has(out, x, z)) out.push({ x, z });
  }
  return out;
}

/* ------------------------------ 3D pieces ------------------------------ */
const caches = new WeakMap();
function kit(THREE) {
  let c = caches.get(THREE);
  if (!c) { c = { geo: new Map(), mat: new Map() }; caches.set(THREE, c); }
  const geo = (k, make) => { if (!c.geo.has(k)) c.geo.set(k, make()); return c.geo.get(k); };
  const mat = (color, roughness = 0.5, metalness = 0.1, emissive = 0x000000, ei = 0.5, opacity = 1) => {
    const k = [color, roughness, metalness, emissive, ei, opacity].join('|');
    if (!c.mat.has(k)) c.mat.set(k, new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity: ei, transparent: opacity < 1, opacity }));
    return c.mat.get(k);
  };
  return {
    sphere: () => geo('s', () => new THREE.SphereGeometry(1, 14, 10)),
    cyl: () => geo('c', () => new THREE.CylinderGeometry(1, 1, 1, 8)),
    cone: () => geo('k', () => new THREE.ConeGeometry(1, 1, 6)),
    ice: () => geo('i', () => new THREE.OctahedronGeometry(1, 0)),
    box: () => geo('b', () => new THREE.BoxGeometry(1, 1, 1)),
    mat
  };
}

// +z is the front. Returns { body: Group, anim: [{o, kind}] } like buildHumanMesh.
export function buildWallMesh(THREE, id, team = 'player') {
  const K = kit(THREE), body = new THREE.Group(), anim = [];
  const add = (g, m, [x, y, z], [sx, sy, sz], rot = [0, 0, 0]) => {
    const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rot[0], rot[1], rot[2]);
    o.castShadow = true; body.add(o); return o;
  };
  const teamMat = team === 'player' ? K.mat(0x7bc7ff, 0.3, 0.5, 0x0c5cbb) : K.mat(0xff8995, 0.3, 0.5, 0x790d25);
  const ice = K.mat(0xbfefff, 0.15, 0.05, 0x5fc8ff, 0.45, 0.82), frost = K.mat(0xe8fbff, 0.3, 0, 0x8fe0ff, 0.25);
  if (id === 'rimeback') {      // squat sea tortoise: teal skin, dark shell, ice crystals growing out of the shell
    const skin = K.mat(0x3a9fb8, 0.55, 0.05, 0x14506a, 0.25), shell = K.mat(0x1f4a63, 0.45, 0.2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(K.cyl(), skin, [sx * 0.24, 0.24, sz * 0.2], [0.09, 0.2, 0.09], [sz * 0.25, 0, -sx * 0.3]);   // legs
    add(K.sphere(), skin, [0, 0.36, 0], [0.36, 0.14, 0.4]);                         // belly
    add(K.sphere(), shell, [0, 0.46, -0.02], [0.37, 0.24, 0.42]);                   // shell dome
    add(K.cyl(), teamMat, [0, 0.4, -0.02], [0.38, 0.03, 0.43]);                     // team rim on the shell
    add(K.sphere(), skin, [0, 0.5, 0.42], [0.14, 0.13, 0.15]);                      // head
    for (const s of [-1, 1]) add(K.sphere(), K.mat(0x0a1620, 0.3, 0), [s * 0.07, 0.55, 0.54], [0.025, 0.03, 0.02]);
    const crystals = [[0, 0.78, -0.02, 0.1, 0.26], [0.17, 0.7, 0.08, 0.07, 0.18], [-0.16, 0.71, -0.1, 0.075, 0.2], [0.05, 0.68, -0.25, 0.06, 0.15], [-0.08, 0.69, 0.18, 0.06, 0.14]];
    crystals.forEach(([x, y, z, w, h], i) => { const o = add(K.ice(), ice, [x, y, z], [w, h, w], [0, i * 0.7, (i % 2 ? 0.2 : -0.15)]); if (!i) anim.push({ o, kind: 'glow' }); });
    add(K.cone(), skin, [0, 0.34, -0.46], [0.06, 0.14, 0.06], [-1.4, 0, 0]);        // tail
  } else if (id === 'iceWall') { // jagged glacier block on a frosted footing, team-coloured band
    add(K.box(), frost, [0, 0.2, 0], [0.86, 0.14, 0.4]);
    add(K.box(), ice, [0, 0.55, 0], [0.8, 0.6, 0.3]);
    for (const [x, h, r] of [[-0.3, 0.42, 0.2], [0.02, 0.55, -0.1], [0.3, 0.38, 0.25]]) add(K.ice(), ice, [x, 0.9, 0], [0.16, h, 0.14], [0, 0.4, r]);
    add(K.box(), teamMat, [0, 0.3, 0.21], [0.8, 0.05, 0.02]);
    add(K.box(), teamMat, [0, 0.3, -0.21], [0.8, 0.05, 0.02]);
  }
  return { body, anim };
}
