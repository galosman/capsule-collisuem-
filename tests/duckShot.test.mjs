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

test('duckResult: all = gold, 75%+ = green, else miss; misfires cancel hits', () => {
  assert.equal(duckResult(5, 5), 'gold');
  assert.equal(duckResult(4, 5), 'green');
  assert.equal(duckResult(3, 5), 'miss');
  assert.equal(duckResult(6, 7), 'green');
  assert.equal(duckResult(5, 7), 'miss');
  assert.equal(duckResult(0, 3), 'miss');
  assert.equal(duckResult(5, 5, 1), 'green');
  assert.equal(duckResult(5, 5, 2), 'miss');
});

test('duckPlan: low accuracy = smaller, shorter, faster, more drift', () => {
  const lo = duckPlan(20, 20, 0.4), hi = duckPlan(20, 20, 0.75);
  assert.ok(lo.size < hi.size && lo.life < hi.life && lo.gap < hi.gap && lo.drift > hi.drift);
  assert.ok(hi.life < 800 && lo.life < 600);
});

test('duck results feed the same ranger bonuses', () => {
  const s = createState({ teams: { player: ['valkyrie', 'flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend'] } });
  const a = s.units.find((u) => u.id === 'player-valkyrie'), d = s.units.find((u) => u.team === 'enemy' && u.type === 'ironKnight');
  const base = previewDamage(s, a, d, {}).normal, gold = previewDamage(s, a, d, { aim: duckResult(5, 5) }).normal;
  assert.ok(gold > base);
});

test('standby styles: plans + judges are fair and scale with toughness/accuracy', async () => {
  const S = await import('../src/shots.js');
  for (const id of S.SHOT_IDS) { const st = S.SHOT_STYLES[id]; assert.ok(st.name && st.how && ['live', 'standby'].includes(st.status), id); assert.ok(st.plan(22, 25, 0.6, Math.random), id); }
  assert.deepEqual(S.SHOT_IDS.filter((id) => S.SHOT_STYLES[id].status === 'standby'), ['ring', 'hold']);
  // ring: perfect at `at`, faster vs tougher foes, thinner window at low acc
  const r = S.ringPlan(22, 25, 0.65);
  assert.equal(S.zoneResult(r.at, r), 'gold'); assert.equal(S.zoneResult(0.2, r), 'miss');
  assert.ok(S.ringPlan(20, 30, 0.6).ms < S.ringPlan(20, 10, 0.6).ms);
  assert.ok(S.ringPlan(20, 20, 0.4).green[1] - S.ringPlan(20, 20, 0.4).green[0] < r.green[1] - r.green[0]);
  // hold: zone inside the meter, gold inside green
  for (let i = 0; i < 200; i++) { const h = S.holdPlan(18, 30, Math.random()); assert.ok(h.green[0] > 0.4 && h.green[1] < 1 && h.gold[0] >= h.green[0] && h.gold[1] <= h.green[1]); }
  // reticle: the weak spot is always on the path (gold reachable), and late taps miss
  for (let i = 0; i < 100; i++) {
    const p = S.reticlePlan(22, 25, 0.4 + 0.4 * Math.random()); let gold = false;
    for (let t = 0; t <= p.ms && !gold; t += 2) gold = S.reticleResult(p, t) === 'gold';
    assert.ok(gold); assert.equal(S.reticleResult(p, p.ms + 10), 'miss');
  }
});

test('v2.157 Relaxed: every style gets more time, the results stay the same kind', async () => {
  const { relaxPlan, shotPlan, SHOT_IDS, zoneResult } = await import('../src/shots.js'); let n = 1; const rng = () => ((n = (n * 16807) % 2147483647) / 2147483647);
  for (const id of SHOT_IDS) for (let i = 0; i < 60; i++) {
    const p = shotPlan(id, 25, 20, 0.35 + (i % 6) / 10, rng), before = JSON.stringify(p), q = relaxPlan(id, p, 900); assert.equal(JSON.stringify(p), before);
    if (id === 'duck') { assert.equal(q.life, p.life + 150); assert.equal(q.n, p.n); assert.ok(q.size > p.size && q.gap > p.gap); continue; }
    if (id === 'reticle') { assert.ok(q.green > p.green && q.gold > p.gold && q.spot === p.spot); continue; }
    const ms = p.ms || 900, len = (z) => (z[1] - z[0]) * ms; assert.ok(len(q.green) > len(p.green) + 74 && len(q.green) < len(p.green) + 151);
    assert.ok(q.green[0] >= 0 && q.green[1] <= 1 && q.gold[0] >= q.green[0] && q.gold[1] <= q.green[1]); assert.equal(zoneResult((p.gold[0] + p.gold[1]) / 2, q), 'gold');
  }
});
