// How hard is each rank of the ranked Coliseum? The opponents exactly as ranked.js makes them against a stand-in for the player:
// the computer picking one action at a time, with a random squad. node tools/rank-sim.mjs [fights] [rank 0-6 or all] [gate = the rank-up fight]
// KIND=quick | duel | circle = only that kind of fight (default all three, they should be about equally hard)
// ME=3 = the stand-in thinks like the opponents of rank 3 and drafts as well as they do. SEED=first fight
// DEMO=1 = your side only has the demo's characters and commanders (demo.js), DEMO=both = the opponents too, DEMO=start = the squad a new demo player starts with
// SUBS=0 = nobody has a bench (before v2.250), SUBS=me | foe = only one side
// CAMPS=0 = the 3v3 opponents don't adapt to camps (campBreaker.js)
// MAP=steamHall = always on that board, VENTS=0 = its steam vents stay shut (vents.js)
// TRY='{"plans":4,"look":2}' or 'null' = other thinking, DRAFT=3 = another draft, for tuning KIND_PLAY
import { createState, endTurn, mulberry32, randomTeam } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { createForesight } from '../src/foresight.js';
import { rivalSetup } from '../src/ladderRivals.js';
import { foeFor, fieldOf, subsOf, draftBench, kindFor, KINDS, KIND_IDS, playOf, freshRank, RANKS, DIVS, LEGEND, draft } from '../src/ranked.js';
import { DEMO } from '../src/demo.js';
import { createProfile } from '../src/profile.js';
import { applyAction } from '../tests/helpers.mjs';
const [N = 30, which = 'all', gate] = process.argv.slice(2), E = process.env, S0 = +(E.SEED || 0), CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
const M = E.DEMO, mine = M ? DEMO.commanders : CMDS, fresh = createProfile({ getItem: () => null, setItem() {} }, { demo: DEMO });
const minds = { player: createForesight(), enemy: createForesight() };
for (let k = 0; k < RANKS.length; k++) for (const kind of gate ? ['duel'] : E.KIND ? [E.KIND] : KIND_IDS) {
  if (which !== 'all' && +which !== k) continue; if (gate && k === RANKS.length - 1) continue;
  const size = KINDS[kind].size, ME = E.ME ? playOf(+E.ME, kind) : null; let won = 0, rounds = 0, ms = 0, turns = 0, slow = 0; const why = {}, swaps = { player: 0, enemy: 0 };
  for (let i = S0; i < S0 + +N; i++) {
    const rng = mulberry32(77 + i * 31), rec = { ...freshRank(1000 + i * 101), div: Math.min(LEGEND, k * DIVS + (gate ? 2 : 1)), pts: gate ? 100 : 0, gate: k };
    while (kindFor(rec) !== kind || (!gate && foeFor(rec).rival >= 0)) rec.n++;
    const f = foeFor(rec), rs = f.rival >= 0 ? rivalSetup(f.rival) : null;
    if (M === 'both' && f.team) { f.team = randomTeam(size, rng, DEMO.units); f.cmd = DEMO.commanders[i % DEMO.commanders.length]; }
    if (E.MAP) f.map = E.MAP;
    if (E.TRY) f.think = E.TRY === 'null' ? null : { ...(f.think || {}), ...JSON.parse(E.TRY) }; if (E.DRAFT) f.team = draft(+E.DRAFT, rng, kind);
    const pt = ME ? draft(ME.draft, rng, kind) : M === 'start' ? fresh.teamFor(size) : randomTeam(size, rng, M ? DEMO.units : undefined), B = E.SUBS || '1';
    const subs = B === '0' ? null : subsOf(B === 'me' ? { bench: [] } : f, B === 'foe' ? [] : draftBench(pt, ME ? ME.draft : 1, rng, kind));
    const breakCamps = kind === 'quick' && E.CAMPS !== '0' ? { tries: f.think && f.think.plans < 3 ? 6 : 0 } : false, s = createState({ ...fieldOf(f), subs, breakCamps, seed: f.seed, cpu: { enemy: f.ai }, teams: { player: pt, enemy: f.team }, commanders: { player: mine[(i + Math.floor(i / 6)) % mine.length], enemy: rs ? rs.kit : f.cmd }, rival: rs ? rs.rival : null });
    if (E.VENTS === '0') s.vents = null;
    minds.player.forget(); minds.enemy.forget(); let n = 0;
    while (!s.winner && n++ < 160) {
      const t = s.turn, me = t === 'player' ? ME : f, t0 = performance.now(); let g = 0;
      while (!s.winner && s.turn === t && g++ < 60) { const a = me && me.think ? minds[t].next(s, t, me.ai, rng, me.style || null, me.think) : planAction(s, t, me ? me.ai : 'normal', rng, me && me.style); if (a.type === 'sub') swaps[t]++; if (!applyAction(s, a, rng)) break; }
      if (t === 'enemy') { const d = performance.now() - t0; ms += d; slow = Math.max(slow, d); turns++; }
      if (!s.winner) endTurn(s);
    }
    rounds += s.turnNumber; if (s.winner === 'player') won++; const w = s.winReason || 'none'; why[w] = (why[w] || 0) + 1;
  }
  console.log(`${RANKS[k].name.padEnd(12)}${kind.padEnd(7)}${gate ? 'rank-up ' : ''} you win ${Math.round(100 * won / N)}% of ${N} | ${(rounds / N).toFixed(1)} rounds | ${Object.entries(why).map(([a, b]) => a + ' ' + Math.round(100 * b / N) + '%').join(', ')} | subs a fight ${(swaps.player / N).toFixed(1)} you, ${(swaps.enemy / N).toFixed(1)} them | ${Math.round(ms / turns)} ms a turn, slowest ${Math.round(slow)}`);
}
