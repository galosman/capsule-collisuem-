// Capsule Coliseum — walkable 3/4 isometric exploration hub (v2.13). Starting zone: Ashford – Slum Sector 3.
// Own Three.js scene + orthographic camera, drawn with the game's renderer while the hub is open (main.js frame()).
// The static city is merged into a few vertex-coloured meshes (≈ 3 draw calls), so walking stays smooth on an iPhone.
// Rules / layout live in hubZones.js (pure); progress in exploreSave.js. New zones = new ZONES entries + a look here.
import * as THREE from '../vendor/three.module.min.js';
import { createModel, softTexture } from './models.js';
import { ZONES, zoneOf, buildGrid, cellAt, moveCircle, findPath, nearestInteractable, aggroEncounter, entityCentre, RANGE, isOpen, exitOpen, WALKABLE } from './hubZones.js';
import { SCENES, SPEAKERS } from './story.js';
import { portraitURL } from './rivalSprites.js';
import { createExploreSave } from './exploreSave.js';
import { CARDS, RARITY, rewardChoices } from './cards.js';
import { CONFIG } from './rules.js';
import { HUMAN_UNLOCK } from './humansData.js';

/* ------------------------------ merged static geometry ------------------------------ */
const BOX = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
const CYL = new THREE.CylinderGeometry(1, 1, 1, 8).toNonIndexed();
const CONE = new THREE.ConeGeometry(1, 1, 6).toNonIndexed();
const ROCK = new THREE.DodecahedronGeometry(1, 0);
const QUAD = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).toNonIndexed();
// Unit triangular prism along X: base -0.5..0.5 in Z at y=0, ridge at y=1 (roofs).
const PRISM = (() => {
  const a = [-0.5, 0, -0.5], b = [-0.5, 0, 0.5], c = [-0.5, 1, 0], d = [0.5, 0, -0.5], e = [0.5, 0, 0.5], f = [0.5, 1, 0];
  const tris = [a, c, b, d, e, f, a, b, e, a, e, d, b, c, f, b, f, e, a, d, f, a, f, c];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3)); g.computeVertexNormals(); return g;
})();

class Merge {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = null; }
  // color2: vertices whose local y > 0.5 get this colour (snow on roof ridges, lit tops).
  add(geo, m4, color, color2 = null) {
    const pos = geo.attributes.position, nor = geo.attributes.normal, nm = _nm.getNormalMatrix(m4);
    _c1.set(color); if (color2 !== null) _c2.set(color2);
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i); const top = color2 !== null && _v.y > 0.5;
      _v.applyMatrix4(m4); this.p.push(_v.x, _v.y, _v.z);
      _n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); this.n.push(_n.x, _n.y, _n.z);
      const c = top ? _c2 : _c1; this.c.push(c.r, c.g, c.b);
    }
  }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    return new THREE.Mesh(g, material);
  }
}
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3(), _c1 = new THREE.Color(), _c2 = new THREE.Color();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const put = (mg, geo, x, y, z, sx, sy, sz, color, ry = 0, rx = 0, color2 = null, rz = 0) => {
  _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); mg.add(geo, _m, color, color2);
};
const hash = (x, z, k = 0) => { const s = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };

function radialTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
// Floating billboard label drawn on a canvas.
function labelSprite(text, { color = '#f2e6c8', bg = 'rgba(14,18,26,.82)', border = '#c9a96a', h = 0.5 } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), fs = 44;
  g.font = '900 ' + fs + 'px system-ui,-apple-system,sans-serif';
  const w = Math.ceil(g.measureText(text).width) + 44; c.width = w; c.height = 72;
  g.font = '900 ' + fs + 'px system-ui,-apple-system,sans-serif';
  g.fillStyle = bg; g.strokeStyle = border; g.lineWidth = 4;
  g.beginPath(); g.roundRect ? g.roundRect(2, 2, w - 4, 68, 12) : g.rect(2, 2, w - 4, 68); g.fill(); g.stroke();
  g.fillStyle = color; g.textBaseline = 'middle'; g.fillText(text, 22, 38);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false }));
  s.scale.set(h * w / 72, h, 1); s.renderOrder = 20;
  return s;
}

/* ------------------------------ the Ashford look ------------------------------ */
const ASH = {
  clear: 0x0b1018, hemi: [0x9fb8e0, 0x2a2228, 1.25], amb: [0x3a4458, 0.55], moon: [0xc4d6ff, 1.25],
  cobble: [0x585a60, 0x51535a, 0x5f5f63, 0x55524f], snow: 0xd3dde8, slush: 0x7d8590, slab: 0x34363c, ice: [0x9fd0ea, 0x8cc2e0, 0xb6dff2],
  yard: [0x4a3c3e, 0x544446], platform: 0x6c6962, brick: [0x7a3b2e, 0x6b3328, 0x8a4a36, 0x5e4a44, 0x744030], roof: 0x343a46,
  iron: 0x1c2026, wood: 0x6e4c2e, stone: 0x6c6760, warm: 0xffc46b, dark: 0x18202c, danger: 0xff2a3a
};

