import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { CITY_SKINS, skinOf, outlined, lineWidth } from '../src/inkCity.js';
const k = (o) => CITY_SKINS[skinOf({ sx: 1, sy: 4, sz: 1, ...o })];
test('city skins: the sheet is painted in the order the game reads', () => {
  const src = fs.readFileSync(new URL('../tools/ink-art/city.js', import.meta.url), 'utf8'), kinds = [...src.slice(src.indexOf('const CITY =')).matchAll(/^  (\w+)\(g\)/gm)].map((m) => m[1]);
  assert.deepEqual(kinds, CITY_SKINS); assert.ok(fs.statSync(new URL('../assets/ink/city.webp', import.meta.url)).size < 80000);
});
test('city skins: walls, roofs, wood and ground get the right brush', () => {
  for (const c of [0x7a3b2e, 0x6b3328, 0x744030, 0x6e4032, 0x54404a]) assert.equal(k({ color: c }), 'brick', c.toString(16));
  for (const c of [0xc8a070, 0xb8905e, 0xa88050]) assert.equal(k({ color: c }), 'stone');
  for (const c of [0x343c4a, 0x5e5852]) assert.equal(k({ color: c }), 'concrete');
  assert.equal(k({ roof: true, color: 0x343a46 }), 'roof'); assert.equal(k({ sy: 0.8, color: 0x6e4c2e }), 'wood');
  assert.equal(k({ sx: 60, sz: 14, sy: 0.5, color: 0x6e4c2e }), 'wash', 'open ground is never planks');
  assert.equal(k({ sy: 0.3, color: 0x9fd0ea }), 'wash');
});
test('city outlines: things that stand up, no floor tiles, no thin rails', () => {
  assert.ok(outlined({ sx: 1, sy: 4, sz: 1, top: 4 })); assert.ok(!outlined({ sx: 1, sy: 0.5, sz: 1, top: 0 })); assert.ok(!outlined({ sx: 0.05, sy: 0.05, sz: 2, top: 0.9 }));
  for (let i = 0; i < 50; i++) { const w = lineWidth(i, i * 2, i * 3); assert.ok(w > 0.015 && w < 0.05); }
});
