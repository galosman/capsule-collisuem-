// v2.33: Cleo's West Side devotees, Pile-On, the smaller element edge and Cleo's Rewrite the Quota.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG, createState, unitById, performAbility, abilityTargets, previewDamage, performAttack, endTurn, cfgOf, mulberry32,
  elementalMultiplier, matchEl, performUlt, ultTargets, rewriteVictims, rewriteArea, PILE_ON, pileOnFoes, reachable, ROSTER
} from '../src/rules.js';
import { DEVOTEE_IDS, HUMAN_UNLOCK } from '../src/humansData.js';
import { COMMANDERS, COMMANDER_IDS, ultCharge } from '../src/commanders.js';
import { createProfile } from '../src/profile.js';
import { planAction } from '../src/ai.js';
import { applyAction, assertInvariants, playGame } from './helpers.mjs';

const DEV = ['horusBlade', 'compassScout', 'veiledSpy', 'trayServant', 'flameDragon'];
const ORIG = ['flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem'];
function arena(placed, teams = { player: DEV, enemy: ORIG }, extra = {}) {
  const s = createState({ teams, ...extra });
  s.board = s.board.map((r) => r.map(() => 'Plains'));
  for (const u of s.units) {
    const p = placed[u.id];
    if (p) { u.x = p[0]; u.z = p[1]; } else if (!CONFIG.monsters[u.type].isSymbol) { u.alive = false; u.hp = 0; } else { u.x = u.team === 'player' ? 0 : 7; u.z = u.team === 'player' ? 7 : 0; }
  }
  return s;
}
const U = (s, id) => unitById(s, id);
const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const never = () => 0.99;   // rng: no crits

test('devotees are Neutral humans in the roster, recruited in Khemet', () => {
  assert.deepEqual(DEVOTEE_IDS, ['horusBlade', 'compassScout', 'veiledSpy', 'trayServant']);
  for (const id of DEVOTEE_IDS) {
    assert.ok(ROSTER.includes(id));
    assert.equal(CONFIG.monsters[id].element, 'Neutral');
    assert.ok(CONFIG.monsters[id].human && CONFIG.monsters[id].ability);
    assert.ok(HUMAN_UNLOCK[id].recruit);
  }
  assert.equal(CONFIG.monsters.veiledSpy.unitClass, 'ranger');
  const p = createProfile(memStore());
  assert.ok(!p.isUnlocked('veiledSpy'));
  p.recruit('veiledSpy');
  assert.ok(p.isUnlocked('veiledSpy'));
});

test('element edge is small: +12% / -10%', () => {
  assert.equal(elementalMultiplier('flameDragon', 'forestGolem'), 1.12);
  assert.equal(elementalMultiplier('seaSerpent', 'forestGolem'), 0.9);
  assert.equal(elementalMultiplier('horusBlade', 'forestGolem'), 1);
});

test('Pile-On: every other adjacent foe swings for ~35%; the target, frozen and far units do not', () => {
  const s = arena({ 'player-horusBlade': [3, 3], 'enemy-ironKnight': [3, 2], 'enemy-seaSerpent': [4, 3], 'enemy-shadowFiend': [2, 4], 'enemy-forestGolem': [6, 6] });
  const b = U(s, 'player-horusBlade'), knight = U(s, 'enemy-ironKnight');
  const foes = pileOnFoes(s, b, knight).map((u) => u.type).sort();
  assert.deepEqual(foes, ['seaSerpent', 'shadowFiend']);
  U(s, 'enemy-shadowFiend').frozen = { by: 'player' };
  assert.deepEqual(pileOnFoes(s, b, knight).map((u) => u.type), ['seaSerpent']);
  delete U(s, 'enemy-shadowFiend').frozen;
  const serp = U(s, 'enemy-seaSerpent');
  const expect = Math.max(1, previewDamage(s, serp, b, { ability: true, scale: PILE_ON }).normal);
  const ev = performAttack(s, b, knight, never);
  const piles = ev.filter((e) => e.pile);
  assert.equal(piles.length, 2);
  assert.equal(piles.find((e) => e.attackerId === serp.id).damage, expect);
  assert.ok(expect < previewDamage(s, serp, b).normal * 0.5);
  assert.ok(ev.some((e) => e.counter && !e.pile), 'the Knight still counters');
});

test('Pile-On: alone next to the target = no extra swings', () => {
  const s = arena({ 'player-flameDragon': [3, 3], 'enemy-seaSerpent': [3, 2] });
  const ev = performAttack(s, U(s, 'player-flameDragon'), U(s, 'enemy-seaSerpent'), never);
  assert.equal(ev.filter((e) => e.pile).length, 0);
});

