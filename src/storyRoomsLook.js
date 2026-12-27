// How the four story rooms look (v2.163, storyRooms.js has the layouts): roomLooks = the rooms you walk through (explore.js),
// ROOM_LOOKS, roomTiles, roomObstacle and roomSurroundings = the same rooms as battlefields (storyArenas.js).
// After Justin's pictures: the boyfriend's workshop, the worn room, the temple pool + balcony, the war room with the map table.
// What you see through the windows is painted once by viewTexture. No real brands, and nothing written that tells the story.
import * as THREE from '../vendor/three.module.min.js';
import { boardTexture, neonTexture, signMesh } from './storySigns.js';
import { barRoom, sushiRoom, SUSHI_LOOK, BAR_ROOM_LOOK, BAR_RADAR, BAR_LOOK, barObstacle, barSurroundings } from './offHoursLook.js';   // v2.179 Off Hours

/* ------------------------------ views out of the window ------------------------------ */
const views = new Map();
const seeded = (n) => { let a = n; return () => { a = (a * 1664525 + 1013904223) | 0; return (a >>> 0) / 4294967296; }; };
const PAINT = {
  // Therma City at night in the rain: rows of towers, lit windows, neon strips. `pink` = the street side, seen from the workshop.
  towers(g, W, H, rnd, pink) {
    const sky = g.createLinearGradient(0, 0, 0, H); (pink ? ['#0d1530', '#24305e', '#7a3a78'] : ['#071120', '#12294a', '#3a5f86']).forEach((c, i) => sky.addColorStop(i / 2, c)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let row = 0; row < 3; row++) for (let x = -20; x < W;) {
      const w = 34 + rnd() * 60, h = H * (0.82 - row * 0.2) * (0.55 + rnd() * 0.5), y = H - h; g.fillStyle = (pink ? ['#34386a', '#1f2348', '#10122a'] : ['#2b4a70', '#17304e', '#0a1626'])[row]; g.fillRect(x, y, w, h);
      if (rnd() < 0.4) g.fillRect(x + w / 2 - 2, y - 22, 4, 22);
      const lit = pink ? ['#ffd890', '#7ff0ff', '#ff8ad8'] : ['#ffe2a0', '#bfe4ff', '#8fd0ff'];
      for (let yy = y + 8; yy < H; yy += 12) for (let xx = x + 6; xx < x + w - 8; xx += 11) if (rnd() < 0.34) { g.globalAlpha = 0.35 + rnd() * 0.6; g.fillStyle = lit[Math.floor(rnd() * 3)]; g.fillRect(xx, yy, 6, 6); }
      g.globalAlpha = 1;
      if (rnd() < (pink ? 0.5 : 0.18)) { const c = pink ? (rnd() < 0.5 ? '#ff4ac8' : '#28e8e0') : '#ff5a5a'; g.shadowColor = c; g.shadowBlur = 16; g.fillStyle = c; g.fillRect(x + w * 0.35, y + 14, pink ? 12 : 6, pink ? 46 + rnd() * 50 : 6); g.shadowBlur = 0; }
      x += w + rnd() * 8;
    }
    g.strokeStyle = 'rgba(200,225,255,.2)'; g.lineWidth = 1.5; for (let i = 0; i < W / 5; i++) { const x = rnd() * W, y = rnd() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y + 14 + rnd() * 24); g.stroke(); }
  },
  street: (g, W, H, rnd) => PAINT.towers(g, W, H, rnd, true),
  // Khemet from the balcony: low sun, pyramids, palms, obelisks, the roofs of the city.
  khemet(g, W, H, rnd) {
    const sky = g.createLinearGradient(0, 0, 0, H); ['#4a6a9a', '#e8a870', '#ffdf9a'].forEach((c, i) => sky.addColorStop([0, 0.55, 0.8][i], c)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,246,214,.95)'; g.shadowColor = '#fff0c0'; g.shadowBlur = 50; g.beginPath(); g.arc(W * 0.66, H * 0.5, H * 0.1, 0, 7); g.fill(); g.shadowBlur = 0;
    const pyr = (x, w, h, a, b) => { const y = H * 0.84; g.fillStyle = a; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x - w * 0.25, y); g.fill(); g.fillStyle = b; g.beginPath(); g.moveTo(x, y - h); g.lineTo(x - w * 0.25, y); g.lineTo(x - w, y); g.fill(); };
    for (let k = 0; k * H * 3 < W; k++) { const o = k * H * 3; pyr(o + H * 0.7, H * 0.62, H * 0.52, '#d8a066', '#a06c44'); pyr(o + H * 1.5, H * 0.42, H * 0.34, '#cf9860', '#96643e'); pyr(o + H * 2.4, H * 0.55, H * 0.45, '#d49c62', '#9a6840'); }
    for (let x = 0; x < W;) { const w = 18 + rnd() * 34, h = H * (0.1 + rnd() * 0.13); g.fillStyle = ['#c08a58', '#a87448', '#d29c66', '#8c5e3c'][Math.floor(rnd() * 4)]; g.fillRect(x, H - h - H * 0.04, w, h + H * 0.04); g.fillStyle = 'rgba(60,30,16,.7)'; for (let i = 5; i < w - 6; i += 10) g.fillRect(x + i, H - h, 4, 6); x += w + 1; }
    for (let i = 0; i < W / 90; i++) { const x = rnd() * W, y = H * (0.8 + rnd() * 0.12), h = H * 0.14; g.strokeStyle = '#4a3520'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y - h); g.stroke(); g.strokeStyle = '#3f6630'; for (let k = 0; k < 7; k++) { const a = 3.3 + k * 0.5; g.beginPath(); g.moveTo(x + 3, y - h); g.quadraticCurveTo(x + 3 + Math.cos(a) * 12, y - h + Math.sin(a) * 12 - 4, x + 3 + Math.cos(a) * 20, y - h + Math.sin(a) * 9 + 6); g.stroke(); } }
    for (const q of [0.12, 0.47, 0.86]) { const x = W * q; g.fillStyle = '#5c3f2c'; g.beginPath(); g.moveTo(x - 7, H); g.lineTo(x - 4, H * 0.42); g.lineTo(x, H * 0.36); g.lineTo(x + 4, H * 0.42); g.lineTo(x + 7, H); g.fill(); }
  },
  // The South through dirty glass: fog, chimneys, one lamp somewhere.
  soot(g, W, H, rnd) {
    const sky = g.createLinearGradient(0, 0, 0, H); ['#56676e', '#a4b0ac', '#76807c'].forEach((c, i) => sky.addColorStop(i / 2, c)); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    for (let row = 0; row < 2; row++) for (let x = -10; x < W;) { const w = 40 + rnd() * 50, h = H * (row ? 0.36 : 0.55) * (0.7 + rnd() * 0.5); g.fillStyle = row ? '#3c4446' : '#6c7876'; g.beginPath(); g.moveTo(x, H); g.lineTo(x, H - h); g.lineTo(x + w / 2, H - h - 18); g.lineTo(x + w, H - h); g.lineTo(x + w, H); g.fill(); g.fillRect(x + w * 0.7, H - h - 34, 9, 34); x += w; }
    g.fillStyle = '#ffcf80'; g.shadowColor = '#ffb050'; g.shadowBlur = 22; g.fillRect(W * 0.64, H * 0.72, 9, 12); g.shadowBlur = 0;
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(40,44,40,${0.05 + rnd() * 0.1})`; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 20 + rnd() * 50, 8 + rnd() * 18, rnd(), 0, 7); g.fill(); }
  },
  // A screen with the city plan, for the war room.
  plan(g, W, H, rnd) {
    g.fillStyle = '#041a2c'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(90,210,255,.75)'; g.lineWidth = 1.5;
    for (let i = 0; i < 11; i++) { g.beginPath(); g.moveTo(0, i * H / 10 + rnd() * 8); g.lineTo(W, i * H / 10 + rnd() * 8); g.stroke(); g.beginPath(); g.moveTo(i * W / 10 + rnd() * 8, 0); g.lineTo(i * W / 10 + rnd() * 8, H); g.stroke(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(80,200,255,${0.12 + rnd() * 0.35})`; g.fillRect(Math.floor(rnd() * 20) * W / 20, Math.floor(rnd() * 10) * H / 10, W / 24, H / 13); }
    g.strokeStyle = '#2f8ad8'; g.lineWidth = 14; g.beginPath(); g.moveTo(W * 0.82, 0); g.bezierCurveTo(W * 0.7, H * 0.3, W * 0.95, H * 0.6, W * 0.78, H); g.stroke();
    for (const [x, y, c] of [[0.3, 0.4, '#ff5a4a'], [0.55, 0.65, '#ffd060'], [0.6, 0.25, '#7affc0']]) { g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 14; g.beginPath(); g.arc(W * x, H * y, 9, 0, 7); g.fill(); g.shadowBlur = 0; g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(W * x, H * y, 22, 0, 7); g.stroke(); }
  }
};
export function viewTexture(kind, w, h) {   // w, h = size of the window in the room, so the picture isn't stretched
  const k = kind + w + 'x' + h; if (views.has(k)) return views.get(k);
  const H = 256, c = document.createElement('canvas'); c.height = H; c.width = Math.min(1536, Math.round(H * w / h)); PAINT[kind](c.getContext('2d'), c.width, H, seeded(kind.length * 7 + 3));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; views.set(k, t); return t;
}
const pane = (kind, w, h, x, y, z, ry = 0, dim = 0xffffff) => { const m = signMesh(viewTexture(kind, w, h), w, h, { color: dim }); m.position.set(x, y, z); m.rotation.y = ry; return m; };

