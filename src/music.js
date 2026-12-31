// Capsule Coliseum — generated background music (Web Audio). A theme with a `track` plays a recorded song instead
// (musicTrack.js); its generated notes are the stand-in when the file can't be loaded.
// "Mix by stage": every arena has its own theme. A small step sequencer schedules notes a little ahead of time.

import { startTrack, load } from './musicTrack.js';

const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
const MODES = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10], harmonic: [0, 2, 3, 5, 7, 8, 11]
};

// Patterns are 16 steps per bar. Drums: k kick, s snare, h hat, t tom, w woodblock, n noise swell.
// bass: digit = chord tone (0 root, 1 third, 2 fifth, 3 octave), '.' rest. arp: same digits, one octave up per '+'.
export const THEMES = {
  menu: {
    name: 'Coliseum Hall', bpm: 78, root: 57, mode: 'minor', prog: [0, 5, 3, 4],
    pad: { type: 'triangle', vol: 0.05, cutoff: 1400 },
    bass: { p: '0.......2.......', vol: 0.10, type: 'sine' },
    arp: { p: '0.2.3.2.1.2.3.2.', vol: 0.035, type: 'triangle', oct: 1, echo: true },
    drums: { k: 'x...............', h: '', s: '', vol: 0.5 },
    lead: { vol: 0, density: 0 }
  },
  arena: {
    track: { src: 'assets/music/twelve-iron-ticks.mp3', loop: 176.842, gain: 0.5 },   // v2.235 Justin's "Twelve Iron Ticks", 112 bars: every fight outside Story mode. No restart: short fights in a row go on in the song
    name: 'Epic Arena', bpm: 116, root: 50, mode: 'minor', prog: [0, 5, 2, 6],
    pad: { type: 'sawtooth', vol: 0.03, cutoff: 1100 },
    bass: { p: '0.0.0.0.0.0.2.3.', vol: 0.11, type: 'sawtooth', cutoff: 500 },
    arp: { p: '0203020302030203', vol: 0.025, type: 'square', oct: 1 },
    drums: { k: 'x.......x.x.....', s: '....x.......x...', h: '..x...x...x...x.', t: '..............tt', vol: 0.8 },
    lead: { vol: 0.045, type: 'sawtooth', density: 0.45, oct: 2, cutoff: 2200 }
  },
  stage1: { // The Gatekeeper — marching, balanced
    name: 'Gatekeeper March', bpm: 108, root: 52, mode: 'minor', prog: [0, 3, 5, 4],
    pad: { type: 'triangle', vol: 0.045, cutoff: 1600 },
    bass: { p: '0...0...2...0...', vol: 0.12, type: 'triangle' },
    arp: { p: '0.1.2.1.0.1.2.3.', vol: 0.03, type: 'square', oct: 1 },
    drums: { k: 'x.......x.......', s: '....x.x.....x.xx', h: 'x.x.x.x.x.x.x.x.', vol: 0.7 },
    lead: { vol: 0.045, type: 'square', density: 0.35, oct: 2, cutoff: 2000 }
  },
  stage2: { // Tidecaller — flowing, watery
    name: 'Tidecaller', bpm: 88, root: 54, mode: 'dorian', prog: [0, 3, 0, 6],
    pad: { type: 'sine', vol: 0.06, cutoff: 1200 },
    bass: { p: '0.....2.....1...', vol: 0.11, type: 'sine' },
    arp: { p: '0123+0+1+2+3+2+1+03210.', vol: 0.03, type: 'triangle', oct: 1, echo: true },
    drums: { k: 'x.........x.....', n: 'n...............', h: '......h.......h.', vol: 0.5 },
    lead: { vol: 0.035, type: 'sine', density: 0.25, oct: 2 }
  },
  stage3: { // Ashborn — fast, fiery
    name: 'Ashborn', bpm: 140, root: 48, mode: 'phrygian', prog: [0, 1, 0, 6],
    pad: { type: 'sawtooth', vol: 0.025, cutoff: 900 },
    bass: { p: '0000000000000303', vol: 0.10, type: 'sawtooth', cutoff: 650 },
    arp: { p: '0.2.0.3.0.2.1.2.', vol: 0.025, type: 'square', oct: 1 },
    drums: { k: 'x...x...x...x...', s: '....x.......x..x', h: 'xxxxxxxxxxxxxxxx', vol: 0.8 },
    lead: { vol: 0.045, type: 'sawtooth', density: 0.55, oct: 2, cutoff: 2600 }
  },
  stage4: { // Ironwood — folky, wooden
    name: 'Ironwood', bpm: 100, root: 55, mode: 'mixolydian', prog: [0, 6, 3, 0],
    pad: { type: 'triangle', vol: 0.04, cutoff: 1300 },
    bass: { p: '0...2...0...2.1.', vol: 0.12, type: 'triangle' },
    arp: { p: '0.12.0.12.0.12.3', vol: 0.04, type: 'triangle', oct: 1, pluck: true },
    drums: { k: 'x.....x...x.....', w: '..w..w....w..w.w', h: '', vol: 0.65 },
    lead: { vol: 0.04, type: 'triangle', density: 0.4, oct: 2 }
  },
  explore: { // Ashford streets — slow, cold, a music box in the snow
    name: 'Ashford Streets', bpm: 72, root: 50, mode: 'dorian', prog: [0, 3, 5, 4],
    pad: { type: 'triangle', vol: 0.05, cutoff: 1100 },
    bass: { p: '0.......2...1...', vol: 0.09, type: 'sine' },
    arp: { p: '0.2.3.+0.3.2.1.2.', vol: 0.03, type: 'triangle', oct: 1, echo: true, pluck: true },
    drums: { k: 'x.......x.......', h: '......h.......h.', vol: 0.35 },
    lead: { vol: 0.025, type: 'sine', density: 0.2, oct: 2 }
  },
  exploreKhemet: { // Khemet border necropolis — hot, slow, a plucked oud over a hand drum
    name: 'Border Necropolis', bpm: 84, root: 50, mode: 'harmonic', prog: [0, 1, 0, 6],
    pad: { type: 'triangle', vol: 0.045, cutoff: 1000 },
    bass: { p: '0.....0...2.....', vol: 0.10, type: 'sine' },
    arp: { p: '0.1.2...3.2.1.0.', vol: 0.035, type: 'triangle', oct: 1, pluck: true, echo: true },
    drums: { k: 'x.....x...x.....', w: '...w.......w..w.', h: '', vol: 0.45 },
    lead: { vol: 0.03, type: 'triangle', density: 0.25, oct: 2 }
  },
  exploreAethel: { // Aethel Harbor — a slow accordion waltz-feel over bell buoys and low tide
    name: 'Low Tide at Aethel', bpm: 78, root: 52, mode: 'dorian', prog: [0, 3, 0, 4],
    pad: { type: 'sawtooth', vol: 0.02, cutoff: 900 },
    bass: { p: '0.....2.....1...', vol: 0.10, type: 'sine' },
    arp: { p: '0..2..3..2..1..2', vol: 0.032, type: 'triangle', oct: 1, pluck: true, echo: true },
    drums: { k: 'x...........x...', n: 'n...............', h: '', vol: 0.35 },
    lead: { vol: 0.028, type: 'triangle', density: 0.3, oct: 1 }
  },
  exploreSouth: { // The South — a tired, low waltz of mill hammers and a far church organ in the smoke
    name: 'Smoke Over the South', bpm: 70, root: 48, mode: 'harmonic', prog: [0, 5, 3, 4],
    pad: { type: 'sawtooth', vol: 0.02, cutoff: 650 },
    bass: { p: '0.......0...2...', vol: 0.11, type: 'triangle' },
    arp: { p: '0...2...3...2.1.', vol: 0.03, type: 'triangle', oct: 1, pluck: true, echo: true },
    drums: { k: 'x.......x.......', w: '....w.......w...', n: 'n.......n.......', h: '', vol: 0.4 },
    lead: { vol: 0.02, type: 'sine', density: 0.18, oct: 1 }
  },
  darkTalk: { // people making deals in the dark: the VP's phone call and the scenes in sceneMusic.js
    track: { src: 'assets/music/midnight-quota.mp3', loop: 57.6, gain: 0.38, restart: true },   // v2.162 Justin's song, 18 bars at 75 bpm; quieter than the walking song, people talk over it
    name: 'Midnight Quota', bpm: 75, root: 45, mode: 'harmonic', prog: [0, 1, 0, 5],
    pad: { type: 'triangle', vol: 0.05, cutoff: 700 },
    bass: { p: '0...0.......0...', vol: 0.12, type: 'sine' },
    arp: { p: '0.......3.......', vol: 0.025, type: 'sine', oct: 1, echo: true },
    drums: { k: 'x...x...........', h: '', vol: 0.45 },
    lead: { vol: 0.018, type: 'sine', density: 0.15, oct: 1 }
  },
  tollFight: { // Toll Day in the Square: the fight with the toll men and the run that ends it (squareStory.js)
    track: { src: 'assets/music/one-coin-left.mp3', loop: 140.8, gain: 0.42, restart: true },   // v2.201 Justin's song "One Coin Left"; starts over after the second chorus, before its slow ending
    name: 'One Coin Left', bpm: 112, root: 45, mode: 'harmonic', prog: [0, 5, 3, 4],
    pad: { type: 'sawtooth', vol: 0.02, cutoff: 900 },
    bass: { p: '0.0.0.0.0.0.2.0.', vol: 0.11, type: 'triangle' },
    arp: { p: '0.1.2.3.2.1.2.1.', vol: 0.03, type: 'triangle', oct: 1, pluck: true, echo: true },
    drums: { k: 'x...x...x...x...', n: '....n.......n...', h: '..h...h...h...h.', vol: 0.4 },
    lead: { vol: 0.02, type: 'sine', density: 0.2, oct: 1 }
  },
  exploreCrimson: { // after the bell doesn't ring, and the Cellar — low, close, a pulse under the floor
    name: 'Blank Page', bpm: 66, root: 45, mode: 'harmonic', prog: [0, 1, 0, 5],
    pad: { type: 'triangle', vol: 0.05, cutoff: 700 },
    bass: { p: '0...0.......0...', vol: 0.12, type: 'sine' },
    arp: { p: '0.......3.......', vol: 0.025, type: 'sine', oct: 1, echo: true },
    drums: { k: 'x...x...........', h: '', vol: 0.45 },
    lead: { vol: 0.018, type: 'sine', density: 0.15, oct: 1 }
  },
  exploreSquare: { // The Square, Ashford's art quarter — a plucked guitar over a warm pad, late afternoon, nobody in a hurry
    track: { src: 'assets/music/ashford-market.mp3', loop: 176.8, gain: 0.55 },   // v2.153 Justin's song, for Ashford's market only
    name: 'The Square', bpm: 84, root: 60, mode: 'major', prog: [0, 4, 5, 3, 0, 2, 3, 4],
    pad: { type: 'triangle', vol: 0.036, cutoff: 1300 }, bass: { p: '0.......2...1...', vol: 0.1, type: 'sine' }, arp: { p: '0.1.2.3.2.1.2.1.', vol: 0.036, type: 'triangle', oct: 0, pluck: true, echo: true },
    drums: { k: 'x...............', n: '', h: '....h.......h...', vol: 0.16 }, lead: { vol: 0.03, type: 'triangle', density: 0.4, oct: 1 }
  },
  exploreRoad: { // the toll bridge — an open road, a plucked tune at walking pace, river wind
    name: 'Sixty Gold', bpm: 92, root: 50, mode: 'mixolydian', prog: [0, 6, 3, 0, 0, 4, 3, 0],
    pad: { type: 'triangle', vol: 0.036, cutoff: 1000 }, bass: { p: '0.......2.......', vol: 0.1, type: 'triangle' }, arp: { p: '0.2.3...2.1.2...', vol: 0.032, type: 'triangle', oct: 0, pluck: true, echo: true },
    drums: { k: 'x.......x...x...', h: '....h.......h.h.', vol: 0.26 }, lead: { vol: 0.026, type: 'triangle', density: 0.32, oct: 1 }
  },
  exploreCamp: { // the night camp — a few soft notes, a lot of air, somebody half asleep by the fire
    name: 'Take Some, Leave Some', bpm: 60, root: 55, mode: 'major', prog: [0, 3, 5, 4],
    pad: { type: 'triangle', vol: 0.04, cutoff: 800 }, bass: { p: '0...............', vol: 0.08, type: 'sine' }, arp: { p: '0...2...3...2...', vol: 0.028, type: 'sine', oct: 1, pluck: true, echo: true },
    drums: { k: '................', h: '', vol: 0.1 }, lead: { vol: 0.02, type: 'sine', density: 0.2, oct: 1 }
  },
  exploreParty: { // the old tram stop — pots, wrenches and one good night (stops dead at the first footstep)
    name: 'All Accounted For', bpm: 118, root: 55, mode: 'mixolydian', prog: [0, 3, 4, 0],
    pad: { type: 'triangle', vol: 0.035, cutoff: 1500 },
    bass: { p: '0...2...0...2...', vol: 0.11, type: 'triangle' },
    arp: { p: '0.2.3.2.+0.3.2.3.', vol: 0.032, type: 'triangle', oct: 1, pluck: true },
    drums: { k: 'x...x...x...x...', s: '....x.......x..x', h: '..h...h...h...h.', vol: 0.5 },
    lead: { vol: 0.03, type: 'triangle', density: 0.45, oct: 2 }
  },
  exploreMarket: { // the Quota Black Market — a slow, smoky street-organ tune over chains and a ticking watch
    name: 'Second-Hand Hours', bpm: 84, root: 50, mode: 'harmonic', prog: [0, 3, 4, 0],
    pad: { type: 'triangle', vol: 0.045, cutoff: 900 },
    bass: { p: '0.....2.0...1...', vol: 0.11, type: 'triangle' },
    arp: { p: '0...2.3.0...3.2.', vol: 0.026, type: 'square', oct: 1, pluck: true, echo: true },
    drums: { k: 'x.......x.......', n: '....n.......n...', h: 'h...h...h...h...', vol: 0.36 },
    lead: { vol: 0.026, type: 'triangle', density: 0.3, oct: 1 }
  },
  exploreOutskirts: { // outside Therma City's south gate — slower than inside (the rain itself is a recording, rain.js)
    name: 'Number 412', bpm: 80, root: 48, mode: 'dorian', prog: [0, 3, 5, 0],
    pad: { type: 'sine', vol: 0.055, cutoff: 850 },
    bass: { p: '0.......2...0...', vol: 0.1, type: 'triangle' },
    arp: { p: '0...3...2...+0..', vol: 0.028, type: 'triangle', oct: 1, pluck: true, echo: true },
    drums: { k: 'x.......x.x.....', h: '....h.......h.h.', vol: 0.34 },
    lead: { vol: 0.028, type: 'triangle', density: 0.26, oct: 1 }
  },
  exploreBar: { // Off Hours — a small, tired band after midnight: brushes, upright bass, one soft lead
    name: 'Off Hours', bpm: 72, root: 46, mode: 'dorian', prog: [0, 3, 1, 4],
    pad: { type: 'sine', vol: 0.06, cutoff: 1000 },
    bass: { p: '0...2...3...2...', vol: 0.12, type: 'triangle' },
    arp: { p: '..2...3...1.+0..', vol: 0.024, type: 'triangle', oct: 1, echo: true },
    drums: { k: 'x...............', n: '....n.......n...', h: 'h.h.h.hhh.h.h.hh', vol: 0.26 },
    lead: { vol: 0.034, type: 'triangle', density: 0.34, oct: 1 }
  },
  exploreTherma: { // Therma City — rainy noir streets, a soft electric piano over brushed hats (the rain is a recording, rain.js)
    name: 'Northeast Rain', bpm: 92, root: 53, mode: 'dorian', prog: [0, 5, 3, 4],
    pad: { type: 'sine', vol: 0.055, cutoff: 1300 },
    bass: { p: '0...0.2.....1.0.', vol: 0.10, type: 'triangle' },
    arp: { p: '0..2..3.+0..3.2..', vol: 0.03, type: 'triangle', oct: 1, echo: true },
    drums: { k: 'x.......x.x.....', h: '..h...h...h...hh', vol: 0.45 },
    lead: { vol: 0.03, type: 'sine', density: 0.3, oct: 2 }
  },
  // Therma vs. Valen (valenFight.js), v2.219 Justin's two songs: Vigil for the field and the ice (it goes on where it was), Iron Piston for fire mode.
  warField: { // slow war drums, a horn far away
    track: { src: 'assets/music/blackened-pier.mp3', loop: 168.8, gain: 0.42 },   // "Vigil at the Blackened Pier"
    name: 'Crimsonburg', bpm: 96, root: 40, mode: 'harmonic', prog: [0, 5, 3, 4],
    pad: { type: 'sawtooth', vol: 0.03, cutoff: 600 },
    bass: { p: '0.....0.0...2...', vol: 0.12, type: 'triangle' },
    arp: { p: '0.......2.......', vol: 0.02, type: 'square', oct: 1, echo: true },
    drums: { k: 'x.....x.x.......', t: '..........t...tt', s: '........x.......', vol: 0.8 },
    lead: { vol: 0.035, type: 'sawtooth', density: 0.25, oct: 2, cutoff: 1400 }
  },
  warFlame: { // everything at once
    track: { src: 'assets/music/iron-piston.mp3', loop: 152.84, gain: 0.42, restart: true },   // "The Iron Piston's Waltz", starts over before its slow ending
    name: 'Crash Out', bpm: 152, root: 40, mode: 'phrygian', prog: [0, 1, 0, 6],
    pad: { type: 'sawtooth', vol: 0.034, cutoff: 1100 },
    bass: { p: '0000003000000203', vol: 0.12, type: 'sawtooth', cutoff: 700 },
    arp: { p: '0123213201232132', vol: 0.026, type: 'square', oct: 1 },
    drums: { k: 'x.x.x...x.x.x...', s: '....x.......x.xx', h: 'xxxxxxxxxxxxxxxx', t: '..............tt', vol: 0.9 },
    lead: { vol: 0.048, type: 'sawtooth', density: 0.6, oct: 2, cutoff: 2800 }
  },
  // Justin's two songs of 2026-12-30. coldTalk: serious, dark talk and the colder missions (sceneMusic.js + `music` on a mission's steps); it goes on
  // where it was, so a scene, the fight after it and the talk in the middle are one piece. beastFight: Puffy and Ruffy transform.
  coldTalk: {
    track: { src: 'assets/music/cat-dog-talk.mp3', loop: 28.8, gain: 0.7 },   // 16 bars; recorded much quieter than the other songs, hence the gain
    name: 'Cat Dog Talk', bpm: 100, root: 45, mode: 'harmonic', prog: [0, 0, 5, 4],
    pad: { type: 'triangle', vol: 0.045, cutoff: 700 },
    bass: { p: '0.......0.......', vol: 0.1, type: 'sine' },
    arp: { p: '0...2...3...2...', vol: 0.02, type: 'triangle', oct: 1, echo: true }
  },
  // v2.235 three more of Justin's songs (2026-12-30): Rafi and the bandits (the same song as `arena`, from the top), Seaperiar, London Beak.
  banditFight: {
    track: { src: 'assets/music/twelve-iron-ticks.mp3', loop: 176.842, gain: 0.5, restart: true },
    name: 'Twelve Iron Ticks', bpm: 152, root: 45, mode: 'dorian', prog: [0, 3, 0, 4],
    pad: { type: 'sawtooth', vol: 0.032, cutoff: 900 },
    bass: { p: '0.0.0.3.0.0.2.0.', vol: 0.12, type: 'sawtooth', cutoff: 600 },
    drums: { k: 'x...x...x...x...', s: '....x.......x...', h: '..h...h...h...h.', vol: 0.85 }
  },
  serpentFight: {
    track: { src: 'assets/music/iron-tally.mp3', loop: 166.44, gain: 0.42, restart: true },   // "The Iron Tally", 52 bars
    name: 'The Iron Tally', bpm: 75, root: 40, mode: 'harmonic', prog: [0, 5, 3, 4],
    pad: { type: 'sawtooth', vol: 0.032, cutoff: 900 },
    bass: { p: '0.0.0.3.0.0.2.0.', vol: 0.12, type: 'sawtooth', cutoff: 600 },
    drums: { k: 'x...x...x...x...', s: '....x.......x...', h: '..h...h...h...h.', vol: 0.85 }
  },
  beakFight: {
    track: { src: 'assets/music/last-toll.mp3', loop: 155.294, gain: 0.41, restart: true },   // "The Last Toll of Midnight", 88 bars; starts over before its slow, quiet ending
    name: 'The Last Toll of Midnight', bpm: 136, root: 45, mode: 'harmonic', prog: [0, 5, 1, 4],
    pad: { type: 'sawtooth', vol: 0.032, cutoff: 900 },
    bass: { p: '0.0.0.3.0.0.2.0.', vol: 0.12, type: 'sawtooth', cutoff: 600 },
    drums: { k: 'x...x...x...x...', s: '....x.......x...', h: '..h...h...h...h.', vol: 0.85 }
  },
  beastFight: {
    track: { src: 'assets/music/boss-1.mp3', loop: 166.4, gain: 0.42, restart: true },   // "Boss 1", 104 bars; its last blow lands on the first bar of the next round
    name: 'Boss 1', bpm: 150, root: 40, mode: 'phrygian', prog: [0, 5, 1, 0],
    pad: { type: 'sawtooth', vol: 0.032, cutoff: 900 },
    bass: { p: '0.0.0.3.0.0.2.0.', vol: 0.12, type: 'sawtooth', cutoff: 600 },
    drums: { k: 'x...x...x...x...', s: '....x.......x...', h: '..h...h...h...h.', vol: 0.85 }
  },
  stage5: { // Coliseum Champion — dark boss
    name: 'Champion', bpm: 128, root: 47, mode: 'harmonic', prog: [0, 5, 6, 4],
    pad: { type: 'sawtooth', vol: 0.035, cutoff: 700 },
    bass: { p: '0.00.00.0.00.0.3', vol: 0.12, type: 'sawtooth', cutoff: 450 },
    arp: { p: '0123012301230123', vol: 0.022, type: 'square', oct: 1 },
    drums: { k: 'x..x..x...x..x..', s: '....x.......x...', h: '..h...h...h...h.', t: '............tttt', vol: 0.85 },
    lead: { vol: 0.045, type: 'sawtooth', density: 0.5, oct: 2, cutoff: 1800 }
  }
};

