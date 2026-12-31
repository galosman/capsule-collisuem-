// Safe zones (safeZone.js), computer against computer: what the computer's own line-up and its subs are worth.
// node tools/subs-sim.mjs [pairs=60]   every pair = the same squads and benches twice, changing sides
// FIELD=orphan:kira = both sides have that commander on the field with that advisor
// env: TRY=subs (one side may sub, the other can't) | place (one side lines up by itself, the other takes the usual spots) | cost (subs for COST against today's price) | walk (both subs, one side's zone follows its commander)
//      TRY=both (both subs) | none (nobody), to compare who wins going first, NOPLACE=1 = the usual start tiles (Ranked), REACH=3 = another zone size
//      WIN=quick SQUAD=3 = Quick Quota with its shield for going first
//      MAP=court14 WIN=quota SQUAD=6 BIG=1 (double AP) THINK=1 (both think a turn ahead, slow) COST=1 SEED=0
import { createState, endTurn, mulberry32, randomTeam, bigTurnsFor, unitById, cfgOf } from '../src/rules.js';
import { SAFE, autoPlace, randomBench, benchSize } from '../src/safeZone.js';
import { quickRule } from '../src/quickQuota.js';
import { WIN_MODES } from '../src/objectives.js';
import '../src/quotaMode.js';
import { planAction } from '../src/ai.js';
import { createForesight } from '../src/foresight.js';
import { applyAction } from '../tests/helpers.mjs';
const E = process.env, N = +(process.argv[2] || 60), TRY = E.TRY || 'subs', map = E.MAP || 'classic', n = +(E.SQUAD || (E.WIN ? 6 : 5)), cost = +(E.COST || SAFE.cost);
if (E.REACH) SAFE.reach = +E.REACH; const quick = E.WIN === 'quick';
const CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
let won = 0, first = 0, draws = 0, subs = 0, mineSubs = 0, rounds = 0, saved = 0; const why = {}, ins = {};
for (let i = 0; i < N * 2; i++) {
  const g = (i >> 1) + +(E.SEED || 0), rng = mulberry32(900 + g * 31), flip = i % 2, me = flip ? 'enemy' : 'player', it = flip ? 'player' : 'enemy';
  const A = randomTeam(n, rng), B = randomTeam(n, rng), a = randomBench(A, benchSize(n), rng), b = randomBench(B, benchSize(n), rng), cm = [CMDS[g % 6], CMDS[(g * 5 + 2) % 6]];
  const [fc, adv] = (E.FIELD || '').split(':'), fields = fc ? { player: { advisor: adv }, enemy: { advisor: adv } } : {}; if (fc) cm[0] = cm[1] = fc;
  const s = createState({ map: quick ? WIN_MODES.quick.maps[g % 3] : map, seed: g, field: fields, squad: n, win: E.WIN || null, winOpts: { overtime: true }, bigTurns: quick ? quickRule('ranked') : E.BIG ? bigTurnsFor(n) : false, teams: { [me]: A, [it]: B }, commanders: { [me]: cm[0], [it]: cm[1] },
    subs: { cost, walk: TRY === 'walk' && { [me]: true }, bench: { [me]: TRY === 'none' ? [] : a, [it]: TRY === 'subs' || TRY === 'none' ? [] : b } } });
  if (!E.NOPLACE) { if (TRY !== 'place') autoPlace(s, it, rng); autoPlace(s, me, rng); }
  const minds = { player: createForesight(), enemy: createForesight() }; let k = 0;
  while (!s.winner && k++ < 160) {
    const t = s.turn; if (TRY === 'cost') s.subs.cost = t === me ? cost : SAFE.cost; let c = 0;
    while (!s.winner && s.turn === t && c++ < 80) {
      const act = E.THINK ? minds[t].next(s, t, 'normal', rng) : planAction(s, t, 'normal', rng);
      if (act.type === 'sub') { subs++; if (t === me) mineSubs++; const q = s.bench[t].find((x) => x.id === act.inId).type; ins[q] = (ins[q] || 0) + 1; }
      if (!applyAction(s, act, rng)) break;
    }
    if (!s.winner) endTurn(s);
  }
  if (s.winner === me) won++; if (s.winner === 'player') first++; if (!['player', 'enemy'].includes(s.winner)) draws++;
  rounds += s.turnNumber; why[s.winReason || 'stall'] = (why[s.winReason || 'stall'] || 0) + 1;
}
const p = (x) => Math.round(1000 * x / (N * 2)) / 10 + '%';
console.log(`${TRY} ${map} ${n}v${n}${E.WIN ? ' ' + E.WIN : ''}${E.BIG ? ' big' : ''}${E.THINK ? ' thinking' : ''}: the side that has it wins ${p(won)} (draws ${draws}), first player ${p(first)}, rounds ${(rounds / N / 2).toFixed(1)}, subs per fight ${(subs / N / 2).toFixed(2)} (its own ${(mineSubs / N / 2).toFixed(2)}) | ${Object.entries(why).map(([w, c]) => w + ' ' + p(c)).join(', ')} | in: ${Object.entries(ins).sort((x, y) => y[1] - x[1]).slice(0, 5).map((e) => e.join(' ')).join(', ')}`);
