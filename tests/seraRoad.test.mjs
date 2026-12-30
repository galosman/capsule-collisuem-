// v2.177 Sera's road to the northeast: the toll bridge, cleansing weak Quotas, the night camp and Lucien's paintings.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { TOLL, TOLL_STORY, CAMP_ZONE, ROAD_SCENES, ROAD_SPEAKERS, ROAD_MISSION, TOLL_BATTLE, PAINTINGS, CLEANSE, TOLL_PRICE, withPainting } from '../src/seraRoad.js';
import { ZONES, buildGrid, floodFrom } from '../src/hubZones.js';
import { STORY_BATTLES, storyBattle } from '../src/storyBattles.js';
import { CAMPAIGN_SPEAKERS as SPEAKERS, CAMPAIGN_SCENES } from '../src/campaignScenes.js';
import { createState, performAbility, abilityTargets, canCleanse, CONFIG, ROSTER } from '../src/rules.js';
import { FIGHTS } from '../src/storyPassive.js';
import { createExploreSave } from '../src/exploreSave.js';

test('everybody and everything on the bridge can be reached', () => {
  for (const z of [TOLL, TOLL_STORY, CAMP_ZONE]) {
    const g = buildGrid(z), seen = floodFrom(g, Math.floor(z.spawn.x), Math.floor(z.spawn.z)), near = (e) => { for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (seen.has(Math.floor(e.x + dx) + ',' + Math.floor(e.z + dz))) return true; return false; };
    for (const e of [...(z.npcs || []), ...(z.exits || []), ...(z.caches || []), ...(z.encounters || []), ...(z.spots || []), ...(z.travel ? [z.travel] : [])]) assert.ok(near(e), z.id + ' ' + (e.id || 'travel'));
  }
  assert.ok(ZONES.tollbridge.tester);
});
test('every spoken line has a speaker, every scene of the chapter exists', () => {
  for (const [id, lines] of Object.entries(ROAD_SCENES)) for (const l of lines) { assert.ok(SPEAKERS[l.who] || ROAD_SPEAKERS[l.who] || l.who === 'narrator', id + ' ' + l.who); assert.ok(l.text.length < 220, id); }
  for (const s of ROAD_MISSION.steps) for (const id of [s.k === 'scene' && s.id, s.scene, ...Object.values(s.npcs || {}), ...Object.values(s.spots || {})]) if (id) assert.ok(CAMPAIGN_SCENES[id], id);
  const said = JSON.stringify(ROAD_SCENES) + JSON.stringify(TOLL) + JSON.stringify(TOLL_STORY); assert.ok(!/seaperiar|beak|storm city|curse/i.test(said), 'nothing is given away');
});
const fight = () => createState({ seed: 1, ...storyBattle('toll', ['roadLucien', 'roadCarter']) });
test('Art Cleanse only works on a weak Quota that is worn down, and ends the fight', () => {
  const s = fight(), sera = s.units.find((u) => u.type === 'roadSera'), foes = s.units.filter((u) => u.team === 'enemy'), cap = foes.find((u) => u.type === 'bridgeCaptain'), run = foes.find((u) => u.type === 'bridgeRunner');
  s.board = s.board.map((r) => r.map(() => 'Plains')); sera.x = 4; sera.z = 4; run.x = 4; run.z = 3; cap.x = 3; cap.z = 4;
  assert.equal(abilityTargets(s, sera).length, 0); run.hp = Math.floor(run.maxHp * CLEANSE.goon); cap.hp = Math.floor(cap.maxHp * CLEANSE.goon);
  assert.deepEqual(abilityTargets(s, sera).map((t) => t.unitId), [run.id]); cap.hp = Math.floor(cap.maxHp * CLEANSE.captain); assert.equal(abilityTargets(s, sera).length, 2);
  const ev = performAbility(s, sera, run.x, run.z)[0]; assert.equal(ev.targetId, run.id); assert.ok(!run.alive && run.freed && !s.winner);
  for (const f of foes) if (f !== cap) { f.hp = 0; f.alive = false; } s.ap = 9; performAbility(s, sera, cap.x, cap.z); assert.equal(s.winner, 'player');
});
test('nobody strong can be cleansed', () => {
  for (const [t, c] of Object.entries(CONFIG.monsters)) if (c.weakQuota) assert.ok(/^(bridge|pine|sm[A-Z]|petBeast$)/.test(t), t);
  for (const t of ['beakBoss', 'londonBeak', 'aethelSerpent']) assert.equal(canCleanse({ type: t, hp: 1, maxHp: 100, team: 'enemy' }), false, t);
  for (const t of Object.keys(CONFIG.monsters)) if (/^(road|bridge)/.test(t)) assert.ok(!ROSTER.includes(t), t);
});
test('a painting is a small boost, saved until it is used', () => {
  assert.equal(withPainting(null, null), null); const base = { deal: 1.1, take: 0.9, ult: 1, ap: 1 };
  assert.ok(withPainting(null, 'bridge').deal > 1); assert.ok(withPainting(base, 'bridge').deal > 1.1); assert.ok(withPainting(base, 'lantern').take < 0.9); assert.ok(withPainting(base, 'stars').ult > 1); assert.equal(withPainting(base, 'stars').ap, 1); assert.equal(base.deal, 1.1);
  const m = {}, st = { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }; const a = createExploreSave(st); a.setCharm('stars'); assert.equal(createExploreSave(st).charm, 'stars'); a.setCharm('nope'); assert.equal(createExploreSave(st).charm, null);
  assert.equal(Object.keys(PAINTINGS).length, 3); assert.ok(TOLL_PRICE > 0 && FIGHTS.toll.once && STORY_BATTLES.toll === TOLL_BATTLE);
});
