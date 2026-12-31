// Capsule Coliseum — tactical AI (pure, no DOM / Three.js).
// planAction() looks at the current state and returns ONE next action for `team`:
//   {type:'attack', attackerId, defenderId} | {type:'move', unitId, x, z} | {type:'ability', unitId, x, z} |
//   {type:'shield', unitId, size, x, z} (Therma's dome) | {type:'snap', unitId} (London Beak) | {type:'turn', unitId} (Puffy & Ruffy) | {type:'end'}
// The caller applies it with the normal rules and asks again until it says 'end'.

import { follows } from './bossTells.js';
import { SOOTHE } from './rafiRoad.js';
import { worthCalling } from './deadCall.js';
import { FIRE } from './fireTherma.js';
import { GLASSES, hushOf, fireOf, stillOf } from './glasses.js';
import { critKill } from './multiHit.js';
import { STRING } from './stringLoop.js';
import { stringFelt, wantsCleanse, wrapOf, washable, downedOf } from './rules.js';
import { SHIELD, shieldTiles } from './thermaMoods.js';
import { shieldBlocked, shieldOf, underMoodDome, tilesOf, isRooted } from './rules.js';
import {
  CONFIG, SIZE, useBoard, cloneState, performMove, performAttack, key, cfgOf, chebyshev, opposing, livingUnits, symbolOf, terrainAt,
  enterCost, hoversAt, beyond, reachable, monstersLeft, movableTiles, attackTargets, previewDamage, DIRS, DIAGS, inBounds,
  laneShot, watchDamage, canTurn, hitCost, second, kingOf, abilityOf, attackedOut, doneFor, swingsLeft, abilityTargets, abilityDamage, novaDamage, unitAt, unitById,
  ultReady, ultDef, fieldLeader, swapped, doomedBy, medicPiece, medicOf, ultDodged, ultTargets, sandsVictims, apMaxOf, commanderOfTeam, isProp, canSee, stimCost,
  abilityBlocked, callerOf, fallenOf, medicSeen, isBones, kingNeeds, recallReady, bonesBlocked, mUltReady, elementalMultiplier, stunned, stunnedLately, holdList,
  rewriteVictims, pileOnFoes, pileDamage, spotted, SPOT_MULT, hasAilment, mendees, canSwap, fogged, stealthy, STEALTH, ultAreaVictims, waveDamage, formationAllies, turnStamp, ultMaxSize, lastCallKills, lifeLeft, canSnap, arcOptions
} from './rules.js';
import { COMMANDERS, CMD } from './commanders.js';
import { readUlts, spotBonus, setUp, lastCast, outranked, drinks, wantsBlood, stopWorth } from './ultSense.js';
import { subOptions, subHp } from './safeZone.js';
import { domesOf, domeAt, isDome, sealed, underDome } from './domes.js';
import { ventAt } from './vents.js';
import { rainOn } from './arrowReign.js';
import { winModeOf, goalPull, goalHit } from './objectives.js';

export const DIFFICULTY = {
  easy: { noise: 4.0, danger: 0.0, counterCare: 0.35, aggression: 0.8, patience: 0.0 },
  normal: { noise: 1.0, danger: 0.55, counterCare: 1.0, aggression: 1.0, patience: 0.06 },
  hard: { noise: 0.2, danger: 0.9, counterCare: 1.2, aggression: 1.15, patience: 0.08 }
};

// Hop units only ever jump 2 tiles, so they reach a quarter of the board. Their guide (v2.11) is a hop-graph
// distance to the nearest tile they could attack the target from (within range), so they never chase a tile
// they cannot land on. Returned distances are already "to an attack position".
// Steam is gone a round later (vents.js), so the way through a vent still counts, it only takes a little longer.
const groundAt = (s, x, z) => { const t = terrainAt(s, x, z); return t === 'Steam' ? 'Plains' : t; };
function hopField(state, type, target, tiles = null) {
  const c = CONFIG.monsters[type], probe = { type }, dist = new Map(), open = [];
  const ok = (x, z) => inBounds(x, z) && Number.isFinite(enterCost(probe, groundAt(state, x, z)));
  if (tiles) { for (const t of tiles) if (ok(t.x, t.z)) { dist.set(key(t.x, t.z), 0); open.push({ x: t.x, z: t.z, c: 0 }); } }   // an objective: stand ON it
  else for (let x = target.x - c.range; x <= target.x + c.range; x++) for (let z = target.z - c.range; z <= target.z + c.range; z++) {
    if (ok(x, z) && !(x === target.x && z === target.z)) { dist.set(key(x, z), 0); open.push({ x, z, c: 0 }); }
  }
  while (open.length) {
    open.sort((a, b) => a.c - b.c);
    const cur = open.shift();
    if (cur.c !== dist.get(key(cur.x, cur.z))) continue;
    for (const [dx, dz] of DIRS) {
      const x = cur.x + 2 * dx, z = cur.z + 2 * dz, mx = cur.x + dx, mz = cur.z + dz;
      if (!ok(x, z) || CONFIG.terrain[groundAt(state, mx, mz)].tall) continue;
      const nc = cur.c + 2, k = key(x, z);
      if (!dist.has(k) || nc < dist.get(k)) { dist.set(k, nc); open.push({ x, z, c: nc }); }
    }
  }
  dist.hop = true;
  return dist;
}

// Cost for a unit type to walk from every tile to `target`, ignoring other units.
export function distanceField(state, type, target, tiles = null) {
  if (CONFIG.monsters[type].movement === 'hop') return hopField(state, type, target, tiles);
  const from = tiles || [target];
  const dist = new Map(from.map((t) => [key(t.x, t.z), 0]));
  const open = from.map((t) => ({ x: t.x, z: t.z, c: 0 }));
  const probe = { type }, fly = !!CONFIG.monsters[type].flying, march = CONFIG.monsters[type].movement === 'march';
  while (open.length) {
    open.sort((a, b) => a.c - b.c);
    const cur = open.shift();
    if (cur.c !== dist.get(key(cur.x, cur.z))) continue;
    const t = groundAt(state, cur.x, cur.z);
    let stepCost = enterCost(probe, t); if (t !== terrainAt(state, cur.x, cur.z)) stepCost += 2;
    if (fly && !CONFIG.terrain[t].tall) stepCost = Math.min(stepCost, t === 'Forest' ? 1 : CONFIG.flyOverCost);   // flyers pass over water/trees/crates/gaps
    if (!Number.isFinite(stepCost)) continue;
    for (const [dx, dz] of (march ? DIRS.concat(DIAGS) : DIRS)) {
      const x = cur.x + dx, z = cur.z + dz;
      if (!inBounds(x, z)) continue;
      // A marching Knight can't squeeze diagonally between two blocked tiles (rules.js), so the way around counts.
      if (dx && dz && ![[cur.x + dx, cur.z], [cur.x, cur.z + dz]].some(([a, b]) => Number.isFinite(enterCost(probe, groundAt(state, a, b))))) continue;
      const c = cur.c + stepCost, k = key(x, z);
      if (!dist.has(k) || c < dist.get(k)) { dist.set(k, c); open.push({ x, z, c }); }
    }
  }
  return dist;
}

function buildContext(state, team, prof) {
  const opp = opposing(team);
  const foes = livingUnits(state, opp);
  const ownSymbol = symbolOf(state, team);
  const foeSymbol = symbolOf(state, opp);
  const ctx = {
    team, opp, foes, ownSymbol, foeSymbol, fields: new Map(), threats: [],
    urgency: Math.min(2.5, 1 + state.turnNumber * prof.patience),
    guardThreats: ownSymbol ? foes.filter((f) => !cfgOf(f).isSymbol && !isProp(f) && chebyshev(f, ownSymbol) <= (state.win ? 6 : 3)) : []
  };
  // An objective to play for (objectives.js): walking distance to its tiles, per unit type.
  const wm = winModeOf(state);
  if (wm) {
    ctx.goals = wm.goals(state, team); ctx.hunt = wm.hunt ? wm.hunt(state, team) : 0.25;   // how much their commander pulls meanwhile
    ctx.goalDist = (unit, x, z) => (tiles) => {
      const id = unit.type + '>' + tiles.map((t) => key(t.x, t.z)).join(' ');
      let f = ctx.fields.get(id); if (!f) { f = distanceField(state, unit.type, null, tiles); ctx.fields.set(id, f); }
      const d = f.get(key(x, z));
      return d !== undefined ? d : 12 + Math.min(...tiles.map((t) => Math.max(Math.abs(t.x - x), Math.abs(t.z - z))));   // no way there: at least stay near
    };
  }
  // Where can each enemy hit next turn? (move + range, not through a dome)
  const domes = domesOf(state).length > 0;
  for (const f of foes) {
    const c = cfgOf(f);
    if (c.isSymbol || c.atk === 0) continue;
    const r = reachable(state, f);
    const tiles = new Set();
    for (const k of r.dist.keys()) {
      const [fx, fz] = k.split(',').map(Number);
      for (let x = Math.max(0, fx - c.range); x <= Math.min(SIZE - 1, fx + c.range); x++) {
        for (let z = Math.max(0, fz - c.range); z <= Math.min(SIZE - 1, fz + c.range); z++) if (!domes || !sealed(state, { x: fx, z: fz }, { x, z })) tiles.add(key(x, z));
      }
    }
    ctx.threats.push({ unit: f, tiles });
  }
  ctx.ults = readUlts(state, team, (u, x, z) => dangerAt(state, ctx, u, x, z));   // charged and running monster ULTs (ultSense.js)
  ctx.distTo = (unit, x, z) => {
    if (!foeSymbol) {   // a lone boss without a Symbol: walk up to it (it may be standing in the water)
      const only = foes.filter((q) => CONFIG.monsters[q.type].onlyBy === unit.type);   // v2.172 the water archers: only Kira can, so Kira goes
      if (only.length) {
        let f = ctx.fields.get('only');
        if (!f) { const at = []; for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) if (only.some((q) => chebyshev(q, { x: i, z: j }) <= 2 && canSee(state, { type: unit.type, x: i, z: j }, q, 2)) && Number.isFinite(enterCost(unit, terrainAt(state, i, j)))) at.push({ x: i, z: j }); f = at.length ? distanceField(state, unit.type, null, at) : new Map(); ctx.fields.set('only', f); }
        const w = f.get(key(x, z)); if (w !== undefined) return w + 1;
      }
      let d = 99; for (const q of foes) if (!isProp(q) && !beyond(unit, q)) d = Math.min(d, chebyshev(q, { type: unit.type, x, z }));
      return d === 99 ? 0 : d;
    }
    let f = ctx.fields.get(unit.type);
    if (!f) { f = distanceField(state, unit.type, foeSymbol); ctx.fields.set(unit.type, f); }
    const d = f.get(key(x, z));
    return d === undefined ? 99 : f.hop ? d + (CONFIG.monsters[unit.type].range > 1 ? CONFIG.monsters[unit.type].range - 1 : 0) : d;
  };
  return ctx;
}

// Expected damage this unit could take next turn if it stands on (x, z).
function dangerAt(state, ctx, unit, x, z) {
  let dmg = 0;
  const k = key(x, z);
  for (const th of ctx.threats) {
    if (!th.tiles.has(k)) continue;
    const p = previewDamage(state, th.unit, unit, { defenderAt: { x, z } });
    dmg += p.normal * (1 + p.critChance * (CONFIG.critMultiplier - 1));
  }
  return dmg;
}

// Per-unit-type personality for ladder opponents: {atk, aggression, danger, lava, forest, water, healForest}.
const NO_STYLE = {};
const styleOf = (prof, unit) => (prof.style && prof.style[unit.type]) || NO_STYLE;

