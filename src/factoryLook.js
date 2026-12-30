// The old factory in the South, after Justin's five layout pictures (2026-12-30, /mnt/project-files/south-factory/refs/): the yard with
// its canal, the dock under it, the roofs, the machine hall, the foundry. southFactory.js has the maps, people, fights and words.
//
// Every wall and machine is written once and used twice: `factoryLooks` = the places you walk through (explore.js),
// factorySurroundings = the same walls around the same place as a battlefield (storyArenas.js). A place is
//   WALLS[id](D, len, side)   one wall seen from the inside, centred on x = 0, its foot at z = 0, everything behind it at z < 0
//   PROP[glyph](D, x, z, ..)  one thing on the floor, see the glyph list in southFactory.js
// D (`pen` below) draws into one merged mesh, so a whole wall costs the phone two or three draw calls.
import * as THREE from '../vendor/three.module.min.js';

export const FACTORY_IDS = ['facYard', 'facDock', 'facRoofs', 'facHall', 'facFoundry'];
export const isFactory = (theme) => FACTORY_IDS.includes(theme);

const C = {
  brick: [0x7a4334, 0x6c3a2c, 0x844b3a, 0x643628], brickD: 0x4a2a22, stone: [0x6e675e, 0x78716a, 0x645e56], stoneD: 0x4a453f, slate: [0x343a42, 0x3d444c, 0x2d333a],
  iron: 0x22252a, ironL: 0x59616a, rust: [0x8a4c2e, 0x74402a, 0x9c5c38], brass: 0xb88a42, copper: 0xa8603c, wood: [0x6e5134, 0x5e4429, 0x7c5d3e], coal: 0x17181b,
  warm: 0xffbe62, amber: 0xff9a34, molten: [0xf2600e, 0xff7816, 0xe04c0a], hot: 0xffe08a, water: [0x22383c, 0x263e42, 0x1e3236], glint: 0x7f989c,
  cob: [0x544f4a, 0x5b554e, 0x4d4844, 0x605a52], lead: [0x565c63, 0x4e545b, 0x5e646b], plate: [0x4c5158, 0x454a51, 0x545a61]
};
const HALF = Math.PI / 2;
let KIT = null;   // explore.js hands its merged-geometry kit over once, at load

// Draws in the frame it was last moved to: at(x, z, turn). `turn` is about the vertical axis only.
function pen(kit) {
  const { Merge, put, BOX, CYL, CONE, ROCK, QUAD, PRISM, hash } = kit, S = new Merge(), G = new Merge();
  let ox = 0, oz = 0, ry0 = 0, c = 1, s = 0;
  const part = (m, geo, x, y, z, sx, sy, sz, col, ry = 0, rz = 0) => put(m, geo, ox + x * c + z * s, y, oz - x * s + z * c, sx, sy, sz, col, ry + ry0, 0, null, rz);
  const D = {
    S, G, hash, lamps: [], pools: [], smoke: [], spins: [], drips: [],
    at(x = 0, z = 0, turn = 0) { ox = x; oz = z; ry0 = turn; c = Math.cos(turn); s = Math.sin(turn); return D; },
    to: (x, z) => [ox + x * c + z * s, oz - x * s + z * c],
    box: (x, y, z, w, h, d, col, ry, rz) => part(S, BOX, x, y, z, w, h, d, col, ry, rz),
    glow: (x, y, z, w, h, d, col, ry, rz) => part(G, BOX, x, y, z, w, h, d, col, ry, rz),
    floor: (x, z, w, d, col, y = 0.012) => part(S, QUAD, x, y, z, w, 1, d, col),
    lava: (x, z, s, col, y) => part(G, QUAD, x, y, z, s, 1, s, col, s < 1 ? x * 5 : 0),
    cyl: (x, y, z, r, h, col, r2 = r) => part(S, CYL, x, y, z, r, h, r2, col),
    // lying cylinders: along X, or facing you (along Z)
    pipe: (x, y, z, r, len, col, m = S) => part(m, CYL, x, y, z, r, len, r, col, 0, HALF),
    disc: (x, y, z, r, t, col, m = S) => part(m, CYL, x, y, z, r, t, r, col, HALF, HALF),
    cone: (x, y, z, r, h, col, m = S) => part(m, CONE, x, y, z, r, h, r, col),
    rock: (x, y, z, r, col, m = S, k = 1) => part(m, ROCK, x, y, z, r, r * k, r, col, x * 3 + z),
    roof: (x, y, z, w, h, d, col, ry = 0) => part(S, PRISM, x, y, z, w, h, d, col, ry),
    light(x, y, z, r = 1.8, color = 0xffa850, size = 1) { const [px, pz] = D.to(x, z); D.lamps.push({ x: px, y, z: pz, color, s: size }); if (r) D.pools.push({ x: px, z: pz, r, color }); },
    pool(x, z, r = 1.8, color = 0xffa850) { const [px, pz] = D.to(x, z); D.pools.push({ x: px, z: pz, r, color }); },
    puff(x, y, z, k = 1) { const [px, pz] = D.to(x, z); D.smoke.push([px, y, pz, k]); },
    // a turning gear, drawn by itself: facing you, or lying flat
    spin(x, y, z, r, color, speed = 0.4, flat = false) { const [px, pz] = D.to(x, z); D.spins.push({ x: px, y, z: pz, r, color, speed, flat, turn: ry0 }); }
  };
  return D;
}

