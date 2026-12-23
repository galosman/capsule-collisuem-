// The South (Justin, 2026-12-23): a smoky 1800s London style industrial town. Hard workers by day, trying to keep their
// families off the streets; London Beak's home. Pure data, same shape as the zones in hubZones.js (the look: southLook.js).
// The town has no name yet. All lines are Claude's placeholders for Justin to rewrite.
//
// Extra glyphs (all solid): 'g' wall of the family's room (cutaway)  'k' its furniture  'e' bed  'M' market stall
//                           'q' coal heap  'i' nothing drawn (under something wide, e.g. the coal cart)
// The people are cut out of Justin's pictures (/mnt/project-files/the-south/); their art loads when you walk in.
// `watcher`: the man in the top hat. He stands at the edge of things and is gone when you come close.

export const SOUTH = {
  id: 'south', tester: true, name: 'The South', short: 'THE SOUTH', theme: 'south', arena: 'south', w: 34, h: 26,
  scatter: 'the smoke', menuSub: 'STORY MODE · THE SOUTH',
  spawn: { x: 30.5, z: 21.4, face: -Math.PI / 2 },
  watcher: { art: 'southHat', scale: 0.95, spots: [[5, 6.1], [23, 3.9], [2.8, 22.6], [16.6, 9.4]] },
  rects: [
    [0, 25, 33, 25, 'W'], [33, 0, 33, 25, 'W'],
    [0, 0, 33, 2, '#'], [0, 3, 1, 24, '#'],                       // railway viaduct (north), terraces (west)
    [2, 3, 7, 5, '#'], [4, 5, 5, 5, '.'],                          // the house over the alley arch
    [9, 3, 15, 8, 'g'], [10, 4, 14, 7, 'H'], [12, 8, 12, 8, 'H'],  // the family's room
    [24, 3, 32, 6, '#'],                                           // cotton mill
    [25, 7, 32, 14, 'D'], [24, 7, 24, 15, 'F'], [24, 15, 32, 15, 'F'], [24, 11, 24, 12, 'D'],   // coal yard
    [28, 18, 32, 23, 'P'], [33, 20, 33, 22, 'R'],                  // railway platform
    [4, 11, 6, 11, 'M'], [9, 11, 11, 11, 'M'], [14, 11, 16, 11, 'M'], [3, 17, 5, 17, 'M'], [12, 17, 14, 17, 'M'],
    [7, 16, 9, 17, 'T'],
    [18, 0, 21, 25, '~'], [18, 12, 21, 13, '='], [18, 21, 21, 22, '=']   // canal + two bridges
  ],
  cells: [
    [10, 4, 'k'], [10, 6, 'k'], [11, 6, 'k'], [14, 4, 'e'],
    [31, 7, 'q'], [32, 7, 'q'], [32, 8, 'q'], [27, 14, 'q'], [28, 14, 'q'], [32, 12, 'q'], [26, 7, 'x'],
    [11, 14, 'i'], [13, 14, 'i'],
    [2, 8, 'b'], [2, 9, 'x'], [7, 6, 'b'], [16, 5, 'b'], [17, 8, 'x'], [23, 8, 'x'], [22, 16, 'b'], [23, 17, 'x'], [22, 24, 'b'],
    [2, 19, 'b'], [6, 24, 'x'], [7, 24, 'b'], [3, 23, 'x'], [10, 22, 'x'], [16, 18, 'b'], [17, 17, 'x'], [26, 23, 'b'], [32, 17, 'x'],
    [7, 9, 'L'], [13, 9, 'L'], [17, 14, 'L'], [2, 14, 'L'], [10, 19, 'L'], [5, 21, 'L'], [16, 21, 'L'], [23, 10, 'L'], [23, 14, 'L'], [27, 17, 'L'], [23, 20, 'L'], [28, 24, 'L'], [32, 18, 'L']
  ],
  encounters: [
    { id: 'sou-goons', type: 'bountyHunter', x: 13.5, z: 20.5, name: 'Quota Goons', gold: 120, human: true,
      team: ['bountyHunter', 'thug', 'shadowFiend', 'enforcerRecruit', 'wraith'], cards: [], blurb: 'They squeeze the families who are behind. Tonight it is this street.' },
    { id: 'sou-yard', type: 'thug', x: 28.5, z: 10.5, name: 'Coal Yard Crew', gold: 130, human: true,
      team: ['thug', 'scrapper', 'ironKnight', 'pyroclast', 'forestGolem'], cards: [], blurb: 'They run the yard and keep the wages.' },
    { id: 'sou-canal', type: 'seaSerpent', x: 15.8, z: 23.6, name: 'Something in the Canal', gold: 110,
      team: ['seaSerpent', 'tidewarden', 'rimeback', 'briarbow', 'wraith'], cards: [], blurb: 'The bargemen stopped working nights because of it.' }
  ],
  caches: [
    { id: 'sou-c1', x: 16, z: 3, reward: { gold: 100 } },
    { id: 'sou-c2', x: 31, z: 13, reward: { gold: 120 } },
    { id: 'sou-c3', x: 2, z: 24, reward: { gold: 100 } }
  ],
  trader: { x: 8.5, z: 17, face: 0, name: 'Barrow Market', line: 'Bread’s dear. Coal’s dearer.' },
  npcs: [
    { id: 's-father', x: 13, z: 6, art: 'southFather', scale: 0.92, lines: ['Fourteen hours at the mill.', 'It keeps the roof on. Just.', 'Bolt the door after dark. Everyone does now.'] },
    { id: 's-mother', x: 8, z: 13, art: 'southMother', scale: 0.92, lines: ['Hold my hand. Don’t let go.', 'One loaf between four of us.', 'We’ll not lose the room. I won’t let it happen.'] },
    { id: 's-barrow', x: 15, z: 14, art: 'southBarrow', scale: 0.95, lines: ['Mind the barrow.', 'Two more loads and I can go home.'] },
    { id: 's-cart', x: 12, z: 14, art: 'southCart', lines: ['Coal for the mill, sacks for the market.', 'The horse won’t go down that alley. Not since autumn.'] },
    { id: 's-shawl', x: 6, z: 9, art: 'southShawl', scale: 0.88, lines: ['Did you see him? Under the arch?', 'Tall hat. Never says a word.'] },
    { id: 's-hunched', x: 3, z: 13, art: 'southHunched', scale: 0.88, lines: ['I sold ten days off my watch.', 'It bought coal. It bought a week.'] },
    { id: 's-worker', x: 14, z: 12, art: 'southWorker', scale: 0.88, lines: ['Is that yesterday’s bread?', 'I’ll take it.'] },
    { id: 's-workman', x: 22, z: 6, art: 'southWorkman', scale: 0.9, lines: ['Day shift’s done. Night shift’s coming.', 'The chimneys never stop.'] },
    { id: 's-woman', x: 26, z: 21, art: 'southWoman', scale: 0.88, lines: ['Last train’s the only way out.', 'Nobody here has the fare.'] },
    { id: 's-fire', x: 24, z: 18, art: 'southFire', scale: 0.92, lines: ['Room at the fire, if you’re cold.', 'We stay in the light until morning.'] }
  ],
  exits: [
    { id: 'ashford', x: 32, z: 21.5, label: 'TRAIN TO ASHFORD', to: 'ashford', arrive: { x: 30.5, z: 24, face: -Math.PI / 2 }, msg: 'Back to Ashford.' }
  ],
  signs: [{ text: 'COAL YARD', x: 24.5, z: 11.6, y: 2.4 }],
  labels: [{ text: 'BARROW MARKET', kind: 'trader', x: 8.5, z: 17.6, y: 3.0 }],
  scenes: { enter: 'south-arrive', cleared: 'south-quiet' }
};

