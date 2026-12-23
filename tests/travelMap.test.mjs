// v2.83 Story travel map: every walkable place has a pin, taps mean the nearest pin, the picture always fills the window.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SPOTS, LANDMARKS, ATLAS_IMG, ATLAS_SMALL, fitW, maxW, startView, clampView, zoomAt, spotAt } from '../src/travelMap.js';
import { toScreen, MAP_RATIO } from '../src/worldMap.js';
import { PLACE_NAMES } from '../src/placeNames.js';
import { ZONES, zoneOf, buildGrid, floodFrom, nearestInteractable, RANGE } from '../src/hubZones.js';
import { storyCard } from '../src/campaign.js';

const WINDOWS = [[390, 560], [320, 330], [574, 390], [1500, 1080], [800, 1000]];
test('every zone has a pin and a name, every prologue pin a prologue', () => {
  for (const id of Object.keys(ZONES)) { assert.ok(SPOTS[id], id); assert.equal(ZONES[id].short, PLACE_NAMES[id].toUpperCase()); }
  for (const [id, p] of Object.entries(SPOTS)) assert.ok(ZONES[id] || storyCard(p.origin), id);
  for (const id of [...Object.keys(SPOTS), ...Object.keys(LANDMARKS)]) assert.ok(PLACE_NAMES[id], id);
  for (const f of [ATLAS_IMG, ATLAS_SMALL]) assert.ok(fs.existsSync(new URL('../' + f, import.meta.url)), f);
});
test('every city has a travel point you can walk to, in open ground', () => {
  for (const id of Object.keys(ZONES)) {
    const z = zoneOf(id, true), g = buildGrid(z), t = z.travel, seen = floodFrom(g, Math.floor(z.spawn.x), Math.floor(z.spawn.z)); assert.ok(t, id);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) assert.ok(seen.has((Math.floor(t.x) + a) + ',' + (Math.floor(t.z) + b)), id + ' blocked at ' + a + ',' + b);
    for (const e of z.encounters) assert.ok(Math.hypot(e.x - t.x, e.z - t.z) > RANGE.aggro + 1.5, id + ' too close to a fight');
    assert.equal(nearestInteractable(z, { x: t.x, z: t.z + 0.9 }, { cleared: () => false, cache: () => false }).kind, 'travel', id);
  }
});
test('the storm city and the undecided places carry no name', () => {
  for (const p of [...Object.values(SPOTS), ...Object.values(LANDMARKS)]) {
    assert.ok(!(p.x > 0.63 && p.y < 0.4), 'storm city'); assert.ok(!(p.x > 0.7 && p.y > 0.63), 'factory city'); assert.ok(p.y > 0.35, 'far north');
  }
  assert.doesNotMatch(JSON.stringify(PLACE_NAMES), /storm|source|azurea/i);
});
test('a tap on any pin picks that pin, on every screen', () => {
  const ids = Object.keys(SPOTS);
  for (const [vw, vh] of WINDOWS) for (const id of ids) {
    const v = startView(vw, vh, ids), q = toScreen(v, vw, vh, SPOTS[id]);
    assert.ok(q.x > 5 && q.x < vw - 5 && q.y > 40 && q.y < vh, id + ' in view ' + vw);
    assert.equal(spotAt(v, vw, vh, q.x, q.y - 20, ids), id);
    for (const o of ids) if (o !== id) { const r = toScreen(v, vw, vh, SPOTS[o]); assert.ok(Math.hypot(r.x - q.x, r.y - q.y) > 40, id + ' and ' + o + ' too close at ' + vw); }
  }
  assert.equal(spotAt({ w: 1000, x: 0.5, y: 0.5 }, 390, 560, 5, 5, ids), null);
});
test('sliding and zooming never leave the picture', () => {
  for (const [vw, vh] of WINDOWS) for (const v0 of [{ w: 10, x: -3, y: 9 }, { w: 1e6, x: 2, y: -2 }, { w: 700, x: 0, y: 1 }]) {
    const v = clampView(v0, vw, vh), a = toScreen(v, vw, vh, { x: 0, y: 0 }), b = toScreen(v, vw, vh, { x: 1, y: 1 });
    assert.ok(v.w >= fitW(vw, vh) - 1e-6 && v.w <= maxW(vw, vh) + 1e-6);
    if (v.w >= vw) assert.ok(a.x <= 0.01 && b.x >= vw - 0.01); if (v.w / MAP_RATIO >= vh) assert.ok(a.y <= 0.01 && b.y >= vh - 0.01);
  }
  const v = clampView({ w: 1000, x: 0.5, y: 0.5 }, 390, 560), z = zoomAt(v, 1.3, 100, 200, 390, 560), at = (w) => [w.x + (100 - 195) / w.w, w.y + (200 - 280) / w.w * MAP_RATIO];
  at(v).forEach((n, i) => assert.ok(Math.abs(n - at(z)[i]) < 1e-9, 'the point under the finger stays'));
});