/* ------------------------------ parts ------------------------------ */
// An arched window with bars; `lit` = the light is on behind it.
function arch(D, x, y, z, w, h, lit, col = C.warm) {
  D.box(x, y, z, w + 0.24, h, 0.1, C.stoneD); D.disc(x, y + h / 2, z, w / 2 + 0.12, 0.1, C.stoneD);
  const m = lit ? D.glow : D.box, c = lit ? col : 0x1c2228; m(x, y, z + 0.05, w, h, 0.06, c); D.disc(x, y + h / 2, z + 0.05, w / 2, 0.06, c, lit ? D.G : D.S);
  for (let i = 1; i < 4; i++) D.box(x - w / 2 + (i * w) / 4, y + 0.08, z + 0.1, 0.04, h + w * 0.34, 0.04, C.iron); for (let i = 0; i < 3; i++) D.box(x, y - h * 0.34 + i * h * 0.36, z + 0.1, w, 0.04, 0.04, C.iron);
}
function courses(D, x, y0, z, len, h, n = 1) { for (let i = 0; i < len * h * n; i++) D.box(x - len / 2 + 0.3 + D.hash(i, len, 1) * (len - 0.6), y0 + D.hash(i, len, 2) * h, z, 0.34, 0.12, 0.03, C.brick[i % 4]); }
function lamp(D, x, z, h = 2.7, pool = 2.5) {   // a gas lamp on a post
  D.cyl(x, 0.12, z, 0.16, 0.24, C.iron); D.cyl(x, h / 2, z, 0.05, h, C.iron); D.box(x, h - 0.32, z, 0.5, 0.05, 0.05, C.iron);
  D.glow(x, h + 0.14, z, 0.2, 0.3, 0.2, 0xffe2a0); D.cone(x, h + 0.42, z, 0.24, 0.22, C.iron); D.light(x, h + 0.14, z, 0, 0xffb45a, 1.2); D.pool(x, z + 0.1, pool);
}
function wallLamp(D, x, y, z) { D.box(x, y + 0.16, z + 0.14, 0.05, 0.05, 0.3, C.iron); D.glow(x, y, z + 0.26, 0.16, 0.24, 0.16, 0xffe2a0); D.box(x, y + 0.15, z + 0.26, 0.24, 0.05, 0.24, C.iron); D.light(x, y, z + 0.34, 0, 0xffb45a, 1.1); D.pool(x, z + 0.9, 1.9); }
function rail(D, x, y, z, len, turned = false, h = 0.62, col = C.ironL) {   // an iron railing, along x or along z
  for (const k of [1, 0.52]) turned ? D.box(x, y + h * k, z, 0.05, 0.05, len, col) : D.box(x, y + h * k, z, len, 0.05, 0.05, col);
  for (let n = Math.max(1, Math.round(len)), i = 0; i <= n; i++) { const o = -len / 2 + (i * len) / n; D.box(x + (turned ? 0 : o), y + h / 2, z + (turned ? o : 0), 0.06, h, 0.06, col); }
}
function chain(D, x, y0, y1, z) { for (let y = y0, i = 0; y < y1; y += 0.16, i++) D.box(x, y, z, i % 2 ? 0.05 : 0.12, 0.14, i % 2 ? 0.12 : 0.05, C.ironL); }
function crate(D, x, z, k = 0, s = 0.76, y = 0) { const c = C.wood[k % 3], t = (D.hash(x, z, k) - 0.5) * 0.4; D.box(x, y + s * 0.43, z, s, s * 0.86, s, c, t); for (const h of [0.08, 0.78]) D.box(x, y + s * h, z, s * 1.05, s * 0.1, s * 1.05, 0x4a3522, t); }
function barrel(D, x, z, k = 0) { D.cyl(x, 0.38, z, 0.28, 0.76, k % 2 ? C.wood[1] : C.rust[k % 3]); for (const y of [0.18, 0.56]) D.cyl(x, y, z, 0.295, 0.06, C.iron); }
function stack(D, x, z, h, r = 0.6) {   // a factory chimney
  for (let i = 0; i < 5; i++) D.cyl(x, h * (i + 0.5) / 5, z, r * (1.1 - i * 0.07), h / 5 + 0.02, C.brick[i % 4]); D.cyl(x, h - 0.1, z, r * 0.96, 0.24, C.brickD); D.cyl(x, h - 0.7, z, r * 0.9, 0.12, C.stoneD); D.puff(x, h + 0.2, z, 1.5);
}
function tank(D, x, z, y = 0, k = 1) {   // a water tower on legs
  for (const a of [-0.55, 0.55]) for (const b of [-0.55, 0.55]) D.box(x + a * k, y + 0.7 * k, z + b * k, 0.1, 1.4 * k, 0.1, C.iron);
  for (const a of [-0.55, 0.55]) { D.box(x + a * k, y + 0.7 * k, z, 0.05, 0.05, 1.1 * k, C.iron); D.box(x, y + 0.7 * k, z + a * k, 1.1 * k, 0.05, 0.05, C.iron); }
  D.box(x, y + 1.42 * k, z, 1.5 * k, 0.1, 1.5 * k, C.wood[1]); D.cyl(x, y + 2.15 * k, z, 0.8 * k, 1.4 * k, C.wood[0]); for (const b of [1.75, 2.3, 2.7]) D.cyl(x, y + b * k, z, 0.83 * k, 0.07, C.iron); D.cone(x, y + 3.2 * k, z, 0.95 * k, 0.72 * k, C.slate[0]);
}
function boiler(D, x, z, h = 2.5, r = 0.85) {   // a standing boiler, fire in its mouth
  D.cyl(x, 0.14, z, r * 1.14, 0.28, C.brickD); D.cyl(x, h / 2 + 0.1, z, r, h, C.rust[1]); for (const k of [0.3, 0.62, 0.94]) D.cyl(x, h * k + 0.1, z, r * 1.04, 0.09, C.iron); D.cone(x, h + 0.36, z, r * 0.98, 0.55, C.rust[0]); D.cyl(x, h + 1.0, z, 0.16, 1.2, C.iron);
  D.box(x, 0.72, z + r * 0.92, 0.72, 0.62, 0.18, C.iron); D.glow(x, 0.72, z + r * 0.92 + 0.08, 0.52, 0.42, 0.06, C.amber); D.glow(x, 0.62, z + r * 0.92 + 0.1, 0.34, 0.2, 0.06, C.hot); D.disc(x + 0.1, 1.62, z + r * 0.96, 0.17, 0.08, C.brass); D.disc(x + 0.1, 1.62, z + r * 0.99, 0.12, 0.08, 0xe8dcc0);
  D.light(x, 0.7, z + r + 0.2, 2.0, 0xff8a34, 1.5);
}
function engine(D, x, z, w = 1.9, d = 0.9) {   // a steam engine: bed, cylinder, flywheel
  D.box(x, 0.16, z, w, 0.32, d, C.ironL); D.pipe(x - w * 0.16, 0.62, z, 0.27, w * 0.56, C.plate[2]); for (const a of [-0.42, 0.1]) D.pipe(x + a * w, 0.62, z, 0.3, 0.07, C.brass); D.box(x + w * 0.24, 0.56, z, 0.3, 0.12, 0.12, C.brass); D.box(x - w * 0.16, 0.98, z, 0.3, 0.16, 0.3, C.iron); D.cyl(x - w * 0.16, 1.2, z, 0.07, 0.4, C.brass);
  D.spin(x + w * 0.4, 0.72, z + d * 0.3, 0.52, C.ironL, 1.6);
}
function gearBench(D, x, z) { D.box(x, 0.2, z, 0.8, 0.4, 0.8, C.ironL); D.cyl(x, 0.5, z, 0.12, 0.3, C.brass); D.spin(x, 0.62, z, 0.44, C.rust[2], 0.7, true); }