let ctx = null, bus = null, comp = null, noiseBuf = null, echo = null;
let enabled = true, volume = 0.6;
let cur = null;          // { id, theme, gain, step, next }
let pendingId = null, pendingTimer = null, timer = null;

export function setMusicEnabled(on) { enabled = !!on; apply(); }
export function setMusicVolume(v) { volume = Math.max(0, Math.min(1, +v || 0)); apply(); }
// How well you can hear it from here (0-1): the party at the end of a lane.
let nearBy = 1;
export function setMusicNear(k) { k = Math.max(0, Math.min(1, k)); if (k !== nearBy) { nearBy = k; apply(); } }
export function musicNear() { return nearBy; }
export function musicEnabled() { return enabled; }
export function musicVolume() { return volume; }
export function currentTheme() { return cur ? cur.id : pendingId; }
// The recorded song playing right now: { src, at (second), playing }, else null.
export function trackInfo() { return cur && cur.tape ? { src: cur.theme.track.src, at: cur.tape.where(), playing: cur.tape.playing() } : null; }

// Call once with the shared AudioContext (after a user gesture).
export function attachMusic(audioCtx, out = audioCtx && audioCtx.destination) {
  if (!audioCtx || ctx) return;
  ctx = audioCtx;
  comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
  bus = ctx.createGain(); bus.gain.value = 0;
  bus.connect(comp).connect(out);
  const n = ctx.sampleRate; noiseBuf = ctx.createBuffer(1, n, n);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  // simple feedback echo for arps
  const dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain();
  dl.delayTime.value = 0.36; fb.gain.value = 0.35; wet.gain.value = 0.5;
  dl.connect(fb).connect(dl); dl.connect(wet).connect(bus); echo = dl;
  apply();
  if (pendingId && !pendingTimer) { const id = pendingId; pendingId = null; playTheme(id); }
}