/* ------------------------------ the rooms you walk through ------------------------------ */
export function roomLooks({ THREE, Merge, put, BOX, CYL, CONE, ROCK, hash, finishCity, cellAt }) {
  const HALF = Math.PI / 2;
  // What every room starts with: floor, two standing walls (north + west), low walls in front, a door in the north wall.
  // C: wall, wall2 (lower half), trim, low, floor(x, z, px, pz), tall. `open(x, z)` = no wall here, a window or a view takes its place.
  function shell(zone, grid, C, open = () => false) {
    const S = new Merge(), G = new Merge(), group = new THREE.Group(), lamps = [], pools = [], W = zone.w, H = zone.h, X = (x) => x - W / 2, Z = (z) => z - H / 2, t = C.tall;
    const each = (f) => { for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) f(cellAt(grid, x, z), X(x + 0.5), Z(z + 0.5), x, z); };
    put(S, BOX, 0, -0.95, 0, 70, 0.3, 70, C.void);
    each((c, px, pz, x, z) => {
      if (c === '#') {
        if (open(x, z)) return;
        put(S, BOX, px, t / 2, pz, 1, t, 1, C.wall); if (C.wall2) put(S, BOX, px, 0.45, pz, 1.05, 0.9, 1.05, C.wall2); put(S, BOX, px, t, pz, 1.06, 0.12, 1.06, C.trim); put(S, BOX, px, 0.09, pz, 1.1, 0.18, 1.1, C.trim);
      } else if (c === 'W') { put(S, BOX, px, 0.02, pz, 1, 0.42, 1, C.low); put(S, BOX, px, 0.25, pz, 1.02, 0.07, 1.02, C.trim); } else if (c === 'g') C.floor(S, x, z, px, pz);
      else if (c === 'G') {
        put(S, BOX, px, t - 0.35, pz, 1, 0.7, 1, C.wall); put(S, BOX, px, t, pz, 1.06, 0.12, 1.06, C.trim); for (const s of [-0.5, 0.5]) put(S, BOX, px + s, 1.1, pz + 0.46, 0.14, 2.2, 0.2, C.trim); put(S, BOX, px, 2.22, pz + 0.46, 1.14, 0.16, 0.2, C.trim);
        put(S, BOX, px, 1.05, pz + 0.38, 0.88, 2.1, 0.08, C.door); for (const y of [0.55, 1.5]) put(S, BOX, px, y, pz + 0.43, 0.6, 0.66, 0.04, C.door2); put(G, BOX, px + 0.32, 1.05, pz + 0.47, 0.07, 0.07, 0.05, 0xf0cc78);
      } else C.floor(S, x, z, px, pz, c);
    });
    const done = (extra = []) => { group.add(S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })), ...extra); return finishCity(group, lamps, pools); };
    return { S, G, group, lamps, pools, X, Z, each, done };
  }
  const planks = (cols) => (S, x, z, px, pz) => { for (let i = 0; i < 3; i++) put(S, BOX, px, -0.27, pz + (i - 1) * 0.333, 0.99, 0.54, 0.32, cols[(x * 3 + i + z * 2 + (hash(x, z) > 0.6 ? 1 : 0)) % cols.length]); };

  /* ---- the tech's room: ochre plaster, a green glow on the bench, neon behind the glass ---- */
  function techroom(zone, grid) {
    const win = (x, z) => x === 0 && z >= 3 && z <= 8, wood = 0x7a5232, dark = 0x3a281e, steel = 0x59636b;
    const R = shell(zone, grid, { wall: 0xa5793f, wall2: 0x7d5a34, trim: 0x46321f, low: 0x5e4630, void: 0x0a0a14, door: 0x5a4632, door2: 0x463626, tall: 3, floor: planks([0x6e4d33, 0x64452d, 0x77553a, 0x5b3f29]) }, win), { S, G, X, Z, lamps, pools } = R;
    const screen = (x, y, z, w, h, ry, col) => { const s = Math.sin(ry), c = Math.cos(ry); put(S, BOX, x, y, z, w + 0.14, h + 0.14, 0.26, 0x4e5a52, ry); put(G, BOX, x + s * 0.14, y, z + c * 0.14, w, h, 0.02, 0x0c3a2a, ry); for (let i = 0; i < 5; i++) put(G, BOX, x + s * 0.16 + c * (i - 2) * w * 0.18, y + Math.sin(i * 1.9 + x) * h * 0.26, z + c * 0.16 - s * (i - 2) * w * 0.18, w * 0.17, 0.035, 0.012, col, ry); };
    const chip = (x, y, z, k) => { put(S, BOX, x, y, z, 0.34, 0.03, 0.24, 0x2c7a4c, k); put(S, BOX, x, y + 0.03, z, 0.1, 0.04, 0.1, 0x14181a, k); put(G, BOX, x + 0.1, y + 0.03, z + 0.05, 0.03, 0.03, 0.03, k % 2 ? 0xff7a4a : 0x6affd0); };
    // the window: glass, sill, frame, radiator, a blue-pink wash on the boards
    const wz = Z(6), wx = X(0.98); for (const z of [3.0, 9.0]) put(S, BOX, X(0.5), 1.5, Z(z), 1, 3, 0.14, 0x7d5a34); put(S, BOX, X(0.5), 0.4, wz, 1, 0.8, 6, 0x7d5a34); put(S, BOX, X(0.55), 2.86, wz, 1, 0.34, 6, 0xa5793f); put(S, BOX, X(0.6), 0.84, wz, 0.96, 0.08, 6.1, dark);
    for (let i = 0; i <= 4; i++) put(S, BOX, wx, 1.76, Z(3 + i * 1.5), 0.08, 1.84, 0.08, dark); put(S, BOX, wx, 1.95, wz, 0.08, 0.07, 6, dark);
    for (let i = 0; i < 7; i++) put(S, BOX, X(1.08), 0.42, Z(7.05 + i * 0.22), 0.12, 0.6, 0.15, 0xb9b2a0);
    pools.push({ x: X(2.6), z: Z(4.6), r: 2.1, color: 0x3aa8c8 }, { x: X(3.4), z: Z(7.4), r: 2.2, color: 0xb84a9a }); lamps.push({ x: X(1), y: 1.7, z: Z(4.6), color: 0x4ae0f0, s: 1.4 }, { x: X(1), y: 1.7, z: Z(7.4), color: 0xff5ac8, s: 1.2 });
    // pipes, posters, cables
    put(S, CYL, X(11), 2.72, Z(1.12), 0.07, 8, 0.07, 0x8a5a3a, 0, 0, null, HALF); put(S, CYL, X(13.4), 1.5, Z(1.12), 0.06, 2.6, 0.06, 0x8a5a3a);
    for (const [x, w, h, a, b] of [[3.2, 0.7, 1.0, 0x6a1f38, 0xe0607a], [10.6, 0.56, 0.8, 0x1c3a5a, 0x58c8e8], [14.2, 0.6, 0.8, 0x2a2440, 0xe0b04a]]) { put(S, BOX, X(x), 1.95, Z(1.02), w, h, 0.03, a); put(S, BOX, X(x), 2.05, Z(1.04), w * 0.6, h * 0.36, 0.02, b); put(S, BOX, X(x), 1.68, Z(1.04), w * 0.74, 0.07, 0.02, 0xe8dcc0); }
    for (const [x, z, w, d, k] of [[6.4, 3.2, 3.4, 0.05, 0.12], [9.4, 4.6, 0.05, 3.2, 0.2], [12.2, 6.2, 4, 0.05, -0.1], [3.8, 5.2, 2.2, 0.05, 0.4]]) put(S, BOX, X(x), 0.03, Z(z), w, 0.04, d, 0x15161a, k);
    R.each((c, px, pz, x, z) => {
      if (c === '=') put(S, BOX, px, 0.014, pz, 1, 0.02, 1, (x + z) % 2 ? 0x2c5a66 : 0x34687a);
      if (c === 'k') {
        put(S, BOX, px, 0.84, pz, 1.02, 0.1, 0.94, wood); put(S, BOX, px, 0.3, pz - 0.3, 1, 0.06, 0.3, wood); if (x % 3 === 1) put(S, BOX, px - 0.44, 0.4, pz + 0.38, 0.1, 0.8, 0.1, dark); put(S, BOX, px, 1.95, pz - 0.36, 1, 0.06, 0.34, wood);
        for (let i = 0; i < 3; i++) put(S, BOX, px - 0.32 + i * 0.32, 2.12 + hash(x, i) * 0.05, pz - 0.36, 0.26, 0.26 + hash(x, i, 2) * 0.16, 0.26, [0x4c5a50, 0x8a4a32, 0x54606a, 0xb09a5a][Math.floor(hash(x, i, 3) * 4)]);
        if (x === 5 || x === 8) { screen(px, 1.24, pz - 0.14, 0.6, 0.46, 0, x === 5 ? 0x7affa0 : 0x6ae8ff); pools.push({ x: px, z: pz + 0.9, r: 1.3, color: x === 5 ? 0x3ab870 : 0x3aa8b8 }); }
        else { chip(px - 0.2, 0.91, pz + 0.12, x); chip(px + 0.24, 0.91, pz + 0.2, x + 1); if (x === 6) { put(S, CYL, px, 1.12, pz - 0.1, 0.02, 0.46, 0.02, steel, 0, 0.3); put(G, CONE, px, 1.36, pz + 0.04, 0.15, 0.16, 0.15, 0xffe0a0); lamps.push({ x: px, y: 1.3, z: pz + 0.05, color: 0xffb050, s: 1.2 }); pools.push({ x: px, z: pz + 0.8, r: 1.9, color: 0xffa040 }); } if (x === 9) { put(S, CYL, px, 0.98, pz, 0.08, 0.18, 0.08, 0xd8d0c0); put(S, CYL, px + 0.3, 0.98, pz - 0.1, 0.03, 0.3, 0.03, 0xe0783a, 0, 0.8); } }
      }
      if (c === 'b') { put(S, BOX, px, 0.18, pz, 1, 0.3, 1, wood); put(S, BOX, px, 0.4, pz, 0.98, 0.18, 1, 0xd9d2c0); if (z === 4) put(S, BOX, px, 0.55, pz - 0.15, 0.78, 0.16, 0.42, 0xf0eadc, 0.1); else put(S, BOX, px, 0.51, pz + 0.05, 1, 0.07, 0.94, z === 5 ? 0x8a9aa8 : 0x76889a, 0.03); if (x === 2 && z === 5) chip(px, 0.58, pz, 3); if (z === 6) put(S, BOX, px, 0.35, pz + 0.48, 1.04, 0.7, 0.08, wood); }
      if (c === 's') { put(S, BOX, px, 1.1, pz - 0.1, 1, 2.2, 0.66, dark); for (let r = 0; r < 4; r++) { put(S, BOX, px, 0.2 + r * 0.52, pz + 0.06, 0.94, 0.05, 0.66, wood); for (let i = 0; i < 5; i++) put(S, BOX, px - 0.36 + i * 0.18, 0.4 + r * 0.52, pz + 0.24, 0.13, 0.26 + hash(x * 5 + i, r) * 0.12, 0.3, [0x9a3a34, 0x2f6a78, 0xc89a4a, 0x5a5a72, 0xd8ccb0][Math.floor(hash(x * 5 + i, r, 2) * 5)]); } }
      if (c === 'v') { put(S, BOX, px, 0.22, pz, 0.7, 0.44, 0.7, dark); screen(px, 0.78, pz, 0.6, 0.5, HALF, 0x9adfff); pools.push({ x: px + 1, z: pz, r: 1.2, color: 0x4a90b8 }); }
      if (c === 'j') { put(S, BOX, px, 0.95, pz, 0.86, 1.9, 0.94, 0x272d34); for (let r = 0; r < 6; r++) { put(S, BOX, px, 0.26 + r * 0.29, pz + 0.48, 0.74, 0.2, 0.03, steel); for (let i = 0; i < 4; i++) { put(G, BOX, px - 0.26 + i * 0.12, 0.26 + r * 0.29, pz + 0.5, 0.05, 0.05, 0.02, [0x6affa0, 0x4ad8ff, 0xffb04a][Math.floor(hash(r, i, x + z) * 3)]); put(G, BOX, px - 0.44, 0.26 + r * 0.29, pz - 0.3 + i * 0.18, 0.02, 0.05, 0.05, [0x6affa0, 0x4ad8ff, 0xffb04a][Math.floor(hash(r, i, z + 7) * 3)]); } } }
      if (c === 't') { put(S, BOX, px, 0.56, pz, 1.02, 0.09, 0.9, wood); for (const s of [-0.36, 0.36]) put(S, BOX, px + (x === 7 ? -0.4 : 0.4), 0.27, pz + s, 0.08, 0.54, 0.08, dark); if (x === 7) { chip(px - 0.1, 0.62, pz + 0.14, 1); chip(px + 0.2, 0.62, pz - 0.2, 2); } else { put(S, CYL, px + 0.2, 0.68, pz + 0.2, 0.07, 0.14, 0.07, 0xe8dcc0); put(S, BOX, px - 0.12, 0.62, pz - 0.1, 0.46, 0.02, 0.34, 0xe8e0cc, 0.3); } }
      if (c === 'c') { put(S, CYL, px, 0.46, pz, 0.24, 0.08, 0.24, 0x8a3a30); put(S, CYL, px, 0.24, pz, 0.05, 0.44, 0.05, steel); put(S, CYL, px, 0.04, pz, 0.22, 0.05, 0.22, steel); }
      if (c === 'q') { put(S, ROCK, px, 0.18, pz, 0.46, 0.26, 0.46, 0x8a3e52); put(S, ROCK, px + 0.14, 0.34, pz - 0.18, 0.24, 0.16, 0.24, 0x9c4a60); }
      if (c === 'i') { put(S, BOX, px, 0.24, pz + 0.1, 0.8, 0.42, 0.5, 0xb2382c); put(S, BOX, px, 0.62, pz - 0.16, 0.8, 0.06, 0.5, 0xb2382c, 0, -1.1); for (let i = 0; i < 4; i++) put(S, BOX, px - 0.26 + i * 0.17, 0.52, pz + 0.12, 0.05, 0.24, 0.05, i % 2 ? steel : 0xe0a03a, 0, 0.2 * i); }
      if (c === 'x') { const k = hash(x, z) * 0.5 - 0.2; put(S, BOX, px, 0.27, pz, 0.74, 0.54, 0.66, 0x9a7044, k); put(S, BOX, px, 0.55, pz, 0.12, 0.02, 0.67, 0xd8c08a, k); if (z !== 10) { put(S, BOX, px + 0.05, 0.72, pz, 0.5, 0.34, 0.46, 0x86603a, -k); } else put(S, BOX, px, 0.68, pz, 0.5, 0.22, 0.3, 0x4c5a50, k + 0.4); }
      if (c === 'L') { put(S, CYL, px, 0.05, pz, 0.2, 0.08, 0.2, dark); put(S, CYL, px, 0.75, pz, 0.03, 1.4, 0.03, dark); put(G, CONE, px, 1.56, pz, 0.25, 0.32, 0.25, 0xffc880); lamps.push({ x: px, y: 1.5, z: pz, color: 0xffa850, s: 1.1 }); pools.push({ x: px + 0.3, z: pz + 0.5, r: 2.0, color: 0xffa050 }); }
    });
    const neon = signMesh(neonTexture('NO SLEEP', '#38f0e0'), 2.2, 0.55, { transparent: true }); neon.position.set(X(12.45), 2.62, Z(1.06));
    // his spider drone: it circles the table and stops to look at things
    const D = new Merge(), E = new Merge(); put(D, ROCK, 0, 0, 0, 0.17, 0.12, 0.17, 0x39434c); for (let i = 0; i < 6; i++) { const a = i * 1.047; put(D, BOX, Math.cos(a) * 0.24, -0.02, Math.sin(a) * 0.24, 0.2, 0.03, 0.03, 0x707c86, -a, 0, null, 0.5); put(D, BOX, Math.cos(a) * 0.36, -0.13, Math.sin(a) * 0.36, 0.03, 0.2, 0.03, 0x707c86, -a); } put(E, BOX, 0, 0.02, 0.15, 0.13, 0.07, 0.06, 0x50e8ff);
    const bot = new THREE.Group(); bot.add(D.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), E.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
    const city = R.done([pane('street', 6, 1.85, X(0.9), 1.76, wz, HALF), neon, bot]);
    return { ...city, anim(t) { const k = t * 0.32 + Math.sin(t * 0.9) * 0.5; bot.position.set(X(8) + Math.cos(k) * 1.9, 1.0 + Math.sin(t * 2.3) * 0.08, Z(7.5) + Math.sin(k) * 1.25); bot.rotation.y = -k; } };
  }

  /* ---- the hideout: peeling grey-olive plaster, cold light through bars, one warm lamp ---- */
  function hideout(zone, grid) {
    const win = (x, z) => x === 0 && z >= 4 && z <= 5, plaster = 0x7e8070, under = 0x8a5844, wood = 0x5e4632, dark = 0x33281f, iron = 0x2b2c2c;
    const R = shell(zone, grid, { wall: plaster, wall2: 0x5e6154, trim: 0x474438, low: 0x5b5a4e, void: 0x090a0a, door: 0x55422f, door2: 0x453524, tall: 2.8, floor: planks([0x5a4a3a, 0x524335, 0x4a3c30, 0x615040]) }, win), { S, G, X, Z, lamps, pools } = R;
    // the window: brick sill, bars, a cold patch on the floor
    put(S, BOX, X(0.5), 0.6, Z(5), 1, 1.2, 2, plaster); put(S, BOX, X(0.5), 2.55, Z(5), 1, 0.5, 2, plaster); put(S, BOX, X(0.56), 1.22, Z(5), 1, 0.08, 2.06, 0x474438); for (let i = 0; i < 7; i++) put(S, BOX, X(0.98), 1.76, Z(4.12 + i * 0.29), 0.05, 1.1, 0.05, iron); put(S, BOX, X(0.98), 1.76, Z(5), 0.06, 0.06, 2, iron);
    pools.push({ x: X(2.7), z: Z(5), r: 2.3, color: 0x86a4ac }, { x: X(3.1), z: Z(5.1), r: 1.2, color: 0x9ab8c0 }); lamps.push({ x: X(1), y: 1.75, z: Z(5), color: 0xa8c8d0, s: 1.4 });
    // where the plaster fell off: bricks; cracks, stains and the pipes along the wall
    const patch = (x, y, n) => { for (let i = 0; i < n; i++) put(S, BOX, X(x) + ((i % 4) - 1.5) * 0.27 + (i & 4 ? 0.12 : 0), y - Math.floor(i / 4) * 0.14, Z(1.02), 0.24, 0.11, 0.04, [under, 0x7a4c3a, 0x966250][i % 3]); };
    patch(4, 2.1, 11); patch(7.6, 0.95, 7); patch(11, 1.9, 6); for (let i = 0; i < 9; i++) put(S, BOX, X(1.02), 1.5 - Math.floor(i / 3) * 0.14, Z(7.6 + (i % 3) * 0.27), 0.04, 0.11, 0.24, [under, 0x7a4c3a][i % 2]);
    for (const [x, y, l, r] of [[6.1, 2.2, 0.7, 0.5], [6.4, 1.8, 0.5, -0.6], [6.2, 1.45, 0.45, 0.35], [2.4, 2.3, 0.6, -0.4], [8.3, 2.35, 0.5, 0.8]]) put(S, BOX, X(x), y, Z(1.01), 0.025, l, 0.02, 0x3a3a32, 0, 0, null, r);
    for (const [y, r] of [[2.62, 0.08], [2.42, 0.05]]) put(S, CYL, X(6.4), y, Z(1.16), r, 10.6, r, 0x6d5a48, 0, 0, null, HALF); put(S, CYL, X(3.05), 1.5, Z(1.16), 0.05, 2.2, 0.05, 0x6d5a48);
    for (const [x, z, w, d] of [[7.5, 6.5, 1.7, 1.2], [4.2, 3.4, 1.2, 0.8], [9.4, 4.4, 0.9, 0.7]]) put(S, CYL, X(x), 0.008, Z(z), w / 2, 0.012, d / 2, 0x3f352b); put(S, CYL, X(7.7), 0.018, Z(6.7), 0.6, 0.01, 0.42, 0x6f8a90);
    R.each((c, px, pz, x, z) => {
      if (c === 'b') { put(S, BOX, px + 0.02, 0.1, pz, 0.96, 0.2, 1, 0xb9b19c); put(S, BOX, px + 0.02, 0.2, pz, 0.98, 0.03, 0.04, 0x8d8672); if (z === 4) put(S, BOX, px, 0.27, pz - 0.18, 0.7, 0.14, 0.4, 0xd6cfba, 0.12); else put(S, BOX, px + 0.06, 0.23, pz + (z === 6 ? -0.05 : 0.08), 0.92, 0.08, z === 6 ? 0.8 : 0.84, 0x5c6a5e, z === 6 ? 0.1 : -0.05); }
      if (c === 'L') { put(S, BOX, px, 0.48, pz, 0.6, 0.06, 0.6, wood); for (const a of [-0.24, 0.24]) for (const b of [-0.24, 0.24]) put(S, BOX, px + a, 0.23, pz + b, 0.06, 0.46, 0.06, dark); put(S, CYL, px, 0.6, pz, 0.08, 0.2, 0.08, 0x7a5a2c); put(G, CONE, px, 0.84, pz, 0.2, 0.26, 0.2, 0xffd08a); lamps.push({ x: px, y: 0.85, z: pz, color: 0xffa048, s: 1.4 }); pools.push({ x: px + 0.5, z: pz, r: 2.5, color: 0xff9840 }, { x: px + 0.3, z: pz, r: 1.1, color: 0xffc070 }); }
      if (c === 'i') { put(S, BOX, px, 0.86, pz - 0.12, 0.72, 0.16, 0.56, 0xb8b8a8); put(S, BOX, px, 0.94, pz - 0.1, 0.52, 0.02, 0.38, 0x70756c); put(S, CYL, px, 0.4, pz - 0.2, 0.05, 0.8, 0.05, 0x6d5a48); put(S, CYL, px, 1.08, pz - 0.36, 0.03, 0.22, 0.03, 0x8a8672); put(S, BOX, px, 1.7, pz - 0.46, 0.46, 0.6, 0.04, dark); put(S, BOX, px, 1.7, pz - 0.44, 0.38, 0.52, 0.02, 0x8fa4a8); }
      if (c === 't') { put(S, BOX, px, 0.62, pz, 1.2, 0.07, 0.72, wood); for (const s of [-0.5, 0.5]) put(S, BOX, px + s, 0.3, pz, 0.08, 0.6, 0.6, dark); put(S, CYL, px - 0.3, 0.72, pz + 0.05, 0.07, 0.13, 0.07, 0xc8c0a8); put(S, BOX, px + 0.2, 0.67, pz, 0.4, 0.02, 0.28, 0xd8ccac, 0.2); }
      if (c === 'c') { put(S, BOX, px, 0.42, pz, 0.46, 0.06, 0.46, wood, 0.3); put(S, BOX, px - 0.02, 0.2, pz, 0.38, 0.4, 0.38, dark, 0.3); put(S, BOX, px + 0.06, 0.72, pz + 0.22, 0.46, 0.56, 0.06, wood, 0.3); put(S, BOX, px + 0.06, 0.78, pz + 0.24, 0.52, 0.5, 0.1, 0x4a4438, 0.3); }
      if (c === 'o') { put(S, CYL, px, 0.18, pz, 0.24, 0.36, 0.24, 0x7c8488); put(S, CYL, px, 0.36, pz, 0.26, 0.04, 0.26, 0x5a6266); put(G, CYL, px, 0.375, pz, 0.21, 0.02, 0.21, 0x7fa0a8); }
      if (c === 'x') { const k = hash(x, z) * 0.4; put(S, BOX, px, 0.3, pz, 0.74, 0.6, 0.7, 0x6b5236, k); put(S, BOX, px, 0.46, pz, 0.78, 0.08, 0.74, dark, k); if (z === 8 && x === 10) put(S, BOX, px, 0.8, pz, 0.6, 0.4, 0.56, 0x5e4830, -k); }
    });
    // boards leaning in the corner, and the leak over the bucket
    for (let i = 0; i < 3; i++) put(S, BOX, X(10.5 + i * 0.16), 0.95, Z(1.24 + i * 0.05), 0.2, 1.9, 0.06, [0x6b5236, 0x5a452e, 0x745a3c][i], 0, 0, null, 0.12 + i * 0.05);
    const drop = new THREE.Mesh(BOX, new THREE.MeshBasicMaterial({ color: 0xbfdce0 })); drop.scale.set(0.04, 0.12, 0.04);
    const city = R.done([pane('soot', 2, 1.1, X(0.9), 1.76, Z(5), HALF), drop]);
    return { ...city, anim(t) { const k = (t % 1.9) / 0.55; drop.visible = k < 1; drop.position.set(X(7.5), 2.8 - 2.4 * k * k, Z(6.5)); } };
  }

  /* ---- Cleo's palace: sandstone and gold, painted columns, still water, the city through the open north side ---- */
  const PAL = { stone: [0xdcbd8c, 0xd2b180, 0xe4c898, 0xc9a674], gold: 0xe8b83c, gold2: 0xb8842a, teal: 0x1f9a96, red: 0xb0402c, blue: 0x2a5a96, white: 0xf4ecd8, dark: 0x2a1c14 };
  function column(S, x, z, h = 3.5, r = 0.36) {   // lotus column: foot, painted bands, open flower on top
    put(S, CYL, x, 0.12, z, r + 0.18, 0.24, r + 0.18, PAL.stone[3]); put(S, CYL, x, h / 2, z, r, h, r, PAL.stone[0]);
    [[0.42, 0.3, PAL.teal], [0.62, 0.08, PAL.gold], [h * 0.52, 0.1, PAL.gold], [h * 0.52 + 0.2, 0.3, PAL.red], [h * 0.52 + 0.4, 0.1, PAL.gold], [h - 0.72, 0.22, PAL.blue], [h - 0.55, 0.08, PAL.gold]].forEach(([y, t, c]) => put(S, CYL, x, y, z, r + 0.035, t, r + 0.035, c));
    put(S, CONE, x, h - 0.2, z, r + 0.3, 0.6, r + 0.3, PAL.teal, 0, Math.PI); put(S, BOX, x, h + 0.14, z, r * 2 + 0.4, 0.16, r * 2 + 0.4, PAL.gold);
  }
  function palace(zone, grid) {
    const open = (x, z) => z === 0 && x > 0, { stone, gold, gold2, teal, red, blue, white, dark } = PAL;
    const R = shell(zone, grid, { wall: 0xcfa974, wall2: 0xb98f5c, trim: 0xe0b040, low: 0xc09a66, void: 0x2c1a14, door: dark, door2: dark, tall: 3.7, floor(S, x, z, px, pz, c) {
      if (c === '~') { put(S, BOX, px, -0.5, pz, 1, 0.1, 1, 0x1d6a72); return; }
      const d = (x + z) % 2; put(S, BOX, px, -0.27, pz, 0.985, 0.54, 0.985, stone[(d + Math.floor(hash(x, z) * 2) * 2) % 4]); if (!d && hash(x, z, 4) > 0.5 && c === '.') { put(S, BOX, px, 0.008, pz, 0.42, 0.012, 0.42, teal, 0.785); put(S, BOX, px, 0.012, pz, 0.22, 0.012, 0.22, gold, 0.785); }
    } }, open), { S, G, X, Z, lamps, pools } = R;
    // north side: open to the city, a low rail between the columns and a painted beam over them
    put(S, BOX, 0, 0.3, Z(0.5), 26, 0.6, 1, 0xc09a66); put(S, BOX, 0, 0.64, Z(0.5), 26, 0.1, 1.1, 0xe0b040); put(S, BOX, 0, 3.84, Z(1.5), 26, 0.5, 0.9, 0xcfa974); put(S, BOX, 0, 4.12, Z(1.5), 26, 0.1, 1.1, 0xe0b040);
    for (let i = 0; i < 26; i++) put(S, BOX, X(i + 0.5), 3.84, Z(1.97), 0.46, 0.26, 0.04, [teal, red, blue, white][i % 4], 0, 0, null, 0.785);
    // west wall: painted figures in bands between the columns
    for (let z = 2; z < 19; z++) { put(S, BOX, X(1.03), 3.0, Z(z + 0.5), 0.05, 0.3, 0.86, z % 2 ? teal : blue); put(S, BOX, X(1.04), 1.05, Z(z + 0.5), 0.05, 0.12, 1, gold2); if (z % 5 && z % 5 !== 4) { const c = [white, red, teal, gold2][z % 4]; put(S, BOX, X(1.05), 1.75, Z(z + 0.5), 0.05, 0.78, 0.26, c); put(S, CYL, X(1.05), 2.32, Z(z + 0.5), 0.14, 0.06, 0.14, dark, 0, 0, null, HALF); put(S, BOX, X(1.06), 1.95, Z(z + 0.72), 0.04, 0.09, 0.42, dark, 0, 0.5); put(S, BOX, X(1.05), 2.5, Z(z + 0.5), 0.05, 0.06, 0.34, gold); } }
    // throne: two plinths, golden lions for arms, a sun disc behind the head
    const tx = X(13), tz = Z(9.4);
    for (const [w, d, y, c] of [[6.0, 6.0, 0.035, 0xb98f5c]]) put(S, BOX, tx, y, Z(10), w, 0.07, d, c);
    put(S, BOX, tx, 0.2, Z(9.5), 4, 0.36, 3, white); put(S, BOX, tx, 0.39, Z(9.5), 4.06, 0.05, 3.06, gold); put(S, BOX, tx, 0.56, tz - 0.05, 2.9, 0.34, 2.1, white); put(S, BOX, tx, 0.74, tz - 0.05, 2.96, 0.05, 2.16, gold);
    for (let i = 0; i < 3; i++) put(S, BOX, tx, 0.1 + i * 0.13, Z(11.2) - i * 0.24, 1.7, 0.2 + i * 0.1, 0.3, i % 2 ? gold : white);
    put(S, BOX, tx, 1.05, tz, 1.2, 0.6, 1.0, gold); put(S, BOX, tx, 1.39, tz + 0.06, 1.0, 0.12, 0.86, 0x1f7a86); put(S, BOX, tx, 2.05, tz - 0.48, 1.3, 1.9, 0.2, gold); put(S, BOX, tx, 1.98, tz - 0.36, 0.98, 1.3, 0.06, 0x1f7a86); put(S, BOX, tx, 2.98, tz - 0.48, 1.6, 0.16, 0.26, gold2);
    for (const s of [-1, 1]) { put(S, BOX, tx + s * 0.68, 1.3, tz + 0.02, 0.22, 0.98, 1.1, gold2); put(S, BOX, tx + s * 0.68, 1.86, tz + 0.04, 0.3, 0.14, 1.16, gold); put(S, ROCK, tx + s * 0.68, 2.02, tz + 0.56, 0.24, 0.27, 0.22, gold); put(S, BOX, tx + s * 0.68, 0.92, tz + 0.6, 0.26, 0.26, 0.4, gold); for (let i = 0; i < 4; i++) put(S, BOX, tx + s * (0.86 + i * 0.27), 2.34 + i * 0.2, tz - 0.52, 0.26, 1.25 - i * 0.14, 0.07, [teal, blue, red, gold][i], 0, 0, null, -s * (0.3 + i * 0.16)); }
    put(S, CYL, tx, 3.5, tz - 0.5, 0.5, 0.12, 0.5, gold2, 0, HALF); put(G, CYL, tx, 3.5, tz - 0.44, 0.38, 0.1, 0.38, 0xffd868, 0, HALF); lamps.push({ x: tx, y: 3.5, z: tz - 0.3, color: 0xffc850, s: 1.5 }); pools.push({ x: tx, z: Z(10.4), r: 4.0, color: 0xffc860 });
    // sun falling in from the open side
    for (const x of [4.5, 8.5, 17.5, 21.5]) pools.push({ x: X(x), z: Z(3.4), r: 2.1, color: 0xffd48a });
    const leaf = (px, pz, y, n, len, c) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + px; put(S, BOX, px + Math.cos(a) * len * 0.42, y - 0.02, pz + Math.sin(a) * len * 0.42, len, 0.05, 0.24, c[i % 2], -a, 0, null, -0.45); } };
    R.each((c, px, pz, x, z) => {
      if (c === 'C') { column(S, px, pz, z > 1 && x > 1 ? 3.3 : 3.6); }
      if (c === '=' ) { put(S, BOX, px, 0.02, pz, 1, 0.03, 1, white); put(S, BOX, px + (x === 12 ? 0.12 : -0.12), 0.036, pz, 0.76, 0.01, 1, 0x1f7a86); put(S, BOX, px + (x === 12 ? -0.36 : 0.36), 0.04, pz, 0.09, 0.012, 1, gold); if (z % 2) put(S, BOX, X(13), 0.044, pz, 0.4, 0.012, 0.4, gold, 0.785); }
      if (c === '~') {
        const e = (dx, dz) => cellAt(grid, x + dx, z + dz) !== '~'; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (e(dx, dz)) { put(S, BOX, px + dx * 0.44, 0.04, pz + dz * 0.44, dx ? 0.2 : 1.1, 0.16, dz ? 0.2 : 1.1, white); put(S, BOX, px + dx * 0.33, -0.2, pz + dz * 0.33, dx ? 0.1 : 1, 0.34, dz ? 0.1 : 1, teal); }
        if (hash(x, z, 6) > 0.62) { put(S, CYL, px + 0.1, -0.13, pz, 0.24, 0.03, 0.24, 0x3f8a4a); if (hash(x, z, 7) > 0.4) { put(S, CONE, px + 0.1, -0.02, pz, 0.12, 0.2, 0.12, 0xf0a8c0, 0, Math.PI); put(G, BOX, px + 0.1, 0.07, pz, 0.06, 0.06, 0.06, 0xffe08a, 0.7); } }
      }
      if (c === 'A') {   // a jackal guard in gold and black, spear at its side
        put(S, BOX, px, 0.16, pz, 0.86, 0.32, 0.86, white); put(S, BOX, px, 0.34, pz, 0.9, 0.05, 0.9, gold); for (const s of [-0.13, 0.13]) put(S, BOX, px + s, 0.68, pz, 0.17, 0.66, 0.2, dark); put(S, CONE, px, 0.98, pz, 0.32, 0.6, 0.26, gold); put(S, BOX, px, 1.42, pz, 0.5, 0.56, 0.28, dark); put(S, BOX, px, 1.62, pz + 0.02, 0.56, 0.16, 0.34, gold); for (const s of [-0.33, 0.33]) put(S, BOX, px + s, 1.34, pz, 0.12, 0.64, 0.16, dark);
        put(S, BOX, px, 1.9, pz, 0.26, 0.32, 0.28, dark); put(S, BOX, px, 1.86, pz + 0.24, 0.13, 0.13, 0.3, dark); for (const s of [-0.09, 0.09]) { put(S, CONE, px + s, 2.2, pz - 0.04, 0.07, 0.36, 0.06, dark); put(G, BOX, px + s * 0.8, 1.96, pz + 0.15, 0.05, 0.04, 0.02, 0x60f0e0); } put(S, CYL, px + 0.42, 1.3, pz + 0.1, 0.03, 2.2, 0.03, gold2); put(S, CONE, px + 0.42, 2.5, pz + 0.1, 0.08, 0.34, 0.08, gold);
      }
      if (c === 'L') { put(S, CYL, px, 0.36, pz, 0.12, 0.72, 0.12, gold2); put(S, CONE, px, 0.82, pz, 0.4, 0.36, 0.4, gold, 0, Math.PI); for (const [a, b, h, k] of [[0, 0, 0.62, 0xff7a1c], [0.17, 0.08, 0.4, 0xff5a14], [-0.15, 0.1, 0.44, 0xff6a18], [0.02, -0.17, 0.42, 0xff5a14], [0.02, 0.17, 0.3, 0xffe070]]) put(G, CONE, px + a, 0.98 + h / 2, pz + b, 0.11, h, 0.11, k); lamps.push({ x: px, y: 1.2, z: pz, color: 0xff9a30, s: 1.5 }); pools.push({ x: px, z: pz, r: 2.3, color: 0xffa040 }); }
      if (c === 'O') { put(S, BOX, px, 0.24, pz, 0.82, 0.48, 0.82, white); put(S, BOX, px, 0.4, pz, 0.88, 0.1, 0.88, teal); put(S, CYL, px, 1.1, pz, 0.1, 1.5, 0.1, 0x8a6238); leaf(px, pz, 1.95, 8, 1.05, [0x4a8a3a, 0x3a7030]); }
      if (c === 'y') { for (const [a, b, h, k] of [[-0.18, 0, 0.9, 0xb86a3c], [0.22, 0.12, 0.66, 0x2a7a88]]) { put(S, CYL, px + a, h * 0.4, pz + b, 0.2, h * 0.8, 0.2, k); put(S, CYL, px + a, h * 0.6, pz + b, 0.21, 0.07, 0.21, gold); put(S, CYL, px + a, h * 0.92, pz + b, 0.11, 0.18, 0.11, k); } }
      if (c === 't') { put(S, BOX, px, 0.44, pz, 1.02, 0.1, 0.8, gold2); put(S, BOX, px + (x === 12 ? -0.36 : 0.36), 0.2, pz, 0.16, 0.4, 0.6, white); if (x === 12) { put(S, CYL, px, 0.54, pz, 0.3, 0.08, 0.3, gold); for (let i = 0; i < 5; i++) put(S, ROCK, px + Math.cos(i * 1.3) * 0.15, 0.64, pz + Math.sin(i * 1.3) * 0.15, 0.09, 0.09, 0.09, [0x8a2f5a, 0xe07a2a, 0x7a9a30][i % 3]); } else { put(S, CYL, px + 0.1, 0.66, pz, 0.1, 0.34, 0.1, 0x2a7a88); put(S, CYL, px - 0.2, 0.58, pz + 0.1, 0.06, 0.16, 0.06, gold); } }
    });
    const water = new THREE.MeshBasicMaterial({ color: 0x38c4c0, transparent: true, opacity: 0.5, depthWrite: false }), pool = [4.99, 20.99].map((x) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 7.6), water); m.rotation.x = -HALF; m.position.set(X(x), -0.16, Z(11)); return m; });
    const city = R.done([pane('khemet', 25, 3.2, 0.5, 2.2, Z(0.3)), ...pool]);
    return { ...city, anim(t) { water.opacity = 0.5 + 0.08 * Math.sin(t * 1.1); water.color.setHSL(0.49, 0.56, 0.5 + 0.05 * Math.sin(t * 0.8)); } };
  }

  /* ---- Therma's war room: rain on the glass, screens, and the whole city glowing on the table ---- */
  function warroom(zone, grid) {
    const win = (x, z) => x === 0 && z > 0, steel = 0x3f4f66, dark = 0x1a2433, pale = 0x8fa4bc;
    const R = shell(zone, grid, { wall: 0x33445c, wall2: 0x28374c, trim: 0x1c2838, low: 0x2c3b50, void: 0x050910, door: 0x54687e, door2: 0x42566c, tall: 3.5, floor(S, x, z, px, pz) { put(S, BOX, px, -0.27, pz, 0.985, 0.54, 0.985, [0x35445a, 0x303f54, 0x3a4a60][(x * 2 + z) % 3]); } }, win), { S, G, X, Z, lamps, pools } = R;
    // window front: floor to ceiling, slim posts, a light strip along the floor
    put(S, BOX, X(0.5), 0.1, Z(7), 1, 0.2, 13, steel); put(S, BOX, X(0.5), 3.46, Z(7), 1, 0.16, 13, 0x1c2838); for (let i = 0; i <= 6; i++) put(S, BOX, X(0.98), 1.78, Z(1 + i * 2), 0.1, 3.3, 0.12, dark); put(S, BOX, X(0.98), 2.5, Z(7), 0.06, 0.06, 12, dark); put(G, BOX, X(1.06), 0.23, Z(7), 0.06, 0.05, 12, 0x6ad0ff);
    pools.push({ x: X(2.4), z: Z(4), r: 2.6, color: 0x4a88c0 }, { x: X(2.4), z: Z(10), r: 2.6, color: 0x4a88c0 });
    for (let i = 0; i < 18; i++) put(G, BOX, X(1.5 + i), 0.23, Z(1.03), 0.9, 0.04, 0.04, 0x4ab0e8);
    // the map: streets of light, blocks, the river, three marks
    const M = new Merge(), hx = X(10), hz = Z(7.5);
    put(S, BOX, hx, 0.36, hz, 7.4, 0.72, 2.5, dark); put(S, BOX, hx, 0.78, hz, 8, 0.14, 3, steel); put(G, BOX, hx, 0.86, hz, 7.7, 0.03, 2.7, 0x0c3a5e); put(G, BOX, hx, 0.09, hz, 7.5, 0.05, 2.6, 0x3aa8e8);
    for (let i = 0; i < 22; i++) for (let j = 0; j < 8; j++) { const h = 0.06 + hash(i, j, 5) ** 3 * 0.85, x = hx - 3.6 + i * 0.342, z = hz - 1.15 + j * 0.33; if (Math.abs(x - hx - 2.1 - Math.sin(j) * 0.18) < 0.24 || hash(i, j, 8) < 0.12) continue; put(M, BOX, x, 0.88 + h / 2, z, 0.23, h, 0.21, hash(i, j, 9) > 0.93 ? 0x9a6a2a : [0x145a8a, 0x1a74a8, 0x10486e][(i + j) % 3]); put(M, BOX, x, 0.88 + h, z, 0.23, 0.02, 0.21, 0x5ad0ff); }
    for (let j = 0; j < 8; j++) put(G, BOX, hx + 2.1 + Math.sin(j) * 0.18, 0.885, hz - 1.15 + j * 0.33, 0.36, 0.02, 0.34, 0x2a7ac8);
    for (const [x, z, c] of [[-2.2, 0.3, 0xff5a4a], [0.4, -0.6, 0xffd060], [1.2, 0.7, 0x70ffc0]]) { put(G, CONE, hx + x, 1.72, hz + z, 0.1, 0.2, 0.1, c, 0, Math.PI); put(G, CYL, hx + x, 1.3, hz + z, 0.012, 0.7, 0.012, c); }
    lamps.push({ x: hx - 2, y: 1.2, z: hz, color: 0x4ac0ff, s: 1.8 }, { x: hx + 2, y: 1.2, z: hz, color: 0x4ac0ff, s: 1.8 }); pools.push({ x: hx - 2.4, z: hz, r: 4.2, color: 0x3a98d8 }, { x: hx + 2.4, z: hz, r: 4.2, color: 0x3a98d8 });
    for (const [x, z, k] of [[7.0, 6.35, 0.2], [10.6, 8.7, -0.3], [12.4, 6.4, 0.1]]) put(S, BOX, X(x), 0.87, Z(z), 0.36, 0.02, 0.26, 0xe8ecf0, k);
    R.each((c, px, pz, x, z) => {
      if (c === 'k') { put(S, BOX, px, 0.74, pz + 0.06, 1.02, 0.08, 0.82, steel); put(S, BOX, px, 0.36, pz - 0.2, 1, 0.7, 0.3, dark); put(S, BOX, px, 1.12, pz - 0.16, 0.8, 0.5, 0.06, 0x10161f); put(G, BOX, px, 1.12, pz - 0.12, 0.72, 0.42, 0.02, [0x1a6a9a, 0x1f8a8a, 0x2a4a9a][x % 3]); for (let i = 0; i < 3; i++) put(G, BOX, px - 0.14 + hash(x, i) * 0.16, 1.24 - i * 0.12, pz - 0.105, 0.24 + hash(x, i, 2) * 0.2, 0.035, 0.01, [0x9ae8ff, 0xffd880, 0xff8a70][(x + i) % 3]); put(S, BOX, px, 0.8, pz + 0.26, 0.5, 0.03, 0.2, 0x10161f); }
      if (c === 'c') { const a = x === 4 ? HALF : z === 5 ? 0 : Math.PI, s = Math.sin(a), k = Math.cos(a), big = x === 4, h = big ? 1.1 : 0.7; put(S, CYL, px, 0.05, pz, 0.26, 0.06, 0.26, pale); put(S, CYL, px, 0.24, pz, 0.04, 0.4, 0.04, pale); put(S, BOX, px, 0.48, pz, 0.56, 0.12, 0.54, big ? 0xe8edf2 : 0x141a24, a); put(S, BOX, px - s * 0.26, 0.5 + h / 2, pz - k * 0.26, 0.56, h, 0.1, big ? 0xe8edf2 : 0x141a24, a); }
      if (c === 's') { put(S, BOX, px, 0.5, pz, 0.84, 1, 1, steel); put(S, BOX, px, 1.02, pz, 0.9, 0.06, 1.02, pale); if (z === 1) { put(S, CYL, px, 1.2, pz, 0.14, 0.32, 0.14, 0x10161f); put(G, BOX, px, 1.2, pz + 0.15, 0.06, 0.05, 0.02, 0xff7a4a); } else for (let i = 0; i < 3; i++) put(S, BOX, px, 1.1 + i * 0.07, pz, 0.42, 0.06, 0.56, [0xe8ecf0, 0xc8a24a, 0x7a92b0][i], i * 0.3); }
      if (c === 'O') { put(S, CONE, px, 0.3, pz, 0.36, 0.7, 0.36, 0xc8d0d8, 0, Math.PI); put(S, CYL, px, 0.6, pz, 0.3, 0.06, 0.3, 0x3a2c20); for (let i = 0; i < 9; i++) { const a = i * 0.698; put(S, BOX, px + Math.cos(a) * 0.2, 0.98 + (i % 3) * 0.14, pz + Math.sin(a) * 0.2, 0.6, 0.04, 0.2, i % 2 ? 0x3f8a58 : 0x2f6e46, -a, 0, null, 0.75); } }
      if (c === 'x') { put(S, BOX, px, 0.6, pz, 0.06, 1.2, 0.06, pale); put(S, BOX, px, 1.3, pz, 0.06, 0.94, 1.5, 0xe8ecf0); for (let i = 0; i < 4; i++) put(S, BOX, px - 0.04, 1.55 - i * 0.16, pz + (hash(i, 2) - 0.5) * 0.4, 0.02, 0.04, 0.7, i % 2 ? 0xc8483a : 0x2a4a7a); }
    });
    const wall = (map, x, y, w, h) => { put(S, BOX, X(x), y, Z(1.04), w + 0.14, h + 0.14, 0.08, 0x0c1118); const m = signMesh(map, w, h); m.position.set(X(x), y, Z(1.1)); return m; };
    const holo = M.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    const city = R.done([pane('towers', 12, 3.2, X(0.9), 1.8, Z(7), HALF), wall(boardTexture('directive'), 9.5, 2.5, 5.2, 1.56), wall(viewTexture('plan', 2.6, 1.5), 4.6, 2.5, 2.6, 1.5), wall(boardTexture('exchange'), 13.5, 2.5, 2, 1.5), holo]);
    return { ...city, anim(t) { holo.material.opacity = 0.82 + 0.12 * Math.sin(t * 1.4) + (Math.sin(t * 0.7) > 0.985 ? -0.4 : 0); } };
  }

  const radar = (o) => ({ '#': '#2c2830', W: '#2c2830', '.': '#4a4238', '=': '#5a6a70', G: '#d8b060', g: '#d8b060', k: '#7a9a90', c: '#5a4030', s: '#6a5a48', t: '#8a6a44', x: '#7a5c3e', L: '#ffb060', b: '#a8a08c', ...o });
  return {
    bar: { ...BAR_ROOM_LOOK, build: barRoom({ shell, planks, pane, put, BOX, CYL, CONE, ROCK, hash }), radar: radar(BAR_RADAR) },
    sushi: { ...BAR_ROOM_LOOK, ...SUSHI_LOOK, build: sushiRoom({ shell, planks, pane, put, BOX, CYL, CONE, ROCK, hash }), radar: radar(BAR_RADAR) },   // v2.185
    techroom: { build: techroom, isoFog: [90, 160], clear: 0x0b0a16, fog: 0x120f1a, hemi: [0xffdcb0, 0x4a3c48, 1.75], amb: [0x86707c, 1.1], sun: [0xffd0a0, 1.05], sunPos: [6, 13, 9], particles: { color: 0xffd8a0, fall: 0.08, opacity: 0.3, size: 0.025 }, radar: radar({ j: '#4ad8ff', v: '#9adfff', i: '#b2382c', q: '#8a3e52' }) },
    hideout: { build: hideout, isoFog: [90, 160], clear: 0x0a0b0b, fog: 0x101211, hemi: [0xc0ccc8, 0x4a4036, 1.55], amb: [0x747876, 1.05], sun: [0xc4d4d8, 0.95], sunPos: [-7, 12, 7], particles: { color: 0xc8ccc0, fall: 0.06, opacity: 0.35, size: 0.025 }, radar: radar({ i: '#b8b8a8', o: '#7fa0a8' }) },
    palace: { build: palace, isoFog: [90, 160], clear: 0x3a2418, fog: 0x4a3222, hemi: [0xfff0d0, 0x7a5a3a, 1.45], amb: [0x8a7258, 0.75], sun: [0xffe0a8, 1.6], sunPos: [-9, 13, -3], particles: { color: 0xffe0a0, fall: -0.12, opacity: 0.6, size: 0.035 }, radar: radar({ '.': '#a88a5c', '~': '#2fb0b0', S: '#e0c080', E: '#ffd050', C: '#e8dcc0', A: '#2a1c14', O: '#4a8a3a', y: '#b86a3c', '=': '#1f7a86' }) },
    warroom: { build: warroom, isoFog: [90, 160], clear: 0x060a12, fog: 0x0a121e, hemi: [0xc0d6f4, 0x34404f, 1.75], amb: [0x6c7f9c, 1.1], sun: [0xc8dcff, 1.05], sunPos: [6, 14, 8], particles: { color: 0xa8d0ff, fall: 0.05, opacity: 0.25, size: 0.022 }, radar: radar({ '.': '#26344a', h: '#3fc0ff', k: '#3a7ab0', c: '#8fa4bc', s: '#5a6c84', O: '#3f8a58' }) }
  };
}

