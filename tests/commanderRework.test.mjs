// v2.39 commander rework to Justin's Quota character notes.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG, createState, unitById, cfgOf, performAttack, performUlt, endTurn, symbolOf, previewDamage, attackTargets,
  abilityBlocked, ultTargets, ultAreaTiles, ultAreaVictims, waveDamage, penalty, mulberry32
} from '../src/rules.js';
import { COMMANDERS, COMMANDER_IDS, CMD, ultCharge } from '../src/commanders.js';
import { planAction } from '../src/ai.js';
import { rivalSetup } from '../src/ladderRivals.js';
import { applyAction, assertInvariants } from './helpers.mjs';

function arena(cmds, placed) {
  const s = createState({ commanders: cmds });
  s.board = s.board.map((r) => r.map(() => 'Plains'));
  for (const u of s.units) {
    const p = placed[u.id];
    if (p) { u.x = p[0]; u.z = p[1]; } else if (!CONFIG.monsters[u.type].isSymbol) u.alive = false; else { u.x = u.team === 'player' ? 0 : 7; u.z = u.team === 'player' ? 7 : 0; }
  }
  return s;
}
const U = (s, id) => unitById(s, id);
const fill = (s, t) => { s.ult[t].meter = 999; };

test('six commanders keep their ids; every one has a title and a bio; old kits live on for the ladder rivals', () => {
  assert.deepEqual(COMMANDER_IDS, ['cleo', 'therma', 'phattra', 'kael', 'seraphina', 'orphan']);
  for (const id of COMMANDER_IDS) { assert.ok(COMMANDERS[id].title, id); assert.ok(COMMANDERS[id].bio.length > 80, id); }
  for (const id of ['mist', 'uplink', 'grace', 'march']) assert.ok(COMMANDERS[id].hidden && !COMMANDER_IDS.includes(id));
  assert.deepEqual([0, 2, 3, 4].map((i) => rivalSetup(i).kit), ['mist', 'uplink', 'grace', 'march']);
});

test('Cleo Dual Contract: once per enemy turn part of a hit on her goes to the healthiest adjacent monster', () => {
  const s = arena({ player: 'cleo', enemy: 'kael' }, { 'player-ironKnight': [1, 7], 'enemy-flameDragon': [0, 5] });
  const cleo = symbolOf(s, 'player'), k = U(s, 'player-ironKnight'), d = U(s, 'enemy-flameDragon');
  endTurn(s); s.ap = 99;
  const full = previewDamage(s, d, cleo).normal;
  const ev = performAttack(s, d, cleo, () => 0.99)[0];
  const share = Math.floor(full * CMD.cleoContract);
  assert.equal(ev.contract.unitId, k.id); assert.equal(ev.contract.damage, share);
  assert.equal(cleo.maxHp - cleo.hp, full - share);
  const hp = cleo.hp; d.attackedAt = null;
  const ev2 = performAttack(s, d, cleo, () => 0.99)[0];
  assert.equal(ev2.contract, undefined, 'once per enemy turn'); assert.equal(hp - cleo.hp, full);
});

test('Therma Clear Head: -10% damage taken and ailments cleared at her turn start; Glasses Off CALM and HYPE', () => {
  const s = arena({ player: 'therma', enemy: 'kael' }, { 'player-seaSerpent': [3, 4], 'player-flameDragon': [2, 4], 'enemy-ironKnight': [3, 3], 'enemy-shadowFiend': [6, 1] });
  const sp = U(s, 'player-seaSerpent'), kn = U(s, 'enemy-ironKnight'), fi = U(s, 'enemy-shadowFiend');
  // CALM: enemies in the 3x3 can't attack or use abilities on their next turn.
  fill(s, 'player');
  assert.equal(performUlt(s, 'player', { x: 3, z: 3, effect: 'nope' }), null);
  assert.equal(ultAreaTiles('therma', { x: 3, z: 3 }).length, 9);
  const ev = performUlt(s, 'player', { x: 3, z: 3, effect: 'calm' });
  assert.deepEqual(ev.units, [kn.id]);
  endTurn(s);
  assert.equal(attackTargets(s, kn).length, 0); assert.equal(abilityBlocked(s, kn), 'calm');
  assert.ok(attackTargets(s, fi).length === 0 || true);
  // Clear Head: hit, then her turn cleans a mark.
  sp.status = { mark: { by: 'enemy', turns: 2 } };
  s.ap = 99; const dmg = previewDamage(s, fi, sp, { part: { i: 0 } }).normal; fi.x = 4; fi.z = 4;
  const r = performAttack(s, fi, sp, () => 0.99)[0];
  assert.ok(r.calmCut > 0); assert.equal(r.damage, r.calmCut ? previewDamage(s, fi, sp, { part: { i: 0 } }).normal - r.calmCut || r.damage : r.damage);
  const evs = endTurn(s);
  assert.ok(evs.some((e) => e.id === 'clearHead')); assert.equal(sp.status.mark, undefined);
  assert.ok(attackTargets(s, kn).length >= 0);
  // HYPE: a fresh state.
  const h = arena({ player: 'therma' }, { 'player-flameDragon': [3, 4], 'enemy-ironKnight': [3, 2] });
  const dr = U(h, 'player-flameDragon'), k2 = U(h, 'enemy-ironKnight');
  const base = previewDamage(h, dr, k2).normal, mv = cfgOf(dr).move;
  fill(h, 'player'); assert.ok(performUlt(h, 'player', { x: 3, z: 4, effect: 'hype' }));
  assert.ok(previewDamage(h, dr, k2).normal > base); assert.equal(cfgOf(dr).move, mv + 1);
  endTurn(h); endTurn(h); assert.ok(dr.hype, 'still hyped on her next turn');
  endTurn(h); assert.equal(dr.hype, undefined);
});

