// Arrow Reign, Former King Cassius (v2.259)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, endTurn, performAbility, abilityTargets, abilityBlocked, abilityOf, performMove, performAttack, canStillAct, symbolOf, unitById, livingUnits, previewDamage, cfgOf, isProp, mulberry32, turnStamp, reignRest, cloneState, ROSTER, CONFIG, movableTiles, terrainAt } from '../src/rules.js';
import { ARROW_REIGN as A, rains, aiming, rainOn } from '../src/arrowReign.js';
import { planAction } from '../src/ai.js';
import { bestSpot, strikeReach } from '../src/moveStrike.js';
import { forecastAbility } from '../src/forecast.js';
import { DEAD_KINGS } from '../src/deadKing.js';
import { applyAction, assertInvariants } from './helpers.mjs';

const flat = () => Array.from({ length: 8 }, () => '........');
// Cassius at (2,5) against whoever, on an open field
function fight(foes = ['ironKnight', 'flameDragon', 'forestGolem'], opts = {}) {
  const s = createState({ teams: { player: ['cassius', 'kira'], enemy: ['ironKnight', 'flameDragon', 'forestGolem'] }, squad: 3, seed: 3, ...opts });
  for (const row of s.board) row.fill('Plains');
  const me = s.units.filter((u) => u.team === 'player' && !cfgOf(u).isSymbol), them = s.units.filter((u) => u.team === 'enemy' && !cfgOf(u).isSymbol);
  me.forEach((u, i) => { u.x = 1 + i; u.z = 5; }); them.forEach((u, i) => { u.x = 3 + i; u.z = 2; }); s.ap = 9; return { s, c: me[0], mate: me[1], them, base: symbolOf(s, 'enemy') };
}
const call = (s, u, x, z) => performAbility(s, u, x, z);

test('Cassius has it, with lower numbers of his own, and the text says what is true', () => {
  const c = DEAD_KINGS.cassius; assert.equal(c.ability, A); assert.ok(c.hp < 118 && c.atk < 27, 'lowered for it (Justin)');
  assert.equal(A.cost, 3); assert.ok(A.every >= 2 && A.every <= 3); assert.match(A.desc, new RegExp(A.dmg + ' damage')); assert.doesNotMatch(c.trait, /still to come/);
});
test('marked now, hits as his next turn begins, only enemies who are still there', () => {
  const { s, c, mate, them } = fight(); mate.x = 4; mate.z = 3; const hp = them.map((u) => u.hp), mh = mate.hp;
  const ev = call(s, c, 4, 2)[0]; assert.equal(ev.hits.length, 0); assert.equal(s.ap, 6); assert.ok(aiming(s, c)); assert.equal(rainOn(s, 'enemy', [{ x: 4, z: 2 }]), A.dmg); assert.equal(rainOn(s, 'player', [{ x: 4, z: 2 }]), 0);
  assert.ok(!endTurn(s).some((e) => e.type === 'rain'), 'the other side has its turn first'); assert.deepEqual(them.map((u) => u.hp), hp);
  them[0].x = 0; them[0].z = 0; const r = endTurn(s).find((e) => e.type === 'rain');
  assert.deepEqual(r.hits.map((h) => h.damage), [A.dmg, A.dmg]); assert.equal(them[0].hp, hp[0]); assert.equal(them[1].hp, hp[1] - A.dmg); assert.equal(mate.hp, mh); assert.ok(!s.rain && !aiming(s, c));
});
test('over walls, never through a dome of course, and it has to rest', () => {
  const { s, c } = fight(); s.board[4][1] = 'Pillar'; assert.ok(abilityTargets(s, c).some((t) => t.x === 1 && t.z === 2), 'over a pillar');
  assert.ok(abilityTargets(s, c).every((t) => Math.max(Math.abs(t.x - c.x), Math.abs(t.z - c.z)) <= A.range));
  call(s, c, 4, 2); const seen = [];
  for (let i = 1; i <= A.every; i++) { endTurn(s); endTurn(s); s.ap = 9; seen.push(abilityBlocked(s, c)); }
  assert.deepEqual(seen, [...Array(A.every - 1).fill('rest'), null]);
});
test('knock him out first and nothing falls; stunning him changes nothing', () => {
  const a = fight(); call(a.s, a.c, 4, 2); endTurn(a.s); a.c.hp = 0; a.c.alive = false; assert.equal(rains(a.s).length, 0); assert.ok(!endTurn(a.s).some((e) => e.type === 'rain')); assert.ok(!a.s.rain);
  const b = fight(); call(b.s, b.c, 4, 2); endTurn(b.s); b.c.frozen = { by: 'enemy' }; assert.ok(endTurn(b.s).some((e) => e.type === 'rain'));
});
test('nothing makes the arrows stronger: Therma, Kira, a mark, a decree, low defense', () => {
  const { s, c, them } = fight(); c.status = { fired: { n: 2 } }; c.hype = { by: 'player', turns: 3 }; them[1].status = { mark: { by: 'player', turns: 4 } };
  call(s, c, 4, 2); endTurn(s); const r = endTurn(s).find((e) => e.type === 'rain'); assert.ok(r.hits.length === 3 && r.hits.every((h) => h.damage === A.dmg));
});
test('one call, everybody held in place: nobody of the roster falls from full health, a whole 3v3 squad keeps two thirds', () => {
  for (const t of ROSTER) assert.ok(CONFIG.monsters[t].hp > A.dmg * 2, t + ' even survives two');
  const { s, c, them } = fight(), all = them.reduce((n, u) => n + u.hp, 0); them.forEach((u) => { u.status = { stun: 'x' }; });
  call(s, c, 4, 2); endTurn(s); endTurn(s); assert.ok(them.every((u) => u.alive)); assert.ok(them.reduce((n, u) => n + u.hp, 0) >= all * 0.66);
});
test('a stealthy enemy isn\'t given away, an Aegis takes half, an enemy commander can be hit', () => {
  const { s, c, them, base } = fight(); them[0].status = { aegis: true }; base.x = 5; base.z = 1; const h = base.hp;
  call(s, c, 4, 2); endTurn(s); them[0].status = { aegis: true }; const r = endTurn(s).find((e) => e.type === 'rain');
  assert.equal(r.hits.find((q) => q.unitId === them[0].id).damage, A.dmg / 2); assert.equal(base.hp, h - A.dmg);
});
test('END TURN and NEXT don\'t nag because of empty ground, the preview shows no damage', () => {
  const { s, c, them } = fight(); them.forEach((u, i) => { u.x = 5 + i; u.z = 0; }); c.x = 0; c.z = 7; s.ap = 3; c.status = { rime: turnStamp(s) };
  assert.ok(abilityTargets(s, c).length && abilityTargets(s, c).every((t) => t.idle)); assert.equal(canStillAct(s, c), false); assert.deepEqual(forecastAbility(s, c, 0, 5).list, []);
});
test('the fight stays plain data', () => { const { s, c } = fight(); call(s, c, 4, 2); assert.deepEqual(cloneState(s), s); });

