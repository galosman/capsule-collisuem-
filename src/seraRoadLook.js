// Seraphina's road to the northeast (seraRoad.js): the toll bridge and the night camp as walkable places (roadLooks, for
// explore.js) and the bridge as a battlefield (storyArenas.js uses BRIDGE_LOOK, bridgeTile, bridgeObstacle, bridgeSurroundings).
// The bridge: late afternoon in autumn, river fog, the last brick of Ashford on one side and pines on the other.
// The camp: a small clearing at night, everything dark except what the fire reaches (once there is a fire).
import * as THREE_ from '../vendor/three.module.min.js';

const C = {
  cobble: [0x8d8274, 0x847a6d, 0x968a7b, 0x7d7367], road: [0x9c8868, 0x948060, 0xa48f6e, 0x8c795b], grass: [0x8f8a4e, 0x868348, 0x999252, 0xa08c4c], stone: [0xa89d8a, 0x9d927f, 0xb1a693, 0x958a78],
  brick: [0x7a4c3c, 0x6c4438, 0x855444], slate: [0x4a4c54, 0x42444c], trim: 0xb8a88c, water: 0x4c6a72, foam: 0x8fb0b2, wood: [0x7a5a3c, 0x6b4e34, 0x8a6846], iron: 0x33343a,
  pine: [0x3c5038, 0x465a3c, 0x34472f], rust: [0xa8662e, 0xb87a34], lit: 0xffc878, sack: 0xb09a70, red: 0xb03a2c, white: 0xe8e0cc, hay: [0xc8a850, 0xb8983f]
};

