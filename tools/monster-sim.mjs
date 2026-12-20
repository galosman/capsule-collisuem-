// Monster power ranking: random 5-monster teams vs random teams on every arena (normal AI both sides).
// Reports per monster: win rate of teams that include it, damage dealt per game, kills, deaths.
// Also an element table: average damage per hit by attacker element vs defender element.
// node tools/monster-sim.mjs [games] [exclude,list]
import { createState, endTurn, mulberry32, ROSTER, CONFIG, isValidTeam } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { applyAction } from '../tests/helpers.mjs';
import { ARENA_ORDER } from '../src/arenas.js';
const N = Number(process.argv[2] || 400);
const excl = (process.argv[3] || 'solarion,enforcer').split(',');
const pool = ROSTER.filter((t) => !excl.includes(t));
const st = Object.fromEntries(pool.map((t) => [t, { games: 0, wins: 0, dmg: 0, kills: 0, deaths: 0, taken: 0 }]));
const el = {};
const pick = (rng) => { const a = [...pool]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, 5); };
let done = 0;
for (let i = 0; i < N; i++) {
  const rng = mulberry32(5000 + i);
  const teams = { player: pick(rng), enemy: pick(rng) };
  if (!isValidTeam(teams.player) || !isValidTeam(teams.enemy)) continue;
  const s = createState({ map: ARENA_ORDER[i % ARENA_ORDER.length], seed: 300 + i, teams });
  let n = 0;
  while (!s.winner && n++ < 400) {
    let g = 0; const t = s.turn;
    while (!s.winner && s.turn === t && g++ < 60) {
      const act = planAction(s, t, 'normal', rng);
      const before = new Map(s.units.map((u) => [u.id, u.hp]));
      const actor = act.attackerId || act.unitId;
      if (!applyAction(s, act, rng)) break;
      const au = s.units.find((u) => u.id === actor);
      for (const u of s.units) {
        const d = before.get(u.id) - u.hp; if (d <= 0) continue;
        const src = u.team === t ? null : au;   // damage to the acting side = counters, attribute to the defender
        if (src && st[src.type]) { st[src.type].dmg += d; if (!u.alive) st[src.type].kills++; }
        if (st[u.type]) st[u.type].taken += d;
        if (src && !CONFIG.monsters[u.type].isSymbol && act.type === 'attack') {
          const k = CONFIG.monsters[src.type].element + '>' + CONFIG.monsters[u.type].element;
          (el[k] ||= { n: 0, d: 0 }); el[k].n++; el[k].d += d;
        }
      }
    }
    if (!s.winner) endTurn(s);
  }
  done++;
  for (const side of ['player', 'enemy']) for (const t of teams[side]) { st[t].games++; if (s.winner === side) st[t].wins++; }
  for (const u of s.units) if (!u.alive && st[u.type]) st[u.type].deaths++;
}
console.log(`games ${done} (random teams, all arenas; 50% = average)`);
console.log('monster        win%   dmg/g  kills/g deaths/g taken/g');
for (const [t, r] of Object.entries(st).sort((a, b) => b[1].wins / b[1].games - a[1].wins / a[1].games))
  console.log(t.padEnd(13), (100 * r.wins / r.games).toFixed(1).padStart(5), (r.dmg / r.games).toFixed(0).padStart(7), (r.kills / r.games).toFixed(2).padStart(8), (r.deaths / r.games).toFixed(2).padStart(8), (r.taken / r.games).toFixed(0).padStart(7));
console.log('\nbasic-attack dmg/hit by element (attacker>defender)');
for (const [k, r] of Object.entries(el).sort()) console.log(k.padEnd(12), (r.d / r.n).toFixed(1), `(${r.n})`);