function buildCity(zone, grid, open = new Set()) {
  const W = zone.w, H = zone.h, X = (x) => x - W / 2, Z = (z) => z - H / 2;
  const at = (x, z) => cellAt(grid, x, z);
  const solidMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const S = new Merge(), G = new Merge();
  const group = new THREE.Group();
  const lamps = [], pools = [];
  const isB = (x, z) => at(x, z) === '#';

  // Ground: a slab per cell with 2x2 cobbles on top; ice sits lower in the canal.
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const ch = at(x, z), cx = X(x + 0.5), cz = Z(z + 0.5);
    if (ch === '#') continue;
    if (ch === '~' || ch === '=') {
      put(S, BOX, cx, -0.47, cz, 1, 0.3, 1, ASH.ice[Math.floor(hash(x, z) * 3)]);
      if (hash(x, z, 4) > 0.7) put(S, QUAD, cx + (hash(x, z, 5) - 0.5) * 0.5, -0.315, cz, 0.6, 1, 0.03, 0x6f9fbf, hash(x, z, 6) * 3);
      continue;
    }
    put(S, BOX, cx, -0.25, cz, 1, 0.5, 1, ASH.slab);
    if (ch === 'P') { put(S, QUAD, cx, 0.012, cz, 0.97, 1, 0.97, ASH.platform); if (at(x - 1, z) !== 'P') put(G, BOX, X(x) + 0.08, 0.02, cz, 0.08, 0.02, 1, 0xffd23a); continue; }
    // Snow gathers next to walls and in random patches.
    let edge = 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = at(x + dx, z + dz); if (n === '#' || n === 'W' || n === 'F') edge++; }
    for (let i = 0; i < 4; i++) {
      const sx = (i % 2) * 0.5 - 0.25, sz = Math.floor(i / 2) * 0.5 - 0.25;
      const r = hash(x * 2 + (i % 2), z * 2 + (i >> 1), 1), snowy = r < 0.03 + edge * 0.24, slush = !snowy && r < 0.09 + edge * 0.3;
      const col = ch === 'D' ? ASH.yard[(i + x) % 2] : snowy ? ASH.snow : slush ? ASH.slush : ASH.cobble[Math.floor(hash(x, z, i) * 4)];
      put(S, QUAD, cx + sx, 0.012, cz + sz, 0.46, 1, 0.46, col);
    }
    if (edge >= 2 && hash(x, z, 9) > 0.55) put(S, ROCK, cx + (hash(x, z, 2) - 0.5) * 0.5, 0.0, cz + (hash(x, z, 3) - 0.5) * 0.5, 0.32, 0.12, 0.26, ASH.snow);
    // Danger yard: red glowing line where it meets the fence.
    if (ch === 'D') for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + dx, z + dz) === 'F')
      put(G, BOX, cx + dx * 0.42, 0.025, cz + dz * 0.42, dz ? 1 : 0.08, 0.02, dx ? 1 : 0.08, ASH.danger);
  }

  // Buildings: brick terraces, front windows (some lit), pitched slate roofs with snow on the ridge, chimneys.
  const blockOf = (x, z) => (x >= 9 && x <= 14 && z >= 2 && z <= 4 ? 'hall' : z <= 1 ? 'n' + Math.floor(x / 3) : 'w' + Math.floor(z / 3));
  const heightOf = (b) => (b === 'hall' ? 3.2 : 3.6 + hash(b.length, b.charCodeAt(1) * 7 + Number(b.slice(1)), 2) * 2.2);
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    if (!isB(x, z)) continue;
    const b = blockOf(x, z), h = heightOf(b), cx = X(x + 0.5), cz = Z(z + 0.5);
    const brick = b === 'hall' ? 0x8a4634 : ASH.brick[Math.floor(hash(Number(b.slice(1)) || 3, b.charCodeAt(0)) * ASH.brick.length)];
    put(S, BOX, cx, h / 2, cz, 1, h, 1, brick);
    put(S, BOX, cx, h - 0.1, cz, 1.05, 0.14, 1.05, 0x3a2a24);
    // Roofs: north row ridges run east-west, west row north-south, the hall gets one big gable.
    if (b !== 'hall') {
      if (z <= 1 && x >= 2) put(S, PRISM, cx, h, Z(1), 1.0, 1.15, 2.1, ASH.roof, 0, 0, ASH.snow);
      else if (x <= 1) put(S, PRISM, X(1), h, cz, 1.0, 1.15, 2.1, ASH.roof, Math.PI / 2, 0, ASH.snow);
    }
    if (hash(x, z, 7) > 0.72 && b !== 'hall') { put(S, BOX, cx + 0.2, h + 0.9, cz - 0.1, 0.26, 0.9, 0.26, 0x5a3328); put(S, BOX, cx + 0.2, h + 1.37, cz - 0.1, 0.32, 0.06, 0.32, 0x2a2a2e); }
    // Fronts that the camera sees: +z (south) and +x (east).
    for (const [dx, dz] of [[0, 1], [1, 0]]) {
      const nx = x + dx, nz = z + dz, n = at(nx, nz);
      if (n === '#' || nx >= W || nz >= H || n === 'G') continue;
      const fx = dx ? X(x + 1) + 0.02 : cx, fz = dz ? Z(z + 1) + 0.02 : cz, ry = dx ? Math.PI / 2 : 0;
      for (let fy = 0.95, f = 0; fy < h - 0.6; fy += 1.2, f++) {
        const door = f === 0 && hash(x, z, 11) > 0.7;
        if (door) { put(S, BOX, fx, 0.48, fz, 0.48, 0.96, 0.05, 0x3a2516, ry); put(G, BOX, fx + (dx ? 0.03 : 0.3), 1.02, fz + (dz ? 0.03 : -0.3 * dx), 0.08, 0.08, 0.04, ASH.warm, ry); continue; }
        const lit = hash(x * 3 + f, z * 5, 12) > 0.5;
        put(G, BOX, fx, fy + 0.05, fz, 0.4, 0.55, 0.04, lit ? ASH.warm : ASH.dark, ry);
        put(S, BOX, fx + (dx ? 0.02 : 0), fy - 0.25, fz + (dz ? 0.02 : 0), 0.52, 0.06, 0.08, ASH.snow, ry);
      }
    }
  }
  // The hall: big gable roof + "SLUM SECTOR 3" sign.
  put(S, PRISM, X(12), 3.2, Z(3.5), 6.3, 1.5, 3.4, ASH.roof, 0, 0, ASH.snow);
  put(S, BOX, X(12), 3.0, Z(5) + 0.06, 2.6, 0.5, 0.06, 0x2a2420);

  // Khemet Border Gate: stone pillars, lintel, iron bars, red "sealed" lamp.
  for (const gx of [4, 6]) put(S, BOX, X(gx + 0.5), 1.7, Z(1.5), 0.96, 3.4, 0.96, ASH.stone);
  put(S, BOX, X(5.5), 3.1, Z(1.5), 3.1, 0.8, 1.0, 0x5e5852);
  put(S, BOX, X(5.5), 3.55, Z(1.5), 3.2, 0.12, 1.1, ASH.snow);
  put(S, BOX, X(5.5), 1.35, Z(1.1), 1.0, 2.7, 0.06, 0x0b0d12);
  const gateOpen = open.has('khemet');   // v2.22: bars gone and a green lamp once the yard is cleared
  if (!gateOpen) { for (let i = 0; i < 5; i++) put(S, BOX, X(5.1 + i * 0.2), 1.35, Z(1.6), 0.05, 2.7, 0.05, ASH.iron); put(S, BOX, X(5.5), 1.9, Z(1.6), 1.0, 0.06, 0.06, ASH.iron); }
  else put(G, BOX, X(5.5), 1.3, Z(1.15), 0.9, 2.5, 0.04, 0xffb060);   // warm desert light through the open gate
  put(G, BOX, X(5.5), 2.55, Z(2) + 0.02, 0.22, 0.22, 0.05, gateOpen ? 0x3aff7a : ASH.danger);
  lamps.push({ x: X(5.5), y: 2.55, z: Z(2) + 0.1, color: gateOpen ? 0x3aff7a : 0xff3a3a, s: 1.0 });

  // Fences, low walls, lamps, crates, barrels.
  const railTo = (x, z, nx, nz, y0) => {
    const ax = X(x + 0.5), az = Z(z + 0.5), bx = X(nx + 0.5), bz = Z(nz + 0.5), mx = (ax + bx) / 2, mz = (az + bz) / 2, len = Math.hypot(bx - ax, bz - az);
    const ry = Math.atan2(bx - ax, bz - az);
    put(S, BOX, mx, y0 + 0.42, mz, 0.05, 0.05, len, ASH.iron, ry);
    put(S, BOX, mx, y0 + 0.82, mz, 0.05, 0.05, len, ASH.iron, ry);
    for (let k = 1; k < 4; k++) put(S, BOX, ax + (bx - ax) * k / 4, y0 + 0.5, az + (bz - az) * k / 4, 0.03, 0.86, 0.03, ASH.iron);
  };
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const ch = at(x, z), cx = X(x + 0.5), cz = Z(z + 0.5);
    if (ch === 'F' || ch === 'W') {
      const y0 = ch === 'W' ? 0.45 : 0;
      if (ch === 'W') { put(S, BOX, cx, 0.22, cz, 1, 0.45, 1, ASH.stone); put(S, BOX, cx, 0.47, cz, 1.02, 0.06, 1.02, ASH.snow); }
      put(S, BOX, cx, y0 + 0.5, cz, 0.09, 1.0, 0.09, ASH.iron); put(S, CONE, cx, y0 + 1.06, cz, 0.06, 0.14, 0.06, ASH.iron);
      for (const [dx, dz] of [[1, 0], [0, 1]]) { const n = at(x + dx, z + dz); if ((n === 'F' || n === 'W') && x + dx < W && z + dz < H) railTo(x, z, x + dx, z + dz, y0); }
    } else if (ch === 'L') {
      put(S, BOX, cx, 0.08, cz, 0.28, 0.16, 0.28, ASH.iron); put(S, CYL, cx, 1.05, cz, 0.05, 2.0, 0.05, ASH.iron);
      put(G, BOX, cx, 2.12, cz, 0.22, 0.28, 0.22, ASH.warm); put(S, CONE, cx, 2.34, cz, 0.2, 0.18, 0.2, ASH.iron); put(S, CONE, cx, 2.39, cz, 0.16, 0.12, 0.16, ASH.snow);
      lamps.push({ x: cx, y: 2.12, z: cz, color: 0xffb04a, s: 1.0 }); pools.push({ x: cx, z: cz, r: 1.6 });
    } else if (ch === 'x') {
      put(S, BOX, cx, 0.38, cz, 0.78, 0.76, 0.78, ASH.wood, hash(x, z) * 0.4); put(S, BOX, cx, 0.38, cz, 0.8, 0.1, 0.8, 0x4a3220, hash(x, z) * 0.4);
      put(S, BOX, cx, 0.78, cz, 0.74, 0.05, 0.74, ASH.snow, hash(x, z) * 0.4);
    } else if (ch === 'b') {
      put(S, CYL, cx, 0.4, cz, 0.3, 0.8, 0.3, 0x5a3a22); put(S, CYL, cx, 0.6, cz, 0.31, 0.06, 0.31, 0x222428); put(S, CYL, cx, 0.2, cz, 0.31, 0.06, 0.31, 0x222428);
      put(S, CYL, cx, 0.81, cz, 0.28, 0.03, 0.28, ASH.snow);
    } else if (ch === 'R') {
      put(S, BOX, cx, 0.6, cz, 0.12, 1.2, 0.12, 0x3a3f48); put(S, BOX, cx, 0.95, cz, 0.08, 0.1, 0.95, 0xd8d8d8); put(G, BOX, cx, 0.95, cz, 0.085, 0.1, 0.3, ASH.danger);
    }
  }
  // Footbridge planks + side rails over the canal.
  for (let z = 16.6; z < 20.4; z += 0.24) put(S, BOX, X(12), -0.03, Z(z), 2.0, 0.08, 0.2, hash(1, z * 10) > 0.5 ? 0x7a5634 : 0x6a4a2c);
  for (const sx of [11.05, 12.95]) { put(S, BOX, X(sx), 0.5, Z(18.5), 0.07, 0.07, 3.8, ASH.wood); for (let z = 16.7; z < 20.4; z += 0.9) put(S, BOX, X(sx), 0.26, Z(z), 0.09, 0.58, 0.09, ASH.wood); }

  // Trader stall: counter, posts, striped awning, glowing jars.
  const t = zone.trader;
  put(S, BOX, X(17.5), 0.45, Z(5.7), 3.0, 0.9, 0.5, ASH.wood); put(S, BOX, X(17.5), 0.92, Z(5.7), 3.1, 0.06, 0.6, 0x4a3220);
  for (const [px, pz] of [[16.08, 4.08], [18.92, 4.08], [16.08, 5.92], [18.92, 5.92]]) put(S, BOX, X(px), 1.1, Z(pz), 0.1, 2.2, 0.1, 0x4a3220);
  for (let i = 0; i < 6; i++) put(S, BOX, X(16.25 + i * 0.5), 2.25, Z(5.0), 0.5, 0.06, 2.4, i % 2 ? 0xe9dcc0 : 0xc8642a, 0, -0.28);
  for (let i = 0; i < 6; i++) put(S, BOX, X(16.25 + i * 0.5), 2.27, Z(5.0), 0.5, 0.02, 2.4, ASH.snow, 0, -0.28, null);
  for (let i = 0; i < 4; i++) put(G, CYL, X(16.4 + i * 0.7), 1.08, Z(5.65), 0.11, 0.26, 0.11, i % 2 ? 0x6fe7d0 : 0xffb35a);
  lamps.push({ x: X(17.5), y: 1.3, z: Z(5.7), color: 0xffc070, s: 0.9 }); pools.push({ x: X(17.5), z: Z(6.3), r: 1.8 });
  void t;

  // Train to Azurea: tracks and a parked carriage beyond the east wall.
  for (const rx of [34.85, 35.85]) put(S, BOX, X(rx), 0.06, Z(13), 0.08, 0.1, 40, 0x7a7f88);
  for (let z = -6; z < 32; z += 0.7) put(S, BOX, X(35.35), 0.02, Z(z), 1.5, 0.05, 0.22, 0x3a2a20);
  put(S, BOX, X(35.35), 1.15, Z(21.5), 1.5, 1.9, 7.5, 0x2f5f8f); put(S, BOX, X(35.35), 2.14, Z(21.5), 1.55, 0.1, 7.6, ASH.snow);
  put(S, BOX, X(35.35), 0.3, Z(21.5), 1.3, 0.3, 7.2, 0x1c1f26);
  for (let z = 18.4; z < 25; z += 1.1) put(G, BOX, X(34.58), 1.4, Z(z), 0.04, 0.6, 0.7, z > 22 ? ASH.dark : 0xbfe6ff);

  // Outside the map: dark snowy ground strips so the city never floats.
  for (const [x0, z0, x1, z1] of [[-10, H, W + 12, H + 14], [W, -10, W + 12, H], [-10, -12, W + 12, 0], [-12, -10, 0, H + 14]])
    put(S, BOX, X((x0 + x1) / 2), -0.27, Z((z0 + z1) / 2), x1 - x0, 0.5, z1 - z0, 0x3b4452);
  for (let i = 0; i < 60; i++) { const x = -4 + hash(i, 1) * (W + 14), z = H + 0.6 + hash(i, 2) * 10; put(S, ROCK, X(x), -0.02, Z(z), 0.25 + hash(i, 3) * 0.4, 0.07, 0.2 + hash(i, 4) * 0.35, ASH.snow, hash(i, 5) * 3); }
  for (let i = 0; i < 30; i++) { const x = W + 0.5 + hash(i, 6) * 10, z = -4 + hash(i, 7) * (H + 8); if (Math.abs(x - 35.35) > 1.2) put(S, ROCK, X(x), -0.02, Z(z), 0.25 + hash(i, 8) * 0.4, 0.07, 0.2 + hash(i, 9) * 0.35, ASH.snow, hash(i, 5) * 3); }

  group.add(S.mesh(solidMat), G.mesh(glowMat));
  return finishCity(group, lamps, pools);
}
// Warm light pools on the ground (one additive mesh) and lamp glows (one Points object).
function finishCity(group, lamps, pools) {
  const tex = radialTex(), P = new Merge(); P.uv = [];
  for (const p of pools) { put(P, QUAD, p.x, 0.03, p.z, p.r * 2, 1, p.r * 2, p.color || 0xffa850); for (const [u, v] of [[0, 1], [0, 0], [1, 1], [0, 0], [1, 0], [1, 1]]) P.uv.push(u, v); }
  // PlaneGeometry non-indexed order is (0,1),(0,0),(1,1),(0,0),(1,0),(1,1) for its two triangles; uv above mirrors it.
  const poolMesh = P.mesh(new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  poolMesh.renderOrder = 2; group.add(poolMesh);
  const lg = new THREE.BufferGeometry(), lp = [], lc = [];
  for (const l of lamps) { lp.push(l.x, l.y, l.z); _c1.set(l.color); lc.push(_c1.r, _c1.g, _c1.b); }
  lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
  const glow = new THREE.Points(lg, new THREE.PointsMaterial({ map: tex, size: 60, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.renderOrder = 3; group.add(glow);
  return { group, glow };
}

/* ------------------------------ the Khemet look (v2.22) ------------------------------ */
const KHE = {
  sand: [0xd8b27a, 0xcfa86e, 0xe0bb84, 0xc9a066], drift: 0xe8c892, slab: 0x8a6a48, plaza: [0xe6d2a8, 0xdcc69a], court: [0x8a6a4e, 0x7a5c44, 0x84644a],
  stone: [0xc8a070, 0xb8905e, 0xd4ae7c, 0xa88050], dark: 0x2a1a10, gold: 0xe2b444, teal: 0x2fd0c0, lava: [0xff5a1a, 0xff8a2a, 0xffb03a],
  palm: 0x7a5a34, leaf: [0x4a7a2a, 0x5a8a34, 0x3a6a24], clay: [0xb8643a, 0xa85a34, 0xc8784a], cloth: [0xc8342a, 0x1f8a86, 0xe8dcc0]
};
function buildKhemet(zone, grid, open = new Set()) {
  const W = zone.w, H = zone.h, X = (x) => x - W / 2, Z = (z) => z - H / 2;
  const at = (x, z) => cellAt(grid, x, z);
  const S = new Merge(), G = new Merge(), group = new THREE.Group(), lamps = [], pools = [];
  const temple = (x, z) => x >= 11 && x <= 20 && z >= 1 && z <= 5;
  const sealed = !open.has('khe-boss');
  // Ground: sand (drifts against the walls), the pale plaza, the dark tomb court, the burning rift.
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const ch = at(x, z), cx = X(x + 0.5), cz = Z(z + 0.5);
    if (ch === '#') continue;
    if (ch === '~') {
      put(S, BOX, cx, -0.75, cz, 1, 0.3, 1, 0x2a1410);
      put(G, BOX, cx, -0.52, cz, 1, 0.06, 1, KHE.lava[Math.floor(hash(x, z) * 3)]);
      if (hash(x, z, 3) > 0.55) put(G, BOX, cx + (hash(x, z, 4) - 0.5) * 0.5, -0.47, cz, 0.5, 0.04, 0.07, 0xffe08a, hash(x, z, 5) * 3);
      // Scorched lips along the rift edges.
      for (const [dx, dz] of [[0, -1], [0, 1]]) if (at(x, z + dz) !== '~' && at(x, z + dz) !== '=') put(S, BOX, cx, -0.2, cz + dz * 0.46, 1, 0.5, 0.08, 0x3a2418);
      if (x % 3 === 0 && z === 12) pools.push({ x: cx, z: cz + 0.5, r: 1.6, color: 0xff6a20 });
      continue;
    }
    if (ch === '=') {
      put(S, BOX, cx, -0.75, cz, 1, 0.3, 1, 0x2a1410); put(G, BOX, cx, -0.52, cz, 1, 0.06, 1, KHE.lava[1]);
      put(S, BOX, cx, -0.06, cz, 1, 0.14, 1.02, 0xc8a878);
      for (let k = 0; k < 2; k++) put(S, QUAD, cx, 0.012, cz - 0.25 + k * 0.5, 0.94, 1, 0.44, hash(x, z, k) > 0.5 ? 0xd8bc8c : 0xccb080);
      for (const sx of [-1, 1]) if (at(x + sx, z) !== '=') put(S, BOX, cx + sx * 0.44, 0.22, cz, 0.12, 0.44, 1, 0xb8905e);
      continue;
    }
    put(S, BOX, cx, -0.25, cz, 1, 0.5, 1, KHE.slab);
    if (ch === 'P') {
      put(S, QUAD, cx, 0.012, cz, 0.96, 1, 0.96, KHE.plaza[(x + z) % 2]);
      if (x === 15 || x === 16) put(G, BOX, cx, 0.02, cz, 0.08, 0.02, 1, KHE.gold);
      continue;
    }
    let edge = 0; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = at(x + dx, z + dz); if (n === '#' || n === 'W') edge++; }
    for (let i = 0; i < 4; i++) {
      const sx = (i % 2) * 0.5 - 0.25, sz = Math.floor(i / 2) * 0.5 - 0.25, r = hash(x * 2 + (i % 2), z * 2 + (i >> 1), 1);
      const col = ch === 'D' ? KHE.court[Math.floor(r * 3)] : r < 0.05 + edge * 0.25 ? KHE.drift : KHE.sand[Math.floor(hash(x, z, i) * 4)];
      put(S, QUAD, cx + sx, 0.012, cz + sz, 0.48, 1, 0.48, col);
    }
    if (ch !== 'D' && edge >= 1 && hash(x, z, 9) > 0.5) put(S, ROCK, cx + (hash(x, z, 2) - 0.5) * 0.5, 0, cz + (hash(x, z, 3) - 0.5) * 0.5, 0.42, 0.13, 0.32, KHE.drift);
    if (ch !== 'D' && hash(x, z, 13) > 0.93) put(S, BOX, cx, 0.03, cz, 0.42, 0.06, 0.3, 0xb89870, hash(x, z, 6) * 3);   // broken paving
    if (ch === 'D') for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + dx, z + dz) === 'F')
      put(G, BOX, cx + dx * 0.42, 0.025, cz + dz * 0.42, dz ? 1 : 0.08, 0.02, dx ? 1 : 0.08, 0xff7a2a);
  }
  // Ruins on the N/W edges: flat-roofed sandstone blocks with parapets, dark doorways, a gold glyph band.
  const blockOf = (x, z) => (z <= 1 ? 'n' + Math.floor(x / 4) : 'w' + Math.floor(z / 4));
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    if (at(x, z) !== '#' || temple(x, z)) continue;
    const b = blockOf(x, z), k = Number(b.slice(1)), h = 2.4 + hash(k, b.charCodeAt(0), 2) * 1.6, cx = X(x + 0.5), cz = Z(z + 0.5);
    const col = KHE.stone[Math.floor(hash(k, b.charCodeAt(0), 5) * 4)];
    put(S, BOX, cx, h / 2, cz, 1, h, 1, col);
    put(S, BOX, cx, h + 0.1, cz, 1.04, 0.2, 1.04, 0x9a7448);
    put(G, BOX, cx, h - 0.35, cz, 1.02, 0.08, 1.02, KHE.gold);
    for (const [dx, dz] of [[0, 1], [1, 0]]) {
      const nx = x + dx, nz = z + dz, n = at(nx, nz);
      if (n === '#' || nx >= W || nz >= H) continue;
      const fx = dx ? X(x + 1) + 0.02 : cx, fz = dz ? Z(z + 1) + 0.02 : cz, ry = dx ? Math.PI / 2 : 0;
      if (hash(x, z, 11) > 0.6) put(S, BOX, fx, 0.6, fz, 0.42, 1.2, 0.05, KHE.dark, ry);
      else if (hash(x, z, 12) > 0.45) put(G, BOX, fx, h * 0.55, fz, 0.16, 0.5, 0.04, hash(x, z, 14) > 0.5 ? 0xffb860 : KHE.dark, ry);
      if (hash(x, z, 15) > 0.82) put(S, BOX, fx + (dx ? 0.12 : 0), 1.5, fz + (dz ? 0.12 : 0), 0.9, 0.05, 0.3, KHE.cloth[Math.floor(hash(x, z, 16) * 3)], ry, 0.35);
    }
  }
  // Temple of the Seal: a stepped temple with a gold capstone, columns and the sealed doors.
  const tx = X(16), tz = Z(3.5);
  put(S, BOX, tx, 1.1, tz, 10, 2.2, 5, 0xc89a64); put(G, BOX, tx, 2.05, tz + 2.51, 10, 0.12, 0.02, KHE.gold);
  put(S, BOX, tx, 2.75, tz - 0.3, 8.2, 1.1, 3.8, 0xd4a872); put(S, BOX, tx, 3.8, tz - 0.6, 6.2, 1.0, 2.8, 0xc89a64);
  put(S, BOX, tx, 4.7, tz - 0.8, 3.6, 0.8, 1.9, 0xd4a872); put(S, CONE, tx, 5.55, tz - 0.8, 1.2, 0.9, 1.2, KHE.gold, Math.PI / 4);
  for (const px of [12.6, 14.1, 17.9, 19.4]) { put(S, CYL, X(px), 1.0, Z(5.85), 0.24, 2.0, 0.24, 0xe0c090); put(S, BOX, X(px), 2.05, Z(5.85), 0.6, 0.12, 0.6, 0xb08050); }
  put(S, BOX, tx, 2.2, Z(5.85), 7.4, 0.28, 0.7, 0xc89a64);
  put(S, BOX, tx, 1.05, Z(6) + 0.01, 2.0, 2.1, 0.05, 0x140c08);
  put(G, BOX, tx, 2.2, Z(6) + 0.04, 2.2, 0.12, 0.04, KHE.gold);
  for (const sx of [-1.06, 1.06]) put(G, BOX, tx + sx, 1.05, Z(6) + 0.04, 0.1, 2.1, 0.04, KHE.gold);
  if (sealed) { put(G, CYL, tx, 1.15, Z(6) + 0.06, 0.55, 0.04, 0.55, KHE.teal, 0, Math.PI / 2); lamps.push({ x: tx, y: 1.15, z: Z(6) + 0.3, color: 0x3ff0e0 }); }
  else lamps.push({ x: tx, y: 1.0, z: Z(6) + 0.3, color: 0xffb060 });
  // Low walls, balustrades, braziers, obelisks, palms, jars, urns, the gate back to Ashford.
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const ch = at(x, z), cx = X(x + 0.5), cz = Z(z + 0.5);
    if (ch === 'W') { put(S, BOX, cx, 0.25, cz, 1, 0.5, 1, 0xb8905e); put(S, BOX, cx, 0.53, cz, 1.04, 0.07, 1.04, 0x9a7448); }
    else if (ch === 'F') {
      put(S, BOX, cx, 0.35, cz, 0.22, 0.7, 0.22, 0xc8a070); put(S, BOX, cx, 0.74, cz, 0.3, 0.08, 0.3, 0x9a7448);
      for (const [dx, dz] of [[1, 0], [0, 1]]) if (at(x + dx, z + dz) === 'F') put(S, BOX, cx + dx * 0.5, 0.62, cz + dz * 0.5, dx ? 1 : 0.1, 0.1, dz ? 1 : 0.1, 0xc8a070);
    } else if (ch === 'L') {
      put(S, BOX, cx, 0.35, cz, 0.36, 0.7, 0.36, 0x8a6a48); put(S, CYL, cx, 0.78, cz, 0.3, 0.16, 0.3, 0x3a2a1a);
      put(G, CONE, cx, 1.02, cz, 0.2, 0.4, 0.2, 0xff8a2a); put(G, CONE, cx, 0.98, cz, 0.12, 0.26, 0.12, 0xffe08a);
      lamps.push({ x: cx, y: 1.05, z: cz, color: 0xff9a3a }); pools.push({ x: cx, z: cz, r: 1.7, color: 0xff9a40 });
    } else if (ch === 'K') {
      put(S, BOX, cx, 0.12, cz, 0.62, 0.24, 0.62, 0x8a6a48); put(S, BOX, cx, 1.35, cz, 0.38, 2.3, 0.38, 0x3a2e2a);
      put(G, CONE, cx, 2.68, cz, 0.3, 0.36, 0.3, KHE.gold, Math.PI / 4);
      put(G, BOX, cx, 1.5, cz + 0.2, 0.06, 1.6, 0.01, KHE.teal); put(G, BOX, cx + 0.2, 1.5, cz, 0.01, 1.6, 0.06, KHE.teal);
    } else if (ch === 'O') {
      for (let i = 0; i < 5; i++) put(S, CYL, cx + i * 0.06, 0.3 + i * 0.52, cz + i * 0.03, 0.11 - i * 0.01, 0.56, 0.11 - i * 0.01, i % 2 ? KHE.palm : 0x6a4a2a, 0, 0, null, -0.11);
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + hash(x, z) * 2; put(S, BOX, cx + 0.3 + Math.sin(a) * 0.55, 2.72, cz + 0.15 + Math.cos(a) * 0.55, 0.26, 0.05, 1.2, KHE.leaf[i % 3], a, 0.35); }
    } else if (ch === 'x') {
      for (let i = 0; i < 3; i++) { const ox = (hash(x, z, i) - 0.5) * 0.5, oz = (hash(x, z, i + 3) - 0.5) * 0.5, hh = 0.45 + hash(x, z, i + 6) * 0.3;
        put(S, CYL, cx + ox, hh / 2, cz + oz, 0.17, hh, 0.17, KHE.clay[i]); put(S, CYL, cx + ox, hh + 0.04, cz + oz, 0.1, 0.08, 0.1, 0x7a3a20); }
    } else if (ch === 'b') {
      put(S, CYL, cx, 0.42, cz, 0.3, 0.84, 0.3, 0x2f5a6a); put(G, CYL, cx, 0.6, cz, 0.31, 0.07, 0.31, KHE.gold); put(S, CYL, cx, 0.9, cz, 0.18, 0.12, 0.18, 0x2f5a6a);
    } else if (ch === 'G' && z === H - 1 && x === 14) {
      for (const gx of [14, 16]) { put(S, BOX, X(gx + 0.5), 0.8, cz, 0.7, 1.6, 0.7, 0xc8a070); put(S, CONE, X(gx + 0.5), 1.75, cz, 0.45, 0.3, 0.45, KHE.gold, Math.PI / 4); }
      put(S, BOX, X(15.5), 1.5, cz, 1.5, 0.25, 0.4, 0xb8905e); put(G, BOX, X(15.5), 1.5, cz - 0.21, 0.5, 0.1, 0.02, 0x9fd0ff);
      lamps.push({ x: X(15.5), y: 1.5, z: cz - 0.3, color: 0x9fd0ff });
    }
  }
  // Bazaar stall: counter, posts, striped teal/sand awning, glowing relics.
  put(S, BOX, X(5.5), 0.45, Z(18.7), 3.0, 0.9, 0.5, 0x8a5a34); put(S, BOX, X(5.5), 0.92, Z(18.7), 3.1, 0.06, 0.6, 0x5a3a20);
  for (const [px, pz] of [[4.08, 17.08], [6.92, 17.08], [4.08, 18.92], [6.92, 18.92]]) put(S, BOX, X(px), 1.1, Z(pz), 0.1, 2.2, 0.1, 0x5a3a20);
  for (let i = 0; i < 6; i++) put(S, BOX, X(4.25 + i * 0.5), 2.25, Z(18.0), 0.5, 0.06, 2.4, i % 2 ? 0xe8dcc0 : 0x1f8a86, 0, -0.28);
  for (let i = 0; i < 4; i++) put(G, CYL, X(4.4 + i * 0.7), 1.08, Z(18.65), 0.11, 0.26, 0.11, i % 2 ? 0x6fe7d0 : 0xffc85a);
  lamps.push({ x: X(5.5), y: 1.3, z: Z(18.7), color: 0xffc070 }); pools.push({ x: X(5.5), z: Z(19.3), r: 1.8, color: 0xffb060 });
  // Outside the walls: dunes.
  for (const [x0, z0, x1, z1] of [[-10, H, W + 12, H + 14], [W, -10, W + 12, H], [-10, -12, W + 12, 0], [-12, -10, 0, H + 14]])
    put(S, BOX, X((x0 + x1) / 2), -0.27, Z((z0 + z1) / 2), x1 - x0, 0.5, z1 - z0, 0xb88a56);
  for (let i = 0; i < 70; i++) { const out = i < 45, x = out ? -4 + hash(i, 1) * (W + 14) : W + 0.8 + hash(i, 6) * 10, z = out ? H + 0.8 + hash(i, 2) * 10 : -4 + hash(i, 7) * (H + 8);
    put(S, ROCK, X(x), -0.05, Z(z), 0.8 + hash(i, 3) * 1.4, 0.18 + hash(i, 8) * 0.25, 0.6 + hash(i, 4) * 1.0, hash(i, 9) > 0.5 ? 0xd0a46a : 0xc49a62, hash(i, 5) * 3); }
  group.add(S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
  return finishCity(group, lamps, pools);
}

