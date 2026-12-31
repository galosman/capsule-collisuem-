// The ranked Coliseum (v2.129, Justin: "bronze, silver, gold... it just keeps going up", ranks up and down like Marvel Rivals).
// Pure (no DOM, no storage). Two parts that don't know about each other:
//   1. the rank itself: settle(rec, result, {gate, tough}) moves a record up or down. It never asks WHO was fought, so a
//      later online mode can use it as it is.
//   2. the single player climb on top of it: foeFor(rec) = the opponent waiting at that record, FOES = how well they play.
// Like Marvel Rivals: divisions III, II, I of 100 points each, a 30 point cushion under zero before you drop a division, a shield
// that charges with losses and saves you from one drop (Gold and below), and a top rank that only counts points, without an end.
// Ours: a rival of the Coliseum guards the door to every new rank. Once beaten, the door stays open, also after a drop.
import { mulberry32, randomTeam, withoutLeader, bigTurnsFor, CONFIG, ORIGINAL_TEAM } from './rules.js';
import { STAGES } from './ladder.js';
import { RIVALS } from './ladderRivals.js';
import { COMMANDER_IDS } from './commanders.js';
import { WIN_MODES } from './objectives.js';
import { quickRule } from './quickQuota.js';
import { SAFE, benchSize, randomBench } from './safeZone.js';
import './quotaMode.js';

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
  if (KIND_IDS.includes(d.swap)) rec.swap = d.swap;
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

