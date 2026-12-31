// Puffy & Ruffy, the playable pair (v2.233, Justin's spec 2026-12-30, called Sphinx & Bull there, so the ids still say sphinxBull: a cat and a dog on one tile, two broken Quota watches). ALL their
// numbers and words. The numbers are Claude's, Justin approved them. The story boss (quotaBeast.js, the same two) has its own numbers and
// shares only the drawings. One unit, two squad slots, one tile. Two forms = two unit types:
//  - sphinxBull      the two pets ("sphinx_bull_basic" in the spec): fast, weak, a normal attack costs only 1 AP. No skills.
//  - sphinxBullBig   cursed ("sphinx_bull_cursed"): what they turn into for the rest of the fight, 0 AP and no action, from turn 1 on. The
//                    share of health stays the same. TWO skills (`ability` + `ability2`, see `second` in rules.js) and their ULT.
// Puffy talks (water bowls, playing with balls), Ruffy only ever says "Ruff!".
export const PAIR = {
  burn: 5, burnTurns: 2,   // the ULT's fire: health per own turn, how often
  crash: 2,                // extra damage when somebody can't be pushed any further
  bite: 5                  // Respect Us!: the first one each enemy turn who hits them from the next tile
};
const base = { name: 'Puffy & Ruffy', element: 'Neutral', squadCost: 2, unitClass: 'melee', range: 1 };
export const SPHINX_BULL = {
  sphinxBull: {
    ...base, roster: true, foe: true, hp: 100, atk: 14, def: 12, move: 4, crit: 0.05, attackCost: 1, turnsInto: 'sphinxBullBig', brings: ['sphinxBullBig'],
    role: 'Two pets, one grudge',
    trait: 'A cat and a dog (Neutral), one unit. Takes 2 squad slots. As pets they are quick and weak: Nip & Scratch, their attack, costs only 1 AP. "Who\'s Gonna Stop Us?!" costs nothing, works from turn 1 on and turns them into the beast for the rest of the fight (140 HP, ATK 25, DEF 18, Move 3), with the same share of health.'
  },
  sphinxBullBig: {
    ...base, hp: 140, atk: 25, def: 18, move: 3, crit: 0.08, respect: true,
    role: 'The beast',
    trait: 'The watches are broken and nobody holds the leash any more. Takes 2 squad slots, stands on one tile. Maul & Hex: Ruffy bites, Puffy burns. Respect Us!: the first enemy each turn who hits them from the next tile loses 5 health.',
    ability: { id: 'fetch', name: 'Fetch This!', kind: 'arc', cost: 2, range: 1, mult: 0.75, once: true, color: 0xa04ae0, desc: 'Ruffy charges into the 3 tiles in front of them: 75% damage to every enemy there, and each is pushed back 1 tile. Blocked = 2 more damage. Over an edge or a gap = they fall. Once per turn, no counter.' },
    ability2: { id: 'leash', name: 'Two-Legs\' Leash', kind: 'enemy', cost: 2, range: 3, mult: 0.5, once: true, color: 0x9a5aff, desc: 'Puffy snaps a leash of dark magic around an enemy within 3 tiles: 50% damage and 1 less move on their next turn. Once per turn, no counter.' }
  }
};
export const OVERDRIVE = {
  id: 'overdrive', play: 'quake', name: '-00:01:14 Overdrive', kind: 'tile', slots: 2, charge: 80, uses: 1, range: 1, radius: 1, dmg: 22, color: 0x9a4aff,
  short: 'A 3×3 of fire that throws everybody back',
  desc: '"Our Own Water Bowl!" A 3×3 around them or around a tile next to them: 22 damage to every enemy in it, they burn for 5 health in each of their next 2 turns and are pushed back 1 tile. A commander is hit, but never pushed or burned.'
};
// What Puffy shouts (Claude's lines around Justin's attack names).
export const PAIR_WORDS = {
  transform: ['Who\'s gonna stop us?!', 'Ruff!'], fetch: ['Fetch THIS!', 'Ruff!'], leash: ['How do YOU like the leash, two-legs?', 'Ruff!'], ult: ['Our own water bowl!', 'Ruff! Ruff!']
};
