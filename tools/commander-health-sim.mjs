// Every commander against every other one with the same random squad on both sides: win rates, and what a health change does.
// node tools/commander-health-sim.mjs [fights per pair=40]   env: HP='{"orphan":160,"phattra":100}' = other health (default the live one), FLAT=1 = 125 for everybody, WIN=quota = circle mode (6v6, double AP, overtime), BIG=1 = double AP duel, CMDS='{"kaelAbsorb":0.15}' = other passive numbers, SEED
import os from 'os';
import { Worker, isMainThread, parentPort } from 'worker_threads';
import '../src/quotaMode.js';
import { createState, endTurn, mulberry32, randomTeam, bigTurnsFor, symbolOf } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { COMMANDERS, CMD, COMMANDER_IDS as IDS } from '../src/commanders.js';
import { applyAction } from '../tests/helpers.mjs';
const env = process.env, MAPS = ['classic', 'random', 'khemet', 'ashford', 'azurea'], quota = env.WIN === 'quota';
if (env.FLAT) for (const id of IDS) COMMANDERS[id].hp = 125;
for (const [id, hp] of Object.entries(JSON.parse(env.HP || '{}'))) COMMANDERS[id].hp = hp;
Object.assign(CMD, JSON.parse(env.CMDS || '{}'));
function fight(a, b, i) {
  const rng = mulberry32(3000 + i * 41), n = quota ? 6 : 5, t = randomTeam(n, rng), swap = i % 2;
  const s = createState({ map: quota ? 'court14' : MAPS[(i >> 1) % 5], seed: i, squad: n, teams: { player: t, enemy: t }, commanders: swap ? { player: b, enemy: a } : { player: a, enemy: b }, bigTurns: quota || env.BIG ? bigTurnsFor(n) : false, ...(quota ? { win: 'quota', winOpts: { overtime: true } } : {}) });
  let k = 0; while (!s.winner && k++ < 160) { const who = s.turn; let g = 0; while (!s.winner && s.turn === who && g++ < 90) if (!applyAction(s, planAction(s, who, 'normal', rng), rng)) break; if (!s.winner) endTurn(s); }
  const w = s.winner === 'player' ? (swap ? b : a) : s.winner === 'enemy' ? (swap ? a : b) : null;
  return { w, base: s.winner && s.winner !== 'draw' && !symbolOf(s, s.winner === 'player' ? 'enemy' : 'player').alive, rounds: s.turnNumber };
}
if (!isMainThread) parentPort.on('message', (j) => { const r = []; for (let i = 0; i < j.n; i++) r.push(fight(j.a, j.b, j.from + i)); parentPort.postMessage(r); });
else {
  const N = +process.argv[2] || 40, q = [], st = Object.fromEntries(IDS.map((id) => [id, { w: 0, g: 0, lost: 0 }])); let rounds = 0, all = 0, base = 0;
  for (let i = 0; i < IDS.length; i++) for (let j = i + 1; j < IDS.length; j++) for (let f = 0; f < N; f += 10) q.push({ a: IDS[i], b: IDS[j], from: +(env.SEED || 0) + f, n: Math.min(10, N - f) });
  await Promise.all(Array.from({ length: Math.min(+(env.CORES || 4), os.cpus().length) }, async () => {
    const w = new Worker(new URL(import.meta.url)); w.on('error', (e) => { throw e; });
    for (let j; (j = q.shift());) for (const r of await new Promise((ok) => { w.once('message', ok); w.postMessage(j); })) { all++; rounds += r.rounds; if (r.base) base++; for (const id of [j.a, j.b]) { st[id].g++; if (r.w === id) st[id].w++; else if (r.base) st[id].lost++; } }
    w.terminate();
  }));
  console.log(IDS.map((id) => `${id} ${COMMANDERS[id].hp || 125}hp ${Math.round(100 * st[id].w / st[id].g)}%`).join(' | '), `| ${(rounds / all).toFixed(1)} rounds, base falls ${Math.round(100 * base / all)}%`);
}
