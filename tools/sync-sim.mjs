// What do Story levels do to a fight, for a solid player and a casual one? (levelSync.js, storyPassive.js)
//   node tools/sync-sim.mjs 200 tomb,quay,wheel,breakout,the-mayor,serpent,beak [1,3,5,6,10,15,20,25,30]     JSON=out.json   WHO=solid,casual
// tomb = Phattra's tomb raid does NOT exist yet: Ankhara's fight stands in, played by prologue rules (the enemy never answers your points).
// Levels are used in full here. A synced fight = the row of its cap (tests/levelSync.test.mjs proves they are identical).
// solid = the Normal computer, walks out of every shown attack, uses ULTs. casual = the Easy computer, every shot missed (never a
// parry), one action in five is a random one, one turn in six ends early, walks out of a shown attack only half the time.
// Points are spread evenly over the three tracks. Runs on 4 cores.
import fs from 'fs';
import os from 'os';
import { Worker, isMainThread, parentPort } from 'worker_threads';
import { CONFIG, createState, endTurn, mulberry32, reachable, performMove, performAttack, unitById, livingUnits, movableTiles, attackTargets } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { ZONES } from '../src/hubZones.js';
import { bossSetup } from '../src/ladderRivals.js';
import { bossOptions } from '../src/bossTuning.js';
import { HERO_ULT_IDS, setHeroUlt } from '../src/commanders.js';
import { STORY_BATTLES, storyBattle } from '../src/storyBattles.js';
import { fightSync } from '../src/levelSync.js';
import { applyAction, stepOut, heroUlt } from '../tests/helpers.mjs';

