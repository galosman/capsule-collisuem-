// v2.239 the town celebrates outside the ironworks, then the mother with her child (southCheer.js).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { CHEER_ZONE, CHEER_SCENES, CHEER_STEPS, CHEER_MISSION, CHEER_SPEAKERS } from '../src/southCheer.js';
import { MOTHER_STEP } from '../src/motherScene.js';
import { MISSIONS, CHAPTERS } from '../src/campaign.js';
import { CAMPAIGN_SCENES, CAMPAIGN_SPEAKERS as SPEAKERS } from '../src/campaignScenes.js';
import { CAMPAIGN_ZONES } from '../src/campaignZones.js';
import { buildGrid, floodFrom } from '../src/hubZones.js';
import { makeCrowd } from '../src/crowd.js';

test('testers only, the party first, then the mother, and she plays nowhere else', () => {
  assert.ok(CHAPTERS.southCheer.preview && MISSIONS.southCheer === CHEER_MISSION && CAMPAIGN_ZONES.southCheer === CHEER_ZONE);
  assert.equal(CHEER_STEPS.at(-1), MOTHER_STEP); assert.equal(CHEER_STEPS.at(-2).id, 'sc-cheer');
  assert.deepEqual(Object.values(MISSIONS).filter((m) => m && m.steps && m.steps.includes(MOTHER_STEP)).map((m) => m.id), ['southCheer']);
  for (const p of [MOTHER_STEP.src, MOTHER_STEP.poster, CHEER_ZONE.crowd.sheet, CHEER_SPEAKERS.chSweep.img]) assert.ok(fs.existsSync(new URL('../' + p, import.meta.url)), p);
});
test('every line has a speaker, everybody can be reached, nobody stands inside anybody', () => {
  for (const [id, l] of Object.entries(CHEER_SCENES)) { assert.equal(CAMPAIGN_SCENES[id], l); for (const q of l) { assert.ok(q.who === 'narrator' || SPEAKERS[q.who], id + ' ' + q.who); assert.ok(q.text.length < 220); } }
  const g = buildGrid(CHEER_ZONE), seen = floodFrom(g, 13, 4), ok = (x, z) => seen.has(x + ',' + z) || seen.has(z * CHEER_ZONE.w + x);
  for (const n of CHEER_ZONE.npcs) { assert.ok([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => ok(n.x + a, n.z + b)), n.id); assert.ok(!CHEER_ZONE.crowd.rally.some(([x, z]) => x === n.x && z === n.z), n.id); }
  for (const [x, z] of CHEER_ZONE.crowd.rally) assert.ok(ok(x, z), x + ',' + z);
  assert.ok(makeCrowd(CHEER_ZONE, g).list.length > 45, 'the town is out');
});
test('nobody gives the smuggler or the killer away', () => {
  assert.doesNotMatch(JSON.stringify([CHEER_SCENES, CHEER_ZONE, CHEER_MISSION, CHAPTERS.southCheer]), /\bbeak\b|killer|murder|maniac|tall man|top hat|smuggler|vault|onion|vegetable|carrot/i);
});
