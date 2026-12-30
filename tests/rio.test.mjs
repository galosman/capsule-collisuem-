// v2.240 Rio (src/rio.js): three shots, one contract, the watched line, Dead-Eye.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../src/quotaMode.js';
import { ROSTER, createState, endTurn, unitById, cfgOf, performAttack, performAbility, performMonsterUlt, performMove, movableTiles, abilityTargets, abilityBlocked, attackTargets, second, actionsLeft, squadCost, isValidTeam,
  randomTeam, mUltReady, mulberry32, cloneState, hunterOf, watchLane, laneShot, watchDamage, monsterUltOf, heroCaught } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { RIO, RIO_UNITS, DEAD_EYE } from '../src/rio.js';
import { shotStyle } from '../src/shots.js';
import { createProfile } from '../src/profile.js';
import { DEMO } from '../src/demo.js';
import { portraitOf } from '../src/portraits.js';
import { applyAction, assertInvariants, bonesGo } from './helpers.mjs';

const no = () => 0.999, FOES = ['ironKnight', 'forestGolem', 'seaSerpent', 'shadowFiend', 'flameDragon'], K = 'enemy-ironKnight', G = 'enemy-forestGolem', C = RIO_UNITS.rio;
function start(at = {}, o = {}) {
  const s = createState({ teams: { player: ['rio', 'ironKnight', 'forestGolem', 'flameDragon'], enemy: FOES }, commanders: { player: 'therma', enemy: 'phattra' }, seed: 5, ...o });
  for (const r of s.board) r.fill('Plains'); s.units.forEach((u, i) => { if (!cfgOf(u).isSymbol) { u.x = i % 8; u.z = u.team === 'player' ? 7 : 0; } });
  for (const [id, [x, z]] of Object.entries(at)) Object.assign(unitById(s, id), { x, z }); s.ap = 9; return { s, u: unitById(s, 'player-rio') };
}
const mark = (s, u, id) => { const t = unitById(s, id); return performAbility(s, u, t.x, t.z); }, aimLine = (s, u, x, z) => { u.sk2 = 1; const r = performAbility(s, u, x, z, 's2'); delete u.sk2; return r; };

