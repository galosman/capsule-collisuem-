// Commander balance: every commander vs every other (normal AI both sides, sides swapped), plus
// each commander vs no commander. Reports win rate per commander and when ULTs fire.
// node tools/commander-sim.mjs 20
import { createState, endTurn, mulberry32, ORIGINAL_TEAM } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { COMMANDER_IDS, ULT_GAIN } from '../src/commanders.js';
if (process.env.NOULT) Object.assign(ULT_GAIN, { dealt: 0, taken: 0, ko: 0 });   // passives only
import { applyAction, assertInvariants } from '../tests/helpers.mjs';
const N = Number(process.argv[2] || 20);
const teams = (process.argv[3] || '').split(',').filter(Boolean);
const stat = Object.fromEntries([...COMMANDER_IDS, 'none'].map((id) => [id, { w: 0, g: 0, ult: 0, ultTurn: 0 }]));
function play(pc, ec, seed) {
  const rng = mulberry32(seed);
  const s = createState({ map: seed % 4 < 2 ? 'classic' : 'random', seed, commanders: { player: pc, enemy: ec }, teams: teams.length ? { player: teams, enemy: teams } : null });
  const used = {};
  let n = 0;
  while (!s.winner && n++ < 400) {
    let g = 0; const t = s.turn;
    while (!s.winner && s.turn === t && g++ < 80) {
      const a = planAction(s, t, 'normal', rng);
      if (a.type === 'ult') used[t] = s.turnNumber;
      if (!applyAction(s, a, rng)) break;
      assertInvariants(s);
    }
    if (!s.winner) endTurn(s);
  }
  return { winner: s.winner, used };
}
let seed = Number(process.env.SEED || 1);
const pairs = [];
for (const a of COMMANDER_IDS) for (const b of [...COMMANDER_IDS, 'none']) if (a !== b) pairs.push([a, b]);
for (const [a, b] of pairs) for (let i = 0; i < N; i++) {
  const swap = i % 2, pc = swap ? b : a, ec = swap ? a : b;
  const r = play(pc === 'none' ? null : pc, ec === 'none' ? null : ec, 7000 + seed++);
  for (const [team, id] of [['player', pc], ['enemy', ec]]) {
    if (b === 'none' && id === 'none') { stat.none.g++; if (r.winner === team) stat.none.w++; continue; }
    if (id === 'none') continue;
    if (id !== a && b === 'none') continue;
    stat[id].g++; if (r.winner === team) stat[id].w++;
    if (r.used[team]) { stat[id].ult++; stat[id].ultTurn += r.used[team]; }
  }
}
for (const [id, v] of Object.entries(stat)) if (v.g) console.log(id.padEnd(10), 'win', Math.round(100 * v.w / v.g) + '%', '(' + v.w + '/' + v.g + ')', id === 'none' ? '' : 'ult used ' + Math.round(100 * v.ult / v.g) + '% avg turn ' + (v.ult ? (v.ultTurn / v.ult).toFixed(1) : '-'));
