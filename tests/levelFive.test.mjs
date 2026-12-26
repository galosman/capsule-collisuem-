// v2.88 "Level 5": Kael can't be beaten, nobody falls, how you play decides how long you hold, and it always ends the same way.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createState, endTurn, reachable, performMove, performAttack, attackTargets, canAttack, chebyshev, symbolOf, stunned, unitAt } from '../src/rules.js';
import { holdTurn, holdLast, holdKids, holdFoe, holdGuard, holdShield, inFormation, blowCost, holdBreaks, HOLD } from '../src/holdGoal.js';
import { STORY_BATTLES, storyBattle, fixSquad, freeSlots } from '../src/storyBattles.js';
import { SAVED, FOOTSTEPS, CALL, CALLERS, LEVEL5_ZONE, LANE_ZONE, LEVEL5_SCENES, LEVEL5_MISSION, KAEL_WALK_MISSION } from '../src/levelFive.js';
import { createMission, originOpen, MISSIONS } from '../src/campaign.js';
import { CAMPAIGN_SPEAKERS } from '../src/campaignScenes.js';
import { buildGrid, isSolid, findPath } from '../src/hubZones.js';
import { zoneView } from '../src/campaignZones.js';
import { createCampaignSave } from '../src/campaignSave.js';

const B = STORY_BATTLES.level5, fight = (seed = 1) => createState({ seed, ...storyBattle('level5', fixSquad(B, null, () => false)) });
const rng = () => 0.5;
function closer(s, u) {   // walk toward Orphan Man until you stand behind his shield
  const g = holdGuard(s);
  for (let i = 0; i < 4 && !inFormation(s, u); i++) {
    let best = null, bd = chebyshev(g, u);
    for (const [k, c] of reachable(s, u).dist) { const [x, z] = k.split(',').map(Number), d = Math.max(Math.abs(x - g.x), Math.abs(z - g.z)); if (c > 0 && c <= s.ap && d < bd && !unitAt(s, x, z)) { bd = d; best = [x, z]; } }
    if (!best || !performMove(s, u, best[0], best[1])) break;
  }
}
function play(s, turn) {
  const log = [];
  for (let i = 0; i < 12; i++) {
    turn(s); assert.equal(s.winner, null, 'only the last blow ends it'); endTurn(s); assert.equal(s.turn, 'enemy');
    const r = holdTurn(s); log.push(r);
    for (const u of s.units) assert.ok(u.alive && u.hp >= 1);
    if (r.last) return { rounds: s.turnNumber, log, end: holdLast(s) };
    endTurn(s);
  }
  assert.fail('never ends');
}
const good = (s) => {
  const kids = holdKids(s).sort((a, b) => chebyshev(holdGuard(s), b) - chebyshev(holdGuard(s), a)); for (const u of kids) closer(s, u);
  for (const u of kids) if (canAttack(s, u, holdFoe(s))) performAttack(s, u, holdFoe(s), rng);
};

