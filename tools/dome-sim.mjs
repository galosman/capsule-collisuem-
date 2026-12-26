// The commander's domes: what do AP costs, durations and cooldowns do to the Story fights, and how fast should Quota Dome charge?
//   node tools/dome-sim.mjs 60 [name part]      the computer plays your side (domePlan.js: it tries a few domes every time one is ready)
// Every line of SETS is one set of numbers, played in the same fights. FIGHTS=khe-boss,the-riot picks others. Runs on all cores.
import os from 'os';
import { Worker, isMainThread, parentPort } from 'worker_threads';
import { createState, endTurn, mulberry32, ORIGINAL_TEAM, livingUnits, isProp } from '../src/rules.js';
import { ZONES } from '../src/hubZones.js';
import { bossSetup } from '../src/ladderRivals.js';
import { COMMANDERS } from '../src/commanders.js';
import { BOSSES, bossOptions } from '../src/bossTuning.js';
import { storyBattle } from '../src/storyBattles.js';
import { packFight, firstSlots } from '../src/quickQuota.js';
import { DOME, DOMES_CONFIG } from '../src/domes.js';
import { createDomeMind } from '../src/domePlan.js';
import { createForesight } from '../src/foresight.js';
import { planAction } from '../src/ai.js';
import { playAiTurn, stepOut, applyAction, assertInvariants } from '../tests/helpers.mjs';

