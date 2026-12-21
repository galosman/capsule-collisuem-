import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONES, buildGrid, isSolid, moveCircle, findPath, floodFrom, nearestInteractable, aggroEncounter, RANGE } from '../src/hubZones.js';
import { createExploreSave, PRICES } from '../src/exploreSave.js';
import { isValidTeam, createState } from '../src/rules.js';
import { CARDS } from '../src/cards.js';
import { ARENAS } from '../src/arenas.js';

const memStore = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const none = { cache: () => false, cleared: () => false };

for (const zone of Object.values(ZONES)) {
  const grid = buildGrid(zone);
  test(zone.id + ': grid has the declared size and the spawn is walkable', () => {
    assert.equal(grid.length, zone.h);
    for (const r of grid) assert.equal(r.length, zone.w);
    assert.ok(!isSolid(grid, zone.spawn.x, zone.spawn.z));
  });
  test(zone.id + ': every encounter, cache, NPC, exit and the trader can be reached from the spawn', () => {
    const seen = floodFrom(grid, Math.floor(zone.spawn.x), Math.floor(zone.spawn.z));
    const near = (cx, cz, r) => [...seen].some((k) => { const [x, z] = k.split(',').map(Number); return Math.hypot(x + 0.5 - cx, z + 0.5 - cz) <= r; });
    for (const e of zone.encounters) assert.ok(near(e.x, e.z, RANGE.aggro), 'encounter ' + e.id);
    for (const c of zone.caches) assert.ok(near(c.x + 0.5, c.z + 0.5, RANGE.cache - 0.2), 'cache ' + c.id);
    for (const n of zone.npcs) assert.ok(near(n.x + 0.5, n.z + 0.5, RANGE.npc - 0.2), 'npc ' + n.id);
    for (const x of zone.exits) assert.ok(near(x.x, x.z, RANGE.exit - 0.2), 'exit ' + x.id);
    assert.ok(near(zone.trader.x, zone.trader.z, RANGE.trader - 0.2), 'trader');
  });
  test(zone.id + ': wild packs are valid 5-slot teams and start a battle', () => {
    for (const e of zone.encounters) {
      assert.ok(isValidTeam(e.team), e.id);
      if (e.boss) continue;
      assert.equal(e.team[0], e.type);
      const s = createState({ arena: zone.arena || zone.theme, seed: 3, teams: { player: ['flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem'], enemy: e.team }, commanders: { player: 'cleo' } });
      assert.ok(s.units.some((u) => u.team === 'enemy' && u.type === e.type));
      assert.equal(s.board.length, ARENAS[zone.arena || zone.theme].size);
    }
  });
}

test('collision: walls stop you, and you slide along them', () => {
  const grid = buildGrid(ZONES.ashford);
  // North wall (rows 0-1 are buildings): walking up from row 3 stops at the wall edge.
  let p = { x: 20.5, z: 3.5 };
  p = moveCircle(grid, p, 0, -5, 0.3);
  assert.ok(Math.abs(p.z - 2.3) < 0.05, 'stopped at z=' + p.z);
  // Diagonal into the wall slides sideways.
  const q = moveCircle(grid, { x: 20.5, z: 2.4 }, 1, -1, 0.3);
  assert.ok(q.x > 21.3 && q.z >= 2.29);
  // The canal blocks; the bridge does not.
  const c = moveCircle(grid, { x: 6.5, z: 15.5 }, 0, 5, 0.3);
  assert.ok(c.z < 16, 'fence/canal blocks');
  const b = moveCircle(grid, { x: 11.9, z: 15.5 }, 0, 6, 0.3);
  assert.ok(b.z > 20, 'bridge crosses, z=' + b.z);
});

test('pathfinding goes around the canal and to a solid target\'s side', () => {
  const grid = buildGrid(ZONES.ashford);
  const path = findPath(grid, { x: 6, z: 14 }, { x: 6, z: 21 });
  assert.ok(path && path.length > 7);
  for (const s of path) assert.ok(!isSolid(grid, s.x, s.z));
  const toCache = findPath(grid, { x: 13, z: 8 }, { x: 2, z: 2 });
  assert.ok(toCache, 'path next to the NW cache');
  const end = toCache[toCache.length - 1];
  assert.ok(Math.max(Math.abs(end.x - 2), Math.abs(end.z - 2)) === 1);
});

test('interactables: nearest wins, cleared/opened ones disappear, walking into a wild monster aggroes', () => {
  const z = ZONES.ashford, e = z.encounters[0];
  assert.equal(nearestInteractable(z, { x: e.x + 1.5, z: e.z }, none).kind, 'encounter');
  assert.equal(nearestInteractable(z, { x: e.x + 1.5, z: e.z }, { cache: () => false, cleared: (id) => id === e.id }), null);
  assert.equal(aggroEncounter(z, { x: e.x + 0.5, z: e.z }, none), e);
  assert.equal(aggroEncounter(z, { x: e.x + 2, z: e.z }, none), null);
  const c = z.caches[0];
  assert.equal(nearestInteractable(z, { x: c.x + 1.5, z: c.z + 1.5 }, none).kind, 'cache');
  assert.equal(nearestInteractable(z, { x: z.trader.x, z: z.trader.z + 1.5 }, none).kind, 'trader');
});

test('explore save: gold, caches, encounters, position, trader persist and sanitize', () => {
  const st = memStore();
  const a = createExploreSave(st);
  assert.equal(a.gold, 0);
  a.addGold(130); assert.ok(a.openCache('c1')); assert.ok(!a.openCache('c1'));
  assert.ok(a.clear('e1')); a.setPos('ashford', 4.2, 9.1, 1.5);
  const b = createExploreSave(st);
  assert.equal(b.gold, 130); assert.ok(b.cache('c1')); assert.ok(b.cleared('e1'));
  assert.deepEqual(b.pos('ashford'), { x: 4.2, z: 9.1, face: 1.5 });
  assert.ok(!b.spend(500)); assert.ok(b.spend(30)); assert.equal(b.gold, 100);
  st.setItem('capsule.explore.v1', '{"gold":-5,"caches":"x","pos":{"a":{"x":"bad"}},"offers":{"ashford":["nope"]}}');
  const c = createExploreSave(st);
  assert.equal(c.gold, 0); assert.deepEqual(c.pos('a'), null);
});

test('trader: three offers by rarity, stable until bought, price paid, maxed cards never offered', () => {
  const s = createExploreSave(memStore());
  const coll = { vitality: 3, sharpened: 1 };
  const o = s.offers('ashford', coll, () => 0.1);
  assert.equal(o.length, 3);
  assert.deepEqual(o.map((x) => CARDS[x.id].rarity), ['common', 'uncommon', 'rare']);
  assert.ok(o.every((x) => x.id !== 'vitality'));
  assert.deepEqual(s.offers('ashford', coll, () => 0.9).map((x) => x.id), o.map((x) => x.id));
  assert.equal(s.buy('ashford', 0, coll), null, 'no gold');
  s.addGold(PRICES.common + 5);
  assert.equal(s.buy('ashford', 0, coll), o[0].id);
  assert.equal(s.gold, 5);
});
