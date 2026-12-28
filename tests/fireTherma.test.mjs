// Fire Therma (v2.195), testers only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, cfgOf, ROSTER, openTesterUnits, abilityTargets, performAbility, performMonsterUlt, endTurn, jetTiles, CONFIG, randomTeam, mulberry32 } from '../src/rules.js';
import { FIRE, MELTDOWN } from '../src/fireTherma.js';
import { planAction } from '../src/ai.js';
import { applyAction } from './helpers.mjs';
import { createProfile } from '../src/profile.js';

const TEAM = ['thermaFire', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem'], store = () => ({ getItem: () => JSON.stringify({ team: TEAM }), setItem() {} });
test('nobody but testers gets her', () => {
  assert.ok(!ROSTER.includes('thermaFire')); assert.ok(!createProfile(store()).team.includes('thermaFire'));
  openTesterUnits(); openTesterUnits(); assert.equal(ROSTER.filter((t) => t === 'thermaFire').length, 1);
  const p = createProfile(store()); assert.ok(p.team.includes('thermaFire')); assert.equal(p.earned('thermaFire'), false, 'not in Story mode');
  for (let i = 0; i < 40; i++) assert.ok(!randomTeam(6, mulberry32(i)).includes('thermaFire'));
});
test('dangerous up close, fragile, the opposite of the support', () => {
  const f = CONFIG.monsters.thermaFire, s = CONFIG.monsters.fieldTherma; assert.ok(f.atk > s.atk * 1.7 && f.range === 1 && f.hp < s.hp && f.def < 12);
});
function setup() {
  const s = createState({ seed: 4, commanders: { player: 'cleo', enemy: 'kael' }, teams: { player: TEAM } }); for (const r of s.board) r.fill('Plains');
  const t = s.units.find((u) => u.type === 'thermaFire'), foes = s.units.filter((u) => u.team === 'enemy' && !cfgOf(u).isSymbol).slice(0, 3);
  t.x = 4; t.z = 4; foes.forEach((f, i) => { f.x = 3 + i; f.z = 3; }); return { s, t, foes };
}
test('Flame Burst hits all three in front, keeps burning and costs her health', () => {
  const { s, t, foes } = setup(), tg = abilityTargets(s, t).find((p) => p.lane.length === 3 && p.z === 3), [ev] = performAbility(s, t, tg.x, tg.z);
  assert.equal(ev.hits.length, 3); assert.equal(ev.heat, FIRE.heat); assert.equal(t.hp, t.maxHp - FIRE.heat); for (const f of foes) if (f.alive) assert.equal(f.burn.dmg, FIRE.burn.dmg);
  const evs = endTurn(s); assert.ok(evs.filter((e) => e.type === 'burn').length >= 1);
  const again = setup(); again.t.hp = 1; const p = abilityTargets(again.s, again.t)[0]; performAbility(again.s, again.t, p.x, p.z); assert.equal(again.t.hp, 1, 'never her last point');
});
test('Meltdown: a stream in one direction, then the ground burns for two turns', () => {
  const { s, t, foes } = setup(); s.ult.player.meter = 200; for (const u of s.units) if (u.team === 'enemy' && !foes.includes(u)) u.x = 7; foes[0].x = 4; foes[0].z = 1; foes[1].x = 3; foes[1].z = 2; foes[2].x = 6; foes[2].z = 4; for (const f of foes) f.hp = f.maxHp = 200;
  assert.equal(jetTiles(s, t, [0, -1], 4).length, 10); assert.equal(performMonsterUlt(s, t, 5, 5), null, 'a diagonal is no direction');
  const ev = performMonsterUlt(s, t, 4, 2); assert.equal(ev.name, 'Meltdown'); assert.deepEqual(ev.hits.map((h) => h.unitId).sort(), [foes[0].id, foes[1].id].sort(), 'four tiles away counts, beside her does not');
  assert.ok(ev.hits[0].damage > MELTDOWN.ground * 1.5); foes[1].x = 7; foes[1].z = 6;
  const burns = []; for (let i = 0; i < 6; i++) burns.push(...endTurn(s).filter((e) => e.type === 'mtick' && e.id === 'meltdown'));
  const ticks = burns.filter((e) => !e.ended); assert.equal(ticks.length, 2); for (const e of ticks) assert.deepEqual(e.hits.map((h) => h.unitId), [foes[0].id], 'whoever walked out is safe'); assert.ok(burns.some((e) => e.ended)); assert.equal(s.zones.length, 0);
});
test('tall obstacles stop the fire, and the computer knows how to aim it', () => {
  const { s, t, foes } = setup(); s.ult.player.meter = 200; s.board[2][4] = 'Pillar'; const l = jetTiles(s, t, [0, -1], 4); assert.ok(!l.some((q) => q.x === 4 && q.z <= 2)); s.board[2][4] = 'Plains';
  foes.forEach((f, i) => { f.x = 3 + i; f.z = 2; f.hp = f.maxHp = 200; }); for (const u of s.units) if (u.team === 'player' && u !== t && u.type !== 'symbol') s.ult.player.spent[u.id] = 9; s.ult.player.used = 9;
  let a; for (let i = 0; i < 6; i++) { a = planAction(s, 'player', 'normal', mulberry32(1)); if (a.type === 'mult') break; applyAction(s, a, mulberry32(1)); } assert.equal(a.type, 'mult'); assert.equal(a.unitId, t.id);
});
