import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'fs';
import { POWER, powerOf, auraLevel, auraColor, AURA_SHEET, POWER_SHEET, POWER_CELLS, CRACKS_AIR } from '../src/aura.js';

test('Kael has the strongest power-up, monsters the smallest', () => {
  for (const [id, q] of Object.entries(POWER)) if (!/^(kael|fieldKael)/.test(id)) for (const k of ['kael', 'fieldKael', 'kaelArbiter']) assert.ok(q.p < POWER[k].p, id + ' < ' + k);
  assert.ok(powerOf('forestGolem', true).p < powerOf('cleo').p); assert.ok(POWER.kael.p >= CRACKS_AIR && powerOf('cleo').p < CRACKS_AIR, 'only the strongest crack the air');
});
test('an aura grows with the surge and stays quiet at rest', () => {
  for (const p of [0.85, 1, 1.7]) { assert.equal(auraLevel(0, 0, p), 0); assert.ok(auraLevel(0.75, 0, p) < 0.7); assert.ok(auraLevel(0.75, 1, p) > auraLevel(0.75, 0.5, p)); }
  assert.ok(auraLevel(1, 1.15, 2) <= 2.2);
});
test('nobody glows in a blood red', () => { for (const id of ['cleo', 'orphan', 'kael', 'londonBeak', 'someoneNew']) { const c = auraColor(id, 0xff0000); assert.ok(((c >> 8) & 255) >= 0x30, id); } });
test('the drawings exist and every piece lies inside the sheet', () => {
  for (const f of [AURA_SHEET.src, POWER_SHEET.src]) assert.ok(fs.statSync(new URL('../' + f, import.meta.url)).size < 400000, f);
  for (const [k, [x, y, w, h]] of Object.entries(POWER_CELLS)) assert.ok(x >= 0 && y >= 0 && x + w <= POWER_SHEET.w && y + h <= POWER_SHEET.h, k);
});
