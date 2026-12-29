// The press conference (Justin, 2026-12-27): how The Night Walk ends. Mayor Therma honors everybody who was in the fight,
// Lucien is up on the stage with them, snatches the mic and shouts "Sera the great! Sera the great!", the whole crowd joins in,
// and Therma says "Seraphina the Great" kinda has a ring to it. Data only: every word, who stands where, the steps.
// Those lines are Justin's; everything else is a placeholder by Claude, rewrite it freely. Each line is { who, text, .. }.
//
// Rules of the story: the brother keeps his name to himself and his sister's is never said either. London Beak lives.
// Claude's picks, not confirmed: it is three evenings later, everything Therma says about the others, tapping along with the chant.

import { FANS } from './seraFame.js';
const UP = 'seen:pc-snatch';
// Civic plaza: the steps of the hall are the stage, the crowd fills the square in front of it.
const FENCE = (r) => r[4] === 'B' && r[1] === 11;
const AUDIENCE = []; for (let z = 10; z <= 13; z++) for (let x = 2; x <= 12; x++) if (!(x === 2 && z === 13)) AUDIENCE.push([x, z]); for (let x = 2; x <= 10; x++) if (x !== 6) AUDIENCE.push([x, 14]);
export const pressZone = (CITY) => ({   // CITY = Therma City (campaignZones.js hands it in)
  ...CITY, id: 'pressDay', name: 'Civic Hall', short: 'CIVIC HALL', walker: 'cmd:seraphina', alone: true, preview: undefined, tester: false,
  spawn: { x: 14.5, z: 13.6, face: -Math.PI / 2 },
  rects: CITY.rects.filter((r) => !FENCE(r)), cells: [...CITY.cells.filter((c) => c[2] !== 'p'), [2, 8, 'Y'], [13, 7, 'Y']],
  fans: FANS, travel: undefined, trader: null, exits: [], caches: [], encounters: [], scenes: {}, labels: [],
  signs: [{ text: 'THE SOUTH IS SAFE TONIGHT', x: 8.5, z: 5.4, y: 3.9 }, ...CITY.signs.slice(1)],
  // Everybody on these cells faces the stage and cheers (crowd.js); they step aside for you, and a few more walk about.
  crowd: { ...CITY.crowd, walk: 24, stand: 14, rally: AUDIENCE, to: [8.5, 6.5], mission: true },
  spots: [{ id: 'stage', x: 11.5, z: 8.6, r: 1.6, act: 'GO UP', sub: 'EVERYBODY IS LOOKING', glint: true, until: UP }],
  npcs: [
    { id: 'p-therma', art: 'cmd:therma', x: 8, z: 6, face: 0, lines: ['Good, you came. Up here, next to Lucien.'] },
    { id: 'p-brother', art: 'huntBrother', scale: 0.92, x: 5, z: 7, face: 0, lines: ['I only came because you said there’d be a chair.'] },
    { id: 'p-kwame', art: 'tcKwame', scale: 0.92, x: 6, z: 7, face: 0, lines: ['Stage is clear. Exits are clear. My schedule is not.'] },
    { id: 'p-lucien', art: 'huntLucien', x: 10, z: 7, face: 0, lines: ['There’s so many of them. Why are there so many of them?'] },
    { id: 'p-reporter', art: 'tcAdriana', scale: 0.92, x: 7, z: 9, face: Math.PI, lines: ['Is this thing on? It’s on. We’re live.'] }
  ]
});

export const PRESS_SPEAKERS = {
  prFan: { name: 'Somebody in the crowd', color: '#ffd9a0' }, prCrowd: { name: 'Everybody', color: '#ffe08a' },
  prReporter: { name: 'Adriana', color: '#9fe0ff', img: 'assets/sprites/tcAdriana.png' }
};

