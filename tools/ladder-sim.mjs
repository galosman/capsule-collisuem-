import { createState, mulberry32 } from '../src/rules.js';
import { STAGES, apFor, symbolHpMult } from '../src/ladder.js';
import { rivalSetup } from '../src/ladderRivals.js';
// v2.12: the player leads with PCMD (default Cleo, a starter; 'none' = no commanders), the stage with its rival.
const PCMD = process.env.PCMD || 'cleo';
const PULT = process.env.PULT === 'monsters' ? { player: 'monsters' } : null;   // v2.30: PULT=monsters = player uses monster ULTs
import { playAiTurn, playGame } from '../tests/helpers.mjs';
const lv = (n) => Math.max(1, Math.min(3, n));
// A typical player deck after clearing `i` stages.
const deckAt = (i) => {
  const d = [{ id: 'vitality', level: lv(1 + Math.floor(i / 2)) }, { id: 'sharpened', level: lv(1 + Math.ceil(i / 2)) }, { id: 'bulwark', level: lv(1 + Math.floor(i / 2)) }];
  if (i >= 2) d.push({ id: 'keenEye', level: lv(i - 1) });
  if (i >= 4) d.push({ id: 'emberCore', level: 2 });
  return d;
};
const N = Number(process.argv[2] || 60), plLevel = process.argv[3] || 'normal';
for (const [i, st] of STAGES.entries()) {
  let w = 0, lim = 0, turns = 0;
  for (let g = 0; g < N; g++) {
    const rng = mulberry32(300 + g * 7 + i);
    const s = createState({ mapRows: st.map, arena: st.arena || null, seed: g, cards: { player: deckAt(i), enemy: st.cards }, apBy: apFor(st), symbolHpMult: symbolHpMult(st), commanders: PCMD === 'none' ? null : { player: PCMD, enemy: rivalSetup(i).kit }, rival: PCMD === 'none' ? null : rivalSetup(i).rival, ultSource: PULT });
    playGame(s, { player: (x) => playAiTurn(x, 'player', plLevel, rng), enemy: (x) => playAiTurn(x, 'enemy', st.ai, rng, st.style) });
    if (s.winner === 'player') w++; if (s.winReason === 'limit') lim++; turns += s.turnNumber;
  }
  console.log(('S' + st.id + ' ' + st.short).padEnd(16), 'player(' + plLevel + ', deck ' + deckAt(i).length + ' cards) wins', String(w).padStart(2) + '/' + N, '(' + Math.round(100 * w / N) + '%) | limit', lim, '| avg turns', (turns / N).toFixed(1));
}
