// Big turns (on trial in Make Your Quota): twice the AP, two attacks per piece and turn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, endTurn, cloneState, attackTargets, performAttack, performAbility, abilityTargets, abilityBlocked, swingsLeft, SQUAD_AP, BIG_TURNS, mulberry32 } from '../src/rules.js';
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
