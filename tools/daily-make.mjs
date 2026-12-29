// Writes src/dailyFights.js, the list of Daily Fights. Random squads on the daily boards are fought out by two computers that think
// ahead; only close, short fights stay. The bonus goal of a day is one the stand-in reaches now and then, never one that is
// impossible or comes by itself. Run it again after big balance or roster changes:
//   node tools/daily-make.mjs [fights=96] [games per candidate=24]     (runs on all cores, some minutes)
// It replaces the whole list, so days that are already out change too. CHECK=1 = only report how the present list does.
// FIX=8 = keep the list, put new fights only where a day from day 8 on has become lopsided (days that are out stay as they are).
import { fork } from 'child_process'; import os from 'os'; import fs from 'fs'; import path from 'path';
import { createState, endTurn, mulberry32, ROSTER, RARE, squadCost, isValidTeam } from '../src/rules.js';
import { STORY_UNITS } from '../src/storyUnits.js';
import { createForesight } from '../src/foresight.js';
import { BOARDS, dailySetup, dailyFight } from '../src/daily.js';
import { QUICK } from '../src/quickQuota.js';
import { GOALS, goalMet } from '../src/goals.js';
import { applyAction } from '../tests/helpers.mjs';
const WANT = +(process.argv[2] || 96), N = +(process.argv[3] || 24), CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'], maps = Object.keys(BOARDS), OUT = path.resolve(import.meta.dirname, '../src/dailyFights.js');
QUICK.shield.daily = !!process.env.SHIELD || QUICK.shield.daily;   // SHIELD=1 = with the shield for going first
const SKIP = ['enforcer', 'londonBeak'];   // the Enforcer may leave the game, London Beak's drawings are a big download
const POOL = ROSTER.filter((t) => !RARE.includes(t) && !STORY_UNITS[t] && !SKIP.includes(t));

