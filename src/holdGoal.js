// "Hold the formation" story goal (Level 5: Kael against the orphan squad). Pure rules, no DOM.
//   goal: { kind: 'hold', who: 'kaelArbiter', guard: 'fieldOrphan', save: 'jude', turns: 6, noKo: true }
// `who` can't be beaten and doesn't use the AI: once per enemy turn he walks up and lands ONE blow (holdTurn). The guard's
// shield takes it for everybody within HOLD.reach tiles. Every blow is heavier than the last; good play makes them
// cheaper (blowCost), so you hold for 2 to 5 rounds. The blow the shield can't take is the scripted one (holdLast):
// he swings at `save` and the guard steps in by himself. The fight always ends there, and it always counts as played.
// `noKo` (rules.js) keeps everybody at 1 HP or more, so nobody can fall before that.
import { chebyshev, livingUnits, isProp, cfgOf, reachable, performMove, unitAt, inBounds, SIZE } from './rules.js';

// HOW HARD IT IS: all of it is here (Justin 2026-12-23: brutal on purpose for now, ease it later). Shield = 100.
// Easier = smaller base / step / out / openCost / openPct, or bigger numbers in the second row.
export const HOLD = {
  reach: 2, base: 28, step: 9, out: 9, openCost: 0.75, openPct: 0.6,   // first blow, more per round, per person outside; caught alone: share of the blow the shield still loses, share of their health
  jam: 6, line: 6, ward: 10, aegis: 6, hitPer: 12, hitMax: 10, min: 8   // what makes a blow lighter (hitPer damage on him = 1 less, up to hitMax)
};
// Jude's emergency signal (v2.92, Justin): he tweaks Therma's radio while the others keep Kael busy. Percent per round held:
// always `work`, more while he is behind the shield, more for damage on Kael that round; nothing in a round he is hit
// alone. It never finishes by itself (`cap`): it goes out in the scripted ending, a minute too late.
export const SIGNAL = { work: 10, safe: 6, hitPer: 6, hitMax: 9, cap: 95 };
export const holdSignal = (s) => s.goal.signal || 0;
function workSignal(s, hitId) {
  const kid = holdKids(s).find((u) => u.type === s.goal.save), foe = holdFoe(s); if (!kid) return null;
  const hits = Math.max(0, (s.goal.hp0 === undefined ? foe.maxHp : s.goal.hp0) - foe.hp), before = holdSignal(s);
  const gain = hitId === kid.id ? 0 : SIGNAL.work + (inFormation(s, kid) ? SIGNAL.safe : 0) + Math.min(SIGNAL.hitMax, Math.floor(hits / SIGNAL.hitPer));
  s.goal.signal = Math.min(SIGNAL.cap, before + gain);
  return { unitId: kid.id, gain: s.goal.signal - before, signal: s.goal.signal };
}
export const isHold = (s) => !!(s && s.goal && s.goal.kind === 'hold');
export const holdFoe = (s) => s.units.find((u) => u.type === s.goal.who && u.team === 'enemy');
export const holdGuard = (s) => s.units.find((u) => u.type === s.goal.guard && u.team === 'player');
export const holdKids = (s) => livingUnits(s, 'player').filter((u) => u.type !== s.goal.guard && !cfgOf(u).isSymbol && !isProp(u));
export const inFormation = (s, u) => { const g = holdGuard(s); return !!g && chebyshev(g, u) <= HOLD.reach; };
export const holdShield = (s) => (s.goal.shield === undefined ? 100 : s.goal.shield);
const has = (u, k) => !!(u && u.status && u.status[k]);

// What the next blow will cost the shield, and what made it cheaper or dearer (the chip and the log show it).
export function blowCost(s) {
  const g = s.goal, foe = holdFoe(s), guard = holdGuard(s), kids = holdKids(s), notes = [];
  let cost = HOLD.base + HOLD.step * (s.turnNumber - 1);
  const add = (n, why) => { if (n) { cost += n; notes.push([n, why]); } };
  const out = kids.filter((u) => !inFormation(s, u)).length;
  add(out * HOLD.out, 'out of formation');
  add(-Math.min(HOLD.hitMax, Math.floor(Math.max(0, (g.hp0 === undefined ? foe.maxHp : g.hp0) - foe.hp) / HOLD.hitPer)), 'your hits');
  if (has(foe, 'jam')) add(-HOLD.jam, 'jammed');
  if (kids.some((u) => has(u, 'line') && inFormation(s, u))) add(-HOLD.line, 'Hold the Line');
  if (kids.some((u) => has(u, 'aegis') && inFormation(s, u))) add(-HOLD.aegis, 'Shield Projection');
  if ([guard, ...kids].some((u) => has(u, 'ward'))) add(-HOLD.ward, "Architect's Ward");
  return { cost: Math.max(HOLD.min, Math.round(cost)), out, kids: kids.length, notes };
}
// True when the coming blow is the one nobody can hold.
export const holdBreaks = (s) => s.turnNumber >= s.goal.turns || blowCost(s).cost >= holdShield(s);

