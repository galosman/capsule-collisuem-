// v2.47 any-size squads (Skirmish SQUAD SIZE 1v1-8v8).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, isValidTeam, randomTeam, withoutLeader, defaultTeam, squadSlots, SQUAD_AP, TEAM_SIZE, CONFIG, mulberry32, endTurn, apMaxOf } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { applyAction } from './helpers.mjs';
import { createProfile } from '../src/profile.js';

const MAPS = ['classic', 'random', 'khemet', 'ashford', 'azurea'];
const pieces = (s, t) => s.units.filter((u) => u.team === t && !CONFIG.monsters[u.type].isSymbol);

test('every size spawns a full squad on standable, distinct tiles on every map', () => {
  for (const map of MAPS) for (let n = 1; n <= 8; n++) {
    const rng = mulberry32(n * 13);
    const teams = { player: withoutLeader(randomTeam(n, rng), 'cleo', n), enemy: withoutLeader(randomTeam(n, rng), 'kael', n) };
    const s = createState({ map, seed: 3 + n, squad: n, teams, commanders: { player: 'cleo', enemy: 'kael' } });
    for (const t of ['player', 'enemy']) assert.deepEqual(pieces(s, t).map((u) => u.type).sort(), teams[t].slice().sort(), map + ' ' + n + ' ' + t);
    const seen = new Set();
    for (const u of s.units) {
      for (const [x, z] of (CONFIG.monsters[u.type].footprint ? [[u.x, u.z], [u.x + 1, u.z]] : [[u.x, u.z]])) {
        assert.ok(!seen.has(x + ',' + z), 'overlap ' + map + ' ' + n); seen.add(x + ',' + z);
        assert.ok(['Plains', 'Forest', 'Ice'].includes(s.board[z][x]) || u.type === 'symbol', map + ' ' + n + ' ' + u.type + ' on ' + s.board[z][x]);
      }
    }
    assert.equal(apMaxOf(s, 'player'), SQUAD_AP[n]);
  }
});

test('5v5 is unchanged: original teams, 6 AP, classic slots', () => {
  const a = createState({ map: 'classic', seed: 1 }), b = createState({ map: 'classic', seed: 1, squad: 5 });
  assert.deepEqual(a.units, b.units); assert.equal(b.ap, 6); assert.equal(b.squad, undefined);
  assert.deepEqual(squadSlots(8, a.board, 5), [[1, 7], [0, 6], [2, 7], [1, 6], [2, 6]]);
});

test('team validity, defaults and random foes respect the size', () => {
  for (let n = 1; n <= 8; n++) {
    assert.ok(isValidTeam(defaultTeam(n), n)); assert.ok(isValidTeam(randomTeam(n, mulberry32(n)), n));
  }
  assert.ok(!isValidTeam(['flameDragon', 'ironKnight', 'seaSerpent'])); assert.ok(isValidTeam(['flameDragon', 'ironKnight', 'seaSerpent'], 3));
  assert.ok(isValidTeam(['enforcer'], 2)); assert.ok(!isValidTeam(['enforcer'], 1));
  // an invalid team for the size falls back to the default team of that size
  const s = createState({ squad: 3, teams: { player: ORIG5() } });
  assert.equal(pieces(s, 'player').length, 3);
});
const ORIG5 = () => ['flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem'];

test('a field commander needs room: 3v3 fields him, 2v2 keeps him home', () => {
  const f3 = createState({ squad: 3, commanders: { player: 'orphan' }, field: { player: { advisor: 'kira' } } });
  assert.ok(f3.field && f3.field.player); assert.equal(pieces(f3, 'player').length, 2);
  const f2 = createState({ squad: 2, commanders: { player: 'orphan' }, field: { player: { advisor: 'kira' } } });
  assert.ok(!f2.field); assert.equal(pieces(f2, 'player').length, 2);
  assert.ok(!f2.winner);
});

test('AI finishes 1v1 and 8v8 games', () => {
  for (const n of [1, 8]) {
    const rng = mulberry32(77 + n);
    const s = createState({ map: n === 8 ? 'ashford' : 'classic', seed: 5, squad: n, teams: { player: randomTeam(n, rng), enemy: randomTeam(n, rng) }, commanders: { player: 'therma', enemy: 'cleo' } });
    let k = 0;
    while (!s.winner && k++ < 300) { let g = 0; const t = s.turn; while (!s.winner && s.turn === t && g++ < 80) { if (!applyAction(s, planAction(s, t, 'normal', rng), rng)) break; } if (!s.winner) endTurn(s); }
    assert.ok(s.winner, n + 'v' + n + ' ended');
  }
});

test('profile keeps a separate team per squad size', () => {
  const mem = {}; const st = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  const p = createProfile(st);
  assert.deepEqual(p.teamFor(TEAM_SIZE), p.team);
  assert.equal(p.teamFor(3).length, 3); assert.equal(p.teamFor(8).length, 8);
  assert.ok(p.setTeamFor(3, ['seaSerpent', 'forestGolem', 'ironKnight']));
  assert.ok(!p.setTeamFor(3, ['seaSerpent', 'forestGolem']));
  const q = createProfile(st);
  assert.deepEqual(q.teamFor(3), ['seaSerpent', 'forestGolem', 'ironKnight']);
  assert.equal(q.team.length, 5, 'main team untouched');
});
