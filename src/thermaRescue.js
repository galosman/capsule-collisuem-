// Therma's first rescue (v2.192), what happens right after the opening of her prologue (thermaStory.js). Data only: every word,
// the street, the people and the fight are in this file.
//
// Justin's facts (2026-12-27): after the dome she rushes onto the streets, where Kwame and Sora are already fighting; it is the
// first rescue mission. Eight years later they are two of her four main assistants, "very serious strong people but clumsy at the
// same time" (thermaTeam.js).
// Claude's picks, not confirmed: they meet here for the first time, what they did before (garage guard, medic on her first day),
// the people whose Quotas went off, the four under the rubble, how the fight works, and all the words.
// Left open on purpose: who or what set off the blast. Therma calms people, she can't take a Quota off (that is Sera).

const FACE = 'assets/sprites/', WON = 'won:rescue';
/* ------------------------------ the street ------------------------------ */
// '#' house  'T' the burning tower  'W' low wall  'x' rubble  'f' fire  'c' burnt-out car  'L' lamp (dead)  'r' the road
export const BLAST_STREET = {
  id: 'blastStreet', name: 'Under the Dome', short: 'THE STREET', theme: 'blast', w: 28, h: 15, scatter: 0, alone: true, walker: 'cmd:therma', spawn: { x: 3.5, z: 7.5, face: Math.PI / 2 },
  rects: [
    [0, 0, 27, 2, '#'], [0, 3, 1, 14, '#'], [18, 0, 23, 2, 'T'], [2, 14, 27, 14, 'W'], [27, 3, 27, 13, 'W'], [2, 6, 26, 9, 'r'],
    [23, 4, 25, 5, 'x'], [24, 10, 26, 12, 'x'], [8, 11, 9, 11, 'c'], [13, 4, 14, 4, 'c']
  ],
  cells: [[4, 4, 'L'], [11, 12, 'L'], [16, 11, 'f'], [21, 4, 'f'], [25, 7, 'f'], [10, 4, 'x'], [6, 12, 'x'], [18, 12, 'x'], [22, 11, 'x'], [15, 3, 'x'], [12, 13, 'f'], [3, 12, 'x']],
  encounters: [{ id: 'rescue', type: 'panicMechanic', x: 21, z: 10.5, name: 'Scared people', human: true, team: [], gold: 0, blurb: 'Get everybody out.', when: 'seen:th-meet', until: WON }],
  caches: [], trader: null, exits: [], signs: [], labels: [], spots: [], doors: [], life: { crows: 0, flag: [0x2f6a8a, 0xd8d0c0] },
  npcs: [
    { id: 'b-kwame', art: 'rescueKwame', scale: 0.98, x: 18, z: 7, face: Math.PI / 2, lines: ['The garage has two doors. I know where both of them are.'] },
    { id: 'b-sora', art: 'rescueSora', scale: 0.95, x: 17, z: 8, face: -Math.PI / 2, lines: ['Is anybody else hurt? Besides me?'] },
    { id: 'b-one', art: 'panicMechanic', scale: 0.95, x: 20, z: 7, face: -Math.PI / 2, lines: ['...'], until: [WON] },
    { id: 'b-two', art: 'panicCourier', scale: 0.95, x: 18, z: 10, face: Math.PI, lines: ['...'], until: [WON] },
    { id: 'b-three', art: 'panicClerk', scale: 0.95, x: 19, z: 5, face: 0, lines: ['...'], until: [WON] },
    // afterwards: the four from under the rubble
    ...[['tcPriya', 20, 7], ['tcEli', 21, 9], ['tcElena', 16, 10], ['tcLin', 14, 6]].map(([art, x, z], i) => ({ id: 'b-out' + i, art, scale: 0.92, x, z, face: 0, lines: [['I counted the ceiling. All of it.', 'There is a clause for this. There has to be.', 'I’m going to be so late.', 'Thank you. Really. Thank you.'][i]], when: WON }))
  ],
  scenes: {}
};