// Ice Cage: whoever is locked in hits the block on the way to where it wants to go; friends help a caged friend out,
// and somebody with a second hit left breaks the ice around the enemy Commander.
function cageBreak(state, ctx, attacker, block) {
  const v = block.cage && unitById(state, block.cage);
  if (!v || !v.alive) return 0;
  if (v.team !== attacker.team) return cfgOf(v).isSymbol ? (swingsLeft(state, attacker) > 1 && state.ap >= 2 * hitCost(attacker) ? 5 : 1.5) : 0;
  if (v !== attacker) return cfgOf(v).isSymbol ? 0 : 1;
  if (movableTiles(state, attacker).length) return 0;   // out already, or it can jump over the ice
  return Math.max(1, 5 - 0.5 * Math.max(0, ctx.distTo(attacker, block.x, block.z) - ctx.distTo(attacker, attacker.x, attacker.z) + 1));
}

// A dome (domes.js) in the way. Locked in with nobody to hit: break out. From outside: worth it to free a friend or to get at
// somebody weak, the more so when the team can finish the job this turn. Otherwise walking past it is the better plan, it is gone soon.
function domeBreak(state, attacker, dome, dmg) {
  const roof = domeAt(state, attacker.x, attacker.z), inside = underDome(state, dome), left = Math.ceil(dome.hp / Math.max(1, dmg));
  const swings = Math.floor(state.ap / hitCost(attacker)), now = left <= swings;
  const friends = inside.filter((u) => u.team === attacker.team), foes = inside.filter((u) => u.team !== attacker.team && !isProp(u));
  const lasts = dome.life > 1 ? 1 : 0.55;   // it falls by itself next round
  if (roof === dome) return foes.length && !now ? 1.5 : (now ? 6 : 3.2) * lasts;
  let v = friends.length * 2.2;
  for (const f of foes) v += cfgOf(f).isSymbol ? 2.5 : 1 + 4 * (1 - f.hp / f.maxHp);
  return v * lasts * (now ? 1 : 0.45) / Math.sqrt(left);
}

// v2.219 (Justin 2026-12-30: "the cpu should catch on if the healer is literally keeping the team up, take her out fast for the more difficult
// fights"): in a hard boss fight everybody on the boss's side goes for whoever has healed the others enough (`medicSeen` in rules.js).
export const MEDIC = { on: true, hit: 20, pull: 4 };   // hit = how much more a blow on them is worth, pull = per tile closer to them
const medicWorth = (state, target) => { const m = MEDIC.on && medicSeen(state); return m && m === target ? MEDIC.hit : 0; };
const BONE_KO = 4;
function attackScore(state, ctx, prof, attacker, at, target) {
  const p = previewDamage(state, attacker, target, { attackerAt: at });
  const exp = p.normal * (1 + p.critChance * (CONFIG.critMultiplier - 1));
  const tc = cfgOf(target);
  if (isDome(target)) return domeBreak(state, attacker, target, p.normal);
  if (tc.isProp) return 0.2 + (p.normal >= target.hp ? 0.6 : 0) + cageBreak(state, ctx, attacker, target);   // a barricade: only worth it with nothing better to do
  const life = lifeLeft(attacker, target);   // a health cut brings the end closer (London Beak)
  const certainKill = p.normal >= life;
  const luck = certainKill ? 0 : critKill(p, life).chance;   // enough crits to finish it
  let s = exp * 0.3 + drinks(attacker, Math.min(exp, target.hp)) * 0.25;
  const worth = isBones(target) ? BONE_KO : 10 + tc.hp / 25;   // everybody used to drop everything to swat a skeleton, and he raises a new one for free
  s += certainKill ? worth : worth * luck;
  if (tc.isSymbol) s += (Math.min(exp, target.hp) / target.maxHp) * 40 + (certainKill ? 500 : 0);
  if (!tc.isSymbol && lastOne(state, target)) s += certainKill ? 500 : 500 * luck; // last monster = win
  s += (p.mult - 1) * 6;                                   // elemental advantage
  s += (1 - target.hp / target.maxHp) * 4;                 // focus the wounded
  if (ctx.ownSymbol && chebyshev(target, ctx.ownSymbol) <= 3) s += 2.5;  // clear threats near our Symbol
  if (!certainKill && !tc.isSymbol && tc.atk > 0 && chebyshev(target, at) <= tc.range) {
    const cp = previewDamage(state, target, attacker, { counter: true, attackerAt: target, defenderAt: at });
    s -= cp.normal * 0.25 * prof.counterCare;
    if (cp.normal >= attacker.hp) s -= 15 * prof.counterCare;
  }
  // v2.33 Pile-On: other foes next to the attack spot all swing back.
  const pile = pileOnFoes(state, attacker, target, at);
  if (pile.length) {
    let pd = 0;
    for (const n of pile) pd += pileDamage(state, n, attacker, at);
    s -= pd * 0.3 * prof.counterCare;
    if (pd >= attacker.hp) s -= 15 * prof.counterCare;
  }
  if (state.strings) for (const o of stringFelt(state, target, exp)) {   // Kwame's string: what the other end feels
    if (o.unit.team !== attacker.team) s += o.damage * 0.3 + (o.damage >= o.unit.hp ? 10 : 0);
    else s -= o.damage * 0.3 * prof.counterCare + (o.damage >= o.unit.hp ? 12 * prof.counterCare : 0);
  }
  if (attacker.team === 'enemy') s += medicWorth(state, target);
  if (ctx.goals) s += goalHit(state, ctx.goals, target);   // drive them off the objective
  const st = styleOf(prof, attacker);
  if (st.atk && s > 0) s *= st.atk;           // themed opponents favour certain units' attacks
  return s;
}

// v2.203 what stopping over water costs a flyer: a little on the first turn, a lot when it would be forced down.
// v2.259 Arrow Reign (arrowReign.js). out / king = what a point of coming arrow damage is worth to somebody who could walk off, to a commander; stay = how
// likely somebody still stands there when they land: held in place, a commander, in a place they fight for, anybody else; cost = what 3 AP should bring anyway.
export const REIGN = { out: 0.28, king: 0.3, held: 0.95, base: 0.45, spot: 0.55, stay: 0.35, cost: 3 };
const HOVER = { first: 0.4, last: 4 };
function positionValue(state, ctx, prof, unit, x, z, apAfter) {
  const c = cfgOf(unit);
  let v = 0;
  const t = terrainAt(state, x, z);
  const st = styleOf(prof, unit);
  if (t === 'Lava') v += c.element === 'Fire' ? 1.5 + (st.lava || 0) : -7;
  if (t === 'Forest') {
    v += c.element === 'Wood' ? 2.5 + (st.forest || 0) : -0.8;
    if (st.healForest && unit.hp < unit.maxHp * 0.9) v += st.healForest * (1 - unit.hp / unit.maxHp);   // wounded units fall back to heal
  }
  if (state.tell && unit.team === 'player' && state.tell.tiles.some((q) => q.x === x && q.z === z)) v -= state.tell.dmg / 4;   // a shown boss attack lands here
  if (state.tell && unit.team === 'player' && follows(state.tell, unit, x, z)) v -= state.tell.dmg / 6;   // stopping right beside the purple: he turns after them
  if (state.doomed && !c.waterWalk && state.doomed.some((q) => q.x === x && q.z === z)) v -= 5;   // cracked ground falls next round
  if (state.vents && tilesOf(unit, x, z).some((p) => ventAt(state, p.x, p.z))) v -= c.isSymbol ? 1 : 3.5;   // steam comes up here next round
  if (state.rain) v -= rainOn(state, unit.team, tilesOf(unit, x, z)) * (c.isSymbol ? REIGN.king : REIGN.out);   // arrows come down here before its next turn
  if (t === 'Water' && hoversAt(unit, t)) v -= unit.hover ? HOVER.last : HOVER.first;   // over water: next turn it has to come back, or it drops and can't walk
  if (t === 'Water' && c.element === 'Water') v += 1.2 + (st.water || 0);
  v -= dangerAt(state, ctx, unit, x, z) * prof.danger * (st.danger === undefined ? 1 : st.danger) * 0.1;
  v += spotBonus(state, ctx.ults, unit, x, z);
  if (c.isSymbol) return v;
  if (c.support) {
    // v2.41 field Orphan Man: his hit is very weak (v2.63), so he stays behind his monsters, close enough to
    // intercept for them (3 tiles) and give the advisor's team-up (2 tiles). He still swings when a foe is in reach.
    v -= dangerAt(state, ctx, unit, x, z) * 0.25;
    if (c.serves) { const k = kingOf(state, unit), d = k ? chebyshev(k, { x, z }) : 0; if (k) v -= Math.max(0, d - c.ability.range) * 5 + (d < 2 ? 1.5 : 0); }   // First Maiden: never too far away to help her king, not in the crowd around him either
    for (const a of livingUnits(state, unit.team)) {
      if (a === unit || isProp(a) || cfgOf(a).isSymbol) continue;
      const d = chebyshev(a, { x, z });
      if (d <= 2) v += 1.6; else if (d <= 3) v += 1; else v -= (d - 3) * 0.5;
    }
    return v;
  }
  // v2.49 Stealth: a badly hurt assassin/scout slips out of reveal range to hide and heal
  if (stealthy(unit) && unit.hp < unit.maxHp * 0.5) {
    let near = 99;
    for (const f of livingUnits(state, opposing(unit.team))) if (!isProp(f)) near = Math.min(near, chebyshev(f, { x, z }));
    if (near > STEALTH.reveal) v += 8 * (1 - unit.hp / unit.maxHp);
  }
  // press toward the enemy Symbol (ranged units are happy a tile short)
  const d = ctx.distTo(unit, x, z);
  v -= Math.max(0, d - (c.range > 1 ? c.range - 1 : 0)) * 1.4 * prof.aggression * (st.aggression === undefined ? 1 : st.aggression) * (ctx.goals && ctx.goals.length ? ctx.hunt : ctx.urgency);   // with an objective to play for, the Symbol can wait (ctx.hunt)
  if (ctx.goals) v += goalPull(state, ctx.goals, unit, x, z, ctx.goalDist(unit, x, z));
  // value of the best attack available from here, if AP remains
  if (apAfter >= hitCost(unit)) {
    let best = 0;
    for (const target of attackTargets(state, unit, { x, z })) best = Math.max(best, attackScore(state, ctx, prof, unit, { x, z }, target));
    v += best * (wantsBlood(ctx.ults, unit) ? 1.3 : 0.9);
  }
  const medic = MEDIC.on && unit.team === 'enemy' && medicSeen(state); if (medic) v -= Math.max(0, chebyshev(medic, { type: unit.type, x, z }) - c.range) * MEDIC.pull;
  // intercept anything closing in on our Symbol
  if (ctx.guardThreats.length) {
    let nearest = 99;
    for (const g of ctx.guardThreats) nearest = Math.min(nearest, chebyshev(g, { x, z }));
    v -= nearest * (state.win ? 1.2 : 0.7);
  }
  return v;
}

// Value of dealing `dmg` to `target` with an ability (no crit, no counter).
// by + ab: only for an ability that may cut health (London Beak): the kill comes sooner, and the rest of the team can finish.
function hitValue(state, target, dmg, by = null, ab = null) {
  if (isDome(target)) return Math.min(dmg, target.hp) * 0.1;
  const tc = cfgOf(target), life = by ? lifeLeft(by, target, ab.id) : lifeLeft(null, target), kill = dmg >= life;
  let s = Math.min(dmg, target.hp) * 0.3;
  if (!kill && !target.cut && life < target.hp && state.ap - ab.cost >= CONFIG.attackCost) s += (target.hp - life) * 0.12;
  if (kill) s += isBones(target) ? BONE_KO : 10 + tc.hp / 25;   // a skeleton isn't worth dropping everything for
  if (tc.isSymbol) s += (Math.min(dmg, target.hp) / target.maxHp) * 40 + (kill ? 500 : 0);
  if (!tc.isSymbol && kill && lastOne(state, target)) s += 500;
  return s;
}

