// Big turns (on trial in Make Your Quota): twice the AP, two attacks per piece and turn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { performMove, movableTiles, doneFor, unitById, bigTurnsFor, apMaxOf,
  createState, endTurn, cloneState, attackTargets, performAttack, performAbility, abilityTargets, abilityBlocked, swingsLeft, SQUAD_AP, BIG_TURNS, mulberry32 } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { applyAction } from './helpers.mjs';

const six = ['flameDragon', 'ironKnight', 'seaSerpent', 'pyroclast', 'windless', 'valkyrie'].map((t) => (t === 'windless' ? 'briarbow' : t));
const make = (big = true) => createState({ map: 'court14', squad: 6, win: 'quota', bigTurns: big, teams: { player: six, enemy: six }, commanders: { player: 'cleo', enemy: 'kael' } });
const by = (s, id) => s.units.find((u) => u.id === id);
function duel(s, type, foe = 'enemy-seaSerpent') { const a = by(s, 'player-' + type), d = by(s, foe); a.x = 6; a.z = 6; d.x = 7; d.z = 6; d.hp = d.maxHp = 999; a.hp = a.maxHp = 999; return [a, d]; }
const none = () => 0.99;

test('twice the AP for both, every turn', () => {
  const s = make(); assert.equal(s.ap, SQUAD_AP[6] * BIG_TURNS.ap); endTurn(s); assert.equal(s.ap, SQUAD_AP[6] * BIG_TURNS.ap);
});
test('two attacks each, then the piece can still walk; the next turn starts fresh', () => {
  const s = make(), [a, d] = duel(s, 'flameDragon');
  assert.ok(performAttack(s, a, d, none)); assert.equal(swingsLeft(s, a), 1);
  const copy = cloneState(s); assert.equal(swingsLeft(copy, by(copy, a.id)), 1, 'undo keeps the count');
  assert.ok(performAttack(s, a, d, none)); assert.equal(swingsLeft(s, a), 0);
  assert.deepEqual(attackTargets(s, a), []); assert.equal(performAttack(s, a, d, none), null);
  assert.equal(swingsLeft(s, by(s, 'player-valkyrie')), 2);
  endTurn(s); endTurn(s); assert.equal(swingsLeft(s, a), 2);
});
test('an ability that hits counts as an attack, a supporting one does not; the Knight keeps his single attack', () => {
  const s = make(), [a, d] = duel(s, 'pyroclast'), t = abilityTargets(s, a).find((p) => p.unitId === d.id);
  assert.ok(performAbility(s, a, t.x, t.z)); assert.equal(swingsLeft(s, a), 1);
  const q = make(), [p, e] = duel(q, 'pyroclast'); performAttack(q, p, e, none); performAttack(q, p, e, none);
  assert.equal(abilityBlocked(q, p), 'swings');
  const v = make(), [val, foe] = duel(v, 'valkyrie'); performAttack(v, val, foe, none); performAttack(v, val, foe, none);
  assert.equal(abilityBlocked(v, val), null, 'Aegis still works');
  const k = make(), [kn, f] = duel(k, 'ironKnight'); performAttack(k, kn, f, none); assert.equal(swingsLeft(k, kn), 0);
});
test('without the option nothing is limited or stored', () => {
  const s = make(false), [a, d] = duel(s, 'flameDragon'); assert.equal(s.ap, SQUAD_AP[6]);
  for (let i = 0; i < 3; i++) assert.ok(performAttack(s, a, d, none)); assert.equal(a.swung, undefined); assert.equal('swings' in s, false);
});
test('the computer plays by it', () => {
  const s = make(), rng = mulberry32(5), n = {};
  for (let t = 0; t < 12 && !s.winner; t++) { const at = s.turn + t; for (let g = 0; g < 90 && !s.winner; g++) { const a = planAction(s, s.turn, 'normal', rng); if (a.type === 'attack') n[at + a.attackerId] = (n[at + a.attackerId] || 0) + 1; if (!applyAction(s, a, rng)) break; } if (!s.winner) endTurn(s); }
  assert.ok(Object.values(n).length && Object.values(n).every((c) => c <= 2));
});

