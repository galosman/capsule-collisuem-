// How a fight FEELS, computer against computer (Skirmish): blowouts, comebacks, lead changes, one-turn KOs, idle pieces, actions a turn, who shines.
// node tools/feel-sim.mjs OUT.jsonl GAMES [seed=0]   one line of JSON per fight; every rule set plays the very same fights. Read it with tools/feel-report.mjs.
// env: RULES=now,x2 (names from SETS)  MAPS=classic,khemet  SIZES=1,3,5  WIN=quota  THINK=1 (both sides think a turn ahead)  BASE=1.2 (commander health)  OPEN=both|second (normal AP in round 1 for both sides / for whoever goes second)
import { appendFileSync } from 'node:fs';
import '../src/quotaMode.js';
import { createState, endTurn, mulberry32, randomTeam, livingUnits, cfgOf, isProp, abilityOf, isStrike, unitById, bigTurnsFor } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { createForesight, standing } from '../src/foresight.js';
import { applyAction } from '../tests/helpers.mjs';

export const SETS = {
  now: false,                                       // today's Skirmish: normal AP, no limit on attacks
  x1: { ap: 1, swings: 2 }, x1done: { ap: 1, swings: 2, done: true },
  x15: { ap: 1.5, swings: 2 }, x15done: { ap: 1.5, swings: 2, done: true },
  mix: 'mix',                                       // the version on trial (bigTurnsFor)
  x2: { ap: 2, swings: 2 }, x2done: { ap: 2, swings: 2, done: true }
};
const [out, games, seed0 = 0] = process.argv.slice(2), env = process.env, list = (v, d) => (v ? v.split(',') : d);
const maps = list(env.MAPS, ['classic', 'random', 'khemet', 'ashford', 'azurea']), sizes = list(env.SIZES, [1, 2, 3, 4, 5, 6, 7, 8]).map(Number), rules = list(env.RULES, Object.keys(SETS));
const CMDS = ['cleo', 'therma', 'kael', 'seraphina', 'orphan', 'phattra'], quota = env.WIN === 'quota';

function fight(set, i) {
  const rng = mulberry32(5000 + i * 31), map = maps[i % maps.length], n = sizes[Math.floor(i / maps.length) % sizes.length];
  const teams = { player: randomTeam(n, rng), enemy: randomTeam(n, rng) }, cmd = { player: CMDS[Math.floor(rng() * 6)], enemy: CMDS[Math.floor(rng() * 6)] };
  const ult = {}; for (const t of ['player', 'enemy']) if (rng() < 0.2) ult[t] = 'monsters';
  const s = createState({ map, seed: i, squad: n, teams, commanders: cmd, ultSource: ult, bigTurns: SETS[set] === 'mix' ? bigTurnsFor(n) : SETS[set], symbolHpMult: env.BASE ? { player: +env.BASE, enemy: +env.BASE } : null, ...(quota ? { win: 'quota', winOpts: { overtime: true } } : {}) });
  const row = { set, map, n, i, teams, cmd, ult, lead: [], kos: [], acted: 0, alive: 0, attacks: 0, strikes: 0, skills: 0, moves: 0, ults: 0, actions: 0, apLeft: 0, turns: 0, most: 0, by: {}, used: {} };
  const minds = { player: createForesight(), enemy: createForesight() }, people = (t) => livingUnits(s, t).filter((u) => !cfgOf(u).isSymbol && !isProp(u));
  const me = (u) => (row.by[u.team + ':' + u.type] = row.by[u.team + ':' + u.type] || { dmg: 0, ko: 0, turns: 0, acted: 0 });
  while (!s.winner && row.turns < 200) {
    if (SETS[set] && s.turnNumber === 1 && (env.OPEN === 'both' || (env.OPEN === 'second' && s.turn === 'enemy'))) s.ap = Math.round(s.ap / SETS[set].ap);
    const t = s.turn, foe = t === 'player' ? 'enemy' : 'player', who = new Set(), here = people(t), before = Object.fromEntries(livingUnits(s, foe).map((u) => [u.id, u.hp / u.maxHp]));
    let g = 0, ko = 0; row.alive += here.length; for (const u of here) me(u).turns++;
    minds[t].forget();
    while (!s.winner && s.turn === t && g++ < 120) {
      const a = env.THINK && SETS[set] ? minds[t].next(s, t, 'normal', rng) : planAction(s, t, 'normal', rng);
      const id = a.unitId || a.attackerId, u = id && unitById(s, id), foes = livingUnits(s, foe).map((f) => [f, f.hp]);
      if (a.type === 'end' || !applyAction(s, a, rng)) break;
      row.actions++; if (u && !cfgOf(u).isSymbol) who.add(id);
      if (a.type === 'attack') row.attacks++; else if (a.type === 'move') row.moves++; else if (a.type === 'ult' || a.type === 'mult') row.ults++;
      else if (a.type === 'ability') { const ab = abilityOf(u); row.used[ab.id] = (row.used[ab.id] || 0) + 1; if (isStrike(ab)) row.strikes++; else row.skills++; }
      for (const [f, hp] of foes) if (f.hp < hp && u && !isProp(f)) { me(u).dmg += hp - f.hp; if (!f.alive && !cfgOf(f).isSymbol) { me(u).ko++; ko++; row.kos.push({ r: s.turnNumber, t, type: f.type, by: u.type, from: before[f.id] || 0 }); } }
    }
    for (const id of who) { const u = unitById(s, id); if (!isProp(u)) me(u).acted++; }
    row.acted += who.size; row.most = Math.max(row.most, ko); row.apLeft += Math.max(0, s.ap); row.turns++;
    if (!s.winner) endTurn(s);
    if (!s.winner) row.lead.push(Math.round(standing(s, 'player')));
  }
  const w = s.winner && s.winner !== 'draw' ? s.winner : null;
  return { ...row, winner: w, why: s.winReason || 'limit', rounds: s.turnNumber, left: { player: people('player').length, enemy: people('enemy').length }, start: { player: teams.player.length, enemy: teams.enemy.length } };
}
for (let j = 0; j < +games; j++) appendFileSync(out, rules.map((r) => JSON.stringify(fight(r, +seed0 + j))).join('\n') + '\n');