// What ice on `tiles` saves by blocking shots at us (now in range, or one step from it). Probe blocks stand in for the ice.
function linesCut(state, team, shooters, allies, tiles) {
  const probes = tiles.map((p, i) => ({ id: '_probe' + i, type: 'iceWall', team, alive: true, hp: 1, maxHp: 1, x: p.x, z: p.z }));
  let v = 0;
  for (const f of shooters) for (const a of allies) {
    const d = chebyshev(f, a), r = cfgOf(f).range;
    if (d <= 1 || d > r + 1 || !canSee(state, f, a, d)) continue;
    state.units.push(...probes);
    const blocked = !canSee(state, f, a, d);
    state.units.length -= probes.length;
    if (blocked) v += (previewDamage(state, f, a).normal * 0.22 + (cfgOf(a).isSymbol ? 3 : 0)) * (d <= r ? 1 : 0.6);
  }
  return v;
}

// Ice Cage, for the computer: around its own Commander while somebody is coming for it, or around a foe that is about to
// hit us (above all one on its way to the base) and has nobody of ours in there with it.
function cageValue(state, ctx, prof, u, t) {
  const v = unitById(state, t.cage), c = cfgOf(v), near = (a, b) => chebyshev(a, b) === 1;
  if (v.team === u.team) {
    if (!c.isSymbol || ctx.guardThreats.some((f) => near(f, v))) return -9;   // too late: they would be inside too
    return dangerAt(state, ctx, v, v.x, v.z) * prof.danger * 0.12 - 1.5;
  }
  if (c.atk === 0 || c.movement === 'hop' || v.frozen || (v.status && v.status.stun)) return -9;   // no threat, or it just jumps out
  const mine = livingUnits(state, u.team).filter((a) => !isProp(a));
  if (mine.some((a) => near(a, v)) || t.lane.length < 5) return -9;
  if (!mine.some((a) => chebyshev(a, v) <= c.move + c.range)) return -9;
  return c.atk * 0.14 - 1.5 + (c.range > 1 ? linesCut(state, u.team, [v], mine, t.lane) : 0) + (ctx.guardThreats.includes(v) ? 4 : 0);
}

// Therma's dome: the size and place that take the most off what is coming, against what the dome that already stands does.
const DOME_WORTH = 0.1;
function shieldChoice(state, ctx, prof, u) {
  if (shieldBlocked(state, u)) return null;
  const mine = livingUnits(state, u.team).filter((a) => !isProp(a) && !a.cmd && a.type !== 'symbol').map((a) => ({ a, raw: dangerAt(state, ctx, a, a.x, a.z) / (underMoodDome(state, a) ? 1 - SHIELD.cut : 1) }));
  const old = shieldOf(state, u.team), kept = old && old.turns > 1 ? mine.reduce((n, m) => n + (underMoodDome(state, m.a) ? m.raw : 0), 0) : 0;
  if (!mine.some((m) => m.raw > 0)) return null;
  let best = null;
  for (const size of SHIELD.sizes) {
    if (state.ap < size.cost) continue;
    for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
      const tiles = shieldTiles(SIZE, size.n, x, z), a = tiles[0], in2 = (t) => t.x >= a.x && t.z >= a.z && t.x < a.x + size.n && t.z < a.z + size.n;
      const v = (mine.reduce((n, m) => n + (tilesOf(m.a).some(in2) ? m.raw : 0), 0) - kept) * SHIELD.cut * prof.danger * DOME_WORTH - 0.45 * size.cost;
      if (!best || v > best.score) best = { score: v, action: { type: 'shield', unitId: u.id, size: size.id, x, z } };
    }
  }
  return best;
}

// String Loop: the best pair he can tie right now, {score, t} or null. Two foes: what this turn's swings would do twice over (tied first,
// then hit). A foe and somebody of ours who is about to be hit: what comes back. A foe at a wall: a turn it can't come closer.
function stringChoice(state, ctx, prof, u, targets) {
  const care = 0.5 + prof.danger, team = livingUnits(state, u.team).filter((a) => !isProp(a) && !cfgOf(a).isSymbol && cfgOf(a).atk > 0);
  const swings = (f, ap, all) => team.flatMap((a) => {   // all = he hasn't thrown yet, so his own two blows are still there
    const c = cfgOf(a), n = a === u && !all ? swingsLeft(state, a) - 1 : swingsLeft(state, a), d = chebyshev(a, f), far = d > c.range;
    return n > 0 && d <= c.range + (movableTiles(state, a).length ? c.move : 0) ? Array(n).fill({ dmg: previewDamage(state, a, f).normal * (far ? 0.6 : 1), cost: CONFIG.attackCost + (far ? 1 / n : 0) }) : [];
  }).sort((p, q) => q.dmg / q.cost - p.dmg / p.cost).reduce((o, w) => (o.ap >= w.cost ? { ap: o.ap - w.cost, sum: o.sum + w.dmg } : o), { ap, sum: 0 }).sum;
  const memo = new Map(), sum = (f, ap, all = false) => { const k = f.id + ap + all; if (!memo.has(k)) memo.set(k, swings(f, ap, all)); return memo.get(k); };
  const own = swingsLeft(state, u) > 0 && state.ap >= CONFIG.attackCost && attackTargets(state, u).length ? 2.5 : 0;   // v2.229 the throw is one of his two actions: it costs him a blow he could land
  const danger = (a) => { const k = 'd' + a.id; if (!memo.has(k)) memo.set(k, dangerAt(state, ctx, a, a.x, a.z)); return memo.get(k); };
  let best = null;
  for (const t of targets) {
    const a = unitById(state, t.unitId), b = t.to.unitId && unitById(state, t.to.unitId); let v, now = 0;
    if (b && a.team !== u.team && b.team !== u.team) {
      if (a.id > b.id) continue;
      const before = Math.max(sum(a, state.ap, true), sum(b, state.ap, true)), f = sum(a, state.ap - STRING.cost) >= sum(b, state.ap - STRING.cost) ? a : b, m = f === a ? b : a, after = sum(f, state.ap - STRING.cost), extra = Math.min(m.hp, after * STRING.carry);
      const net = (extra + Math.min(f.hp, after) - Math.min(f.hp, before)) * 0.3 + (extra >= m.hp ? 8 : 0);
      if (after <= 0 || net < 1.5 || !team.some((o) => swingsLeft(state, o) > (o === u ? 1 : 0) && attackTargets(state, o).some((w) => (w === a || w === b) && attackScore(state, ctx, prof, o, o, w) > 3))) continue;   // somebody has to be ready to swing right now
      v = net; now = 1;
    } else if (b && a.team !== b.team) {
      if (a.team === u.team) continue;
      v = Math.min(a.hp, Math.min(b.hp, danger(b)) * STRING.carry) * 0.3 * care - 1.2;
    } else if (b) {
      if (a.id > b.id) continue;
      const [w, h] = a.hp < b.hp ? [a, b] : [b, a], d = danger(w);
      v = (d >= w.hp && d * (1 - STRING.split) < w.hp && h.hp > d * STRING.split + danger(h) ? 6 : d * 0.05) * care - 1.6;
    } else {
      const fc = cfgOf(a), reach = team.filter((o) => chebyshev(o, a) > fc.range && chebyshev(o, a) <= fc.move + fc.range);
      if (!reach.length || team.some((o) => chebyshev(o, a) <= fc.range)) continue;
      v = Math.max(...reach.map((o) => previewDamage(state, a, o).normal)) * 0.25 * care - 1;
    }
    if (!now) v -= own;
    if (!best || v + now * 20 > best.score + best.now * 20) best = { score: v, now, t };
  }
  return best;
}

