// Capsule Coliseum — arenas (v2.11). Pure data, no DOM: map rows, board size, gameplay twist, look.
// Map glyphs: . plains  F forest  L lava / cursed rift  ~ water  P tall obstacle (blocks movement + line of sight)
//             C short obstacle (blocks movement, Hop units jump it)  _ gap (impassable; deadly if knocked into)
//             I ice (a unit that stops on it slides 1 more tile)
// Every map is 180-degree symmetric. Spawns: player bottom-left corner, enemy top-right (see spawnTable in rules.js).

export const ARENA_ORDER = ['classic', 'random', 'khemet', 'ashford', 'azurea', 'steamHall'];

import { ROOM_ARENAS } from './storyRooms.js';

export const ARENAS = {
  ...ROOM_ARENAS,   // v2.163 the four story rooms (storyRooms.js): testers only, not in ARENA_ORDER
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
  // The map that shifts (vents.js): the machine hall of the old ironworks, for everybody. First the middle blows, then both ways round it.
  steamHall: {
    name: 'The Steam Hall', short: 'STEAM HALL', size: 10, theme: 'facHall',
    note: 'A machine hall, 10×10. The map shifts: glowing vents turn into a wall of steam for a round.',
    twist: 'Vents glow for a whole round, then steam blocks walking and shots there for a round. Whoever still stands on one is pushed off and burnt for 10.',
    rows: ['...P..P...', '..........', 'P..C..C..P', '....PP....', '.C.......C', 'C.......C.', '....PP....', 'P..C..C..P', '..........', '...P..P...'],
    vents: [
      [[3, 4], [4, 4], [5, 4], [6, 4], [3, 5], [4, 5], [5, 5], [6, 5]],
      [[4, 0], [4, 1], [4, 2], [5, 9], [5, 8], [5, 7], [2, 7], [7, 2]]
    ]
  },
  // v2.238 two places in the old ironworks nobody fights in yet (southFactory.js). The foundry waits for Justin's villain.
  facDock: {
    name: 'Under the Ironworks', short: 'IRONWORKS DOCK', size: 10, theme: 'facDock',
    note: 'The old dock under the ironworks, 10×10. The canal cuts it in four, with a way across at every side.',
    twist: 'Canal: only Water units stand in it, flyers cross it. Everyone else needs a crossing.',
    rows: ['....~~....', '.C.C~~....', '.P........', '....~~...P', '~~..~~...C', 'C...~~..~~', 'P...~~....', '........P.', '....~~C.C.', '....~~....']
  },
  facFoundry: {
    name: 'The Foundry', short: 'FOUNDRY', size: 10, theme: 'facFoundry',
    note: 'Molten iron on four sides of an open middle, 10×10.',
    twist: 'Molten iron burns whoever stands in it (Lava).',
    rows: ['P.........', '.LLL..L...', '.LL....L..', '.L.C....L.', '..........', '..........', '.L....C.L.', '..L....LL.', '...L..LLL.', '.........P']
  },
  // v2.179 outside the south gate: not in ARENA_ORDER either, same rule as the South.
  outskirts: {
    name: 'The Outskirts', short: 'OUTSKIRTS', size: 10, theme: 'outskirts',
    note: 'The street outside the south gate, 10×10. A storm drain runs across it with three ways over.',
    twist: 'Storm drain: only Water units stand in it, flyers cross it. Everyone else picks a crossing.',
    rows: ['.C........', '..........', '...P....C.', 'CP........', '~~..~~..~~', '~~..~~..~~', '........PC', '.C....P...', '..........', '........C.']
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

// The big maps of "Make Your Quota" (quotaMode.js). The circle can lie in the middle or 4 tiles up or down the line that is
// equally far from both teams, so everything is stamped four times: turned by 180 degrees AND mirrored across that line.
// Every place of the circle is then exactly as good for both sides. The larger map is the same court with a belt around it.
const COURT = { P: [[2, 8], [0, 5]], C: [[4, 9], [3, 12]], L: [[0, 9], [1, 7], [0, 0]], F: [[4, 7], [5, 12], [2, 11], [0, 7]] };
const BELT = { P: [[2, 10], [1, 4], [3, 16]], C: [[3, 8], [6, 21], [0, 15]], L: [[0, 12], [1, 12], [0, 1], [8, 22]], F: [[1, 7], [2, 17], [9, 20], [3, 3], [0, 19]] };
export function courtRows(size = 16) {
  const g = Array.from({ length: size }, () => Array(size).fill('.')), e = size - 1;
  const stamp = (set, off) => { for (const [c, list] of Object.entries(set)) for (const [a, b] of list) { const x = a + off, z = b + off; for (const [p, q] of [[x, z], [z, x], [e - x, e - z], [e - z, e - x]]) if (g[q] && g[q][p]) g[q][p] = c; } };
  // Small courts: no crates in the home corners; on the even ones the other crate stands one tile further back, or units that
  // only hop (2 tiles at a time) are walled in at some start tiles.
  const crates = size >= 16 ? COURT.C : size % 2 ? [[4, 9]] : [[size < 14 ? 3 : 4, 10]];
  stamp({ ...COURT, C: crates }, Math.floor((size - 16) / 2));
  if (size > 16) stamp(BELT, 0);
  return g.map((r) => r.join(''));
}
const court = (size, inset) => ({
  name: 'The Counting Court', short: size + '×' + size, size, inset, theme: 'khemet', rows: courtRows(size),
  note: 'A wide desert court, ' + size + '×' + size + '. The glowing circle holds a whole squad. Cursed rifts burn non-Fire units each turn.',
  twist: 'Cursed rifts: 5 damage to non-Fire units standing in one at the start of their turn.'
});
// 10 wide, 16 long: the same court with 3 columns cut off on each side (the board stays square, the cut part is gaps).
const LANE = 3;
export const laneRows = () => courtRows(16).map((r) => '_'.repeat(LANE) + r.slice(LANE, 16 - LANE) + '_'.repeat(LANE));
ARENAS.court = court(16, 1);
for (const n of [12, 13, 14, 15]) ARENAS['court' + n] = court(n, 1);
ARENAS.lane = { ...court(16, [LANE, 0]), short: '10×16', rows: laneRows(), note: 'A long, narrow desert court, 10×16. The glowing circle fills most of its width.' };
ARENAS.court24 = court(24, 5);

// The tiny boards of "Quick Quota" (quickQuota.js): 6x6, turned by 180 degrees like every arena, corners free for both squads.
const quick = (theme, name, rows, more = {}) => ({ name, short: name.toUpperCase(), size: 6, theme, rows, note: 'A 6×6 board, another one every fight.', ...more });
ARENAS.quickKhemet = quick('khemet', 'Khemet Pit', ['......', '.L....', '..C..F', 'F..C..', '....L.', '......']);
ARENAS.quickAshford = quick('ashford', 'Slum Yard', ['C.....', '..I...', '.F..P.', '.P..F.', '...I..', '.....C']);
ARENAS.quickAzurea = quick('azurea', 'Rooftop', ['_.....', '......', 'F.C...', '...C.F', '......', '....._'], { fall: true });

// The one that shifts (vents.js): first the middle blows, then both ways round it.
ARENAS.quickSteam = quick('facHall', 'Boiler Room', ['......', 'C.....', '...P..', '..P...', '.....C', '......'], {
  note: 'A 6×6 board that shifts: glowing vents turn into a wall of steam for a round.',
  vents: [[[2, 2], [3, 3], [1, 3], [4, 2]], [[0, 2], [0, 3], [5, 2], [5, 3]]]
});

export const arenaOf = (id) => ARENAS[id] || ARENAS.classic;
