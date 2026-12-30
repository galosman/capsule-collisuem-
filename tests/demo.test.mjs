import test from 'node:test';
import assert from 'node:assert/strict';
import { createProfile } from '../src/profile.js';
import { DEMO, demoOrder } from '../src/demo.js';
import { ROSTER, ORIGINAL_TEAM, teamSlots, squadCost, isValidTeam } from '../src/rules.js';
import { COMMANDERS, COMMANDER_IDS } from '../src/commanders.js';

const KEY = 'capsule.profile.v1';
const mem = (d) => { const m = new Map(); if (d) m.set(KEY, JSON.stringify(d)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const two = (st, opts = {}) => { const at = { story: false }; return { p: createProfile(st, { ...opts, story: () => at.story }), at }; };

test('full game: everybody is open in the free modes, Story mode only has who you earned', () => {
  const st = mem(), { p, at } = two(st);
  for (const id of ROSTER) assert.ok(p.isUnlocked(id), id);
  for (const id of COMMANDER_IDS) assert.ok(p.isCommanderUnlocked(id), id);
  const team = ['londonBeak', 'solarion', 'kira', 'ironKnight'];
  assert.ok(p.setTeam(team)); assert.ok(p.setCommander('orphan'));
  at.story = true;
  assert.equal(p.isUnlocked('londonBeak'), false); assert.equal(p.isCommanderUnlocked('orphan'), false);
  assert.ok(p.team.every((t) => ORIGINAL_TEAM.includes(t)) && teamSlots(p.team) === 5, p.team.join()); assert.equal(p.commander, 'cleo');
  assert.equal(p.setTeam(team), false); assert.equal(p.setCommander('orphan'), false);
  assert.equal(p.recruit('scrapper'), true);
  const mine = ['scrapper', ...ORIGINAL_TEAM.slice(0, 4)];
  assert.ok(p.setTeam(mine)); assert.ok(p.setCommander('therma')); assert.deepEqual(p.team, mine);
  at.story = false; assert.deepEqual(p.team, team); assert.equal(p.commander, 'orphan');   // two teams, neither touches the other
  const q = two(st); assert.deepEqual(q.p.team, team); assert.equal(q.p.commander, 'orphan'); q.at.story = true; assert.deepEqual(q.p.team, mine); assert.equal(q.p.commander, 'therma');
});

test('saves from before v2.86 lose nothing and play the same team in both', () => {
  const old = { wins: 40, losses: 12, ladder: { cleared: 4 }, team: ['scrapper', 'londonBeak', 'bountyHunter', 'wraith', 'veiledSpy'], squads: { 3: ['thug', 'scrapper', 'wraith'] },
    commander: 'seraphina', recruits: ['scrapper', 'thug', 'veiledSpy', 'kaelYoung'], cmds: ['kael'], xp: { cleo: 1000, orphan: 500 }, skins: ['cleo', 'kaelYoung'], fieldKept: ['orphan'], player: { name: 'Justin', avatar: 'npc:orin' }, used: { wraith: 9 } };
  const { p, at } = two(mem(old));
  for (const story of [false, true]) { at.story = story; assert.deepEqual(p.team, old.team); assert.equal(p.commander, 'seraphina'); }
  assert.deepEqual(p.teamFor(3), old.squads[3]); assert.deepEqual(p.recruits, old.recruits); assert.deepEqual(p.skins, old.skins);
  assert.equal(p.avatar, 'npc:orin'); assert.equal(p.name, 'Justin'); assert.equal(p.xpOf('cleo'), 1000); assert.equal(p.wins, 40); assert.equal(p.ladderCleared, 4);
  assert.ok(p.earned('londonBeak') && !p.earned('kira')); assert.ok(p.avatarOpen('rival:ironwood') && !p.avatarOpen('rival:champion'));
});

test('ladder prizes: the picture of every rival you have beaten', async () => {
  const { RIVAL_IDS } = await import('../src/ladderRivals.js'), st = mem(), p = createProfile(st);
  assert.equal(p.setAvatar('rival:' + RIVAL_IDS[0]), false); p.clearStage(0);
  assert.equal(p.setAvatar('rival:' + RIVAL_IDS[0]), true); assert.equal(createProfile(st).avatar, 'rival:' + RIVAL_IDS[0]);
  assert.equal(p.setAvatar('rival:' + RIVAL_IDS[1]), false); assert.equal(p.setAvatar('rival:nobody'), false);
});

test('the demo list is sound: known ids, fills every squad size, playable from a fresh Story save', () => {
  assert.equal(DEMO.on, false, 'the live page is the full game');
  for (const id of [...DEMO.units, ...DEMO.teaser]) assert.ok(ROSTER.includes(id), id);
  for (const id of DEMO.commanders) assert.ok(COMMANDER_IDS.includes(id), id);
  assert.ok(DEMO.commanders.some((id) => COMMANDERS[id].unlockAt === 0)); for (const id of DEMO.teaser) assert.ok(!DEMO.units.includes(id));
  const { p, at } = two(mem(), { demo: DEMO });
  for (let n = 1; n <= 8; n++) { const t = p.teamFor(n); assert.ok(isValidTeam(t, n), n + ': ' + t); assert.ok(t.every((x) => DEMO.units.includes(x))); }
  at.story = true; assert.ok(isValidTeam(p.team)); assert.ok(DEMO.commanders.includes(p.commander));
});

test('demo: only the listed characters, the rest say so, and nothing outside the list can be earned', () => {
  const { p, at } = two(mem(), { demo: DEMO });
  for (const story of [false, true]) { at.story = story; for (const id of ROSTER) if (!DEMO.units.includes(id) && !DEMO.commanders.includes(id)) { assert.equal(p.isUnlocked(id), false, id); assert.match(p.unlockHint(id), /full game/); } }
  at.story = false; for (const id of DEMO.units) assert.ok(p.isUnlocked(id), id);
  assert.deepEqual(COMMANDER_IDS.filter((id) => p.isCommanderUnlocked(id)).sort(), [...DEMO.commanders].sort());
  assert.equal(p.recruit('scrapper'), false); assert.equal(p.recruit('kaelYoung'), true); for (let i = 0; i < 5; i++) p.clearStage(i);
  assert.equal(p.earned('londonBeak'), false); assert.equal(p.setTeam(['londonBeak', ...ORIGINAL_TEAM.slice(0, 4)]), false);
  const o = demoOrder(ROSTER); assert.equal(o.length, ROSTER.length); const open = ROSTER.filter((id) => DEMO.units.includes(id) || DEMO.commanders.includes(id)); assert.equal(o[open.length], 'londonBeak'); assert.ok(o.slice(0, open.length).every((id) => open.includes(id)));
});
