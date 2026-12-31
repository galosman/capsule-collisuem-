// Capsule Coliseum: walk up and hit in one go (v2.255, Justin's "two-tap Move & Strike"). Pure.
// strikeReach = who could be hit after a walk, and from where. bestSpot = the tile the first tap suggests: the real rules play the
// walk and the blow on copies, so shields, Pile-On, counters, lines of fire and new skills need nothing here. Knobs: SPOT.
import { cloneState, unitById, performMove, canAttack, movableTiles, tilesOf, chebyshev, cfgOf, livingUnits, isProp, terrainAt, hoversAt, fogged } from './rules.js';
import { rainOn } from './arrowReign.js';
import { forecastAttack } from './forecast.js';

export const SPOT = { ko: 1000, ap: 3, crowd: 2, far: 1.5, lava: 25, water: 12, purple: 40, vent: 12, rain: 30, post: 30, circle: 5, tries: 14 };

// Map enemy id -> [{x, z, cost}]. Hidden enemies are never in it: a walk that would reveal somebody must not give them away.
export function strikeReach(state, s) {
  const out = new Map(); if (!s || !s.alive) return out;
  const tiles = movableTiles(state, s); if (!tiles.length) return out;
  const c = cloneState(state), u = unitById(c, s.id), free = s.free && s.free.move, ap = state.ap, foes = state.units.filter((f) => f.alive && f.team !== s.team && !fogged(state, f)).map((f) => unitById(c, f.id));
  for (const m of tiles) {
    u.x = m.x; u.z = m.z; c.ap = free ? ap : ap - m.cost;
    for (const f of foes) if (canAttack(c, u, f)) { if (!out.has(f.id)) out.set(f.id, []); out.get(f.id).push(m); }
  }
  return out;
}
// The board after the walk: {state, s, t, ev}, or null if the blow isn't possible from there after all.
export function afterWalk(state, s, foeId, x, z) {
  const c = cloneState(state), u = unitById(c, s.id), ev = performMove(c, u, x, z), t = unitById(c, foeId);
  return ev && u.alive && t && canAttack(c, u, t) ? { state: c, s: u, t, ev } : null;
}
export function bestSpot(state, s, foeId, spots) {
  const foe = unitById(state, foeId), ranged = cfgOf(s).range > 1, purple = state.tell && state.tell.by && (unitById(state, state.tell.by) || {}).team !== s.team ? state.tell.tiles : [];
  const on = (list, m) => tilesOf(s, m.x, m.z).some((q) => list.some((t) => t.x === q.x && t.z === q.z)), ring = state.win && state.win.spots ? state.win.spots.flatMap((p) => p.tiles || []) : [];
  const others = livingUnits(state, foe.team).filter((f) => f.id !== foeId && !isProp(f) && !fogged(state, f));
  const place = (m) => {
    const at = { type: s.type, x: m.x, z: m.z }, ground = terrainAt(state, m.x, m.z);
    return -SPOT.ap * m.cost - SPOT.crowd * others.filter((f) => chebyshev(f, at) <= 1).length + (ranged ? SPOT.far * chebyshev(foe, at) : 0)
      - (ground === 'Lava' && !cfgOf(s).lavaImmune ? SPOT.lava : 0) - (hoversAt(s, ground) ? SPOT.water : 0) - (on(purple, m) ? SPOT.purple : 0) - (state.vents && state.vents.next && on(state.vents.next, m) ? SPOT.vent : 0) - (rainOn(state, s.team, tilesOf(s, m.x, m.z)) ? SPOT.rain : 0) - (s.home && s.x === s.home.x && s.z === s.home.z ? SPOT.post : 0) + (ring.length && on(ring, m) ? SPOT.circle : 0);
  };
  let best = null, plan = null;
  for (const [m, base] of spots.map((q) => [q, place(q)]).sort((a, b) => b[1] - a[1]).slice(0, SPOT.tries)) {
    const w = afterWalk(state, s, foeId, m.x, m.z); if (!w) continue;
    const f = forecastAttack(w.state, w.s, w.t); if (!f) continue;
    let v = base; for (const c of f.list) { const u = unitById(state, c.id); v += u.team === s.team ? c.to - c.from : c.id === foeId ? (c.from - c.to) + (c.ko ? SPOT.ko : 0) : (c.from - c.to) / 2; }
    if (w.ev.react) v -= s.hp - w.s.hp;
    if (best == null || v > best) { best = v; plan = m; }
  }
  return plan;
}