// Ability candidates for one unit: [{score, action}].
function abilityOptions(state, ctx, prof, u) {
  const targets = abilityTargets(state, u);
  if (!targets.length) return [];
  const ab = abilityOf(u), out = [];
  const act = (t) => ({ type: 'ability', unitId: u.id, x: t.x, z: t.z, ...(t.how ? { how: t.how } : {}) });
  if (ab.id === 'fortify') {
    // Worth it when it is about to soak hits and has nothing better to do than hold.
    const danger = dangerAt(state, ctx, u, u.x, u.z) * prof.danger;
    const canHit = attackTargets(state, u).length > 0 && state.ap - ab.cost >= CONFIG.attackCost;
    out.push({ score: danger * 0.12 - 1.5 - (canHit ? 0 : 0.5), action: act(targets[0]) });
  } else if (ab.id === 'regrowth') {
    let v = 0;
    for (const a of livingUnits(state, u.team)) if (a !== u && chebyshev(a, u) === 1) v += Math.min(ab.heal, a.maxHp - a.hp) * (cfgOf(a).isSymbol ? 0.5 : 0.32);
    out.push({ score: v, action: act(targets[0]) });
  } else if (ab.id === 'mend') {   // the spot that does the most good; somebody about to fall counts more
    let best = null;
    for (const t of targets) {
      let v = -1.2;
      for (const a of mendees(state, u, t.x, t.z)) v += Math.min(ab.heal, a.maxHp - a.hp) * (cfgOf(a).isSymbol ? 0.4 : 0.32) * (a.hp < a.maxHp * 0.4 ? 1.25 : 1);
      if (!best || v > best.score) best = { score: v, action: act(t) };
    }
    if (best) out.push(best);
  } else if (ab.kind === 'rain') {   // Arrow Reign: best where they can't leave, or won't want to
    let best = null;
    const ring = ((state.win && state.win.spots) || []).flatMap((p) => p.tiles || []), stuckHere = (f) => !!(f.status && f.status.stun) || !!f.frozen || isRooted(f);
    const likely = (f, area) => (stuckHere(f) ? REIGN.held : cfgOf(f).isSymbol ? REIGN.base : tilesOf(f).some((p) => ring.some((q) => q.x === p.x && q.z === p.z)) ? REIGN.spot : REIGN.stay) * (tilesOf(f).some((p) => area.some((q) => q.x === p.x && q.z === p.z)) ? 1 : 0);
    for (const t of targets) {
      if (t.idle) continue; let v = -REIGN.cost * ab.cost / 3;
      for (const f of ctx.foes) if (!isDome(f)) { const p = likely(f, t.area); if (p) v += hitValue(state, f, ab.dmg) * (isProp(f) ? 0.3 : p) * (rainOn(state, f.team, tilesOf(f)) ? 0.3 : 1); }
      if (!best || v > best.score) best = { score: v, action: act(t) };
    }
    if (best) out.push(best);
  } else if (ab.id === 'aegis') {
    for (const t of targets) {
      const a = unitById(state, t.unitId);
      out.push({ score: dangerAt(state, ctx, a, a.x, a.z) * prof.danger * 0.15 * (cfgOf(a).isSymbol ? 1.5 : 1) - 0.5, action: act(t) });
    }
  } else if (ab.id === 'eruption') {
    for (const t of targets) {
      const main = unitById(state, t.unitId);
      let v = hitValue(state, main, abilityDamage(state, u, main, ab.mult));
      for (const f of ctx.foes) if (f !== main && chebyshev(f, main) === 1) v += hitValue(state, f, Math.round(abilityDamage(state, u, f, ab.mult) * ab.splash));
      out.push({ score: v - 3, action: act(t) });   // 4 AP: must beat roughly two normal attacks
    }
  } else if (ab.id === 'barricade') {
    // Cover: block a ranged foe's line to an ally (the Symbol most of all), or wall off the Symbol from melee.
    const allies = livingUnits(state, u.team).filter((a) => !isProp(a));
    const shooters = ctx.foes.filter((f) => !isProp(f) && cfgOf(f).range > 1 && cfgOf(f).atk > 0);
    const probe = { id: '_probe', type: 'barricade', team: u.team, alive: true, hp: 1, maxHp: 1 };
    for (const t of targets) {
      let v = 0;
      probe.x = t.x; probe.z = t.z; state.units.push(probe);
      for (const f of shooters) for (const a of allies) {
        const d = chebyshev(f, a), r = cfgOf(f).range;
        if (d <= 1 || d > r + 1) continue;          // in range now, or one step from it
        state.units.pop();
        const before = canSee(state, f, a, d);
        state.units.push(probe);
        if (before && !canSee(state, f, a, d)) v += (previewDamage(state, f, a).normal * 0.22 + (cfgOf(a).isSymbol ? 3 : 0)) * (d <= r ? 1 : 0.6);   // damage it saves
      }
      state.units.pop();
      if (ctx.ownSymbol && chebyshev(t, ctx.ownSymbol) === 1 && ctx.guardThreats.length) v += 1.5;
      // Forward cover against the nearest foe that is closing in.
      const near = ctx.foes.filter((f) => !isProp(f) && !cfgOf(f).isSymbol && cfgOf(f).atk > 0 && chebyshev(f, u) <= 4);
      if (near.length && near.some((f) => chebyshev(t, f) < chebyshev(u, f))) v += 0.9;
      out.push({ score: v - 1.3, action: act(t) });
    }
  } else if (ab.kind === 'wall') {
    // Glacier Wall: same idea as the barricade, for a whole 3-tile line. Probe blocks stand in for the wall.
    const allies = livingUnits(state, u.team).filter((a) => !isProp(a));
    const shooters = ctx.foes.filter((f) => !isProp(f) && cfgOf(f).range > 1 && cfgOf(f).atk > 0);
    const near = ctx.foes.filter((f) => !isProp(f) && !cfgOf(f).isSymbol && cfgOf(f).atk > 0 && chebyshev(f, u) <= 4);
    const standing = state.units.some((w) => w.alive && isProp(w) && w.owner === u.id);
    const seen = new Set();
    for (const t of targets) {
      const k = t.cage || t.dir.join(','); if (seen.has(k)) continue; seen.add(k);
      if (t.cage) { out.push({ score: cageValue(state, ctx, prof, u, t) - (standing ? 1.5 : 0), action: act(t) }); continue; }
      let v = linesCut(state, u.team, shooters, allies, t.lane);
      if (ctx.ownSymbol && ctx.guardThreats.length && t.lane.some((p) => chebyshev(p, ctx.ownSymbol) === 1)) v += 1.5;
      // Forward cover: wall blocks standing between u and foes that are closing in.
      for (const f of near) v += 0.7 * t.lane.filter((p) => chebyshev(p, f) < chebyshev(u, f)).length;
      out.push({ score: v - 2 - (standing ? 1.5 : 0), action: act(t) });
    }
  } else if (ab.id === 'stim') {
    // Worth it right before hitting: the ATK gain over the attacks the remaining AP can pay for.
    const tg = attackTargets(state, u), swings = Math.min(2, swingsLeft(state, u), Math.floor((state.ap - ab.cost) / CONFIG.attackCost));
    if (tg.length && swings > 0 && u.hp - stimCost(u) > u.maxHp * 0.3) {
      const best = () => Math.max(...tg.map((t) => attackScore(state, ctx, prof, u, u, t)));
      const plain = best();
      u.status = u.status || {}; u.status.stim = true;
      const boosted = best();
      delete u.status.stim;
      out.push({ score: (boosted - plain) * swings * 0.8 - stimCost(u) * 0.12, action: act(targets[0]) });
    }
  } else if (ab.id === 'mark') {
    // Mark what the team can actually focus this turn (and next): +25% of their hits.
    const hitters = livingUnits(state, u.team).filter((a) => !isProp(a) && cfgOf(a).atk > 0 && !cfgOf(a).isSymbol);
    const swings = Math.floor((state.ap - ab.cost) / CONFIG.attackCost);
    for (const t of targets) {
      const f = unitById(state, t.unitId);
      if (f.status && f.status.mark) continue;
      const dmg = hitters.filter((a) => chebyshev(a, f) <= cfgOf(a).move + cfgOf(a).range).map((a) => previewDamage(state, a, f).normal).sort((a, b) => b - a);
      const now = dmg.slice(0, swings).reduce((n, d) => n + d, 0), later = dmg.slice(0, 2).reduce((n, d) => n + d, 0);
      const bonus = (now + later * 0.5) * (ab.dmgMult - 1);
      const unlocksKill = now < f.hp && now * ab.dmgMult >= f.hp;
      out.push({ score: bonus * 0.45 + (unlocksKill ? 8 : 0) - 1.2, action: act(t) });
    }
  } else if (ab.id === 'lastCall') {
    for (const t of targets) {
      const f = unitById(state, t.unitId);
      out.push({ score: hitValue(state, f, lastCallKills(state, f) ? f.hp : abilityDamage(state, u, f, ab.mult), u, ab) - (ab.again ? 0.1 : 1.6), action: act(t) });
    }
  } else if (ab.kind === 'arc') {
    for (const o of arcOptions(state, u)) {
      const t = targets.find((p) => o.lane.some((q) => q.x === p.x && q.z === p.z) && p.lane.length === o.lane.length && p.lane.every((q, i) => q.x === o.lane[i].x && q.z === o.lane[i].z));
      if (t) out.push({ score: o.foes.reduce((n, f) => n + hitValue(state, f, abilityDamage(state, u, f, ab.mult), u, ab) + (ab.id === 'flameBurst' && !f.burn && !isProp(f) && !cfgOf(f).isSymbol ? FIRE.burn.dmg * FIRE.burn.turns * 0.25 : 0), 0) - 1.6 - (ab.id === 'flameBurst' ? FIRE.heat * (u.hp < u.maxHp * 0.4 ? 0.5 : 0.25) : 0), action: act(t) });
    }
  } else if (ab.id === 'stayBack') {   // v2.199 ice Therma: who can't come closer next turn, or can't get away
    for (const t of targets) {
      const f = unitById(state, t.unitId); let v = hitValue(state, f, abilityDamage(state, u, f, ab.mult), u, ab);
      for (const o of holdList(state, u, f)) {
        const c = cfgOf(o), mine = livingUnits(state, u.team).filter((a) => !isProp(a)), hits = mine.some((a) => chebyshev(a, o) <= c.range), comes = mine.some((a) => chebyshev(a, o) <= c.move + c.range);
        v += hits ? 0.6 : comes ? c.atk * 0.2 : 0.4;
      }
      out.push({ score: v - 1.2, action: act(t) });
    }
  } else if (ab.id === 'horusStrike') {
    for (const t of targets) {
      const f = unitById(state, t.unitId);
      out.push({ score: hitValue(state, f, abilityDamage(state, u, f, ab.mult)) - 1.6, action: act(t) });   // 3 AP, but no counter and no Pile-On
    }
  } else if (ab.id === 'spot') {
    // Spot what the team can hit hardest this turn (or next): the bonus is one extra copy of that hit.
    const hitters = livingUnits(state, u.team).filter((a) => a !== u && !isProp(a) && cfgOf(a).atk > 0 && !cfgOf(a).isSymbol);
    const swings = Math.floor((state.ap - ab.cost) / CONFIG.attackCost);
    for (const t of targets) {
      const f = unitById(state, t.unitId);
      const dmg = hitters.filter((a) => chebyshev(a, f) <= cfgOf(a).move + cfgOf(a).range).map((a) => previewDamage(state, a, f).normal).sort((a, b) => b - a);
      if (!dmg.length) continue;
      const now = swings > 0 ? dmg[0] : 0, rest = dmg.slice(1, swings).reduce((n, d) => n + d, 0);
      const bonus = (now || dmg[0] * 0.5) * (ab.dmgMult - 1);
      const unlocksKill = swings > 0 && now + rest < f.hp && now * ab.dmgMult + rest >= f.hp;
      out.push({ score: Math.min(bonus, f.hp) * 0.45 + (unlocksKill ? 9 : 0) - 1.2, action: act(t) });
    }
  } else if (ab.id === 'offering') {
    for (const t of targets) {
      const a = unitById(state, t.unitId), st = a.status || {};
      let v = Math.min(ab.heal, a.maxHp - a.hp) * (cfgOf(a).isSymbol ? 0.4 : 0.32);
      if (a.frozen || st.stun) v += 6;
      if (a.burn) v += a.burn.dmg * 0.3 * a.burn.turns;
      if (st.mark || st.spot) v += 3;
      if (a.elx && a.elx.by !== a.team) v += 2;
      out.push({ score: v - 0.6, action: act(t) });
    }
  } else if (ab.id === 'waypoint') {
    // Rescue: swap a hurt ally out of danger when the Scout is better placed to soak it.
    for (const t of targets) {
      const a = unitById(state, t.unitId);
      const before = dangerAt(state, ctx, a, a.x, a.z) + dangerAt(state, ctx, u, u.x, u.z) * 0.6;
      const after = dangerAt(state, ctx, a, u.x, u.z) + dangerAt(state, ctx, u, a.x, a.z) * 0.6;
      const hurt = 1 - a.hp / a.maxHp;
      let v = (before - after) * prof.danger * 0.12 * (0.5 + hurt);
      // Assist: drop a hitter that has nothing to hit into the Scout's spot, if it can strike from there this turn.
      if (state.ap - ab.cost >= CONFIG.attackCost && cfgOf(a).atk > 0 && !attackTargets(state, a).length) {
        let best = 0;
        for (const f of attackTargets(state, a, { x: u.x, z: u.z })) best = Math.max(best, attackScore(state, ctx, prof, a, { x: u.x, z: u.z }, f));
        v += best * 0.9;
      }
      out.push({ score: v - 0.9, action: act(t) });
    }
  } else if (ab.id === 'soothe') {   // v2.183 Rafi: what one of them can't do next turn against what the others do harder from now on
    const near = (f) => livingUnits(state, u.team).some((m) => !isProp(m) && chebyshev(m, f) <= cfgOf(f).move + cfgOf(f).range), all = ctx.foes.filter((f) => !isProp(f));
    for (const t of targets) { const f = unitById(state, t.unitId); out.push({ score: (near(f) ? cfgOf(f).atk * 0.22 : 0) * (1 + SOOTHE.anger * (f.fume || 0)) - all.filter((o) => o !== f && (o.fume || 0) < SOOTHE.cap).length * 1.1 - 0.8, action: act(t) }); }
  } else if (ab.id === 'glasses') {   // v2.194 Therma: how much less they hit, or how much more your own do with the AP that is left
    const swings = Math.floor((state.ap - ab.cost) / CONFIG.attackCost), up = (n) => (ab.again ? GLASSES.calm.length - 1 : n + 1);
    for (const t of targets) {
      const pair = t.pair.map((id) => unitById(state, id)); let v = 0;
      if (t.how === 'calm') v = dangerAt(state, ctx, u, u.x, u.z) * 0.25 * (GLASSES.still[up(stillOf(u))] - GLASSES.still[stillOf(u)]);   // v2.205 alone: she talks to herself
      else if (t.how) v = Math.max(0, ...attackTargets(state, u).map((f) => previewDamage(state, u, f).normal)) * (GLASSES.fire[up(fireOf(u))] - GLASSES.fire[fireOf(u)]) * Math.max(0, Math.min(swings, swingsLeft(state, u) - 1)) * 0.5;
      else if (pair[0].team !== u.team) {
        for (const f of pair) if (livingUnits(state, u.team).some((m) => !isProp(m) && chebyshev(m, f) <= cfgOf(f).move + cfgOf(f).range)) v += cfgOf(f).atk * 0.2 * (GLASSES.calm[up(hushOf(f))] - GLASSES.calm[hushOf(f)]);
      } else {
        const gain = pair.map((a) => (attackedOut(state, a) || doneFor(state, a) ? 0 : Math.max(0, ...ctx.foes.filter((f) => !isProp(f) && chebyshev(a, f) <= cfgOf(a).move + cfgOf(a).range).map((f) => previewDamage(state, a, f).normal)) * (GLASSES.fire[up(fireOf(a))] - GLASSES.fire[fireOf(a)]))).sort((a, b) => b - a);
        v = gain.slice(0, swings).reduce((n, g) => n + g, 0) * 0.5;
      }
      if (v > 0) out.push({ score: ab.again ? 20 + v : v - 0.6, action: act(t) });   // free ones first, everybody swings after
    }
  } else if (ab.id === 'cleanse') {   // as good as a knock-out
    for (const t of targets) { const f = unitById(state, t.unitId); out.push({ score: hitValue(state, f, f.hp) - 0.8, action: act(t) }); }
  } else if (ab.id === 'bounty') {   // v2.240 Rio: somebody he is about to shoot, so he can step back after it; a strong or hurt one is worth more
    if (state.ap - ab.cost >= CONFIG.attackCost && swingsLeft(state, u)) for (const t of targets) {
      const f = unitById(state, t.unitId); if (!attackTargets(state, u).includes(f)) continue;
      const v = Math.max(0, ...[previewDamage(state, u, f).normal].map((d) => hitValue(state, f, d))), old = u.contract && unitById(state, u.contract);
      out.push({ score: v + BOUNTY.eager - (old && old.alive ? BOUNTY.change : 0), action: act(t) });
    }
  } else if (ab.id === 'quickDraw') {   // the line most of them would have to cross to get at his people
    const seen = new Set(), dmg = (f) => watchDamage(state, u, f), mine = livingUnits(state, u.team).filter((a) => !isProp(a));
    for (const t of targets) {
      const k = t.dir.join(); if (seen.has(k)) continue; seen.add(k); let best = 0;
      for (const f of ctx.foes) {
        if (isProp(f) || cfgOf(f).isSymbol || t.lane.some((q) => q.x === f.x && q.z === f.z)) continue; const mv = cfgOf(f).move; if (!mv) continue;
        const goal = mine.reduce((a, b) => (chebyshev(b, f) < chebyshev(a, f) ? b : a)), far = chebyshev(goal, f); if (far <= cfgOf(f).range) continue;
        const on = t.lane.filter((q) => chebyshev(q, f) <= mv && chebyshev(q, goal) < far).length; if (on) best = Math.max(best, hitValue(state, f, dmg(f)) * Math.min(0.7, 0.3 + on * 0.12));
      }
      if (best) out.push({ score: best - 0.6, action: act(t) });
    }
  } else if (ab.id === 'hitRun' || ab.id === 'longShot') {
    // v2.41 orphans: Talia's strike comes with a free move (worth a little), Ezra's shot reaches 6 tiles.
    for (const t of targets) {
      const f = unitById(state, t.unitId);
      out.push({ score: hitValue(state, f, abilityDamage(state, u, f, ab.mult)) - (ab.id === 'hitRun' ? 1.2 : 1.6), action: act(t) });
    }
  } else if (ab.id === 'leash') {   // v2.233: at range it is a hit they can't answer, next to them mostly the slow
    for (const t of targets) { const f = unitById(state, t.unitId); out.push({ score: hitValue(state, f, abilityDamage(state, u, f, ab.mult), u, ab) + (cfgOf(f).isSymbol || isProp(f) ? 0 : chebyshev(f, u) > 1 ? 1.2 : 0.3) - 1.2, action: act(t) }); }
  } else if (ab.id === 'cleanSlate') {   // v2.228 Seraphina: a blow that ignores what protects them, or help for a friend
    for (const t of targets) {
      const o = unitById(state, t.unitId);
      if (o.team === u.team) { const heal = Math.min(ab.heal, o.maxHp - o.hp); out.push({ score: heal * 0.32 + (hasAilment(o) ? 4 : 0) - 1.5, action: act(t) }); continue; }
      const ward = o.status && o.status.ward ? Math.min(o.status.ward.hp, 30) : 0;
      out.push({ score: hitValue(state, o, abilityDamage(state, u, { ...o, status: {} }, ab.mult)) + ward * 0.25 + (o.hype ? 2.5 : 0), action: act(t) });
    }
  } else if (ab.id === 'decree') {   // v2.56 field Cleo: hype an ally that can swing this turn
    if (state.ap - ab.cost >= CONFIG.attackCost) for (const t of targets) {
      const a = unitById(state, t.unitId); if (attackedOut(state, a)) continue;
      const ac = cfgOf(a), reach = state.ap - ab.cost >= CONFIG.attackCost + 1 ? ac.move + 1 + ac.range : ac.range;
      let best = 0;
      for (const f of ctx.foes) if (!isProp(f) && chebyshev(a, f) <= reach) best = Math.max(best, previewDamage(state, a, f).normal);
      if (best > 0) out.push({ score: best * 0.25 * 0.6 + 2.2, action: act(t) });
    }
  } else if (ab.id === 'attend') {   // v2.212 First Maiden: her king first, before he swings
    // Free, so always worth it; without a king of her own she picks whoever gets the most out of it.
    const good = (t) => {
      const k = unitById(state, t.unitId), need = kingNeeds(state, u, k);
      return need === 'free' ? 9 : need === 'shield' ? 6 : need === 'heal' ? Math.min(ab.heal, k.maxHp - k.hp) * 0.35 + (k.hp < k.maxHp * 0.4 ? 2 : 0)
        : ctx.foes.some((f) => !isProp(f) && chebyshev(k, f) <= cfgOf(k).move + 1 + cfgOf(k).range) && !attackedOut(state, k) ? cfgOf(k).atk * 0.15 : 0.1;
    };
    out.push({ score: 30, action: act(targets.map((t) => ({ t, v: good(t) })).sort((a, b) => b.v - a.v)[0].t) });
  } else if (ab.id === 'raise') {   // v2.218 Valen: the free tile nearest to a fighter of theirs, sooner the closer they are
    const people = ctx.foes.filter((f) => !isProp(f)); if (!people.length) return out;
    const far = (t) => Math.min(...people.map((f) => chebyshev(t, f) + (cfgOf(f).isSymbol ? 1 : 0))), best = targets.map((t) => ({ t, d: far(t) })).sort((a, b) => a.d - b.d)[0];
    out.push({ score: 5.6 - 0.35 * Math.max(0, best.d - 3), action: act(best.t) });
  } else if (ab.id === 'jam') {
    for (const t of targets) {
      const f = unitById(state, t.unitId), fc = cfgOf(f);
      const skill = fc.ability && f.abilityUsed !== turnStamp(state) ? 2.2 + fc.ability.cost * 0.4 : 0.4;
      out.push({ score: skill + fc.atk * 0.04 - 1.6, action: act(t) });
    }
  } else if (ab.id === 'stringLoop') {
    const o = stringChoice(state, ctx, prof, u, targets), top = () => Math.max(0, ...livingUnits(state, u.team).flatMap((a) => (state.ap >= CONFIG.attackCost ? attackTargets(state, a).map((f) => attackScore(state, ctx, prof, a, a, f)) : [])));
    if (o) out.push({ score: o.now ? o.score + top() : o.score, action: act(o.t) });
  } else if (ab.id === 'holdLine') {
    let v = dangerAt(state, ctx, u, u.x, u.z) * prof.danger * 0.05;
    for (const a of livingUnits(state, u.team)) if (a !== u && !isProp(a) && !cfgOf(a).isSymbol && chebyshev(a, u) === 1) v += dangerAt(state, ctx, a, a.x, a.z) * prof.danger * 0.07;
    const canHit = attackTargets(state, u).length > 0 && state.ap - ab.cost >= CONFIG.attackCost;
    out.push({ score: v - 1.8 - (canHit ? 0.6 : 0), action: act(targets[0]) });
  } else if (ab.id === 'formation') {
    const left = state.ap - ab.cost;
    const v = formationAllies(state, u).filter((a) => abilityOf(a).cost <= left).length * 2.2;
    out.push({ score: v - 1, action: act(targets[0]) });
  } else if (ab.id === 'baton') {
    // v2.101: 4 AP is two normal attacks by anybody on the team, so it has to beat both of them. The stun is only worth
    // much on a foe that would have hit us next turn, and a foe that has just sat out a turn is left alone unless the hit kills (no stun-locking).
    let swing = 0;
    for (const a of livingUnits(state, u.team)) for (const f of attackTargets(state, a)) swing = Math.max(swing, attackScore(state, ctx, prof, a, a, f));
    for (const t of targets) {
      const f = unitById(state, t.unitId), dmg = abilityDamage(state, u, f, ab.mult), fc = cfgOf(f);
      let v = hitValue(state, f, dmg);
      if (dmg < f.hp && !fc.isSymbol && !isProp(f) && !f.frozen && !(f.status && f.status.stun)) {
        const active = livingUnits(state, u.team).some((a) => !isProp(a) && chebyshev(a, f) <= fc.move + fc.range);
        v += stunnedLately(state, f) ? -4 : (2 + fc.atk * 0.25) * (active ? 1 : 0.3);
      }
      out.push({ score: v - Math.max(3.5, swing), action: act(t) });
    }
  } else if (ab.kind === 'slam') {
    const seen = new Set();
    for (const t of targets) {
      if (seen.has(t.dirName)) continue; seen.add(t.dirName);
      const hitIds = new Set(); let v = 0;
      for (const p of t.lane) {
        const w = unitAt(state, p.x, p.z);
        if (!w || w.team === u.team || hitIds.has(w.id)) continue;
        hitIds.add(w.id); v += hitValue(state, w, abilityDamage(state, u, w, ab.power) + 1);
      }
      out.push({ score: v - 3, action: act(t) });   // 4 AP: must beat two normal attacks
    }
  } else if (ab.kind === 'line') {
    const seen = new Set();
    for (const t of targets) {
      const k = t.dir.join(); if (seen.has(k)) continue; seen.add(k);
      let v = 0;
      for (const p of t.lane) {
        const w = unitAt(state, p.x, p.z); if (!w) continue;
        if (ab.id === 'volley') { if (w.team !== u.team) v += hitValue(state, w, abilityDamage(state, u, w, ab.mult)); }
        else if (w.team !== u.team) v += hitValue(state, w, novaDamage(u, w)) * 0.5;   // they get 2 turns to dodge
        else v -= novaDamage(u, w) * (cfgOf(w).isSymbol ? 3 : 0.6);                  // friendly fire
      }
      out.push({ score: v - (ab.id === 'volley' ? 2 : 6), action: act(t.lane[0]) });
    }
  }
  return out;
}

