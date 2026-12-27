import { existsSync } from 'node:fs';
// v2.85 Return to Aethel: the falling ground on the run, and the quay that breaks up under the serpent fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCollapse, sunkCells, RAGGED } from '../src/collapse.js';
import { CAMPAIGN_ZONES } from '../src/campaignZones.js';
import { buildGrid } from '../src/hubZones.js';
import { pickCracks, landLeft } from '../src/crumble.js';
import { CONFIG, createState, endTurn, symbolOf, tilesOf, unitAt } from '../src/rules.js';
import { STORY_BATTLES, storyBattle, fixedSquad } from '../src/storyBattles.js';
import { waveTiles, wayOut } from '../src/bossTells.js';
import { SERPENT } from '../src/serpentTuning.js';
import { originOpen, MISSIONS } from '../src/campaign.js';
import { CAMPAIGN_SCENES } from '../src/campaignScenes.js';
import { PROPS } from '../src/storyProps.js';
import { SEARCH_PARTY } from '../src/searchParty.js';

const zone = CAMPAIGN_ZONES.aethelRuins;
test('the run: a way to the pier stays open all the time, and the ground behind you falls', () => {
  const grid = buildGrid(zone), c = createCollapse(grid, zone.sink), [sx, sz] = zone.sink.start;
  assert.ok(c.far >= 30, 'long enough to be a run');
  for (let front = 0; front < c.far - zone.sink.keep; front += 0.5) {
    // the farthest tile that still stands: from there on there is always a next tile closer to the pier that stands too
    const up = c.cells.filter((q) => !c.falls(q, front)), by = new Map(up.map((q) => [q.x + ',' + q.z, q]));
    for (const q of up.filter((p) => p.n > 0 && !p.hole && p.n <= front - RAGGED)) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const n = by.get((q.x + a) + ',' + (q.z + b)); return n && n.n < q.n; }), 'stuck at ' + q.x + ',' + q.z);
  }
  assert.ok(c.steps(sx + 0.5, sz + 0.5) > 25);
  assert.ok(sunkCells(zone).length > 50);
});
test('the serpent fight: no enemy Symbol, tiles crack a round before they fall, nobody dies from it', () => {
  for (let seed = 0; seed < 12; seed++) {
    const s = createState({ seed, ...storyBattle('serpent', SEARCH_PARTY.pick) }), rule = s.goal.crumble; assert.ok(!symbolOf(s, 'enemy')); assert.ok(symbolOf(s, 'player'));
    for (const u of s.units) if (u.team === 'player') u.hp = u.maxHp = 9999;   // only the ground counts here
    const people = () => s.units.filter((u) => u.alive && u.type !== 'waterArcher').length, before = people(); let falls = 0;
    for (let i = 0; i < 60 && !s.winner; i++) {
      const due = (s.doomed || []).slice(); endTurn(s);
      if (s.turn !== 'player') continue;
      for (const t of due) { assert.equal(s.board[t.z][t.x], 'Water'); falls++; }
      const hero = symbolOf(s, 'player'); assert.ok(landLeft(s.board, hero) >= rule.keep, 'enough ground left');
      for (const t of s.doomed || []) assert.ok(Math.max(Math.abs(t.x - hero.x), Math.abs(t.z - hero.z)) > 1);
      for (const u of s.units.filter((q) => q.alive && q.team === 'player')) assert.notEqual(s.board[u.z][u.x], 'Water', 'nobody left swimming');
      const seen = new Set(); for (const u of s.units.filter((q) => q.alive)) for (const t of tilesOf(u)) { const k = t.join ? t.join() : t.x + ',' + t.z; assert.ok(!seen.has(k)); seen.add(k); }
    }
    assert.ok(falls >= 14); assert.equal(people(), before);
  }
});
test('the squad is fixed: Kira, Bram and Talia, whatever the player owns', () => {
  const b = STORY_BATTLES.serpent, all = () => true; assert.ok(fixedSquad(b, all)); assert.ok(!fixedSquad(STORY_BATTLES.quay, all));
  const s = createState({ seed: 1, ...storyBattle('serpent', ['ezra', 'jude'], all) });
  assert.deepEqual(s.units.filter((u) => u.team === 'player' && u.type !== 'symbol').map((u) => u.type).sort(), ['bram', 'kira', 'talia']);
});
test('big attacks: shown a whole turn, same order every time, the commander can always get out', () => {
  assert.deepEqual(waveTiles(['Plains', 'Plains', 'Plains', 'Plains', 'Plains'].map((t, z) => Array.from({ length: 5 }, (_, x) => (x === 1 && z === 3 ? 'Pillar' : t))), [{ x: 1, z: 0 }, { x: 2, z: 0 }, { x: 1, z: 1 }, { x: 2, z: 1 }], [0, 1]).filter((t) => t.x === 1), [{ x: 1, z: 2 }], 'a pillar stops the wave');
  for (let seed = 0; seed < 20; seed++) {
    const s = createState({ seed, ...storyBattle('serpent') }), kinds = []; for (const u of s.units) if (u.team === 'player') u.hp = u.maxHp = 9999;
    for (let i = 0; i < 24; i++) {
      const boss = s.units.find((u) => u.type === 'aethelSerpent'); if (s.turn === 'enemy') { boss.x = (seed * 3 + i) % 9; boss.z = i % 5; if (s.units.some((u) => u.team === 'player' && u.x >= boss.x && u.x <= boss.x + 1 && u.z >= boss.z && u.z <= boss.z + 1)) { boss.x = 4; boss.z = 0; } }
      const evs = endTurn(s);
      if (s.turn === 'player' && s.tell) { kinds.push(s.tell.kind); const w = wayOut(s.board, s.tell.tiles, symbolOf(s, 'player'), (x, z) => !!unitAt(s, x, z)); assert.ok(w.steps <= 2 || !w.at, 'no way out'); }
      if (evs.some((e) => e.type === 'strike')) { assert.equal(s.turn, 'enemy'); assert.equal(s.tell, undefined); }
    }
    assert.deepEqual(kinds.slice(0, 4), ['wave', 'coil', 'wave', 'coil']);
  }
});
test('a shown attack hits who stayed, misses who left, and never comes from a dead boss', () => {
  const run = (fn) => { const s = createState({ seed: 2, ...storyBattle('serpent') }); while (!s.tell) endTurn(s); const u = s.units.find((q) => q.type === 'bram'); u.x = s.tell.tiles[0].x; u.z = s.tell.tiles[0].z; fn(s, u); const hp = u.hp, ev = endTurn(s).find((e) => e.type === 'strike'); return [ev, hp - u.hp]; };
  const [a, dmg] = run(() => {}); assert.ok(a && a.hits.length && dmg === SERPENT.tell.wave);
  const [, safe] = run((s, u) => { u.x = 0; u.z = 5; s.tell.tiles = s.tell.tiles.filter((t) => t.x !== 0); }); assert.equal(safe, 0);
  const [none] = run((s) => { s.units.find((q) => q.type === 'aethelSerpent').alive = false; }); assert.equal(none, undefined);
});
test('hurt below half, the serpent gets more AP, once', () => {
  const s = createState({ seed: 3, ...storyBattle('serpent', SEARCH_PARTY.pick) }), b = s.units.find((u) => u.type === 'aethelSerpent'), ap = s.apBy.enemy;
  endTurn(s); endTurn(s); assert.equal(s.apBy.enemy, ap); for (const u of s.units) if (u.team === 'player') u.hp = u.maxHp = 9999; b.hp = Math.floor(b.maxHp * 0.4);
  for (let i = 0; i < 6; i++) endTurn(s); assert.equal(s.apBy.enemy, ap + 2);
});
test('testers only, they find the watch, nothing gives the phone call away, every scene exists', () => {
  assert.equal(originOpen('aethelReturn', false), false); assert.equal(originOpen('aethelReturn', true), true);
  const ids = MISSIONS.aethelReturn.steps.flatMap((s) => (s.spots ? Object.values(s.spots) : [s.scene || s.id])).filter((q) => q && !['ret-run', 'sea-intro'].includes(q));
  for (const id of ids) assert.ok(CAMPAIGN_SCENES[id], id);
  assert.doesNotMatch(JSON.stringify(ids.map((i) => CAMPAIGN_SCENES[i])), /placed|on purpose|corporation|enforcer|seaperia|orin|storm/i);
  assert.ok(CONFIG.monsters.aethelSerpent.escapes);
  assert.ok(CAMPAIGN_SCENES['ret-last'].some((l) => l.show === 'watch')); for (const l of Object.values(CAMPAIGN_SCENES).flat()) if (l.show) assert.ok(PROPS[l.show], l.show);
});

test('her intro movie plays right before the fight, and never again once she is beaten', () => {
  const steps = MISSIONS.aethelReturn.steps, i = steps.findIndex((s) => s.id === 'sea-intro');
  assert.equal(steps[i].k, 'video'); assert.equal(steps[i + 1].fight, 'serpent'); assert.equal(steps[i].past, 'won:serpent');
  for (const f of [steps[i].src, steps[i].poster]) assert.ok(existsSync(new URL('../' + f, import.meta.url)), f);
});
