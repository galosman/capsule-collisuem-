import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {
  NEW_MONSTERS, NEW_MONSTER_IDS, NEW_MONSTERS_CONFIG, NEW_SPECIAL_KINDS, RARE_MONSTERS,
  shadowStepTiles, magmaSurgeBonus, purpleMoveTilesFor, canEnterTerrain, buildNewMonsterMesh
} from '../src/newMonstersData.js';

const plains = () => Array.from({ length: 8 }, () => Array(8).fill('Plains'));
const xy = (tiles) => tiles.map((t) => [t.x, t.z]);
const has = (tiles, x, z) => tiles.some((t) => t.x === x && t.z === z);

test('six newer monsters: one per element plus the rare Solarion', () => {
  assert.deepEqual(NEW_MONSTER_IDS, ['valkyrie', 'wraith', 'pyroclast', 'tidewarden', 'briarbow', 'solarion']);
  assert.deepEqual(NEW_MONSTER_IDS.slice(0, 5).map((id) => NEW_MONSTERS[id].element).sort(), ['Dark', 'Fire', 'Light', 'Water', 'Wood']);
  assert.deepEqual(RARE_MONSTERS, ['solarion']);
  assert.deepEqual(NEW_SPECIAL_KINDS, ['phaseThrough']);
});

test('exact stats', () => {
  const s = (id) => { const m = NEW_MONSTERS[id]; return [m.hp, m.atk, m.def, m.move, m.range]; };
  assert.deepEqual(s('valkyrie'), [96, 24, 17, 3, 2]);
  assert.deepEqual(s('wraith'), [68, 28, 8, 4, 1]);
  assert.deepEqual(s('pyroclast'), [100, 30, 14, 2, 2]);
  assert.deepEqual(s('tidewarden'), [128, 21, 25, 2, 1]);
  assert.deepEqual(s('briarbow'), [78, 22, 10, 3, 3]);
  assert.deepEqual(s('solarion'), [110, 18, 16, 1, 1]);
});

test('abilities are varied and not movement; only Wraith keeps a dash', () => {
  const N = NEW_MONSTERS;
  assert.deepEqual([N.valkyrie.ability.id, N.valkyrie.ability.kind, N.valkyrie.ability.cost], ['aegis', 'ally', 2]);
  assert.deepEqual([N.pyroclast.ability.id, N.pyroclast.ability.kind, N.pyroclast.ability.cost], ['eruption', 'enemy', 4]);
  assert.deepEqual([N.briarbow.ability.id, N.briarbow.ability.kind, N.briarbow.ability.cost], ['volley', 'line', 4]);
  assert.deepEqual([N.solarion.ability.id, N.solarion.ability.cost, N.solarion.ability.charge], ['nova', 6, 2]);
  assert.equal(N.tidewarden.ability, undefined, 'stat-only');
  assert.equal(N.wraith.ability, undefined);
  assert.equal(N.wraith.purpleMove.name, 'Phase Step');
  for (const id of NEW_MONSTER_IDS) if (id !== 'wraith') assert.equal(NEW_MONSTERS_CONFIG[id].special, undefined, id);
  assert.equal(NEW_MONSTERS_CONFIG.wraith.special.cost, 2);
  for (const id of NEW_MONSTER_IDS) {
    const m = NEW_MONSTERS[id];
    assert.ok(m.hp >= 65 && m.hp <= 130 && m.atk >= 18 && m.atk <= 30 && m.def >= 8 && m.def <= 25, id);
    assert.ok(m.move >= 1 && m.move <= 4 && m.range >= 1 && m.range <= 3, id);
  }
});

test('terrain flags', () => {
  const N = NEW_MONSTERS;
  assert.equal(N.pyroclast.lavaImmune, true);
  assert.equal(N.pyroclast.lavaAttackBonus, 2);
  assert.equal(N.tidewarden.waterWalk, true);
  assert.equal(N.briarbow.forestHeal, 8);
  assert.ok(canEnterTerrain(N.tidewarden, 'Water'));
  for (const id of ['valkyrie', 'wraith', 'pyroclast', 'briarbow', 'solarion']) assert.ok(!canEnterTerrain(N[id], 'Water'), id);
  assert.equal(magmaSurgeBonus([['Lava']], { x: 0, z: 0 }), 2);
  assert.equal(magmaSurgeBonus([['Plains']], { x: 0, z: 0 }), 0);
});

test('config entries match the rules.js monster shape', () => {
  for (const id of NEW_MONSTER_IDS) {
    const c = NEW_MONSTERS_CONFIG[id];
    for (const k of ['name', 'element', 'hp', 'atk', 'def', 'move', 'range', 'crit', 'model', 'role', 'trait']) assert.ok(k in c, id + ' ' + k);
    assert.equal(typeof c.purpleMoveTiles, 'undefined');
  }
});

test('Phase Step: phases through an adjacent ally or enemy only', () => {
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

test('purpleMoveTilesFor dispatches and every result is in bounds and unique', () => {
  const board = plains(); board[0][0] = 'Lava'; board[7][7] = 'Forest';
  for (const id of NEW_MONSTER_IDS) {
    if (id !== 'wraith') { assert.deepEqual(purpleMoveTilesFor(id, { x: 3, z: 3 }, { board, units: [] }), []); continue; }
    for (let z = 0; z < 8; z++) for (let x = 0; x < 8; x++) {
      const me = { x, z };
      const units = [me, { x: x + 1, z }];
      const t = purpleMoveTilesFor(id, me, { board, units });
      assert.deepEqual(t, shadowStepTiles(me, { board, units }));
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
  assert.equal(sigs.size, 6, 'each silhouette differs');
  assert.ok(geos.size <= 6, 'geometries shared: ' + geos.size);
  assert.ok(mats.size <= 16, 'materials shared: ' + mats.size);
  assert.strictEqual(buildNewMonsterMesh(THREE, 'wraith').children[0].children[0].geometry, buildNewMonsterMesh(THREE, 'valkyrie').children[0].children[0].geometry);
  assert.throws(() => buildNewMonsterMesh(THREE, 'nope'));
});
