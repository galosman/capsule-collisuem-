// v2.95 living things: crows, cats, lanterns, banners (src/inkLife.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { ARENA_LIFE, ZONE_LIFE, LOOPS, arenaLife, crow, edgeCat, streetCat, wallSpots } from '../src/inkLife.js';
import { seeded } from '../src/inkScenery.js';
import { zoneOf, buildGrid, isSolid, WALKABLE } from '../src/hubZones.js';
import { CAMPAIGN_ZONES } from '../src/campaignZones.js';

const zone = (id) => zoneOf(id, true) || CAMPAIGN_ZONES[id];
test('every place in the lists exists, the sheet is there and small, loops stay inside it', () => {
  for (const id of Object.keys(ZONE_LIFE)) assert.ok(zone(id), id);
  assert.ok(fs.statSync(new URL('../assets/ink/life.webp', import.meta.url)).size < 200 * 1024);
  for (const L of Object.values(LOOPS)) assert.ok(L.seq.every((f) => f >= 0 && f < 4));
  for (const D of Object.values(ARENA_LIFE)) assert.ok((D.crows || 0) + (D.cats || 0) + (D.flags || 0) < 16);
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
