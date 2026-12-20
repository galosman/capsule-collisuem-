import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import {
  ENFORCER, GIANT_MONSTER_IDS, squadCostOf, teamSlotsUsed, isTeamWithinSlots,
  getFootprintTiles, unitTiles, unitOnTile, canOccupy, getValidGiantMoves, footprintDistance,
  getGiantAttackTargets, slamTargetTiles, slamDamage, resolveLockdownSlam, applyLockdownSlam,
  defaultSlamDirection, buildEnforcerMesh, animateEnforcer, giantCenterOffset, TILE_SIZE
} from '../src/giantMonstersData.js';

const plains = () => Array.from({ length: 8 }, () => Array(8).fill('Plains'));
const FP = ENFORCER.footprint;
// rules.js-style unit: x = col, z = row
const enforcer = (row, col, extra = {}) => ({ id: 'enf', type: 'enforcer', team: 'player', z: row, x: col, footprint: FP, element: 'Light', atk: ENFORCER.atk, def: ENFORCER.def, hp: ENFORCER.hp, move: ENFORCER.move, ...extra });
const foe = (id, row, col, extra = {}) => ({ id, team: 'enemy', z: row, x: col, element: 'Fire', def: 13, hp: 92, ...extra });
const ally = (id, row, col) => ({ id, team: 'player', z: row, x: col, element: 'Water', def: 18, hp: 96 });
const anchors = (moves) => moves.map((m) => [m.row, m.col]);

test('Enforcer definition', () => {
  assert.deepEqual(GIANT_MONSTER_IDS, ['enforcer']);
  assert.equal(ENFORCER.name, 'Enforcer');
  assert.equal(ENFORCER.element, 'Light');
  assert.deepEqual(ENFORCER.footprint, { rows: 1, cols: 2 });
  assert.equal(ENFORCER.squadCost, 2);
  assert.equal(ENFORCER.move, 2);
  assert.equal(ENFORCER.range, 1);
  assert.ok(ENFORCER.hp >= 180 && ENFORCER.def >= 28 && ENFORCER.atk >= 22, 'very high HP/DEF, solid ATK');
  assert.equal(ENFORCER.ability.name, 'Lockdown Slam');
  assert.equal(ENFORCER.ability.cost, 4);
  assert.equal(ENFORCER.ability.crashBonus, 2);
});

test('squad cost: Enforcer takes 2 of the 5 slots', () => {
  assert.equal(squadCostOf('enforcer'), 2);
  assert.equal(squadCostOf('flameDragon'), 1);
  assert.equal(teamSlotsUsed(['enforcer', 'flameDragon', 'ironKnight', 'seaSerpent']), 5);
  assert.equal(isTeamWithinSlots(['enforcer', 'flameDragon', 'ironKnight', 'seaSerpent']), true);
  assert.equal(isTeamWithinSlots(['enforcer', 'flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend']), false);
});

test('1x2 footprint tiles and board boundaries', () => {
  assert.deepEqual(getFootprintTiles(3, 4, FP), [[3, 4], [3, 5]]);
  assert.deepEqual(getFootprintTiles(3, 4, [1, 2]), [[3, 4], [3, 5]]);
  assert.deepEqual(getFootprintTiles(2, 2), [[2, 2]]);
  assert.deepEqual(unitTiles(enforcer(7, 0)), [[7, 0], [7, 1]]);
  const b = plains();
  assert.equal(canOccupy(b, 0, 0, FP), true);
  assert.equal(canOccupy(b, 7, 6, FP), true, 'cols 6-7 fit');
  assert.equal(canOccupy(b, 7, 7, FP), false, 'second tile would be col 8');
  assert.equal(canOccupy(b, -1, 3, FP), false);
  assert.equal(canOccupy(b, 8, 3, FP), false);
  assert.equal(canOccupy(b, 3, -1, FP), false);
});

