// The old tram stop in Therma City's northeast ("Level 5", levelFive.js): the walkable place (levelFiveLooks, for
// explore.js) and the same yard as a battlefield (storyArenas.js uses TRAMYARD_LOOK, tramTile, tramObstacle,
// tramSurroundings). Night, just after rain: warm party bulbs in the yard, cold neon over the roofs. Once zone.hush is
// set (the first footstep) the bulbs go dark and only the lamps stay on.
import * as THREE_ from '../vendor/three.module.min.js';

const C = {
  pave: [0x4a4e5a, 0x525664, 0x444854, 0x585c6a], brick: [0x54404a, 0x4a3a46, 0x5e4850], roof: 0x23262f, trim: 0x7a7480, iron: 0x22252c, wood: [0x6e5038, 0x7a5a40, 0x644830],
  tram: 0x2f6a66, cream: 0xcfc4a4, rust: 0x6e4a34, glass: 0x18222c, rail: 0x7a808a, warm: 0xffbe6a, cyan: 0x4fe0f0, pink: 0xff5fb0, bulbs: [0xffc46a, 0xff8a5a, 0xffe08a, 0x8adfd0]
};

export function levelFiveLooks({ THREE, Merge, put, BOX, CYL, CONE, ROCK, PRISM, hash, finishCity, cellAt }) {
  function build(zone, grid) {
    const S = new Merge(), G = new Merge(), group = new THREE.Group(), lamps = [], pools = [], W = zone.w, H = zone.h, hush = !!zone.hushed;
    const X = (x) => x - W / 2, Z = (z) => z - H / 2, at = (x, z) => cellAt(grid, x, z);
    const lane = zone.id === 'tramlane';
    const house = (x0, z0, w, d, h, k, face) => {
      const cx = X(x0 + w / 2), cz = Z(z0 + d / 2), n = Math.max(1, Math.floor((face === 'z' ? w : d) / 1.1));
      put(S, BOX, cx, h / 2, cz, w - 0.05, h, d, C.brick[k % 3]); put(S, BOX, cx, h + 0.1, cz, w + 0.1, 0.24, d + 0.12, C.roof);
      if (k % 2) { put(S, CYL, cx - w * 0.2, h + 0.7, cz, 0.42, 1, 0.42, C.rust); put(S, CONE, cx - w * 0.2, h + 1.35, cz, 0.5, 0.35, 0.5, C.roof); } else put(S, BOX, cx + w * 0.2, h + 0.5, cz, 0.8, 0.6, 0.6, 0x3a3e48);
      for (let f = 0; f < Math.floor(h / 1.4); f++) for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n - 0.5, y = 1 + f * 1.35, r = hash(x0 + i, z0 + f, k), col = r > 0.78 ? C.cyan : r > 0.5 ? 0xffb860 : null;
        if (face === 'z') put(col ? G : S, BOX, cx + u * w, y, Z(z0 + d) + 0.02, 0.44, 0.66, 0.06, col || C.glass); else put(col ? G : S, BOX, X(x0 + w) + 0.02, y, cz + u * d, 0.06, 0.66, 0.44, col || C.glass);
      }
    };
    if (lane) { for (let i = 0; i < 7; i++) house(0, 1 + i * 4.3, 3, 4.2, [5, 6.2, 4.4, 5.6, 6.6, 4.8, 5.2][i], i, 'x'); house(3, 0, 8, 2, 4.6, 1, 'z'); }
    else {
    house(1, 0, 4, 2, 5.2, 0, 'z'); house(5, 0, 3, 2, 4.2, 1, 'z'); house(10, 0, 4, 2, 4.8, 2, 'z'); house(14, 0, 4, 2, 6, 3, 'z');
    house(0, 2, 2, 4, 4.4, 1, 'x'); house(0, 6, 2, 4, 5.4, 2, 'x'); house(0, 10, 2, 5, 4, 3, 'x');
    }
    // two neon tubes on the walls
    if (lane) { const x = X(3) + 0.08, z = Z(12); put(G, BOX, x, 3, z, 0.06, 1.5, 0.12, C.cyan); lamps.push({ x, y: 3, z, color: C.cyan, s: 1 }); pools.push({ x: X(4.2), z, r: 2, color: C.cyan }); }
    else for (const [x, y, z, w, h, d, c] of [[X(12), 3.4, Z(2) + 0.08, 1.6, 0.1, 0.06, C.pink], [X(12), 3.0, Z(2) + 0.08, 1.2, 0.08, 0.06, C.cyan], [X(2) + 0.08, 3.4, Z(8), 0.06, 1.5, 0.12, C.cyan], [X(2) + 0.08, 3.4, Z(8.5), 0.06, 1.1, 0.1, C.pink]]) { put(G, BOX, x, y, z, w, h, d, c); lamps.push({ x, y, z, color: c, s: 1 }); }
    if (!lane) pools.push({ x: X(12), z: Z(3), r: 2.2, color: C.pink }, { x: X(3), z: Z(8.4), r: 2, color: C.cyan });
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5);
      if (c === '#') continue;
      put(S, BOX, px, -0.27, pz, 0.985, 0.54, 0.985, C.pave[Math.floor(h * 4)]);
      if (h < 0.16 && c === '.') put(S, BOX, px, 0.006, pz, 0.8, 0.008, 0.5, 0x7488a0);   // puddle
      if (!lane && (z === 4 || z === 5)) { put(S, BOX, px, 0.03, pz + (z === 4 ? 0.12 : -0.12), 1, 0.06, 0.08, C.rail); if (x % 2) put(S, BOX, px, 0.004, Z(5), 0.22, 0.012, 1.5, C.wood[2]); }
      if (c === 'W') { put(S, BOX, px, 0.22, pz, 1, 0.5, 1, 0x3a3e4a); put(S, BOX, px, 0.5, pz, 1.04, 0.08, 1.04, 0x565b68); }
      if (c === 'L') { put(S, CYL, px, 1.2, pz, 0.05, 2.4, 0.05, C.iron); put(S, CYL, px, 0.1, pz, 0.13, 0.2, 0.13, C.iron); put(G, BOX, px, 2.45, pz, 0.2, 0.28, 0.2, 0xe8f0ff); put(S, CONE, px, 2.7, pz, 0.2, 0.18, 0.2, C.iron); lamps.push({ x: px, y: 2.45, z: pz, color: 0xbcd4ff, s: 1 }); pools.push({ x: px, z: pz, r: 2.1, color: 0x9ab8f0 }); }
      if (c === 'x') { const s = 0.66 + h * 0.18; put(S, BOX, px, s / 2, pz, s, s, s, C.wood[(x + z) % 3], h); put(S, BOX, px, s / 2, pz, s + 0.03, 0.07, s + 0.03, 0x3e2c1e, h); }
      if (c === 'b') { put(S, CYL, px, 0.36, pz, 0.3, 0.72, 0.3, C.rust); for (const y of [0.2, 0.52]) put(S, CYL, px, y, pz, 0.32, 0.05, 0.32, 0x3a2a22); put(G, CONE, px, 0.86, pz, 0.2, 0.42, 0.2, 0xffa040); put(G, CONE, px + 0.06, 0.8, pz + 0.04, 0.1, 0.3, 0.1, 0xffe08a); lamps.push({ x: px, y: 0.9, z: pz, color: 0xff9040, s: 1.4 }); pools.push({ x: px, z: pz, r: 2.6, color: 0xff9a48 }); }
    }
    // party bulbs strung across the yard; dark once he is here
    const bulbs = [], line = (x0, z0, x1, z1, y, n) => { for (let i = 0; i <= n; i++) { const t = i / n, px = X(x0 + (x1 - x0) * t), pz = Z(z0 + (z1 - z0) * t), py = y - Math.sin(t * Math.PI) * 0.7; put(S, BOX, px, py + 0.08, pz, 0.05, 0.1, 0.05, C.iron); put(hush ? S : G, ROCK, px, py, pz, 0.09, 0.11, 0.09, hush ? 0x3a3a42 : C.bulbs[i % 4]); if (!hush && i % 4 === 0) bulbs.push({ x: px, y: py, z: pz, color: C.bulbs[i % 4], s: 1 }); } };
    const done = () => { put(S, BOX, 0, -0.75, 0, 90, 0.3, 90, 0x12141c); return finishCity(group.add(S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }))), lamps, pools); };
    if (lane) {   // the walk as Kael: dark, and the yard's bulbs at the end of it
      line(3.4, 23.5, 9.8, 24.5, 2.7, 9); line(9.8, 24.5, 3.4, 27.5, 2.6, 10); line(3.4, 27.5, 9.8, 29.5, 2.6, 10); lamps.push(...bulbs);
      pools.push({ x: X(6.5), z: Z(26.5), r: 4.6, color: 0xffa858 }, { x: X(5), z: Z(23), r: 2.4, color: 0xffa858 });
      put(S, CYL, X(6.4), 0.07, Z(11.5), 0.035, 0.95, 0.035, 0x9a7448, 0.7, Math.PI / 2);   // the stick somebody's kid forgot
      for (let i = 0; i < 6; i++) { const h = 0.7 + hash(i, 3) * 0.5, z = 3.6 + i * 3.3; put(S, BOX, X(9.6), h / 2, Z(z), 2.3, h, 2.7, C.brick[i % 3]); put(S, BOX, X(9.6), h + 0.06, Z(z), 2.5, 0.14, 2.9, C.roof); }   // sheds behind the wall, low so they never hide him
      return done();
    }
    put(S, CYL, X(3.5), 0.86, Z(10.5), 0.2, 0.24, 0.2, 0xb0a48c); put(S, BOX, X(3.6), 1.0, Z(10.55), 0.5, 0.05, 0.07, 0x5a6470, 0.6);   // the pot and the wrench
    // the table: cups, a lantern, and the thing in the coat
    const tx = X(13), tz = Z(8.5);
    put(S, BOX, tx, 0.62, tz, 1.9, 0.08, 0.86, C.wood[1]); for (const s of [-0.82, 0.82]) put(S, BOX, tx + s, 0.3, tz, 0.08, 0.6, 0.7, C.wood[2]);
    put(S, ROCK, tx + 0.3, 0.8, tz, 0.42, 0.2, 0.3, 0x4a5a48, 0.3); put(S, BOX, tx + 0.3, 0.8, tz, 0.07, 0.3, 0.64, 0x8a6a44, 0.3);
    for (const [u, v] of [[-0.75, 0.2], [-0.5, -0.24], [-0.3, 0.25]]) put(S, CYL, tx + u, 0.72, tz + v, 0.05, 0.12, 0.05, C.cream);
    put(G, BOX, tx - 0.62, 0.8, tz - 0.05, 0.12, 0.2, 0.12, 0xffe0a0); lamps.push({ x: tx - 0.62, y: 0.85, z: tz, color: C.warm, s: 1 }); pools.push({ x: tx, z: tz + 0.5, r: 2.2, color: C.warm });
    // the dead tram
    const cx = X(4.5), cz = Z(5);
    put(S, BOX, cx, 0.3, cz, 4.5, 0.3, 1.1, C.iron); put(S, BOX, cx, 0.85, cz, 4.8, 0.85, 1.5, C.tram); put(S, BOX, cx, 1.32, cz, 4.84, 0.1, 1.54, C.cream); put(S, BOX, cx, 1.75, cz, 4.7, 0.8, 1.4, C.glass); put(S, BOX, cx, 2.25, cz, 5, 0.22, 1.6, C.cream); put(S, BOX, cx, 2.42, cz, 3.4, 0.16, 0.9, C.tram);
    for (let i = 0; i < 6; i++) put(S, BOX, cx - 2.3 + i * 0.92, 1.75, cz + 0.72, 0.1, 0.84, 0.05, C.cream); put(S, BOX, cx + 1.55, 1.2, cz + 0.76, 0.8, 1.7, 0.05, 0x3c7a74); put(G, BOX, cx + 2.42, 0.95, cz + 0.4, 0.04, 0.16, 0.16, hush ? 0x4a4030 : 0xffd890);
    for (const u of [-1.5, 1.5]) for (const v of [-0.5, 0.5]) put(S, CYL, cx + u, 0.16, cz + v, 0.2, 0.1, 0.2, 0x3a3e46, 0, Math.PI / 2);
    line(4.5, 6, 15.5, 6.5, 2.9, 14); line(3.5, 7.5, 14.5, 13.5, 2.8, 16); line(15.5, 6.5, 4.5, 12.5, 2.8, 14); lamps.push(...bulbs);
    if (!hush) pools.push({ x: X(9.5), z: Z(9.5), r: 5, color: 0xffa858 }, { x: X(12.5), z: Z(9), r: 3.4, color: 0xffb060 });
    // the lane he comes out of: two dim lamps and nothing behind them
    put(S, BOX, X(9), -0.28, Z(-3), 2, 0.5, 6, 0x2a2d36); put(S, BOX, X(6.5), 2, Z(-3), 3, 4, 6, 0x2a2630); put(S, BOX, X(11.5), 2, Z(-3), 3, 4, 6, 0x2a2630);
    return done();
  }
  const look = { build, clear: 0x10131d, fog: 0x131722, hemi: [0xc0c4dc, 0x5a4038, 1.75], amb: [0x7a6c74, 1.0], sun: [0xffe0c0, 1.35], sunPos: [-6, 14, 8], isoFog: [58, 90],
      particles: { color: 0x9ab0d0, fall: 6, opacity: 0.3, size: 0.035 },
      radar: { '#': '#2a2630', W: '#3a3e4a', T: '#2f6a66', r: '#5a606c', L: '#bcd4ff', b: '#ff9040', k: '#8a6a48', x: '#6e5038', '.': '#343843' } };
  return { tramyard: look, tramlane: { ...look, clear: 0x0a0c14, fog: 0x0c0e18, hemi: [0x98a4cc, 0x2e2830, 1.3], amb: [0x565468, 0.9], sun: [0xb8c8f0, 0.95] } };
}

