// The Square (squareZone.js): the walkable place (squareLooks, for explore.js) and the plaza as a battlefield (storyArenas.js
// uses SQUARE_LOOK, squareTile, squareObstacle, squareSurroundings). Golden hour: cream marble, terracotta roofs, painted
// walls. The smog of the slums only creeps in at the west edge, thickest at the archway down to Slum Sector 3.
import * as THREE_ from '../vendor/three.module.min.js';

const C = {
  pave: [0xd9c3a0, 0xd2ba95, 0xe0cbaa, 0xccb28c], marble: [0xf1e8d6, 0xe7dcc6], inlay: 0xb8694a, wall: [0xead9ba, 0xe4cba0, 0xf0e2c6, 0xe0bd94, 0xead2b4], trim: 0xf7f0e2, shade: 0x6e5644,
  roof: [0xc2603c, 0xb4553a, 0xcb6c45], roof2: 0xdd8a5e, sooty: [0x8f8478, 0x7d746c], sootRoof: 0x6e4a40, glass: 0x5f7484, lit: 0xffd48a, wood: [0x8a6040, 0x76502f, 0x9a6e48], leaf: [0x5c7a3c, 0x4b6a34, 0x6b8a44],
  water: 0x6fc0cc, iron: 0x3c3a3c, cloth: [0xd8523a, 0x2f8f8a, 0xe2a63a, 0x7a5aa0], paint: [0xe0523a, 0xf0a030, 0xf4d860, 0x3a9a7a, 0x3a7ac0, 0x8a5ab0, 0xf08aa0], warm: 0xffcf80
};