// His whole turn. Returns { move, blow, signal } (each can be null), or { last: true } when the scripted blow is due.
export function holdTurn(s) {
  if (!isHold(s) || s.winner || s.turn !== 'enemy') return null;
  if (holdBreaks(s)) return { last: true };
  const foe = holdFoe(s), guard = holdGuard(s), out = holdKids(s).filter((u) => !inFormation(s, u));
  const near = (list) => list.slice().sort((a, b) => chebyshev(foe, a) - chebyshev(foe, b))[0];
  // whoever stands alone first; otherwise the formation, wherever he can touch it
  const want = near(out.length ? out : [guard, ...holdKids(s)]), touch = (list) => list.find((u) => chebyshev(foe, u) <= 1);
  let move = null;
  if (chebyshev(foe, want) > 1) {
    let best = null, bd = chebyshev(foe, want);
    for (const [k, c] of reachable(s, foe).dist) {
      const [x, z] = k.split(',').map(Number), d = Math.max(Math.abs(x - want.x), Math.abs(z - want.z));
      if (c > 0 && c <= s.ap && d < bd && !unitAt(s, x, z)) { best = [x, z]; bd = d; }
    }
    if (best) move = performMove(s, foe, best[0], best[1]);
  }
  const hit = chebyshev(foe, want) <= 1 ? want : touch([guard, ...holdKids(s)]);
  const { cost, notes } = blowCost(s);
  let blow = null;
  if (hit) {
    const shielded = inFormation(s, hit);
    blow = { type: 'holdBlow', attackerId: foe.id, unitId: hit.id, shielded, cost: shielded ? cost : Math.ceil(cost * HOLD.openCost), notes, damage: 0, hpAfter: hit.hp };
    if (!shielded) {   // caught alone: badly hurt and off their feet for a turn, never worse than that
      blow.damage = Math.min(hit.hp - 1, Math.round(hit.maxHp * HOLD.openPct)); hit.hp -= blow.damage; blow.hpAfter = hit.hp;
      hit.status = hit.status || {}; hit.status.stun = (s.turnNumber + 1) + ':player';
    }
    s.goal.shield = Math.max(1, holdShield(s) - blow.cost); blow.shield = s.goal.shield;
    guard.hp = Math.max(1, Math.round(guard.maxHp * s.goal.shield / 100)); blow.guardId = guard.id; blow.guardHp = guard.hp;
  }
  const signal = workSignal(s, blow && !blow.shielded ? blow.unitId : null);
  s.goal.hp0 = foe.hp;
  return { move, blow, signal };
}

// The scripted blow. Puts the three of them on their marks and ends the fight as played: { from tiles, to tiles, ids }.
export function holdLast(s) {
  if (!isHold(s) || s.winner) return null;
  const foe = holdFoe(s), guard = holdGuard(s), kid = holdKids(s).find((u) => u.type === s.goal.save) || holdKids(s)[0];
  const free = (x, z) => { if (!inBounds(x, z) || !['Plains', 'Forest', 'Ice'].includes(s.board[z][x])) return false; const o = unitAt(s, x, z); return !o || o === foe || o === guard; };
  const pos = (u) => ({ x: u.x, z: u.z }), from = { foe: pos(foe), guard: pos(guard) };
  let best = null;
  const consider = (gx, gz, fx, fz, extra) => {
    if (!free(gx, gz) || !free(fx, fz)) return;
    const d = Math.max(Math.abs(fx - foe.x), Math.abs(fz - foe.z)) + extra; if (!best || d < best.d) best = { d, gx, gz, fx, fz };
  };
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (dx || dz) consider(kid.x + dx, kid.z + dz, kid.x + dx * 2, kid.z + dz * 2, 0);
  if (!best) for (let gx = 0; gx < SIZE; gx++) for (let gz = 0; gz < SIZE; gz++) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++)   // crammed in: the nearest marks there are
    if (dx || dz) consider(gx, gz, gx + dx, gz + dz, 20 * Math.max(Math.abs(gx - kid.x), Math.abs(gz - kid.z)));
  if (best) { foe.x = best.fx; foe.z = best.fz; guard.x = best.gx; guard.z = best.gz; }
  s.goal.shield = 0; guard.hp = 1; guard.down = true; s.goal.held = s.turnNumber;
  s.winner = 'player'; s.winReason = 'story';
  return { foeId: foe.id, guardId: guard.id, kidId: kid.id, from, to: { foe: pos(foe), guard: pos(guard) }, held: s.goal.held };
}
