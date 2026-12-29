import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { CONFIG, ROSTER, createState, abilityTargets, abilityBlocked, performAbility, mendees, unitById, cloneState } from '../src/rules.js';
import { MEND, mendArea } from '../src/artNurse.js'; import { planAction } from '../src/ai.js'; import { forecastAbility } from '../src/forecast.js'; import { mulberry32 } from '../src/rules.js';
const T = ['lucienHealer', 'flameDragon', 'ironKnight', 'forestGolem', 'seaSerpent'];
function stage(at, hurt = {}) {
  const s = createState({ teams: { player: T } }); s.board = s.board.map((r) => r.map(() => 'Plains'));
  s.units = s.units.filter((u) => at[u.id] || u.id === 'enemy-symbol' || u.id === 'enemy-ironKnight'); for (const [id, [x, z]] of Object.entries(at)) Object.assign(unitById(s, id), { x, z });
  for (const [id, n] of Object.entries(hurt)) unitById(s, id).hp -= n; s.ap = 9; return s;
}
const AT = { 'player-lucienHealer': [3, 6], 'player-symbol': [0, 7], 'player-flameDragon': [3, 4], 'player-ironKnight': [4, 4], 'player-seaSerpent': [6, 6] };

test('Lucien is a normal capsule: one slot, no ULT of her own, art and portrait there', () => {
  const c = CONFIG.monsters.lucienHealer; assert.ok(ROSTER.includes('lucienHealer')); assert.equal(c.name, 'Lucien'); assert.ok(!c.squadCost);
  const m = JSON.parse(fs.readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url))).lucienHealer;
  for (const [k, l] of Object.entries(m.loops)) for (let i = 0; i < l.n; i++) assert.ok(fs.existsSync(new URL(`../assets/sprites/lucienHealer/${k}_${String(i).padStart(2, '0')}.png`, import.meta.url)), k + i);
  assert.ok(fs.existsSync(new URL('../assets/portraits/lucienHealer.jpg', import.meta.url)));
});
test('one drawing heals everybody hurt in the 3x3, never above full, nobody outside, no enemy', () => {
  const s = stage(AT, { 'player-flameDragon': 40, 'player-ironKnight': 5, 'player-seaSerpent': 30, 'enemy-ironKnight': 30 }); Object.assign(unitById(s, 'enemy-ironKnight'), { x: 3, z: 3 });
  const u = unitById(s, 'player-lucienHealer'), foe = unitById(s, 'enemy-ironKnight').hp, d = unitById(s, 'player-flameDragon'), k = unitById(s, 'player-ironKnight'), far = unitById(s, 'player-seaSerpent').hp, hp = d.hp;
  const fc = forecastAbility(s, u, 3, 4); assert.equal(fc.list.length, 2);
  const [ev] = performAbility(s, u, 3, 4); assert.equal(ev.id, 'mend'); assert.equal(d.hp, hp + MEND.heal); assert.equal(k.hp, k.maxHp); assert.equal(unitById(s, 'player-seaSerpent').hp, far); assert.equal(unitById(s, 'enemy-ironKnight').hp, foe);
  assert.equal(s.ap, 9 - MEND.cost); assert.equal(abilityBlocked(s, u), 'used'); assert.deepEqual(ev.heals.map((h) => h.heal).sort((a, b) => a - b), [5, MEND.heal]);
});
test('herself and the commander count, a healthy team gives nothing to aim at, the reach is kept', () => {
  const s = stage({ ...AT, 'player-lucienHealer': [1, 6] }), u = unitById(s, 'player-lucienHealer'); assert.equal(abilityTargets(s, u).length, 0);
  u.hp -= 20; unitById(s, 'player-symbol').hp -= 20; const t = abilityTargets(s, u); assert.ok(t.length); assert.ok(t.every((p) => Math.max(Math.abs(p.x - u.x), Math.abs(p.z - u.z)) <= MEND.range));
  assert.equal(mendees(s, u, 1, 7).length, 2); assert.equal(mendArea(0, 0, 8).length, 4); assert.equal(mendArea(4, 4, 8).length, 9);
});
test('the computer uses it, on the spot that helps most', () => {
  const s = stage(AT, { 'player-flameDragon': 45, 'player-ironKnight': 40, 'player-seaSerpent': 20 }); let a = null; const c = cloneState(s); c.ap = 3; Object.assign(unitById(c, 'enemy-ironKnight'), { x: 7, z: 0 });
  a = planAction(c, 'player', 'normal', mulberry32(3)); assert.equal(a.type, 'ability'); assert.equal(a.unitId, 'player-lucienHealer'); assert.ok(mendees(c, unitById(c, a.unitId), a.x, a.z).length >= 2);
});