/* ------------------------------ the rooms as battlefields ------------------------------ */
const T0 = { Water: 0x2f7a80, Forest: 0x5a6a48, Lava: 0x7a3a2a, Ice: 0x9cc8e6 };
export const ROOM_LOOKS = {
  bar: BAR_LOOK,
  techroom: {
    bg: 'radial-gradient(80% 60% at 50% 34%,#3c2a3a 0%,#1a1426 58%,#08060e 100%)', keepBg: true,
    hemi: [0xffe0b8, 0x342a3a, 1.4], key: [0xffdcb0, 2.2], fill: [0xffa04a, 26], fillY: 2.4, rim: [0x4ad8f0, 1.3], fog: [0x15101e, 20, 54], fogExp: [0x15101e, 0.011],
    tiles: { ...T0, Plains: 0x80593a }, frame: true, frameColor: 0x46321f, baseColor: 0x241a14, edge: 0x140e0a, stone: 0x9a7044, floor: 0x1a1420
  },
  hideout: {
    bg: 'radial-gradient(80% 60% at 50% 34%,#3a403c 0%,#1c201e 58%,#080908 100%)', keepBg: true,
    hemi: [0xc4d0cc, 0x322c24, 1.3], key: [0xd4e0e0, 1.9], fill: [0xff9a40, 22], fillY: 1.8, rim: [0xa8c8d0, 1.0], fog: [0x141716, 20, 54], fogExp: [0x141716, 0.012],
    tiles: { ...T0, Plains: 0x6a5846, Water: 0x4a6468 }, frame: true, frameColor: 0x474438, baseColor: 0x201d18, edge: 0x100e0b, stone: 0x7e8070, floor: 0x161817
  },
  palace: {
    bg: 'linear-gradient(180deg,#5a78a4 0%,#eab07a 48%,#8a5a38 100%)', keepBg: true,
    hemi: [0xfff0d4, 0x7a5a3c, 1.55], key: [0xffe8bc, 2.8], fill: [0xffb050, 24], fillY: 2.6, rim: [0xffe0a0, 0.9], fog: [0xc89a6a, 24, 66], fogExp: [0xc0946a, 0.007],
    tiles: { ...T0, Plains: 0xd6b684, Water: 0x2aa0a0 }, frame: true, frameColor: 0xc8982e, baseColor: 0x8a6844, edge: 0x4a3420, stone: 0xdcbd8c, floor: 0x7a5a3a
  },
  warroom: {
    bg: 'radial-gradient(80% 60% at 50% 34%,#1e3450 0%,#0c1828 58%,#04080f 100%)', keepBg: true,
    hemi: [0xc0d8f4, 0x1e2836, 1.4], key: [0xdce8ff, 2.2], fill: [0x3aa8f0, 30], fillY: 2.0, rim: [0x6ad0ff, 1.2], fog: [0x0a1420, 20, 56], fogExp: [0x0a1420, 0.01],
    tiles: { ...T0, Plains: 0x46586f }, frame: true, frameColor: 0x1c2838, baseColor: 0x121a26, edge: 0x0a1018, stone: 0x7a8ca4, floor: 0x0e1622
  }
};
export const isRoom = (theme) => !!ROOM_LOOKS[theme];

