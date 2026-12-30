// Kwame and Sora, two of Mayor Therma's assistants, as characters everybody can play (v2.229, Justin 2026-12-30: "Add kwame and sora to main game").
// ALL their numbers and words. Their story versions keep their own (rescue* thermaRescue.js, war* valenFight.js, huntGuard beakHunt.js),
// nothing here touches them. Free modes only, not part of Story mode; random squads of the computer may hold them (`foe`). One slot each, no ULT.
//  - Kwame: a tank with the String Loop. Its rules and numbers are shared by every Kwame: stringLoop.js.
//  - Sora: "Our favorite medic" (Justin). Quick, hits from 2 tiles away, heals herself or whoever stands next to her.
// Drawings: assets/sprites/kwame + sora (lazy: loaded when somebody fields them).
import { STRING_ABILITY } from './stringLoop.js';
export const CITY_TEAM = {
  kwame: {
    name: 'Kwame', element: 'Neutral', human: true, roster: true, foe: true, hp: 132, atk: 21, def: 18, move: 3, range: 1, crit: 0.05, model: 'kwame', coat: 0x2e2c2a, hat: 0x1e1814, unitClass: 'defender',
    role: 'Tank', trait: 'Human (Neutral). One of Mayor Therma\'s people. Always has a rope and always has his radio on. Tie two enemies together and hit one of them, or tie a fragile friend to somebody tough.',
    ability: { ...STRING_ABILITY }
  },
  sora: {
    name: 'Sora', element: 'Neutral', human: true, roster: true, foe: true, hp: 96, atk: 20, def: 13, move: 4, range: 2, crit: 0.05, model: 'sora', coat: 0xd86a2a, hat: 0x15161c, unitClass: 'melee',
    role: 'Medic', trait: 'Human (Neutral). Mayor Therma\'s medic, and usually her own first patient. Quick, hits from 2 tiles away, and can bandage herself.',
    ability: { id: 'offering', name: 'Hold Still', kind: 'ally', cost: 1, range: 1, heal: 18, self: true, desc: 'Heals herself or an adjacent ally 18 HP and clears stun, freeze, burn, Mark and Spotted.' }
  }
};