export function roadLooks({ THREE, Merge, put, BOX, CYL, CONE, ROCK, GABLE, hash, finishCity, cellAt }) {
  const pine = (S, x, z, s, r, dark = false) => {
    const col = r > 0.86 && !dark ? C.rust[0] : C.pine[Math.floor(r * 3) % 3], tip = dark ? 0x3f5a44 : r > 0.86 ? C.rust[1] : 0x5f7348;
    put(S, CYL, x, 0.4 * s, z, 0.13 * s, 0.8 * s, 0.13 * s, C.wood[1]);
    for (let i = 0; i < 3; i++) put(S, CONE, x, (1.15 + i * 0.72) * s, z, (0.86 - i * 0.2) * s, 1.2 * s, (0.86 - i * 0.2) * s, col, r * 6 + i, 0, tip);
  };

  function bridge(zone, grid) {
    const S = new Merge(), G = new Merge(), group = new THREE.Group(), lamps = [], pools = [], smoke = [], W = zone.w, H = zone.h;   // smoke = chimney tops (inkLife.js)
    const X = (x) => x - W / 2, Z = (z) => z - H / 2, at = (x, z) => cellAt(grid, x, z), shut = zone.cells.some(([x, z, ch]) => ch === 'B') && at(18, 11) === 'B';
    const lamp = (x, z, c = C.lit) => { put(S, CYL, x, 1.05, z, 0.05, 2.1, 0.05, C.iron); put(S, CYL, x, 0.08, z, 0.14, 0.16, 0.14, C.iron); put(G, BOX, x, 2.2, z, 0.2, 0.28, 0.2, c); put(S, CONE, x, 2.45, z, 0.22, 0.2, 0.22, C.iron); lamps.push({ x, y: 2.2, z, color: 0xffb860, s: 1.2 }); pools.push({ x, z, r: 2.1, color: 0xffb060 }); };

    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5), k = Math.floor(h * 4);
      if (c === '~') { put(S, BOX, px, -0.95, pz, 1, 0.3, 1, C.water); if (h > 0.8) put(S, BOX, px + h - 0.9, -0.79, pz, 0.7, 0.02, 0.07, C.foam, 0.12); continue; }
      const deck = x >= 13 && x <= 20 && z >= 10 && z <= 13, pier = x >= 13 && x <= 15 && (z === 19 || z === 20);
      if (deck) put(S, BOX, px, -0.14, pz, 0.985, 0.28, 0.985, C.stone[k]);
      else if (pier) { put(S, BOX, px, -0.1, pz, 0.98, 0.14, 0.98, C.wood[(x + z) % 3]); if (z === 20) put(S, CYL, px + 0.4, -0.45, pz + 0.42, 0.08, 1, 0.08, C.wood[1]); }
      else if (c === 'r') put(S, BOX, px, -0.27, pz, 0.99, 0.56, 0.99, x < 13 ? C.cobble[k] : C.road[k]);
      else if (c !== '#') put(S, BOX, px, -0.3, pz, 1, 0.56, 1, x < 13 ? (h > 0.35 ? C.cobble[k] : C.road[k]) : C.grass[k]);
      if (c === '.' && x > 20) { if (h < 0.24) for (let i = 0; i < 3; i++) put(S, CONE, px + (hash(x, z, i) - 0.5) * 0.7, 0.12, pz + (hash(z, x, i) - 0.5) * 0.7, 0.05, 0.3, 0.05, i ? 0xb09c50 : 0x7c7c40); else if (h > 0.94) put(S, ROCK, px, 0.05, pz, 0.2, 0.13, 0.17, C.stone[k], h * 6); }
      if (c === 'W') { put(S, BOX, px, 0.14, pz, 1, 0.34, x > 12 && z === H - 1 ? 0.4 : 1, x < 13 ? 0x6e6458 : C.stone[k]); }
      if (c === 'Y') pine(S, px + (h - 0.5) * 0.3, pz, 0.95 + hash(z, x) * 0.5, hash(x, z, 3));
      if (c === 'x') { const s = 0.62 + h * 0.2; put(S, BOX, px, s / 2, pz, s, s, s, C.wood[k % 3], h); put(S, BOX, px, s / 2, pz, s + 0.03, 0.07, s + 0.03, 0x3e2c1e, h); }
      if (c === 'b') { put(S, CYL, px, 0.36, pz, 0.3, 0.72, 0.3, C.wood[1]); for (const y of [0.18, 0.54]) put(S, CYL, px, y, pz, 0.32, 0.05, 0.32, C.iron); }
      if (c === 'g') { put(S, CYL, px, 0.34, pz, 0.44, 0.68, 0.44, C.hay[k % 2]); put(S, CONE, px, 0.84, pz, 0.48, 0.4, 0.48, C.hay[0]); }
      if (c === 'L') lamp(px, pz);
      if (c === 'p') { put(S, BOX, px, 0.75, pz, 0.62, 1.5, 0.62, C.stone[1]); put(S, BOX, px, 1.55, pz, 0.78, 0.14, 0.78, C.stone[2]); put(G, BOX, px, 1.78, pz, 0.2, 0.3, 0.2, C.lit); put(S, CONE, px, 2.03, pz, 0.24, 0.2, 0.24, C.iron); lamps.push({ x: px, y: 1.8, z: pz, color: 0xffb860, s: 1.2 }); pools.push({ x: px, z: pz, r: 2, color: 0xffb060 }); }
      if (c === 'q' && at(x - 1, z) !== 'q') {   // a loaded cart, one or two cells long
        const n = at(x + 1, z) === 'q' ? 2 : 1, cx = X(x + n / 2); put(S, BOX, cx, 0.5, pz, n * 0.86, 0.14, 0.76, C.wood[k % 3]); for (const s of [-0.38, 0.38]) put(S, BOX, cx, 0.68, pz + s, n * 0.86, 0.26, 0.06, C.wood[0]);
        for (const s of [-0.42, 0.42]) { put(S, CYL, cx - n * 0.14, 0.32, pz + s, 0.32, 0.07, 0.32, 0x4a3424, 0, Math.PI / 2); put(S, CYL, cx - n * 0.14, 0.32, pz + s, 0.1, 0.1, 0.1, C.iron, 0, Math.PI / 2); }
        for (let i = 0; i < n * 3; i++) put(S, ROCK, cx - n * 0.32 + i * 0.26, 0.74 + (i % 2) * 0.12, pz + (i % 2 ? 0.1 : -0.1), 0.2, 0.17, 0.2, [C.sack, 0x3a3632, 0xd07a2a][(x + z) % 3], i);
        put(S, BOX, cx + n * 0.43 + 0.25, 0.45, pz, 0.6, 0.06, 0.06, C.wood[1]);
      }
    }

    // the warehouses: brick, slate, a few lit windows
    const house = (x0, z0, w, d, h, k, west) => {
      const cx = X(x0 + w / 2), cz = Z(z0 + d / 2), L = west ? d : w;
      put(S, BOX, cx, h / 2, cz, w - 0.04, h, d - 0.04, C.brick[k % 3]); put(S, BOX, cx, 0.15, cz, w + 0.04, 0.3, d + 0.04, 0x4a4038); put(S, GABLE, cx, h, cz, L + 0.1, 0.95, (west ? w : d) + 0.24, C.slate[k % 2], west ? Math.PI / 2 : 0);
      for (let i = 0; i < Math.round(L / 1.3); i++) for (let f = 0; f * 1.3 + 1.2 < h - 0.2; f++) {
        const u = ((i + 0.5) / Math.round(L / 1.3) - 0.5) * L, on = hash(x0 + i, z0 + f, k) > 0.6, y = 1.1 + f * 1.3, col = on ? C.lit : 0x2a2a30;
        if (west) put(on ? G : S, BOX, X(x0 + w) + 0.01, y, cz + u, 0.05, 0.7, 0.5, col); else put(on ? G : S, BOX, cx + u, y, Z(z0 + d) + 0.01, 0.5, 0.7, 0.05, col);
        if (west) put(S, BOX, X(x0 + w) + 0.04, y - 0.4, cz + u, 0.12, 0.07, 0.66, C.trim); else put(S, BOX, cx + u, y - 0.4, Z(z0 + d) + 0.04, 0.66, 0.07, 0.12, C.trim);
      }
      if (k) { const y = h + 1.25; put(S, BOX, cx, y - 0.35, cz, 0.34, 1.1, 0.34, C.brick[0]); put(S, BOX, cx, y + 0.22, cz, 0.42, 0.08, 0.42, 0x2a2a2e); smoke.push([cx, y + 0.27, cz]); }
    };
    house(0, 0, 4, 3, 4.2, 0); house(4, 0, 4, 3, 5, 1); house(8, 0, 4, 3, 3.8, 2);
    house(0, 3, 2, 4, 4.4, 1, true); house(0, 7, 2, 4, 3.7, 2, true); house(0, 13, 2, 5, 4.6, 0, true); house(0, 18, 2, 5, 3.9, 1, true);

    // the bridge itself: parapets, arches down to the water, a lamp in the middle
    for (const z of [10.06, 13.94]) {
      put(S, BOX, X(17), 0.24, Z(z), 8.4, 0.52, 0.26, C.stone[1]); put(S, BOX, X(17), 0.54, Z(z), 8.6, 0.1, 0.38, C.stone[2]);
      for (let i = 0; i <= 4; i++) put(S, BOX, X(13 + i * 2), -0.1, Z(z) + (z > 12 ? 0.12 : -0.12), 0.5, 1.6, 0.4, C.stone[i % 4]);
      for (let b = 0; b < 4; b++) for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6 * 2 - 1, y = -0.85 + Math.sqrt(1 - u * u) * 0.52; put(S, BOX, X(14 + b * 2 + u * 0.75), (y - 0.1) / 2 - 0.03, Z(z) + (z > 12 ? 0.1 : -0.1), 0.26, Math.max(0.05, -0.05 - y), 0.24, C.stone[(i + b) % 4]); }
    }
    // toll booth: a small hut with a till, a price board, sacks of coins
    { const bx = X(20), bz = Z(10.5); put(S, BOX, bx, 0.8, bz, 1.84, 1.6, 0.8, C.wood[0]); put(S, GABLE, bx, 1.6, bz, 2.1, 0.6, 1.16, C.red); put(G, BOX, bx - 0.3, 1.02, bz + 0.41, 0.8, 0.5, 0.04, C.lit); put(S, BOX, bx - 0.3, 0.74, bz + 0.5, 1, 0.06, 0.24, C.wood[2]); for (let i = 0; i < 3; i++) put(S, CYL, bx - 0.55 + i * 0.2, 0.8, bz + 0.52, 0.05, 0.05 + i * 0.03, 0.05, 0xe8c04a); put(S, BOX, bx + 0.6, 1.0, bz + 0.42, 0.42, 0.62, 0.05, C.white); for (let i = 0; i < 3; i++) put(S, BOX, bx + 0.6, 1.16 - i * 0.16, bz + 0.45, 0.3, 0.05, 0.02, C.red); lamps.push({ x: bx - 0.3, y: 1.05, z: bz + 0.6, color: 0xffb860, s: 1.5 }); pools.push({ x: bx, z: bz + 1, r: 2, color: 0xffb060 }); }
    // the barrier: down across the lane, or up beside its post
    for (let i = 0; i < 6; i++) { const c = i % 2 ? C.white : C.red; if (shut) put(S, BOX, X(18.5), 0.95, Z(10.95 + i * 0.42), 0.12, 0.14, 0.42, c); else put(S, BOX, X(18.5), 1.3 + i * 0.36, Z(10.76 + i * 0.1), 0.12, 0.38, 0.14, c, 0, 0.27); }

    // the closed inn: timber and plaster, shutters shut
    { const cx = X(32), cz = Z(6); put(S, BOX, cx, 1.2, cz, 3.9, 2.4, 3.9, 0xc4b08c); put(S, GABLE, cx, 2.4, cz, 4.3, 1.7, 4.5, C.slate[0]); for (const s of [-1.9, -0.95, 0.95, 1.9]) put(S, BOX, cx + s, 1.2, Z(8) + 0.01, 0.12, 2.4, 0.07, C.wood[1]); for (const y of [0.1, 1.5, 2.36]) put(S, BOX, cx, y, Z(8) + 0.02, 3.9, 0.12, 0.07, C.wood[1]); put(S, BOX, X(31.5), 0.72, Z(8) + 0.04, 0.78, 1.44, 0.08, 0x4a3424); put(S, BOX, X(31.5), 0.95, Z(8) + 0.09, 0.26, 0.2, 0.02, C.white); for (const x of [30.7, 33.1]) put(S, BOX, X(x), 1.95, Z(8) + 0.05, 0.6, 0.6, 0.07, 0x5a6a58); put(S, BOX, X(33.3), 0.9, Z(8) + 0.05, 0.6, 0.6, 0.07, 0x5a6a58); put(S, BOX, X(30.4), 2.1, Z(8) + 0.3, 0.06, 0.06, 0.6, C.iron); put(S, BOX, X(30.4), 1.8, Z(8) + 0.5, 0.05, 0.42, 0.5, C.wood[2]); put(S, BOX, X(33.2), 3.9, cz, 0.5, 1.2, 0.5, C.brick[1]); }
    // the stall, the ferry bell, a signpost where the road turns north
    { const tx = X(8.5), tz = Z(19.6); put(S, BOX, tx, 0.42, tz + 0.3, 2.7, 0.84, 0.7, C.wood[0]); put(S, BOX, tx, 0.88, tz + 0.3, 2.9, 0.08, 0.86, C.wood[2]); for (const s of [-1.35, 1.35]) put(S, CYL, tx + s, 0.95, tz - 0.4, 0.05, 1.9, 0.05, C.wood[1]); for (let i = 0; i < 6; i++) put(S, BOX, tx - 1.25 + i * 0.5, 1.95, tz, 0.5, 0.06, 1.5, i % 2 ? C.white : 0x4a6a5a, 0, 0.18); for (let i = 0; i < 5; i++) put(S, ROCK, tx - 1 + i * 0.5, 1.02, tz + 0.3, 0.15, 0.12, 0.13, [0xb07a3c, C.sack, 0x8a4a3a][i % 3], i); put(G, BOX, tx + 1.1, 1.5, tz + 0.5, 0.14, 0.2, 0.14, C.lit); lamps.push({ x: tx + 1.1, y: 1.5, z: tz + 0.5, color: 0xffb860, s: 1.2 }); pools.push({ x: tx, z: tz + 1.4, r: 2, color: 0xffb060 }); }
    { const x = X(15.7), z = Z(19.3); put(S, CYL, x, 0.8, z, 0.07, 1.6, 0.07, C.wood[1]); put(S, BOX, x - 0.2, 1.55, z, 0.5, 0.07, 0.07, C.wood[1]); put(S, CONE, x - 0.36, 1.36, z, 0.13, 0.22, 0.13, 0xc09a4a); }
    { const x = X(25.3), z = Z(13.6); put(S, CYL, x, 0.85, z, 0.06, 1.7, 0.06, C.wood[1]); put(S, BOX, x + 0.24, 1.5, z, 0.8, 0.2, 0.05, C.white, 0.4); put(S, BOX, x - 0.22, 1.22, z, 0.7, 0.18, 0.05, C.white, -0.2); }
    // beyond the edges: river, forest and fields, so the place doesn't end in the air
    put(S, BOX, X(17), -0.96, Z(-9), 8, 0.28, 18, C.water); put(S, BOX, X(17), -0.96, Z(H + 6), 8, 0.28, 12, C.water); put(S, BOX, X(30), -0.34, Z(-8), 18, 0.5, 16, C.grass[1]); put(S, BOX, X(27.5), -0.06, Z(-8), 3, 0.02, 16, C.road[1]); put(S, BOX, X(44), -0.34, Z(8), 18, 0.5, 34, C.grass[0]); put(S, BOX, X(28), -0.36, Z(H + 6), 14, 0.5, 12, C.grass[2]); put(S, BOX, X(2), -0.36, Z(H + 6), 22, 0.5, 12, 0x6e6458); put(S, BOX, X(-9), -0.36, Z(12), 18, 0.5, 40, 0x6e6458);
    for (let i = 0; i < 46; i++) { const a = hash(i, 41), b = hash(i, 42), north = i < 28, x = north ? 21.5 + a * 20 : 36.6 + a * 6, z = north ? -0.8 - b * 9 : b * 23; if (north && x > 25.4 && x < 29.6) continue; pine(S, X(x), Z(z), 1.1 + hash(i, 43) * 0.7, hash(i, 44)); }

    group.add(S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
    return Object.assign(finishCity(group, lamps, pools), { smoke });
  }

  function camp(zone, grid) {
    const S = new Merge(), G = new Merge(), group = new THREE.Group(), lamps = [], pools = [], W = zone.w, H = zone.h;
    const X = (x) => x - W / 2, Z = (z) => z - H / 2, burning = !(zone.spots || []).some((s) => s.id.startsWith('wood'));
    const floor = [0x5c6a44, 0x55633f, 0x64704a, 0x6c6c46], dirt = [0x7c6a50, 0x74634a];
    for (let z = -3; z < H + 3; z++) for (let x = -3; x < W + 3; x++) {
      const c = cellAt(grid, x, z), out = x < 0 || z < 0 || x >= W || z >= H, h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5), near = Math.hypot(x - 9, z - 8) < 2.3;
      put(S, BOX, px, -0.28, pz, 1, 0.56, 1, near || (x >= 12 && x <= 14 && z > 12) ? dirt[h > 0.5 ? 1 : 0] : floor[Math.floor(h * 4)]);
      if (c === 'Y' || (out && h > 0.35 && !(z >= H && x > 9 && x < 17))) { if (!(z >= H - 3 && z < H && x > 3 && x < 17 && c !== 'Y')) pine(S, px + (h - 0.5) * 0.4, pz, z >= H - 5 || x >= W - 4 ? 0.34 + hash(z, x) * 0.14 : 1.05 + hash(z, x) * 0.7, h, true); }
      if (c === '.' && h < 0.2) for (let i = 0; i < 3; i++) put(S, CONE, px + (hash(x, z, i) - 0.5) * 0.7, 0.1, pz + (hash(z, x, i) - 0.5) * 0.7, 0.04, 0.26, 0.04, 0x7c8a54);
      if (c === 'o') { put(S, ROCK, px, 0.24, pz, 0.5, 0.42, 0.44, 0x7a7c80, h * 6); put(S, ROCK, px + 0.35, 0.1, pz + 0.3, 0.22, 0.18, 0.2, 0x6c6e74, h); }
      if (c === 'l' && cellAt(grid, x - 1, z) !== 'l') { put(S, CYL, px + 1, 0.24, pz + 0.1, 0.25, 2.8, 0.25, C.wood[1], 0, 0, null, Math.PI / 2); for (const s of [-1.41, 1.41]) put(S, CYL, px + 1 + s, 0.24, pz + 0.1, 0.19, 0.03, 0.19, 0xc8a878, 0, 0, null, Math.PI / 2); }
    }
    put(S, BOX, 0, -0.62, 0, W + 60, 0.5, H + 60, 0x3c4632);   // dark meadow all around, the clearing doesn't end in the air
    // the tent, a bit crooked, and what they carry
    { const x = X(6), z = Z(6); put(S, GABLE, x, 0, z, 2.1, 1.65, 2.1, 0xb49a6c, Math.PI / 2 + 0.06, 0, 0xc8b080); put(S, BOX, x + 0.04, 0.44, z + 1.06, 0.5, 0.88, 0.04, 0x2e261e, 0.06); put(S, CYL, x, 0.9, z + 1.1, 0.04, 1.8, 0.04, C.wood[1], 0, 0, null, 0.05); put(S, ROCK, x + 1.35, 0.2, z + 0.9, 0.3, 0.24, 0.26, 0x7a4a3a); put(S, BOX, x + 1.3, 0.12, z + 0.3, 0.4, 0.24, 0.5, 0x5a6a7a, 0.4); }
    // Lucien's easel: a dark canvas, paints on the grass
    { const x = X(12.5), z = Z(6.5); for (const s of [-0.26, 0.26]) put(S, CYL, x + s, 0.62, z, 0.035, 1.3, 0.035, C.wood[2], 0, 0, null, -s * 0.35); put(S, CYL, x, 0.55, z - 0.24, 0.035, 1.2, 0.035, C.wood[2], 0, -0.3); put(S, BOX, x, 0.98, z + 0.06, 0.78, 0.6, 0.05, 0xf0e6d0, 0, -0.12); put(S, BOX, x, 0.98, z + 0.095, 0.66, 0.48, 0.02, 0x2c3a5c, 0, -0.12); put(S, BOX, x - 0.1, 1.06, z + 0.1, 0.08, 0.08, 0.02, 0xffd27a, 0, -0.12); for (let i = 0; i < 5; i++) put(S, CYL, x + 0.46 + (i % 3) * 0.13, 0.05, z + 0.3 + (i >> 1) * 0.13, 0.045, 0.1, 0.045, [0xe0523a, 0xf4d860, 0x3a7ac0, 0x3a9a7a, 0xf0f0e8][i]); }
    const fx = X(9.5), fz = Z(8.5);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; put(S, ROCK, fx + Math.cos(a) * 0.46, 0.07, fz + Math.sin(a) * 0.46, 0.13, 0.1, 0.13, 0x74767a, a); }
    for (let i = 0; i < (burning ? 5 : 2); i++) put(S, CYL, fx, 0.14 + (i % 2) * 0.05, fz, 0.06, 0.7, 0.06, i % 2 ? 0x3a2a20 : C.wood[1], i * 1.25, Math.PI / 2.3);
    if (burning) { lamps.push({ x: fx, y: 0.6, z: fz, color: 0xff9a40, s: 4.6 }); pools.push({ x: fx, z: fz, r: 5.2, color: 0xff9440 }, { x: fx, z: fz, r: 2.4, color: 0xffb060 }); } else { lamps.push({ x: X(6.2), y: 1.2, z: Z(7.2), color: 0xffc878, s: 1.2 }); pools.push({ x: X(6.4), z: Z(7.6), r: 1.8, color: 0xffb060 }); }
    put(G, BOX, X(6.2), 1.2, Z(7.2), 0.14, 0.2, 0.14, C.lit);   // the lantern on the tent pole
    for (let i = 0; i < 16; i++) put(G, BOX, X(2 + hash(i, 71) * 16), 0.4 + hash(i, 72) * 1.3, Z(2 + hash(i, 73) * 12), 0.06, 0.06, 0.06, 0xe0f890);   // fireflies

    group.add(S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
    const out = finishCity(group, lamps, pools);
    if (burning) {   // three tongues that lick up and down
      const fire = [[0xff7a2a, 0.27, 0.8], [0xffa83a, 0.19, 0.62], [0xffe08a, 0.1, 0.4]].map(([c, r, h], i) => { const m = new THREE.Mesh(CONE, new THREE.MeshBasicMaterial({ color: c })); m.position.set(fx + (i - 1) * 0.05, 0.14 + h / 2, fz + i * 0.05); m.userData.r = r; m.userData.h = h; group.add(m); return m; });
      const light = new THREE.PointLight(0xff9a48, 26, 9, 1.6); light.position.set(fx, 1.3, fz); group.add(light);
      const was = out.anim; out.anim = (t, dt) => { if (was) was(t, dt); fire.forEach((m, i) => { const h = m.userData.h * (1 + 0.2 * Math.sin(t * (9 + i * 3) + i)); m.scale.set(m.userData.r, h, m.userData.r); m.position.y = 0.12 + h / 2; m.rotation.y = t * (1 + i); }); light.intensity = 25 + 4 * Math.sin(t * 11) + 2 * Math.sin(t * 17); };
      out.anim(0, 0);
    }
    return out;
  }

  // v2.183 the forest road the morning after (rafiRoad.js): pines, a climbing road, a handcart on its side.
  function pineroad(zone, grid) {
    const S = new Merge(), G = new Merge(), group = new THREE.Group(), lamps = [], pools = [], W = zone.w, H = zone.h;
    const X = (x) => x - W / 2, Z = (z) => z - H / 2, floor = [0x7a8450, 0x727c4a, 0x868c56, 0x8c8450], road = (z, x) => x < 12 ? z >= 8 && z <= 10 : z >= 7 && z <= 9;
    for (let z = -4; z < H + 4; z++) for (let x = -5; x < W + 5; x++) {
      const c = cellAt(grid, x, z), out = x < 0 || z < 0 || x >= W || z >= H, h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5), way = c === 'r' || road(z, x);
      put(S, BOX, px, way ? -0.3 : -0.28, pz, 1, 0.56, 1, way ? C.road[Math.floor(h * 4)] : floor[Math.floor(h * 4)]);
      if (way && h > 0.82) put(S, ROCK, px + h - 0.9, 0.0, pz + 0.2, 0.12, 0.07, 0.1, C.stone[1], h * 6);
      if (c === 'Y' || (out && !way && h > 0.3)) { if (z < H || h > 0.6) pine(S, px + (h - 0.5) * 0.4, pz, z >= H - 6 || x >= W - 2 ? 0.38 + hash(z, x) * 0.14 : 1.05 + hash(z, x) * 0.75, hash(x, z, 3)); }
      if ((c === '.' || c === 'W') && !way && h < 0.3) for (let i = 0; i < 3; i++) put(S, CONE, px + (hash(x, z, i) - 0.5) * 0.7, 0.1, pz + (hash(z, x, i) - 0.5) * 0.7, 0.05, 0.28, 0.05, i ? 0x9ca050 : 0x6c7c44);
      if (c === 'o') { put(S, ROCK, px, 0.26, pz, 0.52, 0.46, 0.46, 0x8c8a82, h * 6); put(S, ROCK, px + 0.36, 0.1, pz + 0.3, 0.22, 0.18, 0.2, 0x7c7a74, h); }
      if (c === 'l' && cellAt(grid, x - 1, z) !== 'l') { put(S, CYL, px + 1, 0.24, pz, 0.25, 2.8, 0.25, C.wood[1], 0, 0, null, Math.PI / 2); for (const s of [-1.41, 1.41]) put(S, CYL, px + 1 + s, 0.24, pz, 0.19, 0.03, 0.19, 0xc8a878, 0, 0, null, Math.PI / 2); }
      if (c === 's') { put(S, CYL, px, 0.9, pz, 0.06, 1.8, 0.06, C.wood[1]); put(S, BOX, px + 0.28, 1.55, pz, 0.95, 0.24, 0.05, C.white); put(S, BOX, px - 0.2, 1.24, pz, 0.7, 0.2, 0.05, C.white, 0.25); put(S, CONE, px + 0.84, 1.55, pz, 0.12, 0.2, 0.03, C.white, 0, 0, null, -Math.PI / 2); }
    }
    put(S, BOX, 0, -0.62, 0, W + 60, 0.5, H + 60, 0x6a7446);
    // the handcart on its side, its wheels in the air, bags and papers around it
    { let qx = 20; for (let i = W; i--;) if (cellAt(grid, i, 11) === 'q') qx = i; const x = X(qx + 1), z = Z(11.5); put(S, BOX, x, 0.42, z + 0.1, 1.5, 0.8, 0.12, C.wood[0], 0, 0.12); put(S, BOX, x, 0.12, z - 0.2, 1.5, 0.12, 0.6, C.wood[2]); put(S, BOX, x, 0.8, z - 0.1, 1.5, 0.1, 0.5, C.wood[2]); for (const s of [-0.5, 0.5]) { put(S, CYL, x + s, 0.45, z + 0.3, 0.34, 0.07, 0.34, 0x4a3424, 0, Math.PI / 2 + 0.12); put(S, CYL, x + s, 0.45, z + 0.34, 0.1, 0.12, 0.1, C.iron, 0, Math.PI / 2 + 0.12); } put(S, BOX, x + 1.05, 0.2, z - 0.1, 0.8, 0.06, 0.06, C.wood[1], 0.2, 0, null, 0.2);
      put(S, ROCK, x - 0.75, 0.16, z - 0.75, 0.28, 0.22, 0.24, 0x8a3a3a); put(S, ROCK, x - 0.2, 0.13, z - 0.95, 0.22, 0.18, 0.2, C.sack); put(S, BOX, x + 0.5, 0.12, z - 0.9, 0.34, 0.2, 0.26, 0x5a6a7a, 0.5); for (let i = 0; i < 8; i++) put(S, BOX, x - 1.4 + hash(i, 5) * 3, 0.02, z - 1.3 - hash(i, 6) * 1.2, 0.2, 0.012, 0.26, C.white, hash(i, 7) * 6); }
    group.add(S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));
    return finishCity(group, lamps, pools);
  }

  return {
    pineroad: {
      build: pineroad, clear: 0xc4ccb8, fog: 0xc4ccb8, hemi: [0xf4f0dc, 0x5c6444, 1.75], amb: [0x8c9078, 0.8], sun: [0xffe6b4, 2.0], sunPos: [-8, 12, 6], isoFog: [44, 78],
      particles: { color: 0xf4e8b0, fall: 0.12, opacity: 0.5, size: 0.05 },
      radar: { Y: '#3c5038', o: '#8c8a82', l: '#7a5a3c', q: '#8a6846', s: '#e8e0cc', r: '#a48f6e', W: '#6a7446', '.': '#7a8450' }
    },
    tollbridge: {
      build: bridge, clear: 0xb9ad9a, fog: 0xb9ad9a, hemi: [0xf0e4cc, 0x6a5c48, 1.75], amb: [0x8a7c6c, 0.85], sun: [0xffcf96, 1.9], sunPos: [-9, 12, 7], isoFog: [46, 80],
      particles: { color: 0xe8a050, fall: 0.35, opacity: 0.55, size: 0.07 },
      radar: { '#': '#5a3c30', W: '#8a7c68', '~': '#4c6a72', '=': '#b1a693', r: '#a48f6e', Y: '#3c5038', h: '#c4b08c', t: '#b03a2c', p: '#d8c8a8', q: '#7a5a3c', L: '#ffc878', T: '#8a6846', x: '#7a5a3c', b: '#6b4e34', g: '#c8a850', B: '#e04a3a', '.': '#8c8458' }
    },
    nightcamp: {
      build: camp, clear: 0x0d1220, fog: 0x0f1524, hemi: [0x8a9cc8, 0x2a2c24, 1.0], amb: [0x4c5470, 0.8], sun: [0xa8bcec, 0.85], sunPos: [7, 13, -5], isoFog: [44, 74],
      particles: { color: 0xffb060, fall: -0.45, opacity: 0.4, size: 0.04 },
      radar: { Y: '#2c4030', o: '#7a7c80', l: '#7a5a3c', t: '#b49a6c', f: '#ff9440', e: '#f0e6d0', r: '#7c6a50', '.': '#4a5638' }
    }
  };
}

