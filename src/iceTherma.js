// Therma, ice version (v2.199, Justin: "ice cold if she's anxious", "her signature blue and more anxious movements ... a calm timid shy
// version of her"): the other way she loses control. Fire Therma (fireTherma.js) hurts people up close, this one wants everybody to keep
// their distance, and the ice slips out by accident. How she fights, the numbers and all words are Claude's picks.
// This is the ICE FORM of one Therma (thermaMoods.js), not a capsule of her own. Art: Justin's sheets (tools/cut-ice-therma.py).
import { MOOD } from './thermaMoods.js';
export const ICE = { range: 3, mult: 0.6, spread: 1, cost: 2, radius: 2, bite: 10 };   // spread = whoever stands this close to the target is held too; bite = what Panic does to each enemy (v2.227, Justin: "a little damage")
export const THERMA_ICE = {
  name: 'Therma, Ice Cold', element: 'Water', human: true, hp: 140, atk: 14, def: 28, move: 3, range: 2, crit: 0.05, waterWalk: true,
  model: 'thermaIce', coat: 0x1c2030, hat: 0x141216, unitClass: 'melee', form: 'therma',
  role: 'Keep Your Distance', trait: 'Human. She got too anxious, and now everything she touches freezes. Hits softly, but holds people in place. Water freezes under her feet, so she can walk on it.',
  ability: {
    id: 'stayBack', name: 'Stay Back', kind: 'enemy', cost: ICE.cost, once: true, range: ICE.range, mult: ICE.mult, color: 0x7fd8ff,
    desc: `Ice runs along the ground to an enemy up to ${ICE.range} tiles away: a light hit, and their feet freeze to the floor. They and every enemy right next to them can't walk on their next turn. They can still attack and use skills. Once per turn. Nobody can be held two turns in a row, and strong bosses and commanders can't be held at all. No counter.`
  }
};
export const PANIC = {
  id: 'panic', play: 'panic', name: 'Panic', kind: 'self', slots: 2, charge: MOOD.bar, uses: 1, radius: ICE.radius, dmg: ICE.bite, color: 0x7fd8ff,
  short: `Freezes all close, friends too. ${ICE.bite} to foes`,
  desc: `Too many people, too close. Everybody within ${ICE.radius} tiles of her freezes solid and misses their next turn, your own people too, so get them away from her first. The cold also does ${ICE.bite} damage to every enemy that close; your own people are never hurt by it. Commanders and strong bosses don't freeze, but they still feel the cold.`
};
