// How hard are the story bosses, for every commander ULT? The computer plays your side with the original 5 (bossTuning.js = the numbers).
//   node tools/boss-sim.mjs 100 [encounter id | serpent | beak (TRAPS=0 = no trap laid well)]     LV=9 = your passive at that level (SPLIT=4,4,0 =
//   points per track, default even over the first two), DODGE=0 = your commander never steps out,
//   serpent: ARCHERS=one|two|tough, GOAL='{"dive":null}' = change or switch off goal rules (dive, archers, tell..),
//   DROPS=1 = the found ULTs too (serpent, beak), ULT=<id> = every commander carries that found one (city bosses),
//   HARD=1 = hard CPU, TEAM=a,b,c,d,e = your team, OVR='{"ap":7}' = try other numbers. Runs on all cores.
import os from 'os';
import { Worker, isMainThread, parentPort } from 'worker_threads';
import { createState, endTurn, mulberry32, setArchers } from '../src/rules.js';
import { ZONES } from '../src/hubZones.js';
import { bossSetup } from '../src/ladderRivals.js';
import { COMMANDER_IDS, HERO_ULT_IDS, setHeroUlt } from '../src/commanders.js';
import { BOSSES, bossOptions } from '../src/bossTuning.js';
import { DROPS, DROP_IDS, isDrop } from '../src/ultDrops.js';
import { cleanPoints, grownFor } from '../src/storyPassive.js';
import { storyBattle } from '../src/storyBattles.js';
import { playAiTurn, stepOut, heroUlt } from '../tests/helpers.mjs';
const STORY = ['serpent', 'beak'], env = process.env, G = env.GOAL ? JSON.parse(env.GOAL) : null;
if (env.ARCHERS) setArchers(env.ARCHERS);   // one | two | tough (serpentTuning.js)
if (env.TURNS) for (const d of Object.values(DROPS)) if (d.ult.aura) d.ult.turns = +env.TURNS;   // TURNS=4 = auras that last longer
const WHO = (id) => (STORY.includes(id) ? (env.DROPS ? [...HERO_ULT_IDS, ...DROP_IDS] : HERO_ULT_IDS) : COMMANDER_IDS);
const encs = Object.values(ZONES).flatMap((z) => z.encounters.map((e) => ({ ...e, z })));
if (env.OVR) for (const b of Object.values(BOSSES)) Object.assign(b, JSON.parse(env.OVR));
const points = (lv) => { const [protector, striker, tactician] = env.SPLIT ? env.SPLIT.split(',').map(Number) : [Math.ceil((lv - 1) / 2), Math.floor((lv - 1) / 2), 0]; return cleanPoints({ protector, striker, tactician }, lv); };
function fight(id, who, seed) {
  const rng = mulberry32(seed * 7919 + 13); let o;
  if (STORY.includes(id)) { setHeroUlt(isDrop(who) ? 'maelstrom' : who); o = storyBattle(id); const g = o.story.goal = { ...o.story.goal, ...(G || {}) }; if (g.snares && env.TRAPS) o.story.goal = { ...g, snares: g.snares.slice(0, +env.TRAPS) }; }
  else { const e = encs.find((q) => q.id === id), rs = bossSetup(e.rival); o = { arena: e.z.arena || e.z.theme, ...bossOptions(id, e.symbolHp), teams: { player: env.TEAM ? env.TEAM.split(',') : null, enemy: e.team }, commanders: { player: who, enemy: rs.kit }, rival: rs.rival }; }
  const s = createState({ seed, ...o, ults: isDrop(who) ? { player: who } : env.ULT ? { player: env.ULT } : null, grown: env.LV ? grownFor(points(+env.LV), id) : null }); let n = 0;
  while (!s.winner && n++ < 160) { const t = s.turn; if (env.DODGE !== '0') stepOut(s); heroUlt(s); playAiTurn(s, t, t === 'enemy' && env.HARD ? 'hard' : 'normal', rng); if (!s.winner) endTurn(s); }
  return [s.winner === 'player' ? 1 : 0, s.turnNumber];
}
if (!isMainThread) parentPort.on('message', (j) => { let w = 0, r = 0; for (let i = 0; i < j.n; i++) { const [a, b] = fight(j.id, j.who, j.from + i); w += a; r += b; } parentPort.postMessage([w, r]); });
else {
  const N = +process.argv[2] || 60, ids = process.argv[3] ? [process.argv[3]] : [...Object.keys(BOSSES), ...STORY], res = {}, q = [];
  for (const id of ids) for (const who of WHO(id)) { res[id + who] = [0, 0]; for (let f = 0; f < N; f += 10) q.push({ id, who, from: 70000 + f, n: Math.min(10, N - f) }); }
  await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, async () => {
    const w = new Worker(new URL(import.meta.url), { argv: [] });
    w.on("error", (e) => { throw e; });
    for (let j; (j = q.shift());) { const [a, b] = await new Promise((ok) => { w.once("message", ok); w.postMessage(j); }); res[j.id + j.who][0] += a; res[j.id + j.who][1] += b; }
    w.terminate();
  }));
  for (const id of ids) console.log(id.padEnd(10), WHO(id).map((c) => c + ' ' + Math.round(100 * res[id + c][0] / N) + '% (' + (res[id + c][1] / N).toFixed(0) + 'r)').join(' | '));
}
