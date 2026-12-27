// How Off Hours looks (v2.179, offHours.js has the layout), after Justin's bar picture: cracked plaster over brick, pipes along
// the wall, neon rain in the window, dark red leather, metal lamps on long cords. storyRoomsLook.js calls all of it:
// barRoom = the room you walk through, BAR_LOOK / barObstacle / barSurroundings = the same bar as a battlefield.
import * as THREE from '../vendor/three.module.min.js';
import { neonTexture, signMesh } from './storySigns.js';

const HALF = Math.PI / 2;
export function barRoom({ shell, planks, pane, put, BOX, CYL, CONE, ROCK, hash }) {
  return (zone, grid) => {
    const plaster = 0x8a6a58, under = 0x8a4a38, wood = 0x6a4028, dark = 0x2e1c18, red = 0x8a2430, red2 = 0x6e1a26, steel = 0x59636b, brass = 0xc89a4a;
    const win = (x, z) => x === 0 && z >= 5 && z <= 8;
    const R = shell(zone, grid, { wall: plaster, wall2: 0x5a352c, trim: 0x34211c, low: 0x4a2c26, void: 0x0a0709, door: 0x6a2a2c, door2: 0x4e1e22, tall: 3.2, floor: planks([0x5a3a28, 0x523424, 0x634230, 0x4a2e20]) }, win), { S, G, X, Z, lamps, pools } = R;
    const hang = (x, z, r = 2.4) => { put(S, CYL, X(x), 2.95, Z(z), 0.015, 0.9, 0.015, 0x18100e); put(S, CONE, X(x), 2.46, Z(z), 0.34, 0.3, 0.34, 0x3a4648); put(G, CYL, X(x), 2.3, Z(z), 0.2, 0.05, 0.2, 0xffe4ae); lamps.push({ x: X(x), y: 2.25, z: Z(z), color: 0xffb860, s: 1.5 }); pools.push({ x: X(x), z: Z(z), r, color: 0xffa850 }); };
    // the window with the street in it, its sill, a sign outside, the wash on the boards
    put(S, BOX, X(0.5), 0.45, Z(7), 1, 0.9, 4, plaster); put(S, BOX, X(0.5), 3.0, Z(7), 1, 0.4, 4, plaster); put(S, BOX, X(0.62), 0.94, Z(7), 1, 0.08, 4.1, dark); for (let i = 0; i <= 3; i++) put(S, BOX, X(0.98), 1.88, Z(5 + i * 1.333), 0.08, 1.86, 0.08, dark);
    pools.push({ x: X(2.6), z: Z(6), r: 2.0, color: 0x3a7ac8 }, { x: X(3.2), z: Z(8.2), r: 2.0, color: 0xc83a8a }); lamps.push({ x: X(1), y: 1.9, z: Z(6), color: 0x4aa8ff, s: 1.3 }, { x: X(1), y: 1.9, z: Z(8), color: 0xff5ab8, s: 1.3 });
    // where the plaster came off, posters, pipes
    const patch = (x, y, n) => { for (let i = 0; i < n; i++) put(S, BOX, X(x) + ((i % 4) - 1.5) * 0.27 + (i & 4 ? 0.12 : 0), y - Math.floor(i / 4) * 0.14, Z(1.02), 0.24, 0.11, 0.04, [under, 0x7a4232, 0x9a5a46][i % 3]); };
    patch(1.8, 2.5, 8); patch(5.2, 1.7, 9); patch(11.4, 2.7, 7); for (let i = 0; i < 9; i++) put(S, BOX, X(1.02), 2.4 - Math.floor(i / 3) * 0.14, Z(2.6 + (i % 3) * 0.27), 0.04, 0.11, 0.24, [under, 0x7a4232][i % 2]);
    for (const [y, r, c] of [[2.98, 0.09, 0x6d5a4c], [2.76, 0.05, 0x8a5a3a]]) put(S, CYL, X(9), y, Z(1.18), r, 16, r, c, 0, 0, null, HALF); put(S, CYL, X(4.7), 1.6, Z(1.16), 0.05, 2.6, 0.05, 0x8a5a3a);
    for (const [z, a, b] of [[3.6, 0x2a3a5a, 0xe0b04a], [9.6, 0x5a1f38, 0x58c8c8]]) { put(S, BOX, X(1.04), 1.9, Z(z), 0.03, 0.9, 0.64, a); put(S, BOX, X(1.06), 2.02, Z(z), 0.02, 0.3, 0.4, b); put(S, BOX, X(1.06), 1.62, Z(z), 0.02, 0.07, 0.48, 0xe8dcc0); }
    R.each((c, px, pz, x, z) => {
      if (c === 's') {   // the bottle wall, lit from behind
        put(S, BOX, px, 1.35, pz - 0.3, 1.02, 2.7, 0.3, dark); put(G, BOX, px, 1.75, pz - 0.14, 0.94, 1.5, 0.02, 0x8a4a20);
        for (let r = 0; r < 3; r++) { put(S, BOX, px, 1.0 + r * 0.55, pz + 0.02, 1.02, 0.05, 0.36, wood); for (let i = 0; i < 6; i++) { const h = 0.2 + hash(x * 6 + i, r) * 0.18, q = Math.floor(hash(x * 6 + i, r, 2) * 6), bx = px - 0.41 + i * 0.165; put(q < 3 ? G : S, CYL, bx, 1.03 + r * 0.55 + h / 2, pz + 0.04, 0.052, h, 0.052, [0xd08a3a, 0x3f9a78, 0xb85a4a, 0x2a4a3a, 0x6a3a20, 0xc8ccc8][q]); put(S, CYL, bx, 1.07 + r * 0.55 + h, pz + 0.04, 0.02, 0.09, 0.02, dark); } }
        put(S, BOX, px, 0.42, pz + 0.05, 1.02, 0.84, 0.5, wood);
      }
      if (c === 'k') { put(S, BOX, px, 0.5, pz, 1, 1.0, 0.7, 0x5a3022); put(S, BOX, px, 1.03, pz + 0.04, 1.06, 0.08, 0.94, 0x8a5634); put(S, BOX, px, 0.5, pz + 0.36, 0.8, 0.66, 0.04, 0x46241a); put(S, CYL, px, 0.18, pz + 0.48, 0.03, 1, 0.03, brass, 0, 0, null, HALF); if (x % 2) { put(S, CYL, px + 0.1, 1.16, pz + 0.1, 0.06, 0.16, 0.06, 0xd8c8a0); } else put(S, CYL, px - 0.2, 1.09, pz + 0.1, 0.12, 0.04, 0.12, 0xb8ac98); if (x === 7) { for (let i = 0; i < 3; i++) { put(S, CYL, px - 0.26 + i * 0.16, 1.26, pz - 0.14, 0.025, 0.36, 0.025, brass); put(S, BOX, px - 0.26 + i * 0.16, 1.46, pz - 0.08, 0.05, 0.12, 0.05, [red, 0x2f6a4a, 0xe8dcc0][i]); } } }
      if (c === 'b') { const back = z === 5 ? -1 : 1; put(S, BOX, px, 0.24, pz, 1, 0.48, 0.92, red2); put(S, BOX, px, 0.52, pz - back * 0.06, 0.98, 0.14, 0.76, red); put(S, BOX, px, 0.9, pz + back * 0.38, 1, 1.0, 0.2, red2); for (let i = 0; i < 3; i++) put(S, BOX, px - 0.33 + i * 0.33, 0.94, pz + back * 0.27, 0.27, 0.7, 0.07, red); put(S, BOX, px, 1.42, pz + back * 0.38, 1.02, 0.07, 0.26, wood); }
      if (c === 't') { const booth = x < 3; put(S, BOX, px, 0.66, pz, 1.0, 0.08, booth ? 1.0 : 0.9, wood); put(S, CYL, px, 0.32, pz, 0.07, 0.64, 0.07, dark); put(S, CYL, px, 0.03, pz, 0.26, 0.05, 0.26, dark); if (!booth || (x === 2 && z === 6)) { put(S, CYL, px + 0.16, 0.76, pz + 0.1, 0.055, 0.13, 0.055, 0xe0b878); put(S, CYL, px - 0.2, 0.72, pz - 0.16, 0.1, 0.03, 0.1, 0x3a4648); } }
      if (c === 'c') { const bar = z === 4, y = bar ? 0.72 : 0.46; put(S, CYL, px, y, pz, 0.21, 0.1, 0.21, red); put(S, CYL, px, y / 2, pz, 0.045, y, 0.045, steel); put(S, CYL, px, 0.03, pz, 0.2, 0.05, 0.2, steel); if (bar) put(S, CYL, px, 0.28, pz, 0.15, 0.03, 0.15, brass); }
      if (c === 'j') { put(S, BOX, px, 0.7, pz, 0.86, 1.4, 0.6, 0x5a2a22); put(S, CYL, px, 1.4, pz, 0.43, 0.6, 0.43, 0x5a2a22, 0, HALF); put(G, BOX, px, 1.36, pz + 0.31, 0.62, 0.42, 0.02, 0xffb060); put(S, BOX, px, 0.62, pz + 0.31, 0.6, 0.6, 0.02, dark); for (const s of [-0.38, 0.38]) put(G, BOX, px + s, 0.8, pz + 0.31, 0.06, 1.3, 0.03, 0xff5ab0); put(G, BOX, px, 0.98, pz + 0.33, 0.6, 0.05, 0.02, 0x5ae0ff); lamps.push({ x: px, y: 1.3, z: pz + 0.4, color: 0xff7ab0, s: 1.3 }); pools.push({ x: px, z: pz + 1, r: 1.5, color: 0xd84a8a }); }
      if (c === 'n') { put(S, BOX, px, 0.02, pz, 0.98, 0.06, 0.98, 0x3a2a24); if (x === 13) put(S, BOX, px - 0.48, 0.7, pz, 0.08, 1.4, 1, 0x4a2c26); }
      if (c === 'v') {   // the shelves you shoot at: ducks, rings, bottles
        put(S, BOX, px, 1.5, pz - 0.3, 1, 3.0, 0.24, 0x3a1c1e); put(S, BOX, px, 0.4, pz, 1, 0.8, 0.5, 0x4e2e22);
        for (let r = 0; r < 3; r++) { const y = 0.86 + r * 0.6; put(S, BOX, px, y, pz + 0.02, 1.02, 0.06, 0.34, 0x9a6a3c); for (let i = 0; i < 3; i++) { const bx = px - 0.32 + i * 0.32; if (r === 0) { put(S, ROCK, bx, y + 0.13, pz + 0.05, 0.13, 0.1, 0.07, 0xe0b83a); put(S, ROCK, bx + 0.1, y + 0.25, pz + 0.05, 0.06, 0.06, 0.05, 0xe0b83a); } if (r === 1) { put(S, CYL, bx, y + 0.17, pz + 0.05, 0.13, 0.04, 0.13, 0xf0e4d0, 0, HALF); put(S, CYL, bx, y + 0.17, pz + 0.07, 0.085, 0.04, 0.085, 0xb83a34, 0, HALF); put(S, CYL, bx, y + 0.17, pz + 0.09, 0.035, 0.04, 0.035, 0xf0e4d0, 0, HALF); } if (r === 2) { put(S, CYL, bx, y + 0.14, pz + 0.05, 0.06, 0.22, 0.06, [0x3f9a78, 0xc07a3a, 0x4a7aa0][i]); put(S, CYL, bx, y + 0.3, pz + 0.05, 0.02, 0.1, 0.02, dark); } } }
      }
      if (c === 'h') { put(S, BOX, px, 0.46, pz, 1, 0.92, 0.6, 0x5a3022); put(S, BOX, px, 0.95, pz, 1.04, 0.07, 0.78, 0x9a6a3c); put(S, BOX, px, 0.5, pz + 0.31, 0.9, 0.2, 0.03, [0xb83a34, 0xf0e4d0][x % 2]); if (x === 14 || x === 15) { put(S, BOX, px, 1.03, pz - 0.05, 0.08, 0.07, 0.66, 0x2a2e32, 0.2); put(S, BOX, px + 0.05, 1.03, pz + 0.24, 0.1, 0.1, 0.26, 0x7a4a2a, 0.2); } }
      if (c === 'x') { const k = hash(x, z) * 0.4; put(S, BOX, px, 0.27, pz, 0.72, 0.54, 0.66, 0x7a5434, k); put(S, BOX, px, 0.4, pz, 0.75, 0.07, 0.69, dark, k); if (x === 16) put(S, BOX, px, 0.72, pz, 0.56, 0.36, 0.5, 0x6a4628, -k); }
    });
    for (const [x, z, r] of [[7, 3.8, 2.6], [9.9, 3.8, 2.6], [7, 7.6, 2.4], [11.6, 8.2, 2.2], [2.3, 7, 1.9]]) hang(x, z, r);
    for (const x of [13.5, 15.5]) { put(G, BOX, X(x), 2.78, Z(1.5), 0.7, 0.07, 0.12, 0xfff0c8); lamps.push({ x: X(x), y: 2.7, z: Z(1.7), color: 0xffd890, s: 1.4 }); } pools.push({ x: X(15), z: Z(2.6), r: 2.4, color: 0xffc070 }, { x: X(15), z: Z(5.4), r: 2.0, color: 0xff9a50 });
    // the score board beside the gallery: chalk lines, too small to read from here
    put(S, BOX, X(11.2), 1.7, Z(1.06), 0.9, 1.1, 0.06, wood); put(S, BOX, X(11.2), 1.7, Z(1.1), 0.78, 0.98, 0.04, 0x1a2420); for (let i = 0; i < 4; i++) { put(S, BOX, X(11.05), 2.0 - i * 0.2, Z(1.13), 0.34, 0.05, 0.01, i ? 0xc8ccc0 : 0x7ff0ff); put(S, BOX, X(11.44), 2.0 - i * 0.2, Z(1.13), 0.16, 0.05, 0.01, i ? 0xc8ccc0 : 0x7ff0ff); }
    const neon = (t, c, x, y, w) => { const m = signMesh(neonTexture(t, c), w, w / 4, { transparent: true }); m.position.set(X(x), y, Z(1.3)); return m; };
    const fan = new THREE.Group(), F = new THREE.Mesh(BOX, new THREE.MeshLambertMaterial({ color: 0x9aa4a8 })), F2 = F.clone(); F.scale.set(0.62, 0.1, 0.03); F2.scale.set(0.1, 0.62, 0.03); fan.add(F, F2); fan.position.set(X(1.14), 2.55, Z(4.4)); fan.rotation.y = HALF;
    const city = R.done([pane('street', 4, 1.86, X(0.9), 1.88, Z(7), HALF), neon('OFF HOURS', '#ff6ad0', 8.5, 2.98, 2.6), neon('GALLERY', '#ffb040', 15, 3.12, 2), fan]);
    return { ...city, anim(t) { fan.children[0].rotation.z = fan.children[1].rotation.z = t * 3; } };
  };
}
export const BAR_ROOM_LOOK = { isoFog: [90, 160], clear: 0x0c0709, fog: 0x140c0e, hemi: [0xffd8b0, 0x4a2c34, 1.6], amb: [0x84605c, 1.1], sun: [0xffc890, 1.0], sunPos: [6, 13, 9], particles: { color: 0xffd0a0, fall: 0.05, opacity: 0.35, size: 0.028 } };
/* The sushi place in the Outskirts (v2.185, SUSHI_ZONE in rafiRoad.js): pale wood, blue cloth along the counter, red paper
   lanterns, plates everywhere, the wet neon street in the window. */
