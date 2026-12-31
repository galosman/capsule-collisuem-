// How the computer plays the monster ULTs (pure, no DOM). ai.js asks it three things:
//   setUp(...)      now: cast one, or walk to the spot where the cast is worth far more (the Dragon dives into the crowd first)
//   spotBonus(...)  what a tile is worth because of ULTs: gather around the Golem before its grove opens and stay in it,
//                   burning Dragon next to as many as possible, everybody else out of enemy flames and whirlpools
//   lastCast(...)   the end of the turn: Sanctuary Grove, once the hurt ones have walked in
// Values are rough health points; ai.js scores count about 0.3 per point.
//
// It knows ULTs by `play` (monsterUlts.js), never by who has them, and reads the numbers from the ULT itself. A new character
// with a similar ULT gets the same brain by naming the same `play` (Justin: "we're probably gonna have similar ults and reuse these"):
//   'flames'  hurts everybody next to the caster (dmg, turns)          'grove'  heals and protects friends in a square (heal, cut, radius)
//   'jet'     a stream in one direction that leaves the ground burning (dmg, ground, reach)
//   'drug'    six free Glasses Off, two people each time, before anybody swings
//   'panic'   everybody close misses a turn, friends too (radius)
//   'wave'    a cross of damage somewhere in reach                          'burst'   damage around the caster, friends freed (dmg, radius)
//   'deadeye' everybody the caster sees nearby, its contract wherever they are (dmg, marked, radius)
//   'quake'   3x3 around the caster or a tile next to it: damage, fire, everybody thrown back
//   'slam'    leaps to a free tile, hurts everybody next to it and stops their skills and ULTs for a turn (dmg, range, radius)
//   'ward'    a shield on everybody of theirs (ward)                        'rewrite' a square: friends stronger, foes jammed (range, radius)
//   'frenzy'  hits harder and drinks the damage back (steal, drain)    'pool'   hurts and slows a square of foes (dmg, range, radius)
// A new kind of ULT needs a new `play` with a case in setUp / lastCast, and one in spotBonus if standing somewhere matters.
import {
  fallenOf, isBones, heroCaught, hasAilment, jammed, halted, mUltTargets,
  CONFIG, SIZE, cfgOf, chebyshev, opposing, livingUnits, isProp, movableTiles, attackTargets, swingsLeft, stunned, elementalMultiplier,
  deadEyeDmg, ultReady, mUltReady, mUltUnits, mUltCharged, mUltBlocked, monsterUltOf, ultPoints, zonesOf, jetTiles, JET_DIRS, panicList, panicFoes, barKey
} from './rules.js';
import { MONSTER_ULTS } from './monsterUlts.js';
import { worthCalling } from './deadCall.js';
import { sealed } from './domes.js';
import { crossDamage, HALT } from './heroes.js';

