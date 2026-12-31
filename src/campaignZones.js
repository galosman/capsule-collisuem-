// Story mission places (v2.65). Pure data + helpers, no DOM. Same shape as hubZones.js zones (explore.js draws both), plus:
//   npcs[].art     draw this piece / sprite instead of a townsperson      npcs[].when / until   only there while a flag is set / not yet set
//   spots[]        things to look at or open { id, x, z, r, act, sub, label }   crimson: '<flag>'  the penalty look once that flag is set
//   doors[]        { when, cells: [[x, z, glyph]] }  map changes once a flag is set
// zoneView(zone, has) returns the zone as it stands for this save (has = (flag) => bool).
//
// Aethel's glyphs: '.' wet cobbles  'P' pier timber  'S' stone island  '=' bridge (walkable)   '#' brick warehouse  '~' harbor
//   'F' iron railing  'A' market stall  'L' gaslamp  'x' crate  'b' barrel  'k' clerk's desk  'm' mooring post  'B' the wheel bell  'j' pump house (solid)
// The Cellar: '.' flagstones  '#' stone wall  'd' locked door 'O' open door (solid)  'S' stairs (walkable)  'b' barrel  'L' candle  'e' cot  'x' crate  'k' work table (solid)
import { sunkCells } from './collapse.js';
import { LEVEL5_ZONE, LANE_ZONE } from './levelFive.js';
import { SQUARE_STORY } from './squareZone.js';
import { WAGON_ZONE } from './wagonStory.js';
import { COLD_ZONE } from './coldStory.js';
import { HUNT_ZONE } from './beakHunt.js';
import { ZONES } from './hubZones.js';
import { pressZone } from './pressStory.js';
import { TOLL_STORY, CAMP_ZONE } from './seraRoad.js';
import { THERMA_OFFICE } from './thermaStory.js';
import { BLAST_STREET } from './thermaRescue.js';
import { VALEN_ZONE } from './valenFight.js';
import { PINE_WOOD } from './quotaBeast.js';
import { PINE_ROAD, ROAD_WARROOM, SUSHI_ZONE } from './rafiRoad.js';
import { JOB_ZONES } from './southFactory.js';
import { CHEER_ZONE } from './southCheer.js';
import { SERA_HOME } from './homeZone.js';
import { BAR_NIGHT } from './offHours.js';

