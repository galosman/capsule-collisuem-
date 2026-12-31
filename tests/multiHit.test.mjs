// Double and triple hits (v2.205): one basic attack, several smaller hits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, performAttack, previewDamage, attackTargets, actionsLeft, cloneState, CONFIG, guardFactor, cfgOf, performTurn } from '../src/rules.js';
import { HITS, HIT_WORD, STREAK, shareOf, critKill } from '../src/multiHit.js';
import { forecastAttack } from '../src/forecast.js';
import { STEPS, IN, OUT, punchAt, stepOf } from '../src/critShow.js';

const no = () => 0.99, sum = (l) => l.reduce((a, b) => a + b, 0), blows = (evs) => evs.filter((e) => e.of).map((e) => e.damage);
function duel(a, d, o = {}) {
  const pets = a === 'sphinxBullBig';   // two slots, and they start as pets
  const s = createState({ seed: 2, teams: { player: a === 'rio' ? ['rio', 'ironKnight', 'seaSerpent', 'forestGolem'] : pets ? ['sphinxBull', 'ironKnight', 'seaSerpent', 'forestGolem'] : [a, 'ironKnight', 'seaSerpent', 'forestGolem', 'valkyrie'], enemy: [d, 'ironKnight', 'seaSerpent', 'flameDragon', 'briarbow'].filter((t, i) => !i || t !== d).concat('wraith').slice(0, 5) }, ...o });
  for (const row of s.board) row.fill('Plains');
  if (pets) performTurn(s, s.units.find((u) => u.type === 'sphinxBull' && u.team === 'player'));
  const at = s.units.find((u) => u.team === 'player' && u.type === a), df = s.units.find((u) => u.team === 'enemy' && u.type === d);
  s.units.filter((u) => !cfgOf(u).isSymbol).forEach((u, i) => { u.x = i % 8; u.z = u.team === 'player' ? 7 : 0; }); at.x = 3; at.z = 4; df.x = 3; df.z = 3; df.hp = df.maxHp = 400; s.ap = 9;
  return { s, at, df };
}
test('hits share one attack: same total, one action, 2 AP', () => {
  for (const [type, n] of Object.entries(HITS)) {
    const { s, at, df } = duel(type, 'forestGolem'), p = previewDamage(s, at, df), one = CONFIG.monsters[type]; assert.equal(p.hits, n);
    const l = blows(performAttack(s, at, df, no)); assert.equal(l.length, n); assert.equal(sum(l), p.normal); assert.ok(Math.max(...l) - Math.min(...l) <= 1);
    assert.equal(s.ap, 7); assert.equal(actionsLeft(s, at), 1); assert.equal(400 - df.hp, p.normal); assert.ok(one.trait.includes('Hit: a normal attack strikes'));
  }
  assert.deepEqual([0, 1, 2].map((i) => shareOf(7, 3, i)), [2, 2, 3]); assert.ok(HIT_WORD[2] && HIT_WORD[3]);
});
test('a flat bonus and the ULT meter count once, not per hit', () => {
  const { s, at, df } = duel('bountyHunter', 'seaSerpent', { commanders: { player: 'cleo', enemy: 'kael' } }), base = previewDamage(s, at, df).normal, gold = previewDamage(s, at, df, { aim: 'gold' }).normal; assert.equal(gold - base, 3);
  const c = cloneState(s), m0 = c.ult.player.meter, evs = performAttack(c, c.units.find((u) => u.id === at.id), c.units.find((u) => u.id === df.id), no), dealt = sum(blows(evs)); assert.ok(Math.abs(c.ult.player.meter - m0 - dealt * 0.3) < 0.01);
});
test('every hit rolls its own crit', () => {
  const { s, at, df } = duel('kaelYoung', 'seaSerpent'), p = previewDamage(s, at, df); let i = 0; const evs = performAttack(s, at, df, () => (i++ === 1 ? 0 : 0.99)); assert.deepEqual(evs.filter((e) => e.of).map((e) => e.crit), [false, true, false]);
  const t = evs.filter((e) => e.of).pop(); assert.ok(t.last && t.total > p.normal && t.total < p.crit);
  assert.deepEqual(critKill({ normal: 30, crit: 45, hits: 1, critChance: 0.2 }, 40), { chance: 0.2, crits: 1 });
  const k = critKill({ normal: 30, crit: 45, hits: 3, critChance: 0.2 }, 40); assert.equal(k.crits, 2); assert.ok(Math.abs(k.chance - (3 * 0.04 * 0.8 + 0.008)) < 1e-9); assert.equal(critKill({ normal: 30, crit: 45, hits: 2, critChance: 0.2 }, 46).chance, 0);
});
test('Aegis and Spotted only meet the first hit, and the preview knows it', () => {
  for (const [k, v] of [['aegis', true], ['spot', { by: 'player', turns: 2 }]]) {
    const { s, at, df } = duel('shadowFiend', 'seaSerpent'), full = previewDamage(s, at, df).normal; df.status = { [k]: v }; const p = previewDamage(s, at, df).normal, f = forecastAttack(s, at, df).list.find((c) => c.id === df.id), l = blows(performAttack(s, at, df, no));
    assert.equal(sum(l), p); assert.equal(f.from - f.to, p); assert.ok(!df.status[k]); assert.ok(Math.abs(p - full * (k === 'aegis' ? 0.75 : 1.5)) <= 1.5, k + ' ' + p + ' of ' + full);
  }
});
test('a perfect parry stops the first hit, one Counter-Strike', () => {
  const { s, at, df } = duel('kaelYoung', 'tidewarden'), full = previewDamage(s, at, df).normal, evs = performAttack(s, at, df, no, { parry: 'perfect' }), l = blows(evs);
  assert.ok(l[0] < l[1] && l[1] >= Math.floor(full / 3)); assert.deepEqual(evs.filter((e) => e.of).map((e) => e.guard), ['parry', 'missed', 'missed']); assert.equal(evs.filter((e) => e.strike).length, 1); assert.equal(df.parryUsed, 1); assert.ok(guardFactor('tidewarden', 'perfect') < 1);
});
test('Orphan Man catches two hits, the third gets through', () => {
  const { s, at, df } = duel('kaelYoung', 'seaSerpent', { commanders: { player: 'cleo', enemy: 'orphan' } }), man = s.units.find((u) => u.team === 'enemy' && cfgOf(u).isSymbol); man.home = { x: 4, z: 2 }; man.x = 4; man.z = 2;
  const evs = performAttack(s, at, df, no).filter((e) => e.of); assert.deepEqual(evs.map((e) => !!e.icpt), [true, true, false]); assert.ok(evs[2].damage > 0);
});
test('it stops when they fall, and the Knight counters once', () => {
  const { s, at, df } = duel('kaelYoung', 'seaSerpent'); df.hp = 1; assert.equal(performAttack(s, at, df, no).filter((e) => e.of).length, 1);
  const k = duel('kaelYoung', 'ironKnight'); assert.equal(performAttack(k.s, k.at, k.df, no).filter((e) => e.counter).length, 1); assert.ok(attackTargets(k.s, k.at).length);
});