export const SENSE = {
  need: { flames: 24, grove: 26, pool: 30, jet: 34, break: 26, panic: 46, quake: 34, slam: 36, deadeye: 36, drug: 30, dead: 22, wave: 34, burst: 32, ward: 34, rewrite: 30 },   // what a cast has to be worth
  kill: 20, commander: 8, later: 0.7,                        // a KO, the enemy commander caught, a hit that only comes next turn
  walk: 4, risk: 0.6, better: 14,                            // price of an AP spent walking, of a point of extra danger; how much better the spot has to be
  // Only one ULT per turn, so the stronger one goes first (points of win rate one cast brings, tools/ult-sim.mjs).
  worth: { frenzy: 10, flames: 7.5, grove: 6.5, pool: 4, jet: 7, panic: 7, drug: 5, dead: 8, wave: 7, quake: 7, slam: 6.5, deadeye: 7, burst: 6.5, ward: 5, rewrite: 4.5, break: 6.5, kael: 8, seraphina: 6, phattra: 5, orphan: 4.5, cleo: 3, therma: 2 },
  gather: 0.2, stay: 0.3, flee: 0.32, burn: 0.12             // spotBonus, in scores per point
};
const byId = Object.fromEntries(Object.values(MONSTER_ULTS).map((m) => [m.id, m]));
const AURAS = Object.values(MONSTER_ULTS).filter((m) => m.play === 'flames'), FRENZIES = Object.values(MONSTER_ULTS).filter((m) => m.play === 'frenzy');
const flames = (u) => AURAS.find((m) => m === monsterUltOf(u.type) && on(u, m.id) && u.status[m.id].turns > 1) || null;   // burning, and it will burn again
const people = (s, team) => livingUnits(s, team).filter((u) => !isProp(u));
const inZone = (zn, x, z) => zn.tiles ? zn.tiles.some((t) => t.x === x && t.z === z) : Math.abs(x - zn.x) <= zn.r && Math.abs(z - zn.z) <= zn.r;
const power = (m, type, f, dmg = m.dmg) => Math.max(1, Math.round(dmg * elementalMultiplier(type, f.type)));
const on = (u, id) => !!(u.status && u.status[id]);
// An ULT that has been charged for a long time brings nothing in the bank: the bar gets lower, down to half.
const bar = (s, u) => SENSE.need[monsterUltOf(u.type).play] / Math.min(2, Math.max(1, ultPoints(s, u.team, barKey(u)) / monsterUltOf(u.type).charge));

// One foe caught by flames or water: this pulse, and the next one unless it gets away.
function caught(m, type, f) {
  const d = power(m, type, f), now = Math.min(f.hp, d), rest = Math.min(f.hp - now, m.ground ? power(m, type, f, m.ground) : d);
  return now + SENSE.later * rest + (f.hp <= d ? SENSE.kill : 0) + (cfgOf(f).isSymbol ? SENSE.commander : 0);
}

// What the ULT situation is, worked out once per decision.
export function readUlts(s, team, danger) {
  const foes = people(s, opposing(team)), mine = people(s, team), ready = mUltReady(s, team);
  const charged = ready ? mUltUnits(s, team).filter((u) => mUltCharged(s, u) && !mUltBlocked(s, u)) : [];
  return {
    team, foes, mine, charged, danger,
    fires: foes.filter(flames),
    pools: zonesOf(s).filter((zn) => ['pool', 'jet'].includes((byId[zn.id] || {}).play) && zn.team !== team && zn.turns > 1),
    groves: zonesOf(s).filter((zn) => (byId[zn.id] || {}).play === 'grove' && zn.team === team && zn.turns > 1),
    healer: charged.find((u) => monsterUltOf(u.type).play === 'grove') || null   // about to open a grove
  };
}

// What a grove `m` does for one friend standing in it: healing now and later, and the blows it softens.
function shelter(R, m, a, x, z) {
  const miss = a.maxHp - a.hp, now = Math.min(miss, m.heal), next = Math.min(miss - now, m.heal);
  return now + SENSE.later * next + m.cut * Math.min(a.hp, R.danger(a, x, z));
}
const around = (g) => ({ x: g.x, z: g.z, r: monsterUltOf(g.type).radius });
const groveWorth = (R, g) => R.mine.reduce((n, a) => n + (!cfgOf(a).isSymbol && inZone(around(g), a.x, a.z) ? shelter(R, monsterUltOf(g.type), a, a.x, a.z) : 0), 0);