/* ------------------------------ the five walls ------------------------------ */
const WALLS = {
  // The factory from outside: arched windows with the furnaces behind them, a loading platform under a tin roof, a hoist.
  facYard(D, len, side) {
    const front = side === 'n', h = front ? 5.4 : 3.6; D.box(0, h / 2, -1.5, len, h, 3, C.brick[1]); D.box(0, 0.25, 0.02, len, 0.5, 0.12, C.stoneD); D.box(0, h - 0.6, 0.03, len, 0.16, 0.14, C.stone[0]); D.box(0, h + 0.1, -1.45, len + 0.1, 0.24, 3.2, C.stoneD); courses(D, 0, 0.7, 0.01, len, h - 1.6, 0.9);
    const n = Math.max(2, Math.round(len / 3.1)), w = len / n; for (let i = 0; i <= n; i++) D.box(-len / 2 + i * w, h / 2, 0.08, 0.42, h, 0.22, C.brick[2]);
    for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * w, door = front && Math.abs(x) < w; arch(D, x, front ? 3.05 : 1.9, 0.06, 1.3, 1.2, D.hash(i, len) > 0.22); if (door) { D.box(x, 1.05, 0.08, 1.9, 2.1, 0.08, C.iron); for (let k = 0; k < 5; k++) D.box(x - 0.72 + k * 0.36, 1.05, 0.13, 0.32, 2.0, 0.05, C.wood[k % 3]); D.box(x, 2.16, 0.16, 2.3, 0.08, 0.08, C.ironL); } else if (front) { D.box(x, 1.05, 0.06, 1.0, 0.9, 0.08, C.stoneD); D.glow(x, 1.05, 0.1, 0.8, 0.7, 0.05, 0xf0943c); D.box(x, 1.05, 0.14, 0.05, 0.7, 0.03, C.iron); D.box(x, 1.05, 0.14, 0.8, 0.05, 0.03, C.iron); } D.pool(x, 1.3, 2.1, 0xff9a40); }
    if (!front) { D.pipe(0, h + 0.45, -0.6, 0.12, len, C.rust[0]); return; }
    for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * w; D.box(x, h + 0.75, -1.9, w * 0.94, 0.1, 1.9, C.slate[i % 3], 0, 0.42); D.glow(x + w * 0.4, h + 0.62, -1.9, 0.05, 0.74, 1.7, 0xd88a40); }   // saw-tooth roof
    stack(D, -len * 0.3, -2.2, h + 5.2, 0.75); stack(D, len * 0.24, -2.4, h + 6.4, 0.85); stack(D, len * 0.42, -1.9, h + 3.6, 0.55);
    const px = len * 0.06, pw = Math.min(11, len * 0.44); D.box(px, 2.78, 0.95, pw, 0.09, 2.1, C.slate[1]); D.box(px, 2.7, 1.95, pw, 0.16, 0.07, C.iron); for (let i = 0; i <= 3; i++) { const x = px - pw / 2 + 0.2 + (i * (pw - 0.4)) / 3; D.box(x, 1.36, 1.9, 0.12, 2.72, 0.12, C.iron); D.box(x, 2.5, 1.62, 0.07, 0.6, 0.07, C.iron); if (i < 3) { D.glow(x + (pw - 0.4) / 6, 2.5, 1.0, 0.26, 0.18, 0.26, 0xffe2a0); D.light(x + (pw - 0.4) / 6, 2.46, 1.0, 0, 0xffb45a, 1.3); D.pool(x + (pw - 0.4) / 6, 1.3, 2.4); } }
    const hx = px + pw / 2 + 1.1; D.box(hx, 4.5, 1.0, 0.18, 0.2, 2.2, C.iron); D.box(hx, 4.05, 0.55, 0.1, 1.0, 0.1, C.iron); chain(D, hx, 2.2, 4.4, 1.9); D.box(hx, 2.0, 1.9, 0.6, 0.5, 0.6, C.wood[0]); D.box(hx, 2.0, 1.9, 0.64, 0.08, 0.64, C.iron);
  },
  // Under the yard: brick vaults, a tunnel in every second arch, pipes along the top.
  facDock(D, len) {
    const h = 4.4, n = Math.max(2, Math.round(len / 3.6)), w = len / n; D.box(0, h / 2, -1.2, len, h, 2.4, C.brick[3]); courses(D, 0, 0.4, 0.01, len, h - 0.8, 0.9); D.box(0, 0.2, 0.05, len, 0.4, 0.16, C.stoneD); D.box(0, h - 0.5, 0.05, len, 0.14, 0.2, C.stone[0]);
    for (let i = 0; i < n; i++) {
      const x = -len / 2 + (i + 0.5) * w, deep = (i + Math.round(len)) % 2 === 0; D.box(x, 1.25, 0.04, w * 0.62, 2.5, 0.12, C.stone[1]); D.disc(x, 2.5, 0.04, w * 0.31, 0.12, C.stone[1]); D.box(x, 1.25, 0.09, w * 0.5, 2.5, 0.1, 0x15110f); D.disc(x, 2.5, 0.09, w * 0.25, 0.1, 0x15110f);
      if (deep) { for (let k = 0; k < 5; k++) D.box(x - w * 0.2 + k * w * 0.1, 1.5, 0.17, 0.05, 3.0, 0.05, C.ironL); for (const y of [0.7, 1.6, 2.4]) D.box(x, y, 0.17, w * 0.5, 0.05, 0.05, C.ironL); D.glow(x, 1.1, 0.13, w * 0.16, 1.3, 0.04, 0x8a4a22); }
      else { for (let k = 0; k < 4; k++) D.box(x - w * 0.17 + k * w * 0.113, 1.2, 0.16, w * 0.105, 2.3, 0.05, C.wood[k % 3]); D.box(x, 1.7, 0.2, w * 0.46, 0.09, 0.05, C.iron); D.box(x, 0.7, 0.2, w * 0.46, 0.09, 0.05, C.iron); }
    }
    for (let i = 0; i <= n; i++) { const x = -len / 2 + i * w; D.box(x, h / 2, 0.16, 0.6, h, 0.34, C.brick[i % 4]); D.box(x, h - 0.9, 0.2, 0.78, 0.22, 0.46, C.stone[0]); if (i % 2 === 0 && i && i < n) wallLamp(D, x, 2.4, 0.34); }
    D.pipe(0, h - 0.15, 0.34, 0.13, len, C.copper); D.pipe(0, h - 0.5, 0.42, 0.09, len, C.ironL); for (let i = 0; i < len / 2.4; i++) D.pipe(-len / 2 + 1 + i * 2.4, h - 0.15, 0.34, 0.17, 0.14, C.brass);
    for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * w; D.box(x, h + 0.3, -0.5, 0.5, 0.6, 1.9, C.brick[2]); }
  },
  // No walls up here: the next roofs, a street of fog far below, chimneys and towers against the sky.
  facRoofs(D, len) {
    const n = Math.max(3, Math.round(len / 4)), w = len / n;
    for (let i = 0; i < n; i++) {
      const x = -len / 2 + (i + 0.5) * w, k = D.hash(i, len, 4), top = -0.9 + k * 1.3, z = -2.6 - D.hash(i, 3) * 0.8, W = w * 0.82; D.box(x, top - 4, z, W, 8, 3.4, C.brick[i % 4]); D.box(x, top + 0.08, z, W + 0.2, 0.2, 3.6, C.stoneD);
      for (const y of [top - 1.1, top - 2.5]) for (let q = 0; q < 3; q++) { const lit = D.hash(i * 5 + q, y) > 0.5; (lit ? D.glow : D.box)(x - W * 0.3 + q * W * 0.3, y, z + 1.72, 0.44, 0.7, 0.05, lit ? C.warm : 0x1c2026); }
      if (k > 0.66) tank(D, x, z, top, 0.95); else if (k > 0.36) stack(D, x - 0.4, z - 0.4, top + 3.4 + k * 3, 0.42); else { D.roof(x, top + 0.18, z, W * 0.7, 0.8, 2.2, C.slate[i % 3]); D.glow(x, top + 0.5, z + 0.62, W * 0.5, 0.34, 0.05, 0xffc870); }
    }
    for (let i = 0; i < n + 2; i++) { const x = -len / 2 - 2 + i * (len + 4) / (n + 1), h = 5 + D.hash(i, 9) * 5; stack(D, x, -7 - D.hash(i, 8) * 3, h - 2, 0.6); }
  },
  // Two floors: boilers and pipes below, an iron gallery with stairs above them, tall windows, gears as big as doors.
  facHall(D, len, side) {
    const h = 5.6, g = 2.7, n = Math.max(2, Math.round(len / 3.4)), w = len / n; D.box(0, h / 2, -1.5, len, h, 1.6, C.brick[1]); courses(D, 0, 0.4, -0.69, len, h - 1, 0.6); for (let i = 0; i <= n; i++) D.box(-len / 2 + i * w, h / 2, -0.6, 0.5, h, 0.4, C.brick[2]); D.box(0, h + 0.05, -1.4, len, 0.2, 1.9, C.stoneD);
    for (let i = 0; i < n; i++) arch(D, -len / 2 + (i + 0.5) * w, 4.0, -0.66, 1.4, 0.9, true, i % 2 ? 0x9ab8c8 : 0xffc27a);
    D.box(0, g, -0.1, len, 0.12, 1.3, C.rust[1]); for (let i = 0; i < len / 0.5; i++) D.box(-len / 2 + 0.25 + i * 0.5, g + 0.065, -0.1, 0.06, 0.02, 1.2, C.iron); D.box(0, g - 0.1, 0.54, len, 0.22, 0.08, C.iron); rail(D, 0, g + 0.06, 0.52, len - 0.1); for (let i = 0; i <= n; i++) { const x = -len / 2 + i * w; D.box(x, g / 2, 0.42, 0.13, g, 0.13, C.iron); }
    for (let i = 0; i < n; i++) { const x = -len / 2 + (i + 0.5) * w; if (i % 2 === (side === 'n' ? 0 : 1)) boiler(D, x, -0.3, 1.9, 0.62); else { D.spin(x - 0.4, 1.25, 0.1, 1.05, C.rust[2], 0.35); D.spin(x + 0.85, 1.9, 0.14, 0.6, C.brass, -0.62); D.box(x, 0.3, 0, 1.9, 0.6, 0.5, C.ironL); } }
    if (side === 'n') { const x0 = len / 2 - w * 1.5 - 1.2; for (let i = 0; i < 9; i++) D.box(x0 + i * 0.28, g - 0.12 - i * 0.3, 0.98, 0.3, 0.07, 0.7, C.rust[2]); D.box(x0 + 1.15, g / 2, 1.34, 3.55, 0.07, 0.07, C.iron, 0, -0.82); D.box(x0 + 1.15, g / 2 + 0.62, 1.34, 3.55, 0.05, 0.05, C.ironL, 0, -0.82); }
    D.pipe(0, h - 0.5, -0.3, 0.17, len, C.copper); D.pipe(0, h - 0.95, -0.36, 0.11, len, C.ironL); for (let i = 0; i < n; i++) D.cyl(-len / 2 + (i + 0.5) * w + 0.9, (h + g) / 2 - 0.2, -0.34, 0.09, h - g - 0.4, C.copper);
  },
  // Furnaces left and right, and between them the vault door nobody has opened yet.
  facFoundry(D, len, side) {
    const h = 5.4, n = Math.max(3, Math.round(len / 3.2)) | 1, w = len / n; D.box(0, h / 2, -1.2, len, h, 2.2, C.brick[3]); courses(D, 0, 0.4, -0.09, len, h - 0.9, 0.9); D.box(0, h + 0.06, -1.1, len, 0.22, 2.5, C.stoneD); D.box(0, h - 0.7, 0, len, 0.16, 0.24, C.stone[0]);
    for (let i = 0; i < n; i++) {
      const x = -len / 2 + (i + 0.5) * w, mid = i === (n - 1) / 2;
      if (mid && side === 'n') { vault(D, x, 0); continue; }
      D.box(x, 1.3, 0.04, w * 0.72, 2.6, 0.3, C.stone[2]); D.disc(x, 2.6, 0.04, w * 0.36, 0.3, C.stone[2]); D.glow(x, 0.95, 0.18, w * 0.46, 1.2, 0.08, C.molten[1]); D.disc(x, 1.55, 0.18, w * 0.23, 0.08, C.molten[1], D.G); D.glow(x, 0.65, 0.22, w * 0.3, 0.6, 0.06, C.hot);
      for (let k = 0; k < 4; k++) D.box(x - w * 0.18 + k * w * 0.12, 1.0, 0.27, 0.06, 1.5, 0.05, C.iron); D.box(x, 0.3, 0.3, w * 0.6, 0.12, 0.4, C.iron); D.light(x, 1.0, 0.6, 2.7, 0xff7a26, 2.2); D.cyl(x, h - 0.3, 0.1, 0.3, 1.8, C.rust[0]);
    }
    for (let i = 0; i <= n; i++) { const x = -len / 2 + i * w; D.box(x, h / 2, 0.14, 0.62, h, 0.42, C.brick[i % 4]); D.box(x, h - 1.0, 0.18, 0.8, 0.24, 0.52, C.stone[0]); D.box(x, 0.3, 0.18, 0.8, 0.6, 0.52, C.stoneD); }
    D.pipe(0, h + 0.4, -0.3, 0.2, len, C.rust[0]);
  }
};
// The big round door: bolts, spokes, a wheel. What is behind it is the next chapter (southFactory.js).
function vault(D, x, z) {
  D.box(x, 1.75, z + 0.08, 3.5, 3.6, 0.34, C.stoneD); D.box(x, 3.72, z + 0.1, 3.9, 0.34, 0.5, C.stone[0]); D.disc(x, 1.75, z + 0.24, 1.62, 0.24, C.iron); D.disc(x, 1.75, z + 0.36, 1.42, 0.24, C.plate[2]); D.disc(x, 1.75, z + 0.46, 1.02, 0.22, C.rust[1]); D.disc(x, 1.75, z + 0.56, 0.34, 0.24, C.brass);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; D.disc(x + Math.cos(a) * 1.22, 1.75 + Math.sin(a) * 1.22, z + 0.5, 0.09, 0.12, C.brass); } for (let i = 0; i < 3; i++) D.box(x, 1.75, z + 0.68, 1.7, 0.1, 0.09, C.ironL, 0, i * Math.PI / 3);
  for (const y of [0.9, 2.6]) D.box(x - 1.62, y, z + 0.4, 0.4, 0.42, 0.3, C.ironL); for (const s of [-1, 1]) { D.glow(x + s * 1.98, 2.5, z + 0.3, 0.16, 0.24, 0.12, 0xff4a2a); D.light(x + s * 1.98, 2.5, z + 0.5, 1.6, 0xff4a2a, 1.2); }
}