test('crit streaks: ULT charge per crit, two crits throw them one tile back', () => {
  const run = (crits, o = {}, type = 'kaelYoung', foe = 'seaSerpent') => { const { s, at, df } = duel(type, foe, { commanders: { player: 'cleo', enemy: 'kael' } }); if (o.wall) s.board[2][3] = o.wall; if (o.edge) { at.z = 1; df.z = 0; } if (o.hp) df.hp = o.hp; const m = s.ult.player.meter; let i = 0; const evs = performAttack(s, at, df, () => (crits.includes(i++) ? 0 : 0.99)), hits = evs.filter((e) => e.of); return { s, at, df, hits, evs, extra: s.ult.player.meter - m - sum(blows(evs)) * 0.3 }; };
  const one = run([1]); assert.ok(Math.abs(one.extra - STREAK.pip) < 0.01); assert.ok(!one.hits.some((e) => e.push)); assert.equal(one.df.z, 3); assert.equal(one.hits[1].streak, 1);
  const two = run([0, 2]); assert.ok(Math.abs(two.extra - 2 * STREAK.pip) < 0.01); assert.deepEqual(two.hits[2].push, { unitId: two.df.id, from: { x: 3, z: 3 }, to: { x: 3, z: 2 } }); assert.equal(two.df.z, 2); assert.equal(two.hits[2].streak, 2);
  assert.deepEqual(two.hits[2].combo.map((c) => c.pip || 0), [3, 0, 3]);
  for (const o of [{ wall: 'Pillar' }, { wall: 'Void' }, { edge: true }]) { const r = run([0, 1, 2], o); assert.ok(!r.hits[2].push && r.df.alive, JSON.stringify(o)); }
  assert.equal(run([0, 1], {}, 'kaelYoung', 'ironKnight').evs.filter((e) => e.counter).length, 0);   // thrown out of the Knight's reach: no counter
  const { s, at } = duel('kaelYoung', 'seaSerpent'), base = s.units.find((u) => u.team === 'enemy' && cfgOf(u).isSymbol); s.units.find((u) => u.x === 3 && u.z === 3).x = 6; base.x = 3; base.z = 3; assert.ok(!performAttack(s, at, base, () => 0).some((e) => e.push)); assert.equal(base.z, 3);
});
test('the camera punch-in: in at once, held for the freeze, back to nothing', () => {
  for (const s of STEPS) { assert.equal(punchAt(0, s.stop), 0); assert.equal(punchAt(IN, s.stop), 1); assert.equal(punchAt(IN + s.stop, s.stop), 1); assert.equal(punchAt(IN + s.stop + OUT, s.stop), 0); }
  assert.equal(stepOf({ crit: false }), null); assert.equal(stepOf({ crit: true }), STEPS[0]); assert.equal(stepOf({ crit: true, streak: 3 }), STEPS[2]);
});
