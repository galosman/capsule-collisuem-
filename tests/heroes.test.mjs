// v2.228 Kael, Seraphina, Orphan Man and Cleo as characters on the squad (src/heroes.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/quotaMode.js';
import { CONFIG, ROSTER, createState, endTurn, unitById, isValidTeam, squadCost, monsterUltOf, performAbility, abilityTargets, abilityBlocked, performMonsterUlt, performAttack, previewDamage, withoutLeader, heroCaught, stunned, hasBoost, teamSlots, livingUnits, performMove, movableTiles, thawed, cfgOf, halted, ultReady, mUltTargets } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { HERO_IDS, HEROES, HERO_ULTS2, crossDamage, personOf } from '../src/heroes.js';
import { COMMANDER_IDS } from '../src/commanders.js';
import { foeFor, freshRank } from '../src/ranked.js';
import { practiceState, addPiece } from '../src/practice.js';
import { createProfile } from '../src/profile.js';
import { applyAction, assertInvariants } from './helpers.mjs';

const FOES = ['ironKnight', 'forestGolem', 'seaSerpent', 'shadowFiend', 'flameDragon'];
const start = (hero, cmds = { player: 'therma', enemy: 'therma' }, rest = ['ironKnight', 'forestGolem', 'shadowFiend']) => { const s = createState({ teams: { player: [hero, ...rest], enemy: FOES }, commanders: cmds, seed: 3 }); s.board = s.board.map((r) => r.map(() => 'Plains')); s.ap = 9; return s; };
const P = (s, t) => unitById(s, 'player-' + t), E = (s, t) => unitById(s, 'enemy-' + t), put = (u, x, z) => Object.assign(u, { x, z });
const noCrit = () => 0.99;
const store = (o = {}) => { const m = new Map(); return createProfile({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }, o); };

