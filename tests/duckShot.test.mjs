import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, duckPlan, duckResult, shotStyle, SHOT_STYLES, previewDamage, createState } from '../src/rules.js';

test('shot styles: Valkyrie + Bounty Hunter use Duck Shoot, other rangers keep the bar', () => {
  const m = CONFIG.monsters;
  assert.equal(shotStyle(m.valkyrie), 'duck');
  assert.equal(shotStyle(m.bountyHunter), 'duck');
  for (const t of ['briarbow', 'pyroclast', 'solarion', 'ironKnight']) assert.equal(shotStyle(m[t]), 'bar');
  assert.equal(m.bountyHunter.skillTag, SHOT_STYLES.duck.name);
});

test('duckPlan: more targets the tougher the defender vs the attacker ATK, clamped 3-7', () => {
  assert.equal(duckPlan(18, 7).n, 3);       // Hunter vs Hunter
  assert.equal(duckPlan(18, 30).n, 7);      // Hunter vs Enforcer
  assert.equal(duckPlan(22, 25).n, 5);      // Valkyrie vs Knight
  assert.equal(duckPlan(40, 1).n, 3);
  assert.equal(duckPlan(1, 99).n, 7);
  let prev = 0;
  for (let def = 5; def <= 35; def++) { const n = duckPlan(20, def).n; assert.ok(n >= prev); prev = n; }
  for (let atk = 10; atk <= 40; atk++) assert.ok(duckPlan(atk, 20).n <= duckPlan(atk - 1, 20).n);
  assert.ok(duckPlan(20, 20, 0.9).life > duckPlan(20, 20, 0.4).life);
  assert.ok(duckPlan(20, 20, 0.9).size > duckPlan(20, 20, 0.4).size);
});

test('duckResult: all = gold, 60%+ = green, else miss', () => {
  assert.equal(duckResult(5, 5), 'gold');
  assert.equal(duckResult(3, 5), 'green');
  assert.equal(duckResult(2, 5), 'miss');
  assert.equal(duckResult(5, 7), 'green');
  assert.equal(duckResult(4, 7), 'miss');
  assert.equal(duckResult(0, 3), 'miss');
});

test('duck results feed the same ranger bonuses', () => {
  const s = createState({ teams: { player: ['valkyrie', 'flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend'] } });
  const a = s.units.find((u) => u.id === 'player-valkyrie'), d = s.units.find((u) => u.team === 'enemy' && u.type === 'ironKnight');
  const base = previewDamage(s, a, d, {}).normal, gold = previewDamage(s, a, d, { aim: duckResult(5, 5) }).normal;
  assert.ok(gold > base);
});
