// The opening of Therma's prologue (v2.191, Justin 2026-12-27): "8 YEARS PRIOR", two pictures of her office with her thoughts over
// them, she calls the next patient in, and his movie takes over: the session, the blast, what she does about it.
// The pictures, the movie, "8 years prior", "I still have faith" and the way it ends are Justin's; the other lines are Claude's
// placeholders. To change a line, edit it here, nothing else is needed. After the movie comes the first rescue (thermaRescue.js).
// `film` = the pictures at the start play over black, not over a place. Once the prologue has its real ending, delete `part` (it
// says TO BE CONTINUED instead of PROLOGUE COMPLETE).
import { rainFile, LOOP } from './rain.js';
import { RESCUE_STEPS, RESCUE_ART } from './thermaRescue.js';

export const THERMA_OPENING = [
  { title: '8 YEARS PRIOR', lines: [], hold: 2400, after: 300, music: 'darkTalk', score: { src: rainFile('heavy'), loop: LOOP, vol: 0.28, to: 'rain' } },
  { src: 'assets/cutscenes/therma_window.webp', fade: true, hold: 1800, pan: [34, 64, 9000], lines: [
    ['thermaYoung', 'Everybody in this city is carrying something. Sooner or later, they carry it in here.'],
    ['thermaYoung', 'Too loud, they say. Too angry. Too far gone to fix.'],
    ['thermaYoung', 'Heh. I still have faith in this city.']
  ] },
  { src: 'assets/cutscenes/therma_coffee.webp', fade: true, hold: 1400, pan: [32, 54, 11000], lines: [
    ['thermaYoung', 'It never needed fixing. It needs somebody who sits down and listens.'],
    ['thermaYoung', 'One more sip. One more hour. One more person who goes home a little lighter.'],
    ['thermaYoung', 'Next patient, please. I\'m ready to have you come in.']
  ] }
];
export const THERMA_SPEAKERS = { thermaYoung: { name: 'Therma', color: '#6fe0d0', img: 'assets/avatars/therma.webp' } };

// Never seen while the opening is only a film; the story needs a place to stand in.
export const THERMA_OFFICE = {
  id: 'thermaOffice', name: 'Therma\'s Office', short: 'THE OFFICE', theme: 'seraHome', w: 8, h: 8, alone: true, spawn: { x: 4, z: 5, face: Math.PI },
  rects: [[0, 0, 7, 0, '#'], [0, 0, 0, 7, '#'], [0, 7, 7, 7, 'W'], [7, 0, 7, 7, 'W']], cells: [],
  encounters: [], caches: [], trader: null, exits: [], signs: [], labels: [], npcs: [], spots: [], scenes: {}
};

export const THERMA_MISSION = {
  id: 'therma', zone: 'thermaOffice', name: 'Therma', base: 'therma', party: [], art: RESCUE_ART, film: true,
  part: 'Therma has two people who came running. The rest of her prologue is still being made.',
  steps: [
    { k: 'stills', id: 'therma-open', shots: THERMA_OPENING },
    { k: 'video', id: 'therma-video', src: 'assets/cutscenes/therma_prologue.mp4', poster: 'assets/cutscenes/therma_prologue.jpg', dark: true, band: true },
    ...RESCUE_STEPS
  ]
};
