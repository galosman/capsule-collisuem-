// How much health should a commander have? Slipping past everybody to hit the base has to be a real way to win, but never the best plan.
// node tools/base-sim.mjs [games=100] [health,health..=1,0.8,0.6] [plans]     env: BIG=1 = double AP (duels on trial), SIZES=5,6  MAPS=classic,khemet  ACTIONS=0 = without the two-action rule, LADDER=1 = the player against the 5 ladder rivals (health = x today's, both sides)   health is x the live 125, so 1.44 = the old 180
// Plans, one side against the normal computer: normal | slip1, slip2 = the fastest one / two run for the base and hit nothing else, the rest play on | all = everybody does | late2 = slip2 from round 4
//   | guard1, guard2 = slip2 against a side that keeps its healer / its healer and its toughest fighter at home
import os from 'os';
import { Worker, isMainThread, parentPort } from 'worker_threads';
import { createState, endTurn, mulberry32, randomTeam, isValidTeam, bigTurnsFor, SQUAD_AP, livingUnits, cfgOf, isProp, symbolOf, attackTargets, performAttack, movableTiles, performMove, performAbility, abilityOf, abilityTargets, turnStamp, chebyshev } from '../src/rules.js';
import { distanceField, planAction } from '../src/ai.js';
import { STAGES, apFor } from '../src/ladder.js';
import { rivalSetup } from '../src/ladderRivals.js';
import { applyAction } from '../tests/helpers.mjs';
const env = process.env, MAPS = (env.MAPS || 'classic,random,khemet,ashford,azurea').split(','), SIZES = (env.SIZES || '5').split(',').map(Number), CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'];
const foeOf = (t) => (t === 'player' ? 'enemy' : 'player'), people = (s, t) => livingUnits(s, t).filter((u) => !cfgOf(u).isSymbol && !isProp(u));
const done = (s, u) => { u.acted = { at: turnStamp(s), n: 99 }; };   // the computer leaves this one alone for the rest of the turn

function run(s, u, rng) {   // straight for the base, then hit it until the two actions are gone
  const base = symbolOf(s, foeOf(u.team)), f = distanceField(s, u.type, base), far = (x, z) => { const d = f.get(x + ',' + z); return d === undefined ? 99 : d; };
  for (let g = 0; g < 12 && !s.winner && u.alive; g++) {
    if (attackTargets(s, u).includes(base)) { if (!performAttack(s, u, base, rng)) break; continue; }
    if (u.acted && u.acted.at === turnStamp(s) && u.acted.n) break;
    const m = movableTiles(s, u).map((q) => ({ ...q, d: far(q.x, q.z) })).sort((a, b) => a.d - b.d || a.cost - b.cost)[0];
    if (!m || m.d >= far(u.x, u.z) || !performMove(s, u, m.x, m.z)) break;
  }
  if (u.alive) done(s, u);
}
function keepHome(s, u, rng) {   // heals the commander, hits whoever comes close, never leaves
  const home = symbolOf(s, u.team), ab = abilityOf(u);
  for (let g = 0; g < 2 && !s.winner && u.alive; g++) {
    if (ab && ['regrowth', 'offering'].includes(ab.id) && home.hp <= home.maxHp - 12 && chebyshev(u, home) === 1) { const q = abilityTargets(s, u).find((t) => ab.id === 'regrowth' || (t.x === home.x && t.z === home.z)); if (q && performAbility(s, u, q.x, q.z)) continue; }
    let t = attackTargets(s, u).filter((x) => !isProp(x)).sort((a, b) => a.hp - b.hp)[0];
    if (!t) { const near = people(s, foeOf(u.team)).filter((x) => chebyshev(x, home) <= 2); if (near.length) { const m = movableTiles(s, u).filter((q) => chebyshev(q, home) <= 2 && near.some((x) => chebyshev(q, x) <= cfgOf(u).range)).sort((a, b) => a.cost - b.cost)[0]; if (m && performMove(s, u, m.x, m.z)) t = attackTargets(s, u).filter((x) => !isProp(x)).sort((a, b) => a.hp - b.hp)[0]; } }
    if (!t || !performAttack(s, u, t, rng)) break;
  }
  if (!s.winner && u.alive) {   // next to the commander if it isn't yet
    if (chebyshev(u, home) > 1) { const m = movableTiles(s, u).sort((a, b) => chebyshev(a, home) - chebyshev(b, home) || a.cost - b.cost)[0]; if (m && chebyshev(m, home) < chebyshev(u, home)) performMove(s, u, m.x, m.z); }
    done(s, u);
  }
}
const speed = (u) => (cfgOf(u).movement === 'stride' ? 2 : 1) * cfgOf(u).move + (cfgOf(u).flying ? 2 : 0), heals = (u) => ['forestGolem', 'trayServant'].includes(u.type);

