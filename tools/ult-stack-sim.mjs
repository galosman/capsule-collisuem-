// Do teams with many ULTs run over teams with one? And one bar or several for Therma's forms? (ULT_RULE in monsterUlts.js)
//   node tools/ult-stack-sim.mjs stack 200    a squad with 1 to 4 one-slot ULT monsters against ITSELF without their ULTs (both commanders
//                                             keep theirs), so the ULTs are the only difference; then the same squads against squads that
//                                             never had any, with and without the rule. 50% = no advantage
//   node tools/ult-stack-sim.mjs bars 200     Therma, On Edge: shared against separate bars, how often and in which form her ULTs go off
//   MODE=duel | big | quick | circle   C=4 = only squads with that many (run several at once)
import { createState, endTurn, mulberry32, randomTeam, isValidTeam, openTesterUnits, bigTurnsFor, ULT_RULE, MONSTER_ULTS, CONFIG, monsterUltOf, mUltCharged } from '../src/rules.js';
import '../src/quotaMode.js';
import { planAction } from '../src/ai.js';
import { ARENA_ORDER } from '../src/arenas.js';
import { COMMANDER_IDS } from '../src/commanders.js';
import { QUICK, quickRule } from '../src/quickQuota.js';
import { applyAction } from '../tests/helpers.mjs';
openTesterUnits(); const [what = 'stack', count = 200] = process.argv.slice(2), N = +count, MODE = process.env.MODE || 'duel', n = MODE === 'quick' ? QUICK.squad : MODE === 'circle' ? 6 : 5;
const ONE = ['flameDragon', 'forestGolem', 'shadowFiend', 'seaSerpent'], isUlt = (t) => !!MONSTER_ULTS[t];
const field = (i) => (MODE === 'quick' ? { map: ['quickKhemet', 'quickAshford', 'quickAzurea'][i % 3], win: 'quick', bigTurns: quickRule('skirmish') } : MODE === 'circle' ? { map: 'court14', win: 'quota', winOpts: { overtime: true }, bigTurns: bigTurnsFor(6) } : { map: ARENA_ORDER[i % ARENA_ORDER.length], bigTurns: MODE === 'big' ? bigTurnsFor(5) : false });
const plain = (rng, k) => { for (;;) { const t = randomTeam(k, rng).filter((x) => !isUlt(x)); if (t.length === k && t.every((x) => (CONFIG.monsters[x].squadCost || 1) === 1)) return t; } };
function fight(i, mine, foe, me, watch, mute) {
  const rng = mulberry32(5000 + (i >> 1) * 31), cmd = COMMANDER_IDS[(i >> 1) % 6], s = createState({ squad: n, seed: i >> 1, ...field(i >> 1), commanders: { player: cmd, enemy: cmd }, teams: me === 'player' ? { player: mine, enemy: foe } : { player: foe, enemy: mine } });
  if (mute) for (const u of s.units) if (u.team === mute && isUlt(u.type)) s.ult[mute].spent[u.id] = 99;
  let k = 0; while (!s.winner && k++ < 160) { const t = s.turn; let g = 0;
    while (!s.winner && s.turn === t && g++ < 90) { const a = planAction(s, t, 'normal', rng), u = s.units.find((x) => x.id === (a.unitId || a.attackerId)), before = u && u.type; if (!applyAction(s, a, rng)) break; if (watch) watch(s, a, u, before, t); }
    if (!s.winner) endTurn(s); }
  return s.winner === me ? 1 : s.winner && s.winner !== 'draw' ? 0 : 0.5;
}
const pc = (w, k) => (100 * w / k).toFixed(0).padStart(4) + '%';
if (what === 'stack') {
  console.log(MODE, n + ' slots,', N, 'fights each   ULT monsters | same squad, ULTs on vs off | against a squad without any: ULTs on, off');
  for (let c = 1; c <= Math.min(4, n); c++) {
    if (process.env.C && +process.env.C !== c) continue;
    const r = [0, 0, 0];
    for (let i = 0; i < N; i++) { const rng = mulberry32(900 + (i >> 1) * 7), me = i % 2 ? 'enemy' : 'player', them = i % 2 ? 'player' : 'enemy', pick = ONE.slice().sort(() => rng() - 0.5).slice(0, c), team = [...pick, ...plain(rng, n - c)], foe = plain(rng, n); if (!isValidTeam(team, n)) throw new Error(team);
      ULT_RULE.slots = 1; r[0] += fight(i, team, team.slice(), me, null, them); r[1] += fight(i, team, foe, me); ULT_RULE.slots = 2; r[2] += fight(i, team, foe, me); }
    console.log('  ' + c + '        ' + r.map((w) => pc(w, N)).join('      '));
  }
} else {
  for (const shared of [false, true]) {
    ULT_RULE.shared = shared; let win = 0, changes = 0, full = 0; const used = {}, per = [0, 0, 0, 0];
    for (let i = 0; i < N; i++) { const rng = mulberry32(300 + (i >> 1) * 7), me = i % 2 ? 'enemy' : 'player', team = ['thermaMoods', ...plain(rng, n - 2)], foe = plain(rng, n); let k = 0;
      win += fight(i, team, foe, me, (s, a, u, was, t) => { if (t !== me || !u || (u.base || u.type) !== 'thermaMoods') return; if (a.type === 'mult') { k++; used[was] = (used[was] || 0) + 1; } if (u.type !== was) { changes++; if (monsterUltOf(u.type) && k && mUltCharged(s, u)) full++; } }); per[Math.min(3, k)]++; }
    console.log(MODE, shared ? 'ONE BAR     ' : 'OWN BARS    ', 'wins' + pc(win, N), '| ULTs per fight', (Object.values(used).reduce((a, b) => a + b, 0) / N).toFixed(2), JSON.stringify(used), '| fights with 0/1/2/3 of them', per.join('/'), '| changed form', changes + 'x, new form already full after an ULT was used', full + 'x');
  }
}
