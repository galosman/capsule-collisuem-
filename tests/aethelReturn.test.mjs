// v2.85 Return to Aethel: the falling ground on the run, and the quay that breaks up under the serpent fight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCollapse, sunkCells, RAGGED } from '../src/collapse.js';
import { CAMPAIGN_ZONES } from '../src/campaignZones.js';
import { buildGrid } from '../src/hubZones.js';
import { pickCracks, landLeft } from '../src/crumble.js';
import { createState, endTurn, symbolOf, tilesOf } from '../src/rules.js';
import { STORY_BATTLES, storyBattle } from '../src/storyBattles.js';
import { originOpen, MISSIONS } from '../src/campaign.js';
import { CAMPAIGN_SCENES } from '../src/campaignScenes.js';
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
    const before = s.units.filter((u) => u.alive).length; let falls = 0;
    for (let i = 0; i < 60 && !s.winner; i++) {
      const due = (s.doomed || []).slice(); endTurn(s);
      if (s.turn !== 'player') continue;
      for (const t of due) { assert.equal(s.board[t.z][t.x], 'Water'); falls++; }
      const hero = symbolOf(s, 'player'); assert.ok(landLeft(s.board, hero) >= rule.keep, 'enough ground left');
      for (const t of s.doomed || []) assert.ok(Math.max(Math.abs(t.x - hero.x), Math.abs(t.z - hero.z)) > 1);
      for (const u of s.units.filter((q) => q.alive && q.team === 'player')) assert.notEqual(s.board[u.z][u.x], 'Water', 'nobody left swimming');
      const seen = new Set(); for (const u of s.units.filter((q) => q.alive)) for (const t of tilesOf(u)) { const k = t.join ? t.join() : t.x + ',' + t.z; assert.ok(!seen.has(k)); seen.add(k); }
    }
    assert.ok(falls >= 14); assert.equal(s.units.filter((u) => u.alive).length, before);
  }
});
test('hurt below half, the serpent gets more AP, once', () => {
  const s = createState({ seed: 3, ...storyBattle('serpent', SEARCH_PARTY.pick) }), b = s.units.find((u) => u.type === 'aethelSerpent'), ap = s.apBy.enemy;
  endTurn(s); endTurn(s); assert.equal(s.apBy.enemy, ap); b.hp = Math.floor(b.maxHp * 0.4);
  for (let i = 0; i < 6; i++) endTurn(s); assert.equal(s.apBy.enemy, ap + 2);
});
test('testers only, clues stay unexplained, every scene exists', () => {
  assert.equal(originOpen('aethelReturn', false), false); assert.equal(originOpen('aethelReturn', true), true);
  const ids = MISSIONS.aethelReturn.steps.flatMap((s) => (s.spots ? Object.values(s.spots) : [s.scene || s.id])).filter((q) => q && q !== 'ret-run');
  for (const id of ids) assert.ok(CAMPAIGN_SCENES[id], id);
  assert.doesNotMatch(JSON.stringify(ids.map((i) => CAMPAIGN_SCENES[i])), /placed|on purpose|corporation|storm/i);
});