export const SUSHI_LOOK = { clear: 0x0b0a12, fog: 0x14121a, hemi: [0xffe6c4, 0x4a3840, 1.75], amb: [0x8a7468, 1.1], sun: [0xffdcae, 1.05] };
export function sushiRoom({ shell, planks, pane, put, BOX, CYL, CONE, ROCK, hash }) {
  return (zone, grid) => {
    const wood = 0xb98a58, dark = 0x4a3020, cream = 0xe6d6b8, blue = 0x2c4a7a, red = 0xc23a2e, fish = [0xf08a5a, 0xd8483a, 0xf6e0c0, 0xf0b83a];
    const win = (x, z) => x === 0 && z >= 3 && z <= 6;
    const R = shell(zone, grid, { wall: 0xc8b088, wall2: 0x7a5636, trim: dark, low: 0x5e4430, void: 0x08080c, door: 0x8a6038, door2: 0xd8c8a0, tall: 3, floor: planks([0x8a6844, 0x7e5e3c, 0x94724c, 0x745636]) }, win), { S, G, X, Z, lamps, pools } = R;
    put(S, BOX, X(0.5), 0.45, Z(5), 1, 0.9, 4, 0x7a5636); put(S, BOX, X(0.5), 2.85, Z(5), 1, 0.3, 4, 0xc8b088); for (let i = 0; i <= 4; i++) put(S, BOX, X(0.98), 1.8, Z(3 + i), 0.07, 1.8, 0.07, dark); put(S, BOX, X(0.98), 1.8, Z(5), 0.06, 0.06, 4, dark);
    pools.push({ x: X(2.2), z: Z(5), r: 1.8, color: 0x3a7ac8 });
    const lantern = (x, z, y = 2.35) => { put(S, CYL, X(x), y + 0.5, Z(z), 0.012, 0.6, 0.012, dark); put(G, ROCK, X(x), y, Z(z), 0.24, 0.28, 0.24, 0xff6a42); for (const k of [-0.27, 0.27]) put(S, CYL, X(x), y + k, Z(z), 0.13, 0.06, 0.13, dark); lamps.push({ x: X(x), y, z: Z(z), color: 0xff8a50, s: 1.3 }); pools.push({ x: X(x), z: Z(z), r: 1.9, color: 0xff9a58 }); };
    const plate = (x, y, z, n) => { put(S, CYL, x, y, z, 0.17, 0.025, 0.17, n % 2 ? 0xf2ece0 : 0x34507a); for (const k of [-0.06, 0.07]) { put(S, BOX, x + k, y + 0.04, z, 0.08, 0.06, 0.17, 0xfaf6ec); put(S, BOX, x + k, y + 0.085, z, 0.085, 0.03, 0.19, fish[(n + (k > 0 ? 1 : 0)) % 4]); } };
    // menu boards on the wall, blue cloth along the counter
    for (let i = 0; i < 8; i++) { put(S, BOX, X(2.3 + i * 0.85), 2.55, Z(1.03), 0.26, 0.66, 0.03, i % 3 ? cream : red); for (let j = 0; j < 3; j++) put(S, BOX, X(2.3 + i * 0.85), 2.74 - j * 0.18, Z(1.055), 0.1 + hash(i, j) * 0.06, 0.05, 0.02, i % 3 ? dark : cream); }
    for (let i = 0; i < 9; i++) { put(S, BOX, X(2.4 + i * 0.775), 0.76, Z(3.87), 0.73, 0.4, 0.03, blue); if (i % 2 === 0) put(S, CYL, X(2.4 + i * 0.775), 0.76, Z(3.9), 0.12, 0.02, 0.12, cream, 0, HALF); }
    R.each((c, px, pz, x) => {
      if (c === 's') { put(S, BOX, px, 0.46, pz, 1.02, 0.92, 0.6, dark); put(S, BOX, px, 0.95, pz, 1.04, 0.06, 0.66, wood); put(S, BOX, px, 1.6, pz - 0.3, 1.02, 0.05, 0.36, wood); for (let i = 0; i < 4; i++) { const k = hash(x * 4 + i, 1); put(S, CYL, px - 0.36 + i * 0.24, 1.72, pz - 0.28, 0.07, 0.16 + k * 0.12, 0.07, [cream, blue, 0x6a8a5a, 0x9a5a3a][Math.floor(k * 4)]); } if (x % 3 === 0) { put(S, CYL, px, 1.12, pz, 0.24, 0.28, 0.24, 0x8a6a3a); put(S, ROCK, px, 1.27, pz, 0.21, 0.08, 0.21, 0xfaf6ec); } }
      if (c === 'k') { put(S, BOX, px, 0.48, pz, 1, 0.96, 0.62, 0x9a6e42); for (let i = 0; i < 4; i++) put(S, BOX, px - 0.375 + i * 0.25, 0.48, pz + 0.32, 0.06, 0.9, 0.03, dark); put(S, BOX, px, 1.0, pz + 0.04, 1.04, 0.08, 0.9, wood); put(S, BOX, px, 1.12, pz - 0.26, 1, 0.2, 0.26, 0xbfd8dc); for (let i = 0; i < 3; i++) put(S, BOX, px - 0.3 + i * 0.3, 1.24, pz - 0.26, 0.2, 0.05, 0.16, fish[(x + i) % 4]); plate(px + (hash(x, 5) - 0.5) * 0.3, 1.06, pz + 0.2, x); if (x % 2) put(S, CYL, px - 0.36, 1.12, pz + 0.24, 0.05, 0.13, 0.05, 0x5a7a5a); }
      if (c === 'c') { put(S, CYL, px, 0.5, pz, 0.21, 0.1, 0.21, red); put(S, CYL, px, 0.26, pz, 0.06, 0.48, 0.06, dark); put(S, CYL, px, 0.03, pz, 0.18, 0.05, 0.18, dark); }
      if (c === 't') { put(S, BOX, px, 0.66, pz, 0.96, 0.08, 0.96, wood); put(S, BOX, px, 0.33, pz, 0.14, 0.64, 0.14, dark); plate(px - 0.2, 0.72, pz + 0.1, x); plate(px + 0.22, 0.72, pz - 0.14, x + 1); }
    });
    lantern(3.5, 4.4); lantern(7.5, 4.4); lantern(11.4, 2.2, 2.2); lantern(3.5, 6.6); lantern(8.5, 6.6);
    const sign = (t, x, w, o) => { const m = signMesh(neonTexture(t, '#ff6a5a'), w, w / 4, { transparent: true, ...o }); m.position.set(X(x), 2.8, Z(1.12)); return m; };   // S U S, and two dead letters
    return R.done([pane('street', 4, 1.8, X(0.9), 1.8, Z(5), HALF), sign('SUS', 10.2, 1.6), sign('HI', 11.1, 1.6, { color: 0x3a2624 })]);
  };
}
export const BAR_RADAR = { '.': '#4a3024', k: '#b87a40', s: '#8a5a30', b: '#a83440', v: '#e0b83a', h: '#c88a4a', n: '#2a1c18', j: '#ff7ab0' };

