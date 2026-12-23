// Capsule Coliseum — arenas (v2.11). Pure data, no DOM: map rows, board size, gameplay twist, look.
// Map glyphs: . plains  F forest  L lava / cursed rift  ~ water  P tall obstacle (blocks movement + line of sight)
//             C short obstacle (blocks movement, Hop units jump it)  _ gap (impassable; deadly if knocked into)
//             I ice (a unit that stops on it slides 1 more tile)
// Every map is 180-degree symmetric. Spawns: player bottom-left corner, enemy top-right (see spawnTable in rules.js).

export const ARENA_ORDER = ['classic', 'random', 'khemet', 'ashford', 'azurea'];

export const ARENAS = {
  classic: { name: 'Classic', short: 'CLASSIC', size: 8, theme: 'coliseum', note: 'The handcrafted symmetric arena.' },
  random: { name: 'Random', short: 'RANDOM', size: 8, theme: 'coliseum', note: 'A fresh mirrored battlefield every match.' },
  khemet: {
    name: 'Khemet Citadel', short: 'KHEMET', size: 10, theme: 'khemet',
    note: "Cleo's Western Land, 10×10. Cursed rifts burn non-Fire units each turn; sandstone pillars block shots.",
    twist: 'Cursed rifts: 5 damage to non-Fire units standing in one at the start of their turn. Fire units fight harder there.',
    rows: [
      'P..L......',
      '..CL..P...',
      '.P..LL..C.',
      '..C..P.L..',
      'LL...P..C.',
      '.C..P...LL',
      '..L.P..C..',
      '.C..LL..P.',
      '...P..LC..',
      '......L..P'
    ]
  },
  ashford: {
    name: 'Ashford Frost-Slums', short: 'ASHFORD', size: 11, theme: 'ashford',
    note: 'Industrial London, 11×11. Frozen canals: stop on ice and you slide 1 more tile. Gaslamps block shots.',
    twist: 'Ice: a unit that ends a move on ice slides 1 extra tile in the direction it was moving (if that tile is free).',
    rows: [
      '.I...P.....',
      '..C.II.P...',
      'IIP..C..II.',
      '...I...P..C',
      '.C..PII...I',
      'I....P....I',
      'I...IIP..C.',
      'C..P...I...',
      '.II..C..PII',
      '...P.II.C..',
      '.....P...I.'
    ]
  },
  azurea: {
    name: 'Azurea Sky-Grid', short: 'AZUREA', size: 12, theme: 'azurea',
    note: "Therma's rooftops, 12×12. Gaps between ledges can't be crossed — get knocked into one and you fall.",
    twist: 'Gaps: impassable (Hop units can jump a 1-tile gap). A monster knocked into a gap or off the edge falls and is out. The Symbol never falls.',
    fall: true,
    rows: [
      '..._...._...',
      'C...........',
      '....C..P....',
      '_..__..__.._',
      '..._..P._...',
      '..C..P......',
      '......P..C..',
      '..._.P.._...',
      '_..__..__.._',
      '....P..C....',
      '...........C',
      '..._...._...'
    ]
  },
  // v2.78 the South: not in ARENA_ORDER (testers and its own story fights only, until Justin has seen it).
  south: {
    name: 'The South', short: 'THE SOUTH', size: 10, theme: 'south',
    note: 'A coal wharf, 10×10. The canal cuts the board in two: cross at the two bridges, or swim or fly over it.',
    twist: 'Canal: only Water units can stand in it and flyers can cross it. Everyone else needs a bridge.',
    rows: [
      '..C.P.....',
      '.CP.......',
      '......P..C',
      '.....C....',
      '~..~~~~..~',
      '~..~~~~..~',
      '....C.....',
      'C..P......',
      '.......PC.',
      '.....P.C..'
    ]
  }
};

// The big maps of "Make Your Quota" (quotaMode.js): an open court with the glowing circle in the middle. The larger one is
// the 16x16 court with a belt of extra ground around it, so both play the same in the middle. Not in ARENA_ORDER.
const COURT = [
  '..L.....C.......',
  '.F....P.........',
  '...C......L.....',
  'P....LL.........',
  '...F......P.....',
  '..P...........C.',
  'L............P..',
  'LL.C.........F..'
];
const turned = (rows) => [...rows, ...rows.slice().reverse().map((r) => [...r].reverse().join(''))];
const BELT = ['....F.....P.......C.....', '..C....L......F.......P.', 'P.....LL...C......F.....', '...F........P.....C..L..'];
export function courtRows(size = 16) {
  const core = turned(COURT); if (size === 16) return core;
  const top = BELT, side = ['..F.', '....', 'C...', '...L', '.P..', '....', '..C.', 'F...'], left = turned(side.map((r) => r + '....')).map((r, i) => (i < 8 ? r.slice(0, 4) : side[i - 8].split('').reverse().join('')));
  const mid = core.map((r, i) => left[i] + r + [...left[15 - i]].reverse().join(''));
  return [...top, ...mid, ...top.slice().reverse().map((r) => [...r].reverse().join(''))];
}
const court = (size, inset) => ({
  name: 'The Counting Court', short: size + '×' + size, size, inset, theme: 'khemet', rows: courtRows(size),
  note: 'A wide desert court, ' + size + '×' + size + '. The circle in the middle holds a whole squad. Cursed rifts burn non-Fire units each turn.',
  twist: 'Cursed rifts: 5 damage to non-Fire units standing in one at the start of their turn.'
});
ARENAS.court = court(16, 1);
ARENAS.court24 = court(24, 5);

export const arenaOf = (id) => ARENAS[id] || ARENAS.classic;
