// Therma on the field (v2.194): Glasses Off and her ULT Human Drug.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, cfgOf, abilityOf, abilityTargets, abilityBlocked, performAbility, performUlt, endTurn, canAttack, previewDamage, stunned, calmed, actionsLeft, ultDef, apMaxOf, cloneState, CONFIG, openTesterUnits } from '../src/rules.js';
import { GLASSES, hushOf, fireOf, stillOf } from '../src/glasses.js';
import { planAction } from '../src/ai.js';
import { fieldUlt } from '../src/fieldCommanders.js';
import { applyAction } from './helpers.mjs';

function setup() {
  const s = createState({ seed: 3, commanders: { player: 'therma', enemy: 'cleo' }, field: { player: { advisor: 'rescueKwame' } }, teams: { player: ['ironKnight', 'valkyrie', 'briarbow', 'tidewarden', 'wraith'] } });
  for (const row of s.board) row.fill('Plains');
  const t = s.units.find((u) => u.type === 'fieldTherma'), mine = s.units.filter((u) => u.team === 'player' && u !== t && !cfgOf(u).isSymbol), foes = s.units.filter((u) => u.team === 'enemy' && !cfgOf(u).isSymbol);
  t.x = 3; t.z = 4; mine.forEach((u, i) => { u.x = 1 + i; u.z = 5; }); foes.forEach((u, i) => { u.x = 1 + i; u.z = i < 3 ? 2 : 0; });
  return { s, t, mine, foes };
}
const near = (a, b) => assert.ok(Math.abs(a - b) <= 1.5, a + ' vs ' + b);

test('she is a slow, weak, far-reaching support (Justin)', () => {
  const c = CONFIG.monsters.fieldTherma, k = CONFIG.monsters.fieldKael;
  assert.equal(c.range, 3); assert.equal(c.ability.range, 3); assert.ok(c.atk < 18 && c.def < 14 && c.move === 2 && c.atk < k.atk && c.def < k.def);
});
test('two enemies calm down: half damage, a quarter the second time, no stun, gone after their turn', () => {
  const { s, t, mine, foes: [e, f, g] } = setup(), hit = (st, a) => previewDamage(st, st.units.find((u) => u.id === a.id), st.units.find((u) => u.id === mine[0].id)).normal, before = hit(s, e), ap = s.ap;
  const [ev] = performAbility(s, t, e.x, e.z); assert.equal(ev.pair.length, 2); assert.ok(ev.pair.includes(f.id)); assert.equal(hushOf(g), 0);
  near(hit(s, e), before * 0.5); assert.equal(s.ap, ap - 1);
  performAbility(s, t, e.x, e.z); near(hit(s, e), before * 0.25); assert.equal(s.ap, ap - 2);
  assert.equal(actionsLeft(s, t), 0); assert.equal(abilityBlocked(s, t), 'done');
  endTurn(s); assert.equal(hushOf(e), 2); assert.ok(!stunned(s, e) && !calmed(s, e)); e.x = mine[0].x; e.z = mine[0].z - 1; assert.ok(canAttack(s, e, mine[0]));
  endTurn(s); assert.equal(hushOf(e), 0); assert.equal(hit(s, e), before);
});
test('two of your own fire up until the turn ends', () => {
  const { s, t, mine: [a, b], foes: [e] } = setup(), hit = () => previewDamage(s, a, e).normal, before = hit();
  const [ev] = performAbility(s, t, a.x, a.z); assert.deepEqual(ev.pair, [a.id, b.id]); near(hit(), before * 1.3);
  performAbility(s, t, a.x, a.z); near(hit(), before * 1.6); assert.ok(!abilityTargets(s, t).length);
  endTurn(s); assert.equal(fireOf(a), 0);
});
test('Human Drug: free, stronger uses this turn, only from the field', () => {
  const { s, t, mine, foes } = setup(); assert.equal(ultDef(s, 'player').id, 'humanDrug'); assert.equal(ultDef(createState({ commanders: { player: 'therma', enemy: 'cleo' } }), 'player').id, 'glassesOff');
  s.ult.player.meter = 100; const ap = s.ap; assert.equal(performUlt(s, 'player').times, GLASSES.ult.times); assert.equal(abilityOf(t).cost, 0);
  performAbility(s, t, foes[0].x, foes[0].z); assert.equal(hushOf(foes[0]), 2); performAbility(s, t, mine[0].x, mine[0].z); assert.equal(fireOf(mine[0]), 2);
  assert.equal(s.ap, ap); assert.equal(actionsLeft(s, t), 2); assert.equal(t.drug, GLASSES.ult.times - 2);
  const c = cloneState(s); endTurn(c); assert.ok(c.units.every((u) => !u.drug)); assert.ok(fieldUlt('therma') && !fieldUlt('kael'));
});
test('the computer uses her for what she is there for', () => {
  const { s, foes } = setup(); s.ap = apMaxOf(s, 'player'); s.ult.player.meter = 100; assert.equal(planAction(s, 'player', 'normal', () => 0.5).type, 'ult');
  s.ult.player.meter = 0; const a = planAction(s, 'player', 'normal', () => 0.5); assert.ok(foes.length && a.type !== 'end');
});

