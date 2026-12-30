import test from 'node:test'; import assert from 'node:assert/strict';
import { PINE_WOOD, BEAST_SCENES, BEAST_STEPS, PET_BATTLE, PET } from '../src/quotaBeast.js';
import { RAFI_MISSION, RAFI_SCENES } from '../src/rafiRoad.js';
import { buildGrid, floodFrom } from '../src/hubZones.js';
import { storyBattle } from '../src/storyBattles.js';
import { CAMPAIGN_SPEAKERS as SPEAKERS, CAMPAIGN_SCENES } from '../src/campaignScenes.js';
import { createMission } from '../src/campaign.js';
import { PROPS } from '../src/storyProps.js';
import { createState, performAttack, phaseShift, endTurn, performAbility, wantsCleanse, CONFIG, ROSTER } from '../src/rules.js';

const start = () => createState({ seed: 1, ...storyBattle('petbeast', ['roadLucien']) }), one = (s, t) => s.units.find((u) => u.type === t);
const next = (s) => { do endTurn(s); while (s.turn !== 'player'); };
function smash(s) { const b = s.units.find((u) => u.team === 'enemy'), a = one(s, 'roadSera'); a.x = b.x; a.z = b.z + 1; for (let i = 0; i < 30 && !s.winner; i++) { s.ap = 99; a.acted = null; a.attackedAt = null; const hp = b.hp; performAttack(s, a, b, () => 0.5); if (b.hp === hp) break; } return b; }
function wash(s) { const a = one(s, 'roadSera'), b = s.units.find((u) => u.team === 'enemy'); a.x = b.x; a.z = b.z + 1; a.acted = null; a.abilityUsed = null; s.ap = 9; const ev = performAbility(s, a, b.x, b.z); assert.ok(ev, 'cleansed'); assert.ok(b.alive); }

test('everything in the woods can be reached, every line has a speaker and fits', () => {
  const g = buildGrid(PINE_WOOD), seen = floodFrom(g, 3, 9);
  for (const e of [...PINE_WOOD.spots, ...PINE_WOOD.encounters, ...PINE_WOOD.npcs]) { let near = false; for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) near = near || seen.has(Math.floor(e.x + dx) + ',' + Math.floor(e.z + dz)); assert.ok(near, e.id); }
  for (const s of BEAST_STEPS) if (s.k === 'walk') assert.ok(seen.has(Math.floor(s.to[0]) + ',' + Math.floor(s.to[1])), s.id);
  for (const [id, lines] of Object.entries(BEAST_SCENES)) { assert.equal(CAMPAIGN_SCENES[id], lines); for (const l of lines) { assert.ok(SPEAKERS[l.who] || l.who === 'narrator', l.who); assert.ok(l.text.length < 220, l.text); if (l.show) assert.ok(PROPS[l.show]); } }
  for (const t of ['petBeast', 'petBeastBig']) assert.ok(CONFIG.monsters[t] && !ROSTER.includes(t), t);
});
test('the beast comes first, the war room finds out what it was', () => {
  const ids = RAFI_MISSION.steps.map((s) => s.id || s.fight).filter(Boolean); assert.ok(ids.indexOf('petbeast') < ids.indexOf('bs-after') && ids.indexOf('bs-after') < ids.indexOf('pr-arrive'));
  const said = RAFI_SCENES['pr-meet'].map((l) => l.text).join(' '); assert.match(said, /really a B class Quota beast/); assert.match(said, /sent Rafi with a team/);
  assert.ok(!/B class|owner/i.test(JSON.stringify(BEAST_SCENES)), 'not before that');
  const save = (flags) => ({ has: (_, f) => flags.includes(f), adapter: () => ({}), data: { prologues: {} } });
  assert.equal(createMission('rafiRoad', save([])).step().id, 'bs-morning'); assert.equal(createMission('rafiRoad', save([])).zone().id, 'pinewood');
  const old = createMission('rafiRoad', save(['seen:pr-arrive'])); assert.equal(old.step().id, 'pr-walk'); assert.equal(old.zone().id, 'pineroad');   // a save from before goes on where it was
});
test('worn down, it gets up as something much bigger, and no blow can skip that', () => {
  const s = start(), b = smash(s); assert.equal(b.type, 'petBeast'); assert.ok(b.alive && b.hp >= 1 && !s.winner); assert.equal(phaseShift(s), null, 'it takes the cleanse'); next(s); next(s); assert.equal(s.goal.phase || 0, 0); assert.ok(wantsCleanse(s)); wash(s);
  const ev = phaseShift(s); assert.deepEqual(ev.became, { from: 'petBeast', to: 'petBeastBig' });
  assert.equal(b.type, 'petBeastBig'); assert.equal(b.hp, PET.big.hp); assert.equal(b.maxHp, PET.big.hp); assert.equal(s.goal.who, 'petBeastBig'); assert.equal(s.apBy.enemy, PET.big.ap);
  assert.equal(PET_BATTLE.goal.who, 'petBeast', 'the data stays as it is');
});
test('it shows its big attacks a turn ahead, and beating the big one wins', () => {
  const s = start(); smash(s); wash(s); phaseShift(s); assert.equal(s.goal.phase, 1); for (const u of s.units) if (u.team === 'player') u.hp = u.maxHp = 9999;
  const names = new Set(); for (let i = 0; i < 6; i++) { next(s); if (s.tell) names.add(s.tell.name); } assert.deepEqual([...names], ['Fetch This!', 'Our Own Water Bowl!', 'Two-Legs’ Leash']); for (const n of names) assert.ok(PET_BATTLE.rants[n].length, n);
  smash(s); assert.equal(s.winner, 'player'); assert.equal(s.winReason, 'goal');
});
