// Capsule Coliseum: "Make Your Quota" (Justin 2026-12-23), a Skirmish mode on big maps. Pure, no DOM / Three.js.
// One glowing circle, big enough for a whole squad. After both teams have gone, whoever has MORE people in it adds to their win
// percentage (once a round: moving first gets you there first, moving second gets the last word): 1 to 3 people is a big step each, everybody after that adds very little, so 3 inside and the rest fighting
// is the sweet spot, but nobody has to. Same number = nobody gets anything. 50% = a Quota made, 100% = two Quotas = the win
// (Justin 2026-12-23: "you get to 100% you win or you capture it twice you win"). What you have filled is never lost.
// Every Quota made, by either team, moves the circle to a spot equally far from both, shown when somebody is close
// (`stay: true` = it stays in the middle). Knocking out the commander or everybody still wins. ALL the numbers are in QUOTA.
import { WIN_MODES, holdersOf, standsOn, winNow } from './objectives.js';
import { cfgOf, opposing, livingUnits, isProp } from './rules.js';

export const QUOTA = {
  fill: [0, 7, 12, 17, 18, 19],    // % by people in the circle; everyone past the last entry adds 1 more
  quotas: 2,                       // how many Quotas win the fight: 2 = 50% each
  radius: 2.95,                    // of the circle, in tiles (6 across, 32 tiles)
  base: 0.8,                       // commander health compared with a normal fight, so a team that runs at the base has a real chance
  bigBase: 1.1,                    // the same with big turns (double AP): a rush gets there a round earlier and hits harder
  side: 4,                         // how far from the middle the circle moves, in tiles each way along the fair line
  warn: 20,                        // the next spot shows once somebody needs this many % or less for a Quota
  // The clock (Justin 2026-12-23: "some type of time incentive"), three versions on trial, `winOpts.clock`:
  //   hit   every `rounds` rounds time is up: whoever is not in the circle loses `hurt` of their full health (never the last
  //         point, the commander is safe), then the circle moves
  //   most  time is up once: the higher % wins; level = the next % for anybody wins
  //   beat  time is up: the higher % is the one to beat, the other team starts again at 0 and has as long to get past it
  clock: { hit: { rounds: 4, hurt: 0.4 }, most: { rounds: 8 }, beat: { rounds: 5 } }
};
export const CLOCKS = ['hit', 'most', 'beat'];
const at = (list, i) => list[Math.min(i, list.length - 1)];
export const fillFor = (n) => at(QUOTA.fill, n) + Math.max(0, n - QUOTA.fill.length + 1);

export function circleTiles(n, shift = 0, r = QUOTA.radius) {
  const c = (n - 1) / 2 + shift, out = [];
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) if (Math.hypot(x - c, z - c) <= r) out.push({ x, z });
  return out;
}
export const inCircle = (s, team) => holdersOf(s, s.win.spots[0], team).length;
const step = 100 / QUOTA.quotas;
// The % at which `team` makes its next Quota.
export const nextMark = (s, team) => Math.min(100, (Math.floor(s.win.score[team] / step) + 1) * step);
// What `team` would add if the round ended now. It stops at the Quota it is working on.
// With a % to beat only the team that has to beat it still collects.
export const fillNow = (s, team) => { const c = s.win.clock; if (c && c.chaser && c.chaser !== team) return 0; const a = inCircle(s, team), b = inCircle(s, opposing(team)); return a > b ? Math.min(fillFor(a), nextMark(s, team) - s.win.score[team]) : 0; };

// Where the circle lies after `no` Quotas: the middle, one side, the other side, the middle...
function circleAt(n, w, no) { const shift = w.stay ? 0 : [0, w.flip, -w.flip][no % 3] * Math.min(QUOTA.side, Math.floor((n - 1) / 2 - 2.5)), c = (n - 1) / 2 + shift; return { id: 'circle', round: true, cx: c, cz: c, tiles: circleTiles(n, shift) }; }

// The next spot shows when somebody is close to a Quota or time is nearly up.
function showNext(s, w) {
  const near = ['player', 'enemy'].some((t) => fillable(w, t) && nextMark(s, t) < 100 && nextMark(s, t) - w.score[t] <= QUOTA.warn);
  w.next = !w.stay && !s.winner && (near || (w.clock && !w.clock.sudden && w.clock.kind !== 'most' && !w.clock.chaser && w.clock.left <= 2)) ? circleAt(s.board.length, w, w.no + 1) : null;
}
const fillable = (w, t) => !(w.clock && w.clock.chaser && w.clock.chaser !== t);
function move(s, w) { w.no++; w.spots = [circleAt(s.board.length, w, w.no)]; w.next = null; }
function fill(s, team) {
  const w = s.win, c = w.clock, n = inCircle(s, team), add = fillNow(s, team), mark = nextMark(s, team);
  const total = w.score[team] += add, made = total >= mark, won = total >= 100 || !!(c && (c.sudden || (c.chaser === team && total > c.beat)));
  if (won) winNow(s, team); else if (made) { move(s, w); if (c && c.kind === 'hit') c.left = QUOTA.clock.hit.rounds + 1; }   // + 1: this round still ticks
  return { type: 'fill', team, n, add, total, made, won, moved: made && !won && !w.stay };
}
// A round is over: one less on the clock, and at 0 whatever this version does.
function tick(s, c) {
  const w = s.win, p = w.score.player, e = w.score.enemy, ev = { type: 'clock', kind: c.kind, left: --c.left };
  if (c.left > 0) return [ev];
  const lead = p > e ? 'player' : e > p ? 'enemy' : null;
  if (c.kind === 'hit') {
    ev.hits = [];
    for (const u of livingUnits(s)) {
      if (cfgOf(u).isSymbol || isProp(u) || standsOn(u, w.spots[0].tiles)) continue;
      const dmg = Math.min(u.hp - 1, Math.round(u.maxHp * QUOTA.clock.hit.hurt)); if (dmg <= 0) continue;
      u.hp -= dmg; ev.hits.push({ unitId: u.id, dmg, hpAfter: u.hp });
    }
    move(s, w); c.left = QUOTA.clock.hit.rounds; c.no++;
  } else if (c.kind === 'most') { if (lead) { winNow(s, lead); ev.won = lead; } else { c.sudden = true; ev.sudden = true; } }
  else if (c.chaser) { ev.won = opposing(c.chaser); winNow(s, ev.won); }
  else {
    c.left = QUOTA.clock.beat.rounds; c.no++; move(s, w);
    if (lead) { c.chaser = opposing(lead); c.beat = w.score[lead]; w.score[c.chaser] = 0; ev.chaser = c.chaser; ev.beat = c.beat; } else ev.again = true;   // level: the round is played again
  }
  return [ev];
}

