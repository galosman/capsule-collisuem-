import {
  CONFIG, performMove, performAttack, endTurn, unitById, livingUnits, movableTiles, attackTargets,
  opposing, SIZE, ultReady, attackTargets as reachOf, reachable, symbolOf, unitAt, terrainAt, cfgOf, performAbility, tilesOf, performUlt, performMonsterUlt, performSnap, performTurn, performDome, performShield, diveIfHurt, phaseShift, ultDodged, performRecall, performBones
} from '../src/rules.js';
import { planAction, boneStep } from '../src/ai.js';
import { wakeBones } from '../src/rules.js';
import { isDome } from '../src/domes.js';
import { performSub } from '../src/safeZone.js';
import { wayOut, follows } from '../src/bossTells.js';

// Check invariants that must hold after every action.
export function assertInvariants(state) {
  const seen = new Set();
  for (const u of state.units) {
    if (!(u.hp >= 0 && u.hp <= u.maxHp)) throw new Error('hp out of range for ' + u.id + ': ' + u.hp);
    if (u.alive !== (u.hp > 0)) throw new Error('alive flag mismatch for ' + u.id);
    if (!u.alive) continue;
    for (const t of tilesOf(u)) {
      if (isDome(u)) break;   // stands over its tiles, doesn't take them
      if (t.x < 0 || t.z < 0 || t.x >= SIZE || t.z >= SIZE) throw new Error('out of bounds ' + u.id);
      const k = t.x + ',' + t.z;
      if (seen.has(k)) throw new Error('two units on ' + k);
      seen.add(k);
    }
    const c = cfgOf(u);
    for (const { x, z } of tilesOf(u)) { const t = terrainAt(state, x, z);
    if (t === 'Water' && CONFIG.terrain.Water.impassableTo.includes(c.element) && !c.waterWalk && !c.isSymbol && !c.flying && u.moved) {
      throw new Error(u.id + ' entered water illegally');
    } }
  }
  // Overclock doubles the pool, Kael's Uplink adds 1.
  if (state.ap < 0 || state.ap > 2 * Math.max(CONFIG.startingAP, ...Object.values(state.apBy || {})) + 1) throw new Error('ap out of range ' + state.ap);
}

// Apply one planned action; returns false when the AI ends its turn.
export function applyAction(state, action, rng) {
  if (action.type === 'end') return false;
  if (action.type === 'move') {
    const u = unitById(state, action.unitId);
    const ev = performMove(state, u, action.x, action.z);
    if (!ev) throw new Error('AI proposed an illegal move: ' + JSON.stringify(action));
    u.moved = true;
  } else if (action.type === 'attack') {
    const ev = performAttack(state, unitById(state, action.attackerId), unitById(state, action.defenderId), rng);
    if (!ev) throw new Error('AI proposed an illegal attack: ' + JSON.stringify(action));
  } else if (action.type === 'ability') {
    const ev = performAbility(state, unitById(state, action.unitId), action.x, action.z, action.how);
    if (!ev) throw new Error('AI proposed an illegal ability: ' + JSON.stringify(action));
  } else if (action.type === 'ult') {
    const ev = performUlt(state, state.turn, action.target || {});
    if (!ev) throw new Error('AI proposed an illegal ULT: ' + JSON.stringify(action));
  } else if (action.type === 'mult') {
    const ev = performMonsterUlt(state, unitById(state, action.unitId), action.x, action.z);
    if (!ev) throw new Error('AI proposed an illegal monster ULT: ' + JSON.stringify(action));
  } else if (action.type === 'snap') {
    if (!performSnap(state, unitById(state, action.unitId))) throw new Error('AI proposed an illegal snap');
  } else if (action.type === 'sub') {
    if (!performSub(state, unitById(state, action.unitId), action.inId)) throw new Error('AI proposed an illegal sub: ' + JSON.stringify(action));
  } else if (action.type === 'turn') {
    if (!performTurn(state, unitById(state, action.unitId))) throw new Error('AI proposed an illegal transform');
  } else if (action.type === 'shield') {
    if (!performShield(state, unitById(state, action.unitId), action.size, action.x, action.z, rng)) throw new Error('AI proposed an illegal dome of Therma\'s: ' + JSON.stringify(action));
  } else if (action.type === 'recall' || action.type === 'bones') {
    if (!(action.type === 'recall' ? performRecall : performBones)(state, unitById(state, action.unitId))) throw new Error('AI proposed an illegal ' + action.type);
  } else if (action.type === 'dome') {
    if (!performDome(state, state.turn, action.kind, action.x, action.z)) throw new Error('AI proposed an illegal dome: ' + JSON.stringify(action));
  } else throw new Error('unknown AI action ' + JSON.stringify(action));
  phaseShift(state);   // Therma vs. Valen: the next phase
  diveIfHurt(state);   // the harbor serpent goes under once she is hurt badly in one turn
  return true;
}

