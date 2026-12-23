// v2.19 Quota humans: Neutral element, Scrap Barricade, Contraband Stim, Mark Target, Shock Baton, unlocks, AI.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG, createState, unitById, performAbility, abilityTargets, abilityBlocked, previewDamage, performAttack, performMove,
  movableTiles, attackTargets, endTurn, elementalMultiplier, enterCost, monstersLeft, ROSTER, canSee, mulberry32, livingUnits, stunned, isProp
} from '../src/rules.js';
import { createProfile } from '../src/profile.js';
import { HUMAN_IDS } from '../src/humansData.js';
import { playAiTurn, playGame } from './helpers.mjs';
import { planAction } from '../src/ai.js';

const HUMANS = ['scrapper', 'thug', 'bountyHunter', 'enforcerRecruit'];
const TEAM = [...HUMANS, 'flameDragon'];
function arena(placed, teams = { player: TEAM, enemy: TEAM }) {
  const s = createState({ teams });
  s.board = s.board.map((r) => r.map(() => 'Plains'));
  for (const u of s.units) {
    const p = placed[u.id];
    if (p) { u.x = p[0]; u.z = p[1]; } else if (!CONFIG.monsters[u.type].isSymbol) { u.alive = false; u.hp = 0; } else { u.x = u.team === 'player' ? 0 : 7; u.z = u.team === 'player' ? 7 : 0; }
  }
  return s;
}
const U = (s, id) => unitById(s, id);
const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('humans are Neutral: no element edge either way, no swimming, in the roster (the barricade is not)', () => {
  assert.deepEqual(HUMAN_IDS, HUMANS);
  for (const h of HUMANS) {
    assert.equal(CONFIG.monsters[h].element, 'Neutral');
    assert.ok(ROSTER.includes(h));
    for (const o of ['flameDragon', 'seaSerpent', 'forestGolem', 'ironKnight', 'shadowFiend']) {
      assert.equal(elementalMultiplier(h, o), 1); assert.equal(elementalMultiplier(o, h), 1);
    }
    assert.equal(enterCost({ type: h }, 'Water'), Infinity);
  }
  assert.ok(!ROSTER.includes('barricade'));
  assert.equal(CONFIG.monsters.bountyHunter.range, 4);
  assert.equal(CONFIG.monsters.bountyHunter.unitClass, 'ranger');
});

test('Scrap Barricade: adjacent empty tile, blocks movement and shots, destructible, max 1, not a monster', () => {
  const s = arena({ 'player-scrapper': [3, 5], 'player-flameDragon': [6, 6], 'enemy-bountyHunter': [3, 1] });
  const sc = U(s, 'player-scrapper'), bh = U(s, 'enemy-bountyHunter');
  assert.ok(abilityTargets(s, sc).some((t) => t.x === 3 && t.z === 4));
  assert.ok(canSee(s, bh, sc, 4), 'clear shot before');
  const ev = performAbility(s, sc, 3, 4);
  assert.equal(ev[0].id, 'barricade'); assert.equal(s.ap, 4);
  const b = U(s, ev[0].spawned);
  assert.ok(b && isProp(b) && b.alive && b.x === 3 && b.z === 4 && b.hp === CONFIG.monsters.barricade.hp);
  assert.equal(abilityBlocked(s, sc), 'used');
  assert.ok(!canSee(s, bh, sc, 4), 'barricade blocks the line of fire');
  assert.ok(!movableTiles(s, sc).some((m) => m.x === 3 && m.z === 4), 'cannot walk into it');
  assert.equal(movableTiles(s, b).length, 0); assert.equal(attackTargets(s, b).length, 0);
  assert.equal(monstersLeft(s, 'player'), 2, 'barricade is not a monster');
  // the enemy can knock it down
  endTurn(s);
  const before = b.hp;
  performAttack(s, bh, b, () => 0.99);
  assert.ok(b.hp < before);
  b.hp = 1; performAttack(s, bh, b, () => 0.99);
  assert.ok(!b.alive);
  assert.ok(canSee(s, bh, sc, 4));
  // max 1: building again removes the old one
  endTurn(s);
  const e1 = performAbility(s, sc, 2, 4)[0];
  endTurn(s); endTurn(s);
  const e2 = performAbility(s, sc, 4, 4)[0];
  assert.equal(e2.removed, e1.spawned);
  assert.equal(livingUnits(s, 'player').filter(isProp).length, 1);
});

