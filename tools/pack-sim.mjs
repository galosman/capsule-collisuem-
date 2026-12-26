// The packs in the story cities: how often the stand-in wins the old 5v5 and today's Quick Quota (quickQuota.js packFight).
// node tools/pack-sim.mjs [fights] [regex]   CMDS=cleo,therma,phattra  ENEMY='{"symbolHp":1.2}' tries other values  OLD=1 runs the 5v5 too  ULT=<id> = with a found ULT (ultDrops.js)
import { createState, endTurn, mulberry32, ORIGINAL_TEAM } from '../src/rules.js';
import { ZONES } from '../src/hubZones.js';
import { bossOptions } from '../src/bossTuning.js';
import { QUICK, packFight, firstSlots, isQuickPack } from '../src/quickQuota.js';
import { createForesight } from '../src/foresight.js';
import { playAiTurn, playGame, applyAction } from '../tests/helpers.mjs';
const N = +process.argv[2] || 40, ONLY = process.argv[3] || '', CMDS = (process.env.CMDS || 'cleo,therma,phattra').split(','), OVR = JSON.parse(process.env.ENEMY || '{}');

if (process.env.PACK) QUICK.pack = +process.env.PACK;   // PACK=0.8 = another health for all packs
QUICK.shield.city = !!process.env.SHIELD || QUICK.shield.city;   // SHIELD=1 = with the shield for going first
function quickGame(e, z, cmd, g) {
  const f = packFight({ ...e, ...OVR }, z), rng = mulberry32(300 + g * 7);
  const s = createState({ ...f.opts, seed: g, ults: process.env.ULT ? { player: process.env.ULT } : null, teams: { player: ORIGINAL_TEAM.slice().sort(() => rng() - 0.5).slice(0, 3), enemy: f.team }, commanders: { player: cmd, enemy: null } });
  const minds = { player: createForesight(), enemy: createForesight() }; let k = 0;
  while (!s.winner && k++ < 40) { const t = s.turn; let n = 0; minds[t].forget(); while (!s.winner && n++ < 60) { const a = minds[t].next(s, t, 'normal', rng); if (a.type === 'end' || !applyAction(s, a, rng)) break; } if (!s.winner) endTurn(s); }
  return s;
}
function oldGame(e, z, cmd, g) {
  const rng = mulberry32(300 + g * 7), s = createState({ arena: z.arena || z.theme, ...bossOptions(e.id, e.symbolHp || 1), seed: g, teams: { enemy: e.team }, commanders: { player: cmd, enemy: null } });
  playGame(s, { player: (x) => playAiTurn(x, 'player', 'normal', rng), enemy: (x) => playAiTurn(x, 'enemy', 'normal', rng) }); return s;
}
for (const z of Object.values(ZONES)) for (const e of z.encounters) {
  if (!isQuickPack(e) || (ONLY && !e.id.match(ONLY))) continue;
  const out = [], whys = [];
  for (const [name, play] of [['quick', quickGame], ...(process.env.OLD ? [['5v5', oldGame]] : [])]) {
    const per = CMDS.map((cmd) => { let w = 0, r = 0; const why = {}; for (let g = 0; g < N; g++) { const s = play(e, z, cmd, g); if (s.winner === 'player') w++; r += s.turnNumber; const y = (s.winner === 'player' ? 'won' : 'lost') + ' ' + s.winReason; why[y] = (why[y] || 0) + 1; } return { w: Math.round(100 * w / N), r: r / N, why }; });
    per.forEach((q, i) => whys.push('    ' + name + ' ' + CMDS[i] + ' ' + JSON.stringify(q.why)));
    out.push(name + ' ' + per.map((q) => q.w + '%').join(' / ') + ' in ' + (per.reduce((n, q) => n + q.r, 0) / per.length).toFixed(1) + ' rounds');
  }
  console.log(e.id.padEnd(16), out.join('  |  '));
  if (process.env.WHY) console.log(whys.join('\n'));
}