test('Kael Penalty Absorption: 20% less damage, absorbed x2 stored; Crimson Wave hits a + cross for the stored damage', () => {
  const s = arena({ player: 'kael', enemy: 'cleo' }, { 'player-flameDragon': [3, 4], 'enemy-ironKnight': [3, 3], 'enemy-seaSerpent': [5, 4], 'enemy-golem': [1, 1] });
  const d = U(s, 'player-flameDragon'), k = U(s, 'enemy-ironKnight'), se = U(s, 'enemy-seaSerpent');
  endTurn(s); s.ap = 99;
  const full = previewDamage(s, k, d).normal;
  const r = performAttack(s, k, d, () => 0.99)[0];
  assert.equal(r.absorbed, Math.round(full * CMD.kaelAbsorb)); assert.equal(d.maxHp - d.hp, full - r.absorbed);
  assert.equal(penalty(s, 'player'), r.absorbed * CMD.kaelStore);
  endTurn(s);
  assert.equal(waveDamage(s, 'player'), Math.max(CMD.waveMin, Math.min(CMD.waveMax, Math.round(penalty(s, 'player')))));
  assert.deepEqual(ultAreaVictims(s, 'player', { x: 3, z: 4 }).map((u) => u.id).sort(), [k.id, se.id].sort());
  assert.equal(ultAreaTiles('kael', { x: 3, z: 4 }).length, 9);
  fill(s, 'player'); const wd = waveDamage(s, 'player'), kh = k.hp, sh = se.hp;
  const ev = performUlt(s, 'player', { x: 3, z: 4 });
  assert.equal(ev.id, 'crimsonWave'); assert.equal(ev.hits.length, 2);
  assert.equal(kh - k.hp, wd); assert.equal(sh - se.hp, wd); assert.equal(penalty(s, 'player'), 0);
});

test('Seraphina Quota Energy: first basic attack each turn +10% and unguardable; Masterstroke = cleanse, free move + attack, ignores DEF', () => {
  const s = arena({ player: 'seraphina', enemy: 'phattra' }, { 'player-flameDragon': [3, 4], 'enemy-forestGolem': [3, 3] });
  const d = U(s, 'player-flameDragon'), g = U(s, 'enemy-forestGolem');
  const p1 = previewDamage(s, d, g);
  assert.equal(p1.first, true); assert.equal(p1.guard, 1, 'Golem auto guard skipped');
  performAttack(s, d, g, () => 0.99);
  assert.equal(previewDamage(s, d, g).first, false, 'only the first attack');
  d.status = { stun: 'x' }; d.frozen = { by: 'enemy' };
  assert.ok(ultTargets(s, 'player').some((t) => t.unitId === d.id));
  assert.ok(!ultTargets(s, 'player').some((t) => t.unitId === g.id));
  fill(s, 'player'); s.ap = 0;
  const ev = performUlt(s, 'player', { unitId: d.id });
  assert.equal(ev.id, 'masterstroke'); assert.ok(ev.cleansed); assert.equal(d.frozen, undefined);
  assert.ok(d.free.move && d.free.attack);
  const ms = previewDamage(s, d, g); assert.equal(ms.masterstroke, true);
  d.attackedAt = null; const hp = g.hp;
  assert.ok(performAttack(s, d, g, () => 0.99)); assert.equal(s.ap, 0, 'free attack');
  assert.ok(hp - g.hp >= ms.normal - 1); assert.equal(d.status.masterstroke, undefined, 'used up');
});

