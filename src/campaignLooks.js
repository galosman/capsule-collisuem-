// The walkable look of the story mission places (v2.65), after Justin's Aethel reference pictures: brick warehouses with
// slate roofs, wet cobbles, timber piers and schooners, cream market stalls, and a stone island with a giant wooden
// water wheel. After the bell doesn't ring (zone.crimson) red light opens in the canal, the stones and the lamps.
// explore.js hands over its merged-geometry kit; each entry has the same shape as its LOOKS.
export function campaignLooks({ THREE, Merge, put, BOX, CYL, CONE, ROCK, QUAD, PRISM, hash, finishCity, cellAt, softTexture }) {
  const AET = {
    cob: [0x827a70, 0x8c8478, 0x776f66, 0x968d80], stone: [0xa09888, 0xaaa292, 0x948c7e], plank: [0x966f48, 0x8a643f, 0xa27a50],
    brick: [0xa8573f, 0x964a38, 0xb2664c, 0x8a4634, 0xb8a27c], slate: [0x3e4450, 0x474d5a, 0x363c48], trim: 0xb8a890, win: 0xffc46a, dark: 0x1c2028,
    water: [0x4a6c74, 0x4c6f77, 0x486a71], canvas: [0xe8dcc0, 0xddd0b2, 0xf0e6cc], red: 0xff2a3a, iron: 0x23262c, wood: 0x5a3e28
  };
  function base(zone) {
    const S = new Merge(), G = new Merge(), A = new Merge(), group = new THREE.Group(), lamps = [], pools = [], W = zone.w, H = zone.h;
    return { S, G, A, group, lamps, pools, X: (x) => x - W / 2, Z: (z) => z - H / 2, W, H,
      end(anim) { const sea = A.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); sea.userData.inked = true; group.add(sea, S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }))); const c = finishCity(group, lamps, pools); if (anim) c.anim = anim; return c; } };
  }
  const glowSprite = (color, s, o) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })); g.scale.set(s, s, 1); return g; };

  function buildAethel(zone, grid) {
    const { S, G, A, group, lamps, pools, X, Z, W, H, end } = base(zone), red = zone.crimson, at = (x, z) => cellAt(grid, x, z);
    const lampCol = red ? AET.red : 0xffb458;
    const warehouse = (x0, z0, w, d, h, k, face) => {   // brick block, slate gable, lit windows on the side that faces the street
      const c = AET.brick[k % AET.brick.length], cx = X(x0 + w / 2), cz = Z(z0 + d / 2);
      put(S, BOX, cx, h / 2, cz, w - 0.04, h, d, c);
      put(S, BOX, cx, 0.2, cz, w + 0.04, 0.4, d + 0.06, 0x4a4642);
      if (face === 'z') put(S, PRISM, cx, h, cz, w + 0.16, 1.1, d + 0.3, AET.slate[k % 3]); else put(S, PRISM, cx, h, cz, d + 0.16, 1.1, w + 0.3, AET.slate[k % 3], Math.PI / 2);
      put(S, BOX, cx - w * 0.28, h + 0.95, cz, 0.34, 1.1, 0.34, 0x5a342a); put(S, BOX, cx - w * 0.28, h + 1.52, cz, 0.42, 0.1, 0.42, 0x3a2420);
      const n = Math.max(1, Math.floor((face === 'z' ? w : d) / 1.1));
      for (let f = 0; f < Math.floor(h / 1.35); f++) for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n - 0.5, y = 0.95 + f * 1.3, lit = hash(x0 + i, z0 + f, k) > (red ? 0.75 : 0.42), col = lit ? (red ? 0xff6a50 : AET.win) : AET.dark;
        if (face === 'z') { put(S, BOX, cx + u * w, y, Z(z0 + d) + 0.01, 0.52, 0.72, 0.06, AET.trim); put(lit ? G : S, BOX, cx + u * w, y, Z(z0 + d) + 0.03, 0.4, 0.58, 0.06, col); }
        else { put(S, BOX, X(x0 + w) + 0.01, y, cz + u * d, 0.06, 0.72, 0.52, AET.trim); put(lit ? G : S, BOX, X(x0 + w) + 0.03, y, cz + u * d, 0.06, 0.58, 0.4, col); }
      }
    };
    for (let x = 2, k = 0; x < 20; k++) { const w = Math.min(3 + (k % 2), 20 - x); warehouse(x, 0, w, 2, 3 + hash(k, 1) * 1.8, k, 'z'); x += w; }
    for (let z = 2, k = 7; z < 18; k++) { const d = Math.min(3 + (k % 2), 18 - z); warehouse(0, z, 2, d, 3 + hash(k, 2) * 1.6, k, 'x'); z += d; }
    for (let x = 23, k = 3; x < 33; k++) { const w = Math.min(3, 33 - x); warehouse(x, 0, w, 2, 3.4 + hash(k, 4) * 2.2, k + 2, 'z'); x += w; }
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5);
      if (c === '#') continue;
      if (c === '~') {
        const hot = red && ((x >= 20 && x <= 22) || (x > 22 && z < 5)) && hash(x, z, 3) > 0.3;
        put(hot ? G : A, BOX, px, -0.6, pz, 1, 0.3, 1, hot ? (h > 0.5 ? 0xb01a28 : 0x7a1420) : AET.water[Math.floor(h * 3)]);
        if (!hot && h > 0.6) put(A, BOX, px + (h - 0.8), -0.44, pz, 0.6, 0.01, 0.05, 0x9fbcc4);
        if (hot && h > 0.6) lamps.push({ x: px, y: -0.1, z: pz, color: AET.red, s: 1 });
        continue;
      }
      if (c === 'P' || c === 'm') {
        for (let i = 0; i < 3; i++) put(S, BOX, px, -0.03, pz + (i - 1) * 0.33, 0.98, 0.07, 0.3, AET.plank[(x + z + i) % 3]);
        if (at(x - 1, z) === '~' || at(x + 1, z) === '~') put(S, CYL, px + (at(x - 1, z) === '~' ? -0.4 : 0.4), -0.35, pz, 0.1, 0.8, 0.1, 0x4a3422);
      } else if (c === '=') {
        put(S, BOX, px, -0.03, pz, 1.0, 0.1, 0.98, AET.stone[(x + z) % 3]);
        if (z === 9 || z === 11) put(S, BOX, px, 0.32, pz + (z === 9 ? -0.46 : 0.46), 1, 0.6, 0.12, 0x6e685e);
      } else {
        const isl = x >= 23, set = isl ? AET.stone : AET.cob;
        put(S, BOX, px, -0.27, pz, 1, 0.54, 1, set[Math.floor(h * set.length)]);
        if (h > 0.55) put(S, BOX, px + (hash(x, z, 5) - 0.5) * 0.5, 0.004, pz + (hash(x, z, 6) - 0.5) * 0.5, 0.34, 0.012, 0.22, isl ? 0x9a9486 : 0x706c68);
        if (!isl && h < 0.1) put(S, BOX, px, 0.006, pz, 0.7, 0.008, 0.42, 0x8a9aa4);   // puddle
        if (red && isl && hash(x, z, 9) > 0.6) { put(G, BOX, px, 0.012, pz, 0.9, 0.012, 0.05, AET.red, h * 3); if (h > 0.7) pools.push({ x: px, z: pz, r: 1.1, color: 0xff2030 }); }
      }
      if (at(x, z + 1) === '~' && c !== 'P' && c !== 'm' && c !== '=') put(S, BOX, px, -0.3, Z(z + 1) - 0.04, 1, 0.66, 0.12, 0x5a564e);
      if (c === 'F') { put(S, BOX, px, 0.42, pz, x === W - 1 ? 0.05 : 1, 0.05, x === W - 1 ? 1 : 0.05, AET.iron); put(S, BOX, px, 0.22, pz, 0.05, 0.44, 0.05, AET.iron); }
      if (c === 'L') {
        put(S, CYL, px, 0.9, pz, 0.045, 1.8, 0.045, AET.iron); put(S, CYL, px, 0.1, pz, 0.11, 0.2, 0.11, AET.iron); put(G, BOX, px, 1.9, pz, 0.17, 0.26, 0.17, red ? 0xff5a50 : 0xffdf9a); put(S, CONE, px, 2.12, pz, 0.16, 0.16, 0.16, AET.iron);
        lamps.push({ x: px, y: 1.9, z: pz, color: lampCol, s: 1 }); pools.push({ x: px, z: pz, r: 1.7, color: lampCol });
      }
      if (c === 'x') { const s = 0.62 + h * 0.2; put(S, BOX, px, s / 2, pz, s, s, s, AET.plank[(x + z) % 3], h); put(S, BOX, px, s / 2, pz, s + 0.03, 0.07, s + 0.03, AET.wood, h); if (h > 0.6) put(S, BOX, px, s + 0.2, pz, 0.42, 0.4, 0.42, AET.plank[(x + 1) % 3], h + 0.5); }
      if (c === 'b') { put(S, CYL, px, 0.36, pz, 0.29, 0.72, 0.29, 0x6a4a30); put(S, CYL, px, 0.18, pz, 0.31, 0.05, 0.31, AET.iron); put(S, CYL, px, 0.54, pz, 0.31, 0.05, 0.31, AET.iron); }
      if (c === 'm') { put(S, CYL, px, 0.28, pz, 0.13, 0.56, 0.13, 0x4a3422); put(S, CYL, px, 0.34, pz, 0.17, 0.12, 0.17, 0xb8a27a); }
      if (c === 'k') { put(S, BOX, px, 0.42, pz, 0.95, 0.08, 0.55, 0x6a4428); put(S, BOX, px, 0.2, pz, 0.85, 0.4, 0.42, 0x50321e); put(S, BOX, px - 0.12, 0.49, pz, 0.42, 0.06, 0.3, 0xe8dcc0, 0.2); put(G, BOX, px + 0.32, 0.56, pz, 0.08, 0.16, 0.08, 0xffd890); lamps.push({ x: px + 0.32, y: 0.7, z: pz, color: lampCol, s: 1 }); }
      if (c === 'B') {   // the wheel bell
        put(S, BOX, px - 0.34, 0.9, pz, 0.12, 1.8, 0.12, AET.wood); put(S, BOX, px + 0.34, 0.9, pz, 0.12, 1.8, 0.12, AET.wood); put(S, BOX, px, 1.82, pz, 0.95, 0.14, 0.2, AET.wood); put(S, PRISM, px, 1.9, pz, 1.1, 0.3, 0.5, AET.slate[0]);
        put(S, CONE, px, 1.5, pz, 0.24, 0.42, 0.24, 0xc89a3a); put(S, CYL, px, 1.29, pz, 0.26, 0.06, 0.26, 0xb0842e);
        if (red) { lamps.push({ x: px, y: 1.4, z: pz, color: AET.red, s: 1 }); pools.push({ x: px, z: pz, r: 2, color: 0xff2030 }); }
      }
    }
    // Market stalls: cream canvas over a timber counter, baskets of fish and fruit.
    for (const [x0, z0, w, k] of [[5, 4, 3, 0], [10, 4, 3, 1], [4, 8, 2, 2], [12, 8, 3, 0]]) {
      const cx = X(x0 + w / 2), cz = Z(z0 + 0.5);
      put(S, BOX, cx, 0.36, cz, w - 0.1, 0.72, 0.6, 0x6a4a30); put(S, BOX, cx, 0.74, cz, w, 0.06, 0.74, 0x84643f);
      for (const s of [-1, 1]) for (const t of [-1, 1]) put(S, CYL, cx + s * (w / 2 - 0.1), 0.95, cz + t * 0.4, 0.035, 1.9, 0.035, AET.wood);
      put(S, PRISM, cx, 1.72, cz, w + 0.3, 0.46, 1.3, AET.canvas[k]); put(S, BOX, cx, 1.66, cz + 0.62, w + 0.3, 0.16, 0.03, [0x9a3a30, 0x3a5a6a, 0xb08a3a][k]);
      for (let i = 0; i < w * 2; i++) put(S, ROCK, cx - w / 2 + 0.35 + i * 0.45, 0.84, cz + (i % 2 ? 0.12 : -0.1), 0.13, 0.09, 0.13, [0xc8d0d4, 0xc8603a, 0x9ab05a, 0xe0b04a][(i + k) % 4]);
      lamps.push({ x: cx, y: 1.5, z: cz + 0.4, color: lampCol, s: 1 }); pools.push({ x: cx, z: cz + 0.8, r: 1.3, color: lampCol });
    }
    // Schooners at the piers: hull, deck, masts, furled sails.
    const ship = (cx, cz, len, k) => {
      put(S, BOX, cx, -0.2, cz, 1.7, 0.7, len, 0x3a2c22); put(S, BOX, cx, 0.18, cz, 1.8, 0.1, len + 0.1, 0x8a6a44); put(S, BOX, cx, 0.12, cz, 1.45, 0.16, len - 0.3, AET.plank[k]);
      put(S, CONE, cx, -0.06, cz + len / 2 + 0.35, 0.86, 0.9, 0.42, 0x3a2c22, 0, Math.PI / 2);
      put(S, BOX, cx, 0.42, cz - len * 0.3, 1.0, 0.5, 1.0, 0x6a4a30); put(S, BOX, cx, 0.7, cz - len * 0.3, 1.14, 0.08, 1.14, AET.slate[1]);
      for (const m of [-0.12, 0.26]) { put(S, CYL, cx, 2.0, cz + len * m, 0.055, 3.8, 0.055, 0x6a4a30); put(S, CYL, cx, 2.7, cz + len * m, 0.12, 1.7, 0.12, 0xd8ccb0, 0, 0, null, Math.PI / 2); put(S, CYL, cx, 1.3, cz + len * m, 0.1, 1.3, 0.1, 0xcabd9e, 0, 0, null, Math.PI / 2); }
    };
    ship(X(10.6), Z(21.6), 4.4, 0); ship(X(13.2), Z(21.2), 3.6, 1);
    // Pump house + smokestack.
    const phx = X(25.5), phz = Z(3.5);
    put(S, BOX, phx, 1.3, phz, 3, 2.6, 3, AET.brick[1]); put(S, PRISM, phx, 2.6, phz, 3.3, 1.2, 3.4, AET.slate[0]); put(S, CYL, phx - 0.9, 3.6, phz - 0.7, 0.32, 3.2, 0.32, 0x5a342a); put(S, CYL, phx - 0.9, 5.2, phz - 0.7, 0.38, 0.14, 0.38, 0x3a2420);
    for (const u of [-0.9, 0, 0.9]) { put(S, BOX, phx + u, 1.4, phz + 1.51, 0.5, 0.9, 0.05, AET.trim); put(G, BOX, phx + u, 1.4, phz + 1.53, 0.38, 0.76, 0.05, red ? 0xff4a40 : 0xffb050); }
    pools.push({ x: phx, z: phz + 2.1, r: 2, color: lampCol });
    // The great wheel (its own mesh: it turns until the penalty comes).
    const wm = new Merge(), R = 2.5;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a);
      for (const s of [-0.42, 0.42]) put(wm, BOX, cx * R * 0.96, cy * R * 0.96, s, 0.2, R * 0.42, 0.1, AET.plank[i % 3], 0, 0, null, a);
      put(wm, BOX, cx * (R + 0.14), cy * (R + 0.14), 0, 0.46, 0.07, 1.0, 0x5e4228, 0, 0, null, a);
      if (i % 2 === 0) for (const s of [-0.42, 0.42]) put(wm, BOX, cx * R / 2, cy * R / 2, s, R, 0.11, 0.09, AET.wood, 0, 0, null, a);
    }
    put(wm, CYL, 0, 0, 0, 0.24, 1.7, 0.24, AET.iron, 0, Math.PI / 2);
    const wheel = wm.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); wheel.position.set(X(29.6), 1.9, Z(3.1)); group.add(wheel);
    for (const s of [-0.9, 0.9]) put(S, BOX, X(29.6), 0.7, Z(3.1) + s, 0.4, 2.4, 0.24, 0x6e685e);
    let core = null;
    if (red) { core = glowSprite(AET.red, 7, 0.75); core.position.set(X(29.6), 1.6, Z(4.4)); group.add(core); pools.push({ x: X(28.5), z: Z(7), r: 5, color: 0xff2030 }); }
    // Ground outside the map, and the harbor going on south.
    put(A, BOX, 0, -0.75, Z(H + 8), W + 40, 0.3, 16, AET.water[2]); put(A, BOX, 0, -0.75, Z(21), W + 40, 0.28, 8, AET.water[1]); put(S, BOX, X(-8), -0.3, 0, 16, 0.5, H, 0x3a3836); put(S, BOX, 0, -0.3, Z(-6), W + 30, 0.5, 12, 0x3a3836); put(S, BOX, X(W + 8), -0.75, 0, 16, 0.3, H + 20, AET.water[0]);
    return end((t, dt) => { wheel.rotation.z -= dt * (red ? 1.5 : 0.35); if (core) { const k = 0.5 + 0.5 * Math.sin(t * 2.2); core.material.opacity = 0.5 + k * 0.4; core.scale.setScalar(6 + k * 1.8); } });
  }

  const CEL = { floor: [0x6e665c, 0x776e62, 0x625b52, 0x807668], wall: [0x5e554b, 0x675d51, 0x534b42], bar: 0x7a8088, wood: 0x6a4c34, cot: 0x8a7a60, warm: 0xffb060 };
  function buildCellar(zone, grid) {
    const { S, G, group, lamps, pools, X, Z, W, H, end } = base(zone), at = (x, z) => cellAt(grid, x, z);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5);
      if (c === '#') { for (let y = 0; y < 4; y++) put(S, BOX, px + (y % 2 ? 0.02 : -0.02), 0.36 + y * 0.72, pz, 1.02, 0.7, 1.02, CEL.wall[Math.floor(hash(x, z, y) * 3)]); continue; }
      if (c === 'W') { put(S, BOX, px, 0.12, pz, 1, 0.5, 1, CEL.wall[Math.floor(h * 3)]); continue; }
      if (c === 'S' || c === 'd' || c === 'O') continue;
      put(S, BOX, px, -0.27, pz, 0.97, 0.54, 0.97, CEL.floor[Math.floor(h * 4)]);
      if (h > 0.86) put(S, BOX, px, 0.006, pz, 0.6, 0.008, 0.4, 0x6a7a88);
      if (c === 'b') { put(S, CYL, px, 0.38, pz, 0.32, 0.76, 0.32, 0x6a4a30); for (const y of [0.18, 0.58]) put(S, CYL, px, y, pz, 0.34, 0.05, 0.34, 0x2a2c32); }
      if (c === 'x') { put(S, BOX, px, 0.34, pz, 0.7, 0.68, 0.7, 0x7a5a3c, h); put(S, BOX, px, 0.34, pz, 0.73, 0.08, 0.73, 0x50361f, h); }
      if (c === 'e') { put(S, BOX, px + 0.3, 0.26, pz, 1.5, 0.12, 0.7, CEL.wood); put(S, BOX, px + 0.3, 0.36, pz, 1.42, 0.1, 0.64, CEL.cot); put(S, BOX, px - 0.25, 0.45, pz, 0.3, 0.1, 0.5, 0xc8bca0); }
      if (c === 'k') { put(S, BOX, px, 0.5, pz, 1, 0.08, 0.7, CEL.wood); put(S, BOX, px, 0.24, pz + 0.2, 0.9, 0.46, 0.08, 0x4a3422); }
      if (c === 'L') { put(S, CYL, px, 0.5, pz, 0.05, 1, 0.05, 0x2a2c32); put(S, CYL, px, 1.02, pz, 0.16, 0.05, 0.16, 0x2a2c32); put(S, CYL, px, 1.16, pz, 0.07, 0.24, 0.07, 0xf0e6cc); put(G, CONE, px, 1.36, pz, 0.05, 0.16, 0.05, 0xffe0a0); lamps.push({ x: px, y: 1.36, z: pz, color: CEL.warm, s: 1 }); pools.push({ x: px, z: pz, r: 3, color: CEL.warm }); }
    }
    // Three steps up to the only door: iron-bound and shut, until somebody has the key. Then grey daylight.
    const dx = X(6.5), open = at(6, 0) === 'O';
    for (let i = 0; i < 5; i++) put(S, BOX, dx, 0.06 + i * 0.1, Z(2.8 - i * 0.4), 3, 0.12 + i * 0.2, 0.4, CEL.floor[i % 4]);
    for (let y = 0; y < 4; y++) for (const e of [-1, 1]) put(S, BOX, dx + e * 1.2, 0.36 + y * 0.72, Z(0.5), 0.7, 0.7, 1.02, CEL.wall[(y + 1) % 3]);
    put(S, BOX, dx, 0.5, Z(0.4), 1.8, 1, 0.8, CEL.wall[1]); put(S, BOX, dx, 2.8, Z(0.86), 2.1, 0.26, 0.4, CEL.wood);
    for (const e of [-0.86, 0.86]) put(S, BOX, dx + e, 1.85, Z(0.9), 0.2, 1.7, 0.3, CEL.wood);
    if (open) {
      put(G, BOX, dx, 1.85, Z(0.8), 1.5, 1.7, 0.06, 0xbfd4e8); put(S, BOX, dx - 0.8, 1.85, Z(1.45), 0.1, 1.66, 1.3, 0x5a3e2a);
      lamps.push({ x: dx, y: 2, z: Z(1.2), color: 0xbfd4e8, s: 1.6 }); pools.push({ x: dx, z: Z(3.4), r: 3, color: 0x9fc0e8 });
    } else {
      for (let i = 0; i < 5; i++) put(S, BOX, dx - 0.6 + i * 0.3, 1.85, Z(0.86), 0.28, 1.66, 0.12, i % 2 ? 0x5a3e2a : 0x664832);
      for (const y of [1.35, 2.35]) put(S, BOX, dx, y, Z(0.94), 1.5, 0.14, 0.08, 0x3a3e46);
      put(S, BOX, dx + 0.45, 1.8, Z(0.96), 0.24, 0.32, 0.08, 0x50565e); put(G, BOX, dx + 0.45, 1.8, Z(1.01), 0.07, 0.14, 0.02, 0xff5a48);
      lamps.push({ x: dx + 0.45, y: 1.8, z: Z(1.1), color: 0xff5a48, s: 0.5 }); pools.push({ x: dx, z: Z(3.6), r: 2.2, color: 0xc87858 });
    }
    // Chalk marks on the wall: the days.
    for (let i = 0; i < 14; i++) put(G, BOX, X(1) + 0.03, 1.3 + Math.floor(i / 5) * -0.3, Z(6.4 + (i % 5) * 0.16 + (i % 5 === 4 ? -0.3 : 0)), 0.02, 0.2, 0.03, 0xb8bcc4, 0, i % 5 === 4 ? 1.1 : 0);
    put(S, BOX, 0, -0.9, 0, 80, 0.3, 80, 0x0c0d12);
    return end();
  }

  return {
    aethel: { build: buildAethel, clear: 0xb4bcbc, fog: 0xb4bcbc, hemi: [0xe8eef0, 0x8a7c6c, 1.9], amb: [0x8a8a8c, 0.8], sun: [0xfff0d8, 1.9], sunPos: [-7, 14, 8],
      alt: { clear: 0x2a1016, fog: 0x3a141c, hemi: [0xff9a90, 0x3a1a20, 0.9], amb: [0x6a2a34, 0.5], sun: [0xff8a78, 1.0] },   // once the zone turns crimson
      dusk: { clear: 0x161b2a, fog: 0x161b2a, hemi: [0x6a7cb0, 0x1c1a24, 0.75], amb: [0x343c5c, 0.6], sun: [0x8a9cd8, 0.55] },   // the daylight goes out when Orin's watch does
      particles: { color: 0xc8d4e0, fall: 5, opacity: 0.4, size: 0.035 },
      radar: { '#': '#4a2e28', '~': '#22404e', P: '#7a5a3c', '=': '#8a8478', S: '#5a564e', F: '#3a4250', A: '#c8b890', j: '#5a3028', B: '#e0b040', '.': '#33343a' } },
    cellar: { build: buildCellar, clear: 0x08090d, fog: 0x0a0c12, hemi: [0xc8b8a0, 0x4a3a2c, 1.5], amb: [0x6a5a4c, 0.9], sun: [0xffdcae, 1.1], sunPos: [-5, 14, 8],
      particles: { color: 0xd8c8a0, fall: 0.12, opacity: 0.35, size: 0.03 },
      radar: { '#': '#22242c', W: '#22242c', F: '#8a9098', S: '#9fc0e8', L: '#ffb060', b: '#6a4a30', '.': '#33363f' } }
  };
}
