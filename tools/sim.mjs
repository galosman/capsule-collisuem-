import { createState, mulberry32 } from '../src/rules.js';
import { playAiTurn, playRandomTurn, playGame } from '../tests/helpers.mjs';

function run(label, mkPolicies, n, map) {
  const res = { player: 0, enemy: 0, draw: 0, limit: 0, turns: 0, symbolKills: 0, ms: 0 };
  const t0 = Date.now();
  for (let i = 0; i < n; i++) {
    const rng = mulberry32(1000 + i);
    const s = createState({ map, seed: 5000 + i });
    playGame(s, mkPolicies(rng));
    res[s.winner]++;
    res.turns += s.turnNumber;
    if (s.winReason === 'limit') res.limit++;
  }
  res.ms = Date.now() - t0;
  console.log(
    label.padEnd(34), 'map=' + map.padEnd(7),
    'player', String(res.player).padStart(3), 'enemy', String(res.enemy).padStart(3), 'draw', String(res.draw).padStart(2),
    '| hit turn limit:', String(res.limit).padStart(2), '| avg turns:', (res.turns / n).toFixed(1), '|', res.ms + 'ms'
  );
}

const ai = (level, team) => (rng) => (s) => playAiTurn(s, team, level, rng);
const rnd = (team) => (rng) => (s) => playRandomTurn(s, team, rng);
const N = Number(process.argv[2] || 30);

for (const map of ['classic', 'random']) {
  run('normal(player) vs normal(enemy)', (rng) => ({ player: ai('normal', 'player')(rng), enemy: ai('normal', 'enemy')(rng) }), N, map);
  run('hard(player) vs normal(enemy)', (rng) => ({ player: ai('hard', 'player')(rng), enemy: ai('normal', 'enemy')(rng) }), N, map);
  run('normal(player) vs easy(enemy)', (rng) => ({ player: ai('normal', 'player')(rng), enemy: ai('easy', 'enemy')(rng) }), N, map);
  run('random(player) vs normal(enemy)', (rng) => ({ player: rnd('player')(rng), enemy: ai('normal', 'enemy')(rng) }), N, map);
  run('random(player) vs easy(enemy)', (rng) => ({ player: rnd('player')(rng), enemy: ai('easy', 'enemy')(rng) }), N, map);
}
