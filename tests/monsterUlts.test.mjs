import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createState, endTurn, unitById, performAttack, reachable, key, previewDamage, ultReady,
  ultFull, ultMeter, performUlt, livingUnits, mUltReady, mUltUnits, performMonsterUlt, inMaelstrom, hasUsefulAction, cloneState, mulberry32
} from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { applyAction, assertInvariants } from './helpers.mjs';

const fresh = (opts = {}) => createState({ map: 'classic', seed: 3, commanders: { player: 'cleo', enemy: 'cleo' }, ...opts });
const ready = (s, team = 'player') => { s.ult[team].meter = ultFull(s, team); };
const place = (s, id, x, z) => { const u = unitById(s, id); u.x = x; u.z = z; return u; };
const clearAround = (s) => { for (const u of s.units) if (!u.type.includes('symbol') && !['player-flameDragon', 'player-forestGolem', 'player-shadowFiend', 'player-seaSerpent'].includes(u.id)) { u.x = -9; u.z = -9; } };

test('one meter: a full one offers the commander\'s ULT and every monster\'s, and pays for one of them', () => {
  const s = fresh();
  assert.ok(!ultReady(s, 'player') && !mUltReady(s, 'player')); assert.equal(performMonsterUlt(s, unitById(s, 'player-shadowFiend')), null);
  ready(s);
  assert.ok(ultReady(s, 'player') && mUltReady(s, 'player')); assert.ok(!mUltReady(s, 'enemy'));
  assert.deepEqual(mUltUnits(s, 'player').map((u) => u.type).sort(), ['flameDragon', 'forestGolem', 'seaSerpent', 'shadowFiend']);
  assert.ok(performMonsterUlt(s, unitById(s, 'player-shadowFiend')));
  assert.ok(!ultReady(s, 'player') && !mUltReady(s, 'player'), 'spent for everybody');
  ready(s);
  assert.ok(performUlt(s, 'player', { x: 3, z: 3, size: 3, effect: 'element', el: 'Water' }));
  assert.equal(ultMeter(s, 'player'), 0); ready(s);
  assert.ok(!ultReady(s, 'player'), 'the commander has one per match'); assert.equal(mUltUnits(s, 'player').length, 3);
});

test('Life-Break keeps its own clock; the meter is for her monsters', () => {
  const s = fresh({ commanders: { player: 'phattra', enemy: 'cleo' } });
  assert.ok(ultReady(s, 'player') && !mUltReady(s, 'player'));
  s.ult.player.meter = 40;
  assert.ok(performUlt(s, 'player', { unitId: 'enemy-ironKnight' }));
  assert.equal(s.ult.player.meter, 40); assert.ok(!ultReady(s, 'player'));
  ready(s); assert.ok(performMonsterUlt(s, unitById(s, 'player-shadowFiend')));
  assert.equal(s.ult.player.cd, 4);
});

test('the meter stops once nobody is left to use it, and a fallen monster takes its ULT along', () => {
  const s = fresh(); s.ult.player.used = true;
  for (const u of livingUnits(s, 'player')) if (['flameDragon', 'forestGolem', 'seaSerpent'].includes(u.type)) u.alive = false;
  const a = place(s, 'player-shadowFiend', 3, 3), d = place(s, 'enemy-ironKnight', 4, 3);
  assert.deepEqual(mUltUnits(s, 'player'), [a]);
  ready(s); performMonsterUlt(s, a); performAttack(s, a, d, () => 0.99);
  assert.equal(ultMeter(s, 'player'), 0);
});

test('meter fills from damage, caps, and a ULT spends it once per monster', () => {
  const s = fresh(); s.ult.player.meter = 0;
  const a = place(s, 'player-shadowFiend', 3, 3), d = place(s, 'enemy-ironKnight', 4, 3);
  performAttack(s, a, d, () => 0.99);
  assert.ok(s.ult.player.meter > 0);
  ready(s);
  assert.ok(mUltReady(s, 'player')); assert.ok(hasUsefulAction(s, 'player'));
  const ev = performMonsterUlt(s, a);
  assert.equal(ev.id, 'bloodFrenzy'); assert.equal(s.ult.player.meter, 0);
  ready(s);
  assert.equal(performMonsterUlt(s, a), null, 'same monster cannot ULT twice');
  assert.ok(!mUltUnits(s, 'player').includes(a));
});