/* ------------------------------ the bridge as a battlefield ------------------------------ */
export const BRIDGE_LOOK = {
  bg: 'radial-gradient(80% 40% at 70% 6%,#ffe0b0cc,#0000 72%),linear-gradient(180deg,#d8bf9c 0%,#c4b39c 46%,#8f9490 100%)', keepBg: true,
  hemi: [0xf4e8d4, 0x6a6458, 1.6], key: [0xffd6a0, 2.6], fill: [0xffb070, 16], fillY: 2.6, rim: [0xffe0b8, 0.8], fog: [0xc0b29c, 20, 58], fogExp: [0xc0b29c, 0.011],
  tiles: { Plains: 0xa89c88, Water: 0x4c6a72, Forest: 0x6f7a4a, Lava: 0x7a3a2a, Ice: 0x9cc8e6 }, frame: true, frameColor: 0x6e6252, baseColor: 0x4a4238, edge: 0x2a241c, stone: 0xa89d8a, floor: 0x466068
};
// Worn paving stones, wheel ruts down the middle.
export const bridgeTile = (T) => (g, rnd, base) => {
  const { S, shade, blotches, grain } = T; g.fillStyle = shade(base, -0.3); g.fillRect(0, 0, S, S);
  for (let r = 0; r < 3; r++) { const h = S / 3, off = (r % 2) * S * 0.24; for (let x = -off; x < S;) { const w = S * (0.3 + rnd() * 0.2); g.fillStyle = shade(base, -0.06 + rnd() * 0.16); g.fillRect(x + 3, r * h + 3, w - 6, h - 6); x += w; } }
  blotches(g, rnd, 6, 'rgba(70,60,44,A)', 0.2); g.fillStyle = 'rgba(40,32,22,.16)'; for (const x of [0.26, 0.68]) g.fillRect(S * x, 0, S * 0.07, S); grain(g, rnd, 900, 0.08);
};
export function bridgeObstacle(kit, kind, x, z) {
  const THREE = THREE_, { M, MT, shared, glowSprite } = kit, g = new THREE.Group(), alt = (x * 3 + z) % 2 === 0;
  const mesh = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m; };
  const box = (w, h, d) => shared('g.tb.' + [w, h, d], () => new THREE.BoxGeometry(w, h, d)), cyl = (a, b, h) => shared('g.tb.c' + [a, b, h], () => new THREE.CylinderGeometry(a, b, h, 12)), ball = (r) => shared('g.tb.b' + r, () => new THREE.IcosahedronGeometry(r, 0));
  const stone = shared('tb.stone', () => MT('sandstone', 0xb0a490, 0.88)), iron = shared('tb.iron', () => MT('iron', 0x33343a, 0.5, 0.5)), wood = shared('tb.wood', () => MT('wood', 0x8a6846, 0.85)), sack = shared('tb.sack', () => M(0xb8a278, 0.95));
  if (kind === 'Pillar') {   // a gate pillar with a lamp
    mesh(box(0.8, 0.3, 0.8), stone, 0, 0.15, 0); mesh(box(0.6, 1.5, 0.6), stone, 0, 1.0, 0); mesh(box(0.8, 0.16, 0.8), stone, 0, 1.82, 0); mesh(box(0.24, 0.34, 0.24), shared('tb.lamp', () => M(0xffe0a0, 0.3, 0.1, 0xffb050, 1.5)), 0, 2.08, 0); mesh(box(0.34, 0.07, 0.34), iron, 0, 2.29, 0);
    const h = glowSprite(0xffb860, 1.6, 1.6, 0.55); h.position.y = 2.08; g.add(h);
  } else if (alt) { mesh(cyl(0.3, 0.27, 0.7), wood, -0.12, 0.35, 0); for (const y of [0.16, 0.54]) mesh(cyl(0.32, 0.31, 0.06), iron, -0.12, y, 0); mesh(ball(0.26), sack, 0.26, 0.2, 0.18); mesh(ball(0.22), sack, 0.22, 0.17, -0.24); }
  else { mesh(box(0.8, 0.58, 0.8), wood, 0, 0.29, 0).rotation.y = 0.18; mesh(ball(0.2), sack, 0.08, 0.72, 0.05); mesh(box(0.34, 0.2, 0.26), wood, -0.16, 0.68, -0.14); }
  return { obj: g, anim: null };
}
export function bridgeSurroundings(kit, size, ts, look, rnd) {
  const THREE = THREE_, { M, MT, boxes, windows, particles, occInst, glowSprite } = kit, group = new THREE.Group(), anim = [], half = size * ts / 2;
  const river = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M(look.floor, 0.45, 0.15)); river.rotation.x = -Math.PI / 2; river.position.y = -0.62; river.receiveShadow = true; group.add(river);
  // the bridge goes on at both ends, onto the two banks
  const stone = MT('sandstone', 0xa89d8a, 0.9), w = 5 * ts, deck = [], rail = [], posts = [];
  for (const s of [-1, 1]) { deck.push({ x: 0, y: -0.36, z: s * (half + 4.4), w, h: 0.5, d: 8.2 }); for (const e of [-1, 1]) { rail.push({ x: e * (w / 2 - 0.14), y: 0.12, z: s * (half + 4.4), w: 0.28, h: 0.5, d: 8.2 }); for (let i = 0; i < 3; i++) posts.push({ x: e * (w / 2 - 0.14), y: 0.2, z: s * (half + 1.6 + i * 2.8), w: 0.44, h: 0.76, d: 0.44 }); } }
  group.add(boxes(deck, stone), boxes(rail, stone), boxes(posts, stone));
  const banks = [{ x: 0, y: -0.5, z: half + 15.5, w: 70, h: 0.5, d: 14 }]; group.add(boxes(banks, M(0x7c7264, 0.95)), boxes([{ x: 0, y: -0.5, z: -(half + 15.5), w: 70, h: 0.5, d: 14 }], M(0x8a8450, 0.95)));
  const blds = [], roofs = [], lit = []; for (let i = 0; i < 9; i++) { const x = (i - 4) * 4.4, h = 3.4 + rnd() * 2.6, z = half + 13; if (Math.abs(x) < 3) continue; blds.push({ x, y: h / 2 - 0.3, z, w: 3.8, h, d: 3 }); roofs.push({ x, y: h - 0.2, z, w: 4, h: 0.3, d: 3.3 }, { x, y: h + 0.1, z, w: 3.9, h: 0.35, d: 1.9 }); for (let k = 0; k < 4; k++) if (rnd() < 0.6) lit.push({ x: x - 1.2 + k * 0.8, y: 1 + (k % 2) * 1.2, z: z - 1.52, s: 0.4 }); }
  group.add(occInst(boxes(blds, MT('brick', 0x7a4c3c, 0.9))), boxes(roofs, M(0x474a52, 0.9)), windows(lit, 0xffc878));
  // pines on the far bank, two tiers each
  const n = 54, cone = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), M(0x465a3c, 0.95), n * 2), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < n; i++) { let x = (rnd() - 0.5) * 62; if (Math.abs(x) < 4) x = 4 * Math.sign(x || 1) + x; const z = -(half + 9.5 + rnd() * 9), s = 1.1 + rnd() * 0.9; cone.setMatrixAt(i * 2, m.compose(v.set(x, 1.1 * s - 0.3, z), q, sc.set(1.05 * s, 2.3 * s, 1.05 * s))); cone.setMatrixAt(i * 2 + 1, m.compose(v.set(x, 2.3 * s - 0.3, z), q, sc.set(0.75 * s, 2 * s, 0.75 * s))); }
  group.add(cone);
  const h = glowSprite(0xffe0b0, 26, 9, 0.35); h.position.set(8, 5, -(half + 20)); group.add(h);
  const leaves = particles(46, 0xd08a40, 0.11, half + 5, 6, (a, i, t, s, top) => { let y = a[i * 3 + 1] - 0.012; if (y < -0.4) y = top; a[i * 3 + 1] = y; a[i * 3] += Math.sin(t * 0.8 + s) * 0.008; }, 0.75, false); group.add(leaves.pts); anim.push(leaves.anim);
  return { group, anim };
}

