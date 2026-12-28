// How much is one ULT worth, on every kind of map? Mirror fights (same squad, same commander on both sides) where only one
// side may use ONE single ULT and nobody has any other. 50% = the ULT does nothing.
//   node tools/ult-sim.mjs 60 [name,name..]      fights per map (played half as blue, half as red, half going first)
//   drop:<id> = a found ULT (ultDrops.js), 'drops' = all of them, led by the story hero
//   CHARGE=60 USES=1  the same speed and number of uses for all, to compare the ULTs themselves (default: their own numbers)
//   MAPS=classic,random,khemet,ashford,azurea,court   (court = Make Your Quota, 6v6, double AP)
// Prints win % per map, all maps together, casts per fight, the turn it first goes off, and points of win % one cast brings.
import { spawn } from 'node:child_process';
import '../src/quotaMode.js';
import { createState, endTurn, mulberry32, randomTeam, isValidTeam, openTesterUnits, bigTurnsFor, isProp } from '../src/rules.js';
import { COMMANDERS, COMMANDER_IDS, HERO_ULT_IDS, setHeroUlt } from '../src/commanders.js';
import { MONSTER_ULTS } from '../src/monsterUlts.js';
import { DROPS, DROP_IDS } from '../src/ultDrops.js';
import { planAction } from '../src/ai.js';
import { autoAction } from '../src/autoPlay.js';
import { applyAction } from '../tests/helpers.mjs';
openTesterUnits(); const env = process.env, N = +process.argv[2] || 60, MAPS = (env.MAPS || 'classic,random,khemet,ashford,azurea,court').split(',');
const ALL = [...COMMANDER_IDS, ...HERO_ULT_IDS.map((h) => 'hero:' + h), ...Object.keys(MONSTER_ULTS)];
if (env.ONE) {
  const [id, map] = env.ONE.split('@'), drop = id.startsWith('drop:') ? id.slice(5) : null, hero = id.startsWith('hero:') ? id.slice(5) : drop && 'maelstrom'; if (hero) setHeroUlt(hero);
  const cmd = hero ? 'hero' : COMMANDERS[id] ? id : null, U = drop ? DROPS[drop].ult : cmd ? COMMANDERS[cmd].ult : MONSTER_ULTS[id], quota = map === 'court', n = quota ? 6 : 5;
  if (env.CHARGE) U.charge = +env.CHARGE; if (env.USES) U.uses = +env.USES;
  const pick = (rng) => { for (;;) { const t = randomTeam(n, rng); if (cmd) return t; if (!t.includes(id)) t[0] = id; if (isValidTeam(t, n)) return t; } };
  let w = 0, casts = 0, first = 0, had = 0, turns = 0;
  for (let i = 0; i < N; i++) {
    const rng = mulberry32(7000 + (i >> 1) * 23), me = i % 2 ? 'enemy' : 'player', team = pick(rng), lead = cmd || COMMANDER_IDS[(i >> 1) % 6];
    const s = createState({ map, seed: i >> 1, squad: n, teams: { player: team, enemy: team.slice() }, commanders: { player: lead, enemy: lead }, ults: drop ? { [me]: drop } : null, ...(quota ? { win: 'quota', winOpts: { overtime: true }, bigTurns: bigTurnsFor(n) } : {}) });
    for (const t of ['player', 'enemy']) {
      const g = s.ult[t];
      if (t !== me || !cmd) { g.used = 99; if (g.cd !== undefined) g.cd = 999; }
      for (const u of s.units) if (u.team === t && !isProp(u) && (t !== me || u.type !== id)) g.spent[u.id] = 99;
    }
    let k = 0, c = 0;
    while (!s.winner && k++ < 160) {
      const t = s.turn; let g = 0;
      while (!s.winner && s.turn === t && g++ < 90) {
        const a = (hero ? autoAction : planAction)(s, t, 'normal', rng);
        if (!applyAction(s, a, rng)) break;
        if (a.type === 'ult' || a.type === 'mult') { if (!c++) { first += s.turnNumber; had++; } }
      }
      if (!s.winner) endTurn(s);
    }
    w += s.winner === me ? 1 : s.winner === 'draw' || !s.winner ? 0.5 : 0; casts += c; turns += s.turnNumber;
  }
  console.log(JSON.stringify([w, casts, first, had, turns]));
} else {
  const ids = process.argv[3] === 'drops' ? DROP_IDS.map((d) => 'drop:' + d) : process.argv[3] ? process.argv[3].split(',') : ALL, todo = ids.flatMap((id) => MAPS.map((m) => id + '@' + m)), res = {};
  const one = (j) => new Promise((ok) => { let out = ''; const p = spawn(process.execPath, [process.argv[1], String(N)], { env: { ...env, ONE: j }, stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.on('data', (d) => { out += d; }); p.on('exit', () => ok(JSON.parse(out))); });
  console.log('ULT'.padEnd(16) + MAPS.map((m) => m.padStart(8)).join('') + '     ALL  casts  first  swing/cast');
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = todo.shift());) {
    res[j] = await one(j); const id = j.split('@')[0], r = MAPS.map((m) => res[id + '@' + m]); if (!r.every(Boolean)) continue;
    const sum = (k) => r.reduce((a, x) => a + x[k], 0), T = N * MAPS.length, win = 100 * sum(0) / T, casts = sum(1) / T;
    console.log(id.padEnd(16) + r.map((x) => (100 * x[0] / N).toFixed(0).padStart(8)).join('') + win.toFixed(1).padStart(8) + casts.toFixed(2).padStart(7) + (sum(2) / Math.max(1, sum(3))).toFixed(1).padStart(7) + (casts ? (win - 50) / casts : 0).toFixed(1).padStart(12));
  } }));
}