// Ashford's side of the line (hubZones.js puts it in ASHFORD.preview: testers only, like the zone itself).
export const ASHFORD_SOUTH_TRAIN = { id: 'south', x: 32, z: 24, label: 'TRAIN TO THE SOUTH', to: 'south', arrive: { x: 30.5, z: 21.4, face: -Math.PI / 2 }, msg: 'The steam train south.' };

export const SOUTH_SCENES = {
  'south-arrive': [
    { who: 'narrator', text: 'North of Ashford, over the river. The smoke comes down before the rain does.', focus: null },
    { who: 'narrator', text: 'By day these streets work: the mill, the coal barges, the market. Every coin goes to keeping a family indoors.', focus: { x: 12, z: 14 } },
    { who: 'narrator', text: 'By night they bolt the doors.', focus: { x: 5, z: 7 } },
    { who: 'orphan', text: 'Someone is standing under that arch.' },
    { who: 'orphan', text: '…He was.', focus: null }
  ],
  'south-quiet': [
    { who: 'narrator', text: 'The goons are gone, the yard is quiet, and the barges are moving again.', focus: { x: 20, z: 13 } },
    { who: 'narrator', text: 'Tonight, one street sleeps easier.', focus: { x: 12, z: 6 } },
    { who: 'narrator', text: 'Under the arch, a tall hat tips once, and the smoke closes over it.', focus: { x: 5, z: 7 } }
  ]
};
