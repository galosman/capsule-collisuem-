// How the ready-made teams do (src/presets.js) against random squads with random commanders, in the three kinds of ranked fight. 50% = average.
// node tools/preset-sim.mjs [fights=100] [team,..] [quick,duel,circle] [first fight=0]     SQUAD=a,b,c CMD=x = try another squad
// VS=1 = the five against each other, 5v5
import { createState, endTurn, mulberry32, randomTeam } from '../src/rules.js';
import { KINDS } from '../src/ranked.js';
import { PRESETS, PRESET_IDS, presetTeam } from '../src/presets.js';
import { COMMANDER_IDS } from '../src/commanders.js';
import { planAction } from '../src/ai.js';
import { applyAction } from '../tests/helpers.mjs';
const N = +(process.argv[2] || 100), ids = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : PRESET_IDS, kinds = (process.argv[4] || 'quick,duel,circle').split(','), S0 = +(process.argv[5] || 0), E = process.env;
if (E.SQUAD) Object.assign(PRESETS[ids[0]], { squad: E.SQUAD.split(','), only: null }); if (E.CMD) PRESETS[ids[0]].cmd = E.CMD;
function fight(K, i, me, mine, foe) {
  const rng = mulberry32(3000 + i * 13), f = K.fields[(i >> 1) % K.fields.length], at = (a, b) => (me === 'player' ? { player: a, enemy: b } : { player: b, enemy: a });
  const s = createState({ ...f, ...K.opts(), squad: K.size, win: K.win, seed: i, teams: at(mine.team, foe.team), commanders: at(mine.cmd, foe.cmd) });
  let k = 0; while (!s.winner && k++ < 80) { const t = s.turn; let g = 0; while (!s.winner && s.turn === t && g++ < 60) { const a = planAction(s, t, 'normal', rng); if (a.type === 'end' || !applyAction(s, a, rng)) break; } if (!s.winner) endTurn(s); }
  return s.winner === me;
}
for (const id of ids) {
  const out = [];
  if (E.VS) for (const o of PRESET_IDS) { if (o === id) continue; let w = 0; for (let i = S0; i < S0 + N; i++) if (fight(KINDS.duel, i, i % 2 ? 'enemy' : 'player', { team: presetTeam(id), cmd: PRESETS[id].cmd }, { team: presetTeam(o), cmd: PRESETS[o].cmd })) w++; out.push(o + ' ' + Math.round(100 * w / N) + '%'); }
  else for (const kind of kinds) {
    const K = KINDS[kind]; let w = 0;
    for (let i = S0; i < S0 + N; i++) { const r = mulberry32(90 + (i >> 1)); if (fight(K, i, i % 2 ? 'enemy' : 'player', { team: presetTeam(id, K.size), cmd: PRESETS[id].cmd }, { team: randomTeam(K.size, r), cmd: COMMANDER_IDS[Math.floor(r() * COMMANDER_IDS.length)] })) w++; }
    out.push(kind + ' ' + Math.round(100 * w / N) + '%');
  }
  console.log(id.padEnd(10), out.join('   '));
}
