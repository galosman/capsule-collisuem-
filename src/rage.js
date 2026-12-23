// Capsule Coliseum v2.71: London Beak (Justin's idea): one capsule, two ways to play him.
//   HUNTER (hat on)   patient assassin. Last Call kills outright anyone who is weak, or caught alone.
//   BERSERK (hat off) the rage meter filled up and he snapped. Red Arc hits everybody in a small area.
// All his numbers live here. Rules: rules.js ("London Beak"). Art: assets/sprites/londonBeak (manifest `reuse` + forms).
//
// The meter: one pip at the start of each of his turns if nobody (either team, by anyone) was knocked out since his
// last one. A knockout calms him, but only while the meter is still filling. Once it is full there is no way back:
// `warn` more turns with his hands at his head (everybody can see it), then he snaps by himself. His player may also
// let him snap early during those turns. Berserk lasts `turns` of his own turns, then the meter starts from zero.
export const RAGE = {
  full: 3,        // pips
  calm: 1,        // pips a knockout takes away while it is still filling
  warn: 2,        // his own turns between "full" and the snap
  turns: 3,       // berserk length, his own turns
  dmg: 0.2,       // berserk: +20% damage dealt
  hurt: 0.15,     // berserk: +15% damage taken
  weak: 0.3,      // Last Call finishes anyone at or under 30% HP...
  alone: 0.5,     // ...or at or under 50% HP when none of their team stands within `aloneReach` tiles
  aloneReach: 2,
  chain: 9        // Last Call that knocks somebody out may be used again for free this turn, this many times (Justin)
};

// Justin hasn't decided between the two shapes. Change `arc` to switch the game; ?dev has a button to try both.
export const ARC_SHAPES = { row: '1x3', square: '2x2' };
export const ARC = { shape: 'row' };
export const setArcShape = (s) => { if (ARC_SHAPES[s]) ARC.shape = s; };

// Being tried out (Justin: "he preys on the weak"): one of his abilities cuts the bottom `line` off the victim's health
// bar for the rest of the turn; anybody on his team who brings them down to that line kills on the spot. Never his normal
// attack. `mode` = which ability does it: Last Call (one enemy) or the berserk Red Arc (everyone it hits). ?dev switch only.
export const CUT_MODES = { off: 'OFF', lastCall: 'LAST CALL', redArc: 'BERSERK' };
export const CUT = { mode: 'off', line: 0.3 };
export const setCut = (m) => { CUT.mode = CUT_MODES[m] ? m : 'off'; };
export const cutsWith = (abilityId) => CUT.mode !== 'off' && abilityId === CUT.mode;

const pct = (v) => Math.round(v * 100) + '%';
export const LAST_CALL = {
  id: 'lastCall', name: 'Last Call', kind: 'enemy', cost: 3, range: 1, mult: 1.0,
  desc: `Finishes an adjacent enemy outright at ${pct(RAGE.weak)} HP or less, or at ${pct(RAGE.alone)} or less if it was caught alone (no teammate within ${RAGE.aloneReach} tiles). Anyone else takes a normal hit, no counter. Each KO lets him use it again for free this turn. Shields stop the finish; it never works on a back-line Commander.`
};
export const LAST_CALL_AGAIN = { ...LAST_CALL, cost: 0, again: true };   // the free one after a KO
export const RED_ARC = {
  id: 'redArc', name: 'Red Arc', kind: 'arc', cost: 3, range: 2, mult: 1.0,
  get desc() { return `Berserk only. One wild swing hits every enemy on ${ARC.shape === 'row' ? 'the 3 tiles in front of him (1x3)' : 'a 2x2 square beside him'}. No counter, no Pile-On.`; }
};

// Every way the arc can land around (x, z): [{ dir, tiles: [{x, z}] }]. Pure geometry, may leave the board.
export function arcLanes(x, z, shape = ARC.shape) {
  const out = [];
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const at = (f, s) => ({ x: x + dx * f - dz * s, z: z + dz * f + dx * s });   // f forward, s sideways
    if (shape === 'square') for (const s of [0, -1]) out.push({ dir: [dx, dz], tiles: [at(1, s), at(1, s + 1), at(2, s), at(2, s + 1)] });
    else out.push({ dir: [dx, dz], tiles: [at(1, 0), at(1, -1), at(1, 1)] });
  }
  return out;
}
