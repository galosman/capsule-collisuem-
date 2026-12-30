// Double and triple hits (v2.205, Justin 2026-12-29: "weaker base damage per hit to balance total output for more independent crit hit
// chances and to counter moves/shields that block the first 1-2 hits"). Pure numbers; rules.js plays them, main.js shows them.
// HITS = who strikes how often with ONE basic attack (2 AP, one action). To give it to somebody else: one line here, nothing more.
//
// How it stays fair: the whole attack is worked out ONCE (ATK - DEF, elements, fired up, aim bonus, guard ...) and then shared out over
// the hits, so DEF isn't taken off two or three times, a flat bonus isn't added two or three times and the ULT meters get the same.
// Different per hit: every hit rolls its own crit (on its share), and whatever is used up by ONE hit only meets the first one:
// Aegis, a perfect parry, Spotted, one of Orphan Man's two interceptions. Counters and Pile-On come once, after the last hit.
export const HITS = { shadowFiend: 2, bountyHunter: 2, kaelYoung: 3, sphinxBullBig: 2, rio: 3 };
export const HIT_WORD = { 2: 'DOUBLE HIT', 3: 'TRIPLE HIT' };
const TEXT = {
  2: 'Double Hit: a normal attack strikes twice for half each. Each hit can crit, and a shield or parry only stops the first.',
  3: 'Triple Hit: a normal attack strikes three times for a third each. Each hit can crit, and a shield or parry only stops the first.'
};
export const hitsOf = (type) => HITS[type] || 1;
export const hitText = (type) => TEXT[hitsOf(type)] || '';
// Hit i of n: whole numbers that add up to `total`, the last ones carry the rest (7 in three = 2, 2, 3).
export const shareOf = (total, n, i) => Math.floor(total * (i + 1) / n) - Math.floor(total * i / n);
// The chance that enough of the hits crit to bring `need` damage. p = previewDamage: normal / crit of the whole attack, hits, critChance.
export function critKill(p, need) {
  const n = p.hits || 1; if (p.normal >= need) return { chance: 1, crits: 0 };
  if (p.crit < need) return { chance: 0, crits: 0 };
  let k = 1; while (k < n && p.normal + (p.crit - p.normal) * k / n < need) k++;
  let chance = 0; const c = p.critChance, over = (a, b) => { let r = 1; for (let i = 0; i < b; i++) r = r * (a - i) / (i + 1); return r; };
  for (let j = k; j <= n; j++) chance += over(n, j) * c ** j * (1 - c) ** (n - j);
  return { chance, crits: k };
}
