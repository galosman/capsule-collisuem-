// Practice mode (v2.69, Justin: "a free roam, no turns, control the settings of everything"): pure board editing,
// no DOM. main.js owns the flow ("practice mode" section), practiceUI.js the fold-away panel.
//
// state.practice = { noKo, hold } marks a practice board. rules.js reads it to skip the turn limit and wipeouts and,
// with noKo, to stop any hit at 1 HP. Nothing here is ever saved to the profile.
import {
  CONFIG, createState, unitAt, unitById, tilesOf, isProp, inBounds, terrainAt, enterCost, squadSlots, isGiantType, symbolOf, mUltUnits, livingUnits, useBoard,
  apMaxOf, ORIGINAL_TEAM, fillRage, ultDef
} from './rules.js';
import { personOf } from './heroes.js';
import { MONSTER_ULTS } from './monsterUlts.js';
import { COMMANDERS } from './commanders.js';
import { STORY_BATTLES } from './storyBattles.js';
import { arenaOf } from './arenas.js';

export const PRACTICE_DEFAULTS = { free: true, foe: false, noKo: true, ult: true, level: 'normal', map: null };
export const MAX_PIECES = 12;      // per side: keeps phones smooth
export const FREE_AP = 99;         // shown as ∞
const STORY = 'story:';

export const storyMaps = () => Object.keys(STORY_BATTLES).map((id) => STORY + id);
export const mapName = (map) => (map.startsWith(STORY) ? STORY_BATTLES[map.slice(STORY.length)].arenaName : map === 'random' ? 'Random' : arenaOf(map).name);

// The pieces the panel may edit: no commanders (they always stand), no walls.
export const isPiece = (u) => !isProp(u) && !CONFIG.monsters[u.type].isSymbol && !u.cmd;
export const pieces = (s, team, fallen = true) => s.units.filter((u) => u.team === team && isPiece(u) && (fallen || u.alive));