function apply() {
  if (!ctx) return;
  const t = ctx.currentTime, g = enabled ? volume * volume * 0.9 * nearBy : 0;
  bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(g, t, 0.15);
  if (enabled && cur && !timer) startTimer();
  if (!enabled && timer) { clearInterval(timer); timer = null; }
}

// Switch to a theme (crossfade). delay = seconds of silence before it starts.
// A song that comes in the middle of a fight: have its file ready, so there is no hole while it loads. Not if nobody hears it.
export function readyTheme(id) { const tr = THEMES[id] && THEMES[id].track; if (tr && enabled) load(tr.src).catch(() => {}); }
export function playTheme(id, delay = 0) {
  if (!THEMES[id]) id = null;
  if ((cur && cur.id === id && !pendingTimer) || (pendingId === id && (pendingTimer || !ctx))) return;
  if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = null; }
  pendingId = id;
  if (!ctx) return;              // will start in attachMusic
  fadeOut();
  if (!id) { pendingId = null; return; }
  const go = () => { pendingTimer = null; pendingId = null; startTheme(id); };
  if (delay > 0) pendingTimer = setTimeout(go, delay * 1000); else go();
}

function fadeOut() {
  if (!cur) return;
  const g = cur.gain, t = ctx.currentTime;
  g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + 1.2);
  if (cur.tape) cur.tape.stop(1.3);
  setTimeout(() => { try { g.disconnect(); } catch (e) { /* gone */ } }, 1600);
  cur = null;
}

