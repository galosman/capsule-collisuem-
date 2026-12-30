// "The Whole Town Is Out" (Justin 2026-12-30): after the smuggler in the ironworks is dealt with, the story goes back OUTSIDE. The town
// has heard about the raid and stands in the yard to celebrate them, thinking the problem is gone. Then the mother with her
// child cuts into the party (MOTHER_STEP): "that's not the problem here down south". After that comes The Night Walk.
// Data only: the place, the people, every word. The idea and the order are Justin's, all lines in here are Claude's placeholders.
//
// It is a chapter of its own (testers) because the smuggler himself isn't made yet. When he is: put ...CHEER_STEPS behind his fight
// in southFactory.js (JOB_MISSION, plus CHEER_ART), and take the chapter `southCheer` out of campaign.js and campaignSave.js.
// Nobody in here may say who the smuggler is or what became of him, and nobody may name what the mother is afraid of (tested).
import { YARD_ZONE } from './southFactory.js';
import { MOTHER_STEP } from './motherScene.js';

const FACE = 'assets/sprites/', PI = Math.PI;
// Everybody on these cells faces the works and cheers (crowd.js).
const TOWN = []; for (let z = 7; z <= 10; z++) for (let x = 7; x <= 19; x++) if (!((x === 11 || x === 13) && z === 9) && !(z === 7 && x > 11 && x < 15)) TOWN.push([x, z]);
export const CHEER_ZONE = {
  ...YARD_ZONE, id: 'southCheer', theme: 'facDawn', spawn: { x: 13.5, z: 4.6, face: 0 }, encounters: [],
  crowd: { sheet: 'assets/ink/crowd-south.webp', across: 8, down: 2, walk: 5, stand: 5, off: 'PD=', rally: TOWN, to: [13.5, 4.6], mission: true },
  npcs: [
    { id: 'c-constable', art: 'ldnConstable', scale: 0.92, x: 9, z: 5, face: PI / 2, lines: ['I was about to go in there myself. I had my hat on and everything.'] },
    { id: 'c-washer', art: 'ldnWasher', scale: 0.92, x: 12, z: 7, face: PI, lines: ['Nobody slept. First time it was for something good.'] },
    { id: 'c-sweep', art: 'ldnSweep', scale: 0.92, x: 18, z: 5, face: -PI / 2, lines: ['Forty chimneys! I can do all forty now!'] },
    { id: 'c-coalman', art: 'ldnCoalman', scale: 0.92, x: 14, z: 7, face: PI, lines: ['Told you I never saw you. I’m seeing you now.'] },
    { id: 'c-boss', art: 'ldnBoss', scale: 0.92, x: 21, z: 7, face: PI, lines: ['Everybody gets the morning off. Half the morning. An hour.'] }
  ]
};

export const CHEER_SPEAKERS = {
  chTown: { name: 'The whole town', color: '#ffe08a' }, chSweep: { name: 'Chimney Sweep', color: '#e0c890', img: FACE + 'ldnSweep.png' }
};
const line = (who) => (text, more) => ({ who, text, ...more });
const S = line('roadSera'), L = line('roadLucien'), N = line('narrator'), K = line('roadKwame'), CM = line('jobCoalman'), C = line('huntConstable'), W = line('huntWasher'), SW = line('chSweep'), ALL = line('chTown');
const TOWNSFOLK = { x: 13, z: 8.5 }, BACK = { x: 7, z: 14 };
export const CHEER_SCENES = {
  'sc-out': [
    N('First light. The furnaces are going out, one after another, and the three of them walk out through the front door.', { focus: { x: 13.5, z: 4 } }),
    K('Stop. There’s somebody out here.', { focus: null }),
    L('How many somebodies?'),
    K('…All of them.', { focus: TOWNSFOLK, zoom: 1.1 }),
    L('Architecture!', { focus: null }),
    ALL('THERE THEY ARE!', { shout: 1, quake: 0.25, focus: TOWNSFOLK, zoom: 1.1 }),
    S('How do they even know? We were quiet.', { focus: null }),
    K('I was quiet.'),
    CM('You rang the bell, you blew the whistle and you switched off the machines. My mother heard you. She’s deaf.', { focus: { x: 14, z: 6.6 } }),
    S('Oh no. They’re clapping. What do I do with my hands?', { focus: null }),
    L('Wave! Just wave! Not both!')
  ],
  'sc-constable': [
    C('Outstanding work. I’ll put it in the book. “Problem in the South: solved.” With a line under it.'),
    S('You could wait a day with the line.'),
    C('Miss, I’ve waited years to draw that line.')
  ],
  'sc-washer': [
    W('No carts last night. I lay there and I counted, and there was nothing to count.'),
    W('Tonight I’m leaving the window open. First time since my girl was born.'),
    L('That’s the nicest thing anybody’s ever told me about a window.')
  ],
  'sc-sweep': [
    SW('Is it true you went over the ROOFS? In the DARK?'),
    K('We did.'),
    SW('Did you look down?'),
    K('Lucien didn’t.'),
    SW('You’re not supposed to! That’s the whole trick!')
  ],
  'sc-cheer': [
    CM('Quiet! QUIET! I’ve got something to say, and I’ve never said anything before, so let me get through it.', { focus: { x: 14, z: 6.6 }, zoom: 1.35 }),
    CM('We all knew about this place. Every one of us walked past it and looked at our shoes. These three didn’t.'),
    CM('It’s over. Whatever was wrong with this town, it’s OVER!', { shout: 1, quake: 0.25 }),
    ALL('IT’S OVER!', { chant: 'IT’S OVER!', focus: TOWNSFOLK, zoom: 1.1 }),
    L('Sera, they’re happy. Look at them. We did that.', { focus: null }),
    S('Yeah. We did.'),
    N('Hats in the air. Strangers holding on to each other. Everybody in the yard is cheering.', { focus: TOWNSFOLK, zoom: 1.1 }),
    N('Almost everybody.', { focus: BACK, zoom: 1.5 })
  ]
};

export const CHEER_ART = ['ldnCoalman', 'ldnWasher', 'ldnConstable', 'ldnBoss', 'ldnSweep'];
export const CHEER_STEPS = [
  { k: 'scene', id: 'sc-out', zone: 'southCheer', stand: [13.5, 4.6, 0] },
  { k: 'gather', zone: 'southCheer', npcs: { 'c-constable': 'sc-constable', 'c-washer': 'sc-washer', 'c-sweep': 'sc-sweep' }, goal: 'Let them thank you' },
  { k: 'scene', id: 'sc-cheer', zone: 'southCheer' },
  MOTHER_STEP
];
export const CHEER_MISSION = {
  id: 'southCheer', zone: 'southCheer', name: 'The Whole Town Is Out', base: 'seraphina', party: ['huntGuard', 'roadLucien'], chapter: true,
  art: ['roadSera', 'roadLucien', 'huntGuard', 'roadKwame', 'kwame', ...CHEER_ART], coda: 'The party goes on without them.', steps: CHEER_STEPS
};
