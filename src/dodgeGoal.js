// "Dodge first, then one good move" story goal (v2.139, Justin's fight between Sera and her dad). Pure rules, no DOM.
//   goal: { kind: 'dodge', who: 'seraDad', swings: 2, cap: 5, noKo: true, tell: { first: 1, every: 1, attacks: [...] } }
// He swings every round and shows it a turn ahead (bossTells.js). She can't hit him and her ability is shut until she got
// out of the way `swings` times, or until round `cap` at the latest. Then he stops swinging, the ability opens, and using it
// ends the fight (main.js playerAbility, knockPlay.js). Nobody can fall (`noKo`, rules.js).
export const isDodge = (s) => !!(s && s.goal && s.goal.kind === 'dodge');
export const dodgeReady = (s) => (s.goal.dodged || 0) >= s.goal.swings || s.turnNumber >= s.goal.cap;
const alive = (s, f) => s.units.find((u) => u.alive && f(u)) || null;
export const dodgeFoe = (s) => alive(s, (u) => u.team === 'enemy' && u.type === s.goal.who);
export const dodger = (s) => alive(s, (u) => u.team === 'player');
const far = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
const near = (a, b) => far(a, b) * 10 + Math.abs(a.x - b.x) + Math.abs(a.z - b.z);

// His own turn: he only stumbles closer. `tiles` = what he can reach.
export function stumble(s, tiles) {
  const u = dodgeFoe(s), her = dodger(s); if (!u || !her || far(u, her) <= 1) return null;
  const t = tiles.filter((q) => near(q, her) < near(u, her)).sort((a, b) => near(a, her) - near(b, her))[0];
  return t ? { type: 'move', unitId: u.id, x: t.x, z: t.z } : null;
}
// Auto play (dev): out of the purple, then the ability.
export function dodgeAuto(s, tiles) {
  const u = dodger(s), foe = dodgeFoe(s), hot = (q) => !!s.tell && s.tell.tiles.some((t) => t.x === q.x && t.z === q.z); if (!u || !foe) return { type: 'end' };
  if (dodgeReady(s)) {
    if (far(u, foe) <= 4) return { type: 'ability', unitId: u.id, x: foe.x, z: foe.z };
    const t = tiles.slice().sort((a, b) => near(a, foe) - near(b, foe))[0]; return t ? { type: 'move', unitId: u.id, x: t.x, z: t.z } : { type: 'end' };
  }
  const t = hot(u) && tiles.filter((q) => !hot(q)).sort((a, b) => near(a, u) - near(b, u))[0];
  return t ? { type: 'move', unitId: u.id, x: t.x, z: t.z } : { type: 'end' };
}
