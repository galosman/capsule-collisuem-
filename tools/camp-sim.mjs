// How strong is a camp around the commander? One side plays like a person who camps: everybody stays within ZONE tiles of the base piece, steps out
// to hit, steps back in. It tries TRIES whole turns on a copy, lets the other side answer each one and keeps the best. The other side = the game's
// own computer thinking ahead. Written for Orphan Man in 3v3 (v2.257, Justin 2026-12-31: "can still set up a nasty camp game", with Rio and the Flame Dragon).
// node tools/camp-sim.mjs rio,flameDragon 60 [orphan,kael,..]    MODE=quick | duel | big (3v3 Quick Quota, duel, duel with double AP), SIZE=5, CIRCLE=1,
// KNOWN=1 = it comes prepared, as after a fight in which you camped,
// ADAPT=0 = the computer doesn't notice camps (before v2.258), CAMP='{"turns":1}' = other numbers of campWatch.js
// SMART=1 = the other side is a person too, one who doesn't camp, TRIES=16, FREE=1 = not tied to the base (a person who just plays well), CMDS='{"orphanBlocks":1}' = other passive numbers, STEPS='{"times":0}' = his numbers as a squad character
import os from 'os';
import { Worker, isMainThread, parentPort } from 'worker_threads';
import { createState, cloneState, endTurn, mulberry32, randomTeam, bigTurnsFor, livingUnits, cfgOf, isProp, chebyshev, symbolOf, unitById, movableTiles, attackTargets, performMove, performAttack, squadCost, CONFIG } from '../src/rules.js';
import '../src/quotaMode.js';
import { planAction } from '../src/ai.js';
import { camping, CAMP, campSquad, watchCamps } from '../src/campWatch.js';
import { createForesight, standing, act } from '../src/foresight.js';
import { quickRule } from '../src/quickQuota.js';
import { ARENA_ORDER } from '../src/arenas.js';
import { COMMANDER_IDS, CMD } from '../src/commanders.js';
import { personOf } from '../src/heroes.js';
const E = process.env; Object.assign(CAMP, JSON.parse(E.CAMP || '{}')); const MODE = E.MODE || 'quick', size = E.CIRCLE ? 6 : +(E.SIZE || 3), ZONE = 3, TRIES = +(E.TRIES || 16), mid = () => 0.5;
Object.assign(CMD, JSON.parse(E.CMDS || '{}')); Object.assign(CONFIG.monsters.orphan.stepsIn, JSON.parse(E.STEPS || '{}'));

