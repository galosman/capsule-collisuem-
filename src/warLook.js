// Crimsonburg (v2.208, valenFight.js): the war field in front of the dead castle, as a walkable place (warLooks, for explore.js) and as a
// battlefield (storyArenas.js). Justin: thousands of swords and arrows stuck in the ground, no tech, no lights. Everything is merged
// or instanced, so the thousands cost two or three draw calls.
import * as THREE_ from '../vendor/three.module.min.js';

const C = { mud: [0x4a3a36, 0x54423c, 0x40322f, 0x5a463e], road: [0x5c5048, 0x665850, 0x524740], wall: [0x4c484e, 0x565058, 0x444048], roof: 0x2a262c, steel: [0x9aa0a8, 0x7c8288, 0xb0b4b8], rust: 0x6e3a2a, wood: 0x4a3424, gold: 0x9a7a34, flag: 0x7a1624, dark: 0x1a1416 };

export function warLooks({ THREE, Merge, put, BOX, CYL, CONE, ROCK, hash, finishCity, cellAt }) {
  function build(zone, grid) {
    const S = new Merge(), G = new Merge(), group = new THREE.Group(), lamps = [], pools = [], W = zone.w, H = zone.h, X = (x) => x - W / 2, Z = (z) => z - H / 2;
    const sword = (x, z, k, s = 1) => { const a = k * 6.28, t = (hash(k * 99, x) - 0.5) * 0.5, c = k > 0.72 ? C.rust : C.steel[Math.floor(k * 9) % 3]; put(S, BOX, x, 0.42 * s, z, 0.09 * s, 0.95 * s, 0.03, c, a, t); const o = -Math.sin(t) * 0.5 * s; put(S, BOX, x + Math.cos(a) * o, 0.88 * s, z - Math.sin(a) * o, 0.34 * s, 0.05, 0.06, k > 0.5 ? C.gold : C.dark, a, t); put(S, BOX, x + Math.cos(a) * o * 1.25, 1.02 * s, z - Math.sin(a) * o * 1.25, 0.05, 0.24 * s, 0.05, C.wood, a, t); };
    const arrow = (x, z, k) => { put(S, BOX, x, 0.26, z, 0.025, 0.62, 0.025, C.wood, k * 6, 0.35 + k * 0.3); };
    const torn = (x, z, k) => { put(S, CYL, x, 1.3, z, 0.04, 2.6, 0.04, C.wood, 0, (k - 0.5) * 0.4); put(S, BOX, x + 0.42, 2.1, z, 0.8, 0.8 - k * 0.3, 0.03, C.flag, 0, 0.1 + k * 0.2); };
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = cellAt(grid, x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5); if (c === '#') continue;
      put(S, BOX, px, c === 'r' ? -0.28 : -0.3 + h * 0.03, pz, 0.99, 0.54, 0.99, (c === 'r' ? C.road : C.mud)[Math.floor(h * (c === 'r' ? 3 : 4))]);
      if (h > 0.84 && (c === '.' || c === 'r')) put(S, ROCK, px + 0.2, 0.02, pz - 0.2, 0.2, 0.1, 0.16, C.wall[x % 3], h * 6);
      if (c === '.' && h < 0.3) arrow(px + h, pz - 0.3, hash(z, x));
      if (c === 'x') { for (let i = 0; i < 5; i++) sword(px + Math.cos(i * 1.4 + h) * 0.3, pz + Math.sin(i * 1.4 + h) * 0.3, hash(i, x, z), 1.1); put(S, ROCK, px, 0.05, pz, 0.7, 0.24, 0.6, C.mud[2], h * 5); }
      if (c === 'L') { put(S, CYL, px, 0.9, pz, 0.05, 1.8, 0.05, C.wood); put(S, CONE, px, 1.85, pz, 0.2, 0.3, 0.2, C.dark, 0, Math.PI); }
      if (c === 'W') { put(S, BOX, px, 0.18, pz, 1, 0.5, 1, C.mud[2]); if (h > 0.35) sword(px, pz, h, 1.1); }
    }
    // the castle along the north side: a curtain wall, towers, one gate that is still shut
    for (let i = 0; i < 13; i++) { const x = X(i * 2 + 1), k = hash(i, 7), y = 3.4 + (i % 4 === 0 ? 2.4 : 0) - (k > 0.75 ? 1.1 : 0); put(S, BOX, x, y / 2, Z(1), 2, y, 2, C.wall[i % 3]); for (const o of [-0.7, 0, 0.7]) put(S, BOX, x + o, y + 0.2, Z(1.8), 0.42, 0.44, 0.4, C.wall[(i + 1) % 3]); if (i % 4 === 0) { put(S, CONE, x, y + 1.5, Z(1), 1.5, 2.4, 1.5, C.roof); put(S, BOX, x, y * 0.66, Z(2) + 0.02, 0.26, 0.9, 0.06, C.dark); } if (i % 4 === 2) put(S, BOX, x, 2.2, Z(2) + 0.05, 0.9, 1.9, 0.05, C.flag); }
    for (let z = 2; z < H; z++) if (cellAt(grid, 0, z) === '#') { const k = hash(3, z), y = 2.6 + k * 1.6; put(S, BOX, X(1), y / 2, Z(z + 0.5), 2, y, 1, C.wall[z % 3]); }
    for (const z of [5.7, 9.3]) { put(S, BOX, X(1), 2.6, Z(z), 2.3, 5.2, 0.9, C.wall[1]); put(S, CONE, X(1), 6, Z(z), 1.1, 1.8, 0.9, C.roof); } put(S, BOX, X(1), 4.6, Z(7.5), 1.6, 0.8, 3, C.wall[2]);
    // the field goes on in every direction
    for (let i = 0; i < 420; i++) { const a = hash(i, 1) * 6.28, r = 0.55 + hash(i, 2) * 0.75, x = Math.cos(a) * W * r, z = Math.sin(a) * H * r * 1.4; if (Math.abs(x) < W / 2 + 0.4 && Math.abs(z) < H / 2 + 0.4 || z < -H / 2) continue; if (i % 3) sword(x, z, hash(i, 5), 0.9 + hash(i, 6) * 0.5); else arrow(x, z, hash(i, 8)); }
    for (let i = 0; i < 9; i++) torn(X(3 + i * 2.9), Z(13.6 + hash(i, 3)), hash(i, 4));
    put(S, BOX, 0, -0.62, 0, 90, 0.3, 90, 0x3a2c2a);
    for (const [x, z] of [[21, 7], [12, 5], [5, 9]]) pools.push({ x: X(x), z: Z(z), r: 3, color: 0xa02030 });
    return finishCity(group.add(S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }))), lamps, pools);
  }
  return { warfield: { build, clear: 0x1a0c12, fog: 0x2c141a, hemi: [0xe0b0a8, 0x4a3034, 1.9], amb: [0x8a5a60, 1.0], sun: [0xffb0a0, 1.6], sunPos: [-6, 13, 7], isoFog: [50, 84],
    particles: { color: 0xc89a90, fall: 0.5, opacity: 0.4, size: 0.05 },
    radar: { '#': '#565058', W: '#40322f', r: '#665850', x: '#9aa0a8', L: '#4a3424', '.': '#4a3a36' } } };
}

