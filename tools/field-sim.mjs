// Field commander balance: a commander on the field with each advisor against the same commander at home, both against every
// other commander at home (normal AI, sides swapped, same seeds for every variant).   node tools/field-sim.mjs [fights per foe=20]
// env: CMD=kael, SEED, CORES=4, STATS='{"hp":130}' = other numbers for the fielded piece, FIELDS='{"bonusAp":1}' = other FIELD numbers,
// PCT='{"bountyHunter":0.1}' = other team-up boosts, SAME=1 = both sides get the same random squad, WIN=quota = circle mode (6v6, double AP, overtime), BIG=1 = double AP duel
import os from 'os';
import { Worker, isMainThread, parentPort } from 'worker_threads';
import '../src/quotaMode.js';
import { CONFIG, createState, endTurn, mulberry32, randomTeam, bigTurnsFor } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { COMMANDER_IDS } from '../src/commanders.js';
import { FIELD, ADVISORS } from '../src/fieldCommanders.js';
import { GLASSES, HUMAN_DRUG } from '../src/glasses.js';
import { applyAction, assertInvariants } from '../tests/helpers.mjs';
const env = process.env, N = Number(process.argv[2] || 20), CMD = env.CMD || 'orphan', quota = env.WIN === 'quota', n = quota ? 6 : 5;
Object.assign(CONFIG.monsters[FIELD[CMD].type], JSON.parse(env.STATS || '{}')); Object.assign(FIELD[CMD], JSON.parse(env.FIELDS || '{}')); for (const [a, p] of Object.entries(JSON.parse(env.PCT || '{}'))) ADVISORS[a].boost.pct = p;
const drug = JSON.parse(env.DRUG || '{}'); Object.assign(GLASSES.ult, drug); for (const k of ['charge', 'uses']) if (drug[k]) HUMAN_DRUG[k] = drug[k];   // DRUG='{"times":4}' = other numbers for Therma's field ULT
function play({ adv, foe, i }) {
  const seed = 9000 + Number(env.SEED || 1) * 1000 + COMMANDER_IDS.indexOf(foe) * 500 + i, rng = mulberry32(seed), me = i % 2 ? 'enemy' : 'player', you = me === 'player' ? 'enemy' : 'player';
  const t = env.SAME || quota ? randomTeam(n, rng) : null;
  const s = createState({ map: quota ? 'court14' : seed % 4 < 2 ? 'classic' : 'random', seed, commanders: { [me]: CMD, [you]: foe }, field: adv ? { [me]: { advisor: adv } } : {}, ...(t ? { squad: n, teams: { player: t, enemy: t } } : {}),
    bigTurns: quota || env.BIG ? bigTurnsFor(n) : false, ...(quota ? { win: 'quota', winOpts: { overtime: true } } : {}) });
  let k = 0;
  while (!s.winner && k++ < 300) {
    let g = 0; const who = s.turn;
    while (!s.winner && s.turn === who && g++ < 90) { if (!applyAction(s, planAction(s, who, 'normal', rng), rng)) break; if (!t) assertInvariants(s); }
    if (!s.winner) endTurn(s);
  }
  return { adv, r: s.winner === me ? 1 : s.winner === you ? 0 : null };
}
if (!isMainThread) parentPort.on('message', (jobs) => parentPort.postMessage(jobs.map(play)));
else {
  const vars = [null, ...FIELD[CMD].advisors], jobs = [], st = new Map(vars.map((v) => [v, [0, 0, 0]]));
  for (const adv of vars) for (const foe of COMMANDER_IDS) for (let i = 0; i < N; i++) jobs.push({ adv, foe, i });
  await Promise.all(Array.from({ length: Math.min(Number(env.CORES || 4), os.cpus().length) }, async () => {
    const w = new Worker(new URL(import.meta.url)); w.on('error', (e) => { throw e; });
    while (jobs.length) for (const x of await new Promise((ok) => { w.once('message', ok); w.postMessage(jobs.splice(0, 6)); })) { const c = st.get(x.adv); c[0]++; if (x.r) c[1]++; if (x.r === null) c[2]++; }
    w.terminate();
  }));
  console.log(vars.map((v) => { const [g, w, d] = st.get(v); return `${v ? 'field+' + v : 'home'} ${Math.round(100 * w / g)}%${d ? ' (' + d + ' draws)' : ''}`; }).join(' | '), `| ${N * COMMANDER_IDS.length} fights each`);
}
