// The Enforcer wired into the game rules: 2-tile body, 2 team slots, Lockdown Slam.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG, createState, isValidTeam, teamSlots, unitById, unitAt, movableTiles, performMove, attackTargets,
  performAttack, abilityTargets, performAbility, endTurn, tilesOf, chebyshev, mulberry32, reachable
} from '../src/rules.js';
import { createProfile } from '../src/profile.js';
import { playAiTurn, playGame, assertInvariants } from './helpers.mjs';

const TEAM = ['enforcer', 'flameDragon', 'ironKnight', 'seaSerpent'];
const flat = () => { const s = createState({ teams: { player: TEAM } }); s.board = s.board.map((r) => r.map(() => 'Plains')); return s; };
const E = (s) => unitById(s, 'player-enforcer');
const put = (s, id, x, z) => { const u = unitById(s, id); u.x = x; u.z = z; return u; };
// clear the board of everyone but the listed ids (moved far away and killed)
const only = (s, ids) => { for (const u of s.units) if (!ids.includes(u.id) && !u.type.includes('symbol')) { u.alive = false; u.hp = 0; } };
const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('team slots: Enforcer + 3 fills the 5 slots', () => {
  assert.equal(teamSlots(TEAM), 5);
  assert.equal(isValidTeam(TEAM), true);
  assert.equal(isValidTeam([...TEAM, 'shadowFiend']), false, '6 slots');
  assert.equal(isValidTeam(['enforcer', 'flameDragon', 'ironKnight']), false, '4 slots');
  assert.equal(isValidTeam(['flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem']), true);
});

test('spawn: Enforcer covers 2 front-row tiles, the rest fill other spawn tiles', () => {
  const s = createState({ teams: { player: TEAM } });
  const e = E(s);
  assert.deepEqual(tilesOf(e), [{ x: 1, z: 6 }, { x: 2, z: 6 }]);
  assert.equal(unitAt(s, 2, 6), e, 'second tile belongs to it');
  assert.equal(s.units.filter((u) => u.team === 'player').length, 5, 'symbol + 4 units');
  assertInvariants(s);
  const s2 = createState({ teams: { player: TEAM, enemy: TEAM } });
  assert.deepEqual(tilesOf(unitById(s2, 'enemy-enforcer')), [{ x: 5, z: 1 }, { x: 6, z: 1 }]);
  assertInvariants(s2);
});

test('profile saves an Enforcer team and repairs bad ones by slots', () => {
  const p = createProfile(memStore());
  assert.equal(p.setTeam(TEAM), true);
  assert.deepEqual(p.team, TEAM);
  assert.equal(p.setTeam([...TEAM, 'forestGolem']), false);
  const st = memStore();
  st.setItem('capsule.profile.v1', JSON.stringify({ team: ['enforcer', 'flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem'] }));
  assert.deepEqual(createProfile(st).team, TEAM, 'trimmed to 5 slots');
});

test('movement: whole body moves, max 2 steps, blocked by a unit under either half', () => {
  const s = flat(); only(s, ['player-enforcer', 'enemy-flameDragon']);
  const e = put(s, 'player-enforcer', 3, 4);
  const tiles = movableTiles(s, e);
  assert.ok(tiles.length > 0 && tiles.every((t) => Math.abs(t.x - 3) + Math.abs(t.z - 4) <= 2));
  assert.ok(!tiles.some((t) => t.x === 7), 'anchor never on the last column');
  put(s, 'enemy-flameDragon', 4, 3);
  assert.ok(!movableTiles(s, e).some((t) => t.x === 3 && t.z === 3), 'right half would land on the dragon');
  assert.ok(!movableTiles(s, e).some((t) => t.x === 4 && t.z === 3));
  const ev = performMove(s, e, 2, 4);
  assert.ok(ev); assert.equal(s.ap, 5);
  assert.deepEqual(tilesOf(e), [{ x: 2, z: 4 }, { x: 3, z: 4 }]);
});

