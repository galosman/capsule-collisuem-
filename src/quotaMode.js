// Capsule Coliseum: "Make Your Quota" (Justin 2026-12-23), a Skirmish mode on big maps. Pure, no DOM / Three.js.
// One glowing circle in the middle, big enough for a whole squad. Whoever has MORE people in it at the end of their own
// turn fills their Quota: 1 to 3 people is a big step each, everybody after that adds very little, so 3 inside and
// the rest fighting is the sweet spot, but nobody has to. Same number = nobody fills. When the watch hits zero, a team
// short of its Quota pays with everybody's health, the watch starts again and the next Quota is bigger.
// Knocking out the commander or everybody still wins. ALL the numbers to tune are in QUOTA.
import { WIN_MODES, holdersOf } from './objectives.js';
import { livingUnits, isProp, cfgOf, opposing, monstersLeft } from './rules.js';

export const QUOTA = {
  fill: [0, 10, 18, 25, 27, 28],   // by people in the circle; everyone past the last entry adds 1 more
  need: [60, 75, 90],              // 1st, 2nd, 3rd... Quota; the last one repeats
  rounds: [6, 5, 5],               // rounds on the watch for each of them
  pay: [0.25, 0.35, 0.5],          // share of full health everybody loses for a missed Quota
  radius: 2.95                     // of the circle, in tiles (6 across, 32 tiles)
};
const at = (list, i) => list[Math.min(i, list.length - 1)];
export const fillFor = (n) => at(QUOTA.fill, n) + Math.max(0, n - QUOTA.fill.length + 1);

export function circleTiles(n, r = QUOTA.radius) {
  const c = (n - 1) / 2, out = [];
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) if (Math.hypot(x - c, z - c) <= r) out.push({ x, z });
  return out;
}
export const inCircle = (s, team) => holdersOf(s, s.win.spots[0], team).length;
// What `team` would fill if its turn ended now.
export const fillNow = (s, team) => { const a = inCircle(s, team), b = inCircle(s, opposing(team)); return a > b ? Math.min(fillFor(a), s.win.need - s.win.score[team]) : 0; };
export const paid = (s, team) => s.win.score[team] >= s.win.need;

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
  if (out.length) { s.winner = out.length > 1 ? 'draw' : opposing(out[0]); s.winReason = 'objective'; }
  const was = w.goal; startWatch(w, w.no + 1); w.need = w.goal;
  return { type: 'quota', late, hits, share, need: was, next: w.goal, rounds: w.left };
}

WIN_MODES.quota = {
  name: 'Make Your Quota', short: 'MAKE YOUR QUOTA', ready: true, maps: ['court', 'court24'],
  note: 'Stand in the glowing circle to fill your Quota before the watch runs out. A team that comes up short pays with everybody’s health. Beating the commander still wins. Best with 6v6: 3 inside, 3 fighting.',
  banner: 'MAKE YOUR QUOTA',
  wonText: 'They missed their Quota, and everybody around them paid for it.', lostText: 'You missed your Quota, and everybody around you paid for it.',
  setup(s) { const w = { spots: [{ id: 'circle', round: true, tiles: circleTiles(s.board.length) }] }; startWatch(w, 0); w.need = w.goal; return w; },
  turn(s, ended) {
    const w = s.win, ev = [], n = inCircle(s, ended), add = fillNow(s, ended);
    if (add > 0) { w.score[ended] += add; ev.push({ type: 'fill', team: ended, n, add, total: w.score[ended], need: w.need, paid: paid(s, ended) }); }
    if (ended === 'enemy' && --w.left <= 0) ev.push(settle(s));
    return ev;
  },
  // The computer: a person more in the circle is worth what it adds to our meter plus what it takes from theirs.
  goals(s, team) {
    const foe = opposing(team), w = s.win, tiles = w.spots[0].tiles, f = (a, b, t) => (a > b ? Math.min(fillFor(a), Math.max(0, w.need - w.score[t])) : 0);
    const late = 1 + 0.5 * Math.max(0, 3 - w.left);
    return [{ tiles, w: 8, gain: (mates, foes) => {
      const more = f(mates + 1, foes, team) - f(mates, foes, team) + f(foes, mates, foe) - f(foes, mates + 1, foe);
      const open = paid(s, team) && paid(s, foe) ? 0 : 0.25;
      return Math.min(2, open + Math.max(0, more) / 12 * late);
    } }];
  }
};
