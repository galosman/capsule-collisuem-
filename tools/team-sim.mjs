// Team balance: a chosen player team vs the original 5 (normal AI both sides, swapping sides to remove first-move bias).
// node tools/team-sim.mjs 60 enforcer,flameDragon,ironKnight,seaSerpent
import { createState, endTurn, mulberry32, isValidTeam, ORIGINAL_TEAM } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { applyAction } from '../tests/helpers.mjs';
const N = Number(process.argv[2] || 40);
const team = (process.argv[3] || 'enforcer,flameDragon,ironKnight,seaSerpent').split(',');
if (!isValidTeam(team)) throw new Error('invalid team: ' + team);
let wins = 0, games = 0;
for (let i = 0; i < N; i++) {
  const mine = i % 2 ? 'enemy' : 'player';
  const teams = { [mine]: team, [mine === 'player' ? 'enemy' : 'player']: ORIGINAL_TEAM };
  const rng = mulberry32(1000 + i);
  const s = createState({ map: i % 4 < 2 ? 'classic' : 'random', seed: 50 + i, teams });
  let n = 0;
  while (!s.winner && n++ < 400) {
    let g = 0; const t = s.turn;
    while (!s.winner && s.turn === t && g++ < 60) { if (!applyAction(s, planAction(s, t, 'normal', rng), rng)) break; }
    if (!s.winner) endTurn(s);
  }
  games++; if (s.winner === mine) wins++;
}
console.log(team.join('+'), 'vs original:', wins + '/' + games, Math.round(100 * wins / games) + '%');
