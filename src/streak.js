// Capsule Coliseum: the win streak and what it earns (v2.154, Justin 2026-12-25). Pure, no DOM.
// One streak for the whole Coliseum: Quick Quota, Skirmish, the ladder and ranked (inkTouched.js MODES). A win adds one, a loss
// or walking out ends it, a draw leaves it. What you have earned stays. The dials are drawn by watchDial.js.
// A new reward: one entry in DIALS / TITLES / RINGS plus its id in a MILESTONES line.
export const DIALS = {
  cellar_cyan: { name: 'Cellar Cyan Watch Dial', short: 'Cellar Cyan' },
  khemet_gold: { name: 'Khemet Gold Watch Dial', short: 'Khemet Gold' },
  dark_quota: { name: 'Dark Quota Watch Dial', short: 'Dark Quota' },
  zero_quota: { name: 'Zero-Quota Watch Dial', short: 'Zero-Quota' }
};
export const STREAK_TITLES = { on_quota: 'On Quota', cellar_survivor: 'Cellar Survivor', level_5_threat: 'Level 5 Threat', quota_breaker: 'Quota Breaker' };
// ⭐ = bonus goals done (goals.js), in Quick Quotas and the Daily Fight. Two more titles.
export const STAR_TITLES = { overachiever: { name: 'Overachiever', stars: 5 }, perfectionist: { name: 'Perfectionist', stars: 20 } };
// Won in the world, not by streaks: how = what the locked tile says.
export const PLACE_TITLES = { dead_eye: { name: 'Dead Eye', how: 'High score in the bar' } };
for (const id in PLACE_TITLES) STREAK_TITLES[id] = PLACE_TITLES[id].name;
for (const id in STAR_TITLES) STREAK_TITLES[id] = STAR_TITLES[id].name;
export const starTitles = (before, now) => Object.keys(STAR_TITLES).filter((id) => STAR_TITLES[id].stars > before && STAR_TITLES[id].stars <= now);
export const starsNote = (n) => { const t = Object.values(STAR_TITLES).find((q) => q.stars > n); return t ? n + ' of ' + t.stars + ' ⭐ to the "' + t.name + '" title.' : n + ' ⭐ so far.'; };
export const RING = { id: 'ally_ring', name: 'Animated Ally Ring' };
export const MILESTONES = [
  { wins: 3, title: 'on_quota' },
  { wins: 5, title: 'cellar_survivor', dial: 'cellar_cyan' },
  { wins: 10, title: 'level_5_threat', dial: 'khemet_gold' },
  { wins: 15, dial: 'dark_quota', ring: true },
  { wins: 25, title: 'quota_breaker', dial: 'zero_quota' }
];
const TOP = 9999, int = (n) => Math.max(0, Math.min(TOP, Math.floor(n) || 0));
export const cleanStreak = (s) => { const current = int(s && s.current); return { current, best: Math.max(current, int(s && s.best)) }; };
export const nextMilestone = (best) => MILESTONES.find((m) => m.wins > best) || null;
export const winsFor = (kind, id) => (MILESTONES.find((m) => (kind === 'ring' ? m.ring : m[kind] === id)) || {}).wins;

// result: 'win' | 'loss' | 'draw'. Returns { rec, before, reached: milestones passed for the first time }.
export function settleStreak(rec, result) {
  const r = cleanStreak(rec), current = result === 'win' ? Math.min(TOP, r.current + 1) : result === 'loss' ? 0 : r.current;
  return { rec: { current, best: Math.max(r.best, current) }, before: r, reached: MILESTONES.filter((m) => m.wins > r.best && m.wins <= current) };
}
export const rewardText = (m) => [m.title && '"' + STREAK_TITLES[m.title] + '" Title', m.dial && DIALS[m.dial].name, m.ring && RING.name].filter(Boolean).join(' & ');
export const unlockToast = (list) => (list.length ? '★ UNLOCKED: ' + list.map(rewardText).join(' & ') : '');