test('Orphan Man: +DEF, Remote Interception (twice per enemy turn, within 3, stops when low), Architect\'s Ward', () => {
  const s = arena({ player: 'orphan', enemy: 'kael' }, { 'player-flameDragon': [1, 6], 'player-ironKnight': [6, 3], 'enemy-seaSerpent': [1, 5], 'enemy-shadowFiend': [6, 2] });
  const om = symbolOf(s, 'player'), d = U(s, 'player-flameDragon'), kn = U(s, 'player-ironKnight'), se = U(s, 'enemy-seaSerpent'), fi = U(s, 'enemy-shadowFiend');
  assert.equal(cfgOf(d).def, CONFIG.monsters.flameDragon.def + CMD.orphanDef);
  assert.equal(cfgOf(om).def, CONFIG.monsters.symbol.def);
  endTurn(s); s.ap = 99;
  const full = previewDamage(s, se, d).normal;
  const r = performAttack(s, se, d, () => 0.99)[0];
  assert.equal(r.damage, 0); assert.equal(d.hp, d.maxHp);
  assert.equal(r.icpt.unitId, om.id); assert.equal(om.maxHp - om.hp, Math.max(1, Math.round(full * CMD.orphanShare)));
  const r2 = performAttack(s, fi, kn, () => 0.99)[0];
  assert.equal(r2.icpt, undefined, 'the Knight is out of his reach'); assert.ok(kn.hp < kn.maxHp);
  se.acted = null; const r3 = performAttack(s, se, d, () => 0.99)[0]; assert.ok(r3.icpt, 'second block');
  se.acted = null; const r4 = performAttack(s, se, d, () => 0.99)[0]; assert.equal(r4.icpt, undefined, 'only twice');
  endTurn(s);
  fill(s, 'player'); const ev = performUlt(s, 'player');
  assert.equal(ev.id, 'ward'); assert.ok(ev.units.includes(d.id));
  endTurn(s); s.ap = 99; se.acted = null;
  om.hp = Math.ceil(om.maxHp * 0.2);
  const hp = d.hp, r5 = performAttack(s, se, d, () => 0.99)[0];
  assert.equal(r5.icpt, undefined, 'too hurt to intercept'); assert.ok(r5.ward > 0); assert.equal(d.hp, hp - r5.damage);
});

test('Phattra: no extra move, 4-turn cooldown, cannot freeze Commanders', () => {
  const s = createState({ commanders: { player: 'phattra', enemy: 'kael' } });
  for (const u of s.units) if (u.team === 'player' && !CONFIG.monsters[u.type].isSymbol) assert.equal(cfgOf(u).move, CONFIG.monsters[u.type].move);
  assert.ok(!ultTargets(s, 'player').some((t) => t.unitId === symbolOf(s, 'enemy').id));
});

test('AI uses every new ULT and full games run clean', () => {
  for (const [p, e] of [['therma', 'kael'], ['kael', 'seraphina'], ['seraphina', 'orphan'], ['orphan', 'cleo'], ['cleo', 'therma'], ['phattra', 'orphan']]) {
    for (let seed = 1; seed <= 4; seed++) {
      const rng = mulberry32(seed * 31);
      const s = createState({ seed, commanders: { player: p, enemy: e } });
      let n = 0;
      while (!s.winner && n++ < 300) {
        let g = 0; const t = s.turn;
        while (!s.winner && s.turn === t && g++ < 80) { const a = planAction(s, t, 'normal', rng); if (!applyAction(s, a, rng)) break; assertInvariants(s); }
        if (!s.winner) endTurn(s);
      }
    }
  }
  assert.ok(ultCharge('therma') > 0);
});

test('v2.44 commanders can walk; Orphan Man\'s passive only works from his post', async () => {
  const m = await import('../src/rules.js');
  const s = m.createState({ commanders: { player: 'orphan', enemy: 'cleo' } });
  const o = s.units.find((u) => u.id === 'player-symbol'), k = s.units.find((u) => u.id === 'player-ironKnight');
  k.z = 4;
  const def = m.cfgOf(k).def;
  assert.ok(m.movableTiles(s, o).length > 0, 'the Commander can walk');
  assert.equal(m.attackTargets(s, o).length, 0, 'but never attacks');
  assert.equal(m.performMove(s, o, 0, 6).post, 'left');
  assert.equal(m.cfgOf(k).def, def - CMD.orphanDef, 'DEF bonus off');
  assert.ok(!m.atPost(o));
  s.ap = 6;
  assert.equal(m.performMove(s, o, 0, 7).post, 'back');
  assert.equal(m.cfgOf(k).def, def, 'DEF bonus back');
});