// Per-zone lighting, sky, fog and weather.
const LOOKS = {
  ashford: { build: buildCity, clear: 0x0b1018, fog: 0x0b1018, hemi: ASH.hemi, amb: ASH.amb, sun: ASH.moon, sunPos: [-6, 14, 9],
    particles: { color: 0xffffff, fall: 0.9, opacity: 0.8, size: 0.06 },
    radar: { '#': '#1e3a2c', W: '#2a5a40', F: '#2f7a52', '~': '#1a4a6a', '=': '#5a8a6a', G: '#7a3030', R: '#7a3030', D: '#3a1a1e' } },
  khemet: { build: buildKhemet, clear: 0x2a1622, fog: 0x3a2228, hemi: [0xffe0b0, 0x6a4a3a, 1.15], amb: [0x6a5050, 0.5], sun: [0xffb878, 1.45], sunPos: [-12, 12, 3],
    particles: { color: 0xffb060, fall: -0.35, opacity: 0.75, size: 0.05 },
    radar: { '#': '#3a2e1a', W: '#5a4a2a', F: '#6a5a30', '~': '#a03a10', '=': '#8a7a5a', G: '#3a8a8a', P: '#4a4a30', D: '#3a1a1e', K: '#2a2a2a', O: '#2a5a20' } }
};

