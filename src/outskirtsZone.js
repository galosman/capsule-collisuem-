// The Outskirts (v2.179, Justin 2026-12-26: "a city for northeast outskirts", outside the south entrance of the northeast).
// The town that grew up against Therma City's south wall: people who are waiting to be let in, and people who stopped waiting.
// Its lights hang over the roofs, close enough to read by. Pure data, same shape as the zones in hubZones.js; the look is
// outskirtsLook.js. Every name and line is Claude's placeholder for Justin to rewrite.
//
// TESTERS ONLY until Justin has played it: delete `tester: true` and move THERMA_SOUTH_GATE into THERMA's own rects + exits.
// The road south (`out-south`) is where Sera comes in from the toll bridge: she arrives at x 16.5, z 22.5.
//
// Extra glyphs (all solid): 'k' gate booth  'B' barrier  'c' container home  'q' scrap heap  'j' wrecked car  'a' awning stall
//                           'f' fire drum  'e' tent  'y' power pole
// The people are Justin's drawings from the Black Market and Slum Sector 3 under their own ids (`out*`: `as` in the sprite
// manifest, coat colours in skins.js) until they get a sheet of their own.
import { PLACE_NAMES } from './placeNames.js';

export const OUTSKIRTS = {
  id: 'outskirts', tester: true, name: 'The Outskirts', short: PLACE_NAMES.outskirts.toUpperCase(), theme: 'outskirts', arena: 'outskirts', w: 34, h: 26,
  scatter: 'the rain', menuSub: 'STORY MODE · OUTSIDE THE SOUTH GATE',
  spawn: { x: 16.8, z: 4.8, face: 0 }, travel: { x: 13.5, z: 13.5 },
  rects: [
    [0, 25, 33, 25, 'W'], [33, 0, 33, 25, 'W'],
    [0, 0, 33, 2, '#'], [0, 3, 1, 24, '#'],                          // Therma City's wall (north), stacked containers (west)
    [15, 3, 18, 25, 'r'],                                            // the road, gate to the hills
    [21, 3, 28, 6, '#'],                                             // the bar
    [12, 4, 13, 5, 'k'], [4, 5, 10, 5, 'B'], [6, 7, 12, 7, 'B'],     // the queue
    [23, 11, 32, 16, 'D'], [22, 10, 32, 10, 'F'], [22, 10, 22, 17, 'F'], [22, 17, 32, 17, 'F'], [22, 13, 22, 14, 'D'], [27, 17, 28, 17, 'D'],   // scrapyard
    [3, 11, 5, 12, 'c'], [3, 14, 5, 15, 'c'], [8, 15, 10, 16, 'c'],  // container homes
    [9, 9, 11, 10, 'T'],
    [2, 19, 32, 20, '~'], [15, 19, 18, 20, '='], [27, 19, 28, 20, '='], [5, 19, 6, 20, '=']   // storm drain + three bridges
  ],
  cells: [
    [24, 11, 'q'], [25, 11, 'q'], [31, 11, 'q'], [32, 11, 'q'], [32, 12, 'q'], [30, 15, 'j'], [31, 15, 'j'], [24, 15, 'q'], [26, 13, 'j'], [27, 13, 'j'], [32, 14, 'q'],
    [7, 12, 'f'], [20, 9, 'f'], [11, 21, 'f'], [2, 5, 'f'],
    [8, 22, 'e'], [9, 22, 'e'], [13, 22, 'e'], [21, 22, 'e'], [22, 22, 'e'],
    [20, 13, 'a'], [20, 14, 'a'], [20, 15, 'a'],
    [14, 8, 'L'], [19, 7, 'L'], [14, 17, 'L'], [19, 17, 'L'], [14, 22, 'L'], [19, 22, 'L'], [30, 8, 'L'],
    [7, 14, 'y'], [2, 17, 'y'], [20, 11, 'y'], [31, 22, 'y'],
    [29, 6, 'b'], [30, 5, 'x'], [20, 5, 'x'], [2, 9, 'x'], [2, 10, 'b'], [12, 16, 'x'], [7, 17, 'x'], [3, 23, 'x'], [24, 23, 'b'], [25, 24, 'x'], [12, 24, 'b'], [30, 24, 'x']
  ],
  encounters: [
    { id: 'out-passes', type: 'thug', x: 7.5, z: 9.4, name: 'Fake Pass Crew', gold: 120, human: true,
      team: ['thug', 'bountyHunter', 'veiledSpy', 'scrapper', 'ironKnight'], cards: [], blurb: 'They sell gate passes to people in the queue. The passes don\'t open anything.',
      looks: { thug: { art: 'outBruiser', name: 'Pass Collector' }, bountyHunter: { art: 'outTout', name: 'Pass Seller' }, veiledSpy: { art: 'outLookout', name: 'Lookout' } } },
    { id: 'out-strippers', type: 'scrapper', x: 28.5, z: 14.5, name: 'Wire Strippers', gold: 130, human: true,
      team: ['scrapper', 'thug', 'pyroclast', 'compassScout', 'forestGolem'], cards: [], blurb: 'They pull the copper out of the lines. That is why the lights keep going out.',
      looks: { scrapper: { art: 'outScrapper', name: 'Wire Stripper' }, thug: { art: 'outWelder', name: 'Yard Welder' }, compassScout: { art: 'outRunner', name: 'Yard Runner' } } },
    { id: 'out-drain', type: 'shadowFiend', x: 27.8, z: 22.6, name: 'Something in the Drain', gold: 120,
      team: ['shadowFiend', 'wraith', 'tidewarden', 'rimeback', 'briarbow'], cards: [], blurb: 'It comes up when the rain fills the storm drain.' }
  ],
  caches: [
    { id: 'out-c1', x: 2, z: 3, reward: { gold: 100 } },
    { id: 'out-c2', x: 32, z: 16, reward: { gold: 120 } },
    { id: 'out-c3', x: 2, z: 24, reward: { gold: 100 } },
    { id: 'out-c4', x: 31, z: 3, reward: { gold: 80 } }
  ],
  trader: { x: 10.5, z: 10, face: 0, name: 'Second Hand Capsules', line: 'It all fell off a truck. Politely.' },
  npcs: [
    { id: 'o-old', x: 9, z: 6, art: 'outOldMan', scale: 0.92, face: Math.PI / 2, lines: ['Number four hundred and twelve.', 'You leave the queue, you lose the number.', 'They called four hundred and nine this morning.'] },
    { id: 'o-mother', x: 6, z: 6, art: 'outMother', scale: 0.92, face: Math.PI / 2, lines: ['My sister lives inside. I can see her window from here.', 'She blinks the lamp at nine. I blink back.'] },
    { id: 'o-guard', x: 14, z: 3, art: 'outGuard', scale: 0.92, face: 0, lines: ['Passes only. Take a number, stand in the line.', 'I don\'t make the rules. I live out here too.', 'The gate shuts when the Mayor sleeps. So, never.'] },
    { id: 'o-spark', x: 12, z: 18, art: 'outSpark', scale: 0.92, lines: ['The whole south side hangs on three fuse boxes.', 'Fix it, they strip it. Fix it, they strip it.'] },
    { id: 'o-cook', x: 21, z: 14, art: 'outCook', scale: 0.92, lines: ['Noodles. Don\'t ask what kind, ask how hot.', 'City people come out here to eat. They never say so.'] },
    { id: 'o-radio', x: 19, z: 11, art: 'outRadio', scale: 0.92, lines: ['That bar back there has the only straight shooting gallery in town.', 'Nobody has touched the top score in a year.'] },
    { id: 'o-lute', x: 12, z: 21, art: 'outLute', scale: 0.92, lines: ['I play for the road. People leave quicker with a song.', 'The hills are quiet. Good road to come in on.'], night: ['I play for the road. People leave quicker with a song.', 'The hills are quiet tonight. Good night to come in.'] },
    { id: 'o-walker', x: 17, z: 9, art: 'outWalker', scale: 0.92, pace: 0.8, walk: [[17, 9], [17, 15], [17, 21], [16, 13]], lines: ['Evening shift inside, morning shift outside.', 'They let me in to clean the glass. Then they let me out.'] }
  ],
  exits: [
    { id: 'therma', x: 17, z: 3.2, label: 'SOUTH GATE · THERMA CITY', to: 'therma', arrive: { x: 25, z: 21.9, face: Math.PI }, msg: 'Through the south gate.' },
    { id: 'out-south', x: 17, z: 24.2, label: 'THE ROAD SOUTH', to: 'tollbridge', arrive: { x: 27.5, z: 3.8, face: 0 }, msg: 'Two days on foot, down to the toll bridge.' }
  ],
  signs: [{ text: 'WAIT HERE', x: 5.2, z: 5.2, y: 1.7 }, { text: 'SCRAP', x: 22.5, z: 13.9, y: 2.3 }],
  labels: [{ text: 'SECOND HAND CAPSULES', kind: 'trader', x: 10.5, z: 10.6, y: 3.0 }],
  scenes: { enter: 'out-arrive', cleared: 'out-quiet' },
  errands: [
    { id: 'lights', name: 'Lights Out', giver: 'o-spark', ask: 'out-lights', gold: 120, steps: [
      { k: 'find', goal: 'Reset the fuse boxes', act: '⚡ RESET', spots: [
        { id: 'fuse1', x: 3.2, z: 8.4, sub: 'FUSE BOX', say: 'It hums. Something down the row lights up.' },
        { id: 'fuse2', x: 25.4, z: 16.4, sub: 'FUSE BOX', say: 'Half the wire is gone. The other half will do.' },
        { id: 'fuse3', x: 29.6, z: 21.6, sub: 'FUSE BOX', say: 'Wet, but it holds.' }] },
      { k: 'talk', npc: 'o-spark', scene: 'out-lights-done', goal: 'Tell the electrician' }] },
    { id: 'queue', name: 'Number 412', giver: 'o-old', ask: 'out-queue', gold: 100, steps: [
      { k: 'talk', npc: 'o-cook', scene: 'out-queue-cook', goal: 'Get something hot from the noodle stall' },
      { k: 'find', goal: 'Find the cook\'s kettle in the scrapyard', act: '🔍 LOOK', spots: [{ id: 'kettle', x: 29.4, z: 11.8, sub: 'SCRAP HEAP', say: 'One copper kettle, dented, still good.' }] },
      { k: 'talk', npc: 'o-cook', scene: 'out-queue-kettle', goal: 'Bring the kettle back to the noodle stall' },
      { k: 'talk', npc: 'o-old', scene: 'out-queue-done', goal: 'Bring the soup to number 412' }] }
  ]
};

