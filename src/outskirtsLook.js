// How the Outskirts look (v2.179, outskirtsZone.js has the map): `outskirtsLooks` = the town you walk through (explore.js),
// OUTSKIRTS_LOOK / outskirtsTiles / outskirtsObstacle / outskirtsSurroundings = the same place as a battlefield (storyArenas.js).
// Night rain on concrete and rust in front, Therma City's towers and neon right behind the wall. No real brands.
import * as THREE_ from '../vendor/three.module.min.js';
import { boardTexture, neonTexture, signMesh } from './storySigns.js';

const C = {
  slab: 0x23272d, pave: [0x474d55, 0x4d535b, 0x424850, 0x515660], wet: 0x5f6f80, road: [0x2f343b, 0x333840, 0x2c3138], mud: [0x4a4238, 0x423b33, 0x51483c], water: [0x24404c, 0x2a4854, 0x203944],
  conc: 0x646c76, concD: 0x4d545d, iron: 0x24282d, steel: 0x7a8590, rust: [0x8a4e34, 0x7a4430, 0x96603c], box: [0x8a4634, 0x3d6470, 0xa07c3a, 0x4e6048, 0x5a5470], warm: 0xffc070, dark: 0x141a22, wood: 0x6a4e38, tower: [0x1f2a3c, 0x253248, 0x1a2434, 0x2b3850]
};

