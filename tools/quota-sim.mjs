// "Make Your Quota" (quotaMode.js), computer against computer: how fights end, how long they take, who gets hurt.
// node tools/quota-sim.mjs [games] [map=court] [squad=6]   env: QUOTA='{"need":[80]}' tries other numbers, INSET=0 start corner, HUNT=1 = one side ignores the circle, AP=extra AP per turn, STAY=1 = the circle never moves
import { createState, endTurn, mulberry32, randomTeam, SQUAD_AP } from '../src/rules.js';
import { inCircle, QUOTA } from '../src/quotaMode.js';
import { ARENAS } from '../src/arenas.js';
import { planAction } from '../src/ai.js';
import { applyAction } from '../tests/helpers.mjs';
const N = +(process.argv[2] || 40), map = process.argv[3] || 'court', n = +(process.argv[4] || 6), CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
Object.assign(QUOTA, JSON.parse(process.env.QUOTA || '{}')); if (process.env.INSET) ARENAS[map].inset = +process.env.INSET;
const r = { player: 0, enemy: 0, draw: 0 }, why = {}, miss = [0, 0]; let rounds = 0, first = 0, inside = 0, turns = 0, ms = 0, worst = 0, hunt = 0, both = 0, settles = 0, contact = 0;
for (let i = 0; i < N; i++) {
  const rng = mulberry32(400 + i * 17), ap = SQUAD_AP[n] + +(process.env.AP || 0), hunter = process.env.HUNT ? (i % 2 ? 'player' : 'enemy') : null;
  const s = createState({ map, seed: i, squad: n, win: "quota", winOpts: { stay: !!process.env.STAY }, apBy: { player: ap, enemy: ap }, teams: { player: randomTeam(n, rng), enemy: randomTeam(n, rng) }, commanders: { player: CMDS[i % 6], enemy: CMDS[(i * 5 + 2) % 6] } });
  let k = 0, f = 0, c = 0;
  while (!s.winner && k++ < 200) {
    const t = s.turn, w = s.win, t0 = Date.now(); let g = 0;
    while (!s.winner && s.turn === t && g++ < 90) { if (hunter === t) delete s.win; const a = planAction(s, t, 'normal', rng); s.win = w; if (a.type === 'attack' && !c) c = s.turnNumber; if (!applyAction(s, a, rng)) break; }
    const d = Date.now() - t0; ms += d; worst = Math.max(worst, d); turns++;
    const m = inCircle(s, t); inside += m; if (m && !f) f = s.turnNumber;
    if (!s.winner) for (const e of endTurn(s)) if (e.type === 'quota') { settles++; if (e.late.length > 1) both++; else if (e.late.length) miss[e.late[0] === 'player' ? 0 : 1]++; }
  }
  r[s.winner || 'draw']++; why[s.winReason || 'stall'] = (why[s.winReason || 'stall'] || 0) + 1; rounds += s.turnNumber; first += f; contact += c; if (s.winner === hunter) hunt++;
}
const p = (x) => Math.round(100 * x / N) + '%';
console.log(`${map} ${n}v${n}: first player ${p(r.player)}, draws ${r.draw}, rounds ${(rounds / N).toFixed(1)}, first in circle round ${(first / N).toFixed(1)}, first attack round ${(contact / N).toFixed(1)}, people inside ${(inside / turns).toFixed(1)}`);
console.log(`  ends by ${Object.entries(why).map(([k, v]) => k + ' ' + p(v)).join(', ')} | watch hit zero ${settles}x: both short ${both}, only first ${miss[0]}, only second ${miss[1]}${process.env.HUNT ? ' | the side that ignores the circle wins ' + p(hunt) : ''} | CPU turn ${Math.round(ms / turns)} ms, worst ${worst}`);
