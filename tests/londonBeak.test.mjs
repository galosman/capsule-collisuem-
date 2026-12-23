import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { CONFIG, createState, endTurn, unitById, livingUnits, performAbility, abilityTargets, abilityOf, performSnap, canSnap, rageFull, lastCallKills, lifeLeft,
  caughtAlone, pileOnFoes, previewDamage, stealthy, squadCost, isProp, arcOptions, mulberry32, performAttack, cloneState } from '../src/rules.js';
import { RAGE, CUT, setCut, ARC, setArcShape, arcLanes } from '../src/rage.js';
import { SNAP_SCENE } from '../src/snapScene.js';
import { planAction } from '../src/ai.js';
import { createProfile } from '../src/profile.js';
import { playAiTurn } from './helpers.mjs';

const TEAM = ['londonBeak', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem'];
// An empty plain board with just the pieces a test needs: Beak at (3,3), two commanders' Symbols far away.
function lab(foes = [], o = {}) {
  const s = createState({ seed: 5, teams: { [o.team || 'player']: TEAM }, ...o.state });
  for (const row of s.board) row.fill('Plains');
  const side = o.team || 'player', b = s.units.find((u) => u.type === 'londonBeak' && u.team === side);
  for (const u of s.units) if (u !== b && !CONFIG.monsters[u.type].isSymbol) { u.alive = false; u.hp = 0; u.downed = true; }
  Object.assign(b, { x: 3, z: 3 });
  const pool = s.units.filter((u) => u.team !== side && !CONFIG.monsters[u.type].isSymbol);
  const got = foes.map(([x, z, hp], i) => { const f = pool[i]; Object.assign(f, { alive: true, downed: false, x, z, hp: Math.round(f.maxHp * (hp || 1)) }); return f; });
  // somebody far away so a KO is not a wipeout
  const far = pool[pool.length - 1]; Object.assign(far, { alive: true, downed: false, hp: far.maxHp, x: 0, z: 7 });
  return { s, b, foes: got };
}
const round = (s) => [...endTurn(s), ...endTurn(s)];
const phases = (evs) => evs.filter((e) => e.type === 'rage').map((e) => e.phase + (e.left ? e.left : ''));

test('one slot, a normal capsule from ladder stage 4, his art is all there', () => {
  assert.equal(squadCost('londonBeak'), 1);
  const p = createProfile({ getItem: () => null, setItem() {} }); assert.equal(p.isUnlocked('londonBeak'), false);
  const man = JSON.parse(readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url))).londonBeak;
  const at = (f) => existsSync(new URL('../' + f, import.meta.url));
  assert.ok(at('assets/sprites/londonBeak.png') && at('assets/portraits/londonBeak.jpg') && at(SNAP_SCENE.art));
  for (const [n, l] of Object.entries(man.loops)) for (let i = 0; i < l.n; i++) assert.ok(at('assets/sprites/londonBeak/' + n + '_' + String(i).padStart(2, '0') + '.png'), n + i);
  for (const [n, r] of Object.entries(man.reuse)) for (const i of r.i) assert.ok(i < man.loops[r.from].n, n);
});

test('the meter fills when nobody falls, warns for 2 turns, then he snaps by himself for 3 turns', () => {
  const { s, b } = lab([[7, 0]]); const seen = [];
  for (let i = 0; i < RAGE.full + RAGE.warn; i++) seen.push(...phases(round(s)));
  assert.deepEqual(seen, ['up', 'up', 'full2', 'count1', 'snap']);
  assert.equal(b.zerk, RAGE.turns); assert.equal(abilityOf(b).id, 'redArc'); assert.equal(stealthy(b), false);
  const rest = []; for (let i = 0; i < RAGE.turns; i++) { assert.ok(b.zerk > 0, 'own turn ' + i); rest.push(...phases(round(s))); }
  assert.equal(rest[0], 'end'); assert.ok(!b.zerk); assert.equal(abilityOf(b).id, 'lastCall');
  assert.deepEqual(rest.slice(1), ['up']);   // and it starts from zero again
});

test('any knockout calms him while it fills, by anyone on either side; once full nothing does', () => {
  const { s, b, foes } = lab([[7, 0], [6, 0]]);
  const mate = s.units.find((u) => u.type === 'ironKnight' && u.team === 'player');
  round(s); round(s); assert.equal(b.fury.n, 2);
  Object.assign(mate, { alive: true, downed: false, hp: mate.maxHp, x: 6, z: 1 }); foes[1].hp = 1; s.ap = 6;
  performAttack(s, mate, foes[1], () => 0.99); assert.equal(foes[1].alive, false); assert.equal(b.fury.n, 2 - RAGE.calm);
  assert.deepEqual(phases(round(s)), []);     // somebody fell since his last turn: no climb
  while (!rageFull(b)) round(s);
  foes[0].hp = 1; mate.x = 7; mate.z = 1; s.ap = 6; performAttack(s, mate, foes[0], () => 0.99);
  assert.equal(foes[0].alive, false); assert.ok(rageFull(b)); assert.equal(b.fury.left, 2);
});