test('terrain: water under either tile blocks the Light Enforcer, forest does not', () => {
  const t = plains(); t[4][5] = 'Water'; t[2][2] = 'Forest';
  assert.equal(canOccupy(t, 4, 4, FP), false, 'right half on water');
  assert.equal(canOccupy(t, 4, 5, FP), false, 'left half on water');
  assert.equal(canOccupy(t, 4, 6, FP), true);
  assert.equal(canOccupy(t, 2, 1, FP), true);
  assert.equal(canOccupy(t, 4, 4, FP, null, { element: 'Water' }), true, 'a water giant could stand there');
});

test('collision: neither tile may overlap another unit, but its own tiles never block', () => {
  const e = enforcer(4, 3);
  const board = { tiles: plains(), units: [e, foe('f', 4, 6), ally('a', 3, 3)] };
  assert.equal(canOccupy(board, 4, 4, FP, 'enf'), true, 'slide right onto its own old tile');
  assert.equal(canOccupy(board, 4, 2, FP, 'enf'), true, 'slide left');
  assert.equal(canOccupy(board, 4, 5, FP, 'enf'), false, 'right half hits the foe at col 6');
  assert.equal(canOccupy(board, 3, 2, FP, 'enf'), false, 'right half hits the ally at col 3');
  assert.equal(canOccupy(board, 4, 4, FP), false, 'without the id its own body blocks');
  // a dead unit never blocks
  board.units[1].alive = false;
  assert.equal(canOccupy(board, 4, 5, FP, 'enf'), true);
  // works with the rules.js state shape too (board = terrain[z][x])
  const state = { board: plains(), units: [e, foe('f', 4, 6)] };
  assert.equal(canOccupy(state, 4, 5, FP, 'enf'), false);
  assert.equal(unitOnTile(state, 4, 4)?.id, 'enf', 'both tiles belong to the Enforcer');
  assert.equal(unitOnTile(state, 4, 3)?.id, 'enf');
});

test('movement: up to 2 steps, whole body shifts, blocked by units, edges and water', () => {
  const e = enforcer(4, 3);
  const open = getValidGiantMoves({ tiles: plains(), units: [e] }, e);
  // 2 steps of Manhattan movement for the anchor = 12 destinations on an open board
  assert.equal(open.length, 12);
  assert.ok(open.every((m) => Math.abs(m.row - 4) + Math.abs(m.col - 3) <= 2 && m.cost <= 2));
  assert.deepEqual(open.find((m) => m.row === 2 && m.col === 3).path, [[4, 3], [3, 3], [2, 3]]);

  // edge: anchored at col 6 the giant can never go right
  const edge = enforcer(4, 6);
  assert.ok(!anchors(getValidGiantMoves({ tiles: plains(), units: [edge] }, edge)).some(([, c]) => c > 6));

  // a foe above the right half blocks moving up, and the path through it
  const t = plains(); t[5][3] = 'Water'; t[5][4] = 'Water';
  const units = [e, foe('f', 3, 4)];
  const moves = anchors(getValidGiantMoves({ tiles: t, units }, e));
  assert.ok(!moves.some(([r, c]) => r === 3 && (c === 3 || c === 4)), 'up is blocked by the foe');
  assert.ok(!moves.some(([r]) => r > 4), 'water row below blocks moving down');
  assert.ok(moves.some(([r, c]) => r === 3 && c === 2), 'left then up still works around it');
  assert.ok(!moves.some(([r, c]) => r === 2 && c === 3), 'cannot pass through the foe');
});

test('movement: forest costs 2 when either half enters it', () => {
  const t = plains(); t[3][4] = 'Forest';
  const e = enforcer(4, 3);
  const m = getValidGiantMoves({ tiles: t, units: [e] }, e);
  const up = m.find((x) => x.row === 3 && x.col === 3);
  assert.equal(up.cost, 2, 'right half steps into forest');
  assert.ok(!m.some((x) => x.row === 2 && x.col === 3), 'no budget left after the forest step');
});