const encs = Object.values(ZONES).flatMap((z) => z.encounters.map((e) => ({ ...e, z })));
const PRO = ['tomb', 'quay', 'wheel', 'breakout', 'bondtable'];
export const even = (lv) => ({ protector: Math.ceil((lv - 1) / 3), striker: Math.ceil((lv - 2) / 3), tactician: Math.max(0, Math.floor((lv - 1) / 3)) });
function flood(s, goal) {
  const n = s.board.length, d = Array.from({ length: n }, () => Array(n).fill(99)), q = goal.map((g) => g.slice()); for (const [x, z] of q) d[z][x] = 0;
  while (q.length) { const [x, z] = q.shift(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = x + a, j = z + b; if (i < 0 || j < 0 || i >= n || j >= n || d[j][i] < 99 || ['Pillar', 'Crate', 'Water'].includes(s.board[j][i])) continue; d[j][i] = d[z][x] + 1; q.push([i, j]); } }
  return d;
}
function setup(id, lv, seed, rng) {
  const real = id === 'tomb' ? 'khe-boss' : id, grown = fightSync(lv, even(lv), { fightId: real, origin: PRO.includes(id) ? { syncCap: null } : null }).grown;
  if (STORY_BATTLES[real]) { setHeroUlt(HERO_ULT_IDS[seed % HERO_ULT_IDS.length]); const b = STORY_BATTLES[real]; return createState({ seed, ...storyBattle(real, b.lend.slice().sort(() => rng() - 0.5)), grown }); }
  const e = encs.find((q) => q.id === real), rs = bossSetup(e.rival);
  return createState({ seed, arena: e.z.arena || e.z.theme, ...bossOptions(real, e.symbolHp), teams: { player: null, enemy: e.team }, commanders: { player: id === 'tomb' ? 'phattra' : 'cleo', enemy: rs.kit }, rival: rs.rival, grown });
}
function turn(s, who, rng) {
  const t = s.turn, me = t === 'player', casual = me && who === 'casual';
  if (me && s.goal && s.goal.kind === 'reach') {   // the AI doesn't know the way out
    const u = s.units.find((q) => q.type === s.goal.who), d = flood(s, s.goal.tiles); let best = d[u.z][u.x], at = null;
    for (const k of reachable(s, u).dist.keys()) { const [x, z] = k.split(',').map(Number); if (d[z][x] < best) { best = d[z][x]; at = [x, z]; } }
    if (at) performMove(s, u, at[0], at[1]);
  }
  if (me && !s.winner) { if (!casual || rng() < 0.5) stepOut(s); if (!casual || rng() < 0.5) heroUlt(s); }
  const lazy = casual && rng() < 1 / 6; let g = 0;
  while (!s.winner && s.turn === t && g++ < 60) {
    if (lazy && g > 2) break;
    if (casual && rng() < 0.2) {
      const o = []; for (const u of livingUnits(s, t)) { if (s.ap >= CONFIG.attackCost) for (const f of attackTargets(s, u)) o.push(['a', u, f]); for (const m of movableTiles(s, u)) o.push(['m', u, m]); }
      const p = o[Math.floor(rng() * o.length)]; if (p) { if (p[0] === 'a') performAttack(s, p[1], p[2], rng, { aim: 'miss' }); else if (performMove(s, p[1], p[2].x, p[2].z)) p[1].moved = true; continue; }
    }
    const a = planAction(s, t, casual ? 'easy' : 'normal', rng);
    if (casual && a.type === 'attack') { if (!performAttack(s, unitById(s, a.attackerId), unitById(s, a.defenderId), rng, { aim: 'miss' })) break; } else if (!applyAction(s, a, rng)) break;
  }
}
// [won, rounds, squad health left %, best hit on the boss in one turn %, killed from full in one turn, jumped a whole third, fell from above a third]
function fight(id, lv, who, seed) {
  const rng = mulberry32(seed * 7919 + 13), s = setup(id, lv, seed, rng), boss = s.units.find((u) => u.team === 'enemy' && /Serpent|beakBoss/i.test(u.type)) || s.units.find((u) => u.team === 'enemy' && u.type === 'symbol') || s.units.filter((u) => u.team === 'enemy').sort((a, b) => b.maxHp - a.maxHp)[0];
  let n = 0, burst = 0, one = 0, jump = 0, last = 0;
  while (!s.winner && n++ < 160) {
    const a = boss.hp / boss.maxHp, me = s.turn === 'player'; turn(s, who, rng); const b = Math.max(0, boss.hp) / boss.maxHp;
    if (me && a > b) { burst = Math.max(burst, a - b); if (a === 1 && b === 0) one = 1; if (a > 2 / 3 && b <= 1 / 3) jump = 1; if (a > 1 / 3 && b === 0) last = 1; }
    if (!s.winner) endTurn(s);
  }
  const mine = s.units.filter((u) => u.team === 'player' && !u.isProp && u.maxHp), left = mine.reduce((q, u) => q + Math.max(0, u.hp), 0) / mine.reduce((q, u) => q + u.maxHp, 0);
  return [s.winner === 'player' ? 1 : 0, s.turnNumber, left, burst, one, jump, last];
}
if (!isMainThread) parentPort.on('message', (j) => { const r = Array(7).fill(0); for (let i = 0; i < j.n; i++) fight(j.id, j.lv, j.who, j.from + i).forEach((v, k) => { r[k] += v; }); parentPort.postMessage(r); });
else {
  const N = +process.argv[2] || 100, ids = (process.argv[3] || 'tomb').split(','), lvs = (process.argv[4] || '1,3,5,6,10,15,18,20,25,30').split(',').map(Number), whos = (process.env.WHO || 'solid,casual').split(',');
  const q = [], res = {}, key = (j) => [j.id, j.who, j.lv].join('|');
  for (const id of ids) for (const who of whos) for (const lv of lvs) for (let f = 0; f < N; f += 10) q.push({ id, who, lv, from: 90000 + f, n: Math.min(10, N - f) });
  await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, async () => {
    const w = new Worker(new URL(import.meta.url), { argv: [] }); w.on('error', (e) => { throw e; });
    for (let j; (j = q.shift());) { const r = await new Promise((ok) => { w.once('message', ok); w.postMessage(j); }), t = (res[key(j)] ||= Array(7).fill(0)); r.forEach((v, k) => { t[k] += v; }); }
    w.terminate();
  }));
  console.log('fight | who | level | win % | rounds | squad health left % | biggest turn on the boss % | dead from full in one turn % | jumped the middle third % | fell from above a third %');
  const out = []; for (const id of ids) for (const who of whos) for (const lv of lvs) { const r = res[[id, who, lv].join('|')].map((v) => v / N), p = (v) => +(100 * v).toFixed(1); out.push([id, who, lv, p(r[0]), +r[1].toFixed(1), p(r[2]), p(r[3]), p(r[4]), p(r[5]), p(r[6])]); console.log(out.at(-1).join(' | ')); }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, globalThis.JSON.stringify({ n: N, out }));
}
