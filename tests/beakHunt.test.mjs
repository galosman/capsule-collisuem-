// v2.147 Seraphina hunts London Beak: clues, traps that can be moved, the snares on the board, the boss who jumps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampaignSave } from '../src/campaignSave.js';
import { createMission, MISSIONS, originOpen } from '../src/campaign.js';
import { CAMPAIGN_ZONES, zoneView } from '../src/campaignZones.js';
import { CAMPAIGN_SCENES, CAMPAIGN_SPEAKERS } from '../src/campaignScenes.js';
import { buildGrid, isSolid, findPath } from '../src/hubZones.js';
import { CONFIG, createState, endTurn, performMove, stunned, symbolOf, unitAt } from '../src/rules.js';
import { STORY_BATTLES, storyBattle, fixedSquad } from '../src/storyBattles.js';
import { preyOf, wayOut } from '../src/bossTells.js';
import { BACKSTORY, BEAK, GOOD_TRAPS, HUNT_ZONE, HUNT_SCENES, HUNT_MISSION, TRAP_SPOTS, layTraps } from '../src/beakHunt.js';

const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const fight = (seed = 1, ids = TRAP_SPOTS) => createState({ seed, ...layTraps(storyBattle('beak'), (f) => ids.some((t) => f === 'trap:' + t)) });
const boss = (s) => s.units.find((u) => u.type === 'beakBoss');
const tough = (s) => { for (const u of s.units) if (u.team === 'player') u.hp = u.maxHp = 9999; return s; };