test('wiping out the monsters wins even if a barricade stands', () => {
  const s = arena({ 'player-thug': [3, 3], 'enemy-scrapper': [3, 2] });
  const sc = U(s, 'enemy-scrapper');
  endTurn(s);
  performAbility(s, sc, 2, 2);
  endTurn(s);
  sc.hp = 1; performAttack(s, U(s, 'player-thug'), sc, () => 0.99);
  assert.equal(s.winner, 'player'); assert.equal(s.winReason, 'wipeout');
});

test('Contraband Stim: +40% ATK this turn for 10% max HP, gone next turn', () => {
  const s = arena({ 'player-thug': [3, 3], 'enemy-enforcerRecruit': [3, 2] });
  const t = U(s, 'player-thug'), e = U(s, 'enemy-enforcerRecruit');
  const base = previewDamage(s, t, e).normal;
  performAbility(s, t, 3, 3);
  assert.equal(s.ap, 5); assert.equal(t.hp, t.maxHp - Math.round(t.maxHp * 0.1));
  assert.ok(previewDamage(s, t, e).normal > base * 1.3, 'hits much harder');
  endTurn(s);
  assert.ok(!(t.status && t.status.stim));
  t.hp = 5; endTurn(s);
  assert.equal(abilityBlocked(s, t), 'hp', 'never stims himself to death');
});

test('Mark Target: +25% damage from all sources for 2 turns', () => {
  const s = arena({ 'player-bountyHunter': [3, 6], 'player-flameDragon': [4, 4], 'enemy-thug': [3, 2] });
  const bh = U(s, 'player-bountyHunter'), d = U(s, 'player-flameDragon'), th = U(s, 'enemy-thug');
  const base = previewDamage(s, d, th).normal;
  assert.ok(abilityTargets(s, bh).some((t) => t.unitId === th.id), 'range 4');
  performAbility(s, bh, 3, 2);
  assert.ok(th.status.mark);
  const marked = previewDamage(s, d, th).normal;
  assert.ok(marked >= Math.floor(base * 1.2) && marked > base);
  endTurn(s); assert.ok(th.status.mark, 'enemy turn: still marked');
  endTurn(s); assert.ok(th.status.mark, 'our next turn: still marked');
  endTurn(s); assert.ok(!th.status.mark, 'expired after 2 of our turns');
});

test('Shock Baton: heavy hit, no counter, target skips its next turn', () => {
  const s = arena({ 'player-enforcerRecruit': [3, 3], 'enemy-ironKnight': [3, 2] }, { player: TEAM, enemy: ['ironKnight', 'thug', 'scrapper', 'bountyHunter', 'enforcerRecruit'] });
  const r = U(s, 'player-enforcerRecruit'), k = U(s, 'enemy-ironKnight');
  const hp = r.hp;
  const ev = performAbility(s, r, 3, 2)[0];
  assert.equal(s.ap, 2);
  assert.ok(ev.hits[0].damage > 0 && ev.hits[0].stunned);
  assert.equal(r.hp, hp, 'no counter');
  endTurn(s);
  assert.ok(stunned(s, k));
  assert.equal(movableTiles(s, k).length, 0); assert.equal(attackTargets(s, k).length, 0);
  assert.equal(abilityBlocked(s, k), 'stunned');
  assert.equal(performMove(s, k, 4, 2), null);
  assert.equal(planAction(s, 'enemy').type, 'end');
  endTurn(s); endTurn(s);
  assert.ok(!stunned(s, k) && !(k.status && k.status.stun), 'acts again the turn after');
  assert.ok(movableTiles(s, k).length > 0);
});

