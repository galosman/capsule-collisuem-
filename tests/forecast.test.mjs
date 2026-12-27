import test from 'node:test'; import assert from 'node:assert/strict';
import { forecastAttack, forecastAbility } from '../src/forecast.js';
import { createState, cloneState, performAttack, performAbility, abilityTargets, attackTargets, livingUnits, unitById, endTurn, randomTeam, abilityBlocked, abilityOf } from '../src/rules.js';
import { planAction } from '../src/ai.js'; import { applyAction } from './helpers.mjs';
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

test('the forecast equals what happens (no crit), leaves the state alone and covers every attack and skill in real fights', () => {
  let hits = 0, skills = 0;
  for (let g = 0; g < 14; g++) {
    const r = seeded(50 + g), s = createState({ seed: g + 1, squad: 6, arena: 'khemet', map: 'khemet', teams: { player: randomTeam(6, r), enemy: randomTeam(6, r) }, commanders: { player: 'orphan', enemy: 'kael' } });
    for (let i = 0; i < 90 && !s.winner; i++) {
      const before = JSON.stringify(s);
      for (const u of livingUnits(s, s.turn)) {
        for (const t of attackTargets(s, u)) {
          const f = forecastAttack(s, u, t), c = cloneState(s); if (!performAttack(c, unitById(c, u.id), unitById(c, t.id), () => 0.999)) { assert.equal(f, null); continue; }
          assert.equal(f.ap, c.ap); for (const w of c.units) { const q = f.list.find((e) => e.id === w.id), old = unitById(s, w.id); assert.equal(q ? q.to : old.hp, w.alive ? w.hp : old.alive ? 0 : old.hp); } hits++;
        }
        if (abilityOf(u) && !abilityBlocked(s, u)) for (const t of abilityTargets(s, u).slice(0, 3)) { const f = forecastAbility(s, u, t.x, t.z); assert.ok(f && f.ap <= s.ap); skills++; }
      }
      assert.equal(JSON.stringify(s), before);
      const a = planAction(s, s.turn, 'normal', r); if (a.type === 'end' || !applyAction(s, a, r)) endTurn(s);
    }
  }
  assert.ok(hits > 100 && skills > 100, hits + ' ' + skills);
});
test('a KO is only sure when a missed shot would still do it', () => {
  const s = createState({ seed: 2, map: 'classic', teams: { player: ['briarbow', 'ironKnight', 'seaSerpent', 'forestGolem', 'shadowFiend'] } });
  const a = s.units.find((u) => u.type === 'briarbow'), d = s.units.find((u) => u.team === 'enemy' && u.type === 'flameDragon'); a.x = 3; a.z = 3; d.x = 4; d.z = 3; for (const u of s.units) if (u !== a && u !== d && Math.abs(u.x - 3) < 2 && Math.abs(u.z - 3) < 2) u.alive = false;
  const n = forecastAttack(s, a, d).list.find((c) => c.id === d.id), dmg = n.from - n.to; d.hp = dmg; let q = forecastAttack(s, a, d).list.find((c) => c.id === d.id); assert.deepEqual([q.ko, q.sure], [true, false]);
  d.hp = 1; q = forecastAttack(s, a, d).list.find((c) => c.id === d.id); assert.deepEqual([q.ko, q.sure], [true, true]);
});
test('v2.158 canStillAct: per piece, and hasUsefulAction is still "anybody"', async () => {
  const { canStillAct, hasUsefulAction } = await import('../src/rules.js');
  const s = createState({ seed: 5, map: 'classic' }), mine = livingUnits(s, 'player').filter((u) => u.type !== 'symbol'); assert.ok(mine.some((u) => canStillAct(s, u)) && hasUsefulAction(s));
  const before = JSON.stringify(s); mine.forEach((u) => canStillAct(s, u)); assert.equal(JSON.stringify(s), before);
  s.ap = 0; assert.ok(!mine.some((u) => canStillAct(s, u)) && !hasUsefulAction(s));
});

test('a slam says where people land, and who crashes instead', () => {
  const s = createState({ teams: { player: ['enforcer', 'ironKnight', 'flameDragon', 'forestGolem'] }, commanders: { player: 'cleo', enemy: 'kael' } });
  for (const row of s.board) row.fill('Plains'); const [a, b] = livingUnits(s, 'enemy').filter((u) => u.type !== 'symbol'), e = s.units.find((u) => u.type === 'enforcer');
  for (const u of s.units) if (![a, b, e].includes(u) && u.type !== 'symbol') u.alive = false;
  Object.assign(e, { x: 3, z: 4 }); Object.assign(a, { x: 3, z: 3 }); Object.assign(b, { x: 4, z: 3 }); s.board[2][4] = 'Water'; s.ap = 4; b.type = 'flameDragon'; a.hp = b.hp = 90;
  const t = abilityTargets(s, e).find((q) => q.lane.some((p) => p.z === 3)), f = forecastAbility(s, e, t.x, t.z);
  assert.deepEqual(f.pushes, [{ unitId: a.id, from: { x: 3, z: 3 }, to: { x: 3, z: 2 } }]); assert.deepEqual(f.crashed, [b.id]);
});
