// Sumi-e scenery (v2.94, Justin: "implementing some of that style in the game to fill up some city's and maps"): painted
// trees, houses, mountains and brush washes that fill the bare ground around the battle boards and the walkable cities.
//  - The art is painted by tools/ink-art (sheets in assets/ink/, places on the sheet in inkArt.js). Ink style only.
//  - Every piece of one sheet is drawn in ONE draw call: standing pieces are cards that turn to the camera (also in the
//    shoulder view), flat pieces lie on the ground.
//  - A standing piece disappears by itself whenever it would hide the board / the walkable area (the `guard` test in the
//    shader), so scenery never covers a unit, a tile or a street, whatever the camera does.
//  - BACKDROPS: wide paintings (Justin's Gemini art) hung behind a place. A new one = the file + a line here.
// To dress another place add it to ARENA_INK / ZONE_INK. Rows: [sheet, piece, how many, options].
import * as THREE from '../vendor/three.module.min.js';
import { INK_ART } from './inkArt.js';

export const BACKDROPS = {
  khemet: { src: 'assets/ink/back-khemet.webp', aspect: 1536 / 580 },
  therma: { src: 'assets/ink/back-therma.webp', aspect: 1536 / 620 },
  south: { src: 'assets/ink/back-south.webp', aspect: 1536 / 593 },
  aethelRuins: { src: 'assets/ink/back-aethel.webp', aspect: 1536 / 653 }
};