/* v2.117 `done`: the second hit ends that character's turn */
const stuck = () => createState({ squad: 5, map: 'classic', bigTurns: { ap: 1.5, done: true }, teams: { player: ['flameDragon', 'ironKnight', 'forestGolem', 'pyroclast', 'talia'], enemy: ['seaSerpent', 'flameDragon', 'ironKnight', 'pyroclast', 'wraith'] }, commanders: { player: 'cleo', enemy: 'kael' } });
const beside = (s, type) => { const a = by(s, 'player-' + type), d = by(s, 'enemy-seaSerpent'); a.x = 3; a.z = 4; d.x = 4; d.z = 4; d.hp = d.maxHp = 999; return [a, d]; };
test('stuck after the second hit: no walking, no skill; others go on, next turn it is free again', () => {
  const s = stuck(), [a, d] = beside(s, 'forestGolem'); assert.equal(s.ap, 9); d.x = 5;   // hop units reach 1 tile
  d.x = 4; by(s, 'player-talia').x = 2; by(s, 'player-talia').z = 4; by(s, 'player-talia').hp = 10;
  performAttack(s, a, d, none); assert.ok(!doneFor(s, a) && !abilityBlocked(s, a), 'one hit: everything still open');
  performAttack(s, a, d, none);
  assert.ok(doneFor(s, a)); assert.deepEqual(movableTiles(s, a), []); assert.equal(abilityBlocked(s, a), 'done');
  assert.ok(movableTiles(s, by(s, 'player-pyroclast')).length); endTurn(s); endTurn(s); assert.ok(!doneFor(s, a) && movableTiles(s, a).length);
});
test('the Knight has one attack and may still use his skill; what a skill hands out for free still works', () => {
  const s = stuck(), [k, d] = beside(s, 'ironKnight'); performAttack(s, k, d, none); assert.ok(!doneFor(s, k)); assert.equal(abilityBlocked(s, k), null);
  const q = stuck(), [t, e] = beside(q, 'talia'); performAttack(q, t, e, none); const at = abilityTargets(q, t).find((p) => p.unitId === e.id);
  assert.ok(performAbility(q, t, at.x, at.z)); assert.ok(doneFor(q, t)); const m = movableTiles(q, t)[0]; assert.ok(m, 'Hit & Run walks away'); assert.ok(performMove(q, t, m.x, m.z)); assert.deepEqual(movableTiles(q, t), []);
});
test('stuck after the second hit: whole fights stay legal, and the computer uses its skill before the last hit', () => {
  for (let i = 0; i < 6; i++) { const s = createState({ map: 'classic', seed: i, bigTurns: { done: true }, commanders: { player: 'therma', enemy: 'phattra' } }), rng = mulberry32(i); let n = 0;
    while (!s.winner && n++ < 100) { const t = s.turn; for (let g = 0; g < 90 && !s.winner && s.turn === t; g++) { const a = planAction(s, t, 'normal', rng); const u = unitById(s, a.unitId || a.attackerId); if (u) assert.ok(!doneFor(s, u) || u.free); if (!applyAction(s, a, rng)) break; } if (!s.winner) endTurn(s); }
    assert.ok(s.winner); }
});
test('the version on trial: 2x up to 6v6, 1.5x from 7v7, and round 1 with the normal AP for both', () => {
  for (const [n, ap] of [[3, 8], [5, 12], [6, 14], [7, 12], [8, 14]]) {
    const s = createState({ squad: n, map: 'khemet', bigTurns: bigTurnsFor(n) }); assert.equal(s.ap, SQUAD_AP[n]); assert.equal(apMaxOf(s, 'enemy'), SQUAD_AP[n]);
    endTurn(s); assert.equal(s.ap, SQUAD_AP[n], 'the other side too'); endTurn(s); assert.equal(s.ap, ap); endTurn(s); assert.equal(s.ap, ap);
  }
});
