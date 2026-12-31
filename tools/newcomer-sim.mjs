// How strong is one capsule? Both sides get the same random squad, one of them swaps its first member for TYPE. 50% = as good as an average one.
// node tools/newcomer-sim.mjs thermaFire,londonBeak,flameDragon 200    (BIG=1 = double AP, STATS='{"hp":80}' = other numbers for the first type,
// SIZE=3 = squad size, QUICK=1 = Quick Quota, 3v3 to 2 KOs, CIRCLE=1 = Make Your Quota 6v6, THINK=1 = both think a turn ahead, FROM=0 = first fight, PLAY=ice | fire = Therma is
// played by somebody who goes for that form on purpose and uses everything in it)
import { createState, endTurn, mulberry32, randomTeam, openTesterUnits, bigTurnsFor, CONFIG, ROSTER, abilityOf, abilityTargets, cfgOf, isProp, chebyshev, shieldBlocked, mUltReady, mUltSpent, mUltCharged, mUltBlocked, panicList, holdList } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { MONSTER_ULTS } from '../src/monsterUlts.js';
import { personOf } from '../src/heroes.js';
import { ARENA_ORDER } from '../src/arenas.js';
import { COMMANDER_IDS } from '../src/commanders.js';
import { createForesight } from '../src/foresight.js';
import { QUICK, quickRule } from '../src/quickQuota.js';
import { STREAK } from '../src/multiHit.js';   // STREAK='{"pip":0,"shove":9}' = without the bonus for crits (v2.254)
import { applyAction, bonesGo } from '../tests/helpers.mjs';
openTesterUnits(); const types = process.argv[2].split(','); for (const t of types) if (!ROSTER.includes(t)) ROSTER.push(t);   // Therma's forms on their own
const E = process.env, size = E.CIRCLE ? 6 : E.QUICK ? QUICK.squad : +(E.SIZE || 5), BOARDS = ['quickKhemet', 'quickAshford', 'quickAzurea'], FROM = +(E.FROM || 0);
const N = Number(process.argv[3] || 200); Object.assign(CONFIG.monsters[types[0]], JSON.parse(process.env.STATS || '{}')); if (E.ABILITY) Object.assign(CONFIG.monsters[types[0]].ability, JSON.parse(E.ABILITY)); if (E.BONE) Object.assign(CONFIG.monsters.boneSoldier, JSON.parse(E.BONE));   // ABILITY='{"every":3}' BONE='{"atk":12}'
if (E.STREAK) Object.assign(STREAK, JSON.parse(E.STREAK));
if (E.ULT) Object.assign(MONSTER_ULTS[types[0]], JSON.parse(E.ULT));   // ULT='{"charge":90}'
// A person who wants one form: talks in one direction whenever there is a listener, the big dome helps it along, then every skill and ULT of the form.
function onPurpose(s, team, want, rng) {
  const u = s.units.find((x) => x.alive && x.team === team && (x.base || x.type) === 'thermaMoods'); if (!u) return null;
  const form = u.base ? u.type : null, cost = (abilityOf(u) || {}).cost, foes = s.units.filter((f) => f.alive && f.team !== team && !cfgOf(f).isSymbol && !isProp(f)), near = Math.min(...foes.map((f) => chebyshev(f, u)));
  if (!form) {
    if (!shieldBlocked(s, u, 'big') && near <= 5) return { type: 'shield', unitId: u.id, size: 'big', x: u.x, z: u.z };
    const t = abilityTargets(s, u).find((p) => (s.units.find((o) => o.id === p.unitId).team === team) === (want === 'fire')); if (t && s.ap >= cost && near <= 5) return { type: 'ability', unitId: u.id, x: t.x, z: t.z };
  } else if (form === 'thermaIce') {
    if (mUltReady(s, team) && !mUltSpent(s, u) && mUltCharged(s, u) && !mUltBlocked(s, u)) { const l = panicList(s, u), n = l.filter((o) => o.team !== team).length; if (n >= 2 && n > l.length - n) return { type: 'mult', unitId: u.id, x: u.x, z: u.z }; }
    const best = abilityTargets(s, u).map((p) => ({ p, n: holdList(s, u, s.units.find((o) => o.id === p.unitId)).length })).sort((a, b) => b.n - a.n)[0]; if (best && best.n) return { type: 'ability', unitId: u.id, x: best.p.x, z: best.p.z };
  }
  return null;
}
for (const type of types) {
  let win = 0, n = 0, rounds = 0; const did = {};
  for (let i = FROM; i < FROM + N; i++) {
    const rng = mulberry32(7000 + (i >> 1)), base = randomTeam(size, rng); if (base.includes(type)) continue;
    const me = i % 2 ? 'enemy' : 'player', k = base.findIndex((t) => (CONFIG.monsters[t].squadCost || 1) === 1), two = CONFIG.monsters[type].squadCost === 2 ? base.findLastIndex((t) => (CONFIG.monsters[t].squadCost || 1) === 1) : -1, mine = base.map((t, j) => (j === k ? type : t)).filter((t, j) => j !== two || j === k), cmd = COMMANDER_IDS[(i >> 1) % COMMANDER_IDS.length]; if (cmd === personOf(type)) continue;   // a commander can't be on the squad too
    const s = createState({ squad: size, ...(E.CIRCLE ? { map: 'court14', win: 'quota', winOpts: { overtime: true } } : E.QUICK ? { map: BOARDS[(i >> 1) % 3], win: 'quick' } : { map: ARENA_ORDER[(i >> 1) % ARENA_ORDER.length] }), seed: 900 + (i >> 1), commanders: { player: cmd, enemy: cmd }, teams: me === 'player' ? { player: mine, enemy: base } : { player: base, enemy: mine }, bigTurns: E.QUICK ? quickRule('skirmish') : E.BIG || E.CIRCLE ? bigTurnsFor(size) : false }), minds = { player: createForesight(), enemy: createForesight() };
    let t = 0; while (!s.winner && t++ < 200) { const who = s.turn; let g = 0; minds[who].forget(); while (!s.winner && s.turn === who && g++ < 60) { const a = (E.PLAY && who === me && onPurpose(s, who, E.PLAY, rng)) || (E.THINK ? minds[who].next(s, who, 'normal', rng, null, { plans: 3, again: 2 }) : planAction(s, who, 'normal', rng)), u = s.units.find((x) => x.id === (a.unitId || a.attackerId)); if (u && (u.base || u.type) === type && who === me) { const k = (u.type === type ? '' : u.type + ':') + a.type; did[k] = (did[k] || 0) + 1; } if (!applyAction(s, a, rng)) break; } bonesGo(s, rng); if (!s.winner) endTurn(s); }
    n++; rounds += s.turnNumber; if (s.winner === me) win++;
  }
  console.log(type.padEnd(14), Math.round(100 * win / n) + '%', n + ' fights', (rounds / n).toFixed(1) + ' rounds', JSON.stringify(did));
}
