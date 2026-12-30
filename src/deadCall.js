// Valen's ULT and his skeletons (v2.217, Justin 2026-12-30). Numbers + two pure picks; the rules are in rules.js ("the dead").
// ULT Re-Summon the Dead: "when they die you have a turn or two to res them back to you". Everybody of his side who fell within the last
//   `turns` turns stands up next to him, skeletons too, past the limit of two; teammates get the places first. Works for whichever side has him.
// Ability Raise the Dead (1 AP, Justin 2026-12-30: only their walking and hitting is free): one skeleton next to him, `max` at a time from the ability. A skeleton (cfg `auto`) moves and attacks by itself
//   for no AP, nobody steers it, one hit breaks it, and it doesn't count as somebody left standing.
// Whoever the ULT brings back can only act from the next turn on; a raised skeleton goes on the very turn it rises (v2.219). Skeletons as an ability = the coordinator's idea, Justin said yes. All numbers are Claude's picks.
export const RECALL = { turns: 2, health: 0.5, rest: 4, reach: 3 };   // rest = rounds until he can call again, reach = how far from him they may stand up
export const BONES = { type: 'boneSoldier', cost: 1, max: 2, reach: 2, every: 2 };   // every = one skeleton every so many rounds
export const BONE_UNITS = {
  boneSoldier: {
    name: 'Skeleton', element: 'Neutral', human: true, hp: 10, atk: 17, def: 0, move: 3, range: 1, crit: 0, model: 'boneSoldier', coat: 0x7fd8c8, hat: 0xbff0e6, unitClass: 'melee', auto: true,
    role: 'Raised by Valen', trait: 'Undead. Moves and attacks on its own. One hit breaks it, but Valen can bring it back.'
  }
};
// Is it time for the ULT? Two or more people are down, somebody is about to be gone for good, or a whole row of skeletons is waiting.
export const worthCalling = (fallen, isBones) => { const p = fallen.filter((u) => !isBones(u)); return p.length > 1 || p.some((u) => u.fell <= 1) || fallen.length - p.length > 2; };
