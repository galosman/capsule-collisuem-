// Every difficulty number of the harbor serpent fight, in ONE place (Justin, 2026-12-23: "Elden Ring hard, we'll figure it
// out later how to make it easier"). To ease it: less `hp` first, then less `ap`, then weaker `tell` hits.
// Check with: node tools/story-sim.mjs 200 serpent   (the computer plays your side)
export const SERPENT = {
  hp: 275, atk: 30, def: 16, move: 3, crit: 0.06,
  burst: { cost: 4, range: 4, mult: 0.9, splash: 0.5, once: true },        // Brine Burst
  ap: 7, rage: { below: 0.5, ap: 2 },                          // AP per turn, and the extra AP once it is hurt
  playerAp: 7,
  crumble: { first: 2, every: 2, n: 7, keep: 24, dmg: 12 },    // the quay: rounds 2, 4, 6...
  tell: { first: 3, every: 2, order: ['wave', 'coil'], wave: 42, coil: 50 },  // the big attacks it shows a whole turn ahead: rounds 3, 5, 7...
  dive: { hurt: 30, rest: 4, away: 3 },                        // serpentTricks.js: dives away from a ULT, or once she lost `hurt` HP in one turn; ready again `rest` rounds later
  archers: { first: 4, every: 4, n: 2, reach: 5, who: 'kira', version: 'two' },   // water archers rise in rounds 4, 8, 12..., up to `n` at once
};
// How strong one archer is. Justin picked TWO HITS (2026-12-26); the others stay for tools/boss-sim.mjs. SERPENT.archers.version is the one in the game.
export const ARCHERS = {
  one: { name: 'ONE HIT', hp: 16, atk: 18, def: 6 },
  two: { name: 'TWO HITS', hp: 34, atk: 22, def: 6 },
  tough: { name: 'TOUGH', hp: 58, atk: 30, def: 8 }
};
