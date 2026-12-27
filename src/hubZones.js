// Capsule Coliseum — exploration hub zones (v2.13). Pure data + grid helpers (no DOM, no Three.js), unit-testable.
// A zone is a grid of 1x1 cells built from rectangles, plus entities (wild encounters, caches, trader, NPCs, exits).
// Add Khemet / Azurea / the Cyber-District later as more entries in ZONES with their own `build` and `look`.
//
// Cell glyphs: '.' street  'D' danger-zone yard  'P' station platform  '=' footbridge   (walkable)
//              '#' tall building  'W' low wall + railing  'F' iron fence  '~' frozen canal  'G' locked gate
//              'R' locked station barrier  'T' trader stall  'L' gaslamp  'x' crate  'b' barrel
//              'c' capsule cache  'n' townsperson                                     (solid)
// Khemet (v2.22) reuses the glyphs with its own look: '#' sandstone, '~' cursed rift (lava), '=' stone bridge,
//              'F' balustrade, 'L' fire brazier, 'x' clay jars, 'b' urn, 'P' temple plaza, 'D' tomb court,
//              'G' gate / temple doors, 'O' palm tree, 'K' obelisk                    ('O', 'K' solid)
// Story (v2.22): an exit can have `to` (zone id) + `arrive` {x, z, face} + `requires` (encounter ids to clear first).
// An encounter can be a `boss` (never starts by walking into it, only via ENGAGE) and `requires` other encounters.

// The Quota Black Market (v2.77) is in blackMarket.js with its own list of cells.
// Therma City (v2.39) adds: 'r' wet asphalt road, 'S' civic hall steps, 'H' command HQ floor (walkable);
//              'B' crowd barricade, 'g' HQ wall, 'h' holo table, 'k' command desk, 'f' fountain, 'u' podium, 'p' protester,
//              't' rail trench, 'Y' spotlight tower, 's' subway stairs, 'O' tree, 'm' tall tenement (solid).
import { FANS } from './seraFame.js';
import { PLACE_NAMES } from './placeNames.js';
import { ROOMS, withRooms } from './storyRooms.js';
import { SQUARE } from './squareZone.js';
import { MARKET, KHEMET_VIADUCT, THERMA_SUBWAY } from './blackMarket.js';
import { TOLL, ASHFORD_TOLL_ROAD } from './seraRoad.js';   // the toll bridge (v2.177)
import { OUTSKIRTS, THERMA_SOUTH_GATE } from './outskirtsZone.js';   // outside Therma City's south gate (v2.179)
import { SOUTH, ASHFORD_SOUTH_TRAIN } from './southZone.js';   // the South (v2.78)

export const WALKABLE = new Set(['.', 'D', 'P', '=', 'r', 'S', 'H']);