export function squareLooks({ THREE, Merge, put, BOX, CYL, CONE, ROCK, GABLE: PRISM, hash, finishCity, cellAt, softTexture }) {
  function build(zone, grid, open = new Set()) {
    const S = new Merge(), G = new Merge(), E = new Merge(), group = new THREE.Group(), lamps = [], pools = [], W = zone.w, H = zone.h;
    const X = (x) => x - W / 2, Z = (z) => z - H / 2, at = (x, z) => cellAt(grid, x, z), paint = (i) => C.paint[((i % 7) + 7) % 7];

    /* ground: warm slabs, the marble plaza with a red border, the gallery steps */
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5); if (c === '#' || c === 'h' || c === 't') continue;
      const plaza = x >= 11 && x <= 22 && z >= 8 && z <= 18, edge = plaza && (x === 11 || x === 22 || z === 8 || z === 18);
      if (c === 'S') { for (let i = 0; i < 3; i++) put(S, BOX, px, 0.03 + i * 0.05, Z(5.72 - i * 0.24), 1, 0.06, 0.5, C.marble[i % 2]); continue; }
      const soot = Math.max(0, 1 - Math.hypot(x - 1, z - 21) / 6);
      put(S, BOX, px, -0.27, pz, 0.985, 0.54, 0.985, edge ? C.inlay : plaza ? C.marble[(x + z) % 2] : soot > 0.45 ? 0x9a8c7c : soot > 0.12 ? 0xbaa68a : C.pave[Math.floor(h * 4)]);
      if (plaza && !edge && (x + z) % 4 === 0) put(S, BOX, px, 0.004, pz, 0.34, 0.012, 0.34, C.inlay, Math.PI / 4);
    }

    /* the town houses along the north and the west: arcades below, shutters above, terracotta on top */
    const house = (a0, len, h, k, west, soot = false) => {
      const wall = soot ? C.sooty[k % 2] : C.wall[k % 5], cu = a0 + len / 2, px = west ? X(1) : X(cu), pz = west ? Z(cu) : Z(1), face = west ? X(2) : Z(2);
      put(S, BOX, px, h / 2, pz, west ? 2 : len, h, west ? len : 2, wall);
      put(S, BOX, px, h - 0.05, pz, west ? 2.16 : len, 0.16, west ? len : 2.16, soot ? 0xa09488 : C.trim); put(S, BOX, px, 1.92, pz, west ? 2.1 : len, 0.09, west ? len : 2.1, soot ? 0xa09488 : C.trim);
      put(S, PRISM, px, h, pz, len + 0.1, 0.95, 2.4, soot ? C.sootRoof : C.roof[k % 3], west ? Math.PI / 2 : 0, 0, soot ? 0x7e5a4e : C.roof2);
      const on = (mg, geo, u, y, w, hh, d, col, off = 0.02) => (west ? put(mg, geo, face + off, y, Z(cu + u), d, hh, w, col) : put(mg, geo, X(cu + u), y, face + off, w, hh, d, col));
      const n = Math.max(1, Math.round(len / 1.5));
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n - 0.5) * len, r = hash(a0 + i, k, 4);
        on(S, BOX, u, 0.62, 0.72, 1.24, 0.06, C.shade); if (west) put(S, CYL, face + 0.02, 1.24, Z(cu + u), 0.36, 0.06, 0.36, C.shade, 0, 0, null, Math.PI / 2); else put(S, CYL, X(cu + u), 1.24, face + 0.02, 0.36, 0.06, 0.36, C.shade, 0, Math.PI / 2);
        for (const s of [-0.46, 0.46]) on(S, BOX, u + s, 0.7, 0.14, 1.4, 0.16, C.trim, 0.06);
        for (let y = 2.55, f = 0; y < h - 0.5; y += 1.15, f++) {
          const lit = r > 0.62 && f === 0; on(lit ? G : S, BOX, u, y, 0.42, 0.62, 0.05, lit ? C.lit : C.glass); if (!lit && hash(a0 + i, k + f, 9) > 0.45) on(E, BOX, u, y, 0.42, 0.62, 0.06, C.lit);
          for (const s of [-0.34, 0.34]) on(S, BOX, u + s, y, 0.2, 0.68, 0.07, soot ? 0x5a5650 : [0x3f8078, 0xa8503a, 0x5a7a4a][k % 3]);
          if (f === 0 && !soot && r < 0.4) { on(S, BOX, u, y - 0.42, 0.6, 0.14, 0.2, C.wood[1], 0.1); for (const s of [-0.18, 0.02, 0.2]) on(S, ROCK, u + s, y - 0.3, 0.11, 0.11, 0.11, paint(i + k + Math.round(s * 9)), 0.12); }
        }
      }
    };
    [[2, 5, 4.6], [7, 4, 5.4], [11, 3, 4.8], [14, 5, 6.2], [19, 4, 5.8], [23, 3, 5], [26, 5, 5.6], [31, 3, 4.6]].forEach(([x, l, h], i) => house(x, l, h, i, false));
    [[0, 6, 5.2], [6, 7, 4.8], [13, 3, 5.4]].forEach(([z, l, h], i) => house(z, l, h, i + 2, true));
    house(16, 4, 4.7, 0, true, true); house(23, 2, 4.4, 1, true, true);

    /* the archway down to the slums: soot, a gate until the prologue is over */
    const free = open.has('slums'), ax = X(1);
    for (const z of [20.25, 22.75]) put(S, BOX, ax, 1.7, Z(z), 2, 3.4, 0.5, C.sooty[0]);
    put(S, BOX, ax, 3.75, Z(21.5), 2.1, 1.1, 3.1, C.sooty[1]); put(S, BOX, ax, 4.36, Z(21.5), 2.3, 0.16, 3.3, 0xa09488); put(S, BOX, X(0.7), 1.6, Z(21.5), 0.1, 3.2, 2.1, 0x1c1a1c);
    for (let i = 0; i < 3; i++) put(S, BOX, X(1.75 - i * 0.35), -0.02 + i * -0.02, Z(21.5), 0.34, 0.1, 2, 0x5c554e);
    if (!free) { for (let i = 0; i < 6; i++) put(S, BOX, X(1.75), 1.55, Z(20.7 + i * 0.32), 0.07, 3.1, 0.07, C.iron); for (const y of [0.5, 1.6, 2.7]) put(S, BOX, X(1.75), y, Z(21.5), 0.08, 0.08, 2, C.iron); }
    put(G, BOX, X(2.08), 3.5, Z(21.5), 0.06, 0.24, 0.24, free ? 0x5aff9a : 0xff5a4a); lamps.push({ x: X(2.2), y: 3.5, z: Z(21.5), color: free ? 0x5aff9a : 0xff5a4a, s: 1 });

    /* two homes, one shared wall */
    const home = (x0, wall, roof, door, shut, k) => {
      const cx = X(x0 + 2), cz = Z(3.5), f = Z(5) + 0.02;
      put(S, BOX, cx, 1.25, cz, 3.96, 2.5, 3, wall); put(S, PRISM, cx, 2.5, cz, 4.1, 1.35, 3.5, roof, 0, 0, C.roof2); put(S, BOX, cx, 0.12, f, 3.96, 0.24, 0.08, 0xcdb898);
      const dx = X(x0 + (k ? 1.25 : 2.75));   // the doors stand next to each other
      put(S, BOX, dx, 0.72, f + 0.02, 0.92, 1.44, 0.08, C.trim); put(S, BOX, dx, 0.68, f + 0.05, 0.72, 1.32, 0.08, door); put(S, BOX, dx, 0.03, f + 0.3, 1.1, 0.08, 0.5, C.trim);
      for (let i = 0; i < 5; i++) put(S, BOX, dx + (i % 2 ? 0.14 : -0.14), 0.24 + i * 0.22, f + 0.1, 0.13, 0.1, 0.02, k ? [0xf7f0e2, 0xcfe0f0][i % 2] : paint(i * 2), i * 0.7);   // painted by hand
      put(G, BOX, dx + (k ? 0.62 : -0.62), 1.42, f + 0.08, 0.14, 0.2, 0.12, C.warm); lamps.push({ x: dx + (k ? 0.62 : -0.62), y: 1.42, z: f + 0.1, color: 0xffc070, s: 1 }); pools.push({ x: dx, z: Z(6), r: 1.5 });
      const wx = X(x0 + (k ? 2.85 : 1.15)); put(G, BOX, wx, 1.35, f, 0.86, 0.72, 0.05, C.lit); put(S, BOX, wx, 1.35, f + 0.03, 0.05, 0.72, 0.04, C.trim); put(S, BOX, wx, 1.35, f + 0.03, 0.86, 0.05, 0.04, C.trim);
      for (const s of [-0.58, 0.58]) put(S, BOX, wx + s, 1.35, f + 0.03, 0.3, 0.84, 0.07, shut);
      put(S, BOX, wx, 0.86, f + 0.14, 1.1, 0.2, 0.26, C.wood[0]); for (let i = 0; i < 6; i++) put(S, ROCK, wx - 0.45 + i * 0.18, 1.03, f + 0.16, 0.12, 0.13, 0.12, i % 3 === 1 ? C.leaf[i % 3] : k ? [0xf7f0e2, 0x9ab8e8][i % 2] : [0xe0523a, 0xf4b03a][i % 2]);
      put(S, BOX, X(x0 + (k ? 3.2 : 0.8)), 3.6, Z(2.8), 0.36, 1, 0.36, 0xb0705a);
    };
    home(3, 0xf2dcc0, C.roof[0], 0xc8402e, 0xe08a4a, 0); home(7, 0xe6e4da, C.roof[1], 0x2f6a8a, 0x5a8aa0, 1);
    put(S, BOX, X(7), 1.5, Z(3.5), 0.16, 3, 3.3, C.trim); put(S, BOX, X(7), 0.5, Z(5.7), 0.2, 1, 1.4, C.trim);
    // Seraphina's crafts for sale by her door; Lucien's pictures drying on a line across the little yard
    put(S, BOX, X(4.2), 0.34, Z(5.62), 0.9, 0.08, 0.4, C.wood[2]); for (let i = 0; i < 4; i++) put(S, CYL, X(3.88 + i * 0.22), 0.47, Z(5.62), 0.07, 0.18, 0.07, paint(i)); for (const s of [-0.38, 0.38]) put(S, BOX, X(4.2 + s), 0.16, Z(5.62), 0.06, 0.32, 0.3, C.wood[1]);
    put(S, BOX, X(9.4), 2.14, Z(5.55), 2.9, 0.025, 0.025, 0x4a4038); put(S, BOX, X(10.85), 1.07, Z(5.55), 0.07, 2.14, 0.07, C.wood[1]);
    for (let i = 0; i < 4; i++) { const px = X(8.6 + i * 0.62); put(S, BOX, px, 1.86, Z(5.56), 0.46, 0.52, 0.03, 0xfaf4e6); put(S, BOX, px, 1.78, Z(5.58), 0.38, 0.2, 0.02, paint(i * 3 + 3)); put(S, BOX, px + 0.06, 1.98, Z(5.58), 0.16, 0.14, 0.02, paint(i * 2 + 1)); }

    /* the old gallery: a temple front with six columns */
    const gx = X(18.5); put(S, BOX, gx, 1.9, Z(3), 8.4, 3.8, 1.9, C.marble[1]); put(S, BOX, gx, 0.1, Z(3.6), 9, 0.2, 3, C.trim); put(S, BOX, gx, 3.75, Z(3.55), 9, 0.5, 3, C.trim); put(S, BOX, gx, 4.05, Z(3.55), 9.2, 0.12, 3.2, C.marble[1]);
    put(S, PRISM, gx, 4.1, Z(3.55), 9.2, 1.3, 3.2, C.roof[2], 0, 0, C.roof2); put(S, BOX, gx, 3.75, Z(5.06), 5.4, 0.26, 0.04, C.inlay);
    for (let i = 0; i < 6; i++) { const x = X(14.45 + i * 1.62); put(S, CYL, x, 1.85, Z(4.7), 0.25, 3.3, 0.25, C.trim); put(S, BOX, x, 0.28, Z(4.7), 0.66, 0.18, 0.66, C.marble[1]); put(S, BOX, x, 3.46, Z(4.7), 0.7, 0.16, 0.66, C.marble[1]); }
    put(G, BOX, gx, 1.3, Z(3.98), 1.3, 2.2, 0.06, 0xffc47a); lamps.push({ x: gx, y: 1.6, z: Z(4.6), color: 0xffb868, s: 1 }); pools.push({ x: gx, z: Z(6.4), r: 2.6 });
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = gx + s * (1.65 + i * 1.62); put(S, BOX, x, 1.8, Z(3.99), 0.9, 1.1, 0.06, C.wood[0]); put(S, BOX, x, 1.8, Z(4.03), 0.76, 0.94, 0.04, paint(i * 2 + (s > 0 ? 3 : 0))); put(S, BOX, x + 0.1, 1.62, Z(4.06), 0.4, 0.4, 0.02, paint(i + 2)); }

    /* murals: a rising sun over the market, a long wave on the west wall */
    const mx = X(28.5), mz = Z(2) + 0.09;
    put(S, BOX, mx, 2.5, mz, 4.6, 2.9, 0.05, 0x7fb8c8); put(S, BOX, mx, 1.45, mz + 0.02, 4.6, 0.8, 0.04, 0x3a8a7a); put(S, CYL, mx - 0.7, 2.6, mz + 0.03, 0.85, 0.04, 0.85, 0xf6c24a, 0, Math.PI / 2); put(S, CYL, mx - 0.7, 2.6, mz + 0.05, 0.55, 0.04, 0.55, 0xf08a3a, 0, Math.PI / 2);
    for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI, px = mx - 0.7 + Math.cos(a) * 1.25, py = 2.6 + Math.sin(a) * 1.02; put(S, BOX, px, py, mz + 0.03, 0.42, 0.12, 0.03, i % 2 ? 0xf6c24a : 0xe0623a, 0, 0, null, a); }
    for (let i = 0; i < 5; i++) put(S, CYL, mx - 1.9 + i * 0.95, 1.2, mz + 0.05, 0.42, 0.04, 0.42, paint(i * 2 + 3), 0, Math.PI / 2);
    put(S, BOX, mx + 1.35, 2.75, mz + 0.05, 0.5, 1.3, 0.03, 0xf2dcc0); put(S, CYL, mx + 1.35, 3.5, mz + 0.05, 0.26, 0.03, 0.26, 0xf0c060, 0, Math.PI / 2);   // somebody with yellow hair
    const wx = X(2) + 0.09; put(S, BOX, wx, 2.45, Z(9.7), 0.05, 2.5, 3.8, 0xf0e2c6);
    for (let i = 0; i < 12; i++) { const u = i / 11, y = 2.4 + Math.sin(u * 7) * 0.55; for (let k = 0; k < 3; k++) put(S, BOX, wx + 0.03, y - k * 0.32 + 0.3, Z(7.95 + u * 3.5), 0.03, 0.3, 0.36, [0x2f6a9a, 0x3a9a9a, 0x8ad0c8][k]); }

    /* the fountain: two basins and the statue of a painter */
    const fx = X(17), fz = Z(13);
    put(S, CYL, fx, 0.22, fz, 2.05, 0.44, 2.05, C.trim); put(S, CYL, fx, 0.46, fz, 2.12, 0.08, 2.12, C.marble[1]); put(G, CYL, fx, 0.5, fz, 1.82, 0.03, 1.82, C.water); put(S, CYL, fx, 0.85, fz, 0.4, 0.9, 0.4, C.trim); put(S, CYL, fx, 1.32, fz, 0.98, 0.16, 0.98, C.marble[1]); put(G, CYL, fx, 1.41, fz, 0.84, 0.02, 0.84, 0x9adce0);
    put(S, CYL, fx, 1.62, fz, 0.34, 0.5, 0.34, C.trim); const st = 0xfaf5ea;
    put(S, CONE, fx, 2.35, fz, 0.42, 1.2, 0.36, st); put(S, BOX, fx, 2.72, fz, 0.5, 0.5, 0.3, st); put(S, ROCK, fx, 3.16, fz, 0.19, 0.22, 0.19, st); put(S, BOX, fx + 0.36, 3.12, fz, 0.13, 0.74, 0.13, st, 0, 0, null, -0.35); put(S, BOX, fx + 0.52, 3.56, fz, 0.05, 0.42, 0.05, 0xe2b45a, 0, 0, null, -0.35); put(S, BOX, fx - 0.34, 2.6, fz + 0.14, 0.13, 0.5, 0.13, st, 0, 0.5); put(S, CYL, fx - 0.36, 2.42, fz + 0.32, 0.26, 0.05, 0.2, 0xe2b45a);

    /* small things, cell by cell */
    const stall = (x0, z0, w, k, trader) => {
      const cx = X(x0 + w / 2), cz = Z(z0 + (trader ? 1 : 0.5)), d = trader ? 1.9 : 1.2, c = C.cloth[k % 4];
      put(S, BOX, cx, 0.42, cz + d * 0.22, w - 0.2, 0.84, 0.7, C.wood[k % 3]); put(S, BOX, cx, 0.87, cz + d * 0.22, w - 0.05, 0.07, 0.84, C.wood[(k + 2) % 3]);
      for (const u of [-1, 1]) for (const v of [-1, 1]) put(S, BOX, cx + u * (w / 2 - 0.1), 1.1, cz + v * d * 0.42, 0.08, 2.2, 0.08, C.wood[1]);
      for (let i = 0; i < 6; i++) put(S, BOX, cx - w / 2 + (i + 0.5) * w / 6, 2.3, cz, w / 6, 0.06, d + 0.5, i % 2 ? 0xf7eedc : c, 0, 0.26);
      for (let i = 0; i < 9; i++) {
        const px = cx - w / 2 + 0.35 + i * (w - 0.7) / 8, py = 0.92, pz = cz + d * 0.22 + (i % 2 ? 0.16 : -0.14);
        if (k === 0) { put(S, CYL, px, py + 0.1, pz, 0.1, 0.2, 0.1, paint(i)); if (i % 3 === 0) put(S, BOX, px, py + 0.28, pz, 0.03, 0.3, 0.03, C.wood[2]); }        // paint pots and brushes
        else if (k === 1) put(S, ROCK, px, py + 0.08, pz, 0.13, 0.12, 0.13, [0xf08a2a, 0xd84a3a, 0x9ab84a][i % 3]);                                              // fruit
        else if (k === 2) put(S, BOX, px, py + 0.07, pz, 0.26, 0.14, 0.42, paint(i * 2 + 1));                                                                      // rolls of cloth
        else if (k === 3) put(S, i % 2 ? BOX : CYL, px, py + 0.09, pz, 0.09, 0.18, 0.09, i % 3 ? 0xe2b45a : 0x5ab0b0);                                           // trinkets
        else put(i % 2 ? G : S, CYL, px, py + 0.13, pz, 0.1, 0.26, 0.1, paint(i));                                                                                 // the trader's jars
      }
      if (trader) { lamps.push({ x: cx, y: 1.6, z: cz + 0.4, color: 0xffc070, s: 1 }); pools.push({ x: cx, z: cz + 1.2, r: 1.8 }); }
    };
    stall(25, 6, 3, 0); stall(29, 6, 3, 1); stall(25, 10, 3, 2); stall(29, 10, 3, 3); stall(25, 14, 3, 4, true);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5);
      if (c === 'W') { put(S, BOX, px, 0.08, pz, 1, 0.16, z === H - 1 && x < W - 1 ? 0.5 : 1, C.marble[1]); put(S, BOX, px, 0.72, pz, x === W - 1 ? 0.42 : 1.02, 0.12, z === H - 1 ? 0.42 : 1.02, C.trim); for (const s of [-0.25, 0.25]) put(S, CYL, px + (x === W - 1 ? 0 : s), 0.4, pz + (x === W - 1 ? s : 0), 0.09, 0.52, 0.09, C.trim); }
      else if (c === 'K') { put(S, BOX, px, 0.35, pz, 0.72, 0.7, 0.72, C.marble[1]); put(S, BOX, px, 0.72, pz, 0.82, 0.08, 0.82, C.trim); put(S, CONE, px, 1.2, pz, 0.28, 0.95, 0.24, C.trim); put(S, BOX, px, 1.45, pz, 0.38, 0.36, 0.22, C.trim, h * 2); put(S, ROCK, px, 1.79, pz, 0.14, 0.17, 0.14, C.trim); }
      else if (c === 'O') { put(S, CYL, px, 0.2, pz, 0.09, 0.4, 0.09, C.wood[1]); put(S, CONE, px, 1.55, pz, 0.38, 2.5 + h * 0.5, 0.38, C.leaf[Math.floor(h * 3)]); put(S, CYL, px, 0.05, pz, 0.42, 0.1, 0.42, C.inlay); }
      else if (c === 'L') { put(S, CYL, px, 0.1, pz, 0.16, 0.2, 0.16, C.iron); put(S, CYL, px, 1.15, pz, 0.05, 2.1, 0.05, C.iron); put(G, ROCK, px, 2.32, pz, 0.17, 0.2, 0.17, C.warm); put(S, CONE, px, 2.55, pz, 0.17, 0.14, 0.17, C.iron); lamps.push({ x: px, y: 2.32, z: pz, color: 0xffc878, s: 1 }); pools.push({ x: px, z: pz, r: 1.6 }); }
      else if (c === 'e') { for (const s of [-0.2, 0.2]) put(S, BOX, px + s, 0.6, pz + 0.05, 0.05, 1.25, 0.05, C.wood[1], 0, 0, null, -s * 0.5); put(S, BOX, px, 0.55, pz - 0.22, 0.05, 1.2, 0.05, C.wood[1], 0, 0.3); put(S, BOX, px, 0.98, pz + 0.12, 0.78, 0.66, 0.05, 0xfaf4e6); put(S, BOX, px, 0.85, pz + 0.155, 0.68, 0.26, 0.02, paint(x)); put(S, CYL, px + 0.14, 1.12, pz + 0.155, 0.12, 0.02, 0.12, paint(x + 3), 0, Math.PI / 2); put(S, BOX, px - 0.14, 1.1, pz + 0.155, 0.28, 0.12, 0.02, paint(x + 5)); }
      else if (c === 'b') { put(S, BOX, px, 0.2, pz, 0.7, 0.4, 0.7, C.inlay); put(S, BOX, px, 0.41, pz, 0.78, 0.06, 0.78, 0xcb7a55); for (let i = 0; i < 7; i++) put(S, ROCK, px + (hash(x, z, i) - 0.5) * 0.55, 0.55 + hash(x, i, z) * 0.14, pz + (hash(i, z, x) - 0.5) * 0.55, 0.14, 0.15, 0.14, i % 3 === 0 ? C.leaf[i % 3] : paint(i + x)); }
      else if (c === 'x') { const s = 0.62 + h * 0.16; put(S, BOX, px, s / 2, pz, s, s, s, C.wood[(x + z) % 3], h * 0.5); put(S, BOX, px, s / 2, pz, s + 0.03, 0.07, s + 0.03, C.wood[1], h * 0.5); }
    }
    // a pergola with vines over the painters' walk (posts stand on the south balustrade side, nothing to bump into)
    for (let i = 0; i < 6; i++) { const x = X(12.5 + i * 2.3); put(S, CYL, x, 1.2, Z(25.1), 0.13, 2.4, 0.13, C.trim); put(S, BOX, x, 2.44, Z(24.9), 0.12, 0.12, 1.3, C.wood[0]); if (i < 5) for (let k = 0; k < 3; k++) put(S, ROCK, x + 0.4 + k * 0.7, 2.52, Z(24.7 + hash(i, k) * 0.7), 0.42, 0.2, 0.34, C.leaf[(i + k) % 3], k); }
    put(S, BOX, X(18.25), 2.5, Z(25.3), 11.7, 0.1, 0.1, C.wood[1]);
    // bunting between the gallery and the market
    for (let i = 0; i <= 14; i++) { const t = i / 14; put(S, BOX, X(23 + t * 9.5), 3.2 - Math.sin(t * Math.PI) * 0.7, Z(8.6), 0.26, 0.3, 0.03, paint(i), 0.1); }

    /* the lower town: the Square is a terrace, roofs lie below it to the south and east */
    put(S, BOX, X(17), -3.4, Z(13), 110, 0.3, 110, 0xa88a68); put(S, BOX, X(17), -1.9, Z(13), 34.1, 2.8, 26.1, 0xc8ae88);
    for (let i = 0; i < 78; i++) {
      const south = i < 48, row = i % 3, x = south ? -8 + (i / 3 + hash(i, 1) * 0.35) * 3.1 : 36.6 + row * 3.6 + hash(i, 1) * 0.7, z = south ? 28.2 + row * 3.4 + hash(i, 2) * 0.8 : -6 + ((i - 48) / 3 + hash(i, 2) * 0.35) * 3.4, h = 1.1 + hash(i, 3) * 0.9, w = 2.2 + hash(i, 4) * 1.6, soot = x < 6;
      put(S, BOX, X(x), -3.3 + h / 2, Z(z), w, h, 2, soot ? C.sooty[i % 2] : C.wall[i % 5]); put(S, PRISM, X(x), -3.3 + h, Z(z), w + 0.2, 0.8, 2.4, soot ? C.sootRoof : C.roof[i % 3], 0, 0, soot ? 0x7e5a4e : C.roof2);
    }

    group.add(S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
    const evening = E.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true })); evening.visible = false; evening.userData.inked = true; group.add(evening);   // v2.180 windows that light up after dark
    const city = Object.assign(finishCity(group, lamps, pools), { evening });

    const sized = (pts, size) => { pts.frustumCulled = false; pts.onBeforeRender = (r, s, cam) => { pts.material.size = cam.isOrthographicCamera ? size * innerHeight * cam.zoom / (cam.top - cam.bottom) : size; }; };   // world size in both cameras
    /* the smog creeping in: thick at the archway, thin along the west and south edge */
    const N = 46, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), home0 = [], k = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const r = hash(i, 1, 9), a = i < 22 ? [X(0.5 + r * 3.4), 0.3 + hash(i, 2) * 2.4, Z(19 + hash(i, 3) * 6)] : i < 32 ? [X(0.6 + r * 1.4), 1 + hash(i, 2) * 4, Z(11 + hash(i, 3) * 8)] : [X(-3 + r * 16), -1 + hash(i, 2) * 1.2, Z(26.6 + hash(i, 3) * 4)];
      home0.push(a); k.set(hash(i, 4) > 0.5 ? 0x6e6058 : 0x877a72); col.set([k.r, k.g, k.b], i * 3); pos.set(a, i * 3);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const smog = new THREE.Points(geo, new THREE.PointsMaterial({ map: softTexture(), size: 4.2, vertexColors: true, transparent: true, opacity: 0.44, depthWrite: false })); sized(smog, 4.2); smog.renderOrder = 5; group.add(smog);
    // water drops falling into the basin
    const D = 34, dp = new Float32Array(D * 3), dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    const drops = new THREE.Points(dg, new THREE.PointsMaterial({ map: softTexture(), size: 0.24, color: 0xe8fbff, transparent: true, opacity: 0.85, depthWrite: false })); sized(drops, 0.2); group.add(drops);
    city.anim = (t) => {
      for (let i = 0; i < N; i++) { const h = home0[i]; pos[i * 3] = h[0] + Math.sin(t * 0.13 + i) * 0.9 + (i < 22 ? 0.5 : 0); pos[i * 3 + 1] = h[1] + Math.sin(t * 0.2 + i * 2) * 0.3; pos[i * 3 + 2] = h[2] + Math.cos(t * 0.11 + i * 1.7) * 0.8; }
      for (let i = 0; i < D; i++) { const u = (t * 0.9 + i / D * 3.7) % 1, a = i * 2.4, r = 0.9 + u * 0.55; dp[i * 3] = fx + Math.cos(a) * r; dp[i * 3 + 1] = 1.4 + u * 0.45 - u * u * 1.4; dp[i * 3 + 2] = fz + Math.sin(a) * r; }
      geo.attributes.position.needsUpdate = true; dg.attributes.position.needsUpdate = true;
    };
    return city;
  }
  return {
    square: { build, clear: 0xecc99a, fog: 0xeac8a0, hemi: [0xfff0dc, 0xb08a68, 1.55], amb: [0xe8c8a8, 0.55], sun: [0xffcf90, 2.1], sunPos: [9, 10, 5], isoFog: [58, 92],
      dusk: { clear: 0x4a3a52, fog: 0x584458, hemi: [0xb8a4c8, 0x54404a, 1.15], amb: [0x6a5a84, 0.7], sun: [0xff9a70, 0.9] },   // the prologue after the fight
      particles: { color: 0xffe6b0, fall: 0.18, opacity: 0.4, size: 0.07 },
      radar: { '#': '#a8805c', h: '#d06a48', t: '#efe4cc', f: '#5ab4c4', A: '#d8903a', T: '#e8b84a', K: '#fff6e0', O: '#5c7a3c', W: '#c8b08a', G: '#5a4c48', P: '#d8c6a4', S: '#e8dcc0', L: '#ffd890', e: '#b07848', b: '#c8644a', x: '#8a6040', '.': '#b89c78' } }
  };
}