/* ------------------------------ where things go ------------------------------ */
// h = height in tiles-ish world units [min, max]; d = distance from the edge of the board / the city [min, max];
// flat pieces: h is the size on the ground. tint multiplies the paint, a = opacity, sway = wind, y = lift off the ground.
export const ARENA_INK = {
  coliseum: { ground: -0.5, tint: 0xf4ecdc, floor: 0x5c6652, rows: [
    ['wild', 'peaks', 9, { h: [9, 13], d: [22, 27], ring: true, back: true }], ['wild', 'mist', 10, { h: [2.6, 4], d: [15, 22], a: 0.75 }],
    ['wild', 'pine', 20, { h: [3, 5.4], d: [3, 14], sway: 0.05 }], ['wild', 'blossom', 11, { h: [2.8, 4.2], d: [2.8, 11], sway: 0.05 }], ['wild', 'bamboo', 13, { h: [2.6, 4.4], d: [2.8, 12], sway: 0.08 }],
    ['wild', 'rock', 20, { h: [0.7, 1.6], d: [1.4, 12] }], ['wild', 'reeds', 16, { h: [0.9, 1.4], d: [1.3, 8], sway: 0.12 }], ['wild', 'grass', 60, { h: [0.45, 0.85], d: [1, 10], sway: 0.1 }],
    ['wild', 'cranes', 3, { h: [1.6, 2.2], d: [6, 14], y: 5 }],
    ['wild', 'stain', 16, { flat: true, h: [4, 8], d: [1, 14], a: 0.34 }], ['wild', 'sweep', 14, { flat: true, h: [1.4, 2.6], d: [1, 13], a: 0.42 }], ['wild', 'petals', 16, { flat: true, h: [1.8, 2.8], d: [0.8, 8], a: 0.95 }], ['wild', 'splash', 6, { flat: true, h: [1.4, 2.6], d: [1.5, 10], a: 0.5 }]
  ] },
  khemet: { ground: -0.53, tint: 0xfff0dc, backdrop: 'khemet', avoid: [[0.6, 9, -7, 7]], rows: [
    ['desert', 'palms', 6, { h: [4, 5.4], d: [5.5, 13], sway: 0.05 }], ['desert', 'palm', 6, { h: [3.6, 5], d: [5, 12], sway: 0.05 }], ['desert', 'arch', 3, { h: [3.6, 4.6], d: [6.5, 11] }], ['desert', 'jackal', 3, { h: [2, 2.6], d: [5, 8] }],
    ['desert', 'column', 7, { h: [2.2, 3.4], d: [4.8, 11] }], ['desert', 'tent', 2, { h: [2.4, 2.8], d: [5, 9] }], ['desert', 'tentBlue', 2, { h: [2.4, 2.8], d: [5, 9] }], ['desert', 'jars', 6, { h: [0.9, 1.3], d: [2, 7] }],
    ['desert', 'rock', 12, { h: [0.7, 1.7], d: [1.8, 12] }], ['desert', 'scrub', 22, { h: [0.5, 0.95], d: [1.4, 11], sway: 0.1 }],
    ['desert', 'dune', 30, { flat: true, h: [1.6, 3.2], d: [1, 15], a: 0.7 }], ['desert', 'stain', 10, { flat: true, h: [4, 7], d: [1, 13], a: 0.3 }], ['desert', 'cracks', 8, { flat: true, h: [2, 3.4], d: [1, 9], a: 0.5 }]
  ] },
  ashford: { ground: -0.5, tint: 0xf2f4fa, floor: 0xa9b4c2, rows: [
    ['town', 'bareSnow', 10, { h: [2.8, 4], d: [2.6, 8], sway: 0.03 }], ['town', 'firSnow', 14, { h: [2.6, 4], d: [2.4, 8], sway: 0.03 }], ['town', 'shackSnow', 7, { h: [2.2, 2.8], d: [3, 5.4] }],
    ['town', 'cratesSnow', 6, { h: [0.9, 1.4], d: [1.6, 5] }], ['town', 'bank', 14, { h: [0.6, 1.1], d: [1.6, 6] }], ['town', 'barrelFire', 4, { h: [1.3, 1.6], d: [1.6, 4] }], ['town', 'cart', 2, { h: [1.3, 1.6], d: [2, 4] }],
    ['town', 'terraceSnow', 9, { h: [5, 6], d: [8.6, 9.6], ring: true }], ['wild', 'peaksSnow', 8, { h: [11, 14], d: [22, 26], ring: true, back: true }], ['town', 'smoke', 7, { h: [4, 6], d: [8, 14], y: 5, sway: 0.12 }],
    ['wild', 'stain', 9, { flat: true, h: [3, 5], d: [1, 6], a: 0.24, tint: 0x5a6a86 }], ['wild', 'sweep', 14, { flat: true, h: [1.2, 2.2], d: [1, 6], a: 0.4, tint: 0x8496b0 }], ['town', 'cracks', 5, { flat: true, h: [2, 3], d: [1, 5], a: 0.45 }]
  ] },
  azurea: { ground: -2.4, tint: 0xf0ecff, sea: 0x8d89cc, mist: 0x8d89cc, backdrop: 'therma', rows: [
    ['town', 'neonPink', 5, { h: [4, 5.4], d: [3.6, 7], y: -2.4 }], ['town', 'neonBlue', 5, { h: [4, 5.4], d: [3.6, 7], y: -2.4 }],
    ['town', 'steam', 7, { h: [3.4, 5], d: [2.6, 8], a: 0.7, sway: 0.14 }], ['wild', 'mist', 22, { h: [1.8, 3.4], d: [1.5, 14], a: 0.75, sway: 0.1 }], ['wild', 'cranes', 3, { h: [1.4, 1.9], d: [3.5, 9], y: 4 }],
    ['wild', 'mistDark', 14, { flat: true, h: [3, 5], d: [0.5, 10], a: 0.5 }], ['wild', 'sweep', 12, { flat: true, h: [1.6, 3], d: [0.5, 9], a: 0.24, tint: 0x5a4a9a }]
  ] },
  south: { ground: -0.5, tint: 0xc8bcae, mist: 0x3a342d, thin: 0.6, backdrop: 'south', rows: [
    ['town', 'shack', 4, { h: [2.2, 2.8], d: [3.4, 5.6] }], ['town', 'crates', 7, { h: [0.9, 1.4], d: [1.6, 5] }], ['town', 'cart', 4, { h: [1.3, 1.7], d: [2, 5] }],
    ['town', 'lamp', 7, { h: [2.6, 3], d: [1.8, 5] }], ['town', 'barrelFire', 4, { h: [1.3, 1.6], d: [1.6, 4] }], ['wild', 'bare', 5, { h: [2.6, 3.6], d: [3, 6], sway: 0.03 }], ['town', 'smoke', 6, { h: [4, 6], d: [7, 14], y: 4, sway: 0.12 }],
    ['town', 'puddle', 9, { flat: true, h: [1.4, 2.4], d: [1, 6], a: 0.8 }], ['wild', 'sweep', 12, { flat: true, h: [1.2, 2.2], d: [1, 7], a: 0.5 }], ['town', 'cracks', 5, { flat: true, h: [2, 3], d: [1, 5], a: 0.5 }]
  ] },
  outskirts: { ground: -0.5, tint: 0xb8bccc, mist: 0x2a2c3a, thin: 0.6, backdrop: 'therma', rows: [
    ['town', 'shack', 4, { h: [2.2, 2.8], d: [3.4, 5.6] }], ['town', 'crates', 7, { h: [0.9, 1.4], d: [1.6, 5] }], ['town', 'cart', 4, { h: [1.3, 1.7], d: [2, 5] }],
    ['town', 'laundry', 4, { h: [1.7, 2.1], d: [2.8, 5] }], ['town', 'lamp', 7, { h: [2.6, 3], d: [1.8, 5] }], ['town', 'barrelFire', 4, { h: [1.3, 1.6], d: [1.6, 4] }], ['wild', 'bare', 5, { h: [2.6, 3.6], d: [3, 6], sway: 0.03 }], ['town', 'smoke', 6, { h: [4, 6], d: [7, 14], y: 4, sway: 0.12 }],
    ['town', 'puddle', 9, { flat: true, h: [1.4, 2.4], d: [1, 6], a: 0.8 }], ['wild', 'sweep', 12, { flat: true, h: [1.2, 2.2], d: [1, 7], a: 0.5 }], ['town', 'cracks', 5, { flat: true, h: [2, 3], d: [1, 5], a: 0.5 }]
  ] },
  aethel: { ground: -0.5, tint: 0xf6f0e4, thin: 0.6, rows: [
    ['wild', 'peaks', 8, { h: [8, 12], d: [24, 28], ring: true, back: true }], ['wild', 'boat', 6, { h: [2.2, 3.2], d: [4, 12], sway: 0.05 }], ['wild', 'rockDark', 9, { h: [0.7, 1.4], d: [2, 10] }], ['wild', 'reeds', 12, { h: [0.9, 1.5], d: [1.6, 7], sway: 0.12 }], ['wild', 'mist', 8, { h: [2, 3], d: [9, 18], a: 0.6 }], ['wild', 'cranes', 4, { h: [1.4, 2], d: [4, 11], y: 4 }],
    ['wild', 'ripple', 34, { flat: true, h: [1.4, 2.6], d: [1, 14], a: 0.62 }]
  ] },
  aethelRed: { ground: -0.5, tint: 0xd89a92, thin: 0.6, rows: [
    ['wild', 'boat', 4, { h: [2.2, 3], d: [4, 11], sway: 0.05 }], ['wild', 'rockDark', 10, { h: [0.7, 1.5], d: [2, 10] }], ['wild', 'bare', 6, { h: [2.6, 3.6], d: [3.6, 9], sway: 0.03 }], ['town', 'smoke', 8, { h: [3.6, 6], d: [4, 13], sway: 0.14 }],
    ['wild', 'ripple', 22, { flat: true, h: [1.4, 2.4], d: [1, 12], a: 0.4 }], ['wild', 'splash', 9, { flat: true, h: [1.4, 2.6], d: [1, 8], a: 0.6 }]
  ] },
  pineroad: { ground: -0.45, tint: 0xf0f0dc, thin: 0.6, rows: [   // v2.183 the forest road (rafiRoad.js)
    ['wild', 'peaks', 7, { h: [8, 12], d: [22, 27], ring: true, back: true }], ['wild', 'pine', 14, { h: [3.4, 5], d: [4, 12], sway: 0.03 }], ['wild', 'rock', 8, { h: [0.7, 1.4], d: [1.8, 9] }], ['wild', 'grass', 16, { h: [0.6, 1], d: [1.2, 8], sway: 0.12 }],
    ['wild', 'sweep', 14, { flat: true, h: [1.2, 2.2], d: [1, 9], a: 0.4 }]
  ] },
  aethelRuins: { ground: -0.5, tint: 0xb4bcc0, mist: 0x2c4048, thin: 0.5, backdrop: 'aethelRuins', rows: [
    ['wild', 'rockDark', 14, { h: [0.7, 1.6], d: [1.6, 9] }], ['wild', 'bare', 5, { h: [2.4, 3.4], d: [3, 7], sway: 0.03 }], ['wild', 'reeds', 10, { h: [0.9, 1.4], d: [1.4, 7], sway: 0.12 }], ['town', 'smoke', 5, { h: [3.6, 6], d: [5, 12], sway: 0.14 }],
    ['wild', 'ripple', 34, { flat: true, h: [1.4, 2.6], d: [1, 13], a: 0.5 }]
  ] }
};
// The walkable cities. d counts from the outer edge of the map. side: 'near' = south + east (in front of the camera),
// 'far' = north + west (behind the tall houses). floor rows = flat brush marks on the streets; cells = small pieces
// standing on cells nobody can walk on ({ on: glyph }).
export const ZONE_INK = {
  ashford: { ground: -0.01, tint: 0x9fb0d0, avoid: [[33.6, 37.2, -10, 40]], rows: [
    ['town', 'bareSnow', 12, { h: [3, 4.2], d: [4.4, 13], side: 'near', sway: 0.03 }], ['town', 'firSnow', 16, { h: [2.6, 4], d: [4, 13], side: 'near', sway: 0.03 }], ['town', 'shackSnow', 9, { h: [2.4, 3], d: [3.6, 12], side: 'near' }], ['town', 'terraceSnow', 5, { h: [5.5, 6.5], d: [11, 14], side: 'near' }],
    ['town', 'cratesSnow', 7, { h: [0.9, 1.3], d: [1.8, 7], side: 'near' }], ['town', 'bank', 22, { h: [0.6, 1.1], d: [1.6, 11], side: 'near' }], ['town', 'barrelFire', 4, { h: [1.3, 1.6], d: [2.2, 6], side: 'near', tint: 0xffffff }], ['town', 'lamp', 6, { h: [2.4, 2.8], d: [3.6, 9], side: 'near', tint: 0xffffff }],
    ['wild', 'peaksSnow', 8, { h: [11, 15], d: [13, 17], side: 'far' }], ['town', 'terraceSnow', 7, { h: [8, 10], d: [4, 8], side: 'far' }], ['town', 'smoke', 7, { h: [4, 6], d: [2, 7], side: 'far', y: 4, sway: 0.12 }],
    ['wild', 'sweep', 26, { flat: true, h: [1.2, 2.4], d: [1, 13], side: 'near', a: 0.5, tint: 0x5a6a88 }], ['town', 'drift', 24, { flat: true, h: [1.4, 3], d: [0.8, 13], side: 'near', a: 0.7 }]
  ], floor: [['town', 'drift', 26, { h: [1, 1.8], a: 0.7 }], ['town', 'cracks', 10, { h: [1.2, 2], a: 0.5 }], ['wild', 'sweep', 12, { h: [0.7, 1.2], a: 0.3 }]], cells: [['wild', 'reeds', 9, { on: '~', edge: true, h: [0.6, 0.9], sway: 0.1 }], ['town', 'bank', 10, { on: 'F', h: [0.3, 0.45] }]] },
  khemet: { ground: -0.01, tint: 0xf0d0b0, backdrop: 'khemet', avoid: [[12, 19, 23, 40]], rows: [
    ['desert', 'palms', 10, { h: [3.8, 5], d: [5, 13], side: 'near', sway: 0.05 }], ['desert', 'palm', 8, { h: [3.4, 4.6], d: [4.6, 12], side: 'near', sway: 0.05 }], ['desert', 'arch', 4, { h: [3.4, 4.2], d: [5, 11], side: 'near' }], ['desert', 'column', 10, { h: [1.9, 3], d: [3.4, 11], side: 'near' }], ['desert', 'jackal', 4, { h: [1.8, 2.3], d: [3.2, 8], side: 'near' }],
    ['desert', 'tent', 5, { h: [2.2, 2.6], d: [3.6, 9], side: 'near' }], ['desert', 'tentBlue', 5, { h: [2.2, 2.6], d: [3.6, 9], side: 'near' }], ['desert', 'jars', 8, { h: [0.8, 1.2], d: [1.8, 8], side: 'near' }], ['desert', 'rock', 14, { h: [0.7, 1.6], d: [1.8, 12], side: 'near' }], ['desert', 'scrub', 26, { h: [0.5, 0.9], d: [1, 11], side: 'near', sway: 0.1 }], ['desert', 'mudtown', 3, { h: [4.5, 5.5], d: [11, 14], side: 'near' }],
    ['desert', 'dune', 40, { flat: true, h: [1.4, 2.8], d: [0.8, 13], side: 'near', a: 0.75 }]
  ], floor: [['desert', 'dune', 24, { h: [0.9, 1.6], a: 0.55 }], ['desert', 'cracks', 12, { h: [1.2, 2], a: 0.45 }]], cells: [] },
  therma: { ground: -0.01, tint: 0xb0bce0, backdrop: 'therma', avoid: [[29, 34, 10, 40]], rows: [
    ['town', 'neonPink', 7, { h: [2.2, 3], d: [3, 9], side: 'near', tint: 0xffffff }], ['town', 'neonBlue', 7, { h: [2.2, 3], d: [3, 9], side: 'near', tint: 0xffffff }], ['town', 'towers', 5, { h: [7, 9], d: [11, 15], side: 'near', tint: 0xe0e4ff }], ['town', 'lanterns', 11, { h: [1.7, 2], d: [2.6, 7], side: 'near', tint: 0xffffff }], ['town', 'lamp', 7, { h: [2.4, 2.8], d: [3.4, 9], side: 'near', tint: 0xffffff }],
    ['town', 'shack', 10, { h: [2.4, 2.9], d: [3.6, 9], side: 'near' }], ['town', 'crates', 18, { h: [0.9, 1.3], d: [1.8, 7], side: 'near' }], ['town', 'steam', 8, { h: [2, 3], d: [3, 10], side: 'near', a: 0.55, sway: 0.14 }], ['wild', 'bare', 7, { h: [2.6, 3.4], d: [4, 11], side: 'near', sway: 0.03 }],
    ['town', 'drift', 26, { flat: true, h: [4, 7], d: [2, 15], side: 'near', a: 0.55, tint: 0x3c4c74 }],
    ['town', 'puddle', 30, { flat: true, h: [1.2, 2.4], d: [0.8, 13], side: 'near', a: 0.85 }], ['wild', 'sweep', 22, { flat: true, h: [1.2, 2.2], d: [1, 13], side: 'near', a: 0.45, tint: 0x6a7aa8 }]
  ], floor: [['town', 'puddle', 22, { h: [0.8, 1.4], a: 0.7 }], ['town', 'cracks', 8, { h: [1.2, 1.8], a: 0.5 }]], cells: [] },
  south: { ground: -0.01, tint: 0xa89888, backdrop: 'south', avoid: [], rows: [
    ['town', 'terrace', 5, { h: [5.5, 6.5], d: [11, 14], side: 'near' }], ['town', 'shack', 13, { h: [2.4, 2.9], d: [3.8, 10], side: 'near' }], ['town', 'stacks', 4, { h: [4.4, 5.4], d: [8, 13], side: 'near' }], ['town', 'crates', 18, { h: [0.9, 1.3], d: [1.8, 8], side: 'near' }], ['town', 'cart', 9, { h: [1.2, 1.5], d: [2, 8], side: 'near' }],
    ['town', 'lamp', 9, { h: [2.4, 2.8], d: [3.4, 10], side: 'near', tint: 0xffffff }], ['wild', 'bare', 8, { h: [2.6, 3.4], d: [4, 11], side: 'near', sway: 0.03 }], ['town', 'barrelFire', 5, { h: [1.2, 1.5], d: [2, 7], side: 'near', tint: 0xffffff }],
    ['town', 'drift', 26, { flat: true, h: [4, 7], d: [2, 15], side: 'near', a: 0.5, tint: 0x5a4a3c }],
    ['town', 'puddle', 26, { flat: true, h: [1.2, 2.2], d: [0.8, 13], side: 'near', a: 0.8 }], ['wild', 'sweep', 24, { flat: true, h: [1.2, 2.2], d: [1, 13], side: 'near', a: 0.55 }]
  ], floor: [['town', 'puddle', 16, { h: [0.8, 1.4], a: 0.7 }], ['town', 'cracks', 8, { h: [1.2, 1.8], a: 0.5 }]], cells: [['wild', 'reeds', 8, { on: '~', edge: true, h: [0.6, 0.9], sway: 0.1 }]] },
  outskirts: { ground: -0.01, tint: 0xa0a4b4, backdrop: 'therma', avoid: [], rows: [
    ['town', 'shack', 13, { h: [2.4, 2.9], d: [3.8, 10], side: 'near' }], ['town', 'stacks', 4, { h: [4.4, 5.4], d: [8, 13], side: 'near' }], ['town', 'crates', 18, { h: [0.9, 1.3], d: [1.8, 8], side: 'near' }], ['town', 'cart', 9, { h: [1.2, 1.5], d: [2, 8], side: 'near' }], ['town', 'laundry', 10, { h: [1.7, 2.1], d: [2.8, 9], side: 'near' }],
    ['town', 'lamp', 9, { h: [2.4, 2.8], d: [3.4, 10], side: 'near', tint: 0xffffff }], ['wild', 'bare', 8, { h: [2.6, 3.4], d: [4, 11], side: 'near', sway: 0.03 }], ['town', 'barrelFire', 5, { h: [1.2, 1.5], d: [2, 7], side: 'near', tint: 0xffffff }],
    ['town', 'drift', 26, { flat: true, h: [4, 7], d: [2, 15], side: 'near', a: 0.5, tint: 0x3c4458 }],
    ['town', 'puddle', 26, { flat: true, h: [1.2, 2.2], d: [0.8, 13], side: 'near', a: 0.8 }], ['wild', 'sweep', 24, { flat: true, h: [1.2, 2.2], d: [1, 13], side: 'near', a: 0.55 }]
  ], floor: [['town', 'puddle', 16, { h: [0.8, 1.4], a: 0.7 }], ['town', 'cracks', 8, { h: [1.2, 1.8], a: 0.5 }]], cells: [['wild', 'reeds', 8, { on: '~', edge: true, h: [0.6, 0.9], sway: 0.1 }]] },
  aethelRuins: { ground: -0.6, tint: 0xa8b2b8, backdrop: 'aethelRuins', avoid: [], rows: [
    ['wild', 'rockDark', 24, { h: [0.8, 1.8], d: [1.8, 13], side: 'near' }], ['wild', 'bare', 6, { h: [2.6, 3.4], d: [4, 11], side: 'near', sway: 0.03 }], ['wild', 'reeds', 14, { h: [0.8, 1.3], d: [1.4, 9], side: 'near', sway: 0.12 }],
    ['wild', 'ripple', 46, { flat: true, h: [1.4, 2.8], d: [0.8, 14], side: 'near', a: 0.5 }]
  ], floor: [['town', 'cracks', 12, { h: [1.2, 2], a: 0.5 }]], cells: [] }
};