const ASHFORD = {
  id: 'ashford', name: 'Ashford – Slum Sector 3', short: PLACE_NAMES.ashford.toUpperCase(), theme: 'ashford', w: 34, h: 26,
  spawn: { x: 13.5, z: 8.5, face: 0 }, travel: { x: 11.5, z: 8.5 },
  // Each rect: [x0, z0, x1, z1, glyph] (inclusive). Later rects overwrite earlier ones.
  rects: [
    [0, 25, 33, 25, 'W'], [33, 0, 33, 25, 'W'],        // south + east edges: low wall, so nothing blocks the view
    [0, 0, 33, 1, '#'], [0, 0, 1, 24, '#'],              // north + west edges: tall brick terraces
    [4, 1, 6, 1, 'G'],                                   // Khemet Border Gate (north wall)
    [9, 2, 14, 4, '#'],                                  // "Slum Sector 3" hall
    [16, 4, 18, 5, 'T'],                                 // trader stall
    [23, 2, 32, 9, 'D'], [22, 2, 22, 10, 'F'], [22, 10, 32, 10, 'F'], [22, 5, 22, 6, 'D'],   // fenced wild yard
    [2, 17, 24, 19, '~'], [2, 16, 24, 16, 'F'], [10, 16, 13, 16, '.'], [11, 17, 12, 19, '='],   // canal + footbridge
    [30, 19, 32, 23, 'P'], [33, 20, 33, 22, 'R']        // Train to Azurea platform
  ],
  cells: [
    [3, 2, 'x'], [2, 4, 'x'], [3, 4, 'b'],              // NW cache nook
    [30, 11, 'x'], [30, 12, 'x'], [32, 13, 'x'],         // NE cache nook
    [3, 24, 'x'], [2, 22, 'b'],                          // SW cache nook
    [15, 4, 'b'], [19, 4, 'b'], [19, 5, 'x'],            // around the stall
    [7, 3, 'L'], [15, 7, 'L'], [21, 7, 'L'], [8, 11, 'L'], [17, 13, 'L'], [25, 14, 'L'], [5, 15, 'L'],
    [9, 21, 'L'], [20, 21, 'L'], [28, 17, 'L'], [14, 23, 'L'], [26, 8, 'L']
  ],
  // symbolHp values are tuned for cards OFF (v2.60); with cards on: ash-ember 1, khe-boss 1.25.
  encounters: [
    { id: 'ash-ember', type: 'flameDragon', x: 25.5, z: 4.5, name: 'Ember Pack', gold: 60,
      team: ['flameDragon', 'pyroclast', 'shadowFiend', 'forestGolem', 'seaSerpent'], symbolHp: 0.85, blurb: 'A wild Flame Dragon and its pack.' },
    { id: 'ash-tide', type: 'seaSerpent', x: 30.5, z: 4.5, name: 'Canal Brood', gold: 80,
      team: ['seaSerpent', 'tidewarden', 'briarbow', 'ironKnight', 'wraith'], trio: ['seaSerpent', 'tidewarden', 'shadowFiend'], cards: [], blurb: 'A Sea Serpent that crawled out of the canal.' },
    { id: 'ash-enforcer', type: 'enforcer', x: 28.5, z: 7.5, name: 'Rogue Enforcer', gold: 120,
      team: ['enforcer', 'valkyrie', 'shadowFiend', 'forestGolem'], trio: ['enforcer', 'shadowFiend'], foeHp: 0.6, cards: [{ id: 'sharpened', level: 2 }, { id: 'vitality', level: 2 }, { id: 'bulwark', level: 1 }], blurb: 'An Enforcer gone rogue, with escorts.' },
    // v2.19 Quota humans: beat the gang and its leader joins your roster (`recruit`).
    { id: 'ash-scrappers', type: 'scrapper', x: 5.5, z: 21.5, name: 'Scrapper Gang', gold: 50, recruit: 'scrapper', human: true,
      team: ['scrapper', 'enforcerRecruit', 'seaSerpent', 'shadowFiend', 'briarbow'], cards: [], blurb: 'Slum scrappers guarding their turf. Win and one joins you.' },
    { id: 'ash-blackmarket', type: 'thug', x: 21.5, z: 13.5, name: 'Black Market Crew', gold: 90, recruit: 'thug', human: true,
      team: ['thug', 'bountyHunter', 'wraith', 'pyroclast', 'tidewarden'], symbolHp: 1.2, cards: [{ id: 'sharpened', level: 1 }], blurb: 'A Thug and his hired gun. Win and the Thug works for you.' }
  ],
  caches: [
    { id: 'ash-c1', x: 2, z: 2, reward: { gold: 50 } },
    { id: 'ash-c2', x: 32, z: 11, reward: { card: true } },
    { id: 'ash-c3', x: 2, z: 24, reward: { gold: 80 } }
  ],
  trader: { x: 17.5, z: 5, face: 0, name: 'Bronze & Capsules', line: 'Gold talks, friend. No refunds.' },
  npcs: [
    // Justin's slum people (v2.143.1). `walk` = the round they make; the lines are placeholders.
    { id: 'n1', art: 'slumWorker', x: 7, z: 8, coat: 0x5b4636, hat: 0x2a2420, walk: [[7, 8], [7, 12], [18, 12], [7, 12]], lines: ['Enforcers at the gate…', 'They say Khemet shut its border for good.'] },
    { id: 'n2', art: 'slumOldMan', x: 17, z: 22, coat: 0x3d4a5c, hat: 0x6b2a2a, lines: ['Canal froze solid again.', 'Mind the ice by the bridge.'] },
    { id: 'n3', art: 'slumScrapper', x: 25, z: 12, coat: 0x4a5236, hat: 0x26302a, lines: ['Wild capsules got loose in the yard.', 'Don’t go in that yard without a full squad.'] },
    { id: 'slMother', hours: 'day', art: 'slumMother', x: 4, z: 10, coat: 0x2c3a4c, hat: 0x4a4440, walk: [[4, 10], [13, 10], [13, 14], [4, 14]], lines: ['Washing never dries down here. It just freezes.', 'Stay out of the smoke if you can.'] },
    { id: 'slCoal', art: 'slumCoalman', x: 8, z: 20, coat: 0x2e2c2a, hat: 0x1c1a18, pace: 0.8, walk: [[8, 20], [27, 20]], lines: ['One more sack. It\'s always one more sack.', 'The rich quarter burns twice what we do.'] },
    { id: 'slLamp', art: 'slumLamplighter', x: 14, z: 15, coat: 0x33363a, hat: 0x202224, walk: [[14, 15], [29, 15]], lines: ['I start at noon now. It gets dark that early.', 'Every lamp I light, somebody gets home.'] },
    { id: 'slPaper', hours: 'day', art: 'slumPaperboy', x: 18, z: 9, scale: 0.8, coat: 0x343a44, hat: 0x5a4a34, lines: ['Paper! Quota numbers on page one!', 'I can read it to you. Costs extra.'] },
    { id: 'slCook', art: 'slumCook', x: 9, z: 6, coat: 0x4a342c, hat: 0xb8a888, lines: ['Soup\'s thin, but it\'s hot. Sit.', 'Nobody pays here. Bring the bowl back.'] }
  ],
  exits: [
    { id: 'khemet', x: 5.5, z: 2.5, label: 'KHEMET BORDER GATE', to: 'khemet', arrive: { x: 15.5, z: 21.2, face: Math.PI },
      requires: ['ash-ember', 'ash-tide', 'ash-enforcer'], msg: 'Khemet Border Gate — sealed by Enforcers. Clear the wild yard first.' },
    { id: 'therma', x: 32, z: 21.5, label: 'TRAIN TO THERMA CITY', to: 'therma', arrive: { x: 6.5, z: 20.5, face: Math.PI },
      requires: ['khe-boss'], msg: 'Train to Therma City — the northeast line is shut. Break the Seal of Khemet first.' },
    { id: 'square', x: 32, z: 16.5, label: 'STAIRS TO THE SQUARE', to: 'square', arrive: { x: 4.2, z: 21.5, face: Math.PI / 2 }, msg: 'Up to The Square.' }
  ],
  signs: [{ text: 'SLUM SECTOR 3', x: 11.5, z: 5, y: 2.3 }],
  labels: [{ text: '⚠ WILD ENCOUNTER', kind: 'wild', x: 22.5, z: 7, y: 2.2 }, { text: 'TRADER · CARDS FOR GOLD', kind: 'trader', x: 17.5, z: 5.6, y: 3.0 }],
  scenes: { enter: null, cleared: 'ashford-gate', clearedBy: ['ash-ember', 'ash-tide', 'ash-enforcer'] },
  preview: { rects: [], exits: [ASHFORD_SOUTH_TRAIN, ASHFORD_TOLL_ROAD] }   // testers only, until the South / the toll bridge open to everyone
};