function startTheme(id) {
  const g = ctx.createGain(), t = ctx.currentTime;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 1.5); g.connect(bus);
  cur = { id, theme: THEMES[id], gain: g, step: 0, next: t + 0.1 };
  const c = cur, tr = c.theme.track;
  if (tr) {
    const level = ctx.createGain(); level.gain.value = tr.gain; level.connect(g);
    c.tape = startTrack(ctx, level, tr, () => { c.tape = null; c.next = ctx.currentTime + 0.1; });   // no file: the generated theme takes over
  }
  if (enabled) startTimer();
}

function startTimer() { if (timer) clearInterval(timer); timer = setInterval(tick, 30); tick(); }

function tick() {
  if (!cur || !ctx) return;
  if (ctx.state !== 'running') return;
  if (cur.tape) { cur.tape.tick(); return; }
  const spb = 60 / cur.theme.bpm / 4; // seconds per 16th
  if (cur.next < ctx.currentTime - 0.25) cur.next = ctx.currentTime + 0.05; // came back from background
  while (cur.next < ctx.currentTime + 0.15) { playStep(cur, cur.step, cur.next, spb); cur.step++; cur.next += spb; }
}

// deterministic random so phrases repeat (A A B A)
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function chordNotes(th, bar) {
  const sc = MODES[th.mode], deg = th.prog[bar % th.prog.length];
  const note = (d) => th.root + sc[d % 7] + 12 * Math.floor(d / 7);
  return [note(deg), note(deg + 2), note(deg + 4), note(deg + 7)];
}

