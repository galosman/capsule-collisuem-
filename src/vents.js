// Steam vents (v2.256, Justin 2026-12-31: "the map itself shifts ... steam vents blocking lanes ... shatters defensive bunkers and
// forces both players off their memorized opening lines"). Pure, no DOM. ALL numbers are in VENTS, rules.js does the pushing.
//   an arena (arenas.js) gets `vents: [[ [x, z], ... ], ...]` = groups of tiles that take turns, each group the same when the board is
//   turned by 180 degrees, all of them on Plains and never on a start tile (tested).
// The rhythm never changes: from round `first` on one group glows for a whole round (both sides get a turn to leave), then it is a wall
// of steam for a whole round: nobody walks in, nobody shoots through. Then it clears and the next group glows. Whoever is still
// standing there is pushed to the nearest free tile, toward their own base if there is a choice, and burnt a little (nobody falls to it,
// commanders are only pushed). state.vents = { sets, n, next: tiles or null, up: tiles or null }.
export const VENTS = {
  first: 2,     // round in which the first group glows
  dmg: 10
};
export const ventState = (sets) => ({ sets: sets.map((l) => l.map(([x, z]) => ({ x, z }))), n: 0, next: null, up: null });
export const ventAt = (s, x, z) => !!(s.vents && s.vents.next && s.vents.next.some((t) => t.x === x && t.z === z));   // steam comes up here next round
// One short line for the chip at the top.
export const ventChip = (s) => (s.vents.next ? 'STEAM NEXT TURN' : s.vents.up ? 'STEAM: NO WAY THROUGH' : 'STEAM VENTS');