/* ------------------------------ characters & props ------------------------------ */
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
function townsperson(coat, hat) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); body.add(o); return o; };
  const dark = lam(0x22252c);
  add(BOX, dark, -0.09, 0.22, 0, 0.12, 0.44, 0.14); add(BOX, dark, 0.09, 0.22, 0, 0.12, 0.44, 0.14);
  add(CYL, lam(coat), 0, 0.68, 0, 0.21, 0.6, 0.18);
  add(BOX, lam(0x8a2f2a), 0, 0.98, 0.02, 0.3, 0.08, 0.22);
  add(new THREE.SphereGeometry(1, 10, 8), lam(0xd9ab86), 0, 1.13, 0, 0.13, 0.14, 0.13);
  add(CYL, lam(hat), 0, 1.26, 0, 0.17, 0.04, 0.17); add(CYL, lam(hat), 0, 1.33, 0, 0.11, 0.14, 0.11);
  return { root: g, body };
}
function chest() {
  const g = new THREE.Group();
  const wood = lam(0x2f5a3a), band = new THREE.MeshBasicMaterial({ color: 0x6dff9a });
  const base = new THREE.Mesh(BOX, wood); base.scale.set(0.62, 0.36, 0.42); base.position.y = 0.18; g.add(base);
  const lid = new THREE.Group(); lid.position.set(0, 0.36, -0.21); g.add(lid);
  const top = new THREE.Mesh(BOX, wood); top.scale.set(0.64, 0.14, 0.44); top.position.set(0, 0.07, 0.21); lid.add(top);
  const b1 = new THREE.Mesh(BOX, band); b1.scale.set(0.66, 0.04, 0.46); b1.position.set(0, 0.02, 0.21); lid.add(b1);
  const lock = new THREE.Mesh(BOX, band); lock.scale.set(0.1, 0.12, 0.04); lock.position.set(0, 0.3, 0.22); g.add(lock);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: 0x4dff88, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(1.5, 1.2, 1); glow.position.y = 0.4; g.add(glow);
  return { root: g, lid, glow, band };
}
function ringMesh(color, r = 0.42, w = 0.06) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r - w, r, 36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.renderOrder = 4; return m;
}
const BLOB = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false });
function blob(r) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 16), BLOB); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; return m; }
// A battle model, recentred on its feet and stripped of its team base (the hub has its own rings).
function hubModel(type, team, cmd, scale, rival = null) {
  const m = createModel(type, team, cmd, rival), u = m.userData;
  for (const k of ['base', 'rim', 'aura', 'flash']) if (u[k]) u[k].visible = false;
  const box = new THREE.Box3().setFromObject(u.body), c = box.getCenter(new THREE.Vector3());
  u.body.position.x -= c.x; u.body.position.z -= c.z;
  const root = new THREE.Group(); m.scale.setScalar(scale); root.add(m);
  return { root, model: m, body: u.body, ud: u };
}

/* ------------------------------ HUD (DOM) ------------------------------ */
const CSS = `
body.exploring #hud,body.exploring #banner,body.exploring #rivalChip,body.exploring #ultBtn,body.exploring #ultPanel{display:none!important}
#xHud{position:fixed;inset:0;z-index:12;pointer-events:none;font-family:inherit;color:#eef3ff}
#xHud .xp{background:rgba(12,16,24,.82);border:1px solid #c9a96a66;border-radius:12px;box-shadow:0 6px 20px #0008;pointer-events:auto}
#xZone{position:absolute;left:calc(8px + var(--sal));top:calc(8px + var(--sat));max-width:calc(100% - 140px - var(--sal) - var(--sar));display:flex;align-items:center;gap:9px;padding:7px 12px 7px 9px}
#xZone .cmp{flex:none;width:30px;height:30px;border-radius:50%;border:1.5px solid #c9a96a;display:grid;place-items:center;font-size:13px;color:#ffd27a;font-weight:900;background:#0a0d14}
#xZone small{display:block;font-size:9px;letter-spacing:.18em;color:#e9c37a;font-weight:900}
#xZone b{display:block;font-size:13.5px;letter-spacing:.05em;font-weight:900;line-height:1.15}
#xSquad{position:absolute;left:calc(8px + var(--sal));top:calc(64px + var(--sat));display:flex;gap:4px;pointer-events:none}
#xSquad .sq{width:34px;height:34px;border-radius:9px;border:1.5px solid #3d5a7a;background:radial-gradient(#1d3556,#07101e);overflow:hidden;position:relative}
#xSquad .sq.lead{width:40px;height:40px;border-color:#c9a96a;margin-top:-3px}
#xSquad img{width:100%;height:100%;object-fit:cover;display:block}
#xMap{position:absolute;right:calc(8px + var(--sar));top:calc(8px + var(--sat));width:112px;padding:6px;text-align:center}
#xRadar{width:100px;height:100px;border-radius:50%;overflow:hidden;margin:0 auto;background:#0a1410;border:1px solid #2e6a4a;display:grid;place-items:center;position:relative}
#xRadar canvas{width:84px;height:65px;transform:rotate(45deg);image-rendering:pixelated}
#xCount{font-size:10px;font-weight:900;letter-spacing:.08em;margin-top:5px;color:#d9e6f5}
#xGold{font-size:12px;font-weight:900;color:#ffd36b;margin-top:2px}
#xMenu{position:absolute;right:calc(8px + var(--sar));top:calc(166px + var(--sat));width:112px;min-height:38px;font-size:12px;pointer-events:auto}
#xCam{position:absolute;right:calc(8px + var(--sar));top:calc(210px + var(--sat));width:112px;min-height:38px;font-size:11px;pointer-events:auto}
#xStick{position:absolute;left:calc(18px + var(--sal));bottom:calc(22px + var(--sab));width:124px;height:124px;border-radius:50%;background:radial-gradient(#ffffff14,#ffffff06 70%);border:2px solid #ffffff2a;pointer-events:auto;touch-action:none}
#xStick i{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:radial-gradient(#cfe6ff,#6f9ccc);box-shadow:0 4px 14px #0009;opacity:.85}
#xAct{position:absolute;right:calc(18px + var(--sar));bottom:calc(30px + var(--sab));min-width:128px;min-height:64px;border-radius:32px;font-size:14px;font-weight:950;letter-spacing:.06em;background:linear-gradient(#ffcf4d,#d8961a);color:#1d1400;border:2px solid #ffe7a6;pointer-events:auto;box-shadow:0 0 0 3px #ffc23a44,0 6px 18px #0009}
#xAct.enc{background:linear-gradient(#ff5a6e,#b8233c);color:#fff;border-color:#ffb0bb}
#xAct.lock{background:linear-gradient(#4a5568,#2d3748);color:#d6deea;border-color:#8a99b0}
#xAct small{display:block;font-size:9px;letter-spacing:.12em;color:inherit;opacity:.8;margin-top:1px}
#xToast{position:absolute;left:50%;bottom:calc(170px + var(--sab));transform:translateX(-50%);max-width:88vw;text-align:center;font-size:13px;font-weight:800;padding:9px 14px;border-radius:14px;background:rgba(10,14,22,.92);border:1px solid #c9a96a88;opacity:0;transition:opacity .25s;pointer-events:none}
#xToast.on{opacity:1}
#xToast b{color:#ffd36b}
.xb{position:absolute;transform:translate(-50%,-100%);background:#f4efe4;color:#1b1b20;font-size:12px;font-weight:800;padding:6px 10px;border-radius:10px;white-space:nowrap;box-shadow:0 3px 10px #0008;pointer-events:none}
.xb::after{content:'';position:absolute;left:50%;bottom:-6px;margin-left:-6px;border:6px solid transparent;border-bottom:0;border-top-color:#f4efe4}
.xb.mark{background:#ffd36b;font-size:15px;font-weight:950;padding:2px 9px;border-radius:50%}
.xb.mark::after{border-top-color:#ffd36b}
.xb.red{background:#ff4d63;color:#fff}.xb.red::after{border-top-color:#ff4d63}
#xShop .sheet{width:min(420px,100%)}
#xShop .row{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:12px;background:#0d1a2c;border:1.5px solid var(--rc,#2a4a6d);margin-top:8px;text-align:left}
#xShop .ico{flex:none;width:40px;height:40px;border-radius:10px;display:grid;place-items:center;font-size:20px;background:#07101e;border:1px solid var(--rc)}
#xShop .tx{flex:1;min-width:0}#xShop .nm{font-weight:900;font-size:13.5px}#xShop .nm i{font-style:normal;font-size:9.5px;letter-spacing:.14em;color:var(--rc);margin-left:6px}
#xShop .ds{font-size:11.5px;color:#a9bdd8;margin-top:2px}
#xShop .buy{flex:none;min-width:78px;min-height:42px;font-size:12px}
#xShop .gold{color:#ffd36b;font-weight:900}
#xFade{position:fixed;inset:0;z-index:40;background:#000;opacity:0;pointer-events:none;transition:opacity .4s}
#xFade.on{opacity:1;pointer-events:auto}
body.xScene #xHud{display:none}
#xScene{position:fixed;inset:0;z-index:14;pointer-events:auto;cursor:pointer}
#xScene .bar{position:absolute;left:0;right:0;height:11vh;background:#000;animation:xBar .5s ease-out}
#xScene .bar.t{top:0}#xScene .bar.b{bottom:0}
@keyframes xBar{from{transform:scaleY(0)}}
#xSkip{position:absolute;right:calc(10px + var(--sar));top:calc(11vh + 8px);min-height:34px;font-size:11px;padding:0 12px;z-index:2}
#xLine{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(11vh + 10px + var(--sab));width:min(620px,calc(100% - 20px));display:flex;gap:12px;align-items:flex-start;background:rgba(10,12,20,.92);border:1.5px solid #c9a96a;border-radius:14px;padding:12px 14px;box-shadow:0 8px 26px #000a;animation:xUp .35s ease-out}
@keyframes xUp{from{opacity:0;transform:translate(-50%,14px)}}
#xWho{flex:none;width:58px;height:58px;border-radius:50%;object-fit:cover;border:2px solid #c9a96a;background:#1a1410;image-rendering:pixelated}
#xLine b{display:block;font-size:12px;letter-spacing:.14em;font-weight:950;margin-bottom:3px}
#xLine p{margin:0;font-size:15px;line-height:1.35;font-weight:700;color:#f2ead8;min-height:2.7em}
#xLine.narr{border-color:#6a5a3a;background:rgba(6,8,12,.86)}#xLine.narr p{font-style:italic;color:#e9d7ae}
#xNext{position:absolute;right:12px;bottom:8px;color:#ffd36b;font-size:14px;animation:xBlink 1s infinite}
@keyframes xBlink{50%{opacity:.2}}
@media (orientation:landscape) and (max-height:540px){
  #xScene .bar{height:8vh}#xLine{bottom:calc(8vh + 6px)}#xSkip{top:calc(8vh + 6px)}#xLine p{font-size:14px;min-height:0}
  #xSquad{top:calc(58px + var(--sat))}#xMap{width:100px}#xRadar{width:84px;height:84px}#xMenu{top:calc(146px + var(--sat));width:100px}#xCam{top:calc(188px + var(--sat));width:100px}
  #xStick{width:108px;height:108px;bottom:calc(14px + var(--sab))}#xAct{bottom:calc(18px + var(--sab))}#xToast{bottom:calc(20px + var(--sab))}
}`;

