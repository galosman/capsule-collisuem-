// Story mission balance: the AI plays the player's side.  node tools/story-sim.mjs 60 [battle]
// London Beak: TRAPS=0..3 = how many traps were laid well (default 3), LV=9 = points of the leveled passive.
import { createState, endTurn, mulberry32, reachable, performMove, symbolOf } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { autoAction } from '../src/autoPlay.js';
import { STORY_BATTLES, storyBattle } from '../src/storyBattles.js';
import { grownFor } from '../src/storyPassive.js';
import { applyAction, assertInvariants, stepOut } from '../tests/helpers.mjs';
const N = Number(process.argv[2] || 60), ids = process.argv[3] ? [process.argv[3]] : Object.keys(STORY_BATTLES);
function flood(s, goal) {
  const n = s.board.length, d = Array.from({ length: n }, () => Array(n).fill(99)), q = goal.map((g) => g.slice()); for (const [x, z] of q) d[z][x] = 0;
  while (q.length) { const [x, z] = q.shift(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = x + a, j = z + b; if (i < 0 || j < 0 || i >= n || j >= n || d[j][i] < 99 || ['Pillar', 'Crate', 'Water'].includes(s.board[j][i])) continue; d[j][i] = d[z][x] + 1; q.push([i, j]); } }
  return d;
}
for (const id of ids) {
  const why = {}; let w = 0, turns = 0, leadUp = 0, caught = 0;
  for (let i = 0; i < N; i++) {
    const b = STORY_BATTLES[id], rng = mulberry32(5000 + i), pool = b.lend.slice().sort(() => rng() - 0.5);
    const so = storyBattle(id, pool); if (so.story.goal && so.story.goal.snares) so.story.goal = { ...so.story.goal, snares: so.story.goal.snares.slice(0, process.env.TRAPS === undefined ? 3 : +process.env.TRAPS) };
    if (so.story.goal && so.story.goal.wrap) so.story.goal = { ...so.story.goal, wrap: { ...so.story.goal.wrap, ...(process.env.NEED ? { need: +process.env.NEED } : {}), ...JSON.parse(process.env.WRAP || '{}') } };   // v2.240 the smuggler: NEED=2, WRAP='{"tear":0}'
    const pts = +(process.env.LV || 0), s = createState({ seed: i, ...so, grown: pts ? grownFor({ protector: Math.ceil(pts / 3), striker: Math.ceil((pts - 1) / 3), tactician: Math.floor(pts / 3) }, id) : null });
    let n = 0;
    while (!s.winner && n++ < 200) {
      let g = 0; const t = s.turn;
      // reach goals: walk the escort to the closest tile to the exit once per turn (the AI doesn't know the goal)
      if (t === 'player' && s.goal && s.goal.kind === 'reach' && s.turnNumber > (Number(process.env.WAIT) || 0)) {
        const u = s.units.find((q) => q.type === s.goal.who), d = flood(s, s.goal.tiles), r = reachable(s, u); let best = d[u.z][u.x], at = null;
        for (const k of r.dist.keys()) { const [x, z] = k.split(',').map(Number); if (d[z][x] < best) { best = d[z][x]; at = [x, z]; } }
        if (at) performMove(s, u, at[0], at[1]);
      }
      // a boss attack is on its way: a person walks their commander out of it first (DODGE=0 = stands still)
      if (t === 'player' && s.tell && process.env.DODGE !== '0') { stepOut(s); const h = symbolOf(s, 'player'); if (s.tell.tiles.some((q) => q.x === h.x && q.z === h.z)) caught++; }
      while (!s.winner && s.turn === t && g++ < 80) { const a = (t === 'player' && s.goal && s.goal.kind === 'rescue' ? autoAction : planAction)(s, t, 'normal', rng); if (!applyAction(s, a, rng)) break; assertInvariants(s); }
      if (!s.winner) endTurn(s);
    }
    if (s.winner === 'player') w++; const k = s.winner + ':' + s.winReason; why[k] = (why[k] || 0) + 1; turns += s.turnNumber; if (s.units.find((u) => (u.base || u.type) === b.lead).alive) leadUp++;
  }
  console.log(id.padEnd(9), 'win', Math.round(100 * w / N) + '%', 'rounds', (turns / N).toFixed(1), 'lead alive', Math.round(100 * leadUp / N) + '%', JSON.stringify(why), caught ? 'commander caught by a shown attack ' + (caught / N).toFixed(2) + 'x per fight' : '');
}
