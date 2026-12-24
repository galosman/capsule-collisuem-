// v2.136 The Square: the map, the people who stroll through it, the prologue and what it unlocks.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ZONES, WALKABLE, buildGrid, cellAt, floodFrom, exitOpen, RANGE } from '../src/hubZones.js';
import { SQUARE, SQUARE_STORY } from '../src/squareZone.js';
import { SQUARE_SCENES, SQUARE_SPEAKERS, SQUARE_BATTLE, SQUARE_MISSION } from '../src/squareStory.js';
import { createMission, originOpen, originList } from '../src/campaign.js';
import { createCampaignSave } from '../src/campaignSave.js';
import { createExploreSave } from '../src/exploreSave.js';
import { CONFIG, createState, endTurn, mulberry32 } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { runPath, escapeRunners } from '../src/escapeGoal.js';
import { applyAction } from './helpers.mjs';
import { storyBattle, STORY_BATTLES, fixedSquad } from '../src/storyBattles.js';

const mem = (seed = {}) => { const d = { ...seed }; return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d }; };
const near = (seen, x, z, r) => [...seen].some((c) => { const [a, b] = c.split(',').map(Number); return Math.hypot(a + 0.5 - x, b + 0.5 - z) < r; });

test('everything in the Square can be reached, in the city and in the prologue', () => {
  for (const zone of [SQUARE, SQUARE_STORY]) {
    const g = buildGrid(zone), seen = floodFrom(g, Math.floor(zone.spawn.x), Math.floor(zone.spawn.z));
    assert.ok(seen.size > 300, 'room to walk: ' + seen.size);
    for (const c of zone.caches) assert.ok(near(seen, c.x + 0.5, c.z + 0.5, RANGE.cache), c.id);
    for (const n of zone.npcs) assert.ok(near(seen, n.x + 0.5, n.z + 0.5, RANGE.npc), n.id);
    for (const e of [...zone.encounters, ...zone.exits]) assert.ok(near(seen, e.x, e.z, 1), e.id);
    assert.ok(near(seen, zone.trader.x, zone.trader.z, RANGE.trader), 'trader');
  }
  assert.ok(SQUARE.caches.length >= 1 && SQUARE.caches.length <= 3);
});
test('people who stroll never walk through anything', () => {
  const g = buildGrid(SQUARE), walkers = SQUARE.npcs.filter((n) => n.walk); assert.ok(walkers.length >= 3);
  for (const n of walkers) n.walk.forEach((a, i) => {
    const b = n.walk[(i + 1) % n.walk.length], len = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    for (let k = 0; k <= len * 4; k++) { const t = k / (len * 4), x = a[0] + (b[0] - a[0]) * t + 0.5, z = a[1] + (b[1] - a[1]) * t + 0.5; assert.ok(WALKABLE.has(cellAt(g, Math.floor(x), Math.floor(z))), n.id + ' at ' + x + ',' + z); }
  });
});
test('the prologue: arrive, Lucien, the newspaper, the fight, the end', () => {
  const save = createCampaignSave(mem()), m = createMission('seraphina', save), order = [];
  assert.ok(originOpen('seraphina')); assert.equal(originList()[0].id, 'seraphina');
  assert.equal(m.party.length, 0, 'you start alone, the two of them stand at their doors');
  for (let i = 0; i < 9 && m.step(); i++) {
    const s = m.step(); order.push(s.k);
    if (s.k === 'talk') { assert.ok(m.zone().npcs.some((n) => n.id === s.npc), s.npc + ' is there'); assert.equal(m.goal().at.length, 1); assert.equal(m.talk(s.npc), s.scene); m.set('seen:' + s.scene); }
    else if (s.k === 'battle') { assert.ok(m.zone().encounters.some((e) => e.id === s.fight)); assert.equal(m.party.length, 2); m.set('won:' + s.fight); }
    else m.set('seen:' + s.id);
  }
  assert.deepEqual(order, ['scene', 'talk', 'talk', 'battle', 'scene']); assert.ok(m.finished);
  assert.ok(!m.zone().npcs.some((n) => n.id === 'lucien'), 'they walk with you now');
});
test('Lucien says her line, and every speaker has a name and a picture', () => {
  const all = Object.values(SQUARE_SCENES).flat();
  assert.ok(all.some((l) => l.who === 'lucien' && l.text === 'From crafting hand paint to Seraphina the great… wow.'));
  for (const l of all) if (l.who !== 'narrator' && l.who !== 'hero') { const s = SQUARE_SPEAKERS[l.who]; assert.ok(s && s.name, l.who); assert.ok(fs.existsSync(new URL('../' + s.img, import.meta.url)), s.img); }
  for (const s of SQUARE_MISSION.steps) if (s.scene || s.k === 'scene') assert.ok(SQUARE_SCENES[s.scene || s.id], s.scene || s.id);
});
test('the way to the slums is shut during the prologue and open afterwards', () => {
  const done = { cleared: () => false, cache: () => false }, out = (z) => z.exits.find((x) => x.to === 'ashford');
  assert.ok(!exitOpen(out(SQUARE_STORY), done)); assert.ok(exitOpen(out(SQUARE), done)); assert.ok(exitOpen(ZONES.ashford.exits.find((x) => x.to === 'square'), done));
  for (const [zone, x] of [[SQUARE, ZONES.ashford.exits.find((q) => q.to === 'square')], [ZONES.ashford, out(SQUARE)]]) assert.ok(WALKABLE.has(cellAt(buildGrid(zone), Math.floor(x.arrive.x), Math.floor(x.arrive.z))), 'you arrive on free ground');
});
test('a new save starts in the Square with the slums shut; older saves keep them open', () => {
  const st = mem(), a = createExploreSave(st); assert.equal(a.where, 'square'); assert.equal(a.slums, false);
  a.addGold(5); assert.equal(createExploreSave(st).slums, false, 'gold found on the way opens nothing');
  a.openSlums(); assert.equal(createExploreSave(st).slums, true);
  const old = createExploreSave(mem({ 'capsule.explore.v1': JSON.stringify({ gold: 70, caches: ['ash-c1'], cleared: [] }) }));
  assert.equal(old.where, 'ashford'); assert.equal(old.slums, true); assert.equal(old.gold, 70);
});
test('the first fight: three against three, nobody to pick, everybody stands on free ground', () => {
  assert.ok(fixedSquad(STORY_BATTLES.square, () => false));
  const s = createState({ seed: 3, ...storyBattle('square', null, () => false) }), b = SQUARE_BATTLE;
  assert.deepEqual(s.units.filter((u) => u.team === 'player' && u.type !== 'symbol').map((u) => u.type).sort(), ['lucien', 'seraphinaYoung', 'squareMason']);
  assert.equal(s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol').length, 3);
  for (const u of s.units) assert.equal(b.rows[u.z][u.x], '.', u.type + ' stands on ' + b.rows[u.z][u.x]);
  for (const id of ['seraphinaYoung', 'lucien', 'squareMason', 'tollBoss', 'tollMan', 'tollThief']) assert.ok(CONFIG.monsters[id] && !CONFIG.monsters[id].roster, id + ' stays in the story');
});
test('the first fight always ends at the start of your fifth turn, whoever is ahead, and everybody finds a way off the board', () => {
  for (const mine of ['easy', 'hard', null]) for (let i = 0; i < 8; i++) {   // null = the player only ever presses END TURN
    const rng = mulberry32(i + 1), s = createState({ seed: i, ...storyBattle('square', null, () => false) });
    for (const u of s.units) if (u.team === (i % 2 ? 'enemy' : 'player')) u.hp = 2;   // as lopsided as it gets
    for (let n = 0; n < 40 && !s.winner; n++) {
      const t = s.turn, lv = t === 'player' ? mine : 'hard';
      for (let g = 0; lv && g < 60 && s.turn === t; g++) if (!applyAction(s, planAction(s, t, lv, rng), rng)) break;
      assert.ok(!s.winner, 'nobody wins it in round ' + s.turnNumber); endTurn(s);
    }
    assert.deepEqual([s.winner, s.winReason, s.turnNumber, s.turn], ['player', 'story', 5, 'player']);
    assert.ok(s.units.every((u) => u.alive), 'nobody fell');
    for (const u of escapeRunners(s)) { const p = runPath(s, u), e = p.at(-1); assert.ok(e.x < 0 || e.z >= s.board.length, 'off the board'); for (const c of p.slice(0, -2)) assert.equal(s.board[c.z][c.x], 'Plains'); }
  }
});
test('Justin\'s lines end the fight', () => {
  const T = SQUARE_BATTLE.last;
  assert.deepEqual([...T.talk, T.run], [['Seraphina', 'Lucy babes, I think we\'re out of our tax bracket here.'], ['Lucien', 'Yeaaa.'], ['Seraphina', 'Lucy, RUNN!']]);
  const [x, z] = T.at; assert.ok(WALKABLE.has(cellAt(buildGrid(SQUARE_STORY), Math.floor(x), Math.floor(z))), 'they stop on free ground');
});