/* ------------------------------ what stands on the floor ------------------------------ */
// PROP[glyph](D, x, z, { at, gx, gz, h }): x, z = centre of the cell. Things bigger than a cell are drawn from their top left one.
const first = (o, c) => o.at(o.gx - 1, o.gz) !== c && o.at(o.gx, o.gz - 1) !== c;
const PROP = {
  x: (D, x, z, o) => { crate(D, x, z, o.gx); if (o.h > 0.5) crate(D, x + 0.08, z - 0.06, o.gz, 0.5, 0.67); },
  b: (D, x, z, o) => { barrel(D, x - 0.12, z, o.gx); if (o.h > 0.6) { D.pipe(x + 0.3, 0.2, z + 0.3, 0.19, 0.5, C.wood[0]); } },
  L: (D, x, z) => lamp(D, x, z),
  W: (D, x, z) => { D.box(x, 0.3, z, 1, 0.6, 1, C.brick[3]); D.box(x, 0.64, z, 1.04, 0.1, 1.04, C.stone[2]); },
  p: (D, x, z, o) => { D.box(x, 1.7, z, 0.72, 3.4, 0.72, C.brick[(o.gx + o.gz) % 4]); D.box(x, 0.25, z, 0.9, 0.5, 0.9, C.stoneD); D.box(x, 3.4, z, 0.94, 0.28, 0.94, C.stone[0]); wallLamp(D, x, 1.9, z + 0.36); },
  q: (D, x, z, o) => { for (let i = 0; i < 9; i++) D.rock(x + (D.hash(o.gx, i) - 0.5) * 0.8, 0.12 + (i > 5 ? 0.26 : 0), z + (D.hash(o.gz, i, 2) - 0.5) * 0.8, 0.2 + D.hash(i, o.gx) * 0.12, i % 4 === 3 ? 0x2a2c30 : C.coal); },
  c: (D, x, z) => { D.box(x, 0.9, z, 0.8, 1.8, 0.8, C.brick[0]); D.box(x, 1.86, z, 0.96, 0.16, 0.96, C.stoneD); for (const a of [-0.2, 0.2]) D.cyl(x + a, 2.1, z, 0.12, 0.4, C.copper); D.puff(x, 2.4, z, 0.9); },
  v: (D, x, z, o) => { D.box(x, 0.34, z, 0.8, 0.68, 0.8, C.lead[2]); for (let i = 0; i < 3; i++) D.box(x, 0.2 + i * 0.17, z + 0.41, 0.62, 0.06, 0.03, C.iron); D.cyl(x, 0.76, z, 0.27, 0.16, C.iron); if (o.h > 0.5) D.puff(x, 0.9, z, 0.7); },
  t: (D, x, z, o) => { if (first(o, 't')) tank(D, x + 0.5, z + 0.5, 0, 1.05); },
  s: (D, x, z, o) => { if (!first(o, 's')) return; let w = 1, d = 1; while (o.at(o.gx + w, o.gz) === 's') w++; while (o.at(o.gx, o.gz + d) === 's') d++; const cx = x + (w - 1) / 2, cz = z + (d - 1) / 2;   // a skylight with the furnaces under it
    D.box(cx, 0.16, cz, w - 0.06, 0.32, d - 0.06, C.stoneD); D.glow(cx, 0.36, cz, w - 0.26, 0.08, d - 0.26, 0xffb45a); D.box(cx, 0.44, cz, w - 0.1, 0.07, 0.07, C.iron); for (let i = 0; i <= w * 2; i++) D.box(cx - w / 2 + 0.05 + i * (w - 0.1) / (w * 2), 0.44, cz, 0.05, 0.07, d - 0.1, C.iron); D.light(cx, 0.5, cz, Math.max(w, d) * 0.95, 0xffa040, 2); },
  h: (D, x, z, o) => { if (first(o, 'h')) boiler(D, x + 0.5, z + 0.5, 2.7, 0.9); },
  k: (D, x, z, o) => { if (first(o, 'k')) engine(D, x + 0.5, z); },
  g: (D, x, z) => gearBench(D, x, z),
  w: (D, x, z, o) => { if (!first(o, 'w')) return; const cx = x + 1;   // an open rail wagon, three cells long
    for (const a of [-0.8, 0.8]) for (const b of [-0.44, 0.44]) { D.disc(cx + a, 0.24, z + b, 0.24, 0.1, C.iron); } D.box(cx, 0.42, z, 2.7, 0.14, 0.9, C.iron); D.box(cx, 0.8, z, 2.6, 0.62, 0.86, C.rust[0]); D.box(cx, 1.1, z, 2.42, 0.06, 0.68, C.coal); for (let i = 0; i < 5; i++) D.box(cx - 1.2 + i * 0.6, 0.8, z + 0.45, 0.08, 0.66, 0.06, C.iron); for (let i = 0; i < 8; i++) D.rock(cx - 1 + i * 0.28, 1.14, z + (i % 2 ? 0.16 : -0.14), 0.2, C.coal); },
  o: (D, x, z, o) => { if (!first(o, 'o')) return; const cx = x + 1;   // a barge, three cells long, loaded
    D.box(cx, -0.3, z, 2.8, 0.4, 0.92, C.wood[1]); D.box(cx, -0.1, z, 2.9, 0.1, 1.0, C.wood[2]); D.roof(cx + 1.62, -0.5, z, 0.5, 0.5, 0.9, C.wood[1]); for (const [a, k] of [[-0.9, 0], [-0.1, 1], [0.7, 2]]) crate(D, cx + a, z, k, 0.66, -0.06); D.glow(cx + 1.3, 0.42, z, 0.12, 0.18, 0.12, 0xffe2a0); D.box(cx + 1.3, 0.12, z, 0.05, 0.5, 0.05, C.iron); D.light(cx + 1.3, 0.42, z, 1.6); },
  a: (D, x, z) => { D.cyl(x, 0.3, z, 0.4, 0.6, C.brickD); D.cyl(x, 0.62, z, 0.44, 0.08, C.iron); D.glow(x, 0.64, z, 0.5, 0.07, 0.5, C.molten[1]); D.light(x, 0.7, z, 1.8, 0xff7a26, 1.6); },   // a crucible
  T: (D, x, z, o) => { if (!first(o, 'T')) return; const cx = x + 0.5; D.box(cx, 0.62, z, 1.9, 0.1, 0.8, C.wood[2]); for (const a of [-0.8, 0.8]) for (const b of [-0.3, 0.3]) D.box(cx + a, 0.3, z + b, 0.09, 0.6, 0.09, C.wood[1]); for (let i = 0; i < 6; i++) D.cyl(cx - 0.7 + i * 0.26, 0.7, z + (i % 2) * 0.24 - 0.1, 0.08, 0.05, i % 3 ? C.brass : 0xc8ccd0); D.glow(cx + 0.7, 0.84, z - 0.2, 0.12, 0.2, 0.12, 0xffe2a0); D.light(cx + 0.7, 0.86, z - 0.2, 1.8); }   // a bench full of watches
};

