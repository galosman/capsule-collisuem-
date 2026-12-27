// The shooting gallery at the back of Off Hours (v2.179, Justin 2026-12-26: "use some of these aiming mechanics as a mini
// game like duck shoot or something at the bar"). Pure: rounds, points, the board. The screen is galleryUI.js.
//
// Three rounds with three of the game's own shot styles (shots.js), each harder than the one before and faster shot by shot.
// To make it easier or harder: change BEAT, or the plans in ROUNDS. Another round = another entry (any style from SHOTS).
import { ringPlan, reticlePlan } from './shots.js';

export const BEAT = 1000;   // the high score. Everything on "critical" without a miss is 1060, so it takes a clean run or a few bullseyes
export const DUCK = { each: 40, perfect: 80 };
export const ROUNDS = [
  { id: 'ducks', style: 'duck', name: 'THE DUCKS', how: 'Tap every target before it drops. Shooting at nothing costs you a hit.', shots: 1, max: 8 * DUCK.each + DUCK.perfect,
    plan: () => ({ n: 8, life: 820, gap: 430, size: 58, drift: 50 }) },
  { id: 'rings', style: 'ring', name: 'THE RINGS', how: 'Four shots. Tap when the ring lines up. Every one is faster.', shots: 4, green: 75, gold: 125, max: 500,
    plan: (i) => { const p = ringPlan(20, 10 + 6 * i, 0.6 - 0.06 * i); return { ...p, ms: p.ms - 90 * i }; } },
  { id: 'spots', style: 'reticle', name: 'THE HARD ONE', how: 'Three shots. The sight never stands still. Tap when it crosses the light.', shots: 3, green: 120, gold: 200, max: 600,
    plan: (i, rng) => reticlePlan(20, 14 + 6 * i, 0.62 - 0.06 * i, rng) }
];
export const MAX_SCORE = ROUNDS.reduce((n, r) => n + r.max, 0);
export const duckPoints = (hits, n, strays = 0) => { const h = Math.max(0, Math.min(n, hits) - strays); return h * DUCK.each + (h === n ? DUCK.perfect : 0); };
export const shotPoints = (round, result) => (result === 'gold' ? round.gold : result === 'green' ? round.green : 0);

// The board on the wall. "NO SLEEP" is whoever nobody has ever seen play (the neon in a certain workshop says the same).
export const BOARD = [{ name: 'NO SLEEP', score: BEAT }, { name: 'BARKEEP', score: 640 }, { name: 'BIG LOU', score: 520 }, { name: 'ANYBODY', score: 300 }];
export function boardWith(name, score) {   // yours goes in where it belongs; a tie stays below whoever was there first
  const rows = BOARD.map((r) => ({ ...r })); if (!(score > 0)) return rows;
  const at = rows.findIndex((r) => score > r.score); rows.splice(at < 0 ? rows.length : at, 0, { name, score, you: true }); return rows;
}
export const PRIZE = { title: 'dead_eye', name: 'Dead Eye' };   // looks only: a title for the profile (streak.js)
export function verdict(score, best = 0) {
  if (score > BEAT) return { head: 'NEW HIGH SCORE!', text: 'You beat the score on the wall.', beat: true };
  if (score === BEAT) return { head: 'SO CLOSE', text: 'Exactly level. A tie doesn\'t count in here.', beat: false };
  if (score >= BEAT - 120) return { head: 'SO CLOSE', text: (BEAT - score) + ' points short. One good shot.', beat: false };
  return { head: score > best && best ? 'YOUR BEST YET' : 'NOT YET', text: (BEAT - score) + ' points short of the top.', beat: false };
}