// Khemet – the Border Necropolis (v2.22): desert ruins past the Ashford gate, a cursed rift with two stone bridges,
// a tomb court, and the Temple of the Seal with its boss (Ankhara) waiting on the plaza.
const KHEMET = {
  id: 'khemet', name: 'Khemet – Border Necropolis', short: PLACE_NAMES.khemet.toUpperCase(), theme: 'khemet', w: 32, h: 24,
  spawn: { x: 15.5, z: 21.2, face: Math.PI }, travel: { x: 18.5, z: 21.5 },
  rects: [
    [0, 23, 31, 23, 'W'], [31, 0, 31, 23, 'W'],          // south + east: low sandstone walls
    [0, 0, 31, 1, '#'], [0, 0, 1, 22, '#'],                // north + west: tall ruins
    [11, 1, 20, 5, '#'], [15, 5, 16, 5, 'G'],              // Temple of the Seal + its doors
    [10, 6, 21, 8, 'P'],                                   // temple plaza
    [24, 2, 30, 9, 'D'], [23, 2, 23, 10, 'F'], [23, 10, 30, 10, 'F'], [23, 5, 23, 6, 'D'],   // tomb court
    [2, 12, 30, 13, '~'], [7, 12, 8, 13, '='], [23, 12, 24, 13, '='],                          // cursed rift + bridges
    [4, 17, 6, 18, 'T'],                                   // bazaar stall
    [14, 23, 16, 23, 'G']                                  // gate back to Ashford
  ],
  cells: [
    [10, 6, 'K'], [21, 6, 'K'], [10, 8, 'K'], [21, 8, 'K'],                 // obelisks around the plaza
    [3, 2, 'x'], [2, 4, 'x'], [3, 4, 'b'],                                   // NW cache nook
    [29, 3, 'b'], [28, 2, 'x'],                                              // tomb court nook
    [28, 21, 'x'], [29, 19, 'b'], [30, 20, 'x'],                             // SE cache nook
    [3, 17, 'b'], [7, 17, 'x'], [7, 18, 'b'],                               // around the stall
    [3, 10, 'O'], [9, 16, 'O'], [20, 20, 'O'], [26, 15, 'O'], [4, 21, 'O'], [12, 15, 'O'], [18, 10, 'O'], [6, 9, 'O'], [28, 17, 'O'],
    [9, 10, 'L'], [22, 9, 'L'], [13, 19, 'L'], [18, 19, 'L'], [4, 14, 'L'], [27, 14, 'L'], [20, 15, 'L'], [11, 11, 'L'], [24, 21, 'L'], [26, 4, 'L']
  ],
  encounters: [
    { id: 'khe-dune', type: 'shadowFiend', x: 5.5, z: 6.5, name: 'Dune Stalkers', gold: 100, recruit: 'compassScout',
      team: ['shadowFiend', 'wraith', 'pyroclast', 'briarbow', 'valkyrie'], symbolHp: 1.12, cards: [{ id: 'sharpened', level: 1 }], blurb: 'Shadows that move under the sand.' },
    { id: 'khe-pyre', type: 'pyroclast', x: 27, z: 6.5, name: 'Pyre Brood', gold: 110, recruit: 'veiledSpy',
      team: ['pyroclast', 'flameDragon', 'tidewarden', 'valkyrie', 'wraith'], trio: ['pyroclast', 'veiledSpy', 'wraith'], foeHp: 0.5, symbolHp: 1.2, cards: [{ id: 'emberCore', level: 2 }, { id: 'sharpened', level: 1 }], blurb: 'A Pyroclast nesting in the tomb fires.' },
    { id: 'khe-tomb', type: 'enforcer', x: 25.5, z: 18.5, name: 'Tomb Guard', gold: 130, recruit: 'horusBlade',
      team: ['enforcer', 'ironKnight', 'forestGolem', 'pyroclast'], trio: ['enforcer', 'horusBlade'], foeHp: 0.6, cards: [{ id: 'bulwark', level: 2 }, { id: 'vitality', level: 2 }, { id: 'sharpened', level: 1 }], blurb: 'An old Enforcer still guarding the tombs.' },
    { id: 'khe-boss', boss: true, rival: 'warden', type: 'symbol', x: 15.5, z: 7.3, name: 'Ankhara, Warden of the Seal', gold: 300, recruit: 'trayServant',
      requires: ['khe-dune', 'khe-pyre', 'khe-tomb'], locked: 'The Warden waits behind a sealed ward. Clear the three wild packs first.',
      team: ['pyroclast', 'flameDragon', 'wraith', 'shadowFiend', 'forestGolem'], cards: [{ id: 'emberCore', level: 1 }, { id: 'vitality', level: 1 }],
      blurb: 'The Warden of the Seal rises.' }
  ],
  caches: [
    { id: 'khe-c1', x: 2, z: 2, reward: { gold: 90 } },
    { id: 'khe-c2', x: 30, z: 2, reward: { card: true } },
    { id: 'khe-c3', x: 29, z: 21, reward: { gold: 120 } }
  ],
  trader: { x: 5.5, z: 18, face: 0, name: 'Sun Bazaar', line: 'Relics, charms, curses. Mostly curses.' },
  npcs: [
    { id: 'k1', x: 11, z: 20, coat: 0xc9a46a, hat: 0xe8e0cc, lines: ['You came through the Ashford gate?', 'Nobody comes through that gate.'] },
    { id: 'k2', x: 19, z: 17, coat: 0x8a4a2a, hat: 0x2a1e14, lines: ['Don’t touch the rift.', 'It burns everything except fire.'] },
    { id: 'k3', x: 13, z: 10, coat: 0x6a6a8a, hat: 0xd8b85a, lines: ['The Warden sealed the border.', 'Beat the packs and she will come out.'] }
  ],
  exits: [
    { id: 'ashford', x: 15.5, z: 22.6, label: 'GATE TO ASHFORD', to: 'ashford', arrive: { x: 5.5, z: 3.3, face: 0 }, msg: 'Back to Ashford.' }
  ],
  signs: [{ text: 'TEMPLE OF THE SEAL', x: 15.5, z: 5.6, y: 3.3 }],
  labels: [{ text: '⚠ TOMB COURT', kind: 'wild', x: 23.5, z: 6, y: 2.2 }, { text: 'SUN BAZAAR · CARDS', kind: 'trader', x: 5.5, z: 18.6, y: 3.0 }],
  scenes: { enter: 'khemet-arrive', cleared: 'khemet-ward', bossBefore: 'khemet-boss', bossWon: 'khemet-won' },
  preview: KHEMET_VIADUCT   // testers only, until the Black Market opens to everyone
};

