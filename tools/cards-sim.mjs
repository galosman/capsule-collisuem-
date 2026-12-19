import { createState, mulberry32 } from '../src/rules.js';
import { randomDeck } from '../src/cards.js';
import { playAiTurn, playGame } from '../tests/helpers.mjs';
const starter = [{ id: 'vitality', level: 1 }, { id: 'sharpened', level: 1 }, { id: 'bulwark', level: 1 }];
const ai = (lvl, team, rng) => (s) => playAiTurn(s, team, lvl, rng);
function run(label, playerCards, enemyN, plLvl, enLvl, N = 40) {
  let w = 0, lim = 0, turns = 0;
  for (let i = 0; i < N; i++) {
    const rng = mulberry32(900 + i);
    const s = createState({ map: 'classic', seed: i, cards: { player: playerCards, enemy: enemyN ? randomDeck(enemyN, mulberry32(77 + i)) : [] } });
    playGame(s, { player: ai(plLvl, 'player', rng), enemy: ai(enLvl, 'enemy', rng) });
    if (s.winner === 'player') w++; if (s.winReason === 'limit') lim++; turns += s.turnNumber;
  }
  console.log(label.padEnd(46), 'player wins', w + '/' + N, '| limit hits', lim, '| avg turns', (turns / N).toFixed(1));
}
run('no cards, normal vs normal', [], 0, 'normal', 'normal');
run('starter deck vs normal + 2 random cards', starter, 2, 'normal', 'normal');
run('starter deck vs normal + 1 random card', starter, 1, 'normal', 'normal');
run('starter deck vs hard + 3 random cards', starter, 3, 'normal', 'hard');
run('no cards vs hard + 0 cards', [], 0, 'normal', 'hard');
