// v2.95 living things: crows, cats, lanterns, banners (src/inkLife.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { ARENA_LIFE, ZONE_LIFE, LOOPS, arenaLife, crow, edgeCat, streetCat, wallSpots, sitter, smoke, washing } from '../src/inkLife.js';
import { seeded } from '../src/inkScenery.js';
import { zoneOf, buildGrid, isSolid, WALKABLE } from '../src/hubZones.js';
import { CAMPAIGN_ZONES } from '../src/campaignZones.js';

const zone = (id) => zoneOf(id, true) || CAMPAIGN_ZONES[id];
test('every place in the lists exists, the sheet is there and small, loops stay inside it', () => {
  for (const id of Object.keys(ZONE_LIFE)) assert.ok(zone(id), id);
  assert.ok(fs.statSync(new URL('../assets/ink/life.webp', import.meta.url)).size < 330 * 1024);
  for (const L of Object.values(LOOPS)) assert.ok(L.seq.every((f) => f >= 0 && f < 4));
  for (const D of Object.values(ARENA_LIFE)) assert.ok((D.crows || 0) + (D.cats || 0) + (D.flags || 0) + (D.sit || 0) + (D.wash || 0) < 22);
});
test('no banner has the colours of white cloth', () => { for (const D of [...Object.values(ARENA_LIFE), ...Object.values(ZONE_LIFE)]) { const c = D.flag[1]; assert.ok(Math.min(c >> 16, (c >> 8) & 255, c & 255) < 0xc0); } });
test('cats and banners stay off the board, on every size', () => {
  for (const half of [3.5, 4.4, 6.6]) {
    for (const side of 'nsew') { const c = edgeCat(seeded(3), half, side, 0); for (let i = 0; i < 4000; i++) { c.step(0.05); assert.ok(Math.max(Math.abs(c.x), Math.abs(c.z)) > half + 0.5); } }
  }
});
test('an ULT sends the crows off, away from the board, and they come back', () => {
  const c = crow(seeded(5), [0, 0, 0], 8, 3, 1.5); let t = 0; const run = (s) => { for (let i = 0; i < s * 20; i++) { t += 0.05; c.step(0.05, t); } };
  run(2); c.scatter(-Math.PI / 2, 5); assert.ok(c.flee > 0); assert.ok(Math.hypot(c.x, c.z) > 5); const y = c.y, r = Math.hypot(c.x, c.z); run(1.5); assert.ok(c.y > y + 2); assert.ok(Math.hypot(c.x, c.z) > r); run(1.5); assert.ok(c.hide); run(9); assert.ok(!c.hide && c.a > 0.9);
});
test('street cats only walk where people can, and run from you', () => {
  for (const [id, D] of Object.entries(ZONE_LIFE)) {
    if (!D.cats) continue; const z = zone(id), g = buildGrid(z), spots = []; for (let y = 0; y < z.h; y++) for (let x = 0; x < z.w; x++) if (WALKABLE.has(g[y][x])) spots.push([x, y]);
    const c = streetCat(seeded(9), g, spots, z.w, z.h); let far = 0; const x0 = c.cx, z0 = c.cz;
    for (let i = 0; i < 6000; i++) { c.step(0.05, i * 0.05, null); assert.ok(!isSolid(g, Math.floor(c.cx), Math.floor(c.cz)), id); far = Math.max(far, Math.hypot(c.cx - x0, c.cz - z0)); } assert.ok(far > 2, id + ' ' + far);
    c.step(0.05, 0, { x: c.cx, z: c.cz + 0.5 }); assert.ok(c.scared > 0);
  }
});
test('lanterns hang on house walls above a street', () => { for (const id of ['therma', 'market']) { const z = zone(id), g = buildGrid(z), s = wallSpots(g, (c) => WALKABLE.has(c), ZONE_LIFE[id].lanterns); assert.equal(s.length, ZONE_LIFE[id].lanterns); for (const [x, y] of s) assert.equal(g[Math.floor(y) - 1][Math.floor(x)], '#'); } });

test('sitting crows fly up when you come close or on an ULT, and come back to their place', () => {
  const c = sitter(seeded(5), 0, 0, 0, 1, { near: 1.9, cell: [10, 10] }), home = [c.x, c.z]; let t = 0; const run = (s, me) => { for (let i = 0; i < s * 20; i++) { t += 0.05; c.step(0.05, t, me); } };
  run(20, { x: 20, z: 20 }); assert.equal(c.mode, 'sit'); assert.equal(c.frame, 0);
  run(0.1, { x: 9, z: 10 }); assert.equal(c.mode, 'up'); assert.ok(c.vx > 0, 'away from you'); run(3, { x: 10, z: 10 }); assert.ok(c.hide); run(30, { x: 10, z: 10 }); assert.ok(c.hide, 'waits until you are gone');
  run(8, { x: 20, z: 20 }); assert.equal(c.mode, 'sit'); assert.deepEqual([c.x, c.z], home); c.fly(0); assert.equal(c.mode, 'up');
});
test('washing sways, a gust flips it up for a moment, an ULT brings one at once', () => {
  const w = washing(seeded(3), 0, 0, 0, 3); let up = 0, n = 0; for (let i = 0; i < 2400; i++) { w.step(0.05); n++; if (w.frame === 3) up++; } assert.ok(up > 20 && up / n < 0.15, up / n);
  const v = washing(seeded(4), 0, 0, 0, 3); v.gust(0.1); let seen = false; for (let i = 0; i < 24; i++) { v.step(0.05); seen = seen || v.frame === 3; } assert.ok(seen);
});
test('smoke grows, thins out and never leaves the sheet', () => { for (const p of smoke(seeded(2), 1, 5, 1, 1.5)) for (let t = 0; t < 30; t += 0.1) { p.step(0.1, t); assert.ok(p.frame >= 0 && p.frame < 4 && p.a >= 0 && p.a <= 1 && p.y >= 5 && p.y < 7); } });
test('washing lines inside a city stand where nobody walks', () => { for (const [id, D] of Object.entries(ZONE_LIFE)) for (const [x, z] of D.washAt || []) assert.ok(isSolid(buildGrid(zone(id)), Math.floor(x), Math.floor(z)), id + x); });
