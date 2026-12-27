// Four rooms for the story (v2.163, Justin 2026-12-25: "you could make some rooms and maps though"): the room of Phattra's
// tech boyfriend, the room she hides in, Cleo's palace in Khemet with the throne in the middle, and Therma's war room.
// Pure data, no DOM; how they look is in storyRoomsLook.js. PLACES ONLY: no scenes and no fights in here until
// Justin has written them, and people only in the war room (his four assistants for Therma). He is still "sitting on" Phattra's story, so nothing in a room may explain it.
//
// A room is a small zone (hubZones.js) that belongs to a city: `city` = the pin on the travel map it hangs on, `door` = the
// way in from that city's street (testers only, like the rooms themselves). `walker` = you walk in here as that person.
// To open a room to everybody: delete its `tester: true` and move its door into the city's own `exits`.
//
// Glyphs, all rooms: '.' floor  '=' carpet or rug  'S' step round the throne (walkable)
//   '#' wall   'W' low wall in front   'G' door in the wall   'g' gate in the low wall
//   'k' desk or bench with screens   'c' chair   's' shelf   't' table   'x' boxes   'L' lamp or fire bowl   'b' bed
//   tech room: 'j' machine rack  'v' old television  'i' toolbox  'q' floor cushion
//   hideout:   'i' sink  'o' bucket under the leak
//   palace:    'E' throne on its plinth  'C' column  'A' jackal statue  '~' pool  'O' palm  'y' tall jars
//   war room:  'h' map table  'O' plant  's' cabinet
import { PLACE_NAMES } from './placeNames.js';
import { TEAM, BANTER } from './thermaTeam.js';
import { BAR_ROOM, BAR_ARENA } from './offHours.js';   // v2.179 the bar in the Outskirts: a room with people in it

const room = (id, o) => ({
  id, room: true, tester: true, short: PLACE_NAMES[id].toUpperCase(), theme: id, arena: id, scatter: 0, alone: true, cells: [],
  encounters: [], caches: [], trader: null, npcs: [], signs: [], labels: [], menuSub: 'STORY MODE · A ROOM', ...o
});

export const ROOMS = {
  bar: room('bar', BAR_ROOM),
  techroom: room('techroom', {
    name: 'The Tech\'s Room', city: 'therma', w: 16, h: 12, walker: 'cmd:phattra', spawn: { x: 11.5, z: 4.5, face: -Math.PI / 2 },
    blurb: 'One room over the neon: a workbench under a wall of old receivers, a bed under the big window, and a small spider drone that never sits still.',
    rects: [[0, 0, 15, 0, '#'], [0, 0, 0, 11, '#'], [0, 11, 15, 11, 'W'], [15, 0, 15, 11, 'W'], [1, 1, 2, 1, 's'], [4, 1, 9, 1, 'k'], [1, 4, 2, 6, 'b'], [5, 6, 9, 9, '='], [7, 7, 8, 7, 't']],
    cells: [[12, 0, 'G'], [10, 1, 'i'], [14, 1, 'j'], [14, 2, 'j'], [1, 3, 'L'], [1, 8, 'v'], [6, 2, 'c'], [9, 8, 'c'], [4, 9, 'q'], [14, 6, 'x'], [14, 7, 'x'], [13, 10, 'x'], [1, 10, 'x']],
    exits: [{ id: 'therma', x: 12.5, z: 1.4, label: 'OUT TO THERMA CITY', to: 'therma', arrive: { x: 3.5, z: 6.6, face: Math.PI / 2 }, msg: 'Back to the street.' }],
    door: { x: 2.2, z: 6.5, label: 'UP TO THE TECH\'S ROOM', arrive: { x: 12.5, z: 2.8, face: 0 }, msg: 'Four floors up, last door.' }
  }),
  hideout: room('hideout', {
    name: 'The Hideout', city: 'south', w: 12, h: 10, walker: 'cmd:phattra', spawn: { x: 8.5, z: 3.5, face: -Math.PI / 2 },
    blurb: 'Four cracked walls in the South, a bare mattress and one small lamp. Nobody looks for anyone here.',
    rects: [[0, 0, 11, 0, '#'], [0, 0, 0, 9, '#'], [0, 9, 11, 9, 'W'], [11, 0, 11, 9, 'W'], [1, 4, 1, 6, 'b']],
    cells: [[9, 0, 'G'], [1, 7, 'L'], [2, 1, 'i'], [5, 1, 't'], [5, 2, 'c'], [7, 6, 'o'], [10, 7, 'x'], [10, 8, 'x'], [9, 8, 'x'], [1, 1, 'x']],
    exits: [{ id: 'south', x: 9.5, z: 1.4, label: 'OUT TO THE SOUTH', to: 'south', arrive: { x: 3.4, z: 15.6, face: Math.PI / 2 }, msg: 'Back to the alley.' }],
    door: { x: 2.2, z: 15.5, label: 'A DOOR WITH NO NUMBER', arrive: { x: 9.5, z: 2.8, face: 0 }, msg: 'The stairs creak.' }
  }),
  palace: room('palace', {
    name: 'The Palace of Khemet', city: 'khemet', w: 26, h: 20, walker: 'cmd:cleo', spawn: { x: 13, z: 16.5, face: Math.PI },
    blurb: 'Cleo\'s throne room, high over the city: painted columns, still water on both sides, and one chair in the middle.',
    rects: [[0, 0, 25, 0, '#'], [0, 0, 0, 19, '#'], [0, 19, 25, 19, 'W'], [25, 0, 25, 19, 'W'], [12, 19, 13, 19, 'g'], [12, 12, 13, 18, '='], [10, 7, 15, 12, 'S'], [11, 8, 14, 10, 'E'],
      [3, 7, 6, 14, '~'], [19, 7, 22, 14, '~'], [12, 2, 13, 2, 't']],
    cells: [[2, 1, 'C'], [6, 1, 'C'], [10, 1, 'C'], [15, 1, 'C'], [19, 1, 'C'], [23, 1, 'C'], [1, 5, 'C'], [1, 10, 'C'], [1, 15, 'C'], [8, 4, 'C'], [17, 4, 'C'], [9, 9, 'A'], [16, 9, 'A'],
      [9, 13, 'L'], [16, 13, 'L'], [3, 17, 'L'], [22, 17, 'L'], [2, 5, 'O'], [23, 5, 'O'], [2, 16, 'O'], [23, 16, 'O'], [7, 16, 'O'], [18, 16, 'O'], [4, 1, 'y'], [21, 1, 'y'], [1, 7, 'y'], [1, 12, 'y'], [23, 11, 'y']],
    exits: [{ id: 'khemet', x: 13, z: 18.6, label: 'DOWN TO KHEMET', to: 'khemet', arrive: { x: 9.5, z: 3.4, face: 0 }, msg: 'Back down to the city.' }],
    door: { x: 9.5, z: 2.2, label: 'UP TO THE PALACE', arrive: { x: 13, z: 17.2, face: Math.PI }, msg: 'The queen\'s stairs.' }
  }),
  warroom: room('warroom', {
    name: 'Therma\'s War Room', city: 'therma', w: 20, h: 14, walker: 'cmd:therma', spawn: { x: 16.5, z: 4.5, face: -Math.PI / 2 },
    blurb: 'Top floor of the Command HQ. The whole city glows on one long table, with rain on the glass behind it.',
    rects: [[0, 0, 19, 0, '#'], [0, 0, 0, 13, '#'], [0, 13, 19, 13, 'W'], [19, 0, 19, 13, 'W'], [2, 1, 5, 1, 'k'], [7, 1, 12, 1, 'k'], [6, 6, 13, 8, 'h']],
    cells: [[16, 0, 'G'], [7, 5, 'c'], [9, 5, 'c'], [11, 5, 'c'], [7, 9, 'c'], [9, 9, 'c'], [11, 9, 'c'], [4, 7, 'c'], [14, 1, 's'], [18, 7, 's'], [18, 8, 's'], [1, 1, 'O'], [1, 12, 'O'], [18, 12, 'O'], [18, 1, 'O'], [18, 4, 'x']],
    // Therma's four main assistants (Justin, 2026-12-27) and her staff around them. Kwame goes with Seraphina in The Night Walk
    // (beakHunt.js). You are Therma in here. Their words are in thermaTeam.js.
    npcs: TEAM, banter: BANTER,
    crowd: { sheet: 'assets/ink/crowd-therma.webp', across: 8, down: 4, walk: 7, stand: 5 },
    exits: [{ id: 'therma', x: 16.5, z: 1.4, label: 'DOWN TO THERMA CITY', to: 'therma', arrive: { x: 22.5, z: 5.4, face: 0 }, msg: 'Back down to the HQ floor.' }],
    door: { x: 22.5, z: 3.2, label: 'UP TO THE WAR ROOM', arrive: { x: 16.5, z: 2.8, face: 0 }, msg: 'Top floor.' }
  })
};
export const ROOM_IDS = Object.keys(ROOMS);