test('testers only; nobody in it is a child who fights, and nobody explains him', () => {
  assert.equal(originOpen('beakHunt', false), false); assert.equal(originOpen('beakHunt', true), true);
  const b = STORY_BATTLES.beak; for (const t of [b.lead, ...b.lend, ...b.enemy]) assert.ok(CONFIG.monsters[t] && !/sweep|matchgirl/i.test(CONFIG.monsters[t].model), t);
  assert.ok(fixedSquad(b, () => true));
  assert.doesNotMatch(JSON.stringify(HUNT_SCENES), /kael|orphan|quota|father|mother|childhood|his name is/i);
  for (const l of Object.values(HUNT_SCENES).flat()) assert.ok(l.who === 'narrator' || CAMPAIGN_SPEAKERS[l.who], l.who);
});
test('by day he is the vegetable seller you have to ask, nothing gives him away, and nobody fights him by day', () => {
  const him = HUNT_ZONE.npcs.find((n) => n.id === 's-seller'), ask = HUNT_MISSION.steps.find((s) => s.k === 'gather'), said = HUNT_SCENES['bh-seller'], b = STORY_BATTLES.beak;
  assert.equal(ask.npcs['s-seller'], 'bh-seller'); assert.equal(him.until, 'seen:bh-dusk', 'gone at night'); assert.ok(HUNT_MISSION.art.includes(him.art));
  assert.doesNotMatch(JSON.stringify([him.lines, said, CAMPAIGN_SPEAKERS.huntSeller.name]), /beak|perfect|alone|mask|kill/i);
  for (const t of [...b.lend, ...b.enemy, b.lead]) assert.notEqual(CONFIG.monsters[t].model, him.art);
  assert.ok(said.some((l) => l.point && l.point[0] === him.id), 'he points down the alley');
});
test('everything in the town can be walked to, by day and by night', () => {
  for (const has of [() => false, (f) => f === 'seen:bh-dusk', (f) => ['seen:bh-dusk', 'seen:bh-bait'].includes(f)]) {
    const z = zoneView(HUNT_ZONE, has), grid = buildGrid(z), from = { x: Math.floor(z.spawn.x), z: Math.floor(z.spawn.z) };
    for (const q of [...z.spots, ...z.npcs.map((n) => ({ ...n, r: 1.4, x: n.x + 0.5, z: n.z + 0.5 }))]) {
      const near = []; for (let x = 0; x < z.w; x++) for (let y = 0; y < z.h; y++) if (!isSolid(grid, x, y) && Math.hypot(x + 0.5 - q.x, y + 0.5 - q.z) < q.r) near.push([x, y]);
      assert.ok(near.some(([x, y]) => findPath(grid, from, { x, z: y })), q.id);
    }
  }
});
test('traps: three at a time, they can be moved until he is beaten, and survive a reload', () => {
  const st = store(); let save = createCampaignSave(st), m = createMission('beakHunt', save);
  assert.equal(m.use('t-arch'), null, 'not before the night');
  while (m.step().k !== 'traps') { const s = m.step(); for (const q of s.npcs || s.spots ? Object.values(s.npcs || s.spots) : [s.id]) m.set('seen:' + q); }
  for (const t of ['t-market', 't-arch', 't-yard']) { assert.ok(m.use(t).left >= 0); m.trap(t, true); }
  assert.equal(m.step().k, 'spot'); assert.ok(m.use('t-bridge').left < 0, 'no fourth trap');
  assert.ok(m.zone().spots.some((s) => s.id === 't-market-up') && !m.zone().spots.some((s) => s.id === 't-market'));
  assert.equal(m.use('t-market-up').lay, false); m.trap('t-market', false); assert.match(m.goal().text, /2\/3/);
  m.trap('t-bridge', true); save = createCampaignSave(st); m = createMission('beakHunt', save); assert.equal(m.step().k, 'spot');
  assert.equal(m.use('lamp').scene, 'bh-bait'); m.set('seen:bh-bait'); assert.equal(m.step().fight, 'beak'); assert.equal(m.use('t-arch-up').lay, false, 'still movable after a lost fight');
  assert.equal(layTraps(storyBattle('beak'), m.has).story.goal.snares.length, 3);
  assert.equal(STORY_BATTLES.beak.goal.snares.length, 3, 'the original stays as it is');
});
test('the clues name exactly the three good places', () => {
  const clues = ['bh-lamp', 'bh-prints', 'bh-coal'].map((id) => HUNT_SCENES[id].map((l) => l.text).join(' '));
  assert.match(clues[0], /arch/); assert.match(clues[1], /north bridge/); assert.match(clues[2], /yard gate|the gate/i);
  const rows = STORY_BATTLES.beak.rows; for (const [x, z] of Object.values(GOOD_TRAPS)) assert.equal(rows[z][x], '.');
  for (const [x, z] of [...STORY_BATTLES.beak.places.player, ...STORY_BATTLES.beak.places.enemy]) assert.equal(rows[z][x], '.');
  assert.deepEqual(fight(1, ['t-market', 't-station']).goal.snares, []);
});
test('he picks whoever stands most alone, never the commander while somebody else is left', () => {
  const hero = { x: 9, z: 9, hp: 1 }, a = { x: 1, z: 1, hp: 50 }, b = { x: 2, z: 1, hp: 50 }, c = { x: 5, z: 1, hp: 50 };
  assert.equal(preyOf([hero, a, b, c], hero), c); assert.equal(preyOf([hero], hero), hero);
});
test('Just Perfect: shown a whole turn, he lands on that spot, and a trap under it costs him his turn', () => {
  for (let seed = 0; seed < 15; seed++) {
    const s = tough(fight(seed)); endTurn(s); endTurn(s); assert.equal(s.turnNumber, BEAK.tell.first); assert.ok(s.tell && s.tell.at, 'shown');
    assert.ok(wayOut(s.board, s.tell.tiles, symbolOf(s, 'player'), (x, z) => !!unitAt(s, x, z)).steps <= 2);
    const t = s.tell.at; s.goal.snares = [[t.x, t.z], [0, 0]]; const hp = boss(s).hp, ev = endTurn(s).find((e) => e.type === 'strike');
    assert.ok(ev.leap && Math.max(Math.abs(boss(s).x - t.x), Math.abs(boss(s).z - t.z)) <= 1); assert.equal(boss(s).hp, hp - BEAK.snare.dmg); assert.ok(stunned(s, boss(s)));
    assert.deepEqual(s.goal.snares, [[0, 0]], 'one trap, once'); endTurn(s); assert.ok(!stunned(s, boss(s)));
  }
});
test('a trap also snaps when he ends a move on it; your own people walk over it', () => {
  const s = tough(fight(3)); const u = s.units.find((q) => q.type === 'huntSeraphina'); s.goal.snares = [[u.x, u.z - 1], [boss(s).x, boss(s).z + 1]];
  assert.ok(!performMove(s, u, u.x, u.z - 1).snare); assert.equal(s.goal.snares.length, 2); endTurn(s); const b = boss(s), ev = performMove(s, b, b.x, b.z + 1); assert.equal(ev.snare.damage, BEAK.snare.dmg); assert.ok(stunned(s, b));
});
test('a trap can finish him, and then you have won', () => {
  const s = tough(fight(4)); endTurn(s); const b = boss(s); b.hp = 5; s.goal.snares = [[b.x, b.z + 1]]; const ev = performMove(s, b, b.x, b.z + 1); assert.ok(ev.snare.killed); assert.equal(s.winner, 'player');
});
test('under half health the hat comes off for good, once', () => {
  const s = tough(fight(5)), b = boss(s), ap = s.apBy.enemy; b.hp = Math.floor(b.maxHp * 0.4); endTurn(s); const evs = endTurn(s);
  assert.ok(evs.some((e) => e.type === 'rage' && e.phase === 'snap')); assert.equal(s.apBy.enemy, ap + BEAK.rage.ap);
  for (let i = 0; i < 12; i++) endTurn(s); assert.ok(b.zerk > 50); assert.equal(s.apBy.enemy, ap + BEAK.rage.ap);
});
test('the drawings he and the others wear exist', async () => {
  const fs = await import('node:fs'), man = JSON.parse(fs.readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url)));
  for (const id of HUNT_MISSION.art) assert.ok(man[id], id); assert.ok(CAMPAIGN_ZONES.southHunt); assert.ok(MISSIONS.beakHunt); assert.ok(CAMPAIGN_SCENES['bh-dawn']);
});
test('he is caught, not killed: her art ends it, then the place for the movie of his past', () => {
  const b = STORY_BATTLES.beak, step = HUNT_MISSION.steps.find((q) => q.id === 'beak-past'), i = HUNT_MISSION.steps.indexOf(step);
  assert.ok(CONFIG.monsters.beakBoss.caught); assert.equal(b.last.kind, 'caught'); assert.equal(b.last.hero, 'huntSeraphina'); assert.match(b.last.log, /alive/);
  assert.equal(HUNT_MISSION.steps[i - 1].fight, 'beak'); assert.equal(HUNT_MISSION.steps[i + 1].id, 'bh-dawn'); assert.equal(!step.off, BACKSTORY.ready);
});
