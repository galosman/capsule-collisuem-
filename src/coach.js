// First-timer hints (v2.65). Every prologue doubles as a simple tutorial: "Have you played before?" NO switches these on.
// Reusable: nothing here knows about a mission. main.js describes the moment (`now`) and reports what the player did
// (note); the coach returns at most one short line, shown in the existing hint pill, so the HUD gains nothing new.
// A hint goes away for good once its `done` action has happened, in whichever prologue that was. New hint = new entry.
//
// now: { lead, goal, protect, safe (nobody can fall), sel, canHit, picked, ability, left, who, ap, stuck, round, ult, path }   actions: select move attack ability end ult talk
export const HINTS = [
  { id: 'pick', done: 'select', when: (n) => !n.sel, text: (n) => n.goal + ' Start by tapping <b>' + n.lead + '</b>.', glow: null },
  { id: 'path', done: 'move', when: (n) => n.path, text: () => 'That\'s the route. Tap the same tile again to go.' },
  { id: 'hit2', done: 'attack', when: (n) => n.picked, text: () => 'Those are the odds. Tap the enemy again to hit.', glow: 'btnAttack' },
  { id: 'hit', done: 'attack', when: (n) => n.sel && n.canHit, text: () => 'Red means in reach. Tap a red enemy to see the damage first.' },
  { id: 'move', done: 'move', when: (n) => n.sel && !n.canHit, text: () => 'Blue tiles are where they can walk. Tap one to see the route.' },
  { id: 'special', done: 'ability', skip: 'end', when: (n) => n.sel && n.ability, text: (n) => 'The gold button is a special move: <b>' + n.ability + '</b>. Try it when it fits.', glow: 'btnAbility' },
  { id: 'two', done: 'end', when: (n) => n.sel && n.left === 1, text: (n) => 'Everyone gets <b>two actions</b> a turn, attacks or specials. After the second, <b>' + n.who + '</b> is stuck right there, so walk first.' },
  { id: 'end', done: 'end', when: (n) => n.stuck || n.ap < 2, text: () => 'Everyone shares the same AP, and it\'s used up. Press <b>END TURN</b>.', glow: 'btnEnd' },
  { id: 'guard', done: 'select', when: (n) => n.round > 1 && !n.sel && !n.safe, text: (n) => 'Keep <b>' + n.protect + '</b> safe: if they fall, the fight is lost.' },
  { id: 'ult', done: 'ult', when: (n) => n.ult, text: () => 'Your ULT is full. Tap the round gold button, once per fight.', glow: 'ultBtn' }
];
export const WALK_TIP = 'Drag the stick, or tap the ground, to walk. Get close to people and press the gold button.';

// store: { on(): bool, done(id): bool, finish(id) }
export function createCoach(store) {
  let last = null;
  return {
    current(now) {
      last = null; if (!store.on() || !now) return null;
      // ULT first: it is rare and easy to miss
      for (const h of [...HINTS].sort((a, b) => (b.id === 'ult') - (a.id === 'ult'))) if (!store.done(h.id) && h.when(now)) { last = h; return { id: h.id, text: h.text(now), glow: h.glow || null }; }
      return null;
    },
    // The player did something. Hints that teach it are finished if they had their chance (or it needs no teaching).
    note(action) {
      if (!store.on()) return;
      for (const h of HINTS) if (!store.done(h.id) && ((h.done === action && (h.id !== 'guard' || (last && last.id === 'guard'))) || (h.skip === action && last && last.id === h.id))) store.finish(h.id);
    },
    walkTip: () => (store.on() && !store.done('talk') ? WALK_TIP : null),
    talked() { if (store.on() && !store.done('talk')) store.finish('talk'); }
  };
}
