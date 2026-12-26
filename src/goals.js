// Capsule Coliseum: optional bonus goals (Justin approved 2026-12-25). Pure, no DOM. A goal never helps or hurts the fight,
// it only earns a ★. Kept as plain data { id, n } so it survives a reload.
// A new goal: one entry. `text(n)` finishes the sentence "Bonus: ...", `met(state, n)` is only asked after a win.
import { livingUnits, cfgOf, isProp } from './rules.js';

const fighters = (s) => livingUnits(s, 'player').filter((u) => !isProp(u) && !cfgOf(u).isSymbol);
const ults = (s) => { const g = s.ult && s.ult.player; return g ? (+g.used || 0) + Object.values(g.spent || {}).reduce((n, k) => n + (+k || 0), 0) : 0; };
export const GOALS = {
  fast: { text: (n) => 'win by turn ' + n, met: (s, n) => s.turnNumber <= n },
  clean: { text: () => 'win without losing anybody', met: (s) => !!s.win && s.win.score.enemy === 0 },
  crown: { text: () => 'win by taking down their commander', met: (s) => s.winReason === 'symbol' },
  calm: { text: () => 'win without using an ULT', met: (s) => ults(s) === 0 },
  healthy: { text: () => 'win with everybody left standing above half health', met: (s) => fighters(s).length > 0 && fighters(s).every((u) => u.hp * 2 > u.maxHp) }
};
// What a Quick Quota deals out, another one every fight. Two computers reach each of them in about one fight out of four or five.
export const QUICK_GOALS = [{ id: 'fast', n: 5 }, { id: 'clean' }, { id: 'crown' }, { id: 'calm' }, { id: 'healthy' }];
export const goalText = (g) => (g && GOALS[g.id] ? GOALS[g.id].text(g.n) : '');
export const goalMet = (g, s) => !!(g && GOALS[g.id]) && s.winner === 'player' && GOALS[g.id].met(s, g.n);