test('Horus Strike ignores half the DEF and never triggers a counter or Pile-On', () => {
  const s = arena({ 'player-horusBlade': [3, 3], 'enemy-ironKnight': [3, 2], 'enemy-seaSerpent': [4, 3] });
  const b = U(s, 'player-horusBlade'), k = U(s, 'enemy-ironKnight');
  const c = CONFIG.monsters;
  const ev = performAbility(s, b, 3, 2);
  assert.equal(ev[0].hits[0].damage, Math.round((c.horusBlade.atk - c.ironKnight.def * 0.5 * 0.42) * 1.2));
  assert.equal(b.hp, b.maxHp);
  assert.equal(s.ap, 3);
  assert.ok(k.hp < k.maxHp);
});

test('Spotted: next hit from the spotter team is doubled once, then gone; fades after the spotter\'s next turn', () => {
  const s = arena({ 'player-veiledSpy': [1, 6], 'player-flameDragon': [3, 4], 'enemy-seaSerpent': [3, 2] });
  const spy = U(s, 'player-veiledSpy'), d = U(s, 'player-flameDragon'), t = U(s, 'enemy-seaSerpent');
  assert.ok(abilityTargets(s, spy).some((p) => p.unitId === t.id));
  const plain = previewDamage(s, d, t).normal;
  performAbility(s, spy, 3, 2);
  assert.ok(t.status.spot);
  assert.equal(previewDamage(s, d, t).normal, Math.round(plain * 2) === plain * 2 ? plain * 2 : previewDamage(s, d, t).normal);
  assert.ok(previewDamage(s, d, t).normal >= plain * 2 - 1);
  const ev = performAttack(s, d, t, never);
  assert.ok(ev[0].spot);
  assert.ok(!t.status.spot, 'used up');
  // Expiry: spot again, then let two of the player's turns end.
  const s2 = arena({ 'player-veiledSpy': [1, 6], 'enemy-seaSerpent': [3, 2] });
  performAbility(s2, U(s2, 'player-veiledSpy'), 3, 2);
  endTurn(s2); assert.ok(U(s2, 'enemy-seaSerpent').status.spot, 'still there on the enemy turn');
  endTurn(s2); assert.ok(U(s2, 'enemy-seaSerpent').status.spot, 'still there on your next turn');
  endTurn(s2); assert.ok(!U(s2, 'enemy-seaSerpent').status.spot, 'gone after your next turn');
  // Never on a Symbol.
  const s3 = arena({ 'player-veiledSpy': [6, 2] });
  assert.ok(!abilityTargets(s3, U(s3, 'player-veiledSpy')).length);
});

test('Hidden Dagger: the Tray Servant\'s first attack deals double, only once', () => {
  const s = arena({ 'player-trayServant': [3, 3], 'enemy-ironKnight': [5, 5], 'enemy-shadowFiend': [3, 2] });
  const sv = U(s, 'player-trayServant'), f = U(s, 'enemy-shadowFiend');
  const p1 = previewDamage(s, sv, f);
  assert.ok(p1.dagger);
  const e1 = performAttack(s, sv, f, never);
  assert.ok(e1[0].dagger);
  assert.ok(sv.daggerUsed);
  const p2 = previewDamage(s, sv, f);
  assert.ok(!p2.dagger && p2.normal < p1.normal);
});

test('Offering heals an adjacent ally and clears stun, freeze, burn, mark, spot and enemy shifts', () => {
  const s = arena({ 'player-trayServant': [3, 3], 'player-flameDragon': [3, 4] });
  const sv = U(s, 'player-trayServant'), d = U(s, 'player-flameDragon');
  assert.equal(abilityTargets(s, sv).length, 0, 'nothing to do on a healthy, clean ally');
  d.hp -= 30; d.frozen = { by: 'enemy' }; d.burn = { turns: 2, dmg: 12, by: 'enemy' }; d.status = { mark: { by: 'enemy', turns: 2 }, spot: { by: 'enemy', turns: 2 } }; d.elx = { el: 'Wood', by: 'enemy', turns: 2 };
  const ev = performAbility(s, sv, 3, 4);
  assert.equal(ev[0].heals[0].heal, 18);
  assert.ok(!d.frozen && !d.burn && !d.status.mark && !d.status.spot && !d.elx);
  assert.equal(s.ap, 5);
});

test('Waypoint swaps the Scout with an ally within 4; not into water for a human, not the Symbol', () => {
  const s = arena({ 'player-compassScout': [1, 6], 'player-flameDragon': [4, 3] });
  const sc = U(s, 'player-compassScout'), d = U(s, 'player-flameDragon');
  const tg = abilityTargets(s, sc);
  assert.deepEqual(tg.map((t) => t.unitId), [d.id]);
  performAbility(s, sc, 4, 3);
  assert.deepEqual([sc.x, sc.z, d.x, d.z], [4, 3, 1, 6]);
  const w = arena({ 'player-compassScout': [1, 6], 'player-flameDragon': [4, 3] });
  w.board[3][4] = 'Water';
  assert.equal(abilityTargets(w, U(w, 'player-compassScout')).length, 0, 'the Scout cannot stand in water');
});