test('shared hitbox: range 1 from EITHER tile, diagonals included (Chebyshev like rules.js)', () => {
  const e = enforcer(4, 3);                         // tiles (4,3) (4,4)
  const units = [e, foe('left', 4, 2), foe('right', 4, 5), foe('aboveR', 3, 4), foe('diag', 5, 5), foe('far', 4, 6), foe('far2', 2, 3), ally('mate', 5, 3)];
  const ids = getGiantAttackTargets({ tiles: plains(), units }, e).map((u) => u.id).sort();
  assert.deepEqual(ids, ['aboveR', 'diag', 'left', 'right']);
  // and both halves can be hit: a foe next to the right half is at distance 1 from the giant
  assert.equal(footprintDistance(foe('x', 4, 5), e), 1);
  assert.equal(footprintDistance(foe('x', 4, 1), e), 2);
});

test('Lockdown Slam: target tiles per direction', () => {
  const e = enforcer(4, 3);
  assert.equal(defaultSlamDirection(e), 'up');
  assert.equal(defaultSlamDirection({ ...e, team: 'enemy' }), 'down');
  assert.deepEqual(slamTargetTiles(e, 'up'), [[3, 3], [3, 4]]);
  assert.deepEqual(slamTargetTiles(e, 'down'), [[5, 3], [5, 4]]);
  assert.deepEqual(slamTargetTiles(e, 'left'), [[4, 2], [4, 1]]);
  assert.deepEqual(slamTargetTiles(e, 'right'), [[4, 5], [4, 6]]);
  assert.deepEqual(slamTargetTiles(enforcer(0, 3), 'up'), [], 'nothing in front at the top edge');
  assert.throws(() => slamTargetTiles(e, 'sideways'));
});

test('Lockdown Slam: heavy damage + knockback 1 on both tiles, allies untouched', () => {
  const e = enforcer(4, 3);
  const a = foe('a', 3, 3), b = foe('b', 3, 4, { element: 'Dark', def: 9, hp: 70 }), mate = ally('m', 5, 3);
  const r = resolveLockdownSlam({ tiles: plains(), units: [e, a, b, mate] }, e, 'up');
  assert.equal(r.cost, 4);
  assert.deepEqual(r.tiles, [[3, 3], [3, 4]]);
  assert.equal(r.hits.length, 2);
  const ha = r.hits.find((h) => h.unitId === 'a'), hb = r.hits.find((h) => h.unitId === 'b');
  assert.deepEqual([ha.from, ha.to, ha.crashed], [[3, 3], [2, 3], false]);
  assert.deepEqual([hb.from, hb.to, hb.crashed], [[3, 4], [2, 4], false]);
  assert.equal(ha.damage, slamDamage(e, a));
  assert.ok(ha.damage > 25 * 1 - 13 * 0.42, 'harder than a plain attack');
  assert.ok(hb.damage > ha.damage, 'Light is strong vs Dark');
  assert.equal(ha.crashDamage, 0);
  // pure: nothing changed yet
  assert.deepEqual([a.z, a.x, a.hp], [3, 3, 92]);
  applyLockdownSlam([a, b], r);
  assert.deepEqual([a.z, a.x, a.hp], [2, 3, 92 - ha.total]);
});

test('Lockdown Slam: crash into the board edge = +2 and stays put', () => {
  const e = enforcer(1, 3);
  const a = foe('a', 0, 3);
  const r = resolveLockdownSlam({ tiles: plains(), units: [e, a] }, e, 'up');
  const h = r.hits[0];
  assert.equal(h.crashed, true);
  assert.equal(h.crashReason, 'edge');
  assert.equal(h.crashDamage, 2);
  assert.equal(h.total, slamDamage(e, a) + 2);
  assert.deepEqual(h.to, [0, 3]);
});

