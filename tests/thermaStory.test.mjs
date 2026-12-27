// v2.191 the opening of Therma's prologue.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { THERMA_OPENING, THERMA_MISSION } from '../src/thermaStory.js';
import { MISSIONS, ORIGINS, originOpen } from '../src/campaign.js';
import { CAMPAIGN_SPEAKERS } from '../src/campaignScenes.js';
import { createCampaignSave } from '../src/campaignSave.js';

test('8 years prior, her lines, the next patient, then the movie', () => {
  assert.equal(THERMA_OPENING[0].title, '8 YEARS PRIOR');
  const lines = THERMA_OPENING.flatMap((s) => s.lines); for (const [who, text] of lines) { assert.ok(CAMPAIGN_SPEAKERS[who], who); assert.ok(text.length < 100, text); }
  assert.ok(lines.some(([, t]) => /still have faith/.test(t))); assert.match(lines.at(-1)[1], /Next patient.*ready to have you come in/);
  assert.deepEqual(THERMA_MISSION.steps.map((s) => s.k), ['stills', 'video']);
});
test('testers only, and half a prologue never becomes your origin', () => {
  assert.equal(MISSIONS.therma, THERMA_MISSION); assert.ok(ORIGINS.therma.preview && !originOpen('therma') && originOpen('therma', true));
  const save = createCampaignSave(null); assert.equal(save.finish('therma', !THERMA_MISSION.part), true); assert.equal(save.originId, null); assert.equal(save.done('therma'), true);
});