/* ------------------------------ the yard as a battlefield ------------------------------ */
export const TRAMYARD_LOOK = {
  bg: 'radial-gradient(80% 40% at 20% 6%,#3b1f4acc,#0000 72%),radial-gradient(70% 36% at 82% 10%,#123a4ccc,#0000 72%),linear-gradient(180deg,#0b0d16 0%,#1a1f30 48%,#0d1018 100%)', keepBg: true,
  hemi: [0x9aa8d8, 0x241c22, 1.35], key: [0xd4deff, 2.2], fill: [0xffa050, 30], fillY: 2.4, rim: [0x4fd8ee, 1.2], fog: [0x161a28, 20, 56], fogExp: [0x161a28, 0.009],
  tiles: { Plains: 0x646a7c, Water: 0x2a3a50, Forest: 0x4a5648, Lava: 0x7a3a2a, Ice: 0x9cc8e6 }, frame: true, frameColor: 0x2a2d38, baseColor: 0x14161e, edge: 0x08090e, stone: 0x6a6e7c, floor: 0x181b26
};
// Big wet paving slabs, some with a puddle that holds the neon.
export const tramTile = (T) => (g, rnd, base) => {
  const { S, shade, blotches, grain } = T;
  g.fillStyle = shade(base, -0.06); g.fillRect(0, 0, S, S); const cut = 90 + rnd() * 76;
  g.fillStyle = shade(base, 0.08); g.fillRect(6, 6, S - 12, cut - 9); g.fillStyle = shade(base, -0.02); g.fillRect(6, cut + 3, S - 12, S - cut - 9);
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, cut - 3, S, 6); g.fillRect(S * (0.3 + rnd() * 0.4), rnd() < 0.5 ? 0 : cut, 5, rnd() < 0.5 ? cut : S - cut);
  blotches(g, rnd, 6, 'rgba(10,12,20,A)', 0.35); grain(g, rnd, 1000, 0.1);
  if (rnd() < 0.35) { const x = 70 + rnd() * 110, y = 70 + rnd() * 110; for (const [r, c] of [[58, 'rgba(20,28,46,.55)'], [48, rnd() < 0.5 ? 'rgba(90,220,240,.28)' : 'rgba(255,120,190,.24)'], [30, 'rgba(210,225,255,.16)']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * 0.55, 0.3, 0, 7); g.fill(); } }
};
export function tramObstacle(kit, kind, x, z) {
  const THREE = THREE_, { M, MT, shared, glowSprite } = kit, g = new THREE.Group(), alt = (x * 7 + z * 3) % 2 === 0;
  const mesh = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); g.add(m); return m; }, box = (w, h, d) => shared('g.ty.' + [w, h, d], () => new THREE.BoxGeometry(w, h, d)), cyl = (a, b, h) => shared('g.ty.c' + [a, b, h], () => new THREE.CylinderGeometry(a, b, h, 10));
  const iron = shared('ty.iron', () => MT('iron', 0x2a2d34, 0.5, 0.6)), wood = shared('ty.wood', () => MT('wood', 0x7e5c40, 0.85)), rust = shared('ty.rust', () => MT('metal', 0x7a5038, 0.8, 0.25));
  let anim = null;
  if (kind === 'Pillar' && alt) {   // a street lamp
    mesh(box(0.6, 0.4, 0.6), iron, 0, 0.2, 0); mesh(cyl(0.06, 0.09, 2.3), iron, 0, 1.4, 0); mesh(box(0.3, 0.34, 0.3), shared('ty.lamp', () => M(0xe8f0ff, 0.3, 0.1, 0xbcd4ff, 1.5)), 0, 2.6, 0); mesh(box(0.42, 0.08, 0.42), iron, 0, 2.82, 0);
    const h = glowSprite(0xbcd4ff, 1.7, 1.7, 0.6); h.position.y = 2.6; g.add(h);
  } else if (kind === 'Pillar') {   // the ticket kiosk
    mesh(box(0.92, 1.7, 0.92), shared('ty.kiosk', () => MT('metal', 0x2f6a66, 0.6, 0.2)), 0, 0.85, 0); mesh(box(1.08, 0.14, 1.08), shared('ty.cream', () => M(0xcfc4a4, 0.8)), 0, 1.76, 0); mesh(box(0.6, 0.5, 0.96), shared('ty.glow', () => M(0xffd890, 0.4, 0, 0xffb050, 1)), 0, 1.15, 0); mesh(box(0.7, 0.24, 0.1), shared('ty.neon', () => M(0xff5fb0, 0.4, 0, 0xff5fb0, 1.6)), 0, 2.0, 0.4);
  } else if (alt) {   // an oil drum with a fire in it
    mesh(cyl(0.32, 0.3, 0.72), rust, 0, 0.36, 0); for (const y of [0.18, 0.54]) mesh(cyl(0.34, 0.34, 0.05), iron, 0, y, 0);
    const f = glowSprite(0xff9a40, 1.0, 1.3, 0.95), h = glowSprite(0xff8a30, 2.2, 2.2, 0.4); f.position.y = 0.95; h.position.y = 0.9; g.add(f, h); const ph = x * 3 + z; anim = (t) => { f.scale.set(0.9 + 0.12 * Math.sin(t * 9 + ph), 1.2 + 0.2 * Math.sin(t * 7 + ph), 1); };
  } else { const b = mesh(box(0.78, 0.6, 0.78), wood, 0, 0.3, 0); b.rotation.y = 0.2; for (const y of [0.1, 0.5]) mesh(box(0.82, 0.07, 0.82), iron, 0, y, 0).rotation.y = 0.2; }
  return { obj: g, anim };
}
export function tramSurroundings(kit, size, ts, look, rnd) {
  const THREE = THREE_, { M, MT, glowSprite, boxes, windows, particles, occInst } = kit, group = new THREE.Group(), anim = [], half = size * ts / 2;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M(look.floor, 0.5, 0.2)); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.55; floor.receiveShadow = true; group.add(floor);
  const blds = [], roofs = [], warm = [], cold = [];
  const ring = (R, n, h0, h1) => { for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + rnd() * 0.08, h = h0 + rnd() * (h1 - h0), w = 2.8 + rnd() * 1.6, x = Math.cos(a) * R, z = Math.sin(a) * R, r = -a + Math.PI / 2; blds.push({ x, y: h / 2 - 0.5, z, w, h, d: 2.4, r }); roofs.push({ x, y: h - 0.4, z, w: w * 1.05, h: 0.24, d: 2.6, r });
    for (let k = 0; k < 5; k++) if (rnd() < 0.6) { const o = (rnd() - 0.5) * w * 0.7; (rnd() < 0.35 ? cold : warm).push({ x: x - Math.cos(a) * 1.23 + Math.sin(a) * o, y: 0.8 + rnd() * (h - 1.8), z: z - Math.sin(a) * 1.23 - Math.cos(a) * o, s: 0.34 }); }
  } };
  ring(half + 7, 18, 3.5, 7); ring(half + 13, 22, 7, 14);
  group.add(occInst(boxes(blds, MT('brick', 0x4e3e4a, 0.92))), boxes(roofs, M(0x1c1f28, 0.85)), windows(warm, 0xffb860), windows(cold, 0x5fe0f0));
  // the dead tram behind the board, on its rails
  const z = -(half + 2.4), col = (c) => M(c, 0.7, 0.15), side = [], glass = [];
  for (let i = 0; i < 7; i++) glass.push({ x: -3 + i, y: 1.6, z: z + 0.98, w: 0.78, h: 0.8, d: 0.04 }); for (const s of [-0.6, 0.6]) side.push({ x: 0, y: -0.46, z: z + s, w: 34, h: 0.08, d: 0.1 });
  group.add(occInst(boxes([{ x: 0, y: 0.6, z, w: 7.4, h: 1.2, d: 1.9 }, { x: 0, y: 2.35, z, w: 4.6, h: 0.22, d: 1.1 }], col(0x2f6a66))), occInst(boxes([{ x: 0, y: 1.6, z, w: 7.2, h: 0.95, d: 1.8 }, { x: 0, y: 2.16, z, w: 7.7, h: 0.24, d: 2.1 }, { x: 0, y: 1.16, z, w: 7.44, h: 0.1, d: 1.94 }], col(0xb8ae90))), boxes(glass, M(0x16202a, 0.3, 0.3)), boxes(side, M(0x7a808a, 0.4, 0.6)));
  // the party bulbs are still up, all of them dark; two neon signs and the drizzle are what is left
  const dead = []; for (let i = 0; i < 26; i++) { const t = i / 25; dead.push({ x: -half - 1 + t * (size * ts + 2), y: 3.7 - Math.sin(t * 9.42) ** 2 * 0.6, z: -(half + 0.9), w: 0.12, h: 0.16, d: 0.12 }); } group.add(boxes(dead, M(0x4a4a54, 0.6)));
  for (const [x, y, c, w] of [[-half - 3.6, 3.6, 0xff5fb0, 1.7], [half + 3.4, 4.2, 0x4fe0f0, 2.1]]) { const s = glowSprite(c, w * 2.6, 3, 0.5); s.position.set(x, y, -(half + 4)); group.add(s); const b = boxes([{ x, y, z: -(half + 4), w, h: 0.14, d: 0.08 }, { x: x + 0.2, y: y - 0.45, z: -(half + 4), w: w * 0.7, h: 0.1, d: 0.08 }], new THREE.MeshBasicMaterial({ color: c })); group.add(b); anim.push((t) => { s.material.opacity = 0.42 + (Math.sin(t * 13 + x) > 0.93 ? -0.25 : 0.06 * Math.sin(t * 2)); }); }
  const rain = particles(150, 0xa8bce0, 0.07, half + 6, 8, (a, i, t, s, h) => { let y = a[i * 3 + 1] - 0.13; if (y < -0.3) y = h; a[i * 3 + 1] = y; }, 0.5, false); group.add(rain.pts); anim.push(rain.anim);
  return { group, anim };
}
