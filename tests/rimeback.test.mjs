// v2.31 Rimeback: Glacier Wall (3-tile ice wall, freezes water, melts after 2 enemy turns, Fire melts it faster).
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG, createState, unitById, performAbility, abilityTargets, abilityBlocked, previewDamage, movableTiles, attackTargets,
  endTurn, monstersLeft, ROSTER, canSee, livingUnits, isProp, mulberry32
} from '../src/rules.js';
import { wallLine, cageRing } from '../src/wallMonsterData.js';
import { playGame, playAiTurn, applyAction } from './helpers.mjs';
import { planAction } from '../src/ai.js';

const TEAM = ['rimeback', 'bountyHunter', 'flameDragon', 'seaSerpent', 'forestGolem'];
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

test('Rimeback is a playable Water monster; the ice wall is a prop, not in the roster', () => {
  assert.ok(ROSTER.includes('rimeback'));
  assert.ok(!ROSTER.includes('iceWall'));
  assert.equal(CONFIG.monsters.rimeback.element, 'Water');
  assert.equal(CONFIG.monsters.rimeback.ability.cost, 3);
  assert.deepEqual(wallLine(3, 5, [0, -1]), [{ x: 2, z: 4 }, { x: 3, z: 4 }, { x: 4, z: 4 }]);
  assert.deepEqual(wallLine(3, 5, [1, 0]), [{ x: 4, z: 4 }, { x: 4, z: 5 }, { x: 4, z: 6 }]);
});

test('Glacier Wall: 3 blocks in a line, blocks movement and shots, max 1 wall, not monsters', () => {
  const s = arena({ 'player-rimeback': [3, 5], 'player-flameDragon': [6, 6], 'enemy-bountyHunter': [3, 1] });
  const r = U(s, 'player-rimeback'), bh = U(s, 'enemy-bountyHunter');
  const tg = abilityTargets(s, r).filter((t) => t.dir && t.dir[0] === 0 && t.dir[1] === -1);
  assert.equal(tg.length, 3);
  assert.ok(canSee(s, bh, r, 4));
  const ev = performAbility(s, r, 3, 4)[0];
  assert.equal(ev.id, 'glacierWall'); assert.equal(s.ap, 3);
  assert.equal(ev.spawnedAll.length, 3);
  const walls = ev.spawnedAll.map((id) => U(s, id));
  assert.deepEqual(walls.map((w) => [w.x, w.z]), [[2, 4], [3, 4], [4, 4]]);
  for (const w of walls) { assert.ok(isProp(w) && w.alive && w.hp === CONFIG.monsters.iceWall.hp); assert.equal(movableTiles(s, w).length, 0); assert.equal(attackTargets(s, w).length, 0); }
  assert.equal(abilityBlocked(s, r), 'used');
  assert.ok(!canSee(s, bh, r, 4), 'wall blocks the line of fire');
  assert.ok(!movableTiles(s, r).some((m) => m.z === 4 && m.x >= 2 && m.x <= 4), 'cannot walk into it');
  assert.equal(monstersLeft(s, 'player'), 2);
  // building again shatters the old wall
  endTurn(s); endTurn(s);
  const ev2 = performAbility(s, r, 3, 6)[0];
  assert.deepEqual(ev2.removed.sort(), ev.spawnedAll.slice().sort());
  assert.equal(livingUnits(s, 'player').filter(isProp).length, 3);
});

test('Glacier Wall skips blocked tiles, needs 2 free tiles, and can freeze water', () => {
  const s = arena({ 'player-rimeback': [0, 5], 'player-flameDragon': [1, 4] });
  const r = U(s, 'player-rimeback');
  s.board[4][0] = 'Water';
  // north wall = (-1,4) out of bounds, (0,4) water, (1,4) dragon -> only 1 tile: not offered
  assert.ok(!abilityTargets(s, r).some((t) => t.dir && t.dir[1] === -1));
  U(s, 'player-flameDragon').x = 6;
  const north = abilityTargets(s, r).filter((t) => t.dir && t.dir[1] === -1);
  assert.equal(north.length, 2);
  assert.ok(north.some((t) => t.x === 0 && t.z === 4), 'water tile can be frozen');
  s.board[4][1] = 'Pillar';
  assert.ok(!abilityTargets(s, r).some((t) => t.dir && t.dir[1] === -1), 'obstacles are skipped');
});

