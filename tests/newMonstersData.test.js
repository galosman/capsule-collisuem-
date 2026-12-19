import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {
  NEW_MONSTERS, NEW_MONSTER_IDS, NEW_MONSTERS_CONFIG, NEW_SPECIAL_KINDS, PURPLE_MOVE_COST,
  radiantDiveTiles, shadowStepTiles, magmaSurgeTiles, magmaSurgeBonus, undertowTiles, canopyVaultTiles,
  purpleMoveTilesFor, canEnterTerrain, buildNewMonsterMesh
} from '../src/newMonstersData.js';

const plains = () => Array.from({ length: 8 }, () => Array(8).fill('Plains'));
const xy = (tiles) => tiles.map((t) => [t.x, t.z]);
const has = (tiles, x, z) => tiles.some((t) => t.x === x && t.z === z);

test('five monsters, one per element', () => {
  assert.deepEqual(NEW_MONSTER_IDS, ['valkyrie', 'wraith', 'pyroclast', 'tidewarden', 'briarbow']);
  assert.deepEqual(NEW_MONSTER_IDS.map((id) => NEW_MONSTERS[id].element).sort(), ['Dark', 'Fire', 'Light', 'Water', 'Wood']);
  assert.equal(new Set(NEW_SPECIAL_KINDS).size, 5);
});

test('exact stats', () => {
  const s = (id) => { const m = NEW_MONSTERS[id]; return [m.hp, m.atk, m.def, m.move, m.range]; };
  assert.deepEqual(s('valkyrie'), [96, 24, 17, 3, 2]);
  assert.deepEqual(s('wraith'), [68, 28, 8, 4, 1]);
  assert.deepEqual(s('pyroclast'), [100, 30, 14, 2, 2]);
  assert.deepEqual(s('tidewarden'), [120, 20, 24, 2, 1]);
  assert.deepEqual(s('briarbow'), [78, 22, 10, 3, 3]);
});

test('stats sit on the existing roster scale and match their roles', () => {
  for (const id of NEW_MONSTER_IDS) {
    const m = NEW_MONSTERS[id];
    assert.equal(m.id, id);
    assert.ok(m.hp >= 65 && m.hp <= 125, id + ' hp');
    assert.ok(m.atk >= 19 && m.atk <= 30, id + ' atk');
    assert.ok(m.def >= 8 && m.def <= 25, id + ' def');
    assert.ok(m.move >= 2 && m.move <= 4, id + ' move');
    assert.ok(m.range >= 1 && m.range <= 3, id + ' range');
    assert.ok(m.crit > 0 && m.crit < 0.3, id + ' crit');
    assert.equal(m.purpleMove.cost, 2);
    assert.ok(m.purpleMove.name && m.purpleMove.desc);
  }
  const N = NEW_MONSTERS;
  assert.equal(PURPLE_MOVE_COST, 2);
  assert.ok(N.wraith.atk > N.valkyrie.atk && N.wraith.def === Math.min(...NEW_MONSTER_IDS.map((i) => N[i].def)));
  assert.equal(N.wraith.move, Math.max(...NEW_MONSTER_IDS.map((i) => N[i].move)));
  assert.equal(N.pyroclast.atk, Math.max(...NEW_MONSTER_IDS.map((i) => N[i].atk)));
  assert.equal(N.tidewarden.hp, Math.max(...NEW_MONSTER_IDS.map((i) => N[i].hp)));
  assert.equal(N.tidewarden.def, Math.max(...NEW_MONSTER_IDS.map((i) => N[i].def)));
  assert.equal(N.briarbow.range, 3);
  assert.deepEqual(NEW_MONSTER_IDS.map((id) => N[id].purpleMove.name), ['Radiant Dive', 'Shadow Step', 'Magma Surge', 'Undertow', 'Canopy Vault']);
});

test('terrain flags', () => {
  const N = NEW_MONSTERS;
  assert.equal(N.pyroclast.lavaImmune, true);
  assert.equal(N.pyroclast.lavaAttackBonus, 2);
  assert.equal(N.tidewarden.waterWalk, true);
  assert.equal(N.tidewarden.purpleMove.ignoresForestPenalty, true);
  assert.equal(N.briarbow.forestHeal, 8);
  for (const id of ['valkyrie', 'wraith', 'briarbow', 'pyroclast']) assert.equal(N[id].waterWalk, false, id);
  for (const id of ['valkyrie', 'wraith', 'tidewarden', 'briarbow']) assert.equal(N[id].lavaImmune, false, id);
  assert.ok(canEnterTerrain(N.tidewarden, 'Water'));
  for (const id of ['valkyrie', 'wraith', 'pyroclast', 'briarbow']) assert.ok(!canEnterTerrain(N[id], 'Water'), id);
});

