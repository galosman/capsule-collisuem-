// Every difficulty number of the harbor serpent fight, in ONE place (Justin, 2026-12-23: "Elden Ring hard, we'll figure it
// out later how to make it easier"). To ease it: less `hp` first, then less `ap`, then weaker `tell` hits.
// Check with: node tools/story-sim.mjs 200 serpent   (the computer plays your side)
export const SERPENT = {
  hp: 275, atk: 30, def: 16, move: 3, crit: 0.06,
  burst: { cost: 4, range: 4, mult: 0.9, splash: 0.5, once: true },        // Brine Burst
  ap: 7, rage: { below: 0.5, ap: 2 },                          // AP per turn, and the extra AP once it is hurt
  playerAp: 7,
  crumble: { first: 2, every: 2, n: 7, keep: 24, dmg: 12 },    // the quay: rounds 2, 4, 6...
  tell: { first: 3, every: 2, order: ['wave', 'coil'], wave: 42, coil: 50 }   // the big attacks it shows a whole turn ahead: rounds 3, 5, 7...
};
