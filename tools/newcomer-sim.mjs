// How strong is one capsule? Both sides get the same random squad, one of them swaps its first member for TYPE. 50% = as good as an average one.
// node tools/newcomer-sim.mjs thermaFire,londonBeak,flameDragon 200    (BIG=1 = double AP, STATS='{"hp":80}' = other numbers for the first type)
import { createState, endTurn, mulberry32, randomTeam, openTesterUnits, bigTurnsFor, CONFIG, ROSTER } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { ARENA_ORDER } from '../src/arenas.js';
import { COMMANDER_IDS } from '../src/commanders.js';
import { applyAction } from '../tests/helpers.mjs';
openTesterUnits(); const types = process.argv[2].split(','); for (const t of types) if (!ROSTER.includes(t)) ROSTER.push(t);   // Therma's forms on their own
const N = Number(process.argv[3] || 200); Object.assign(CONFIG.monsters[types[0]], JSON.parse(process.env.STATS || '{}'));
for (const type of types) {
  let win = 0, n = 0, rounds = 0; const did = {};
  for (let i = 0; i < N; i++) {
    const rng = mulberry32(7000 + (i >> 1)), base = randomTeam(5, rng); if (base.includes(type)) continue;
    const me = i % 2 ? 'enemy' : 'player', k = base.findIndex((t) => (CONFIG.monsters[t].squadCost || 1) === 1), two = CONFIG.monsters[type].squadCost === 2 ? base.findLastIndex((t) => (CONFIG.monsters[t].squadCost || 1) === 1) : -1, mine = base.map((t, j) => (j === k ? type : t)).filter((t, j) => j !== two || j === k), cmd = COMMANDER_IDS[(i >> 1) % COMMANDER_IDS.length];
    const s = createState({ map: ARENA_ORDER[(i >> 1) % ARENA_ORDER.length], seed: 900 + (i >> 1), commanders: { player: cmd, enemy: cmd }, teams: me === 'player' ? { player: mine, enemy: base } : { player: base, enemy: mine }, bigTurns: process.env.BIG ? bigTurnsFor(5) : false });
    let t = 0; while (!s.winner && t++ < 200) { const who = s.turn; let g = 0; while (!s.winner && s.turn === who && g++ < 60) { const a = planAction(s, who, 'normal', rng), u = s.units.find((x) => x.id === (a.unitId || a.attackerId)); if (u && (u.base || u.type) === type && who === me) { const k = (u.type === type ? '' : u.type + ':') + a.type; did[k] = (did[k] || 0) + 1; } if (!applyAction(s, a, rng)) break; } if (!s.winner) endTurn(s); }
    n++; rounds += s.turnNumber; if (s.winner === me) win++;
  }
  console.log(type.padEnd(14), Math.round(100 * win / n) + '%', n + ' fights', (rounds / n).toFixed(1) + ' rounds', JSON.stringify(did));
}