test('Inferno Aura burns adjacent foes on cast and for 2 more owner turns, then fades', () => {
  const s = fresh(); ready(s);
  const dr = place(s, 'player-flameDragon', 3, 3), f = place(s, 'enemy-forestGolem', 4, 3);
  const hp0 = f.hp;
  const ev = performMonsterUlt(s, dr);
  assert.ok(ev.hits.some((h) => h.unitId === f.id)); assert.ok(f.hp < hp0);
  const pulses = [];
  for (let i = 0; i < 6; i++) { const evs = endTurn(s); for (const e of evs) if (e.type === 'mtick') pulses.push(e); if (!f.alive || s.winner) break; f.x = 4; f.z = 3; }
  assert.equal(pulses.filter((e) => !e.ended && e.id === 'infernoAura').length, 2);
  assert.ok(pulses.some((e) => e.ended)); assert.ok(!(dr.status && dr.status.infernoAura));
});

test('Sanctuary Grove heals and cuts damage for allies inside only', () => {
  const s = fresh(); ready(s);
  const g = place(s, 'player-forestGolem', 3, 3), k = place(s, 'player-ironKnight', 4, 4), out = place(s, 'player-seaSerpent', 6, 6);
  const e = place(s, 'enemy-flameDragon', 5, 4);
  k.hp -= 30; out.hp -= 30;
  const before = previewDamage(s, e, k).normal, outBefore = previewDamage(s, e, out).normal;
  const ev = performMonsterUlt(s, g);
  assert.ok(ev.heals.some((h) => h.unitId === k.id)); assert.ok(!ev.heals.some((h) => h.unitId === out.id));
  assert.ok(previewDamage(s, e, k).normal < before);
  assert.equal(previewDamage(s, e, out).normal, outBefore);
});

test('Blood Frenzy: more damage, life steal, drains but never kills', () => {
  const s = fresh(); ready(s);
  const f = place(s, 'player-shadowFiend', 3, 3), t = place(s, 'enemy-seaSerpent', 4, 3);
  const base = previewDamage(s, f, t).normal;
  performMonsterUlt(s, f);
  assert.ok(previewDamage(s, f, t).normal > base);
  f.hp = f.maxHp - 40;
  const [hit] = performAttack(s, f, t, () => 0.99);
  assert.ok(hit.leech > 0); assert.equal(f.hp, hit.attackerHp);
  f.hp = 3; endTurn(s); endTurn(s);
  assert.ok(f.alive && f.hp >= 1);
});

test('Maelstrom: range-limited, hits enemies inside, doubles their move cost', () => {
  const s = fresh(); ready(s);
  const sp = place(s, 'player-seaSerpent', 2, 2), e = place(s, 'enemy-shadowFiend', 4, 4);
  assert.equal(performMonsterUlt(s, sp, 7, 7), null, 'out of range');
  const hp0 = e.hp, before = reachable(s, e);
  const ev = performMonsterUlt(s, sp, 4, 4);
  assert.ok(ev.zone && e.hp < hp0);
  assert.ok(inMaelstrom(s, e)); assert.ok(!inMaelstrom(s, sp));
  const after = reachable(s, e);
  const tile = [...before.dist.keys()].find((k) => before.dist.get(k) > 0 && after.dist.has(k));
  if (tile) assert.ok(after.dist.get(tile) >= before.dist.get(tile));
  endTurn(s); endTurn(s); endTurn(s); endTurn(s);
  assert.equal(s.zones.length, 0, 'whirlpool fades after 2 owner turns');
});

test('AI plays full games with ULTs of the whole team without illegal actions', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const s = createState({ map: ['classic', 'khemet', 'ashford'][seed % 3], seed, commanders: { player: 'therma', enemy: 'kael' } });
    const rng = mulberry32(seed); let n = 0;
    while (!s.winner && n++ < 300) {
      let g = 0; const t = s.turn;
      while (!s.winner && s.turn === t && g++ < 80) { const a = planAction(s, t, 'normal', rng); if (!applyAction(s, a, rng)) break; assertInvariants(s); }
      if (!s.winner) endTurn(s);
    }
    assert.ok(s.winner);
    assert.doesNotThrow(() => cloneState(s));
  }
});
