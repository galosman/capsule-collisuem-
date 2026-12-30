// Placement + subs (safeZone.js): the zone, placing, trading places, who may be swapped and what the newcomer brings along.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, withoutLeader, cloneState, endTurn, symbolOf, unitAt, tilesOf, movableTiles, attackTargets, abilityTargets, abilityBlocked, canAttack, hasUsefulAction, cfgOf, ROSTER, squadCost, terrainAt, mulberry32, randomTeam } from '../src/rules.js';
import { SAFE, autoPlace, atHome, benchOf, benchSize, benchable, canPlace, inZoneTile, performSub, place, placeTiles, randomBench, subBlocked, subHp, subOptions, zoneAt, zoneTiles } from '../src/safeZone.js';
import { planAction } from '../src/ai.js';
import { applyAction } from './helpers.mjs';

const seeded = (n) => () => ((n = (n * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const make = (o = {}, bench = { player: ['wraith', 'valkyrie'], enemy: ['briarbow', 'tidewarden'] }) => createState({ map: 'classic', seed: 3, commanders: { player: 'cleo', enemy: 'therma' }, subs: { cost: SAFE.cost, bench }, ...o });
const one = (s, type, team = 'player') => s.units.find((u) => u.team === team && u.type === type);

test('without the option nothing is there', () => {
  const s = createState({ map: 'classic', seed: 3 });
  assert.ok(!s.subs && !s.bench && !s.home); assert.equal(subBlocked(s, one(s, 'ironKnight')), 'off');
});
test('bench seats: 1 up to 3v3, 2 up to 6v6, 3 above', () => assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8].map(benchSize), [1, 1, 1, 2, 2, 2, 3, 3]));
test('the zone belongs to the base\'s start tile, not to a commander who walked off (ZONE STAYS)', () => {
  const s = make(), c = symbolOf(s, 'player'), n = zoneTiles(s, 'player').length, h = { x: c.x, z: c.z }; c.x += 1; c.z -= 1;
  assert.equal(zoneTiles(s, 'player').length, n); assert.ok(inZoneTile(s, 'player', h.x, h.z)); assert.ok(!inZoneTile(s, 'player', symbolOf(s, 'enemy').x, symbolOf(s, 'enemy').z));
});
test('walking zones: the zone goes with the base piece, or with the commander on the field and back to the base when they fall', () => {
  const s = make({ subs: { cost: 2, walk: true, bench: { player: ['wraith'], enemy: [] } } }), c = symbolOf(s, 'player'), h = { ...s.home.player }, k = one(s, 'ironKnight');
  c.x = 4; c.z = 4; k.x = 8; k.z = 4; assert.deepEqual(zoneAt(s, 'player'), { x: 4, z: 4, reach: SAFE.reach }); assert.equal(subBlocked(s, k), null);
  assert.ok(placeTiles(s, k).every((t) => Math.abs(t.x - h.x) + Math.abs(t.z - h.z) <= SAFE.reach), 'placing still means the start corner');
  c.x = h.x; c.z = h.z; assert.equal(subBlocked(s, k), 'zone');
  const f = make({ commanders: { player: 'orphan', enemy: 'therma' }, field: { player: { advisor: 'kira' } }, subs: { cost: 2, walk: true, bench: { player: ['wraith'], enemy: [] } } });
  const o = f.units.find((u) => u.type === 'fieldOrphan'), m = f.units.find((u) => u.team === 'player' && !u.cmd && !cfgOf(u).isSymbol && squadCost(u.type) === 1); o.x = 5; o.z = 4; m.x = 5; m.z = 1;
  assert.deepEqual(zoneAt(f, 'player'), { x: 5, z: 4, reach: SAFE.field }); assert.ok(atHome(f, m)); assert.ok(zoneAt(cloneState(f), 'player').x === 5);
  o.hp = 0; o.alive = false; assert.deepEqual(zoneAt(f, 'player'), { x: f.home.player.x, z: f.home.player.z, reach: SAFE.reach }); assert.ok(!atHome(f, m));
});
test('placing: free tile, trading places, never outside, on lava or onto the base', () => {
  const s = make(), k = one(s, 'ironKnight'), d = one(s, 'flameDragon'), c = symbolOf(s, 'player');
  const t = placeTiles(s, k).find((q) => !unitAt(s, q.x, q.z)); assert.ok(place(s, k, t.x, t.z)); assert.deepEqual([k.x, k.z], [t.x, t.z]);
  const was = [k.x, k.z, d.x, d.z]; assert.ok(place(s, k, d.x, d.z)); assert.deepEqual([d.x, d.z, k.x, k.z], was);
  assert.ok(!place(s, k, 4, 0)); assert.ok(!place(s, k, c.x, c.z)); assert.ok(!canPlace(c)); assert.ok(placeTiles(s, k).every((q) => terrainAt(s, q.x, q.z) !== 'Lava'));
});
test('the computer lines up in its own zone on every map, nobody shares a tile', () => {
  for (const map of ['classic', 'khemet', 'ashford', 'azurea', 'court14']) for (const squad of [5, 8]) for (let i = 1; i < 5; i++) {
    const s = make({ map, squad }); assert.ok(autoPlace(s, 'enemy', seeded(i)), map + squad);
    const seen = new Set();
    for (const u of s.units) for (const t of tilesOf(u)) { assert.ok(!seen.has(t.x + ',' + t.z)); seen.add(t.x + ',' + t.z); if (u.team === 'enemy') assert.ok(inZoneTile(s, 'enemy', t.x, t.z)); }
  }
});
test('a sub: same tile, same share of health, costs AP, and the newcomer sits out the turn', () => {
  const s = make(), k = one(s, 'ironKnight'), ap = s.ap, at = [k.x, k.z]; k.hp = Math.round(k.maxHp / 2); k.status = { burn: 2 };
  const ev = performSub(s, k, 'wraith'), w = one(s, 'wraith');
  assert.equal(ev.type, 'sub'); assert.deepEqual([w.x, w.z], at); assert.equal(s.ap, ap - SAFE.cost); assert.equal(w.hp, subHp({ hp: 56, maxHp: 112 }, w)); assert.equal(w.hp, Math.floor(w.maxHp / 2));
  assert.ok(!one(s, 'ironKnight')); const b = benchOf(s, 'player').find((q) => q.type === 'ironKnight'); assert.equal(b.hp, 56); assert.ok(!b.status);
  assert.equal(movableTiles(s, w).length + attackTargets(s, w).length + abilityTargets(s, w).length, 0); assert.equal(subBlocked(s, w), 'used');
  endTurn(s); endTurn(s); assert.ok(movableTiles(s, w).length > 0, 'free again next turn');
});
test('a hurt newcomer skips its skill too, and can\'t hit a neighbour', () => {
  const s = make({}, { player: ['briarbow'], enemy: [] }), k = one(s, 'ironKnight'); performSub(s, k, 'briarbow'); const b = one(s, 'briarbow'), e = one(s, 'flameDragon', 'enemy'); e.x = b.x; e.z = b.z - 1;
  assert.equal(abilityBlocked(s, b), 'fresh'); assert.ok(!canAttack(s, b, e));
});
test('going in and out never heals and never brings anybody back', () => {
  const s = make(), k = one(s, 'ironKnight'); k.hp = 7; performSub(s, k, 'wraith'); endTurn(s); endTurn(s);
  const w = one(s, 'wraith'); assert.ok(w.hp <= Math.ceil(w.maxHp * 7 / 112)); performSub(s, w, 'ironKnight'); assert.ok(one(s, 'ironKnight').hp <= 7);
  const d = one(s, 'flameDragon'); d.hp = 0; d.alive = false; assert.ok(subBlocked(s, d));
});
test('who can\'t: commanders, two-slot people, outside the zone, no AP, twice a turn, frozen, the other side\'s turn', () => {
  const s = make({ teams: { player: ['kira', 'ironKnight', 'flameDragon', 'forestGolem'], enemy: null } }), k = one(s, 'ironKnight');
  assert.equal(subBlocked(s, symbolOf(s, 'player')), 'leader'); assert.equal(subBlocked(s, one(s, 'kira')), 'big'); assert.equal(subBlocked(s, one(s, 'flameDragon', 'enemy')), 'turn');
  const at = [k.x, k.z]; k.x = 4; k.z = 3; assert.ok(!atHome(s, k)); assert.equal(subBlocked(s, k), 'zone'); [k.x, k.z] = at;
  k.frozen = { by: 'enemy' }; assert.equal(subBlocked(s, k), 'held'); delete k.frozen;
  s.ap = 0; assert.equal(subBlocked(s, k), 'ap'); s.ap = 6; assert.ok(performSub(s, k, 'wraith')); assert.equal(subBlocked(s, one(s, 'flameDragon')), 'used'); assert.equal(performSub(s, one(s, 'flameDragon'), 'valkyrie'), null);
});
test('field commanders stay in, and a sub alone is still something to do', () => {
  const s = make({ commanders: { player: 'orphan', enemy: 'therma' }, field: { player: { advisor: 'bram' } } }), f = s.units.find((u) => u.team === 'player' && u.cmd && !cfgOf(u).isSymbol);
  assert.equal(subBlocked(s, f), 'leader');
  const t = make(); t.ap = 2; for (const u of t.units) if (u.team === 'player' && !cfgOf(u).isSymbol) u.acted = { at: 'x', n: 0 }; assert.ok(hasUsefulAction(t));
});
test('benches: only free one-slot people, a copy of the state works the same', () => {
  const b = randomBench(['ironKnight', 'flameDragon'], 3, seeded(9)); assert.equal(new Set(b).size, 3); assert.ok(b.every((t) => ROSTER.includes(t) && squadCost(t) === 1 && benchable(t, ['ironKnight', 'flameDragon'])));
  assert.equal(benchOf(make({}, { player: ['ironKnight', 'enforcer', 'wraith'], enemy: [] }), 'player').map((u) => u.type).join(), 'wraith');
  const s = cloneState(make()); assert.ok(performSub(s, one(s, 'ironKnight'), subOptions(s, one(s, 'ironKnight'))[0].id));
});
test('the last AP is enough: a sub costs 1, also for somebody who has used both actions', () => {
  assert.equal(SAFE.cost, 1);
  const s = make(), k = one(s, 'ironKnight'); s.ap = 1; k.acted = { at: '1:player', n: 2 };
  assert.ok(hasUsefulAction(s)); assert.ok(performSub(s, k, 'wraith')); assert.equal(s.ap, 0);
});
test('the computer spends a leftover AP on a better match-up, and keeps whoever is better already', () => {
  const play = (bench, type) => {
    const s = make({ teams: { player: [type, 'golem', 'seaSerpent', 'ironKnight', 'shadowFiend'].map((t) => (t === 'golem' ? 'forestGolem' : t)), enemy: null }, subs: { cost: 1, bench: { player: bench, enemy: [] } } }), k = one(s, type), e = one(s, 'flameDragon', 'enemy');
    for (const u of [...s.units]) if (u !== k && u !== e && !cfgOf(u).isSymbol) s.units.splice(s.units.indexOf(u), 1);
    k.x = 2; k.z = 6; e.x = 2; e.z = 5; k.acted = { at: s.turnNumber + ':player', n: 2 }; s.ap = 1; return planAction(s, 'player', 'normal', () => 0.5);
  };
  const a = play(['tidewarden'], 'briarbow'); assert.equal(a.type, 'sub', JSON.stringify(a)); assert.equal(play(['briarbow'], 'tidewarden').type, 'end');
});
test('the computer\'s subs are always legal, over whole fights', () => {
  let subs = 0;
  for (let i = 1; i <= 25; i++) {
    const rng = mulberry32(i * 77), A = withoutLeader(randomTeam(5, rng), 'cleo'), B = withoutLeader(randomTeam(5, rng), 'therma'), s = make({ seed: i, squad: 5, teams: { player: A, enemy: B } }, { player: randomBench(A, 2, rng), enemy: randomBench(B, 2, rng) }); let guard = 0;
    while (!s.winner && guard++ < 600) { const a = planAction(s, s.turn, 'normal', rng); if (a.type === 'sub') { assert.equal(subBlocked(s, s.units.find((u) => u.id === a.unitId)), null); subs++; } if (a.type === 'end' || !applyAction(s, a, rng)) { endTurn(s); continue; } assert.equal(benchOf(s, 'player').length, 2); }
  }
  assert.ok(subs > 0, 'it does use them');
});
