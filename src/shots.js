// Capsule Coliseum v2.27 — ranger shot minigames (pure, no DOM). The UI players are in timing.js SHOTS.
//
// Every style ends in the same result: 'miss' | 'green' (CRITICAL) | 'gold' (BULLSEYE), so damage bonuses, the AI
// and the sims never change. A monster picks its style with `shot: '<id>'` in rules.js CLASSES (default 'bar').
//
// HOW TO ADD A STYLE
//   1. Add an entry to SHOT_STYLES below: name (badge text), how (one line for players), status 'live' | 'standby',
//      tough (true = the plan uses the defender's DEF vs the attacker's ATK), plan(atk, def, acc, rng) -> plan object.
//   2. Add a player with the same id to SHOTS in timing.js: (plan, sub) => Promise<'miss'|'green'|'gold'>.
//   3. To give it to a monster: `shot: '<id>'` + skillTag = its name in rules.js CLASSES.
// Try any style in dev mode (?dev): the DEV SHOT button on the menu forces it for every player ranger.
//
// Common knobs: acc (0-1, from the ranger's aim profile) = how forgiving; r = DEF / ATK = how tough the target is.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tough = (atk, def) => clamp(def / Math.max(1, atk), 0.3, 1.7);

// Green/gold zones for one bar shot, as fractions of the bar. Higher accuracy = wider and closer to the centre;
// lower accuracy = narrower and the zone jumps around more from shot to shot.
export function aimZone(acc = 0.6, rng = Math.random) {
  const gw = 0.14 + 0.2 * acc, kw = 0.03 + 0.05 * acc;
  const spread = (1 - acc) * 0.7;
  let c = 0.5 + (rng() - 0.5) * spread;
  c = Math.max(0.1 + gw / 2, Math.min(0.92 - gw / 2, c));
  return { green: [c - gw / 2, c + gw / 2], gold: [c - kw / 2, c + kw / 2] };
}
// A fraction f (0-1) against a {green, gold} zone.
export function zoneResult(f, z) {
  if (f >= z.gold[0] && f <= z.gold[1]) return 'gold';
  if (f >= z.green[0] && f <= z.green[1]) return 'green';
  return 'miss';
}

// Duck Shoot: target count from DEF vs ATK (3-7). Low acc = smaller, shorter-lived targets that pop up faster and
// drift further (v2.26.1, Justin: too easy, low accuracy should be harder). acc .75 ≈ 61 px / 755 ms / 35 px drift;
// acc .4 ≈ 48 px / 580 ms / 84 px drift.
export function duckPlan(atk, def, acc = 0.6) {
  const r = def / Math.max(1, atk);
  const n = Math.max(3, Math.min(7, Math.round(2 + 3 * r)));
  return { n, life: Math.round(380 + 500 * acc), gap: Math.round(220 + 220 * acc), size: Math.round(34 + 36 * acc), drift: Math.round(140 * (1 - acc)) };
}
// Every target = gold, 75%+ = green, fewer = miss. Each stray tap (misfire) cancels a hit.
export function duckResult(hits, n, strays = 0) {
  const h = hits - strays;
  if (h >= n) return 'gold';
  return h >= Math.ceil(n * 0.75) ? 'green' : 'miss';
}

// Lock-On Ring (standby): a ring shrinks from 3x onto the target circle; tap when they line up (fraction `at` of
// the time). Tougher foes = faster ring; low acc = thinner window.
export function ringPlan(atk, def, acc = 0.6) {
  const r = tough(atk, def), at = 0.72;
  const g = 0.035 + 0.07 * acc, k = 0.01 + 0.018 * acc;
  return { ms: Math.round(1250 - 260 * r), at, start: 3, green: [at - g, at + g], gold: [at - k, at + k] };
}

// Draw & Release (live on Rio): hold to draw, let go in the green near the top. The meter fills in `ms`; past the top
// the shot misfires (auto-release at full = miss). Tougher foes = faster draw; low acc = narrow, jumpier zone.
export function holdPlan(atk, def, acc = 0.6, rng = Math.random) {
  const r = tough(atk, def);
  const gw = 0.08 + 0.14 * acc, kw = 0.02 + 0.04 * acc;
  const c = clamp(0.8 + (rng() - 0.5) * (1 - acc) * 0.2, 0.55 + gw / 2, 0.96 - gw / 2);
  return { ms: Math.round(1350 - 300 * r), green: [c - gw / 2, c + gw / 2], gold: [c - kw / 2, c + kw / 2] };
}