// A counter swap: how a piece on this tile would do against the people it is about to meet, next turn. What it can deal
// (elements, armour and all) against what it has to take, as shares of a life. The bench is compared with who stands there.
function matchup(state, ctx, u) {
  const c = cfgOf(u), foes = ctx.foes.filter((f) => !isProp(f) && !cfgOf(f).isSymbol);
  let give = 0, take = 0;
  for (const f of foes) {
    const fc = cfgOf(f), d = chebyshev(f, u);
    if (c.atk > 0 && d <= c.move + c.range + 1) give = Math.max(give, Math.min(1, previewDamage(state, u, f).normal / f.hp) + 0.01);
    if (fc.atk > 0 && !f.frozen && d <= fc.move + fc.range) take += previewDamage(state, f, u).normal;
  }
  return { give, take: Math.min(1.3, take / u.hp), busy: give > 0 || take > 0 };
}
// Worth of a counter swap; cost = per AP. At the end of a turn the AP left over buys nothing else (`spare`): then only the
// better match-up counts, and it has to be better by at least that much.
export const SUB = { give: 14, take: 16, cost: 1.6, spare: 1.2 };
function subChoices(state, ctx, prof, spare = false) {
  const out = [];
  if (!state.subs) return out;
  for (const u of livingUnits(state, ctx.team)) {
    const list = subOptions(state, u); if (!list.length) continue;
    const now = matchup(state, ctx, u); if (!now.busy) continue;   // nobody near: nothing to counter
    if (spare && u.status && (u.status.fortify || u.status.line || u.status.aegis)) continue;   // it has just braced itself
    const acts = !spare && swingsLeft(state, u) > 0 && attackTargets(state, u).length ? 5 : 0;   // whoever comes in can't act this turn
    for (const b of list) {
      const then = matchup(state, ctx, { ...b, x: u.x, z: u.z, hp: subHp(u, b) });
      out.push({ score: (then.give - now.give) * SUB.give + (now.take - then.take) * SUB.take * (0.4 + prof.danger) - (spare ? 0 : state.subs.cost * SUB.cost) - acts, action: { type: 'sub', unitId: u.id, inId: b.id } });
    }
  }
  return out;
}

