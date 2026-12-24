// Capsule Coliseum: "Make Your Quota" (Justin 2026-12-23), a Skirmish mode on big maps. Pure, no DOM / Three.js.
// One glowing circle, big enough for a whole squad. After both teams have gone, whoever has MORE people in it adds to their win
// percentage (once a round: moving first gets you there first, moving second gets the last word): 1 to 3 people is a big step each, everybody after that adds very little, so 3 inside and the rest fighting
// is the sweet spot, but nobody has to. Same number = nobody gets anything. 50% = a Quota made, 100% = two Quotas = the win
// (Justin 2026-12-23: "you get to 100% you win or you capture it twice you win"). What you have filled is never lost.
// Every Quota made, by either team, moves the circle to a spot equally far from both, shown when somebody is close
// (`stay: true` = it stays in the middle). Knocking out the commander or everybody still wins. ALL the numbers are in QUOTA.
import { WIN_MODES, holdersOf, winNow } from './objectives.js';
import { cfgOf, opposing } from './rules.js';

export const QUOTA = {
  fill: [0, 7, 12, 17, 18, 19],    // % by people in the circle; everyone past the last entry adds 1 more
  quotas: 2,                       // how many Quotas win the fight: 2 = 50% each
  radius: 2.95,                    // of the circle, in tiles (6 across, 32 tiles)
  base: 0.8,                       // commander health compared with a normal fight, so a team that runs at the base has a real chance
  bigBase: 1.1,                    // the same with big turns (double AP): a rush gets there a round earlier and hits harder
  side: 4,                         // how far from the middle the circle moves, in tiles each way along the fair line
  warn: 20                         // the next spot shows once somebody needs this many % or less for a Quota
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

// Where the circle lies after `no` Quotas: the middle, one side, the other side, the middle...
function circleAt(n, w, no) { const shift = w.stay ? 0 : [0, w.flip, -w.flip][no % 3] * Math.min(QUOTA.side, Math.floor((n - 1) / 2 - 2.5)), c = (n - 1) / 2 + shift; return { id: 'circle', round: true, cx: c, cz: c, tiles: circleTiles(n, shift) }; }

WIN_MODES.quota = {
  name: 'Make Your Quota', short: 'MAKE YOUR QUOTA', ready: true, maps: ['court14', 'lane', 'court12', 'court13', 'court15', 'court', 'court24'], squad: 6,
  note: 'Have more people in the glowing circle than they do once both teams have gone, and your win percentage goes up. Every 50% is a Quota made, then the circle moves. 100% wins, and so does beating the commander. 6v6 on a big map.',
  banner: 'MAKE YOUR QUOTA',
  wonText: 'You made your Quota twice. 100%.', lostText: 'They made their Quota twice, before you did.',
  setup(s, { stay = false, flip = 1 } = {}) {
    const w = { need: 100, no: 0, stay: stay || s.board[0].includes('Void'), flip: flip < 0 ? -1 : 1, next: null };
    for (const u of s.units) if (cfgOf(u).isSymbol) u.hp = u.maxHp = Math.round(u.maxHp * (s.swings ? QUOTA.bigBase : QUOTA.base));
    w.spots = [circleAt(s.board.length, w, 0)]; return w;
  },
  turn(s, ended) {
    if (ended !== 'enemy') return [];   // counted once a round, after both teams have gone
    const team = ['player', 'enemy'].find((t) => fillNow(s, t) > 0); if (!team) return [];
    const w = s.win, n = inCircle(s, team), add = fillNow(s, team), mark = nextMark(s, team);
    const total = w.score[team] += add, made = total >= mark, won = total >= 100;
    if (won) winNow(s, team);
    else if (made) { w.no++; w.spots = [circleAt(s.board.length, w, w.no)]; w.next = null; }
    // The Quota that wins the fight moves nothing, so only a team's earlier ones announce a new spot.
    if (!w.stay && !won && ['player', 'enemy'].some((t) => nextMark(s, t) < 100 && nextMark(s, t) - w.score[t] <= QUOTA.warn)) w.next = circleAt(s.board.length, w, w.no + 1);
    return [{ type: 'fill', team, n, add, total, made, won, moved: made && !won && !w.stay }];
  },
  limit: (s) => { const d = s.win.score.player - s.win.score.enemy; return d > 0 ? 'player' : d < 0 ? 'enemy' : 'draw'; },
  // The computer goes for the commander once it is a whole Quota behind.
  hunt: (s, team) => (s.win.score[opposing(team)] - s.win.score[team] >= step ? 1.2 : 0.25),
  // The computer: a person more in the circle is worth what it adds to our % plus what it takes from theirs.
  goals(s, team) {
    const foe = opposing(team), w = s.win, f = (a, b, t) => (a > b ? Math.min(fillFor(a), nextMark(s, t) - w.score[t]) : 0);
    const late = 1 + Math.max(0, Math.max(w.score.player, w.score.enemy) - 60) / 40;
    return [{ tiles: w.spots[0].tiles, w: 8, gain: (mates, foes) => {
      const more = f(mates + 1, foes, team) - f(mates, foes, team) + f(foes, mates, foe) - f(foes, mates + 1, foe);
      return Math.min(2, 0.25 + Math.max(0, more) / 9 * late);
    } }];
  }
};