test('config entries match the rules.js monster shape', () => {
  for (const id of NEW_MONSTER_IDS) {
    const c = NEW_MONSTERS_CONFIG[id];
    for (const k of ['name', 'element', 'hp', 'atk', 'def', 'move', 'range', 'crit', 'model', 'role', 'trait']) assert.ok(k in c, id + ' ' + k);
    assert.equal(c.special.cost, 2);
    assert.equal(c.special.name, c.purpleMove.name);
    assert.equal(typeof c.purpleMoveTiles, 'undefined');
  }
  assert.equal(NEW_MONSTERS_CONFIG.tidewarden.waterWalk, true);
  assert.equal(NEW_MONSTERS_CONFIG.briarbow.forestHeal, 8);
});

test('Radiant Dive: up to 3 tiles cardinal, over units and terrain', () => {
  const me = { x: 3, z: 3 };
  assert.equal(radiantDiveTiles(me, { board: plains(), units: [me] }).length, 12);
  const board = plains(); board[3][4] = 'Water';
  const units = [me, { x: 3, z: 2 }];
  const t = radiantDiveTiles(me, { board, units });
  assert.ok(!has(t, 4, 3) && has(t, 5, 3) && has(t, 6, 3), 'flies over water but cannot land on it');
  assert.ok(!has(t, 3, 2) && has(t, 3, 1) && has(t, 3, 0), 'flies over a unit');
  assert.ok(!has(t, 3, 3), 'never its own tile');
  // corner: only 6 in-bounds tiles
  assert.equal(radiantDiveTiles({ x: 0, z: 0 }, { board: plains(), units: [] }).length, 6);
  assert.deepEqual(radiantDiveTiles({ x: 0, z: 0 }, { board: plains(), units: [] }).find((p) => p.x === 3).path, [{ x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }]);
});

test('Shadow Step: phases through an adjacent ally or enemy only', () => {
  const me = { x: 3, z: 3 };
  assert.deepEqual(shadowStepTiles(me, { board: plains(), units: [me] }), []);
  const units = [me, { x: 4, z: 3, team: 'enemy' }, { x: 3, z: 4, team: 'player' }, { x: 2, z: 3, alive: false }, { x: 3, z: 1 }];
  assert.deepEqual(xy(shadowStepTiles(me, { board: plains(), units })), [[5, 3], [3, 5]]);
  // blocked landing: another unit or water behind
  const board = plains(); board[3][5] = 'Water';
  const u2 = [me, { x: 4, z: 3 }, { x: 3, z: 4 }, { x: 3, z: 5 }];
  assert.deepEqual(shadowStepTiles(me, { board, units: u2 }), []);
  // edge: nothing beyond the board
  const e = { x: 0, z: 3 };
  assert.deepEqual(shadowStepTiles(e, { board: plains(), units: [e, { x: 1, z: 3 }] }).length, 1);
  assert.deepEqual(shadowStepTiles(e, { board: plains(), units: [e, { x: 1, z: 3 }] })[0].through, { x: 1, z: 3 });
});

test('Magma Surge: 1-2 tiles, stops at units and water; +2 from lava', () => {
  const me = { x: 3, z: 3 };
  assert.equal(magmaSurgeTiles(me, { board: plains(), units: [me] }).length, 8);
  const board = plains(); board[3][4] = 'Water'; board[2][3] = 'Lava';
  const units = [me, { x: 3, z: 5 }];
  const t = magmaSurgeTiles(me, { board, units });
  assert.ok(!has(t, 4, 3) && !has(t, 5, 3), 'water blocks the slide');
  assert.ok(has(t, 3, 2) && has(t, 3, 1), 'lava is fine');
  assert.ok(has(t, 3, 4) && !has(t, 3, 5), 'units block');
  assert.ok(has(t, 2, 3) && has(t, 1, 3));
  assert.equal(magmaSurgeBonus(board, { x: 3, z: 2 }), 2);
  assert.equal(magmaSurgeBonus(board, { x: 3, z: 3 }), 0);
});