// The run out of the collapsing harbor (v2.85): from the wheel court to the end of the pier where the boat is tied up.
export const AETHEL_RUN = {
  start: [28, 9], to: [7, 22], keep: 5,
  holes: [
    { at: 40, cells: [[24, 12], [25, 12], [25, 13]] },   // the island cracks
    { at: 31, cells: [[20, 9], [21, 9], [22, 9]] },               // the north half of the bridge
    { at: 21, cells: [[9, 9], [10, 9], [11, 9], [9, 10], [10, 10]] },   // the old market
    { at: 9, cells: [[3, 15], [4, 15]] }
  ]
};
export const CAMPAIGN_ZONES = {
  blastStreet: BLAST_STREET,   // v2.192
  thermaOffice: THERMA_OFFICE,   // v2.191
  seraHome: SERA_HOME,   // v2.139 the end of Seraphina's prologue
  aethel: {
    id: 'aethel', name: 'Aethel Harbor', short: 'AETHEL', theme: 'aethel', w: 34, h: 26, spawn: { x: 7.5, z: 22.6, face: Math.PI },
    rects: [
      [0, 0, 33, 1, '#'], [0, 0, 1, 17, '#'],
      [0, 18, 33, 25, '~'], [2, 18, 19, 18, 'F'],
      [6, 18, 8, 23, 'P'], [15, 18, 17, 22, 'P'],
      [20, 2, 22, 25, '~'], [20, 9, 22, 11, '='],
      [23, 2, 33, 16, 'S'], [23, 17, 33, 17, 'F'], [33, 2, 33, 17, 'F'],
      [27, 2, 32, 4, '~'], [24, 2, 26, 4, 'j'],
      [5, 4, 7, 4, 'A'], [10, 4, 12, 4, 'A'], [4, 8, 5, 8, 'A'], [12, 8, 14, 8, 'A']
    ],
    cells: [
      [3, 3, 'x'], [2, 3, 'x'], [2, 4, 'b'], [16, 3, 'x'], [17, 3, 'b'], [18, 3, 'b'], [2, 14, 'b'], [2, 15, 'x'], [3, 15, 'x'],
      [12, 16, 'x'], [13, 16, 'x'], [13, 17, 'b'], [18, 14, 'x'], [19, 16, 'b'], [6, 20, 'm'], [8, 23, 'm'], [15, 22, 'm'], [17, 19, 'm'],
      [4, 11, 'L'], [9, 11, 'L'], [15, 11, 'L'], [18, 7, 'L'], [5, 17, 'L'], [10, 17, 'L'], [18, 17, 'L'], [24, 7, 'L'], [31, 7, 'L'], [24, 15, 'L'], [31, 15, 'L'],
      [28, 7, 'B'], [9, 14, 'k'], [25, 16, 'x'], [32, 12, 'b']
    ],
    encounters: [
      { id: 'quay', type: 'dutyHauler', x: 14.5, z: 13.5, name: 'Quota Collectors', human: true, team: [], gold: 0, blurb: 'Beat the collectors before the bell.', when: 'seen:kael-clerk' },
      { id: 'wheel', type: 'crimsonShade', x: 28.5, z: 10.5, name: 'The Penalty', human: true, team: [], gold: 0, blurb: 'Hold the wheel court.', when: 'seen:kael-stoker' }
    ],
    caches: [], trader: null, exits: [], signs: [{ text: 'AETHEL HARBOR', x: 9, z: 2.1, y: 2.6 }], labels: [], spots: [],
    npcs: [
      { id: 'orin', art: 'orin', x: 13, z: 11, lines: ['Watch this. One hit, any crab.', 'Watch? What watch? It\'s just a watch.'], until: 'seen:kael-bell' },
      { id: 'orinWheel', art: 'orin', x: 27, z: 8, lines: ['Hurry, Kael!'], when: 'seen:kael-chase', until: 'seen:kael-wheel' },
      { id: 'clerk', art: 'clerk', x: 8, z: 14, lines: ['Every name. Every day. The ledger doesn\'t forget.'], until: 'seen:kael-bell' },
      { id: 'fishSeller', art: 'fishSeller', x: 9, z: 6, lines: ['Fresh off the boat this morning.', 'Orin was meant to help with the nets. Again.'], until: 'seen:kael-bell' },
      { id: 'watchman', art: 'watchman', x: 17, z: 16, lines: ['Tide\'s wrong today. Too quiet.', 'The bell rings at sundown. Always has.'] },
      { id: 'dockworker', art: 'dockworker', x: 11, z: 15, lines: ['Need something heavy moved? Ask Kael. Kid\'s built like a crane.'], until: 'seen:kael-bell' },
      { id: 'errandBoy', art: 'errandBoy', x: 4, z: 10, lines: ['Can\'t stop! Late, late, late!'], until: 'seen:kael-bell' },
      { id: 'stoker', art: 'stoker', x: 25, z: 9, lines: ['Wheel feeds the pumps, pumps keep the harbor out. Simple.', 'Orin rings the evening bell. When he turns up.'] }
    ],
    dusk: 'seen:kael-bell', crimson: 'seen:kael-wheel', scenes: {}
  },
  // Years later (v2.85): burnt, broken, never rebuilt. Nobody lives here. 'q' = a burnt wall stump (solid).
  // `sink` = the run: once its flag is set, everything beyond the pier has gone into the water.
  aethelRuins: {
    id: 'aethelRuins', name: 'Aethel, Years Later', short: 'AETHEL', theme: 'aethelRuins', w: 34, h: 26, spawn: { x: 7.5, z: 21.6, face: Math.PI },
    rects: [
      [0, 0, 33, 1, '#'], [0, 0, 1, 17, '#'],
      [0, 18, 33, 25, '~'], [2, 18, 19, 18, 'F'],
      [6, 18, 8, 23, 'P'], [15, 18, 17, 19, 'P'],
      [20, 2, 22, 25, '~'], [20, 9, 22, 11, '='],
      [23, 2, 33, 16, 'S'], [23, 17, 33, 17, 'F'], [33, 2, 33, 17, 'F'],
      [27, 2, 32, 4, '~'], [24, 2, 26, 4, 'j'],
      [7, 13, 19, 13, '~'], [9, 14, 15, 14, '~'],              // the split across the quay: you have to go around it
      [26, 5, 26, 13, '~'], [27, 12, 27, 13, '~'],             // and the one across the wheel court
      [5, 4, 7, 4, 'A'], [11, 4, 13, 4, 'A'], [13, 8, 15, 8, 'q'], [2, 8, 3, 8, 'q'], [17, 15, 18, 15, 'q'], [29, 14, 30, 14, 'q']
    ],
    cells: [
      [3, 3, 'x'], [2, 3, 'q'], [16, 3, 'q'], [17, 3, 'x'], [18, 3, 'b'], [2, 14, 'b'], [2, 15, 'x'], [12, 16, 'x'], [13, 17, 'b'], [19, 16, 'b'],
      [6, 20, 'm'], [8, 23, 'm'], [17, 19, 'm'], [4, 11, 'L'], [15, 11, 'L'], [18, 7, 'L'], [10, 17, 'L'], [24, 7, 'L'], [31, 7, 'L'], [31, 15, 'L'],
      [28, 7, 'B'], [32, 12, 'x'], [8, 7, 'q']
    ],
    encounters: [{ id: 'serpent', type: 'aethelSerpent', x: 7.5, z: 25.4, name: 'The Harbor Serpent', human: true, team: [], gold: 0, blurb: 'It\'s her or you.', when: 'seen:ret-run', riseIn: 'ret-serpent' }],
    // Three traces of somebody digging here, then the watch under the wheel (campaignScenes.js ret-*).
    spots: [
      { id: 'clue1', x: 4.5, z: 6.5, r: 1.5, act: 'SEARCH', sub: 'IN THE ASH', glint: true, until: 'seen:ret-clue1' },
      { id: 'clue2', x: 17.5, z: 5.5, r: 1.5, act: 'SEARCH', sub: 'UNDER THE BEAMS', glint: true, until: 'seen:ret-clue2' },
      { id: 'clue3', x: 16.5, z: 16.5, r: 1.5, act: 'SEARCH', sub: 'BY THE WATER', glint: true, until: 'seen:ret-clue3' },
      { id: 'clue4', x: 29.5, z: 8.5, r: 1.5, act: 'SEARCH', sub: 'UNDER THE WHEEL', glint: true, until: 'seen:ret-last' }
    ],
    caches: [], trader: null, exits: [], signs: [], labels: [], npcs: [], scenes: {},
    sink: { ...AETHEL_RUN, when: 'seen:ret-run' }
  },
  cellar: {   // half its first size (Justin): one locked room, one door, two Enforcers in front of it
    id: 'cellar', name: 'The Cellar', short: 'THE CELLAR', theme: 'cellar', w: 12, h: 12, spawn: { x: 6.5, z: 8, face: Math.PI },
    rects: [[0, 0, 11, 0, '#'], [0, 0, 0, 11, '#'], [0, 11, 11, 11, 'W'], [11, 0, 11, 11, 'W'], [5, 1, 7, 2, 'S'], [6, 0, 6, 0, 'd']],
    cells: [[1, 3, 'e'], [1, 5, 'e'], [1, 7, 'e'], [9, 1, 'b'], [10, 1, 'b'], [10, 2, 'b'], [10, 9, 'x'], [10, 10, 'b'], [3, 1, 'L'], [10, 6, 'L'], [1, 10, 'L']],
    encounters: [{ id: 'breakout', type: 'keyWarden', x: 6.5, z: 3.5, name: 'Enforcers at the Door', human: true, team: [], gold: 0, blurb: 'One of them has the key.', when: 'seen:cell-choice' }],
    caches: [], trader: null, exits: [], signs: [], labels: [], spots: [],
    doors: [{ when: 'won:breakout', cells: [[6, 0, 'O']] }],
    npcs: [
      { id: 'guard1', art: 'enforcerRecruit', x: 4, z: 3, lines: ['Back against the wall.', 'You\'ll be told when you need to know.'], until: 'seen:cell-choice' },
      { id: 'guard2', art: 'enforcerRecruit', x: 8, z: 3, lines: ['Nobody comes near this door.'], until: 'won:breakout' },
      { id: 'kira', art: 'kira', scale: 0.76, x: 5, z: 6, lines: ['I\'m not scared. I\'m just cold.', 'Why does everyone keep looking at me?'], until: 'won:breakout' },
      { id: 'bram', art: 'bram', scale: 0.78, x: 3, z: 4, lines: ['It\'s only a door. Doors open.'], until: 'won:breakout' },
      { id: 'talia', art: 'talia', scale: 0.7, x: 9, z: 9, lines: ['Eleven steps from here to the door. I counted.'], until: 'won:breakout' },
      { id: 'ezra', art: 'ezra', scale: 0.72, x: 8, z: 6, lines: ['Left side of his belt. There. See it?'], until: 'won:breakout' },
      { id: 'jude', art: 'jude', scale: 0.68, x: 6, z: 9, lines: ['If I had one more spoon...'], until: 'won:breakout' },
      { id: 'orphanMan', art: 'cmd:orphan', x: 9, z: 5, lines: ['Find another corner.'], until: 'won:breakout' },
      // the four who don't make it out
      { id: 'pip', art: 'kidPip', scale: 0.56, coat: 0x8a5a3a, x: 4, z: 7, lines: ['Her sleeve is warm.', 'Is it morning yet?'] },
      { id: 'wren', art: 'kidWren', scale: 0.64, coat: 0x4a6a48, x: 2, z: 6, lines: ['My dad\'s coming to get me. He is.'] },
      { id: 'moss', art: 'kidMoss', scale: 0.68, coat: 0x6a4668, x: 2, z: 9, lines: ['Shh. If we\'re quiet they forget about us.'] },
      { id: 'finch', art: 'kidFinch', scale: 0.6, coat: 0x8a7a3a, x: 4, z: 9, lines: ['I had a dog. I hope somebody\'s feeding him.'] },
      // on the stairs once the door is open
      { id: 'out-man', art: 'cmd:orphan', x: 7, z: 3, lines: ['Go!'], when: 'won:breakout' },
      { id: 'out-kira', art: 'kira', scale: 0.76, x: 5, z: 3, lines: ['Pip, hold on to me!'], when: 'won:breakout' },
      { id: 'out-bram', art: 'bram', scale: 0.78, x: 4, z: 4, lines: ['I\'ve got the door!'], when: 'won:breakout' },
      { id: 'out-talia', art: 'talia', scale: 0.7, x: 7, z: 1, lines: ['Come on!'], when: 'won:breakout' },
      { id: 'out-ezra', art: 'ezra', scale: 0.72, x: 8, z: 5, lines: ['It\'s clear.'], when: 'won:breakout' },
      { id: 'out-jude', art: 'jude', scale: 0.68, x: 5, z: 1, lines: ['Go, go, go!'], when: 'won:breakout' }
    ],
    scenes: {}
  },
  square: SQUARE_STORY,   // v2.136 Ashford's art quarter during Seraphina's prologue (squareZone.js)
  marketCold: COLD_ZONE,   // v2.148 the same market the night Cleo walks in (coldStory.js)
  marketWagon: WAGON_ZONE,   // v2.146 the Black Market on the night of Cleo's prologue (wagonStory.js)
  tollStory: TOLL_STORY,   // v2.177 the toll bridge while Sera is on her way northeast (seraRoad.js)
  nightcamp: CAMP_ZONE,
  warfield: VALEN_ZONE,   // v2.208 (valenFight.js)
  pinewood: PINE_WOOD,   // v2.232 the morning before the bandits (quotaBeast.js)
  southCheer: CHEER_ZONE,   // v2.239 the same yard in the morning, full of people (southCheer.js)
  ...JOB_ZONES,   // v2.238 the S class mission (southFactory.js)
  pineroad: PINE_ROAD, roadwar: ROAD_WARROOM, sushibar: SUSHI_ZONE,   // v2.183 (rafiRoad.js)
  southHunt: HUNT_ZONE,   // v2.147 the South while Seraphina looks for London Beak (beakHunt.js)
  pressDay: pressZone(ZONES.therma),   // v2.183 the square in front of Civic Hall, full of people (pressStory.js)
  tramlane: LANE_ZONE,
  barNight: BAR_NIGHT,   // v2.179 the bar while Phattra is in it
  tramyard: LEVEL5_ZONE   // v2.88 the old tram stop (levelFive.js)
};

const there = (e, has) => (!e.when || [].concat(e.when).every(has)) && !(e.until && [].concat(e.until).some(has));
export function zoneView(zone, has) {
  const cells = zone.cells.concat(...(zone.doors || []).filter((d) => has(d.when)).map((d) => d.cells), zone.sink && has(zone.sink.when) ? sunkCells(zone) : []);
  const on = (e) => (e && there(e, has) ? e : null), wagon = on(zone.wagon);
  return {
    ...zone, cells, wagon, carry: on(zone.carry), rug: on(zone.rug), pace: wagon ? wagon.pace : zone.pace, walker: zone.walkerUntil && has(zone.walkerUntil) ? null : zone.walker, crimson: !!(zone.crimson && has(zone.crimson)), dark: !!(zone.dusk && has(zone.dusk)), hushed: !!(zone.hush && has(zone.hush)),
    watcher: zone.watcher && there(zone.watcher, has) ? zone.watcher : undefined,
    npcs: zone.npcs.filter((n) => there(n, has)), encounters: zone.encounters.filter((e) => there(e, has)),
    spots: (zone.spots || []).filter((s) => there(s, has)), labels: (zone.labels || []).filter((l) => there(l, has))
  };
}