// A boss attack is on its way: a person walks their commander out of it first (the AI never moves the commander).
export function stepOut(s) {
  if (s.turn !== 'player' || !s.tell) return;
  if (s.tell.at) leavePrey(s);
  const h = symbolOf(s, 'player'), w = wayOut(s.board, s.tell.tiles, h, (x, z) => !!unitAt(s, x, z)); if (!w.steps || !w.at) return;
  for (let k = 0; k < 2 && (h.x !== w.at.x || h.z !== w.at.z); k++) {
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [h.x + a, h.z + b]).filter(([x, z]) => reachable(s, h).dist.has(x + ',' + z)).sort((a, b) => Math.hypot(a[0] - w.at.x, a[1] - w.at.z) - Math.hypot(b[0] - w.at.x, b[1] - w.at.z))[0];
    if (near) performMove(s, h, near[0], near[1]);
  }
}
// Whoever a leaping boss has picked (tell.at) steps off the purple too, the shortest way.
function leavePrey(s, again = true) {
  const on = (q) => s.tell.tiles.some((t) => t.x === q.x && t.z === q.z);
  for (const u of livingUnits(s, 'player')) {
    if (!on(u) || u.type === 'symbol') continue;
    const t = [...reachable(s, u).dist].map(([k, c]) => { const [x, z] = k.split(',').map(Number); return { x, z, c }; }).filter((q) => q.c > 0 && q.c <= s.ap && !on(q)).sort((a, b) => follows(s.tell, u, a.x, a.z) - follows(s.tell, u, b.x, b.z) || a.c - b.c)[0];   // well clear if it can be
    const ev = t && performMove(s, u, t.x, t.z);
    if (ev && ev.follow && again) return leavePrey(s, false);   // he turned after them: everybody on the new purple goes
  }
}
// The AI never plays the ULTs of the player's own character (hero): use them the simple way a person would.
export function heroUlt(s) {
  if (s.turn !== 'player' || !s.cmd || s.cmd.player !== 'hero' || (s.swap && s.swap.player) || !ultReady(s, 'player')) return null;
  const foes = livingUnits(s, 'enemy'), big = foes.slice().sort((a, b) => b.hp - a.hp)[0]; if (!big) return null;
  const at = { x: Math.min(s.board.length - 2, Math.max(1, big.x)), z: Math.min(s.board.length - 2, Math.max(1, big.z)), size: 3 };
  if (livingUnits(s, 'player').some((u) => reachOf(s, u).length) && !ultDodged(s, 'player', at)) return performUlt(s, 'player', at);   // a person waits until she can't dive
  return null;
}
// The player's skeletons act by themselves as that side ends its turn (main.js bonesTurn): call it before endTurn.
export function bonesGo(state, rng) {
  if (state.winner || state.turn !== 'player' || !wakeBones(state, 'player')) return;
  let a, n = 0; while (!state.winner && n++ < 24 && (a = boneStep(state, 'player'))) applyAction(state, a, rng);
}
export function playAiTurn(state, team, level, rng, style = null) {
  let guard = 0;
  while (!state.winner && state.turn === team) {
    if (guard++ > 60) throw new Error('AI never ended its turn');
    const action = planAction(state, team, level, rng, style);
    if (!applyAction(state, action, rng)) break;
    assertInvariants(state);
  }
  bonesGo(state, rng);
}

// A deliberately dumb opponent: random legal actions.
export function playRandomTurn(state, team, rng) {
  let guard = 0;
  while (!state.winner && state.turn === team && state.ap > 0 && guard++ < 40) {
    const options = [];
    for (const u of livingUnits(state, team)) {
      if (state.ap >= CONFIG.attackCost) for (const t of attackTargets(state, u)) options.push({ type: 'attack', attackerId: u.id, defenderId: t.id });
      for (const m of movableTiles(state, u)) options.push({ type: 'move', unitId: u.id, x: m.x, z: m.z });
    }
    if (!options.length || rng() < 0.08) break;
    applyAction(state, options[Math.floor(rng() * options.length)], rng);
    assertInvariants(state);
  }
}

// Plays a whole game. policies: {player:(state)=>void, enemy:(state)=>void} each plays that side's turn.
export function playGame(state, policies, maxTurns = 200) {
  let n = 0;
  while (!state.winner && n++ < maxTurns * 2) {
    policies[state.turn](state);
    if (state.winner) break;
    endTurn(state);
    assertInvariants(state);
  }
  return state;
}

export { opposing };