// Therma City – the Northeast Territory (v2.39, Justin's roadmap + level map): Mayor Therma's city. Civic Hall + plaza (NW),
// Command HQ war room (NE), East River steel bridge + police chokepoint (SE), transit platform + slum market (SW),
// fountain plaza in the middle. It rains. Battles here use the Azurea Sky-Grid (Therma's rooftops).
const THERMA = {
  id: 'therma', name: 'Therma City – Northeast Territory', short: PLACE_NAMES.therma.toUpperCase(), theme: 'therma', arena: 'azurea', w: 34, h: 26,
  scatter: 'the rain', menuSub: 'STORY MODE · THE NORTHEAST TERRITORY',
  spawn: { x: 6.5, z: 20.5, face: Math.PI }, travel: { x: 4.5, z: 14.5 },
  rects: [
    [0, 25, 33, 25, 'W'], [33, 0, 33, 25, 'W'],
    [0, 0, 33, 1, '#'], [0, 0, 1, 24, 'm'],
    [3, 2, 13, 5, '#'], [7, 5, 9, 5, 'G'], [5, 6, 11, 7, 'S'],                 // Civic Hall, doors, stone steps
    [2, 8, 13, 12, 'P'], [3, 11, 6, 11, 'B'], [10, 11, 12, 11, 'B'],            // civic plaza + crowd fencing
    [19, 2, 31, 8, 'g'], [20, 3, 30, 7, 'H'], [24, 8, 25, 8, 'H'],             // Command HQ (walls, war room, door)
    [23, 4, 27, 5, 'h'],                                                         // holographic tactical table
    [14, 9, 28, 10, 'r'], [24, 11, 25, 19, 'r'], [24, 18, 28, 19, 'r'],         // avenue, side road, bridge road
    [14, 11, 22, 17, 'P'], [17, 13, 18, 14, 'f'],                                // fountain plaza
    [30, 11, 33, 24, '~'], [29, 11, 29, 24, 'F'], [29, 18, 33, 19, '='],        // East River, railing, steel bridge
    [26, 16, 28, 16, 'B'], [26, 21, 28, 21, 'B'],                                // police chokepoint barricades
    [14, 18, 23, 18, 'F'], [14, 18, 14, 21, 'F'], [23, 18, 23, 21, 'F'], [15, 19, 22, 21, 'D'], [18, 18, 19, 18, 'D'],   // rail yard
    [2, 22, 28, 24, 't'], [2, 20, 12, 21, 'P'],                                  // rail trench + transit platform
    [8, 15, 10, 16, 'T'], [4, 17, 5, 18, 's']                                    // night market stall, subway stairs
  ],
  cells: [
    [8, 7, 'u'], [3, 7, 'O'], [13, 6, 'O'],
    [4, 9, 'p'], [5, 10, 'p'], [6, 9, 'p'], [3, 10, 'p'], [10, 10, 'p'], [11, 9, 'p'], [12, 10, 'p'], [6, 12, 'p'], [11, 12, 'p'],
    [21, 4, 'k'], [21, 6, 'k'], [29, 4, 'k'], [29, 6, 'k'],
    [28, 17, 'Y'], [28, 20, 'Y'],
    [11, 15, 'x'], [7, 16, 'b'], [16, 21, 'x'], [22, 19, 'b'], [27, 12, 'x'], [2, 13, 'b'],
    [13, 13, 'L'], [23, 11, 'L'], [23, 17, 'L'], [13, 17, 'L'], [6, 14, 'L'], [11, 19, 'L'], [3, 19, 'L'], [26, 13, 'L'], [16, 8, 'L'], [30, 9, 'L']
  ],
  encounters: [
    { id: 'the-riot', type: 'enforcerRecruit', x: 27, z: 18.5, name: 'Checkpoint Riot', gold: 120, human: true,
      team: ['enforcerRecruit', 'thug', 'scrapper', 'bountyHunter', 'ironKnight'], cards: [{ id: 'sharpened', level: 3 }, { id: 'vitality', level: 2 }, { id: 'bulwark', level: 2 }],
      blurb: 'Rioters and police are brawling at the bridge. Everyone swings at you.' },
    { id: 'the-rail', type: 'valkyrie', x: 20.5, z: 20.3, name: 'Third Rail Brood', gold: 110,
      team: ['valkyrie', 'wraith', 'seaSerpent', 'briarbow', 'pyroclast'], cards: [{ id: 'sharpened', level: 2 }, { id: 'vitality', level: 2 }, { id: 'keenEye', level: 1 }],
      blurb: 'Wild capsules nesting on the live rails.' },
    { id: 'the-hq', type: 'enforcer', x: 25.5, z: 6.6, name: 'Command Breach', gold: 140,
      team: ['enforcer', 'rimeback', 'valkyrie', 'tidewarden'], trio: ['enforcer', 'tidewarden'], foeHp: 0.5, symbolHp: 0.7, cards: [{ id: 'bulwark', level: 2 }, { id: 'vitality', level: 3 }, { id: 'sharpened', level: 2 }],
      blurb: 'A rogue Enforcer has taken the war room.' },
    { id: 'the-mayor', boss: true, rival: 'mayor', cmd: 'therma', ward: 0x6ec8ff, type: 'symbol', x: 8.5, z: 8.6, name: 'Mayor Therma, Voice of the Northeast', gold: 350,
      requires: ['the-riot', 'the-rail', 'the-hq'], locked: 'Mayor Therma is behind a police cordon. Settle the three trouble spots first.',
      team: ['seaSerpent', 'valkyrie', 'wraith', 'tidewarden', 'shadowFiend'], cards: [{ id: 'vitality', level: 2 }, { id: 'sharpened', level: 2 }, { id: 'bulwark', level: 2 }, { id: 'keenEye', level: 1 }],
      blurb: 'The Mayor steps off the podium.', winText: 'The crowd goes quiet. Mayor Therma backs you.' }
  ],
  caches: [
    { id: 'the-c1', x: 2, z: 2, reward: { gold: 100 } },
    { id: 'the-c2', x: 30, z: 3, reward: { card: true } },
    { id: 'the-c3', x: 32, z: 9, reward: { gold: 140 } },
    { id: 'the-c4', x: 2, z: 16, reward: { card: true } }
  ],
  trader: { x: 9.5, z: 16, face: 0, name: 'Night Market', line: 'Everything’s legal in Therma City. For now.' },
  npcs: [
    // Justin's people of Therma City (his "Therma's Assistant" sheets, 2026-12-27). Kwame, Sora, Rafi and Nadia are her four
    // main assistants: they are in the war room (storyRooms.js). The lines are placeholders. Everybody else = `crowd` below.
    { id: 't1', art: 'tcNalani', x: 12, z: 13, coat: 0x3a4a6a, hat: 0x1a1e2a, lines: ['Rent doubled. Again.', 'Then the Mayor spoke and… I feel great?'] },
    { id: 't2', art: 'tcJem', x: 20, z: 12, coat: 0x6a2a3a, hat: 0xd8c8a0, sera: ['The quota is coming for us… oh. It’s YOU.', 'Repent! Except you. You’re doing great.'], lines: ['The quota is coming for us all!', 'Repent! Or at least recycle!'] },
    { id: 't3', art: 'tcCarlos', x: 8, z: 20, coat: 0x4a5236, hat: 0x26302a, lines: ['Train to Azurea? Locked since the riots.', 'Mayor says next week. She said that last week.'] },
    { id: 't4', art: 'tcDevon', x: 23, z: 9, coat: 0x2a3a5a, hat: 0x0e1420, sera: ['War room is off-limits. For you? Still.', 'My cousin says you fixed his neighbour.'], lines: ['War room is off-limits.', 'Something got loose in the server racks.'] },
    { id: 'tAdriana', art: 'tcAdriana', x: 9, z: 12, coat: 0x9a3a7a, hat: 0x2a1e1a, sera: ['Seraphina! Is it true? You cleanse Quotas?', 'One word, Art Cleanser! Just one!'], lines: ['We are live from Civic Hall, and it is loud!', 'One word for the evening news? Anything. Please.'] },
    { id: 'tIsaiah', art: 'tcIsaiah', x: 17, z: 7, coat: 0x3a3632, hat: 0x1c1a18, lines: ['Forty crates in, thirty-nine out. Daily.', 'If you see a crate walking, tell me.'] },
    { id: 'tEli', art: 'tcEli', x: 13, z: 9, coat: 0x23283a, hat: 0x1c1a18, sera: ['Cleansed? There is no clause for cleansed.', 'I read the whole contract. You’re not in it.'], lines: ['Read what you sign. All of it. Twice.', 'A quota is a contract. Contracts have small print.'] },
    { id: 'tLin', art: 'tcLin', x: 11, z: 18, coat: 0x23283a, hat: 0x15161c, sera: ['Name? …Never mind. Everybody knows.', 'Could you sign here? It’s not a form.'], lines: ['New here? Name, district, quota number.', 'Off that train? You talk to me first.'] },
    { id: 'tElena', art: 'tcElena', x: 26, z: 11, coat: 0x3a3632, hat: 0x4a3024, lines: ['Bridge shut, trains shut, everybody late.', 'And I am the one with the timetable.'] },
    { id: 'tPriya', art: 'tcPriya', x: 15, z: 15, coat: 0xc8b890, hat: 0x1e1814, lines: ['People tell you everything by a fountain.', 'You look tired. Sit for a minute.'] },
    { id: 'tAstrid', art: 'tcAstrid', x: 26, z: 15, coat: 0x2a3040, hat: 0xc8a860, lines: ['Dispatch, checkpoint is still blocked. Yes, still.', 'Stay on this side of the barrier.'] },
    { id: 'tYara', art: 'tcYara', x: 4, z: 8, coat: 0x2a5a64, hat: 0xc8843a, sera: ['You make my archive shorter. Thank you.', 'Is it true they just… stop?'], lines: ['Every quota this city paid is in here.', 'The old ones are the sad ones.'] },
    { id: 'tMaeve', art: 'tcMaeve', x: 28, z: 13, coat: 0x2a4a3a, hat: 0x8a3a1e, lines: ['Shh. There is a signal over the river.', 'Gone again. It does that.'] },
    { id: 'tTing', art: 'tcTing', x: 21, z: 16, coat: 0x2a4a9a, hat: 0xa8b0c0, lines: ['Six channels and all of them are shouting.', 'You get used to it. You really don’t.'] },
    { id: 'tJelani', art: 'tcJelani', x: 7, z: 14, coat: 0x8a7450, hat: 0x1e1814, lines: ['Every screen on this street? I fixed that. Twice.', 'Hear that hum? That is money.'] },
    { id: 'tLuca', art: 'tcLuca', x: 14, z: 10, coat: 0x4a3470, hat: 0x1e1814, pace: 1.3, walk: [[14, 10], [25, 10], [25, 16], [25, 10]], lines: ['Can’t stop. Sealed case, sealed lips.', 'It has to be on her desk by six.'] }
  ],
  exits: [
    { id: 'ashford', x: 4.5, z: 21.6, label: 'TRAIN TO ASHFORD', to: 'ashford', arrive: { x: 30.5, z: 21.5, face: -Math.PI / 2 }, msg: 'Back to Ashford.' },
    { id: 'azurea', x: 11, z: 21.6, label: 'TRAIN TO AZUREA', msg: 'Train to Azurea — shut down by the Mayor’s order. Coming soon.' },
    { id: 'bridge', x: 32.5, z: 18.5, label: 'EAST RIVER BRIDGE', msg: 'East River Bridge — closed by police. Coming soon.' }
  ],
  signs: [{ text: 'WORLD FREEDOM AT ALL COSTS', x: 8.5, z: 5.4, y: 3.9 }, { text: 'COMMAND HQ', x: 25, z: 8.4, y: 2.5 }],
  labels: [{ text: '⚠ RAIL YARD', kind: 'wild', x: 18.5, z: 18.6, y: 2.0 }, { text: 'NIGHT MARKET · CARDS', kind: 'trader', x: 9.5, z: 16.6, y: 3.0 }],
  fans: FANS, crowd: { sheet: 'assets/ink/crowd-therma.webp', across: 8, down: 4, walk: 74, stand: 26, night: 0.7, off: 'DH=S', to: [8.5, 7.5],
    rally: [[4, 9], [5, 10], [6, 9], [3, 10], [10, 10], [11, 9], [12, 10], [6, 12], [11, 12], [2, 9], [5, 9], [4, 10], [7, 10], [10, 9], [11, 10], [2, 10], [12, 9], [6, 10], [4, 12], [5, 12], [12, 12], [7, 12]] },
  scenes: { enter: 'therma-arrive', cleared: 'therma-cordon', bossBefore: 'therma-boss', bossWon: 'therma-won' },
  preview: { rects: [...THERMA_SUBWAY.rects, ...THERMA_SOUTH_GATE.rects], exits: [...THERMA_SUBWAY.exits, ...THERMA_SOUTH_GATE.exits] }
};

