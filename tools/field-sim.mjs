// Field commander balance (v2.41): Orphan Man on the field with each advisor vs Orphan Man at home,
// both vs every other commander (normal AI, sides swapped).  node tools/field-sim.mjs 20
import { createState, endTurn, mulberry32 } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { COMMANDER_IDS } from '../src/commanders.js';
import { FIELD } from '../src/fieldCommanders.js';
import { applyAction, assertInvariants } from '../tests/helpers.mjs';
const N = Number(process.argv[2] || 20), CMD = process.env.CMD || 'orphan';
function play(p, e, seed) {
  const rng = mulberry32(seed);
  const field = {}; if (p.adv) field.player = { advisor: p.adv }; if (e.adv) field.enemy = { advisor: e.adv };
  const s = createState({ map: seed % 4 < 2 ? 'classic' : 'random', seed, commanders: { player: p.cmd, enemy: e.cmd }, field });
  let n = 0, stuck = 0;
  while (!s.winner && n++ < 400) {
    let g = 0; const t = s.turn;
    while (!s.winner && s.turn === t && g++ < 80) {
      const a = planAction(s, t, 'normal', rng);
      if (!applyAction(s, a, rng)) break;
      assertInvariants(s);
    }
    if (!s.winner) endTurn(s);
  }
  return s.winner;
}
const variants = [{ cmd: CMD, adv: null }, ...FIELD[CMD].advisors.map((adv) => ({ cmd: CMD, adv }))];
let seed = Number(process.env.SEED || 1);
for (const v of variants) {
  let w = 0, g = 0, d = 0;
  for (const foe of COMMANDER_IDS) for (let i = 0; i < N; i++) {
    const me = i % 2 ? 'enemy' : 'player', other = { cmd: foe, adv: null };
    const r = play(me === 'player' ? v : other, me === 'player' ? other : v, 9000 + seed++);
    g++; if (r === me) w++; if (!r) d++;
  }
  console.log((v.adv ? 'field+' + v.adv : 'home').padEnd(12), 'win', Math.round(100 * w / g) + '%', '(' + w + '/' + g + ', draws ' + d + ')');
}
