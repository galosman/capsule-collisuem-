// Fire Therma (v2.195), testers only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, cfgOf, ROSTER, openTesterUnits, abilityTargets, performAbility, performMonsterUlt, endTurn, CONFIG, randomTeam, mulberry32 } from '../src/rules.js';
import { FIRE, MELTDOWN } from '../src/fireTherma.js';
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
test('Meltdown is her own ULT, not the Dragon\'s', () => {
  const { s, t } = setup(); s.ult.player.meter = 200; const ev = performMonsterUlt(s, t); assert.equal(ev.name, 'Meltdown'); assert.equal(ev.hits.length, 3); assert.equal(MELTDOWN.name, ev.name);
});