// `ZONES` = the cities (each has a pin on the travel map); ROOMS (storyRooms.js) hang on a city. placeAt finds either.
export const ZONES = { square: SQUARE, ashford: ASHFORD, khemet: withRooms(KHEMET), therma: withRooms(THERMA), market: MARKET, south: withRooms(SOUTH), tollbridge: TOLL, outskirts: withRooms(OUTSKIRTS) };
export const placeAt = (id) => ZONES[id] || ROOMS[id];
// Unreleased places: a zone marked `tester` and the `preview` parts of another zone only exist for testers.
const previewed = new Map();
export function withPreview(zone, tester) {
  if (!tester || !zone.preview) return zone;
  if (!previewed.has(zone.id)) previewed.set(zone.id, { ...zone, rects: [...zone.rects, ...zone.preview.rects], exits: [...zone.exits, ...zone.preview.exits] });
  return previewed.get(zone.id);
}
export const zoneOf = (id, tester = false) => { const z = placeAt(id); return withPreview(z && (tester || !z.tester) ? z : ASHFORD, tester); };

// Grid of single-character strings, rows indexed by z. Entities that block (caches, NPCs) are stamped in.
export function buildGrid(zone) {
  const g = Array.from({ length: zone.h }, () => Array(zone.w).fill('.'));
  for (const [x0, z0, x1, z1, ch] of zone.rects) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) g[z][x] = ch;
  for (const [x, z, ch] of zone.cells) g[z][x] = ch;
  for (const c of zone.caches) g[c.z][c.x] = 'c';
  for (const n of zone.npcs) if (!n.walk && !n.still && !n.hours) g[n.z][n.x] = 'n';   // people who stroll about (`walk`) never block the way
  return g.map((r) => r.join(''));
}

