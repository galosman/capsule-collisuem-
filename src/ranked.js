// The ranked Coliseum (v2.129, Justin: "bronze, silver, gold... it just keeps going up", ranks up and down like Marvel Rivals).
// Pure (no DOM, no storage). Two parts that don't know about each other:
//   1. the rank itself: settle(rec, result, {gate, tough}) moves a record up or down. It never asks WHO was fought, so a
//      later online mode can use it as it is.
//   2. the single player climb on top of it: foeFor(rec) = the opponent waiting at that record, FOES = how well they play.
// Like Marvel Rivals: divisions III, II, I of 100 points each, a 30 point cushion under zero before you drop a division, a shield
// that charges with losses and saves you from one drop (Gold and below), and a top rank that only counts points, without an end.
// Ours: a rival of the Coliseum guards the door to every new rank. Once beaten, the door stays open, also after a drop.
import { mulberry32, randomTeam, CONFIG } from './rules.js';
import { STAGES } from './ladder.js';
import { RIVALS } from './ladderRivals.js';
import { COMMANDER_IDS } from './commanders.js';

/* ---------------------------------- 1. the rank ---------------------------------- */
// win / loss = points for an even fight in that rank.
export const RANKS = [
  { id: 'bronze', name: 'Bronze', color: '#c98148', dark: '#5a3216', win: 30, loss: 12 },
  { id: 'silver', name: 'Silver', color: '#c3d0de', dark: '#465464', win: 28, loss: 15 },
  { id: 'gold', name: 'Gold', color: '#ffcf4d', dark: '#7a5410', win: 27, loss: 18 },
  { id: 'platinum', name: 'Platinum', color: '#6fe3d2', dark: '#15564f', win: 26, loss: 21 },
  { id: 'diamond', name: 'Diamond', color: '#74b8ff', dark: '#1c437e', win: 25, loss: 23 },
  { id: 'grandmaster', name: 'Grandmaster', color: '#c78bff', dark: '#4a2280', win: 25, loss: 25 },
  { id: 'legend', name: 'Legend', color: '#ff6b5a', dark: '#6a1414', win: 25, loss: 25 }
];
export const DIVS = 3, DIV_POINTS = 100, CUSHION = 30, SHIELD = 3;   // SHIELD = losses that charge it
export const LEGEND = (RANKS.length - 1) * DIVS;                     // div number of the top rank: no divisions, no end
export const SHIELD_UNTIL = 3 * DIVS;                                // Bronze, Silver and Gold have the shield
export const GATE_BONUS = 10, STREAK = { from: 3, step: 3, max: 12 };
const ROMAN = ['III', 'II', 'I'];
export const rankIndex = (div) => Math.min(RANKS.length - 1, Math.floor(div / DIVS));
export const rankOf = (rec) => RANKS[rankIndex(rec.div)];
export const rankName = (div) => (div >= LEGEND ? RANKS[RANKS.length - 1].name : RANKS[rankIndex(div)].name + ' ' + ROMAN[div % DIVS]);
export const freshRank = (seed = 1) => ({ div: 0, pts: 0, shield: 0, gate: 0, streak: 0, wins: 0, losses: 0, n: 0, best: 0, bestPts: 0, seed });
// gate = the highest rank whose door is open. At the door: 100 points in division I and the next rank still closed.
export const atGate = (rec) => rec.div < LEGEND && rec.div % DIVS === DIVS - 1 && rec.pts >= DIV_POINTS && rec.gate <= rankIndex(rec.div);

const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(+v) || 0));
export function cleanRank(d, seed = 1) {
  if (!d || typeof d !== 'object') return freshRank(seed);
  const div = int(d.div, 0, LEGEND), rec = { div, pts: int(d.pts, div ? -CUSHION : 0, div === LEGEND ? 1e6 : DIV_POINTS), shield: int(d.shield, 0, SHIELD), gate: Math.max(rankIndex(div), int(d.gate, 0, RANKS.length - 1)) };
  for (const k of ['wins', 'losses', 'n']) rec[k] = int(d[k], 0, 1e6);
  rec.streak = int(d.streak, -1e4, 1e4); rec.seed = int(d.seed, 1, 2 ** 31) || seed;
  rec.best = Math.max(div, int(d.best, 0, LEGEND)); rec.bestPts = rec.best === LEGEND ? Math.max(div === LEGEND ? rec.pts : 0, int(d.bestPts, 0, 1e6)) : 0;
  if (rec.pts >= DIV_POINTS && div < LEGEND && !atGate(rec)) rec.pts = DIV_POINTS - 1;
  return rec;
}

// What the next fight is worth. In Legend every 100 points make a win worth one less and a loss cost one more, so the number
// settles where you really stand. Wins in a row pay extra from the third on.
export function stakes(rec) {
  const r = rankOf(rec), top = rec.div === LEGEND ? Math.floor(Math.max(0, rec.pts) / 100) : 0, run = Math.max(0, rec.streak) + 1;
  const hot = run >= STREAK.from ? Math.min(STREAK.max, (run - STREAK.from + 1) * STREAK.step) : 0;
  return { win: Math.max(10, r.win - top) + hot + (atGate(rec) ? GATE_BONUS : 0), loss: Math.min(40, r.loss + top), hot };
}