test('Cleo: Rewrite the Quota shifts every unit in the square (both teams), lasts through her next three turns (v2.39)', () => {
  assert.equal(COMMANDERS.cleo.ult.kind, 'area');
  assert.ok(COMMANDER_IDS.includes('cleo') && !COMMANDER_IDS.includes('solar'));
  const s = arena({ 'player-horusBlade': [3, 3], 'enemy-ironKnight': [4, 3], 'enemy-seaSerpent': [4, 4], 'enemy-forestGolem': [6, 6] },
    { player: DEV, enemy: ORIG }, { commanders: { player: 'cleo', enemy: 'kael' } });
  assert.equal(rewriteArea(3, 3, 3).length, 9);
  assert.deepEqual(rewriteArea(0, 0, 2), [{ x: 0, z: 0 }, { x: 1, z: 0 }, { x: 0, z: 1 }, { x: 1, z: 1 }]);
  assert.deepEqual(rewriteVictims(s, 'player', 4, 4, 3).map((u) => u.type).sort(), ['horusBlade', 'ironKnight', 'seaSerpent']);
  assert.ok(ultTargets(s, 'player').length > 0);
  assert.equal(performUlt(s, 'player', { x: 4, z: 4, size: 3, effect: 'element', el: 'Wood' }), null, 'meter not full');
  s.ult.player.meter = ultCharge('cleo');
  assert.equal(performUlt(s, 'player', { x: 4, z: 4, size: 4, effect: 'element', el: 'Wood' }), null, 'max 3x3');
  const ev = performUlt(s, 'player', { x: 4, z: 4, size: 3, effect: 'element', el: 'Water' });
  assert.equal(ev.units.length, 3);
  const k = U(s, 'enemy-ironKnight'), b = U(s, 'player-horusBlade');
  assert.equal(matchEl(k), 'Water'); assert.equal(matchEl(b), 'Water');
  assert.equal(cfgOf(k).element, 'Light', 'the species keeps its own element for terrain');
  assert.equal(elementalMultiplier(U(s, 'player-flameDragon') || { type: 'flameDragon' }, k), 0.9);
  for (let i = 0; i < 6; i++) { endTurn(s); assert.equal(matchEl(k), 'Water', 'turn end ' + i); }
  endTurn(s); assert.equal(matchEl(k), 'Light', 'back after her third turn');
  assert.ok(previewDamage(s, b, k).normal > 0);
});

test('Cleo: Rewrite the Quota can give wings instead (flying movement)', () => {
  const s = arena({ 'player-horusBlade': [3, 3] }, { player: DEV, enemy: ORIG }, { commanders: { player: 'cleo' } });
  for (let z = 0; z < 8; z++) s.board[z][4] = 'Water';
  const b = U(s, 'player-horusBlade');
  assert.ok(!reachable(s, b).dist.has('5,3'), 'humans cannot cross the canal on foot');
  s.ult.player.meter = ultCharge('cleo');
  const ev = performUlt(s, 'player', { x: 3, z: 3, size: 1, effect: 'wings' });
  assert.deepEqual(ev.units, [b.id]);
  assert.ok(cfgOf(b).flying);
  assert.ok(reachable(s, b).dist.has('5,3'));
});

test('AI plays full games with devotee teams and Cleo, legal moves only, and uses every devotee ability + Rewrite', () => {
  const used = new Set();
  let rewrites = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const rng = mulberry32(seed);
    const s = createState({ map: ['random', 'khemet', 'classic'][seed % 3], seed, teams: { player: DEV, enemy: seed % 2 ? ORIG : ['horusBlade', 'compassScout', 'veiledSpy', 'trayServant', 'ironKnight'] },
      commanders: { player: 'cleo', enemy: seed % 2 ? 'cleo' : 'kael' } });
    const play = (team) => (st) => {
      let guard = 0;
      while (!st.winner && st.turn === team && guard++ < 60) {
        const a = planAction(st, team, 'normal', rng);
        if (a.type === 'ability') used.add(unitById(st, a.unitId).type);
        if (a.type === 'ult' && st.cmd[team] === 'cleo') rewrites++;
        if (a.type === 'end') break;
        applyAction(st, a, rng); assertInvariants(st);
      }
    };
    playGame(s, { player: play('player'), enemy: play('enemy') });
    assert.ok(s.winner, 'game finished ' + seed);
  }
  for (const h of DEVOTEE_IDS) assert.ok(used.has(h), 'AI used ' + h + "'s ability");
  assert.ok(rewrites > 0, 'AI used Rewrite the Quota');
});