/* ------------------------------ drawing ------------------------------ */
const texCache = new Map();
function sheet(src) {
  if (!texCache.has(src)) {
    const e = { tex: null, wait: [] }; texCache.set(src, e);
    const im = new Image(); im.onload = () => { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; e.tex = t; for (const f of e.wait) f(t); e.wait = []; };
    im.src = src;   // no picture = the place simply stays as it was
  }
  return texCache.get(src);
}
export const withSheet = (src, f) => { const e = sheet(src); e.tex ? f(e.tex) : e.wait.push(f); };

// v2.180 the time of day on everything painted (day and night, dayNight.js): one uniform shared by all of it.
export const skyPaint = { value: new THREE.Color(1, 1, 1) };
export const VERT = `
#ifndef SOFT
  #define SOFT 0.12
#endif
attribute vec3 iPos; attribute vec4 iUv; attribute vec4 iSize; attribute vec4 iLook; attribute float iGuard;
uniform float uTime; uniform vec4 uRect; varying vec2 vUv; varying vec4 vLook; varying float vFog;
void main() {
  vUv = vec2(mix(iUv.x, iUv.z, uv.x), mix(iUv.w, iUv.y, uv.y)); vLook = iLook;
  vec3 toCam = isOrthographic ? vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]) * 200.0 : cameraPosition - iPos;
  vec3 wp;
  #ifdef FLAT
    float c = cos(iSize.z), s = sin(iSize.z); vec2 q = vec2(position.x * iSize.x, -(position.y - 0.5) * iSize.y);
    wp = iPos + vec3(q.x * c - q.y * s, 0.0, q.x * s + q.y * c);
  #else
    vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])), up = normalize(mix(vec3(0.0, 1.0, 0.0), vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), 0.42));
    float bend = iSize.z * position.y * position.y * iSize.y * sin(uTime * 1.3 + iPos.x * 0.7 + iPos.z * 1.1);
    wp = iPos + right * (position.x * iSize.x + bend) + up * (position.y * iSize.y);
    // Would this card stand in front of the board? Walk along the ground it covers, away from the camera.
    float top = iPos.y + iSize.y * 1.02 - uRect.z, len = top * length(toCam.xz) / max(toCam.y - iSize.y, 0.35), near = 1.0; vec2 dir = -normalize(toCam.xz + 1e-4);
    for (int k = 0; k <= 8; k++) { vec2 q = abs(iPos.xz + dir * min(len, 60.0) * float(k) / 8.0) - uRect.xy; near = min(near, smoothstep(0.0, SOFT, max(q.x, q.y) - iSize.w)); }
    if (uRect.w > 0.5) near = step(0.5, near);   // a fixed camera: there or not, nothing half see-through
    if (iGuard > 1.5) near *= smoothstep(-0.35, -0.6, dot(normalize(iPos.xz + 1e-4), normalize(vec2(viewMatrix[0][2], viewMatrix[2][2]) + 1e-4)));   // far scenery: only on the side you look at
    near = mix(1.0, near, min(iGuard, 1.0)); vLook.a *= near;
    if (near < 0.01) wp = vec3(0.0, -9999.0, 0.0);
  #endif
  vec4 mv = viewMatrix * vec4(wp, 1.0); vFog = -mv.z; gl_Position = projectionMatrix * mv;
}`;
export const FOG_GLSL = { decl: `#ifdef USE_FOG
  uniform vec3 fogColor;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear; uniform float fogFar;
  #endif
#endif`, mix: `#ifdef USE_FOG
    #ifdef FOG_EXP2
      float f = 1.0 - exp(-fogDensity * fogDensity * vFog * vFog);
    #else
      float f = smoothstep(fogNear, fogFar, vFog);
    #endif
    col = mix(col, fogColor, f * 0.35);
  #endif` };