// result: 'win' | 'loss' | 'draw'. Returns { rec, delta, move: 'up' | 'down' | 'shield' | 'gate' | null, rank: a new rank (not only a division) }.
export function settle(old, result) {
  const rec = { ...old, n: old.n + 1 }, st = stakes(old), door = atGate(old); let move = null;
  if (result === 'win') {
    rec.wins++; rec.streak = Math.max(0, rec.streak) + 1;
    if (door) { rec.gate = rankIndex(rec.div) + 1; rec.div++; rec.pts = st.win; move = 'up'; }
    else {
      rec.pts += st.win;
      if (rec.div < LEGEND && rec.pts >= DIV_POINTS) {
        if (rec.div % DIVS === DIVS - 1 && rec.gate <= rankIndex(rec.div)) { rec.pts = DIV_POINTS; move = 'gate'; }
        else { rec.div++; rec.pts -= DIV_POINTS; move = 'up'; }
      }
    }
  } else if (result === 'loss') {
    rec.losses++; rec.streak = Math.min(0, rec.streak) - 1; rec.pts -= st.loss;
    if (!rec.div) rec.pts = Math.max(0, rec.pts);
    else if (rec.pts < -CUSHION) {
      if (rec.div < SHIELD_UNTIL && rec.shield >= SHIELD) { rec.pts = 0; rec.shield = 0; move = 'shield'; }
      else { rec.div--; rec.pts += DIV_POINTS; move = 'down'; }
    }
    if (move !== 'shield' && rec.div < SHIELD_UNTIL) rec.shield = Math.min(SHIELD, rec.shield + 1);
  }
  if (rec.div > rec.best) { rec.best = rec.div; rec.bestPts = 0; }
  if (rec.div === LEGEND) rec.bestPts = Math.max(rec.bestPts, rec.pts);
  const delta = result === 'win' ? st.win : result === 'loss' ? (move === 'shield' || !old.div ? rec.pts - old.pts : -st.loss) : 0;
  return { rec, delta, move, rank: rankIndex(rec.div) !== rankIndex(old.div) };
}

/* ---------------------------------- 2. the climb ---------------------------------- */
// How the opponents of a rank play. Nobody gets extra AP or health: they think harder and bring a better squad.
// think = whole turns they try in their head (none = one action at a time), look = how many turns further they look after each,
// draft = the best of this many random squads.
const T = (plans, look) => ({ plans, again: Math.ceil(plans / 2), look, worth: { alive: 12, life: 11, base: 150, score: 0.5 } });
export const FOES = [
  { ai: 'normal', think: null, draft: 1, word: 'Plays from the gut' },
  { ai: 'normal', think: T(3, 2), draft: 1, word: 'Thinks a turn ahead' },
  { ai: 'hard', think: T(6, 2), draft: 2, word: 'Plans its turns' },
  { ai: 'hard', think: T(6, 3), draft: 3, word: 'Reads your answer' },
  { ai: 'hard', think: T(10, 3), draft: 5, word: 'Two moves ahead of you' },
  { ai: 'hard', think: T(14, 3), draft: 8, word: 'Hardly makes mistakes' },
  { ai: 'hard', think: T(18, 3), draft: 12, word: 'The best there is' }
];
// Win % of squads with this fighter in them (tools/monster-sim.mjs). Anybody not listed counts as 50, so new people just work.
export const RATING = {
  pyroclast: 66, flameDragon: 60, kira: 59, ezra: 58, horusBlade: 58, kaelYoung: 58, tidewarden: 55, wraith: 54, briarbow: 53, thug: 52, forestGolem: 51,
  shadowFiend: 48, veiledSpy: 48, londonBeak: 47, ironKnight: 47, trayServant: 47, jude: 46, compassScout: 46, talia: 45, rimeback: 45, bountyHunter: 43, bram: 43,
  scrapper: 41, enforcerRecruit: 40, enforcer: 35
};
const rate = (team) => team.reduce((n, t) => n + (RATING[t] || 50) * (CONFIG.monsters[t].squadCost || 1), 0);
export function draft(tries, rng) {
  let best = null; for (let i = 0; i < tries; i++) { const t = randomTeam(5, rng); if (!best || rate(t) > rate(best)) best = t; } return best;
}
const FIELDS = ['classic', 'khemet', 'ashford', 'azurea', 1, 3].map((m) => (typeof m === 'number' ? { stage: m } : { map: m }));   // numbers = the water and the forest map of the five rivals
// Who guards the door to rank i + 1: the five rivals in their order, the champion twice.
export const gateRival = (rank) => Math.min(rank, RIVALS.length - 1);
// The opponent waiting at this record. Always the same one until the fight is over, so backing out doesn't reroll it.
export function foeFor(rec) {
  const rng = mulberry32((rec.seed + Math.imul(rec.n + 1, 7919)) >>> 0), i = rankIndex(rec.div), door = atGate(rec), visit = rec.div === LEGEND && rec.n % 5 === 4;
  const play = FOES[door ? i + 1 : i], cmd = COMMANDER_IDS[Math.floor(rng() * COMMANDER_IDS.length)], field = FIELDS[Math.floor(rng() * FIELDS.length)];
  const base = { ...play, gate: door, seed: Math.floor(rng() * 1e9) };
  if (door || visit) { const r = door ? gateRival(i) : Math.floor(rng() * RIVALS.length); return { ...base, rival: r, name: RIVALS[r].name, stage: r, team: null, style: STAGES[r].style }; }   // rivals keep their own squad for now
  return { ...base, cmd, ...field, team: draft(play.draft, rng), style: null };
}
