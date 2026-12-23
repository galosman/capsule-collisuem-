// v2.11: AI vs AI on every arena (fairness + no stalemates). node tools/arena-sim.mjs [games] [teamA] [teamB]
import { createState, mulberry32 } from '../src/rules.js';
import { playAiTurn, playGame } from '../tests/helpers.mjs';
import { ARENA_ORDER } from '../src/arenas.js';
const N = Number(process.argv[2] || 30);
const teams = process.argv[3] ? { player: process.argv[3].split(','), enemy: (process.argv[4] || process.argv[3]).split(',') } : null;
for (const map of process.env.MAP ? [process.env.MAP] : ARENA_ORDER) {
  const r = { player: 0, enemy: 0, draw: 0, limit: 0, turns: 0, falls: 0 }; const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const rng = mulberry32(900 + i), s = createState({ map, seed: 70 + i, teams });
    playGame(s, { player: (st) => playAiTurn(st, 'player', 'normal', rng), enemy: (st) => playAiTurn(st, 'enemy', 'normal', rng) });
    r[s.winner]++; r.turns += s.turnNumber; if (s.winReason === 'limit') r.limit++;
  }
  console.log(map.padEnd(8), s(r.player), 'vs', s(r.enemy), 'draw', r.draw, '| limit', r.limit, '| avg turns', (r.turns / N).toFixed(1), '|', Date.now() - t0, 'ms');
}
function s(n) { return String(n).padStart(3); }