// All sensible actions for `team` right now, best first (scores include the profile's noise).
export const BOUNTY = { eager: 0.8, change: 1.2 };   // Rio: how much he wants a contract before he shoots, and what giving one up is worth
const SPREAD = 3;   // big turns: what a second walk by the same piece has to be worth on top
function candidates(state, team, prof, rng) {
  const ctx = buildContext(state, team, prof);
  if (!ctx.foes.length) return [];
  const list = [];
  const consider = (score, action) => list.push({ ...action, score: score + (rng() - 0.5) * 2 * prof.noise });
  const ult = ultOption(state, team);
  if (ult && !(prof.danger > 0 && !swapped(state, team) && outranked(state, ctx.ults, commanderOfTeam(state, team)))) consider(ult.score, ult.action);
  for (const m of auraMoves(state, ctx, prof, team)) consider(m.score, m.action);
  const mu = setUp(state, ctx.ults, prof.danger > 0);
  if (mu) consider(mu.score, mu.action);
  for (const u of livingUnits(state, team)) {
    const c = cfgOf(u);
    if (canSnap(state, u)) {   // London Beak: let go early when there are people to swing at and nobody to finish quietly
      const near = ctx.foes.filter((f) => !isProp(f) && chebyshev(f, u) <= c.move + 1).length;
      const quiet = state.ap >= 3 && ctx.foes.some((f) => chebyshev(f, u) <= c.move + 1 && lastCallKills(state, f));
      if (near && state.ap >= 3 && !quiet) consider(1.5 + near * 1.5, { type: 'snap', unitId: u.id });
    }
    let hit = 0;
    if (canTurn(state, u) && ctx.foes.some((f) => !isProp(f) && chebyshev(f, u) <= CONFIG.monsters[c.turnsInto].move + 2)) consider(28, { type: 'turn', unitId: u.id });   // v2.233 Puffy & Ruffy: somebody to bite (else lastOption, after a run on the pets' quick legs)
    if (state.ap >= hitCost(u) || (u.free && u.free.attack)) {
      for (const t of attackTargets(state, u)) { const v = attackScore(state, ctx, prof, u, u, t); hit = Math.max(hit, v); consider(v, { type: 'attack', attackerId: u.id, defenderId: t.id }); }
    }
    // The next attack ends its turn (two actions, then it is stuck): a quick skill that is worth it, and leaves enough AP for that attack, goes first.
    const last = hit > 0 && swingsLeft(state, u) === 1, ab = last && abilityOf(u);
    // Therma alone fires herself up BEFORE she swings, if that doesn't cost her a swing.
    const spare = (c2) => hit > 0 && swingsLeft(state, u) > 0 && Math.min(swingsLeft(state, u) - 1, Math.floor((state.ap - c2) / CONFIG.attackCost)) >= Math.min(swingsLeft(state, u), Math.floor(state.ap / CONFIG.attackCost));
    for (const o of abilityOptions(state, ctx, prof, u)) consider(o.score + (o.action.how === 'fire' && o.score >= 0.4 && spare(abilityOf(u).cost) ? hit : 0) + (ab && ab.quick && o.score >= 0.4 && state.ap >= ab.cost + CONFIG.attackCost ? hit : 0), o.action);
    if (c.ability2) for (const o of second(u, () => abilityOptions(state, ctx, prof, u))) consider(o.score, { ...o.action, how: 's2' });
    if (c.shield) { const o = shieldChoice(state, ctx, prof, u); if (o) consider(o.score, o.action); }
    if (c.isSymbol && terrainAt(state, u.x, u.z) !== 'Lava' && !rainOn(state, team, tilesOf(u))) continue;   // the king only moves to escape lava or arrows
    const here = positionValue(state, ctx, prof, u, u.x, u.z, state.ap);
    const freeMove = !!(u.free && u.free.move);   // Last March: the move costs nothing
    const aimed = !!laneShot(state, u, ctx.allTiles || (ctx.allTiles = Array.from({ length: SIZE * SIZE }, (_, i) => ({ x: i % SIZE, z: Math.floor(i / SIZE) })))), paths = aimed ? reachable(state, u) : null;   // v2.240 Quick-Draw: what a walk through his line costs
    const shot = (m) => { const sp = paths.special.get(m.x + ',' + m.z), w = laneShot(state, u, (sp ? sp.path : paths.paths.get(m.x + ',' + m.z)) || [m]); return w ? hitValue(state, u, watchDamage(state, w.by, u)) * 0.7 : 0; };
    const again = state.big && u.movedAt === turnStamp(state) ? SPREAD : 0;   // big turns: everybody gets a go before somebody runs twice
    for (const m of movableTiles(state, u)) {
      const cost = freeMove ? 0 : m.cost;
      const there = positionValue(state, ctx, prof, u, m.x, m.z, state.ap - cost);
      consider(there - here - 0.25 * cost - again - (aimed ? shot(m) : 0), { type: 'move', unitId: u.id, x: m.x, z: m.z });
    }
  }
  for (const o of subChoices(state, ctx, prof)) consider(o.score, o.action);
  return list.filter((c) => c.score >= 0.4).sort((a, b) => b.score - a.score);
}

function greedyAction(state, team, prof, rng) {
  let best = null;
  for (const c of candidates(state, team, prof, rng)) { best = c; break; }
  return best || lastOption(state, team) || spareSub(state, team, prof) || { type: 'end' };
}
// Nothing else to do: a quick sub with the AP that would go to waste.
function spareSub(state, team, prof) {
  if (!state.subs || state.ap < state.subs.cost) return null;
  const best = subChoices(state, buildContext(state, team, prof), prof, true).sort((a, b) => b.score - a.score)[0];
  return best && best.score >= SUB.spare ? best.action : null;
}