const HUD_HTML = `
<div id="xZone" class="xp"><span class="cmp">N</span><div><small>EXPLORING:</small><b id="xZoneName"></b></div></div>
<div id="xSquad"></div>
<div id="xMap" class="xp"><div id="xRadar"><canvas width="102" height="78"></canvas></div><div id="xCount"></div><div id="xGold"></div></div>
<button id="xMenu" class="panel">☰ MENU</button>
<button id="xCam" class="panel" aria-label="Camera view">CAM · ISO</button>
<div id="xStick" aria-label="Move"><i></i></div>
<button id="xAct" class="hidden">INTERACT</button>
<div id="xToast"></div>
<div id="xBubbles"></div>`;

/* ------------------------------ controller ------------------------------ */
// deps: renderer, store, profile, sfx, thumb(type, team, size, cmd), portrait(type), onBattle(encounter), onExit(), onActive(bool), dev
export function initExplore(deps) {
  const { renderer, profile, sfx } = deps;
  const save = createExploreSave(deps.store);
  // The current zone (v2.22: Ashford or Khemet; you come back to the one you were last in).
  let zone, grid, W, H, look;
  const X = (x) => x - W / 2, Z = (z) => z - H / 2;
  function useZone(id) { zone = zoneOf(id); grid = buildGrid(zone); W = zone.w; H = zone.h; look = LOOKS[zone.theme] || LOOKS.ashford; }
  useZone(save.where);
  const done = { cache: (id) => save.cache(id), cleared: (id) => save.cleared(id), dev: !!deps.dev };
  let built = null, active = false, busy = false;
  const builtBy = {};   // zone id -> built scene (rebuilt when a gate / the temple seal changes)
  // Exits and bosses whose look depends on story progress.
  const openSig = () => [...zone.exits.filter((x) => exitOpen(x, done)).map((x) => x.id), ...zone.encounters.filter((e) => e.boss && save.cleared(e.id)).map((e) => e.id)].sort().join(',');
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const hud = document.createElement('div'); hud.id = 'xHud'; hud.className = 'hidden'; hud.innerHTML = HUD_HTML; document.body.appendChild(hud);
  const $ = (id) => document.getElementById(id);
  const shop = document.createElement('div'); shop.id = 'xShop'; shop.className = 'overlay hidden';
  shop.innerHTML = '<div class="sheet panel"><div class="logo-kicker">CAPSULE TRADER</div><div class="logo" id="xShopName" style="font-size:26px"></div><p class="note2" id="xShopInfo" style="text-align:center"></p><div id="xShopList"></div><div class="stack"><button id="xShopDone" class="primary">LEAVE STALL</button></div></div>';
  document.body.appendChild(shop);

  // Player state (cell units, continuous).
  const me = { x: zone.spawn.x, z: zone.spawn.z, face: zone.spawn.face, moving: false };
  let path = null, pending = null, aggroBlock = new Set(), near = null, lastSave = 0;
  const keys = new Set(); let stick = { x: 0, y: 0, id: null };

  /* ---------- scene ---------- */
  function ensureBuilt() {
    const sig = openSig(), have = builtBy[zone.id];
    if (have && have.sig === sig) { built = have; return; }
    if (have) have.scene.traverse((o) => { if (o.geometry && o.geometry !== BOX && o.geometry !== CYL && o.geometry !== CONE && o.geometry !== QUAD && o.geometry !== ROCK && o.geometry !== PRISM && o.isMesh && o.parent === have.city.group) o.geometry.dispose(); });
    build(new Set(sig ? sig.split(',') : [])); built.sig = sig; builtBy[zone.id] = built;
  }
  function build(open) {
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(look.hemi[0], look.hemi[1], look.hemi[2]));
    scene.add(new THREE.AmbientLight(look.amb[0], look.amb[1]));
    const moon = new THREE.DirectionalLight(look.sun[0], look.sun[1]); moon.position.set(...look.sunPos); scene.add(moon);
    scene.fog = new THREE.Fog(look.fog, 52, 80);
    const city = look.build(zone, grid, open); scene.add(city.group);
    const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.5, 140);
    // Player: Orphan Man, the squad lead.
    const pl = hubModel('symbol', 'player', 'orphan', 0.95);
    pl.root.add(ringMesh(0x5fe0ff, 0.46, 0.05)); pl.root.add(blob(0.34)); scene.add(pl.root);
    // Wild encounters: a battle model each, a red ring and a "!" when close.
    const encs = zone.encounters.map((e) => {
      const big = CONFIG.monsters[e.type].footprint;
      // A boss is its pixel sprite (like the ladder rivals) inside a glowing ward until its packs are beaten.
      const v = e.boss ? hubModel('symbol', 'enemy', 'cleo', 1.15, e.rival) : hubModel(e.type, 'enemy', null, big ? 0.62 : 0.85);
      v.root.add(ringMesh(e.boss ? 0xffc860 : 0xff3a4a, big || e.boss ? 0.95 : 0.5, 0.06)); v.root.add(blob(big || e.boss ? 0.7 : 0.36));
      v.root.position.set(X(e.x), 0, Z(e.z)); v.root.rotation.y = Math.PI * 0.75; scene.add(v.root);
      let ward = null;
      if (e.boss) {
        ward = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.6, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x3ff0e0, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
        ward.position.y = 1.3; v.root.add(ward);
      }
      return { e, v, ward, phase: hash(e.x, e.z) * 6 };
    });
    const caches = zone.caches.map((c) => { const k = chest(); k.root.position.set(X(c.x + 0.5), 0, Z(c.z + 0.5)); k.root.rotation.y = Math.PI / 4; scene.add(k.root); return { c, k }; });
    const npcs = zone.npcs.map((n, i) => { const p = townsperson(n.coat, n.hat); p.root.add(blob(0.26)); p.root.position.set(X(n.x + 0.5), 0, Z(n.z + 0.5)); p.root.rotation.y = i; scene.add(p.root); return { n, p, line: 0, phase: i * 1.7 }; });
    const trader = townsperson(0x6a4a2a, 0x2a1e14); trader.root.position.set(X(zone.trader.x), 0, Z(zone.trader.z - 0.4)); scene.add(trader.root);
    // Labels over the exits and the wild yard.
    const labels = [];
    const addLabel = (l) => { l.userData.base = l.scale.clone(); labels.push(l); scene.add(l); };
    for (const ex of zone.exits) {
      const on = exitOpen(ex, done), l = labelSprite(ex.label + (on ? ' ➜' : ' 🔒'), on ? { color: '#eafff0', border: '#5dff8f' } : undefined);
      l.position.set(X(ex.x), ex.z > H - 3 ? 2.2 : 3.2, Z(ex.z) - 0.6); addLabel(l);
    }
    for (const t of zone.labels || []) {
      const l = labelSprite(t.text, t.kind === 'wild' ? { color: '#fff', bg: 'rgba(120,14,28,.88)', border: '#ff5a6e', h: 0.55 } : { h: 0.42 });
      l.position.set(X(t.x), t.y, Z(t.z)); addLabel(l);
    }
    for (const s of zone.signs) { const l = labelSprite(s.text, { color: '#ffe3a0', bg: 'rgba(42,30,20,.95)', border: '#8a6a3a', h: 0.42 }); l.position.set(X(s.x), s.y, Z(s.z) + 0.1); addLabel(l); }
    // Tap-to-move target marker.
    const marker = ringMesh(0x5fe0ff, 0.3, 0.07); marker.visible = false; scene.add(marker);
    // Weather around the player: falling snow in Ashford, drifting embers and sand in Khemet.
    const N = 260, sp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { sp[i * 3] = (Math.random() - 0.5) * 26; sp[i * 3 + 1] = Math.random() * 9; sp[i * 3 + 2] = (Math.random() - 0.5) * 26; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const pt = look.particles;
    const snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: pt.color, size: 3, sizeAttenuation: false, transparent: true, opacity: pt.opacity, depthWrite: false }));
    snow.frustumCulled = false; scene.add(snow);
    const persp = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 90);
    built = { labels, scene, ortho: camera, persp, city, pl, encs, caches, npcs, trader, marker, snow, viewH: 20, zone: zone.id };
  }
  function syncEntities() {
    for (const { e, v, ward } of built.encs) { v.root.visible = !save.cleared(e.id); if (ward) ward.visible = !isOpen(e, done); }
    for (const { c, k } of built.caches) { const open = save.cache(c.id); k.lid.rotation.x = open ? -1.9 : 0; k.glow.visible = !open; k.band.color.setHex(open ? 0x50606a : 0x6dff9a); }
  }

  /* ---------- camera ---------- */
  // Two views, shared with the battle CAM button (settings.cam): 'tac' = 3/4 isometric, 'pov' = over Orphan Man's
  // shoulder (the game's Valkyria-style view). Shoulder: stick/keys move relative to where you look, drag looks around.
  const CAM_DIR = new THREE.Vector3(1, 1.15, 1).normalize();
  let pov = deps.getCam ? deps.getCam() === 'pov' : false, camYaw = 0, lookPitch = 0;
  const cam = () => (pov ? built.persp : built.ortho);
  function applyView() {
    if (!built) return;
    built.scene.fog.near = pov ? 9 : 52; built.scene.fog.far = pov ? 40 : 80;
    const g = built.city.glow.material; g.sizeAttenuation = pov; g.needsUpdate = true;
    $('xCam').innerHTML = 'CAM · ' + (pov ? 'BEHIND' : 'ISO');
    for (const l of built.labels) { l.scale.copy(l.userData.base).multiplyScalar(pov ? 0.45 : 1); l.material.depthTest = pov; l.material.needsUpdate = true; }
    fit();
  }
  function setPov(on) {
    pov = !!on; camYaw = me.face; lookPitch = 0;
    if (deps.setCam) deps.setCam(pov ? 'pov' : 'tac');
    applyView(); placeCamera(true);
  }
  function fit() {
    if (!built) return;
    built.persp.aspect = innerWidth / innerHeight; built.persp.updateProjectionMatrix();
    const a = innerWidth / innerHeight, cam = built.ortho;
    const viewW = a < 1 ? 11.5 : Math.max(16, 13 * a), viewH = viewW / a;
    cam.left = -viewW / 2; cam.right = viewW / 2; cam.top = viewH / 2; cam.bottom = -viewH / 2; cam.updateProjectionMatrix();
    built.viewH = viewH;
    const pxPerUnit = innerHeight / viewH * Math.min(devicePixelRatio || 1, 2);
    built.city.glow.material.size = pov ? 1.6 : pxPerUnit * 1.5;
    built.snow.material.size = Math.max(2, pxPerUnit * look.particles.size);
  }
  const camTarget = new THREE.Vector3(), povPos = new THREE.Vector3(), povDir = new THREE.Vector3(), tmp = new THREE.Vector3();
  const tall = (wx, wz) => { const c = cellAt(grid, Math.floor(wx + W / 2), Math.floor(wz + H / 2)); return c === '#' || c === 'G' || c === 'K'; };
  function placeCamera(snap, dt = 0) {
    const f = scene && scene.focus;
    const goal = f ? _p.set(X(f.x), 0.6, Z(f.z)) : _p.set(X(me.x), 0.6, Z(me.z));
    const zoom = scene ? 1.2 : 1, o = built.ortho;
    if (Math.abs(o.zoom - zoom) > 0.001) { o.zoom += (zoom - o.zoom) * (snap ? 1 : 1 - Math.exp(-dt * 3)); o.updateProjectionMatrix(); }
    if (snap || (!scene && camTarget.distanceTo(goal) > 8)) camTarget.copy(goal); else camTarget.lerp(goal, 1 - Math.exp(-dt * (scene ? 2.6 : 7)));
    if (!pov) { cam().position.copy(camTarget).addScaledVector(CAM_DIR, 60); cam().lookAt(camTarget); return; }
    // Shoulder view: behind Orphan Man and a little to his right, pulled in so a building never sits between.
    const pitch = Math.max(-1.0, Math.min(0.35, -0.3 + lookPitch));
    povDir.set(Math.sin(camYaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(camYaw) * Math.cos(pitch));
    const head = tmp.set(X(me.x), 1.25, Z(me.z)), wide = Math.min(1, (innerWidth / innerHeight) * 1.4);
    const sx = -Math.cos(camYaw) * 0.55 * wide, sz = Math.sin(camYaw) * 0.55 * wide;
    const B = 3.6 + (1 - wide) * 1.0; let back = B;
    for (let d = 0.3; d <= back; d += 0.15) if (tall(head.x - povDir.x * d + sx * d / back, head.z - povDir.z * d + sz * d / back)) { back = Math.max(0.6, d - 0.35); break; }
    const want = _s.set(head.x - povDir.x * back + sx * Math.min(1, back / B), head.y - povDir.y * back + 0.5, head.z - povDir.z * back + sz * Math.min(1, back / B));
    if (snap) povPos.copy(want); else povPos.lerp(want, 1 - Math.exp(-dt * 9));
    const c = built.persp; c.position.copy(povPos); c.lookAt(_p.copy(povPos).add(povDir));
  }
  addEventListener('resize', () => { if (active) fit(); });

  /* ---------- HUD ---------- */
  function paintSquad() {
    const box = $('xSquad'); box.innerHTML = '';
    const add = (src, lead) => { const d = document.createElement('div'); d.className = 'sq' + (lead ? ' lead' : ''); if (src) { const i = new Image(); i.src = src; i.alt = ''; d.appendChild(i); } box.appendChild(d); };
    add(deps.thumb('symbol', 'player', 96, 'orphan'), true);
    for (const t of profile.team) add(deps.portrait(t) || deps.thumb(t, 'player', 96));
  }
  function paintCounts() {
    const c = zone.caches.filter((x) => save.cache(x.id)).length, w = zone.encounters.filter((x) => !x.boss && !save.cleared(x.id)).length;
    const boss = zone.encounters.find((x) => x.boss);
    $('xCount').textContent = 'CACHES ' + c + '/' + zone.caches.length + ' · WILD ' + w + (boss ? (save.cleared(boss.id) ? ' · BOSS ✓' : ' · BOSS') : '');
    $('xGold').textContent = '◆ ' + save.gold + ' GOLD';
  }
  let radarBase = null;
  function paintRadarBase() {
    const c = document.createElement('canvas'); c.width = W * 3; c.height = H * 3;
    const g = c.getContext('2d');
    const col = look.radar;
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) { g.fillStyle = col[grid[z][x]] || '#0f2a1c'; g.fillRect(x * 3, z * 3, 3, 3); }
    radarBase = c;
  }
  function paintRadar() {
    const cv = hud.querySelector('#xRadar canvas'), g = cv.getContext('2d');
    g.clearRect(0, 0, cv.width, cv.height); g.drawImage(radarBase, 0, 0);
    const dot = (x, z, color, r = 2.2) => { g.fillStyle = color; g.beginPath(); g.arc(x * 3, z * 3, r, 0, 7); g.fill(); };
    for (const e of zone.encounters) if (!save.cleared(e.id)) dot(e.x, e.z, e.boss ? (isOpen(e, done) ? '#ffc860' : '#3ff0e0') : '#ff4d5e', e.boss ? 3 : 2.2);
    for (const c of zone.caches) if (!save.cache(c.id)) dot(c.x + 0.5, c.z + 0.5, '#5dff8f');
    dot(zone.trader.x, zone.trader.z, '#ffd36b');
    for (const ex of zone.exits) dot(ex.x, ex.z, exitOpen(ex, done) ? '#5dff8f' : '#c8d4e8', 1.8);
    dot(me.x, me.z, '#5fe0ff', 3);
    // Turn the map so "up" is where the camera looks (45° for the isometric view, your heading in the shoulder view).
    const ang = pov ? Math.atan2(-Math.sin(camYaw), -Math.cos(camYaw)) : Math.PI / 4;
    cv.style.transform = 'rotate(' + ang.toFixed(3) + 'rad)';
  }
  let toastT = null;
  function toast(html, ms = 2200) {
    const t = $('xToast'); t.innerHTML = html; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
  }
  const ACT = { encounter: ['⚔ ENGAGE', 'enc'], cache: ['✦ OPEN CACHE', ''], trader: ['◆ TRADE', ''], npc: ['💬 TALK', ''], exit: ['🔒 LOCKED', 'lock'] };
  function paintAct() {
    const b = $('xAct');
    if (!near || busy) { b.classList.add('hidden'); return; }
    let [label, cls] = ACT[near.kind];
    let sub = near.kind === 'encounter' ? near.e.name.toUpperCase() : near.kind === 'exit' ? 'COMING SOON' : 'INTERACT';
    if (near.kind === 'encounter' && near.e.boss) { if (isOpen(near.e, done)) label = '⚔ CHALLENGE'; else { label = '🔒 SEALED'; cls = 'lock'; } sub = 'BOSS · ' + near.e.name.split(',')[0].toUpperCase(); }
    if (near.kind === 'exit' && exitOpen(near.e, done)) { label = '➜ TRAVEL'; cls = ''; sub = near.e.label; }
    else if (near.kind === 'exit' && near.e.to) sub = 'SEALED';
    b.className = cls; b.innerHTML = label + '<small>' + sub + '</small>';
  }
  // Speech bubbles and markers, positioned over the 3D scene every frame.
  const bubbles = new Map();
  function bubble(key, text, x, y, z, cls = '') {
    let el = bubbles.get(key);
    if (!el) { el = document.createElement('div'); el.className = 'xb'; $('xBubbles').appendChild(el); bubbles.set(key, el); }
    el.className = 'xb ' + cls; if (el.textContent !== text) el.textContent = text;
    _v.set(x, y, z).project(cam());
    el.style.display = _v.z > 1 || Math.abs(_v.x) > 1.2 || Math.abs(_v.y) > 1.2 ? 'none' : '';
    el.style.left = ((_v.x * 0.5 + 0.5) * innerWidth) + 'px'; el.style.top = ((-_v.y * 0.5 + 0.5) * innerHeight) + 'px';
    el.dataset.seen = '1';
  }
  function updateBubbles(T) {
    for (const el of bubbles.values()) el.dataset.seen = '';
    for (const o of built.npcs) {
      const c = entityCentre(o.n, true);
      if (Math.hypot(me.x - c.x, me.z - c.z) < RANGE.bubble) bubble('n' + o.n.id, o.n.lines[o.line % o.n.lines.length], X(c.x), 1.75, Z(c.z));
    }
    if (Math.hypot(me.x - zone.trader.x, me.z - zone.trader.z) < RANGE.bubble) bubble('trader', zone.trader.line, X(zone.trader.x), 2.0, Z(zone.trader.z - 0.4));
    if (near && near.kind !== 'npc') {
      const c = entityCentre(near.e, near.kind === 'cache'), red = near.kind === 'encounter';
      bubble('mark', '!', X(c.x), red ? 1.9 : near.kind === 'exit' ? 1.2 : 1.25 + 0.06 * Math.sin(T * 6), Z(c.z), 'mark' + (red ? ' red' : ''));
    }
    for (const [k, el] of bubbles) if (!el.dataset.seen) { el.remove(); bubbles.delete(k); }
  }

  /* ---------- interactions ---------- */
  function interact(n = near) {
    if (!n || busy) return;
    if (n.kind === 'encounter') return engage(n.e);
    if (n.kind === 'cache') return openCache(n.e);
    if (n.kind === 'trader') return openShop();
    if (n.kind === 'npc') { const o = built.npcs.find((x) => x.n === n.e); o.line++; sfx.select(); return; }
    if (n.kind === 'exit') { if (exitOpen(n.e, done)) return travel(n.e); sfx.error(); toast('🔒 ' + n.e.msg); }
  }
  function openCache(c) {
    if (!save.openCache(c.id)) return;
    sfx.bright();
    let msg;
    if (c.reward.card) {
      const ids = rewardChoices(1, Math.random, profile.collection, { boost: { uncommon: 2, rare: 2 } });
      if (ids.length) {
        const res = profile.addCard(ids[0], 1), card = CARDS[ids[0]];
        msg = (res.isNew ? 'NEW CARD: ' : 'CARD LEVEL UP: ') + '<b>' + card.icon + ' ' + card.name + '</b>' + (res.isNew ? '' : ' → Lv ' + res.level);
      } else { save.addGold(100); msg = 'Capsule cache: <b>+100 GOLD</b>'; }
    } else { save.addGold(c.reward.gold); msg = 'Capsule cache: <b>+' + c.reward.gold + ' GOLD</b>'; }
    const n = zone.caches.filter((x) => save.cache(x.id)).length;
    toast(msg + '<br>Caches ' + n + '/' + zone.caches.length, 2600);
    syncEntities(); paintCounts();
  }
  function paintShop() {
    const offers = save.offers(zone.id, profile.collection), list = $('xShopList'); list.innerHTML = '';
    $('xShopInfo').innerHTML = 'You have <span class="gold">◆ ' + save.gold + ' gold</span>. Win wild fights and open caches to earn more.';
    // v2.19: the Black Market Thug is for hire here too (until he is on your roster).
    for (const [id, h] of Object.entries(HUMAN_UNLOCK)) {
      if (!h.price || profile.isUnlocked(id)) continue;
      const m = CONFIG.monsters[id], row = document.createElement('div');
      row.className = 'row'; row.style.setProperty('--rc', '#cfd8e2'); row.id = 'xHire-' + id;
      row.innerHTML = '<span class="ico">⚙</span><span class="tx"><span class="nm">' + m.name + '<i>HIRE</i></span><span class="ds" style="display:block">Joins your roster for good. ' + m.role + ' · ' + m.ability.name + '.</span></span>';
      const b = document.createElement('button'); b.className = 'buy primary'; b.textContent = '◆ ' + h.price; b.disabled = save.gold < h.price;
      b.addEventListener('click', () => {
        if (profile.isUnlocked(id) || !save.spend(h.price)) { sfx.error(); return; }
        profile.recruit(id); sfx.bright();
        toast('Hired <b>' + m.name + '</b> · add him in Edit Team');
        paintShop(); paintCounts();
      });
      row.appendChild(b); list.appendChild(row);
    }
    offers.forEach((o, i) => {
      if (!o) return;
      const c = CARDS[o.id], have = profile.level(o.id), row = document.createElement('div');
      row.className = 'row'; row.style.setProperty('--rc', RARITY[c.rarity].color);
      row.innerHTML = '<span class="ico">' + c.icon + '</span><span class="tx"><span class="nm">' + c.name + '<i>' + c.rarity.toUpperCase() + '</i></span><span class="ds" style="display:block">' + c.text(Math.min(c.max, have + 1)) + (have ? ' · level up to ' + (have + 1) : ' · new') + '</span></span>';
      const b = document.createElement('button'); b.className = 'buy primary'; b.textContent = '◆ ' + o.price; b.disabled = save.gold < o.price;
      b.addEventListener('click', () => {
        const id = save.buy(zone.id, i, profile.collection);
        if (!id) { sfx.error(); return; }
        const res = profile.addCard(id, 1); sfx.bright();
        toast((res.isNew ? 'Bought <b>' : 'Leveled up <b>') + CARDS[id].icon + ' ' + CARDS[id].name + '</b>' + (res.equipped ? ' · equipped' : ' · in your collection'));
        paintShop(); paintCounts();
      });
      row.appendChild(b); list.appendChild(row);
    });
    if (!offers.some(Boolean)) list.insertAdjacentHTML('beforeend', '<p class="note2">Sold out — you own every card at max level.</p>');
  }
  function openShop() { sfx.select(); shop.classList.remove('hidden'); paintShop(); }
  $('xShopDone').addEventListener('click', () => { sfx.deselect(); shop.classList.add('hidden'); });

  async function engage(e) {
    if (busy) return;
    if (e.boss && !isOpen(e, done)) { sfx.error(); toast('🔒 ' + e.locked); return; }
    busy = true; path = null; pending = null; built.marker.visible = false; paintAct();
    save.setPos(zone.id, me.x, me.z, me.face);
    if (e.boss && zone.scenes && zone.scenes.bossBefore) await playScene(zone.scenes.bossBefore);
    sfx.windup(); toast(e.boss ? '⚔ <b>BOSS: ' + e.name.toUpperCase() + '</b><br>' + e.blurb : '⚔ <b>' + (e.human ? e.name.toUpperCase() : 'WILD ' + CONFIG.monsters[e.type].name.toUpperCase()) + '!</b><br>' + e.blurb, 1200);
    setTimeout(() => { leave(); deps.onBattle(e); }, 850);
  }
  // Walk through an open gate into another zone (fade out, swap the scene, fade in, then any story beats).
  const fadeEl = document.createElement('div'); fadeEl.id = 'xFade'; document.body.appendChild(fadeEl);
  const fade = (on) => new Promise((res) => { fadeEl.classList.toggle('on', on); setTimeout(res, 420); });
  async function travel(x) {
    if (busy) return;
    busy = true; path = null; pending = null; built.marker.visible = false; paintAct(); sfx.select();
    save.setPos(zone.id, me.x, me.z, me.face);
    await fade(true);
    useZone(x.to); save.setPos(zone.id, x.arrive.x, x.arrive.z, x.arrive.face); save.setWhere(zone.id);
    prepare(); busy = false;
    if (deps.onZone) deps.onZone(zone);
    toast('<b>' + zone.name.toUpperCase() + '</b>', 1800);
    await fade(false);
    storyBeats();
  }

  /* ---------- cut scenes (v2.22) ---------- */
  // Letterbox bars + a dialogue box; the camera glides to each shot's focus (always the isometric view).
  const sceneEl = document.createElement('div'); sceneEl.id = 'xScene'; sceneEl.className = 'hidden';
  sceneEl.innerHTML = '<i class="bar t"></i><i class="bar b"></i><button id="xSkip" class="panel">SKIP ▸▸</button><div id="xLine"><img id="xWho" alt=""><div><b id="xName"></b><p id="xText"></p></div><span id="xNext">▸</span></div>';
  document.body.appendChild(sceneEl);
  let scene = null;
  const speakerImg = (who) => who === 'orphan' ? deps.thumb('symbol', 'player', 96, 'orphan') : who === 'enforcer' ? deps.thumb('enforcer', 'enemy', 96) : who === 'narrator' ? '' : portraitURL(who);
  function showLine() {
    const l = scene.lines[scene.i], sp = SPEAKERS[l.who] || SPEAKERS.narrator;
    if (l.focus !== undefined) scene.focus = l.focus;
    const img = $('xWho'), src = speakerImg(l.who);
    img.style.display = src ? '' : 'none'; if (src) img.src = src;
    $('xName').textContent = sp.name.toUpperCase(); $('xName').style.color = sp.color;
    $('xLine').classList.toggle('narr', l.who === 'narrator');
    scene.t = 0; scene.shown = 0; $('xText').textContent = '';
  }
  function playScene(id) {
    const lines = SCENES[id];
    if (!lines || save.seen(id) || scene) return Promise.resolve(false);
    return new Promise((resolve) => {
      scene = { id, lines, i: 0, focus: null, t: 0, shown: 0, resolve, pov };
      path = null; pending = null; if (built) built.marker.visible = false;
      if (pov) { pov = false; applyView(); }
      document.body.classList.add('xScene'); sceneEl.classList.remove('hidden');
      showLine();
    });
  }
  function endScene() {
    const s = scene; if (!s) return;
    save.see(s.id); scene = null;
    document.body.classList.remove('xScene'); sceneEl.classList.add('hidden');
    if (s.pov) { pov = true; camYaw = me.face; applyView(); }
    paintCounts(); paintRadar();
    s.resolve(true);
  }
  function advance() {
    if (!scene) return;
    const text = scene.lines[scene.i].text;
    if (scene.shown < text.length) { scene.t = 99; return; }
    sfx.select();
    if (++scene.i >= scene.lines.length) endScene(); else showLine();
  }
  sceneEl.addEventListener('click', (e) => { if (e.target.id === 'xSkip') return; advance(); });
  $('xSkip').addEventListener('click', () => { sfx.deselect(); endScene(); });
  // Story beats for the current zone, in order (each plays once).
  async function storyBeats() {
    const sc = zone.scenes || {};
    if (sc.enter) await playScene(sc.enter);
    const packs = sc.clearedBy || zone.encounters.filter((e) => !e.boss).map((e) => e.id);
    if (sc.cleared && packs.length && packs.every((id) => save.cleared(id))) await playScene(sc.cleared);
    const boss = zone.encounters.find((e) => e.boss);
    if (boss && sc.bossWon && save.cleared(boss.id)) await playScene(sc.bossWon);
  }

  /* ---------- input ---------- */
  const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function onTap(cx, cy) {
    if (!active || busy || scene) return;
    const r = renderer.domElement.getBoundingClientRect();
    // Tapped a monster / chest / person / stall? Compare on screen, since tall things stand "above" their tile.
    const cands = [];
    for (const e of zone.encounters) if (!save.cleared(e.id)) cands.push({ kind: 'encounter', e, c: entityCentre(e), y: e.boss ? 1.1 : 0.6 });
    for (const c of zone.caches) if (!save.cache(c.id)) cands.push({ kind: 'cache', e: c, c: entityCentre(c, true), y: 0.3 });
    for (const n of zone.npcs) cands.push({ kind: 'npc', e: n, c: entityCentre(n, true), y: 0.7 });
    cands.push({ kind: 'trader', e: zone.trader, c: entityCentre(zone.trader), y: 1.0 });
    for (const x of zone.exits) cands.push({ kind: 'exit', e: x, c: entityCentre(x), y: 1.2 });
    let best = null, bd = 34;
    for (const k of cands) {
      _v.set(X(k.c.x), k.y, Z(k.c.z)).project(cam());
      if (_v.z > 1) continue;
      const d = Math.hypot((_v.x * 0.5 + 0.5) * r.width + r.left - cx, (-_v.y * 0.5 + 0.5) * r.height + r.top - cy);
      if (d < bd) { bd = d; best = k; }
    }
    let tx, tz;
    if (best) {
      if (near && near.e === best.e) { interact(near); return; }
      tx = Math.floor(best.c.x); tz = Math.floor(best.c.z); pending = best;
    } else {
      ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, cam());
      const hit = raycaster.ray.intersectPlane(ground, _p); if (!hit) return;
      tx = Math.floor(hit.x + W / 2); tz = Math.floor(hit.z + H / 2); pending = null;
    }
    const p = findPath(grid, { x: Math.floor(me.x), z: Math.floor(me.z) }, { x: tx, z: tz });
    if (!p) { sfx.error(); return; }
    path = p;
    if (best && best.kind === 'encounter' && !best.e.boss) path.push({ x: best.c.x - 0.5, z: best.c.z - 0.5, exact: true });
    const end = path[path.length - 1] || { x: Math.floor(me.x), z: Math.floor(me.z) };
    built.marker.position.set(X(end.x + 0.5), 0.05, Z(end.z + 0.5)); built.marker.visible = !best;
    sfx.move();
  }
  const dom = renderer.domElement;
  let tap = null;
  let drag = null;
  dom.addEventListener('pointerdown', (e) => { if (active) { tap = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; drag = pov ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null; } });
  dom.addEventListener('pointermove', (e) => {
    if (!active || !drag || e.pointerId !== drag.id) return;
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12) tap = null;   // a drag is never a tap
    if (tap) return;
    camYaw -= (e.clientX - drag.x) * 0.008; lookPitch = Math.max(-0.8, Math.min(0.55, lookPitch - (e.clientY - drag.y) * 0.005));
    drag.x = e.clientX; drag.y = e.clientY;
  });
  const endDrag = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
  dom.addEventListener('pointercancel', endDrag);
  dom.addEventListener('pointerup', (e) => {
    endDrag(e);
    if (!active || !tap || e.pointerId !== tap.id) return;
    if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 14 && performance.now() - tap.t < 600) onTap(e.clientX, e.clientY);
    tap = null;
  });
  const stickEl = $('xStick'), knob = stickEl.querySelector('i');
  const stickMove = (e) => {
    const r = stickEl.getBoundingClientRect(), R = r.width / 2;
    let dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - R) / R; const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    stick.x = dx; stick.y = dy; knob.style.transform = 'translate(' + dx * R * 0.6 + 'px,' + dy * R * 0.6 + 'px)';
  };
  stickEl.addEventListener('pointerdown', (e) => { e.preventDefault(); stick.id = e.pointerId; try { stickEl.setPointerCapture(e.pointerId); } catch { /* old Safari */ } stickMove(e); });
  stickEl.addEventListener('pointermove', (e) => { if (e.pointerId === stick.id) stickMove(e); });
  const stickEnd = (e) => { if (e.pointerId !== stick.id) return; stick = { x: 0, y: 0, id: null }; knob.style.transform = ''; };
  stickEl.addEventListener('pointerup', stickEnd); stickEl.addEventListener('pointercancel', stickEnd);
  $('xAct').addEventListener('click', () => interact());
  $('xMenu').addEventListener('click', () => { sfx.select(); exitHub(); });
  $('xCam').addEventListener('click', () => { sfx.select(); setPov(!pov); });
  addEventListener('keydown', (e) => {
    if (!active) return;
    const k = e.key.toLowerCase();
    if (!shop.classList.contains('hidden')) { if (k === 'escape') shop.classList.add('hidden'); return; }
    if (scene) { if (k === 'escape') endScene(); else if (k === 'e' || k === 'enter' || k === ' ') { e.preventDefault(); advance(); } return; }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); e.preventDefault(); }
    else if (k === 'e' || k === 'enter' || k === ' ') { e.preventDefault(); interact(); }
    else if (k === 'escape') exitHub();
    else if (k === 'c') setPov(!pov);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  // Gamepad (v2.35, main.js calls this each frame while a pad is in use): left stick / d-pad walk, right stick
  // looks around in the shoulder view, A interact, RT camera, ☰ menu; in a cut scene A = next line, B = skip.
  let padMove = { x: 0, y: 0 }, padLook = false;
  function pad(f, dt) {
    padMove = { x: 0, y: 0 }; padLook = false;
    if (!active) return;
    if (scene) { if (f.pressed.has('A')) advance(); else if (f.pressed.has('B') || f.pressed.has('MENU')) { sfx.deselect(); endScene(); } return; }
    const P = f.pressed, h = f.held;
    padMove.x = Math.max(-1, Math.min(1, f.ls.x + (h.has('LEFT') ? -1 : h.has('RIGHT') ? 1 : 0)));
    padMove.y = Math.max(-1, Math.min(1, f.ls.y + (h.has('UP') ? -1 : h.has('DOWN') ? 1 : 0)));
    if (pov && (f.rs.x || f.rs.y)) { camYaw -= f.rs.x * dt * 2.4; lookPitch = Math.max(-0.8, Math.min(0.55, lookPitch - f.rs.y * dt * 1.4)); padLook = true; }
    if (busy) return;
    if (P.has('A')) interact();
    else if (P.has('RT')) { sfx.select(); setPov(!pov); }
    else if (P.has('MENU') || P.has('VIEW')) { sfx.select(); exitHub(); }
  }
  addEventListener('blur', () => keys.clear());

  /* ---------- per-frame ---------- */
  const SPEED = 3.6, right = new THREE.Vector3(), fwd = new THREE.Vector3();
  let T = 0, radarT = 0;
  function frame(dt) {
    if (!built) return;
    T += dt;
    let ix = stick.x + padMove.x, iy = stick.y + padMove.y;
    const padL = padLook; padLook = false; padMove = { x: 0, y: 0 };   // the pad sets it again next frame (a tap switches the pad off mid-walk)
    if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
    if (keys.has('d') || keys.has('arrowright')) ix += 1;
    if (keys.has('w') || keys.has('arrowup')) iy -= 1;
    if (keys.has('s') || keys.has('arrowdown')) iy += 1;
    let mx = 0, mz = 0, mag = Math.min(1, Math.hypot(ix, iy));
    const canMove = !busy && !scene && shop.classList.contains('hidden');
    if (scene) { scene.t += dt; const text = scene.lines[scene.i].text, n = Math.min(text.length, Math.floor(scene.t * 45)); if (n !== scene.shown) { scene.shown = n; $('xText').textContent = text.slice(0, n); } }
    if (canMove && mag > 0.15) {
      // Screen directions on the ground: right = camera right, up = away from the camera.
      right.setFromMatrixColumn(cam().matrixWorld, 0).setY(0).normalize();
      if (pov) fwd.set(Math.sin(camYaw), 0, Math.cos(camYaw)); else fwd.set(-CAM_DIR.x, 0, -CAM_DIR.z).normalize();
      const l = Math.hypot(ix, iy);
      mx = (right.x * ix - fwd.x * iy) / l; mz = (right.z * ix - fwd.z * iy) / l;
      path = null; pending = null; built.marker.visible = false;
    } else if (canMove && path && path.length) {
      const wpt = path[0], gx = wpt.x + 0.5, gz = wpt.z + 0.5, dx = gx - me.x, dz = gz - me.z, d = Math.hypot(dx, dz);
      if (d < 0.12) { path.shift(); if (!path.length) { built.marker.visible = false; arrive(); } }
      else { mx = dx / d; mz = dz / d; mag = Math.min(1, d / (SPEED * dt + 1e-6)); if (mag < 0.16) mag = 0.16; }
    } else mag = 0;
    me.moving = mag > 0.15 && (mx || mz);
    if (me.moving) {
      const step = SPEED * mag * dt, before = { x: me.x, z: me.z };
      const p = moveCircle(grid, me, mx * step, mz * step, 0.28); me.x = p.x; me.z = p.z;
      if (path && Math.hypot(me.x - before.x, me.z - before.z) < step * 0.05) { path = null; built.marker.visible = false; }   // stuck on a corner
      let a = Math.atan2(mx, mz), d = a - me.face; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      me.face += d * Math.min(1, dt * 12);
      if (pov && !drag && !padL) { let e = me.face - camYaw; while (e > Math.PI) e -= Math.PI * 2; while (e < -Math.PI) e += Math.PI * 2; camYaw += e * (1 - Math.exp(-dt * (iy < -0.3 || path ? 2.4 : 0.6))); }
      if (T - lastSave > 3) { lastSave = T; save.setPos(zone.id, me.x, me.z, me.face); }
    }
    // Player model.
    const pl = built.pl;
    pl.root.position.set(X(me.x), 0, Z(me.z)); pl.root.rotation.y = me.face;
    if (pl.ud.cmdAnim) pl.ud.cmdAnim(T, dt);
    pl.body.position.y = me.moving ? Math.abs(Math.sin(T * 11)) * 0.06 : Math.sin(T * 2) * 0.015;
    pl.body.rotation.x = me.moving ? 0.1 : 0;
    // Wild monsters idle and watch you; NPCs bob and turn to you when close.
    for (const o of built.encs) {
      if (!o.v.root.visible) continue;
      o.v.body.position.y = Math.sin(T * 2.2 + o.phase) * 0.04;
      for (const s of o.v.ud.spin || []) { if (s.kind === 'spin') s.o.rotation.y += dt * s.speed; else s.o.rotation.x = -0.3 + Math.sin(T * 5 + o.phase) * 0.12 * s.s; }
      if (!CONFIG.monsters[o.e.type].footprint) o.v.root.rotation.y = Math.atan2(me.x - o.e.x, me.z - o.e.z);
      if (o.v.ud.cmdAnim) o.v.ud.cmdAnim(T, dt);
      if (o.ward && o.ward.visible) { o.ward.material.opacity = 0.16 + 0.08 * Math.sin(T * 2.4); o.ward.rotation.y += dt * 0.6; }
    }
    for (const o of built.npcs) {
      o.p.body.position.y = Math.abs(Math.sin(T * 1.6 + o.phase)) * 0.02;
      const c = entityCentre(o.n, true);
      if (Math.hypot(me.x - c.x, me.z - c.z) < RANGE.bubble) o.p.root.rotation.y = Math.atan2(me.x - c.x, me.z - c.z);
    }
    built.trader.body.rotation.y = Math.sin(T * 0.8) * 0.4;
    for (const { k } of built.caches) if (k.glow.visible) k.glow.material.opacity = 0.45 + 0.3 * Math.sin(T * 3);
    if (built.marker.visible) built.marker.scale.setScalar(1 + 0.15 * Math.sin(T * 8));
    // Snow follows the camera.
    const sp = built.snow.geometry.attributes.position, ca = sp.array;
    const fall = look.particles.fall;
    for (let i = 0; i < ca.length; i += 3) { ca[i + 1] -= dt * fall * (1 + (i % 7) * 0.09); ca[i] += Math.sin(T + i) * dt * (fall < 0 ? 0.5 : 0.15); if (ca[i + 1] < 0) ca[i + 1] += 9; else if (ca[i + 1] > 9) ca[i + 1] -= 9; }
    sp.needsUpdate = true; built.snow.position.set(camTarget.x, 0, camTarget.z);
    // Interactions.
    if (!busy && !scene) {
      near = nearestInteractable(zone, me, done);
      for (const id of [...aggroBlock]) { const e = zone.encounters.find((x) => x.id === id); if (!e || Math.hypot(me.x - e.x, me.z - e.z) > RANGE.aggro + 0.4) aggroBlock.delete(id); }
      const ag = aggroEncounter(zone, me, done);
      if (ag && !aggroBlock.has(ag.id)) engage(ag);
    }
    if (scene) near = null;
    paintAct();
    placeCamera(false, dt);
    updateBubbles(T);
    if ((radarT += dt) > 0.15) { radarT = 0; paintRadar(); }
    renderer.render(built.scene, cam());
  }
  function arrive() {
    if (!pending) return;
    const p = pending; pending = null;
    const n = nearestInteractable(zone, me, done);
    if (n && n.e === p.e && p.kind !== 'encounter') interact(n);
  }

  /* ---------- enter / leave ---------- */
  let prevClear = 0;
  // Sets up the current zone: scene, your spot, HUD.
  function prepare() {
    ensureBuilt();
    // v2.33: encounters that gained a recruit later (Cleo's devotees in Khemet) pay it out if already beaten.
    const late = [];
    for (const z of Object.values(ZONES)) for (const e of z.encounters) if (e.recruit && save.cleared(e.id) && profile.recruit(e.recruit)) late.push(CONFIG.monsters[e.recruit].name);
    if (late.length) setTimeout(() => toast('⚙ <b>' + late.join(', ') + '</b> joined your roster for battles you already won · add them in Edit Team', 3200), 400);
    const p = save.pos(zone.id);
    if (p && !gridSolidAt(p.x, p.z)) { me.x = p.x; me.z = p.z; me.face = p.face; } else { me.x = zone.spawn.x; me.z = zone.spawn.z; me.face = zone.spawn.face; }
    aggroBlock = new Set(zone.encounters.filter((e) => Math.hypot(me.x - e.x, me.z - e.z) <= RANGE.aggro + 0.4).map((e) => e.id));
    path = null; pending = null; built.marker.visible = false; near = null;
    $('xZoneName').textContent = zone.name.toUpperCase(); $('xShopName').textContent = zone.trader.name.toUpperCase();
    renderer.setClearColor(look.clear, 1);
    camYaw = me.face; lookPitch = 0;
    syncEntities(); paintRadarBase(); paintCounts(); applyView(); placeCamera(true);
  }
  function enter() {
    if (save.where !== zone.id) useZone(save.where);
    busy = false;
    active = true; document.body.classList.add('exploring'); hud.classList.remove('hidden');
    prevClear = renderer.getClearAlpha();
    pov = deps.getCam ? deps.getCam() === 'pov' : pov;
    prepare(); paintSquad();
    if (deps.onActive) deps.onActive(true);
    storyBeats();
  }
  const gridSolidAt = (x, z) => !WALKABLE.has(cellAt(grid, Math.floor(x), Math.floor(z)));
  function leave() {
    if (scene) endScene();
    active = false; document.body.classList.remove('exploring'); hud.classList.add('hidden'); shop.classList.add('hidden');
    for (const el of bubbles.values()) el.remove(); bubbles.clear(); keys.clear(); padMove = { x: 0, y: 0 };
    renderer.setClearColor(0x000000, prevClear);
    if (deps.onActive) deps.onActive(false);
  }
  function exitHub() { save.setPos(zone.id, me.x, me.z, me.face); leave(); deps.onExit(); }

  return {
    get active() { return active; },
    enter, frame, exit: exitHub, pad,
    // Called by main.js when a wild battle ends. Returns { gold, first } for the result screen.
    battleResult(enc, won) {
      if (!won) return { gold: 0, first: false, recruit: null };
      const first = save.clear(enc.id);
      const gold = first ? enc.gold : 0;
      if (gold) save.addGold(gold);
      // Quota humans: the gang leader joins your roster (once).
      const recruit = enc.recruit && profile.recruit(enc.recruit) ? enc.recruit : null;
      return { gold, first, recruit };
    },
    save, get zone() { return zone; }, get scene() { return scene ? scene.id : null }, advance, skipScene: endScene, playScene, travel,
    stop() { path = null; pending = null; if (built) built.marker.visible = false; },
    // Test hooks.
    get me() { return me; }, get pov() { return pov; }, setPov, get camYaw() { return camYaw; }, get near() { return near; }, get busy() { return busy; },
    screenOf(x, z, y = 0.3) { if (!built) return null; _v.set(X(x), y, Z(z)).project(cam()); return { x: (_v.x * 0.5 + 0.5) * innerWidth, y: (-_v.y * 0.5 + 0.5) * innerHeight }; },
    renderInfo: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles })
  };
}
