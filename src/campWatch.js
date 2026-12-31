// Who is camping? The watch half of campBreaker.js (kept apart because rules.js calls it at every end of a turn). Pure.
import { livingUnits, cfgOf, isProp, isBones, chebyshev, symbolOf } from './rules.js';

export const CAMP = {
  turns: 2,        // so many own turns ended at home in a row = a camp
  sure: 4,         // it never gets surer than this, so so many turns away from home make it stop
  share: 0.7,      // so much of the team has to be there
  near: (size) => Math.max(3, Math.round(size * 0.35)),   // tiles around the base that count as home
  ways: ['fade', 'fade', 'out'],   // what it tries (campBreaker.js)
  tries: 14,       // counter-turns it thinks through (ranked Bronze uses fewer)
  ready: 3,        // it comes prepared (breakCamps.ready) when your squad is made for it or you camped in your last fight
  habit: 0.6       // ... which means so much of your turns there
};
export const people = (s, team) => livingUnits(s, team).filter((u) => !cfgOf(u).isSymbol && !isProp(u) && !isBones(u));

// A squad made for it: shooters (2 tiles or more) with a healer or defender, or nobody but shooters, at least half of them shooters. Anybody else in it may be one in four.
const HELP = ['aegis', 'regrowth', 'offering', 'mend', 'holdLine', 'fortify', 'glasses'];
export function campSquad(s, team) {
  const l = people(s, team).map(cfgOf), far = l.filter((c) => c.range >= 2), help = l.filter((c) => c.range < 2 && (c.unitClass === 'defender' || HELP.includes((c.ability || {}).id)));
  return far.length >= Math.max(2, l.length / 2) && (far.length + help.length) / l.length >= 0.75;
}
// createState breakCamps: true or { tries, ready }; ready = the player camped in the last fight. The enemy side is the computer
export function watchCamps(s, o) { s.breakCamps = o.tries || CAMP.tries; s.camp = { player: o.ready || campSquad(s, 'player') ? CAMP.ready : 0, enemy: 0, n: { player: 0, enemy: 0 }, all: { player: 0, enemy: 0 } }; }
export function noteCamp(s, team, size) {
  if (!s.breakCamps) return;
  const home = symbolOf(s, team), l = people(s, team);
  const there = home ? l.filter((u) => chebyshev(u, home) <= CAMP.near(size)).length : 0;
  const c = s.camp;   // one step out doesn't make it forget at once
  const now = l.length > 0 && there / l.length >= CAMP.share; c[team] = now ? Math.min(CAMP.sure, c[team] + 1) : Math.max(0, c[team] - 1);
  c.all[team]++; if (now) c.n[team]++;
}
// Did this side camp for most of the fight? main.js remembers it for the next one.
export const camped = (s, team) => !!(s.camp && s.camp.all[team] >= 3 && s.camp.n[team] / s.camp.all[team] >= CAMP.habit);
export const camping = (s, team) => !!(s.breakCamps && s.camp[team] >= CAMP.turns);