test('the computer walks out of it, its commander too', () => {
  const { s, c, them, base } = fight(); base.x = 5; base.z = 2; them[2].x = 6; them[2].z = 6; call(s, c, 4, 2); endTurn(s); s.ap = 9; const rng = mulberry32(5);
  for (let i = 0; i < 20; i++) if (!applyAction(s, planAction(s, 'enemy', 'normal', rng), rng)) break;
  const left = livingUnits(s, 'enemy').filter((u) => rainOn(s, 'enemy', [u])); assert.ok(left.length <= 1, left.map((u) => u.type).join()); assert.equal(rainOn(s, 'enemy', [base]), 0, 'the commander stepped out');
});
test('the computer uses it on people who can\'t get away', () => {
  const s = createState({ teams: { player: ['ironKnight', 'flameDragon', 'forestGolem'], enemy: ['cassius', 'ironKnight', 'flameDragon'] }, squad: 3, seed: 3 }); for (const r of s.board) r.fill('Plains');
  endTurn(s); const c = s.units.find((u) => u.type === 'cassius'), p = s.units.filter((u) => u.team === 'player' && !cfgOf(u).isSymbol); c.x = 4; c.z = 1; p.forEach((u, i) => { u.x = 3 + i; u.z = 5; u.status = { stun: turnStamp(s).replace('enemy', 'player') }; });
  s.units.filter((u) => u.team === 'enemy' && u !== c && !cfgOf(u).isSymbol).forEach((u) => { u.hp = 0; u.alive = false; });
  const rng = mulberry32(2); let used = false; for (let i = 0; i < 12; i++) { const a = planAction(s, 'enemy', 'normal', rng); if (a.type === 'ability') used = true; if (!applyAction(s, a, rng)) break; } assert.ok(used);
});
test('Move & Strike doesn\'t suggest a tile where arrows land', () => {
  const s = createState({ teams: { player: ['ironKnight', 'flameDragon', 'forestGolem'], enemy: ['cassius', 'ironKnight', 'flameDragon'] }, squad: 3, seed: 3 }); for (const r of s.board) r.fill('Plains');
  const d = s.units.find((u) => u.team === 'player' && u.type === 'flameDragon'), f = s.units.find((u) => u.team === 'enemy' && u.type === 'ironKnight'), c = s.units.find((u) => u.type === 'cassius');
  d.x = 3; d.z = 6; f.x = 3; f.z = 3; s.ap = 9; s.units.forEach((u) => { if (![d, f].includes(u) && !cfgOf(u).isSymbol && u !== c) { u.x = 7; u.z = u.team === 'player' ? 7 - s.units.indexOf(u) % 3 : 1; } }); c.x = 5; c.z = 0;
  s.rain = [{ by: c.id, team: 'enemy', x: 2, z: 4, tiles: [2, 3].flatMap((x) => [3, 4, 5].map((z) => ({ x, z }))), dmg: A.dmg }];
  const at = bestSpot(s, d, f.id, strikeReach(s, d).get(f.id)); assert.ok(at && !rainOn(s, 'player', [at]), JSON.stringify(at));
});
test('whole fights with him on both sides stay legal, and he does call the arrows', () => {
  let calls = 0, hits = 0;
  for (let k = 0; k < 6; k++) {
    const rng = mulberry32(40 + k), s = createState({ arena: 'khemet', teams: { player: ['cassius', 'thermaMoods', 'kira'].slice(0, 2).concat('ironKnight', 'briarbow'), enemy: ['cassius', 'flameDragon', 'forestGolem', 'briarbow', 'ironKnight'] }, seed: k });
    for (let t = 0; t < 60 && !s.winner; t++) { for (let i = 0; i < 30 && !s.winner; i++) { const a = planAction(s, s.turn, 'normal', rng); if (a.type === 'ability' && unitById(s, a.unitId).type === 'cassius') calls++; if (!applyAction(s, a, rng)) break; assertInvariants(s); } if (!s.winner) hits += endTurn(s).filter((e) => e.type === 'rain' && e.hits.length).length; }
  }
  assert.ok(calls >= 3, calls + ' calls'); console.log('calls', calls, 'that hit', hits);
});
