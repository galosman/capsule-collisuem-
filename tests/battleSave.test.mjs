import test from 'node:test'; import assert from 'node:assert/strict';
import { createBattleSave, dropCost, BATTLE_KEY } from '../src/battleSave.js';
import { createState, endTurn, randomTeam, unitById } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { applyAction } from './helpers.mjs';
const mem = () => { const m = {}; return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const fight = (o = {}) => ({ state: createState({ map: 'classic', seed: 4, commanders: { player: 'cleo', enemy: 'kael' } }), match: { mode: 'skirmish' }, log: [], ...o });

test('a fight comes back exactly, only in the same version, and goes when cleared', () => {
  const st = mem(), a = createBattleSave(st, '1.0.0'), f = fight({ runPaid: false });
  assert.ok(a.save(f)); assert.deepEqual(createBattleSave(st, '1.0.0').load().fight.state, JSON.parse(JSON.stringify(f.state)));
  assert.deepEqual(createBattleSave(st, '1.0.1').load(), { old: true });
  a.clear(); assert.deepEqual(a.load(), {}); assert.ok(a.save(f)); assert.ok(a.load().fight, 'the same fight can be kept again after a clear');
});
test('broken or missing storage never throws', () => {
  const st = mem(); st.m[BATTLE_KEY] = '{"v":"1","state":'; assert.deepEqual(createBattleSave(st, '1').load(), {});
  st.m[BATTLE_KEY] = '{"v":"1","state":{}}'; assert.deepEqual(createBattleSave(st, '1').load(), {});
  assert.deepEqual(createBattleSave(null, '1').load(), {}); assert.equal(createBattleSave(null, '1').save(fight()), false);
  assert.equal(createBattleSave({ getItem() { throw new Error('x'); }, setItem() { throw new Error('full'); } }, '1').save(fight()), false);
});
test('giving a fight up costs what quitting costs', () => {
  const M = ['quick', 'skirmish', 'ladder', 'ranked'];
  assert.deepEqual(dropCost(fight({ match: { mode: 'ranked' } }), M), { rank: true, streak: true });
  assert.deepEqual(dropCost(fight({ match: { mode: 'wild' } }), M), { rank: false, streak: false });
  const won = fight(); won.state.winner = 'player'; assert.deepEqual(dropCost(won, M), { rank: false, streak: false });
});
test('a restored fight plays on the same way', () => {
  for (const [n, win, arena] of [[5, undefined, 'khemet'], [6, 'quota', 'court14'], [3, 'quick', 'quickAzurea']]) {
    const r = seeded(9 + n); let s = createState({ seed: 3, squad: n, arena, map: arena, win, teams: { player: randomTeam(n, r), enemy: randomTeam(n, r) }, commanders: { player: 'kael', enemy: 'therma' } });
    for (let i = 0; i < 60 && !s.winner; i++) {
      const st = mem(); createBattleSave(st, 'x').save({ state: s, match: { mode: 'skirmish' } }); const b = createBattleSave(st, 'x').load().fight.state;
      const A = planAction(s, s.turn, 'normal', seeded(i + 1)), B = planAction(b, b.turn, 'normal', seeded(i + 1)); assert.deepEqual(A, B);
      if (A.type === 'end' || !applyAction(b, A, seeded(i + 1))) endTurn(b); s = b;   // always goes on with the copy
    }
    assert.ok(unitById(s, s.units[0].id));
  }
});