// v2.205 Justin: "calm and empower herself, potentially as a solo fallback so her kit isn't dead if all teammates are KO'd"
test('alone she talks to herself: fire up or calm down, one action each, only when nobody else stands', () => {
  const { s, t, mine, foes: [e] } = setup(), self = () => abilityTargets(s, t).filter((p) => p.how);
  assert.equal(self().length, 0); mine.slice(1).forEach((u) => { u.alive = false; u.hp = 0; }); assert.equal(self().length, 0, 'one friend left: she talks to them');
  mine[0].alive = false; mine[0].hp = 0; assert.deepEqual(self().map((p) => p.how), ['fire', 'calm']); s.ap = 9; const rest = () => { t.acted = null; };
  const give = previewDamage(s, t, e).normal, take = previewDamage(s, e, t).normal;
  t.status = { mark: { by: 'enemy', turns: 2 } }; const hurt = previewDamage(s, e, t).normal; assert.ok(hurt > take);
  assert.equal(performAbility(s, t, t.x, t.z, 'fire')[0].self, 'fire'); near(previewDamage(s, t, e).normal, give * 1.3);
  assert.equal(actionsLeft(s, t), 1); performAbility(s, t, t.x, t.z, 'calm'); near(previewDamage(s, e, t).normal, take * 0.75); assert.ok(!t.status.mark, 'the Mark is off'); assert.equal(fireOf(t), 1, 'still fired up');
  assert.equal(actionsLeft(s, t), 0); rest(); performAbility(s, t, t.x, t.z, 'calm'); near(previewDamage(s, e, t).normal, take * 0.6); assert.ok(!self().some((p) => p.how === 'calm'));
  assert.equal(s.ap, 9 - 3 * GLASSES.cost);
  endTurn(s); assert.equal(stillOf(t), 2, 'through the enemy turn'); assert.equal(fireOf(t), 0); endTurn(s); assert.equal(stillOf(t), 0);
});
test('Therma, On Edge alone: talking to herself moves her meter too, and the computer uses it', () => {
  openTesterUnits(); const s = createState({ seed: 3, teams: { player: ['thermaMoods', 'ironKnight', 'valkyrie', 'briarbow'] } }); for (const row of s.board) row.fill('Plains');
  const t = s.units.find((u) => u.type === 'thermaMoods'), foes = s.units.filter((u) => u.team === 'enemy' && !cfgOf(u).isSymbol); s.units.filter((u) => u.team === 'player' && u !== t && !cfgOf(u).isSymbol).forEach((u) => { u.alive = false; u.hp = 0; });
  t.x = 3; t.z = 4; foes.forEach((u, i) => { u.x = 1 + i; u.z = 2; }); s.ap = 9; performAbility(s, t, 3, 4, 'fire'); assert.equal(t.mood, 1); performAbility(s, t, 3, 4, 'calm'); assert.equal(t.mood || 0, 0);
  let used = 0; for (let i = 0; i < 12; i++) { const c = cloneState(s); const me = c.units.find((u) => u.id === t.id); me.status = {}; me.acted = null; c.ap = 6; for (let k = 0; k < 8 && !c.winner; k++) { const a = planAction(c, 'player', 'normal', () => (i + 0.5) / 12); if (!a || a.type === 'end') break; if (a.how) used++; applyAction(c, a); } } assert.ok(used > 0, 'the computer talks to herself too');
});
