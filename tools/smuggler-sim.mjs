// The smuggler (smugglerBoss.js): two strings against three, what a fight looks like.  node tools/smuggler-sim.mjs 100
// CASES='[{"need":2},{"need":3,"tear":0}]' HP=380 AP=7 LV=9
import { createState, endTurn, mulberry32, CONFIG, knots, symbolOf } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { storyBattle } from '../src/storyBattles.js';
import { grownFor } from '../src/storyPassive.js';
import { applyAction, stepOut } from '../tests/helpers.mjs';
const N = +(process.argv[2] || 60), cases = JSON.parse(process.env.CASES || '[{"need":2},{"need":3}]');
for (const c of cases) {
  const hp = c.hp || +(process.env.HP || 0) || CONFIG.monsters.smBoss.hp, m = { win: 0, rounds: 0, windows: 0, first: 0, washed: 0, torn: 0, down: 0, up: 0, out: 0, inWin: 0, dull: 0 }, why = {}; CONFIG.monsters.smBoss.hp = hp;
  for (let i = 0; i < N; i++) {
    const so = storyBattle('facboss', i % 2 ? ['huntGuard', 'roadLucien'] : ['roadLucien', 'huntGuard']); so.story.goal = { ...so.story.goal, wrap: { ...so.story.goal.wrap, ...c } }; if (process.env.AP) so.apBy.enemy = +process.env.AP;
    const pts = +(process.env.LV || 0), rng = mulberry32(900 + i), s = createState({ seed: i, ...so, grown: pts ? grownFor({ protector: Math.ceil(pts / 3), striker: Math.ceil((pts - 1) / 3), tactician: Math.floor(pts / 3) }, 'facboss') : null });
    let open = 0, down = new Set(), first = 0;
    const look = () => { const b = s.goal.bound > 0; if (b && !open) { m.windows++; if (!first) first = s.turnNumber; } open = b; for (const u of s.units) { if (u.down && !down.has(u.id)) { down.add(u.id); m.down++; } if (u.alive && down.delete(u.id)) m.up++; } };
    for (let n = 0; !s.winner && n < 160; n++) {
      const t = s.turn; if (t === 'player' && s.tell) stepOut(s); let g = 0, before = knots(s);
      while (!s.winner && s.turn === t && g++ < 60) { const a = planAction(s, t, 'normal', rng); if (a.type === 'ability' && s.units.find((u) => u.id === a.unitId).type === 'roadSera') m.washed++; if (!applyAction(s, a, rng)) break; look(); }
      if (t === 'player') { if (s.goal.bound > 0) m.inWin++; else if (knots(s) <= before) m.dull++; }
      if (!s.winner) for (const e of endTurn(s)) if (e.type === 'tear') m.torn += e.n; look();
    }
    if (s.winner === 'player') m.win++; m.first += first; m.rounds += s.turnNumber; m.out += s.units.filter((u) => u.team === 'player' && !u.alive && !u.down && u.type !== 'symbol').length; const k = s.winner + ':' + s.winReason; why[k] = (why[k] || 0) + 1;
  }
  console.log(JSON.stringify(c), 'hp', hp, 'win', Math.round(100 * m.win / N) + '%', Object.entries(m).filter(([k]) => k !== 'win').map(([k, v]) => k + ' ' + (v / N).toFixed(1)).join('  '), JSON.stringify(why));
}
