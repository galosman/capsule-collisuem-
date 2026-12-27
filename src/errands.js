// Errands (v2.179): small jobs in a walkable city, outside of any mission. Pure, no DOM.
// A city offers them as data: `errands: [...]` on the zone (outskirtsZone.js is the first). Nothing else is needed: explore.js
// puts a "!" over whoever has a job, shows the objective line and the gold beacons, plays the scenes and pays the gold.
//
// { id, name, giver: npc id, ask: scene (you take the job), gold, thanks: scene (the last step), needs?: pack id beaten first,
//   steps: [ { k: 'talk', npc, scene, goal }
//          | { k: 'find', goal, act, spots: [{ id, x, z, sub, say }] } ] }        look at / fix every spot, in any order
// The last step is always a talk with `scene: thanks`. Scenes live in the city's own scene list.
// Progress = flags in the explore save (`er:<id>:...`), so a job can be left and picked up again.
const f = (e, x) => 'er:' + e.id + ':' + x;
const stepDone = (e, s, i, seen) => (s.k === 'talk' ? seen(f(e, i)) : s.spots.every((q) => seen(f(e, q.id))));
export const taken = (e, seen) => seen(f(e, 'on'));
export const finished = (e, seen) => seen(f(e, 'done'));
export const stepOf = (e, seen) => (!taken(e, seen) || finished(e, seen) ? null : e.steps.find((s, i) => !stepDone(e, s, i, seen)) || null);
export const running = (zone, seen) => (zone.errands || []).filter((e) => stepOf(e, seen));
export const offers = (zone, seen, cleared = () => true) => (zone.errands || []).filter((e) => !taken(e, seen) && (!e.needs || cleared(e.needs)));

// The things to use right now, as zone spots (hubZones.js nearestInteractable).
export const errandSpots = (zone, seen) => running(zone, seen).flatMap((e) => { const s = stepOf(e, seen); return s.k === 'find' ? s.spots.filter((q) => !seen(f(e, q.id))).map((q) => ({ id: q.id, x: q.x, z: q.z, r: 1.8, act: s.act, sub: q.sub, errand: e.id })) : []; });

// The objective line and what it points at. Several jobs at once: the first one gets the line, all of them get beacons.
export function errandGoal(zone, seen) {
  const list = running(zone, seen); if (!list.length) return null;
  const at = [];
  for (const e of list) { const s = stepOf(e, seen); if (s.k === 'talk') { const n = zone.npcs.find((q) => q.id === s.npc); if (n) at.push({ x: n.x + 0.5, z: n.z + 0.5 }); } else for (const q of s.spots) if (!seen(f(e, q.id))) at.push({ x: q.x, z: q.z }); }
  const e = list[0], s = stepOf(e, seen), left = s.k === 'find' && s.spots.length > 1 ? ' ' + s.spots.filter((q) => seen(f(e, q.id))).length + '/' + s.spots.length : '';
  return { name: e.name, text: s.goal + left, at };
}
// What a talk with this person means now: { scene, flags to set, gold (the job is done) } or null = just a chat.
export function errandTalk(zone, npc, seen, cleared = () => true) {
  for (const e of running(zone, seen)) { const s = stepOf(e, seen); if (s.k !== 'talk' || s.npc !== npc) continue; const i = e.steps.indexOf(s), last = i === e.steps.length - 1; return { errand: e, scene: s.scene, flags: last ? [f(e, i), f(e, 'done')] : [f(e, i)], gold: last ? e.gold : 0 }; }
  const e = offers(zone, seen, cleared).find((q) => q.giver === npc); return e ? { errand: e, scene: e.ask, flags: [f(e, 'on')], gold: 0 } : null;
}
export function errandUse(zone, spot, seen) {
  for (const e of running(zone, seen)) { const s = stepOf(e, seen), q = s.k === 'find' && s.spots.find((t) => t.id === spot && !seen(f(e, t.id))); if (q) return { errand: e, flags: [f(e, q.id)], say: q.say }; }
  return null;
}
