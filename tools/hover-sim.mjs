// Flyers over water: how often they stop there, how often they are forced down (Tired), and what squads with a flyer win.
// Random squads, one side always has the flyer, the other never. Maps with water only.
// node tools/hover-sim.mjs [fights per map] [type]   env: BIG=1 = double AP (duel), MAPS=south,classic
import { createState, endTurn, mulberry32, randomTeam, isValidTeam, bigTurnsFor, SQUAD_AP, livingUnits, terrainAt, cfgOf } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { applyAction } from '../tests/helpers.mjs';
const N = +(process.argv[2] || 60), type = process.argv[3] || 'flameDragon', MAPS = (process.env.MAPS || 'classic,random,south').split(','), CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
const pick = (rng, has) => { for (;;) { const t = randomTeam(5, rng); if (t.includes(type) === has && isValidTeam(t, 5) && !(type !== 'flameDragon' && t.includes('flameDragon')) && !(type !== 'valkyrie' && t.includes('valkyrie'))) return t; } };
let all = 0, total = 0;
for (const map of MAPS) {
  let w = 0, rounds = 0, over = 0, turns = 0, down = 0;
  for (let i = 0; i < N; i++) {
    const rng = mulberry32(900 + i * 13), me = i % 2 ? 'enemy' : 'player', foe = me === 'player' ? 'enemy' : 'player', of = (a, b) => ({ [me]: a, [foe]: b });
    const s = createState({ map, seed: i, bigTurns: process.env.BIG ? bigTurnsFor(5) : false, ...(process.env.BIG ? { apBy: { player: SQUAD_AP[5], enemy: SQUAD_AP[5] } } : {}), teams: of(pick(rng, true), pick(rng, false)), commanders: of(CMDS[Math.floor(rng() * 6)], CMDS[Math.floor(rng() * 6)]) });
    let k = 0;
    while (!s.winner && k++ < 200) {
      const t = s.turn; let g = 0; while (!s.winner && s.turn === t && g++ < 90) if (!applyAction(s, planAction(s, t, 'normal', rng), rng)) break;
      if (s.winner) break;
      if (t === me) for (const u of livingUnits(s, t)) if (u.type === type) { turns++; if (terrainAt(s, u.x, u.z) === 'Water') over++; }
      down += (endTurn(s) || []).filter((e) => e.type === 'land').length;
    }
    rounds += s.turnNumber; if (s.winner === me) w++;
  }
  all += w; total += N;
  console.log(map.padEnd(10), type, (100 * w / N).toFixed(0) + '% wins, ' + (rounds / N).toFixed(1) + ' rounds, ends ' + (100 * over / turns).toFixed(1) + '% of its turns over water, forced down ' + (down / N).toFixed(2) + ' times a fight');
}
console.log('together ' + (100 * all / total).toFixed(1) + '% of ' + total);
