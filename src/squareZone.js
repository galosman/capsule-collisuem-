// The Square (Justin, 2026-12-24): Ashford's old art quarter, where the story begins. Pure data, no DOM.
// SQUARE = the place as you walk it in Explore. SQUARE_STORY = the same place during the prologue of Seraphina and Lucien
// (campaign.js MISSIONS.seraphina): the two of them in front of their doors, the way out shut, no travel point.
// What people SAY is in squareStory.js, how it looks in squareLook.js, the fight in squareStory.js + storyUnits.js.
//
// Glyphs: '.' warm paving  'P' marble plaza  'S' gallery steps (walkable)   '#' town houses  'h' the two homes  't' the gallery
//   'f' fountain  'A' market stall  'T' trader stall  'K' statue  'O' cypress  'L' lamp  'e' easel  'b' flower tub  'x' crate
//   'W' low balustrade  'G' the archway down to Slum Sector 3 (solid)
import { PLACE_NAMES } from './placeNames.js';
import { SQUARE_LINES as SAY } from './squareStory.js';

export const PROLOGUE = 'seraphina';   // the prologue a new game starts with, and the one that opens the way out
const TO_SLUMS = { id: 'slums', x: 2.6, z: 21.5, label: 'SLUM SECTOR 3', to: 'ashford', arrive: { x: 31.4, z: 15.5, face: -Math.PI / 2 }, msg: 'The way down to Slum Sector 3 is shut. Finish the prologue first.' };
// `walk` = cells they stroll through, there and back or round and round (explore.js); they never block the way.
const TOWN = [
  { id: 'sqBasket', hours: 'day', art: 'sqBasket', x: 12, z: 9, coat: 0xb4553a, hat: 0xe8dcc0, walk: [[12, 9], [21, 9], [21, 17], [12, 17]], lines: SAY.basket },
  { id: 'sqErrand', hours: 'day', art: 'sqErrand', x: 14, z: 19, coat: 0x2f7a78, hat: 0x5a4632, scale: 0.86, pace: 1.5, walk: [[14, 19], [23, 19], [23, 12], [23, 19]], lines: SAY.errand },
  { id: 'sqLamp', art: 'sqLamp', x: 6, z: 13, coat: 0x4f6a3c, hat: 0x33402a, walk: [[6, 13], [6, 17], [10, 17], [10, 10], [10, 17], [6, 17]], lines: SAY.lamp },
  { id: 'sqMason', art: 'sqMason', x: 24, z: 8, coat: 0x5a7ba0, hat: 0x3a3a3a, walk: [[24, 8], [32, 8], [32, 12], [24, 12]], lines: SAY.mason },
  { id: 'sqCloth', art: 'sqCloth', x: 28, z: 10, coat: 0x8a6aa0, hat: 0xe8dcc0, pace: 1.2, walk: [[28, 10], [28, 8], [24, 8], [28, 8]], lines: SAY.cloth },
  // Justin's townspeople sheet (v2.143, cut by tools/square-art/cut-people.py; their walks v2.181, cut-walks-white.py).
  { id: 'sqBaker', art: 'baker', x: 26, z: 11, coat: 0xc8843a, hat: 0xe4c878, pace: 1.2, walk: [[26, 11], [26, 12], [31, 12], [26, 12]], lines: SAY.bread },
  { id: 'sqPainter', art: 'oldPainter', x: 18, z: 20, coat: 0xd8ccb0, hat: 0x9a9a94, pace: 1, walk: [[18, 20], [22, 20], [12, 20]], lines: SAY.painter },
  { id: 'sqGrandma', hours: 'day', art: 'grandmother', x: 13, z: 16, scale: 0.92, coat: 0x6a3448, hat: 0xe8dcc0, pace: 0.65, walk: [[13, 16], [20, 16], [20, 17], [13, 17]], lines: SAY.grandma },
  { id: 'sqLute', art: 'lutePlayer', x: 20, z: 11, coat: 0x9a6a34, hat: 0x8a8070, pace: 1.2, walk: [[20, 11], [20, 15], [14, 15], [20, 15]], lines: SAY.lute },
  { id: 'sqCollector', art: 'artCollector', x: 18, z: 5, coat: 0x5a2030, hat: 0x4a2018, pace: 1, walk: [[18, 5], [21, 5], [15, 5]], lines: SAY.collector },
  { id: 'sqNews', hours: 'day', art: 'sqNews', x: 13, z: 12, coat: 0x7a4632, hat: 0x3a2a20, lines: SAY.news }
];

