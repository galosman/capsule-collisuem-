// The walkable look of Aethel years after the penalty (v2.85): the harbor of campaignLooks.js burnt out and left alone.
// Roofless brick shells, charred beams, a broken wheel, dead lamps, masts sticking out of the water, weeds in the stones.
// Every walkable cell is its own block (one InstancedMesh), so explore.js can shake a block and let it fall: city.ground.
export function ruinsLook({ THREE, Merge, put, BOX, CYL, CONE, ROCK, PRISM, hash, finishCity, cellAt, softTexture }) {
  const C = {
    cob: [0x5d5a56, 0x666260, 0x54514e, 0x6d6964], stone: [0x77736a, 0x807b71, 0x6d695f], plank: [0x6a5a48, 0x5e5040, 0x746350],
    brick: [0x5e3a30, 0x523229, 0x6a4438, 0x4a3029], char: 0x1d1a19, beam: 0x2a2421, slate: 0x2f3239, iron: 0x23262a, rust: 0x5a3a2a,
    ash: 0x8d8a86, weed: [0x5a6a48, 0x4c5a3e, 0x6a7450], water: [0x24343a, 0x27383f, 0x213036], foam: 0x5d7480, scorch: 0x3a1418
  };
  function buildRuins(zone, grid) {
    const S = new Merge(), A = new Merge(), group = new THREE.Group(), lamps = [], pools = [], W = zone.w, H = zone.h, X = (x) => x - W / 2, Z = (z) => z - H / 2, at = (x, z) => cellAt(grid, x, z);
    const gone = zone.sink && at(7, 12) === '~';   // after the run
    const cells = [], weeds = [];
    // A burnt shell: broken wall slabs of different heights, a few window holes, beams lying across where the roof was.
    const shell = (x0, z0, w, d, h, k, face) => {
      const n = Math.round((face === 'z' ? w : d) / 0.5), c = C.brick[k % 4];
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * 0.5, y = Math.max(0.5, h * (0.35 + 0.65 * hash(k, i, 1)) * (0.75 + 0.25 * Math.sin(i * 1.1 + k)));
        const px = face === 'z' ? X(x0 + u) : X(x0 + w) - 0.14, pz = face === 'z' ? Z(z0 + d) - 0.14 : Z(z0 + u);
        put(S, BOX, px, y / 2, pz, face === 'z' ? 0.5 : 0.28, y, face === 'z' ? 0.28 : 0.5, c, 0, 0, C.char);
        if (y > 1.6 && i % 2) put(S, BOX, px + (face === 'z' ? 0 : 0.02), 1.15, pz + (face === 'z' ? 0.02 : 0), face === 'z' ? 0.34 : 0.28, 0.6, face === 'z' ? 0.28 : 0.34, C.char);
        const back = h * (0.3 + 0.5 * hash(k, i, 2));   // the far wall behind it, lower and darker
        if (face === 'z') put(S, BOX, px, back / 2, Z(z0) + 0.2, 0.5, back, 0.25, C.brick[(k + 1) % 4], 0, 0, C.char); else put(S, BOX, X(x0) + 0.2, back / 2, pz, 0.25, back, 0.5, C.brick[(k + 1) % 4], 0, 0, C.char);
      }
      const cx = X(x0 + w / 2), cz = Z(z0 + d / 2);
      put(S, BOX, cx, 0.12, cz, w - 0.1, 0.3, d - 0.1, 0x2c2826);
      for (let i = 0; i < 3; i++) put(S, BOX, cx + (hash(k, i, 4) - 0.5) * w * 0.6, 0.5 + hash(k, i, 5) * 0.8, cz + (hash(k, i, 6) - 0.5) * 0.6, 0.14, 0.14, 1.7 + hash(k, i, 7), C.beam, hash(k, i, 8) * 3, 0.35 - hash(k, i, 9) * 0.7);
      if (k % 3 === 0) { put(S, BOX, cx - w * 0.28, h * 0.6, cz, 0.42, h * 1.2, 0.42, 0x43302a, 0, 0, C.char); }   // a chimney still stands
    };
    for (let x = 2, k = 0; x < 20; k++) { const w = Math.min(3 + (k % 2), 20 - x); shell(x, 0, w, 2, 2.2 + hash(k, 1) * 1.6, k, 'z'); x += w; }
    for (let z = 2, k = 7; z < 18; k++) { const d = Math.min(3 + (k % 2), 18 - z); shell(0, z, 2, d, 2 + hash(k, 2) * 1.4, k, 'x'); z += d; }
    for (let x = 23, k = 3; x < 33; k++) { const w = Math.min(3, 33 - x); shell(x, 0, w, 2, 2.4 + hash(k, 4) * 1.6, k + 2, 'z'); x += w; }
    put(A, BOX, 0, -0.98, 0, W + 50, 0.3, H + 40, C.water[0]);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5);
      if (c === '#') continue;
      if (c === '~') {
        put(A, BOX, px, -0.9 + h * 0.03, pz, 1, 0.3, 1, C.water[Math.floor(h * 3)]);
        if (h > 0.72) put(A, BOX, px + (h - 0.85), -0.73, pz, 0.55, 0.01, 0.05, C.foam);
        const town = z < 17 && !(x >= 20 && x <= 22) && !(x > 26 && z < 5);
        if (town && h > 0.62) put(S, ROCK, px, -0.72, pz + (h - 0.8), 0.26, 0.2, 0.3, C.cob[Math.floor(h * 9) % 4], h * 5);   // what fell in
        continue;
      }
      const isl = x >= 23, set = c === 'P' || c === 'm' ? C.plank : c === '=' ? C.stone : isl ? C.stone : C.cob, hot = Math.max(0, 1 - Math.hypot(x - 28, z - 6) / 12);   // scorched outward from the wheel
      const col = new THREE.Color(set[Math.floor(h * set.length)]).lerp(new THREE.Color(C.scorch), hot * (0.25 + 0.5 * hash(x, z, 5))).multiplyScalar(0.86 + 0.24 * hash(x, z, 6));
      const walk = ['.', 'P', '=', 'S'].includes(c);
      if (walk) cells.push({ x, z, px, pz, col, pier: c === 'P', lift: (hash(x, z, 7) - 0.5) * 0.05 }); else put(S, BOX, px, c === 'P' || c === 'm' ? -0.05 : -0.36, pz, 0.98, c === 'm' ? 0.1 : 0.72, 0.98, col.getHex());
      if (walk && c !== 'P' && c !== '=' && hash(x, z, 8) > 0.72) weeds.push({ x, z, px, pz, h });
      if (c === 'P' || c === 'm') { if (at(x - 1, z) === '~' || at(x + 1, z) === '~') put(S, CYL, px + (at(x - 1, z) === '~' ? -0.42 : 0.42), -0.42, pz, 0.09, 1, 0.09, 0x3a2e24); }
      if (c === 'F' && h > 0.35) { const side = x === W - 1; put(S, BOX, px, 0.42 - h * 0.12, pz, side ? 0.05 : 1, 0.05, side ? 1 : 0.05, C.rust, 0, 0, null, side ? 0 : (h - 0.6) * 0.35); put(S, BOX, px, 0.2, pz, 0.05, 0.42, 0.05, C.iron); }
      if (c === 'L') { const lean = (h - 0.5) * 0.5; put(S, CYL, px, 0.75, pz, 0.045, 1.5, 0.045, C.iron, 0, lean, null, lean); put(S, CYL, px, 0.1, pz, 0.11, 0.2, 0.11, C.iron); if (h > 0.5) put(S, BOX, px + 0.3, 0.1, pz + 0.24, 0.16, 0.2, 0.16, 0x30363c, h * 4); }   // dead lamps
      if (c === 'x') { const s = 0.55 + h * 0.2; put(S, BOX, px, s / 2 - 0.04, pz, s, s, s, C.beam, h * 2, 0.12); put(S, BOX, px + 0.18, 0.1, pz + 0.28, 0.6, 0.05, 0.12, C.plank[1], h * 5); }
      if (c === 'b') { put(S, CYL, px, 0.24, pz, 0.27, 0.66, 0.27, 0x3c2f26, 0, Math.PI / 2 - 0.1, null, h * 3); put(S, CYL, px + 0.05, 0.24, pz + 0.2, 0.29, 0.05, 0.29, C.rust, 0, Math.PI / 2 - 0.1, null, h * 3); }
      if (c === 'm') put(S, CYL, px, 0.24, pz, 0.13, 0.5, 0.13, 0x3a2e24);
      if (c === 'q') {   // a wall stump: two courses of brick and a leaning beam
        const y = 0.7 + h * 1.1; put(S, BOX, px, y / 2, pz, 1, y, 0.4, C.brick[(x + z) % 4], 0, 0, C.char); put(S, BOX, px + 0.2, 0.2, pz + 0.3, 0.5, 0.4, 0.4, C.brick[(x + 1) % 4], h);
        if (h > 0.4) put(S, BOX, px, y * 0.75, pz + 0.24, 0.13, 1.9, 0.13, C.beam, 0, 0.5, null, h - 0.5);
      }
      if (c === 'A') {   // a market stall down to its frame
        put(S, BOX, px, 0.3, pz, 1, 0.08, 0.6, C.beam, 0, 0, null, (h - 0.5) * 0.4); put(S, CYL, px - 0.42, 0.55, pz + 0.3, 0.035, 1.1 + h * 0.6, 0.035, C.beam, 0, 0.1); if (h > 0.5) put(S, BOX, px, 0.12, pz + 0.3, 0.8, 0.03, 0.5, 0x6a6458, h * 4);
      }
      if (c === 'B') {   // the bell lies where it fell
        put(S, BOX, px - 0.34, 0.6, pz, 0.12, 1.2, 0.12, C.beam, 0, 0, null, 0.12); put(S, BOX, px + 0.34, 0.35, pz, 0.12, 0.7, 0.12, C.beam, 0, 0, null, -0.3);
        put(S, CONE, px + 0.05, 0.2, pz + 0.32, 0.28, 0.48, 0.28, 0x7a6434, 0, 1.35); put(S, CYL, px + 0.05, 0.22, pz + 0.55, 0.3, 0.06, 0.3, 0x6a5428, 0, 1.35);
      }
    }
    // The pump house: a shell with its stack snapped off.
    if (at(25, 3) === 'j') { const phx = X(25.5), phz = Z(3.5); for (const [dx, dz, w, d, y] of [[0, 1.4, 3, 0.25, 1.5], [-1.4, 0, 0.25, 3, 2.2], [1.4, 0, 0.25, 3, 1.1], [0, -1.4, 3, 0.25, 2.4]]) put(S, BOX, phx + dx, y / 2, phz + dz, w, y, d, C.brick[1], 0, 0, C.char); put(S, CYL, phx - 0.8, 1.4, phz - 0.5, 0.34, 2.8, 0.34, 0x43302a, 0, 0, C.char); put(S, BOX, phx + 0.2, 1, phz, 0.18, 0.18, 3.2, C.beam, 0.5, 0.4); }
    // The great wheel: half of it, tilted into its pit.
    const wx = X(29.6), wz = Z(3.1), R = 2.5;
    for (let i = 0; i < 9; i++) {
      const a = -0.25 + (i / 16) * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a);
      for (const s of [-0.42, 0.42]) put(S, BOX, wx + cx * R * 0.96, 0.9 + cy * R * 0.96, wz + s, 0.2, R * 0.42, 0.1, i % 3 ? C.beam : C.plank[1], 0, 0, null, a);
      if (hash(i, 3) > 0.3) put(S, BOX, wx + cx * (R + 0.14), 0.9 + cy * (R + 0.14), wz, 0.46, 0.07, 1.0, C.beam, 0, 0, null, a);
      if (i % 3 === 0) for (const s of [-0.42, 0.42]) put(S, BOX, wx + cx * R / 2, 0.9 + cy * R / 2, wz + s, R, 0.11, 0.09, C.beam, 0, 0, null, a);
    }
    put(S, CYL, wx, 0.9, wz, 0.24, 1.7, 0.24, C.iron, 0, Math.PI / 2);
    for (const s of [-0.9, 0.9]) put(S, BOX, wx, 0.2, wz + s, 0.4, 2, 0.24, C.stone[2]);
    // Masts of the ships that never left, and the boat you came with.
    for (const [mx, mz, l, r] of [[11.4, 20.6, 3.2, 0.35], [12.6, 22.4, 2.4, -0.5], [19, 21, 2.8, 0.25], [2.8, 21.4, 2.2, -0.3]]) { put(S, CYL, X(mx), l / 2 - 0.8, Z(mz), 0.06, l, 0.06, 0x3c3026, 0, r * 0.4, null, r); put(S, CYL, X(mx) + r, l * 0.55 - 0.7, Z(mz), 0.04, 1.3, 0.04, 0x3c3026, 0.4, Math.PI / 2); }
    if (!gone) { const bx = X(9.7), bz = Z(21.6); put(S, BOX, bx, -0.52, bz, 0.8, 0.36, 2, 0x5a4634); put(S, BOX, bx, -0.33, bz, 0.62, 0.05, 1.8, 0x2e251e); for (const s of [-0.5, 0.35]) put(S, BOX, bx, -0.28, bz + s, 0.78, 0.06, 0.24, 0x7a6348); }
    else for (let i = 0; i < 7; i++) put(S, BOX, X(9.4 + hash(i, 1) * 1.6), -0.72, Z(20.4 + hash(i, 2) * 3), 0.7, 0.06, 0.16, 0x5a4634, hash(i, 3) * 3);   // what the serpent left of it
    // A few embers of the old red light still sit in the wheel pit.
    if (!gone) { lamps.push({ x: X(29.6), y: -0.3, z: Z(4.4), color: 0x8a1a24, s: 1 }); pools.push({ x: X(29.6), z: Z(5.3), r: 2.4, color: 0x6a1018 }); }
    lamps.push({ x: X(9.7), y: gone ? -9 : 0.1, z: Z(20.8), color: 0xffb458, s: 1 }); if (!gone) pools.push({ x: X(8.4), z: Z(21), r: 1.6, color: 0xffb458 });

    // The ground blocks.
    const geo = BOX, mat = new THREE.MeshLambertMaterial(), blocks = new THREE.InstancedMesh(geo, mat, cells.length), O = new THREE.Object3D(), tint = new THREE.Color(), index = new Map();
    const tuft = new THREE.InstancedMesh(CONE, new THREE.MeshLambertMaterial({ color: 0xffffff }), Math.max(1, weeds.length * 3)); blocks.frustumCulled = tuft.frustumCulled = false; blocks.userData.inked = tuft.userData.inked = true;
    const weedAt = new Map();
    const place = (k, dy = 0, rx = 0, rz = 0, dark = 0) => {
      const i = index.get(k); if (i === undefined) return; const c = cells[i];
      O.position.set(c.px, (c.pier ? -0.06 : -0.37) + c.lift + dy, c.pz); O.rotation.set(rx, 0, rz); O.scale.set(0.97, c.pier ? 0.12 : 0.74, 0.97); O.updateMatrix(); blocks.setMatrixAt(i, O.matrix);
      blocks.setColorAt(i, tint.copy(c.col).multiplyScalar(1 - dark)); blocks.instanceMatrix.needsUpdate = true; blocks.instanceColor.needsUpdate = true;
      const w = weedAt.get(k); if (w) for (let j = 0; j < 3; j++) { const a = j * 2.1 + w.h * 6; O.position.set(w.px + Math.cos(a) * 0.2, 0.12 + dy, w.pz + Math.sin(a) * 0.2); O.rotation.set(0.25 * Math.cos(a), 0, 0.25 * Math.sin(a)); O.scale.set(0.05, 0.26 + w.h * 0.2, 0.05); O.updateMatrix(); tuft.setMatrixAt(w.i * 3 + j, O.matrix); tuft.instanceMatrix.needsUpdate = true; }
    };
    cells.forEach((c, i) => index.set(c.x + ',' + c.z, i));
    weeds.forEach((w, i) => { w.i = i; weedAt.set(w.x + ',' + w.z, w); for (let j = 0; j < 3; j++) tuft.setColorAt(i * 3 + j, tint.set(C.weed[(i + j) % 3])); }); if (!weeds.length) { O.scale.setScalar(0); O.updateMatrix(); for (let j = 0; j < 3; j++) tuft.setMatrixAt(j, O.matrix); }
    for (const k of index.keys()) place(k);
    group.add(blocks, tuft);
    // Glints over the clues nobody has picked up yet.
    const glints = (zone.spots || []).filter((s) => s.glint).map((s, i) => { const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: 0xffe9b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); g.position.set(X(s.x), 0.22, Z(s.z)); g.userData.p = i * 1.7; group.add(g); put(S, BOX, X(s.x), 0.03, Z(s.z), 0.2, 0.08, 0.14, 0xb8a888, i * 0.8); return g; });
    const sea = A.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); sea.userData.inked = true;
    group.add(sea, S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));
    const city = finishCity(group, lamps, pools);
    city.anim = (t) => { for (const g of glints) { const k = Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + g.userData.p), 3); g.material.opacity = 0.25 + 0.75 * k; g.scale.setScalar(0.5 + 0.5 * k); } };
    city.ground = { has: (k) => index.has(k), place };
    return city;
  }
  return {
    aethelRuins: { build: buildRuins, clear: 0x5b686f, fog: 0x5b686f, hemi: [0xd6e0e6, 0x5c524a, 2.0], amb: [0x747a82, 1.0], sun: [0xf0e8d8, 1.9], sunPos: [-7, 12, 6],
      particles: { color: 0x9a9894, fall: 0.35, opacity: 0.6, size: 0.05 },   // ash, still
      radar: { '#': '#2a2020', q: '#4a2e28', '~': '#10181c', P: '#6a5a44', '=': '#77736a', S: '#5c5850', F: '#2a3036', A: '#3a322c', j: '#3a2420', B: '#8a7434', '.': '#4a4846' } }
  };
}