// Classic 3D floors (the ink style paints its own, inkTiles.js GROUND)
export const roomTiles = (T) => {
  const { S, shade, blotches, grain, crack, ripples } = T;
  const boards = (wear) => (g, rnd, base) => { g.fillStyle = shade(base, -0.5); g.fillRect(0, 0, S, S); for (let i = 0; i < 4; i++) { g.fillStyle = shade(base, (rnd() - 0.5) * 0.26); g.fillRect(0, i * S / 4 + 2, S, S / 4 - 4); } blotches(g, rnd, 5, 'rgba(20,14,10,A)', wear); grain(g, rnd, 900, 0.09); };
  const slab = (inset) => (g, rnd, base) => { g.fillStyle = shade(base, -0.4); g.fillRect(0, 0, S, S); g.fillStyle = shade(base, (rnd() - 0.5) * 0.12); g.fillRect(4, 4, S - 8, S - 8); inset(g, rnd, base); blotches(g, rnd, 4, 'rgba(20,20,30,A)', 0.14); grain(g, rnd, 500, 0.05); };
  const wet = (g, rnd, base) => ripples(g, rnd, base);
  return {
    'techroom.Plains': boards(0.18), 'bar.Plains': boards(0.3), 'hideout.Plains': (g, rnd, base) => { boards(0.4)(g, rnd, base); crack(g, rnd, 60 + rnd() * 130, 60 + rnd() * 130, 5); }, 'hideout.Water': wet, 'palace.Water': wet,
    'palace.Plains': slab((g, rnd, base) => { g.save(); g.translate(S / 2, S / 2); g.rotate(Math.PI / 4); g.strokeStyle = shade(base, -0.22); g.lineWidth = 5; g.strokeRect(-S * 0.2, -S * 0.2, S * 0.4, S * 0.4); g.restore(); }),
    'warroom.Plains': slab((g, rnd, base) => { g.strokeStyle = shade(base, -0.2); g.lineWidth = 3; g.strokeRect(18, 18, S - 36, S - 36); })
  };
};

