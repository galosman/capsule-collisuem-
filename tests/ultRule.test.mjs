// v2.211: only commanders and two-slot characters have an ULT, and somebody with several forms has one bar for all of them.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createState, unitById, CONFIG, ROSTER, squadCost, openTesterUnits, monsterUltOf, MONSTER_ULTS, ULT_RULE, mUltUnits, mUltReady, mUltPct, mUltLeft, performMonsterUlt, ultReady, ultPct, ORIGINAL_TEAM } from '../src/rules.js';
import { MOOD, FORMS } from '../src/thermaMoods.js';
openTesterUnits();

test('nobody who takes one slot has an ULT, and `slots` says what the squad slots say', () => {
  assert.equal(ULT_RULE.slots, 2);
  for (const t of ROSTER) if (squadCost(t) < 2) assert.equal(monsterUltOf(t), null, t);
  for (const [t, m] of Object.entries(MONSTER_ULTS)) { const owner = ROSTER.find((r) => r === t || Object.values(CONFIG.monsters[r].forms || {}).includes(t) || CONFIG.monsters[r].turnsInto === t); assert.ok(owner, t); assert.equal(m.slots || 1, squadCost(owner), t); }
});
test('the old four fight without an ULT, their commander keeps theirs', () => {
  const s = createState({ map: 'classic', seed: 3, commanders: { player: 'cleo', enemy: 'kael' }, teams: { player: ORIGINAL_TEAM, enemy: ORIGINAL_TEAM } });
  s.ult.player.meter = 999; assert.deepEqual(mUltUnits(s, 'player'), []); assert.ok(!mUltReady(s, 'player')); assert.ok(ultReady(s, 'player'));
  assert.equal(performMonsterUlt(s, unitById(s, 'player-flameDragon')), null);
});
test('Therma, On Edge: one bar for all her forms, back to 0 after any ULT, every form once', () => {
  const s = createState({ map: 'classic', seed: 3, commanders: { player: 'cleo', enemy: 'kael' }, teams: { player: ['thermaMoods', 'ironKnight', 'seaSerpent', 'shadowFiend'], enemy: ORIGINAL_TEAM } }), u = unitById(s, 'player-thermaMoods'), g = s.ult.player;
  const form = (t) => { u.base = t === 'thermaMoods' ? undefined : 'thermaMoods'; u.type = t; u.formLeft = 9; delete g.at; };
  g.meter = MOOD.bar; for (const t of ['thermaMoods', FORMS.hot, FORMS.cold]) { form(t); assert.equal(mUltPct(s, u), 100, 'a full bar is full in every form'); }
  form('thermaMoods'); assert.ok(performMonsterUlt(s, u));
  for (const t of [FORMS.hot, FORMS.cold]) { form(t); assert.equal(mUltPct(s, u), 0, t); assert.equal(performMonsterUlt(s, u), null); assert.equal(mUltLeft(s, u), 1); }
  assert.ok(ultPct(s, 'player') > 0, 'the commander has their own');
  g.meter += MOOD.bar; form(FORMS.cold); assert.ok(performMonsterUlt(s, u)); g.meter += MOOD.bar; form('thermaMoods'); assert.equal(performMonsterUlt(s, u), null, 'the steady one was used'); form(FORMS.hot); assert.equal(mUltPct(s, u), 100);
});