/* ------------------------------ the words ------------------------------ */
export const RESCUE_SPEAKERS = {
  rescueKwame: { name: 'Kwame', color: '#ffc46a', img: FACE + 'tcKwame.png' },
  rescueSora: { name: 'Sora', color: '#9fe8d8', img: FACE + 'tcSora.png' },
  rescueMan: { name: 'The man with the radio', color: '#ffc46a', img: FACE + 'tcKwame.png' },
  rescueMedic: { name: 'The medic', color: '#9fe8d8', img: FACE + 'tcSora.png' }
};
const line = (who) => (text, more) => ({ who, text, ...more });
const T = line('thermaYoung'), N = line('narrator'), K = line('rescueKwame'), S = line('rescueSora'), M = line('rescueMan'), D = line('rescueMedic');
const FIGHT = { x: 18.5, z: 8 };
export const RESCUE_SCENES = {
  'th-run': [
    N('She doesn’t wait for the elevator. Eleven floors, two steps at a time.', { focus: { x: 7, z: 8 } }),
    T('The dome holds the fear down. It doesn’t hold up a building.', { focus: null }),
    N('Down the street two people stand back to back, and half the block is swinging at them.', { focus: FIGHT, zoom: 1.2 }),
    T('Red watches. All of them. They don’t even know what they’re doing.'),
    T('Hold on. I’m coming!', { focus: null })
  ],
  'th-meet': [
    M('Ma’am, turn around! This street is closed!', { focus: FIGHT, zoom: 1.35 }),
    D('It’s extremely closed!'),
    T('Which one of you is in charge?'),
    M('Nobody. I work nights in the parking garage.'),
    D('I’ve been a medic for six hours.'),
    N('She salutes, and drops the medical bag on her own foot.'),
    D('…I’m fine. That happens.'),
    T('You two came here on your own?'),
    M('Somebody was screaming. I had a flashlight.'),
    D('There are people under the rubble! We can’t get to them, and I don’t want to hit anybody. My whole job is the opposite!'),
    T('Then get them out. I’ll quiet the others.'),
    M('Quiet them. How?'),
    N('She takes off her glasses.'),
    T('I listen.')
  ],
  'th-after': [
    N('Nobody is left under the rubble. The ones who were swinging went home, and can’t remember why they did it.', { focus: FIGHT, zoom: 1.2 }),
    D('Is everybody okay? Is anybody bleeding?'),
    M('You are.'),
    D('Oh. …Oh, that’s mine.'),
    N('She has bandaged her sleeve to her own bag.'),
    T('What are your names?', { focus: null }),
    K('Kwame. And my radio was on the whole time. The entire garage heard that.'),
    N('Very quietly, the radio claps.'),
    S('Sora! Hi. Does this city always do this?'),
    T('Heh. This is why I still have faith in it. Look who came running.'),
    T('But they’ll wake up scared again tomorrow. And so will the next street.'),
    K('Then somebody should be there.'),
    S('Are you hiring?'),
    T('I’m a therapist. Saving the city is my side gig.'),
    K('That’s not a no.'),
    T('…Eleventh floor. Nine o’clock. Next patient isn’t until ten.')
  ]
};
export const RESCUE_ART = ['rescueTherma', 'rescueKwame', 'rescueSora', 'panicMechanic', 'panicCourier', 'panicClerk', 'tcKwame', 'tcSora', 'tcCarlos', 'tcLuca', 'tcIsaiah', 'tcPriya', 'tcEli', 'tcElena', 'tcLin'];
export const RESCUE_STEPS = [
  { k: 'scene', id: 'th-run', zone: 'blastStreet', stand: [3.5, 7.5, Math.PI / 2] },
  { k: 'walk', id: 'th-street', to: [14.5, 8], r: 1.9, goal: 'Get to the people fighting' },
  { k: 'scene', id: 'th-meet' },
  { k: 'battle', fight: 'rescue', auto: true, goal: 'Get everybody out' },
  { k: 'scene', id: 'th-after' }
];