test('walls melt after 2 enemy turns; Fire melts them faster', () => {
  const s = arena({ 'player-rimeback': [3, 5], 'enemy-flameDragon': [3, 2], 'enemy-seaSerpent': [6, 1] });
  const r = U(s, 'player-rimeback');
  const ids = performAbility(s, r, 3, 4)[0].spawnedAll;
  const w = U(s, ids[1]);
  const fire = previewDamage(s, U(s, 'enemy-flameDragon'), w).normal, water = previewDamage(s, U(s, 'enemy-seaSerpent'), w).normal;
  assert.ok(fire > water * 1.2, 'fire ' + fire + ' vs water ' + water);
  let ev = endTurn(s);                       // enemy turn 1
  assert.ok(w.alive);
  ev = endTurn(s);                           // player again
  assert.ok(w.alive && !ev.some((e) => e.type === 'melt'));
  endTurn(s);                                // enemy turn 2
  ev = endTurn(s);                           // player: melts
  const melt = ev.find((e) => e.type === 'melt');
  assert.ok(melt && melt.ids.length === 3);
  assert.ok(ids.every((id) => !U(s, id).alive));
});

test('AI raises a wall to cover its team from a sniper', () => {
  const s = arena({ 'enemy-rimeback': [3, 2], 'enemy-forestGolem': [3, 1], 'player-bountyHunter': [3, 6], 'player-flameDragon': [7, 7] });
  s.turn = 'enemy'; s.ap = 6;
  const rng = mulberry32(3), seen = [];
  for (let i = 0; i < 12 && s.turn === 'enemy'; i++) {
    const a = planAction(s, 'enemy', 'normal', rng); seen.push(a.type + (a.unitId ? ':' + a.unitId : ''));
    if (a.type === 'end' || !applyAction(s, a, rng)) break;
  }
  assert.ok(seen.includes('ability:enemy-rimeback'), seen.join(' '));
  assert.ok(livingUnits(s, 'enemy').some((w) => w.type === 'iceWall'));
});

test('AI-vs-AI matches with Rimeback on both sides finish legally', () => {
  for (const seed of [1, 2, 3]) {
    const s = createState({ teams: { player: TEAM, enemy: TEAM }, seed });
    const rng = mulberry32(seed);
    playGame(s, { player: (st) => playAiTurn(st, 'player', 'normal', rng), enemy: (st) => playAiTurn(st, 'enemy', 'normal', rng) });
    assert.ok(s.winner, 'seed ' + seed + ' finished');
  }
});

/* ---- Ice Cage (Justin: "make a wall or enclose people in it") ---- */
const cageOn = (s, r, id) => abilityTargets(s, r).find((t) => t.cage === id);

test('Ice Cage: every free tile around the person freezes, thin ice, one skill with the wall', () => {
  assert.equal(cageRing([{ x: 3, z: 3 }]).length, 8);
  assert.equal(cageRing([{ x: 3, z: 3 }, { x: 4, z: 3 }]).length, 10);
  const s = arena({ 'player-rimeback': [3, 5], 'enemy-flameDragon': [3, 2] }), r = U(s, 'player-rimeback'), d = U(s, 'enemy-flameDragon');
  s.board[1][2] = 'Water'; s.board[1][3] = 'Pillar';
  const ev = performAbility(s, r, 3, 2)[0];
  assert.equal(ev.caged, d.id); assert.equal(ev.spawnedAll.length, 7, 'water freezes, the pillar stays');
  assert.ok(ev.spawnedAll.every((id) => U(s, id).hp === 10 && U(s, id).cage === d.id));
  assert.equal(abilityBlocked(s, r), 'used', 'a wall or a cage, not both');
  endTurn(s);
  assert.equal(movableTiles(s, d).length, 0, 'not even a flyer gets out');
  assert.ok(attackTargets(s, d).every(isProp));
});