test('all five are in the game with two slots and an ULT of their own', () => {
  assert.deepEqual(HERO_IDS.slice().sort(), ['cleo', 'kael', 'orphan', 'phattra', 'seraphina']);
  for (const t of HERO_IDS) { assert.ok(ROSTER.includes(t) && COMMANDER_IDS.includes(t)); assert.equal(squadCost(t), 2); assert.equal(monsterUltOf(t), HERO_ULTS2[t]); assert.match(HEROES[t].trait, /Can't be on the squad while/); }
  assert.ok(isValidTeam(['kael', 'cleo', 'ironKnight']));
});
test('whoever leads is never on the squad too, on either side; the other side may have them', () => {
  for (const t of HERO_IDS) {
    const s = createState({ teams: { player: [t, 'ironKnight', 'forestGolem', 'shadowFiend'], enemy: [t, 'ironKnight', 'forestGolem', 'shadowFiend'] }, commanders: { player: t, enemy: 'therma' } });
    assert.ok(!P(s, t)); assert.ok(E(s, t)); assert.equal(s.units.filter((u) => u.team === 'player' && !CONFIG.monsters[u.type].isSymbol).length, 5);
  }
  for (let n = 1; n <= 8; n++) if (n > 1) assert.equal(teamSlots(withoutLeader(['kael', ...FOES.slice(0, n - 2)], 'kael', n)), n);
});
test('the saved squad steps back while they lead and is back afterwards', () => {
  const p = store(); assert.ok(p.setCommander('therma')); const team = ['kael', 'ironKnight', 'forestGolem', 'shadowFiend']; assert.ok(p.setTeam(team));
  assert.ok(p.setTeamFor(3, ['kael', 'ironKnight']));
  p.setCommander('kael'); assert.ok(!p.team.includes('kael')); assert.equal(teamSlots(p.team), 5); assert.ok(!p.teamFor(3).includes('kael')); assert.equal(teamSlots(p.teamFor(3)), 3);
  assert.equal(p.setTeam(team), false); assert.equal(p.setTeamFor(3, ['kael', 'ironKnight']), false);
  p.setCommander('therma'); assert.deepEqual(p.team, team); assert.deepEqual(p.teamFor(3), ['kael', 'ironKnight']);
  assert.equal(p.setAvatar('kael'), false, 'their pictures stay a level reward');
  const st = store({ story: () => true }); for (const t of HERO_IDS) assert.ok(!st.isUnlocked(t), 'not in Story mode');
});
test('ranked opponents and practice keep to it as well', () => {
  const r = freshRank ? freshRank(5) : null; if (r) for (let n = 0; n < 120; n++) { const f = foeFor({ ...r, n, seed: n * 31 }); if (f.team) assert.ok(!f.team.includes(f.cmd)); }
  const s = practiceState({ cmds: { player: 'cleo', enemy: 'kael' }, lists: { player: ['cleo', 'ironKnight'], enemy: ['cleo'] } });
  assert.equal(s.units.filter((u) => u.type === 'cleo').length, 1); assert.equal(addPiece(s, 'cleo', 'player', 4, 4, true), null); assert.ok(addPiece(s, 'kael', 'player', 4, 4, true));
});
test('Clean Slate wipes an enemy and frees a friend, once a turn', () => {
  const s = start('seraphina'), u = put(P(s, 'seraphina'), 3, 4), f = put(E(s, 'forestGolem'), 3, 2), a = put(P(s, 'ironKnight'), 4, 4);
  f.status = { ward: { hp: 40, turns: 2 } }; f.hype = { by: 'enemy', turns: 2 }; assert.ok(hasBoost(f)); const hp = f.hp;
  assert.ok(abilityTargets(s, u).some((t) => t.x === 3 && t.z === 2)); const [ev] = performAbility(s, u, 3, 2); assert.ok(ev.wiped && !hasBoost(f) && f.hp < hp);
  assert.ok(abilityBlocked(s, u)); endTurn(s); endTurn(s); s.ap = 9;
  a.hp = 20; a.status = { mark: { by: 'enemy', turns: 2 } }; put(u, 3, 4); put(a, 4, 4); const [e2] = performAbility(s, u, 4, 4); assert.equal(a.hp, 32); assert.ok(e2.cleansed && !a.status.mark);
});
test('her first attack each turn is stronger', () => {
  const s = start('seraphina'), u = put(P(s, 'seraphina'), 3, 4), f = put(E(s, 'forestGolem'), 3, 3); f.hp = f.maxHp = 400;
  const one = previewDamage(s, u, f).normal; performAttack(s, u, f, noCrit); assert.ok(previewDamage(s, u, f).normal < one);
});
test('Orphan Man steps in once per enemy turn, close by, never below a quarter', () => {
  const s = start('orphan'), o = put(P(s, 'orphan'), 3, 5), a = put(P(s, 'shadowFiend'), 3, 4), f = put(E(s, 'ironKnight'), 3, 3), g = put(E(s, 'shadowFiend'), 4, 3);
  endTurn(s); s.ap = 9; const [hp, own] = [a.hp, o.hp]; performAttack(s, f, a, noCrit); assert.equal(a.hp, hp); assert.ok(o.hp < own);
  performAttack(s, g, a, noCrit); assert.ok(a.hp < hp, 'only the first one');
  endTurn(s); endTurn(s); s.ap = 9; o.hp = Math.ceil(o.maxHp * 0.25); const h2 = a.hp; put(f, 3, 3); performAttack(s, f, a, noCrit); assert.ok(a.hp < h2, 'too hurt');
});
const ult = (hero, x, z, prep, cmds) => { const s = start(hero, cmds), u = put(P(s, hero), 3, 5); prep && prep(s, u); s.ult.player.meter = 500; return { s, u, ev: performMonsterUlt(s, u, x, z) }; };
test('the four ULTs', () => {
  let r = ult('kael', 3, 3, (s, u) => { u.hp = 60; put(E(s, 'ironKnight'), 3, 1); put(E(s, 'forestGolem'), 5, 3); put(E(s, 'shadowFiend'), 4, 4); });
  assert.deepEqual(r.ev.hits.map((h) => h.unitId).sort(), ['enemy-forestGolem', 'enemy-ironKnight'], 'a cross'); assert.equal(r.ev.damage, crossDamage({ hp: 60, maxHp: r.u.maxHp }));
  r = ult('orphan', 3, 5); assert.equal(r.ev.units.length, 4); assert.ok(P(r.s, 'ironKnight').status.ward.hp === 25 && !unitById(r.s, 'player-symbol').status?.ward);
  r = ult('cleo', 3, 3, (s) => { put(E(s, 'ironKnight'), 3, 2); put(P(s, 'ironKnight'), 3, 4); }); assert.ok(P(r.s, 'ironKnight').hype && E(r.s, 'ironKnight').status.jam);
  assert.equal(performMonsterUlt(r.s, r.u, 3, 3), null, 'once');
});
test('Seraphina jumps in: 20 damage, no skills, no ULTs, weaker, until their next turn is over', () => {
  const full = {}, r = ult('seraphina', 3, 3, (s) => { put(E(s, 'forestGolem'), 3, 2); put(E(s, 'shadowFiend'), 4, 4); put(E(s, 'symbol'), 2, 2); put(E(s, 'ironKnight'), 5, 3); put(P(s, 'ironKnight'), 3, 4); s.ult.enemy.meter = 500; full.k = cfgOf(E(s, 'forestGolem')); full.hit = previewDamage(s, P(s, 'ironKnight'), E(s, 'forestGolem')).normal; }, { player: 'therma', enemy: 'kael' });
  const s = r.s, k = E(s, 'forestGolem'), f = E(s, 'shadowFiend'), sym = E(s, 'symbol');
  assert.ok(r.u.x === 3 && r.u.z === 3, 'she stays where she lands'); assert.deepEqual(r.ev.from, { x: 3, z: 5 });
  assert.deepEqual(r.ev.halted.slice().sort(), ['enemy-forestGolem', 'enemy-shadowFiend', 'enemy-symbol']); assert.equal(k.maxHp - k.hp, Math.round(HERO_ULTS2.seraphina.dmg * 0.9), '20, minus what commander Kael takes off'); assert.ok(!halted(E(s, 'ironKnight')) && !halted(P(s, 'ironKnight')));
  assert.equal(cfgOf(k).atk, Math.round(full.k.atk * 0.8)); assert.equal(cfgOf(k).def, Math.round(full.k.def * 0.8)); assert.equal(cfgOf(k).move, full.k.move); assert.ok(previewDamage(s, P(s, 'ironKnight'), k).normal > full.hit);
  endTurn(s); s.ap = 9; assert.equal(abilityBlocked(s, k), 'halted'); assert.equal(abilityTargets(s, k).length, 0); assert.ok(!ultReady(s, 'enemy'), 'their commander\'s ULT waits'); assert.ok(movableTiles(s, f).length > 0); assert.ok(performAttack(s, k, r.u, noCrit).length, 'normal attacks still work');
  endTurn(s); assert.ok(!halted(k) && !halted(f) && !halted(sym)); assert.equal(cfgOf(k).atk, full.k.atk);
});
test('commander Therma: her people shake the stop off at the start of their turn, like every other ailment', () => {
  const r = ult('seraphina', 3, 3, (s) => put(E(s, 'forestGolem'), 3, 2)), g = E(r.s, 'forestGolem'); assert.ok(halted(g)); endTurn(r.s); assert.ok(!halted(g));
});
test('Seraphina lands on free ground only, over people and walls, never out of a dome or off a string', () => {
  const s = start('seraphina'), u = put(P(s, 'seraphina'), 3, 5); put(E(s, 'ironKnight'), 3, 4); s.board[3][3] = 'Water'; s.board[4][4] = 'Pillar'; const has = (x, z) => mUltTargets(s, u).some((t) => t.x === x && t.z === z);
  assert.ok(has(3, 5) && has(3, 2) && !has(3, 4) && !has(3, 3) && !has(4, 4) && !has(3, 1)); u.status = { rime: 'x' }; assert.deepEqual(mUltTargets(s, u), [{ x: 3, z: 5 }]); delete u.status;
  const m = P(s, 'ironKnight'); m.status = { halt: '9:player' }; m.hp -= 5; put(m, 4, 5); s.ap = 9; assert.ok(performAbility(s, u, 4, 5)); assert.ok(!halted(m), 'Clean Slate takes it off');
});
test('grown Sera has it in her story fights, not against London Beak', () => { assert.equal(monsterUltOf('roadSera'), HERO_ULTS2.seraphina); assert.equal(monsterUltOf('huntSeraphina'), null); });
test('Phattra: harder after a run, Life-Bind, Life-Break freezes nobody twice in a row and never a commander', () => {
  let s = start('phattra'), u = put(P(s, 'phattra'), 3, 6), f = put(E(s, 'forestGolem'), 3, 3); const plain = previewDamage(s, u, f).normal; performMove(s, u, 3, 4); assert.ok(previewDamage(s, u, f).normal > plain * 1.2);
  assert.ok(!abilityTargets(s, u).some((t) => t.unitId === 'enemy-symbol')); performAbility(s, u, 3, 3); assert.ok(f.status.jam);
  const r = ult('phattra', 3, 3, (s) => { put(E(s, 'ironKnight'), 3, 2); put(E(s, 'forestGolem'), 4, 3); put(E(s, 'shadowFiend'), 4, 4); put(P(s, 'ironKnight'), 2, 3); put(E(s, 'symbol'), 3, 3); }, { player: 'therma', enemy: 'kael' });
  assert.deepEqual(r.ev.units.slice().sort(), ['enemy-forestGolem', 'enemy-ironKnight']); s = r.s; const k = E(s, 'ironKnight'); endTurn(s); assert.equal(movableTiles(s, k).length, 0); endTurn(s); assert.ok(!k.frozen && thawed(s, k)); r.u.x = 3; r.u.z = 5; assert.ok(!heroCaught(s, r.u, 3, 3).foes.includes(k)); endTurn(s); endTurn(s); assert.ok(!thawed(s, k));
});
test('Therma, On Edge and commander Therma are one person', () => {
  assert.equal(personOf('thermaMoods'), 'therma'); assert.equal(personOf('ironKnight'), null); const T = ['thermaMoods', 'ironKnight', 'forestGolem', 'shadowFiend'];
  const s = createState({ teams: { player: T, enemy: T }, commanders: { player: 'therma', enemy: 'cleo' } }); assert.ok(!P(s, 'thermaMoods') && E(s, 'thermaMoods'));
  const p = store(); p.setCommander('cleo'); assert.ok(p.isUnlocked('thermaMoods') && p.setTeam(T)); p.setCommander('therma'); assert.ok(!p.team.includes('thermaMoods') && !p.setTeam(T)); assert.equal(p.setAvatar('thermaMoods'), false); p.setCommander('cleo'); assert.deepEqual(p.team, T);
  assert.ok(!p.fitTeam(T, 5, 'therma').includes('thermaMoods')); const st = store({ story: () => true }); assert.ok(!st.isUnlocked('thermaMoods'));
  const q = practiceState({ cmds: { player: 'therma', enemy: 'kael' }, lists: { player: ['ironKnight'], enemy: ['cleo'] } }); assert.equal(addPiece(q, 'thermaMoods', 'player', 4, 4, true), null);
  for (let n = 0; n < 200; n++) { const f = foeFor({ ...freshRank(5), n, seed: n * 17 }); if (f.team) assert.ok(!f.team.some((t) => personOf(t) === f.cmd)); }
});
test('the computer plays them, whole fights stay sound', () => {
  let i = 0; for (const t of HERO_IDS) { const s = start(t); let g = 0; const rng = () => ((i = (i * 16807 + 7) % 2147483647) / 2147483647); while (!s.winner && g++ < 500) if (!applyAction(s, planAction(s, s.turn, 'normal', rng), rng)) break; assertInvariants(s); assert.ok(g > 5); }
});