/* ------------------------------ the fight ------------------------------ */
// Not about knocking people out: end your turn next to the four who are stuck, before the last round is over (goal kind 'rescue', rules.js).
// `from` = the round in which somebody starts calling for help. Check with: node tools/story-sim.mjs 300 rescue
export const RESCUE_BATTLE = {
  id: 'rescue', name: 'The First Rescue', theme: 'blast', arenaName: 'Under the Dome', cmd: null, slots: 3, ap: { player: 5, enemy: 6 }, lead: 'rescueTherma', quiet: true, fixed: true, coach: true, music: 'stage4',
  lend: ['rescueKwame', 'rescueSora'], fit: [], pick: ['rescueKwame', 'rescueSora'],
  enemy: ['panicMechanic', 'panicCourier', 'panicClerk'], noSymbol: ['player', 'enemy'],
  goalText: 'People are stuck under the rubble. End your turn next to them and they are out when your next one begins. Therma has to stay standing.', winTitle: 'EVERYBODY IS OUT', win: 'Four people go home tonight.', lose: 'Not like this. Get up, there are still people in there.',
  spread: 'The fire spreads', arrive: 'More people lose it',
  goal: {
    kind: 'rescue', keep: 'rescueTherma', turns: 7,
    trapped: [
      { x: 1, z: 6, art: 'tcElena', name: 'the woman with the timetable', say: 'I’m okay. I’m okay!' }, { x: 8, z: 6, art: 'tcEli', name: 'the lawyer', say: 'My briefcase! …Forget it.' },
      { x: 2, z: 1, art: 'tcPriya', from: 3, call: 'Up here!', name: 'the woman with the book', say: 'You came. You really came.' }, { x: 7, z: 1, art: 'tcLin', from: 4, call: 'Is anybody there?', name: 'the student', say: 'I can walk. I can run!' }
    ],
    spread: [{ turn: 3, tiles: [[4, 0], [5, 0], [4, 1], [5, 1]] }, { turn: 5, tiles: [[4, 2], [5, 2], [0, 3], [9, 3]] }],
    waves: [{ turn: 3, types: ['panicClerk', 'panicCourier'], at: [[4, 3], [6, 0]] }, { turn: 5, types: ['panicMechanic'], at: [[3, 2]] }]
  },
  talk: [['Look at me. You’re safe.'], ['Breathe with me. That’s it.'], ['It’s loud in there, I know.'], ['You can put it down now.'], ['I hear you.']],
  rows: [
    '..........',
    '..C....C..',
    '....P.....',
    '..........',
    'P..C..C...',
    '..........',
    '.C......C.',
    '....C.....',
    'P........P',
    '..........'
  ],
  places: { player: [[5, 9], [4, 5], [5, 6]], enemy: [[3, 3], [6, 5], [7, 3]] }
};
export const RESCUE_UNITS = {
  rescueTherma: {
    name: 'Therma', element: 'Neutral', human: true, hp: 116, atk: 22, def: 14, move: 3, range: 2, crit: 0.05, movement: 'stride', model: 'rescueTherma', coat: 0x1c2030, hat: 0x141216, unitClass: 'melee', form: 'therma',
    role: 'Therapist', trait: 'Human (Neutral). Eight years before anybody calls her Mayor. If she goes down, the rescue is over.',
    ability: { id: 'soothe', gentle: true, name: 'Glasses Off', kind: 'enemy', cost: 2, range: 3, once: true, desc: 'Takes off her glasses and quiets one person within 3 tiles: they can\'t attack or use skills on their next turn. Once per turn.' }
  },
  rescueKwame: {
    name: 'Kwame', element: 'Neutral', human: true, hp: 138, atk: 23, def: 19, move: 3, range: 1, crit: 0.05, model: 'rescueKwame', coat: 0x5a5a34, hat: 0x1e1814, unitClass: 'defender',
    role: 'Garage Guard', trait: 'Human (Neutral). Came with a flashlight and a radio that won\'t turn off.',
    ability: { id: 'holdLine', name: 'Street\'s Closed', kind: 'self', cost: 2, cut: 0.3, desc: 'Plants his feet until your next turn: he can\'t move, and allies next to him take 30% less damage.' }
  },
  rescueSora: {
    name: 'Sora', element: 'Neutral', human: true, hp: 96, atk: 18, def: 13, move: 4, range: 1, crit: 0.05, model: 'rescueSora', coat: 0xd86a2a, hat: 0x15161c, unitClass: 'melee',
    role: 'Medic', trait: 'Human (Neutral). First day on the job. Fast, brave, and already bandaged.',
    ability: { id: 'offering', name: 'Hold Still', kind: 'ally', cost: 1, range: 1, heal: 20, desc: 'Heals an adjacent ally 20 HP and clears stun, freeze, burn, Mark and Spotted.' }
  },
  panicMechanic: {
    name: 'Scared Mechanic', element: 'Neutral', human: true, hp: 92, atk: 25, def: 13, move: 2, range: 1, crit: 0.05, model: 'panicMechanic', coat: 0xc8662a, hat: 0x3a2a20, unitClass: 'melee',
    role: 'Bystander', trait: 'Human (Neutral). His watch turned red with the blast. Knocked down he only sits it out, nobody here dies.'
  },
  panicCourier: {
    name: 'Scared Courier', element: 'Neutral', human: true, hp: 70, atk: 22, def: 10, move: 3, range: 1, crit: 0.05, model: 'panicCourier', coat: 0x4a3470, hat: 0x2a2420, unitClass: 'melee',
    role: 'Bystander', trait: 'Human (Neutral). Swings his case at everything that moves. He won\'t remember it tomorrow.'
  },
  panicClerk: {
    name: 'Scared Clerk', element: 'Neutral', human: true, hp: 74, atk: 20, def: 10, move: 2, range: 2, crit: 0.05, model: 'panicClerk', coat: 0x3a3632, hat: 0x1c1a18, unitClass: 'melee',
    role: 'Bystander', trait: 'Human (Neutral). Throws whatever the blast left lying around.'
  }
};