/* ------------------------------ floors ------------------------------ */
const FLOOR = {
  facYard: { base: C.stoneD, tone: C.cob, n: 2, wet: 0x59636c }, facDock: { base: C.stoneD, tone: C.stone, n: 1, wet: 0x4a5a5e }, facRoofs: { base: C.brickD, tone: C.lead, n: 1, wet: 0x6a7882 },
  facHall: { base: C.iron, tone: C.plate, n: 1, wet: 0x5c4a3a }, facFoundry: { base: C.brickD, tone: [0x5e4238, 0x664a3e, 0x563b32], n: 2, wet: 0x7a4a34 }
};
function ground(D, id, X, Z, at, w, h) {
  const f = FLOOR[id], roof = id === 'facRoofs', hot = id === 'facFoundry';
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const c = at(x, z), k = D.hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5), low = (q) => q === '~' || q === 'o';
    if (low(c) || c === '=') {
      if (!roof) { if (hot) { D.lava(px, pz, 1, C.molten[Math.floor(k * 3)], -0.46); if (k > 0.6) D.lava(px + k - 0.8, pz + (k * 7) % 0.6 - 0.3, 0.2 + k * 0.25, k > 0.78 ? 0x6a240e : 0xff9428, -0.45); if ((x * 2 + z) % 5 === 0) D.light(px, -0.3, pz, 1.5, 0xff5a14, 1.1); }
      else { D.box(px, -0.85, pz, 1, 0.3, 1, C.water[Math.floor(k * 3)]); if (k > 0.55) D.box(px + k - 0.78, -0.69, pz, 0.5, 0.01, 0.04, C.glint); } }
      const edge = roof ? [C.brick[Math.floor(k * 4)], 3.2] : [hot ? C.brickD : C.stone[Math.floor(k * 3)], 0.8];
      if (c !== '=') for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = at(x + dx, z + dz); if (low(q) || q === '=' || (roof && (x + dx < 0 || z + dz < 0 || x + dx >= w || z + dz >= h))) continue; if (roof) D.box(px + dx * 0.72, -1.62, pz + dz * 0.72, dx ? 0.52 : 1, 3.2, dz ? 0.52 : 1, edge[0]); else D.box(px + dx * 0.46, -edge[1] / 2 + 0.02, pz + dz * 0.46, dx ? 0.12 : 1, edge[1], dz ? 0.12 : 1, edge[0]); if (roof && k > 0.6 && dz === -1) D.glow(px, -1.4, pz - 0.38, 0.4, 0.6, 0.05, C.warm); }
      if (c === '=') {   // a footbridge: planks or grating, rails on its open sides
        const plank = !roof && id !== 'facYard'; for (let i = 0; i < 4; i++) D.box(px, 0, pz - 0.375 + i * 0.25, 1, 0.07, 0.21, plank ? C.wood[(i + x) % 3] : C.rust[(i + z) % 3]); D.box(px, -0.1, pz, 0.12, 0.14, 1, C.iron); D.box(px, -0.1, pz, 1, 0.14, 0.12, C.iron);
        for (const d of [-1, 1]) { if (low(at(x + d, z))) rail(D, px + d * 0.46, 0, pz, 1, true); if (low(at(x, z + d))) rail(D, px, 0, pz + d * 0.46, 1); }
      }
      continue;
    }
    if (c === '#') continue;
    D.box(px, roof ? -1.6 : -0.3, pz, 1, roof ? 3.2 : 0.6, 1, f.base);
    if (c === 'S') { for (let i = 0; i < 5; i++) D.box(px, 0.02, pz - 0.4 + i * 0.2, 1, 0.05, 0.14, C.rust[i % 3]); continue; }   // grating
    for (let i = 0, n = f.n; i < n * n; i++) { const s = 1 / n, r = D.hash(x * 2 + (i % n), z * 2 + ((i / n) | 0), 1); D.floor(px + ((i % n) + 0.5) * s - 0.5, pz + (((i / n) | 0) + 0.5) * s - 0.5, s * 0.95, s * 0.95, f.tone[Math.floor(r * f.tone.length)]); }
    if (c === 'r') { for (const a of [-0.3, 0.3]) D.box(px, 0.05, pz + a, 1, 0.08, 0.07, C.ironL); for (const a of [-0.25, 0.25]) D.box(px + a, 0.025, pz, 0.18, 0.04, 0.95, C.wood[1]); continue; }
    if (c === 'P') { D.box(px, 0.05, pz, 1, 0.12, 1, C.stone[(x + z) % 3]); continue; }
    if (c === 'D') { D.floor(px, pz, 0.8, 0.8, C.iron, 0.02); D.floor(px, pz, 0.62, 0.62, C.ironL, 0.026); continue; }   // the hatch
    if (k > 0.9) D.floor(px, pz, 0.8, 0.5, f.wet, 0.018);
    if (id === 'facHall' && k > 0.35 && k < 0.42) D.floor(px, pz, 0.7, 0.7, C.iron, 0.02);
  }
  if (roof) for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) if (!'~=#'.includes(at(x, z))) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + dx, z + dz) === '~') D.box(X(x + 0.5) + dx * 0.44, 0.12, Z(z + 0.5) + dz * 0.44, dx ? 0.14 : 1, 0.24, dz ? 0.14 : 1, C.stoneD);   // parapets
}

