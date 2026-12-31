// Safe zones (Justin 2026-12-25): the corner around each commander's base. Pure, no DOM / Three.js. Two things happen there:
//   PLACEMENT  before the fight you put your capsules wherever you like in your own zone ("like yugioh capsule monsters")
//   SUBS       during the fight a piece standing in its own zone can be swapped for somebody from the bench. The new one comes in
//              on the same tile with the same share of health the old one had, and can't act until its side's next turn.
// createState switches them on with `subs: {cost, bench: {player: [types], enemy: [types]}}`; without it nothing changes.
// `walk: true` (Justin 2026-12-25) lets the zone move along with the commander once the fight runs; placing always uses the start corner.
// state.subs = {cost, walk, at: {team: turn stamp of the last sub}}, state.bench = {team: [units waiting]}, u.cameIn = turn stamp.
// ALL the numbers are in SAFE.
import {
  CONFIG, ROSTER, RARE, cfgOf, standsOn, fieldLeader, inBounds, isGiantType, isProp, syncStrings, livingUnits, squadCost, stunned, terrainAt, tilesOf, turnStamp, unitAt, useBoard, opposing, symbolOf
} from './rules.js';
import { distanceField } from './ai.js';

export const SAFE = {
  reach: 4,      // steps from the base's start tile (no diagonals): nobody starts closer to the enemy than the old front row did
  small: 3,      // the same on the tiny 6x6 boards of a 3v3, or half the board would be a safe zone
  field: 3,      // the same around a commander who fights on the field: they walk far, so theirs is smaller
  cost: 1,       // AP for a sub (Justin 2026-12-29: the last AP of a turn is still good for a quick sub)
  bench: [1, 1, 1, 2, 2, 2, 3, 3]   // seats on the bench by squad size, 1v1 to 8v8. Both sides see each other's bench.
};
export const benchSize = (squad) => SAFE.bench[Math.min(squad, SAFE.bench.length) - 1];

const within = (h, reach, x, z) => !!h && Math.abs(x - h.x) + Math.abs(z - h.z) <= reach;
const reachOf = (s) => (s.board.length <= 7 ? SAFE.small : SAFE.reach);
// The corner where the fight starts (placement).
export const inStartZone = (s, team, x, z) => within(s.home && s.home[team], reachOf(s), x, z);
// The middle of the zone during the fight. Walking zones: the commander on the field, else the base piece (it can walk too, and it
// is where the zone falls back to when the one on the field is down). Otherwise the tile where the base started.
export function zoneAt(s, team) {
  const h = s.home && s.home[team]; if (!h) return null;
  const w = s.subs && s.subs.walk; if (!(w === true || (w && w[team]))) return { x: h.x, z: h.z, reach: reachOf(s) };
  const f = fieldLeader(s, team), c = f || symbolOf(s, team) || h;
  return { x: c.x, z: c.z, reach: f ? SAFE.field : reachOf(s) };
}
export const inZoneTile = (s, team, x, z) => { const c = zoneAt(s, team); return !!c && within(c, c.reach, x, z); };
export function zoneTiles(s, team, inside = inZoneTile) {
  const out = [], n = s.board.length;
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) if (inside(s, team, x, z) && !['Void', 'Pillar', 'Crate', 'Steam'].includes(terrainAt(s, x, z))) out.push({ x, z });
  return out;
}
export const atHome = (s, u) => tilesOf(u).every((t) => inZoneTile(s, u.team, t.x, t.z));