export const cellAt = (grid, x, z) => (z < 0 || z >= grid.length || x < 0 || x >= grid[0].length ? '#' : grid[z][x]);
export const isSolid = (grid, x, z) => !WALKABLE.has(cellAt(grid, Math.floor(x), Math.floor(z)));

// Circle (radius r, in cells) vs solid cells.
function blocked(grid, x, z, r) {
  for (let cz = Math.floor(z - r); cz <= Math.floor(z + r); cz++)
    for (let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++) {
      if (!isSolid(grid, cx, cz)) continue;
      const nx = Math.max(cx, Math.min(x, cx + 1)), nz = Math.max(cz, Math.min(z, cz + 1));
      if ((x - nx) ** 2 + (z - nz) ** 2 < r * r - 1e-9) return true;
    }
  return false;
}
// Moves {x, z} by (dx, dz) with wall sliding: each axis is tried on its own. Returns the new position.
export function moveCircle(grid, pos, dx, dz, r = 0.3) {
  let { x, z } = pos;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.2));
  for (let i = 0; i < steps; i++) {
    const sx = dx / steps, sz = dz / steps;
    if (!blocked(grid, x + sx, z, r)) x += sx;
    if (!blocked(grid, x, z + sz, r)) z += sz;
  }
  return { x, z };
}