const STAGE = { x: 8.5, z: 7.6 }, SQUARE = { x: 9, z: 10.5 };
const S = (text, more) => ({ who: 'huntSera', text, ...more }), L = (text, more) => ({ who: 'roadLucien', text, ...more }), T = (text, more) => ({ who: 'lvTherma', text, ...more });
const N = (text, more) => ({ who: 'narrator', text, ...more }), K = (text, more) => ({ who: 'huntGuard', text, ...more }), B = (text, more) => ({ who: 'huntBrother', text, ...more });
export const PRESS_SCENES = {
  'pc-arrive': [
    N('Three evenings later. Therma City. The square in front of Civic Hall is so full that the trams have stopped.', { focus: SQUARE }),
    { who: 'prFan', text: 'Sorry. Sorry! Is it you? Is it true? You cleanse Quotas?', focus: null },
    S('Sometimes. It’s mostly painting.'),
    { who: 'prFan', text: 'SHE SAID YES!' },
    S('…I said sometimes.')
  ],
  'pc-stage': [
    { who: 'prReporter', text: 'We’re live from Civic Hall, where the Mayor is about to speak. And yes, that’s her. That’s the Art Cleanser.', focus: STAGE, zoom: 1.6, at: [11.5, 7.5, 0], flash: 3 },
    T('For months people in the South didn’t make it home, and nobody wrote it down. These four went there. Since that night, everybody has made it home.', { flash: 2 }),
    T('Kwame. He was awake for three days and he won’t admit it.'),
    K('I took a nap.'),
    N('“He did not take a nap,” says Kwame’s radio.'),
    T('A man who walked those streets every night, long before any of us came. He asked me not to say his name.'),
    B('Say hers.'),
    T('It’s on the wall of that police station now. First line. They walk past it every morning.'),
    B('…Good.', { flash: 1 }),
    T('Lucien, who was scared the whole time and went in anyway.'),
    L('Still am! Hello!', { flash: 2 }),
    T('And Seraphina.', { flash: 5 }),
    S('Hi. I’d be happy to just wave.'),
    { who: 'prReporter', text: 'Miss Seraphina! They say you could have killed him. Why didn’t you?' },
    S('Because then it’s over for him, and not for anybody else. That’s, um. That’s all. Thank you.')
  ],
  'pc-snatch': [
    L('“That’s all”?! Oh no. No no no. Give me that.', { go: ['p-lucien', 9, 7], play: ['p-lucien', 'attack'], mic: 'p-lucien', focus: STAGE, zoom: 1.9, at: [11.5, 7.5, 0] }),
    L('SERA THE GREAT!', { shout: 1, quake: 0.25 }),
    S('Lucy. Lucy, no.'),
    L('SERA THE GREAT!', { shout: 1, quake: 0.35 }),
    { who: 'prCrowd', text: 'SERA THE GREAT!', chant: 'SERA THE GREAT!', focus: SQUARE, zoom: 1.15 },
    T('Seraphina the Great…', { focus: STAGE, zoom: 1.7, flash: 2 }),
    T('Kinda has a ring to it.'),
    S('Please don’t put that on anything.'),
    T('Kwame, how much is a banner?'),
    K('Already ordered.', { flash: 6 })
  ]
};

export const PRESS_CODA = 'From that night on, nobody in the northeast just says “Seraphina”.';
export const PRESS_ART = ['tcAdriana', 'therma'];
export const PRESS_STEPS = [
  { k: 'scene', id: 'pc-arrive', zone: 'pressDay', stand: [14.5, 13.6, -Math.PI / 2] },
  { k: 'spot', spot: 'stage', scene: 'pc-stage', zone: 'pressDay', goal: 'Go up on the stage' },
  { k: 'scene', id: 'pc-snatch', zone: 'pressDay' }
];
// The same ending by itself, for testers who haven't beaten him yet.
export const PRESS_MISSION = {
  id: 'pressDay', zone: 'pressDay', name: 'Seraphina the Great', base: 'seraphina', party: [], chapter: true, coda: PRESS_CODA,
  art: ['huntLucien', 'tcKwame', 'huntBrother', 'slumLamplighter', ...PRESS_ART], steps: PRESS_STEPS
};