/* ---------------- placement ---------------- */
const fits = (s, u, x, z) => tilesOf(u, x, z).every((t) => inBounds(t.x, t.z) && inStartZone(s, u.team, t.x, t.z) && terrainAt(s, t.x, t.z) !== 'Lava' && standsOn(u, terrainAt(s, t.x, t.z)));
// Tiles of its zone a piece may start on. A corner it could never walk (or hop) out of is left out.
export function placeTiles(s, u) {
  useBoard(s);
  const all = zoneTiles(s, u.team, inStartZone).filter((t) => fits(s, u, t.x, t.z)), foe = symbolOf(s, opposing(u.team));
  const way = foe ? distanceField(s, u.type, { x: foe.x, z: foe.z }) : null, out = way ? all.filter((t) => tilesOf(u, t.x, t.z).every((q) => way.has(q.x + ',' + q.z))) : all;
  return out.length ? out : all;
}
export const canPlace = (u) => !!u && u.alive && !isProp(u) && !cfgOf(u).isSymbol;
// Puts a piece on a tile of its zone; whoever stands there changes places with it. False = that doesn't work.
export function place(s, u, x, z) {
  if (!canPlace(u) || !placeTiles(s, u).some((t) => t.x === x && t.z === z)) return false;
  const there = [...new Set(tilesOf(u, x, z).map((t) => unitAt(s, t.x, t.z, u)).filter(Boolean))];
  if (!there.length) { u.x = x; u.z = z; return true; }
  const o = there[0];
  if (there.length > 1 || o.team !== u.team || !canPlace(o) || isGiantType(o.type) || isGiantType(u.type) || !placeTiles(s, o).some((t) => t.x === u.x && t.z === u.z)) return false;
  [u.x, u.z, o.x, o.z] = [x, z, u.x, u.z];
  return true;
}
// How the computer lines up: tough close-range people in front, shooters and helpers behind them, never twice the same.
export function autoPlace(s, team, rng = Math.random) {
  const h = s.home[team], list = livingUnits(s, team).filter(canPlace);
  const front = (u) => { const c = cfgOf(u); return u.cmd || c.support ? 1.5 : c.range > 1 ? 2.2 : 2.6 + Math.min(1.4, (c.hp * (1 + c.def / 40)) / 130); };
  const from = new Map(list.map((u) => [u, { x: u.x, z: u.z }]));
  for (const u of list) { u.x = -9; u.z = -9; }
  for (const u of list.sort((a, b) => isGiantType(b.type) - isGiantType(a.type) || front(b) - front(a))) {
    let best = null;
    for (const t of placeTiles(s, u)) {
      if (tilesOf(u, t.x, t.z).some((q) => unitAt(s, q.x, q.z, u))) continue;
      const d = Math.abs(t.x - h.x) + Math.abs(t.z - h.z), side = Math.abs(Math.abs(t.x - h.x) - Math.abs(t.z - h.z));
      const inward = (t.x - h.x) * (team === 'player' ? 1 : -1) >= 0 && (t.z - h.z) * (team === 'player' ? -1 : 1) >= 0 ? 0 : 3;   // not behind the base
      const v = Math.abs(d - front(u)) + side * 0.12 + inward + rng() * 0.9;
      if (!best || v < best.v) best = { v, t };
    }
    if (!best) { for (const [w, p] of from) Object.assign(w, p); return false; }   // no room: everybody back to the usual spots
    u.x = best.t.x; u.z = best.t.z;
  }
  return true;
}

/* ---------------- subs ---------------- */
// Who may sit on the bench of `team`: one-slot characters who aren't playing already.
export const benchable = (type, taken = []) => ROSTER.includes(type) && squadCost(type) === 1 && !taken.includes(type);
export function randomBench(team, n, rng = Math.random) {
  const bag = ROSTER.filter((t) => benchable(t, team) && !RARE.includes(t) && !CONFIG.monsters[t].roster), out = [];
  while (out.length < n && bag.length) out.push(bag.splice(Math.floor(rng() * bag.length), 1)[0]);
  return out;
}
export const benchOf = (s, team) => (s.bench && s.bench[team]) || [];
// Why this piece can't be swapped out right now, or null.
export function subBlocked(s, u) {
  if (!s.subs || !u || !u.alive || isProp(u) || cfgOf(u).auto) return 'off';
  if (cfgOf(u).isSymbol || u.cmd) return 'leader';
  if (squadCost(u.type) > 1) return 'big';
  if (s.winner || s.turn !== u.team) return 'turn';
  if (!benchOf(s, u.team).length) return 'bench';
  if (!atHome(s, u)) return 'zone';
  if (s.subs.at[u.team] === turnStamp(s)) return 'used';
  if (u.frozen || stunned(s, u)) return 'held';
  if (s.ap < s.subs.cost) return 'ap';
  return null;
}
const standsThere = (s, type, t) => standsOn({ type }, terrainAt(s, t.x, t.z));
// Who could take this piece's place (the bench, minus anybody who can't stand on that tile).
export const subOptions = (s, u) => (subBlocked(s, u) ? [] : benchOf(s, u.team).filter((b) => standsThere(s, b.type, u)));
export const subHp = (out, inn) => Math.max(1, Math.min(inn.maxHp, Math.floor(inn.maxHp * out.hp / out.maxHp + 1e-6)));
// What stays with a character on the bench; everything else (effects, stealth, counters of the turn) is gone.
const KEEP = ['id', 'type', 'team', 'maxHp', 'mod', 'lead', 'leadEl', 'leadPct', 'alias', 'daggerUsed', 'fury'];
export function performSub(s, u, inId) {
  useBoard(s);
  const b = subOptions(s, u).find((q) => q.id === inId || q.type === inId); if (!b) return null;
  const list = s.bench[u.team], hp = subHp(u, b), out = { hp: u.hp, alive: true };
  for (const k of KEEP) if (u[k] !== undefined) out[k] = u[k];
  s.ap -= s.subs.cost; s.subs.at[u.team] = turnStamp(s);
  const inn = { ...b, x: u.x, z: u.z, hp, alive: true, cameIn: turnStamp(s) };
  s.units[s.units.indexOf(u)] = inn;
  list[list.indexOf(b)] = out;
  syncStrings(s);   // a string that held whoever left falls
  if (s.zones) s.zones = s.zones.filter((zn) => zn.by !== u.id);   // a grove or whirlpool ends with whoever made it
  return { type: 'sub', team: u.team, outId: u.id, outType: u.type, unitId: inn.id, x: inn.x, z: inn.z, hp, cost: s.subs.cost };
}
