// v2.79 world map: every origin has a place, the close view keeps it on screen, no spoilers.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PLACES, ORIGIN_PLACE, MAP_IMG, MAP_RATIO, wideView, closeView, lerpView, toScreen } from '../src/worldMap.js';
import { ORIGIN_IDS } from '../src/campaignSave.js';

test('all six origins point at a place on the map', () => {
  assert.ok(fs.existsSync(new URL('../' + MAP_IMG, import.meta.url)));
  for (const id of ORIGIN_IDS) assert.ok(PLACES[ORIGIN_PLACE[id].at] && ORIGIN_PLACE[id].line, id);
});
test('the storm city stays a secret', () => {
  for (const p of Object.values(PLACES)) assert.ok(!(p.x > 0.64 && p.y < 0.3), p.name);
  assert.doesNotMatch(JSON.stringify([PLACES, ORIGIN_PLACE]), /storm|source/i);
});
test('zooming in shows the place and never the picture\'s edge', () => {
  for (const [vw, vh] of [[390, 844], [844, 390], [320, 568], [1920, 1080], [820, 1180]]) for (const { at } of Object.values(ORIGIN_PLACE)) {
    const v = lerpView(wideView(vw, vh), closeView(vw, vh, PLACES[at]), 1), q = toScreen(v, vw, vh, PLACES[at]);
    assert.ok(q.x > 20 && q.x < vw - 20 && q.y > 20 && q.y < vh - 60, at + ' ' + vw);
    const a = toScreen(v, vw, vh, { x: 0, y: 0 }), b = toScreen(v, vw, vh, { x: 1, y: 1 });
    assert.ok(a.x <= 0.01 && a.y <= 0.01 && b.x >= vw - 0.01 && b.y >= vh - 0.01, 'covered ' + at);
    assert.ok(Math.abs(v.w - closeView(vw, vh, PLACES[at]).w) < 1e-6 && MAP_RATIO > 1);
  }
});
