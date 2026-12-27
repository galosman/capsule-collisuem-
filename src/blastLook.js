// The street under Therma's dome (v2.192, thermaRescue.js): the walkable place (blastLooks, for explore.js) and the same street
// as a battlefield (storyArenas.js). Justin's movie: rain, cold neon towers, fire in the street, and the blue dome over all of it.
import * as THREE_ from '../vendor/three.module.min.js';

const C = { pave: [0x3e4250, 0x464a5a, 0x383c4a, 0x4a4e5e], road: [0x2a2d38, 0x2e323e, 0x262934], wall: [0x3a3c4c, 0x443c4a, 0x333a4a], roof: 0x1c1f2a, glass: 0x141a26, iron: 0x24262e, stone: [0x6a6670, 0x56525e, 0x7a747c], char: 0x1a1618, fire: [0xff7a20, 0xffb040, 0xffe08a], cyan: 0x4fe0f0, pink: 0xff5fb0, dome: 0x58b8ff };

// The dome: a net of light far above everything, plus a very thin blue skin. Two draw calls.
function dome(THREE, R, y) {
  const g = new THREE.Group(), pts = [], n = 48, p = (a, b) => [Math.cos(a) * Math.cos(b) * R, Math.sin(b) * R, Math.sin(a) * Math.cos(b) * R];
  for (let k = 0; k < 7; k++) { const b = k / 7 * 1.5; for (let i = 0; i < n; i++) pts.push(...p(i / n * 6.2832, b), ...p((i + 1) / n * 6.2832, b)); }
  for (let k = 0; k < 16; k++) for (let i = 0; i < 14; i++) pts.push(...p(k / 16 * 6.2832, i / 14 * 1.5), ...p(k / 16 * 6.2832, (i + 1) / 14 * 1.5));
  const net = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color: C.dome, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const skin = new THREE.Mesh(new THREE.SphereGeometry(R * 0.995, 32, 12, 0, 6.2832, 0, 1.5708), new THREE.MeshBasicMaterial({ color: 0x2a78e0, transparent: true, opacity: 0.1, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  g.add(net, skin); g.position.y = y; net.renderOrder = skin.renderOrder = 1; g.userData.noInk = net.userData.noInk = true;
  return { group: g, anim: (t) => { net.material.opacity = 0.34 + 0.1 * Math.sin(t * 1.1); skin.material.opacity = 0.09 + 0.03 * Math.sin(t * 0.7); } };
}
// Fires that lick up and down: one mesh of cones per fire colour would cost more, so each spot is two soft sprites.
function flames(THREE, spots, tex) {
  const g = new THREE.Group(), all = [];
  for (const [i, s] of spots.entries()) for (const [c, w, h, o] of [[0xff6a18, 1.5, 2.1, 0.75], [0xffc860, 0.7, 1.2, 0.9]]) {
    const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); q.center.set(0.5, 0.22); q.position.set(s.x, s.y, s.z); g.add(q); all.push({ q, w: w * s.s, h: h * s.s, o, p: i * 1.7 + w });
  }
  return { group: g, anim: (t) => { for (const f of all) { f.q.scale.set(f.w * (0.9 + 0.14 * Math.sin(t * 8.3 + f.p)), f.h * (0.85 + 0.25 * Math.sin(t * 6.1 + f.p) * Math.sin(t * 3.7 + f.p)), 1); f.q.material.opacity = f.o * (0.8 + 0.2 * Math.sin(t * 11 + f.p)); } } };
}
const flameTex = (THREE) => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.translate(32, 92); g.scale(1, 1.0); for (const [r, a] of [[30, 0.35], [20, 0.6], [11, 1]]) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; for (let k = 0; k < 5; k++) { const s = 1 - k * 0.17; g.save(); g.translate(0, -k * r * 0.55); g.scale(s, s * 1.3); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore(); } } return new THREE.CanvasTexture(c); };

