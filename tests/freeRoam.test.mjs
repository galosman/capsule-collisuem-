// v2.206 (Justin): a story never leaks into free roam or into another city, and nobody starts a fight by being bumped into.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONES } from '../src/hubZones.js';
import { ROOMS } from '../src/storyRooms.js';
import { MISSIONS } from '../src/campaign.js';
import { SCENES } from '../src/story.js';

const CITIES = Object.values(ZONES), scenesOf = (z) => [...Object.entries(z.scenes || {}).filter(([k, v]) => v && k !== 'clearedBy').map(([, v]) => v), ...(z.errands || []).flatMap((e) => [e.ask, e.thanks, ...e.steps.map((s) => s.scene)].filter(Boolean))];
test('every city has its own fights, caches and scenes: no flag is shared', () => {
  for (const pick of [(z) => z.encounters.map((e) => e.id), (z) => z.caches.map((c) => c.id), (z) => [...new Set(scenesOf(z))]]) {
    const all = CITIES.flatMap(pick); assert.equal(new Set(all).size, all.length, all.filter((x, i) => all.indexOf(x) !== i).join());
  }
  for (const z of CITIES) for (const id of scenesOf(z)) assert.ok(SCENES[id], id);
});
test('a city only waits for its own fights before a scene or a boss', () => {
  for (const z of CITIES) { const own = z.encounters.map((e) => e.id); for (const id of [...((z.scenes || {}).clearedBy || []), ...z.encounters.flatMap((e) => e.requires || [])]) assert.ok(own.includes(id), z.id + ' ' + id); }
});
test('no city plays a scene that belongs to a story chapter', () => {
  const told = new Set(Object.values(MISSIONS).flatMap((m) => m.steps.flatMap((s) => [s.k === 'scene' && s.id, s.scene]).filter(Boolean)));
  for (const z of CITIES) for (const id of scenesOf(z)) assert.ok(!told.has(id), z.id + ' plays ' + id);
});
test('no city or room turns you into somebody else', () => {
  for (const z of [...CITIES, ...Object.values(ROOMS)]) { assert.equal(z.walker, undefined, z.id); assert.equal(z.fans, undefined, z.id); }
});
