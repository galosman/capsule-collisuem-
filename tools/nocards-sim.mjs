// ONLY regex = 3rd arg; MODE=none skips the card runs; OVR='{"enemyAP":6,"symbolHp":1.5}' tries stage/encounter values.
// Ladder + story fights: AI stand-in win rate with and without cards. node tools/nocards-sim.mjs 60 [cleo,therma]
import { createState, mulberry32 } from '../src/rules.js';
import { STAGES, apFor, symbolHpMult } from '../src/ladder.js';
import { rivalSetup, bossSetup } from '../src/ladderRivals.js';
import { bossOptions } from '../src/bossTuning.js';
import { ZONES } from '../src/hubZones.js';
import { stepOut, playAiTurn, playGame } from '../tests/helpers.mjs';
const N = +process.argv[2] || 60, CMDS = (process.argv[3] || 'cleo,therma').split(','), ONLY = process.argv[4] || '';
const deck = (i) => [{ id: 'vitality', level: 1 + (i > 1) }, { id: 'sharpened', level: 1 + (i > 0) }, { id: 'bulwark', level: 1 + (i > 1) }, ...(i > 1 ? [{ id: 'keenEye', level: 1 }] : [])];
const OVR = JSON.parse(process.env.OVR || '{}'), MODES = process.env.MODE === 'none' ? [false] : [true, false];
const jobs = STAGES.map((st0) => ({ ...st0, ...OVR })).map((st, i) => ({ n: 'S' + st.id, i, cards: st.cards, ai: st.ai, style: st.style, rs: rivalSetup(i), o: { mapRows: st.map, arena: st.arena || null, apBy: apFor(st), symbolHpMult: symbolHpMult(st) } }));
for (const [zi, z] of Object.values(ZONES).entries()) for (const e of z.encounters.map((x) => ({ ...x, ...OVR })))
  jobs.push({ n: e.id, i: zi + 1, cards: e.cards, ai: 'normal', style: null, team: e.team, rs: e.boss ? bossSetup(e.rival) : null, o: { arena: z.arena || z.theme, ...bossOptions(e.id, e.symbolHp || 1) } });
for (const j of jobs) {
  if (ONLY && !j.n.match(ONLY)) continue;
  const out = [];
  for (const cmd of CMDS) for (const on of MODES) {
    let w = 0;
    for (let g = 0; g < N; g++) {
      const rng = mulberry32(300 + g * 7 + j.i);
      const s = createState({ ...j.o, seed: g, cards: on ? { player: deck(j.i), enemy: j.cards } : {}, teams: { enemy: j.team || null }, commanders: { player: cmd, enemy: j.rs ? j.rs.kit : null }, rival: j.rs ? j.rs.rival : null });
      playGame(s, { player: (x) => { stepOut(x); playAiTurn(x, 'player', 'normal', rng); }, enemy: (x) => playAiTurn(x, 'enemy', j.ai, rng, j.style) });
      if (s.winner === 'player') w++;
    }
    out.push(cmd + (on ? ' cards ' : ' none ') + Math.round(100 * w / N) + '%');
  }
  console.log(j.n.padEnd(16), out.join(' | '));
}
