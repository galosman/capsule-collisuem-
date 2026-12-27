// v2.183 Rafi on the road to the northeast: his Calming Voice, keeping him on his feet, the meeting with Therma.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { PINE_ROAD, ROAD_WARROOM, SUSHI_ZONE, RAFI_SCENES, RAFI_SPEAKERS, RAFI_MISSION, RAFI_BATTLE, SOOTHE } from '../src/rafiRoad.js';
import { buildGrid, floodFrom } from '../src/hubZones.js';
import { STORY_BATTLES, storyBattle } from '../src/storyBattles.js';
import { CAMPAIGN_SPEAKERS as SPEAKERS, CAMPAIGN_SCENES } from '../src/campaignScenes.js';
import { CHAPTERS, MISSIONS } from '../src/campaign.js';
import { CHAPTER_IDS } from '../src/campaignSave.js';
import { createState, performAbility, performAttack, abilityTargets, previewDamage, endTurn, attackTargets, CONFIG, ROSTER } from '../src/rules.js';
import { PROPS } from '../src/storyProps.js';
import { FIGHTS } from '../src/storyPassive.js';

const fight = () => { const s = createState({ seed: 1, ...storyBattle('rafi', ['roadLucien', 'roadRafi']) }); s.ap = 99; return s; };
const one = (s, t) => s.units.find((u) => u.type === t);
test('everybody on the road and in the war room can be reached', () => {
  for (const z of [PINE_ROAD, ROAD_WARROOM, SUSHI_ZONE]) { const g = buildGrid(z), seen = floodFrom(g, Math.floor(z.spawn.x), Math.floor(z.spawn.z)); for (const e of [...z.npcs, ...(z.encounters || [])]) { let near = false; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) near = near || seen.has(Math.floor(e.x + dx) + ',' + Math.floor(e.z + dz)); assert.ok(near, z.id + ' ' + e.id); } }
});
test('the chapter is for testers, every line has a speaker, nothing is given away', () => {
  assert.ok(CHAPTERS.rafiRoad.preview && CHAPTER_IDS.includes('rafiRoad') && MISSIONS.rafiRoad === RAFI_MISSION && FIGHTS.rafi.once && STORY_BATTLES.rafi === RAFI_BATTLE);
  for (const [id, lines] of Object.entries(RAFI_SCENES)) { assert.equal(CAMPAIGN_SCENES[id], lines); for (const l of lines) { assert.ok(SPEAKERS[l.who] || l.who === 'narrator', id + ' ' + l.who); assert.ok(l.text.length < 220, l.text); } }
  for (const s of Object.values(RAFI_SPEAKERS)) if (s.img) assert.ok(fs.existsSync(new URL('../' + s.img, import.meta.url)), s.img);
  assert.ok(!/seaperiar|beak|storm city|curse/i.test(JSON.stringify([RAFI_SCENES, PINE_ROAD, ROAD_WARROOM, SUSHI_ZONE])));
  for (const t of Object.keys(CONFIG.monsters)) if (/^(roadRafi|pine)/.test(t)) assert.ok(!ROSTER.includes(t), t);
});
test('Calming Voice: one calms down, the others hit harder, up to a limit', () => {
  const s = fight(), rafi = one(s, 'roadRafi'), chief = one(s, 'pineChief'), brute = one(s, 'pineBrute'), lu = one(s, 'roadLucien');
  chief.x = 4; chief.z = 3; brute.x = 3; brute.z = 4; const before = previewDamage(s, brute, lu, { counter: false }).normal;
  assert.ok(abilityTargets(s, rafi).some((t) => t.unitId === chief.id)); assert.equal(attackTargets(s, rafi).length, 0);
  const ev = performAbility(s, rafi, chief.x, chief.z)[0]; assert.equal(ev.targetId, chief.id); assert.equal(ev.angry.length, 3); assert.equal(brute.fume, 1); assert.ok(!chief.fume);
  assert.ok(previewDamage(s, brute, lu, { counter: false }).normal >= Math.floor(-1 + before * (1 + SOOTHE.anger)));
  assert.equal(abilityTargets(s, rafi).length, 0, 'once per turn');
  endTurn(s); brute.x = rafi.x; brute.z = rafi.z - 1; chief.x = rafi.x + 1; chief.z = rafi.z; assert.equal(attackTargets(s, chief).length, 0); assert.ok(attackTargets(s, brute).length);
  for (let i = 0; i < 6; i++) { while (s.turn !== 'player') endTurn(s); s.ap = 9; rafi.hp = rafi.maxHp; const t = abilityTargets(s, rafi).find((q) => q.unitId === chief.id); if (t) performAbility(s, rafi, t.x, t.z); endTurn(s); }
  assert.ok(brute.fume <= SOOTHE.cap);
});
test('Rafi down = the fight is lost', () => {
  const s = fight(), rafi = one(s, 'roadRafi'), brute = one(s, 'pineBrute'); while (s.turn !== 'enemy') endTurn(s); rafi.hp = 1; brute.x = rafi.x; brute.z = rafi.z - 1; for (const u of s.units) if (u !== brute && u !== rafi && u.x === brute.x && u.z === brute.z) { u.x = 0; u.z = 4; }
  s.ap = 9; performAttack(s, brute, rafi, () => 0.5); assert.equal(s.winner, 'enemy'); assert.equal(s.winReason, 'escort');
});
test('after the fight: Justin’s lines in his order, then sushi, then Therma', () => {
  const t = RAFI_SCENES['pr-late'].map((l) => l.text), at = (q) => t.findIndex((x) => x.includes(q)), order = ['I’m late', 'So much for being a good guy', 'A good girl', 'STARVINGGG', 'Think they have sushi?'].map(at);
  assert.ok(order[0] >= 0 && order.every((n, i) => !i || n > order[i - 1]), order.join());
  const ids = RAFI_MISSION.steps.map((s) => s.scene || s.id).filter((i) => RAFI_SCENES[i]); assert.deepEqual(ids, ['pr-arrive', 'pr-ring', 'pr-late', 'pr-sushi', 'pr-order', 'pr-fetch', 'pr-meet']);
  for (const l of Object.values(RAFI_SCENES).flat()) if (l.show) assert.ok(PROPS[l.show], l.show);
});
