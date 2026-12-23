// v2.97 sumi-e board tiles (src/inkTiles.js).
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { KINDS, GROUND, kindOf, turnOf } from '../src/inkTiles.js';
import { LOOKS } from '../src/arenaLook.js';

test('the sheet is there, small, and has a painting for every kind', () => {
  const f = new URL('../assets/ink/tiles.webp', import.meta.url); assert.ok(fs.statSync(f).size < 300 * 1024);
  for (const k of Object.values(GROUND)) assert.ok(KINDS.includes(k), k);
});
test('every map and tile type gets a tile, and types never share one on the same map', () => {
  for (const theme of Object.keys(LOOKS)) { const k = ['Plains', 'Water', 'Forest', 'Lava', 'Ice'].map((t) => kindOf(theme, t)); assert.ok(k.every((q) => KINDS.includes(q)), theme); assert.equal(new Set(k).size, 5, theme); }
});
test('tiles only make quarter turns, waves stay upright', () => {
  for (let x = 0; x < 12; x++) for (let z = 0; z < 12; z++) { for (const k of KINDS) assert.ok(Number.isInteger(turnOf(k, x, z) / (Math.PI / 2))); assert.equal(turnOf('water', x, z), 0); }
});
