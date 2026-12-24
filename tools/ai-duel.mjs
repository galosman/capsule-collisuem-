// Two versions of the computer against each other in Make Your Quota with double AP: is the new one stronger?
// node tools/ai-duel.mjs OTHER_AI.js [games]   env: AHEAD=0 = the new one doesn't think ahead, PLANS=6 / AGAIN=3 = how many turns it tries, WORTH='{"score":1}' = other values, LEVEL= / FOE= difficulty, SEED=first game
import { createState, endTurn, mulberry32, randomTeam, SQUAD_AP, livingUnits, attackTargets, cfgOf } from '../src/rules.js';
import '../src/quotaMode.js';
import { planAction } from '../src/ai.js';
import { createForesight, FORESIGHT, WORTH } from '../src/foresight.js';
import { applyAction } from '../tests/helpers.mjs';
const there = new URL(process.argv[2], 'file://' + process.cwd() + '/'), old = await import(there); await import(new URL('./quotaMode.js', there));
const N = +(process.argv[3] || 40), CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
const LEVEL = process.env.LEVEL || 'normal'; if (process.env.PLANS) FORESIGHT[LEVEL].plans = +process.env.PLANS; if (process.env.AGAIN) FORESIGHT[LEVEL].again = +process.env.AGAIN;
Object.assign(WORTH, JSON.parse(process.env.WORTH || '{}'));
const mind = createForesight(), ahead = process.env.AHEAD !== '0';
let won = 0, draws = 0, rounds = 0, ms = 0; const st = { new: [0, 0, 0, 0, 0], old: [0, 0, 0, 0, 0] };   // turns, attacks, AP left, AP left with a target in reach, KOs
for (let j = 0; j < N * 2; j++) {   // every fight twice, changing sides
  const i = (j >> 1) + +(process.env.SEED || 0), mine = j % 2 ? 'player' : 'enemy', rng = mulberry32(400 + i * 17), ap = SQUAD_AP[6];
  const s = createState({ map: 'court14', seed: i, squad: 6, win: 'quota', bigTurns: true, winOpts: { overtime: process.env.OT !== '0' }, apBy: { player: ap, enemy: ap }, teams: { player: randomTeam(6, rng), enemy: randomTeam(6, rng) }, commanders: { player: CMDS[i % 6], enemy: CMDS[(i * 5 + 2) % 6] } });
  let k = 0;
  while (!s.winner && k++ < 120) {
    const t = s.turn, me = t === mine, a = st[me ? 'new' : 'old'], foes = () => livingUnits(s).filter((u) => u.team !== t).length, before = foes(), t0 = Date.now(); let g = 0;
    while (!s.winner && s.turn === t && g++ < 90) { const act = me && ahead ? mind.next(s, t, LEVEL, rng) : (me ? planAction : old.planAction)(s, t, me ? LEVEL : process.env.FOE || 'normal', rng); if (act.type === 'attack') a[1]++; if (!applyAction(s, act, rng)) break; }
    if (me) ms += Date.now() - t0;
    a[0]++; a[2] += s.ap; a[4] += before - foes(); if (s.ap >= 2 && livingUnits(s, t).some((u) => !cfgOf(u).isSymbol && attackTargets(s, u).length)) a[3] += s.ap;
    if (!s.winner) endTurn(s);
  }
  rounds += s.turnNumber; if (s.winner === mine) won++; else if (!s.winner || s.winner === 'draw') draws++;
}
const f = (a) => `${(a[1] / a[0]).toFixed(2)} attacks, ${(a[4] / a[0]).toFixed(2)} KOs, ${(a[2] / a[0]).toFixed(1)} AP left (${(a[3] / a[0]).toFixed(1)} of it with somebody in reach)`;
console.log(`${LEVEL + (ahead ? ', thinking ahead ' + FORESIGHT[LEVEL].plans + ' turns' : '')}: new wins ${Math.round(100 * won / (N * 2))}% of ${N * 2} (draws ${draws}), ${(rounds / N / 2).toFixed(1)} rounds, ${Math.round(ms / st.new[0])} ms a turn\n  new: ${f(st.new)}\n  old: ${f(st.old)}`);