// May `u` stand with its anchor on (x, z)? Same terrain rules as walking there.
export function canStand(s, u, x, z) {
  useBoard(s);
  return tilesOf(u, x, z).every((t) => inBounds(t.x, t.z) && !unitAt(s, t.x, t.z, u) && Number.isFinite(enterCost(u, terrainAt(s, t.x, t.z))));
}
export function standTiles(s, u) {
  const out = [], n = s.board.length;
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) if (canStand(s, u, x, z)) out.push({ x, z });
  return out;
}
// The nearest tile to (x, z) where `u` can stand; lava only if nothing else is left.
export function freeSpot(s, u, x, z) {
  let best = null, bd = Infinity;
  for (const t of standTiles(s, u)) {
    const d = Math.hypot(t.x - x, t.z - z) + (tilesOf(u, t.x, t.z).some((q) => terrainAt(s, q.x, q.z) === 'Lava') ? 100 : 0);
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}

export function makePiece(s, type, team) {
  const ids = new Set(s.units.map((u) => u.id));
  let id = team + '-' + type;
  for (let i = 2; ids.has(id); i++) id = team + '-' + type + '-' + i;
  const hp = CONFIG.monsters[type].hp, u = { id, type, team, x: -9, z: -9, hp, maxHp: hp, alive: true };
  if (s.cmd && s.cmd[team]) u.lead = s.cmd[team];
  return u;
}
// Add a piece at (or, with near, as close as possible to) a tile. Returns the unit, or null if there is no room.
export function addPiece(s, type, team, x, z, near = false) {
  if (!CONFIG.monsters[type] || pieces(s, team, false).length >= MAX_PIECES || (personOf(type) && s.cmd && s.cmd[team] === personOf(type))) return null;   // whoever leads can't stand on the board twice
  const u = makePiece(s, type, team), t = near ? freeSpot(s, u, x, z) : canStand(s, u, x, z) ? { x, z } : null;
  if (!t) return null;
  u.x = t.x; u.z = t.z; s.units.push(u); return u;
}
export function removePiece(s, id) {
  const u = unitById(s, id); if (!u || !(isPiece(u) || isProp(u))) return [];
  const gone = s.units.filter((v) => v === u || (isProp(v) && v.owner === id)).map((v) => v.id);   // its walls go with it
  s.units = s.units.filter((v) => !gone.includes(v.id));
  return gone;
}
// Pick a piece up and put it down anywhere. A commander's post moves with them.
export function movePiece(s, id, x, z) {
  const u = unitById(s, id); if (!u || !u.alive || !canStand(s, u, x, z)) return false;
  u.x = x; u.z = z;
  if (u.home) { u.home = { x, z }; for (const v of s.units) if (v.team === u.team) delete v.leadAway; }
  return true;
}
export function setHp(s, id, hp) {
  const u = unitById(s, id); if (!u || !u.alive) return;
  u.hp = Math.max(1, Math.min(u.maxHp, Math.round(hp)));
  if (s.practice) { s.practice.hold = s.practice.hold || {}; if (u.hp >= u.maxHp) delete s.practice.hold[id]; else s.practice.hold[id] = u.hp; }
}
// Full HP, no ailments, back on the nearest free tile if it had fallen. Returns true if it stood up again.
export function restore(s, u) {
  const back = !u.alive;
  if (back) { u.alive = true; if (unitAt(s, u.x, u.z, u) || !canStand(s, u, u.x, u.z)) { const t = freeSpot(s, u, u.x, u.z); if (!t) { u.alive = false; return false; } u.x = t.x; u.z = t.z; } }
  u.hp = u.maxHp;
  for (const k of ['status', 'burn', 'frozen', 'downed', 'free', 'elx', 'wings', 'hype', 'stealth', 'quiet', 'loud', 'abilityUsed', 'abilityUsed2', 'bitAt', 'movedAt', 'attackedAt', 'acted', 'fury', 'zerk', 'encore', 'drug', 'chain', 'cut', 'fell', 'contract', 'slipAt']) delete u[k];
  if (s.practice && s.practice.hold) delete s.practice.hold[u.id];
  return back;
}
export function restoreAll(s) {
  for (const u of s.units) if (!isProp(u)) restore(s, u);
}

// Points the team's slowest ULT needs (every ULT charges by itself, rules.js).
const ultTop = (s, team) => Math.max(0, !s.cmd[team] ? 0 : ultDef(s, team).cooldown ? 0 : ultDef(s, team).charge || 100, ...mUltUnits(s, team).map((u) => MONSTER_ULTS[u.type].charge));
// How far the team's ULTs are charged, 0..1 (1 = all of them ready).
export function ultFill(s, team) {
  const g = s.ult && s.ult[team], id = s.cmd && s.cmd[team], top = ultTop(s, team); if (!g || !id) return 0;
  return top ? Math.min(1, g.meter / top) : 1 - (g.cd || 0) / ultDef(s, team).cooldown;
}
export function setUltFill(s, team, f) {
  const g = s.ult && s.ult[team]; if (!g) return;
  f = Math.max(0, Math.min(1, f)); g.used = 0; g.spent = {}; g.from = {}; delete g.at;
  const id = s.cmd && s.cmd[team]; if (!id) return;
  const cd = ultDef(s, team).cooldown;
  if (cd) g.cd = Math.round(cd * (1 - f));
  g.meter = Math.round(ultTop(s, team) * f);
}
export function setAp(s, team, n) {
  n = Math.max(1, Math.min(20, Math.round(n)));
  const bonus = apMaxOf(s, team) - ((s.apBy && s.apBy[team]) || CONFIG.startingAP);
  s.apBy = { ...s.apBy, [team]: n };
  if (s.turn === team) s.ap = n + bonus;
}

// Runs on every UI refresh of a practice board: keeps the endless things endless. Returns ids whose HP was put back.
export function fillPractice(s, o) {
  s.practice = s.practice || {}; s.practice.noKo = !!o.noKo;
  const healed = [];
  if (o.noKo) for (const u of livingUnits(s)) {
    if (isProp(u)) continue;
    const to = Math.min(u.maxHp, (s.practice.hold && s.practice.hold[u.id]) || u.maxHp);
    if (u.hp < to) { u.hp = to; healed.push(u.id); }
  }
  if (o.free && s.turn === 'player') {
    s.ap = FREE_AP; if (s.domes && s.domes.player) s.domes.player.cd = 0;
    for (const u of s.units) if (u.team === 'player') { delete u.abilityUsed; delete u.abilityUsed2; delete u.bitAt; delete u.slipAt; delete u.movedAt; delete u.attackedAt; delete u.acted; }
  } else if (s.turn === 'player' && s.ap > apMaxOf(s, 'player') + 5) s.ap = apMaxOf(s, 'player');   // free roam was switched off
  if (o.ult) { setUltFill(s, 'player', 1); fillRage(s, 'player'); }
  return healed;
}
// A leader fell: practice never ends, so they stand up again.
export function undoWin(s) {
  s.winner = null; s.winReason = null;
  const back = [];
  for (const t of ['player', 'enemy']) { const c = symbolOf(s, t); if (c && !c.alive && restore(s, c)) back.push(c.id); }
  return back;
}

// Build a practice board. cmds / lists: { player, enemy }. at: optional [{ type, team, x, z, hp }] keeps pieces where they stood.
export function practiceState({ map = 'classic', cmds, lists, field = null, ap = null, seed = 1, at = null, posts = null }) {
  const st = map.startsWith(STORY) ? STORY_BATTLES[map.slice(STORY.length)] : null;
  const s = createState({ ...(st ? { mapRows: st.rows } : { map }), seed, teams: { player: ORIGINAL_TEAM, enemy: ORIGINAL_TEAM }, commanders: { player: cmds.player, enemy: COMMANDERS[cmds.enemy] ? cmds.enemy : 'cleo' }, field, apBy: ap });
  if (st) s.theme = st.crimson ? st.theme + 'Red' : st.theme;
  s.practice = {};
  const n = s.board.length, stay = s.units.filter((u) => !isPiece(u));   // the leaders (and a commander on the field)
  s.units = [];
  for (const u of stay) {
    const p = (posts && u.home && posts[u.team]) || u, t = freeSpot(s, u, p.x, p.z) || u;
    u.x = t.x; u.z = t.z; if (u.home) u.home = { x: t.x, z: t.z }; s.units.push(u);
  }
  if (at) { for (const p of at) { const u = addPiece(s, p.type, p.team, p.x, p.z, true); if (u && p.hp < u.maxHp) u.hp = p.hp; } return s; }
  for (const team of ['player', 'enemy']) {
    const types = [...lists[team]].sort((a, b) => isGiantType(b) - isGiantType(a)), slots = squadSlots(n, s.board, MAX_PIECES);
    types.forEach((t, i) => { const [x, z] = slots[i] || slots[slots.length - 1]; addPiece(s, t, team, team === 'player' ? x : n - 1 - x, team === 'player' ? z : n - 1 - z, true); });
  }
  return s;
}