/* ------------------------------ finishing ------------------------------ */
// The turning gears share one shape; steam and smoke are one cloud of points each place.
function gearGeo(kit) {
  if (gearGeo.g) return gearGeo.g; const { Merge, put, BOX, CYL } = kit, m = new Merge(), col = 0xffffff, dark = 0x55504a;
  put(m, CYL, 0, 0, 0, 0.8, 0.16, 0.8, col, 0, HALF); put(m, CYL, 0, 0, 0.06, 0.6, 0.12, 0.6, dark, 0, HALF); put(m, CYL, 0, 0, 0.08, 0.2, 0.16, 0.2, col, 0, HALF);
  for (let i = 0; i < 3; i++) put(m, BOX, 0, 0, 0.1, 1.3, 0.13, 0.1, col, 0, 0, null, i * Math.PI / 3); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; put(m, BOX, Math.cos(a) * 0.88, Math.sin(a) * 0.88, 0, 0.24, 0.2, 0.15, col, 0, 0, null, a); }
  return (gearGeo.g = m.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })).geometry);
}
function gears(D, kit, group) {
  const list = D.spins.map((s) => { const m = new THREE.Mesh(gearGeo(kit), new THREE.MeshLambertMaterial({ vertexColors: true, color: s.color })), hold = new THREE.Group(); hold.position.set(s.x, s.y, s.z); hold.rotation.y = s.turn; if (s.flat) hold.rotation.x = -HALF; m.scale.set(s.r, s.r, 1); hold.add(m); group.add(hold); return [m, s.speed]; });
  return (t) => { for (const [m, v] of list) m.rotation.z = t * v; };
}
function steam(D, kit, group, size) {
  const src = D.smoke; if (!src.length) return () => {}; const N = Math.min(90, src.length * 9), p = new Float32Array(N * 3), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: kit.softTexture(), color: 0x6a6460, size, transparent: true, opacity: 0.32, depthWrite: false })); pts.frustumCulled = false; group.add(pts);
  return (t) => { for (let i = 0; i < N; i++) { const q = src[i % src.length], u = (t * 0.16 + kit.hash(i, 5)) % 1; p[i * 3] = q[0] + u * 1.4 * q[3] + Math.sin(i + t * 0.6) * 0.16; p[i * 3 + 1] = q[1] + u * 3 * q[3]; p[i * 3 + 2] = q[2] + Math.cos(i * 2 + t * 0.5) * 0.16; } g.attributes.position.needsUpdate = true; };
}

/* ------------------------------ to walk through ------------------------------ */
export function factoryLooks(kit) {
  KIT = kit; const { Merge, finishCity, cellAt, softTexture } = kit;
  function build(zone, grid) {
    const id = zone.theme === 'facDawn' ? 'facYard' : zone.theme, D = pen(kit), W = zone.w, H = zone.h, group = new THREE.Group(), X = (x) => x - W / 2, Z = (z) => z - H / 2, at = (x, z) => cellAt(grid, x, z);
    ground(D, id, X, Z, at, W, H);
    const [zn, xw] = zone.walls || [2, 1];   // rows / columns of '#' the north and the west wall stand on
    WALLS[id](D.at(0, Z(zn)), W + 1, 'n'); WALLS[id](D.at(X(xw), Z(H / 2 + zn / 2), HALF), H - zn, 'w'); D.at();
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { const c = at(x, z), f = PROP[c]; if (f) f(D, X(x + 0.5), Z(z + 0.5), { at, gx: x, gz: z, h: D.hash(x, z, 3) }); }
    if (id === 'facFoundry') ladle(D, X(W / 2 - 3.2), Z(zn + 2.3)); if (id === 'facHall' || id === 'facDock') D.box(0, -1.1, 0, W + 30, 0.3, H + 30, 0x0c0b0b); if (id === 'facYard') D.box(0, -1.2, 0, 90, 0.3, 90, 0x1a1816);
    group.add(D.S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), D.G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
    if (id === 'facRoofs') group.add(fogSea(W + 40, -2.6, softTexture));
    const turn = gears(D, kit, group), puff = steam(D, kit, group, 46);
    const glints = (zone.spots || []).filter((s) => s.glint).map((s, i) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: 0xffe9b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.position.set(X(s.x), 0.7, Z(s.z)); g.userData.p = i * 1.7; group.add(g); return g; });
    const c = finishCity(group, D.lamps, D.pools); pointSize(group);
    c.anim = (t) => { turn(t); puff(t); for (const g of glints) { const k = Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + g.userData.p), 3); g.material.opacity = 0.3 + 0.7 * k; g.scale.setScalar(0.6 + 0.5 * k); } }; c.anim(0); return c;
  }
  const pointSize = (g) => { for (const o of g.children) if (o.isPoints && o.material.opacity === 0.32) o.material.sizeAttenuation = false; };
  const night = { clear: 0x10131a, fog: 0x171a22, isoFog: [54, 92], hemi: [0x9cabc8, 0x40301f, 1.5], amb: [0x565564, 0.8], sun: [0xc4d0ea, 1.4], sunPos: [-6, 14, 9] }, inside = { clear: 0x0c0a09, fog: 0x120f0d, isoFog: [54, 90], hemi: [0xc0a890, 0x2c1a10, 1.2], amb: [0x5c4a3c, 0.75], sun: [0xffdcb0, 1.1], sunPos: [-4, 14, 10] };
  const radar = { '#': '#5a3428', W: '#4a3228', '~': '#24454a', '=': '#b0885a', '.': '#4c4844', r: '#6a655e', P: '#726a60', S: '#7a5a40', x: '#7c5d3e', b: '#8a4c2e', w: '#a0562f', o: '#7c5d3e', h: '#d8702a', k: '#6a727a', g: '#a8743a', s: '#ffb45a', t: '#7a6a50', c: '#8a5040', v: '#6a727a', p: '#844b3a', L: '#ffb35a', q: '#0e0f11', a: '#ff8a30', T: '#d0a040', D: '#22252a' };
  return {
    facDawn: { build, clear: 0x4a4650, fog: 0x5a5458, isoFog: [50, 88], hemi: [0xe0d0c8, 0x5a4434, 1.75], amb: [0x7a6c68, 0.85], sun: [0xffd0a0, 2.1], sunPos: [-10, 11, 9], particles: { color: 0xc8c0b8, fall: 0.4, opacity: 0.25, size: 0.05 }, radar },
    facYard: { build, ...night, particles: { color: 0xa8b0b8, fall: 0.5, opacity: 0.28, size: 0.05 }, radar }, facRoofs: { build, ...night, clear: 0x141823, fog: 0x1c2230, particles: { color: 0xffa860, fall: -0.4, opacity: 0.4, size: 0.04 }, radar: { ...radar, '~': '#0c0f16' } },
    facDock: { build, ...inside, hemi: [0x9aa8a8, 0x2a1e16, 1.15], particles: { color: 0x9ab0b0, fall: 0.25, opacity: 0.22, size: 0.05 }, radar }, facHall: { build, ...inside, particles: { color: 0xffb060, fall: -0.45, opacity: 0.5, size: 0.04 }, radar },
    facFoundry: { build, ...inside, hemi: [0xc89878, 0x4a1c0c, 1.2], amb: [0x6a3a28, 0.8], particles: { color: 0xff9040, fall: -0.9, opacity: 0.75, size: 0.05 }, radar: { ...radar, '~': '#ff7a1e' } }
  };
}
// The casting ladle on its chains, pouring.
function ladle(D, x, z) { for (const a of [-0.5, 0.5]) chain(D, x + a, 3.3, 5.6, z); D.box(x, 3.3, z, 1.3, 0.12, 0.12, C.iron); D.cyl(x, 2.7, z, 0.55, 1.0, C.ironL); D.cyl(x, 3.16, z, 0.6, 0.1, C.iron); D.cyl(x, 2.35, z, 0.58, 0.1, C.iron); D.glow(x, 3.2, z, 0.7, 0.06, 0.7, C.hot); D.glow(x + 0.62, 1.3, z, 0.1, 3.6, 0.1, C.molten[1]); D.light(x, 3.2, z, 0, 0xff8a30, 2.6); D.light(x + 0.62, 0.3, z, 1.8, 0xff7a26, 2); }
function fogSea(size, y, soft) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ map: soft(), color: 0x8a90a8, transparent: true, opacity: 0.5, depthWrite: false }); for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); o.rotation.x = -HALF; o.position.set(((i % 3) - 1) * size * 0.24, y - (i % 2) * 0.3, (Math.floor(i / 3) - 1) * size * 0.22); o.scale.set(size * 0.6, size * 0.5, 1); g.add(o); } return g; }

