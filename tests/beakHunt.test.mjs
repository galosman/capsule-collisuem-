// v2.147 Seraphina hunts London Beak: clues, traps that can be moved, the snares on the board, the boss who jumps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCampaignSave } from '../src/campaignSave.js';
import { createMission, MISSIONS, originOpen } from '../src/campaign.js';
import { CAMPAIGN_ZONES, zoneView } from '../src/campaignZones.js';
import { CAMPAIGN_SCENES, CAMPAIGN_SPEAKERS } from '../src/campaignScenes.js';
import { buildGrid, isSolid, findPath } from '../src/hubZones.js';
import { CONFIG, createState, endTurn, performMove, stunned, symbolOf, unitAt, reachable, cloneState, performAttack } from '../src/rules.js';
import { STORY_BATTLES, storyBattle, fixedSquad } from '../src/storyBattles.js';
import { preyOf, wayOut, follows } from '../src/bossTells.js';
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
test('the mother and child open the chapter once, and nobody already under way is sent back to them', async () => {
  const fs = await import('node:fs'), [a, b] = HUNT_MISSION.steps; assert.equal(a.id, 'south-mother'); assert.equal(a.k, 'video'); assert.equal(b.id, 'bh-arrive'); assert.equal(a.past, 'seen:bh-arrive');
  for (const f of [a.src, a.poster]) assert.ok(fs.statSync(new URL('../' + f, import.meta.url)).size < 3e6, f);
});
test('he is caught, not killed: her art ends it, then the place for the movie of his past', () => {
  const b = STORY_BATTLES.beak, step = HUNT_MISSION.steps.find((q) => q.id === 'beak-past'), i = HUNT_MISSION.steps.indexOf(step);
  assert.ok(CONFIG.monsters.beakBoss.caught); assert.equal(b.last.kind, 'caught'); assert.equal(b.last.hero, 'huntSeraphina'); assert.match(b.last.log, /alive/);
  assert.equal(HUNT_MISSION.steps[i - 1].fight, 'beak'); assert.equal(HUNT_MISSION.steps[i + 1].id, 'bh-dawn'); assert.equal(!step.off, BACKSTORY.ready);
});

// v2.169 (Justin): a weak escape is re-traced once, and then you can go on; and if Seraphina falls, it is over.
const lone = (seed = 1) => {   // Lucien stands alone in the open and he has picked her
  const s = tough(fight(seed, [])), u = s.units.find((q) => q.type === 'huntLucien'); u.x = 5; u.z = 3; endTurn(s); endTurn(s); return { s, u };
};
const onPurple = (s, u) => s.tell.tiles.some((t) => t.x === u.x && t.z === u.z);
test('stopping right beside the purple: he turns after them, once, and the next step is free', () => {
  let weak = 0, clean = 0;
  for (let seed = 0; seed < 12; seed++) {
    const { s: base } = lone(seed), who = base.units.find((q) => q.x === base.tell.at.x && q.z === base.tell.at.z); if (who.team !== 'player' || symbolOf(base, 'player') === who) continue;
    for (const [k] of reachable(base, who).dist) {
      const [x, z] = String(k).split(',').map(Number); if (!Number.isInteger(x) || unitAt(base, x, z)) continue;
      const s = cloneState(base), u = s.units.find((q) => q.id === who.id), t = s.tell, barely = follows(t, u, x, z), ev = performMove(s, u, x, z); if (!ev) continue;
      const far = Math.max(Math.abs(x - t.at.x), Math.abs(z - t.at.z)); assert.equal(barely, far <= 2 && !t.tiles.some((q) => q.x === x && q.z === z));
      if (!barely) { clean++; assert.ok(!ev.follow); assert.deepEqual(s.tell.at, t.at); continue; }
      weak++; assert.ok(ev.follow); assert.deepEqual(s.tell.at, { x: u.x, z: u.z }); assert.ok(onPurple(s, u) && s.turn === 'player' && s.ap > 0); assert.equal(s.tell.follow, 0);
      assert.ok(wayOut(s.board, s.tell.tiles, symbolOf(s, 'player'), (i, j) => !!unitAt(s, i, j)).steps <= 2); assert.deepEqual(JSON.parse(JSON.stringify(s.tell)), s.tell);
      const at = s.tell.at; for (let i = 0; i < 40 && onPurple(s, u); i++) { const to = [...reachable(s, u).dist.keys()].map((q) => String(q).split(',').map(Number)).find(([i2, j]) => !s.tell.tiles.some((q) => q.x === i2 && q.z === j) && !unitAt(s, i2, j)); if (!to) break; const e2 = performMove(s, u, ...to); assert.ok(!e2 || !e2.follow, 'only once'); }
      assert.ok(!onPurple(s, u), 'a second step gets them out'); assert.deepEqual(s.tell.at, at); const hp = u.hp, st = endTurn(s).find((e) => e.type === 'strike'); assert.ok(!st.hits.some((h) => h.id === u.id || h.unitId === u.id)); assert.equal(u.hp, hp);
    }
  }
  assert.ok(weak > 5 && clean > 5, weak + ' weak, ' + clean + ' clean');
});
test('the harbor serpent and the city bosses never turn after anybody', () => {
  assert.equal(follows({ at: undefined, tiles: [{ x: 1, z: 1 }] }, { x: 1, z: 1 }, 1, 2), false);
  for (const b of Object.values(STORY_BATTLES)) if (b.id !== 'beak' && b.goal && b.goal.tell) assert.ok(!JSON.stringify(b.goal.tell).includes('follow'), b.id);
});
test('Seraphina falls = lost at once, and you are told before the fight', () => {
  const b = STORY_BATTLES.beak; assert.match(b.goalText, /Seraphina falls/); assert.match(b.chip, /SERA/); assert.match(b.lose, /Seraphina is down/); assert.match(HUNT_SCENES['bh-bait'].at(-1).text, /Seraphina/); assert.match(CONFIG.monsters.huntSeraphina.trait, /the fight is lost/);
  const s = fight(2); endTurn(s); const h = s.units.find((q) => q.type === 'huntSeraphina'), k = boss(s); h.hp = 1; k.x = h.x; k.z = h.z - 1; s.units.filter((q) => q !== k && q.x === k.x && q.z === k.z).forEach((q) => { q.x = 0; q.z = 9; });
  performAttack(s, k, h, () => 0.5); assert.equal(s.winner, 'enemy'); assert.equal(s.winReason, 'escort'); assert.ok(symbolOf(s, 'player').alive);
  const t = tough(fight(2)), l = t.units.find((q) => q.type === 'huntLucien'); endTurn(t); l.hp = 1; const kk = boss(t); kk.x = l.x; kk.z = l.z - 1; t.units.filter((q) => q !== kk && q.x === kk.x && q.z === kk.z).forEach((q) => { q.x = 0; q.z = 9; }); performAttack(t, kk, l, () => 0.5); assert.ok(!l.alive && !t.winner, 'anybody else may fall');
});
test('her last words are Justin\'s, as written, and her drawings for it exist', async () => {
  const f = STORY_BATTLES.beak.fall, fs = await import('node:fs'), man = JSON.parse(fs.readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url)));
  assert.equal(f.words.join(''), 'luc…mayor…dad…. Im sorr..'); assert.equal(f.hero, 'huntSeraphina'); assert.equal(man.huntSeraphina.as, 'seraphinaYoung');
  for (const k of ['bend', 'kneel', 'sit', 'lean', 'lie']) assert.ok(man.seraphinaYoung.frames.includes(k)); assert.ok(man.seraphinaYoung.loops.ko);
});