export function spotBonus(s, R, u, x, z) {
  const c = cfgOf(u), there = { ...u, x, z }; let v = 0;
  const burns = (d) => { v -= SENSE.flee * d + (u.hp <= d ? 6 : 0); };
  for (const f of R.fires) if (chebyshev(f, there) <= 1) burns(power(flames(f), f.type, u));
  for (const zn of R.pools) if (inZone(zn, x, z)) burns(byId[zn.id].ground || byId[zn.id].dmg);
  if (c.isSymbol) return v;
  const own = flames(u);
  if (own) for (const f of R.foes) if (chebyshev(f, there) <= 1) v += SENSE.burn * Math.min(f.hp, power(own, u.type, f));
  for (const zn of R.groves) if (inZone(zn, x, z)) v += SENSE.stay * Math.min(byId[zn.id].heal, u.maxHp - u.hp);   // the softer blows are already in the danger of the tile
  const g = R.healer, m = g && monsterUltOf(g.type);
  if (g && u === g) {   // the healer goes where its friends are, or can get to
    for (const a of R.mine) if (a !== g && !cfgOf(a).isSymbol && chebyshev(a, { x, z }) <= cfgOf(a).move) v += SENSE.gather * shelter(R, m, a, a.x, a.z) * (chebyshev(a, { x, z }) <= m.radius ? 1 : 0.5);
  } else if (g && inZone(around(g), x, z)) v += SENSE.gather * shelter(R, m, u, x, z);
  return v;
}

// What it is worth to stop somebody's Quota for a turn (Seraphina): weaker blows, no skill, an ULT that has to wait.
export function stopWorth(s, R, f) {
  if (isProp(f) || halted(f)) return 0;
  const c = cfgOf(f), meets = R.mine.some((b) => chebyshev(f, b) <= c.move + c.range + 1), ult = f.cmd ? ultReady(s, f.team) : mUltUnits(s, f.team).includes(f) && mUltCharged(s, f);
  return (c.atk * HALT.cut + c.def * HALT.cut + (c.ability ? 6 : 0)) * (meets ? 1 : 0.4) + (ult ? 10 : 0);
}