// One way to play the turn: everybody in some order steps up, hits once or twice, walks back into the zone. Skills and ULTs come from the computer's own ideas.
function sample(state, team, rng, k, free = !!E.FREE) {
  const s = cloneState(state), steps = [], home = symbolOf(s, team), inside = (t) => free || !home || chebyshev(t, home) <= ZONE;
  const go = (a) => { if (!act(s, a, mid)) return false; steps.push(a); return true; };
  for (let g = 0; g < 4 && !s.winner; g++) { const a = planAction(s, team, 'normal', mid); if (!['ult', 'mult', 'turn', 'snap'].includes(a.type) || !go(a)) break; }
  const mine = livingUnits(s, team).filter((u) => !cfgOf(u).isSymbol && !isProp(u)).sort(() => rng() - 0.5);
  for (const u0 of mine) {
    let u = unitById(s, u0.id); if (!u.alive || s.winner) continue;
    if (k % 3 && u.type === 'rio') { const a = planAction(s, team, 'normal', mid); if (a.type === 'ability' && a.unitId === u.id) go(a); }
    const foes = () => livingUnits(s).filter((f) => f.team !== team && !isProp(f)), hits = 1 + (rng() < 0.45);
    const best = () => attackTargets(s, u).map((f) => { const c = cloneState(s), hp = f.hp; if (!performAttack(c, unitById(c, u.id), unitById(c, f.id), mid)) return null; return { f, v: standing(c, team) + (hp - unitById(c, f.id).hp) * 0.1 + rng() * 3 }; }).filter(Boolean).sort((a, b) => b.v - a.v)[0];
    let t = best();
    if (!t) {
      const near = movableTiles(s, u).filter((m) => { const c = cloneState(s), v = unitById(c, u.id); if (!performMove(c, v, m.x, m.z)) return false; return attackTargets(c, v).length > 0 && c.ap >= 2; });
      if (near.length) { near.sort((a, b) => Math.min(...foes().map((f) => chebyshev(f, b))) - Math.min(...foes().map((f) => chebyshev(f, a))) + (rng() - 0.5) * 2); const m = near[0]; if (go({ type: 'move', unitId: u.id, x: m.x, z: m.z })) { u = unitById(s, u.id); t = u.alive ? best() : null; } }
    }
    for (let h = 0; t && h < hits && !s.winner; h++) { if (!go({ type: 'attack', attackerId: u.id, defenderId: t.f.id })) break; u = unitById(s, u.id); if (!u.alive) break; t = h + 1 < hits ? best() : null; }
    if (s.winner || !u.alive || (inside(u) && rng() < 0.3)) continue;
    const back = movableTiles(s, u).filter(inside); if (!back.length) continue;   // the farther from them the better, a bit of chance
    const far = (p) => Math.min(...foes().map((f) => chebyshev(f, p))); back.sort((a, b) => far(b) - far(a) + (rng() - 0.5) * 3); go({ type: 'move', unitId: u.id, x: back[0].x, z: back[0].z });
  }
  if (!s.winner) endTurn(s);
  const who = s.turn; for (let g = 0; g < 40 && !s.winner && s.turn === who; g++) { const a = planAction(s, who, 'normal', mid); if (a.type === 'end' || !act(s, a, mid)) break; }
  return { steps, v: standing(s, team) };
}
const marks = (s, me) => JSON.stringify([s.ult[me].icpt || 0, s.units.map((u) => u.steps || 0)]);   // did he step in?
const other = (c) => COMMANDER_IDS.filter((x) => x !== c);
function fight({ core, cmd, i }) {
  const rng = mulberry32(5200 + (i >> 1) * 17), used = (l) => l.reduce((n, t) => n + squadCost(t), 0), mine = core.filter((t) => personOf(t) !== cmd), me = i % 2 ? 'enemy' : 'player', foeCmd = COMMANDER_IDS[(i >> 1) % COMMANDER_IDS.length];
  const foe = randomTeam(size, rng).filter((t) => personOf(t) !== foeCmd); for (const t of [...randomTeam(size, rng), ...randomTeam(size, rng), ...randomTeam(size, rng)]) { if (!mine.includes(t) && personOf(t) !== cmd && used(mine) + squadCost(t) <= size) mine.push(t); if (!foe.includes(t) && personOf(t) !== foeCmd && used(foe) + squadCost(t) <= size) foe.push(t); }
  const f = E.CIRCLE ? { map: 'court14', win: 'quota', winOpts: { overtime: true }, bigTurns: bigTurnsFor(6) } : MODE === 'quick' && size === 3 ? { map: ['quickKhemet', 'quickAshford', 'quickAzurea'][(i >> 1) % 3], win: 'quick', bigTurns: quickRule('skirmish') } : { map: ARENA_ORDER[(i >> 1) % ARENA_ORDER.length], bigTurns: MODE === 'big' ? bigTurnsFor(size) : false };
  const s = createState({ squad: size, ...f, seed: 700 + (i >> 1), commanders: me === 'player' ? { player: cmd, enemy: foeCmd } : { player: foeCmd, enemy: cmd }, teams: me === 'player' ? { player: mine, enemy: foe } : { player: foe, enemy: mine } }), mind = createForesight(); if (E.ADAPT !== '0') { watchCamps(s, {}); s.camp.player = 0; if (E.KNOWN || campSquad(s, me)) s.camp[me] = CAMP.ready; } let on = 0;
  let t = 0, hits = 0, blocked = 0;
  while (!s.winner && t++ < 80) {
    const who = s.turn; if (who !== me && camping(s, me)) on++;
    if (who === me) { let best = null; for (let k = 0; k < TRIES; k++) { const p = sample(s, me, rng, k); if (!best || p.v > best.v) best = p; } for (const a of best.steps) if (s.winner || !act(s, a, rng)) break; }
    else if (E.SMART) { let best = null; for (let k = 0; k < TRIES; k++) { const p = sample(s, who, rng, k, true); if (!best || p.v > best.v) best = p; } for (const a of best.steps) { const b = marks(s, me), blow = a.type === 'attack' && !cfgOf(unitById(s, a.defenderId)).isSymbol; if (blow) hits++; if (s.winner || !act(s, a, rng)) break; if (blow && b !== marks(s, me)) blocked++; } }
    else { mind.forget(); for (let g = 0; g < 60 && !s.winner && s.turn === who; g++) { const a = mind.next(s, who, 'normal', rng, null, E.DEEP ? JSON.parse(E.DEEP) : null); if (a.type === 'attack' && !cfgOf(unitById(s, a.defenderId)).isSymbol) { hits++; const b = marks(s, me); if (!act(s, a, rng)) break; if (b !== marks(s, me)) blocked++; } else if (a.type === 'end' || !act(s, a, rng)) break; } }
    if (!s.winner) endTurn(s);
  }
  return { d: s.winner && s.winner !== 'draw' ? 0 : 1, on, w: s.winner === me ? 1 : 0, r: s.turnNumber, hits, blocked, base: s.winner && s.winner !== me && !(symbolOf(s, me) || {}).alive ? 1 : 0, left: livingUnits(s, me).filter((u) => !cfgOf(u).isSymbol && !isProp(u)).length };
}
if (!isMainThread) parentPort.on('message', (l) => parentPort.postMessage(l.map(fight)));
else {
  const core = process.argv[2].split(','), N = +(process.argv[3] || 60), cmds = (process.argv[4] || 'orphan').split(',').flatMap((c) => (c === 'rest' ? other('orphan') : [c]));
  for (const cmd of cmds) {
    const q = Array.from({ length: N }, (_, i) => ({ core, cmd, i })), all = [];
    await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, async () => { const w = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2) }); w.on('error', (e) => { throw e; }); while (q.length) all.push(...await new Promise((ok) => { w.once('message', ok); w.postMessage(q.splice(0, 3)); })); w.terminate(); }));
    const m = (k) => all.reduce((n, r) => n + r[k], 0);
    console.log(core.join('+').padEnd(22), cmd.padEnd(10), E.CIRCLE ? 'circle' : MODE + size, Math.round(100 * m('w') / N) + '%', N + ' fights', Math.round(100 * m('d') / N) + '% drawn', (m('r') / N).toFixed(1) + ' rounds', `blocked ${Math.round(100 * m('blocked') / Math.max(1, m('hits')))}% of attacks`, (m('left') / N).toFixed(1) + ' left', `${m('base')} lost by the base`, `spotted ${(m('on') / N).toFixed(1)} turns`);
  }
}
