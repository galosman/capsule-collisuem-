// Therma, phase 2 (v2.195, Justin: "a therma phase 2 glasses off character", "if she loses control ... hot fiery if she's super mad",
// "she can literally burst flames out her hands"): the opposite of the support on the field (glasses.js). Dangerous up close,
// fragile, and the fire costs her too. How she fights, the numbers and all words are Claude's picks. TESTERS ONLY: `tester: true`
// keeps her out of the ROSTER until openTesterUnits() (rules.js, called by main.js); delete the flag to open her to everybody.
// Art: Therma's own drawings (manifest `as`) + an aura that never goes out. Her own sheet = a manifest entry `thermaFire`.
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
export const MELTDOWN = {
  id: 'infernoAura', play: 'flames', name: 'Meltdown', kind: 'self', charge: 80, uses: 1, turns: 3, dmg: 11, color: 0xff6a1a,
  short: 'Burns enemies next to her, 3 turns',
  desc: 'She stops fighting it. For 3 turns every enemy next to her takes 11 fire damage, now and at the start of each of your next 2 turns.'
};
