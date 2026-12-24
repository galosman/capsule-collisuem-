// The computer with new ideas against an older version of itself, on every map, both with all their ULTs: who wins, and who gets more out of ULTs?
//   node tools/ult-duel.mjs OLD/src/ai.js 40 [type,type..]    fights per map; types = squads that always have these (OLD from `git archive`)
//   MAPS=classic,court   LEVEL=normal   (court = Make Your Quota, 6v6, double AP)
import { spawn } from 'node:child_process';
import { createState, endTurn, mulberry32, randomTeam, isValidTeam, bigTurnsFor } from '../src/rules.js';
import '../src/quotaMode.js';
import { COMMANDER_IDS } from '../src/commanders.js';
import { monsterUltOf } from '../src/monsterUlts.js';
import { planAction } from '../src/ai.js';
import { applyAction } from '../tests/helpers.mjs';
const env = process.env, [OLD, n0, want = ''] = process.argv.slice(2), N = +n0 || 40, MAPS = (env.MAPS || 'classic,random,khemet,ashford,azurea,court').split(','), level = env.LEVEL || 'normal';
if (env.ONE) {
  const there = new URL(OLD, 'file://' + process.cwd() + '/'), old = await import(there); await import(new URL('./quotaMode.js', there));
  const map = env.ONE, quota = map === 'court', n = quota ? 6 : 5, must = want ? want.split(',') : [], out = { w: 0, turns: 0, new: {}, old: {} };
  const pick = (rng) => { for (;;) { const t = [...new Set([...must, ...randomTeam(n, rng)])]; while (t.length > must.length && !isValidTeam(t, n)) t.pop(); if (isValidTeam(t, n)) return t; } };
  // health the lasting ULTs moved: damage dealt and healing, on the cast and every pulse after it
  const hp = (s) => s.units.reduce((m, u) => m.set(u.id, u.hp), new Map()), add = (side, id, v) => { const o = out[side + 'Hp'] = out[side + 'Hp'] || {}; o[id] = (o[id] || 0) + v; };
  const mark = (s, a, before, side) => { if (a.type === 'mult') add(side, monsterUltOf(s.units.find((u) => u.id === a.unitId).type).id, s.units.reduce((n, u) => n + Math.abs(u.hp - before.get(u.id)), 0)); };
  const pulse = (e, side) => { for (const h of [...e.hits, ...e.heals]) if (h) add(side, e.id, h.heal || h.damage || 0); };
  for (let i = 0; i < N; i++) {
    const j = i >> 1, rng = mulberry32(9000 + j * 31), me = i % 2 ? 'enemy' : 'player', team = pick(rng), lead = COMMANDER_IDS[j % 6];
    const s = createState({ map, seed: j, squad: n, teams: { player: team, enemy: team.slice() }, commanders: { player: lead, enemy: lead }, ...(quota ? { win: 'quota', winOpts: { overtime: true }, bigTurns: bigTurnsFor(n) } : {}) });
    let k = 0;
    while (!s.winner && k++ < 160) {
      const t = s.turn; let g = 0;
      while (!s.winner && s.turn === t && g++ < 90) {
        const before = hp(s), a = (t === me ? planAction : old.planAction)(s, t, level, rng); if (!applyAction(s, a, rng)) break;
        if (a.type === 'mult' || a.type === 'ult') { mark(s, a, before, t === me ? 'new' : 'old'); const o = out[t === me ? 'new' : 'old'], id = a.type === 'ult' ? 'commander' : s.units.find((u) => u.id === a.unitId).type; o[id] = (o[id] || 0) + 1; }
      }
      if (!s.winner) for (const e of endTurn(s) || []) if (e.type === 'mtick') pulse(e, e.team === me ? 'new' : 'old');
    }
    out.w += s.winner === me ? 1 : s.winner && s.winner !== 'draw' ? 0 : 0.5; out.turns += s.turnNumber;
  }
  console.log(JSON.stringify(out));
} else {
  const todo = MAPS.slice(), all = { w: 0, new: {}, old: {} };
  await Promise.all([0, 1, 2, 3].map(async () => { for (let m; (m = todo.shift());) {
    const r = JSON.parse(await new Promise((ok) => { let o = ''; const p = spawn(process.execPath, process.argv.slice(1), { env: { ...env, ONE: m }, stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.on('data', (d) => { o += d; }); p.on('exit', () => ok(o)); }));
    all.w += r.w; for (const s of ['new', 'old', 'newHp', 'oldHp']) for (const k in r[s] || {}) (all[s] = all[s] || {})[k] = (all[s][k] || 0) + r[s][k];
    console.log(m.padEnd(9), 'new wins', (100 * r.w / N).toFixed(0) + '%', ' ', (r.turns / N).toFixed(1), 'rounds');
  } }));
  const f = (o) => Object.keys(o).sort().map((k) => k + ' ' + (o[k] / N / MAPS.length).toFixed(2)).join(', ');
  console.log('ALL new wins', (100 * all.w / N / MAPS.length).toFixed(1) + '% of', N * MAPS.length, '\n  ULTs per fight  new:', f(all.new), '\n                  old:', f(all.old), '\n  health moved per fight  new:', f(all.newHp || {}), '\n                          old:', f(all.oldHp || {}));
}