test('two slots, open in the free modes, not in Story mode, locked in the demo, drawn', () => {
  assert.ok(ROSTER.includes('rio')); assert.equal(squadCost('rio'), 2); assert.ok(isValidTeam(['rio', 'ironKnight', 'forestGolem', 'flameDragon']));
  const m = new Map(), store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; let story = false; const p = createProfile(store, { story: () => story });
  assert.ok(p.isUnlocked('rio')); story = true; assert.ok(!p.isUnlocked('rio')); assert.ok(createProfile(store, { demo: DEMO }).demoLocked('rio'));
  const a = JSON.parse(fs.readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url))).rio; for (let i = 0; i < a.loops.idle.n; i++) assert.ok(fs.existsSync(new URL(`../assets/sprites/rio/idle_0${i}.png`, import.meta.url)));
  assert.ok(fs.existsSync(new URL('../' + portraitOf('rio'), import.meta.url))); assert.equal(shotStyle(C), 'hold');
});
test('Fan the Hammer: three shots for 2 AP and one action', () => {
  const { s, u } = start({ 'player-rio': [3, 4], [K]: [3, 2] }); s.actions = 2; const ev = performAttack(s, u, unitById(s, K), no); assert.equal(ev.filter((e) => e.attackerId === u.id && e.of === 3).length, 3); assert.equal(s.ap, 7); assert.equal(u.contract, undefined); assert.ok(!u.free);
});
test('Bounty Mark: costs 1 AP and no action, one contract at a time, works through walls and on the commander', () => {
  const { s, u } = start({ 'player-rio': [3, 4], [K]: [3, 2], [G]: [5, 4] }); s.board[3][3] = 'Pillar'; const n = actionsLeft(s, u);
  const sym = s.units.find((q) => q.team === 'enemy' && cfgOf(q).isSymbol); assert.equal(abilityTargets(s, u).some((t) => t.unitId === sym.id), Math.max(Math.abs(sym.x - 3), Math.abs(sym.z - 4)) <= C.ability.range);
  assert.ok(mark(s, u, K)); assert.equal(s.ap, 8); assert.equal(actionsLeft(s, u), n); assert.equal(hunterOf(s, unitById(s, K)), u); assert.equal(abilityBlocked(s, u), 'used');
  endTurn(s); endTurn(s); s.ap = 9; assert.equal(u.contract, K); assert.ok(!abilityTargets(s, u).some((t) => t.unitId === K)); assert.ok(mark(s, u, G)); assert.equal(hunterOf(s, unitById(s, K)), null); assert.equal(hunterOf(s, unitById(s, G)), u);
});
test('the first hit on the contract each turn gives two free tiles, also when he is out of actions', () => {
  const { s, u } = start({ 'player-rio': [3, 4], [K]: [3, 2] }); s.actions = 2; mark(s, u, K); const k = unitById(s, K); k.hp = k.maxHp = 900;
  assert.equal(performAttack(s, u, k, no).at(-1).slip, true); const far = movableTiles(s, u); assert.ok(far.length); assert.ok(far.every((t) => t.cost <= RIO.slip && Math.max(Math.abs(t.x - 3), Math.abs(t.z - 4)) <= RIO.slip));
  const ap = s.ap; assert.ok(performMove(s, u, 3, 5)); assert.equal(s.ap, ap); assert.ok(!u.free || !u.free.move);
  assert.ok(!performAttack(s, u, k, no).at(-1).slip); assert.equal(movableTiles(s, u).length, 0);
  endTurn(s); endTurn(s); s.ap = 9; Object.assign(u, { x: 3, z: 4, hp: u.maxHp }); Object.assign(k, { x: 3, z: 2 }); assert.equal(performAttack(s, u, k, no).at(-1).slip, true);
});
test('Quick-Draw: the first enemy who walks onto the line is shot, once, and the walk goes on', () => {
  const { s, u } = start({ 'player-rio': [1, 4], [K]: [3, 3], [G]: [4, 6] }); assert.ok(aimLine(s, u, 3, 4)); assert.equal(s.ap, 7); assert.equal(watchLane(s, u).length, 5); endTurn(s); s.ap = 9;
  const k = unitById(s, K), hp = k.hp, want = watchDamage(s, u, k); assert.equal(laneShot(s, k, [{ x: 2, z: 3 }]), null);
  const ev = performMove(s, k, 3, 4); assert.equal(ev.react.by, u.id); assert.deepEqual(ev.react.at, { x: 3, z: 4 }); assert.equal(k.hp, hp - want); assert.equal(k.z, 4); assert.equal(watchLane(s, u).length, 0);
  endTurn(s); assert.ok(!(u.status || {}).watch);
});
test('Quick-Draw: whoever falls stays on the line; stealth, a stun or his next turn end it', () => {
  const mk = () => { const { s, u } = start({ 'player-rio': [1, 4], 'enemy-shadowFiend': [3, 3] }); aimLine(s, u, 3, 4); endTurn(s); s.ap = 9; return { s, u, f: unitById(s, 'enemy-shadowFiend') }; };
  let { s, u, f } = mk(); f.hp = 5; const t = movableTiles(s, f).find((q) => q.z === 5 && q.x === 3) || { x: 3, z: 4 }, ev = performMove(s, f, t.x, t.z); assert.ok(!f.alive); assert.equal(ev.to.z, 4); assert.equal(ev.path.length, ev.react.i + 1);
  ({ s, u, f } = mk()); u.frozen = { by: 'enemy' }; assert.equal(watchLane(s, u).length, 0); const h = f.hp; performMove(s, f, 3, 4); assert.equal(f.hp, h);
  ({ s, u, f } = mk()); endTurn(s); assert.equal(watchLane(s, u).length, 0);
});
test('Dead-Eye: everybody in sight within 4, the contract anywhere and harder', () => {
  const { s, u } = start({ 'player-rio': [1, 5], [K]: [1, 3], [G]: [7, 1], 'enemy-seaSerpent': [4, 5] }); s.board[5][3] = 'Pillar'; u.contract = G; s.ult.player.meter = 500; assert.ok(mUltReady(s, 'player'));
  const g = unitById(s, G).hp, c = heroCaught(s, u, u.x, u.z); assert.deepEqual(c.foes.map((f) => f.id).sort(), [G, K].sort());
  const ev = performMonsterUlt(s, u, u.x, u.z); assert.equal(ev.hits.length, 2); assert.equal(ev.hits[0].unitId, G); assert.equal(g - unitById(s, G).hp, DEAD_EYE.marked); assert.ok(ev.hits[0].big); assert.equal(monsterUltOf('rio').slots, 2);
});
test('a copy of the board carries all of it, and the computer plays him without a mistake', () => {
  const { s, u } = start({ 'player-rio': [1, 4] }); aimLine(s, u, 3, 4); u.contract = K; const c = cloneState(s), r = unitById(c, u.id); assert.equal(r.contract, K); r.status.watch.shots = 0; assert.equal(u.status.watch.shots, 1);
  const n = {}; for (let i = 0; i < 10; i++) {
    const g = createState({ seed: 40 + i, teams: { player: ['rio', 'ironKnight', 'sora', 'flameDragon'], enemy: randomTeam(5, mulberry32(i)) }, commanders: { player: 'therma', enemy: 'kael' } }), rng = mulberry32(90 + i);
    for (let t = 0; t < 40 && !g.winner; t++) { const side = g.turn; for (let k = 0; k < 40 && !g.winner; k++) { const a = planAction(g, side, 'normal', rng); if (!a || a.type === 'end') break; const w = String(a.unitId || a.attackerId); if (w === 'player-rio') n[a.type + (a.how || '')] = (n[a.type + (a.how || '')] || 0) + 1; assert.ok(applyAction(g, a, rng), JSON.stringify(a)); assertInvariants(g); } if (!g.winner) { bonesGo(g); endTurn(g); } }
  }
  assert.ok(n.attack > 20 && n.ability > 5 && n.mult > 1, JSON.stringify(n));
});
test('second() reads his second skill', () => { const { u } = start(); assert.equal(second(u, () => cfgOf(u).ability.id), 'quickDraw'); });
