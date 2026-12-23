// Capsule Coliseum: "Make Your Quota" (Justin 2026-12-23), a Skirmish mode on big maps. Pure, no DOM / Three.js.
// One glowing circle in the middle, big enough for a whole squad. Whoever has MORE people in it at the end of their own
// turn fills their Quota: 1 to 3 people is a big step each, everybody after that adds very little, so 3 inside and
// the rest fighting is the sweet spot, but nobody has to. Same number = nobody fills. When the watch hits zero, a team short
// of its Quota pays with everybody's health, the watch starts again, the next Quota is bigger and the circle moves to a spot
// equally far from both teams, shown 2 rounds early (Justin tries this first; `stay: true` = it stays in the middle).
// Knocking out the commander or everybody still wins. ALL the numbers to tune are in QUOTA.
import { WIN_MODES, holdersOf } from './objectives.js';
import { livingUnits, isProp, cfgOf, opposing, monstersLeft } from './rules.js';

export const QUOTA = {
  fill: [0, 10, 18, 25, 27, 28],   // by people in the circle; everyone past the last entry adds 1 more
  need: [45, 55, 65],              // 1st, 2nd, 3rd... Quota; the last one repeats
  rounds: [6, 5, 5],               // rounds on the watch for each of them
  pay: [0.25, 0.35, 0.5],          // share of full health everybody loses for a missed Quota
  radius: 2.95,                    // of the circle, in tiles (6 across, 32 tiles)
  base: 1.3,                       // commanders have this much more health, or running at the base beats playing for the circle
  side: 4,                         // how far from the middle the circle moves, in tiles each way along the fair line
  warn: 2                          // the next spot shows this many rounds before the watch hits zero
};
const at = (list, i) => list[Math.min(i, list.length - 1)];
export const fillFor = (n) => at(QUOTA.fill, n) + Math.max(0, n - QUOTA.fill.length + 1);

export function circleTiles(n, shift = 0, r = QUOTA.radius) {
  const c = (n - 1) / 2 + shift, out = [];
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) if (Math.hypot(x - c, z - c) <= r) out.push({ x, z });
  return out;
}
export const inCircle = (s, team) => holdersOf(s, s.win.spots[0], team).length;
// What `team` would fill if its turn ended now.
export const fillNow = (s, team) => { const a = inCircle(s, team), b = inCircle(s, opposing(team)); return a > b ? Math.min(fillFor(a), s.win.need - s.win.score[team]) : 0; };
export const paid = (s, team) => s.win.score[team] >= s.win.need;

// Where the circle lies for Quota number `no`: the middle, one side, the other side, the middle...
function circleAt(n, w, no) { const shift = w.stay ? 0 : [0, w.flip, -w.flip][no % 3] * Math.min(QUOTA.side, Math.floor((n - 1) / 2 - 2.5)), c = (n - 1) / 2 + shift; return { id: 'circle', round: true, cx: c, cz: c, tiles: circleTiles(n, shift) }; }
function showNext(s) { const w = s.win; w.next = !w.stay && w.left <= QUOTA.warn ? circleAt(s.board.length, w, w.no + 1) : null; }
function startWatch(w, no) { w.no = no; w.goal = at(QUOTA.need, no); w.left = at(QUOTA.rounds, no); w.score = { player: 0, enemy: 0 }; }

// The watch is at zero: everybody on a team that is short pays. Returns the event to show.
function settle(s) {
  const w = s.win, share = at(QUOTA.pay, w.no), late = ['player', 'enemy'].filter((t) => w.score[t] < w.goal), hits = [];
  for (const t of late) for (const u of livingUnits(s, t)) {
    if (isProp(u)) continue;
    const damage = Math.min(u.hp, Math.ceil(u.maxHp * share)); u.hp -= damage; if (u.hp <= 0) u.alive = false;
    hits.push({ unitId: u.id, damage, hpAfter: u.hp, killed: !u.alive });
  }
  const out = late.filter((t) => !s.units.some((u) => u.team === t && u.alive && cfgOf(u).isSymbol) || !monstersLeft(s, t));
  // Both sides out at once: the one that had filled more wins.
  if (out.length) { const lead = w.score.player - w.score.enemy; s.winner = out.length < 2 ? opposing(out[0]) : lead > 0 ? 'player' : lead < 0 ? 'enemy' : 'draw'; s.winReason = 'objective'; }
  const was = w.goal; startWatch(w, w.no + 1); w.need = w.goal; w.spots = [circleAt(s.board.length, w, w.no)]; w.next = null;
  return { type: 'quota', late, hits, share, need: was, next: w.goal, rounds: w.left, moved: !w.stay };
}

WIN_MODES.quota = {
  name: 'Make Your Quota', short: 'MAKE YOUR QUOTA', ready: true, maps: ['court14', 'lane', 'court12', 'court13', 'court15', 'court', 'court24'], squad: 6,
  note: 'Stand in the glowing circle to fill your Quota before the watch runs out. A team that comes up short pays with everybody’s health, then the circle moves. Beating the commander still wins. 6v6 on a big map.',
  banner: 'MAKE YOUR QUOTA',
  wonText: 'They missed their Quota, and everybody around them paid for it.', lostText: 'You missed your Quota, and everybody around you paid for it.',
  setup(s, { stay = false, flip = 1 } = {}) { const w = { stay: stay || s.board[0].includes('Void'), flip: flip < 0 ? -1 : 1, next: null }; startWatch(w, 0); w.need = w.goal;
    for (const u of s.units) if (cfgOf(u).isSymbol) u.hp = u.maxHp = Math.round(u.maxHp * QUOTA.base);
    w.spots = [circleAt(s.board.length, w, 0)]; return w; },
  turn(s, ended) {
    const w = s.win, ev = [], n = inCircle(s, ended), add = fillNow(s, ended);
    if (add > 0) { w.score[ended] += add; ev.push({ type: 'fill', team: ended, n, add, total: w.score[ended], need: w.need, paid: paid(s, ended) }); }
    if (ended === 'enemy' && --w.left <= 0) ev.push(settle(s));
    showNext(s);
    return ev;
  },
  // The computer goes for the commander once its own Quota is made.
  hunt: (s, team) => (paid(s, team) ? 1.5 : 0.25),
  // The computer: a person more in the circle is worth what it adds to our meter plus what it takes from theirs.
  goals(s, team) {
    const foe = opposing(team), w = s.win, tiles = w.spots[0].tiles, f = (a, b, t) => (a > b ? Math.min(fillFor(a), Math.max(0, w.need - w.score[t])) : 0);
    const late = 1 + 0.5 * Math.max(0, 3 - w.left);
    // Nothing left to win here and the next spot is known: start walking.
    const go = w.next && paid(s, team) ? [{ tiles: w.next.tiles, w: 8, gain: (mates) => (mates > 2 ? 0.2 : 0.6) }] : [];
    return [...go, { tiles, w: 8, gain: (mates, foes) => {
      const more = f(mates + 1, foes, team) - f(mates, foes, team) + f(foes, mates, foe) - f(foes, mates + 1, foe);
      const open = paid(s, team) && paid(s, foe) ? 0 : 0.25;
      return Math.min(2, open + Math.max(0, more) / 12 * late);
    } }];
  }
};