/* ------------------------------ as a battlefield ------------------------------ */
export const BAR_LOOK = {
  bg: 'radial-gradient(80% 60% at 50% 34%,#4a2428 0%,#1e1014 58%,#0a0608 100%)', keepBg: true,
  hemi: [0xffd8b4, 0x3a2226, 1.4], key: [0xffd4a0, 2.2], fill: [0xff9a40, 28], fillY: 2.4, rim: [0xff5ab0, 1.2], fog: [0x180e12, 20, 54], fogExp: [0x180e12, 0.011],
  tiles: { Water: 0x2f6a80, Forest: 0x5a6a48, Lava: 0x7a3a2a, Ice: 0x9cc8e6, Plains: 0x744a32 }, frame: true, frameColor: 0x34211c, baseColor: 0x201412, edge: 0x120a08, stone: 0x8a6a58, floor: 0x1a1012
};
// t = roomObstacle's own helpers
export function barObstacle({ mesh, box, cyl, flat, wood, lit, glow }, tall, alt, x, z) {
  if (tall) {   // a post with bottles round it and a lamp on top
    mesh(box(0.72, 0.9, 0.72), wood(0x5a3022), 0, 0.45, 0); mesh(box(0.86, 0.08, 0.86), wood(0x8a5634), 0, 0.92, 0); mesh(box(0.4, 1.4, 0.4), wood(0x3e241a), 0, 1.6, 0);
    for (let i = 0; i < 8; i++) { const a = i * 0.785; mesh(cyl(0.05, 0.05, 0.26, 8), lit([0xd08a3a, 0x3f9a78, 0xb85a4a][i % 3], 0.45), Math.cos(a) * 0.3, 1.1, Math.sin(a) * 0.3); }
    mesh(box(0.6, 0.1, 0.6), wood(0x8a5634), 0, 2.3, 0); return glow(0xffb860, 1.9, 1.5, 0.4, 0, 1.25, 0.2, x + z);
  }
  if (alt) {   // a round table, two glasses, a candle
    mesh(cyl(0.5, 0.5, 0.08, 18), wood(0x7a4a2e), 0, 0.6, 0); mesh(cyl(0.06, 0.08, 0.56), flat(0x2e1c18), 0, 0.3, 0); mesh(cyl(0.3, 0.32, 0.05), flat(0x2e1c18), 0, 0.03, 0);
    mesh(cyl(0.06, 0.05, 0.15, 10), lit(0xe0a050, 0.5), 0.24, 0.72, 0.1); mesh(cyl(0.06, 0.05, 0.15, 10), lit(0xe0a050, 0.5), -0.22, 0.72, -0.14); mesh(cyl(0.05, 0.05, 0.12, 8), lit(0xffd890), 0, 0.7, 0); return glow(0xffa850, 1.6, 1.6, 0.5, 0, 0.85, 0, x);
  }
  mesh(box(1.1, 0.42, 0.5), flat(0x6e1a26, 0.5), 0, 0.21, 0.1); mesh(box(1.06, 0.12, 0.5), flat(0x9a2a38, 0.45), 0, 0.46, 0.12); mesh(box(1.1, 0.95, 0.18), flat(0x7a1e2a, 0.45), 0, 0.5, -0.24); mesh(box(1.14, 0.07, 0.24), wood(0x5a3022), 0, 0.98, -0.24); return null;   // a booth seat
}
export function barSurroundings({ add, b, group, pane, glow, dust, MT, M, w, z, H, y0, top, anim }) {
  const ww = 3.6, wh = 2.2, wx = -w * 0.3, wy = 2.1, l = -w / 2, r = w / 2, a = wx - ww / 2, e = wx + ww / 2;
  add([b((l + a) / 2, y0 + H / 2, 0, a - l, H, 0.4), b((e + r) / 2, y0 + H / 2, 0, r - e, H, 0.4), b(wx, (y0 + wy - wh / 2) / 2, 0, ww, wy - wh / 2 - y0, 0.4), b(wx, (top + wy + wh / 2) / 2, 0, ww, top - wy - wh / 2, 0.4)], MT('sandstone', 0x94705c, 0.95)); group.add(pane('street', ww, wh, wx, wy, z - 0.1));
  add([b(0, y0 + 0.55, 0.24, w, 1.1, 0.1), b(0, top, 0, w + 0.2, 0.16, 0.6), b(a, wy, 0.16, 0.1, wh, 0.1), b(wx, wy, 0.16, 0.08, wh, 0.1), b(e, wy, 0.16, 0.1, wh, 0.1), b(wx, wy - wh / 2, 0.2, ww, 0.1, 0.3)], MT('wood', 0x4a2c24, 0.9));
  const x0 = w * 0.12, sh = [], bo = [[], [], []]; for (let i = 0; i < 3; i++) { sh.push(b(x0, 1.2 + i * 0.8, 0.45, 3.8, 0.08, 0.5)); for (let k = 0; k < 13; k++) bo[(k * 5 + i) % 3].push(b(x0 - 1.75 + k * 0.29, 1.42 + i * 0.8 + ((k * 7 + i) % 3) * 0.04, 0.45, 0.13, 0.34 + ((k * 7 + i) % 3) * 0.08, 0.13)); } add(sh, MT('wood', 0x8a5634, 0.9)); bo.forEach((q, i) => add(q, M([0xd08a3a, 0x3f9a78, 0xb85a4a][i], 0.3, 0, [0xd08a3a, 0x3f9a78, 0xb85a4a][i], 0.35)));
  add([b(x0, 0.2, 1.0, 4.4, 1.3, 0.7), b(x0, 0.88, 1.0, 4.6, 0.1, 0.9)], MT('wood', 0x5a3022, 0.85)); add([b(0, 3.62, 0.34, w, 0.16, 0.16), b(0, 3.35, 0.32, w, 0.09, 0.09)], M(0x6d5a4c, 0.7, 0.2));
  const gx = w * 0.4, tg = []; for (let i = 0; i < 6; i++) tg.push(b(gx - 0.5 + (i % 3) * 0.5, 1.6 + Math.floor(i / 3) * 0.8, 0.4, 0.3, 0.3, 0.05, 0)); add([b(gx, 1.9, 0.25, 1.9, 2.4, 0.1)], M(0x3a1c1e, 0.9)); add(tg, M(0xe0b83a, 0.5));
  for (const [t, c, x, y, s] of [['OFF HOURS', '#ff6ad0', x0, 3.9, 3.2], ['GALLERY', '#ffb040', gx, 3.35, 1.8]]) { const n = signMesh(neonTexture(t, c), s, s / 4, { transparent: true }); n.position.set(x, y, z + 0.6); group.add(n); }
  glow(0xff5ac8, x0, 3.7, 0.9, 3.4, 0.4); glow(0x4aa8ff, wx, wy, 0.4, 3.4, 0.35); for (const s of [-1, 1]) { const q = glow(0xffb860, s * w * 0.42, 2.2, 1.6, 2.4, 0.5); anim.push((t) => { q.material.opacity = 0.45 + 0.05 * Math.sin(t * 1.7 + s); }); } dust(30, 0xffd0a0, 0.05);
}
