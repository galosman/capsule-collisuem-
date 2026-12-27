// v2.136 The Square: the map, the people who stroll through it, the prologue and what it unlocks.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ZONES, WALKABLE, buildGrid, cellAt, floodFrom, exitOpen, RANGE } from '../src/hubZones.js';
import { SQUARE, SQUARE_STORY } from '../src/squareZone.js';
import { SERA_HOME } from '../src/homeZone.js';
import { SQUARE_SCENES, SQUARE_SPEAKERS, SQUARE_BATTLE, SQUARE_MISSION, DAD_BATTLE } from '../src/squareStory.js';
import { createMission, originOpen, originList } from '../src/campaign.js';
import { createCampaignSave } from '../src/campaignSave.js';
import { createExploreSave } from '../src/exploreSave.js';
import { CONFIG, createState, endTurn, mulberry32, abilityBlocked, attackTargets, performAbility, performMove, unitById } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { runPath, escapeRunners } from '../src/escapeGoal.js';
import { dodgeReady, stumble } from '../src/dodgeGoal.js';
import { autoAction, tilesFor } from '../src/autoPlay.js';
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
  for (const zone of [SQUARE, ZONES.ashford]) {
  const g = buildGrid(zone), walkers = zone.npcs.filter((n) => n.walk); assert.ok(walkers.length >= 3);
  for (const n of walkers) n.walk.forEach((a, i) => {
    const b = n.walk[(i + 1) % n.walk.length], len = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
    for (let k = 0; k <= len * 4; k++) { const t = k / (len * 4), x = a[0] + (b[0] - a[0]) * t + 0.5, z = a[1] + (b[1] - a[1]) * t + 0.5; assert.ok(WALKABLE.has(cellAt(g, Math.floor(x), Math.floor(z))), n.id + ' at ' + x + ',' + z); }
  });
  }
});
test('the prologue: arrive, Lucien, the newspaper, the fight, the end', () => {
  const save = createCampaignSave(mem()), m = createMission('seraphina', save), order = [];
  assert.ok(originOpen('seraphina')); assert.equal(originList()[0].id, 'seraphina');
  assert.equal(m.party.length, 0, 'you start alone, the two of them stand at their doors');
  for (let i = 0; i < 30 && m.step(); i++) {
    const s = m.step(), z = m.zone(); order.push(s.k); assert.equal(m.save.where, z.id); assert.equal(z.id, i < 10 ? 'square' : 'seraHome', s.k + ' ' + (s.id || ''));
    if (s.k === 'talk') { assert.ok(z.npcs.some((n) => n.id === s.npc), s.npc + ' is there'); assert.equal(m.goal().at.length, 1); assert.equal(m.talk(s.npc), s.scene); m.set('seen:' + s.scene); }
    else if (s.k === 'battle') { assert.ok(z.encounters.some((e) => e.id === s.fight)); assert.equal(m.party.length, z.id === 'square' ? 2 : 0, 'the friends in the Square, nobody at home'); m.set('won:' + s.fight); }
    else if (s.k === 'gather') { assert.equal(m.goal().at.length, 3); assert.ok(!z.spots.length, 'the studio waits for the colours'); for (const [p, q] of Object.entries(s.npcs)) { assert.ok(z.npcs.some((n) => n.id === p && !n.walk), p); assert.equal(m.talk(p), q); m.set('seen:' + q); } }
    else if (s.k === 'search') { assert.equal(m.goal().at.length, 3); for (const [p, q] of Object.entries(s.spots)) { assert.equal(m.use(p).scene, q); m.set('seen:' + q); } }
    else if (s.k === 'spot') { assert.equal(m.goal().at.length, 1); assert.equal(m.use(s.spot).scene, s.scene); m.set('seen:' + s.scene); }
    else m.set('seen:' + s.id);
    if (order.length === 4) assert.ok(!m.zone().npcs.some((n) => n.id === 'lucien'), 'they walk with you now');
  }
  assert.deepEqual(order, ['scene', 'talk', 'gather', 'spot', 'stills', 'talk', 'stills', 'talk', 'battle', 'scene', 'scene', 'search', 'scene', 'spot', 'stills', 'battle', 'stills']); assert.ok(m.finished);
});
test('v2.143 a save that is further on skips the new part of the day', () => {
  const save = createCampaignSave(mem()), m = createMission('seraphina', save); for (const f of ['seen:sera-arrive', 'seen:sera-lucien', 'seen:sera-news']) m.set(f);
  assert.equal(m.step().fight, 'square'); for (const f of ['won:square', 'seen:sera-bye', 'seen:home-enter', 'seen:home-bottles', 'seen:home-easel', 'seen:home-noise']) m.set(f);
  assert.equal(m.step().spot, 'bathDoor');
});
test('a save from the version before goes on at home; a place remembers only its own position', () => {
  const save = createCampaignSave(mem()); for (const f of ['seen:sera-arrive', 'seen:sera-lucien', 'seen:sera-news', 'won:square', 'seen:sera-end']) save.set('seraphina', f);
  const m = createMission('seraphina', save); assert.equal(m.step().id, 'sera-bye'); m.save.setPos('square', 6, 7); assert.equal(m.save.pos('square').x, 6); assert.equal(m.save.pos('seraHome'), null);
});
test('Sera\'s home: everything can be reached, the bathroom can\'t', () => {
  const g = buildGrid(SERA_HOME), f = floodFrom(g, Math.floor(SERA_HOME.spawn.x), Math.floor(SERA_HOME.spawn.z)), on = (x, z) => (f.has ? f.has(x + ',' + z) : f[z][x]);
  for (const s of [...SERA_HOME.spots, ...SERA_HOME.encounters]) assert.ok(on(Math.floor(s.x), Math.floor(s.z)), s.id);
  assert.ok(!WALKABLE.has(cellAt(g, 8, 4))); assert.equal(SERA_HOME.walker, 'seraphinaYoung');
});
test('Dad\'s yells are there', () => {
  for (const [f, at] of DAD_BATTLE.yell.sounds) { assert.ok(fs.existsSync(new URL('../' + f, import.meta.url)), f); assert.ok(at >= 0 && at < 1000); }
  assert.ok(fs.existsSync(new URL('../' + DAD_BATTLE.yell.hurt, import.meta.url)));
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

// v2.139 the bathroom
const dadFight = () => createState({ seed: 3, ...storyBattle('dad', [], () => false) });
const herTurn = (s) => { const a = stumble(s, tilesFor(s, s.units.find((u) => u.team === 'enemy'))); if (a) performMove(s, unitById(s, a.unitId), a.x, a.z); endTurn(s); };
test('the fight with Dad: dodge twice, then her ability opens and he stops swinging', () => {
  const s = dadFight(), her = s.units.find((u) => u.team === 'player'), him = s.units.find((u) => u.team === 'enemy');
  assert.equal(s.units.length, 2); assert.ok(s.tell && s.tell.tiles.some((t) => t.x === her.x && t.z === her.z), 'his first swing shows in round 1');
  assert.equal(abilityBlocked(s, her), 'notyet'); assert.deepEqual(attackTargets(s, her), [], 'she never hits him');
  for (let i = 0; i < 9 && !dodgeReady(s); i++) { const a = autoAction(s); if (a.type === 'move') performMove(s, her, a.x, a.z); else { endTurn(s); herTurn(s); } }
  assert.equal(s.turnNumber, 3); assert.equal(her.hp, her.maxHp); assert.ok(!s.tell); assert.equal(abilityBlocked(s, her), null);
  const a = autoAction(s); assert.equal(a.type, 'ability'); assert.ok(performAbility(s, her, a.x, a.z)); assert.ok(him.alive, 'knocked out, not dead');
});
test('standing still never loses that fight, it only takes until round 5', () => {
  const s = dadFight(), her = s.units[0]; while (!dodgeReady(s)) { endTurn(s); assert.ok(!s.winner); herTurn(s); } assert.equal(s.turnNumber, DAD_BATTLE.goal.cap); assert.ok(her.alive && her.hp > 0 && her.hp < her.maxHp);
});
test('Justin\'s lines at home and under the tree; nobody says that Dad is dead or names the curse', () => {
  const pics = SQUARE_MISSION.steps.filter((s) => s.k === 'stills').flatMap((s) => s.shots), said = [...Object.values(SQUARE_SCENES).flat().map((l) => l.text), ...pics.flatMap((p) => p.lines.map((l) => l[1])), ...DAD_BATTLE.last.after.map((l) => l[1]), DAD_BATTLE.last.log, SQUARE_MISSION.coda];
  for (const t of ['Dad! Dad, you here?', 'Dad….', 'Ahhh, leave me alone!', 'I\'m sorry, Dad.', 'Sera, come on, north east isn\'t gonna wait.', 'Right.']) assert.ok(said.includes(t), t);
  assert.ok(!said.some((t) => /\b(dead|died|dies|killed|curse)/i.test(t)));
  assert.deepEqual(SQUARE_MISSION.steps.at(-1).shots.map((p) => p.src.replace(/.*sera_|\..*/g, '')), ['floor', 'tree'], 'one step, so it cuts straight from one to the other');
});
test('v2.181 a drawn walk shares the canvas of the standing picture, and those people have a route', async () => {
  const { readFileSync } = await import('node:fs'), dir = new URL('../assets/sprites/', import.meta.url), man = JSON.parse(readFileSync(new URL('manifest.json', dir)));
  const size = (f) => { const b = readFileSync(new URL(f, dir)); return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20); };
  const folk = ['orangeSeller', 'grandmother', 'lutePlayer', 'baker', 'oldPainter', 'clothSeller', 'stonemason', 'artCollector'];
  for (const id of folk) {
    assert.equal(man[id].loops.walk.n, 4, id); for (let i = 0; i < 4; i++) assert.equal(size(`${id}/walk_0${i}.png`), size(id + '.png'), id + ' ' + i);
    assert.ok(SQUARE.npcs.some((n) => n.walk && (n.art === id || (man[n.art] || {}).as === id)), id + ' has somewhere to go');
  }
});
