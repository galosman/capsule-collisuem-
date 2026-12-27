// Off Hours, the bar outside the south gate (v2.179, Justin 2026-12-26: "the place where phattra will meet her tech
// boyfriend at a bar", "use some of these aiming mechanics as a mini game", "mission for phattra beat the highscore").
// The room, its battle map and Phattra's little mission; how it looks is storyRoomsLook.js, the gallery is gallery.js.
// Laid out after Justin's bar picture: wet neon in the window, red leather booths, metal lamps over dark wood.
//
// The corner booth by the window stays EMPTY on purpose: their meeting is Justin's scene. Nothing in here says who holds
// the high score, what he looks like or why Phattra is alone. Every line is Claude's placeholder.
//
// Glyphs: '#' wall  'W' low wall  'G' door  'k' bar counter  's' bottle shelves  'b' booth seat  't' table  'c' chair or stool
//         'h' gun counter  'n' the shooting lane  'v' target shelves  'j' jukebox  'x' boxes
import { BEAT } from './gallery.js';

const GRID = {
  rects: [[0, 0, 17, 0, '#'], [0, 0, 0, 11, '#'], [0, 11, 17, 11, 'W'], [17, 0, 17, 11, 'W'], [6, 1, 10, 1, 's'], [6, 3, 10, 3, 'k'],
    [1, 5, 2, 5, 'b'], [1, 6, 2, 7, 't'], [1, 8, 2, 8, 'b'], [13, 1, 16, 1, 'v'], [13, 2, 16, 3, 'n'], [13, 4, 16, 4, 'h'], [6, 8, 7, 8, 't']],
  cells: [[3, 0, 'G'], [12, 1, 'j'], [6, 4, 'c'], [10, 4, 'c'], [6, 9, 'c'], [8, 8, 'c'], [11, 8, 't'], [11, 9, 'c'], [12, 8, 'c'], [16, 10, 'x'], [15, 10, 'x'], [1, 10, 'x']]
};
const GALLERY_SPOT = { id: 'gallery', x: 14.5, z: 5, r: 1.9, act: '🎯 PLAY', sub: 'SHOOTING GALLERY', game: 'gallery' };
const LOU = 'outLou';

export const BAR_ROOM = {
  name: 'Off Hours', city: 'outskirts', w: 18, h: 12, spawn: { x: 4.5, z: 3.5, face: 0 },
  blurb: 'Red leather, warm lamps, and a shooting gallery at the back with a score nobody can beat.',
  ...GRID, spots: [GALLERY_SPOT],
  npcs: [
    { id: 'b-keep', x: 8, z: 2, r: 2.9, art: 'outBarkeep', scale: 0.92, face: 0, lines: ['First one is for the rain. The second one you pay for.', 'The gallery is free. Losing is free too.', 'We open when everybody else is off.'] },
    { id: 'b-lou', x: 12, z: 6, art: LOU, scale: 0.92, lines: ['Ducks first. Don\'t shoot the air, it counts.', 'The ring gets faster every shot. Wait for it anyway.', 'Five hundred and twenty. Call me Big Lou.'] },
    { id: 'b-a', x: 5, z: 8, art: 'outPatronA', scale: 0.92, lines: ['The corner booth? Always taken.', 'Nobody ever sees by who.'] },
    { id: 'b-b', x: 10, z: 9, art: 'outPatronB', scale: 0.92, lines: ['The city is loud. In here it\'s only the rain.'] }
  ],
  exits: [{ id: 'outskirts', x: 3.5, z: 1.4, label: 'OUT TO THE OUTSKIRTS', to: 'outskirts', arrive: { x: 24.5, z: 8.7, face: 0 }, msg: 'Back out into the rain.' }],
  door: { x: 24.5, z: 7.4, label: 'OFF HOURS · THE BAR', arrive: { x: 3.5, z: 2.8, face: 0 }, msg: 'Warm air and slow music.' }
};

