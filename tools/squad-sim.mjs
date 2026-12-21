// Any-size squads (v2.47): AI vs AI with random teams per squad size. Reports first-player win rate, average
// full rounds, wipeout share and stalls, so SQUAD_AP (rules.js) can be tuned. AP override: AP=3,4,4,5,6,7,8,9
// node tools/squad-sim.mjs 40 [sizes=1,2,3,4,5,6,7,8]
import { createState, endTurn, mulberry32, randomTeam, SQUAD_AP } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { applyAction } from '../tests/helpers.mjs';
const N = Number(process.argv[2] || 40);
const sizes = (process.argv[3] || '1,2,3,4,5,6,7,8').split(',').map(Number);
const apOver = process.env.AP ? process.env.AP.split(',').map(Number) : null;
const MAPS = ['classic', 'random', 'khemet', 'ashford', 'azurea'];
const CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
for (const n of sizes) {
  let p1 = 0, rounds = 0, wipe = 0, stall = 0, ms = 0;
  for (let i = 0; i < N; i++) {
    const rng = mulberry32(9000 + i * 31 + n);
    const map = n >= 6 && i % 5 < 2 ? 'khemet' : MAPS[i % MAPS.length];
    const ap = apOver ? apOver[n - 1] : SQUAD_AP[n];
    const s = createState({ map, seed: 70 + i, squad: n, apBy: { player: ap, enemy: ap }, teams: { player: randomTeam(n, rng), enemy: randomTeam(n, rng) },
      commanders: { player: CMDS[i % CMDS.length], enemy: CMDS[(i * 7 + 3) % CMDS.length] } });
    const t0 = Date.now(); let k = 0;
    while (!s.winner && k++ < 300) {
      let g = 0; const t = s.turn;
      while (!s.winner && s.turn === t && g++ < 80) { if (!applyAction(s, planAction(s, t, 'normal', rng), rng)) break; }
      if (!s.winner) endTurn(s);
    }
    ms += Date.now() - t0;
    if (!s.winner) stall++; else { if (s.winner === 'player') p1++; if (s.winReason === 'wipeout') wipe++; }
    rounds += s.turnNumber;
  }
  console.log(`${n}v${n} AP ${apOver ? apOver[n - 1] : SQUAD_AP[n]}: first player ${Math.round(100 * p1 / N)}%  rounds ${(rounds / N).toFixed(1)}  wipeouts ${Math.round(100 * wipe / N)}%  stalls ${stall}  ${Math.round(ms / N)} ms/game`);
}