// The best thing to do with a charged ULT right now: {score, action} or null.
export function setUp(s, R, patient = true) {
  let best = null; const team = R.charged.length ? R.charged[0].team : s.turn;
  const take = (v, action) => { if (!best || v > best.v) best = { v, action }; };
  for (const u of R.charged) {
    const m = monsterUltOf(u.type), cast = (x, z) => ({ type: 'mult', unitId: u.id, x, z }), stuck = stunned(s, u);
    // Every spot this monster could cast from: where it stands, and (not for the easy computer) where it can walk.
    const spots = [{ x: u.x, z: u.z, cost: 0 }].concat(patient && !stuck ? movableTiles(s, u) : []);
    if (m.play === 'flames' || m.play === 'pool') {
      let pools = null;
      if (m.play === 'pool') {
        pools = [];
        for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
          let v = 0; for (const f of R.foes) if (inZone({ x, z, r: m.radius }, f.x, f.z) && !sealed(s, { x, z }, f)) v += caught(m, u.type, f) + (cfgOf(f).isSymbol ? 0 : 3);   // walking out costs them double
          if (v) pools.push({ x, z, v });
        }
        pools.sort((a, b) => b.v - a.v);
      }
      const home = R.danger(u, u.x, u.z); let top = null;
      for (const p of spots) {
        const here = { ...u, x: p.x, z: p.z }, at = pools && pools.find((q) => chebyshev(q, p) <= m.range && !sealed(s, here, q));   // a dome in between: no whirlpool there
        const gain = pools ? (at ? at.v : 0) : R.foes.reduce((n, f) => n + (chebyshev(f, here) <= 1 && !sealed(s, here, f) ? caught(m, u.type, f) : 0), 0);
        if (gain < bar(s, u)) continue;
        const risk = R.danger(u, p.x, p.z);
        const v = gain - SENSE.walk * p.cost - (p.cost ? SENSE.risk * (risk - home) + (risk >= u.hp * 1.5 ? 10 : 0) + SENSE.better : 0);
        if (v > 0 && (!top || v > top.v)) top = { v, p, at };
      }
      if (top) take(top.v, top.p.cost ? { type: 'move', unitId: u.id, x: top.p.x, z: top.p.z } : top.at ? cast(top.at.x, top.at.z) : cast(u.x, u.z));
    } else if (m.play === 'jet') {   // which way, and is it worth walking a few tiles for a better line
      const home = R.danger(u, u.x, u.z); let top = null;
      for (const p of spots) for (const d of JET_DIRS) {
        const lane = jetTiles(s, { x: p.x, z: p.z }, d, m.reach); if (!lane.length) continue;
        const zn = { tiles: lane }, gain = R.foes.reduce((n, f) => n + (inZone(zn, f.x, f.z) ? caught(m, u.type, f) : 0), 0);
        if (gain < bar(s, u)) continue;
        const v = gain - SENSE.walk * p.cost - (p.cost ? SENSE.risk * 0.5 * (R.danger(u, p.x, p.z) - home) : 0);
        if (v > 0 && (!top || v > top.v)) top = { v, p, at: lane[0] };
      }
      if (top) take(top.v, top.p.cost ? { type: 'move', unitId: u.id, x: top.p.x, z: top.p.z } : cast(top.at.x, top.at.z));
    } else if (m.play === 'drug') {   // how many people it reaches who matter this round
      if (stuck || !patient) continue;
      const reach = (a, b) => chebyshev(a, b) <= cfgOf(a).move + cfgOf(a).range, near = (o) => o !== u && !cfgOf(o).isSymbol && cfgOf(o).atk > 0 && chebyshev(o, u) <= 5;
      const calm = R.foes.filter((f) => near(f) && R.mine.some((a) => reach(f, a))).length, fire = s.ap >= CONFIG.attackCost * 2 ? R.mine.filter((a) => near(a) && swingsLeft(s, a) && R.foes.some((f) => reach(a, f))).length : 0;
      const v = 9 * calm + 7 * fire; if (v >= bar(s, u)) take(v, cast(u.x, u.z));
    } else if (m.play === 'panic') {   // the turns the others lose against the ones her own people lose
      const home = R.danger(u, u.x, u.z), meets = (a, side) => side.some((b) => chebyshev(a, b) <= cfgOf(a).move + cfgOf(a).range), turn = (a) => cfgOf(a).atk + (cfgOf(a).ability ? 8 : 4); let top = null;
      for (const p of spots) {
        let gain = 0; for (const o of panicList(s, { ...u, x: p.x, z: p.z })) if (o.id !== u.id) gain += (o.team === u.team ? -turn(o) : stunned(s, o) ? 0 : turn(o)) * (meets(o, o.team === u.team ? R.foes : R.mine) ? 1 : 0.35);
        for (const f of panicFoes(s, { ...u, x: p.x, z: p.z })) { const d = power(m, u.type, f); gain += Math.min(f.hp, d) + (f.hp <= d ? SENSE.kill : 0) + (cfgOf(f).isSymbol ? SENSE.commander : 0); }   // v2.227 the cold bites
        if (gain < bar(s, u)) continue;
        const v = gain - SENSE.walk * p.cost - (p.cost ? SENSE.risk * 0.3 * (R.danger(u, p.x, p.z) - home) : 0);
        if (v > 0 && (!top || v > top.v)) top = { v, p };
      }
      if (top) take(top.v, top.p.cost ? { type: 'move', unitId: u.id, x: top.p.x, z: top.p.z } : cast(u.x, u.z));
    } else if (m.play === 'wave' || m.play === 'quake' || m.play === 'burst' || m.play === 'deadeye') {   // over at once: where it hurts most, and is it worth a walk
      const home = R.danger(u, u.x, u.z); let top = null;
      const eye = m.play === 'deadeye', worth = (here, x, z) => { const c = heroCaught(s, here, x, z); return c.foes.reduce((n, f, i, l, dmg = eye ? deadEyeDmg(u, f, m) : m.play === 'wave' ? crossDamage(u, m) : m.dmg) => n + Math.min(f.hp, dmg) + (f.hp <= dmg ? SENSE.kill : 0) + (cfgOf(f).isSymbol ? SENSE.commander : 0), 0) + (m.play === 'burst' ? 8 * c.own.filter(hasAilment).length : 0); };
      for (const p of spots) {
        const here = { ...u, x: p.x, z: p.z }, risk = p.cost ? SENSE.risk * (m.play === 'wave' ? 0.6 : 1) * (R.danger(u, p.x, p.z) - home) + SENSE.better : 0;
        const at = m.play === 'burst' || eye ? [p] : []; if (m.play === 'quake') for (let z = p.z - 1; z <= p.z + 1; z++) for (let x = p.x - 1; x <= p.x + 1; x++) if (x >= 0 && z >= 0 && x < SIZE && z < SIZE && !sealed(s, here, { x, z })) at.push({ x, z }); if (m.play === 'wave') for (let z = p.z - m.range; z <= p.z + m.range; z++) for (let x = p.x - m.range; x <= p.x + m.range; x++) if (x >= 0 && z >= 0 && x < SIZE && z < SIZE && !sealed(s, here, { x, z }) && R.foes.some((f) => f.x === x || f.z === z)) at.push({ x, z });
        for (const q of at) { const gain = worth(here, q.x, q.z); if (gain < bar(s, u)) continue; const v = gain - SENSE.walk * p.cost - risk; if (v > 0 && (!top || v > top.v)) top = { v, p, q }; }
      }
      if (top) take(top.v, top.p.cost ? { type: 'move', unitId: u.id, x: top.p.x, z: top.p.z } : cast(top.q.x, top.q.z));
    } else if (m.play === 'slam') {   // where she comes down; walking first only if that brings a much better spot into reach
      const home = R.danger(u, u.x, u.z), seen = new Map(); let top = null; if (stuck) continue;
      const land = (q) => { const k = q.x + ',' + q.z; if (!seen.has(k)) { const g = heroCaught(s, u, q.x, q.z).foes.reduce((n, f) => n + Math.min(f.hp, m.dmg) + (f.hp <= m.dmg ? SENSE.kill : stopWorth(s, R, f)) + (cfgOf(f).isSymbol ? SENSE.commander : 0), 0); seen.set(k, { g, v: g - SENSE.risk * 0.6 * (R.danger(u, q.x, q.z) - home) }); } return seen.get(k); };
      for (const p of spots) for (const q of mUltTargets(s, { ...u, x: p.x, z: p.z })) {
        if (!R.foes.some((f) => chebyshev(f, q) <= 2)) continue;
        const l = land(q); if (l.g < bar(s, u)) continue; const v = l.v - SENSE.walk * p.cost - (p.cost ? SENSE.better : 0); if (v > 0 && (!top || v > top.v)) top = { v, p, q };
      }
      if (top) take(top.v, top.p.cost ? { type: 'move', unitId: u.id, x: top.p.x, z: top.p.z } : cast(top.q.x, top.q.z));
    } else if (m.play === 'break') {   // the turns they lose, most of all somebody who would have hit us
      const home = R.danger(u, u.x, u.z), meets = (f) => R.mine.some((b) => chebyshev(f, b) <= cfgOf(f).move + cfgOf(f).range); let top = null;
      const worth = (here, x, z) => heroCaught(s, here, x, z).foes.reduce((n, f) => n + (stunned(s, f) ? 0 : (cfgOf(f).atk + (cfgOf(f).ability ? 8 : 4)) * (meets(f) ? 1 : 0.35)), 0);
      for (const p of spots) {
        const here = { ...u, x: p.x, z: p.z }, risk = p.cost ? SENSE.risk * 0.6 * (R.danger(u, p.x, p.z) - home) + SENSE.better : 0;
        for (let z = Math.max(0, p.z - m.range); z <= Math.min(SIZE - 1, p.z + m.range); z++) for (let x = Math.max(0, p.x - m.range); x <= Math.min(SIZE - 1, p.x + m.range); x++) {
          if (sealed(s, here, { x, z }) || !R.foes.some((f) => chebyshev(f, { x, z }) <= 1)) continue;
          const gain = worth(here, x, z); if (gain < bar(s, u)) continue; const v = gain - SENSE.walk * p.cost - risk; if (v > 0 && (!top || v > top.v)) top = { v, p, q: { x, z } };
        }
      }
      if (top) take(top.v, top.p.cost ? { type: 'move', unitId: u.id, x: top.p.x, z: top.p.z } : cast(top.q.x, top.q.z));
    } else if (m.play === 'ward') {   // the blows it would take next turn
      const v = heroCaught(s, u).own.filter((o) => !on(o, 'ward')).reduce((n, o) => n + Math.min(m.ward, R.danger(o, o.x, o.z)), 0) * 0.7;
      if (v >= bar(s, u)) take(v, cast(u.x, u.z));
    } else if (m.play === 'rewrite') {   // before anybody swings: friends with a foe in reach, foes with a skill to lose
      const reach = (a, b) => chebyshev(a, b) <= cfgOf(a).move + 1 + cfgOf(a).range; let top = null;
      for (let z = Math.max(0, u.z - m.range); z <= Math.min(SIZE - 1, u.z + m.range); z++) for (let x = Math.max(0, u.x - m.range); x <= Math.min(SIZE - 1, u.x + m.range); x++) {
        if (sealed(s, u, { x, z })) continue; const c = heroCaught(s, u, x, z);
        const v = c.own.reduce((n, o) => n + (cfgOf(o).atk > 0 && !o.hype && R.foes.some((f) => reach(o, f)) ? cfgOf(o).atk * 0.55 : 0), 0) + c.foes.reduce((n, f) => n + (jammed(f) ? 0 : cfgOf(f).ability ? 10 : 4), 0);
        if (v >= bar(s, u) && (!top || v > top.v)) top = { v, x, z };
      }
      if (top) take(top.v, cast(top.x, top.z));
    } else if (m.play === 'dead') {   // v2.218 Valen: two or more down, or somebody whose last turn it is (worthCalling)
      const down = fallenOf(s, team); if (stuck || !down.length || !worthCalling(down, isBones)) continue;
      take(down.reduce((n, f) => n + (isBones(f) ? 5 : 22), 0), cast(u.x, u.z));
    } else if (m.play === 'frenzy') {
      // Right before the first blow. A hurt Fiend gets the most out of it, it drinks the damage back.
      if (stuck || u.hp <= m.drain * 2 || s.ap < CONFIG.attackCost || !swingsLeft(s, u) || !attackTargets(s, u).length) continue;
      if (swingsLeft(s, u) > 1 || s.ap < 2 * CONFIG.attackCost) take(32, cast(u.x, u.z));
    }
  }
  return best && { score: 30 + best.v / 3, action: best.action };
}

