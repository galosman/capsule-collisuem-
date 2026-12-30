import { isHero } from '../src/heroes.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createState, endTurn, unitById, performAttack, reachable, key, previewDamage, ultReady,
  ultPct, ultUsed, mUltPct, mUltCharged, mUltLeft, MONSTER_ULTS, performUlt, livingUnits, mUltReady, mUltUnits, performMonsterUlt, mUltTargets, inMaelstrom, hasUsefulAction, cloneState, mulberry32, openTesterUnits, performTurn } from '../src/rules.js';
import { COMMANDER_IDS, ultCharge, ultUses, ultCooldown } from '../src/commanders.js';
import { planAction } from '../src/ai.js';
import { applyAction, assertInvariants } from './helpers.mjs';
import { ULT_RULE } from '../src/monsterUlts.js';
ULT_RULE.slots = 1;   // these test how the ULTs work, the one-slot ones too (switched off in the game, ultRule.test.mjs)

const fresh = (opts = {}) => createState({ map: 'classic', seed: 3, commanders: { player: 'cleo', enemy: 'cleo' }, ...opts });
const ready = (s, team = 'player') => { s.ult[team].meter = 999; };
const place = (s, id, x, z) => { const u = unitById(s, id); u.x = x; u.z = z; return u; };
const clearAround = (s) => { for (const u of s.units) if (!u.type.includes('symbol') && !['player-flameDragon', 'player-forestGolem', 'player-shadowFiend', 'player-seaSerpent'].includes(u.id)) { u.x = -9; u.z = -9; } };

// Everything on that side is charged right now (each ULT counts from the points it was last used at).
const next = (s) => { delete s.ult.player.at; };

test('every ULT charges by itself: fast ones are ready first, and using one leaves the others alone', () => {
  const s = fresh(), fiend = unitById(s, 'player-shadowFiend'), kinds = ['shadowFiend', 'flameDragon', 'forestGolem', 'seaSerpent'];
  assert.ok(!ultReady(s, 'player') && !mUltReady(s, 'player')); assert.equal(performMonsterUlt(s, fiend), null);
  assert.deepEqual(mUltUnits(s, 'player').map((u) => u.type).sort(), kinds.slice().sort());
  const slow = kinds.slice().sort((a, b) => MONSTER_ULTS[b].charge - MONSTER_ULTS[a].charge)[0], fast = kinds.slice().sort((a, b) => MONSTER_ULTS[a].charge - MONSTER_ULTS[b].charge)[0];
  s.ult.player.meter = MONSTER_ULTS[fast].charge;
  assert.ok(mUltCharged(s, unitById(s, 'player-' + fast))); assert.ok(!mUltCharged(s, unitById(s, 'player-' + slow)), 'the slow one is still building up'); assert.ok(mUltPct(s, unitById(s, 'player-' + slow)) < 100);
  ready(s); assert.ok(ultReady(s, 'player') && mUltReady(s, 'player')); assert.ok(!mUltReady(s, 'enemy'));
  assert.ok(performMonsterUlt(s, fiend));
  assert.ok(!mUltCharged(s, fiend), 'only its own charge is gone'); assert.ok(mUltCharged(s, unitById(s, 'player-flameDragon')));
  assert.ok(!ultReady(s, 'player') && !mUltReady(s, 'player'), 'one ULT per turn');
  next(s); assert.ok(performUlt(s, 'player', { x: 3, z: 3, size: 3, effect: 'element', el: 'Water' })); assert.equal(ultPct(s, 'player'), 0);
});

test('uses: a ULT goes off as often as its number says, and never while it is still running', () => {
  openTesterUnits();
  for (const type of Object.keys(MONSTER_ULTS).filter((t) => t !== 'valen')) {   // Valen's needs somebody down: deadKing.test.mjs
    const s = fresh(type.startsWith('therma') ? { teams: { player: ['thermaMoods', 'ironKnight', 'seaSerpent', 'shadowFiend'] } } : isHero(type) || type === 'rio' || type === 'sphinxBullBig' ? { teams: { player: [type === 'sphinxBullBig' ? 'sphinxBull' : type, 'ironKnight', 'seaSerpent', 'shadowFiend'] }, commanders: { player: 'therma', enemy: 'phattra' } } : {}), u = unitById(s, 'player-' + (type.startsWith('therma') ? 'thermaMoods' : type === 'sphinxBullBig' ? 'sphinxBull' : type)), m = MONSTER_ULTS[type]; if (type === 'sphinxBullBig') performTurn(s, u); if (type !== u.type) { u.base = u.type; u.type = type; u.formLeft = 99; }   // Therma's forms
    for (let k = 0; k < m.uses; k++) {
      assert.equal(mUltLeft(s, u), m.uses - k); s.ult.player.meter += m.charge; next(s); const at = m.reach ? mUltTargets(s, u)[0] : u; assert.ok(performMonsterUlt(s, u, at.x, at.z), type + ' use ' + (k + 1));
      s.ult.player.meter += m.charge; next(s); assert.equal(performMonsterUlt(s, u), null, 'still running');
      delete u.status; s.zones = [];
    }
    ready(s); next(s); assert.equal(performMonsterUlt(s, u), null, 'used up'); assert.ok(!mUltUnits(s, 'player').includes(u));
  }
  for (const id of COMMANDER_IDS) {
    if (ultCooldown(id)) continue;
    const s = fresh({ commanders: { player: id, enemy: 'cleo' } });
    for (let k = 0; k < ultUses(id); k++) { assert.ok(!ultReady(s, 'player')); s.ult.player.meter += ultCharge(id); next(s); assert.ok(ultReady(s, 'player')); assert.ok(performUlt(s, 'player', { x: 5, z: 2, size: 2, unitId: 'player-ironKnight', el: 'Water', effect: { therma: 'calm', cleo: 'element' }[id] }), id); }
    s.ult.player.meter += 999; next(s); assert.ok(!ultReady(s, 'player') && ultUsed(s, 'player'));
  }
});

test('Life-Break keeps its own clock and leaves her monsters\' charge alone', () => {
  const s = fresh({ commanders: { player: 'phattra', enemy: 'cleo' } });
  assert.ok(ultReady(s, 'player') && !mUltReady(s, 'player'));
  s.ult.player.meter = 20;
  assert.ok(performUlt(s, 'player', { unitId: 'enemy-ironKnight' }));
  assert.equal(mUltPct(s, unitById(s, 'player-shadowFiend')), Math.floor(2000 / MONSTER_ULTS.shadowFiend.charge)); assert.ok(!ultReady(s, 'player'));
  ready(s); next(s); assert.ok(performMonsterUlt(s, unitById(s, 'player-shadowFiend')));
  assert.equal(s.ult.player.cd, 4);
});

test('damage charges the ULTs, and a fallen monster takes its ULT along', () => {
  const s = fresh();
  for (const u of livingUnits(s, 'player')) if (['flameDragon', 'forestGolem', 'seaSerpent'].includes(u.type)) u.alive = false;
  const a = place(s, 'player-shadowFiend', 3, 3), d = place(s, 'enemy-ironKnight', 4, 3);
  assert.deepEqual(mUltUnits(s, 'player'), [a]);
  performAttack(s, a, d, () => 0.99);
  assert.ok(mUltPct(s, a) > 0 && ultPct(s, 'player') > 0);
  ready(s); assert.ok(mUltReady(s, 'player')); assert.ok(hasUsefulAction(s, 'player'));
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
  const hit = performAttack(s, f, t, () => 0.99).pop();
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