function candidate(i) {
  const rng = mulberry32(5200 + i * 977), any = (l) => l[Math.floor(rng() * l.length)];
  const team = () => { for (;;) { const t = []; let n = 0; while (n < 3) { const u = any(POOL); if (t.includes(u) || n + squadCost(u) > 3) { if (n === 2 && t.length > 6) break; continue; } t.push(u); n += squadCost(u); } if (isValidTeam(t, 3)) return t.join(' '); } };
  const cmd = any(CMDS); return [maps[i % maps.length], cmd, team(), any(CMDS.filter((c) => c !== cmd)), team()];
}
function play(row, k) {
  const f = dailyFight(1, [[...row, 'clean', 0]]), rng = mulberry32(k * 101 + 7), s = createState({ ...dailySetup(f), seed: k });
  const minds = { player: createForesight(), enemy: createForesight() }; let r = 0;
  while (!s.winner && r++ < 60) {
    const t = s.turn; let g = 0; minds[t].forget();
    while (!s.winner && s.turn === t && g++ < 60) { const a = minds[t].next(s, t, 'normal', rng); if (a.type === 'end' || !applyAction(s, a, rng)) break; }
    if (!s.winner) endTurn(s);
  }
  return s;
}
function rate(row) {
  const all = []; let w = 0;
  for (let k = 0; k < N; k++) { const s = play(row, k); all.push(s); w += s.winner === 'player'; if (!process.env.CHECK && k === 9 && (w < 3 || w > 8)) return { row, win: w / 10, goals: [] }; }   // hopelessly lopsided: don't play the rest
  const p = (fn) => all.filter(fn).length / N, met = (id, n = 0) => p((s) => goalMet({ id, n }, s));
  const goals = Object.keys(GOALS).filter((id) => id !== 'fast').map((id) => [id, 0, met(id)]); for (let n = 2; n <= 7; n++) goals.push(['fast', n, met('fast', n)]);
  return { row, win: p((s) => s.winner === 'player'), limit: p((s) => s.winReason === 'limit'), rounds: all.reduce((n, s) => n + s.turnNumber, 0) / N, goals };
}
if (process.send) process.on('message', (m) => process.send({ i: m.i, r: rate(m.row) }));
else {
  const good = (r) => r && r.win >= 0.4 && r.win <= 0.8 && r.limit <= 0.25 && r.rounds <= 8 && r.goals.some((g) => g[2] >= 0.1 && g[2] <= 0.45);
  const work = (rows, stop) => new Promise((done) => {
    const got = []; let i = 0, open = 0; const kids = Array.from({ length: os.cpus().length }, () => fork(import.meta.filename, process.argv.slice(2)));
    const end = () => { for (const k of kids) k.kill(); done(got.filter(Boolean)); };
    const next = (k) => { let row; while ((row = rows(i, got)) === 0) i++; if (!row || stop(got)) { if (!open) end(); return; } open++; k.send({ i: i++, row }); };
    for (const k of kids) { k.on('message', (m) => { open--; got[m.i] = m.r; if (got.length % 40 === 0) console.log(got.length + ' tried, ' + maps.map((q) => got.filter((r) => good(r) && r.row[0] === q).length)); next(k); }); next(k); }
  });
  if (process.env.FIX) {
    const from = +process.env.FIX, { FIGHTS } = await import('../src/dailyFights.js'), now = await work((i) => FIGHTS[i] && FIGHTS[i].slice(0, 5), () => false), out = FIGHTS.map((f) => f.slice());
    const bad = now.map((r, i) => i).filter((i) => i + 1 >= from && (now[i].win < 0.3 || now[i].win > 0.85)), need = (got, m) => bad.filter((i) => FIGHTS[i][0] === m).length - got.filter((r) => good(r) && r.row[0] === m).length;
    const got = await work((i, sofar) => (i >= 4000 || maps.every((m) => need(sofar, m) <= 0) ? null : need(sofar, maps[i % maps.length]) <= 0 ? 0 : candidate(i + 40000)), (g) => maps.every((m) => need(g, m) <= 0)), fresh = got.filter(good), used = {}; for (const f of out) used[f[5]] = (used[f[5]] || 0) + 1;
    for (const i of bad) { const k = fresh.findIndex((r) => r.row[0] === FIGHTS[i][0]); if (k < 0) continue; const [r] = fresh.splice(k, 1), g = r.goals.filter((q) => q[2] >= 0.1 && q[2] <= 0.45).sort((a, b) => (used[a[0]] || 0) - (used[b[0]] || 0))[0]; used[g[0]] = (used[g[0]] || 0) + 1; out[i] = [...r.row, g[0], g[1]]; }
    const head = fs.readFileSync(OUT, 'utf8').split('export const')[0]; fs.writeFileSync(OUT, head + 'export const FIGHTS = [\n' + out.map((f) => '  [' + f.map((x) => (typeof x === 'number' ? x : "'" + x + "'")).join(', ') + ']').join(',\n') + '\n];\n');
    console.log('new days: ' + bad.map((i) => i + 1).join(', '));
  } else if (process.env.CHECK) {
    const { FIGHTS } = await import('../src/dailyFights.js'), got = await work((i) => FIGHTS[i] && FIGHTS[i].slice(0, 5), () => false), n = got.length, m = (f) => got.reduce((a, r) => a + f(r), 0) / n;
    console.log(n + ' fights: the stand-in wins ' + Math.round(100 * m((r) => r.win)) + '%, ' + m((r) => r.rounds).toFixed(1) + ' turns, ' + got.filter((r) => r.win < 0.3 || r.win > 0.85).length + ' lopsided');
  } else {
    // enough good ones on every board
    const each = Math.ceil(WANT / maps.length), full = (got) => maps.every((m) => got.filter((r) => good(r) && r.row[0] === m).length >= each);
    const count = (got, m) => got.filter((r) => good(r) && r.row[0] === m).length;
    const got = await work((i, sofar) => (i >= 4000 ? null : count(sofar, maps[i % maps.length]) >= each ? 0 : candidate(i)), full), by = maps.map((m) => got.filter((r) => good(r) && r.row[0] === m).slice(0, each)), used = {}, list = [];
    for (let i = 0; i < each; i++) for (const m of by.keys()) { const r = by[m][i]; if (r && list.length < WANT) list.push(r); }
    const rows = list.map((r) => {
      const g = r.goals.filter((q) => q[2] >= 0.1 && q[2] <= 0.45).sort((a, b) => (used[a[0]] || 0) - (used[b[0]] || 0) || b[2] - a[2])[0]; used[g[0]] = (used[g[0]] || 0) + 1;
      return "  ['" + r.row.join("', '") + "', '" + g[0] + "', " + g[1] + ']';
    });
    fs.writeFileSync(OUT, '// Written by tools/daily-make.mjs, don\'t edit by hand. One Daily Fight per line, day 1 first, then it starts over.\n// [board, your commander, your squad, their commander, their squad, bonus goal (goals.js), its number]\nexport const FIGHTS = [\n' + rows.join(',\n') + '\n];\n');
    console.log(got.length + ' tried, ' + rows.length + ' kept, goals ' + JSON.stringify(used) + ', per board ' + by.map((b) => b.length) + ', the stand-in wins ' + Math.round(100 * list.reduce((a, r) => a + r.win, 0) / list.length) + '%');
  }
}
