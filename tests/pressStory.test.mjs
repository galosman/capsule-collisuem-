// The press conference at the end of The Night Walk (v2.184): Justin's lines, who is on the stage, and a crowd that never needs a tap.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PRESS_STEPS, PRESS_SCENES, PRESS_SPEAKERS, PRESS_MISSION, PRESS_ART } from '../src/pressStory.js';
import { HUNT_MISSION } from '../src/beakHunt.js';
import { CHAPTERS, MISSIONS } from '../src/campaign.js';
import { CAMPAIGN_ZONES } from '../src/campaignZones.js';
import { CAMPAIGN_SCENES, CAMPAIGN_SPEAKERS } from '../src/campaignScenes.js';
import { RAFI_SCENES } from '../src/rafiRoad.js';
import { buildGrid, isSolid, findPath } from '../src/hubZones.js';
import { grow, longest, CHANT } from '../src/chant.js';

const lines = Object.values(PRESS_SCENES).flat(), zone = CAMPAIGN_ZONES.pressDay;
test('it is how The Night Walk ends, and testers can watch it by itself', () => {
  const st = HUNT_MISSION.steps, i = st.findIndex((q) => q.id === 'bh-dawn');
  assert.deepEqual(st.slice(i + 1), PRESS_STEPS); assert.equal(HUNT_MISSION.coda, PRESS_MISSION.coda);
  assert.equal(MISSIONS.pressDay, PRESS_MISSION); for (const id of ['beakHunt', 'pressDay']) assert.equal(CHAPTERS[id].preview, true, id);
});
test("Justin's lines: Lucien shouts it twice, everybody joins in, Therma likes it", () => {
  const s = PRESS_SCENES['pc-snatch'], i = s.findIndex((l) => l.mic === 'p-lucien'), shouts = s.filter((l) => l.text === 'SERA THE GREAT!');
  assert.ok(i >= 0); assert.deepEqual(shouts.map((l) => l.who), ['roadLucien', 'roadLucien', 'prCrowd']); assert.equal(shouts[2].chant, 'SERA THE GREAT!');
  const after = s.slice(s.indexOf(shouts[2]) + 1).filter((l) => l.who === 'lvTherma').map((l) => l.text); assert.match(after[0], /^Seraphina the Great/); assert.equal(after[1], 'Kinda has a ring to it.');
});
test('everybody from the fight is on the stage and honored', () => {
  for (const id of ['p-therma', 'p-kwame', 'p-brother', 'p-lucien']) assert.ok(zone.npcs.find((n) => n.id === id && n.z <= 7), id);
  const said = PRESS_SCENES['pc-stage'].filter((l) => l.who === 'lvTherma').map((l) => l.text).join(' '); for (const w of ['Kwame', 'Lucien', 'Seraphina', 'asked me not to say his name']) assert.ok(said.includes(w), w);
});
test('speakers, people and art exist', () => {
  const man = JSON.parse(fs.readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url)));
  for (const l of lines) assert.ok(l.who === 'narrator' || CAMPAIGN_SPEAKERS[l.who], l.who); for (const id of Object.keys(PRESS_SCENES)) assert.equal(CAMPAIGN_SCENES[id], PRESS_SCENES[id]);
  for (const l of lines) for (const id of [l.mic, l.go && l.go[0], l.play && l.play[0]]) if (id) assert.ok(zone.npcs.some((n) => n.id === id), id);
  for (const id of [...PRESS_ART, ...PRESS_MISSION.art]) assert.ok(man[id], id); for (const s of Object.values(PRESS_SPEAKERS)) if (s.img) assert.ok(fs.existsSync(new URL('../' + s.img, import.meta.url)));
});
test('you can walk from where you start up to the stage', () => {
  const g = buildGrid(zone), sp = zone.spots[0], s = zone.spawn; assert.ok(!isSolid(g, s.x, s.z)); assert.ok(!isSolid(g, sp.x, sp.z));
  const p = findPath(g, { x: s.x, z: s.z }, { x: sp.x, z: sp.z }); assert.ok(p && p.length);
});
test('the chant fills up by itself, tapping is only faster', () => {
  let l = CHANT.start, n = 0; while (l < 1) { const q = grow(l, false); assert.ok(q > l); l = q; n++; } assert.ok(longest() < 16000 && longest() >= n * CHANT.beat); assert.ok(grow(1, true) <= 1);
});
test('no other story uses the same scene names (they share one list)', async () => {
  const { HUNT_SCENES } = await import('../src/beakHunt.js'), { ROAD_SCENES } = await import('../src/seraRoad.js'), { BAR_SCENES } = await import('../src/offHours.js');
  const all = [PRESS_SCENES, RAFI_SCENES, HUNT_SCENES, ROAD_SCENES, BAR_SCENES].flatMap((s) => Object.keys(s)); assert.equal(new Set(all).size, all.length);
});
