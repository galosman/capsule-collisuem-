// Seraphina's home at night (homeZone.js): the rooms you walk through (homeLooks, for explore.js) and the bathroom as a
// battlefield (storyArenas.js uses BATH_LOOK, bathTile, bathObstacle, bathSurroundings). One tired lamp, moonlight on the
// boards, and warm light falling out of the bathroom. That lamp bursts when Sera knocks him out (Justin 2026-12-24): BATH_LOOK
// is the room before, BATH_DARK after, so it fits the warm clip before the fight and the blue one after it (knockPlay.js).
import * as THREE_ from '../vendor/three.module.min.js';
import { art } from './artStyle.js';

const C = { board: [0x5c4638, 0x54402f, 0x634c3b, 0x4d3a2e], wall: 0x6f5f5a, wall2: 0x5d5050, trim: 0x3c2e2a, wood: 0x6e4c34, dark: 0x3f2c22, tile: [0x9fb4ba, 0x73888f], cloth: 0x5a4a62, glass: 0x4f7a52, paint: [0xe0523a, 0xf0a030, 0x3a9a7a, 0x3a7ac0, 0x8a5ab0], cold: 0xffe2a8, warm: 0xffb060 };

export function homeLooks({ THREE, Merge, put, BOX, CYL, CONE, hash, finishCity, cellAt }) {
  function build(zone, grid) {
    const S = new Merge(), G = new Merge(), group = new THREE.Group(), lamps = [], pools = [], W = zone.w, H = zone.h, X = (x) => x - W / 2, Z = (z) => z - H / 2, at = (x, z) => cellAt(grid, x, z);
    const bottle = (x, y, z, lie = false) => { if (lie) { put(S, CYL, x, y + 0.06, z, 0.06, 0.24, 0.06, C.glass, 0.4, Math.PI / 2); return; } put(S, CYL, x, y + 0.13, z, 0.06, 0.26, 0.06, C.glass); put(S, CYL, x, y + 0.3, z, 0.025, 0.1, 0.025, C.glass); };
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5);
      if (c === '#') { put(S, BOX, px, 1.3, pz, 1, 2.7, 1, C.wall); put(S, BOX, px, 0.12, pz, 1.05, 0.24, 1.05, C.trim); continue; }
      if (c === 'W') { put(S, BOX, px, 0.02, pz, 1, 0.42, 1, C.wall2); put(S, BOX, px, 0.25, pz, 1.02, 0.06, 1.02, C.trim); continue; }
      if (c === 'w') { const run = z === 4; put(S, BOX, px, 0.95, pz + (run ? 0.3 : 0), run ? 1 : 0.24, 2.0, run ? 0.24 : 1, C.wall); put(S, BOX, px, 1.98, pz + (run ? 0.3 : 0), run ? 1 : 0.3, 0.07, run ? 0.3 : 1, C.trim); if (x === 6 && run) put(S, BOX, px, 0.95, pz - 0.1, 0.3, 2.0, 1, C.wall); }
      if (c === 'B' || (z === 4 && x > 6)) { for (const [a, b] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) put(S, BOX, px + a, -0.27, pz + b, 0.48, 0.55, 0.48, C.tile[a * b > 0 ? 0 : 1]); if (c === 'B') continue; }
      else for (let i = 0; i < 3; i++) put(S, BOX, px, -0.27, pz + (i - 1) * 0.333, 0.99, 0.54, 0.32, C.board[(x * 3 + i + z * 2 + (h > 0.6 ? 1 : 0)) % 4]);
      if (c === 'd') {   // ajar: the leaf stands open a hand's width, light falls out
        const f = Z(4.8); for (const s of [-0.5, 0.5]) put(S, BOX, px + s, 0.95, f, 0.1, 2.0, 0.3, C.trim); put(S, BOX, px, 1.95, f, 1.1, 0.14, 0.3, C.trim); put(G, BOX, px, 0.92, f - 0.1, 0.9, 1.84, 0.03, C.cold);
        put(S, BOX, px - 0.1, 0.92, f + 0.1, 0.74, 1.82, 0.07, C.wood, -0.16); put(S, BOX, px - 0.1, 1.35, f + 0.15, 0.48, 0.62, 0.05, C.dark, -0.16); put(S, BOX, px - 0.1, 0.5, f + 0.15, 0.48, 0.62, 0.05, C.dark, -0.16); put(G, BOX, px + 0.2, 0.92, f + 0.22, 0.06, 0.06, 0.06, 0xe0b860);
        pools.push({ x: px + 0.35, z: Z(5.7), r: 1.5, color: 0xe8b468 }, { x: px + 0.35, z: Z(5.7), r: 0.8, color: 0xffe0a4 }); lamps.push({ x: px + 0.35, y: 1.1, z: f + 0.3, color: C.cold, s: 1.3 });
      }
      if (c === 'k') { put(S, BOX, px, 0.42, pz, 0.98, 0.84, 0.8, C.wood); put(S, BOX, px, 0.87, pz + 0.03, 1, 0.07, 0.88, 0x8d8a84); put(S, BOX, px, 0.42, pz + 0.41, 0.8, 0.6, 0.03, C.dark); put(S, BOX, px, 1.75, pz - 0.25, 0.94, 0.6, 0.4, C.wood); if (x === 2) { put(S, BOX, px, 0.92, pz, 0.6, 0.04, 0.5, 0x4a4c50); } else for (let i = 0; i < 3; i++) put(S, CYL, px - 0.2 + i * 0.18, 0.93 + i * 0.02, pz, 0.12, 0.06 + i * 0.02, 0.12, 0xd8d0c0); }
      if (c === 't') { put(S, BOX, px, 0.62, pz, 1.02, 0.08, 0.9, C.wood); for (const s of [-0.36, 0.36]) put(S, BOX, px + (x === 3 ? -0.4 : 0.4), 0.3, pz + s, 0.08, 0.6, 0.08, C.dark); if (x === 3) { bottle(px, 0.66, pz - 0.1); bottle(px + 0.25, 0.66, pz + 0.18); put(S, BOX, px - 0.22, 0.68, pz + 0.15, 0.3, 0.02, 0.4, 0xe0d8c4, 0.3); } else { bottle(px - 0.1, 0.66, pz + 0.1, true); put(S, CYL, px + 0.2, 0.68, pz - 0.15, 0.18, 0.03, 0.18, 0xc8c0b0); } }
      if (c === 'c') { put(S, BOX, px, 0.12, pz, 0.5, 0.08, 0.5, C.wood, 0.5, 0, null); put(S, BOX, px + 0.26, 0.2, pz + 0.1, 0.08, 0.4, 0.5, C.wood, 0.5); bottle(px - 0.1, 0, pz + 0.45, true); }   // knocked over
      if (c === 'e') { for (const s of [-0.24, 0.24]) put(S, BOX, px + s, 0.7, pz, 0.06, 1.4, 0.06, C.wood); put(S, BOX, px, 0.95, pz + 0.05, 0.8, 0.95, 0.05, 0xf0e6d2); C.paint.forEach((p, i) => put(S, BOX, px - 0.24 + i * 0.12, 0.8 + hash(i, 7) * 0.4, pz + 0.085, 0.1 + hash(i, 5) * 0.1, 0.12 + hash(i, 3) * 0.2, 0.012, p)); pools.push({ x: px + 0.4, z: pz + 0.4, r: 1.4, color: 0x6a80b8 }); }
      if (c === 's') { put(S, BOX, px, 0.24, pz, 1, 0.4, 0.86, C.cloth); put(S, BOX, px, 0.55, pz + 0.38, 1, 0.6, 0.2, 0x4c3e54); if (x === 10) put(S, BOX, px + 0.42, 0.42, pz, 0.18, 0.5, 0.86, 0x4c3e54); else put(S, BOX, px - 0.1, 0.48, pz - 0.05, 0.7, 0.08, 0.6, 0x8a7a5a, 0.2); }
      if (c === 'x') { put(S, BOX, px, 0.28, pz, 0.66, 0.56, 0.6, 0x7a5c3e, 0.15); for (let i = 0; i < 4; i++) bottle(px - 0.18 + (i % 2) * 0.32, 0.5, pz - 0.14 + (i >> 1) * 0.28); }
      if (c === 'b') { put(S, BOX, px, 0.22, pz, 0.94, 0.4, 0.9, C.dark); put(S, BOX, px, 0.46, pz, 0.88, 0.12, 0.84, 0xb06a5c); put(S, BOX, px - 0.2, 0.55, pz - 0.05, 0.4, 0.1, 0.6, 0xe8dcc8); }
      if (c === 'L') { put(S, CYL, px, 0.05, pz, 0.2, 0.08, 0.2, C.dark); put(S, CYL, px, 0.75, pz, 0.035, 1.4, 0.035, C.dark); put(G, CONE, px, 1.55, pz, 0.26, 0.34, 0.26, 0xffcf8a); lamps.push({ x: px, y: 1.5, z: pz, color: C.warm, s: 1.1 }); pools.push({ x: px, z: pz + 0.6, r: 2.4, color: 0xffa858 }); }
    }
    // bathtub, mirror and bulb: you only see them over the wall
    put(S, BOX, X(10.1), 0.3, Z(2.2), 1, 0.66, 2, 0xdfe6e6); put(S, BOX, X(10.1), 0.62, Z(2.2), 0.76, 0.06, 1.76, 0x9db6bd); if (!art.ink) put(S, BOX, X(7.6), 0.42, Z(1.3), 0.8, 0.84, 0.5, 0xe4e8e6); put(G, BOX, X(7.6), 1.5, Z(1.04), 0.7, 0.8, 0.04, 0xb8d4e2); put(G, BOX, X(8.8), 1.86, Z(1.1), 0.4, 0.12, 0.12, 0xfff0cc); lamps.push({ x: X(8.8), y: 1.8, z: Z(1.4), color: C.cold, s: 1.8 });
    pools.push({ x: X(8.8), z: Z(2.4), r: 2.6, color: 0xf0c888 });
    // paintings, an empty hook, the window with the moon in it
    for (const [x, w, h, p] of [[4.4, 0.7, 0.55, 2], [5.6, 0.5, 0.7, 0]]) { put(S, BOX, X(x), 1.75, Z(1.03), w, h, 0.05, 0xf0e6d2); put(S, BOX, X(x), 1.7, Z(1.06), w * 0.7, h * 0.5, 0.02, C.paint[p]); }
    put(S, BOX, X(1.03), 1.55, Z(4.6), 0.06, 1.1, 1.3, C.trim); put(G, BOX, X(1.07), 1.55, Z(4.6), 0.02, 0.94, 1.14, 0x4a68a4); for (const q of [0, 1]) put(S, BOX, X(1.09), 1.55, Z(4.6), 0.03, q ? 0.06 : 0.94, q ? 1.14 : 0.06, C.trim); pools.push({ x: X(2.6), z: Z(4.9), r: 1.6, color: 0x5a78c0 });
    put(S, BOX, X(3.5), 0.012, Z(7.2), 1.6, 0.02, 1.5, 0x7a3e3a); put(S, BOX, X(3.5), 0.02, Z(7.2), 1.3, 0.02, 1.2, 0x94584a); put(S, BOX, 0, -0.9, 0, 60, 0.3, 60, 0x0a0a11);
    group.add(S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
    return finishCity(group, lamps, pools);
  }
  return {
    seraHome: { build, clear: 0x07070d, fog: 0x090a12, hemi: [0xa8b2d8, 0x5a4238, 1.7], amb: [0x74688a, 1.15], sun: [0xb4c4f0, 1.15], sunPos: [-5, 13, 8], particles: { color: 0xb8c4e0, fall: 0.1, opacity: 0.25, size: 0.025 },
      radar: { '#': '#2c2830', W: '#2c2830', w: '#4a4450', d: '#d4ecff', B: '#7f98a4', k: '#6e4c34', t: '#6e4c34', c: '#5a4030', e: '#c8b890', s: '#5a4a62', L: '#ffb060', x: '#7a5c3e', b: '#b06a5c', '.': '#3a3038' } }
  };
}