test('Undertow: exactly 2 tiles cardinal, through forest and water, blocked by units', () => {
  const me = { x: 3, z: 3 };
  assert.deepEqual(xy(undertowTiles(me, { board: plains(), units: [me] })), [[3, 1], [1, 3], [5, 3], [3, 5]]);
  const board = plains(); board[3][4] = 'Forest'; board[3][5] = 'Forest'; board[2][3] = 'Water'; board[1][3] = 'Water';
  const units = [me, { x: 2, z: 3 }];
  const t = undertowTiles(me, { board, units });
  assert.ok(has(t, 5, 3), 'forest ignored');
  assert.ok(has(t, 3, 1), 'water crossable');
  assert.ok(!has(t, 1, 3), 'unit in the way');
  assert.ok(has(t, 3, 5));
  assert.equal(undertowTiles({ x: 1, z: 1 }, { board: plains(), units: [] }).length, 2);
});

test('Canopy Vault: 2 tiles diagonally, over anything', () => {
  const me = { x: 3, z: 3 };
  assert.deepEqual(xy(canopyVaultTiles(me, { board: plains(), units: [me] })), [[1, 1], [5, 1], [1, 5], [5, 5]]);
  const board = plains(); board[5][5] = 'Water';
  const units = [me, { x: 4, z: 4 }, { x: 1, z: 1 }];
  assert.deepEqual(xy(canopyVaultTiles(me, { board, units })), [[5, 1], [1, 5]]);
  assert.deepEqual(xy(canopyVaultTiles({ x: 0, z: 0 }, { board: plains(), units: [] })), [[2, 2]]);
});

test('purpleMoveTilesFor dispatches and every result is in bounds and unique', () => {
  const board = plains(); board[0][0] = 'Lava'; board[7][7] = 'Forest';
  for (const id of NEW_MONSTER_IDS) {
    for (let z = 0; z < 8; z++) for (let x = 0; x < 8; x++) {
      const me = { x, z };
      const units = [me, { x: x + 1, z }];
      const t = purpleMoveTilesFor(id, me, { board, units });
      assert.deepEqual(t, NEW_MONSTERS[id].purpleMoveTiles(me, { board, units }));
      const keys = new Set(t.map((p) => p.x + ',' + p.z));
      assert.equal(keys.size, t.length, id + ' duplicates');
      for (const p of t) {
        assert.ok(p.x >= 0 && p.z >= 0 && p.x < 8 && p.z < 8, id + ' oob');
        assert.ok(!(p.x === x + 1 && p.z === z), id + ' landed on a unit');
        assert.deepEqual(p.path.at(-1), { x: p.x, z: p.z });
      }
    }
  }
  assert.throws(() => purpleMoveTilesFor('nope', { x: 0, z: 0 }, {}));
});

test('meshes: distinct, light, shared geometry and materials', () => {
  const tris = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return n; };
  const geos = new Set(), mats = new Set(), sigs = new Set();
  for (const id of NEW_MONSTER_IDS) {
    for (const team of ['player', 'enemy']) {
      const root = buildNewMonsterMesh(THREE, id, team);
      assert.ok(root.isGroup);
      assert.equal(root.userData.monsterId, id);
      const meshes = []; root.traverse((o) => o.isMesh && meshes.push(o));
      assert.ok(meshes.length >= 5 && meshes.length <= 16, id + ' mesh count ' + meshes.length);
      assert.ok(tris(root) < 2500, id + ' triangles ' + tris(root));
      for (const m of meshes) { geos.add(m.geometry); mats.add(m.material); }
      if (team === 'player') sigs.add(meshes.map((m) => m.geometry.type + m.scale.toArray().map((v) => v.toFixed(2))).join());
    }
  }
  assert.equal(sigs.size, 5, 'each silhouette differs');
  assert.ok(geos.size <= 6, 'geometries shared: ' + geos.size);
  assert.ok(mats.size <= 16, 'materials shared: ' + mats.size);
  assert.strictEqual(buildNewMonsterMesh(THREE, 'wraith').children[0].children[0].geometry, buildNewMonsterMesh(THREE, 'valkyrie').children[0].children[0].geometry);
  assert.throws(() => buildNewMonsterMesh(THREE, 'nope'));
});