// A* over walkable cells, 8 directions, no cutting corners past solid cells. from/to are cell coordinates.
// If `to` is solid, heads for the nearest walkable cell next to it. Returns cell centres [{x, z}] (excluding the start) or null.
export function findPath(grid, from, to, maxNodes = 4000) {
  const W = grid[0].length, H = grid.length, walk = (x, z) => !isSolid(grid, x, z);
  let tx = to.x, tz = to.z;
  if (!walk(tx, tz)) {
    let best = null, bd = Infinity;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const x = tx + dx, z = tz + dz;
      if (!walk(x, z)) continue;
      const d = (x - from.x) ** 2 + (z - from.z) ** 2;
      if (d < bd) { bd = d; best = { x, z }; }
    }
    if (!best) return null;
    tx = best.x; tz = best.z;
  }
  if (!walk(from.x, from.z)) return null;
  const id = (x, z) => z * W + x, goal = id(tx, tz);
  const g = new Map([[id(from.x, from.z), 0]]), came = new Map(), open = [[0, from.x, from.z]];
  const h = (x, z) => { const ax = Math.abs(x - tx), az = Math.abs(z - tz); return Math.max(ax, az) + 0.414 * Math.min(ax, az); };
  let n = 0;
  while (open.length && n++ < maxNodes) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [, x, z] = open.splice(bi, 1)[0], cur = id(x, z);
    if (cur === goal) {
      const path = []; let k = cur;
      while (k !== id(from.x, from.z)) { path.push({ x: k % W, z: Math.floor(k / W) }); k = came.get(k); }
      return path.reverse();
    }
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue;
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= H || !walk(nx, nz)) continue;
      if (dx && dz && (!walk(x + dx, z) || !walk(x, z + dz))) continue;
      const ng = g.get(cur) + (dx && dz ? 1.414 : 1), k = id(nx, nz);
      if (ng < (g.has(k) ? g.get(k) : Infinity)) { g.set(k, ng); came.set(k, cur); open.push([ng + h(nx, nz), nx, nz]); }
    }
  }
  return null;
}