/* ------------------------------ the plaza as a battlefield ------------------------------ */
export const SQUARE_LOOK = {
  bg: 'radial-gradient(70% 40% at 78% 8%,#ffe9bccc,#0000 72%),radial-gradient(50% 40% at 6% 60%,#6a5a5488,#0000 72%),linear-gradient(180deg,#f0c890 0%,#e8b483 42%,#caa07c 100%)', keepBg: true,
  hemi: [0xfff0dc, 0x9a7858, 1.7], key: [0xffd9a0, 2.7], fill: [0xffb070, 14], fillY: 3, rim: [0xffe0b0, 0.8], fog: [0xe6c096, 24, 66], fogExp: [0xe6c096, 0.007],
  tiles: { Plains: 0xddccaa, Water: 0x6ab0bc, Forest: 0x8a9a5a, Lava: 0xb8593a, Ice: 0xc8dce0 }, frame: true, frameColor: 0xb8694a, baseColor: 0x9a7452, edge: 0x4a3626, stone: 0xe8dcc4, floor: 0xcbb08a
};
// Pale marble slabs, some with a red diamond let in.
export const squareTile = (T) => (g, rnd, base) => {
  const { S, shade, blotches, grain } = T; g.fillStyle = shade(base, -0.14); g.fillRect(0, 0, S, S); g.fillStyle = shade(base, 0.05); g.fillRect(6, 6, S - 12, S - 12); blotches(g, rnd, 7, 'rgba(150,110,70,A)', 0.16);
  g.strokeStyle = 'rgba(150,120,90,.35)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { let x = rnd() * S, y = 0; g.beginPath(); g.moveTo(x, y); while (y < S) { x += (rnd() - 0.5) * 50; y += 30 + rnd() * 30; g.lineTo(x, y); } g.stroke(); }
  if (rnd() < 0.4) { g.save(); g.translate(S / 2, S / 2); g.rotate(Math.PI / 4); g.fillStyle = 'rgba(184,105,74,.75)'; g.fillRect(-26, -26, 52, 52); g.restore(); } grain(g, rnd, 700, 0.06);
};
export function squareObstacle(kit, kind, x, z) {
  const THREE = THREE_, { M, MT, shared } = kit, g = new THREE.Group(), alt = (x * 5 + z * 3) % 2 === 0;
  const mesh = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m; };
  const box = (w, h, d) => shared('g.sq.' + [w, h, d], () => new THREE.BoxGeometry(w, h, d)), cyl = (a, b, h) => shared('g.sq.c' + [a, b, h], () => new THREE.CylinderGeometry(a, b, h, 14)), ball = (r) => shared('g.sq.b' + r, () => new THREE.IcosahedronGeometry(r, 0));
  const marble = shared('sq.marble', () => M(0xf4ecdc, 0.6)), stone = shared('sq.stone', () => MT('sandstone', 0xe8d8b8, 0.85)), clay = shared('sq.clay', () => M(0xb8694a, 0.85)), wood = shared('sq.wood', () => MT('wood', 0x9a6e48, 0.85));
  if (kind === 'Pillar' && x === z) {   // the statue in the middle
    mesh(box(0.9, 0.6, 0.9), stone, 0, 0.3, 0); mesh(cyl(0.16, 0.4, 1.2), marble, 0, 1.2, 0); mesh(box(0.5, 0.45, 0.28), marble, 0, 1.75, 0); mesh(ball(0.2), marble, 0, 2.15, 0); const a = mesh(box(0.13, 0.7, 0.13), marble, 0.34, 2.1, 0); a.rotation.z = -0.35;
  } else if (kind === 'Pillar') { mesh(box(0.8, 0.2, 0.8), stone, 0, 0.1, 0); mesh(cyl(0.26, 0.3, 1.9), marble, 0, 1.15, 0); mesh(box(0.74, 0.18, 0.74), stone, 0, 2.18, 0); }
  else if (alt) { mesh(cyl(0.4, 0.3, 0.5), clay, 0, 0.25, 0); for (let i = 0; i < 5; i++) { const a = i * 1.26; mesh(ball(0.17), shared('sq.f' + (i % 4), () => M([0xe0523a, 0xf4b03a, 0xf7f0e2, 0x5c7a3c][i % 4], 0.9)), Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.2); } }
  else { const b = mesh(box(0.76, 0.58, 0.76), wood, 0, 0.29, 0); b.rotation.y = 0.2; for (let i = 0; i < 4; i++) mesh(cyl(0.1, 0.1, 0.18), shared('sq.p' + i, () => M(C.paint[i * 2 % 7], 0.7)), -0.2 + (i % 2) * 0.34, 0.66, -0.16 + (i >> 1) * 0.32); }
  return { obj: g, anim: null };
}
export function squareSurroundings(kit, size, ts, look, rnd) {
  const THREE = THREE_, { M, MT, boxes, windows, particles, occInst } = kit, group = new THREE.Group(), anim = [], half = size * ts / 2;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M(look.floor, 0.9)); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.55; floor.receiveShadow = true; group.add(floor);
  const walls = [[], [], []], roofs = [], cols = [], caps = [], win = [], n = 20, R = half + 7.5;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283, h = 3 + rnd() * 2.4, w = 2.9, x = Math.cos(a) * R, z = Math.sin(a) * R, r = -a + Math.PI / 2; walls[i % 3].push({ x, y: h / 2 - 0.5, z, w, h, d: 2.2, r });
    roofs.push({ x, y: h - 0.35, z, w: w * 1.06, h: 0.3, d: 2.6, r }, { x, y: h - 0.1, z, w: w * 1.02, h: 0.3, d: 1.5, r });
    for (let k = 0; k < 2; k++) { const o = (k - 0.5) * 1.3; win.push({ x: x - Math.cos(a) * 1.13 + Math.sin(a) * o, y: 1.9, z: z - Math.sin(a) * 1.13 - Math.cos(a) * o, s: 0.4 }); }
  }
  walls.forEach((l, i) => group.add(occInst(boxes(l, M(C.wall[i * 2 % 5], 0.9))))); group.add(boxes(roofs, M(0xbd5e3c, 0.85)), windows(win, 0xffdc98));
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + 0.2, r = half + 3.2, x = Math.cos(a) * r, z = Math.sin(a) * r; cols.push({ x, y: 0.85, z, w: 0.4, h: 2.7, d: 0.4 }); caps.push({ x, y: 2.28, z, w: 0.68, h: 0.18, d: 0.68 }, { x, y: -0.4, z, w: 0.7, h: 0.24, d: 0.7 }); }
  group.add(occInst(boxes(cols, M(0xf4ecdc, 0.7))), occInst(boxes(caps, MT('sandstone', 0xe8d8b8, 0.85))));
  const dust = particles(50, 0xffe2a8, 0.09, half + 5, 5, (p, i, t, s, h) => { p[i * 3 + 1] = (s * 2 + t * 0.12 * (1 + s * 0.1)) % h; p[i * 3] += Math.sin(t * 0.5 + s) * 0.002; }, 0.6); group.add(dust.pts); anim.push(dust.anim);
  return { group, anim };
}