function fight(j, i) {
  const rng = mulberry32(9000 + i * 23), n = SIZES[i % SIZES.length], me = env.LADDER ? 'player' : i % 2 ? 'enemy' : 'player', foe = foeOf(me); let s, st = null;
  if (env.LADDER) { const k = i % 5; st = STAGES[k]; const rs = rivalSetup(k); s = createState({ mapRows: st.map, arena: st.arena || null, seed: i, apBy: apFor(st), symbolHpMult: { player: j.hp, enemy: j.hp * (st.symbolHp || 1) }, actions: env.ACTIONS === undefined ? 2 : +env.ACTIONS, commanders: { player: CMDS[(i >> 2) % 6], enemy: rs.kit }, rival: rs.rival }); }
  else {
    const teams = { player: randomTeam(n, rng), enemy: randomTeam(n, rng) };
    if (j.plan.startsWith('guard') && !teams[foe].some((t) => t === 'forestGolem' || t === 'trayServant')) { const q = teams[foe].findIndex((t) => t !== 'enforcer' && t !== 'kira'); teams[foe][q] = 'forestGolem'; if (!isValidTeam(teams[foe], n)) throw new Error('team'); }
    s = createState({ map: MAPS[(i >> 1) % MAPS.length], seed: i, squad: n, teams, commanders: { player: CMDS[Math.floor(rng() * 6)], enemy: CMDS[Math.floor(rng() * 6)] }, apBy: { player: SQUAD_AP[n], enemy: SQUAD_AP[n] }, actions: env.ACTIONS === undefined ? 2 : +env.ACTIONS, bigTurns: env.BIG ? bigTurnsFor(n) : false, symbolHpMult: { player: j.hp, enemy: j.hp } });
  }
  const runners = people(s, me).sort((a, b) => speed(b) - speed(a) || cfgOf(b).atk - cfgOf(a).atk).slice(0, { slip1: 1, slip2: 2, late2: 2, guard1: 2, guard2: 2, all: 9 }[j.plan] || 0).map((u) => u.id);
  const pf = people(s, foe), healer = pf.find(heals), guards = j.plan.startsWith('guard') ? [healer, ...(j.plan === 'guard2' ? [pf.filter((u) => u !== healer).sort((a, b) => cfgOf(b).def + cfgOf(b).atk - cfgOf(a).def - cfgOf(a).atk)[0]] : [])].map((u) => u.id) : [];
  let behind = { player: 0, enemy: 0 }, k = 0, burst = 0;
  while (!s.winner && k++ < 160) {
    const t = s.turn, was = symbolOf(s, foeOf(t)), full = was.hp >= was.maxHp * 0.95; let g = 0;
    if (t === me && (j.plan !== 'late2' || s.turnNumber >= 4)) for (const id of runners) { const u = s.units.find((x) => x.id === id); if (u.alive && !s.winner && s.turn === t) run(s, u, rng); }
    if (t === foe) for (const id of guards) { const u = s.units.find((x) => x.id === id); if (u.alive && !s.winner) keepHome(s, u, rng); }
    while (!s.winner && s.turn === t && g++ < 90) { const a = planAction(s, t, t === 'enemy' && st ? st.ai : 'normal', rng, t === 'enemy' && st ? st.style : null); if (!applyAction(s, a, rng)) break; }
    if (full && !was.alive) burst = 1;
    if (!s.winner) endTurn(s);
    const d = people(s, 'player').length - people(s, 'enemy').length; if (d <= -2) behind.player = 1; if (d >= 2) behind.enemy = 1;
  }
  const w = s.winner && s.winner !== 'draw' ? s.winner : null, base = w && !symbolOf(s, foeOf(w)).alive;
  const end = people(s, w || me).length - people(s, foeOf(w || me)).length;
  return { win: w === me ? 1 : 0, base: base ? 1 : 0, rounds: s.turnNumber, was2: behind.player + behind.enemy, back: w && behind[w] ? 1 : 0, steal: base && end <= -2 ? 1 : 0, first: w === 'player' ? 1 : 0, burst };
}
if (!isMainThread) parentPort.on('message', (j) => { const r = {}; for (let i = j.from; i < j.from + j.n; i++) for (const [k, v] of Object.entries(fight(j, i))) r[k] = (r[k] || 0) + v; parentPort.postMessage(r); });
else {
  const N = +(process.argv[2] || 100), hps = (process.argv[3] || '1,0.8,0.6').split(',').map(Number), plans = (process.argv[4] || 'normal,slip1,slip2,late2,all,guard1,guard2').split(','), res = {}, q = [];
  for (const plan of plans) for (const hp of hps) { res[plan + hp] = {}; for (let f = 0; f < N; f += 10) q.push({ plan, hp, from: +(env.SEED || 0) + f, n: Math.min(10, N - f) }); }
  await Promise.all(Array.from({ length: Math.min(+(env.CORES || 4), os.cpus().length) }, async () => {
    const w = new Worker(new URL(import.meta.url)); w.on('error', (e) => { throw e; });
    for (let j; (j = q.shift());) { const r = await new Promise((ok) => { w.once('message', ok); w.postMessage(j); }), o = res[j.plan + j.hp]; for (const k in r) o[k] = (o[k] || 0) + r[k]; }
    w.terminate();
  }));
  const p = (x, y = N) => (Math.round(100 * x / Math.max(1, y)) + '%').padStart(4);
  for (const plan of plans) for (const hp of hps) { const r = res[plan + hp]; console.log(`${plan.padEnd(7)} health x${String(hp).padEnd(5)} wins ${p(r.win)} | ends by the base ${p(r.base)} | ${(r.rounds / N).toFixed(1)} rounds | goes first wins ${p(r.first)} | two people behind and still wins ${p(r.back, r.was2)} | base stolen with 2 fewer at the end ${p(r.steal)} | full health to zero in one turn ${p(r.burst)}`); }
}
