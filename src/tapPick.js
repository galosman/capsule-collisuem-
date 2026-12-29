// Capsule Coliseum — what a tap means (v2.209, Justin: big fingers, tall pieces in front of the tile you want, 2-slot
// characters that are hard to hit). Pure: no DOM, no Three.js. All positions are screen pixels.
//
// tile  = the ground tile under the finger, as if no piece stood there: {x, z, use, d} or null.
//         use = something can be done with it right now (blue, gold) and nobody stands on it; d = finger to its middle.
// units = the pieces under the finger: {id, d, want}. d = finger to the nearest part of their body (a 2-slot character has
//         one on each tile), self = the picked piece, want = tapping them does something right now (an enemy you can hit, a gold target).
// spots = what a near miss may snap to: {tile: {x, z}} | {id}, with px / py in pixels and r = half the size of their tile.
//
// 1. Nobody in the way: the tile under the finger.
// 2. A piece covers a tile you can use: whichever the finger is closer to. A piece you can hit or target counts in full,
//    any other one only when the tap is clearly on it, and the picked piece itself never blocks (`self`).
// 3. Nothing useful under the finger: the closest useful spot, if the thumb only just missed it.
export const TAP = { near: 24, edge: 8 };   // px a thumb may be off: at least this far from the middle, or this far over the edge
export const CLEAR = 1.5;                  // how much closer to a bystander's body than to the tile a tap has to be

export function chooseTap({ tile = null, units = [], spots = [], x = 0, y = 0 }) {
  const best = (l) => l.reduce((a, b) => (a && a.d <= b.d ? a : b), null);
  const goal = best(units.filter((u) => u.want)), any = best(units);
  if (tile && tile.use) {
    const rival = best(units.filter((u) => !u.self).map((u) => ({ id: u.id, d: u.want ? u.d : u.d * CLEAR })));
    return rival && rival.d < tile.d ? { unitId: rival.id } : { x: tile.x, z: tile.z };
  }
  if (goal || any) return { unitId: (goal || any).id };
  let hit = null, bd = Infinity;
  for (const s of spots) { const d = Math.hypot(s.px - x, s.py - y); if (d < bd && d <= Math.max(TAP.near, (s.r || 0) + TAP.edge)) { bd = d; hit = s; } }
  if (hit) return hit.id ? { unitId: hit.id } : { ...hit.tile };
  return tile ? { x: tile.x, z: tile.z } : null;
}

// Where a piece that covers several tiles goes when you tap a blue tile. `foot` = its tiles counted from its own corner,
// `can(x, z)` = the corner may stand there. It lands on the tapped tile with whichever half fits; a tap on either tile of
// the place already picked means "yes, there".
export function landing(foot, x, z, can, picked = null) {
  if (picked && foot.some((t) => picked.x + t.x === x && picked.z + t.z === z)) return { x: picked.x, z: picked.z };
  for (const t of foot) if (can(x - t.x, z - t.z)) return { x: x - t.x, z: z - t.z };
  return null;
}
