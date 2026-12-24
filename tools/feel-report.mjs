// Reads what tools/feel-sim.mjs wrote. node tools/feel-report.mjs FILE.. ; env BY=n | map | all (how to split), WHO=1 = the characters, SKILLS=1
import { readFileSync } from 'node:fs';
const rows = process.argv.slice(2).flatMap((f) => readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l))), by = process.env.BY || 'all';
const avg = (l, f) => l.reduce((n, r) => n + f(r), 0) / (l.length || 1), pct = (l, f) => Math.round(100 * avg(l, (r) => (f(r) ? 1 : 0))), other = { player: 'enemy', enemy: 'player' };
// What one person is worth in `lead` is about 23 (WORTH in foresight.js): two people down = a comeback, a lead counts from half a person.
const down = (r) => (r.winner ? Math.max(0, ...r.lead.map((v) => (r.winner === 'player' ? -v : v))) : 0);
const flips = (r) => { let last = 0, n = 0; for (const v of r.lead) if (Math.abs(v) >= 12) { const g = Math.sign(v); if (last && g !== last) n++; last = g; } return n; };
const groups = {}; for (const r of rows) { const k = (by === 'all' ? '' : by === 'n' ? r.n + 'v' + r.n + ' ' : r.map.padEnd(8) + ' ') + r.set; (groups[k] = groups[k] || []).push(r); }
const table = [];
for (const [k, l] of Object.entries(groups)) {
  const w = l.filter((r) => r.winner), kos = l.flatMap((r) => r.kos), first = w.filter((r) => r.kos.length);
  table.push({ rules: k, fights: l.length, rounds: +avg(l, (r) => r.rounds).toFixed(1), 'first player %': pct(w, (r) => r.winner === 'player'), 'base kill %': pct(l, (r) => r.why === 'symbol'), 'base falls, half the team alive %': pct(w, (r) => r.why === 'symbol' && r.left[other[r.winner]] >= r.start[other[r.winner]] / 2), 'no end %': pct(l, (r) => !r.winner), 'acting %': Math.round(100 * avg(l, (r) => r.acted) / avg(l, (r) => r.alive)),
    'actions/turn': +(avg(l, (r) => r.actions) / avg(l, (r) => r.turns)).toFixed(1), 'AP left': +(avg(l, (r) => r.apLeft) / avg(l, (r) => r.turns)).toFixed(1), 'skills/fight': +avg(l, (r) => r.skills + r.strikes).toFixed(1), 'ults/fight': +avg(l, (r) => r.ults).toFixed(1),
    'blowout %': pct(w, (r) => r.n > 2 && r.left[r.winner] >= r.start[r.winner] * 0.75), 'lead flips': +avg(l, flips).toFixed(1), 'comeback %': pct(w, (r) => down(r) >= 23), 'first KO wins %': pct(first, (r) => r.kos[0].t === r.winner), 'first KO round': +avg(first, (r) => r.kos[0].r).toFixed(1),
    'full health to KO %': Math.round(100 * kos.filter((q) => q.from >= 0.95).length / (kos.length || 1)), '3+ KO turn %': pct(l, (r) => r.most >= 3), 'KO by round 2 %': pct(l, (r) => r.kos.some((q) => q.r <= 2)) });
}
if (!process.env.WHO && !process.env.SKILLS) { const keys = Object.keys(table[0]); for (const k of keys) console.log(k.padEnd(34), table.map((t) => String(t[k]).padStart(by === 'all' ? 9 : 17)).join('')); }
if (process.env.WHO) {
  const sets = [...new Set(rows.map((r) => r.set))], who = {};
  for (const r of rows) for (const t of ['player', 'enemy']) for (const type of r.teams[t]) { const b = r.by[t + ':' + type] || {}, o = ((who[type] = who[type] || {})[r.set] = who[type][r.set] || { g: 0, w: 0, dmg: 0, ko: 0, turns: 0, acted: 0 }); o.g++; if (r.winner === t) o.w++; else if (!r.winner) o.w += 0.5; for (const k of ['dmg', 'ko', 'turns', 'acted']) o[k] += b[k] || 0; }
  console.log(''.padEnd(17) + sets.map((s) => (s + ' win/act/KO').padStart(22)).join(''));
  for (const [t, o] of Object.entries(who).sort((a, b) => { const l = sets[sets.length - 1]; return b[1][l].w / b[1][l].g - a[1][l].w / a[1][l].g; })) console.log(t.padEnd(17) + sets.map((s) => (o[s] ? Math.round(100 * o[s].w / o[s].g) + '% / ' + Math.round(100 * o[s].acted / o[s].turns) + '% / ' + (o[s].ko / o[s].g).toFixed(2) : '-').padStart(22)).join(''), Object.values(o)[0].g);
  const cm = {}; for (const r of rows) for (const t of ['player', 'enemy']) { const o = ((cm[r.cmd[t]] = cm[r.cmd[t]] || {})[r.set] = cm[r.cmd[t]][r.set] || [0, 0]); o[1]++; if (r.winner === t) o[0]++; }
  for (const [c, o] of Object.entries(cm)) console.log(c.padEnd(17) + sets.map((s) => (Math.round(100 * o[s][0] / o[s][1]) + '%').padStart(22)).join(''));
}
if (process.env.SKILLS) { const u = {}; const sets = [...new Set(rows.map((r) => r.set))]; for (const r of rows) for (const [k, n] of Object.entries(r.used)) { u[k] = u[k] || {}; u[k][r.set] = (u[k][r.set] || 0) + n; } console.log(''.padEnd(14) + sets.map((s) => s.padStart(9)).join('')); for (const [k, o] of Object.entries(u)) console.log(k.padEnd(14) + sets.map((s) => String(o[s] || 0).padStart(9)).join('')); }