export function outskirtsLooks({ THREE, Merge, put, BOX, CYL, CONE, ROCK, QUAD, PRISM, hash, finishCity, cellAt }) {
  const HALF = Math.PI / 2;
  function build(zone, grid, open = new Set()) {
    const S = new Merge(), G = new Merge(), group = new THREE.Group(), lamps = [], pools = [], smoke = [], W = zone.w, H = zone.h, fixed = open.has('er:lights');
    const X = (x) => x - W / 2, Z = (z) => z - H / 2, at = (x, z) => cellAt(grid, x, z);
    const light = (x, y, z, r = 1.8, color = 0xffa850, s = 1) => { lamps.push({ x, y, z, color, s }); if (r) pools.push({ x, z, r, color }); };
    const has = (x, z, c) => at(x, z) === c;

    /* ground, road, drain, bridges */
    put(S, BOX, 0, -1.2, 0, 90, 0.3, 90, 0x12161b);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5);
      if (c === '~' || c === '=') {
        put(S, BOX, px, -0.85, pz, 1, 0.3, 1, C.water[Math.floor(h * 3)]); if (h > 0.5) put(S, BOX, px + h - 0.75, -0.69, pz, 0.6, 0.01, 0.04, 0x6fa0b0);
        if (z === 19) put(S, BOX, px, -0.35, pz - 0.47, 1, 0.8, 0.12, C.concD); if (z === 20) put(S, BOX, px, -0.35, pz + 0.47, 1, 0.8, 0.12, C.concD);
        if (c === '=') {
          const main = x >= 15 && x <= 18; put(S, BOX, px, -0.04, pz, 1, 0.12, 1, main ? C.road[(x + z) % 3] : [0x6a5a48, 0x5e4f3f][x % 2]);
          if (!main) for (let i = 0; i < 4; i++) put(S, BOX, px, 0.03, pz - 0.375 + i * 0.25, 1, 0.02, 0.21, [0x74624e, 0x66563f, 0x6e5c46][(i + z) % 3]);
          for (const d of [-1, 1]) if (has(x + d, z, '~')) { put(S, BOX, px + d * 0.46, 0.5, pz, 0.06, 0.07, 1, C.rust[0]); put(S, BOX, px + d * 0.46, 0.25, pz, 0.07, 0.5, 0.07, C.iron); }
        } else if (z === 19 && h > 0.86) { put(S, CYL, px, -0.42, pz - 0.36, 0.22, 0.2, 0.22, C.iron, 0, HALF); }
        continue;
      }
      if (c === '#') continue;
      put(S, BOX, px, -0.3, pz, 1, 0.6, 1, C.slab);
      if (c === 'r') { put(S, QUAD, px, 0.012, pz, 1, 1, 1, C.road[Math.floor(h * 3)]); if (x === 16 && z % 3 !== 0 && z > 4) put(S, QUAD, px + 0.5, 0.018, pz, 0.1, 1, 0.8, 0x9a8a4a); if (h > 0.88) put(S, QUAD, px, 0.02, pz, 0.9, 1, 0.55, C.wet); continue; }
      const dirt = c === 'D' || c === 'q' || c === 'j' || (z > 20 && h > 0.45);
      for (let i = 0; i < 4; i++) { const r = hash(x * 2 + (i % 2), z * 2 + (i >> 1), 1); put(S, QUAD, px + (i % 2) * 0.5 - 0.25, 0.012, pz + (i >> 1) * 0.5 - 0.25, 0.47, 1, 0.47, dirt ? C.mud[Math.floor(r * 3)] : C.pave[Math.floor(r * 4)]); }
      if (h > 0.9 && c === '.') put(S, QUAD, px, 0.018, pz, 0.8, 1, 0.5, C.wet);
    }
    for (const s of [0, 1]) put(S, BOX, X(s ? 19 : 15), 0.05, Z(11), 0.12, 0.1, 16, C.conc);

    /* Therma City's wall and the gate */
    const T = 5.2, wall = (x0, x1) => { const w = x1 - x0, cx = X((x0 + x1) / 2); put(S, BOX, cx, T / 2, Z(1.5), w, T, 3, C.conc); put(S, BOX, cx, 0.4, Z(1.56), w, 0.8, 3.06, C.concD); put(S, BOX, cx, T + 0.1, Z(1.5), w, 0.24, 3.2, C.concD); put(G, BOX, cx, T - 0.32, Z(3.03), w, 0.07, 0.05, 0x59d8ff); };
    wall(-3, 15); wall(19, 37);
    for (let x = -2; x < 37; x += 3) if (x < 14 || x > 19) { put(S, BOX, X(x + 0.2), T / 2 - 0.2, Z(3.08), 0.5, T - 0.4, 0.3, C.concD); put(S, BOX, X(x + 1.7), 2.2, Z(3.02), 1.9, 0.05, 0.03, C.concD); if (hash(x, 4) > 0.4) for (let i = 0; i < 3; i++) put(S, BOX, X(x + 1.1 + i * 0.5), 1.3 + hash(x, i) * 0.7, Z(3.03), 0.34, 0.46, 0.02, [0xc8bfa8, 0xb8a070, 0x8a9aa8, 0xa84a3a][Math.floor(hash(x, i, 5) * 4)], 0, 0, null, (hash(i, x) - 0.5) * 0.2); }
    for (const s of [15, 19]) { put(S, BOX, X(s), T / 2 + 0.6, Z(1.7), 0.9, T + 1.2, 3.4, 0x454c56); put(G, BOX, X(s), T + 1.24, Z(3.2), 0.5, 0.1, 0.4, 0xff5a4a); lamps.push({ x: X(s), y: T + 1.3, z: Z(3.3), color: 0xff4a3a, s: 1.4 }); put(G, BOX, X(s), 2.0, Z(3.42), 0.12, 2.6, 0.04, 0x59d8ff); light(X(s), 1.6, Z(3.7), 2.4, 0x5ac8ff); }
    put(S, BOX, X(17), T - 0.1, Z(1.6), 3.4, 1.8, 3.1, 0x4a525c); put(S, BOX, X(17), 1.9, Z(2.2), 3.2, 3.8, 0.3, 0x2a3038);
    for (let i = 0; i < 4; i++) put(S, BOX, X(15.85 + i * 0.77), 1.9, Z(2.4), 0.7, 3.6, 0.08, i % 2 ? 0x3a424c : 0x343b44); for (let i = 0; i < 7; i++) put(S, BOX, X(15.7 + i * 0.44), 0.42, Z(2.47), 0.2, 0.7, 0.02, i % 2 ? 0x1a1d20 : 0xd8a830, 0, 0, null, 0.5);
    put(G, BOX, X(17), 1.9, Z(2.46), 0.05, 3.5, 0.03, 0xbfeaff); pools.push({ x: X(17), z: Z(3.7), r: 2.6, color: 0x8ad8ff });
    const extra = [], sign = (map, x, y, z, w, h, o = {}, ry = 0) => { const m = signMesh(map, w, h, o); m.position.set(x, y, z); m.rotation.y = ry; extra.push(m); return m; };
    sign(neonTexture('SOUTH GATE', '#7fe8ff'), X(17), T + 0.1, Z(3.2), 3.3, 0.82, { transparent: true });
    put(S, BOX, X(8), 3.5, Z(3.08), 4.9, 1.7, 0.12, C.iron); sign(boardTexture('directive'), X(8), 3.5, Z(3.16), 4.7, 1.41); put(S, BOX, X(30.9), 4.0, Z(3.08), 2.9, 1.1, 0.12, C.iron); sign(boardTexture('exchange'), X(30.9), 4.0, Z(3.16), 2.7, 0.95);
    // the city behind it: towers, windows, neon
    for (let i = 0; i < 26; i++) {
      const row = i % 2, x = -6 + i * 1.85 + hash(i, 1), z = -2.2 - row * 4 - hash(i, 2) * 2, h = 7 + row * 4 + hash(i, 3) * 6 + (Math.abs(x - 17) < 5 ? 3 : 0), w = 2 + hash(i, 4) * 1.2; put(S, BOX, X(x), h / 2, Z(z), w, h, 2.4, C.tower[i % 4]);
      const zf = Z(z) + 1.22; for (let y = T + 0.9; y < h - 0.4; y += 0.72) for (let k = 0; k < 4; k++) if (hash(i * 7 + k, y * 3, 2) > 0.5) put(G, BOX, X(x) - w * 0.36 + k * w * 0.24, y, zf, w * 0.15, 0.3, 0.03, [0xffdf9a, 0xbfe6ff, 0xffb870][Math.floor(hash(k, i, y) * 3)]);
      if (hash(i, 6) > 0.52) { const c = hash(i, 7) > 0.5 ? 0xff4ac0 : 0x3ae8f0; put(G, BOX, X(x) + w * 0.44, h * 0.72, zf + 0.02, 0.1, h * 0.34, 0.05, c); lamps.push({ x: X(x) + w * 0.44, y: h * 0.72, z: zf + 0.2, color: c, s: 1.6 }); }
      if (row && hash(i, 8) > 0.4) { put(S, BOX, X(x), h + 0.9, Z(z), 0.06, 1.8, 0.06, C.iron); lamps.push({ x: X(x), y: h + 1.8, z: Z(z), color: 0xff4a4a, s: 0.9 }); }
    }

    /* a shipping container: ribbed box with doors; `lit` = somebody lives in it */
    const container = (cx, y, cz, w, h, d, k, lit) => {
      const col = C.box[k % 5], long = w >= d; put(S, BOX, cx, y + h / 2, cz, w, h, d, col); for (const t of [0.05, h - 0.05]) put(S, BOX, cx, y + t, cz, w + 0.06, 0.1, d + 0.06, C.iron);
      const n = Math.round((long ? w : d) / 0.34); for (let i = 1; i < n; i++) { const o = -0.5 + i / n; if (long) put(S, BOX, cx + o * w, y + h / 2, cz + d / 2 + 0.015, 0.07, h - 0.2, 0.04, C.iron); else put(S, BOX, cx + w / 2 + 0.015, y + h / 2, cz + o * d, 0.04, h - 0.2, 0.07, C.iron); }
      if (!lit) return; const q = (o, yy, ww, hh, m, c) => (long ? put(m, BOX, cx + o * w, y + yy, cz + d / 2 + 0.05, ww, hh, 0.05, c) : put(m, BOX, cx + w / 2 + 0.05, y + yy, cz + o * d, 0.05, hh, ww, c));
      q(-0.24, h * 0.56, 0.72, 0.5, S, C.iron); q(-0.24, h * 0.56, 0.6, 0.38, G, k % 3 ? 0xffc27a : 0xff9ac0); q(0.24, 0.52, 0.5, 1.0, S, 0x2e2a28);
    };
    for (let z = 3, k = 0; z < 25; k++) { const d = Math.min(4, 25 - z), n = 2 + (hash(k, 2) > 0.45 ? 1 : 0); for (let i = 0; i < n; i++) container(X(1) - i * 0.08, i * 1.4, Z(z + d / 2), 2, 1.36, d - 0.1, k * 2 + i, hash(k, i) > 0.35); z += d; }
    for (const [x0, z0, x1, z1, c] of zone.rects) if (c === 'c') {
      const w = x1 - x0 + 1, d = z1 - z0 + 1, cx = X(x0 + w / 2), cz = Z(z0 + d / 2), k = x0 + z0; container(cx, 0.12, cz, w - 0.1, 1.5, d - 0.3, k, true); for (const a of [-0.4, 0.4]) put(S, BOX, cx + a * w, 0.06, cz, 0.3, 0.12, d - 0.4, C.concD);
      put(S, BOX, cx - w * 0.2, 1.78, cz, w * 0.5, 0.05, d * 0.9, k % 2 ? 0x4a6a8a : 0x6a7a4a, 0, 0.05); for (let i = 0; i < 3; i++) put(S, CYL, cx + w * 0.2 + i * 0.26, 1.72, cz + 0.2, 0.1, 0.2, 0.1, 0x8a5a3a); for (let i = 0; i < 3; i++) put(S, ROCK, cx + w * 0.2 + i * 0.26, 1.9, cz + 0.2, 0.15, 0.14, 0.15, 0x4a7a48);
      put(S, CYL, cx + w * 0.38, 2.0, cz - 0.4, 0.06, 0.7, 0.06, C.iron); smoke.push([cx + w * 0.38, 2.36, cz - 0.4, 1.1]); light(cx - w * 0.24, 0.9, cz + d / 2 + 0.3, 1.5, k % 3 ? 0xffa850 : 0xff7ab0);
    }

    /* the bar: brick, one warm window, the only neon on this side of the wall */
    {
      const cx = X(25), cz = Z(5), h = 3.2, zf = Z(7); put(S, BOX, cx, h / 2, cz, 8, h, 4, 0x6e4238); put(S, BOX, cx, 0.24, cz, 8.08, 0.48, 4.08, 0x3c302c); put(S, BOX, cx, h + 0.08, cz, 8.2, 0.2, 4.2, 0x3a3230);
      for (let i = 0; i < 34; i++) put(S, BOX, X(21.3 + hash(i, 41) * 7.4), 0.7 + hash(i, 42) * 2.2, zf + 0.01, 0.34, 0.12, 0.03, [0x7e5044, 0x5e362c, 0x8a5c4a][i % 3]);
      put(S, BOX, X(24.5), 1.0, zf + 0.03, 1.1, 2.0, 0.1, 0x2c211c); put(S, BOX, X(24.5), 0.95, zf + 0.09, 0.84, 1.8, 0.05, 0x7a2f2c); put(G, BOX, X(24.5), 1.45, zf + 0.12, 0.4, 0.4, 0.03, 0xffb860); put(S, BOX, X(24.5), 0.05, zf + 0.35, 1.4, 0.1, 0.7, C.conc);
      for (const wx of [22.5, 27.2]) { put(S, BOX, X(wx), 1.4, zf + 0.03, 1.8, 1.1, 0.08, 0x2c211c); put(G, BOX, X(wx), 1.4, zf + 0.07, 1.64, 0.94, 0.04, 0xf09a48); for (let i = 0; i < 3; i++) put(S, BOX, X(wx - 0.5 + i * 0.5), 1.4, zf + 0.1, 0.05, 0.94, 0.03, 0x2c211c); put(S, ROCK, X(wx - 0.24), 1.1, zf + 0.09, 0.2, 0.3, 0.03, 0x4a2a20); light(X(wx), 1.3, zf + 0.5, 2.0, 0xff9a48); }
      put(S, BOX, X(24.5), 2.32, zf + 0.5, 2.2, 0.08, 1.0, 0x8a2f34, 0, 0.18); light(X(24.5), 2.4, zf + 0.7, 2.4, 0xff5ac0, 1.3);
      sign(neonTexture('OFF HOURS', '#ff6ad0'), X(24.5), 2.86, zf + 0.16, 3.6, 0.9, { transparent: true }); put(S, BOX, X(24.5), 2.86, zf + 0.06, 3.7, 0.86, 0.08, 0x181418);
      put(S, CYL, X(27.6), h + 0.75, Z(4.2), 0.55, 1.2, 0.55, 0x5a4a3c); put(S, CONE, X(27.6), h + 1.5, Z(4.2), 0.62, 0.4, 0.62, 0x3c332c); put(S, BOX, X(22.6), h + 0.4, Z(4.4), 1.1, 0.6, 0.9, C.steel); put(S, CYL, X(22.6), h + 0.72, Z(4.4), 0.34, 0.06, 0.34, C.iron); smoke.push([X(22.6), h + 0.76, Z(4.4)]); put(S, CYL, X(21.2), 1.7, zf + 0.08, 0.06, 3.3, 0.06, C.rust[1]);
    }

    /* street things, cell by cell */
    const stall = (x0, z0, w, d, roof) => { const cx = X(x0 + w / 2), cz = Z(z0 + d / 2); put(S, BOX, cx, 0.42, cz, w - 0.1, 0.84, d - 0.2, 0x5a4636); put(S, BOX, cx, 0.88, cz, w, 0.08, d - 0.1, 0x7a624a); for (const a of [-0.5, 0.5]) for (const b of [-0.5, 0.5]) put(S, CYL, cx + a * (w - 0.1), 1.1, cz + b * (d - 0.1), 0.04, 2.2, 0.04, C.iron); put(S, BOX, cx, 2.22, cz, w + 0.4, 0.07, d + 0.5, roof, 0, 0.12); return [cx, cz]; };
    const flames = [];
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), px = X(x + 0.5), pz = Z(z + 0.5), h = hash(x, z, 3);
      if (c === 'W') { put(S, BOX, px, 0.3, pz, 1, 0.6, 1, C.concD); put(S, BOX, px, 0.64, pz, 1.04, 0.1, 1.04, C.conc); }
      if (c === 'k' && !has(x - 1, z, 'k') && !has(x, z - 1, 'k')) { const cx = X(x + 1), cz = Z(z + 1); put(S, BOX, cx, 1.05, cz, 1.8, 2.1, 1.7, 0x50606c); put(S, BOX, cx, 2.16, cz, 2.1, 0.14, 2.0, C.iron); put(G, BOX, cx - 0.1, 1.42, cz + 0.87, 1.3, 0.62, 0.04, 0xbfe6ff); put(S, BOX, cx - 0.1, 1.06, cz + 0.95, 1.5, 0.07, 0.24, C.steel); put(G, BOX, cx + 0.92, 1.4, cz, 0.04, 0.6, 1.1, 0xbfe6ff); light(cx, 1.4, cz + 1.2, 2.2, 0x9ad4ff); sign(neonTexture('410', '#ffb040'), cx, 2.6, cz + 0.8, 1.2, 0.6, { transparent: true }); }
      if (c === 'B') { put(S, BOX, px, 0.62, pz, 1, 0.14, 0.1, (x % 2) ? 0xd8a830 : 0xc8ccd0); put(S, BOX, px, 0.3, pz, 1, 0.07, 0.07, C.steel); put(S, BOX, px - 0.46, 0.36, pz, 0.08, 0.72, 0.36, C.steel); }
      if (c === 'F') { const v = has(x, z - 1, 'F') || has(x, z + 1, 'F'), u = has(x - 1, z, 'F') || has(x + 1, z, 'F'); put(S, CYL, px, 0.8, pz, 0.05, 1.6, 0.05, C.steel);
        for (const [on, w, d] of [[u, 1, 0.03], [v, 0.03, 1]]) if (on) { for (const y of [0.12, 0.8, 1.5]) put(S, BOX, px, y, pz, w, 0.035, d, C.steel); for (let i = 0; i < 5; i++) put(S, BOX, px + (w > d ? -0.4 + i * 0.2 : 0), 0.8, pz + (w > d ? 0 : -0.4 + i * 0.2), 0.02, 1.4, 0.02, 0x5a646e); if (h > 0.72) put(S, BOX, px, 0.7, pz, w * 0.9 + 0.02, 1.1, d * 0.9 + 0.02, C.rust[Math.floor(h * 30) % 3]); } }
      if (c === 'q') { for (let i = 0; i < 7; i++) put(S, i % 3 ? BOX : CYL, px + (hash(x, i) - 0.5) * 0.7, 0.14 + i * 0.12, pz + (hash(z, i, 2) - 0.5) * 0.7, 0.34 + hash(i, x) * 0.3, 0.16, 0.3 + hash(i, z) * 0.3, [C.rust[0], C.steel, C.rust[2], 0x4a545e, 0x3d6470][i % 5], hash(i, x, z) * 3, 0.3, null, 0.2); }
      if (c === 'j' && !has(x - 1, z, 'j')) { const cx = X(x + 1), col = x % 2 ? 0x5a6a72 : 0x8a5a38; put(S, BOX, cx, 0.36, pz, 1.86, 0.36, 0.84, col); put(S, BOX, cx - 0.1, 0.68, pz, 1.0, 0.34, 0.74, col); put(S, BOX, cx - 0.1, 0.7, pz, 1.03, 0.22, 0.77, C.dark); for (const a of [-0.6, 0.6]) for (const b of [-0.4, 0.4]) put(S, CYL, cx + a, 0.16, pz + b, 0.18, 0.1, 0.18, 0x16181a, 0, HALF); put(S, BOX, cx + 0.72, 0.56, pz, 0.4, 0.04, 0.8, col, 0, 0, null, 0.5); }
      if (c === 'f') { put(S, CYL, px, 0.34, pz, 0.27, 0.68, 0.27, C.rust[1]); put(S, CYL, px, 0.5, pz, 0.285, 0.05, 0.285, C.iron); put(G, CONE, px, 0.86, pz, 0.2, 0.46, 0.2, 0xff8a2a); put(G, CONE, px, 0.82, pz, 0.11, 0.3, 0.11, 0xffe08a); light(px, 0.9, pz, 2.6, 0xff8a3a, 1.5); flames.push(lamps[lamps.length - 1]); }
      if (c === 'e' && !has(x - 1, z, 'e')) { const w = has(x + 1, z, 'e') ? 2 : 1, cx = X(x + w / 2); put(S, PRISM, cx, 0.02, pz, w - 0.06, 1.05, 1.1, [0x4a6a8a, 0x8a6a3a, 0x5a7a5a][x % 3]); put(S, BOX, cx + (w - 0.06) / 2, 0.3, pz, 0.03, 0.56, 0.4, C.dark); }
      if (c === 'y') { put(S, CYL, px, 2.1, pz, 0.08, 4.2, 0.08, 0x4a3a2c); for (const y of [3.9, 3.5]) put(S, BOX, px, y, pz, 1.1, 0.08, 0.08, 0x4a3a2c); put(S, CYL, px + 0.2, 3.0, pz, 0.17, 0.5, 0.17, C.steel); }
      if (c === 'L') { const on = fixed || z < 10; put(S, CYL, px, 1.45, pz, 0.05, 2.9, 0.05, C.iron); put(S, BOX, px, 2.9, pz + 0.2, 0.1, 0.07, 0.55, C.iron); put(on ? G : S, BOX, px, 2.83, pz + 0.36, 0.22, 0.07, 0.3, on ? 0xfff0c8 : 0x4a5058); if (on) { light(px, 2.8, pz + 0.4, 0, 0xffd890, 1.2); pools.push({ x: px, z: pz + 0.5, r: 2.7, color: 0xffc878 }); } }
      if (c === 'b') { put(S, CYL, px, 0.38, pz, 0.28, 0.76, 0.28, h > 0.5 ? 0x3d6470 : C.rust[2]); put(S, CYL, px, 0.38, pz, 0.295, 0.05, 0.295, C.iron); }
      if (c === 'x') { put(S, BOX, px, 0.32, pz, 0.72, 0.64, 0.7, C.wood, h * 0.5); put(S, BOX, px, 0.32, pz, 0.75, 0.09, 0.73, 0x4e3a2a, h * 0.5); if (h > 0.5) put(S, BOX, px, 0.8, pz, 0.46, 0.34, 0.46, 0x80603f, -h); }
    }
    { const [cx, cz] = stall(9, 9, 3, 2, 0x8a6a2e); for (let i = 0; i < 8; i++) put(i % 3 ? S : G, ROCK, cx - 1.2 + i * 0.34, 1.02, cz + 0.4 - (i % 2) * 0.5, 0.13, 0.13, 0.13, [0x6affc0, 0xb04a3a, 0x4a7aa0, 0xffd06a][i % 4]); light(cx, 1.9, cz + 0.8, 2.2, 0xffb050); put(G, BOX, cx, 1.95, cz + 1, 0.2, 0.26, 0.2, 0xffd890); }
    { const [cx, cz] = stall(20, 13, 1, 3, 0xa03a34); for (const b of [-0.8, 0.1]) { put(S, CYL, cx, 1.05, cz + b, 0.24, 0.3, 0.24, C.steel); put(S, CYL, cx, 1.21, cz + b, 0.2, 0.02, 0.2, 0xe0b070); } for (let i = 0; i < 3; i++) { put(G, ROCK, cx + 0.62, 1.9, cz - 1 + i, 0.15, 0.19, 0.15, 0xff5a3a); lamps.push({ x: cx + 0.62, y: 1.9, z: cz - 1 + i, color: 0xff6a3a, s: 1 }); } pools.push({ x: cx + 1, z: cz, r: 2.2, color: 0xff8a50 }); }
    /* the lines: wires from pole to pole with bulbs on them; dark until the fuse boxes are back on */
    const line = (a, b, y0, y1, bulbs) => { const n = 9, dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) / n; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 0.7; put(S, BOX, X(a[0] + dx * u), y, Z(a[1] + dz * u), L + 0.05, 0.025, 0.025, 0x16181c, Math.atan2(-dz, dx)); if (bulbs) { put(fixed ? G : S, ROCK, X(a[0] + dx * u), y - 0.1, Z(a[1] + dz * u), 0.075, 0.09, 0.075, fixed ? [0xffd880, 0xff9a6a, 0x8ae8ff][i % 3] : 0x3a4048); if (fixed && i % 2 === 0) lamps.push({ x: X(a[0] + dx * u), y: y - 0.1, z: Z(a[1] + dz * u), color: 0xffc070, s: 0.9 }); if (fixed && i % 3 === 1) pools.push({ x: X(a[0] + dx * u), z: Z(a[1] + dz * u), r: 1.7, color: 0xffb060 }); } } };
    line([2.5, 17.5], [7.5, 14.5], 3.9, 3.9, true); line([7.5, 14.5], [20.5, 11.5], 3.9, 3.9, true); line([20.5, 11.5], [26, 6.8], 3.9, 3.3, true); line([20.5, 11.5], [31.5, 22.5], 3.5, 3.9); line([14.5, 22.5], [19.5, 22.5], 2.9, 2.9, true); line([14.5, 17.5], [19.5, 17.5], 2.9, 2.9, true);
    for (const s of (zone.errands || []).flatMap((e) => (e.id === 'lights' ? e.steps[0].spots : []))) { const x = X(s.x), z = Z(s.z) - 0.42; put(S, BOX, x, 0.45, z, 0.1, 0.9, 0.1, C.iron); put(S, BOX, x, 1.05, z, 0.5, 0.62, 0.24, 0x6a7a5a); put(S, BOX, x, 1.05, z + 0.13, 0.4, 0.5, 0.02, 0x4a5a42); const on = fixed || open.has('er:' + s.id); put(G, BOX, x + 0.12, 1.24, z + 0.15, 0.08, 0.08, 0.02, on ? 0x5aff8a : 0xff4a3a); lamps.push({ x: x + 0.12, y: 1.24, z: z + 0.2, color: on ? 0x5aff8a : 0xff4a3a, s: 0.7 }); }
    /* the hills road goes on past the low wall */
    for (let i = 0; i < 5; i++) put(S, BOX, X(17) + i * i * 0.12, -0.12 - i * 0.1, Z(27.5 + i * 3), 4, 0.1, 3.1, C.road[i % 3], 0.04 * i);

    group.add(S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })), ...extra);
    return Object.assign(finishCity(group, lamps, pools), { smoke });   // stove pipes and the bar's kitchen (inkLife.js)
  }
  return {
    outskirts: { build, clear: 0x121822, fog: 0x18202c, hemi: [0xa8bcd8, 0x3a3230, 1.45], amb: [0x4a5464, 0.75], sun: [0xc4d4f4, 1.2], sunPos: [-6, 14, 9],
      particles: { color: 0xa8c4e0, fall: 8, opacity: 0.45, size: 0.035 },
      radar: { '#': '#2a3242', W: '#2a3242', '~': '#2f6a7a', '=': '#8a7a5a', '.': '#4c545e', r: '#343a42', D: '#5a4e40', F: '#7a8590', c: '#a06a3c', T: '#e0a040', a: '#c84a3c', k: '#8ac8f0', B: '#c8a040', q: '#8a5a3c', j: '#6a7a82', f: '#ff9a40', L: '#ffd890', e: '#5a7a9a' } }
  };
}

