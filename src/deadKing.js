// Valen, First Maiden and Former King Cassius as characters everybody can play (v2.218, Justin 2026-12-30: "add valen and his allies to the game").
// ALL their numbers and words. The boss fight keeps its own versions (valenFight.js: valenBoss, undeadCassius, undeadMaiden), nothing here touches it.
// Rules: "the dead" in rules.js (raise + reSummon), numbers of the dead themselves in deadCall.js. Free modes only, not part of Story mode.
//  - Valen takes 2 squad slots (Justin). Ability = a skeleton on a tile next to him, ULT = fallen teammates stand up again: they wait until it is full, then two turns (v2.230, fallenWait in rules.js).
//  - First Maiden = "a buff character for valen supporting whatever her king needs" (Justin). While Valen stands, he is her king. Without him the player
//    picks who she helps, each turn anew (Claude's pick).
//  - Cassius: HIS SPECIAL MOVE IS JUSTIN'S ("he's a former king so I'll give him something cool"). Don't invent one: put it into `ability` below,
//    then a line in skillText.js, the rules and ai.js. Until then he only attacks.
export const RAISE = { cost: 1, max: 2, every: 2 };   // v2.220 Justin: a skeleton walks and hits for free, summoning it is 1 AP; every = one skeleton every so many turns
export const DEAD_KING_ULT = {
  id: 'reSummon', play: 'dead', name: 'Re-Summon the Dead', kind: 'self', slots: 2, charge: 85, uses: 1, color: 0x3fe8dc,
  short: 'Brings fallen teammates back',
  desc: 'Your fallen teammates stand up next to him at half health, skeletons of the last two turns too. Teammates wait for him until this ULT is full, then you have two turns. They act from your next turn on. Needs at least one fallen teammate.'
};
export const DEAD_KINGS = {
  valen: {
    name: 'Valen', element: 'Neutral', human: true, roster: true, foe: true, squadCost: 2, hp: 100, atk: 22, def: 15, move: 3, range: 1, crit: 0.05, model: 'valen', coat: 0x7a1420, hat: 0x3a3c44, unitClass: 'melee', recall: 'ult', brings: ['boneSoldier'],
    role: 'The Crimson King', trait: 'Human (Neutral). Never beaten in five hundred years of war. Takes 2 squad slots. He fights with a greatsword and raises skeletons that walk and hit on their own, and his ULT brings fallen teammates back.',
    ability: {
      id: 'raise', name: 'Raise the Dead', kind: 'raise', once: true, quick: true, ...RAISE,
      desc: 'Raises a skeleton on a free tile next to him. It walks and hits by itself, for no AP, every time you end your turn, this one included. One hit breaks it. Two at a time, one every second turn. Raising one doesn\'t use up one of his two actions.'
    }
  },
  firstMaiden: {
    name: 'First Maiden', element: 'Neutral', human: true, roster: true, foe: true, hp: 76, atk: 18, def: 11, move: 3, range: 1, crit: 0.05, movement: 'stride', model: 'firstMaiden', coat: 0x6a8a8a, hat: 0x3a4a4c, unitClass: 'melee', support: true, serves: 'valen', anyKing: true,
    role: 'Royal attendant', trait: 'Undead (Neutral). She gives her king whatever he needs most. With Valen on the team that is always him. Without him, you choose who she helps.',
    ability: {
      id: 'attend', name: 'For My King', kind: 'ally', cost: 0, range: 4, once: true, heal: 14, ward: 18,
      desc: 'Lifts her lantern for her king within 4 tiles and gives him what he needs most: takes off whatever holds him, else a shield (18 damage) if two or more enemies stand next to him, else 14 health if he is hurt, else +25% damage and +1 move this turn. Never the same shield or heal twice in a row. Without Valen, pick any friend. Free, once per turn.'
    }
  },
  cassius: {
    name: 'Former King Cassius', element: 'Neutral', human: true, roster: true, foe: true, hp: 118, atk: 27, def: 20, move: 2, range: 1, crit: 0.05, model: 'cassius', coat: 0x6a8a8a, hat: 0x3a4a4c, unitClass: 'melee',
    ability: null,   // JUSTIN'S: his special move goes here
    role: 'Former King', trait: 'Undead (Neutral). Slow, heavy armor, a big axe. His special move is still to come.'
  }
};