const QUOTA = { id: 'quotaDome', name: 'Quota Dome', kind: 'area', size: 3, fixed: true, effect: 'dome' };
const NO_ULT = { id: 'none', kind: 'none', charge: 1e9 };
const D = (cost, cooldown, o = {}) => ({ domes: true, cost, dome: { cooldown, ...o } });
export const SETS = {
  'no domes': {},
  'cost 1/2/3, every 3': D([1, 2, 3], 3), 'cost 1/2/3, every 4': D([1, 2, 3], 4), 'cost 1/2/3, every 5': D([1, 2, 3], 5),
  'cost 2/3/4, every 3': D([2, 3, 4], 3), 'cost 2/3/4, every 4': D([2, 3, 4], 4),
  'no stacks, every 4': D([1, 2, 3], 4, { stacks: false }),
  'quota 60 x2': { ult: { charge: 60, uses: 2 } }, 'quota 80 x2': { ult: { charge: 80, uses: 2 } }, 'quota 100 x2': { ult: { charge: 100, uses: 2 } },
  'quota 60 x1': { ult: { charge: 60, uses: 1 } }, 'quota 80 x1': { ult: { charge: 80, uses: 1 } }, 'quota 100 x1': { ult: { charge: 100, uses: 1 } },
  'one turn 60 x2': { ult: { charge: 60, uses: 2 }, life: 1 }, 'one turn 45 x2': { ult: { charge: 45, uses: 2 }, life: 1 }, 'one turn 60 x3': { ult: { charge: 60, uses: 3 }, life: 1 }, 'two turns 60 x2': { ult: { charge: 60, uses: 2 }, life: 2 }
};
const KINDS = ['woodDome', 'steelDome', 'iceDome'];
const encs = Object.values(ZONES).flatMap((z) => z.encounters.map((e) => ({ ...e, z })));
const base = { ...DOME };
function fight(id, name, seed) {
  const o = SETS[name], rng = mulberry32(seed * 7919 + 13);
  Object.assign(DOME, base, o.dome || {}); KINDS.forEach((k, i) => { DOMES_CONFIG[k].cost = (o.cost || [1, 2, 3])[i]; });
  DOMES_CONFIG.quotaDome.life = o.life || 1;
  COMMANDERS.hero.ult = o.ult ? { ...QUOTA, ...o.ult } : NO_ULT;   // nobody has another ULT, so only the domes make the difference
  let opts, quick = false;
  if (id === 'serpent') opts = storyBattle(id);
  else {
    const e = encs.find((q) => q.id === id), rs = e.boss ? bossSetup(e.rival) : null;
    if (rs) opts = { arena: e.z.arena || e.z.theme, ...bossOptions(id, e.symbolHp), teams: { player: null, enemy: e.team }, commanders: { player: 'hero', enemy: rs.kit }, rival: rs.rival };
    else { const f = packFight(e, e.z); quick = true; opts = { ...f.opts, teams: { player: firstSlots(ORIGINAL_TEAM.slice().sort(() => rng() - 0.5)), enemy: f.team }, commanders: { player: 'hero', enemy: null } }; }
  }
  const s = createState({ seed, ...opts, domes: o.domes ? { player: true } : null });
  const foe = createForesight(), mind = createDomeMind((q, t, l, r) => planAction(q, t, l, r));
  const out = { win: 0, rounds: 0, wood: 0, steel: 0, ice: 0, quota: 0, trap: 0, idle: 0, turns: 0 }; let n = 0;
  while (!s.winner && n++ < 160) {
    if (s.turn === 'player') {
      stepOut(s);
      for (let g = 0; g < 60 && !s.winner; g++) {
        const a = mind.next(s, 'player', 'normal', rng), before = s.units.length;
        if (!applyAction(s, a, rng)) break;
        assertInvariants(s);
        if (s.units.length > before && (a.type === 'dome' || a.type === 'ult')) { const d = s.units[s.units.length - 1]; out[d.type.replace('Dome', '')]++; if (livingUnits(s, 'enemy').some((u) => !isProp(u) && u.x >= d.x && u.x < d.x + 3 && u.z >= d.z && u.z < d.z + 3)) out.trap++; }
      }
    } else if (quick) { foe.forget(); for (let g = 0; g < 60 && !s.winner; g++) if (!applyAction(s, foe.next(s, 'enemy', 'normal', rng), rng)) break; } else playAiTurn(s, 'enemy', 'normal', rng);
    if (!s.winner) endTurn(s);
  }
  out.win = s.winner === 'player' ? 1 : 0; out.rounds = s.turnNumber; return out;
}
if (!isMainThread) parentPort.on('message', (j) => { const sum = {}; for (let i = 0; i < j.n; i++) for (const [k, v] of Object.entries(fight(j.id, j.set, j.from + i))) sum[k] = (sum[k] || 0) + v; parentPort.postMessage(sum); });
else {
  const N = +process.argv[2] || 40, ids = (process.env.FIGHTS || 'khe-boss,the-mayor,mar-boss,serpent,khe-dune,the-riot').split(','), sets = Object.keys(SETS).filter((k) => !process.argv[3] || k.match(process.argv[3])), res = {}, q = [];
  for (const set of sets) for (const id of ids) { res[set + id] = {}; for (let f = 0; f < N; f += 5) q.push({ id, set, from: 70000 + f, n: Math.min(5, N - f) }); }
  await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, async () => {
    const w = new Worker(new URL(import.meta.url), { argv: [] }); w.on('error', (e) => { throw e; });
    for (let j; (j = q.shift());) { const r = await new Promise((ok) => { w.once('message', ok); w.postMessage(j); }), t = res[j.set + j.id]; for (const k in r) t[k] = (t[k] || 0) + r[k]; }
    w.terminate();
  }));
  console.log('wins %'.padEnd(24), ids.map((i) => i.padStart(10)).join(''), '      all  rounds  wood steel ice quota per fight, trapping %');
  for (const set of sets) {
    const T = {}; for (const id of ids) for (const [k, v] of Object.entries(res[set + id])) T[k] = (T[k] || 0) + v;
    const all = N * ids.length, casts = T.wood + T.steel + T.ice + T.quota;
    console.log(set.padEnd(24), ids.map((id) => String(Math.round(100 * res[set + id].win / N)).padStart(10)).join(''), String(Math.round(100 * T.win / all)).padStart(9), (T.rounds / all).toFixed(1).padStart(7), ['wood', 'steel', 'ice', 'quota'].map((k) => (T[k] / all).toFixed(1).padStart(5)).join(''), casts ? String(Math.round(100 * T.trap / casts)).padStart(8) + '%' : '');
  }
}