// The commander `id` could ULT now. Should it leave this turn to a monster whose ULT is worth more?
export function outranked(s, R, id) {
  const w = SENSE.worth[id]; if (w === undefined) return false;   // rivals, bosses and the hero keep their timing
  return R.charged.some((u) => {
    const m = monsterUltOf(u.type), c = cfgOf(u); if (SENSE.worth[m.play] <= w) return false;
    if (m.play === 'frenzy') return !stunned(s, u) && u.hp > m.drain * 2 && s.ap > CONFIG.attackCost && R.foes.some((f) => chebyshev(f, u) <= c.move + c.range);
    if (m.play === 'grove') return groveWorth(R, u) >= bar(s, u);
    return !!setUp(s, { ...R, charged: [u] });
  });
}
// Nothing better left to do this turn: open the grove over whoever stands in it.
export function lastCast(s, R) {
  const g = R.healer; if (!g) return null;
  return groveWorth(R, g) >= bar(s, g) ? { type: 'mult', unitId: g.id, x: g.x, z: g.z } : null;
}
// Damage somebody in a frenzy deals comes back as health.
export const drinks = (u, dmg) => { const m = FRENZIES.find((q) => on(u, q.id)); return m ? Math.min(u.maxHp - u.hp, dmg * m.steal) : 0; };
export const wantsBlood = (R, u) => R.charged.includes(u) && monsterUltOf(u.type).play === 'frenzy';