export function blastLooks({ THREE, Merge, put, BOX, CYL, CONE, ROCK, hash, finishCity, cellAt }) {
  function build(zone, grid) {
    const S = new Merge(), G = new Merge(), group = new THREE.Group(), lamps = [], pools = [], fires = [], smoke = [], W = zone.w, H = zone.h;
    const X = (x) => x - W / 2, Z = (z) => z - H / 2, at = (x, z) => cellAt(grid, x, z);
    const fire = (x, y, z, s, r = 2.4) => { fires.push({ x, y, z, s }); lamps.push({ x, y: y + 0.4, z, color: 0xff8a38, s: 1 }); if (r) pools.push({ x, z, r, color: 0xff8030 }); };
    const rubble = (px, pz, k, n = 7) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + k * 6, r = i < 5 ? 0.3 : 0.1, s = 0.24 + hash(i, k * 50) * 0.24; put(S, i % 3 ? ROCK : BOX, px + Math.cos(a) * r, i < 5 ? 0.14 : 0.36, pz + Math.sin(a) * r, s * 1.3, s, s, C.stone[i % 3], a); } put(S, BOX, px + 0.1, 0.46, pz, 0.07, 0.9, 0.07, C.iron, 0.4, 0.7); };
    const front = (cx, cz, w, h, k, dir, dead) => { const n = Math.floor(w / 1.0); for (let f = 0; f < Math.floor((h - 0.8) / 1.3); f++) for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n - 0.5, y = 1 + f * 1.3, r = hash(i + k * 9, f, k), col = dead ? (r > 0.7 ? 0xff8a30 : null) : r > 0.93 ? C.cyan : r > 0.9 ? C.pink : r > 0.74 ? 0xd89a50 : null;
      if (dir === 'z') put(col ? G : S, BOX, cx + u * w, y, cz, 0.42, 0.7, 0.06, col || (dead ? C.char : C.glass)); else put(col ? G : S, BOX, cx, y, cz + u * w, 0.06, 0.7, 0.42, col || C.glass); } };
    for (const [x0, w, h, k] of [[0, 5, 6.4, 0], [5, 4, 5, 1], [9, 5, 7.4, 2], [14, 4, 5.6, 0], [24, 4, 4.4, 1]]) { put(S, BOX, X(x0 + w / 2), h / 2, Z(1.5), w - 0.05, h, 3, C.wall[k]); put(S, BOX, X(x0 + w / 2), h + 0.1, Z(1.5), w + 0.1, 0.24, 3.1, C.roof); front(X(x0 + w / 2), Z(3) + 0.02, w, h, k + x0, 'z'); }
    for (let i = 0; i < 3; i++) { const h = [5, 6.6, 4.6][i], z = 3 + i * 4 + 2; put(S, BOX, X(1), h / 2, Z(z), 2, h, 3.95, C.wall[i]); put(S, BOX, X(1), h + 0.1, Z(z), 2.1, 0.24, 4, C.roof); front(X(2) + 0.02, Z(z), 3.9, h, i + 30, 'x'); }
    // the way out of her building
    put(G, BOX, X(2) + 0.05, 1, Z(7.5), 0.06, 1.9, 1.2, 0xffe2a8); put(S, BOX, X(2.3), 2.1, Z(7.5), 0.7, 0.1, 1.8, C.iron); pools.push({ x: X(3.2), z: Z(7.5), r: 2, color: 0xffd8a0 });
    for (const [x, y, z, w, d, c] of [[X(7), 3.2, Z(3) + 0.1, 1.9, 0.08, C.pink], [X(11.4), 4.2, Z(3) + 0.1, 2.4, 0.08, C.cyan], [X(2) + 0.1, 3, Z(11), 0.08, 1.7, C.cyan]]) { put(G, BOX, x, y, z, w, 0.12, d, c); lamps.push({ x, y, z, color: c, s: 1 }); pools.push({ x: x + 0.6, z: z + 1.2, r: 2.1, color: c }); }
    // the tower: burnt floors, the top torn open, steel sticking out
    const tx = X(21), tz = Z(1.4);
    for (let f = 0; f < 7; f++) { const w = 6 - (f > 4 ? (f - 4) * 1.3 : 0), y = 0.7 + f * 1.4, o = f > 4 ? (f - 4) * -0.6 : 0; put(S, BOX, tx + o, y, tz, w * 0.9, 1.1, 2.6, C.char); put(S, BOX, tx + o, y + 0.62, tz, w, 0.2, 3, C.stone[f % 3], f > 4 ? 0.05 : 0); for (let i = 0; i <= 4; i++) put(S, BOX, tx + o + (i / 4 - 0.5) * w * 0.94, y, tz + 1.38, 0.2, 1.2, 0.2, C.stone[1]); if (f && (f * 5) % 3 !== 0) fire(tx + o + (hash(f, 3) - 0.5) * w * 0.7, y - 0.2, tz + 1.5, 1.25 + hash(f, 8) * 0.5, 0); }
    for (let i = 0; i < 6; i++) put(S, BOX, tx - 2.4 + i * 0.7, 10.2 + hash(i, 2), tz, 0.07, 1.6, 0.07, C.iron, 0, hash(i, 5) - 0.5);
    smoke.push([tx, 10.5, tz, 1.6], [tx + 1.6, 8, tz, 1.2], [X(16.5), 1.6, Z(11.5)], [X(25.5), 1.6, Z(7.5)]); pools.push({ x: tx, z: Z(5), r: 4.2, color: 0xff7a30 });
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5); if (c === '#' || c === 'T') continue;
      const road = z >= 6 && z <= 9 && x > 1; put(S, BOX, px, road ? -0.3 : -0.27, pz, 0.985, 0.54, 0.985, (road ? C.road : C.pave)[Math.floor(h * (road ? 3 : 4))]);
      if (h < 0.09 && (c === '.' || c === 'r')) put(S, CYL, px, road ? -0.024 : 0.006, pz, 0.7 + h * 3, 0.008, 0.42 + h * 2, hash(z, x) > 0.4 ? 0x42587a : 0x54466a, h * 60);   // puddles hold the light
      if (road && z === 7 && x % 3 === 0) put(S, BOX, px, -0.02, Z(8), 0.9, 0.012, 0.1, 0xa8a48c);
      if (h > 0.8 && (c === '.' || c === 'r')) put(S, ROCK, px + 0.2, 0.04, pz - 0.2, 0.2, 0.12, 0.16, C.stone[x % 3], h * 6);
      if (c === 'W') { put(S, BOX, px, 0.2, pz, 1, 0.46, 1, 0x343844); put(S, BOX, px, 0.46, pz, 1.04, 0.08, 1.04, 0x4c5060); }
      if (c === 'L') { put(S, CYL, px, 1.2, pz, 0.05, 2.4, 0.05, C.iron, 0, 0.12); put(S, BOX, px - 0.14, 2.4, pz, 0.2, 0.26, 0.2, 0x4a5060); }
      if (c === 'x') rubble(px, pz, h);
      if (c === 'f') { rubble(px, pz, h, 4); fire(px, 0.1, pz, 1.1); }
      if (c === 'c' && at(x - 1, z) !== 'c') { const qx = px + 0.5; put(S, BOX, qx, 0.42, pz, 1.9, 0.4, 0.86, 0x30282a, 0.08); put(S, BOX, qx - 0.1, 0.78, pz, 1.0, 0.36, 0.76, C.char, 0.08); for (const u of [-0.6, 0.6]) for (const v of [-0.4, 0.4]) put(S, CYL, qx + u, 0.2, pz + v, 0.2, 0.12, 0.2, 0x101014, 0, Math.PI / 2); fire(qx + 0.6, 0.55, pz, 0.7, 2); }
    }
    for (let i = 0; i < 22; i++) { const x = -W * 0.7 + i * W * 1.4 / 21, h = 9 + hash(i, 1) * 9, w = 2 + hash(i, 2) * 1.6; put(S, BOX, x, h / 2 - 1, Z(-5) - (i % 3) * 4, w, h, 2.4, 0x141a2c); for (let k = 0; k < 7; k++) if (hash(i, k, 4) > 0.45) put(G, BOX, x + (hash(k, i) - 0.5) * w * 0.7, 2 + k * h / 9, Z(-5) - (i % 3) * 4 + 1.22, 0.3, 0.44, 0.04, hash(i, k) > 0.6 ? 0x3a8ab0 : 0xa07a4a); }
    put(S, BOX, 0, -0.75, 0, 90, 0.3, 90, 0x0c0e16);
    const D = dome(THREE, 25, -3), F = flames(THREE, fires, flameTex(THREE)); group.add(D.group, F.group);
    const city = finishCity(group.add(S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }))), lamps, pools);
    city.smoke = smoke; city.anim = (t) => { D.anim(t); F.anim(t); }; return city;
  }
  return { blast: { build, clear: 0x0a1020, fog: 0x101a30, hemi: [0xa8c0f0, 0x5a3c34, 1.75], amb: [0x606c94, 1.0], sun: [0xa8c8ff, 1.4], sunPos: [-5, 14, 8], isoFog: [54, 88],
    particles: { color: 0x9ab8e0, fall: 6, opacity: 0.3, size: 0.035 },
    radar: { '#': '#2a2c3a', T: '#7a3a20', W: '#3a3e4a', r: '#2e323e', x: '#6a6670', f: '#ff8030', c: '#4a3a34', L: '#8a94a8', '.': '#464a5a' } } };
}

