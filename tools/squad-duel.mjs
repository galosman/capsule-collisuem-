// A fixed core of characters against random squads, both sides played by the normal computer. 50% = as good as any random squad.
// node tools/squad-duel.mjs valen,firstMaiden,cassius 200   (SIZE=3 | 5 | 6, QUICK=1 = Quick Quota, CIRCLE=1 = Make Your Quota 6v6, BIG=1 = double AP, THINK=1 = both think ahead)
// Open seats are filled with random people; whoever doesn't fit any more (last one first) stays home.
import { createState, endTurn, mulberry32, randomTeam, bigTurnsFor, squadCost } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { ARENA_ORDER } from '../src/arenas.js';
import { COMMANDER_IDS } from '../src/commanders.js';
import { createForesight } from '../src/foresight.js';
import { quickRule } from '../src/quickQuota.js';
import { applyAction, bonesGo } from '../tests/helpers.mjs';
const E = process.env, size = E.CIRCLE ? 6 : E.QUICK ? 3 : +(E.SIZE || 5), N = +(process.argv[3] || 200), core = [];
const used = (l) => l.reduce((n, t) => n + squadCost(t), 0); for (const t of process.argv[2].split(',')) if (used(core) + squadCost(t) <= size) core.push(t);
let win = 0, rounds = 0; const did = {};
for (let i = 0; i < N; i++) {
  const rng = mulberry32(3100 + (i >> 1)), foe = randomTeam(size, rng), mine = [...core], me = i % 2 ? 'enemy' : 'player', cmd = COMMANDER_IDS[(i >> 1) % COMMANDER_IDS.length];
  for (const t of [...randomTeam(size, rng), ...randomTeam(size, rng)]) if (!mine.includes(t) && used(mine) + squadCost(t) <= size) mine.push(t);
  const s = createState({ squad: size, ...(E.CIRCLE ? { map: 'court14', win: 'quota', winOpts: { overtime: true } } : E.QUICK ? { map: ['quickKhemet', 'quickAshford', 'quickAzurea'][(i >> 1) % 3], win: 'quick' } : { map: ARENA_ORDER[(i >> 1) % ARENA_ORDER.length] }),
    seed: 400 + (i >> 1), commanders: { player: cmd, enemy: cmd }, teams: me === 'player' ? { player: mine, enemy: foe } : { player: foe, enemy: mine }, bigTurns: E.QUICK ? quickRule('skirmish') : E.BIG || E.CIRCLE ? bigTurnsFor(size) : false });
  const mind = { player: createForesight(), enemy: createForesight() };
  for (let t = 0; !s.winner && t < 200; t++) {
    const who = s.turn; mind[who].forget();
    for (let g = 0; !s.winner && s.turn === who && g < 60; g++) {
      const a = E.THINK ? mind[who].next(s, who, 'normal', rng, null, { plans: 3, again: 2 }) : planAction(s, who, 'normal', rng), u = s.units.find((x) => x.id === (a.unitId || a.attackerId));
      if (u && who === me && core.includes(u.type)) { const k = u.type + ':' + a.type; did[k] = (did[k] || 0) + 1; }
      if (!applyAction(s, a, rng)) break;
    }
    bonesGo(s, rng); if (!s.winner) endTurn(s);
  }
  rounds += s.turnNumber; if (s.winner === me) win++;
}
console.log(core.join('+'), Math.round(100 * win / N) + '%', N + ' fights', (rounds / N).toFixed(1) + ' rounds', JSON.stringify(did));
