// How hard is each rank of the ranked Coliseum? The opponents exactly as ranked.js makes them against a stand-in for the player:
// the usual Normal computer with a random squad. node tools/rank-sim.mjs [fights] [rank 0-6 or all] [gate = the rank-up fight]
// ME=3 = the stand-in thinks like the opponents of rank 3 and drafts as well as they do. SEED=first fight
import { createState, endTurn, mulberry32, randomTeam } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { createForesight } from '../src/foresight.js';
import { STAGES } from '../src/ladder.js';
import { rivalSetup } from '../src/ladderRivals.js';
import { foeFor, freshRank, RANKS, FOES, DIVS, LEGEND, draft } from '../src/ranked.js';
import { applyAction } from '../tests/helpers.mjs';
const [N = 30, which = 'all', gate] = process.argv.slice(2), S0 = +(process.env.SEED || 0), ME = process.env.ME ? FOES[+process.env.ME] : null, CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
const minds = { player: createForesight(), enemy: createForesight() };
for (let k = 0; k < RANKS.length; k++) {
  if (which !== 'all' && +which !== k) continue; if (gate && k === RANKS.length - 1) continue;
  let won = 0, rounds = 0, wipe = 0, ms = 0, turns = 0;
  for (let i = S0; i < S0 + +N; i++) {
    const rng = mulberry32(77 + i * 31), f = foeFor({ ...freshRank(1000 + i * 101), div: Math.min(LEGEND, k * DIVS + (gate ? 2 : 1)), pts: gate ? 100 : 0, gate: k, n: 0 }), rs = f.rival >= 0 ? rivalSetup(f.rival) : null;
    const s = createState({ ...(f.stage >= 0 ? { mapRows: STAGES[f.stage].map, arena: STAGES[f.stage].arena || null } : { map: f.map }), seed: f.seed, cpu: { enemy: f.ai }, teams: { player: ME ? draft(ME.draft, rng) : randomTeam(5, rng), enemy: f.team }, commanders: { player: CMDS[i % 6], enemy: rs ? rs.kit : f.cmd }, rival: rs ? rs.rival : null });
    minds.player.forget(); minds.enemy.forget(); let n = 0;
    while (!s.winner && n++ < 160) {
      const t = s.turn, me = t === 'player' ? ME : f, t0 = performance.now(); let g = 0;
      while (!s.winner && s.turn === t && g++ < 60) if (!applyAction(s, me && me.think ? minds[t].next(s, t, me.ai, rng, me.style || null, me.think) : planAction(s, t, me ? me.ai : 'normal', rng, me && me.style), rng)) break;
      if (t === 'enemy') { ms += performance.now() - t0; turns++; }
      if (!s.winner) endTurn(s);
    }
    rounds += s.turnNumber; if (s.winner === 'player') won++; if (s.winReason === 'wipeout') wipe++;
  }
  console.log(`${RANKS[k].name.padEnd(12)}${gate ? ' rank-up' : ''} you win ${Math.round(100 * won / N)}% of ${N} | ${(rounds / N).toFixed(1)} rounds | ${Math.round(100 * wipe / N)}% wipeouts | ${Math.round(ms / turns)} ms a turn`);
}