test('Lockdown Slam: crash into impassable terrain or another unit = +2', () => {
  const t = plains(); t[2][3] = 'Water';
  const e = enforcer(4, 3);
  const fire = foe('fire', 3, 3), wall = foe('wall', 2, 4), behind = foe('behind', 3, 4);
  const r = resolveLockdownSlam({ tiles: t, units: [e, fire, behind, wall] }, e, 'up');
  const hf = r.hits.find((h) => h.unitId === 'fire'), hb = r.hits.find((h) => h.unitId === 'behind');
  assert.equal(hf.crashReason, 'terrain', 'Fire capsule cannot be pushed into water');
  assert.equal(hf.crashDamage, 2);
  assert.equal(hb.crashReason, 'unit', 'pushed into another unit');
  assert.equal(hb.total, hb.damage + 2);
  assert.ok(!r.hits.some((h) => h.unitId === 'wall'), 'the unit behind is not hit');
  // a Water capsule CAN be pushed into water: no crash
  const sea = foe('sea', 3, 3, { element: 'Water' });
  const r2 = resolveLockdownSlam({ tiles: t, units: [e, sea] }, e, 'up');
  assert.equal(r2.hits[0].crashed, false);
  assert.deepEqual(r2.hits[0].to, [2, 3]);
});

test('Lockdown Slam sideways: the far target moves first so the near one is not blocked', () => {
  const e = enforcer(4, 3);
  const near = foe('near', 4, 5), far = foe('far', 4, 6);
  const r = resolveLockdownSlam({ tiles: plains(), units: [e, near, far] }, e, 'right');
  const hn = r.hits.find((h) => h.unitId === 'near'), hf = r.hits.find((h) => h.unitId === 'far');
  assert.deepEqual([hf.to, hf.crashed], [[4, 7], false]);
  assert.deepEqual([hn.to, hn.crashed], [[4, 6], false]);
  // with the far one against the edge, both crash
  const e2 = enforcer(4, 4);
  const r2 = resolveLockdownSlam({ tiles: plains(), units: [e2, foe('n', 4, 6), foe('f', 4, 7)] }, e2, 'right');
  assert.deepEqual(r2.hits.map((h) => h.crashReason).sort(), ['edge', 'unit']);
});

test('Lockdown Slam: a killed target is not pushed and frees its tile', () => {
  const e = enforcer(4, 3);
  const weak = foe('weak', 3, 3, { hp: 5 });
  const r = resolveLockdownSlam({ tiles: plains(), units: [e, weak] }, e, 'up');
  assert.equal(r.hits[0].killed, true);
  assert.deepEqual(r.hits[0].to, [3, 3]);
  applyLockdownSlam([weak], r);
  assert.equal(weak.alive, false);
  assert.equal(weak.hp, 0);
});

test('Lockdown Slam hits a giant enemy once and pushes its whole body', () => {
  const e = enforcer(4, 3);
  const big = { ...enforcer(3, 3), id: 'bigfoe', team: 'enemy' };
  const r = resolveLockdownSlam({ tiles: plains(), units: [e, big] }, e, 'up');
  assert.equal(r.hits.length, 1);
  assert.deepEqual(r.hits[0].to, [2, 3]);
});

test('mesh: spans 2 tiles, reuses geometry and materials', () => {
  const m1 = buildEnforcerMesh(THREE, 'player');
  const m2 = buildEnforcerMesh(THREE, 'enemy');
  const box = new THREE.Box3().setFromObject(m1);
  const w = box.max.x - box.min.x, d = box.max.z - box.min.z;
  assert.ok(w > TILE_SIZE * 1.5 && w <= TILE_SIZE * 2, 'about 2 tiles wide: ' + w.toFixed(2));
  assert.ok(d < TILE_SIZE, 'one tile deep: ' + d.toFixed(2));
  const meshes = (g) => { const out = []; g.traverse((o) => o.isMesh && out.push(o)); return out; };
  const a = meshes(m1), b = meshes(m2);
  assert.ok(a.length < 60, 'mesh count ' + a.length);
  assert.ok(new Set(a.map((o) => o.geometry)).size <= 4, 'shared geometries');
  assert.ok(new Set([...a, ...b].map((o) => o.material)).size <= 6, 'shared materials across both teams');
  assert.equal(a[0].geometry, b[0].geometry);
  assert.deepEqual(m1.userData.footprint, { rows: 1, cols: 2 });
  assert.deepEqual(giantCenterOffset(), { x: TILE_SIZE / 2, z: 0 });
  animateEnforcer(m1, 1.2, 1);
  assert.ok(m1.userData.anim.length === 3);
});