/* ------------------------------ the bathroom as a battlefield ------------------------------ */
export const BATH_LOOK = {
  bg: 'radial-gradient(80% 60% at 50% 34%,#4a3a28 0%,#221a14 58%,#0a0806 100%)', keepBg: true,
  hemi: [0xffe6b8, 0x40301f, 1.35], key: [0xffdda0, 2.1], fill: [0xffa850, 20], fillY: 2.4, rim: [0xe8c088, 0.8], fog: [0x1a130d, 18, 50], fogExp: [0x1a130d, 0.012],
  tiles: { Plains: 0xa8b0a8, Water: 0x5a8a9a, Forest: 0x6a7a6a, Lava: 0x7a3a2a, Ice: 0xc8dce8 }, frame: true, frameColor: 0x4a5560, baseColor: 0x222a32, edge: 0x10161c, stone: 0xb8c6cc, floor: 0x1a2028
};
// Only the moon is left: lights (colour, strength) and what colour the people get.
export const BATH_DARK = {
  bg: 'radial-gradient(80% 60% at 50% 34%,#1c2c44 0%,#0c1422 58%,#04060b 100%)',
  hemi: [0x7fa6d8, 0x141e30, 0.85], key: [0x86b4f0, 1.05], fill: [0x3a68b8, 7], rim: [0x8cb8f0, 0.9], fog: 0x0a1220, people: 0x8aa4d0
};
export const bathTile = (T) => (g, rnd, base) => {
  const { S, shade, blotches, grain, crack } = T, n = S / 2; g.fillStyle = shade(base, -0.45); g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4; i++) { g.fillStyle = shade(base, (i === 0 || i === 3 ? 0.12 : -0.22) + (rnd() - 0.5) * 0.08); g.beginPath(); g.roundRect((i % 2) * n + 3, (i >> 1) * n + 3, n - 6, n - 6, 6); g.fill(); }
  blotches(g, rnd, 5, 'rgba(40,52,60,A)', 0.2); grain(g, rnd, 500, 0.05); if (rnd() < 0.3) crack(g, rnd, 40 + rnd() * 160, 40 + rnd() * 160, 5);
};
export function bathObstacle(kit, kind, x, z) {
  const THREE = THREE_, { M, MT, shared } = kit, g = new THREE.Group(), box = (w, h, d) => shared('g.ba.' + [w, h, d], () => new THREE.BoxGeometry(w, h, d)), cyl = (a, b, h) => shared('g.ba.c' + [a, b, h], () => new THREE.CylinderGeometry(a, b, h, 14));
  const mesh = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m; };
  const white = shared('ba.white', () => M(0xe6ecec, 0.4)), steel = shared('ba.steel', () => M(0x8a969c, 0.4, 0.5)), wood = shared('ba.wood', () => MT('wood', 0x7a5a40, 0.85)), cloth = shared('ba.cloth', () => M(0xa8604e, 0.95)), glass = shared('ba.glass', () => M(0x4f7a52, 0.3));
  if (kind === 'Pillar') mesh(box(0.8, 1.9, 0.8), wood, 0, 0.95, 0);
  else if (x === 0) { mesh(box(0.92, 0.56, 1), white, 0, 0.28, 0); mesh(box(0.66, 0.03, 0.9), shared('ba.wet', () => M(0x9cc4d0, 0.2)), 0, 0.575, 0); if (z === 0) { mesh(cyl(0.04, 0.04, 0.4), steel, 0, 0.78, -0.4); } }   // the tub along the wall
  else if (z === 0) {   // the sink, built like the one in Justin's picture (homeZone.js shows the picture itself)
    mesh(box(0.42, 0.1, 0.36), white, 0, 0.05, 0); mesh(cyl(0.13, 0.17, 0.62), white, 0, 0.4, 0); mesh(cyl(0.36, 0.15, 0.2), white, 0, 0.76, 0.02); mesh(box(0.86, 0.14, 0.66), white, 0, 0.92, 0);
    mesh(cyl(0.27, 0.24, 0.02), shared('ba.basin', () => M(0xa8b0b0, 0.5)), 0, 0.995, 0.06).scale.z = 0.8; mesh(box(0.86, 0.26, 0.1), white, 0, 1.08, -0.3);
    mesh(cyl(0.03, 0.035, 0.2), steel, 0, 1.08, -0.2); mesh(box(0.05, 0.05, 0.24), steel, 0, 1.18, -0.1); for (const s of [-0.22, 0.22]) { mesh(cyl(0.035, 0.045, 0.1), steel, s, 1.04, -0.19); mesh(box(0.13, 0.03, 0.03), steel, s, 1.1, -0.19); mesh(box(0.03, 0.03, 0.13), steel, s, 1.1, -0.19); }
  }
  else { mesh(cyl(0.34, 0.27, 0.5), wood, 0, 0.25, 0); mesh(cyl(0.3, 0.32, 0.16), cloth, 0, 0.55, 0).rotation.z = 0.12; const b = mesh(cyl(0.07, 0.07, 0.3), glass, 0.36, 0.07, 0.3); b.rotation.z = Math.PI / 2; }   // laundry, a bottle on the floor
  return { obj: g, anim: null };
}
export function bathSurroundings(kit, size, ts) {
  const THREE = THREE_, { M, MT, boxes, glowSprite, particles } = kit, group = new THREE.Group(), anim = [], half = size * ts / 2, w = size * ts + 1.6;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(50, 40), M(0x141920, 0.95)); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.55; floor.receiveShadow = true; group.add(floor);
  // Only the far wall stands, half tiled, so nothing ever comes between you and the room. The open door is on the right.
  const z = -half - 1, tiled = [], plain = [], frame = [], leaf = [];
  tiled.push({ x: 0, y: 0.6, z, w, h: 2.2, d: 0.3, r: 0 }); plain.push({ x: 0, y: 2.6, z, w, h: 1.9, d: 0.26, r: 0 }); frame.push({ x: 0, y: 1.74, z: z + 0.04, w, h: 0.1, d: 0.34, r: 0 });
  const dx = half * 0.45; for (const s of [-0.75, 0.75]) frame.push({ x: dx + s, y: 1.0, z: z + 0.1, w: 0.14, h: 3.0, d: 0.3, r: 0 }); frame.push({ x: dx, y: 2.5, z: z + 0.1, w: 1.64, h: 0.16, d: 0.3, r: 0 }); leaf.push({ x: dx + 1.2, y: 1.0, z: z + 0.6, w: 1.4, h: 2.9, d: 0.1, r: -1.0 });
  group.add(boxes(tiled, MT('brick', 0x8fa6b0, 0.6)), boxes(plain, M(0x4c5660, 0.95)), boxes(frame, M(0x2e2622, 0.9)), boxes(leaf, MT('wood', 0x5c4232, 0.9)), boxes([{ x: dx, y: 1.0, z: z + 0.17, w: 1.36, h: 2.9, d: 0.02, r: 0 }], M(0x07070b, 1)));
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.3), M(0xb4d0de, 0.15, 0.3, 0x5a7a8c, 0.5)); mirror.position.set(-half * 0.5, 2.5, z + 0.18); group.add(mirror);
  const bulb = glowSprite(0xffd890, 2.8, 2.8, 0.85); bulb.position.set(-half * 0.5, 3.5, z + 0.5); group.add(bulb); group.add(boxes([{ x: -half * 0.5, y: 3.62, z: z + 0.3, w: 0.5, h: 0.22, d: 0.36, r: 0 }], M(0x3a2e24, 0.8))); group.userData.lamp = bulb; anim.push((t) => { bulb.material.opacity = Math.sin(t * 1.3) > 0.96 ? 0.25 : 0.72 + 0.08 * Math.sin(t * 17); });   // the bulb flickers now and then
  const dust = particles(24, 0xf4e2c0, 0.06, half + 1, 3, (p, i, t, s, h) => { p[i * 3 + 1] = (s * 2 + t * 0.08) % h; }, 0.35); group.add(dust.pts); anim.push(dust.anim);
  return { group, anim };
}
