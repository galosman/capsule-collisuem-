// "Make Your Quota": what a circle that stays and one that moves do to a fight, computer against computer.
// node tools/quota-compare.mjs [games] [first seed]   env MOVE=1 = it moves, MAP=court12, BASE=1.3 (commander health). Prints one JSON line of sums, so runs can be added up.
import { createState, endTurn, mulberry32, randomTeam, cfgOf, livingUnits, SQUAD_AP } from '../src/rules.js';
import { inCircle, QUOTA } from '../src/quotaMode.js';
import { planAction } from '../src/ai.js';
import { applyAction } from '../tests/helpers.mjs';
if (process.env.BASE) QUOTA.base = +process.env.BASE;
const N = +(process.argv[2] || 40), from = +(process.argv[3] || 0), stay = !process.env.MOVE, C = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
const r = { games: 0, first: 0, rounds: 0, objective: 0, wipeout: 0, symbol: 0, kos: 0, firstKo: 0, attacks: 0, settles: 0, none: 0, one: 0, both: 0, flips: 0, contested: 0, empty: 0, turns: 0, inside: 0, paidFirst: 0, paidFirstWon: 0, walked: 0, el: {}, move: {}, reach: {}, unit: {} };
const add = (o, k, won) => { const a = o[k] || (o[k] = [0, 0]); a[0]++; if (won) a[1]++; };
for (let i = from; i < from + N; i++) {
  const rng = mulberry32(9000 + i * 13), ap = SQUAD_AP[6], teams = { player: randomTeam(6, rng), enemy: randomTeam(6, rng) };
  const s = createState({ map: process.env.MAP || 'court', seed: i, squad: 6, win: 'quota', winOpts: { stay }, apBy: { player: ap, enemy: ap }, teams, commanders: { player: C[i % 6], enemy: C[(i * 5 + 2) % 6] } });
  let k = 0, hold = null, firstKo = 0, paidFirst = null;
  while (!s.winner && k++ < 200) {
    const t = s.turn; let g = 0;
    while (!s.winner && s.turn === t && g++ < 90) {
      const a = planAction(s, t, 'normal', rng), n = s.units.filter((u) => !u.alive && !u.isProp).length;
      if (a.type === 'attack') r.attacks++; if (a.type === 'move') r.walked++;
      if (!applyAction(s, a, rng)) break;
      if (!firstKo && s.units.filter((u) => !u.alive).length > n) firstKo = s.turnNumber;
    }
    const p = inCircle(s, 'player'), e = inCircle(s, 'enemy'), h = p > e ? 'player' : e > p ? 'enemy' : null;
    r.turns++; r.inside += p + e; if (p && e) r.contested++; if (!p && !e) r.empty++; if (h && hold && h !== hold) r.flips++; if (h) hold = h;
    if (!s.winner) for (const ev of endTurn(s)) if (ev.type === 'quota') { r.settles++; const n = 2 - ev.late.length; r[n === 2 ? 'both' : n ? 'one' : 'none']++; if (n === 1 && !paidFirst) paidFirst = ev.late[0] === 'player' ? 'enemy' : 'player'; }
  }
  r.games++; r.rounds += s.turnNumber; if (s.winner === 'player') r.first++; r[s.winReason] = (r[s.winReason] || 0) + 1; r.firstKo += firstKo || s.turnNumber;
  r.kos += s.units.filter((u) => !u.alive && !cfgOf(u).isSymbol && !cfgOf(u).isProp).length; if (paidFirst) { r.paidFirst++; if (s.winner === paidFirst) r.paidFirstWon++; }
  for (const t of ['player', 'enemy']) for (const id of teams[t]) { const c = cfgOf({ type: id, team: t }), w = s.winner === t; add(r.el, c.element, w); add(r.move, c.flying ? 'fly' : c.movement || 'walk', w); add(r.reach, c.range > 1 ? 'ranged' : 'melee', w); add(r.unit, id, w); }
}
console.log(JSON.stringify(r));
