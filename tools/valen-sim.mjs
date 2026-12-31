// Therma vs. Valen: tries other numbers and says how far the computer gets (it plays your side; a person does better).
//   HP=300 ATK=30 AP=5 FAP=6 (phase 3) PAP=7 (yours) DEAD=0.8 (health + attack of the two undead) LV=9 node tools/valen-sim.mjs 60
import { createState, endTurn, mulberry32, CONFIG } from '../src/rules.js';
import { storyBattle } from '../src/storyBattles.js';
import { grownFor } from '../src/storyPassive.js';
import { stepOut, heroUlt, playAiTurn } from '../tests/helpers.mjs';
import { MEDIC } from '../src/ai.js';
import { RECALL, BONES } from '../src/deadCall.js';
import { VALEN_BATTLE } from '../src/valenFight.js';
const N = +process.argv[2] || 60, e = process.env, M = CONFIG.monsters, B = VALEN_BATTLE;
if (e.GATE) B.goal.phases[2].below = +e.GATE; if (e.HP) M.valenBoss.hp = +e.HP; if (e.ATK) M.valenBoss.atk = +e.ATK; if (e.PAP) B.ap.player = +e.PAP; if (e.AP) { B.ap.enemy = +e.AP; B.goal.phases[1].ap = +e.AP; } if (e.FAP) B.goal.phases[2].ap = +e.FAP;
if (e.DEAD) for (const t of ['undeadCassius', 'undeadMaiden']) { M[t].hp = Math.round(M[t].hp * e.DEAD); M[t].atk = Math.round(M[t].atk * e.DEAD); }
if (e.CALL) Object.assign(RECALL, JSON.parse(e.CALL)); if (e.BONES) Object.assign(BONES, JSON.parse(e.BONES)); if (e.BONE) Object.assign(M.boneSoldier, JSON.parse(e.BONE));   // CALL='{"turns":1}' BONES='{"max":0}' BONE='{"atk":12}'
if (e.MAIDEN) Object.assign(M.undeadMaiden.ability, JSON.parse(e.MAIDEN));   // MAIDEN='{"cost":0,"heal":20}' = her skill
if (e.CASS) { const c = JSON.parse(e.CASS); if (c.rain === 0) delete M.undeadCassius.ability; else M.undeadCassius.ability = { ...M.undeadCassius.ability, ...c.rain }; delete c.rain; Object.assign(M.undeadCassius, c); }   // CASS='{"atk":14,"rain":{"dmg":20}}' = Cassius' numbers and his Arrow Reign, "rain":0 = without it
if (e.SORA) M.warSora.range = +e.SORA;   // SORA=2 = how far she can hit
if (e.MEDIC) MEDIC.on = e.MEDIC !== '0';   // MEDIC=0 = nobody goes after the healer
const rain = { n: 0, hurt: 0 }, served = {}, dead = { calls: 0, back: 0, bones: 0 };
let w = 0, r = 0; const why = {}, lost = [0, 0, 0], at = [[], []];
for (let i = 0; i < N; i++) {
  const rng = mulberry32(900 + i), lv = +(e.LV || 0), s = createState({ seed: i, ...storyBattle('valen'), grown: lv ? grownFor({ protector: Math.min(10, Math.ceil(lv / 3)), striker: Math.min(10, Math.ceil((lv - 1) / 3)), tactician: Math.min(10, Math.floor(lv / 3)) }, 'valen') : null });
  for (let n = 0; !s.winner && n < 80; n++) { const t = s.turn, p = s.goal.phase || 0; if (e.DODGE !== '0') stepOut(s); heroUlt(s); const lay = s.units.filter((u) => !u.alive).map((u) => u.id), n0 = s.units.length; const r0 = (s.rain || []).length; playAiTurn(s, t, 'normal', rng); if (t === 'enemy' && (s.rain || []).length > r0) rain.n++; if (t === 'enemy') { const back = lay.filter((id) => s.units.find((u) => u.id === id).alive).length; dead.calls += back ? 1 : 0; dead.back += back; dead.bones += s.units.length - n0; } if (t === 'enemy') { const m = s.units.find((u) => u.alive && u.type === 'undeadMaiden'); if (m && m.abilityUsed) served[m.served] = (served[m.served] || 0) + 1; } if (!s.winner) for (const v of [].concat(endTurn(s) || [])) if (v && v.type === 'rain') rain.hurt += v.hits.length; for (let q = p; q < (s.goal.phase || 0); q++) at[q].push(s.goal.since); }
  if (s.winner === 'player') w++; else lost[s.goal.phase || 0]++; const k = s.winner + ':' + s.winReason; why[k] = (why[k] || 0) + 1; r += s.turnNumber;
}
const avg = (a) => (a.reduce((x, y) => x + y, 0) / a.length || 0).toFixed(1);
console.log(['HP', 'ATK', 'AP', 'FAP', 'PAP', 'DEAD', 'LV', 'MAIDEN'].filter((k) => e[k]).map((k) => k + '=' + e[k]).join(' ') || 'as it is', '| win', Math.round(100 * w / N) + '%', 'rounds', (r / N).toFixed(1), '| ice from round', avg(at[0]), 'flame from', avg(at[1]), '| lost in phase 1/2/3:', lost.join('/'), JSON.stringify(why), '| First Maiden, turns ended after:', JSON.stringify(served), '| per fight: ULTs in his turn', (dead.calls / N).toFixed(1), 'brought back', (dead.back / N).toFixed(1), 'skeletons', (dead.bones / N).toFixed(1), 'Arrow Reigns', (rain.n / N).toFixed(1), 'people hit', (rain.hurt / N).toFixed(1));