// The line on the result screen when the clock decided it.
function clockText(s, team) {
  const { score, clock: c } = s.win, us = team === 'player', foe = opposing(team);
  if (!c || c.kind === 'hit' || score[team] >= 100) return null;
  if (c.kind === 'most') return c.sudden ? 'Level when time was up. ' + (us ? 'You' : 'They') + ' got the next percentage.' : 'Time is up: ' + (us ? 'you have ' : 'they have ') + score[team] + '%, ' + (us ? 'they have ' : 'you have ') + score[foe] + '%.';
  if (!c.chaser) return null;
  return c.chaser === team ? (us ? 'You had ' : 'They had ') + c.beat + '% to beat, and ' + (us ? 'you' : 'they') + ' did.' : (us ? 'They' : 'You') + ' could not beat ' + (us ? 'your ' : 'their ') + c.beat + '%.';
}

WIN_MODES.quota = {
  name: 'Make Your Quota', short: 'MAKE YOUR QUOTA', ready: true, maps: ['court14', 'lane', 'court12', 'court13', 'court15', 'court', 'court24'], squad: 6,
  note: 'Have more people in the glowing circle than they do once both teams have gone, and your win percentage goes up. Every 50% is a Quota made, then the circle moves. 100% wins, and so does beating the commander. 6v6 on a big map.',
  banner: 'MAKE YOUR QUOTA',
  wonText: (s) => clockText(s, 'player') || 'You made your Quota twice. 100%.',
  lostText: (s) => clockText(s, 'enemy') || 'They made their Quota twice, before you did.',
  setup(s, { stay = false, flip = 1, clock = null } = {}) {
    const w = { need: 100, no: 0, stay: stay || s.board[0].includes('Void'), flip: flip < 0 ? -1 : 1, next: null };
    for (const u of s.units) if (cfgOf(u).isSymbol) u.hp = u.maxHp = Math.round(u.maxHp * (s.swings ? QUOTA.bigBase : QUOTA.base));
    if (QUOTA.clock[clock]) w.clock = { kind: clock, left: QUOTA.clock[clock].rounds, no: 1 };
    w.spots = [circleAt(s.board.length, w, 0)]; return w;
  },
  turn(s, ended) {
    if (ended !== 'enemy') return [];   // counted once a round, after both teams have gone
    const out = [], c = s.win.clock, team = ['player', 'enemy'].find((t) => fillNow(s, t) > 0);
    if (team) out.push(fill(s, team));
    if (c && !s.winner && !c.sudden) out.push(...tick(s, c));
    showNext(s, s.win); return out;
  },
  limit: (s) => { const c = s.win.clock; if (c && c.chaser) return opposing(c.chaser); const d = s.win.score.player - s.win.score.enemy; return d > 0 ? 'player' : d < 0 ? 'enemy' : 'draw'; },
  // The computer goes for the commander once it is a whole Quota behind.
  hunt: (s, team) => (s.win.score[opposing(team)] - s.win.score[team] >= step ? 1.2 : 0.25),
  // The computer: a person more in the circle is worth what it adds to our % plus what it takes from theirs.
  goals(s, team) {
    const foe = opposing(team), w = s.win, c = w.clock, f = (a, b, t) => (a > b && fillable(w, t) ? Math.min(fillFor(a), nextMark(s, t) - w.score[t]) : 0);
    const late = 1 + Math.max(0, Math.max(w.score.player, w.score.enemy) - 60) / 40;
    const due = !c ? 0 : c.kind === 'hit' ? [0, 1.6, 0.9][c.left] || 0 : 0, press = c && c.kind !== 'hit' && c.left <= 3 ? 1.5 : 1;   // out of the circle when time is up hurts
    return [{ tiles: w.spots[0].tiles, w: 8, gain: (mates, foes) => {
      const more = f(mates + 1, foes, team) - f(mates, foes, team) + f(foes, mates, foe) - f(foes, mates + 1, foe);
      return Math.max(due, Math.min(2, 0.25 + Math.max(0, more) / 9 * late * press));
    } }];
  }
};

// One line for the menu.
export const clockNote = (kind) => {
  const o = QUOTA.clock[kind]; if (!o) return '';
  return kind === 'hit' ? 'Every ' + o.rounds + ' turns time is up: everybody outside the circle loses ' + Math.round(o.hurt * 100) + '% health, then it moves. '
    : kind === 'most' ? 'Time is up after ' + o.rounds + ' turns: the higher percentage wins. '
      : o.rounds + ' turns, then round two: the lower percentage starts again at 0 and has ' + o.rounds + ' turns to beat the higher one. ';
};
