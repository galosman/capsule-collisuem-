// Should a skill be usable twice a turn? Squads with the character against squads without, the same fights both ways.
//   node tools/once-sim.mjs 120 [type,type..]    prints: once -> twice (win %), and how often per fight it really was used twice. NORMAL=1 = normal AP, SIZES=5,6
import { spawn } from 'node:child_process';
import { CONFIG, createState, endTurn, mulberry32, randomTeam, isValidTeam, bigTurnsFor, unitById, SQUAD_AP, ROSTER } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { applyAction } from '../tests/helpers.mjs';
const env = process.env, N = +process.argv[2] || 120, SIZES = (env.SIZES || '5,6').split(',').map(Number);
const MAPS = ['classic', 'random', 'khemet', 'ashford', 'azurea'], CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
const SKIP = ['fortify', 'holdLine', 'stim', 'barricade', 'glacierWall', 'nova'];   // twice makes no sense for these
if (env.ONE) {
  const [type, once] = env.ONE.split(':'), ab = CONFIG.monsters[type].ability; CONFIG.monsters[type].ability = { ...ab, once: once === '1' };
  const pick = (n, rng, has) => { for (;;) { const t = randomTeam(n, rng); if (has && !t.includes(type)) t[0] = type; if (t.includes(type) === has && isValidTeam(t, n)) return t; } };
  let w = 0, twice = 0;
  for (let i = 0; i < N; i++) {
    const rng = mulberry32(9000 + i * 19), n = SIZES[i % SIZES.length], me = (i >> 1) % 2 ? 'enemy' : 'player', foe = me === 'player' ? 'enemy' : 'player', of = (a, b) => ({ [me]: a, [foe]: b });
    const s = createState({ map: MAPS[(i >> 2) % 5], seed: i, squad: n, bigTurns: env.NORMAL ? false : bigTurnsFor(n), apBy: { player: SQUAD_AP[n], enemy: SQUAD_AP[n] }, teams: of(pick(n, rng, true), pick(n, rng, false)), commanders: of(CMDS[Math.floor(rng() * 6)], CMDS[Math.floor(rng() * 6)]) });
    let k = 0;
    while (!s.winner && k++ < 200) {
      const t = s.turn, used = {}; let g = 0;
      while (!s.winner && s.turn === t && g++ < 90) { const a = planAction(s, t, 'normal', rng); if (a.type === 'ability' && unitById(s, a.unitId).type === type) { used[a.unitId] = (used[a.unitId] || 0) + 1; if (used[a.unitId] === 2) twice++; } if (!applyAction(s, a, rng)) break; }
      if (!s.winner) endTurn(s);
    }
    if (s.winner === me) w++;
  }
  console.log(JSON.stringify([100 * w / N, twice / N]));
} else {
  const types = process.argv[3] ? process.argv[3].split(',') : ROSTER.filter((t) => CONFIG.monsters[t].ability && !SKIP.includes(CONFIG.monsters[t].ability.id));
  const todo = types.flatMap((t) => [t + ':1', t + ':0']), res = {};
  const one = (j) => new Promise((ok) => { let out = ''; const p = spawn(process.execPath, [process.argv[1], String(N)], { env: { ...env, ONE: j }, stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.on('data', (d) => { out += d; }); p.on('exit', () => ok(JSON.parse(out))); });
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = todo.shift());) { res[j] = await one(j); const t = j.split(':')[0], a = res[t + ':1'], b = res[t + ':0']; if (a && b) console.log(t.padEnd(15), CONFIG.monsters[t].ability.name.padEnd(18), a[0].toFixed(0) + ' -> ' + b[0].toFixed(0) + '%', 'twice', b[1].toFixed(2) + 'x per fight'); } }));
}
