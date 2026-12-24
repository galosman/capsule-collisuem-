// "Make Your Quota" (quotaMode.js), computer against computer: how fights end, how long they take, who gets hurt.
// node tools/quota-sim.mjs [games] [map=court] [squad=6]   env: SEED=first game, SWAP=1 = the same fights with the squads changing sides, QUOTA='{"fill":[0,8,14,19,21,22]}' tries other numbers, INSET=0 start corner, HUNT=1 = one side ignores the circle, AP=extra AP per turn, OT=1 = overtime (EVERY=, HURT=, FROM= other numbers), MOVE=1 = the circle moves, BIG=1 = double AP and two attacks each, BIGAP=1.5 / SWINGS=1 = other numbers for that
import { createState, endTurn, mulberry32, randomTeam, SQUAD_AP, BIG_TURNS, livingUnits, cfgOf, isProp } from '../src/rules.js';
import { inCircle, QUOTA } from '../src/quotaMode.js';
import { ARENAS } from '../src/arenas.js';
import { planAction } from '../src/ai.js';
import { applyAction } from '../tests/helpers.mjs';
const N = +(process.argv[2] || 40), map = process.argv[3] || 'court', n = +(process.argv[4] || 6), CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
const side = (a, b) => (process.env.SWAP ? { player: b, enemy: a } : { player: a, enemy: b });
for (const k of ['from', 'every', 'hurt']) if (process.env[k.toUpperCase()]) QUOTA.overtime[k] = +process.env[k.toUpperCase()];
if (process.env.BIGAP) BIG_TURNS.ap = +process.env.BIGAP; if (process.env.SWINGS) BIG_TURNS.swings = +process.env.SWINGS;
let reach = 0, longest = 0, early = [0, 0], acted = 0, alive = 0, hits = 0, acts = 0, left = 0;
Object.assign(QUOTA, JSON.parse(process.env.QUOTA || '{}')); if (process.env.INSET) ARENAS[map].inset = +process.env.INSET;
const r = { player: 0, enemy: 0, draw: 0 }, why = {}, made = [0, 0]; let firstMade = 0, firstWon = 0, at1 = 0; let rounds = 0, first = 0, inside = 0, turns = 0, ms = 0, worst = 0, hunt = 0, contact = 0;
for (let j = 0; j < N; j++) { const i = j + +(process.env.SEED || 0);
  const rng = mulberry32(400 + i * 17), ap = SQUAD_AP[n] + +(process.env.AP || 0), hunter = process.env.HUNT ? (i % 2 ? 'player' : 'enemy') : null;
  const s = createState({ map, seed: i, squad: n, win: "quota", bigTurns: !!process.env.BIG, winOpts: { stay: !process.env.MOVE, overtime: !!process.env.OT }, apBy: { player: ap, enemy: ap }, teams: side(randomTeam(n, rng), randomTeam(n, rng)), commanders: side(CMDS[i % 6], CMDS[(i * 5 + 2) % 6]) });
  let k = 0, f = 0, c = 0, lead1 = null;
  while (!s.winner && k++ < 200) {
    const t = s.turn, w = s.win, t0 = Date.now(), who = new Set(); let g = 0; const here = livingUnits(s, t).filter((u) => !cfgOf(u).isSymbol && !isProp(u)).length; alive += here;
    while (!s.winner && s.turn === t && g++ < 90) { if (hunter === t) delete s.win; const a = planAction(s, t, 'normal', rng); s.win = w; if (a.type === 'attack' && !c) c = s.turnNumber; if (a.type !== 'end') { acts++; const id = a.unitId || a.attackerId; if (id && !id.endsWith('symbol')) who.add(id); if (a.type === 'attack') hits++; } if (!applyAction(s, a, rng)) break; }
    acted += who.size; if (s.turnNumber <= 5) { early[0] += who.size; early[1] += here; } left += Math.max(0, s.ap);
    const d = Date.now() - t0; ms += d; worst = Math.max(worst, d); turns++;
    const m = inCircle(s, t); inside += m; if (m && !f) f = s.turnNumber;
    if (!s.winner) for (const e of endTurn(s)) if (e.type === 'fill' && e.made) { made[e.team === 'player' ? 0 : 1]++; if (!lead1) { lead1 = e.team; at1 += s.turnNumber; } }
  }
  if (lead1) { firstMade++; if (s.winner === lead1) firstWon++; }
  if (s.turnNumber >= QUOTA.overtime.from) reach++; longest = Math.max(longest, s.turnNumber);
  r[s.winner || 'draw']++; why[s.winReason || 'stall'] = (why[s.winReason || 'stall'] || 0) + 1; rounds += s.turnNumber; first += f; contact += c; if (s.winner === hunter) hunt++;
}
const p = (x) => Math.round(100 * x / N) + '%';
console.log(`${map} ${n}v${n}: first player ${p(r.player)}, draws ${r.draw}, rounds ${(rounds / N).toFixed(1)}, first in circle round ${(first / N).toFixed(1)}, first attack round ${(contact / N).toFixed(1)}, people inside ${(inside / turns).toFixed(1)}`);
console.log(`  ends by ${Object.entries(why).map(([k, v]) => k + ' ' + p(v)).join(', ')} | Quotas made ${made.join(' : ')}, the first one in round ${(at1 / firstMade).toFixed(1)}, and that side wins ${Math.round(100 * firstWon / firstMade)}%${process.env.HUNT ? ' | the side that ignores the circle wins ' + p(hunt) : ''} | CPU turn ${Math.round(ms / turns)} ms, worst ${worst}`);
console.log(`  per turn: ${(acted / turns).toFixed(1)} of ${(alive / turns).toFixed(1)} pieces act (${Math.round(100 * acted / alive)}%; first 5 rounds ${Math.round(100 * early[0] / early[1])}%), ${(acts / turns).toFixed(1)} actions, ${(hits / turns).toFixed(1)} attacks, AP left over ${(left / turns).toFixed(1)}`);
console.log(`  ${p(reach)} of the fights reach round ${QUOTA.overtime.from}, the longest took ${longest} rounds`);
