// Capsule Coliseum: other ways to win a Skirmish (pure, no DOM / Three.js).
// The classic duel has no entry here: without state.win every fight plays exactly as before. In an objective mode the
// old ways to win (the commander falls, everybody falls) still count, the objective is one more.
//
// HOW TO ADD A MODE: one entry in WIN_MODES. It shows up in the menu by itself once `ready` is true.
//   name, short   full name / label of the menu button
//   note          one line under the buttons
//   banner        what the opening banner says
//   ready         false = not in the menu yet
//   setup(state)  returns the plain data of the fight, kept in state.win. It must survive JSON (Undo copies it):
//                   { need, spots: [{ id, tiles: [{ x, z }] }] }  + anything else the mode wants to remember
//   turn(state, ended)  runs each time a team has ended its turn; change state.win, call addScore / winNow, return
//                   events [{ type: 'objective', text, team, tiles? }] (shown and logged by main.js)
//   goals(state, team)  where the computer player wants to stand: [{ tiles, w, gain? }], w = how much (about 4-10),
//                   gain(mates, foes, unit) = how much of w this unit there is worth (mates / foes = already there)
//   maps          optional: arena ids this mode is played on (else any map)
//   chip(state)   the one short line under the turn counter
//   limit(state)  optional: who wins at the turn limit ('player' | 'enemy' | 'draw')
//   wonText, lostText   the result screen
import { livingUnits, cfgOf, isProp, tilesOf, hiddenNow, opposing, isBones } from './rules.js';

export const WIN_MODES = {};
export const readyModes = () => Object.keys(WIN_MODES).filter((id) => WIN_MODES[id].ready);
export const winModeOf = (s) => (s.win && WIN_MODES[s.win.mode]) || null;

export function setupWin(state, mode, opts) {
  const m = WIN_MODES[mode]; if (!m) return;
  state.win = { mode, score: { player: 0, enemy: 0 }, need: 0, spots: [], ...m.setup(state, opts) };
}

// Who counts on a spot: fighters and field commanders. Not the commander's base, not walls, not somebody who is hiding.
export const canHold = (s, u) => u.alive && !cfgOf(u).isSymbol && !isProp(u) && !isBones(u) && !hiddenNow(s, u);
export const standsOn = (u, tiles, at = u) => tilesOf({ type: u.type, x: at.x, z: at.z }).some((q) => tiles.some((t) => t.x === q.x && t.z === q.z));
export const holdersOf = (s, spot, team) => livingUnits(s, team).filter((u) => canHold(s, u) && standsOn(u, spot.tiles));
// 'player' | 'enemy' | 'both' (contested) | null (empty)
export function heldBy(s, spot) {
  const p = holdersOf(s, spot, 'player').length > 0, e = holdersOf(s, spot, 'enemy').length > 0;
  return p && e ? 'both' : p ? 'player' : e ? 'enemy' : null;
}
export function winNow(s, team) { if (!s.winner) { s.winner = team; s.winReason = 'objective'; } }
export function addScore(s, team, n) {
  const w = s.win; w.score[team] = Math.max(0, w.need ? Math.min(w.need, w.score[team] + n) : w.score[team] + n);
  if (w.need && w.score[team] >= w.need) winNow(s, team);
}
export function objectiveTurn(s, ended) { const m = winModeOf(s); return m && !s.winner ? m.turn(s, ended) || [] : []; }

/* ---------------- the computer player ---------------- */
// Pull of the objective on a unit that would stand on (x, z). dist(tiles) = its walking distance to them.
// A spot a friend already keeps pulls much less, so the others go on to the next one or fight around it.
export function goalPull(s, goals, unit, x, z, dist) {
  let best = null;
  for (const g of goals) {
    const mates = livingUnits(s, unit.team).filter((a) => a.id !== unit.id && canHold(s, a) && standsOn(a, g.tiles)).length;
    const foes = livingUnits(s, opposing(unit.team)).filter((f) => canHold(s, f) && standsOn(f, g.tiles)).length;
    const w = g.w * (g.gain ? g.gain(mates, foes, unit) : mates ? (foes ? 0.6 : 0.3) : 1);
    const v = standsOn(unit, g.tiles, { x, z }) ? w : w * 0.5 - dist(g.tiles) * 1.4;
    if (best === null || v > best) best = v;
  }
  return best || 0;
}
// Hitting somebody who stands on a spot is worth more.
export const goalHit = (s, goals, target) => goals.reduce((n, g) => (canHold(s, target) && standsOn(target, g.tiles) ? Math.max(n, g.w * 0.35) : n), 0);
