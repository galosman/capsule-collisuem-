// v2.233 Sphinx & Bull (src/sphinxBull.js): two forms, two skills, Respect Us!, the ULT.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../src/quotaMode.js';
import { ROSTER, CONFIG, createState, endTurn, unitById, cfgOf, canTurn, performTurn, performAttack, performAbility, performMonsterUlt, performMove, movableTiles, abilityTargets, abilityBlocked, abilityDamage, second, hitCost, actionsLeft, squadCost, isValidTeam,
  randomTeam, monsterUltOf, mUltReady, mulberry32, tilesOf, cloneState } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { SPHINX_BULL, OVERDRIVE, PAIR } from '../src/sphinxBull.js';
import { forecastAbility } from '../src/forecast.js';
import { createProfile } from '../src/profile.js';
import { DEMO } from '../src/demo.js';
import { portraitOf } from '../src/portraits.js';
import { applyAction, assertInvariants, bonesGo } from './helpers.mjs';

const no = () => 0.999, FOES = ['ironKnight', 'forestGolem', 'seaSerpent', 'shadowFiend', 'flameDragon'], big = SPHINX_BULL.sphinxBullBig;
function start(at = {}, o = {}) {
  const s = createState({ teams: { player: ['sphinxBull', 'ironKnight', 'forestGolem', 'flameDragon'], enemy: FOES }, commanders: { player: 'therma', enemy: 'phattra' }, seed: 5, ...o });
  for (const r of s.board) r.fill('Plains'); s.units.forEach((u, i) => { if (!cfgOf(u).isSymbol) { u.x = i % 8; u.z = u.team === 'player' ? 7 : 0; } });
  for (const [id, [x, z]] of Object.entries(at)) Object.assign(unitById(s, id), { x, z }); s.ap = 9; return { s, u: unitById(s, 'player-sphinxBull') };
}
const next = (s) => { endTurn(s); endTurn(s); s.ap = 9; };

