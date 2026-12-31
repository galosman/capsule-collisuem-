// v2.218 Valen, First Maiden and Former King Cassius as playable characters (src/deadKing.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/quotaMode.js';
import { CONFIG, ROSTER, createState, endTurn, unitById, livingUnits, raiseRest, performAttack, performAbility, abilityTargets, abilityBlocked, performMonsterUlt, mUltBlocked, mUltReady, mUltCharged, monsterUltOf, callable, fallenWait, risingNow, fallenOf, isBones, monstersLeft, wakeBones, squadCost, isValidTeam, randomTeam, mulberry32 } from '../src/rules.js';
import { planAction, boneStep } from '../src/ai.js';
import { canHold } from '../src/objectives.js';
import { subBlocked } from '../src/safeZone.js';
import { DEAD_KINGS } from '../src/deadKing.js';
import { createProfile } from '../src/profile.js';
import { DEMO } from '../src/demo.js';
import { applyAction, assertInvariants, bonesGo } from './helpers.mjs';

const KINGS = ['valen', 'firstMaiden', 'cassius'];
const start = (player = [...KINGS, 'ironKnight'], o = {}) => { const s = createState({ teams: { player, enemy: ['ironKnight', 'forestGolem', 'seaSerpent', 'shadowFiend', 'flameDragon'] }, commanders: { player: 'cleo', enemy: 'therma' }, seed: 5, ...o }); s.board = s.board.map((r) => r.map(() => 'Plains')); s.ap = 9; return s; };
const P = (s, t) => unitById(s, 'player-' + t), next = (s) => { endTurn(s); endTurn(s); s.ap = 9; };
const kill = (s, u) => { const e = livingUnits(s, u.team === 'player' ? 'enemy' : 'player').find((f) => !CONFIG.monsters[f.type].isSymbol); const at = [e.x, e.z]; e.x = u.x; e.z = u.z - 1; for (const k of ['acted', 'attackedAt', 'cameIn', 'status']) delete e[k]; u.hp = 1; const t = s.turn; s.turn = e.team; const ap = s.ap; s.ap = 9; assert.ok(performAttack(s, e, u, () => 0.5), 'the blow lands'); s.turn = t; s.ap = ap; [e.x, e.z] = at; };

test('all three are open to everybody, Valen takes two slots, only he has an ULT', () => {
  for (const t of KINGS) assert.ok(ROSTER.includes(t));
  assert.deepEqual(KINGS.map(squadCost), [2, 1, 1]); assert.deepEqual(KINGS.map((t) => !!monsterUltOf(t)), [true, false, false]);
  assert.ok(isValidTeam([...KINGS, 'ironKnight']));
  const m = new Map(), store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
  let story = false; const p = createProfile(store, { story: () => story }); for (const t of KINGS) assert.ok(p.isUnlocked(t)); story = true; for (const t of KINGS) assert.ok(!p.isUnlocked(t), 'not in Story mode');
  const d = createProfile(store, { demo: DEMO }); for (const t of KINGS) assert.ok(d.demoLocked(t), 'in the full game');
});
test('Cassius: Arrow Reign is his move, and his plain numbers are lower than they were (118 / 27 / 20)', () => { const c = DEAD_KINGS.cassius; assert.equal(c.ability.id, 'arrowReign'); assert.equal(c.ability.cost, 3); assert.ok(c.hp < 118 && c.atk < 27 && c.def < 20); assert.doesNotMatch(c.trait, /still to come/); });

test('Raise the Dead: a tile next to him, two at most, once a turn, they go by themselves', () => {
  const s = start(), v = P(s, 'valen'); Object.assign(v, { x: 3, z: 4 });
  const spots = abilityTargets(s, v); assert.ok(spots.length && spots.every((t) => Math.max(Math.abs(t.x - 3), Math.abs(t.z - 4)) === 1));
  const at = spots[0], [ev] = performAbility(s, v, at.x, at.z), b = unitById(s, ev.ids[0]);
  assert.ok(isBones(b) && b.x === at.x && b.z === at.z); assert.equal(s.ap, 8, 'summoning is 1 AP'); assert.equal(v.acted, undefined, 'no action either'); assert.equal(abilityBlocked(s, v), 'rest'); assert.equal(raiseRest(s, v), 2);
  assert.ok(!canHold(s, b), 'holds no circle'); assert.equal(monstersLeft(s, 'player'), 4); s.subs = { cost: 1, at: {} }; assert.equal(subBlocked(s, b), 'off'); delete s.subs;
  wakeBones(s, 'player'); assert.ok(boneStep(s, 'player'), 'on the very turn it rose'); for (const u of s.units) delete u.free;
  next(s); assert.equal(abilityBlocked(s, v), 'rest', 'every second turn'); next(s); s.ap = 0; assert.equal(abilityBlocked(s, v), 'ap'); s.ap = 9; assert.equal(abilityBlocked(s, v), null); const t2 = abilityTargets(s, v)[0]; performAbility(s, v, t2.x, t2.z); const z = b.z, ap = s.ap;
  bonesGo(s, () => 0.5); assert.ok(b.z !== z || b.x !== at.x, 'it walks'); assert.equal(s.ap, ap, 'for free');
  next(s); next(s); assert.equal(abilityBlocked(s, v), 'max');
});