export function roomObstacle(kit, kind, theme, x, z) {
  const { M, MT, shared, glowSprite } = kit, g = new THREE.Group(), alt = (x * 7 + z * 3) % 2 === 0, tall = kind === 'Pillar'; let anim = null;
  const box = (w, h, d) => shared('g.rm.' + [w, h, d], () => new THREE.BoxGeometry(w, h, d)), cyl = (a, b, h, n = 12) => shared('g.rm.c' + [a, b, h, n], () => new THREE.CylinderGeometry(a, b, h, n));
  const mesh = (geo, mat, px, py, pz, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.y = ry; m.castShadow = true; g.add(m); return m; };
  const flat = (c, r = 0.8, m = 0) => shared('rm.' + c + r + m, () => M(c, r, m)), wood = (c) => shared('rm.w' + c, () => MT('wood', c, 0.85)), lit = (c, k = 1.3) => shared('rm.l' + c, () => M(c, 0.4, 0, c, k));
  if (theme === 'bar') {
    anim = barObstacle({ mesh, box, cyl, flat, wood, lit, glow: (c, w, h, op, px, py, pz, ph) => { const q = glowSprite(c, w, h, op); q.position.set(px, py, pz); g.add(q); return (t) => { q.material.opacity = op * (0.9 + 0.12 * Math.sin(t * 6 + ph) * Math.sin(t * 2.7)); }; } }, tall, alt, x, z);
  } else if (theme === 'techroom') {
    if (tall) { mesh(box(0.9, 2.0, 0.8), shared('rm.rack', () => MT('metal', 0x39434e, 0.6, 0.3)), 0, 1.0, 0); for (let i = 0; i < 5; i++) { mesh(box(0.72, 0.2, 0.04), flat(0x66727c), 0, 0.32 + i * 0.34, 0.41); mesh(box(0.05, 0.06, 0.02), lit([0x6affa0, 0x4ad8ff, 0xffb04a][(i + x) % 3]), 0.24 - (i % 3) * 0.12, 0.32 + i * 0.34, 0.44); } const h = glowSprite(0x4ad8ff, 1.3, 1.6, 0.35); h.position.set(0, 1.1, 0.5); g.add(h); const ph = x + z; anim = (t) => { h.material.opacity = 0.28 + 0.12 * Math.sin(t * 3 + ph); }; }
    else { mesh(box(1.1, 0.1, 0.8), wood(0x8a5e38), 0, 0.56, 0); for (const s of [-0.48, 0.48]) mesh(box(0.1, 0.52, 0.7), wood(0x4a3424), s, 0.26, 0); if (alt) { mesh(box(0.5, 0.42, 0.4), flat(0x56625a), -0.12, 0.82, -0.05); mesh(box(0.38, 0.28, 0.02), lit(0x3ad880, 0.9), -0.12, 0.83, 0.17); } else { mesh(box(0.4, 0.04, 0.3), flat(0x2c7a4c), -0.2, 0.63, 0.1, 0.3); mesh(cyl(0.03, 0.05, 0.4, 8), flat(0x59636b), 0.26, 0.8, -0.1); mesh(shared('g.rm.shade', () => new THREE.ConeGeometry(0.16, 0.18, 10)), lit(0xffc070), 0.26, 1.04, -0.02); const h = glowSprite(0xffa850, 1.1, 1.1, 0.5); h.position.set(0.26, 0.95, 0.1); g.add(h); } }
  } else if (theme === 'hideout') {
    if (tall) { const p = shared('rm.plaster', () => MT('sandstone', 0x86887a, 0.95)), b = shared('rm.brick', () => MT('brick', 0x8a5844, 0.95)); mesh(box(0.8, 1.2, 0.8), b, 0, 0.6, 0); mesh(box(0.88, 0.8, 0.88), p, 0, 1.6, 0); mesh(box(0.92, 0.3, 0.92), p, 0, 0.15, 0); mesh(cyl(0.05, 0.05, 1.9, 8), flat(0x6d5a48), 0.47, 1.0, 0.3); }
    else if (alt) { mesh(box(0.84, 0.56, 0.74), wood(0x74583a), 0, 0.28, 0, 0.15); mesh(box(0.5, 0.36, 0.46), wood(0x64492f), 0.05, 0.74, 0, -0.3); }
    else { mesh(box(0.7, 0.07, 0.7), wood(0x6b4f36), 0, 0.5, 0); for (const a of [-0.28, 0.28]) for (const b of [-0.28, 0.28]) mesh(box(0.07, 0.48, 0.07), wood(0x3f3024), a, 0.24, b); mesh(cyl(0.08, 0.1, 0.2, 10), flat(0x7a5a2c, 0.5, 0.3), 0, 0.63, 0); mesh(shared('g.rm.lsh', () => new THREE.ConeGeometry(0.22, 0.28, 12)), lit(0xffc070), 0, 0.87, 0); const h = glowSprite(0xff9a40, 2.1, 2.1, 0.55); h.position.set(0, 0.9, 0); g.add(h); const ph = x; anim = (t) => { h.material.opacity = 0.5 + 0.07 * Math.sin(t * 7 + ph) * Math.sin(t * 2.7); }; }
  } else if (theme === 'palace') {
    const st = shared('rm.sand', () => MT('sandstone', 0xe4c898, 0.85)), gold = shared('rm.gold', () => M(0xf0bc44, 0.35, 0.6, 0x5a3606, 0.5)), white = flat(0xf4ecd8, 0.7), teal = flat(0x1f9a96, 0.6), red = flat(0xb0402c), blue = flat(0x2a5a96);
    if (tall && x >= 4 && x <= 5 && z >= 4 && z <= 5) {   // one throne over the four middle tiles; the first tile carries all of it (1.35 = one tile, models.js TS)
      if (x !== 4 || z !== 4) return { obj: g, anim };
      const c = 0.675; mesh(box(2.6, 0.34, 2.6), white, c, 0.17, c); mesh(box(2.66, 0.06, 2.66), gold, c, 0.36, c); mesh(box(1.9, 0.3, 1.7), white, c, 0.53, c - 0.2); mesh(box(1.94, 0.05, 1.74), gold, c, 0.7, c - 0.2);
      mesh(box(1.1, 0.52, 0.94), gold, c, 0.98, c - 0.2); mesh(box(0.92, 0.12, 0.8), teal, c, 1.28, c - 0.14); mesh(box(1.2, 1.8, 0.2), gold, c, 1.9, c - 0.68); mesh(box(0.88, 1.16, 0.06), teal, c, 1.86, c - 0.56); mesh(box(0.8, 0.16, 0.5), white, c, 0.44, c + 0.9);
      for (const s of [-1, 1]) { mesh(box(0.22, 0.9, 1.0), gold, c + s * 0.62, 1.18, c - 0.16); mesh(shared('g.rm.lion', () => new THREE.DodecahedronGeometry(0.22, 0)), gold, c + s * 0.62, 1.78, c + 0.34); [teal, blue, red].forEach((m, i) => { const w = mesh(box(0.26, 1.15 - i * 0.14, 0.08), m, c + s * (0.8 + i * 0.27), 2.12 + i * 0.2, c - 0.72); w.rotation.z = -s * (0.3 + i * 0.17); }); }
      mesh(cyl(0.46, 0.46, 0.1, 20), lit(0xffc040, 0.9), c, 3.16, c - 0.68).rotation.x = Math.PI / 2; const h = glowSprite(0xffc850, 1.9, 1.9, 0.3); h.position.set(c, 3.16, c - 0.9); g.add(h); anim = (t) => { h.material.opacity = 0.24 + 0.08 * Math.sin(t * 1.3); };
    } else if (tall) { mesh(cyl(0.5, 0.54, 0.22), st, 0, 0.11, 0); mesh(cyl(0.34, 0.36, 2.5), st, 0, 1.4, 0); [[0.5, 0.24, teal], [0.68, 0.07, gold], [1.4, 0.26, red], [1.58, 0.07, gold], [2.15, 0.2, blue]].forEach(([y, h, m]) => mesh(cyl(0.385, 0.385, h), m, 0, y, 0)); mesh(cyl(0.58, 0.34, 0.42), teal, 0, 2.62, 0); mesh(box(1.0, 0.16, 1.0), gold, 0, 2.9, 0); }
    else { mesh(cyl(0.1, 0.24, 0.5), gold, 0, 0.25, 0); mesh(cyl(0.42, 0.14, 0.26), gold, 0, 0.6, 0); mesh(shared('g.rm.fire', () => new THREE.ConeGeometry(0.22, 0.5, 8)), lit(0xff7a1c, 0.75), 0, 0.92, 0); const h = glowSprite(0xff9a30, 1.7, 1.9, 0.6); h.position.y = 1.0; g.add(h); const ph = x * 2 + z; anim = (t) => { h.material.opacity = 0.5 + 0.2 * Math.sin(t * 9 + ph) * Math.sin(t * 4.1 + ph); }; }
  } else {
    if (tall) { mesh(box(0.5, 2.2, 0.5), shared('rm.pil', () => MT('metal', 0x40526a, 0.6, 0.3)), 0, 1.1, -0.1); mesh(box(1.0, 0.66, 0.1), flat(0x0c1118), 0, 1.6, 0.2); mesh(box(0.9, 0.56, 0.02), lit(alt ? 0x1f7ab0 : 0x9a2a2a, 0.9), 0, 1.6, 0.26); for (let i = 0; i < 3; i++) mesh(box(0.5 - i * 0.12, 0.05, 0.02), lit(0xa8ecff), -0.12, 1.74 - i * 0.14, 0.28); mesh(box(0.8, 0.12, 0.8), flat(0x1c2838), 0, 0.06, 0); }
    else if (x >= 3 && x <= 6 && z >= 4 && z <= 5) {   // the map table: eight tiles of the same glowing city
      mesh(box(1.2, 0.5, 1.2), flat(0x1a2433), 0, 0.25, 0); mesh(box(1.35, 0.1, 1.35), flat(0x43556e, 0.5), 0, 0.55, 0); mesh(box(1.29, 0.02, 1.29), lit(0x0c4a78, 0.8), 0, 0.61, 0);
      const h2 = (i) => Math.abs(Math.sin(i * 12.9 + x * 78.2 + z * 37.7)) % 1, top = lit(0x1f8ed0, 0.5), low = lit(0x145a8a, 0.5);
      for (let i = 0; i < 9; i++) { const h = [0.12, 0.2, 0.34, 0.5][Math.floor(h2(i) * h2(i + 9) * 4)]; mesh(box(0.27, h, 0.27), i % 2 ? low : top, -0.42 + (i % 3) * 0.42, 0.62 + h / 2, -0.42 + Math.floor(i / 3) * 0.42); }
      if (z === 4 && x % 2) { const h = glowSprite(0x3ab8ff, 3.4, 2.0, 0.35); h.position.set(0.67, 0.95, 0.67); g.add(h); anim = (t) => { h.material.opacity = 0.3 + 0.08 * Math.sin(t * 1.5 + x); }; }
    } else { mesh(box(1.0, 0.08, 0.76), flat(0x50647e, 0.5), 0, 0.56, 0); mesh(box(0.9, 0.52, 0.3), flat(0x1a2433), 0, 0.27, -0.16); mesh(box(0.7, 0.44, 0.06), flat(0x10161f), 0, 0.86, -0.12); mesh(box(0.62, 0.36, 0.02), lit(0x1f8aa0, 0.9), 0, 0.86, -0.08); }
  }
  return { obj: g, anim };
}