function playStep(c, step, t, spb) {
  const th = c.theme, s = step % 16, bar = Math.floor(step / 16), out = c.gain;
  const ch = chordNotes(th, bar);
  if (s === 0 && th.pad.vol) for (let i = 0; i < 3; i++) voice(out, midi(ch[i]), t, spb * 16, { type: th.pad.type, vol: th.pad.vol, cutoff: th.pad.cutoff, attack: 0.4, release: 0.6, detune: i * 4 - 4 });
  const bc = th.bass.p[s];
  if (bc && bc !== '.') voice(out, midi(ch[+bc] - 12), t, spb * 1.8, { type: th.bass.type, vol: th.bass.vol, cutoff: th.bass.cutoff || 900, attack: 0.01, release: 0.08 });
  arp(out, th, ch, s, t, spb);
  lead(out, th, ch, step, t, spb);
  drums(out, th.drums, s, t);
}

function arp(out, th, ch, s, t, spb) {
  // '+' raises the next digit an octave; walk the pattern to find step s
  const p = th.arp.p; let i = 0, idx = 0, up = 0, hit = null;
  while (i < p.length && idx <= s) {
    if (p[i] === '+') { up = 1; i++; continue; }
    if (idx === s) hit = p[i] === '.' ? null : { d: +p[i], up };
    up = 0; idx++; i++;
  }
  if (!hit) return;
  const f = midi(ch[hit.d] + 12 * (th.arp.oct + hit.up));
  voice(out, f, t, th.arp.pluck ? spb * 2.5 : spb * 0.9, { type: th.arp.type, vol: th.arp.vol, cutoff: 3000, attack: 0.005, release: th.arp.pluck ? 0.25 : 0.05, echo: th.arp.echo });
}

