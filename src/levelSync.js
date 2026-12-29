// Level sync (v2.205, Justin 2026-12-29): the one place that says which Story level a fight really uses.
//   - The level you EARNED lives in exploreSave.js (`xp`, `pts`) and is never touched from here. Everything here is computed
//     fresh when a fight starts and handed to createState as `grown`, so there is no "clamp" that could get stuck anywhere.
//   - Prologues are capped by default (`syncCap` on the origin's card in campaign.js), so nobody sleepwalks through another
//     beginning. USE FULL LEVEL switches that off for that ONE prologue (campaignSave.js `full`).
//   - The main story counts your full level by default: out-leveling a boss is the intended way past it. Whoever wants the
//     fight tight switches Level Sync on (`storySync`), then a fight never counts more than its own level.
//   - Never a boost: whoever is below a cap simply keeps their level.
// Level 5 (Kael vs Orphan Man) has no level at all: it can't be won, only held.
import { FIGHTS, LEVEL_MAX, TRACK_IDS, cleanPoints, fightLevel, grownFor, spent } from './storyPassive.js';

export const PROLOGUE_CAP = 3;
// What a prologue's fights pay toward your Story level, once each (120 per prologue = the first level up). They pay whatever the
// sync says. Fights that end by themselves in a scene (the toll men, Dad) pay the same way.
export const PROLOGUE_XP = { quay: 50, wheel: 70, breakout: 120, square: 50, dad: 70, bondtable: 120, rescue: 120 };

const whole = (n) => (typeof n === 'number' && !Number.isNaN(n) ? Math.floor(Math.max(1, Math.min(LEVEL_MAX, n))) : 1);
// { trueLevel, effectiveLevel, isClamped, syncCap, reason }: reason = none (no cap here) | under (you are at or below it) |
// off (switched off) | prologue / story (clamped). A broken level counts as 1, a cap below 1 as 1, a missing cap as no cap.
export function getEffectiveCommanderLevel(trueLevel, { syncCap = null, sync = true, era = 'prologue' } = {}) {
  const level = whole(trueLevel), cap = typeof syncCap === 'number' && !Number.isNaN(syncCap) ? whole(syncCap) : null, off = sync === false;
  const isClamped = cap !== null && !off && level > cap;
  return { trueLevel: level, effectiveLevel: isClamped ? cap : level, isClamped, syncCap: cap, reason: cap === null ? 'none' : level <= cap ? 'under' : off ? 'off' : era === 'prologue' ? 'prologue' : 'story' };
}

// Your points as they count at a lower level: the same mix, rounded to whole points (biggest remainder first).
export function pointsAt(pts, level) {
  const own = cleanPoints(pts, LEVEL_MAX), n = spent(own), room = whole(level) - 1; if (n <= room) return own;
  const share = TRACK_IDS.map((t) => ({ t, v: own[t] * room / n })), out = Object.fromEntries(share.map((s) => [s.t, Math.floor(s.v)]));
  let left = room - spent(out);
  for (const s of share.sort((a, b) => (b.v % 1) - (a.v % 1))) if (left > 0 && own[s.t] > out[s.t]) { out[s.t]++; left--; }
  return out;
}

// The rules of one fight. `origin` = the prologue's card (campaign.js) or null, `full` = that prologue's sync is off,
// `storySync` = the player's switch for the main story. null = levels don't count here at all.
export function syncRules({ fightId, origin = null, full = false, storySync = false }) {
  if (origin) return { era: 'prologue', syncCap: origin.syncCap === undefined ? PROLOGUE_CAP : origin.syncCap, sync: !full, fight: { lv: 1 } };   // lv 1: in a prologue the enemy never answers your points
  if (!FIGHTS[fightId]) return null;
  return { era: 'episode_replay', syncCap: FIGHTS[fightId].syncCap || fightLevel(fightId), sync: !!storySync, fight: FIGHTS[fightId] };
}
// Everything a fight needs: { info, grown }. grown = createState's `grown` (null = nothing changes).
export function fightSync(trueLevel, pts, where) {
  const r = syncRules(where); if (!r) return { info: null, grown: null };
  const info = getEffectiveCommanderLevel(trueLevel, r);
  return { info, grown: grownFor(pointsAt(cleanPoints(pts, info.trueLevel), info.effectiveLevel), where.fightId, r.fight) };
}

// Ranked's head start: each of your first three promotions gives one Story level, up to level 3. `best` = the highest
// division you ever reached (ranked.js), so dropping and climbing again gives nothing twice.
export const RANK_GIFTS = 3, RANK_GIFT_CAP = 3;