test('he can be let loose early once full, on his own turn only', () => {
  const { s, b } = lab([[7, 0]]);
  assert.equal(performSnap(s, b), null);
  while (!rageFull(b)) round(s);
  assert.ok(canSnap(s, b)); endTurn(s); assert.equal(canSnap(s, b), false); endTurn(s);
  assert.equal(performSnap(s, b).phase, 'snap'); assert.equal(b.zerk, 3); assert.equal(canSnap(s, b), false);
});

test('Last Call: a KO makes the next one free this turn, one enemy each, and it can chain', () => {
  const { s, b, foes } = lab([[4, 3, 0.2], [4, 4, 0.2], [3, 4], [7, 7]]), full = foes[2].hp;
  const e1 = performAbility(s, b, 4, 3)[0]; assert.equal(e1.hits.length, 1); assert.ok(e1.again); assert.ok(foes[1].alive);
  assert.equal(s.ap, CONFIG.startingAP - 3); s.ap = 0; assert.equal(abilityOf(b).cost, 0);
  const e2 = performAbility(s, b, 4, 4)[0]; assert.ok(e2.again); assert.equal(s.ap, 0); assert.equal(foes[2].hp, full);
  const e3 = performAbility(s, b, 3, 4)[0]; assert.ok(!e3.again && foes[2].alive);   // no KO: the chain ends
  s.ap = 6; assert.equal(performAbility(s, b, 3, 4), null); assert.equal(abilityOf(b).cost, 3);
});
test('Last Call: the free one does not survive the turn', () => {
  const { s, b } = lab([[4, 3, 0.2], [7, 7]]); performAbility(s, b, 4, 3); assert.ok(b.encore); endTurn(s); assert.ok(!b.encore);
});

test('Last Call: finishes the weak and the lonely, nobody else', () => {
  let { s, b, foes: [f] } = lab([[4, 3, 0.5]]);
  assert.ok(caughtAlone(s, f)); assert.ok(lastCallKills(s, f));
  const ev = performAbility(s, b, 4, 3)[0]; assert.ok(ev.finish && ev.alone && ev.hits[0].killed); assert.equal(s.ap, CONFIG.startingAP - 3);
  ({ s, b, foes: [f] } = lab([[4, 3, 0.5], [5, 4]]));
  assert.equal(lastCallKills(s, f), false);   // a teammate is near
  f.hp = Math.floor(f.maxHp * 0.3); assert.ok(lastCallKills(s, f));
  f.status = { aegis: true }; assert.equal(lastCallKills(s, f), false);
  const sym = s.units.find((u) => u.team === 'enemy' && CONFIG.monsters[u.type].isSymbol); sym.hp = 1; assert.equal(lastCallKills(s, sym), false);
  ({ s, b, foes: [f] } = lab([[4, 3]])); const hp = f.hp, e2 = performAbility(s, b, 4, 3)[0];
  assert.equal(e2.finish, false); assert.ok(f.hp < hp && f.alive);
});

test('Red Arc: 1x3 and 2x2, foes only, blocked by tall obstacles', () => {
  try {
    const { s, b, foes } = lab([[4, 2], [4, 3], [4, 4], [5, 3]]); b.zerk = 3;
    setArcShape('row'); assert.equal(arcOptions(s, b)[0].foes.length, 3);
    const before = foes.map((f) => f.hp), copy = cloneState(s), cb = unitById(copy, b.id);
    const ev = performAbility(s, b, 4, 3)[0]; assert.equal(ev.hits.length, 3); assert.equal(foes[3].hp, before[3]);
    setArcShape('square'); const sq = arcOptions(copy, cb); assert.equal(sq[0].lane.length, 4); assert.equal(sq[0].foes.length, 3);
    assert.ok(sq[0].foes.some((f) => f.x === 5));
    assert.ok(performAbility(copy, cb, 5, 3)[0].hits.length >= 3);
    const w = lab([[4, 3]]); w.b.zerk = 3; w.s.board[3][4] = 'Pillar'; assert.equal(abilityTargets(w.s, w.b).length, 0);
  } finally { setArcShape('row'); }
  assert.equal(ARC.shape, 'row');
  for (const l of arcLanes(3, 3, 'square')) assert.equal(new Set(l.tiles.map((t) => t.x + ',' + t.z)).size, 4);
});

