// "Quick Quota" (quickQuota.js), computer against computer: how long it takes, who wins, how it ends.
// node tools/quick-sim.mjs [games=60]   env: BASE=1.6 (commander health), AP=1|1.5|2 (times the normal 4), CALM=1 (normal first round), FIRST=0 | 20 TURNS=4 (another shield for whoever goes first), THINK=1 (both think ahead, as in the game), SIZE=3, MAP=quickSteam VENTS=0 (no steam), SEED=first game
import { createState, endTurn, mulberry32, randomTeam } from '../src/rules.js';
import { QUICK } from '../src/quickQuota.js';
import { createForesight } from '../src/foresight.js';
import { planAction } from '../src/ai.js';
import { applyAction } from '../tests/helpers.mjs';
const N = +(process.argv[2] || 60), E = process.env, size = +(E.SIZE || QUICK.squad), maps = E.MAP ? E.MAP.split(',') : ['quickKhemet', 'quickAshford', 'quickAzurea', 'quickSteam'], CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
const ap = +(E.AP || QUICK.ap), big = ap === 1 ? false : { ap, calm: !!E.CALM, first: E.FIRST ? (+E.FIRST ? { hp: +E.FIRST, turns: +(E.TURNS || 4) } : null) : QUICK.first };
if (E.BASE) QUICK.base = +E.BASE;
const won = { player: 0, enemy: 0, draw: 0 }, why = {}, per = {}; let rounds = 0, first = 0, acts = 0, ko1 = 0, longest = 0, lead = 0, led = 0;
for (let i = +(E.SEED || 0), n = 0; n < N; i++, n++) {
  const rng = mulberry32(900 + i * 13), pick = () => CMDS[Math.floor(rng() * CMDS.length)], map = maps[i % maps.length];
  const s = createState({ map, seed: i, squad: size, win: 'quick', bigTurns: big, teams: { player: randomTeam(size, rng), enemy: randomTeam(size, rng) }, commanders: { player: pick(), enemy: pick() } });
  if (E.VENTS === '0') s.vents = null;
  const minds = { player: createForesight(), enemy: createForesight() }; let f = 0, k = 0, l = null;
  while (!s.winner && k++ < 60) {
    const t = s.turn; let g = 0; minds[t].forget();
    while (!s.winner && s.turn === t && g++ < 60) {
      const a = E.THINK ? minds[t].next(s, t, 'normal', rng) : planAction(s, t, 'normal', rng);
      if (a.type === 'attack' && !f) f = s.turnNumber;
      if (a.type === 'end' || !applyAction(s, a, rng)) break; acts++;
      if (!l && s.win.score.player + s.win.score.enemy) { l = s.win.score.player ? 'player' : 'enemy'; if (s.turnNumber === 1) ko1++; }
    }
    if (!s.winner) endTurn(s);
  }
  won[s.winner || 'draw']++; const w = s.winReason || 'stall'; why[w] = (why[w] || 0) + 1; rounds += s.turnNumber; longest = Math.max(longest, s.turnNumber); first += f; per[map] = (per[map] || 0) + s.turnNumber;
  if (l) { lead++; if (l === s.winner) led++; }
}
const p = (x) => Math.round(100 * x / N) + '%';
console.log(`${size}v${size}, AP x${ap}${E.CALM ? ' calm' : ''}: first player ${p(won.player)}, draws ${won.draw}, rounds ${(rounds / N).toFixed(1)} (longest ${longest}), first attack round ${(first / N).toFixed(1)}, KO in round 1 ${p(ko1)}, actions ${(acts / N).toFixed(0)} | ${Object.entries(why).map(([a, b]) => a + ' ' + p(b)).join(', ')} | first KO wins ${Math.round(100 * led / lead)}%`);