test('two slots, one tile, open in the free modes, not in Story mode, locked in the demo', () => {
  assert.ok(ROSTER.includes('sphinxBull')); assert.ok(!ROSTER.includes('sphinxBullBig')); assert.equal(squadCost('sphinxBull'), 2); assert.ok(isValidTeam(['sphinxBull', 'ironKnight', 'forestGolem', 'flameDragon']));
  const m = new Map(), store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; let story = false; const p = createProfile(store, { story: () => story });
  assert.ok(p.isUnlocked('sphinxBull')); story = true; assert.ok(!p.isUnlocked('sphinxBull')); assert.ok(createProfile(store, { demo: DEMO }).demoLocked('sphinxBull'));
  const { s, u } = start(); assert.equal(tilesOf(u).length, 1); performTurn(s, u); assert.equal(tilesOf(u).length, 1);
});
test('drawings: both forms borrow the story beast\'s, smaller, and both have a portrait', () => {
  const man = JSON.parse(fs.readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url)));
  assert.equal(man.sphinxBull.as, 'petBeast'); assert.equal(man.sphinxBullBig.as, 'petBeastBig'); assert.ok(man.sphinxBullBig.scale < 1); assert.equal(man.petBeastBig.loops.ult.n, 6);
  for (const t of ['sphinxBull', 'sphinxBullBig']) assert.ok(fs.existsSync(new URL('../' + portraitOf(t), import.meta.url)));
});
test('as pets: 1 AP attacks, no skill, no ULT', () => {
  const { s, u } = start({ 'player-sphinxBull': [3, 5], 'enemy-forestGolem': [3, 4] }); assert.equal(hitCost(u), 1); assert.equal(cfgOf(u).ability, undefined); assert.equal(monsterUltOf(u.type), null);
  performAttack(s, u, unitById(s, 'enemy-forestGolem'), no); assert.equal(s.ap, 8);
});
test('transforming: turn 1, free, no action, same share of health, for good', () => {
  const { s, u } = start(); u.hp = 50; assert.ok(canTurn(s, u)); const m = s.ult.player.meter, ev = performTurn(s, u);
  assert.equal(ev.to, 'sphinxBullBig'); assert.equal(u.hp, 70); assert.equal(u.maxHp, 140); assert.equal(s.ap, 9); assert.equal(actionsLeft(s, u), 2); assert.equal(s.ult.player.meter, m, 'gives no ULT charge'); assert.ok(!canTurn(s, u)); assert.equal(performTurn(s, u), null);
  for (let i = 0; i < 6; i++) next(s); assert.equal(u.type, 'sphinxBullBig');
  const t = start(); t.u.frozen = { by: 'enemy' }; assert.ok(!canTurn(t.s, t.u)); endTurn(t.s); delete t.u.frozen; assert.ok(!canTurn(t.s, t.u), 'only in their own turn');
});
test('Fetch This!: three tiles, everybody one tile back, a blocked one takes 2 more; once a turn; the forecast agrees', () => {
  const { s, u } = start({ 'player-sphinxBull': [3, 5], 'enemy-forestGolem': [3, 4], 'enemy-seaSerpent': [4, 4], 'enemy-ironKnight': [4, 3], 'player-ironKnight': [2, 4] }); performTurn(s, u);
  const a = unitById(s, 'enemy-forestGolem'), b = unitById(s, 'enemy-seaSerpent'), mine = unitById(s, 'player-ironKnight'), d = [a, b].map((f) => abilityDamage(s, u, f, big.ability.mult)), hp = [a.hp, b.hp, mine.hp];
  const t = abilityTargets(s, u).find((q) => q.lane.some((p) => p.x === 3 && p.z === 4)), f = forecastAbility(s, u, t.x, t.z); assert.deepEqual(f.pushes.map((p) => p.unitId), [a.id]); assert.deepEqual(f.crashed, [b.id]);
  const [ev] = performAbility(s, u, t.x, t.z); assert.equal(s.ap, 7); assert.deepEqual([a.x, a.z], [3, 3]); assert.deepEqual([b.x, b.z], [4, 4]); assert.equal(hp[0] - a.hp, d[0]); assert.equal(hp[1] - b.hp, d[1] + PAIR.crash); assert.equal(mine.hp, hp[2]); assert.equal(ev.hits.length, 2);
  assert.equal(abilityBlocked(s, u), 'used'); assert.equal(second(u, () => abilityBlocked(s, u)), null, 'the other skill is still there');
});
test('Fetch This! over an edge on Azurea = they fall', () => {
  const { s, u } = start({ 'player-sphinxBull': [3, 1], 'enemy-forestGolem': [3, 0] }); s.fall = true; s.units.forEach((o) => { if (o.z === 0 && o.id !== 'enemy-forestGolem' && !cfgOf(o).isSymbol) o.z = 6; }); performTurn(s, u);
  const g = unitById(s, 'enemy-forestGolem'), t = abilityTargets(s, u).find((q) => q.lane.some((p) => p.x === 3 && p.z === 0)); const [ev] = performAbility(s, u, t.x, t.z); assert.ok(!g.alive); assert.ok(ev.pushes[0].fell);
});
test('Two-Legs\' Leash: half damage from 3 tiles, 1 less move on their next turn only', () => {
  const { s, u } = start({ 'player-sphinxBull': [3, 5], 'enemy-forestGolem': [3, 2] }); performTurn(s, u); const g = unitById(s, 'enemy-forestGolem'), mv = cfgOf(g).move, hp = g.hp, want = second(u, () => abilityDamage(s, u, g, big.ability2.mult));
  assert.ok(second(u, () => abilityTargets(s, u)).length); const [ev] = performAbility(s, u, 3, 2, 's2'); assert.ok(ev.leashed); assert.equal(hp - g.hp, want); assert.equal(u.sk2, undefined);
  endTurn(s); assert.equal(cfgOf(g).move, mv - 1); endTurn(s); assert.equal(cfgOf(g).move, mv);
});
test('two skills and attacks share the two actions', () => {
  const { s, u } = start({ 'player-sphinxBull': [3, 5], 'enemy-forestGolem': [3, 4] }); performTurn(s, u); assert.ok(performAbility(s, u, 3, 4, 's2')); const t = abilityTargets(s, u)[0]; assert.ok(performAbility(s, u, t.x, t.z)); assert.equal(actionsLeft(s, u), 0);
  assert.equal(performAttack(s, u, unitById(s, 'enemy-forestGolem'), no), null);
});
test('Respect Us!: the first one each turn who hits from the next tile loses 5, not when frozen, not as pets', () => {
  const at = { 'player-sphinxBull': [3, 5], 'enemy-forestGolem': [3, 4], 'enemy-flameDragon': [4, 4] }, { s, u } = start(at); performTurn(s, u); endTurn(s); s.ap = 9;
  const g = unitById(s, 'enemy-forestGolem'), d = unitById(s, 'enemy-flameDragon'), hp = [g.hp, d.hp], ev = performAttack(s, g, u, no); assert.equal(hp[0] - g.hp, PAIR.bite); assert.ok(ev.some((e) => e.respect)); performAttack(s, d, u, no); assert.equal(d.hp, hp[1]);
  const p = start(at); endTurn(p.s); p.s.ap = 9; const q = unitById(p.s, 'enemy-forestGolem'), h = q.hp; performAttack(p.s, q, p.u, no); assert.equal(q.hp, h);
});
test('Overdrive: 22 to everybody in the 3x3, thrown back, burning twice; the commander is only hit; once a fight', () => {
  const { s, u } = start({ 'player-sphinxBull': [3, 5], 'enemy-forestGolem': [3, 4], 'enemy-seaSerpent': [6, 1] }); performTurn(s, u); assert.ok(!mUltReady(s, 'player')); s.ult.player.meter = OVERDRIVE.charge;
  const g = unitById(s, 'enemy-forestGolem'), c = s.units.find((o) => o.team === 'enemy' && cfgOf(o).isSymbol); Object.assign(c, { x: 4, z: 4 }); const hp = [g.hp, c.hp];
  const ev = performMonsterUlt(s, u, 3, 5); assert.ok(ev); assert.equal(hp[0] - g.hp, 22); assert.ok(hp[1] - c.hp >= 15); assert.deepEqual([g.x, g.z], [3, 3]); assert.deepEqual([c.x, c.z], [4, 4]); assert.ok(!c.burn); assert.ok(g.burn);
  const a = g.hp; endTurn(s); assert.equal(a - g.hp, PAIR.burn); endTurn(s); endTurn(s); assert.equal(a - g.hp, 2 * PAIR.burn); endTurn(s); endTurn(s); assert.equal(a - g.hp, 2 * PAIR.burn); assert.equal(performMonsterUlt(s, u, 3, 5), null);
});
test('the computer fields them, transforms, uses everything, whole fights without an illegal step', () => {
  let seen = false; for (let i = 0; i < 300 && !seen; i++) seen = randomTeam(5, mulberry32(i)).includes('sphinxBull'); assert.ok(seen); const did = {};
  for (let i = 0; i < 14; i++) {
    const rng = mulberry32(90 + i), team = ['sphinxBull', 'ironKnight', 'flameDragon', 'thug'], s = createState({ seed: i, teams: { player: team, enemy: team }, commanders: { player: 'kael', enemy: 'cleo' } });
    for (let n = 0; n < 60 && !s.winner; n++) { for (let g = 0; g < 40 && !s.winner; g++) { const a = planAction(s, s.turn, 'normal', rng); if (!a || a.type === 'end') break; const w = unitById(s, a.unitId || a.attackerId); if (w && /^sphinx/.test(w.type)) { const k = a.type + (a.how || ''); did[k] = (did[k] || 0) + 1; } assert.ok(applyAction(s, a, rng) !== false, a.type); assertInvariants(s); } if (!s.winner) { bonesGo(s); endTurn(s); } }
  }
  for (const k of ['turn', 'attack', 'ability', 'abilitys2', 'mult']) assert.ok(did[k], k + ' ' + JSON.stringify(did));
});