// Around the board: only the far wall stands, so nothing ever comes between you and the fight.
export function roomSurroundings(kit, theme, size, ts, look) {
  const { M, MT, boxes, glowSprite, particles } = kit, group = new THREE.Group(), anim = [], half = size * ts / 2, w = size * ts + 5, z = -half - 1.5, L = [], add = (list, mat) => group.add(boxes(list, mat));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M(look.floor, 0.95)); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.55; floor.receiveShadow = true; group.add(floor);
  const b = (x, y, dz, bw, h, d, r = 0) => ({ x, y, z: z + dz, w: bw, h, d, r }), glow = (c, x, y, dz, s, op = 0.6) => { const q = glowSprite(c, s, s, op); q.position.set(x, y, z + dz); group.add(q); return q; };
  const dust = (n, c, up) => { const q = particles(n, c, 0.07, half + 2, 4, (a, i, t, s, h) => { a[i * 3 + 1] = (s * 2 + t * up) % h; }, 0.45); group.add(q.pts); anim.push(q.anim); };
  if (theme === 'palace') {   // the open side over the city, columns all along it
    group.add(pane('khemet', +(w - 0.4).toFixed(2), 4.2, 0, 2.5, z - 0.5)); add([b(0, 0, -0.4, w, 1.1, 0.8)], MT('sandstone', 0xd2b180, 0.9)); add([b(0, 0.6, -0.4, w + 0.2, 0.14, 1), b(0, 5.0, 0, w + 0.4, 0.14, 1.3)], M(0xe8b83c, 0.4, 0.5)); add([b(0, 4.6, 0, w, 0.7, 1)], MT('sandstone', 0xdcbd8c, 0.9));
    const n = 6, st = [], tl = [], rd = [], bl = [], gd = []; for (let i = 0; i < n; i++) { const x = -w / 2 + 0.6 + i * (w - 1.2) / (n - 1); st.push(b(x, 2, 0, 0.8, 5, 0.8)); tl.push(b(x, 0.5, 0, 0.88, 0.5, 0.88), b(x, 4.1, 0, 1.1, 0.4, 1.1)); rd.push(b(x, 2.2, 0, 0.88, 0.4, 0.88)); bl.push(b(x, 3.5, 0, 0.88, 0.3, 0.88)); gd.push(b(x, 0.82, 0, 0.9, 0.1, 0.9), b(x, 2.46, 0, 0.9, 0.08, 0.9), b(x, 1.94, 0, 0.9, 0.08, 0.9), b(x, 3.7, 0, 0.9, 0.08, 0.9)); }
    add(st, MT('sandstone', 0xe4c898, 0.9)); add(tl, M(0x1f9a96, 0.7)); add(rd, M(0xb0402c, 0.8)); add(bl, M(0x2a5a96, 0.8)); add(gd, M(0xe8b83c, 0.4, 0.5));
    for (const s of [-1, 1]) { const f = glow(0xff9a30, s * (half + 1.2), 1.6, 1.4, 2.6, 0.7); add([b(s * (half + 1.2), 0.3, 1.4, 0.3, 1.6, 0.3), b(s * (half + 1.2), 1.15, 1.4, 0.8, 0.22, 0.8)], M(0xd8a030, 0.4, 0.5)); anim.push((t) => { f.material.opacity = 0.6 + 0.18 * Math.sin(t * 8 + s) * Math.sin(t * 3.9); }); }
    dust(50, 0xffe0a0, 0.12); return { group, anim };
  }
  if (theme === 'bar') { barSurroundings({ add, b, group, pane, glow, dust, MT, M, w, z, H: 4.6, y0: -0.5, top: 4.1, anim }); return { group, anim }; }
  const tech = theme === 'techroom', war = theme === 'warroom', H = war ? 5.2 : 4.4, ww = war ? w - 0.6 : tech ? w * 0.62 : 3.2, wh = war ? 4.2 : tech ? 2.5 : 1.7, wx = war ? 0 : tech ? -w * 0.14 : -half * 0.4, wy = war ? 2.1 : 2.2, y0 = -0.5, top = y0 + H;
  const wallM = war ? M(0x33445c, 0.8) : MT(tech ? 'sandstone' : 'sandstone', tech ? 0xb08347 : 0x86887a, 0.95), l = -w / 2, r = w / 2, a = wx - ww / 2, e = wx + ww / 2;
  const wall = [b((l + a) / 2, y0 + H / 2, 0, a - l, H, 0.4), b((e + r) / 2, y0 + H / 2, 0, r - e, H, 0.4), b(wx, (y0 + wy - wh / 2) / 2, 0, ww, wy - wh / 2 - y0, 0.4), b(wx, (top + wy + wh / 2) / 2, 0, ww, top - wy - wh / 2, 0.4)].filter((q) => q.w > 0.05 && q.h > 0.05);
  add(wall, wallM); group.add(pane(war ? 'towers' : tech ? 'street' : 'soot', +ww.toFixed(2), wh, wx, wy, z - 0.1));
  const bars = [], nb = war ? 7 : tech ? 4 : 8; for (let i = 0; i <= nb; i++) bars.push(b(a + i * ww / nb, wy, 0.16, war ? 0.12 : 0.08, wh, 0.1)); bars.push(b(wx, wy + (war ? wh * 0.25 : 0), 0.16, ww, 0.08, 0.08), b(0, y0 + 0.2, 0.24, w, 0.4, 0.1), b(0, top, 0, w + 0.2, 0.16, 0.6)); add(bars, M(war ? 0x141d2a : tech ? 0x3a281e : 0x2b2c2c, 0.8));
  if (tech) {
    const x = r - 1.5, sh = [], bk = []; for (let i = 0; i < 4; i++) { sh.push(b(x, 0.1 + i * 0.8, 0.5, 2.2, 0.08, 0.6)); for (let k = 0; k < 6; k++) bk.push(b(x - 0.9 + k * 0.35, 0.36 + i * 0.8, 0.5, 0.26, 0.3 + ((k * 7 + i * 3) % 4) * 0.08, 0.4)); } add(sh, MT('wood', 0x7a5232, 0.9)); add(bk, M(0x5c6a60, 0.8));
    const n = signMesh(neonTexture('NO SLEEP', '#38f0e0'), 2.6, 0.65, { transparent: true }); n.position.set(x, 3.4, z + 0.3); group.add(n); glow(0xff5ac8, wx - ww * 0.25, wy, 0.4, 3.4, 0.35); glow(0x38e8f0, wx + ww * 0.25, wy, 0.4, 3.4, 0.35); dust(24, 0xffd8a0, 0.08);
  } else if (war) {
    const s = signMesh(boardTexture('directive'), 4.6, 1.38); s.position.set(0, 3.5, z + 0.5); group.add(s); add([b(0, 3.5, 0.4, 4.8, 1.56, 0.12)], M(0x0c1118, 0.6)); add([b(0, y0 + 0.44, 0.3, w, 0.06, 0.08)], new THREE.MeshBasicMaterial({ color: 0x5ac8ff })); dust(20, 0xa8d0ff, 0.05);
  } else {
    const br = []; for (let i = 0; i < 26; i++) { const g2 = i % 2 ? 1 : -1, c = i < 13 ? half * 0.35 : r - 1; br.push(b(c + ((i % 5) - 2) * 0.42 + (Math.floor(i / 5) % 2) * 0.2, 1.2 + Math.floor((i % 13) / 4) * 0.22 + (i < 13 ? 0.9 : 0), 0.2, 0.38, 0.17, 0.06 + g2 * 0.01)); } add(br, MT('brick', 0x9a6450, 0.95));
    add([b(0, 3.5, 0.34, w, 0.16, 0.16), b(0, 3.2, 0.32, w, 0.09, 0.09)], M(0x6d5a48, 0.7, 0.2)); glow(0xb8d4d8, wx, wy, 0.4, 3.2, 0.35); dust(28, 0xc8ccc0, 0.05);
  }
  return { group, anim };
}
