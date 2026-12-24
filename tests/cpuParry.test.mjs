import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, performAttack, parryChance, parriesLeft, CPU_PARRY, cfgOf } from '../src/rules.js';

// The player's Iron Knight next to an enemy Tidewarden.
function duel(cpu) {
  const s = createState({ map: 'classic', cpu, teams: { player: null, enemy: ['tidewarden', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem'] } });
  const a = s.units.find((u) => u.team === 'player' && u.type === 'ironKnight'), d = s.units.find((u) => u.team === 'enemy' && u.type === 'tidewarden');
  for (const u of s.units) if (u !== a && u !== d && u.type !== 'symbol') { u.alive = false; u.hp = 0; }
  Object.assign(a, { x: 3, z: 3 }); Object.assign(d, { x: 3, z: 4 }); return { s, a, d };
}
test('the chance is DEF against ATK, scaled by the difficulty, and never certain', () => {
  const at = (l) => { const { s, a, d } = duel({ enemy: l }); return parryChance(s, a, d); }, { a, d } = duel();
  const base = cfgOf(d).def / (cfgOf(d).def + cfgOf(a).atk);
  assert.equal(at('normal'), base); assert.ok(at('easy') < at('normal') && at('normal') < at('hard') && at('hard') <= CPU_PARRY.max && at('hard') < 1);
});
test('a lucky roll is a full parry with its Counter-Strike, an unlucky one is not, both use up a parry', () => {
  const hit = (r) => { const { s, a, d } = duel({ enemy: 'normal' }), n = parriesLeft(d), hp = a.hp, ev = performAttack(s, a, d, () => r); return { ev, spent: n - parriesLeft(d), hurt: hp - a.hp }; };
  const no = hit(0.99), yes = hit(0.3);
  assert.equal(yes.ev[0].guard, 'parry'); assert.ok(yes.ev.some((e) => e.strike)); assert.equal(yes.spent, 1); assert.equal(yes.hurt, 2);
  assert.notEqual(no.ev[0].guard, 'parry'); assert.ok(!no.ev.some((e) => e.strike)); assert.equal(no.spent, 1); assert.ok(yes.ev[0].damage < no.ev[0].damage);
});
test('out of parries or frozen = no chance, and a side that is not the computer never rolls', () => {
  const { s, a, d } = duel({ enemy: 'hard' }); d.parryUsed = 2; assert.equal(parryChance(s, a, d), 0); d.parryUsed = 0; d.frozen = { by: 'player' }; assert.equal(parryChance(s, a, d), 0);
  const t = duel(); assert.equal(parryChance(t.s, t.a, t.d), 0); assert.notEqual(performAttack(t.s, t.a, t.d, () => 0.3)[0].guard, 'parry');
});
