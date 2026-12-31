// The computer against a camp (v2.258, Justin 2026-12-31: "work on the cpu adjusting and adapting to the camping problem especially with a
// ranged team with a healer/defender next to them or double range like rio and dragon"). Pure, no DOM.
// A camp = a side whose people end their turns around their own base, two turns in a row (campWatch.js). From then on
// the computer only plays turns made for it (foresight.js calls `counter`), for as long as the camp stands:
//   hit and fade   everybody steps up, hits, and walks back out of their reach, the way a camper plays
//   stay out       nobody walks into their shots; they have to come out or lose the time
// Fights where nobody camps are played exactly as before. Only Quick Quotas in Skirmish and Ranked (createState breakCamps, set in main.js).
// Not the Daily Fight (picked by hand, the same for everybody), nothing in Story mode, not the circle mode (a camp loses there by itself, 0 of 40).
// Not duels: tried in 3v3 and 5v5, there it only ends in two camps staring at each other (66% draws in 5v5, 3v3 camps won more often, 83 against 65%).
import { cloneState, livingUnits, cfgOf, isProp, chebyshev, unitById, opposing, movableTiles, attackTargets, performMove, performAttack } from './rules.js';
import { people, CAMP } from './campWatch.js';
import { planAction } from './ai.js';

const mid = () => 0.5;
// Plays one whole turn on `s` (a copy) in the k-th way; act + standing come from foresight.js. push(action) before each one. Yields between steps.
export function* counter(s, team, k, rng, { act, standing, push, style }) {
  const how = CAMP.ways[k % CAMP.ways.length];
  const go = (a) => { push(a); return act(s, a, mid); };
  const foes = () => livingUnits(s, opposing(team)).filter((f) => !isProp(f));
  for (let g = 0; g < 4 && !s.winner; g++) { const a = planAction(s, team, 'normal', mid, style); yield; if (!['ult', 'mult', 'turn', 'snap', 'sub'].includes(a.type) || !go(a)) break; }
  const order = people(s, team).map((u) => [rng(), u.id]).sort((a, b) => a[0] - b[0]);
  for (const [, id] of order) {
    let u = unitById(s, id); if (!u.alive || s.winner) continue;
    if (rng() < 0.5 && cfgOf(u).ability) { const a = planAction(s, team, 'normal', mid, style); yield; if (a.type === 'ability' && a.unitId === id) { if (!go(a)) return; if (!u.alive || s.winner) continue; } }
    const best = () => attackTargets(s, u).map((f) => {
      const c = cloneState(s), hp = f.hp; if (!performAttack(c, unitById(c, id), unitById(c, f.id), mid)) return null;
      return { f, v: standing(c, team) + (hp - unitById(c, f.id).hp) * 0.1 + rng() * 3 };
    }).filter(Boolean).sort((a, b) => b.v - a.v)[0];
    const far = (p) => Math.min(...foes().map((f) => chebyshev(f, p)));
    let t = best(); yield;
    if (!t && how !== 'out') {
      const near = movableTiles(s, u).filter((m) => { const c = cloneState(s), v = unitById(c, id); return performMove(c, v, m.x, m.z) && attackTargets(c, v).length > 0 && c.ap >= 2; }); yield;
      if (near.length) {
        const w = near.map((m) => [far(m) + (rng() - 0.5) * 2, m]).sort((a, b) => b[0] - a[0]);
        if (!go({ type: 'move', unitId: id, x: w[0][1].x, z: w[0][1].z })) return; if (u.alive) t = best(); yield;
      }
    }
    for (let h = rng() < 0.45 ? 2 : 1; t && h && !s.winner; h--) {
      if (!go({ type: 'attack', attackerId: id, defenderId: t.f.id })) return;
      if (!u.alive) break; t = h > 1 ? best() : null; yield;
    }
    if (s.winner || !u.alive || (how === 'fade' && rng() < 0.3)) continue;
    const back = movableTiles(s, u); if (!back.length) continue;
    const w = back.map((m) => [far(m) + (rng() - 0.5) * 3, m]).sort((a, b) => b[0] - a[0]);
    if (w[0][0] > far(u)) { if (!go({ type: 'move', unitId: id, x: w[0][1].x, z: w[0][1].z })) return; } yield;
  }
}
