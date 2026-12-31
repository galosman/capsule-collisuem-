// Your character's passive in Story mode, leveled up like an RPG (Justin, 2026-12-24: "no boost, we're not holding hands...
// the only way it will be easy is if I give people a way to out grind the cpu", "your character can have a passive that you
// can work on and level up like a rpg"). A TEST, so every number is here and it touches Story mode only.
//   - Winning story fights pays XP. Beaten packs can be fought again; bosses and the serpent pay once.
//   - Every level gives a point for one of three TRACKS, and points can be moved for free.
//   - Every fight has a level (FIGHTS) and never scales past it. Points up to that level are matched by the enemy, so the
//     normal route plays exactly as hard as before; only what you grind ON TOP makes a fight easier.
// Until the player's own character is drawn it works for whoever you lead with (and for the stand-in hero of the missions).
// Tune with: LV=9 node tools/boss-sim.mjs 60      A new story fight = one FIGHTS entry (tested).
export const TRACKS = {
  protector: { name: 'Protector', color: '#7fcaff', per: 0.08, text: 'Your team takes less damage' },
  striker: { name: 'Striker', color: '#ff8f6b', per: 0.06, text: 'Your team hits harder' },
  tactician: { name: 'Tactician', color: '#ffd75a', per: 0.1, apEvery: 3, text: 'Your ULT fills faster, +1 AP every 3 points' }
};
export const TRACK_IDS = Object.keys(TRACKS);
export const LEVEL_MAX = 10, TRACK_MAX = LEVEL_MAX - 1;   // Justin 2026-12-30: "go back to level ten... lets make this game hard, Elden Ring did fine" (was 30)
export const MATCH = 0.03;   // what the enemy gets back (damage dealt and taken) per point you have up to its own level

// lv = the fight's level, xp = what a win pays. `once` = only the first win.
export const FIGHTS = {
  'ash-ember': { lv: 1, xp: 50 }, 'ash-tide': { lv: 1, xp: 50 }, 'ash-scrappers': { lv: 1, xp: 50 }, 'ash-enforcer': { lv: 2, xp: 50 }, 'ash-blackmarket': { lv: 2, xp: 50 },
  'khe-dune': { lv: 3, xp: 60 }, 'khe-pyre': { lv: 3, xp: 60 }, 'khe-tomb': { lv: 3, xp: 60 }, 'khe-boss': { lv: 4, xp: 150, once: true },
  'the-riot': { lv: 5, xp: 80 }, 'the-rail': { lv: 5, xp: 80 }, 'the-hq': { lv: 5, xp: 80 }, 'the-mayor': { lv: 6, xp: 200, once: true },
  'mar-guards': { lv: 7, xp: 80 }, 'mar-debt': { lv: 7, xp: 80 }, 'mar-cargo': { lv: 7, xp: 80 }, 'mar-boss': { lv: 8, xp: 200, once: true },
  'out-passes': { lv: 6, xp: 80 }, 'out-strippers': { lv: 6, xp: 80 }, 'out-drain': { lv: 6, xp: 80 },
  'sou-goons': { lv: 7, xp: 80 }, 'sou-yard': { lv: 7, xp: 80 }, 'sou-canal': { lv: 7, xp: 80 },
  'tol-crew': { lv: 2, xp: 50 }, 'tol-robbers': { lv: 2, xp: 50 }, toll: { lv: 2, xp: 60, once: true }, petbeast: { lv: 3, xp: 90, once: true }, rafi: { lv: 3, xp: 70, once: true },
  facyard: { lv: 4, xp: 70, once: true }, facroofs: { lv: 4, xp: 70, once: true }, fachall: { lv: 5, xp: 90, once: true }, facboss: { lv: 5, xp: 160, once: true },   // v2.238 the ironworks
  serpent: { lv: 8, xp: 200, once: true }, beak: { lv: 10, xp: 250, once: true }, valen: { lv: 10, xp: 300, once: true }
};
export const fightLevel = (id) => (FIGHTS[id] ? FIGHTS[id].lv : 0);

const stepOf = (lv) => 100 + 20 * lv;   // XP from this level to the next
export function levelInfo(xp) {
  let level = 1, into = Math.max(0, Math.floor(xp) || 0);
  while (level < LEVEL_MAX && into >= stepOf(level)) { into -= stepOf(level); level++; }
  return level >= LEVEL_MAX ? { level, into: 0, need: 0, frac: 1 } : { level, into, need: stepOf(level), frac: into / stepOf(level) };
}
export const stepAt = (level) => (level >= LEVEL_MAX ? 0 : stepOf(level));
export const levelAt = (xp) => levelInfo(xp).level;

// Points per track, cleaned up: whole numbers, at most TRACK_MAX each and never more than the level has given.
// Too many = the same mix, scaled down (biggest remainder first), so an old save from the time of level 30 keeps its style.
export function cleanPoints(pts, level) {
  const own = Object.fromEntries(TRACK_IDS.map((t) => [t, Math.max(0, Math.min(TRACK_MAX, Math.floor(pts && pts[t]) || 0))]));
  const n = spent(own), room = Math.max(0, level - 1); if (n <= room) return own;
  const share = TRACK_IDS.map((t) => ({ t, v: own[t] * room / n })), out = Object.fromEntries(share.map((s) => [s.t, Math.floor(s.v)]));
  let left = room - spent(out);
  for (const s of share.sort((a, b) => (b.v % 1) - (a.v % 1))) if (left > 0 && own[s.t] > out[s.t]) { out[s.t]++; left--; }
  return out;
}
export const spent = (pts) => TRACK_IDS.reduce((n, t) => n + (pts[t] || 0), 0);
// What a track gives at n points, in words.
export function trackText(t, n) {
  const d = TRACKS[t];
  if (t === 'protector') return '−' + Math.round(100 * (1 - 1 / (1 + d.per * n))) + '% damage taken';
  if (t === 'striker') return '+' + Math.round(100 * d.per * n) + '% damage';
  return '+' + Math.round(100 * d.per * n) + '% ULT speed' + (n >= d.apEvery ? ' · +' + Math.floor(n / d.apEvery) + ' AP' : '');
}
// createState's `grown` for one fight, or null when nothing changes (not a story fight, or no points spent).
// `f` = the fight's level where it isn't in FIGHTS (prologues, levelSync.js).
export function grownFor(pts, fightId, f = FIGHTS[fightId]) {
  const n = spent(pts); if (!f || !n) return null;
  const even = 1 + MATCH * Math.min(f.lv - 1, n), T = TRACKS;
  return { deal: (1 + T.striker.per * pts.striker) / even, take: even / (1 + T.protector.per * pts.protector),
    ult: 1 + T.tactician.per * pts.tactician, ap: Math.floor(pts.tactician / T.tactician.apEvery) };
}