/* ------------------------------ as battlefields ------------------------------ */
const dusk = 'linear-gradient(180deg,#10131c 0%,#2c3040 40%,#5a4a44 68%,#1a1614 100%)', dark = 'radial-gradient(90% 70% at 50% 40%,#2e211a 0%,#17100c 60%,#080605 100%)';
const TILES = { Plains: 0x66605a, Water: 0x28474c, Forest: 0x4c5040, Lava: 0x8a3414, Ice: 0x9cc8e6 }, base = { keepBg: true, frame: true, frameColor: 0x2c2926, baseColor: 0x1a1614, edge: 0x0a0806, stone: 0x6c665d, floor: 0x211d1a };
export const FACTORY_LOOKS = {
  facYard: { ...base, bg: dusk, hemi: [0xa8b0c4, 0x3a2a20, 1.45], key: [0xdde4f4, 2.2], fill: [0xffa448, 42], fillY: 2.4, rim: [0xff9a50, 0.8], fog: [0x2a2a32, 22, 62], fogExp: [0x24242c, 0.0075], tiles: TILES },
  facDock: { ...base, bg: dark, hemi: [0xa8b0ac, 0x241a14, 1.4], key: [0xffe4bc, 2.0], fill: [0xffa448, 44], fillY: 2.2, rim: [0x7ab0b0, 0.7], fog: [0x17130f, 18, 52], fogExp: [0x17130f, 0.011], tiles: { ...TILES, Plains: 0x706a62 } },
  facRoofs: { ...base, frame: false, bg: dusk, hemi: [0xacb6d0, 0x3a3034, 1.5], key: [0xe0e8fc, 2.3], fill: [0xffa448, 34], fillY: 1.0, rim: [0xffa060, 1.0], fog: [0x343a4c, 20, 60], fogExp: [0x2e3444, 0.009], tiles: { ...TILES, Plains: 0x636a72 }, tileDepth: 0.9 },
  facHall: { ...base, bg: dark, hemi: [0xc8b098, 0x2c1a10, 1.4], key: [0xffe0b4, 2.1], fill: [0xff8a34, 52], fillY: 1.8, rim: [0xffb060, 0.9], fog: [0x1c130d, 20, 56], fogExp: [0x1c130d, 0.009], tiles: { ...TILES, Plains: 0x5c6066 } },
  facFoundry: { ...base, bg: dark, hemi: [0xd0a484, 0x4a1c0c, 1.35], key: [0xffd0a0, 2.0], fill: [0xff6a20, 60], fillY: 0.9, rim: [0xff7a30, 1.3], fog: [0x26120a, 20, 56], fogExp: [0x26120a, 0.009], lavaEmissive: 0xff6a1a, tiles: { ...TILES, Plains: 0x6e5046 } }
};
export const factoryTiles = (T) => {
  const { S, shade, blotches, grain, crack, ripples } = T, out = {};
  const slabs = (n, spot) => (g, rnd, b) => { g.fillStyle = shade(b, -0.5); g.fillRect(0, 0, S, S); const s = S / n; for (let i = 0; i < n * n; i++) { g.fillStyle = shade(b, (rnd() - 0.5) * 0.22); g.fillRect((i % n) * s + 3, ((i / n) | 0) * s + 3, s - 6, s - 6); } blotches(g, rnd, 6, spot, 0.35); grain(g, rnd, 900, 0.08); if (rnd() < 0.5) crack(g, rnd, 60 + rnd() * 130, 60 + rnd() * 130, 5); };
  const plate = (g, rnd, b) => { slabs(1, 'rgba(90,44,20,A)')(g, rnd, b); g.fillStyle = shade(b, 0.2); for (const a of [22, S - 22]) for (const c of [22, S / 2, S - 22]) { g.beginPath(); g.arc(a, c, 5, 0, 7); g.fill(); } };
  for (const id of FACTORY_IDS) { out[id + '.Plains'] = id === 'facHall' ? plate : slabs(id === 'facFoundry' || id === 'facYard' ? 4 : 2, 'rgba(12,10,8,A)'); out[id + '.Water'] = (g, rnd, b) => ripples(g, rnd, b); }
  return out;
};
export function factoryObstacle(kit, theme, kind, x, z) {
  const { M, MT, shared, glowSprite } = kit, g = new THREE.Group(), k = (x * 7 + z * 3) % 3; let anim = null;
  const box = (w, h, d) => shared('g.fa.' + [w, h, d], () => new THREE.BoxGeometry(w, h, d)), cyl = (a, b, h, n = 12) => shared('g.fa.c' + [a, b, h, n], () => new THREE.CylinderGeometry(a, b, h, n)), cone = (r, h, n = 12) => shared('g.fa.k' + [r, h, n], () => new THREE.ConeGeometry(r, h, n));
  const mesh = (geo, mat, px, py, pz, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.z = rz; m.castShadow = true; g.add(m); return m; };
  const iron = shared('fa.iron', () => MT('iron', 0x33383e, 0.5, 0.5)), rust = shared('fa.rust', () => MT('metal', 0x8a5236, 0.8, 0.25)), wood = shared('fa.wood', () => MT('wood', 0x7a5a3a, 0.85)), brick = shared('fa.brick', () => MT('brick', 0x8a4c3a, 0.9)), brass = shared('fa.brass', () => M(0xb88a42, 0.4, 0.6)), stone = shared('fa.stone', () => MT('sandstone', 0x6e675e, 0.9));
  const fire = (py, pz, s = 1) => { const f = shared('fa.fire', () => M(0xff9a34, 0.4, 0, 0xff7a1a, 1.5)); mesh(box(0.42, 0.34, 0.06), f, 0, py, pz); const h = glowSprite(0xff8a30, 1.6 * s, 1.4 * s, 0.6), ph = x * 2 + z; h.position.set(0, py, pz + 0.12); g.add(h); anim = (t) => { h.material.opacity = 0.5 + 0.2 * Math.sin(t * 7 + ph) * Math.sin(t * 3.7 + ph); }; };
  if (kind === 'Pillar') {
    if (theme === 'facHall') { mesh(cyl(0.6, 0.6, 0.24), brick, 0, 0.12, 0); mesh(cyl(0.5, 0.5, 1.7), rust, 0, 1.05, 0); for (const y of [0.4, 1.1, 1.8]) mesh(cyl(0.53, 0.53, 0.09), iron, 0, y, 0); mesh(cone(0.5, 0.4), rust, 0, 2.1, 0); mesh(cyl(0.1, 0.1, 0.7, 8), iron, 0, 2.5, 0); fire(0.72, 0.52); mesh(cyl(0.13, 0.13, 0.08), brass, 0.16, 1.42, 0.5).rotation.x = HALF; }
    else if (theme === 'facRoofs' && k) { mesh(box(0.8, 1.9, 0.8), brick, 0, 0.95, 0); mesh(box(0.96, 0.16, 0.96), stone, 0, 1.94, 0); for (const a of [-0.2, 0.2]) mesh(cyl(0.11, 0.13, 0.4, 8), shared('fa.pot', () => M(0xa8603c, 0.9)), a, 2.2, 0); }
    else if (theme === 'facRoofs') { for (const a of [-0.36, 0.36]) for (const b of [-0.36, 0.36]) mesh(box(0.08, 0.8, 0.08), iron, a, 0.4, b); mesh(cyl(0.52, 0.52, 1.0), wood, 0, 1.3, 0); for (const y of [0.98, 1.6]) mesh(cyl(0.545, 0.545, 0.07), iron, 0, y, 0); mesh(cone(0.62, 0.5), iron, 0, 2.05, 0); }
    else if (theme === 'facYard') { mesh(cyl(0.24, 0.3, 0.3, 8), iron, 0, 0.15, 0); mesh(cyl(0.06, 0.09, 1.9, 8), iron, 0, 1.1, 0); mesh(box(0.56, 0.06, 0.06), iron, 0, 1.85, 0); mesh(cyl(0.18, 0.12, 0.34, 6), shared('fa.lamp', () => M(0xffd890, 0.3, 0, 0xffb050, 1.6)), 0, 2.2, 0); mesh(cone(0.25, 0.22, 6), iron, 0, 2.48, 0); mesh(box(0.72, 0.5, 0.6), wood, 0.05, 0.25, 0.1); const h = glowSprite(0xffa850, 1.7, 1.7, 0.6); h.position.y = 2.2; g.add(h); }
    else { mesh(box(0.8, 2.0, 0.8), brick, 0, 1.0, 0); mesh(box(0.98, 0.3, 0.98), stone, 0, 0.15, 0); mesh(box(1.0, 0.22, 1.0), stone, 0, 2.08, 0); if (theme === 'facFoundry') fire(0.9, 0.42, 1.2); else { mesh(box(0.16, 0.24, 0.16), shared('fa.lamp', () => M(0xffd890, 0.3, 0, 0xffb050, 1.6)), 0, 1.4, 0.5); const h = glowSprite(0xffa850, 1.3, 1.3, 0.6); h.position.set(0, 1.4, 0.56); g.add(h); } }
  } else if (theme === 'facHall') {   // a gear on its bench, turning
    mesh(box(0.84, 0.36, 0.84), iron, 0, 0.18, 0); mesh(cyl(0.1, 0.1, 0.3, 8), brass, 0, 0.45, 0); const w = new THREE.Group(); w.position.y = 0.52; g.add(w); const put = (geo, a, b, r) => { const m = new THREE.Mesh(geo, rust); m.position.set(a, 0, b); m.rotation.y = r; m.castShadow = true; w.add(m); }; put(cyl(0.36, 0.36, 0.1), 0, 0, 0); for (let i = 0; i < 8; i++) put(box(0.16, 0.1, 0.13), Math.cos(i * 0.785) * 0.4, Math.sin(i * 0.785) * 0.4, -i * 0.785); anim = (t) => { w.rotation.y = t * (k ? 0.7 : -0.7); };
  } else if (theme === 'facRoofs') { mesh(box(0.8, 0.5, 0.8), shared('fa.lead', () => MT('metal', 0x6a727a, 0.7, 0.3)), 0, 0.25, 0); mesh(cyl(0.24, 0.24, 0.14), iron, 0, 0.57, 0); if (k) for (const y of [0.14, 0.27, 0.4]) mesh(box(0.6, 0.05, 0.03), iron, 0, y, 0.41); }
  else if (theme === 'facFoundry') { mesh(cyl(0.42, 0.32, 0.52), iron, 0, 0.27, 0); mesh(cyl(0.45, 0.45, 0.08), rust, 0, 0.53, 0); mesh(cyl(0.36, 0.36, 0.03), shared('fa.melt', () => M(0xffa030, 0.4, 0, 0xff7a1a, 1.6)), 0, 0.57, 0); const h = glowSprite(0xff8a30, 1.7, 1.2, 0.6); h.position.y = 0.72; g.add(h); }
  else if (k) { mesh(box(0.8, 0.56, 0.74), wood, 0, 0.28, 0).rotation.y = 0.18; mesh(box(0.5, 0.38, 0.48), wood, 0.05, 0.75, 0).rotation.y = -0.25; mesh(cyl(0.18, 0.18, 0.44, 10), rust, -0.42, 0.22, 0.36); }
  else { for (const [a, b] of [[-0.2, -0.14], [0.24, 0.02], [-0.06, 0.28]]) { mesh(cyl(0.22, 0.2, 0.58, 10), wood, a, 0.29, b); mesh(cyl(0.23, 0.23, 0.05, 10), iron, a, 0.42, b); mesh(cyl(0.22, 0.22, 0.05, 10), iron, a, 0.16, b); } }
  return { obj: g, anim };
}
// The walls of the place on three sides of the board. A side wall hides while it stands between you and the board (`farSide`).
export function factorySurroundings(kit, theme, size, ts, look) {
  const group = new THREE.Group(), anim = [], half = size / 2 + (theme === 'facRoofs' ? 1.4 : 2.6), y0 = -0.35 - 0.02, hall = theme !== 'facRoofs';
  const { M, particles } = kit; if (hall) { const f = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M(look.floor, 0.95)); f.rotation.x = -HALF; f.position.y = -0.55; f.receiveShadow = true; group.add(f); }
  if (!KIT) return { group, anim };   // (tests without the walkable cities)
  for (const [side, x, z, turn, len, far] of [['n', 0, -half, 0, size + 9, null], ['w', -half - 0.6, 0.6, HALF, size + 4, [-1, -0.4]], ['e', half + 0.6, 0.6, -HALF, size + 4, [1, -0.4]]]) {
    const D = pen(KIT), g = new THREE.Group(); WALLS[theme](D.at(x, z, turn), len, side); D.at();
    if (side === 'n' && hall) for (let i = 0; i < 9; i++) { const px = -size / 2 - 1 + i * (size + 2) / 8, pz = -half + 1.7 + (i % 2) * 0.3; if (theme === 'facFoundry') { if (i % 4 === 0) PROP.a(D, px, pz); continue; } if (Math.abs(px) < 2) continue; if (i % 3) crate(D, px, pz, i); else barrel(D, px, pz, i); }
    if (side === 'n' && theme === 'facFoundry') ladle(D, -4.2, -half + 1.3);
    g.add(D.S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), D.G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
    const lit = KIT.finishCity(g, D.lamps, D.pools); lit.glow.material.sizeAttenuation = true; lit.glow.material.size = 1.9; anim.push(gears(D, KIT, g)); if (side === 'n') anim.push(steam(D, KIT, g, 3.4));
    g.scale.setScalar(ts); g.position.y = y0; if (far) g.userData.farSide = far; group.add(g);
  }
  if (!hall) group.add(fogSea(size * ts + 46, -3.4, KIT.softTexture));
  const up = theme === 'facHall' || theme === 'facFoundry' || theme === 'facRoofs', dust = particles(up ? 80 : 60, up ? 0xff9a40 : 0xb0a898, up ? 0.12 : 0.1, half * ts, 6, (a, i, t, s, h) => { let y = a[i * 3 + 1] + (up ? 0.014 : 0.002); if (y > h) y = 0; a[i * 3 + 1] = y; a[i * 3] += Math.sin(t * 0.5 + s) * 0.004; }, up ? 0.8 : 0.35);
  group.add(dust.pts); anim.push(dust.anim); return { group, anim };
}
