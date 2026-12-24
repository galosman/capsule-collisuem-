// Field commanders in Skirmish with the turns on trial: home vs each advisor, the same fights for all of them.
// node tools/advisor-sim.mjs GAMES [seed=0]   env: CMD=orphan  WIN=quota (circle + overtime, 6v6 on court14; else 5v5 duels on every map)
import '../src/quotaMode.js';
import { createState, endTurn, mulberry32, randomTeam, bigTurnsFor, SQUAD_AP } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { COMMANDER_IDS } from '../src/commanders.js';
import { FIELD } from '../src/fieldCommanders.js';
import { applyAction } from '../tests/helpers.mjs';
const N = +process.argv[2] || 60, seed0 = +process.argv[3] || 0, CMD = process.env.CMD || 'orphan', quota = process.env.WIN === 'quota', n = quota ? 6 : 5;
const MAPS = ['classic', 'random', 'khemet', 'ashford', 'azurea'], foes = COMMANDER_IDS.filter((c) => c !== CMD);
for (const adv of [null, ...FIELD[CMD].advisors]) {
  let w = 0, rounds = 0; const why = {};
  for (let i = seed0; i < seed0 + N; i++) {
    const rng = mulberry32(9000 + i * 13), me = i % 2 ? 'enemy' : 'player', foe = me === 'player' ? 'enemy' : 'player', of = (a, b) => ({ [me]: a, [foe]: b });
    const s = createState({ map: quota ? 'court14' : MAPS[(i >> 1) % 5], seed: i, squad: n, ...(quota ? { win: 'quota', winOpts: { overtime: true } } : {}), bigTurns: bigTurnsFor(n),
      apBy: { player: SQUAD_AP[n], enemy: SQUAD_AP[n] }, teams: of(randomTeam(n, rng), randomTeam(n, rng)), commanders: of(CMD, foes[i % foes.length]), field: adv ? { [me]: { advisor: adv } } : undefined });
    let k = 0; while (!s.winner && k++ < 200) { const t = s.turn; let g = 0; while (!s.winner && s.turn === t && g++ < 90) if (!applyAction(s, planAction(s, t, 'normal', rng), rng)) break; if (!s.winner) endTurn(s); }
    if (s.winner === me) { w++; why[s.winReason] = (why[s.winReason] || 0) + 1; } rounds += s.turnNumber;
  }
  console.log((quota ? 'circle ' : 'duel   ') + (adv || 'home').padEnd(16), Math.round(100 * w / N) + '% of ' + N, 'rounds ' + (rounds / N).toFixed(1), JSON.stringify(why));
}
