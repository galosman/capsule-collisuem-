// v2.49 Stealth: assassins/scouts that go 2 own turns without attacking or being hit hide and heal.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, createState, unitById, endTurn, performAttack, attackTargets, fogged, hiddenNow, STEALTH, stealthy } from '../src/rules.js';

const ORIG = ['flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem'];
function arena(placed) {
  const s = createState({ teams: { player: ['shadowFiend', 'wraith', 'talia', 'compassScout', 'flameDragon'], enemy: ORIG } });
  s.board = s.board.map((r) => r.map(() => 'Plains'));
  for (const u of s.units) {
    const p = placed[u.id];
    if (p) { u.x = p[0]; u.z = p[1]; } else if (!CONFIG.monsters[u.type].isSymbol) { u.alive = false; u.hp = 0; } else { u.x = u.team === 'player' ? 0 : 7; u.z = u.team === 'player' ? 7 : 0; }
  }
  return s;
}
const U = unitById;
const round = (s) => { endTurn(s); return endTurn(s); };   // player -> enemy -> player; returns the player's turn-start events

test('stealth units: Fiend, Wraith, Talia, Compass Scout only', () => {
  assert.deepEqual(STEALTH.units, ['shadowFiend', 'wraith', 'talia', 'compassScout', 'londonBeak']);
  const s = arena({});
  assert.ok(stealthy(U(s, 'player-wraith')));
  assert.ok(!stealthy(U(s, 'player-flameDragon')));
  assert.ok(!stealthy(U(s, 'player-symbol')));
});

test('2 quiet turns -> hidden + heal; enemies within 2 tiles see it; healing goes on until hit', () => {
  const s = arena({ 'player-wraith': [1, 6], 'enemy-ironKnight': [6, 1], 'enemy-flameDragon': [6, 2] });
  const w = U(s, 'player-wraith'); w.hp = 40;
  round(s);
  assert.ok(!w.stealth, 'one quiet turn is not enough');
  const ev = round(s).find((e) => e.type === 'stealth');
  assert.ok(w.stealth && ev && ev.hid.includes(w.id));
  assert.equal(w.hp, 40 + STEALTH.heal);
  assert.ok(hiddenNow(s, w) && fogged(s, w), 'no enemy near: invisible');
  const k = U(s, 'enemy-ironKnight'); k.x = 3; k.z = 6;   // 2 tiles away: revealed
  assert.ok(!hiddenNow(s, w) && w.stealth, 'seen again but still in stealth');
  round(s);
  assert.equal(w.hp, 40 + 2 * STEALTH.heal, 'healing continues while revealed');
  // the enemy hits it: stealth ends and the 2-turn timer restarts
  endTurn(s); k.x = 2; k.z = 6; k.attackedAt = null;
  assert.ok(performAttack(s, k, w, () => 0.99));
  assert.ok(!w.stealth);
  const hp = w.hp; endTurn(s);
  assert.equal(w.hp, hp, 'no heal after the hit');
  round(s); assert.ok(!w.stealth);
});

test('a hidden unit cannot be targeted; attacking ends its stealth', () => {
  const s = arena({ 'player-shadowFiend': [3, 3], 'enemy-seaSerpent': [3, 0] });
  const f = U(s, 'player-shadowFiend'), sp = U(s, 'enemy-seaSerpent');
  f.stealth = true;
  assert.ok(hiddenNow(s, f));
  sp.z = 2;   // adjacent now: revealed
  assert.ok(!hiddenNow(s, f));
  sp.z = 4;   // f attacks it
  assert.ok(performAttack(s, f, sp, () => 0.99));
  assert.ok(!f.stealth && f.quiet === 0);
});

test('hidden units are skipped by enemy attack targets', () => {
  const s = arena({ 'player-talia': [3, 3], 'enemy-seaSerpent': [3, 6] });
  const t = U(s, 'player-talia'), sp = U(s, 'enemy-seaSerpent');
  t.stealth = true;
  assert.ok(fogged(s, t));
  sp.z = 4;
  assert.ok(!fogged(s, t));
  assert.ok(attackTargets(s, sp).includes(t));
});