test('movement: water under either half blocks, forest costs 2', () => {
  const s = flat(); only(s, ['player-enforcer']);
  const e = put(s, 'player-enforcer', 3, 4);
  s.board[3][4] = 'Water'; s.board[5][3] = 'Forest';
  const m = movableTiles(s, e);
  assert.ok(!m.some((t) => t.z === 3 && (t.x === 3 || t.x === 4)), 'water above the right half');
  const down = reachable(s, e).dist.get('3,5');
  assert.equal(down, 2, 'left half steps into forest');
});

test('shared hitbox: it hits from either tile and is hit on either tile', () => {
  const s = flat(); only(s, ['player-enforcer', 'enemy-shadowFiend']);
  const e = put(s, 'player-enforcer', 3, 4);
  const f = put(s, 'enemy-shadowFiend', 5, 5);           // diagonal to the right half
  assert.equal(chebyshev(e, f), 1);
  assert.deepEqual(attackTargets(s, e).map((u) => u.id), ['enemy-shadowFiend']);
  const ev = performAttack(s, e, f, () => 0.99);
  assert.ok(ev);
  // the enemy can attack it via the right half (v2.10: only the Iron Knight counterattacks)
  s.turn = 'enemy'; s.ap = 6;
  assert.ok(attackTargets(s, f).includes(e));
  const back = performAttack(s, f, e, () => 0.99);
  assert.equal(back.filter((e) => e.counter).length, 0, 'Enforcer does not counterattack');
});

test('lava under either half burns it once per turn', () => {
  const s = flat(); only(s, ['player-enforcer']);
  const e = put(s, 'player-enforcer', 3, 4); s.board[4][4] = 'Lava';
  endTurn(s); const ev = endTurn(s);
  assert.equal(ev.filter((x) => x.type === 'lava' && x.unitId === e.id).length, 1);
  assert.equal(e.hp, e.maxHp - CONFIG.lavaDamage);
});

test('Lockdown Slam: hits both tiles in front, knocks back, +2 on crash', () => {
  const s = flat(); only(s, ['player-enforcer', 'enemy-flameDragon', 'enemy-ironKnight']);
  const e = put(s, 'player-enforcer', 3, 4);
  const d = put(s, 'enemy-flameDragon', 3, 3), k = put(s, 'enemy-ironKnight', 4, 3);
  put(s, 'enemy-symbol', 4, 2);                          // the knight will crash into its own Symbol
  const targets = abilityTargets(s, e);
  assert.ok(targets.some((t) => t.dirName === 'up'));
  assert.ok(!targets.some((t) => t.dirName === 'down'), 'no enemy below: not offered');
  const dHp = d.hp, kHp = k.hp;
  const ev = performAbility(s, e, 3, 3)[0];
  assert.equal(ev.id, 'slam'); assert.equal(s.ap, 2);
  assert.deepEqual([d.x, d.z], [3, 2], 'dragon knocked back');
  assert.deepEqual([k.x, k.z], [4, 3], 'knight blocked by the Symbol');
  const hk = ev.hits.find((h) => h.unitId === k.id), hd = ev.hits.find((h) => h.unitId === d.id);
  assert.equal(hk.crashed, true); assert.equal(hk.crash, 2);
  assert.equal(hd.crashed, false);
  assert.equal(kHp - k.hp, hk.damage);
  assert.equal(dHp - d.hp, hd.damage);
  assert.equal(ev.pushes.length, 1);
  assert.equal(performAbility(s, e, 3, 3), null, 'once per turn');
  assertInvariants(s);
});

test('AI games with an Enforcer team finish with no rule breaks', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const rng = mulberry32(seed);
    const s = createState({ map: seed % 2 ? 'classic' : 'random', seed, teams: { player: TEAM, enemy: seed > 3 ? TEAM : null } });
    playGame(s, { player: (st) => playAiTurn(st, 'player', 'normal', rng), enemy: (st) => playAiTurn(st, 'enemy', 'normal', rng) });
    assert.ok(s.winner, 'game ' + seed + ' ended');
  }
});