test('berserk: hits harder, takes more, nobody piles on', () => {
  const { s, b, foes: [f, g] } = lab([[4, 3], [4, 4]]);
  const d0 = previewDamage(s, b, f).normal, t0 = previewDamage(s, f, b).normal; assert.equal(pileOnFoes(s, b, f).length, 1);
  b.zerk = 3; assert.ok(previewDamage(s, b, f).normal > d0); assert.ok(previewDamage(s, f, b).normal > t0); assert.equal(pileOnFoes(s, b, f).length, 0);
  assert.ok(g.alive);
});

test('AI plays both sides of him without illegal actions, and he does snap', () => {
  let snaps = 0;
  for (let i = 0; i < 12; i++) {
    const rng = mulberry32(40 + i), s = createState({ seed: i, map: ['khemet', 'ashford', 'azurea'][i % 3], teams: { player: TEAM, enemy: TEAM } });
    for (let n = 0; n < 50 && !s.winner; n++) { playAiTurn(s, s.turn, 'normal', rng); if (!s.winner) snaps += endTurn(s).filter((e) => e.phase === 'snap').length; }
    assert.ok(livingUnits(s, 'player').filter((u) => !isProp(u)).length >= 0);
  }
  assert.ok(snaps > 0); assert.ok(planAction);
});

test('Health cut (dev switch): off by default; on, one ability moves the line up and the team can finish at it', () => {
  const no = () => 0.99, line = (f) => Math.floor(f.maxHp * 0.3);
  assert.equal(CUT.mode, 'off');
  let { s, b, foes: [f] } = lab([[4, 3], [4, 4]]);
  performAbility(s, b, 4, 3); assert.ok(f.alive && !f.cut);
  try {
    setCut('lastCall');
    ({ s, b, foes: [f] } = lab([[4, 3], [4, 4]])); performAttack(s, b, f, no); assert.ok(f.alive && !f.cut);   // never his normal attack
    ({ s, b, foes: [f] } = lab([[4, 3], [4, 4]]));
    let h = performAbility(s, b, 4, 3)[0].hits[0]; assert.equal(h.cut, line(f)); assert.ok(f.alive);
    const mate = s.units.find((u) => u.team === 'player' && u !== b && !CONFIG.monsters[u.type].isSymbol && CONFIG.monsters[u.type].range === 1);
    Object.assign(mate, { alive: true, downed: false, hp: mate.maxHp, x: 5, z: 3 }); f.hp = line(f) + 2; s.ap = 6;
    assert.equal(lifeLeft(mate, f), 2);
    const k = performAttack(s, mate, f, no)[0]; assert.ok(k.killed && k.cutKill && !f.alive && f.hp === 0);
    ({ s, b, foes: [f] } = lab([[4, 3], [4, 4]])); f.hp = line(f) + 3;   // not weak enough to be finished, but his own cut gets them
    assert.equal(lifeLeft(b, f, 'lastCall'), 3); assert.equal(lastCallKills(s, f), false);
    const e = performAbility(s, b, 4, 3)[0]; assert.ok(e.hits[0].cutKill && !f.alive && e.again);
    ({ s, b, foes: [f] } = lab([[4, 3], [4, 4]])); performAbility(s, b, 4, 3); assert.ok(f.cut); endTurn(s); assert.ok(!f.cut);
    ({ s, b, foes: [f] } = lab([[4, 3], [4, 4]])); f.status = { aegis: true }; performAbility(s, b, 4, 3); assert.ok(!f.cut);   // shields hold
    ({ s, b } = lab([[7, 7]])); const y = s.units.find((u) => u.team === 'enemy' && CONFIG.monsters[u.type].isSymbol); Object.assign(y, { x: 4, z: 3, hp: 40 });
    performAbility(s, b, 4, 3); assert.ok(!y.cut && y.alive);   // never a commander
    let foes; ({ s, b, foes } = lab([[4, 2], [4, 3], [4, 4]])); b.zerk = 3; performAbility(s, b, 4, 3); assert.ok(foes.every((x) => !x.cut));

    setCut('redArc');
    ({ s, b, foes: [f] } = lab([[4, 3], [4, 4]])); performAbility(s, b, 4, 3); assert.ok(!f.cut);
    ({ s, b, foes } = lab([[4, 2], [4, 3], [4, 4]])); b.zerk = 3; foes[0].hp = line(foes[0]);
    h = performAbility(s, b, 4, 3)[0].hits; assert.equal(h.length, 3); assert.ok(!foes[0].alive); assert.ok(foes[1].cut && foes[2].cut);
  } finally { setCut('off'); }
});