/* ------------------------------ the same street as a battlefield ------------------------------ */
export const BLAST_LOOK = {
  bg: 'radial-gradient(70% 40% at 50% 0%,#2a6ad066,#0000 74%),radial-gradient(60% 36% at 78% 20%,#8a3a1a88,#0000 72%),linear-gradient(180deg,#081022 0%,#16233e 50%,#0a0e18 100%)', keepBg: true,
  hemi: [0xa0b8f0, 0x3a2420, 1.4], key: [0xcfe0ff, 2.2], fill: [0xff8030, 44], fillY: 1.8, rim: [0x58b8ff, 1.3], fog: [0x101a30, 22, 60], fogExp: [0x101a30, 0.008],
  tiles: { Plains: 0x5c6276, Water: 0x24405c, Forest: 0x4a5648, Lava: 0xa84a1c, Ice: 0x9cc8e6 }, lavaEmissive: 0xff5a10, frame: true, frameColor: 0x262a36, baseColor: 0x10131c, edge: 0x06080e, stone: 0x6a6670, floor: 0x141824
};
export const blastTile = (T) => (g, rnd, base) => {
  const { S, shade, blotches, grain, crack } = T; g.fillStyle = shade(base, -0.04); g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2; i++) { g.fillStyle = shade(base, (rnd() - 0.5) * 0.2); g.fillRect(6, 6 + i * S / 2, S - 12, S / 2 - 10); }
  blotches(g, rnd, 6, 'rgba(12,10,14,A)', 0.42); grain(g, rnd, 1000, 0.1); crack(g, rnd, 60 + rnd() * 130, 60 + rnd() * 130, 6);
  if (rnd() < 0.4) { g.fillStyle = rnd() < 0.5 ? 'rgba(90,180,255,.22)' : 'rgba(255,140,60,.18)'; g.beginPath(); g.ellipse(70 + rnd() * 110, 70 + rnd() * 110, 52, 28, 0.3, 0, 7); g.fill(); }
};
export function blastObstacle(kit, kind, x, z) {
  const THREE = THREE_, { M, MT, shared, glowSprite } = kit, g = new THREE.Group(), mesh = (geo, mat, px, py, pz, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.set(0, ry, rz); g.add(m); return m; };
  const box = (w, h, d) => shared('g.bl.' + [w, h, d], () => new THREE.BoxGeometry(w, h, d)), stone = shared('bl.stone', () => MT('slate', 0x7a7682, 0.95)), dark = shared('bl.dark', () => MT('slate', 0x3c3840, 0.95)), iron = shared('bl.iron', () => MT('iron', 0x2a2c34, 0.6, 0.5)), rock = shared('g.bl.rock', () => new THREE.DodecahedronGeometry(0.24, 0));
  let anim = null;
  if (kind === 'Pillar') {   // a corner of a house that is still standing, burning inside
    mesh(box(0.9, 1.9, 0.3), stone, 0, 0.95, -0.28); mesh(box(0.3, 1.4, 0.7), stone, -0.3, 0.7, 0.12); mesh(box(0.42, 0.5, 0.34), dark, 0.1, 1.1, -0.27); mesh(box(0.06, 1, 0.06), iron, 0.3, 2.1, -0.28, 0, 0.2);
    const f = glowSprite(0xff7a28, 1.1, 1.7, 0.9), h = glowSprite(0xff8a30, 2.6, 2.4, 0.4), ph = x * 3 + z; f.position.set(0.16, 0.6, 0.1); h.position.set(0.1, 0.8, 0.1); g.add(f, h);
    anim = (t) => { f.scale.set(1 + 0.14 * Math.sin(t * 9 + ph), 1.6 + 0.3 * Math.sin(t * 7 + ph), 1); h.material.opacity = 0.34 + 0.12 * Math.sin(t * 5 + ph); };
  } else {   // rubble, open in the middle: somebody may be stuck in it
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + x, r = 0.4, m = mesh(rock, i % 3 ? stone : dark, Math.cos(a) * r, 0.16 + (i % 2) * 0.1, Math.sin(a) * r, a); m.rotation.set(i, a, i * 2); m.scale.setScalar(0.9 + (i % 3) * 0.2); }
    mesh(box(0.9, 0.1, 0.24), dark, 0.05, 0.34, 0.36, 0.3, 0.12); mesh(box(0.06, 0.8, 0.06), iron, -0.4, 0.5, 0.1, 0, 0.5);
  }
  return { obj: g, anim };
}
export function blastSurroundings(kit, size, ts, look, rnd) {
  const THREE = THREE_, { M, MT, glowSprite, boxes, windows, particles, occInst } = kit, group = new THREE.Group(), anim = [], half = size * ts / 2;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M(look.floor, 0.5, 0.2)); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.55; floor.receiveShadow = true; group.add(floor);
  const blds = [], roofs = [], warm = [], cold = [];
  const ring = (R, n, h0, h1) => { for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + rnd() * 0.08, h = h0 + rnd() * (h1 - h0), w = 2.8 + rnd() * 1.6, x = Math.cos(a) * R, z = Math.sin(a) * R, r = -a + Math.PI / 2; blds.push({ x, y: h / 2 - 0.5, z, w, h, d: 2.4, r }); roofs.push({ x, y: h - 0.4, z, w: w * 1.05, h: 0.24, d: 2.6, r });
    for (let k = 0; k < 5; k++) if (rnd() < 0.55) { const o = (rnd() - 0.5) * w * 0.7; (rnd() < 0.55 ? cold : warm).push({ x: x - Math.cos(a) * 1.23 + Math.sin(a) * o, y: 0.8 + rnd() * (h - 1.8), z: z - Math.sin(a) * 1.23 - Math.cos(a) * o, s: 0.34 }); }
  } };
  ring(half + 7, 18, 3.5, 7); ring(half + 13, 22, 8, 16);
  group.add(occInst(boxes(blds, MT('slate', 0x343a4e, 0.92))), boxes(roofs, M(0x181b26, 0.85)), windows(warm, 0xffb860), windows(cold, 0x5fc8f0));
  // the burning tower behind the board
  const z0 = -(half + 3.2), fl = [], sl = []; for (let f = 0; f < 6; f++) { const w = f > 3 ? 6 - (f - 3) * 1.5 : 6, x = f > 3 ? -(f - 3) * 0.7 : 0; fl.push({ x, y: 0.4 + f * 1.4, z: z0, w: w * 0.9, h: 1.15, d: 2 }); sl.push({ x, y: 1.06 + f * 1.4, z: z0, w, h: 0.2, d: 2.4 }); }
  group.add(occInst(boxes(fl, M(0x1a1618, 0.95))), occInst(boxes(sl, MT('slate', 0x6a6670, 0.95))));
  const F = flames(THREE, [[-1.8, 0.2, 0, 1.5], [1.2, 1.4, 0, 1.6], [-0.6, 2.9, 0, 1.4], [1.6, 4.2, 0, 1.5], [-1, 5.8, 0, 1.6], [-half - 3, -0.4, 5, 1.3], [half + 2.6, -0.4, 7, 1.4]].map(([x, y, z, s]) => ({ x, y, z: z0 + 1.25 + z, s })), flameTex(THREE)); group.add(F.group); anim.push(F.anim);
  const h = glowSprite(0xff7a28, 12, 11, 0.4); h.position.set(0, 3.4, z0 + 1); group.add(h); anim.push((t) => { h.material.opacity = 0.34 + 0.08 * Math.sin(t * 4.3) * Math.sin(t * 2.1); });
  const D = dome(THREE, half + 19, -2); group.add(D.group); anim.push(D.anim);
  const rain = particles(130, 0xa8c4f0, 0.07, half + 6, 8, (a, i, t, s, q) => { let y = a[i * 3 + 1] - 0.13; if (y < -0.3) y = q; a[i * 3 + 1] = y; }, 0.5, false), ember = particles(60, 0xff9a40, 0.1, half + 5, 6, (a, i, t, s, q) => { let y = a[i * 3 + 1] + 0.02; if (y > q) y = -0.3; a[i * 3 + 1] = y; a[i * 3] += Math.sin(t + s) * 0.006; }, 0.8);
  group.add(rain.pts, ember.pts); anim.push(rain.anim, ember.anim);
  return { group, anim };
}