/* ------------------------------ the battlefield ------------------------------ */
export const WAR_LOOK = {
  bg: 'radial-gradient(circle at 72% 13%,#ff5a4a 0,#d02a2e 5.4%,#0000 6%),radial-gradient(50% 30% at 72% 13%,#c0242a88,#0000 74%),linear-gradient(180deg,#160810 0%,#3a141c 46%,#1a0c10 100%)', keepBg: true,
  hemi: [0xdccfd0, 0x3a3030, 1.5], key: [0xffe6dc, 2.1], fill: [0xc83040, 12], fillY: 2, rim: [0xff5a50, 1.3], fog: [0x2c141a, 22, 58], fogExp: [0x2c141a, 0.01],
  tiles: { Plains: 0x4c4540, Water: 0x5a2a30, Forest: 0x4a4a38, Lava: 0xa8401c, Ice: 0x9cc8e6 }, lavaEmissive: 0xff5a10, frame: true, frameColor: 0x3a2e2c, baseColor: 0x1c1414, edge: 0x0c0606, stone: 0x5a5458, floor: 0x3a2a28
};
export const warTile = (T) => (g, rnd, base) => {
  const { S, shade, blotches, grain, crack } = T; g.fillStyle = shade(base, -0.05); g.fillRect(0, 0, S, S);
  blotches(g, rnd, 9, 'rgba(40,22,18,A)', 0.4); blotches(g, rnd, 4, 'rgba(150,120,100,A)', 0.18); grain(g, rnd, 1200, 0.1); crack(g, rnd, 60 + rnd() * 130, 60 + rnd() * 130, 5);
  if (rnd() < 0.4) { const x = 40 + rnd() * 170, y = 40 + rnd() * 170, a = rnd() * 6; g.strokeStyle = 'rgba(28,16,14,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 60, y + Math.sin(a) * 60); g.stroke(); }
};
export function warObstacle(kit, kind, x, z) {
  const THREE = THREE_, { M, MT, shared } = kit, g = new THREE.Group(), mesh = (geo, mat, px, py, pz, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.set(0, ry, rz); g.add(m); return m; };
  const box = (w, h, d) => shared('g.war.' + [w, h, d], () => new THREE.BoxGeometry(w, h, d)), stone = shared('war.stone', () => MT('slate', 0x7a7078, 0.95)), steel = shared('war.steel', () => M(0xa4a9b2, 0.55, 0.15)), gold = shared('war.gold', () => M(0x6a5630, 0.7, 0.1)), wood = shared('war.wood', () => MT('wood', 0x4a3424, 0.9)), cloth = shared('war.cloth', () => M(0x7a1624, 0.9));
  const h = (i) => { const q = Math.sin(x * 12.9 + z * 78.2 + i * 37.7) * 43758.5; return q - Math.floor(q); };
  if (kind === 'Pillar') {   // a broken piece of the castle with a torn banner
    mesh(box(0.86, 1.7, 0.7), stone, 0, 0.85, 0, h(1) * 0.3); mesh(box(0.5, 0.5, 0.6), stone, -0.14, 1.9, 0, h(2)); mesh(box(1, 0.24, 0.9), stone, 0, 0.12, 0); mesh(box(0.05, 1.2, 0.05), wood, 0.26, 2.2, 0.1, 0, 0.12); mesh(box(0.5, 0.6, 0.03), cloth, 0.46, 2.42, 0.1, 0, 0.16);
  } else {   // swords in a heap of earth
    const mound = mesh(shared('g.war.mound', () => new THREE.DodecahedronGeometry(0.42, 0)), shared('war.mud', () => MT('sandstone', 0x453a34, 0.98)), 0, 0.06, 0, h(3) * 6); mound.scale.y = 0.45;
    for (let i = 0; i < 5; i++) { const a = i * 1.26 + h(4), px = Math.cos(a) * 0.26, pz = Math.sin(a) * 0.26, t = (h(i + 5) - 0.5) * 0.5, q = new THREE.Group(); for (const [ge, ma, y] of [[box(0.09, 0.8, 0.03), steel, 0.4], [box(0.32, 0.05, 0.06), gold, 0.8], [box(0.05, 0.22, 0.05), wood, 0.93]]) { const m = new THREE.Mesh(ge, ma); m.position.y = y; q.add(m); } q.position.set(px, 0.06, pz); q.rotation.set(0, a, t); g.add(q); }
  }
  return { obj: g, anim: null };
}
export function warSurroundings(kit, size, ts, look, rnd) {
  const THREE = THREE_, { M, MT, boxes, particles, occInst } = kit, group = new THREE.Group(), anim = [], half = size * ts / 2;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M(look.floor, 0.98)); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.5; floor.receiveShadow = true; group.add(floor);
  // thousands of swords: three instanced meshes (blade, guard, grip) that share their places, and one for the arrows
  const n = 1500, one = new THREE.BoxGeometry(1, 1, 1), blade = new THREE.InstancedMesh(one, M(0xffffff, 0.6, 0.15), n), guard = new THREE.InstancedMesh(one, M(0x54452c, 0.7, 0.1), n), grip = new THREE.InstancedMesh(one, M(0x3a281c, 0.9), n), shaft = new THREE.InstancedMesh(one, M(0x5a4430, 0.9), 700);
  const o = new THREE.Object3D(), up = new THREE.Vector3(), col = new THREE.Color(), spot = () => { let x, z; do { const a = rnd() * 6.283, r = half + 0.7 + (rnd() ** 1.7) * 24; x = Math.cos(a) * r * 1.12; z = Math.sin(a) * r * 1.12; } while (Math.max(Math.abs(x), Math.abs(z)) < half + 0.5); return [x, z]; };
  const put = (m, i, x, z, y, sx, sy, sz) => { up.set(0, y, 0).applyEuler(o.rotation); o.position.set(x + up.x, -0.5 + up.y, z + up.z); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); };
  for (let i = 0; i < n; i++) { const [x, z] = spot(), s = 0.8 + rnd() * 0.7; o.rotation.set((rnd() - 0.5) * 0.7, rnd() * 6.28, (rnd() - 0.5) * 0.7); put(blade, i, x, z, 0.42 * s, 0.09 * s, 0.95 * s, 0.03); put(guard, i, x, z, 0.9 * s, 0.34 * s, 0.05, 0.06); put(grip, i, x, z, 1.03 * s, 0.05, 0.24 * s, 0.05); blade.setColorAt(i, col.setHex([0xaab0b8, 0x8a8e96, 0x7a4a3a, 0xc4c8cc][Math.floor(rnd() * 4)])); }
  for (let i = 0; i < 700; i++) { const [x, z] = spot(); o.rotation.set((rnd() - 0.5) * 1, rnd() * 6.28, (rnd() - 0.5) * 1); put(shaft, i, x, z, 0.35, 0.03, 0.8, 0.03); }
  for (const m of [blade, guard, grip, shaft]) { m.userData.noInk = true; m.frustumCulled = false; group.add(m); }
  // the castle behind the board
  const wall = [], tops = [], z0 = -(half + 12);
  for (let i = -8; i <= 8; i++) { const tall = i % 4 === 0, h = (tall ? 9 : 5) + rnd() * 1.6, d = Math.abs(i) * 0.32; wall.push({ x: i * 2.4, y: h / 2 - 0.5, z: z0 + d, w: tall ? 2.7 : 2.5, h, d: 2.4 }); if (tall) tops.push({ x: i * 2.4, z: z0 + d, y: h }); else for (const q of [-0.8, 0, 0.8]) wall.push({ x: i * 2.4 + q, y: h - 0.2, z: z0 + d + 0.8, w: 0.5, h: 0.6, d: 0.5 }); }
  wall.push({ x: 1.2, y: 7, z: z0 - 3, w: 5, h: 15, d: 4 }); tops.push({ x: 1.2, z: z0 - 3, y: 14.5, r: 3.4 }); group.add(occInst(boxes(wall, MT('slate', 0x4a444c, 0.95))));
  const cone = new THREE.ConeGeometry(1, 1, 6), roof = M(0x241e26, 0.9); for (const t of tops) { const m = new THREE.Mesh(cone, roof), r = t.r || 1.9; m.scale.set(r, r * 2, r); m.position.set(t.x, t.y + r - 0.6, t.z); group.add(m); }
  const poles = [], cloth = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + rnd() * 0.3, r = half * 1.3 + 2 + rnd() * 5, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > half * 0.6) continue; poles.push({ x, y: 1.1, z, w: 0.08, h: 3.4, d: 0.08 }); cloth.push({ x: x + 0.5, y: 2.2, z, w: 1, h: 0.9 + rnd() * 0.4, d: 0.04 }); }
  group.add(boxes(poles, M(0x3a281c, 0.9)), boxes(cloth, M(0x7a1624, 0.95)));
  const ash = particles(110, 0xe08a78, 0.08, half + 6, 7, (a, i, t, s, q) => { let y = a[i * 3 + 1] - 0.008; if (y < -0.3) y = q; a[i * 3 + 1] = y; a[i * 3] += Math.sin(t * 0.7 + s) * 0.008; }, 0.6); group.add(ash.pts); anim.push(ash.anim);
  return { group, anim };
}
