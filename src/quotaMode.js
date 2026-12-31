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
  base: 1.15,                      // commander health compared with a duel (125): 144, so a team that runs at the base has a real chance
  bigBase: 1.58,                   // 198, the same with big turns (double AP): a rush gets there a round earlier and hits harder
  side: 4,                         // how far from the middle the circle moves, in tiles each way along the fair line
  warn: 20,                        // the next spot shows once somebody needs this many % or less for a Quota
  // Overtime (Justin 2026-12-23: "heavy hit should start around round 7 kinda like a OT thing", "at round 7 the timer starts"),
  // `winOpts.overtime`: from round `from` on a timer of `every` rounds runs. Each time it is up, whoever is not in the circle loses `hurt` of their full health (never the
  // last point; commanders are safe, at the base and on the field), then the circle moves.
  overtime: { from: 7, every: 2, hurt: 0.4 }
};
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
export const fillNow = (s, team) => { const a = inCircle(s, team), b = inCircle(s, opposing(team)); return a > b ? Math.min(fillFor(a), nextMark(s, team) - s.win.score[team]) : 0; };

// What to tell the player about the circle right now: `clock` = overtime runs, `left` = rounds until the heavy hit (this one included),
// `last` = it hits as this round ends, so everybody has to stand in the lit circle now; `moves` = the circle is gone after this round
// if nobody moves any more (the hit lands, or somebody fills their Quota).
export function circlePlan(s) {
  const w = s.win, c = w.clock && w.clock.over ? w.clock : null, last = !!c && c.left === 1;
  const filled = ['player', 'enemy'].some((t) => { const add = fillNow(s, t), m = nextMark(s, t); return add > 0 && m < 100 && w.score[t] + add >= m; });
  return { clock: !!c, left: c ? c.left : 0, last, moves: !w.stay && (last || filled) };
}

// Where the circle lies after `no` Quotas: the middle, one side, the other side, the middle...
function circleAt(n, w, no) { const shift = w.stay ? 0 : [0, w.flip, -w.flip][no % 3] * Math.min(QUOTA.side, Math.floor((n - 1) / 2 - 2.5)), c = (n - 1) / 2 + shift; return { id: 'circle', round: true, cx: c, cz: c, tiles: circleTiles(n, shift) }; }

// The next spot shows when somebody is close to a Quota or a heavy hit is near.
function showNext(s, w) {
  const near = ['player', 'enemy'].some((t) => nextMark(s, t) < 100 && nextMark(s, t) - w.score[t] <= QUOTA.warn);
  w.next = !w.stay && !s.winner && (near || (w.clock && w.clock.over && w.clock.left <= 2)) ? circleAt(s.board.length, w, w.no + 1) : null;
}
function move(s, w) { w.no++; w.spots = [circleAt(s.board.length, w, w.no)]; w.next = null; }
function fill(s, team) {
  const w = s.win, c = w.clock, n = inCircle(s, team), add = fillNow(s, team), mark = nextMark(s, team);
  const total = w.score[team] += add, made = total >= mark, won = total >= 100;
  if (made) { w.makers = w.makers || {}; for (const u of holdersOf(s, w.spots[0], team)) w.makers[u.id] = (w.makers[u.id] || 0) + 1; }   // who stood in it, for the character records
  if (won) winNow(s, team); else if (made) { move(s, w); if (c && c.left <= 1) c.left = 2; }   // the circle just jumped: the hit waits a round
  return { type: 'fill', team, n, add, total, made, won, moved: made && !won && !w.stay };
}
// A round is over: one less until the heavy hit, and at 0 it lands. `start` = the round that begins now is the first one of overtime.
function tick(s, c) {
  const w = s.win, o = QUOTA.overtime, ev = { type: 'clock', left: --c.left };
  if (!c.over && s.turnNumber >= o.from) c.over = ev.start = true;
  if (c.left > 0) return [ev];
  ev.hits = [];
  for (const u of livingUnits(s)) {
    if (cfgOf(u).isSymbol || u.cmd || isProp(u) || standsOn(u, w.spots[0].tiles)) continue;
    const dmg = Math.min(u.hp - 1, Math.round(u.maxHp * o.hurt)); if (dmg <= 0) continue;
    u.hp -= dmg; ev.hits.push({ unitId: u.id, dmg, hpAfter: u.hp });
  }
  move(s, w); c.left = o.every;
  return [ev];
}

WIN_MODES.quota = {
  name: 'Make Your Quota', short: 'MAKE YOUR QUOTA', ready: true, maps: ['court14', 'lane', 'court12', 'court13', 'court15', 'court', 'court24'], squad: 6,
  note: 'Have more people in the glowing circle than they do once both teams have gone, and your win percentage goes up. Every 50% is a Quota made, then the circle moves. 100% wins, and so does beating the commander. 6v6 on a big map.',
  banner: 'MAKE YOUR QUOTA',
  wonText: 'You made your Quota twice. 100%.',
  lostText: 'They made their Quota twice, before you did.',
  setup(s, { stay = false, flip = 1, overtime = false } = {}) {
    const w = { need: 100, no: 0, stay: stay || s.board[0].includes('Void'), flip: flip < 0 ? -1 : 1, next: null };
    for (const u of s.units) if (cfgOf(u).isSymbol) u.hp = u.maxHp = Math.round(u.maxHp * (s.big ? QUOTA.bigBase : QUOTA.base));
    if (overtime) w.clock = { left: QUOTA.overtime.from - 1 + QUOTA.overtime.every, over: false };
    w.spots = [circleAt(s.board.length, w, 0)]; return w;
  },
  turn(s, ended) {
    if (ended !== 'enemy') return [];   // counted once a round, after both teams have gone
    const out = [], c = s.win.clock, team = ['player', 'enemy'].find((t) => fillNow(s, t) > 0);
    if (team) out.push(fill(s, team));
    if (c && !s.winner) out.push(...tick(s, c));
    showNext(s, s.win); return out;
  },
  limit: (s) => { const d = s.win.score.player - s.win.score.enemy; return d > 0 ? 'player' : d < 0 ? 'enemy' : 'draw'; },
  // The computer goes for the commander once it is a whole Quota behind.
  hunt: (s, team) => (s.win.score[opposing(team)] - s.win.score[team] >= step ? 1.2 : 0.25),
  // The computer: a person more in the circle is worth what it adds to our % plus what it takes from theirs.
  goals(s, team) {
    const foe = opposing(team), w = s.win, c = w.clock, f = (a, b, t) => (a > b ? Math.min(fillFor(a), nextMark(s, t) - w.score[t]) : 0);
    const late = 1 + Math.max(0, Math.max(w.score.player, w.score.enemy) - 60) / 40;
    const due = c ? [0, 1.6, 0.9][c.left] || 0 : 0;   // being outside when the hit lands hurts
    return [{ tiles: w.spots[0].tiles, w: 8, gain: (mates, foes, u) => {
      const more = f(mates + 1, foes, team) - f(mates, foes, team) + f(foes, mates, foe) - f(foes, mates + 1, foe);
      return Math.max(u && u.cmd ? 0 : due, Math.min(2, 0.25 + Math.max(0, more) / 9 * late));
    } }];
  }
};