test('one good hit opens the cage: everybody with 15 ATK or more', () => {
  for (const type of ROSTER.filter((t) => CONFIG.monsters[t].atk >= 15)) {
    const s = arena({ 'player-rimeback': [3, 5], 'enemy-flameDragon': [3, 2] }), d = U(s, 'enemy-flameDragon');
    const w = U(s, performAbility(s, U(s, 'player-rimeback'), 3, 2)[0].spawnedAll[0]);
    assert.ok(previewDamage(s, { ...d, type, id: 'x' }, w).normal >= w.hp, type);
  }
});

test('who can be caged: friends, foes and the own Commander, not the enemy Commander, itself or anyone far away', () => {
  const s = arena({ 'player-rimeback': [3, 5], 'player-forestGolem': [5, 5], 'enemy-flameDragon': [3, 1], 'enemy-seaSerpent': [4, 3] });
  const own = livingUnits(s, 'player').find((u) => CONFIG.monsters[u.type].isSymbol), foe = livingUnits(s, 'enemy').find((u) => CONFIG.monsters[u.type].isSymbol);
  own.x = 1; own.z = 6; foe.x = 6; foe.z = 6;
  const r = U(s, 'player-rimeback');
  assert.ok(cageOn(s, r, own.id) && cageOn(s, r, 'player-forestGolem') && cageOn(s, r, 'enemy-seaSerpent'));
  assert.ok(!cageOn(s, r, foe.id) && !cageOn(s, r, r.id) && !cageOn(s, r, 'enemy-flameDragon'));
  // ice around the base: a melee foe can't reach it, a shooter has no line
  performAbility(s, r, 1, 6); endTurn(s);
  const d = U(s, 'enemy-seaSerpent'); d.x = 3; d.z = 6;
  assert.ok(!attackTargets(s, d).includes(own));
});

test('the computer breaks out of a cage instead of waiting for it to melt', () => {
  for (const type of ['flameDragon', 'seaSerpent', 'bountyHunter']) {
    const s = arena({ 'player-rimeback': [3, 6], ['enemy-' + type]: [3, 3] }), rng = mulberry32(5);
    assert.ok(performAbility(s, U(s, 'player-rimeback'), 3, 3)); endTurn(s); s.ap = 6;
    const a = planAction(s, 'enemy', 'normal', rng);
    assert.equal(a.type, 'attack', type); assert.ok(applyAction(s, a, rng));
    assert.ok(movableTiles(s, U(s, 'enemy-' + type)).length || attackTargets(s, U(s, 'enemy-' + type)).some((u) => !isProp(u)), type + ' is out');
  }
});

test('the computer freezes somebody on the way to its base', () => {
  const s = arena({ 'enemy-rimeback': [4, 2], 'player-flameDragon': [4, 4], 'player-forestGolem': [0, 5] });
  const own = livingUnits(s, 'enemy').find((u) => CONFIG.monsters[u.type].isSymbol); own.x = 6; own.z = 1;
  s.turn = 'enemy'; s.ap = 3;
  const a = planAction(s, 'enemy', 'normal', mulberry32(2));
  assert.equal(a.type, 'ability'); assert.ok(performAbility(s, U(s, 'enemy-rimeback'), a.x, a.z)[0].caged);
});

test('a broken cage can be closed again: the old ice shatters first', () => {
  const s = arena({ 'player-rimeback': [3, 6], 'player-forestGolem': [0, 6], 'enemy-flameDragon': [3, 3] }), r = U(s, 'player-rimeback');
  const old = performAbility(s, r, 3, 3)[0].spawnedAll; endTurn(s); endTurn(s);
  const ev = performAbility(s, r, 3, 3)[0];
  assert.equal(ev.spawnedAll.length, 8); assert.deepEqual(ev.removed.sort(), old.sort());
  assert.equal(livingUnits(s, 'player').filter(isProp).length, 8);
});