test('the board: he comes alone, everybody is here, no Symbol on his side', () => {
  const s = fight(); assert.equal(fixSquad(B, null, () => false).length, 5); assert.equal(freeSlots(B), 6);
  assert.ok(symbolOf(s, 'player')); assert.ok(!symbolOf(s, 'enemy')); assert.equal(s.units.filter((u) => u.team === 'enemy').length, 1);
  assert.equal(holdKids(s).length, 5); assert.ok(holdKids(s).filter((u) => !inFormation(s, u)).length >= 3, 'there is something to do in round 1');
});
test('everybody can be behind Orphan Man after the first turn', () => { const s = fight(); good(s); assert.equal(holdKids(s).filter((u) => !inFormation(s, u)).length, 0); assert.ok(s.ap >= 0); });
test('playing well holds longer than doing nothing; both end with the scripted blow', () => {
  for (let seed = 0; seed < 8; seed++) {
    const a = play(fight(seed), good), b = play(fight(seed), () => {});
    assert.ok(a.rounds >= 3 && a.rounds <= 6, 'good ' + a.rounds); assert.ok(b.rounds >= 1 && b.rounds < a.rounds, 'idle ' + b.rounds + ' vs ' + a.rounds);
  }
});
test('caught alone: hurt and stunned for a turn, never out', () => {
  const s = fight(); endTurn(s); const r = holdTurn(s); assert.ok(r.blow && !r.blow.shielded, 'he goes for whoever stands alone');
  const u = s.units.find((q) => q.id === r.blow.unitId); assert.ok(r.blow.damage > 0 && u.hp >= 1); endTurn(s); assert.ok(stunned(s, u), 'stunned on your turn');
  endTurn(s); endTurn(s); assert.ok(!stunned(s, u), 'and up again');
});
test('Kael never falls, whatever you hit him with', () => { const s = fight(), k = holdFoe(s); k.hp = 3; const u = holdKids(s)[0]; u.x = k.x + 1; u.z = k.z; performAttack(s, u, k, rng); assert.ok(k.alive && k.hp >= 1); assert.equal(s.winner, null); });
test('Jude\'s signal: faster when he is safe and the others keep Kael busy, never done before the ending', () => {
  const run = (turn) => { const s = fight(3), got = []; for (let i = 0; i < 9; i++) { turn(s); endTurn(s); const r = holdTurn(s); if (r.last) break; got.push(r.signal.signal); endTurn(s); } return got; };
  const a = run(good), b = run(() => {}); assert.ok(a.length >= 2 && a[0] > b[0], a + ' vs ' + b); assert.ok(a.every((v, i) => v < 100 && (!i || v >= a[i - 1])));
  const s = fight(), jude = s.units.find((u) => u.type === 'jude'); for (const u of holdKids(s)) if (u !== jude) closer(s, u); jude.x = holdFoe(s).x + 1; jude.z = 0; endTurn(s); const r = holdTurn(s);
  if (r.blow && r.blow.unitId === jude.id) assert.equal(r.signal.gain, 0);
});
test('what makes a blow lighter, and what makes it heavier', () => {
  const s = fight(); good(s); const base = blowCost(s).cost; holdFoe(s).status = { jam: { by: 'player', turns: 2 } }; assert.equal(blowCost(s).cost, base - HOLD.jam);
  holdFoe(s).status = {}; const kid = holdKids(s)[0], at = [kid.x, kid.z]; kid.x = 0; kid.z = 0; if (!inFormation(s, kid)) assert.ok(blowCost(s).cost > base - 1); [kid.x, kid.z] = at; assert.equal(blowCost(s).cost, base);
});
test('the last blow: the three stand next to each other and it counts as played', () => {
  for (let seed = 0; seed < 6; seed++) {
    const s = fight(seed), r = play(s, seed % 2 ? good : () => {}).end, by = (id) => s.units.find((u) => u.id === id), foe = by(r.foeId), g = by(r.guardId), kid = by(r.kidId);
    assert.equal(kid.type, SAVED); assert.equal(g.type, 'fieldOrphan'); assert.equal(chebyshev(g, foe), 1); assert.equal(chebyshev(g, kid), 1);
    assert.equal(s.winner, 'player'); assert.equal(s.winReason, 'story'); assert.ok(g.alive && g.down); assert.equal(new Set(s.units.map((u) => u.x + ',' + u.z)).size, s.units.length);
  }
});
test('it can be cut short at any moment (dev WIN)', () => { const s = fight(); const r = holdLast(s); assert.ok(r && s.winner === 'player'); assert.equal(holdLast(s), null); });
test('swapping who is saved is one word', () => { for (const id of ['kira', 'talia', 'bram', 'ezra', 'jude']) { const s = fight(); s.goal.save = id; const r = holdLast(s); assert.equal(s.units.find((u) => u.id === r.kidId).type, id); } });
test('testers only; the yard is walkable; everybody has a voice', () => {
  assert.equal(originOpen('level5', false), false); assert.equal(originOpen('level5', true), true); assert.equal(MISSIONS.level5, LEVEL5_MISSION);
  for (const id of LEVEL5_MISSION.steps.filter((s) => s.k === 'scene').map((s) => s.id)) assert.ok(LEVEL5_SCENES[id], id);
  for (const l of Object.values(LEVEL5_SCENES).flat()) assert.ok(l.who === 'narrator' || CAMPAIGN_SPEAKERS[l.who], l.who);
  for (const flags of [[], ['seen:lv-steps'], ['seen:lv-steps', 'seen:lv-kael'], ['seen:lv-steps', 'seen:lv-kael', 'won:level5']]) {
    const z = zoneView(LEVEL5_ZONE, (f) => flags.includes(f)), g = buildGrid(z), bare = buildGrid({ ...z, npcs: [] }), from = { x: Math.floor(z.spawn.x), z: Math.floor(z.spawn.z) }; assert.equal(z.hushed, flags.length > 0); assert.ok(!isSolid(g, from.x, from.z));
    for (const n of z.npcs) { assert.ok(!isSolid(bare, n.x, n.z), n.id + ' stands in something'); if (n.x !== from.x || n.z !== from.z) assert.ok(findPath(g, from, { x: n.x, z: n.z }), n.id); }
    assert.equal(new Set(z.npcs.map((n) => n.x + ',' + n.z)).size, z.npcs.length);
  }
});
test('Orphan Man is hurt, not dead, and the party knows nothing about the call', () => { assert.doesNotMatch(JSON.stringify(LEVEL5_SCENES), /serpent|seaperia|corporation|dead|died|dies|kill/i); });
test('the phone call opens the chapter in Justin\'s words', () => {
  assert.equal(LEVEL5_MISSION.steps[0].k, 'call'); const said = CALL.map((l) => l.text).join(' ');
  for (const w of ['I got a new mission for you', 'Seaperiar', 'Get to it.', 'Orin\'s watch', '4-eyes Therma', 'Detain them. We need them alive.', 'Only 3 people', '3 day vacation', 'What would these boys do without me?']) assert.ok(said.includes(w), w);
  const cut = CALL.findIndex((l) => l.cut); assert.ok(cut > 0); assert.equal(CALL.filter((l) => l.cut).length, 1);
  CALL.forEach((l, i) => { assert.ok(l.view === 'vp' || l.view === 'kael' || (l.view === 'photo' && fs.existsSync(new URL('../' + l.photo, import.meta.url)))); assert.ok(l.cut || CALLERS[l.who]); assert.equal(!!l.alone, i > cut, 'he only talks to himself once the line is dead'); });
});
test('the video slot: empty, or both files exist', () => { if (FOOTSTEPS.src) for (const f of [FOOTSTEPS.src, FOOTSTEPS.poster]) assert.ok(fs.existsSync(new URL('../' + f, import.meta.url)), f); else for (const f of ['l', 'r']) assert.ok(fs.existsSync(new URL('../assets/cutscenes/kael_boot_' + f + '.webp', import.meta.url))); });
test('one mission step per beat, in order', () => {
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }, q = createMission('level5', createCampaignSave(st)); assert.equal(q.step().id, 'lv-call'); q.set('seen:lv-call'); assert.equal(q.step().id, 'lv-arrive');
  q.set('seen:lv-arrive'); for (const i of ['lv-bram', 'lv-ezra', 'lv-jude', 'lv-proud']) q.set('seen:' + i); assert.equal(q.step().scene, 'lv-lane', 'you end the party yourself'); assert.equal(q.zone().walker, 'cmd:orphan'); assert.equal(q.goal().at.length, 1);
  q.set('seen:lv-lane'); assert.equal(q.step().k, 'steps', 'his story shows the footsteps, you never walk as Kael in it'); assert.equal(q.zone().id, 'tramyard'); assert.ok(!LEVEL5_MISSION.steps.some((s) => s.k === 'walk')); q.set('seen:lv-steps'); assert.equal(q.zone().id, 'tramyard'); assert.equal(q.party.length, 0); assert.equal(q.step().id, 'lv-kael'); assert.ok(q.zone().hushed);
});
test('the lane: a free way to the party, words in order, and a save from before it skips it', () => {
  const g = buildGrid({ ...LANE_ZONE, npcs: [] }), walk = KAEL_WALK_MISSION.steps.find((s) => s.k === 'walk'); assert.ok(findPath(g, { x: 5, z: 3 }, { x: 5, z: walk.to[1] }));
  LANE_ZONE.trail.forEach((l, i, a) => assert.ok(l.z < walk.to[1] && (!i || l.z > a[i - 1].z))); for (const n of LANE_ZONE.npcs) assert.ok(!isSolid(g, n.x, n.z) && n.z > walk.to[1] + 2, n.id);
  for (const s of [...LANE_ZONE.spots, ...LEVEL5_ZONE.spots]) if (s.look) assert.ok(LEVEL5_SCENES[s.look], s.look);
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }, q = createMission('level5', createCampaignSave(st));
  for (const f of ['lv-call', 'lv-arrive', 'lv-bram', 'lv-ezra', 'lv-jude', 'lv-proud', 'lv-steps', 'lv-kael']) q.set('seen:' + f); assert.equal(q.step().k, 'battle'); assert.equal(q.zone().id, 'tramyard');
});
test('Kael\'s side is its own chapter: the call, the walk, the line, no footsteps video and no fight', () => {
  assert.equal(originOpen('kaelWalk', false), false); assert.equal(originOpen('kaelWalk', true), true);
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }, save = createCampaignSave(st), q = createMission('kaelWalk', save);
  assert.equal(q.step().k, 'call'); q.set('seen:lv-call'); assert.equal(q.step().id, 'lv-other'); assert.equal(q.zone().walker, 'cmd:kael'); assert.equal(q.party.length, 2); q.set('seen:lv-other');
  assert.equal(q.step().k, 'walk'); assert.deepEqual(q.goal().at, [{ x: 5.5, z: 21 }]); assert.ok(!q.zone().hushed); q.set('seen:lv-walk'); assert.ok(q.zone().hushed); assert.equal(q.step().id, 'lv-line'); q.set('seen:lv-line'); assert.ok(q.finished);
  assert.equal(createMission('level5', save).step().k, 'call', 'the two chapters keep their own progress'); for (const s of KAEL_WALK_MISSION.steps) if (s.k === 'scene') assert.ok(LEVEL5_SCENES[s.id], s.id);
});
