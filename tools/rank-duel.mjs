// How strong is each depth of thinking in a normal-AP 5v5 fight (the ranked Coliseum)? A against B, every fight twice, changing sides.
// node tools/rank-duel.mjs A B [pairs] [first seed]     A / B = 0 (usual normal AI, one action at a time), h (hard, same way) or how many whole turns it thinks through
import { createState, endTurn, mulberry32, randomTeam } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { createForesight, WORTH } from '../src/foresight.js';
import { applyAction } from '../tests/helpers.mjs';
const [A, B, N = 30, S0 = 0] = process.argv.slice(2), MAPS = ['classic', 'khemet', 'ashford', 'azurea'], CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
// 10 / 10x2 (looks one turn further) / 10x2b150 (a commander's health is worth 150)
const deep = (w) => { const m = /^(\d+)(?:x(\d))?(?:b(\d+))?$/.exec(w); return { plans: +m[1], again: Math.max(1, Math.ceil(m[1] / 2)), look: +(m[2] || 1), worth: { ...WORTH, base: +(m[3] || WORTH.base) } }; };
const mind = createForesight();
const next = (who, s, t, rng) => who === '0' ? planAction(s, t, 'normal', rng) : who === 'h' ? planAction(s, t, 'hard', rng) : mind.next(s, t, 'hard', rng, null, deep(who));
let won = 0, rounds = 0, base = 0, ms = 0, turns = 0, worst = 0;
for (let j = 0; j < N * 2; j++) {
  const i = (j >> 1) + +S0, a = j % 2 ? 'player' : 'enemy', rng = mulberry32(900 + i * 13);
  const s = createState({ map: MAPS[i % 4], seed: i, teams: { player: randomTeam(5, rng), enemy: randomTeam(5, rng) }, commanders: { player: CMDS[i % 6], enemy: CMDS[(i * 5 + 2) % 6] } });
  mind.forget(); let k = 0;
  while (!s.winner && k++ < 160) {
    const t = s.turn, t0 = performance.now(); let g = 0;
    while (!s.winner && s.turn === t && g++ < 60) if (!applyAction(s, next(t === a ? A : B, s, t, rng), rng)) break;
    if (t === a) { const d = performance.now() - t0; ms += d; turns++; worst = Math.max(worst, d); }
    if (!s.winner) endTurn(s);
  }
  rounds += s.turnNumber; if (s.winner === a) won++; else if (s.winner !== 'player' && s.winner !== 'enemy') won += 0.5; if (s.winReason !== 'wipeout') base++;
}
console.log(`${A} vs ${B}: ${Math.round(100 * won / N / 2)}% of ${N * 2} | ${(rounds / N / 2).toFixed(1)} rounds | ${Math.round(50 * base / N)}% by the base | ${Math.round(ms / turns)} ms a turn, worst ${Math.round(worst)}`);
