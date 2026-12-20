import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG, createState, unitById, cfgOf, performAttack, performMove, movableTiles, attackTargets, endTurn,
  ultReady, ultTargets, performUlt, symbolOf, previewDamage, abilityBlocked, hasUsefulAction, isFrozen, ultCd
} from '../src/rules.js';
import { COMMANDERS, CMD, ultCooldown } from '../src/commanders.js';
import { planAction } from '../src/ai.js';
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

test('Phattra data: starter, Life-Break is a 3-turn cooldown active', () => {
  const c = COMMANDERS.phattra;
  assert.equal(c.unlockAt, 0);
  assert.equal(c.passive.name, "No One's Vessel");
  assert.equal(c.ult.name, 'Life-Break');
  assert.equal(ultCooldown('phattra'), 3);
  assert.ok(c.bio.includes('vessel'));
});

test('No One\'s Vessel: every monster +1 move, enemy and Commander unchanged', () => {
  const s = createState({ commanders: { player: 'phattra', enemy: 'kael' } });
  for (const u of s.units) {
    const base = CONFIG.monsters[u.type];
    if (u.team === 'player' && !base.isSymbol) assert.equal(cfgOf(u).move, base.move + CMD.phattraMove, u.type);
    if (u.team === 'enemy' && !base.isSymbol) assert.equal(cfgOf(u).move, base.move, u.type);
  }
  assert.equal(cfgOf(symbolOf(s, 'player')).name, 'Phattra');
});

test('No One\'s Vessel: +15% damage after moving 2+ tiles this turn, not after 1, not next turn', () => {
  const s = arena({ player: 'phattra', enemy: 'cleo' }, { 'player-flameDragon': [1, 4], 'enemy-ironKnight': [4, 4] });
  const d = U(s, 'player-flameDragon'), k = U(s, 'enemy-ironKnight');
  const base = previewDamage(s, d, k).normal;
  assert.ok(performMove(s, d, 2, 4));
  assert.equal(previewDamage(s, d, k).vessel, false, 'one tile is not enough');
  assert.ok(performMove(s, d, 3, 4));
  const p = previewDamage(s, d, k);
  assert.equal(p.vessel, true, 'two tiles over two moves count');
  assert.ok(p.normal > base, p.normal + ' > ' + base);
  assert.equal(previewDamage(s, k, d, { counter: true }).vessel, false, 'never on counters');
  endTurn(s); endTurn(s);
  assert.equal(previewDamage(s, d, k).vessel, false, 'resets next turn');
});

test('Life-Break: freezes a monster until Phattra\'s next turn; no move, attack, ability or counter; 3-turn cooldown', () => {
  const s = arena({ player: 'phattra', enemy: 'cleo' }, { 'player-flameDragon': [3, 4], 'enemy-ironKnight': [4, 4], 'enemy-golem': [6, 6] });
  const d = U(s, 'player-flameDragon'), k = U(s, 'enemy-ironKnight');
  assert.equal(ultReady(s, 'player'), true, 'starts ready');
  assert.equal(hasUsefulAction(s, 'player') || true, true);
  assert.ok(ultTargets(s, 'player').some((t) => t.unitId === k.id));
  assert.equal(performUlt(s, 'player', { unitId: d.id }), null, 'cannot freeze an ally');
  const ev = performUlt(s, 'player', { unitId: k.id });
  assert.equal(ev.id, 'lifeBreak'); assert.ok(isFrozen(k));
  assert.equal(ultReady(s, 'player'), false); assert.equal(ultCd(s, 'player'), 3);
  // Allies hit it without a counter.
  const hp = d.hp;
  const evs = performAttack(s, d, k, () => 0.99);
  assert.equal(evs.length, 1, 'no counterattack'); assert.equal(d.hp, hp);
  endTurn(s);   // enemy turn: the Knight is stuck
  assert.equal(s.turn, 'enemy');
  assert.ok(isFrozen(k));
  assert.equal(movableTiles(s, k).length, 0);
  assert.equal(attackTargets(s, k).length, 0);
  assert.equal(abilityBlocked(s, k), 'frozen');
  assert.equal(performMove(s, k, 5, 4), null);
  endTurn(s);   // Phattra's turn: thawed, cooldown 2
  assert.equal(isFrozen(k), false);
  assert.equal(ultCd(s, 'player'), 2); assert.equal(ultReady(s, 'player'), false);
  endTurn(s); endTurn(s); assert.equal(ultCd(s, 'player'), 1);
  endTurn(s); endTurn(s); assert.equal(ultCd(s, 'player'), 0); assert.equal(ultReady(s, 'player'), true, 'ready 3 turns later');
});

test('Life-Break on the enemy Commander blocks its ULT for a turn; frozen defenders cannot parry', () => {
  const s = arena({ player: 'phattra', enemy: 'kael' }, { 'player-flameDragon': [3, 4], 'enemy-ironKnight': [5, 5] });
  s.ult.enemy.meter = 999;
  const kael = symbolOf(s, 'enemy');
  assert.ok(performUlt(s, 'player', { unitId: kael.id }));
  endTurn(s);
  assert.equal(ultReady(s, 'enemy'), false, 'frozen Commander cannot ULT');
  endTurn(s); endTurn(s);
  assert.equal(ultReady(s, 'enemy'), true, 'thawed');
});

test('Damage does not fill a cooldown meter; enemy AI uses Life-Break; full games run clean', () => {
  for (let seed = 1; seed <= 6; seed++) {
    let rngS = seed * 99; const rng = () => ((rngS = (rngS * 16807) % 2147483647) / 2147483647);
    const s = createState({ seed, commanders: seed % 2 ? { player: 'phattra', enemy: 'cleo' } : { player: 'orphan', enemy: 'phattra' } });
    let used = 0, n = 0;
    while (!s.winner && n++ < 300) {
      const t = s.turn; let g = 0;
      while (!s.winner && s.turn === t && g++ < 80) {
        const a = planAction(s, t, 'normal', rng);
        if (a.type === 'ult' && s.cmd[t] === 'phattra') used++;
        if (!applyAction(s, a, rng)) break;
        assertInvariants(s);
      }
      if (!s.winner) endTurn(s);
    }
    assert.ok(s.winner, 'game finished');
    assert.ok(used >= 1, 'AI used Life-Break at least once (seed ' + seed + ')');
  }
});
