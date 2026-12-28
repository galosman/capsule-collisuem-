// Therma, phase 2 (v2.195, Justin: "a therma phase 2 glasses off character", "if she loses control ... hot fiery if she's super mad",
// "she can literally burst flames out her hands"): the opposite of the support on the field (glasses.js). Dangerous up close,
// fragile, and the fire costs her too. How she fights, the numbers and all words are Claude's picks. TESTERS ONLY: `tester: true`
// keeps her out of the ROSTER until openTesterUnits() (rules.js, called by main.js); delete the flag to open her to everybody.
// Art: Justin's seven sheets (v2.197, tools/cut-fire-therma.py). Still missing: her walk.
export const FIRE = { mult: 0.9, burn: { dmg: 6, turns: 2, color: 0xff6a1e }, heat: 6 };   // heat = health every Flame Burst costs her, never her last point
export const THERMA_FIRE = {
  name: 'Therma, Glasses Off', element: 'Fire', human: true, roster: true, tester: true, hp: 82, atk: 27, def: 9, move: 3, range: 1, crit: 0.08, movement: 'stride', lavaImmune: true,
  model: 'thermaFire', coat: 0x1c2030, hat: 0x141216, unitClass: 'melee', form: 'therma',
  role: 'Out of Control', trait: 'Human. She got too angry, and the glasses came off by themselves. Hits hard up close, falls fast. She doesn\'t calm anybody any more. Lava doesn\'t hurt her.',
  ability: {
    id: 'flameBurst', name: 'Flame Burst', kind: 'arc', cost: 3, range: 2, mult: FIRE.mult,
    desc: `Flames burst out of her hands and hit every enemy on the 3 tiles in front of her (1x3). They keep burning: ${FIRE.burn.dmg} damage at the start of their next ${FIRE.burn.turns} turns. No counter. Each one costs her ${FIRE.heat} health.`
  }
};
// v2.198 (Justin: "I want the move to be like a flamethrower", "Or should that be her ult?"): the ULT is one long stream of fire that
// opens up in front of her, and the ground keeps burning. dmg = the stream, ground = whoever still stands in the fire at the start of
// your next turns, reach = tiles away. Shape (jetTiles in rules.js): 1 tile right in front of her, 3 wide from there on.
const JET = { reach: 4, dmg: 20, ground: 8, turns: 3 };
export const MELTDOWN = {
  id: 'meltdown', play: 'jet', name: 'Meltdown', kind: 'tile', charge: 80, uses: 1, ...JET, color: 0xff6a1a,
  short: `A flamethrower ${JET.reach} tiles long, the ground keeps burning`,
  desc: `She stops fighting it: a stream of fire pours out of both hands, ${JET.reach} tiles long and 3 wide. Every enemy in it takes ${JET.dmg} fire damage. The ground burns on: whoever still stands there at the start of your next ${JET.turns - 1} turns takes ${JET.ground}. Tall obstacles stop the fire.`
};
