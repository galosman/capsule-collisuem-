// v2.94 painted scenery, wide backdrops and arrival cards: everything named exists, nothing stands on a board or a street.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { ARENA_INK, ZONE_INK, BACKDROPS, layout } from '../src/inkScenery.js';
import { INK_ART } from '../src/inkArt.js';
import { CARDS } from '../src/arrivalCard.js';
import { MISSIONS } from '../src/campaign.js';
import { ZONES } from '../src/hubZones.js';
import { CAMPAIGN_ZONES } from '../src/campaignZones.js';

const zones = { ...ZONES, ...CAMPAIGN_ZONES }, file = (p) => fs.existsSync(new URL('../' + p, import.meta.url));
test('every painted piece is on its sheet and every picture file exists', () => {
  for (const [k, D] of [...Object.entries(ARENA_INK), ...Object.entries(ZONE_INK)]) {
    for (const [set, art, n] of [...D.rows, ...(Array.isArray(D.floor) ? D.floor : []), ...(D.cells || [])]) assert.ok(INK_ART[set] && INK_ART[set].items[art] && n > 0, `${k}: ${set}/${art}`);
    if (D.backdrop) assert.ok(BACKDROPS[D.backdrop], k);
  }
  for (const s of Object.keys(INK_ART)) assert.ok(file(`assets/ink/${s}.webp`), s);
  for (const b of Object.values(BACKDROPS)) assert.ok(file(b.src), b.src);
  for (const [id, src] of Object.entries(CARDS)) { assert.ok(file(src), src); assert.ok(zones[id], 'card for a place: ' + id); }
});
test('scenery stays off the board and off the walkable city, and out of the kept-clear strips', () => {
  for (const [k, D] of Object.entries(ARENA_INK)) for (const half of [4.4, 6.6]) for (const p of layout(D, half, half, 3)) assert.ok(Math.max(Math.abs(p.x), Math.abs(p.z)) > half, k + ' ' + p.art);
  for (const [k, D] of Object.entries(ZONE_INK)) { const z = zones[k], W = z.w / 2, H = z.h / 2; for (const p of layout(D, W, H, 5, { ox: W, oz: H })) {
    assert.ok(Math.abs(p.x) > W || Math.abs(p.z) > H, k + ' ' + p.art);
    for (const [a, b, c, d] of D.avoid) assert.ok(!(p.x + W > a && p.x + W < b && p.z + H > c && p.z + H < d), k + ' strip ' + p.art);
  } }
});
test('light for a phone: a few hundred pieces at most, the sheets stay small', () => {
  for (const D of [...Object.values(ARENA_INK), ...Object.values(ZONE_INK)]) assert.ok([...D.rows, ...(Array.isArray(D.floor) ? D.floor : []), ...(D.cells || [])].reduce((q, r) => q + r[2], 0) < 330);
  const dir = new URL('../assets/ink/', import.meta.url); for (const f of fs.readdirSync(dir)) assert.ok(fs.statSync(new URL(f, dir)).size < 360 * 1024, f);
});
test('the burning harbor follows Kael\'s closing video, nobody else gets it', () => {
  const k = MISSIONS.kael; assert.equal(k.steps.at(-1).k, 'video'); assert.ok(file(k.after.src)); assert.equal(Object.values(MISSIONS).filter((m) => m.after).length, 1);
});