test('enemy stuns the player: the player loses their next turn with that unit', () => {
  const s = arena({ 'player-thug': [3, 3], 'enemy-enforcerRecruit': [3, 2] });
  endTurn(s);
  performAbility(s, U(s, 'enemy-enforcerRecruit'), 3, 3);
  endTurn(s);
  const t = U(s, 'player-thug');
  assert.ok(stunned(s, t)); assert.equal(attackTargets(s, t).length, 0);
  endTurn(s); endTurn(s);
  assert.ok(!stunned(s, t)); assert.ok(attackTargets(s, t).length > 0);
});

test('unlocks: Scrapper / Thug recruited, Hunter at stage 2, Recruit at stage 3, dev unlocks all', () => {
  const p = createProfile(memStore());
  for (const h of HUMANS) assert.equal(p.earned(h), false, h);
  assert.equal(p.recruit('scrapper'), true); assert.equal(p.recruit('scrapper'), false);
  assert.ok(p.earned('scrapper')); assert.ok(!p.earned('thug'));
  assert.equal(p.recruit('bountyHunter'), false, 'ladder units cannot be recruited');
  p.clearStage(0); p.clearStage(1);
  assert.ok(p.earned('bountyHunter')); assert.ok(!p.earned('enforcerRecruit'));
  p.clearStage(2); assert.ok(p.earned('enforcerRecruit'));
  assert.ok(p.setTeam(['scrapper', 'bountyHunter', 'enforcerRecruit', 'flameDragon', 'ironKnight']));
  const store = memStore(); const q = createProfile(store); q.recruit('thug');
  assert.deepEqual(createProfile(store).recruits, ['thug']);
  const dev = createProfile(memStore(), { unlockAll: true });
  for (const h of HUMANS) assert.ok(dev.earned(h));
  assert.ok(p.unlockHint('thug').includes('Trader'));
});

test('AI plays full games with human teams without illegal moves, and uses every human ability', () => {
  const used = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const rng = mulberry32(seed);
    const s = createState({ map: seed % 2 ? 'random' : 'ashford', seed, teams: { player: TEAM, enemy: ['scrapper', 'thug', 'bountyHunter', 'enforcerRecruit', 'seaSerpent'] }, commanders: seed % 3 ? { player: 'cleo', enemy: 'kael' } : null });
    const play = (team) => (st) => {
      let guard = 0;
      while (!st.winner && st.turn === team && guard++ < 60) {
        const a = planAction(st, team, 'normal', rng);
        if (a.type === 'ability') used.add(unitById(st, a.unitId).type);
        if (a.type === 'end') break;
        // reuse the checked helper for one action
        playOne(st, a, rng);
      }
    };
    playGame(s, { player: play('player'), enemy: play('enemy') });
    assert.ok(s.winner, 'game finished ' + seed);
  }
  for (const h of HUMANS) assert.ok(used.has(h), 'AI used ' + h + "'s ability");
});
import { applyAction, assertInvariants } from './helpers.mjs';
function playOne(st, a, rng) { applyAction(st, a, rng); assertInvariants(st); }

// v2.101 (Justin: "he just kept spamming shock baton"): the AI used to stun the same victim every single turn.
test('the AI does not stun-lock one foe with the Shock Baton', () => {
  // A Recruit next to a Dragon it stunned last round: hitting (or anything else) beats stunning it again.
  const s = arena({ 'enemy-enforcerRecruit': [4, 4], 'player-flameDragon': [4, 5], 'player-thug': [0, 5] }), v = unitById(s, 'player-flameDragon');
  endTurn(s); assert.equal(s.turn, 'enemy');
  const plan = () => planAction(s, 'enemy', 'normal', () => 0.5);
  assert.equal(plan().type, 'ability', 'the first stun is a fine move');
  v.stunTurn = s.turnNumber - 1;
  assert.notEqual(plan().type, 'ability');
});