export const BAR_ARENA = {
  name: 'Off Hours', short: 'THE BAR', size: 8, theme: 'bar', note: 'A bar after closing time, 8×8. Posts block every shot, tables only slow you down.', twist: 'Tables and stools: shoot over them, or hop.',
  rows: ['.P..C...', '..CC....', '........', 'P..C....', '....C..P', '........', '....CC..', '...C..P.']
};

/* ------------------------------ The High Score: Phattra's mission ------------------------------ */
export const BAR_NIGHT = {
  id: 'barNight', name: 'Off Hours', short: 'OFF HOURS', theme: 'bar', arena: 'bar', w: 18, h: 12, room: true, alone: true, scatter: 0, walker: 'cmd:phattra', spawn: { x: 3.5, z: 2.6, face: 0 },
  ...GRID, spots: [GALLERY_SPOT], encounters: [], caches: [], exits: [], signs: [], labels: [], trader: null,
  npcs: [
    { id: 'b-keep', x: 8, z: 2, r: 2.9, art: 'outBarkeep', scale: 0.92, face: 0, lines: ['The gallery is at the back. You can\'t miss it.', 'Well. Most people miss.'] },
    { id: 'b-lou', x: 12, z: 6, art: LOU, scale: 0.92, lines: ['A year I\'ve been trying. A year.'] }
  ]
};
export const HIGH_SCORE_MISSION = {
  id: 'highScore', zone: 'barNight', name: 'The High Score', base: 'phattra', party: [], chapter: true, quiet: true, art: ['outBarkeep', 'outLou', 'outPatronA', 'outPatronB'],
  coda: 'Phattra turns round.',
  steps: [
    { k: 'scene', id: 'hs-arrive' },
    { k: 'talk', npc: 'b-keep', scene: 'hs-keep', goal: 'Order something at the bar' },
    { k: 'gallery', id: 'hs-score', spot: 'gallery', beat: BEAT, goal: 'Beat the high score: ' + BEAT },
    { k: 'scene', id: 'hs-win' }
  ]
};
export const BAR_SPEAKERS = {
  hsPhattra: { name: 'Phattra', color: '#7fe8b0', img: 'assets/avatars/phattra.webp' },
  hsKeep: { name: 'The Barkeep', color: '#ffc878', img: 'assets/sprites/stonemason.png' },
  hsLou: { name: 'Big Lou', color: '#e08a9a', img: 'assets/sprites/ldnDocker.png' },
  hsVoice: { name: 'Somebody in the corner', color: '#9ad8ff' }
};
export const BAR_SCENES = {
  'hs-arrive': [
    { who: 'narrator', text: 'Off Hours. It opens when everybody else is off.', focus: { x: 8.5, z: 4.5 } },
    { who: 'hsPhattra', text: 'One drink. Then I\'m gone.', focus: null }
  ],
  'hs-keep': [
    { who: 'hsPhattra', text: 'Whatever is quickest.' },
    { who: 'hsKeep', text: 'Quickest is water. You sat down like somebody with a whole night.' },
    { who: 'hsPhattra', text: 'What\'s that on the wall?', focus: { x: 14.5, z: 3 } },
    { who: 'hsKeep', text: 'The gallery. Ducks, rings, then the hard one. That top score has been up there a year.', focus: { x: 14.5, z: 3 } },
    { who: 'hsLou', text: 'It\'s not a score. It\'s an insult.', focus: { x: 12.5, z: 6 } },
    { who: 'hsKeep', text: 'Beat it and you drink free. Try as often as you like, nobody ever leaves after one.', focus: null },
    { who: 'hsPhattra', text: 'Give me the gun.' }
  ],
  'hs-win': [
    { who: 'hsLou', text: 'No. No! A YEAR!', focus: { x: 12.5, z: 6 } },
    { who: 'narrator', text: 'The barkeep takes a cloth and wipes the top line off the board. It takes a while. It has been there so long it left a mark.', focus: { x: 14.5, z: 3 } },
    { who: 'hsPhattra', text: 'Who was it?', focus: null },
    { who: 'narrator', text: 'In the corner booth, somebody puts down a glass.', focus: { x: 2.5, z: 7 } },
    { who: 'hsVoice', text: 'That was my score.', focus: { x: 2.5, z: 7 } }
  ]
};