const FRAG = `
uniform sampler2D uMap; uniform vec3 uSky; varying vec2 vUv; varying vec4 vLook; varying float vFog;
${FOG_GLSL.decl}
void main() {
  vec4 t = texture2D(uMap, vUv); float a = t.a * vLook.a; if (a < 0.012) discard; vec3 col = t.rgb * vLook.rgb * (dot(vLook.rgb, vec3(1.0)) > 2.99 ? vec3(1.0) : uSky);   // untinted pieces are lights: lamps, fires, neon
${FOG_GLSL.mix}
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;
export const fogUniforms = () => ({ uSky: skyPaint, fogColor: { value: new THREE.Color() }, fogDensity: { value: 0.01 }, fogNear: { value: 1 }, fogFar: { value: 100 } });

// All standing (or all flat) pieces of one sheet as one instanced mesh; sorted back to front when the camera has turned.
function cards(set, list, flat, rect) {
  const n = list.length, g = new THREE.InstancedBufferGeometry(), S = INK_ART[set], col = new THREE.Color();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const A = { iPos: 3, iUv: 4, iSize: 4, iLook: 4, iGuard: 1 }, at = {};
  for (const [k, w] of Object.entries(A)) { at[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * w), w); g.setAttribute(k, at[k]); }
  const fill = () => {
    list.forEach((p, i) => {
      const [x, y, w, h] = S.items[p.art], u0 = (x + 0.5) / S.w, u1 = (x + w - 0.5) / S.w, v0 = 1 - (y + 0.5) / S.h, v1 = 1 - (y + h - 0.5) / S.h; col.set(p.tint);
      at.iPos.array.set([p.x, p.y, p.z], i * 3); at.iUv.array.set(p.flip ? [u1, v0, u0, v1] : [u0, v0, u1, v1], i * 4);
      at.iSize.array.set([p.w, p.h, flat ? p.rot : p.sway || 0, p.w * 0.36], i * 4); at.iLook.array.set([col.r, col.g, col.b, p.a], i * 4); at.iGuard.array[i] = p.free ? 0 : p.back ? 2 : 1;
    });
    for (const k of Object.keys(A)) at[k].needsUpdate = true;
  };
  fill();
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: flat ? { FLAT: '' } : {}, uniforms: { uMap: { value: null }, uTime: { value: 0 }, uRect: { value: new THREE.Vector4(rect[0], rect[1], rect[2] || 0, rect[3] || 0) }, ...fogUniforms() }, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, toneMapped: false });
  if (flat) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; }
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = flat ? -2 : -1; mesh.raycast = () => {}; mesh.userData.inked = true; mesh.userData.ink = { set, n, flat };
  let last = null; const d = new THREE.Vector3();
  mesh.onBeforeRender = (r, s, cam) => {
    m.uniforms.uTime.value = performance.now() / 1000 % 1000; if (flat) return;
    cam.getWorldDirection(d).setY(0).normalize(); if (last && last.dot(d) > 0.985) return;
    last = (last || new THREE.Vector3()).copy(d); for (const p of list) p.k = p.x * d.x + p.z * d.z; list.sort((a, b) => b.k - a.k); fill();
  };
  withSheet(`assets/ink/${set}.webp`, (t) => { m.uniforms.uMap.value = t; mesh.visible = true; });
  return mesh;
}

// A wide painting behind the place. pts = its foot line on the ground, lean = how far it leans back, only the side the
// camera looks at is drawn. The picture is mirrored at every repeat, so the seams match.
const BACK_VERT = `
uniform float uFade; varying vec2 vUv; varying float vA; attribute vec2 out2;
void main() { vUv = uv; vec3 back = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]); float k = dot(out2, normalize(back.xz + 1e-4)); vA = smoothstep(uFade, uFade - 0.45, k); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const BACK_FRAG = `uniform sampler2D uMap; uniform vec3 uTint, uMist, uSky; uniform float uLow; varying vec2 vUv; varying float vA; void main() { float m = mod(vUv.x, 2.0); vec4 t = texture2D(uMap, vec2(m > 1.0 ? 2.0 - m : m, vUv.y)); float a = t.a * vA; if (a < 0.01) discard; gl_FragColor = vec4(mix(uMist, t.rgb * uTint * uSky, max(1.0 - uLow, smoothstep(0.06, 0.3, vUv.y))), a);
  #include <colorspace_fragment>
}`;
function backdrop(id, pts, height, lean, { tint = 0xffffff, y = -0.6, close = false, shift = 0, under = false, mist } = {}) {
  const B = BACKDROPS[id], P = close ? [...pts, pts[0]] : pts, pos = [], uv = [], out = [], idx = []; let run = 0; const lens = [0];
  for (let i = 1; i < P.length; i++) lens.push(run += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const reps = Math.max(close ? 2 : 1, (close ? 2 : 1) * Math.round(run / (height * B.aspect) / (close ? 2 : 1)));   // a closed ring needs an even number
  P.forEach(([x, z, nx, nz], i) => { const u = lens[i] / run * reps + shift, s = Math.sin(lean), c = Math.cos(lean); pos.push(x, y, z, x + nx * height * s, y + height * c, z + nz * height * s); uv.push(u, 0, u, 1); out.push(nx, nz, nx, nz); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('out2', new THREE.Float32BufferAttribute(out, 2)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ vertexShader: BACK_VERT, fragmentShader: BACK_FRAG, uniforms: { uSky: skyPaint, uMap: { value: null }, uFade: { value: under ? 0 : 0.2 }, uTint: { value: new THREE.Color(tint) }, uMist: { value: new THREE.Color(mist || 0) }, uLow: { value: mist === undefined ? 0 : 1 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  if (under) { m.transparent = false; m.blending = THREE.CustomBlending; m.depthTest = false; }   // painted right after the ground, below everything that stands on it
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = -3; mesh.visible = false; mesh.frustumCulled = false; mesh.raycast = () => {}; mesh.userData.inked = true; mesh.userData.backdrop = id;
  withSheet(B.src, (t) => { m.uniforms.uMap.value = t; mesh.visible = true; }); return mesh;
}

/* ------------------------------ placing ------------------------------ */
export const seeded = (n) => { let a = (n * 2654435761) >>> 0 || 1; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };
// Pure (tested): turns the rows into pieces around a rectangle of half size hx, hz (centre 0,0).
export function layout(D, hx, hz, seed = 7, { ox = 0, oz = 0 } = {}) {
  const rnd = seeded(seed), out = [], rr = (a, b) => a + rnd() * (b - a), avoid = D.avoid || [];
  for (const [set, art, n, o] of D.rows) {
    const [, , pw, ph] = INK_ART[set].items[art];
    for (let i = 0; i < n; i++) for (let tries = 0; tries < 14; tries++) {
      const d = rr(...o.d), h = rr(...o.h), w = h * pw / ph; let x, z;
      if (o.ring) { const a = (i + 0.5) / n * 6.2832, R = Math.max(hx, hz) + d; x = Math.cos(a) * R; z = Math.sin(a) * R; }
      else {   // a spot on the outline of the rectangle grown by d
        const X = hx + d, Z = hz + d, sides = o.side === 'near' ? ['s', 'e'] : o.side === 'far' ? ['n', 'w'] : ['n', 's', 'e', 'w'], wt = (k) => (k === 'n' || k === 's' ? X : Z), sum = sides.reduce((q, k) => q + wt(k), 0);
        let r = rnd() * sum, k = sides[0]; for (const q of sides) { k = q; r -= wt(q); if (r < 0) break; } const t = rr(-1, 1);
        if (k === 'n' || k === 's') { x = t * X; z = k === 's' ? Z : -Z; } else { z = t * Z; x = k === 'e' ? X : -X; }
      }
      if (avoid.some(([x0, x1, z0, z1]) => x + ox > x0 - (o.flat ? 0 : w * 0.3) && x + ox < x1 + (o.flat ? 0 : w * 0.3) && z + oz > z0 && z + oz < z1)) continue;
      if (!o.flat && !o.ring && !o.y && out.some((p) => !p.flat && !p.air && Math.hypot(p.x - x, p.z - z) < Math.min(2.6, (p.w + w) * 0.3))) continue;
      out.push({ set, art, flat: !!o.flat, x, z, y: D.ground + (o.flat ? 0.02 + out.length * 0.00005 : o.y || 0), air: !!o.y, back: !!o.back, w, h, rot: o.flat ? rr(-0.5, 0.5) + (rnd() < 0.5 ? 0 : Math.PI) : 0, flip: rnd() < 0.5 && !/neon|laundry|lantern/.test(art), a: o.a || 1, sway: o.sway || 0, tint: o.tint !== undefined ? o.tint : D.tint }); break;
    }
  }
  return out;
}
function meshes(group, list, rect) {
  const by = {}; for (const p of list) (by[p.set + (p.flat ? '|f' : '|s')] ||= []).push(p);
  for (const [k, l] of Object.entries(by)) group.add(cards(k.split('|')[0], l, k.endsWith('f'), rect));
}
const ringPts = (R, n = 48, turn = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832 + turn; return [Math.cos(a) * R, Math.sin(a) * R, Math.cos(a), Math.sin(a)]; });

// Around a battle board (centre 0,0, half = half its width). Returns null for a map without scenery.
export function arenaScenery(theme, half) {
  const D = ARENA_INK[theme]; if (!D) return null;
  const g = new THREE.Group(); g.name = 'inkScenery';
  // Khemet's temple pool lies on the +x side: keep it clear
  const list = layout({ ...D, avoid: (D.avoid || []).map(([a, b, c, d]) => [half + a, half + b, c, d]) }, half, half, theme.length * 31 + Math.round(half * 7));
  meshes(g, list, [half + 0.35, half + 0.35, 0]);
  if (D.sea) {   // rooftops: a sea of cloud below instead of a ground
    const sea = new THREE.Mesh(new THREE.CircleGeometry(70, 40), new THREE.MeshBasicMaterial({ color: D.sea, fog: false })); sea.rotation.x = -Math.PI / 2; sea.position.y = -5; sea.renderOrder = -4; sea.userData.inked = true; g.add(sea);
  }
  if (D.backdrop) g.add(backdrop(D.backdrop, ringPts(half * 1.12 + 2.5), 15, 1.0, { y: D.ground, close: true, under: true, mist: D.mist }));
  return g;
}
// Around (and on the streets of) a walkable city. walk(ch) = can people walk on this glyph.
export function zoneScenery(zone, grid, walk) {
  const D = ZONE_INK[zone.theme]; if (!D) return null;
  const g = new THREE.Group(), W = zone.w, H = zone.h, rnd = seeded(zone.id.length * 97 + W), rr = (a, b) => a + rnd() * (b - a); g.name = 'inkScenery';
  const list = layout(D, W / 2, H / 2, zone.id.length * 53 + W, { ox: W / 2, oz: H / 2 }), base = { tint: D.tint, sway: 0 };
  const at = (x, z) => (grid[z] && grid[z][x]) || '#', size = (set, art, h) => { const [, , w, q] = INK_ART[set].items[art]; return h * w / q; };
  for (const [set, art, n, o] of D.floor || []) for (let i = 0, t = 0; i < n && t < 400; t++) {   // brush marks on the streets, only where all of it is street
    const x = Math.floor(rnd() * W), z = Math.floor(rnd() * H), h = rr(...o.h); if (![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => walk(at(x + a, z + b)) && at(x + a, z + b) !== '=' && at(x + a, z + b) !== 'H')) continue;
    list.push({ ...base, set, art, flat: true, x: x + 0.5 - W / 2, z: z + 0.5 - H / 2, y: 0.018 + i * 0.0002, w: size(set, art, h), h, rot: rr(0, 6.28), a: o.a, tint: o.tint !== undefined ? o.tint : D.tint }); i++;
  }
  for (const [set, art, n, o] of D.cells || []) for (let i = 0, t = 0; i < n && t < 600; t++) {
    const x = Math.floor(rnd() * W), z = Math.floor(rnd() * H); if (at(x, z) !== o.on || (o.edge && at(x, z - 1) === o.on)) continue; const h = rr(...o.h);
    list.push({ ...base, set, art, free: true, x: x + rr(0.2, 0.8) - W / 2, z: z + (o.edge ? 0.12 : 0.5) - H / 2, y: o.on === '~' ? -0.3 : 0, w: size(set, art, h), h, flip: rnd() < 0.5, a: 1, sway: o.sway || 0 }); i++;
  }
  meshes(g, list, [W / 2 + 0.1, H / 2 + 0.1, 0, 1]);
  if (D.backdrop) {   // upright behind each side; the sides between you and the camera are not drawn
    const X = W / 2, Z = H / 2, far = 4.5, e = 16;
    g.add(backdrop(D.backdrop, [[-X - far, Z + e, -1, 0], [-X - far, -Z - far, -1, 0]], 13, 0.1, { y: -1.2, tint: D.tint, shift: 0.1 }), backdrop(D.backdrop, [[-X - far, -Z - far, 0, -1], [X + e, -Z - far, 0, -1]], 13, 0.1, { y: -1.2, tint: D.tint }));
    g.add(backdrop(D.backdrop, [[X + e, -Z - e, 1, 0], [X + e, Z + e, 1, 0]], 13, 0.1, { y: -1.2, tint: D.tint }), backdrop(D.backdrop, [[X + e, Z + e, 0, 1], [-X - far, Z + e, 0, 1]], 13, 0.1, { y: -1.2, tint: D.tint }));
  }
  return g;
}
