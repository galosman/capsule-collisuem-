// What a stat change does to one character: random squads that contain it against random squads that don't, turns on trial (bigTurnsFor).
// node tools/tweak-sim.mjs TYPE GAMES '{"move":3}' '{"ability":{"once":true}}' ..   every variant (first the live numbers) plays the same fights in a process of its own (cfgOf caches, so a second set of numbers would not count). env: CPU=1 = both sides parry by chance, SEED, SIZES=5,6  NORMAL=1 = normal turns
import { spawn } from 'node:child_process';
import { CONFIG, createState, endTurn, mulberry32, randomTeam, isValidTeam, bigTurnsFor, SQUAD_AP } from '../src/rules.js';
import { HITS } from '../src/multiHit.js';   // '{"hits":1}' = strikes this often (v2.205)
import { planAction } from '../src/ai.js';
import { applyAction } from '../tests/helpers.mjs';
const [type, games, ...tweaks] = process.argv.slice(2), N = +games || 100, seed0 = +(process.env.SEED || 0);
const MAPS = ['classic', 'random', 'khemet', 'ashford', 'azurea'], SIZES = (process.env.SIZES || '5,6').split(',').map(Number), CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
const STORY = CONFIG.monsters[type].roster;   // story people are never random: they take the first place
const pick = (n, rng, has) => { for (;;) { const t = randomTeam(n, rng); if (STORY && has && !CONFIG.monsters[t[0]].squadCost) t[0] = type; if (t.includes(type) === has && isValidTeam(t, n)) return t; } };
if (process.env.ONE) {
  const tw = process.env.ONE; const { ability, ...rest } = JSON.parse(tw), c = CONFIG.monsters[type]; Object.assign(c, rest); if (rest.hits) HITS[type] = rest.hits; if (ability) c.ability = { ...c.ability, ...ability }; let w = 0;
  for (let i = seed0; i < seed0 + N; i++) {
    const rng = mulberry32(7000 + i * 19), n = SIZES[i % SIZES.length], me = (i >> 1) % 2 ? 'enemy' : 'player', foe = me === 'player' ? 'enemy' : 'player', of = (a, b) => ({ [me]: a, [foe]: b });
    const s = createState({ map: MAPS[(i >> 2) % 5], seed: i, squad: n, cpu: process.env.CPU ? { player: 'normal', enemy: 'normal' } : null, bigTurns: process.env.NORMAL ? false : bigTurnsFor(n), apBy: { player: SQUAD_AP[n], enemy: SQUAD_AP[n] }, teams: of(pick(n, rng, true), pick(n, rng, false)), commanders: of(CMDS[Math.floor(rng() * 6)], CMDS[Math.floor(rng() * 6)]) });
    let k = 0; while (!s.winner && k++ < 200) { const t = s.turn; let g = 0; while (!s.winner && s.turn === t && g++ < 90) if (!applyAction(s, planAction(s, t, 'normal', rng), rng)) break; if (!s.winner) endTurn(s); }
    if (s.winner === me) w++;
  }
  console.log(type.padEnd(12), tw.padEnd(28), (100 * w / N).toFixed(1) + '% of ' + N);
} else {
  const todo = ['{}', ...tweaks], next = () => { const tw = todo.shift(); if (tw) spawn(process.execPath, process.argv.slice(1, 4), { stdio: 'inherit', env: { ...process.env, ONE: tw } }).on('exit', next); };
  for (let i = 0; i < 3; i++) next();
}
