// The walkable look of the South (southZone.js), after Justin's five pictures: soot-black brick terraces, a railway
// viaduct with a steam train, a coal canal with barges, a night market under canvas, one family's room, smokestacks.
// Same contract as campaignLooks.js: explore.js hands over its merged-geometry kit.
import { art } from './artStyle.js';
export function southLooks({ THREE, Merge, put, BOX, CYL, CONE, ROCK, QUAD, PRISM, hash, finishCity, cellAt, softTexture }) {
  const C = {
    cob: [0x4e4a46, 0x55504a, 0x484441, 0x5a544c], wet: 0x525a62, slab: 0x2c2a29, mud: [0x453c33, 0x3d352e, 0x4d4338],
    brick: [0x6e4032, 0x613829, 0x784838, 0x573428, 0x6a4a3c], via: [0x6a4234, 0x5f3a2e, 0x704a3a], slate: [0x30343b, 0x393d44, 0x2a2e35], sill: 0x8a8074,
    warm: 0xffbe62, dark: 0x171a1f, iron: 0x1b1d20, wood: 0x5c4229, plank: [0x6e5134, 0x634829, 0x785a3a], coal: [0x17181b, 0x202226, 0x101113],
    water: [0x2b3533, 0x2f3a37, 0x27312f], glint: 0x7e8f92, canvas: [0xb9ab8c, 0xa89a7c, 0xc4b798], stone: [0x6c665d, 0x757067, 0x625c54]
  };
  // The kit's roof prism is wound inside out; roofs here are seen from their near side, so flip it.
  const ROOF = PRISM.clone(); { const p = ROOF.attributes.position; for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, ...a); } ROOF.computeVertexNormals(); }
  const DECK = 4.7;   // height of the viaduct's track

  function build(zone, grid) {
    const S = new Merge(), G = new Merge(), group = new THREE.Group(), lamps = [], pools = [], stacks = [], smoke = [], W = zone.w, H = zone.h;
    const X = (x) => x - W / 2, Z = (z) => z - H / 2, at = (x, z) => cellAt(grid, x, z);
    const light = (x, y, z, r = 1.7, color = 0xffa850) => { lamps.push({ x, y, z, color, s: 1 }); if (r) pools.push({ x, z, r, color }); };

    // Ground, canal, bridges.
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5);
      if (c === '~' || c === '=') {
        put(S, BOX, px, -0.75, pz, 1, 0.3, 1, C.water[Math.floor(h * 3)]);
        if (h > 0.55) put(S, BOX, px + h - 0.75, -0.59, pz, 0.6, 0.01, 0.04, C.glint);
        for (const d of [-1, 1]) if (at(x + d, z) !== '~' && at(x + d, z) !== '=') put(S, BOX, px + d * 0.46, -0.3, pz, 0.14, 0.72, 1, C.stone[Math.floor(h * 3)]);
        if (c === '=') {
          const iron = z < 16;
          put(S, BOX, px, 0, pz, 1, 0.1, 1, iron ? 0x3a3c3f : C.plank[(x + z) % 3]);
          if (!iron) put(S, BOX, px, 0.055, pz, 0.04, 0.02, 1, C.iron);
          const side = at(x, z - 1) === '~' ? -1 : 1;
          put(S, BOX, px, 0.72, pz + side * 0.46, 1, 0.06, 0.06, C.iron); put(S, BOX, px, 0.36, pz + side * 0.46, 1, 0.04, 0.05, C.iron);
          put(S, BOX, px - 0.5, 0.36, pz + side * 0.46, 0.06, 0.72, 0.06, C.iron);
          if (iron) put(S, BOX, px, 0.36, pz + side * 0.46, 0.04, 1.15, 0.04, C.iron, 0, 0, null, x % 2 ? 0.95 : -0.95);
        }
        continue;
      }
      if (c === '#') { if (z > 2) continue; put(S, BOX, px, -0.25, pz, 1, 0.5, 1, C.mud[0]); continue; }
      if (c === 'H' || c === 'g' || c === 'k' || c === 'e') {   // floorboards
        put(S, BOX, px, -0.25, pz, 1, 0.5, 1, C.slab);
        for (let i = 0; i < 3; i++) put(S, QUAD, px, 0.012, pz + (i - 1) * 0.33, 1, 1, 0.31, C.plank[(z * 3 + i + (x >> 1)) % 3]);
        continue;
      }
      put(S, BOX, px, -0.25, pz, 1, 0.5, 1, C.slab);
      if (c === 'P' || c === 'R') { for (let i = 0; i < 2; i++) put(S, QUAD, px, 0.012, pz + (i - 0.5) * 0.5, 0.96, 1, 0.46, i ? 0x4a4d50 : 0x424548); continue; }
      for (let i = 0; i < 4; i++) {
        const sx = (i % 2) * 0.5 - 0.25, sz = (i >> 1) * 0.5 - 0.25, r = hash(x * 2 + (i % 2), z * 2 + (i >> 1), 1);
        const yard = c === 'D' || c === 'q', ink = yard ? (r > 0.7 ? C.coal[1] : C.mud[Math.floor(r * 4) % 3]) : r > 0.93 ? C.wet : r < 0.12 ? C.mud[0] : C.cob[Math.floor(hash(x, z, i) * 4)];
        put(S, QUAD, px + sx, 0.012, pz + sz, 0.46, 1, 0.46, ink);
      }
      if (h > 0.93 && c === '.') put(S, QUAD, px, 0.016, pz, 0.85, 1, 0.5, C.wet);   // puddle
      if (c === 'D') for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + dx, z + dz) === 'F') put(G, BOX, px + dx * 0.42, 0.025, pz + dz * 0.42, dz ? 1 : 0.07, 0.02, dx ? 1 : 0.07, 0xb03a30);
    }

    // A brick block with a slate gable, sash windows on the sides you can see, chimney stack with pots.
    const windowAt = (x, y, z, side, k, w = 0.42, hh = 0.62) => {
      const lit = hash(k, y * 7, 3) > 0.62, sx = side === 'x', q = (m, d, a, b, col) => put(m, BOX, x + (sx ? d : 0), y, z + (sx ? 0 : d), sx ? 0.05 : a, b, sx ? a : 0.05, col);
      q(S, 0.01, w + 0.12, hh + 0.12, C.sill); q(lit ? G : S, 0.03, w, hh, lit ? C.warm : C.dark); q(S, 0.05, 0.03, hh, C.iron); q(S, 0.05, w, 0.03, C.iron);
    };
    const house = (x0, z0, w, d, h, k, ridge) => {
      const cx = X(x0 + w / 2), cz = Z(z0 + d / 2), col = C.brick[k % 5];
      put(S, BOX, cx, h / 2, cz, w - 0.03, h, d - 0.03, col); put(S, BOX, cx, 0.16, cz, w + 0.04, 0.32, d + 0.04, 0x3a342f); put(S, BOX, cx, h - 0.06, cz, w + 0.06, 0.12, d + 0.06, 0x3d2c25);
      if (ridge === 'x') put(S, ROOF, cx, h, cz, w + 0.1, 1.05, d + 0.24, C.slate[k % 3]); else put(S, ROOF, cx, h, cz, d + 0.1, 1.05, w + 0.24, C.slate[k % 3], Math.PI / 2);
      const kx = cx + (ridge === 'x' ? -w * 0.36 : 0), kz = cz + (ridge === 'x' ? 0 : -d * 0.36);
      put(S, BOX, kx, h + 1.0, kz, ridge === 'x' ? 0.36 : 0.8, 1.3, ridge === 'x' ? 0.8 : 0.36, 0x54342a);
      for (let i = -1; i < 2; i++) put(S, CYL, kx + (ridge === 'x' ? 0 : i * 0.24), h + 1.78, kz + (ridge === 'x' ? i * 0.24 : 0), 0.08, 0.3, 0.08, 0x8a5640);
      if (hash(k, 5) > 0.35) (art.ink ? smoke : stacks).push(art.ink ? [kx, h + 1.95, kz, 1.4] : [kx, h + 2.0, kz, 0.55, 1.2]);   // ink: drawn smoke (inkLife.js)
    };
    for (let z = 3, k = 0; z < 25; k++) {
      const d = Math.min(3 + (k % 2), 25 - z), h = 3.2 + hash(k, 1) * 1.7; house(0, z, 2, d, h, k, 'z');
      for (let i = 0; i < d; i++) for (let f = 0; f * 1.2 + 1 < h - 0.3; f++) {
        const wz = Z(z + i + 0.5);
        if (z + i < 6) continue;
        if (!f && i === 1) { put(S, BOX, X(2) + 0.02, 0.6, wz, 0.06, 1.2, 0.56, [0x2f3f3a, 0x3a2a22, 0x2c3442][k % 3]); put(S, BOX, X(2) + 0.14, 0.06, wz, 0.3, 0.12, 0.8, C.sill); }
        else windowAt(X(2), 0.95 + f * 1.2, wz, 'x', k * 11 + i + f * 3);
      }
      z += d;
    }
    // The house over the alley: an arch through the ground floor, smoke and one lamp inside.
    {
      const h = 4.5, x0 = 2, x1 = 8, cx = X(5), zf = Z(6);
      put(S, BOX, X(3), 1.25, Z(4.5), 2, 2.5, 3, C.brick[3]); put(S, BOX, X(7), 1.25, Z(4.5), 2, 2.5, 3, C.brick[3]); put(S, BOX, cx, 1.25, Z(3.3), 2, 2.5, 0.6, 0x14130f);
      put(S, BOX, cx, 3.45, Z(4.5), x1 - x0, 2.1, 3, C.brick[3]); put(S, ROOF, cx, h, Z(4.5), 6.1, 1.2, 3.3, C.slate[0]);
      for (let i = 0; i < 10; i++) { const u = (i + 0.5) / 10 * 2 - 1, y = 1.55 + Math.sqrt(1 - u * u) * 0.8; put(S, BOX, cx + u, (y + 2.5) / 2, zf - 0.1, 0.21, 2.5 - y + 0.02, 0.2, C.brick[3]); put(S, BOX, cx + u, y, zf + 0.02, 0.22, 0.14, 0.08, 0x8a5a44, 0, 0, null, -u * 0.8); }
      for (const wx of [2.7, 4.2, 5.8, 7.3]) windowAt(X(wx), 3.4, zf, 'z', wx * 10); windowAt(X(3), 1.3, zf, 'z', 91);
      put(S, BOX, X(7.2), 0.75, zf + 0.02, 0.62, 1.5, 0.06, 0x3a2a22);
      put(S, BOX, X(6.35), 2.35, zf + 0.25, 0.05, 0.05, 0.5, C.iron); put(G, BOX, X(6.35), 2.15, zf + 0.46, 0.18, 0.26, 0.18, 0xffdf9a); light(X(6.35), 2.15, zf + 0.5, 0); pools.push({ x: X(6), z: zf + 0.9, r: 1.9, color: 0xffa850 });
      light(cx, 1.2, Z(4.2), 0, 0x7f8c94);
    }
    // Washing lines between the terraces and leaning poles.
    for (const [z, x1] of [[7.6, 7.6], [10.2, 6.4], [19.2, 7.4], [22.3, 8.4]]) {
      put(S, CYL, X(x1), 1.3, Z(z), 0.045, 2.6, 0.045, C.wood, 0, 0, null, 0.05);
      const L = x1 - 2; put(S, BOX, X(2 + L / 2), 2.52, Z(z), L, 0.02, 0.02, 0x8a8478);
      for (let i = 0; i < L - 0.8; i++) { const hh = 0.42 + hash(i, z) * 0.4; put(S, BOX, X(2.7 + i), 2.5 - hh / 2, Z(z), 0.42 + hash(z, i) * 0.22, hh, 0.02, [0x9c9484, 0x7c7468, 0xaca290, 0x655a50, 0x6a7078][Math.floor(hash(i, z, 2) * 5)], hash(i, 3) * 0.3); }
    }

    // The railway viaduct: brick piers, round arches you can see the mills through, iron railing.
    const bay = 4, zc = Z(1.5);
    for (let x = -8; x < W + 8; x += bay) {
      const ax = X(x), col = C.via[Math.abs(x / bay) % 3];
      put(S, BOX, ax, DECK / 2 - 0.4, zc, 1.1, DECK + 0.8, 2.5, col); put(S, BOX, ax, 2.3, zc, 1.26, 0.16, 2.66, 0x4c3a30); put(S, BOX, ax, DECK + 0.32, zc, 1.0, 0.7, 2.75, col);
      const n = 9, half = (bay - 1.1) / 2;
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1, y = 2.4 + Math.sqrt(1 - u * u) * half; put(S, BOX, ax + bay / 2 + u * half, (y + DECK) / 2, zc, half * 2 / n + 0.01, DECK - y, 2.3, col); put(S, BOX, ax + bay / 2 + u * half, y, zc + 1.17, half * 2 / n + 0.05, 0.16, 0.08, 0x8a5f4a, 0, 0, null, -Math.asin(u) * 0.9); }
      put(S, BOX, ax + bay / 2, DECK + 0.05, zc, bay, 0.18, 2.6, 0x4c3a30);
      for (const s of [-1.22, 1.22]) { put(S, BOX, ax + bay / 2, DECK + 0.55, zc + s, bay, 0.05, 0.05, C.iron); for (let i = 0; i < 4; i++) put(S, BOX, ax + 0.5 + i, DECK + 0.32, zc + s, 0.04, 0.46, 0.04, C.iron); }
    }
    for (const s of [-0.45, 0.45]) put(S, BOX, 0, DECK + 0.18, zc + s, W + 16, 0.06, 0.07, 0x8a9096);

    // Smokestacks: one tapered chimney, dark smoke on top.
    const chimney = (x, z, h, r) => { for (let i = 0; i < 4; i++) put(S, CYL, x, h * (i + 0.5) / 4, z, r * (1 - i * 0.09), h / 4 + 0.02, r * (1 - i * 0.09), i % 2 ? 0x6a3e30 : 0x623828); put(S, CYL, x, h, z, r * 0.86, 0.24, r * 0.86, 0x2c211d); stacks.push([x, h + 0.3, z, 1.25, 3.4]); };
    // The mill on the east bank.
    {
      const cx = X(28.5), cz = Z(5), h = 4.1; put(S, BOX, cx, h / 2, cz, 9, h, 4, 0x5e382b); put(S, BOX, cx, 0.2, cz, 9.1, 0.4, 4.1, 0x3a342f);
      for (let i = 0; i < 3; i++) put(S, ROOF, X(25.5 + i * 3), h, cz, 4.1, 1.0, 3, C.slate[i], Math.PI / 2);
      for (let i = 0; i < 7; i++) for (let f = 0; f < 2; f++) { const wx = X(24.8 + i * 1.24); if (i === 3 && !f) continue; put(S, BOX, wx, 1.4 + f * 1.55, Z(7) + 0.01, 0.8, 1.02, 0.06, C.sill); const lit = hash(i, f, 9) > 0.35; put(lit ? G : S, BOX, wx, 1.4 + f * 1.55, Z(7) + 0.03, 0.66, 0.88, 0.06, lit ? 0xf0a04a : C.dark); for (const b of [-0.16, 0.16]) put(S, BOX, wx + b, 1.4 + f * 1.55, Z(7) + 0.07, 0.03, 0.88, 0.02, C.iron); put(S, BOX, wx, 1.4 + f * 1.55, Z(7) + 0.07, 0.66, 0.03, 0.02, C.iron); }
      put(S, BOX, X(28.52), 0.95, Z(7) + 0.03, 1.0, 1.9, 0.08, 0x2a2018);
      chimney(X(26.2), Z(4.2), 9.5, 0.62); chimney(X(31.3), Z(4.4), 8.2, 0.55);
    }
    // The town beyond the viaduct: mills and rooftops fading into the smoke.
    for (let i = 0; i < 16; i++) { const bx = -6 + i * 3 + hash(i, 20), bz = -4 - hash(i, 21) * 7, h = 2 + hash(i, 22) * 2.4, w = 2.2 + hash(i, 23) * 1.2; if (bx > 16.4 && bx < 23) continue; put(S, BOX, X(bx), h / 2, Z(bz), w, h, 2.4, C.brick[i % 5]); put(S, ROOF, X(bx), h, Z(bz), w + 0.1, 0.9, 2.6, C.slate[i % 3]); if (i % 2) for (const o of [-0.5, 0.5]) put(hash(i, o) > 0 ? G : S, BOX, X(bx) + o, h * 0.6, Z(bz) + 1.22, 0.3, 0.42, 0.04, 0xd89a50); }
    for (const [x, z, h, r] of [[-3, -7, 11, 0.6], [6, -10, 13, 0.7], [13, -5, 9.5, 0.5], [25, -9, 13, 0.7], [35, -6, 11, 0.6]]) chimney(X(x), Z(z), h, r);

    // The family's room: back walls up, front walls cut low.
    {
      const wall = 0x7a4a3a, x0 = X(9), x1 = X(16), z0 = Z(3), z1 = Z(9), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, T = 0.9, hB = 2.5;
      put(S, BOX, cx, hB / 2, z0 + T / 2, x1 - x0, hB, T, wall); put(S, BOX, x0 + T / 2, hB / 2, cz, T, hB, z1 - z0, wall); put(S, BOX, cx, hB + 0.06, z0 + T / 2, x1 - x0 + 0.1, 0.14, T + 0.1, C.wood); put(S, BOX, x0 + T / 2, hB + 0.06, cz, T + 0.1, 0.14, z1 - z0 + 0.1, C.wood);
      put(S, BOX, x1 - T / 2, 0.28, cz, T, 0.56, z1 - z0, wall); put(S, BOX, x1 - T / 2, 0.6, cz, T + 0.06, 0.08, z1 - z0 + 0.06, 0x4c3a30);
      for (const [a, b] of [[9, 12], [13, 16]]) { put(S, BOX, X((a + b) / 2), 0.28, z1 - T / 2, b - a, 0.56, T, wall); put(S, BOX, X((a + b) / 2), 0.6, z1 - T / 2, b - a + 0.06, 0.08, T + 0.06, 0x4c3a30); }
      for (let i = 0; i < 26; i++) { const b = i % 2 ? 1 : 0, u = hash(i, 31), y = 0.3 + hash(i, 32) * 2; put(S, BOX, b ? x0 + T + 0.005 : x0 + 1.1 + u * 5.6, y, b ? z0 + 1.1 + u * 4.6 : z0 + T + 0.005, b ? 0.02 : 0.42, 0.14, b ? 0.42 : 0.02, i % 5 ? (i % 3 ? 0x8a5644 : 0x663c2f) : 0xa09684); }
      const zi = z0 + T, sx = X(10.5), sz = Z(4.5);   // stove, pipe, kettle
      put(S, BOX, sx, 0.42, sz, 0.66, 0.68, 0.58, C.iron); put(G, BOX, sx, 0.4, sz + 0.3, 0.38, 0.32, 0.03, 0xff7a24); put(S, CYL, sx - 0.12, 1.65, sz - 0.12, 0.09, 1.9, 0.09, 0x26282b); put(S, CYL, sx + 0.12, 0.88, sz + 0.05, 0.13, 0.2, 0.13, 0x33363a); light(sx, 0.5, sz + 0.5, 2.6, 0xff8a3a);
      put(S, BOX, X(12.5), 1.5, zi + 0.02, 1.0, 1.0, 0.06, C.wood); for (let i = 0; i < 6; i++) put(G, BOX, X(12.5) + (i % 3 - 1) * 0.3, 1.27 + (i > 2 ? 0.46 : 0), zi + 0.05, 0.26, 0.4, 0.03, 0x9aa8b4);   // frosted window
      put(S, BOX, X(11), 0.6, Z(6.5), 1.7, 0.08, 0.8, C.plank[2]); for (const a of [-0.75, 0.75]) for (const b of [-0.3, 0.3]) put(S, BOX, X(11) + a, 0.3, Z(6.5) + b, 0.08, 0.6, 0.08, C.wood);   // table: a loaf, a jug, a candle
      put(S, ROCK, X(10.8), 0.72, Z(6.5), 0.2, 0.12, 0.14, 0xb07a3c); put(S, CYL, X(11.4), 0.78, Z(6.4), 0.1, 0.28, 0.1, 0x8a8478); put(S, CYL, X(11.05), 0.72, Z(6.72), 0.03, 0.16, 0.03, 0xe8dcc0); put(G, CONE, X(11.05), 0.86, Z(6.72), 0.03, 0.1, 0.03, 0xffe0a0); light(X(11.05), 0.86, Z(6.72), 1.4, 0xffc070);
      put(S, BOX, X(14.5), 0.24, Z(4.7), 0.86, 0.3, 1.5, C.wood); put(S, BOX, X(14.5), 0.42, Z(4.8), 0.8, 0.1, 1.3, 0x6a6258); put(S, BOX, X(14.5), 0.5, Z(4.15), 0.6, 0.1, 0.3, 0xa89e8a);
      put(S, BOX, X(9.9) + 0.12, 1.5, Z(6.4), 0.24, 0.06, 1.3, C.wood); for (let i = 0; i < 4; i++) put(S, CYL, X(9.9) + 0.14, 1.64, Z(5.9 + i * 0.3), 0.07, 0.2, 0.07, [0x33363a, 0x9a9484, 0x6a3a1a, 0x7a8078][i]);
    }

    // Street furniture.
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5);
      if (c === 'L') { put(S, BOX, px, 0.1, pz, 0.28, 0.2, 0.28, C.iron); put(S, CYL, px, 1.05, pz, 0.05, 2.0, 0.05, C.iron); put(S, BOX, px, 1.78, pz, 0.5, 0.04, 0.04, C.iron); put(G, BOX, px, 2.12, pz, 0.2, 0.3, 0.2, 0xffdf9a); put(S, CONE, px, 2.38, pz, 0.2, 0.2, 0.2, C.iron); light(px, 2.12, pz, 1.9); }
      else if (c === 'x') { const s = 0.62 + h * 0.18; put(S, BOX, px, s / 2, pz, s, s, s, C.plank[(x + z) % 3], h); put(S, BOX, px, s / 2, pz, s + 0.03, 0.07, s + 0.03, 0x33261a, h); if (h > 0.5) put(S, ROCK, px + 0.1, s + 0.14, pz, 0.28, 0.2, 0.24, 0x8a7a5c); }
      else if (c === 'f') {   // fire basket: iron bars round a small fire
        for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; put(S, BOX, px + Math.cos(a) * 0.27, 0.42, pz + Math.sin(a) * 0.27, 0.035, 0.6, 0.035, C.iron); }
        for (const y of [0.2, 0.7]) put(S, CYL, px, y, pz, 0.3, 0.05, 0.3, C.iron);
        for (let i = 0; i < 5; i++) put(G, CONE, px + (hash(i, 2) - 0.5) * 0.26, 0.62 + hash(i, 5) * 0.2, pz + (hash(i, 7) - 0.5) * 0.26, 0.1, 0.5 + hash(i, 9) * 0.25, 0.1, [0xff7a22, 0xffa63a, 0xffd070][i % 3]);
        light(px, 0.85, pz, 2.4, 0xff9a40);
      }
      else if (c === 'b') { put(S, CYL, px, 0.38, pz, 0.29, 0.76, 0.29, C.wood); for (const y of [0.18, 0.58]) put(S, CYL, px, y, pz, 0.31, 0.05, 0.31, C.iron); }
      else if (c === 'q') for (let i = 0; i < 6; i++) put(S, ROCK, px + (hash(x, i) - 0.5) * 0.6, 0.12 + (i > 3 ? 0.32 : 0), pz + (hash(z, i) - 0.5) * 0.6, 0.4 - i * 0.03, 0.34, 0.36, C.coal[i % 3], i);
      else if (c === 'W') { put(S, BOX, px, 0.25, pz, 1, 0.5, 1, C.brick[(x + z) % 5]); put(S, BOX, px, 0.53, pz, 1.04, 0.08, 1.04, C.stone[0]); }
      else if (c === 'F') { put(S, BOX, px, 0.55, pz, 0.08, 1.1, 0.08, C.iron); for (const [dx, dz] of [[1, 0], [0, 1]]) if (at(x + dx, z + dz) === 'F') for (const y of [0.35, 0.95]) put(S, BOX, px + dx / 2, y, pz + dz / 2, dx ? 1 : 0.05, 0.05, dz ? 1 : 0.05, C.iron); }
    }
    // Market stalls: patched canvas on timber, a torch, bread, apples, coal by the basket.
    const stall = (x0, z0, w, d, k) => {
      const cx = X(x0 + w / 2), cz = Z(z0 + d / 2);
      put(S, BOX, cx, 0.42, cz + d * 0.2, w - 0.1, 0.72, 0.6, C.wood); put(S, BOX, cx, 0.8, cz + d * 0.2, w, 0.06, 0.76, C.canvas[(k + 1) % 3]); put(S, BOX, cx, 0.62, cz + d * 0.2 + 0.39, w, 0.36, 0.02, C.canvas[k % 3]);
      for (const s of [-1, 1]) for (const t of [-0.62, 0.62]) put(S, CYL, cx + s * (w / 2 - 0.08), 1.05, cz + t * d ** 0.5, 0.045, 2.1, 0.045, C.wood);
      put(S, ROOF, cx, 1.98, cz, w + 0.35, 0.55, 1.6 * d ** 0.5, C.canvas[k % 3]);
      for (let i = 0; i < w * 3; i++) { const t = (i + k) % 4, bx = cx - w / 2 + 0.24 + i * 0.32, bz = cz + d * 0.2 + (i % 2 ? 0.14 : -0.1); put(S, ROCK, bx, 0.9, bz, t < 2 ? 0.17 : 0.1, 0.1, 0.11, [0xb8803e, 0xc89048, 0x8a2f22, 0x6a7a34][t]); }
      const tx = cx + (w / 2 - 0.08), tz = cz + 0.72 * d ** 0.5; put(S, CYL, tx, 1.45, tz, 0.04, 0.5, 0.04, 0x3a2a1a, 0, 0.3); put(G, CONE, tx, 1.86, tz + 0.08, 0.09, 0.34, 0.09, 0xff9a34); put(G, CONE, tx, 1.8, tz + 0.08, 0.05, 0.2, 0.05, 0xffe6a0); light(tx, 1.85, tz + 0.1, 2.1, 0xff9a44);
      put(S, CYL, cx - w / 2 - 0.05, 0.22, cz + 0.75, 0.24, 0.44, 0.24, 0x7a5c36); for (let i = 0; i < 4; i++) put(S, ROCK, cx - w / 2 - 0.05 + Math.sin(i * 1.7) * 0.1, 0.48, cz + 0.75 + Math.cos(i * 1.7) * 0.1, 0.1, 0.09, 0.1, k % 2 ? C.coal[0] : 0x9a8a5a);
    };
    zone.rects.filter((r) => r[4] === 'M' || r[4] === 'T').forEach((r, i) => stall(r[0], r[1], r[2] - r[0] + 1, r[3] - r[1] + 1, i));

    // Coal barges on the canal.
    const barge = (x, z, len, k) => {
      const cx = X(x), cz = Z(z); put(S, BOX, cx, -0.4, cz, 1.7, 0.5, len, 0x3a221c); put(S, BOX, cx, -0.12, cz, 1.84, 0.1, len + 0.1, [0x6a2e24, 0x33443e][k]); put(S, CONE, cx, -0.36, cz + len / 2 + 0.4, 0.88, 1.0, 0.36, 0x3a221c, 0, Math.PI / 2);
      for (let i = 0; i < len * 2.4; i++) put(S, ROCK, cx + (hash(i, k) - 0.5) * 0.9, 0.0, cz - len * 0.14 + (hash(k, i, 3) - 0.5) * len * 0.62, 0.34, 0.24, 0.34, C.coal[i % 3], i);
      put(S, BOX, cx, 0.12, cz + len * 0.36, 1.2, 0.6, len * 0.2, [0x74342a, 0x3e5048][k]); put(S, BOX, cx, 0.45, cz + len * 0.36, 1.36, 0.07, len * 0.23, C.slate[1]); put(S, CYL, cx + 0.3, 0.72, cz + len * 0.36, 0.07, 0.5, 0.07, C.iron); stacks.push([cx + 0.3, 1.0, cz + len * 0.36, 0.3, 0.8]);
      put(G, BOX, cx - 0.5, 0.16, cz + len / 2 - 0.2, 0.14, 0.2, 0.14, 0xffd890); light(cx - 0.5, 0.2, cz + len / 2 - 0.2, 0);
    };
    barge(19.1, 7.2, 5, 0); barge(20.9, 16.8, 4.6, 1);
    // A hand crane over the yard.
    { const cx = X(30), cz = Z(8.6); put(S, BOX, cx, 0.3, cz, 0.7, 0.6, 0.7, C.stone[0]); put(S, CYL, cx, 1.6, cz, 0.09, 2.4, 0.09, C.wood); put(S, BOX, cx - 0.9, 2.7, cz, 2.6, 0.12, 0.12, C.wood, 0, 0, null, -0.45); put(S, BOX, cx - 1.95, 2.2, cz, 0.02, 2.0, 0.02, 0x8a8478); put(S, CYL, cx - 1.95, 1.1, cz, 0.24, 0.34, 0.24, C.iron); }
    // The platform: canopy, bench, clock, and the branch line beyond the barrier with a train waiting.
    {
      for (const z of [18.2, 19.6]) for (const x of [28.3, 31.5]) put(S, CYL, X(x), 1.15, Z(z), 0.06, 2.3, 0.06, C.iron);
      put(S, BOX, X(29.9), 2.34, Z(18.8), 4, 0.1, 1.9, C.slate[0]); for (let i = 0; i < 4; i++) put(S, BOX, X(29.9), 2.22, Z(18.05 + i * 0.5), 4.04, 0.16, 0.06, 0x6a4a34);
      put(S, BOX, X(29.6), 0.42, Z(18.35), 1.5, 0.07, 0.4, C.plank[1]); put(S, BOX, X(29.6), 0.2, Z(18.35), 1.2, 0.4, 0.3, C.iron);
      put(S, BOX, X(30), 1.95, Z(23.12), 0.05, 0.4, 0.05, C.iron); put(S, CYL, X(30), 1.65, Z(23.16), 0.3, 0.12, 0.3, C.iron, 0, Math.PI / 2); put(G, CYL, X(30), 1.65, Z(23.23), 0.24, 0.02, 0.24, 0xf0e2b8, 0, Math.PI / 2); put(S, BOX, X(30), 1.72, Z(23.25), 0.03, 0.18, 0.02, C.iron); put(S, BOX, X(30.05), 1.65, Z(23.25), 0.13, 0.03, 0.02, C.iron); light(X(30), 1.65, Z(23.4), 1.5);
      for (const z of [20, 21, 22]) { put(S, BOX, X(33.5), 0.55, Z(z + 0.5), 0.1, 1.1, 0.1, C.iron); put(S, BOX, X(33.5), 0.9, Z(z + 0.5), 0.06, 0.08, 1, 0xb8b0a0); }
      put(G, BOX, X(33.5), 1.2, Z(21.5), 0.16, 0.2, 0.16, 0x5dff8f); light(X(33.5), 1.2, Z(21.5), 0, 0x5dff8f);
      for (const x of [34.9, 35.9]) put(S, BOX, X(x), 0.06, Z(13), 0.08, 0.1, 42, 0x8a9096); for (let z = -7; z < 33; z += 0.7) put(S, BOX, X(35.4), 0.02, Z(z), 1.6, 0.05, 0.22, 0x33261a);
      const c = X(35.4); put(S, BOX, c, 1.1, Z(22.4), 1.4, 1.6, 6.4, 0x4a2420); put(S, BOX, c, 1.95, Z(22.4), 1.5, 0.12, 6.6, C.slate[0]); put(S, BOX, c, 0.25, Z(22.4), 1.2, 0.3, 6.1, C.iron);
      for (let i = 0; i < 6; i++) put(G, BOX, c - 0.71, 1.35, Z(19.8 + i), 0.04, 0.56, 0.6, i % 3 === 2 ? 0x4a3a2a : 0xffca78);
      put(S, BOX, c, 0.85, Z(18.1), 1.2, 1.1, 1.5, 0x23302b); put(S, BOX, c, 1.2, Z(16.6), 1.3, 1.8, 1.1, 0x23302b); put(S, BOX, c, 2.14, Z(16.6), 1.45, 0.1, 1.3, C.iron); put(S, CYL, c, 1.05, Z(14.8), 0.55, 2.8, 0.55, 0x23302b, 0, Math.PI / 2); put(S, CYL, c, 1.8, Z(13.8), 0.17, 0.8, 0.17, C.iron); put(S, CYL, c, 1.66, Z(14.9), 0.22, 0.3, 0.22, 0xa07a3a); put(S, BOX, c, 0.36, Z(15.2), 1.3, 0.24, 4.2, 0x6a221c);
      stacks.push([c, 2.25, Z(13.8), 0.8, 1.6]);
    }
    // Outside the map.
    for (const [x0, z0, x1, z1] of [[-12, H, 18, H + 14], [22, H, W + 14, H + 14], [W, -14, W + 14, H], [-12, -16, 18, 0], [22, -16, W, 0], [-14, 0, 0, H]]) put(S, BOX, X((x0 + x1) / 2), -0.27, Z((z0 + z1) / 2), x1 - x0, 0.5, z1 - z0, 0x2a2826);
    put(S, BOX, X(20), -0.75, Z(H + 7), 4, 0.3, 14, C.water[0]); put(S, BOX, X(20), -0.75, Z(-8), 4, 0.3, 16, C.water[2]);
    group.add(S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));

    // The train: crosses the viaduct, then a pause.
    const ts = new Merge(), tg = new Merge();
    put(ts, CYL, 0, 0.62, 0, 0.36, 2.0, 0.36, 0x23302b, 0, 0, null, Math.PI / 2); put(ts, BOX, -1.35, 0.78, 0, 0.8, 1.1, 0.9, 0x23302b); put(ts, BOX, -1.35, 1.36, 0, 1.0, 0.08, 1.0, C.iron); put(ts, CYL, 0.75, 1.15, 0, 0.12, 0.5, 0.12, C.iron); put(ts, CYL, 0.05, 1.02, 0, 0.16, 0.22, 0.16, 0xa07a3a); put(ts, BOX, -0.3, 0.2, 0, 2.8, 0.16, 0.8, 0x6a221c);
    for (const w of [-1.4, -0.6, 0.1, 0.8]) for (const s of [-0.42, 0.42]) put(ts, CYL, w, 0.2, s, 0.22, 0.06, 0.22, C.iron, 0, Math.PI / 2);
    put(ts, BOX, -2.5, 0.55, 0, 1.2, 0.7, 0.86, 0x23302b); put(ts, ROCK, -2.5, 0.95, 0, 0.5, 0.2, 0.36, C.coal[0]); put(tg, BOX, 1.04, 0.95, 0, 0.06, 0.18, 0.18, 0xfff0c0);
    for (let c = 0; c < 4; c++) { const cx = -4.7 - c * 2.9; put(ts, BOX, cx, 0.72, 0, 2.7, 1.0, 0.92, 0x4a2420); put(ts, BOX, cx, 1.26, 0, 2.76, 0.1, 1.0, C.slate[0]); put(ts, BOX, cx, 0.16, 0, 2.4, 0.16, 0.7, C.iron); for (let i = 0; i < 5; i++) put(tg, BOX, cx - 1 + i * 0.5, 0.88, 0, 0.3, 0.36, 0.96, 0xffca78); }
    const train = new THREE.Group(); train.add(ts.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), tg.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }))); train.position.set(-60, DECK + 0.2, zc); group.add(train);

    // Smoke: every puff is one point of a single object (dark over the stacks, white behind the engine, low fog on the ground).
    const cloud = (n, size, opacity) => {
      const pos = new Float32Array(n * 3).fill(-99), col = new Float32Array(n * 4), geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: softTexture(), size, vertexColors: true, transparent: true, opacity, depthWrite: false })); pts.frustumCulled = false; pts.renderOrder = 5;
      pts.onBeforeRender = (r, s, cam) => { pts.material.size = cam.isOrthographicCamera ? size * innerHeight * cam.zoom / (cam.top - cam.bottom) : size; };   // world size in both cameras
      group.add(pts);
      return { set(i, x, y, z, v, a) { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; col[i * 4] = v; col[i * 4 + 1] = v * 0.98; col[i * 4 + 2] = v * 0.96; col[i * 4 + 3] = a; }, done() { geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; } };
    };
    const big = stacks.filter((s) => s[3] > 1), small = stacks.filter((s) => s[3] <= 1), PB = 9, PS = 4, TR = 12, FOG = 34;
    const dark = cloud(big.length * PB, 3.1, 0.62), thin = cloud(small.length * PS + TR, 1.15, 0.5), fog = cloud(FOG, 6.5, 0.14), puffs = Array.from({ length: TR }, () => [-99, 0, 9]);
    let nextPuff = 0, pi = 0;
    const anim = (t, dt) => {
      let i = 0;
      for (const [x, y, z] of big) for (let k = 0; k < PB; k++) { const u = (t * 0.055 + k / PB + hash(x, z)) % 1; dark.set(i++, x - u * 5 + Math.sin(t * 0.4 + k * 2) * 0.25 * u, y + u * 3.6, z + u * 1.2, 0.1 + u * 0.16, Math.min(1, u * 9) * (1 - u) ** 1.2); }
      dark.done(); i = 0;
      for (const [x, y, z, , rise] of small) for (let k = 0; k < PS; k++) { const u = (t * 0.12 + k / PS + hash(x, z)) % 1; thin.set(i++, x - u * 0.9, y + u * rise, z, 0.42, Math.min(1, u * 6) * (1 - u) * 0.8); }
      const cyc = (t % 34) / 13; train.visible = cyc < 1; train.position.x = X(-6) + cyc * (W + 32);
      if (train.visible && t > nextPuff) { nextPuff = t + 0.16; puffs[pi] = [train.position.x + 0.75, 0, 0]; pi = (pi + 1) % TR; }
      for (const p of puffs) { p[1] += dt; const u = Math.min(1, p[1] / 1.9); thin.set(i++, p[0] - u * 0.4, DECK + 1.7 + u * 1.5, zc, 0.78, u < 1 ? (1 - u) * 0.95 : 0); }
      thin.done();
      for (let k = 0; k < FOG; k++) { const u = (hash(k, 1) + t * 0.006 * (1 + hash(k, 2))) % 1; const arch = k < 5; fog.set(k, arch ? X(4 + (k % 3)) + Math.sin(t * 0.3 + k) * 0.5 : X(u * (W + 8) - 4), 0.5 + hash(k, 3) * 0.6, arch ? Z(6 + (k % 2)) : k < 16 ? Z(2.5 + hash(k, 4) * 3) : Z(hash(k, 5) * H), 0.62, Math.sin(Math.PI * (arch ? 0.5 : u)) * (0.7 + 0.3 * Math.sin(t * 0.5 + k))); }
      fog.done();
    };
    // v2.147 while Seraphina hunts here (beakHunt.js): a glint over everything you can use, a snare where a trap lies.
    const glints = (zone.spots || []).filter((s) => s.glint).map((s, i) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: s.act === 'LAY TRAP' ? 0x7ff0e4 : 0xffe9b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.position.set(X(s.x), 0.5, Z(s.z)); g.userData.p = i * 1.7; group.add(g); return g; });
    const rings = (zone.spots || []).filter((s) => s.snare).map((s) => { const r = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.46, 20), new THREE.MeshBasicMaterial({ color: 0x4ff0e0, transparent: true, depthWrite: false, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; r.position.set(X(s.x), 0.07, Z(s.z)); group.add(r); return r; });
    const all = !glints.length && !rings.length ? anim : (t, dt) => {
      anim(t, dt); for (const g of glints) { const k = Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + g.userData.p), 3); g.material.opacity = 0.3 + 0.7 * k; g.scale.setScalar(0.55 + 0.5 * k); }
      for (const r of rings) r.material.opacity = 0.6 + 0.35 * Math.sin(t * 3);
    };
    const c = finishCity(group, lamps, pools); c.anim = all; c.smoke = smoke; all(0, 0); return c;
  }

  return {
    south: { build, clear: 0x23211f, fog: 0x2b2826, isoFog: [60, 100], hemi: [0xaeb4b8, 0x3a2e26, 1.35], amb: [0x5a5550, 0.6], sun: [0xd8d2c4, 1.15], sunPos: [-6, 14, 9],
      dusk: { clear: 0x0d1016, fog: 0x12161f, hemi: [0x5a6a92, 0x15120f, 0.75], amb: [0x2c3450, 0.6], sun: [0x7f92c8, 0.5] },   // v2.147 the night of the hunt
      particles: { color: 0xa8b0b8, fall: 5.5, opacity: 0.32, size: 0.035 },
      radar: { '#': '#4a2e26', W: '#4a3a32', F: '#5a5e64', '~': '#24443f', '=': '#8a8478', '.': '#35322f', D: '#3a1a1e', M: '#b09a6a', T: '#b09a6a', g: '#8a5a48', H: '#5a4226', k: '#3a2a1a', e: '#6a6258', P: '#4a4d50', R: '#5dff8f', q: '#0e0f11', L: '#ffb35a' } }
  };
}