test('his ULT brings fallen teammates back: they wait until it is full, then two turns; skeletons alone never use it up', () => {
  const s = start(), v = P(s, 'valen'), k = P(s, 'ironKnight'), c = P(s, 'cassius'); Object.assign(v, { x: 3, z: 4 }); Object.assign(k, { x: 0, z: 5 }); Object.assign(c, { x: 7, z: 5 });
  s.ult.player.meter += 200; assert.ok(mUltCharged(s, v)); assert.equal(mUltBlocked(s, v), 'nobody down');
  kill(s, k); assert.ok(callable(s, k)); assert.ok(fallenOf(s, 'player').includes(k)); assert.equal(mUltBlocked(s, v), null); assert.ok(mUltReady(s, 'player'));
  const ev = performMonsterUlt(s, v, v.x, v.z); assert.deepEqual(ev.ids, [k.id]); assert.ok(k.alive && k.hp === Math.ceil(k.maxHp / 2)); assert.ok(Math.max(Math.abs(k.x - 3), Math.abs(k.z - 4)) <= 3); assertInvariants(s);
  s.ult.player.meter += 500; kill(s, c); assert.ok(!callable(s, c), 'once per fight');
  const s2 = start(), k2 = P(s2, 'ironKnight'); s2.ult.player.meter += 500; kill(s2, k2); next(s2); next(s2); next(s2); assert.ok(!callable(s2, k2), 'too late');
  // v2.230: fell long before the ULT was full
  const s3 = start(), v3 = P(s3, 'valen'), k3 = P(s3, 'ironKnight'), c3 = P(s3, 'cassius'); s3.ult.player.meter = 0; kill(s3, k3); assert.ok(callable(s3, k3) && fallenWait(s3, k3)); for (let i = 0; i < 5; i++) next(s3); assert.ok(callable(s3, k3), 'still waiting');
s3.ap = 9; const t = abilityTargets(s3, v3)[0], b = unitById(s3, performAbility(s3, v3, t.x, t.z)[0].ids[0]); kill(s3, b); s3.ult.player.meter += 300; assert.ok(!fallenWait(s3, k3) && mUltBlocked(s3, v3) === null);
  assert.deepEqual(risingNow(s3, v3).map((r) => r.id), [k3.id, b.id], 'teammates first, the skeleton comes along'); assert.ok(!k3.alive, 'only looked');
  next(s3); assert.ok(callable(s3, k3), 'second turn'); next(s3); assert.ok(!callable(s3, k3), 'then it is too late');
b.fell = 2; assert.equal(mUltBlocked(s3, v3), 'nobody down', 'not for skeletons alone'); kill(s3, c3); assert.equal(mUltBlocked(s3, v3), null);
  const s4 = start(), k4 = P(s4, 'ironKnight'); s4.ult.player.meter = 0; kill(s4, k4); kill(s4, P(s4, 'valen')); assert.ok(!callable(s4, k4), 'nobody left to call'); next(s4); next(s4); next(s4); assert.ok(!k4.fell);
});

test('First Maiden serves Valen; without him you choose', () => {
  const s = start(), m = P(s, 'firstMaiden'), v = P(s, 'valen'); Object.assign(m, { x: 3, z: 5 }); Object.assign(v, { x: 3, z: 4 }); Object.assign(P(s, 'cassius'), { x: 4, z: 5 });
  assert.deepEqual(abilityTargets(s, m).map((t) => t.unitId), [v.id]); kill(s, v);
  const ids = abilityTargets(s, m).map((t) => t.unitId); assert.ok(ids.includes('player-cassius') && ids.length >= 1 && !ids.includes(m.id) && !ids.includes('player-symbol'));
  const c = P(s, 'cassius'); c.hp = 60; assert.ok(performAbility(s, m, c.x, c.z)); assert.equal(c.hp, 74); assert.equal(s.ap, 9); assert.equal(abilityBlocked(s, m), 'used');
});

test('the computer plays them: skeletons, the revive ULT, the lantern, whole fights without an illegal step', () => {
  const did = {};
  for (let i = 0; i < 16; i++) {
    const rng = mulberry32(60 + i), s = createState({ seed: i, squad: 5, teams: { player: [...KINGS, 'ironKnight'], enemy: [...KINGS, 'flameDragon'] }, commanders: { player: 'kael', enemy: 'cleo' }, map: ['classic', 'khemet', 'ashford', 'azurea'][i % 4] });
    for (let t = 0; t < 120 && !s.winner; t++) { const who = s.turn; for (let g = 0; g < 60 && !s.winner && s.turn === who; g++) { const a = planAction(s, who, 'normal', rng), u = unitById(s, a.unitId); if (u) did[u.type + ':' + a.type] = 1; if (!applyAction(s, a, rng)) break; assertInvariants(s); } bonesGo(s, rng); if (!s.winner) endTurn(s); }
    assert.ok(s.winner);
  }
  for (const k of ['valen:ability', 'valen:mult', 'firstMaiden:ability', 'boneSoldier:move']) assert.ok(did[k], k);
});
test('random squads can hold them, never the boss versions', () => {
  const seen = new Set(); for (let i = 0; i < 300; i++) for (const t of randomTeam(6, mulberry32(i))) seen.add(t);
  for (const t of KINGS) assert.ok(seen.has(t)); for (const t of ['valenBoss', 'undeadMaiden', 'undeadCassius', 'boneSoldier', 'thermaFire', 'thermaIce']) assert.ok(!seen.has(t));
});