// Weak Spot (standby): a reticle wanders over the foe on a looping path; tap when it covers the glowing weak spot.
// Positions are in box units (-1..1) and come from time only, so the result never depends on frame rate.
export function reticlePlan(atk, def, acc = 0.6, rng = Math.random) {
  const r = tough(atk, def);
  const speed = (0.6 + 0.35 * r) * (1.3 - 0.5 * acc);            // path speed (tougher foe / low acc = faster)
  const p = { ms: 2600, speed, ph: rng() * Math.PI * 2, wx: 2.1, wy: 3.0, gold: 0.05 + 0.06 * acc, green: 0.13 + 0.14 * acc };
  // The weak spot sits on the reticle's path (somewhere in the middle of the window), so it always passes over it.
  p.spot = reticleAt(p, p.ms * (0.3 + 0.5 * rng()));
  return p;
}
export function reticleAt(p, ms) {
  const t = ms / 1000 * p.speed;
  return { x: 0.85 * Math.sin(p.wx * t + p.ph), y: 0.8 * Math.sin(p.wy * t) };
}
export function reticleResult(p, ms) {
  if (ms > p.ms) return 'miss';
  const q = reticleAt(p, ms), d = Math.hypot(q.x - p.spot.x, q.y - p.spot.y);
  return d <= p.gold ? 'gold' : d <= p.green ? 'green' : 'miss';
}

export const SHOT_STYLES = {
  bar: { name: 'TIMING SHOT', status: 'live', tough: false, how: 'Tap when the cursor is in the green bar.',
    plan: (atk, def, acc, rng) => aimZone(acc, rng) },
  duck: { name: 'DUCK SHOOT', status: 'live', tough: true, how: 'Tap every target before it vanishes. Tougher foes throw up more targets; a stray tap is a misfire.',
    plan: (atk, def, acc) => duckPlan(atk, def, acc) },
  ring: { name: 'LOCK-ON', status: 'standby', tough: true, how: 'A ring closes in on the target. Tap the moment it lines up.',
    plan: (atk, def, acc) => ringPlan(atk, def, acc) },
  hold: { name: 'DRAW & RELEASE', status: 'live', tough: true, how: 'Hold to draw the shot, let go in the green. Hold too long and it misfires.',
    plan: (atk, def, acc, rng) => holdPlan(atk, def, acc, rng) },
  reticle: { name: 'WEAK SPOT', status: 'live', tough: true, how: 'The reticle wanders. Tap when it covers the glowing weak spot.',
    plan: (atk, def, acc, rng) => reticlePlan(atk, def, acc, rng) }
};
export const SHOT_IDS = Object.keys(SHOT_STYLES);
export function shotStyle(c) { return (c && c.shot && SHOT_STYLES[c.shot]) ? c.shot : 'bar'; }
export function shotPlan(style, atk, def, acc = 0.6, rng = Math.random) {
  return (SHOT_STYLES[style] || SHOT_STYLES.bar).plan(atk, def, acc, rng);
}

// v2.157 Timing setting "Relaxed" (casual batch 1): the green part lasts 150 ms longer (75 on each side), the gold one 40 ms,
// Duck Shoot targets stay 150 ms longer and are a bit bigger. Same results, same bonuses. sweep = how long the bar runs (ms).
export const RELAX = { green: 75, gold: 20, duck: 150, size: 1.15, spot: 1.4 };
export function relaxPlan(style, plan, sweep = 900) {
  if (style === 'duck') return { ...plan, life: plan.life + RELAX.duck, gap: plan.gap + Math.round(RELAX.duck / 2), size: Math.round(plan.size * RELAX.size) };
  if (style === 'reticle') return { ...plan, green: plan.green * RELAX.spot, gold: plan.gold * RELAX.spot };
  const ms = plan.ms || sweep, wide = ([a, b], t) => [Math.max(0, a - t / ms), Math.min(1, b + t / ms)];
  return { ...plan, green: wide(plan.green, RELAX.green), gold: wide(plan.gold, RELAX.gold) };
}