function lead(out, th, ch, step, t, spb) {
  const L = th.lead; if (!L.vol || !L.density) return;
  const bar = Math.floor(step / 16), s = step % 16;
  if (s % 2) return;                         // 8th-note grid
  const phrase = Math.floor(bar / 4) % 4, section = phrase === 2 ? 'B' : 'A';
  const r = rng((section === 'A' ? 1013 : 7919) + (bar % 4) * 131 + s * 17);
  if (r() > L.density) return;
  const sc = MODES[th.mode], tones = [0, 2, 4, 7, 9];
  const deg = th.prog[bar % th.prog.length] + tones[Math.floor(r() * tones.length)];
  const m = th.root + sc[deg % 7] + 12 * Math.floor(deg / 7) + 12 * (L.oct - 1) + (section === 'B' ? 12 : 0);
  const len = r() < 0.3 ? spb * 4 : spb * 2;
  voice(out, midi(m), t, len, { type: L.type, vol: L.vol, cutoff: L.cutoff || 2400, attack: 0.02, release: 0.12, vibrato: true });
  void ch;
}

function voice(out, f, t, dur, o) {
  const osc = ctx.createOscillator(), g = ctx.createGain(), flt = ctx.createBiquadFilter();
  osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(f, t); if (o.detune) osc.detune.value = o.detune;
  if (o.vibrato && dur > 0.2) {
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.5; lg.gain.value = f * 0.006;
    lfo.connect(lg).connect(osc.frequency); lfo.start(t); lfo.stop(t + dur + o.release + 0.05);
  }
  flt.type = 'lowpass'; flt.frequency.value = o.cutoff || 2000;
  const a = o.attack || 0.01, r = o.release || 0.1;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + a);
  g.gain.setValueAtTime(o.vol, t + Math.max(a, dur - r)); g.gain.linearRampToValueAtTime(0.0001, t + dur + r);
  osc.connect(flt).connect(g).connect(out);
  if (o.echo && echo) g.connect(echo);
  osc.start(t); osc.stop(t + dur + r + 0.05);
}

function drums(out, d, s, t) {
  const v = d.vol || 0.7, on = (p) => p && p[s] && p[s] !== '.';
  if (on(d.k)) { // kick
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(0.32 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(out); o.start(t); o.stop(t + 0.25);
  }
  if (on(d.s)) { hiss(out, t, 0.14, 0.16 * v, 'bandpass', 1800); tick1(out, t, 190, 0.1, 0.08 * v, 'triangle'); }
  if (on(d.h)) hiss(out, t, 0.04, 0.05 * v, 'highpass', 7000);
  if (on(d.t)) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(s % 2 ? 110 : 140, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.2); g.gain.setValueAtTime(0.18 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(g).connect(out); o.start(t); o.stop(t + 0.3); }
  if (on(d.w)) tick1(out, t, 900, 0.05, 0.08 * v, 'sine');
  if (on(d.n)) hiss(out, t, 2.2, 0.03 * v, 'lowpass', 700, true);
}

function tick1(out, t, f, dur, vol, type) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}

function hiss(out, t, dur, vol, ftype, freq, swell) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = ftype; f.frequency.value = freq;
  if (swell) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.5); g.gain.linearRampToValueAtTime(0.0001, t + dur); }
  else { g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}