// The demo's climb has a last step (demo.js `rankStop`): once reached the rank is safe, fights go on just for fun.
export const atStop = (rec, stop = null) => stop != null && rec.div >= stop;
// result: 'win' | 'loss' | 'draw'. stop = the last division of a climb that ends (null = the full game). Returns { rec, delta, move: 'up' | 'down' | 'shield' | 'gate' | 'stop' | null, rank: a new rank (not only a division) }.
export function settle(from, result, stop = null) {
  const { swap, ...old } = from;   // a re-roll is for one fight
  if (atStop(old, stop)) return { rec: { ...old, n: old.n + 1, wins: old.wins + (result === 'win'), losses: old.losses + (result === 'loss') }, delta: 0, move: null, rank: false };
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
  if (move === 'up' && atStop(rec, stop)) { rec.pts = 0; rec.streak = 0; move = 'stop'; }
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
// The other two kinds of fight need their own numbers to be as hard as the duel of the same rank (tools/rank-sim.mjs).
// A 3v3 is over in five rounds, so there they look nearly to its end and care less about the base; the 14x14 circle takes much longer to
// think through, so there they try fewer turns (a phone has to do it). T(1, 1) = one plain turn, no second thoughts.
const Q = (plans, look) => ({ think: { ...T(plans, look), worth: { alive: 30, life: 15, base: 80, score: 0.5 } } });
const KIND_PLAY = {
  quick: [{ think: T(1, 1) }, Q(3, 2), Q(6, 4), Q(10, 5), Q(18, 5), Q(24, 5), Q(30, 6)],
  circle: [{ think: T(1, 1) }, { think: T(2, 1) }, { think: T(2, 1) }, { think: T(3, 2) }, { think: T(3, 2) }, { think: T(4, 2) }, { think: T(5, 2) }]
};
export const playOf = (rank, kind) => ({ ...FOES[rank], ...((KIND_PLAY[kind] || {})[rank] || {}) });
// Win % of squads with this fighter in them (tools/monster-sim.mjs). Anybody not listed counts as 50, so new people just work.
export const RATING = {
  kael: 49, orphan: 48, cleo: 45, seraphina: 43, phattra: 50, thermaMoods: 42,   // two slots each, tools/newcomer-sim.mjs
  pyroclast: 66, rio: 55, sphinxBull: 51, flameDragon: 60, kira: 59, ezra: 58, horusBlade: 58, kaelYoung: 58, tidewarden: 55, wraith: 54, briarbow: 53, thug: 52, forestGolem: 48,
  shadowFiend: 48, veiledSpy: 48, londonBeak: 47, ironKnight: 47, trayServant: 47, jude: 46, compassScout: 46, talia: 45, rimeback: 45, bountyHunter: 43, bram: 43,
  scrapper: 41, enforcerRecruit: 40, enforcer: 35
};
// One ladder, one rank, three kinds of fight (Justin 2026-12-26: "3 v 3 quick match, 5 v 5 regular, 6 v 6 circle"). The game picks, never
// the player. Each kind is played by exactly the rules it has in Skirmish. A new kind = one entry here + its opponents in FOES.
export const KINDS = {
  quick: { name: 'Quick Match', size: 3, win: 'quick', how: 'First to 2 KOs wins.', fields: WIN_MODES.quick.maps.map((map) => ({ map })), opts: () => ({ bigTurns: quickRule('ranked') }) },
  duel: { name: 'Duel', size: 5, win: null, how: 'Beat their commander or their whole squad.', fields: ['classic', 'khemet', 'ashford', 'azurea', 'steamHall', 'steamHall', 1, 3].map((m) => (typeof m === 'number' ? { stage: m } : { map: m })), opts: () => ({}) },   // numbers = the water and the forest map of the five rivals
  circle: { name: 'Make Your Quota', size: 6, win: 'quota', how: 'Hold the glowing circle. 100% wins.', fields: [{ map: WIN_MODES.quota.maps[0] }], opts: () => ({ bigTurns: bigTurnsFor(6), winOpts: { overtime: true } }) }
};
export const KIND_IDS = Object.keys(KINDS);
// Every three fights bring each kind once, in a new order, and never the same kind twice in a row. Rank-up fights are always 5v5 duels.
function bag(seed, no) {
  const rng = mulberry32((seed + Math.imul(no + 1, 104729)) >>> 0), b = [...KIND_IDS];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
export function kindFor(rec) { return atGate(rec) ? 'duel' : rec.swap || dealt(rec); }
// v2.245 the re-roll (Justin: "if you don't wanna play 3v3 you can change it to something else"), paid with the gold of Story mode.
// win = what a won ranked fight pays, so somebody who only plays Ranked can buy one too.
export const REROLL = { cost: 40, win: 20 };
export const canReroll = (rec) => !atGate(rec);
// The same commander waits in another kind of fight: first the kind that doesn't come next anyway, then the third, then the first one
// again. Going round brings back the very same fight, so nobody can shop for an easy opponent. The kinds after it come as dealt.
export function reroll(rec) {
  const own = dealt(rec), next = dealt({ ...rec, n: rec.n + 1 }), ring = [own, ...KIND_IDS.filter((k) => k !== own).sort((a, b) => (a === next) - (b === next))];
  const { swap, ...rest } = rec, to = ring[(ring.indexOf(kindFor(rec)) + 1) % ring.length];
  return to === own ? rest : { ...rest, swap: to };
}
function dealt(rec) {
  const no = Math.floor(rec.n / 3); let b = KIND_IDS, last = KIND_IDS[2];   // the first three ever: small, regular, big
  for (let i = 1; i <= no; i++) { b = bag(rec.seed, i); if (b[0] === last) b.reverse(); last = b[2]; }
  return b[rec.n % 3];
}
// The same for the other two kinds (tools/rank-rating.mjs, 5000 and 2400 fights; the four who lost their ULT were measured again).
export const RATING_OF = {
  duel: RATING,
  quick: { rio: 53, sphinxBull: 59, thermaMoods: 66, phattra: 44, seraphina: 57, kael: 54, cleo: 52, orphan: 46, pyroclast: 70, flameDragon: 57, enforcer: 58, kira: 58, forestGolem: 53, seaSerpent: 48, tidewarden: 56, briarbow: 56, horusBlade: 55, bram: 53, veiledSpy: 53, thug: 52, rimeback: 50, ezra: 49, valkyrie: 48, bountyHunter: 47, enforcerRecruit: 46, wraith: 45, ironKnight: 45, shadowFiend: 40, jude: 39, talia: 39, compassScout: 38, scrapper: 37, trayServant: 36 },
  circle: { rio: 53, sphinxBull: 50, thermaMoods: 40, phattra: 58, kael: 62, cleo: 60, seraphina: 59, orphan: 58, forestGolem: 49, seaSerpent: 51, pyroclast: 61, kira: 56, tidewarden: 56, flameDragon: 55, ironKnight: 53, bram: 52, valkyrie: 52, horusBlade: 52, ezra: 52, briarbow: 51, enforcerRecruit: 51, rimeback: 51, shadowFiend: 45, thug: 47, veiledSpy: 47, wraith: 46, trayServant: 46, talia: 45, compassScout: 44, jude: 44, scrapper: 43, bountyHunter: 43, enforcer: 32 }
};
const rate = (team, by) => team.reduce((n, t) => n + (by[t] || 50) * (CONFIG.monsters[t].squadCost || 1), 0);
export function draft(tries, rng, kind = 'duel') {
  const by = RATING_OF[kind], size = KINDS[kind].size;
  let best = null; for (let i = 0; i < tries; i++) { const t = randomTeam(size, rng); if (!best || rate(t, by) > rate(best, by)) best = t; } return best;
}
// v2.250 subs in every ranked fight (Justin): the bench of the opponent, picked as carefully as their squad.
export function draftBench(team, tries, rng, kind = 'duel') {
  const by = RATING_OF[kind], n = benchSize(KINDS[kind].size);
  let best = null; for (let i = 0; i < tries; i++) { const b = randomBench(team, n, rng); if (!best || rate(b, by) > rate(best, by)) best = b; } return best;
}
// Who guards the door to rank i + 1: the five rivals in their order, the champion twice.
export const gateRival = (rank) => Math.min(rank, RIVALS.length - 1);
// The opponent waiting at this record. Always the same one until the fight is over, so backing out doesn't reroll it.
export function foeFor(rec) {
  const rng = mulberry32((rec.seed + Math.imul(rec.n + 1, 7919)) >>> 0), i = rankIndex(rec.div), door = atGate(rec), kind = kindFor(rec), K = KINDS[kind];
  const visit = rec.div === LEGEND && kind === 'duel' && Math.floor(rec.n / 3) % 2 === 1;   // in Legend a rival drops by in every second duel
  const play = playOf(door ? i + 1 : i, kind), cmd = COMMANDER_IDS[Math.floor(rng() * COMMANDER_IDS.length)], field = K.fields[Math.floor(rng() * K.fields.length)];
  const base = { ...play, kind, size: K.size, gate: door, seed: Math.floor(rng() * 1e9) };
  if (door || visit) { const r = door ? gateRival(i) : Math.floor(rng() * RIVALS.length); return { ...base, rival: r, name: RIVALS[r].name, stage: r, team: null, bench: draftBench(ORIGINAL_TEAM, play.draft, rng, kind), style: STAGES[r].style }; }   // rivals keep their own squad for now
  const team = withoutLeader(draft(play.draft, rng, kind), cmd);
  return { ...base, cmd, ...field, team, bench: draftBench(team, play.draft, rng, kind), style: null };
}
// v2.249 (Justin): once you are out of Bronze you see who waits and their playstyle (playstyle.js) before the fight, not their squad.
export const HIDE_FROM = 1;   // index in RANKS: 1 = Silver
export const hidesSquad = (rec) => rankIndex(rec.div) >= HIDE_FROM;
// createState's `subs` for this fight: the same rules for both, the safe zone walks along with the commander. mine = the player's bench.
export const subsOf = (f, mine) => ({ cost: SAFE.cost, walk: true, bench: { player: mine, enemy: f.bench } });
// What createState needs for this fight's board and rules (game, title board and sims all use it).
export function fieldOf(f) {
  const K = KINDS[f.kind], place = f.stage >= 0 ? { mapRows: STAGES[f.stage].map, arena: STAGES[f.stage].arena || null } : { map: f.map };
  return { ...place, ...(K.size === 5 ? {} : { squad: K.size }), ...(K.win ? { win: K.win } : {}), ...K.opts() };
}