// Every walkable cell reachable from (x, z) as a Set of "x,z".
export function floodFrom(grid, x, z) {
  const seen = new Set(), q = [[x, z]];
  if (isSolid(grid, x, z)) return seen;
  seen.add(x + ',' + z);
  while (q.length) {
    const [cx, cz] = q.shift();
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, nz = cz + dz, k = nx + ',' + nz;
      if (seen.has(k) || isSolid(grid, nx, nz)) continue;
      seen.add(k); q.push([nx, nz]);
    }
  }
  return seen;
}

// Interaction ranges (cells, from the entity centre to the player).
export const RANGE = { encounter: 2.3, aggro: 1.15, cache: 1.7, trader: 2.0, npc: 1.9, travel: 1.7, exit: 2.2, bubble: 3.4 };
const centre = (e, solidCell) => (solidCell ? { x: e.x + 0.5, z: e.z + 0.5 } : { x: e.x, z: e.z });
// Story gates: an exit or a boss opens once every encounter it `requires` is cleared.
// done.dev (?dev mode): every story gate and boss is open, for testing.
export const isOpen = (e, done) => !e.requires || !!done.dev || e.requires.every((id) => done.cleared(id));
export const exitOpen = (x, done) => !!x.to && isOpen(x, done);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// v2.114 a pack you have beaten stays around and can be fought again; a boss is gone for good.
export const rematch = (e, done) => !e.boss && !!done.again && done.cleared(e.id);
export const stillThere = (e, done) => !done.cleared(e.id) || rematch(e, done);
// The closest thing the player can interact with, or null. done: { cache(id), cleared(id) } from the save.
// `goals` (story missions): the current objective wins over whoever happens to stand a little closer in a crowded room.
export function nearestInteractable(zone, pos, done, goals = []) {
  let best = null; const wanted = (c) => goals.some((g) => Math.abs(g.x - c.x) < 0.1 && Math.abs(g.z - c.z) < 0.1);
  const consider = (kind, e, c, r) => { const real = dist(pos, c), d = wanted(c) ? real - 0.8 : real; if (real <= r && (!best || d < best.d)) best = { kind, e, d }; };
  for (const e of zone.encounters) if (!done.cleared(e.id)) consider('encounter', e, centre(e), RANGE.encounter);
  for (const c of zone.caches) if (!done.cache(c.id)) consider('cache', c, centre(c, true), RANGE.cache);
  if (zone.trader) consider('trader', zone.trader, centre(zone.trader), RANGE.trader);
  for (const n of zone.npcs) if (!n.still && !n.far && !n.away) consider('npc', n, centre(n, true), n.r || RANGE.npc);   // r = somebody behind a counter
  if (zone.travel) consider('travel', zone.travel, centre(zone.travel), RANGE.travel);   // v2.84: the signpost that opens the travel map
  for (const x of zone.exits) consider('exit', x, centre(x), RANGE.exit);
  for (const s of zone.spots || []) consider('spot', s, centre(s), s.r || RANGE.npc);   // v2.64 story missions
  if (!best) for (const e of zone.encounters) if (rematch(e, done)) consider('encounter', e, centre(e), RANGE.encounter);   // v2.114 beaten packs, for XP
  return best;
}
// A wild encounter close enough to start a fight by walking into it.
export function aggroEncounter(zone, pos, done) {
  for (const e of zone.encounters) if (!e.boss && !done.cleared(e.id) && dist(pos, centre(e)) <= RANGE.aggro) return e;
  return null;
}
export const entityCentre = centre;