/* ---------------- commander ULTs (v2.12) ---------------- */
const monsters = (state, team) => livingUnits(state, team).filter((u) => !cfgOf(u).isSymbol && !isProp(u));
// Foes that could reach and hit `u` next turn (rough: move + range, ignoring terrain).
const threatened = (state, team, u) => monsters(state, opposing(team)).some((f) => chebyshev(f, u) <= cfgOf(f).move + cfgOf(f).range + 1);
const turnStart = (state, team) => state.ap >= apMaxOf(state, team);
// Score for using the ULT now, or null. Fogfall is handled separately, at the end of the turn.
function ultOption(state, team) {
  if (!ultReady(state, team)) return null;
  if (swapped(state, team)) return dropOption(state, team);
  if (ultDef(state, team).id === 'humanDrug') return drugOption(state, team);
  const id = commanderOfTeam(state, team), mine = monsters(state, team), foes = monsters(state, opposing(team));
  if (id === 'therma') return glassesBest(state, team);
  if (id === 'kael') return waveBest(state, team);
  if (id === 'orphan') {
    // Architect's Ward at the start of a turn when two or more of ours are about to be hit.
    if (turnStart(state, team) && mine.filter((u) => threatened(state, team, u)).length >= 2) return { score: 55, action: { type: 'ult' } };
    return null;
  }
  if (id === 'seraphina') return slamBest(state, team);
  if (id === 'uplink') {
    // Double AP is best spent at the start of a turn with foes close enough to fight.
    if (turnStart(state, team) && mine.some((u) => threatened(state, team, u))) return { score: 60, action: { type: 'ult' } };
  } else if (id === 'march') {
    if (turnStart(state, team) && mine.length >= 2 && mine.some((u) => threatened(state, team, u))) return { score: 60, action: { type: 'ult' } };
  } else if (id === 'cleo') {
    const best = rewriteBest(state, team);
    if (best && best.v >= 10) return { score: 20 + best.v / 2, action: { type: 'ult', target: best.target } };
  } else if (id === 'solar') {
    let best = null;
    for (const { z } of ultTargets(state, team)) {
      const v = sandsVictims(state, team, z);
      let sc = 0;
      for (const f of v) {
        const dmg = Math.min(f.hp, CMD.sandsHit), burn = Math.min(Math.max(0, f.hp - dmg), CMD.sandsBurn * CMD.sandsTurns);
        sc += dmg + 0.6 * burn + (f.hp <= CMD.sandsHit ? 25 : 0) + (cfgOf(f).isSymbol ? 12 : 0);
      }
      if (v.length && (!best || sc > best.sc)) best = { z, sc, n: v.length };
    }
    // Worth it on 2+ victims, a kill, or a late game; never wasted on a single scratch.
    if (best && (best.n >= 2 || best.sc >= 45 || (foes.length <= 2 && best.sc >= 30))) return { score: 20 + best.sc / 2, action: { type: 'ult', target: { z: best.z } } };
  } else if (id === 'phattra') {
    // Life-Break at the start of a turn: freeze the foe that threatens most (a Knight we want to hit without
    // its counter, a charging Nova, a big hitter in reach). v2.39: Commanders can't be frozen any more.
    if (!turnStart(state, team)) return null;
    const ours = livingUnits(state, team);
    let best = null;
    for (const { unitId } of ultTargets(state, team)) {
      const f = unitById(state, unitId), c = cfgOf(f);
      let v = 0;
      if (ours.some((u) => chebyshev(f, u) <= c.move + c.range + 1)) {
        v = c.atk + (c.counter ? 12 : 0) + (c.parries ? 6 : 0) + (f.status && f.status.charge ? 40 : 0) + (f.hp < f.maxHp * 0.4 ? -6 : 0);
      }
      if (v > 0 && (!best || v > best.v)) best = { v, unitId };
    }
    if (best && best.v >= 20) return { score: 40 + best.v / 2, action: { type: 'ult', target: { unitId: best.unitId } } };
  } else if (id === 'grace') {
    const fallen = ultTargets(state, team).map((t) => unitById(state, t.unitId));
    if (fallen.length && turnStart(state, team)) {
      fallen.sort((a, b) => cfgOf(b).atk * b.maxHp - cfgOf(a).atk * a.maxHp);
      return { score: 60, action: { type: 'ult', target: { unitId: fallen[0].id } } };
    }
  }
  return null;
}
// Human Drug (fielded Therma): at the start of a turn, when enough people are in earshot to talk to.
function drugOption(state, team) {
  if (!turnStart(state, team)) return null;
  const me = fieldLeader(state, team), near = (u) => chebyshev(u, me) <= GLASSES.ult.range, foes = monsters(state, opposing(team)).filter((f) => !fogged(state, f)), mine = monsters(state, team).filter((u) => u !== me);
  const inReach = (a, b) => chebyshev(a, b) <= cfgOf(a).move + cfgOf(a).range;
  const calm = foes.filter((f) => near(f) && [me, ...mine].some((m) => inReach(f, m))).length, fire = mine.filter((u) => near(u) && foes.some((f) => inReach(u, f))).length;
  return calm + fire >= Math.min(4, foes.length + mine.length) ? { score: 60, action: { type: 'ult' } } : null;
}
// Found ULTs (ultDrops.js): when a computer that plays your side (auto play, sims) goes for it. A person will do better.
function dropOption(state, team) {
  const def = ultDef(state, team), opp = opposing(team), mine = monsters(state, team), foes = livingUnits(state, opp).filter((f) => !isProp(f) && !fogged(state, f));
  const fighters = foes.filter((f) => !cfgOf(f).isSymbol), start = turnStart(state, team), inReach = (u, f) => chebyshev(f, u) <= cfgOf(u).move + cfgOf(u).range;
  const swingers = mine.filter((u) => fighters.some((f) => inReach(u, f))), scared = mine.filter((u) => threatened(state, team, u)), me = medicPiece(state, team);
  const go = (score, target) => ({ score, action: { type: 'ult', ...(target ? { target } : {}) } });
  const big = (f) => cfgOf(f).atk * f.maxHp, need = Math.min(2, mine.length);
  if (def.kind === 'row' || def.effect === 'ink') {
    let best = null;
    for (const t of ultTargets(state, team)) {
      if (ultDodged(state, team, t)) continue;
      const v = def.kind === 'row' ? sandsVictims(state, team, t.z) : ultAreaVictims(state, team, t), sc = v.reduce((n, f) => n + Math.min(f.hp, def.dmg) + (f.hp <= def.dmg ? 25 : 0) + (def.effect === 'ink' ? 8 : 0), 0);
      if (v.length && (!best || sc > best.sc)) best = { sc, t };
    }
    return best && best.sc >= Math.min(30, fighters.length * 14) ? go(20 + best.sc / 2, best.t) : null;
  }
  if (def.id === 'closingTime') { const v = fighters.filter((f) => doomedBy(state, team, f, def.under)); return v.length >= 2 || (v.length && v[0].hp > 12) ? go(60 + v.length * 10) : null; }
  if (!start || def.id === 'quotaDome') return null;   // where a dome goes: domePlan.js
  if (def.id === 'curfew') {
    let best = null;
    for (const t of ultTargets(state, team)) { const v = ultAreaVictims(state, team, { ...t, size: def.size, effect: 'calm' }).reduce((n, f) => n + (mine.some((m) => chebyshev(m, f) <= cfgOf(f).move + cfgOf(f).range + 1) ? cfgOf(f).atk : 0), 0); if (!best || v > best.v) best = { v, t }; }
    return best && best.v >= 38 ? go(30 + best.v / 3, best.t) : null;
  }
  if (def.id === 'tombSeal') {
    const list = ultTargets(state, team).map((t) => unitById(state, t.unitId)).filter((f) => mine.some((m) => chebyshev(m, f) <= cfgOf(f).move + cfgOf(f).range + 1)).sort((a, b) => big(b) - big(a));
    return list.length ? go(50, { unitId: list[0].id }) : null;
  }
  if (def.id === 'resurrection') { const list = ultTargets(state, team).map((t) => unitById(state, t.unitId)).sort((a, b) => big(b) - big(a)); return list.length ? go(60, { unitId: list[0].id }) : null; }
  if (def.id === 'lastMarch' || def.id === 'rally') return swingers.length >= need ? go(60) : null;
  if (def.id === 'stolenMinute' || def.id === 'treeAura') return scared.length >= need && (def.id !== 'treeAura' || mine.filter((u) => chebyshev(u, me) <= def.r + 1).length >= need) ? go(50) : null;
  if (def.id === 'whiteAura') return mine.filter((u) => u.hp < u.maxHp * 0.75).length >= need || (mine.length === 1 && mine[0].hp < mine[0].maxHp * 0.6) ? go(50) : null;
  if (def.id === 'fireAura') return fighters.some((f) => chebyshev(f, me) <= 5) ? go(45) : null;
  return null;
}
// White / Fire Aura: the commander's own piece walks. White goes to the hurt, Fire goes for somebody to hit.
function auraMoves(state, ctx, prof, team) {
  if (!swapped(state, team)) return [];
  const me = medicPiece(state, team), white = me && medicOf(state, me); if (!me || !me.alive || !cfgOf(me).isSymbol || !(white || me.solo)) return [];
  const heals = (p) => livingUnits(state, team).reduce((n, u) => n + (u !== me && !isProp(u) && chebyshev(u, p) <= white.r ? Math.min(white.heal, u.maxHp - u.hp) : 0), 0) * 0.3;
  const swing = (p) => Math.max(0, ...attackTargets(state, me, p).map((t) => attackScore(state, ctx, prof, me, p, t))), worth = (p) => (white ? heals(p) : swing(p) * 0.8) - dangerAt(state, ctx, me, p.x, p.z) * prof.danger * 0.06;
  const here = worth(me);
  return movableTiles(state, me).filter((m) => white || state.ap - m.cost >= CONFIG.attackCost).map((m) => ({ score: worth(m) - here - 0.25 * m.cost, action: { type: 'move', unitId: me.id, x: m.x, z: m.z } }));
}
// Rewrite the Quota (v2.33): try every square, size and element at the start of a turn; value = how much the
// element matchups between nearby units swing our way (weighted by ATK). Wings are left to the player.
function rewriteBest(state, team) {
  if (!turnStart(state, team)) return null;
  const opp = opposing(team), mine = monsters(state, team), foes = monsters(state, opp).filter((f) => !fogged(state, f));
  const pairs = [];
  for (const a of mine) for (const f of foes) {
    if (chebyshev(a, f) <= cfgOf(a).move + cfgOf(a).range + 1) pairs.push([a, f, cfgOf(a).atk]);
    if (chebyshev(a, f) <= cfgOf(f).move + cfgOf(f).range + 1) pairs.push([f, a, -cfgOf(f).atk]);
  }
  if (!pairs.length) return null;
  const boost = (x) => (x.elx && x.elx.by === x.team ? 1 + CMD.rewriteAtk : 1);
  const adv = () => pairs.reduce((n, [x, y, w]) => n + elementalMultiplier(x, y) * boost(x) * w, 0);
  const base = adv();
  let best = null;
  const seen = new Set();
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) for (const size of [1, 2, 3].filter((n) => n <= ultMaxSize(state, team))) {
    const caught = rewriteVictims(state, team, x, z, size);
    if (!caught.length) continue;
    const k = caught.map((u) => u.id).sort().join('|'); if (seen.has(k)) continue; seen.add(k);
    const saved = caught.map((u) => u.elx);
    for (const el of CMD.rewriteEls) {
      for (const u of caught) u.elx = { el, by: team, turns: 2 };
      const v = adv() - base;
      if (!best || v > best.v + 1e-9) best = { v, target: { x, z, size, effect: 'element', el } };
    }
    caught.forEach((u, i) => { if (saved[i]) u.elx = saved[i]; else delete u.elx; });
  }
  return best;
}
// v2.39 Therma's Glasses Off at the start of a turn: CALM the 3x3 whose enemies threaten us most, or HYPE the
// 3x3 holding the most of our attackers in reach of a foe.
function glassesBest(state, team) {
  if (!turnStart(state, team)) return null;
  const opp = opposing(team), mine = monsters(state, team), foes = monsters(state, opp).filter((f) => !fogged(state, f));
  let best = null;
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) for (const effect of ['calm', 'hype']) {
    const t = { x, z, size: 3, effect };
    let v = 0;
    for (const u of ultAreaVictims(state, team, t)) {
      const c = cfgOf(u);
      if (effect === 'calm') v += mine.some((m) => chebyshev(m, u) <= c.move + c.range + 1) ? c.atk * 0.9 : 0;
      else v += foes.some((f) => chebyshev(f, u) <= c.move + c.range + 1) ? c.atk * 0.6 : 0;
    }
    if (!best || v > best.v) best = { v, t };
  }
  return best && best.v >= 30 ? { score: 20 + best.v / 2, action: { type: 'ult', target: best.t } } : null;
}
// v2.39 Kael's Crimson Wave: the + cross that hurts the most, worth it on 2+ victims or a kill.
function waveBest(state, team) {
  const dmg = waveDamage(state, team);
  let best = null;
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
    const v = ultAreaVictims(state, team, { x, z, effect: 'wave' });
    if (!v.length) continue;
    let sc = 0;
    for (const f of v) sc += Math.min(f.hp, dmg) + (f.hp <= dmg ? 25 : 0);
    if (!best || sc > best.sc) best = { sc, n: v.length, x, z };
  }
  if (best && (best.n >= 2 || best.sc >= 40) && (dmg >= 18 || best.sc >= 40)) return { score: 20 + best.sc / 2, action: { type: 'ult', target: { x: best.x, z: best.z } } };
  return null;
}
// v2.243 Seraphina's jump slam from the base: the 3x3 where it hurts most and stops the most.
function slamBest(state, team) {
  const dmg = ultDef(state, team).dmg, R = { mine: livingUnits(state, team).filter((u) => !isProp(u)) }; let best = null;
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
    let v = 0; for (const f of ultAreaVictims(state, team, { x, z, size: 3, effect: 'slam' })) v += Math.min(f.hp, dmg) + (f.hp <= dmg ? 25 : stopWorth(state, R, f));
    if (v && (!best || v > best.v)) best = { v, x, z };
  }
  return best && best.v >= 44 ? { score: 20 + best.v / 2, action: { type: 'ult', target: { x: best.x, z: best.z } } } : null;
}
// ULTs that are cast as the last thing in a turn: the Golem's grove, once everybody has gathered in it (ultSense.js), and
// the old Fogfall, when the Commander or 2+ monsters are in reach.
function lastOption(state, team) {
  const pet = livingUnits(state, team).find((u) => canTurn(state, u)); if (pet) return { type: 'turn', unitId: pet.id };   // free, and nobody wants to be a kitten in their turn
  if (mUltReady(state, team)) { const ctx = buildContext(state, team, DIFFICULTY.normal), grove = lastCast(state, ctx.ults); if (grove) return grove; }
  if ((swapped(state, team) ? swapped(state, team) !== 'steamCurtain' : commanderOfTeam(state, team) !== 'mist') || !ultReady(state, team)) return null;
  const sym = symbolOf(state, team), mine = monsters(state, team);
  const atRisk = mine.filter((u) => threatened(state, team, u) && u.hp < u.maxHp * 0.7).length;
  if ((sym && threatened(state, team, sym) && sym.hp < sym.maxHp * 0.75) || atRisk >= 2 || (mine.length && mine.every((u) => threatened(state, team, u)) && mine.length <= 2)) return { type: 'ult' };
  return null;
}