/* ------------------------------ the forest road as a battlefield (v2.183, rafiRoad.js) ------------------------------ */
export const PINE_LOOK = {
  ...BRIDGE_LOOK, bg: 'radial-gradient(80% 40% at 30% 6%,#fff2c8cc,#0000 72%),linear-gradient(180deg,#dcdcc0 0%,#c4ccb0 46%,#8c9a74 100%)',
  hemi: [0xf6f2e0, 0x5c6444, 1.65], key: [0xffe4b0, 2.6], fill: [0xe0d890, 13], rim: [0xfff0d0, 0.8], fog: [0xc4ccb4, 20, 58], fogExp: [0xc4ccb4, 0.011],
  tiles: { Plains: 0xa08e68, Water: 0x4c6a72, Forest: 0x6f7f4a, Lava: 0x7a3a2a, Ice: 0x9cc8e6 }, frameColor: 0x6a5a40, baseColor: 0x463c2c, edge: 0x282418, stone: 0x9a9080, floor: 0x76824c
};
// Trodden earth with needles and small stones.
export const pineTile = (T) => (g, rnd, base) => {
  const { S, shade, blotches, grain } = T; g.fillStyle = shade(base, -0.04); g.fillRect(0, 0, S, S); blotches(g, rnd, 9, 'rgba(84,72,44,A)', 0.24); blotches(g, rnd, 5, 'rgba(112,126,66,A)', 0.26);
  g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = rnd() * S, y = rnd() * S, a = rnd() * 6.3, l = S * (0.03 + rnd() * 0.04); g.strokeStyle = rnd() < 0.5 ? 'rgba(120,84,40,.5)' : 'rgba(80,92,48,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (let i = 0; i < 6; i++) { const r = S * (0.012 + rnd() * 0.02); g.fillStyle = shade(base, -0.24 + rnd() * 0.34); g.beginPath(); g.ellipse(rnd() * S, rnd() * S, r * 1.3, r, rnd() * 3, 0, 7); g.fill(); } grain(g, rnd, 900, 0.09);
};
export function pineObstacle(kit, kind, x, z) {
  const THREE = THREE_, { M, MT, shared } = kit, g = new THREE.Group();
  const mesh = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m; };
  const cyl = (a, b, h) => shared('g.pr.c' + [a, b, h], () => new THREE.CylinderGeometry(a, b, h, 9)), ball = (r) => shared('g.pr.b' + r, () => new THREE.IcosahedronGeometry(r, 0));
  if (kind === 'Pillar') {   // a tall pine
    const leaf = shared('pr.leaf', () => M(0x465c3c, 0.95)), tip = shared('pr.tip', () => M(0x587048, 0.95)); mesh(cyl(0.12, 0.17, 0.8), shared('pr.bark', () => MT('wood', 0x6b4e34, 0.95)), 0, 0.4, 0);
    mesh(cyl(0.02, 0.5, 0.95), leaf, 0, 1.0, 0); mesh(cyl(0.02, 0.4, 0.85), leaf, 0, 1.55, 0); mesh(cyl(0.01, 0.28, 0.75), tip, 0, 2.05, 0);
  } else { const rock = shared('pr.rock', () => MT('sandstone', 0x9c988c, 0.95)); mesh(ball(0.4), rock, -0.06, 0.24, 0).rotation.set(x, z, 0.4); mesh(ball(0.24), rock, 0.28, 0.14, 0.22).rotation.y = x + z; mesh(ball(0.15), rock, -0.3, 0.09, 0.3); }
  return { obj: g, anim: null };
}
export function pineSurroundings(kit, size, ts, look, rnd) {
  const THREE = THREE_, { M, boxes, particles, glowSprite } = kit, group = new THREE.Group(), anim = [], half = size * ts / 2;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M(look.floor, 0.95)); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.5; ground.receiveShadow = true; group.add(ground);
  group.add(boxes([-1, 1].map((s) => ({ x: s * (half + 13), y: -0.52, z: 0, w: 26, h: 0.12, d: 3 * ts })), M(0xa08c68, 0.95)));   // the road goes on left and right
  const n = 96, cone = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), M(0x4a6040, 0.95), n * 2), m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const back = i < 62, x = back ? (rnd() - 0.5) * 60 : (rnd() < 0.5 ? -1 : 1) * (half + 3 + rnd() * 18), z = back ? -(half + 3.5 + rnd() * 16) : (rnd() < 0.5 ? -1 : 1) * (3.2 + rnd() * 9), low = z > half * 0.4, s = low ? 0.5 + rnd() * 0.3 : 1.1 + rnd() * 1.0;
    cone.setMatrixAt(i * 2, m.compose(v.set(x, 1.1 * s - 0.4, z), q, sc.set(1.05 * s, 2.3 * s, 1.05 * s))); cone.setMatrixAt(i * 2 + 1, m.compose(v.set(x, 2.3 * s - 0.4, z), q, sc.set(0.75 * s, 2 * s, 0.75 * s)));
  }
  group.add(cone); const h = glowSprite(0xfff0c0, 26, 10, 0.32); h.position.set(-9, 6, -(half + 21)); group.add(h);
  const dust = particles(40, 0xf4e8b0, 0.08, half + 4, 5, (a, i, t, s, top) => { let y = a[i * 3 + 1] - 0.005; if (y < -0.3) y = top; a[i * 3 + 1] = y; a[i * 3] += Math.sin(t * 0.6 + s) * 0.006; }, 0.7, false); group.add(dust.pts); anim.push(dust.anim);
  return { group, anim };
}
