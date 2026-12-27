// v2.163 the four story rooms: testers only, every door works both ways, nothing in them yet, fair battle maps.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ROOMS, ROOM_IDS, ROOM_ARENAS } from '../src/storyRooms.js';
import { ZONES, zoneOf, placeAt, buildGrid, floodFrom, exitOpen, nearestInteractable, RANGE } from '../src/hubZones.js';
import { ARENAS, ARENA_ORDER } from '../src/arenas.js';
import { PLACE_NAMES } from '../src/placeNames.js';
import { COMMANDERS } from '../src/commanders.js';
import { createState } from '../src/rules.js';

const none = { cleared: () => false, cache: () => false }, reach = (z) => floodFrom(buildGrid(z), Math.floor(z.spawn.x), Math.floor(z.spawn.z)), key = (p) => Math.floor(p.x) + ',' + Math.floor(p.z);
test('a regular player never gets in and sees no door', () => {
  for (const id of ROOM_IDS) {
    assert.equal(ROOMS[id].tester, true); assert.equal(zoneOf(id).id, 'ashford'); assert.equal(zoneOf(id, true), ROOMS[id]); assert.equal(placeAt(id), ROOMS[id]); assert.ok(!ZONES[id]);
    assert.ok(!ZONES[ROOMS[id].city].exits.some((x) => x.to === id)); assert.equal(ROOMS[id].short, PLACE_NAMES[id].toUpperCase()); if (ROOMS[id].walker) assert.ok(COMMANDERS[ROOMS[id].walker.slice(4)]); else assert.equal(id, 'bar');   // the bar (v2.177) is a place for whoever you are
  }
});
test('the door in the city leads in, the door in the room leads out, and neither traps you', () => {
  for (const id of ROOM_IDS) {
    const room = ROOMS[id], city = zoneOf(room.city, true), into = city.exits.find((x) => x.to === id), out = room.exits[0], inside = reach(room), outside = reach(city);
    assert.ok(exitOpen(into, none) && exitOpen(out, none)); assert.equal(out.to, city.id);
    assert.ok(inside.has(key(into.arrive)) && inside.has(key(room.spawn)), id + ' arrive'); assert.ok(outside.has(key(out.arrive)), id + ' back in the city');
    assert.equal(nearestInteractable(room, into.arrive, none).e.id, out.id); assert.equal(nearestInteractable(city, out.arrive, none).e.id, id, 'the door is what you use there');
    for (const e of city.encounters) assert.ok(Math.hypot(e.x - out.arrive.x, e.z - out.arrive.z) > RANGE.aggro + 0.5, id + ' next to ' + e.id);
    const floor = buildGrid(room).join('').match(/[.=S]/g).length; assert.equal(inside.size, floor, id + ' has a corner nobody can reach');
  }
});
test('places only: no people, fights, scenes or loot until Justin has written them', () => {
  for (const r of Object.values(ROOMS)) { if (r.id === 'bar') continue;   // v2.177 has guests, outskirts.test.mjs
    for (const k of ['encounters', 'caches', ...(r.id === 'warroom' ? [] : ['npcs'])])   // his four assistants are in the war room, crowd.test.mjs
      assert.equal(r[k].length, 0, r.id); assert.ok(!r.scenes && !r.trader); }
});
test('the battle maps are the same from both sides and only testers can pick them', () => {
  for (const id of ROOM_IDS) {
    const a = ARENAS[id], n = a.size; assert.equal(a, ROOM_ARENAS[id]); assert.equal(ROOMS[id].arena, id); assert.ok(!ARENA_ORDER.includes(id)); assert.equal(a.rows.length, n);
    a.rows.forEach((r, z) => { assert.equal(r.length, n); assert.equal(r, [...a.rows[n - 1 - z]].reverse().join(''), id + ' row ' + z); });
    const s = createState({ map: id, seed: 1 }); assert.equal(s.board.length, n); for (const u of s.units) assert.ok(!['Pillar', 'Crate', 'Void'].includes(s.board[u.z][u.x]), id + ' ' + u.type);
  }
});