// v2.220 (Justin 2026-12-30: "Valen could have definitely killed my boss but didn't"): before anything else, can this team win the fight right
// now? Whose fall ends it = the other commander, or the one a story fight says has to stay standing (goal.keep), if
// that fight has `fatal: true` (Therma against Valen; London Beak doesn't: Justin calls that fight perfect as it is).
// The step-by-step planner above only sees one blow at a time, so it used to spread two blows that together would have been the win.
// Everybody who can get there swings at that one person; the plan is played on a copy first (no crits), and only a sure win is started.
export const KILLER = { on: true };
const noLuck = () => 0.5;
const fallWins = (s, team) => livingUnits(s, opposing(team)).filter((u) => cfgOf(u).isSymbol || (s.goal && s.goal.fatal && u.type === s.goal.keep));
// The cheapest way for u to hit t: from where it stands, or after one walk. {x, z, walk (AP), dmg} or null.
function wayToHit(s, u, t) {
  const aim = (x, z) => attackTargets(s, u, { x, z }).includes(t);
  const at = (x, z, walk) => ({ x, z, walk, dmg: previewDamage(s, u, t, { attackerAt: { type: u.type, x, z } }).normal });
  if (aim(u.x, u.z)) return at(u.x, u.z, 0);
  let best = null;
  for (const m of movableTiles(s, u)) { const c = u.free && u.free.move ? 0 : m.cost; if (!m.slide && (!best || c < best.c) && aim(m.x, m.z)) best = { x: m.x, z: m.z, c }; }
  return best && at(best.x, best.z, best.c);
}
const freeHit = (u) => !!(u.free && u.free.attack);
const blows = (s, u, ap) => Math.min(swingsLeft(s, u), Math.floor(ap / hitCost(u)) + (freeHit(u) ? 1 : 0));
const orders = (l) => (l.length < 2 ? [l] : l.flatMap((a, i) => orders(l.filter((_, k) => k !== i)).map((r) => [a, ...r])));
export function winningBlow(state, team) {
  for (const t of fallWins(state, team)) {
    const c0 = (u) => cfgOf(u), near = livingUnits(state, team).filter((u) => !isProp(u) && c0(u).atk > 0 && (!c0(u).isSymbol || u.solo) && chebyshev(u, t) <= c0(u).move * 2 + c0(u).range);
    if (!near.length) continue;
    const list = near.map((u) => ({ u, w: wayToHit(state, u, t) })).filter((o) => o.w && o.w.dmg > 0);
    const most = list.reduce((n, o) => n + o.w.dmg * Math.max(0, blows(state, o.u, state.ap - o.w.walk)), 0);
    if (most < lifeLeft(null, t)) continue;
    // the ones who hit hardest for their AP, up to four, in every order
    const top = list.sort((a, b) => (freeHit(b.u) - freeHit(a.u)) || b.w.dmg / (hitCost(b.u) + b.w.walk / 2) - a.w.dmg / (hitCost(a.u) + a.w.walk / 2)).slice(0, 4).map((o) => o.u.id);
    for (const order of orders(top)) {
      const s = cloneState(state); let first = null;
      for (const id of order) {
        for (let n = 0; n < 4 && !s.winner; n++) {
          const u = unitById(s, id), v = unitById(s, t.id), w = u.alive && v.alive && wayToHit(s, u, v);
          if (!w || !(blows(s, u, s.ap - w.walk) > 0)) break;
          const a = w.x === u.x && w.z === u.z ? { type: 'attack', attackerId: id, defenderId: t.id } : { type: 'move', unitId: id, x: w.x, z: w.z };
          if (!(a.type === 'move' ? performMove(s, u, w.x, w.z) : performAttack(s, u, v, noLuck))) break;
          first = first || a;
        }
        if (s.winner) break;
      }
      useBoard(state);
      if (s.winner === team) return first;
    }
  }
  return null;
}

// level = 'easy' | 'normal' | 'hard', or numbers of your own like the ones in DIFFICULTY (foresight.js tries several)
// This KO would end the fight: their last fighter, or the last one a KO mode asks for.
const lastOne = (s, t) => (s.goal && (s.goal.prey || (s.goal.fatal && KILLER.on)) && t.type === s.goal.keep) || (s.goal && s.goal.kind === 'beat' && t.type === s.goal.who) || monstersLeft(s, t.team) === 1 || !!(s.win && winModeOf(s).deaths && !isProp(t) && s.win.score[opposing(t.team)] >= s.win.need - 1);
// v2.217 Valen and his dead (deadCall.js): the ULT when it is worth it, a skeleton, then the skeletons' own free walks and hits.
function deadStep(state, team) {
  const c = callerOf(state, team);
  if (c && recallReady(state, c) && worthCalling(fallenOf(state, team), isBones)) return { type: 'recall', unitId: c.id };
  if (c && cfgOf(c).bones && !bonesBlocked(state, c)) return { type: 'bones', unitId: c.id };
  return boneStep(state, team);
}
// The next thing one of the skeletons does by itself, or null: hit the weakest in reach, else walk toward the nearest foe.
export function boneStep(state, team) {
  useBoard(state); const medic = team === 'enemy' && MEDIC.on && medicSeen(state), first = (f) => (f === medic ? -500 : f.hp);
  for (const u of livingUnits(state, team)) {
    if (!isBones(u) || !u.free) continue;
    const foes = attackTargets(state, u).filter((f) => !isProp(f));
    if (u.free.attack && foes.length) return { type: 'attack', attackerId: u.id, defenderId: foes.sort((a, b) => first(a) - first(b))[0].id };
    if (!u.free.move) continue;
    const all = livingUnits(state, opposing(team)).filter((f) => !isProp(f) && !fogged(state, f) && !beyond(u, f)); if (!all.length) continue;
    let best = null, bd = Infinity;
    for (const f of all) {
      const field = distanceField(state, u.type, f), d = (x, z) => { const v = field.get(key(x, z)); return (v === undefined ? 99 : v) + (cfgOf(f).isSymbol ? 0.5 : 0) + f.hp / 1000 - (f === medic ? 2 : 0); };
      const here = d(u.x, u.z); for (const t of movableTiles(state, u)) if (!t.slide && d(t.x, t.z) < Math.min(bd, here)) { bd = d(t.x, t.z); best = t; } if (here < bd) { bd = here; best = null; }
    }
    if (best) return { type: 'move', unitId: u.id, x: best.x, z: best.z };
  }
  return null;
}
// Out of AP: a skill that costs nothing still goes (Raise the Dead, First Maiden's lantern).
function freeSkill(state, team) {
  let ctx = null, best = null;
  for (const u of livingUnits(state, team)) {
    const ab = abilityOf(u); if (!ab || ab.cost > 0 || abilityBlocked(state, u)) continue;
    ctx = ctx || buildContext(state, team, DIFFICULTY.normal);
    for (const o of abilityOptions(state, ctx, DIFFICULTY.normal, u)) if (o.score > 0 && (!best || o.score > best.score)) best = o;
  }
  return best && best.action;
}
// v2.232 the boss is worn down and only goal.hero's Art Cleanse goes on from here: use it, or walk to where she can.
function washStep(s) {
  const h = livingUnits(s, 'player').find((u) => u.type === s.goal.hero), b = h && s.units.find((u) => u.alive && u.type === s.goal.who); if (!b) return null;
  if (!abilityBlocked(s, h) && abilityTargets(s, h).some((t) => t.unitId === b.id)) return { type: 'ability', unitId: h.id, x: b.x, z: b.z };
  const d = chebyshev(h, b), m = movableTiles(s, h).filter((t) => chebyshev(t, b) < d).sort((p, q) => chebyshev(p, b) - chebyshev(q, b) || p.cost - q.cost)[0];
  return m ? { type: 'move', unitId: h.id, x: m.x, z: m.z } : null;
}
// a boss you have to tie up (wrapBoss.js), for auto play and the sims: get the downed ones back up, Kwame ties, Seraphina cleanses in the window.
const nearer = (s, u, to, fit = () => true) => {
  const d = chebyshev(u, to), cost = (t) => (s.tell && s.tell.tiles.some((q) => q.x === t.x && q.z === t.z) ? 4 : 0) + chebyshev(t, to) * 2 + t.cost * 0.5;
  const m = movableTiles(s, u).filter((t) => !t.slide && (chebyshev(t, to) < d || fit(t))).sort((p, q) => (fit(q) - fit(p)) || cost(p) - cost(q))[0]; return m ? { type: 'move', unitId: u.id, x: m.x, z: m.z } : null;
};
function wrapStep(s) {
  const mine = livingUnits(s, 'player'), b = s.units.find((u) => u.alive && wrapOf(s, u)); if (!b) return null;
  const lie = downedOf(s, 'player').sort((p, q) => (s.goal.needs || []).includes(q.type) - (s.goal.needs || []).includes(p.type));
  for (const h of lie.length ? mine : []) {
    const ab = abilityOf(h); if (!ab || !ab.heal || h.abilityUsed === s.turnNumber + ':player' && ab.once) continue;
    for (const o of lie) {
      const t = abilityTargets(s, h).find((q) => q.unitId === o.id || (q.area && q.area.some((k) => k.x === o.x && k.z === o.z))); if (t) return { type: 'ability', unitId: h.id, x: t.x, z: t.z };
      if (!abilityBlocked(s, h) && s.ap > ab.cost) { const far = ab.range + (ab.radius || 0), m = chebyshev(h, o) > far && nearer(s, h, o, (q) => chebyshev(q, o) === far); if (m) return m; }
    }
  }
  const sera = mine.find((u) => (abilityOf(u) || {}).id === 'cleanse');
  if (sera && washable(s, b) && !abilityBlocked(s, sera)) {
    if (abilityTargets(s, sera).some((t) => t.unitId === b.id)) return { type: 'ability', unitId: sera.id, x: b.x, z: b.z };
    if (s.ap > abilityOf(sera).cost) { const m = nearer(s, sera, b); if (m) return m; }
  }
  const k = !(s.goal.bound > 0) && mine.find((u) => (abilityOf(u) || {}).id === 'stringLoop');
  if (k && !abilityBlocked(s, k)) {
    const w = abilityTargets(s, k).filter((t) => t.unitId === b.id), worth = (t) => (t.how[0] === 't' ? 3 : (unitById(s, t.to.unitId) || {}).team === 'enemy' ? 1 : t.to.unitId === k.id ? 2 : 0);
    if (w.length) { const t = w.sort((p, q) => worth(q) - worth(p))[0]; return { type: 'ability', unitId: k.id, x: t.x, z: t.z, how: t.how }; }
    const m = chebyshev(k, b) > abilityOf(k).range && nearer(s, k, b, (q) => chebyshev(q, b) === abilityOf(k).range); if (m) return m;
  }
  return null;
}
export function planAction(state, team, level = 'normal', rng = Math.random, style = null) {
  useBoard(state);
  if (state.winner || state.turn !== team) return { type: 'end' };
  if (KILLER.on && level !== 'easy') { const win = winningBlow(state, team); if (win) return win; }
  if (team === 'player' && wantsCleanse(state)) { const c = washStep(state); if (c) return c; }
  if (team === 'player' && state.goal && state.goal.wrap && state.ap > 0) { const c = wrapStep(state); if (c) return c; }
  const dead = deadStep(state, team); if (dead) return dead;   // skeletons walk and hit for free, so also with no AP left
  const freeLeft = livingUnits(state, team).some((u) => u.free && (u.free.move || (u.free.attack && attackTargets(state, u).length)));
  if (state.ap <= 0 && !freeLeft) return freeSkill(state, team) || lastOption(state, team) || { type: 'end' };
  const prof = { ...(typeof level === 'object' ? level : DIFFICULTY[level] || DIFFICULTY.normal), style };
  return greedyAction(state, team, prof, rng);
}
