// v2.238 "S Class": Therma's mission in the South, the old ironworks. The villain is Justin's: nothing in here may describe him.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { JOB_ZONES, JOB_SCENES, JOB_SPEAKERS, JOB_MISSION, JOB_BATTLES, JOB_UNITS } from '../src/southFactory.js';
import { FACTORY_IDS, FACTORY_LOOKS } from '../src/factoryLook.js';
import { buildGrid, floodFrom } from '../src/hubZones.js';
import { STORY_BATTLES, storyBattle } from '../src/storyBattles.js';
import { CAMPAIGN_SPEAKERS as SPEAKERS, CAMPAIGN_SCENES } from '../src/campaignScenes.js';
import { CHAPTERS, MISSIONS } from '../src/campaign.js';
import { CHAPTER_IDS } from '../src/campaignSave.js';
import { ARENAS, ARENA_ORDER } from '../src/arenas.js';
import { createState, endTurn, performMove, reachable, ROSTER } from '../src/rules.js';
import { FIGHTS } from '../src/storyPassive.js';

const fight = (id) => createState({ seed: 1, ...storyBattle(id, ['huntGuard', 'roadLucien']) }), one = (s, t) => s.units.find((u) => u.type === t);
test('every step can be reached on foot', () => {
  for (const [id, z] of Object.entries(JOB_ZONES)) {
    assert.equal(z.id, id); const g = buildGrid(z), seen = floodFrom(g, Math.floor(z.spawn.x), Math.floor(z.spawn.z));
    const near = (x, z0, r = 1) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (seen.has((Math.floor(z0) + b) * z.w + Math.floor(x) + a) || seen.has(Math.floor(x) + a + ',' + (Math.floor(z0) + b))) return true; return false; };
    for (const e of [...z.npcs, ...z.encounters, ...z.spots]) assert.ok(near(e.x, e.z), id + ' ' + e.id);
    for (const s of JOB_MISSION.steps) if (s.k === 'walk' && (s.zone || 'southJob') === id) assert.ok(near(s.to[0], s.to[1], 0), s.id);
  }
});
test('testers only, between Rafi and London Beak, every line has a speaker', () => {
  const at = (id) => CHAPTER_IDS.indexOf(id); assert.ok(CHAPTERS.southJob.preview && MISSIONS.southJob === JOB_MISSION && JOB_MISSION.part && at('rafiRoad') + 1 === at('southJob') && at('southJob') + 1 === at('southCheer') && at('southCheer') + 1 === at('beakHunt'));
  const used = new Set(JOB_MISSION.steps.flatMap((s) => (s.k === 'scene' ? [s.id] : s.k === 'search' ? Object.values(s.spots) : s.scene ? [s.scene] : [])));
  for (const [id, lines] of Object.entries(JOB_SCENES)) { assert.ok(used.has(id), id + ' never plays'); assert.equal(CAMPAIGN_SCENES[id], lines); for (const l of lines) { assert.ok(SPEAKERS[l.who] || l.who === 'narrator', id + ' ' + l.who); assert.ok(l.text.length < 220, l.text); } }
  for (const s of Object.values(JOB_SPEAKERS)) assert.ok(fs.existsSync(new URL('../' + s.img, import.meta.url)), s.img);
  for (const t of Object.keys(JOB_UNITS)) assert.ok(!ROSTER.includes(t), t);
  for (const id of ['facyard', 'facroofs', 'fachall']) assert.ok(STORY_BATTLES[id] === JOB_BATTLES[id] && FIGHTS[id].once, id);
  for (const id of FACTORY_IDS) assert.ok(FACTORY_LOOKS[id], id); for (const id of ['facDock', 'facFoundry']) assert.ok(ARENAS[id] && !ARENA_ORDER.includes(id));
});
test('Justin’s lines are in the briefing, in his order', () => {
  const t = JOB_SCENES['sj-brief'].map((l) => l.text), i = ['S class mission', 'better supporting cast for Kwame than you and Lucy', 'Me?', 'if I wasn’t sooo mayor', 'She’s a busy gal.'].map((q) => t.findIndex((x) => x.includes(q)));
  assert.ok(i.every((n, k) => n >= 0 && (!k || n > i[k - 1])), i.join());
});
test('nobody gives the smuggler or the killer away', () => {
  const all = JSON.stringify([JOB_SCENES, JOB_ZONES, JOB_UNITS, JOB_MISSION]);
  assert.ok(!/london beak|\bbeak\b|killer|murder|serpent|seaperiar|storm city/i.test(all));
  assert.ok(!Object.values(JOB_SPEAKERS).some((s) => /boss|smuggler king/i.test(s.name)) && !JOB_MISSION.steps.some((s) => s.zone === 'facfoundry' && s.k === 'battle'));
});
test('the yard: his whistle calls more men, his fall ends it', () => {
  const s = fight('facyard'); assert.equal(s.goal.who, 'smForeman'); const n = s.units.filter((u) => u.team === 'enemy').length;
  while (s.turnNumber < 3 || s.turn !== 'player') endTurn(s); assert.equal(s.units.filter((u) => u.team === 'enemy').length, n + 2);
});
test('the roofs: Kwame at the hatch wins it, whoever else gets there does not', () => {
  for (const [t, won] of [['roadLucien', false], ['huntGuard', true]]) {
    const s = fight('facroofs'), u = one(s, t); for (const o of s.units) if (o.team === 'enemy') { o.x = 0; o.z = 0; o.alive = o.type === 'smGuard'; }
    u.x = 10; u.z = 2; s.ap = 9; const r = reachable(s, u); assert.ok([...r.dist.keys()].includes('10,1')); performMove(s, u, 10, 1); assert.equal(s.winner === 'player', won, t);
  }
});
test('the hall: the machines show where they hit a turn ahead', () => {
  const s = fight('fachall'); while (!s.tell && s.turnNumber < 5) endTurn(s); assert.ok(s.tell && s.tell.tiles.length > 5);
});
