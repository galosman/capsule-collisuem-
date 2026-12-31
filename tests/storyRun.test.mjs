// v2.242 Sera's story from start to finish (storyRun.js).
import test from 'node:test'; import assert from 'node:assert/strict';
import { RUN, createStoryRun } from '../src/storyRun.js';
import { MISSIONS, ORIGINS, originOpen, createMission } from '../src/campaign.js';
import { createCampaignSave } from '../src/campaignSave.js';
import { HUNT_SCENES } from '../src/beakHunt.js';
const store = () => { const d = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };
const isOpen = (tester) => (id) => !!MISSIONS[id] && originOpen(id, tester);

test('her prologue first, the press conference last and only once', () => {
  assert.equal(RUN.parts[0], 'seraphina'); assert.ok(ORIGINS.seraphina); const last = MISSIONS[RUN.parts.at(-1)];
  const steps = RUN.parts.flatMap((id) => MISSIONS[id].steps); for (const s of MISSIONS.pressDay.steps) assert.equal(steps.filter((q) => q === s).length, 1);
  assert.equal(last.steps.at(-1), MISSIONS.pressDay.steps.at(-1)); assert.ok(!last.part);
  assert.ok(RUN.parts.every((id) => MISSIONS[id].base === 'seraphina'));
});
test('a regular player has no run, and a prologue ends like before', () => {
  const run = createStoryRun(createCampaignSave(store()), isOpen(false)); assert.equal(run.ready, false); assert.equal(run.finished('seraphina'), null);
});
test('one part leads into the next, over reloads, to the end', () => {
  const s = store(); let save = createCampaignSave(s), run = createStoryRun(save, isOpen(true)); assert.ok(run.ready); assert.equal(run.at(), null);
  for (const id of RUN.parts) { save.set(id, 'seen:x'); save.finish(id, false); }   // everything played before, one by one
  run.pick(RUN.parts[0]); const seen = [];
  while (run.at()) {
    save = createCampaignSave(s); run = createStoryRun(save, isOpen(true));   // the page was closed
    const id = run.at(); seen.push(id); assert.ok(save.has(id, 'run') && !save.has(id, 'seen:x')); assert.equal(createMission(id, save).step(), MISSIONS[id].steps.find((q) => !q.off));
    save.set(id, 'seen:y'); run.pick(id); assert.ok(save.has(id, 'seen:y'), 'going on keeps your place');
    assert.equal(run.finished('valenWar'), null); const r = run.finished(id); assert.equal(r.n, seen.length); assert.equal(r.of, RUN.parts.length);
  }
  assert.deepEqual(seen, RUN.parts); assert.ok(createStoryRun(createCampaignSave(s), isOpen(true)).over); assert.ok(run.passed('beakHunt'));
});
test('starting in the middle, starting over, a part that is gone', () => {
  const save = createCampaignSave(store()), run = createStoryRun(save, isOpen(true)); run.pick('southJob'); assert.ok(run.passed('rafiRoad') && !run.passed('southJob')); assert.equal(run.number('southJob'), 4);
  save.set('southJob', 'seen:sj-brief'); run.pick('southJob', true); assert.ok(!save.has('southJob', 'seen:sj-brief'));
  run.pick('southCheer'); const less = createStoryRun(save, (id) => id !== 'southCheer'); assert.equal(less.at(), 'beakHunt'); assert.equal(less.finished('beakHunt').next, null);
  run.pick('southJob'); assert.equal(less.finished('southJob').next, 'beakHunt');
});
test('after the party in the South nobody arrives there by train again', () => {
  const a = HUNT_SCENES['bh-arrive']; assert.match(a.filter((l) => l.when !== 'run').map((l) => l.text).join(), /morning train/); assert.doesNotMatch(a.filter((l) => l.until !== 'run').map((l) => l.text).join(), /steps off/);
});
