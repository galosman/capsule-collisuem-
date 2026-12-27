// Auto play (v2.113, dev mode): what the computer does when it plays YOUR side. Pure, no DOM; main.js runs the turns.
// Mostly the normal AI (ai.js). On top of it, the things a story fight expects that the AI doesn't know:
//  - a boss attack is shown for next turn (state.tell): the commander steps out of it first,
//  - your own character's ULTs (HERO_ULTS): used on the biggest enemy once somebody is in reach,
//  - "hold the formation" (holdGoal.js): everybody gets behind the shield and stays there.
import { reachable, performMove, cloneState, heard, diggers, isProp, unitAt, symbolOf, attackTargets, canAttack, livingUnits, unitById, ultReady, performUlt, ultDodged, swapped } from './rules.js';
import { planAction } from './ai.js';
import { createDomeMind } from './domePlan.js';
import { wayOut } from './bossTells.js';
import { isDodge, dodger, dodgeAuto } from './dodgeGoal.js';
import { isHold, holdGuard, holdKids, inFormation, HOLD } from './holdGoal.js';

export const tilesFor = (s, u) => [...reachable(s, u).dist].map(([k, c]) => { const [x, z] = k.split(',').map(Number); return { x, z, c }; }).filter((t) => t.c > 0 && t.c <= s.ap && !unitAt(s, t.x, t.z));
const legal = (s, u, t) => { const c = cloneState(s); return !!performMove(c, unitById(c, u.id), t.x, t.z); };
const nearest = (s, u, dist) => tilesFor(s, u).filter((t) => dist(t) < dist(u)).sort((a, b) => dist(a) - dist(b) || a.c - b.c).find((t) => legal(s, u, t));
const move = (u, t) => ({ type: 'move', unitId: u.id, x: t.x, z: t.z });

function dodge(s, team) {
  const h = s.tell && team === 'player' && symbolOf(s, team);
  if (!h || !h.alive || !s.tell.tiles.some((t) => t.x === h.x && t.z === h.z)) return null;
  const w = wayOut(s.board, s.tell.tiles, h, (x, z) => !!unitAt(s, x, z)); if (!w.at) return null;
  const t = nearest(s, h, (p) => Math.abs(p.x - w.at.x) + Math.abs(p.z - w.at.z));
  return t ? move(h, t) : null;
}
// v2.192 people under the rubble (goal kind 'rescue'): somebody walks over to everyone who has nobody yet, and stays there.
const digging = (s, u) => heard(s).some((t) => { const d = diggers(s, t); return d.includes(u) && d[0] === u; });
function toRescue(s, team) {
  if (team !== 'player' || !s.goal || s.goal.kind !== 'rescue') return null;
  const far = (t) => (p) => Math.max(1, Math.abs(p.x - t.x), Math.abs(p.z - t.z)) + 0.1 * (Math.abs(p.x - t.x) + Math.abs(p.z - t.z)), opts = [];
  for (const u of livingUnits(s, team).filter((q) => !isProp(q) && !digging(s, q))) for (const t of heard(s).filter((q) => !diggers(s, q).length)) { const at = nearest(s, u, far(t)); if (at) opts.push({ u, at, d: far(t)(u) }); }
  const o = opts.sort((a, b) => a.d - b.d)[0]; return o ? move(o.u, o.at) : null;
}
function heroUlt(s, team) {
  if (!s.cmd || s.cmd[team] !== 'hero' || swapped(s, team) || !ultReady(s, team) || !livingUnits(s, team).some((u) => attackTargets(s, u).length)) return null;
  const big = livingUnits(s, team === 'player' ? 'enemy' : 'player').sort((a, b) => b.hp - a.hp)[0], mid = (v) => Math.min(s.board.length - 2, Math.max(1, v)); if (!big) return null;
  const target = { x: mid(big.x), z: mid(big.z), size: 3 };
  if (ultDodged(s, team, target)) return null;   // she would dive away from it: wait until she can't
  return performUlt(cloneState(s), team, target) ? { type: 'ult', target } : null;
}
function closeRanks(s) {
  const g = holdGuard(s), far = (p) => Math.max(HOLD.reach, Math.abs(p.x - g.x), Math.abs(p.z - g.z));   // anywhere behind the shield is as good
  for (const u of holdKids(s)) if (!inFormation(s, u)) { const t = nearest(s, u, far); if (t) return move(u, t); }
  return null;
}
// Would this action leave somebody outside the shield who is behind it now?
function breaksRanks(s, a) {
  if (a.type !== 'move' && a.type !== 'ability') return false;
  const u = unitById(s, a.unitId); if (a.type === 'ability' || !u) return false;
  const outside = (q) => holdKids(q).filter((k) => !inFormation(q, k)).length, c = cloneState(s);
  return !performMove(c, unitById(c, u.id), a.x, a.z) || outside(c) > outside(s);
}

const domes = createDomeMind(planAction);   // the commander's domes + Quota Dome
export function autoAction(state, team = 'player', level = 'normal', rng = Math.random) {
  if (state.winner || state.turn !== team) return { type: 'end' };
  if (isDodge(state)) return dodgeAuto(state, tilesFor(state, dodger(state)));
  const first = dodge(state, team) || heroUlt(state, team) || toRescue(state, team); if (first) return first;
  if (state.goal && state.goal.kind === 'rescue' && team === 'player') { const a = planAction(state, team, level, rng); return a.type === 'move' && digging(state, unitById(state, a.unitId)) ? { type: 'end' } : a; }
  if (!isHold(state) || team !== 'player') return (state.domes && team === 'player' ? domes.next : planAction)(state, team, level, rng);
  const close = closeRanks(state); if (close) return close;
  const a = planAction(state, team, level, rng); if (!breaksRanks(state, a)) return a;
  for (const u of livingUnits(state, team)) for (const d of attackTargets(state, u)) if (canAttack(state, u, d)) return { type: 'attack', attackerId: u.id, defenderId: d.id };
  return { type: 'end' };
}