export const SQUARE = {
  id: 'square', name: 'Ashford – The Square', short: PLACE_NAMES.square.toUpperCase(), theme: 'square', w: 34, h: 26, menuSub: 'STORY MODE · THE OLD ART QUARTER',
  spawn: { x: 7, z: 8.4, face: Math.PI }, travel: { x: 8.5, z: 14.5 },
  rects: [
    [0, 25, 33, 25, 'W'], [33, 0, 33, 25, 'W'],            // south + east: low balustrades, so nothing blocks the view
    [0, 0, 33, 1, '#'], [0, 0, 1, 24, '#'],                  // north + west: arcaded town houses with murals
    [3, 2, 6, 4, 'h'], [7, 2, 10, 4, 'h'],                   // Seraphina's home, Lucien's home (one shared wall)
    [14, 2, 22, 4, 't'], [14, 5, 22, 5, 'S'],                // the old gallery and its steps
    [11, 8, 22, 18, 'P'], [15, 11, 18, 14, 'f'],             // plaza, fountain with the statue
    [25, 6, 27, 6, 'A'], [29, 6, 31, 6, 'A'], [25, 10, 27, 10, 'A'], [29, 10, 31, 10, 'A'],   // open-air market
    [25, 14, 27, 15, 'T'],                                   // trader stall
    [1, 20, 1, 22, 'G']                                      // the archway down to the slums
  ],
  cells: [
    [3, 5, 'b'], [6, 5, 'b'], [7, 5, 'b'], [10, 5, 'b'],     // flowers in front of the two homes
    [11, 8, 'K'], [22, 8, 'K'], [11, 18, 'K'], [22, 18, 'K'],
    [13, 7, 'L'], [20, 7, 'L'], [24, 4, 'L'], [4, 10, 'L'], [28, 13, 'L'], [24, 17, 'L'], [10, 20, 'L'], [18, 22, 'L'], [5, 19, 'L'], [31, 18, 'L'],
    [12, 3, 'O'], [24, 2, 'O'], [2, 7, 'O'], [2, 12, 'O'], [27, 19, 'O'], [30, 22, 'O'], [25, 23, 'O'], [8, 23, 'O'],
    [13, 21, 'e'], [16, 21, 'e'], [20, 21, 'e'], [23, 21, 'e'], [12, 6, 'e'],
    [24, 14, 'b'], [28, 15, 'x'], [31, 3, 'x'], [30, 2, 'x'], [24, 6, 'x'], [28, 11, 'b'],
    [11, 23, 'b'], [13, 23, 'b'], [4, 24, 'x'], [2, 23, 'x'], [5, 23, 'x']
  ],
  encounters: [],
  caches: [
    { id: 'sq-c1', x: 32, z: 3, reward: { gold: 40 } },      // behind the market crates
    { id: 'sq-c2', x: 12, z: 23, reward: { gold: 50 } },     // between the flower tubs on the painters' walk
    { id: 'sq-c3', x: 3, z: 24, reward: { gold: 60 } }       // in the smog by the archway
  ],
  trader: { x: 26.5, z: 15, face: 0, name: 'Pigments & Capsules', line: SAY.trader },
  npcs: [...TOWN,
    { id: 'seraphina', art: 'seraphinaYoung', x: 5, z: 6, coat: 0xb4483c, hat: 0xe8c04a, lines: SAY.seraphina },
    { id: 'lucien', art: 'lucien', x: 8, z: 6, coat: 0xf0ece0, hat: 0x17171c, lines: SAY.lucien }
  ],
  exits: [TO_SLUMS],
  signs: [{ text: 'SERAPHINA', x: 5, z: 5.2, y: 1.75 }, { text: 'LUCIEN', x: 9, z: 5.2, y: 1.75 }, { text: 'THE OLD GALLERY', x: 18.5, z: 5.4, y: 4.3 }],
  labels: [{ text: 'MARKET', x: 28.5, z: 8.6, y: 3.2 }, { text: 'TRADER', kind: 'trader', x: 26.5, z: 15.6, y: 3.1 }],
  scenes: { enter: null }
};

const at = (flag) => 'seen:' + flag, TALKED = at('sera-lucien'), NEWS = at('sera-news');
export const SQUARE_STORY = {
  ...SQUARE, travel: undefined, scenes: undefined, dusk: 'won:square',   // the lamps come on after the fight
  // The people with the three colours and the collector stay where they are, so you find them.
  npcs: [...TOWN.map((n) => (n.id === 'sqNews' ? { ...n, x: 14, z: 10 } : ['sqBasket', 'sqMason', 'sqCloth', 'sqCollector'].includes(n.id) ? { ...n, walk: undefined } : n)),
    { id: 'seraphina', art: 'seraHappy', face: 2.3, x: 4, z: 7, lines: SAY.seraphina, until: TALKED, coat: 0xb4483c, hat: 0xe8c04a },   // after this they walk with you
    { id: 'lucien', art: 'lucien', x: 8, z: 6, lines: SAY.lucien, until: TALKED, coat: 0xf0ece0, hat: 0x17171c }
  ],
  encounters: [{ id: 'square', type: 'tollBoss', x: 20.5, z: 16.5, name: 'Toll Men', human: true, team: [], gold: 0, blurb: 'They want money from every stall.', when: NEWS }],
  spots: [{ id: 'studio', x: 8.5, z: 5.6, r: 1.5, act: 'GO IN', sub: 'LUCIEN\'S STUDIO', glint: true, when: ['sera-orange', 'sera-blue', 'sera-white'].map(at), until: at('sera-studio') }],
  // `requires` something that never happens in here: the arch stays shut until the prologue is over.
  exits: [{ ...TO_SLUMS, requires: ['prologue-over'] }]
};
