// Capsule Coliseum: Ink-Touched capsules, the shiny hunt (v2.154, Justin 2026-12-25). Pure, no DOM / Three.js.
// An enemy in a Coliseum fight can turn up in one of three rare looks. Knock it out AND win the fight and that look is yours
// for that capsule, for good. Looks only, never stats. ALL odds are in INK. How they are drawn: inkGlow.js.
export const VARIANTS = {
  gilded_ink: { name: 'Gilded Ink', short: 'Gilded', tier: 'RARE', color: '#E5B85B', glow: 0xe5b85b, ring: 0xffc94a, share: 45, look: 'Solar gold' },
  overclocked: { name: 'Overclocked', short: 'Overclocked', tier: 'RARE', color: '#FF5A36', glow: 0xff3b30, ring: 0xff3b30, share: 45, look: 'Crimson watch' },
  zero_quota: { name: 'Zero-Quota', short: 'Zero-Quota', tier: 'ULTRA RARE', color: '#38E8FF', glow: 0x38e8ff, ring: 0x38e8ff, share: 10, look: 'Pure sumi-e' }
};
export const VARIANT_IDS = Object.keys(VARIANTS);

export const INK = {
  odds: 1 / 50,        // per enemy in the Coliseum (Skirmish, ladder, ranked)
  quick: 1 / 20,       // per enemy in Quick Quota
  hot: 3,              // from this win streak on...
  boost: 2,            // ...the odds are multiplied by this
  sure: 5              // after every 5th win in a row the next fight has at least one
};
export const MODES = ['quick', 'skirmish', 'ladder', 'ranked'];   // where they (and win streaks) live; story, wild fights and practice stay out of it
export const inkOdds = (mode, streak = 0) => (!MODES.includes(mode) ? 0 : (mode === 'quick' ? INK.quick : INK.odds) * (streak >= INK.hot ? INK.boost : 1));
export const inkSure = (mode, streak = 0) => MODES.includes(mode) && streak > 0 && streak % INK.sure === 0;
export const oddsText = (mode, streak = 0) => '1 in ' + Math.round(1 / inkOdds(mode, streak));

// One look by its share. `owned(id)` = already collected: such a hit is drawn once more, so doubles are rarer.
export function pickVariant(rng = Math.random, owned = () => false) {
  const all = VARIANT_IDS.reduce((n, id) => n + VARIANTS[id].share, 0);
  const draw = () => { let r = rng() * all; for (const id of VARIANT_IDS) if ((r -= VARIANTS[id].share) < 0) return id; return VARIANT_IDS[0]; };
  const id = draw(); return owned(id) ? draw() : id;
}
// Who of `units` ([{ id, type }]) turns up Ink-Touched: { unit id: variant id }. force = one for sure (the dev button).
export function rollVariants(units, { mode, streak = 0, rng = Math.random, owned = () => false, force = null } = {}) {
  const out = {}, p = inkOdds(mode, streak); if (!units.length) return out;
  for (const u of units) if (rng() < p) out[u.id] = pickVariant(rng, (v) => owned(u.type, v));
  if (VARIANTS[force] || (inkSure(mode, streak) && !Object.keys(out).length)) {
    const u = units[Math.floor(rng() * units.length)]; out[u.id] = VARIANTS[force] ? force : pickVariant(rng, (v) => owned(u.type, v));
  }
  return out;
}

/* ---------------- what is saved ---------------- */
export const cleanUnlocked = (list, isUnit) => (Array.isArray(list) ? list : []).filter((e, i, a) => e && isUnit(e.unitId) && VARIANTS[e.variantId] && a.findIndex((q) => q && q.unitId === e.unitId && q.variantId === e.variantId) === i).map(({ unitId, variantId }) => ({ unitId, variantId }));
export function cleanWorn(map, open) {
  const out = {}; for (const [unit, v] of Object.entries(map && typeof map === 'object' ? map : {})) if (VARIANTS[v] && open(unit, v)) out[unit] = v; return out;
}

/* ---------------- the colours, for pictures ----------------
   The shader (inkGlow.js) does the same on the board. sRGB 0..1 in and out. */
const mix = (a, b, k) => a + (b - a) * k, step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const GOLD = [0.898, 0.722, 0.357];
export function inkTint(id, r, g, b) {
  const l = 0.299 * r + 0.587 * g + 0.114 * b;
  if (id === 'gilded_ink') { const k = step(0.18, 0.7, l) * 0.82, h = 0.55 + l * 0.85; return [r, g, b].map((c, i) => Math.min(1, mix(c, GOLD[i] * h, k))); }
  if (id === 'overclocked') { const d = l * l * 0.75, k = step(0.55, 0.95, l) * 0.8; return [mix(d + 0.03, 0.93, k), mix(d * 0.8 + 0.01, 0.34, k), mix(d * 0.8 + 0.02, 0.18, k)]; }
  if (id === 'zero_quota') { const k = step(0.3, 0.52, l); return [mix(0.035, 0.96, k), mix(0.04, 0.95, k), mix(0.055, 0.92, k)]; }
  return [r, g, b];
}
// Repaints a square picture (canvas ImageData) in place, with the glowing rim.
export function inkImage(img, id) {
  const V = VARIANTS[id]; if (!V) return img;
  const { width: w, height: h, data: d } = img, a = new Uint8Array(w * h), R = Math.max(1, Math.round(w / 48)), c = [V.glow >> 16 & 255, V.glow >> 8 & 255, V.glow & 255];
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, k = i * 4;
    if (a[i]) { const o = inkTint(id, d[k] / 255, d[k + 1] / 255, d[k + 2] / 255); for (let n = 0; n < 3; n++) d[k + n] = o[n] * 255; continue; }
    let near = false;
    for (let q = -R; q <= R && !near; q++) for (let p = -R; p <= R; p++) if (p * p + q * q <= R * R && x + p >= 0 && x + p < w && y + q >= 0 && y + q < h && a[i + q * w + p]) { near = true; break; }
    if (near) { d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; }
  }
  return img;
}
