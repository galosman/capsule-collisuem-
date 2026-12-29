// Capsule Coliseum: what an action will really do (v2.156, casual batch 1). Pure. The action is played on a copy of the state by the
// real rules, so shields, interceptions, counters, splash and heals are all in it and a new skill needs nothing here.
// Dice: no crit. `sure` = still a knock-out when the shot is missed or the hit is parried.
import { cloneState, unitById, performAttack, performAbility, parryChance, cfgOf } from './rules.js';

const plain = () => 0.999;
function changes(before, after) {
  const list = [];
  for (const u of before.units) {
    if (!u.alive) continue; const w = unitById(after, u.id); if (!w) continue;
    const hp = w.alive ? Math.max(0, w.hp) : 0; if (hp !== u.hp) list.push({ id: u.id, from: u.hp, to: hp, max: u.maxHp, ko: !w.alive || hp <= 0, sure: true });
  }
  return { ap: after.ap, list };
}
function strike(state, a, d, timing) {
  const s = cloneState(state); if (!performAttack(s, unitById(s, a.id), unitById(s, d.id), plain, timing)) return null;
  return changes(state, s);
}
// aim: 'green' when the shot is always a good one (⚙ Timing: Auto)
export function forecastAttack(state, a, d, aimed = null) {
  const f = strike(state, a, d, aimed ? { aim: aimed } : {}); if (!f) return null;
  const hit = f.list.find((c) => c.id === d.id), aim = cfgOf(a).aim, miss = !aimed && aim && aim.miss < 1, parry = parryChance(state, a, d) > 0;
  if (hit && hit.ko && (miss || parry)) { const w = strike(state, a, d, { ...(miss ? { aim: 'miss' } : aimed ? { aim: aimed } : {}), ...(parry ? { parry: 'perfect' } : {}) }), c = w && w.list.find((q) => q.id === d.id); hit.sure = !!(c && c.ko); }
  return f;
}
export function forecastAbility(state, u, x, z, how = null) {
  const s = cloneState(state), evs = performAbility(s, unitById(s, u.id), x, z, how); if (!evs) return null;
  // who gets pushed where (`fell` = over the edge), who crashes into something instead
  const all = [evs].flat(), pushes = all.flatMap((e) => e.pushes || []), crashed = all.flatMap((e) => e.hits || []).filter((h) => h.crashed && !h.fell).map((h) => h.unitId);
  return { ...changes(state, s), pushes, crashed };
}