// Therma City's side of the gate (hubZones.js puts it in THERMA.preview): the side road runs on over the rail trench.
export const THERMA_SOUTH_GATE = {
  rects: [[24, 20, 25, 24, 'r']],
  exits: [{ id: 'outskirts', x: 25, z: 23.6, label: 'SOUTH GATE · THE OUTSKIRTS', to: 'outskirts', arrive: { x: 16.8, z: 5.2, face: 0 }, msg: 'Out through the south gate.' }]
};

export const OUTSKIRTS_SPEAKERS = {
  outSpark: { name: 'The Electrician', color: '#ffd76a', img: 'assets/sprites/slumLamplighter.png' },
  outOld: { name: 'Number 412', color: '#d8ccb0', img: 'assets/sprites/slumOldMan.png' },
  outCook: { name: 'The Noodle Cook', color: '#ffb890', img: 'assets/sprites/slumCook.png' }
};

export const OUTSKIRTS_SCENES = {
  'out-arrive': [
    { who: 'narrator', text: 'The south gate. Behind it, the brightest city in the northeast. In front of it, everybody it hasn\'t let in yet.', focus: { x: 17, z: 4 } },
    { who: 'narrator', text: 'Some of them have a number. Some of them have been here so long they built a kitchen.', focus: { x: 8, z: 6.5 } },
    { who: 'narrator', text: 'There is one door with music behind it.', focus: { x: 24.5, z: 7.5 } }
  ],
  'out-quiet': [
    { who: 'narrator', text: 'No more fake passes, no more cut wires, and nothing moves in the drain.', focus: { x: 17, z: 15 } },
    { who: 'narrator', text: 'The queue is as long as it was this morning. But tonight people are talking in it.', focus: { x: 8, z: 6.5 } }
  ],
  'out-lights': [
    { who: 'outSpark', text: 'You have two hands and no toolbox. Perfect, you won\'t try to be clever.' },
    { who: 'outSpark', text: 'Three fuse boxes. One by the containers, one in the scrapyard, one across the drain. Flip them back on.', focus: { x: 25.4, z: 16.4 } },
    { who: 'outSpark', text: 'I\'d go myself, but the last time I left this pole they stole the pole.', focus: null }
  ],
  'out-lights-done': [
    { who: 'outSpark', text: 'Look at that. You can see the whole street.', focus: { x: 13, z: 16 } },
    { who: 'outSpark', text: 'It\'s an ugly street. I missed it.', focus: null }
  ],
  'out-queue': [
    { who: 'outOld', text: 'Four hundred and twelve. That\'s me. Nineteen days.' },
    { who: 'outOld', text: 'I can smell those noodles from here. I can smell them in my sleep.', focus: { x: 20.5, z: 14.5 } },
    { who: 'outOld', text: 'If I step out of the line, I\'m four hundred and ninety. Would you?', focus: null }
  ],
  'out-queue-cook': [
    { who: 'outCook', text: 'For the old man? On the house. But I have nothing to boil it in.' },
    { who: 'outCook', text: 'Somebody walked off with my kettle and it ended up in the yard. Everything ends up in the yard.', focus: { x: 29.4, z: 11.8 } }
  ],
  'out-queue-kettle': [
    { who: 'outCook', text: 'My kettle! They dented it. It looks better.' },
    { who: 'outCook', text: 'Here. Two hands. Tell him it\'s from the inside of the city, he\'ll like that.' }
  ],
  'out-queue-done': [
    { who: 'outOld', text: 'It\'s hot. It\'s really hot.' },
    { who: 'outOld', text: 'You know what? Four hundred and twelve isn\'t a bad number.' },
    { who: 'narrator', text: 'Behind the gate, somebody calls four hundred and ten.', focus: { x: 14, z: 4 } }
  ]
};