/* ------------------------------ as a battlefield ------------------------------ */
export const OUTSKIRTS_LOOK = {
  bg: 'linear-gradient(180deg,#0c1422 0%,#24344e 42%,#4a4a62 66%,#141a24 100%)', keepBg: true,
  hemi: [0xa8c0e0, 0x3a3230, 1.4], key: [0xd4e2ff, 2.3], fill: [0xff9a50, 26], fillY: 2.2, rim: [0x5ad8f0, 1.3], fog: [0x1c2636, 20, 58], fogExp: [0x1c2636, 0.0085],
  tiles: { Plains: 0x565d66, Water: 0x2c5260, Forest: 0x566248, Lava: 0x7a3a2a, Ice: 0x9cc8e6 }, frame: true, frameColor: 0x3a4048, baseColor: 0x22272e, edge: 0x0c1014, stone: 0x68707a, floor: 0x1a2028
};
export const outskirtsTile = (T) => (g, rnd, base) => {
  const { S, shade, blotches, grain, crack } = T; g.fillStyle = shade(base, -0.4); g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4; i++) { g.fillStyle = shade(base, (rnd() - 0.5) * 0.16); g.fillRect((i % 2) * S / 2 + 3, (i >> 1) * S / 2 + 3, S / 2 - 6, S / 2 - 6); }
  blotches(g, rnd, 5, 'rgba(16,20,28,A)', 0.3); blotches(g, rnd, 3, 'rgba(150,190,220,A)', 0.12); if (rnd() < 0.5) crack(g, rnd, 60 + rnd() * 130, 60 + rnd() * 130, 4); grain(g, rnd, 900, 0.07);
};
export function outskirtsObstacle(kit, kind, x, z) {
  const THREE = THREE_, { M, MT, shared, glowSprite } = kit, g = new THREE.Group(), alt = (x * 7 + z * 3) % 2 === 0; let anim = null;
  const box = (w, h, d) => shared('g.ou.' + [w, h, d], () => new THREE.BoxGeometry(w, h, d)), cyl = (a, b, h, n = 12) => shared('g.ou.c' + [a, b, h, n], () => new THREE.CylinderGeometry(a, b, h, n));
  const mesh = (geo, mat, px, py, pz, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.y = ry; m.castShadow = true; g.add(m); return m; };
  const iron = shared('ou.iron', () => MT('iron', 0x2a2e34, 0.5, 0.5)), rust = shared('ou.rust', () => MT('metal', 0x8a5236, 0.8, 0.25)), wood = shared('ou.wood', () => MT('wood', 0x74573d, 0.85));
  if (kind === 'Pillar') {   // containers on end, one lived in
    const a = shared('ou.c' + (x + z) % 3, () => MT('metal', [0x8a4634, 0x3d6470, 0xa07c3a][(x + z) % 3], 0.7, 0.2)), b = shared('ou.c' + (x + z + 1) % 3, () => MT('metal', [0x8a4634, 0x3d6470, 0xa07c3a][(x + z + 1) % 3], 0.7, 0.2));
    mesh(box(1.1, 1.05, 1.0), a, 0, 0.53, 0); mesh(box(1.04, 1.0, 0.94), b, 0.03, 1.58, 0, 0.08); for (const y of [0.04, 1.06, 2.1]) mesh(box(1.16, 0.09, 1.06), iron, 0, y, 0);
    if (alt) { mesh(box(0.5, 0.36, 0.05), shared('ou.win', () => M(0xffc27a, 0.4, 0, 0xffa050, 1.3)), 0, 1.62, 0.5); const h = glowSprite(0xffa850, 1.6, 1.3, 0.5); h.position.set(0, 1.62, 0.6); g.add(h); }
  } else if (alt) {   // a fire drum
    mesh(cyl(0.3, 0.3, 0.7), rust, 0, 0.35, 0); mesh(cyl(0.32, 0.32, 0.05), iron, 0, 0.5, 0); mesh(shared('g.ou.fire', () => new THREE.ConeGeometry(0.2, 0.46, 8)), shared('ou.fire', () => M(0xff8a2a, 0.5, 0, 0xff6a1a, 1.2)), 0, 0.9, 0);
    const h = glowSprite(0xff8a30, 1.8, 1.9, 0.6), ph = x * 2 + z; h.position.y = 1; g.add(h); anim = (t) => { h.material.opacity = 0.5 + 0.2 * Math.sin(t * 9 + ph) * Math.sin(t * 4.1 + ph); };
  } else { mesh(box(0.8, 0.56, 0.7), wood, 0, 0.28, 0, 0.2); mesh(box(0.5, 0.36, 0.46), wood, 0.06, 0.74, 0, -0.25); mesh(cyl(0.17, 0.17, 0.44, 10), rust, -0.42, 0.22, 0.34); }
  return { obj: g, anim };
}
export function outskirtsSurroundings(kit, size, ts, look, rnd) {
  const THREE = THREE_, { M, MT, glowSprite, boxes, windows, particles, occInst } = kit, group = new THREE.Group(), anim = [], half = size * ts / 2, z0 = -(half + 3.4), H = 5, w = size * ts + 26, add = (l, m) => { const q = boxes(l, m); group.add(q); return q; };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(70, 40), M(look.floor, 0.95)); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.55; floor.receiveShadow = true; group.add(floor);
  // the wall with the gate in it, the city over the top
  const gw = 4, side = (w - gw) / 2; add([-1, 1].map((s) => ({ x: s * (gw / 2 + side / 2), y: H / 2 - 0.5, z: z0, w: side, h: H, d: 1.6 })), MT('slate', 0x646c76, 0.9)); add([{ x: 0, y: H - 0.9, z: z0, w: gw + 0.2, h: 1.7, d: 1.5 }], MT('slate', 0x4a525c, 0.9)); add([{ x: 0, y: 1.6, z: z0 - 0.3, w: gw, h: 4.2, d: 0.3 }], M(0x2c333c, 0.7, 0.2));
  const br = []; for (let x = -w / 2; x <= w / 2; x += 2.6) if (Math.abs(x) > gw / 2 + 0.3) br.push({ x, y: H / 2 - 0.6, z: z0 + 0.86, w: 0.5, h: H - 0.3, d: 0.3 }); for (const s of [-1, 1]) br.push({ x: s * (gw / 2 + 0.3), y: H / 2, z: z0 + 0.2, w: 0.9, h: H + 1.2, d: 1.9 }); add(br, M(0x454c56, 0.9)); add([-1, 1].map((s) => ({ x: s * (gw / 2 + side / 2), y: H - 0.9, z: z0 + 0.84, w: side, h: 0.07, d: 0.05 })), new THREE.MeshBasicMaterial({ color: 0x59d8ff }));
  const tw = [], win = []; for (let i = 0; i < 26; i++) { const row = i % 2, x = -w * 0.72 + i * w * 1.44 / 25, z = z0 - 4 - row * 5, h = 9 + row * 4 + rnd() * 6, ww = 2.2 + rnd() * 1.4; tw.push({ x, y: h / 2 - 0.6, z, w: ww, h, d: 2.4 }); for (let y = H; y < h - 1.2; y += 0.95) for (let k = 0; k < 3; k++) if (rnd() < 0.45) win.push({ x: x - ww * 0.3 + k * ww * 0.3, y, z: z + 1.24, s: 0.4 }); }
  add(tw, M(0x223048, 0.85)); group.add(windows(win, 0xffdca0));
  const neon = (t, c, x, y, z, a, b) => { const s = signMesh(neonTexture(t, c), a, b, { transparent: true }); s.position.set(x, y, z); group.add(s); return s; }; neon('SOUTH GATE', '#7fe8ff', 0, H - 0.8, z0 + 0.95, 3.6, 0.9); const bar = neon('OFF HOURS', '#ff6ad0', half * 0.72, 2.7, z0 + 1.6, 2.8, 0.7);
  add([{ x: half * 0.72, y: 1.3, z: z0 + 0.7, w: 4.6, h: 3.6, d: 1.6 }], MT('brick', 0x6e4238, 0.9)); add([{ x: half * 0.72 - 1.3, y: 1.0, z: z0 + 1.52, w: 1.2, h: 0.9, d: 0.06 }, { x: half * 0.72 + 1.3, y: 1.0, z: z0 + 1.52, w: 1.2, h: 0.9, d: 0.06 }], new THREE.MeshBasicMaterial({ color: 0xf09a48 }));
  const g1 = glowSprite(0xff5ac0, 4, 2.6, 0.4); g1.position.set(half * 0.72, 2.7, z0 + 1.8); group.add(g1); anim.push((t) => { const k = Math.sin(t * 0.7) > 0.97 && Math.sin(t * 31) > 0 ? 0.25 : 1; bar.material.opacity = k; g1.material.opacity = 0.4 * k; });
  // container homes left and right, a power line across
  const cols = [[], [], []]; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) if (k === 0 || rnd() < 0.6) cols[Math.floor(rnd() * 3)].push({ x: s * (half + 4.2 + rnd() * 0.5), y: 0.2 + k * 1.5, z: z0 + 4 + i * 4, w: 2, h: 1.45, d: 3.7 });
  cols.forEach((l, i) => { if (l.length) group.add(occInst(boxes(l, MT('metal', [0x8a4634, 0x3d6470, 0xa07c3a][i], 0.8, 0.2)))); });
  for (const s of [-1, 1]) { const f = glowSprite(0xff8a30, 2.6, 2.6, 0.6); f.position.set(s * (half + 2.4), 0.5, z0 + 6); group.add(f); add([{ x: s * (half + 2.4), y: -0.15, z: z0 + 6, w: 0.55, h: 0.8, d: 0.55 }], MT('metal', 0x7a4430, 0.8, 0.2)); anim.push((t) => { f.material.opacity = 0.55 + 0.18 * Math.sin(t * 8 + s) * Math.sin(t * 3.7); }); }
  const rain = particles(190, 0xa8c4e0, 0.07, half + 6, 8, (a, i, t, s, h) => { let y = a[i * 3 + 1] - 0.16; if (y < -0.3) y = h; a[i * 3 + 1] = y; }, 0.55, false); group.add(rain.pts); anim.push(rain.anim);
  return { group, anim };
}
