// Lucien, the area healer (v2.204, Justin 2026-12-29: "Lucile character design as a aoe healer", six sheets of her with the art book).
// Justin's canon: a support who casts with her ART BOOK (some of Seraphina's curse energy is in it), and every ability of hers is about
// art, sharing and giving. "Art nurse" is Justin's word for her too. Don't add lore of your own.
// All her numbers and words. Rules: `mend` in rules.js (abilityTargets, performAbility), ai.js, main.js (picture on the board).
// She heals an AREA: tap a tile, everybody of yours in the 3x3 around it gets better, she and the commander too. No ULT.
export const MEND = { cost: 2, range: 3, radius: 1, heal: 18 };
export const ART_NURSE = {
  name: 'Lucien', element: 'Neutral', human: true, roster: true, hp: 80, atk: 17, def: 12, move: 3, range: 2, crit: 0.05,
  model: 'lucienHealer', coat: 0x5a5148, hat: 0x17161a, unitClass: 'melee', support: true,
  role: 'Area healer', trait: 'Human (Neutral). Seraphina\'s best friend. She draws in her art book and shares it: a whole group heals at once. Fragile, so keep somebody in front of her.',
  ability: {
    id: 'mend', name: 'Shared Canvas', kind: 'mend', once: true, ...MEND,
    desc: `She draws for everybody: pick a spot within ${MEND.range} tiles, and all your people in the 3x3 around it heal ${MEND.heal} HP, herself and the commander too. Walls don't matter. Once per turn.`
  }
};
// the tiles the drawing reaches
export const mendArea = (x, z, size, r = MEND.radius) => {
  const out = [];
  for (let b = z - r; b <= z + r; b++) for (let a = x - r; a <= x + r; a++) if (a >= 0 && b >= 0 && a < size && b < size) out.push({ x: a, z: b });
  return out;
};
