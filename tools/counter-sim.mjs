// Which enemy squad counters a given team? The computer plays both sides.
//   node tools/counter-sim.mjs khe-boss|the-mayor|mar-boss [cmd] [type,type,..]   a story boss vs a team (default: the original 5)
//   PIECES=a,b,c,.. skips the slow first search (about 1600 fights) and tries squads made of these pieces
//   node tools/counter-sim.mjs serpent                                            the search party vs the serpent + 2 helpers, no big attacks
// Search on one set of seeds, final numbers on fresh ones. "others" = the same enemy squad against 40 random teams: a real counter
// is much harder for YOUR team than for the others. A squad that beats everybody is just strong.
import os from 'os';
import { Worker, isMainThread, parentPort, workerData } from 'worker_threads';
import { createState, endTurn, mulberry32, CONFIG, ROSTER, RARE, ORIGINAL_TEAM, randomTeam, isValidTeam } from '../src/rules.js';
import { STORY_BATTLES, storyBattle } from '../src/storyBattles.js';
import { STORY_UNITS } from '../src/storyUnits.js';
import { ZONES } from '../src/hubZones.js';
import { bossSetup } from '../src/ladderRivals.js';
import { playAiTurn } from '../tests/helpers.mjs';
const [id = 'khe-boss', cmd = 'cleo', team] = isMainThread ? process.argv.slice(2) : workerData, FINAL = +(process.env.FINAL || 200), SCREEN = +(process.env.SCREEN || 1600);
const serp = id === 'serpent', mine = team ? team.split(',') : ORIGINAL_TEAM;
const enc = Object.values(ZONES).flatMap((z) => z.encounters.map((e) => ({ ...e, z }))).find((e) => e.id === id);
const POOL = ROSTER.filter((t) => !RARE.includes(t) && !STORY_UNITS[t] && !CONFIG.monsters[t].orphan)   // the orphans are never on a boss's side;
const HELP = ['crimsonShade', 'crimsonWraith', 'enforcerRecruit', 'bountyHunter', 'thug', 'scrapper', 'wraith', 'tidewarden', 'briarbow', 'veiledSpy'];
function game(foes, seed, player = mine, ai = 'normal', hp = null) {
  const rng = mulberry32(seed * 7919 + 13); let s;
  if (serp) {
    const o = storyBattle('serpent'); o.story.goal = { ...o.story.goal, tell: null }; o.story.teams.enemy = ['aethelSerpent', ...foes];
    o.story.places = { ...o.story.places, enemy: [[4, 0], [2, 3], [7, 3], [5, 3]] }; s = createState({ seed, ...o });
    if (hp) { const b = s.units.find((u) => u.type === 'aethelSerpent'); b.hp = b.maxHp = hp; }
  } else {
    const rs = bossSetup(enc.rival);
    s = createState({ arena: enc.z.arena || enc.z.theme, symbolHpMult: { enemy: enc.symbolHp || 1 }, seed, teams: { player, enemy: foes }, commanders: { player: cmd, enemy: rs.kit }, rival: rs.rival });
  }
  let n = 0; while (!s.winner && n++ < 160) { const t = s.turn; playAiTurn(s, t, t === 'enemy' ? ai : 'normal', rng); if (!s.winner) endTurn(s); }
  return s.winner === 'player' ? 1 : 0;
}
// Fights run on all cores: job = { foes, from, n, ai, hp, rand } -> wins; `rand` = your side is a random team instead.
const run = (j) => { let w = 0; for (let i = j.from; i < j.from + j.n; i++) w += game(j.foes, i, j.rand ? randomTeam(5, mulberry32(900 + i % 40)) : mine, j.ai || 'normal', j.hp || null); return w; };
if (!isMainThread) parentPort.on('message', (j) => parentPort.postMessage(run(j)));
else {
  const crew = Array.from({ length: Math.min(4, os.cpus().length) }, () => new Worker(new URL(import.meta.url), { argv: [], workerData: [id, cmd, team] }));
  const all = (jobs) => new Promise((done) => {   // win rate in % per job, cut into slices of 25 fights
    const wins = jobs.map(() => 0), q = jobs.flatMap((j, k) => Array.from({ length: Math.ceil(j.n / 25) }, (_, c) => ({ k, j: { ...j, from: j.from + c * 25, n: Math.min(25, j.n - c * 25) } }))); let left = q.length;
    const next = (w) => { const t = q.shift(); if (!t) return; w.once('message', (n) => { wins[t.k] += n; if (!--left) done(wins.map((x, i) => Math.round(100 * x / jobs[i].n))); else next(w); }); w.postMessage(t.j); };
    crew.forEach(next);
  });
  const show = async (rows) => {
    const jobs = rows.flatMap(({ foes, hp }) => [{ foes, hp, from: 50000, n: FINAL }, ...(serp ? [] : [{ foes, from: 50000, n: FINAL, rand: true }])]), r = await all(jobs), k = serp ? 1 : 2;
    rows.forEach((o, i) => console.log(id, o.name.padEnd(8), 'you win', r[i * k] + '%', serp ? '| serpent HP ' + o.hp : '| other teams ' + r[i * k + 1] + '%', '|', o.foes.join(' ') || 'alone'));
  };
  const pick = async (squads, n, hp) => { const w = await all(squads.map((foes) => ({ foes, hp, from: 9000, n }))); return squads.map((foes, i) => ({ foes, w: w[i] })).sort((a, b) => a.w - b.w).map((q) => q.foes); };
  if (serp) {
    const hp = +(process.env.HP || 350), pairs = process.env.PIECES ? [process.env.PIECES.split(',')] : HELP.flatMap((a, i) => HELP.slice(i).map((b) => [a, b]));
    const best = pairs.length > 1 ? await pick(pairs, 25, hp) : pairs;
    await show([{ name: 'alone', foes: [], hp: 500 }, { name: 'alone', foes: [], hp }, ...best.slice(0, 2).map((foes) => ({ name: 'counter', foes, hp }))]);
  } else {
    let best = process.env.PIECES && process.env.PIECES.split(',');
    if (!best) {
      const rng = mulberry32(77), squads = Array.from({ length: SCREEN }, () => { let f; do f = randomTeam(5, rng); while (f.some((t) => !POOL.includes(t))); return f; });
      const w = await all(squads.map((foes, i) => ({ foes, from: i + 1, n: 1 }))), sc = {};
      squads.forEach((f, i) => { for (const t of f) { const q = sc[t] = sc[t] || [0, 0]; q[0] += w[i] / 100; q[1]++; } });
      best = Object.entries(sc).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1]).slice(0, 7).map((q) => q[0]); console.log(id, 'hardest single pieces:', best.join(' '));
    }
    const squads = []; for (let m = 0; m < 2 ** best.length; m++) { const f = best.filter((_, i) => m >> i & 1); if (isValidTeam(f, 5)) squads.push(f); }
    await show([{ name: 'today', foes: enc.team }, ...(await pick(squads, 25)).slice(0, 2).map((foes) => ({ name: 'counter', foes }))]);
  }
  process.exit(0);
}