// The doors of a city's rooms, added to what testers already see there (`preview`, hubZones.js).
export function withRooms(zone) {
  const mine = ROOM_IDS.filter((id) => ROOMS[id].city === zone.id), p = zone.preview || { rects: [], exits: [] };
  return { ...zone, preview: { ...p, exits: [...p.exits, ...mine.map((id) => ({ id, to: id, ...ROOMS[id].door }))] } };
}

// The same rooms as battlefields (arenas.js). Not in ARENA_ORDER: testers pick them in Practice. The same letters as every map:
// P blocks the way and the view, C can be shot and hopped over, ~ water. Always the same map turned by 180 degrees.
export const ROOM_ARENAS = {
  bar: BAR_ARENA,
  techroom: {
    name: 'The Tech\'s Room', short: 'TECH ROOM', size: 8, theme: 'techroom', note: 'A cramped workshop, 8×8. Machine racks hide you, benches only slow you down.', twist: 'Racks block shots. Hop units clear the benches.',
    rows: ['.C.P....', 'C..C....', '.P......', '....C...', '...C....', '......P.', '....C..C', '....P.C.']
  },
  hideout: {
    name: 'The Hideout', short: 'HIDEOUT', size: 8, theme: 'hideout', note: 'A bare room with a leaking roof, 8×8. The puddle in the middle splits it.', twist: 'Puddles: only Water units stand in them. Everyone else walks round.',
    rows: ['PC......', 'C.......', '...~~...', '...P~...', '...~P...', '...~~...', '.......C', '......CP']
  },
  palace: {
    name: 'The Palace of Khemet', short: 'PALACE', size: 10, theme: 'palace', note: 'Cleo\'s throne room, 10×10. The throne stands in the middle with a pool on either side.', twist: 'The throne blocks every shot through the middle. The pools belong to Water units.',
    rows: ['C...P.....', '..........', '....C.P...', '..~....~..', '..~.PP.~..', '..~.PP.~..', '..~....~..', '...P.C....', '..........', '.....P...C']
  },
  warroom: {
    name: 'Therma\'s War Room', short: 'WAR ROOM', size: 10, theme: 'warroom', note: 'The top floor of the Command HQ, 10×10. One long map table fills the middle.', twist: 'Everyone can shoot over the table. Only Hop units and flyers get across it.',
    rows: ['.PC.......', '..........', 'C....P....', '..........', '...CCCC...', '...CCCC...', '..........', '....P....C', '..........', '.......CP.']
  }
};
