// Capsule Coliseum — walkable 3/4 isometric exploration hub (v2.13). Starting zone: Ashford – Slum Sector 3.
// Own Three.js scene + orthographic camera, drawn with the game's renderer while the hub is open (main.js frame()).
// The static city is merged into a few vertex-coloured meshes (≈ 3 draw calls), so walking stays smooth on an iPhone.
// Rules / layout live in hubZones.js (pure); progress in exploreSave.js. New zones = new ZONES entries + a look here.
import { COMMANDERS } from './commanders.js';
import * as THREE from '../vendor/three.module.min.js';
import { createModel, wornSkin, softTexture } from './models.js';
import { art } from './artStyle.js';
import { inkifyTree } from './inkWorld.js';
import { CITY_SKINS, citySkinsReady, skinOf, paintPart, outlined, lineWidth, paintCity, cityOutline } from './inkCity.js';
import { zoneScenery } from './inkScenery.js';
import { zoneLife } from './inkLife.js';
import { fanTalk } from './seraFame.js';   // strangers who recognize Seraphina
import { crowdMesh } from './crowd.js';   // passers-by
import { banterTalk } from './thermaTeam.js';
import { createArrival } from './arrivalCard.js';
import { createChant } from './chant.js';
import { boardTexture, clockTexture, tickClock, signMesh } from './storySigns.js';
import { townsperson } from './townsperson.js';
import { stagePlayer, stageMates, wayTo, cover } from './staging.js';
import { ZONES, placeAt, zoneOf, buildGrid, isSolid, cellAt, moveCircle, findPath, nearestInteractable, entityCentre, RANGE, isOpen, exitOpen, rematch, stillThere, WALKABLE } from './hubZones.js';
import { fightLevel } from './storyPassive.js';
import { SCENES, SPEAKERS } from './story.js';
import { PROPS } from './storyProps.js';
import { campaignLooks } from './campaignLooks.js';
import { marketLooks } from './blackMarketLook.js';
import { southLooks } from './southLook.js';
import { ruinsLook } from './ruinsLook.js';
import { blastLooks } from './blastLook.js';
import { warLooks } from './warLook.js';
import { levelFiveLooks } from './levelFiveLook.js';
import { roadLooks } from './seraRoadLook.js';
import { createCollapse } from './collapse.js';
import { squareLooks } from './squareLook.js';
import { outskirtsLooks } from './outskirtsLook.js';
import { factoryLooks } from './factoryLook.js';
import { errandSpots, errandGoal, errandTalk, errandUse, offers, finished } from './errands.js';
import { SKIES, CLOCK, skyAt, plainSky, isNight, isOut, phaseName, hourFor } from './dayNight.js';
import { skyPaint } from './inkScenery.js';
import { roomLooks } from './storyRoomsLook.js';
import { homeLooks } from './homeLook.js';
import { createWagonPlay } from './wagonPlay.js';
import { hasSpriteArt, loadLazyArt } from './inkSprites.js';
import { portraitURL } from './rivalSprites.js';
import { createExploreSave } from './exploreSave.js';
import { CARDS_ON, CARDS, RARITY, rewardChoices } from './cards.js';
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
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3)); g.computeVertexNormals(); g.userData.gable = true; return g;
})();
// PRISM's triangles face inwards (you see the far side of every roof). Ink style uses this one, turned the right way out.
const GABLE = PRISM.clone(); { const p = GABLE.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) [p[i + k], p[i + 3 + k]] = [p[i + 3 + k], p[i + k]]; GABLE.computeVertexNormals(); }

class Merge {
  constructor() { this.p = []; this.n = []; this.c = []; this.uv = null; this.k = []; this.line = []; }
  // color2: vertices whose local y > 0.5 get this colour (snow on roof ridges, lit tops).
  add(geo, m4, color, color2 = null) {
    if (geo === PRISM && art.ink) geo = GABLE;
    const pos = geo.attributes.position, nor = geo.attributes.normal, nm = _nm.getNormalMatrix(m4);
    _c1.set(color); if (color2 !== null) _c2.set(color2);
    let skin = -1; const from = this.p.length;
    if (art.ink) {   // v2.99 a painted skin and a brush outline per part (inkCity.js)
      const e = m4.elements, gable = !!geo.userData.gable, u = geo === CYL || geo === CONE || geo === ROCK ? 2 : 1, sx = Math.hypot(e[0], e[1], e[2]) * u, sy = Math.hypot(e[4], e[5], e[6]) * (geo === ROCK ? 2 : 1), sz = Math.hypot(e[8], e[9], e[10]) * u;
      const part = { roof: gable, round: u === 2, sx, sy, sz, color, top: e[13] + (gable ? sy : (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) / 2) }, k = skinOf(part);
      skin = k;
      if (geo !== QUAD && geo !== ROCK && outlined(part)) for (let i = 0; i < pos.count; i++) {
        _v.fromBufferAttribute(pos, i); const cy = gable ? 0.5 : 0, w = lineWidth(_v.x * sx + e[12], _v.y * sy + e[13], _v.z * sz + e[14]) * 2;
        _v.x *= 1 + w / sx; _v.y = (_v.y - cy) * (1 + w / Math.max(sy, 0.05)) + cy; _v.z *= 1 + w / sz; _v.applyMatrix4(m4); this.line.push(_v.x, _v.y, _v.z);
      }
    }
    for (let i = 0; i < pos.count; i++) {
      _v.fromBufferAttribute(pos, i); const top = color2 !== null && _v.y > 0.5;
      _v.applyMatrix4(m4); this.p.push(_v.x, _v.y, _v.z);
      _n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); this.n.push(_n.x, _n.y, _n.z);
      const c = top ? _c2 : _c1; this.c.push(c.r, c.g, c.b);
    }
    if (skin >= 0) paintPart(skin, this.p, this.n, this.c, from, this.k);
  }
  mesh(material) {
    // What was built last lies on top (paving on slabs, windows on walls): draw it first, so what it hides costs nothing.
    if (art.ink && material.isMeshLambertMaterial && !material.transparent) for (const l of [this.p, this.n, this.c, this.k]) flipTris(l);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    if (this.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (art.ink && material.isMeshLambertMaterial) { g.setAttribute('aSkin', new THREE.Float32BufferAttribute(this.k, 3)); paintCity(material); }
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, material); if (art.ink && this.line.length && !material.transparent) mesh.add(cityOutline(this.line));
    return mesh;
  }
}
const flipTris = (l) => { for (let i = 0, j = l.length - 9; i < j; i += 9, j -= 9) for (let k = 0; k < 9; k++) { const t = l[i + k]; l[i + k] = l[j + k]; l[j + k] = t; } };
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
  const smoke = [];   // chimney tops (inkLife.js)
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
    if (hash(x, z, 7) > 0.72 && b !== 'hall') { put(S, BOX, cx + 0.2, h + 0.9, cz - 0.1, 0.26, 0.9, 0.26, 0x5a3328); put(S, BOX, cx + 0.2, h + 1.37, cz - 0.1, 0.32, 0.06, 0.32, 0x2a2a2e); smoke.push([cx + 0.2, h + 1.4, cz - 0.1]); }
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
      put(S, BOX, cx, 0.6, cz, 0.12, 1.2, 0.12, 0x3a3f48); put(S, BOX, cx, 0.95, cz, 0.08, 0.1, 0.95, 0xd8d8d8); put(G, BOX, cx, 0.95, cz, 0.085, 0.1, 0.3, open.has('therma') ? 0x3aff7a : ASH.danger);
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

  // Pale steps up to The Square (v2.136): the only clean stone in the slums.
  for (let i = 0; i < 4; i++) put(S, BOX, X(33.2 + i * 0.32), 0.1 + i * 0.2, Z(16.5), 0.34, 0.22 + i * 0.4, 2.6, i % 2 ? 0xe7dcc6 : 0xf1e8d6);
  for (const z of [15, 18]) { put(S, CYL, X(33.5), 1.2, Z(z), 0.2, 2.4, 0.2, 0xf1e8d6); put(S, BOX, X(33.5), 2.46, Z(z), 0.56, 0.16, 0.56, 0xe7dcc6); }
  put(G, BOX, X(33.5), 2.72, Z(16.5), 0.12, 0.2, 3.2, 0xffcf80); lamps.push({ x: X(33.5), y: 2.7, z: Z(16.5), color: 0xffcf80, s: 1 }); pools.push({ x: X(32), z: Z(16.5), r: 2.2 });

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
  return Object.assign(finishCity(group, lamps, pools), { smoke });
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
  return { group, glow, pool: poolMesh };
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
  const temple = (x, z) => x >= 11 && x <= 20 && z >= 1 && z <= 5, kClocks = [];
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
      kClocks.push([cx, cz]);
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
  // The viaduct to the main city (Justin's world map): a gate in the east wall, a raised stone road with a glowing pipeline.
  if (at(31, 15) === 'V') {
    const on = open.has('market'), gx = X(31.5), rz = Z(16), lit = on ? 0x4fe8ff : 0xff5a3a;
    for (const dz of [-1.35, 1.35]) { put(S, BOX, gx, 1.5, rz + dz, 0.8, 3.0, 0.7, 0xc8a070); put(S, CONE, gx, 3.25, rz + dz, 0.5, 0.5, 0.5, KHE.gold, Math.PI / 4); put(G, BOX, gx - 0.41, 1.5, rz + dz, 0.03, 1.8, 0.12, lit); }
    put(S, BOX, gx, 2.7, rz, 0.5, 0.35, 2.4, 0xb8905e); lamps.push({ x: gx - 0.3, y: 2.7, z: rz, color: lit });
    if (!on) for (let i = 0; i < 5; i++) put(S, BOX, gx, 1.2, rz - 0.8 + i * 0.4, 0.08, 2.4, 0.08, 0x3a2a20);
    put(S, BOX, X(42), 0.08, rz, 20, 0.2, 2.2, 0xd8bc8c);
    for (const dz of [-1.2, 1.2]) put(S, BOX, X(42), 0.3, rz + dz, 20, 0.6, 0.24, 0xc8a070);
    put(S, CYL, X(42), 0.72, rz - 1.2, 0.2, 20, 0.2, 0xb88a4a, 0, 0, null, Math.PI / 2); put(G, BOX, X(42), 0.93, rz - 1.2, 20, 0.05, 0.1, 0x4fe8ff);
    for (let i = 0; i < 4; i++) { put(S, BOX, X(34.5 + i * 4), 1.1, rz + 1.2, 0.14, 2.2, 0.14, 0x5a3a20); put(G, BOX, X(34.5 + i * 4), 2.25, rz + 1.2, 0.22, 0.26, 0.22, 0xffc860); lamps.push({ x: X(34.5 + i * 4), y: 2.25, z: rz + 1.2, color: 0xffc860, s: 0.7 }); }
  }
  // Bazaar stall: counter, posts, striped teal/sand awning, glowing relics.
  put(S, BOX, X(5.5), 0.45, Z(18.7), 3.0, 0.9, 0.5, 0x8a5a34); put(S, BOX, X(5.5), 0.92, Z(18.7), 3.1, 0.06, 0.6, 0x5a3a20);
  for (const [px, pz] of [[4.08, 17.08], [6.92, 17.08], [4.08, 18.92], [6.92, 18.92]]) put(S, BOX, X(px), 1.1, Z(pz), 0.1, 2.2, 0.1, 0x5a3a20);
  for (let i = 0; i < 6; i++) put(S, BOX, X(4.25 + i * 0.5), 2.25, Z(18.0), 0.5, 0.06, 2.4, i % 2 ? 0xe8dcc0 : 0x1f8a86, 0, -0.28);
  for (let i = 0; i < 4; i++) put(G, CYL, X(4.4 + i * 0.7), 1.08, Z(18.65), 0.11, 0.26, 0.11, i % 2 ? 0x6fe7d0 : 0xffc85a);
  lamps.push({ x: X(5.5), y: 1.3, z: Z(18.7), color: 0xffc070 }); pools.push({ x: X(5.5), z: Z(19.3), r: 1.8, color: 0xffb060 });
  // v2.64 (story-refs/khemet-balcony-cleo-over-city.png): the city beyond the north ruins: a giant Anubis and a
  // falcon-headed Horus with a sun disc, an elevated road on pylons with brass pipelines and gold lamps, and
  // holographic Quota clocks floating over the plaza obelisks. All merged into the city mesh except the clocks.
  for (const [sx, kind] of [[6, 'anubis'], [25, 'horus']]) {
    const b = kind === 'anubis' ? 0x2e2622 : 0xd0a46c, cx = X(sx), cz = Z(-7), k = 1.6;
    put(S, BOX, cx, 0.5 * k, cz, 3.2 * k, 1 * k, 2.4 * k, 0xc8a070);
    for (const lx of [-0.5, 0.5]) put(S, BOX, cx + lx * k, 2.5 * k, cz, 0.65 * k, 2.8 * k, 0.75 * k, b);
    put(G, BOX, cx, 4.1 * k, cz, 1.8 * k, 0.9 * k, 1.0 * k, KHE.gold);
    put(S, BOX, cx, 5.7 * k, cz, 1.7 * k, 2.3 * k, 0.9 * k, b); put(G, BOX, cx, 6.8 * k, cz + 0.05, 1.9 * k, 0.32 * k, 1.0 * k, KHE.gold);
    for (const ax of [-1.1, 1.1]) put(S, BOX, cx + ax * k, 5.5 * k, cz, 0.45 * k, 2.5 * k, 0.55 * k, b);
    put(S, BOX, cx, 7.5 * k, cz, 0.85 * k, 0.95 * k, 0.9 * k, b);
    if (kind === 'anubis') {
      put(S, BOX, cx, 7.35 * k, cz + 0.7 * k, 0.42 * k, 0.38 * k, 0.85 * k, b);
      for (const ex of [-0.26, 0.26]) put(S, CONE, cx + ex * k, 8.45 * k, cz, 0.2 * k, 1.1 * k, 0.2 * k, b, Math.PI / 4);
      put(G, BOX, cx + 1.1 * k, 6.0 * k, cz + 0.5 * k, 0.13 * k, 6.2 * k, 0.13 * k, KHE.gold);
    } else {
      put(G, CONE, cx, 7.35 * k, cz + 0.7 * k, 0.2 * k, 0.65 * k, 0.2 * k, KHE.gold, Math.PI / 4, Math.PI / 2);
      put(G, CYL, cx, 8.8 * k, cz - 0.1, 0.72 * k, 0.12 * k, 0.72 * k, 0xff8a2a, 0, Math.PI / 2);
      lamps.push({ x: cx, y: 8.8 * k, z: cz + 0.2, color: 0xff8a2a, s: 2.2 });
    }
    for (const ex of [-0.17, 0.17]) put(G, BOX, cx + ex * k, 7.6 * k, cz + 0.46 * k, 0.12 * k, 0.08 * k, 0.02, kind === 'anubis' ? 0xffc040 : 0x4fe8ff);
  }
  { const rz = Z(-3.6), L = W + 24;
    put(S, BOX, X(W / 2), 5.4, rz, L, 0.35, 2.2, 0x6a5a4a); put(G, BOX, X(W / 2), 5.6, rz + 1.12, L, 0.06, 0.04, KHE.gold);
    for (let x = -10; x < W + 12; x += 4.5) { put(S, BOX, X(x), 2.6, rz, 0.7, 5.2, 0.7, 0xc8a070); lamps.push({ x: X(x), y: 6.0, z: rz + 1.0, color: 0xffc860, s: 0.6 }); }
    for (const [dz, y, r] of [[-1.6, 3.0, 0.35], [-2.4, 2.2, 0.26]]) put(S, CYL, X(W / 2), y, rz + dz, r, L, r, 0xb88a4a, 0, 0, null, Math.PI / 2);
  }
  for (const [x0, z0, x1, z1] of [[-10, H, W + 12, H + 14], [W, -10, W + 12, H], [-10, -12, W + 12, 0], [-12, -10, 0, H + 14]])
    put(S, BOX, X((x0 + x1) / 2), -0.27, Z((z0 + z1) / 2), x1 - x0, 0.5, z1 - z0, 0xb88a56);
  for (let i = 0; i < 70; i++) { const out = i < 45, x = out ? -4 + hash(i, 1) * (W + 14) : W + 0.8 + hash(i, 6) * 10, z = out ? H + 0.8 + hash(i, 2) * 10 : -4 + hash(i, 7) * (H + 8);
    put(S, ROCK, X(x), -0.05, Z(z), 0.8 + hash(i, 3) * 1.4, 0.18 + hash(i, 8) * 0.25, 0.6 + hash(i, 4) * 1.0, hash(i, 9) > 0.5 ? 0xd0a46a : 0xc49a62, hash(i, 5) * 3); }
  // holographic Quota clocks over the obelisks (one shared canvas; explore's frame ticks it)
  for (const [cx, cz] of kClocks) { const h = signMesh(clockTexture(), 1.5, 0.56, { transparent: true }); h.position.set(cx, 3.35, cz); h.rotation.y = Math.PI / 4; group.add(h); }
  group.add(S.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })));
  return finishCity(group, lamps, pools);
}

/* ------------------------------ the Therma City look (v2.39) ------------------------------ */
// Rainy night in the Northeast Territory: wet pavers, sodium lamps, a limestone Civic Hall with a clock tower,
// a cutaway Command HQ with a holographic table, a steel truss bridge over the East River, a sunken rail line.
const THE = {
  paver: [0x4a4e56, 0x464a52, 0x50545c, 0x42464e], puddle: 0x6a7d96, slab: 0x2a2e36, road: [0x2a2d33, 0x2e3137], line: 0xe8c040,
  civic: [0x9a958a, 0x8e897e], plaza: [0x5a5f68, 0x767b84], lime: 0xcfc6b4, lime2: 0xb8ae9a, copper: 0x4f8a78, banner: 0x1e3a6e, gold: 0xd8b45a,
  tower: [0x343c4a, 0x3e4656, 0x30384a, 0x464e5e], brick: [0x6a3a2e, 0x5e3428, 0x74402e, 0x56403a], win: 0xffc46b, winC: 0x7fd8ff, dark: 0x141a24,
  steel: 0x4a5462, iron: 0x1c2026, glass: 0x2e4c5c, cyan: 0x3fd0ff, red: 0xff4a5a, sodium: 0xffb347, water: [0x1a2a3c, 0x1e3044, 0x18283a]
};
function buildTherma(zone, grid, open = new Set()) {
  const W = zone.w, H = zone.h, X = (x) => x - W / 2, Z = (z) => z - H / 2;
  const at = (x, z) => cellAt(grid, x, z);
  const S = new Merge(), G = new Merge(), group = new THREE.Group(), lamps = [], pools = [];
  const hall = (x, z) => x >= 3 && x <= 13 && z >= 2 && z <= 5;
  const sealed = !open.has('the-mayor');
  // Ground.
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const ch = at(x, z), cx = X(x + 0.5), cz = Z(z + 0.5);
    if (ch === '#' || ch === 'm' || ch === 'G') continue;
    if (ch === '~') {
      put(S, BOX, cx, -0.75, cz, 1, 0.3, 1, THE.water[Math.floor(hash(x, z) * 3)]);
      if (hash(x, z, 3) > 0.6) put(S, QUAD, cx + (hash(x, z, 4) - 0.5) * 0.5, -0.595, cz, 0.55, 1, 0.04, 0x3a5a78, hash(x, z, 5) * 3);
      continue;
    }
    if (ch === 't') {
      put(S, BOX, cx, -0.85, cz, 1, 0.3, 1, 0x26221f);
      for (const [dx, dz] of [[0, -1], [0, 1]]) if (at(x, z + dz) !== 't') put(S, BOX, cx, -0.35, cz + dz * 0.47, 1, 0.7, 0.06, 0x3a3e46);
      if (z === 23) { for (const rz of [-0.36, 0.36]) put(S, BOX, cx, -0.62, cz + rz, 1, 0.07, 0.07, 0x8a909a); for (let k = 0; k < 3; k++) put(S, BOX, X(x + k / 3 + 0.17), -0.68, cz, 0.12, 0.05, 1.1, 0x3a2a20); }
      continue;
    }
    if (ch === '=') {
      put(S, BOX, cx, -0.75, cz, 1, 0.3, 1, THE.water[1]);
      put(S, BOX, cx, -0.08, cz, 1, 0.16, 1, THE.road[0]);
      if (z === 18) put(G, BOX, cx, 0.012, Z(19), 0.45, 0.01, 0.06, THE.line);
      continue;
    }
    put(S, BOX, cx, -0.25, cz, 1, 0.5, 1, THE.slab);
    if (ch === 'r') {
      put(S, QUAD, cx, 0.01, cz, 1, 1, 1, THE.road[(x + z) % 2]);
      if (at(x, z + 1) === 'r' && at(x, z - 1) !== 'r' && x % 2 === 0 && at(x + 1, z) === 'r') put(G, BOX, cx, 0.016, Z(z + 1), 0.45, 0.01, 0.06, THE.line);
      if (at(x + 1, z) === 'r' && at(x - 1, z) !== 'r' && z % 2 === 0 && z > 10 && z < 18) put(G, BOX, X(x + 1), 0.016, cz, 0.06, 0.01, 0.45, THE.line);
      if (hash(x, z, 7) > 0.8) put(S, QUAD, cx + (hash(x, z, 8) - 0.5) * 0.4, 0.014, cz, 0.5, 1, 0.34, 0x3e4a5a, hash(x, z, 9) * 3);   // puddle
      continue;
    }
    if (ch === 'P') {
      const civic = x <= 13;
      put(S, QUAD, cx, 0.012, cz, 0.96, 1, 0.96, civic ? THE.civic[(x + z) % 2] : (z >= 20 ? 0x5a5650 : THE.plaza[(x + z) % 2]));
      if (z === 21 && x >= 2 && x <= 12) put(G, BOX, cx, 0.02, Z(22) - 0.1, 1, 0.02, 0.08, 0xffd23a);   // platform edge line
      continue;
    }
    if (ch === 'S') { const h = z === 6 ? 0.18 : 0.09; put(S, BOX, cx, h / 2, cz, 1, h, 1, z === 6 ? THE.lime : THE.lime2); continue; }
    if (ch === 'H') {
      put(S, QUAD, cx, 0.012, cz, 1, 1, 1, 0x222c38);
      put(G, BOX, X(x), 0.016, cz, 0.025, 0.01, 1, 0x1f5a7a); put(G, BOX, cx, 0.016, Z(z), 1, 0.01, 0.025, 0x1f5a7a);
      continue;
    }
    for (let i = 0; i < 4; i++) {
      const sx = (i % 2) * 0.5 - 0.25, sz = Math.floor(i / 2) * 0.5 - 0.25, r = hash(x * 2 + (i % 2), z * 2 + (i >> 1), 1);
      const col = ch === 'D' ? (r > 0.5 ? 0x3a3632 : 0x34302c) : r < 0.08 ? THE.puddle : THE.paver[Math.floor(hash(x, z, i) * 4)];
      put(S, QUAD, cx + sx, 0.012, cz + sz, 0.47, 1, 0.47, col);
    }
    if (ch === 'D') for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + dx, z + dz) === 'F')
      put(G, BOX, cx + dx * 0.42, 0.025, cz + dz * 0.42, dz ? 1 : 0.08, 0.02, dx ? 1 : 0.08, 0xff2a3a);
  }
  // North skyline: glass and concrete towers with lit window grids. West edge: brick tenements (slum masonry).
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const ch = at(x, z); if ((ch !== '#' && ch !== 'm') || hall(x, z)) continue;
    const brick = ch === 'm', b = brick ? Math.floor(z / 3) : Math.floor(x / 3), cx = X(x + 0.5), cz = Z(z + 0.5);
    const h = brick ? 3.4 + hash(b, 2, 2) * 1.6 : 5 + hash(b, 7, 2) * 4.5;
    const col = brick ? THE.brick[Math.floor(hash(b, 3) * 4)] : THE.tower[Math.floor(hash(b, 5) * 4)];
    put(S, BOX, cx, h / 2, cz, 1, h, 1, col);
    put(S, BOX, cx, h + 0.06, cz, 1.03, 0.12, 1.03, brick ? 0x2a2220 : 0x22262e);
    if (!brick && hash(b, 9) > 0.6 && x % 3 === 1 && z === 0) put(G, BOX, cx, h + 0.5, cz, 0.06, 1.0, 0.06, THE.red);   // antenna light
    for (const [dx, dz] of [[0, 1], [1, 0]]) {
      const nx = x + dx, nz = z + dz, n = at(nx, nz);
      if (n === '#' || n === 'm' || nx >= W || nz >= H) continue;
      const fx = dx ? X(x + 1) + 0.02 : cx, fz = dz ? Z(z + 1) + 0.02 : cz, ry = dx ? Math.PI / 2 : 0;
      for (let fy = 0.9, f = 0; fy < h - 0.5; fy += brick ? 1.15 : 0.8, f++) {
        const r = hash(x * 3 + f, z * 5, 12), lit = r > (brick ? 0.5 : 0.42);
        put(G, BOX, fx, fy, fz, brick ? 0.4 : 0.7, brick ? 0.5 : 0.36, 0.04, lit ? (brick || r > 0.8 ? THE.win : THE.winC) : THE.dark, ry);
      }
      if (brick && hash(x, z, 11) > 0.75) put(S, BOX, fx, 0.48, fz, 0.48, 0.96, 0.05, 0x2a1a12, ry);
    }
  }
  // Civic Hall: limestone body, cornice, portico columns, pediment, banners, the clock tower with a copper roof.
  put(S, BOX, X(8.5), 1.7, Z(3.3), 11, 3.4, 2.6, THE.lime2);
  put(S, BOX, X(8.5), 3.45, Z(3.3), 11.2, 0.2, 2.8, THE.lime);
  put(S, PRISM, X(8.5), 3.55, Z(3.3), 11.2, 0.8, 2.8, 0x3e4a52);
  for (let wx = 3.6; wx < 13.5; wx += 1.0) if (wx < 6 || wx > 11) for (const wy of [1.0, 2.3]) put(G, BOX, X(wx), wy, Z(4.6) + 0.02, 0.36, 0.6, 0.04, hash(wx, wy) > 0.5 ? THE.win : THE.dark);
  put(S, BOX, X(8.5), 0.06, Z(5.5), 6.4, 0.12, 1, THE.lime);
  for (let px = 5.6; px <= 11.5; px += 0.95) { put(S, CYL, X(px), 1.55, Z(5.6), 0.17, 2.9, 0.17, 0xe2dacb); put(S, BOX, X(px), 3.05, Z(5.6), 0.42, 0.12, 0.42, THE.lime); }
  put(S, BOX, X(8.5), 3.3, Z(5.5), 6.6, 0.45, 1.2, THE.lime);
  put(S, PRISM, X(8.5), 3.52, Z(5.5), 6.6, 1.0, 1.2, THE.lime, 0, 0);
  put(S, BOX, X(8.5), 1.15, Z(4.65), 1.6, 2.3, 0.06, 0x2a1c12);                 // great doors
  put(G, BOX, X(8.5), 2.38, Z(4.65) + 0.03, 1.8, 0.08, 0.03, THE.gold);
  for (const bx of [6.2, 10.8]) { put(S, BOX, X(bx), 1.9, Z(4.65) + 0.04, 0.6, 1.8, 0.03, THE.banner); put(G, BOX, X(bx), 1.9, Z(4.65) + 0.06, 0.26, 0.26, 0.02, THE.gold); }
  // Striped civic flags hung on the outer columns.
  for (const fx of [5.25, 11.85]) {
    for (let i = 0; i < 6; i++) put(S, BOX, X(fx), 2.6 - i * 0.2, Z(5.95), 0.5, 0.2, 0.03, i % 2 ? 0xe8e4dc : 0xb8282e);
    put(S, BOX, X(fx) - 0.13, 2.5, Z(5.95) + 0.01, 0.24, 0.4, 0.03, 0x1e3a6e);
  }
  // Clock tower over the west wing.
  const tx = X(4), tz = Z(3);
  put(S, BOX, tx, 3.2, tz, 1.9, 6.4, 1.9, THE.lime2); put(S, BOX, tx, 6.45, tz, 2.1, 0.2, 2.1, THE.lime);
  put(S, BOX, tx, 7.0, tz, 1.5, 1.1, 1.5, THE.lime);
  put(S, CONE, tx, 8.1, tz, 1.25, 1.3, 1.25, THE.copper, Math.PI / 4); put(S, CYL, tx, 8.95, tz, 0.04, 0.5, 0.04, THE.iron);
  for (const [dx, dz] of [[0, 1], [1, 0]]) {
    const fx = tx + dx * 0.97, fz = tz + dz * 0.97, ry = dx ? Math.PI / 2 : 0;
    put(G, CYL, fx, 5.4, fz, 0.6, 0.04, 0.6, 0xf4ecd0, ry, Math.PI / 2);
    put(S, BOX, fx + dx * 0.03, 5.5, fz + dz * 0.03, 0.05, 0.42, 0.03, THE.iron, ry); put(S, BOX, fx + dx * 0.03 + (dz ? 0.1 : 0), 5.4, fz + dz * 0.03 - (dx ? 0.1 : 0), 0.3, 0.05, 0.03, THE.iron, ry);
    lamps.push({ x: fx + dx * 0.2, y: 5.4, z: fz + dz * 0.2, color: 0xfff0c0 });
  }
  // Podium with the city seal and two microphones; the Mayor stands in front of it.
  put(S, BOX, X(8.5), 0.62, Z(7.45), 0.8, 1.05, 0.55, 0x5a3420); put(S, BOX, X(8.5), 1.18, Z(7.4), 0.95, 0.08, 0.7, 0x3a2214);
  put(G, CYL, X(8.5), 0.68, Z(7.74), 0.2, 0.02, 0.2, 0x3a7ad8, 0, Math.PI / 2);
  for (const mx of [8.3, 8.7]) put(S, CYL, X(mx), 1.4, Z(7.65), 0.015, 0.45, 0.015, THE.iron, 0, -0.4);
  // Command HQ: concrete monitor walls to the north/west, low glass walls south/east, a holographic city table.
  for (let z = 2; z <= 8; z++) for (let x = 19; x <= 31; x++) {
    if (at(x, z) !== 'g') continue;
    const cx = X(x + 0.5), cz = Z(z + 0.5), back = z === 2 || x === 19;
    if (back) {
      put(S, BOX, cx, 1.3, cz, 1, 2.6, 1, 0x3c4452); put(S, BOX, cx, 2.66, cz, 1.04, 0.12, 1.04, 0x2a303a);
      const into = z === 2 ? [0, 1] : [1, 0];
      if ((x + z) % 2 === 0 && !(z === 2 && x === 19)) {
        const fx = into[0] ? X(x + 1) + 0.02 : cx, fz = into[1] ? Z(z + 1) + 0.02 : cz, ry = into[0] ? Math.PI / 2 : 0;
        put(S, BOX, fx, 1.6, fz, 0.9, 0.62, 0.04, 0x10141a, ry);
        put(G, BOX, fx + into[0] * 0.02, 1.6, fz + into[1] * 0.02, 0.8, 0.52, 0.02, hash(x, z) > 0.75 ? THE.red : hash(x, z) > 0.4 ? THE.cyan : 0x2a7ad8, ry);
      }
    } else {
      put(S, BOX, cx, 0.2, cz, 1, 0.4, 1, 0x5a6270);
      put(S, BOX, cx, 0.75, cz, 0.96, 0.7, 0.12, THE.glass, x === 31 ? Math.PI / 2 : 0);
      put(S, BOX, cx, 1.12, cz, 1, 0.05, 1, 0x8a96a6);
    }
  }
  put(S, BOX, X(25), 1.3, Z(8.5), 2.2, 0.12, 0.5, 0x2a303a); put(G, BOX, X(25), 1.37, Z(8.5) + 0.26, 1.2, 0.1, 0.02, THE.cyan);   // door header
  put(S, BOX, X(25.5), 0.35, Z(5), 5, 0.7, 2, 0x1a2430); put(G, BOX, X(25.5), 0.72, Z(5), 4.8, 0.04, 1.8, 0x1a6a9a);
  for (let i = 0; i < 14; i++) { const hx = 23.3 + hash(i, 1) * 4.4, hz = 4.2 + hash(i, 2) * 1.6, hh = 0.15 + hash(i, 3) * 0.55; put(G, BOX, X(hx), 0.74 + hh / 2, Z(hz), 0.22, hh, 0.22, hash(i, 4) > 0.3 ? 0x5fe0ff : 0xbff4ff); }
  lamps.push({ x: X(25.5), y: 1.1, z: Z(5), color: 0x3fd0ff, s: 1.2 }); pools.push({ x: X(25.5), z: Z(5), r: 2.6, color: 0x3fb0ff });
  // Low walls, fences, crowd barricades, lamps, spotlights, trees, desks, protesters, crates, the fountain, subway stairs.
  const railTo = (x, z, nx, nz, y0, col, top = 0.82) => {
    const ax = X(x + 0.5), az = Z(z + 0.5), bx = X(nx + 0.5), bz = Z(nz + 0.5), mx = (ax + bx) / 2, mz = (az + bz) / 2, len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az);
    put(S, BOX, mx, y0 + 0.42, mz, 0.05, 0.05, len, col, ry); put(S, BOX, mx, y0 + top, mz, 0.05, 0.05, len, col, ry);
    for (let k = 1; k < 4; k++) put(S, BOX, ax + (bx - ax) * k / 4, y0 + 0.5, az + (bz - az) * k / 4, 0.03, 0.86, 0.03, col);
  };
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
    const ch = at(x, z), cx = X(x + 0.5), cz = Z(z + 0.5);
    if (ch === 'F' || ch === 'W') {
      const y0 = ch === 'W' ? 0.45 : 0;
      if (ch === 'W') { put(S, BOX, cx, 0.22, cz, 1, 0.45, 1, 0x5a5e66); put(S, BOX, cx, 0.47, cz, 1.02, 0.06, 1.02, 0x6a6e76); }
      put(S, BOX, cx, y0 + 0.5, cz, 0.09, 1.0, 0.09, THE.iron); put(S, CONE, cx, y0 + 1.06, cz, 0.06, 0.14, 0.06, THE.iron);
      for (const [dx, dz] of [[1, 0], [0, 1]]) { const n = at(x + dx, z + dz); if ((n === 'F' || n === 'W') && x + dx < W && z + dz < H) railTo(x, z, x + dx, z + dz, y0, THE.iron); }
    } else if (ch === 'B') {
      for (const fx of [-0.4, 0.4]) put(S, BOX, cx + fx, 0.04, cz, 0.08, 0.08, 0.5, 0x8a9098);
      put(S, BOX, cx, 0.95, cz, 1, 0.05, 0.05, 0xa8aeb6); put(S, BOX, cx, 0.12, cz, 1, 0.05, 0.05, 0xa8aeb6);
      for (let k = 0; k < 7; k++) put(S, BOX, cx - 0.45 + k * 0.15, 0.53, cz, 0.025, 0.84, 0.025, 0x9aa0a8);
      if (hash(x, z, 3) > 0.6) put(S, BOX, cx, 0.6, cz + 0.05, 0.5, 0.3, 0.02, 0xe8e4dc);   // a protest notice zip-tied on
    } else if (ch === 'L') {
      put(S, BOX, cx, 0.08, cz, 0.28, 0.16, 0.28, THE.iron); put(S, CYL, cx, 1.15, cz, 0.05, 2.2, 0.05, THE.iron);
      put(G, BOX, cx, 2.3, cz, 0.22, 0.26, 0.22, THE.sodium); put(S, CONE, cx, 2.52, cz, 0.2, 0.18, 0.2, THE.iron);
      lamps.push({ x: cx, y: 2.3, z: cz, color: 0xffa83a }); pools.push({ x: cx, z: cz, r: 1.7, color: 0xffa040 });
    } else if (ch === 'Y') {
      put(S, BOX, cx, 0.1, cz, 0.4, 0.2, 0.4, THE.iron); put(S, CYL, cx, 1.7, cz, 0.06, 3.2, 0.06, THE.steel);
      put(S, BOX, cx, 3.3, cz, 0.5, 0.36, 0.36, THE.steel, 0.5, 0.5); put(G, CYL, cx - 0.12, 3.22, cz + 0.12, 0.16, 0.04, 0.16, 0xeef4ff, 0.5, 1.1);
      lamps.push({ x: cx - 0.2, y: 3.2, z: cz + 0.2, color: 0xdfeaff, s: 1.3 }); pools.push({ x: cx - 1.2, z: cz + (z < 18 ? 1.2 : -1.2), r: 2.4, color: 0xbcd0ff });
    } else if (ch === 'O') {
      put(S, CYL, cx, 0.6, cz, 0.1, 1.2, 0.1, 0x4a3424); put(S, ROCK, cx, 1.55, cz, 0.62, 0.72, 0.62, 0x2e5a34, hash(x, z) * 3); put(S, ROCK, cx + 0.15, 1.95, cz - 0.1, 0.42, 0.45, 0.42, 0x3a6a3e);
      put(S, BOX, cx, 0.12, cz, 0.7, 0.24, 0.7, THE.lime2);
    } else if (ch === 'k') {
      put(S, BOX, cx, 0.38, cz, 0.85, 0.06, 0.5, 0x3a4452); put(S, BOX, cx, 0.19, cz, 0.75, 0.38, 0.4, 0x222a34);
      put(S, BOX, cx, 0.62, cz - 0.1, 0.5, 0.34, 0.04, 0x10141a); put(G, BOX, cx, 0.62, cz - 0.07, 0.44, 0.28, 0.02, THE.cyan);
      put(S, CYL, cx, 0.25, cz + 0.4, 0.17, 0.5, 0.17, 0x1a1e26);
    } else if (ch === 'p') {   // in ink they are drawn people (zone.crowd.rally), only their signs stay
      const coat = [0x3a4a6a, 0x5a3a3a, 0x4a5236, 0x6a5a3a, 0x2a2e3a, 0x6a2a3a][Math.floor(hash(x, z) * 6)], ox = (hash(x, z, 1) - 0.5) * 0.3, oz = (hash(x, z, 2) - 0.5) * 0.3;
      if (!art.ink) {
        put(S, BOX, cx + ox, 0.22, cz + oz, 0.26, 0.44, 0.14, 0x22252c); put(S, CYL, cx + ox, 0.68, cz + oz, 0.2, 0.56, 0.16, coat);
        put(S, ROCK, cx + ox, 1.08, cz + oz, 0.12, 0.13, 0.12, [0xd9ab86, 0x8a5a3a, 0xc48a62][Math.floor(hash(x, z, 3) * 3)]);
      }
      if (hash(x, z, 4) > 0.45) { put(S, BOX, cx + ox + 0.18, 1.2, cz + oz, 0.03, 1.0, 0.03, 0x6a4a2a); put(S, BOX, cx + ox + 0.18, 1.62, cz + oz + 0.02, 0.55, 0.36, 0.03, 0xf0ece0); put(S, BOX, cx + ox + 0.18, 1.62, cz + oz + 0.04, 0.4, 0.08, 0.01, hash(x, z, 5) > 0.5 ? 0xb8282e : 0x1e3a6e); }
    } else if (ch === 'x') {
      put(S, BOX, cx, 0.36, cz, 0.74, 0.72, 0.74, 0x5e4a32, hash(x, z) * 0.4); put(S, BOX, cx, 0.36, cz, 0.76, 0.08, 0.76, 0x3a2a1c, hash(x, z) * 0.4);
    } else if (ch === 'b') {
      put(S, CYL, cx, 0.4, cz, 0.28, 0.8, 0.28, 0x3a4a3a); put(S, CYL, cx, 0.82, cz, 0.3, 0.05, 0.3, 0x22282a);
      if (hash(x, z, 2) > 0.5) { put(G, CONE, cx, 0.95, cz, 0.16, 0.3, 0.16, 0xff8a2a); lamps.push({ x: cx, y: 1.0, z: cz, color: 0xff8a3a, s: 0.7 }); pools.push({ x: cx, z: cz, r: 1.2, color: 0xff7a30 }); }   // burn barrel
    }
  }
  // Fountain in the middle of the plaza.
  const fx = X(18), fz = Z(14);
  put(S, CYL, fx, 0.22, fz, 0.98, 0.44, 0.98, 0x8a8e96); put(G, CYL, fx, 0.42, fz, 0.86, 0.04, 0.86, 0x3a7ab0);
  put(S, CYL, fx, 0.75, fz, 0.14, 0.8, 0.14, 0x9a9ea6); put(S, CYL, fx, 1.15, fz, 0.46, 0.12, 0.46, 0x9a9ea6); put(G, CYL, fx, 1.25, fz, 0.18, 0.3, 0.18, 0x9fd8ff);
  lamps.push({ x: fx, y: 1.3, z: fz, color: 0x8fd0ff, s: 0.9 }); pools.push({ x: fx, z: fz, r: 2.0, color: 0x4a9ad8 });
  // Subway stairs: a dark well with steps, railings and a blue sign.
  const sx = X(5), sz = Z(18);
  put(S, BOX, sx, -0.02, sz, 2, 0.06, 2, 0x0c0f14);
  for (let i = 0; i < 4; i++) put(S, BOX, sx, 0.02 - i * 0.02, sz - 0.6 + i * 0.4, 1.4, 0.04, 0.36, 0x3a3e46);
  for (const ox of [-1, 1]) put(S, BOX, sx + ox * 0.95, 0.5, sz, 0.05, 0.05, 2, THE.iron);
  put(S, BOX, sx, 0.5, sz - 0.97, 2, 0.05, 0.05, THE.iron);
  put(S, CYL, sx - 1, 0.9, sz + 1, 0.04, 1.8, 0.04, THE.iron); put(G, BOX, sx - 1, 1.85, sz + 1, 0.6, 0.28, 0.06, 0x2a6aff);
  // Night market stall (trader), red-and-white awning.
  put(S, BOX, X(9.5), 0.45, Z(16.7), 3.0, 0.9, 0.5, 0x5a3a24); put(S, BOX, X(9.5), 0.92, Z(16.7), 3.1, 0.06, 0.6, 0x3a2416);
  for (const [px, pz] of [[8.08, 15.08], [10.92, 15.08], [8.08, 16.92], [10.92, 16.92]]) put(S, BOX, X(px), 1.1, Z(pz), 0.1, 2.2, 0.1, 0x3a2416);
  for (let i = 0; i < 6; i++) put(S, BOX, X(8.25 + i * 0.5), 2.25, Z(16.0), 0.5, 0.06, 2.4, i % 2 ? 0xeee4d0 : 0xb8282e, 0, -0.28);
  for (let i = 0; i < 4; i++) put(G, CYL, X(8.4 + i * 0.7), 1.08, Z(16.65), 0.11, 0.26, 0.11, i % 2 ? 0x6fe7d0 : 0xffb35a);
  lamps.push({ x: X(9.5), y: 1.3, z: Z(16.7), color: 0xffc070 }); pools.push({ x: X(9.5), z: Z(17.3), r: 1.8, color: 0xffb060 });
  // Platform canopy over the Ashford train, the parked carriage, and the locked Azurea train sign.
  for (const px of [3, 7]) for (const pz of [20.2, 21.6]) put(S, CYL, X(px), 1.15, Z(pz), 0.06, 2.3, 0.06, THE.iron);
  put(S, BOX, X(5), 2.35, Z(20.9), 5, 0.1, 2.0, 0x2f5a4a); put(S, BOX, X(5), 2.42, Z(20.9), 4.6, 0.06, 1.6, 0x3a6a58);
  put(S, BOX, X(6.5), -0.1, Z(23), 9, 1.7, 1.5, 0x2f5f8f); put(S, BOX, X(6.5), 0.78, Z(23), 9.1, 0.1, 1.55, 0x2a3e58);
  for (let x = 2.6; x < 11; x += 1.1) put(G, BOX, X(x), 0.25, Z(22.24), 0.7, 0.5, 0.03, 0xbfe6ff);
  put(S, BOX, X(18), -0.1, Z(23), 7, 1.7, 1.5, 0x3a3e46); for (let x = 15; x < 21.5; x += 1.1) put(G, BOX, X(x), 0.25, Z(22.24), 0.7, 0.5, 0.03, THE.dark);   // the stopped Azurea line
  put(G, BOX, X(11), 0.8, Z(21.9), 0.3, 0.3, 0.04, 0xff3a3a); lamps.push({ x: X(11), y: 0.8, z: Z(21.9) + 0.1, color: 0xff3a3a, s: 0.8 });
  // East River: concrete embankment, the steel truss bridge (deck, two trusses, overhead bracing) running off the map.
  for (let z = 11; z < 25; z++) if (at(29, z) === 'F') put(S, BOX, X(29.5), -0.3, Z(z + 0.5), 1, 0.6, 1, 0x4a4e56);
  const by0 = X(29), by1 = X(40), bl = by1 - by0, bm = (by0 + by1) / 2;
  if (true) {
    put(S, BOX, bm, -0.08, Z(19), bl, 0.16, 2.0, THE.road[0]);
    for (const tzz of [Z(18) - 0.05, Z(20) + 0.05]) {
      put(S, BOX, bm, 0.1, tzz, bl, 0.2, 0.14, THE.steel); put(S, BOX, bm, 3.2, tzz, bl, 0.18, 0.16, THE.steel);
      for (let k = 0; k <= 8; k++) { const px = by0 + k * bl / 8; put(S, BOX, px, 1.65, tzz, 0.12, 3.1, 0.12, THE.steel);
        if (k < 8) put(S, BOX, px + bl / 16, 1.65, tzz, 0.08, Math.hypot(bl / 8, 3.1), 0.08, 0x3e4856, 0, 0, null, (k % 2 ? 1 : -1) * Math.atan2(bl / 8, 3.1)); }
    }
    for (let k = 0; k <= 8; k += 2) put(S, BOX, by0 + k * bl / 8, 3.25, Z(19), 0.12, 0.12, 2.3, THE.steel);
    put(G, BOX, X(29.6), 1.0, Z(19), 0.06, 0.12, 1.8, 0xff3a3a);   // police tape
  }
  // Police riot shields stacked by the chokepoint.
  for (const [px, pz] of [[26.4, 17.3], [26.8, 20.6]]) for (let i = 0; i < 2; i++) { put(S, BOX, X(px + i * 0.32), 0.45, Z(pz), 0.3, 0.9, 0.05, 0x2a3442); put(G, BOX, X(px + i * 0.32), 0.62, Z(pz) + 0.03, 0.24, 0.07, 0.01, 0xe8eef8); }
  // Outside the map: wet asphalt, the river running south, far skyline across it.
  for (const [x0, z0, x1, z1] of [[-10, H, 30, H + 14], [39, -10, W + 14, H + 14], [-10, -12, W + 12, 0], [-12, -10, 0, H + 14]])
    put(S, BOX, X((x0 + x1) / 2), -0.27, Z((z0 + z1) / 2), x1 - x0, 0.5, z1 - z0, 0x1e232c);
  put(S, BOX, X(32), -0.75, Z(H + 7), 4, 0.3, 14, THE.water[0]); put(S, BOX, X(36.5), -0.75, Z(13), 5, 0.3, 40, THE.water[2]);
  put(S, BOX, X(32), -0.75, Z(-5), 4, 0.3, 10, THE.water[1]);
  for (let i = 0; i < 9; i++) { const bx = 40 + hash(i, 1) * 6, bz = -6 + i * 4.2, h = 3 + hash(i, 2) * 6; put(S, BOX, X(bx), h / 2, Z(bz), 2.4, h, 2.6, THE.tower[i % 4]);
    for (let fy = 1; fy < h - 0.5; fy += 0.9) put(G, BOX, X(bx) - 1.22, fy, Z(bz), 0.04, 0.3, 1.8, hash(i, fy) > 0.5 ? THE.win : THE.dark); }
  // Mayor's cordon: blue police light on the podium steps until the trouble spots are settled.
  if (sealed) lamps.push({ x: X(8.5), y: 0.6, z: Z(9.6), color: 0x6ec8ff, s: 1 });
  // v2.64 (story-refs/therma-city-collapse-warning-avenue.png, therma-city-hall-press-steps.png): emergency screens
  // on the north towers, MAYOR THERMA banners on the hall and WORLD FREEDOM AT ALL COST over the portico.
  for (let b = 0; b * 3 + 2 < W; b++) {
    const xs = [b * 3, b * 3 + 1, b * 3 + 2];
    // the tower row ends at z = 1; its south face looks onto the avenue
    if (!xs.every((x) => at(x, 1) === '#' && !hall(x, 2) && at(x, 2) !== '#' && at(x, 2) !== 'm')) continue;
    const scr = signMesh(boardTexture(b % 2 ? 'directive' : 'collapse'), 2.5, 1.4); scr.position.set(X(b * 3 + 1.5), 3.6, Z(2) + 0.07); group.add(scr);
    put(S, BOX, X(b * 3 + 1.5), 3.6, Z(2) + 0.03, 2.7, 1.6, 0.06, 0x111418);
    pools.push({ x: X(b * 3 + 1.5), z: Z(3.2), r: 1.6, color: b % 2 ? 0x3fd0ff : 0xff3a4a });
  }
  for (const bx of [6.2, 10.8]) { const m = signMesh(boardTexture('mayor'), 0.6, 1.5); m.position.set(X(bx), 1.9, Z(4.65) + 0.08); group.add(m); }
  { const f = signMesh(boardTexture('freedom'), 2.9, 0.54); f.position.set(X(8.5), 3.3, Z(5.5) + 0.62); group.add(f); }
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
    radar: { '#': '#3a2e1a', W: '#5a4a2a', F: '#6a5a30', '~': '#a03a10', '=': '#8a7a5a', G: '#3a8a8a', P: '#4a4a30', D: '#3a1a1e', K: '#2a2a2a', O: '#2a5a20' } },
  therma: { build: buildTherma, clear: 0x0d131e, fog: 0x141c28, hemi: [0x9ab4d8, 0x2a2630, 1.2], amb: [0x3a4458, 0.6], sun: [0xb8ccff, 1.15], sunPos: [-6, 14, 9],
    particles: { color: 0xa8c8ff, fall: 7, opacity: 0.5, size: 0.04 },
    radar: { '#': '#1e2a3a', m: '#3a2420', W: '#2a3a4a', F: '#2f4a6a', '~': '#16324e', '=': '#6a7a8a', G: '#7a6a3a', P: '#2a3442', S: '#4a4a40', r: '#14181e',
      H: '#123048', g: '#3a7ab0', h: '#3fd0ff', D: '#3a1a1e', t: '#0a0c10', B: '#6a7080', T: '#7a4a2a' } }
};

const LOOK_KIT = { THREE, Merge, put, BOX, CYL, CONE, ROCK, QUAD, PRISM, GABLE, hash, finishCity, cellAt, softTexture };
Object.assign(LOOKS, campaignLooks(LOOK_KIT), marketLooks(LOOK_KIT), southLooks(LOOK_KIT), ruinsLook(LOOK_KIT), levelFiveLooks(LOOK_KIT), blastLooks(LOOK_KIT), warLooks(LOOK_KIT), roadLooks(LOOK_KIT), squareLooks(LOOK_KIT), homeLooks(LOOK_KIT), roomLooks(LOOK_KIT), outskirtsLooks(LOOK_KIT), factoryLooks(LOOK_KIT));   // v2.64 story missions, v2.77 the Quota Black Market, v2.78 the South

// v2.39/v2.45 ink art style: units with hand-drawn art are UnitBillboards (inkSprites.js) facing the hub camera.
// Billboards turn to the hub camera around Y and mirror when walking screen-left.
function faceBillboard(m, camera) {
  const bb = m.ud && m.ud.ink; if (!bb) return;
  const r = m.root, yaw = Math.atan2(camera.position.x - r.position.x, camera.position.z - r.position.z);
  m.body.rotation.y = yaw - r.rotation.y;
  const side = Math.sin(r.rotation.y - yaw);
  if (side > 0.12) bb.sign = 1; else if (side < -0.12) bb.sign = -1;
  bb.setView(Math.cos(r.rotation.y - yaw));
  bb.flip.scale.x = bb.sign || 1;
  if (bb.entry.wade) {   // v2.173 she stands in the water here too (main.js wade)
    if (m.wadeY === undefined) m.wadeY = bb.flip.position.y;
    const deep = bb.entry.wade * bb.entry.h, k = r.scale.y || 1; bb.flip.position.y = m.wadeY - deep; bb.mat.userData.wade.value.set((deep + Math.max(0, (-0.7 - r.position.y) / k)) / bb.entry.h, performance.now() / 1000);   // -0.7: where she comes to rest (riseIn)
  }
}

/* ------------------------------ characters & props ------------------------------ */
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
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
  for (const k of ['base', 'rim', 'aura']) if (u[k]) u[k].visible = false;
  if (u.flash && u.flash.isObject3D) u.flash.visible = false;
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
#xTrail{position:absolute;left:50%;bottom:calc(178px + var(--sab));transform:translateX(-50%);max-width:min(80vw,460px);padding:8px 16px;border-radius:12px;background:rgba(8,10,18,.78);color:#fff;text-align:center;font-size:16px;line-height:1.3;pointer-events:none}#xTrail b{display:block;font-size:11px;letter-spacing:.08em;color:#9fd4e8;text-transform:uppercase}#xTrail.hidden,#xDark.hidden{display:none}@media (max-height:540px){#xTrail{bottom:16px;max-width:44vw}}
#xDark{position:fixed;inset:-6%;z-index:5;pointer-events:none;background:radial-gradient(58% 50% at 50% 50%,#0000 0 42%,#000000b8 74%,#000 100%)}
#xGoal{position:absolute;left:calc(8px + var(--sal));top:calc(64px + var(--sat));max-width:min(62vw,340px);padding:7px 12px;border-color:#ffc860}
body.xJob #xGoal{top:calc(162px + var(--sat));max-width:min(48vw,280px);padding:5px 10px}@media (max-height:540px){body.xJob #xGoal{top:calc(140px + var(--sat))}}body.xJob.xRoom #xGoal{top:calc(64px + var(--sat))}
#xGoal.hidden{display:none}#xGoal small{display:block;font-size:9px;letter-spacing:.18em;color:#ffc860;font-weight:900}#xGoal b{display:block;font-size:13.5px;line-height:1.25}#xGoal p{margin:4px 0 0;font-size:12px;line-height:1.3;color:#bfe6ff}
body.mission #xSquad,body.xRoom #xSquad,body.mission #xCount,body.mission #xGold,body.xScene #xGoal{display:none!important}
#xWho.photo,#xWho.full{image-rendering:auto}#xWho.photo{object-position:50% 18%}#xWho.full{width:64px;height:92px;border-radius:10px;object-fit:cover;object-position:50% 0;background:#2a3040}
#xSquad{position:absolute;left:calc(8px + var(--sal));top:calc(64px + var(--sat));display:flex;gap:4px;pointer-events:auto;cursor:pointer;align-items:center;-webkit-tap-highlight-color:transparent}
#xSquad .ed{position:absolute;left:0;top:46px;height:26px;padding:0 8px;border-radius:13px;border:1.5px solid #c9a96a;background:#0a0d14d9;color:#ffd27a;font-size:10px;font-weight:900;letter-spacing:.08em;display:grid;place-items:center;white-space:nowrap}
#xSquad:active .ed{background:#3a2a08}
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
#xTravel{position:absolute;right:calc(8px + var(--sar));top:calc(254px + var(--sat));width:112px;min-height:38px;font-size:12px;pointer-events:auto}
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
.xb.her{background:#7a1f2e;color:#ffe3a8;border:1px solid #d8a63e}.xb.her::after{border-top-color:#7a1f2e}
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
#xProp{position:absolute;left:0;right:0;top:calc(11vh + 50px);bottom:calc(11vh + 150px + var(--sab));display:flex;align-items:center;justify-content:center;pointer-events:none;background:radial-gradient(closest-side,rgba(4,4,8,.82) 45%,rgba(4,4,8,0));animation:xProp .45s ease-out}
#xProp.hidden{display:none}#xProp svg,#xProp img{max-width:78%;height:100%;max-height:360px;filter:drop-shadow(0 10px 22px #000c)}#xProp .xpPulse{animation:xPulse 2.2s ease-in-out infinite}
#xMem{position:absolute;inset:0;background:#060508c0;pointer-events:none}#xMem.hidden{display:none}#xMem i{position:absolute;left:50%;top:42%;width:min(84vw,58vh);aspect-ratio:1;transform:translate(-50%,-50%);background-size:cover;background-position:top;-webkit-mask-image:radial-gradient(circle,#000 45%,transparent 70%);mask-image:radial-gradient(circle,#000 45%,transparent 70%)}
#xMem i+i{background-size:150%;background-position:46% 1%;background-repeat:no-repeat;filter:sepia(.5) brightness(1.15) drop-shadow(0 0 26px #ffb96a);opacity:0;animation:xMem 3.4s linear both}#xMem i:first-child{animation:xMemA 3.4s linear both}
@keyframes xMem{0%,17%,24%,41%,53%,100%{opacity:0}18%,23%,42%,52%,68%,94%{opacity:1}}@keyframes xMemA{0%,17%,24%,41%,53%,60%,100%{opacity:1}18%,23%,42%,52%,68%,94%{opacity:0}}
@keyframes xProp{from{opacity:0;transform:scale(.86)}}@keyframes xPulse{50%{opacity:.55}}
@keyframes xBar{from{transform:scaleY(0)}}
#xSkip{position:absolute;right:calc(10px + var(--sar));top:calc(11vh + 8px);min-height:34px;font-size:11px;padding:0 12px;z-index:2}
#xLine{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(11vh + 10px + var(--sab));width:min(620px,calc(100% - 20px));display:flex;gap:12px;align-items:flex-start;background:rgba(10,12,20,.92);border:1.5px solid #c9a96a;border-radius:14px;padding:12px 14px;box-shadow:0 8px 26px #000a;animation:xUp .35s ease-out}
@keyframes xUp{from{opacity:0;transform:translate(-50%,14px)}}
#xWho{flex:none;width:58px;height:58px;border-radius:50%;object-fit:cover;border:2px solid #c9a96a;background:#1a1410;image-rendering:pixelated}
#xLine b{display:block;font-size:12px;letter-spacing:.14em;font-weight:950;margin-bottom:3px}
#xLine p{margin:0;font-size:15px;line-height:1.35;font-weight:700;color:#f2ead8;min-height:2.7em}
#xLine.narr{border-color:#6a5a3a;background:rgba(6,8,12,.86)}#xLine.narr p{font-style:italic;color:#e9d7ae}
#xPick{display:flex;gap:8px;margin-top:10px}#xPick.hidden{display:none}#xPick button{flex:1 1 0;min-width:0;min-height:52px;padding:7px 8px;border-radius:11px;border:1.5px solid #c9a96a;background:#1d2536;color:#ffe7b0;font:900 13px/1.2 system-ui,-apple-system,sans-serif;letter-spacing:.05em;cursor:pointer}
#xPick button small{display:block;margin-top:3px;font-weight:600;font-size:11.5px;letter-spacing:0;color:#c9d2e2}#xPick button:disabled{opacity:.5}#xPick button.on{outline:3px solid #ffd36b;outline-offset:2px}
#xLine.pick{flex-wrap:wrap}#xLine.pick #xPick{flex:1 0 100%;margin-top:0}#xLine.pick #xNext{display:none}
#xNext{position:absolute;right:12px;bottom:8px;color:#ffd36b;font-size:14px;animation:xBlink 1s infinite}
@keyframes xBlink{50%{opacity:.2}}
@media (orientation:landscape) and (max-height:540px){
  #xProp{top:8vh;bottom:calc(8vh + 92px)}#xScene .bar{height:8vh}#xLine{bottom:calc(8vh + 6px)}#xSkip{top:calc(8vh + 6px)}#xLine p{font-size:14px;min-height:0}
  #xSquad{top:calc(58px + var(--sat))}#xMap{width:100px}#xRadar{width:84px;height:84px}#xMenu{top:calc(146px + var(--sat));width:100px}#xCam{top:calc(188px + var(--sat));width:100px}#xTravel{top:calc(230px + var(--sat));width:100px}
  #xStick{width:108px;height:108px;bottom:calc(14px + var(--sab))}#xAct{bottom:calc(18px + var(--sab))}#xToast{bottom:calc(20px + var(--sab))}
}`;

const HUD_HTML = `
<div id="xZone" class="xp"><span class="cmp">N</span><div><small id="xWhen">EXPLORING:</small><b id="xZoneName"></b></div></div>
<div id="xGoal" class="xp hidden"></div>
<div id="xSquad" role="button" aria-label="Edit team"></div>
<div id="xMap" class="xp"><div id="xRadar"><canvas width="102" height="78"></canvas></div><div id="xCount"></div><div id="xGold"></div></div>
<button id="xMenu" class="panel">☰ MENU</button>
<button id="xCam" class="panel" aria-label="Camera view">CAM · ISO</button>
<button id="xTravel" class="panel hidden" aria-label="Travel map">✈ MAP</button>
<div id="xStick" aria-label="Move"><i></i></div>
<button id="xAct" class="hidden">INTERACT</button>
<div id="xToast"></div>
<div id="xBubbles"></div>`;

/* ------------------------------ controller ------------------------------ */
// deps: renderer, store, profile, sfx, thumb(type, team, size, cmd), portrait(type), onBattle(encounter), onExit(), onActive(bool), dev
export function initExplore(deps) {
  // v2.45: hubs keep their own night colours and lights in the ink style (only ink outlines are added)
  const { renderer, profile, sfx } = deps;
  // v2.64: a story mission (campaign.js createMission) borrows this whole hub: its own zone, save and look. `save` is
  // whichever is running; `worldSave` always is the walkable cities' save (the only one main.js sees).
  const worldSave = createExploreSave(deps.store);
  let save = worldSave, mission = null;
  // The current zone (v2.22: Ashford or Khemet; you come back to the one you were last in).
  let zone, grid, W, H, look;
  const X = (x) => x - W / 2, Z = (z) => z - H / 2;
  function useZone(id) {
    zone = mission ? mission.zone() : zoneOf(id, deps.tester); grid = buildGrid(zone); W = zone.w; H = zone.h; look = LOOKS[zone.theme] || LOOKS.ashford;
    if (!mission && zone.errands) zone = { ...zone, spots: [...(zone.spots || []), ...errandSpots(zone, worldSave.seen)] };   // v2.179 things a job asks you to use
    const mood = zone.crimson ? look.alt : zone.dark ? look.dusk : null; if (mood) look = { ...look, ...mood };
  }
  useZone(save.where);
  const done = { cache: (id) => save.cache(id), cleared: (id) => save.cleared(id), get again() { return !mission; }, get dev() { return !!deps.dev && !mission; } };
  let built = null, active = false, busy = false;
  const builtBy = {};   // zone id -> built scene (rebuilt when a gate / the temple seal changes)
  // Exits and bosses whose look depends on story progress.
  // v2.206 (Justin) who you are on the map. A mission decides for itself (`walker`); in free roam you are the SAME person in
  // every city and room, whatever story you played last: whoever leads your Story team (Justin's pick, 2026-12-29).
  const roamer = () => profile.storyCommander || 'orphan';
  const walkAs = () => (mission ? zone.walker || 'cmd:hero' : 'cmd:' + roamer());
  const lookSig = () => roamer() + (profile.skinOn && profile.skinOn(roamer()) ? ' skin' : '');   // another leader or their recolour rebuilds the hub too
  const errandSig = () => (mission ? [] : (zone.errands || []).flatMap((e) => [...(finished(e, save.seen) ? ['er:' + e.id] : []), ...e.steps.flatMap((s) => (s.spots || []).filter((q) => save.seen('er:' + e.id + ':' + q.id)).map((q) => 'er:' + q.id))]));   // what a job changed in the city (lights on)
  const openSig = () => (mission ? [mission.id, zone.walker, zone.crimson, zone.dark, zone.hushed, zone.cells.length, ...zone.npcs.map((n) => n.id), ...zone.encounters.map((e) => e.id), ...zone.spots.map((s) => s.id)].join(',') : '') + [...errandSig(), ...zone.exits.filter((x) => exitOpen(x, done)).map((x) => x.id), ...zone.encounters.filter((e) => e.boss && save.cleared(e.id)).map((e) => e.id)].sort().join(',');
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const hud = document.createElement('div'); hud.id = 'xHud'; hud.className = 'hidden'; hud.innerHTML = HUD_HTML; document.body.appendChild(hud);
  const $ = (id) => document.getElementById(id);
  const shop = document.createElement('div'); shop.id = 'xShop'; shop.className = 'overlay hidden';
  shop.innerHTML = '<div class="sheet panel"><div class="logo-kicker">CAPSULE TRADER</div><div class="logo" id="xShopName" style="font-size:26px"></div><p class="note2" id="xShopInfo" style="text-align:center"></p><div id="xShopList"></div><div class="stack"><button id="xShopDone" class="primary">LEAVE STALL</button></div></div>';
  document.body.appendChild(shop);

  // Player state (cell units, continuous).
  const me = { x: zone.spawn.x, z: zone.spawn.z, face: zone.spawn.face, moving: false };
  let path = null, pending = null, near = null, lastSave = 0;
  const keys = new Set(); let stick = { x: 0, y: 0, id: null };

  /* ---------- scene ---------- */
  function ensureBuilt() {
    const sig = openSig(), have = builtBy[zone.id];
    if (have && have.sig === sig && have.look === lookSig()) { built = have; return; }
    if (have) have.scene.traverse((o) => { if (o.geometry && o.geometry !== BOX && o.geometry !== CYL && o.geometry !== CONE && o.geometry !== QUAD && o.geometry !== ROCK && o.geometry !== PRISM && o.isMesh && (o.parent === have.city.group || o.userData.cityLine)) o.geometry.dispose(); });
    build(new Set(sig ? sig.split(',') : [])); built.sig = sig; built.look = lookSig(); built.mission = !!mission; builtBy[zone.id] = built;
  }
  function build(open) {
    const scene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight(look.hemi[0], look.hemi[1], look.hemi[2]), amb = new THREE.AmbientLight(look.amb[0], look.amb[1]); scene.add(hemi, amb);
    const moon = new THREE.DirectionalLight(look.sun[0], look.sun[1]); moon.position.set(...look.sunPos); scene.add(moon);
    scene.fog = new THREE.Fog(look.fog, 52, 80);
    const city = look.build(zone, grid, open); scene.add(city.group);
    if (art.ink) inkifyTree(city.group, { convert: false, maxVerts: 400000, maxRadius: 1e9 });
    if (art.ink) { const s = zoneScenery(zone, grid, (ch) => WALKABLE.has(ch)); if (s) scene.add(s); const l = zoneLife(zone, grid, (ch) => WALKABLE.has(ch), () => me, city.smoke); if (l) scene.add(l); const c = (!mission || (zone.crowd && zone.crowd.mission)) && crowdMesh(zone, grid, { loud: () => chant.level, me: () => me, share: () => (dark() ? zone.crowd.night || 1 : 1), dim: () => (dark() ? 0.8 : 0.94) }); if (c) scene.add(c); }   // v2.94 painted sumi-e scenery, v2.95 cats, crows, lanterns, banners, v2.178 chimney smoke
    const shines = []; city.group.traverse((o) => { if (o.isMesh && o.material.isMeshBasicMaterial && o.material.vertexColors && o.material.blending === THREE.NormalBlending && o !== city.roof && o !== city.evening) shines.push(o.material); });   // windows, signs, fire
    const camera = new THREE.OrthographicCamera(-5, 5, 5, -5, 0.5, 140);
    // The player.
    const as = walkAs(), cmd = as.startsWith('cmd:') ? as.slice(4) : null, pl = hubModel(cmd ? 'symbol' : as, 'player', cmd, 0.95);
    pl.root.add(ringMesh(0x5fe0ff, 0.46, 0.05)); pl.root.add(blob(0.34)); scene.add(pl.root);
    // Wild encounters: a battle model each, a red ring and a "!" when close.
    const encs = zone.encounters.map((e) => {
      const big = CONFIG.monsters[e.type].footprint;
      // A boss is its pixel sprite (like the ladder rivals) inside a glowing ward until its packs are beaten.
      const v = e.boss ? bossModel(e) : wildModel(e, big);
      v.root.add(ringMesh(e.boss ? 0xffc860 : 0xff3a4a, big || e.boss ? 0.95 : 0.5, 0.06)); v.root.add(blob(big || e.boss ? 0.7 : 0.36));
      v.root.position.set(X(e.x), 0, Z(e.z)); v.root.rotation.y = Math.PI * 0.75; scene.add(v.root);
      let ward = null;
      if (e.boss) {
        ward = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.6, 24, 1, true), new THREE.MeshBasicMaterial({ color: e.ward || 0x3ff0e0, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
        ward.position.y = 1.3; v.root.add(ward);
      }
      return { e, v, ward, phase: hash(e.x, e.z) * 6 };
    });
    const caches = zone.caches.map((c) => { const k = chest(); k.root.position.set(X(c.x + 0.5), 0, Z(c.z + 0.5)); k.root.rotation.y = Math.PI / 4; scene.add(k.root); return { c, k }; });
    const mates = (mission ? mission.party : []).map((type) => { const cmd = type.startsWith('cmd:') ? type.slice(4) : null, v = hubModel(cmd ? 'symbol' : type, 'player', cmd, 0.95); v.root.add(blob(0.34)); scene.add(v.root); const dry = !grid || !isSolid(grid, Math.floor(me.x), Math.floor(me.z + 0.9)); return { type, v, x: me.x, z: me.z + (dry ? 0.9 : 0), face: 0, moving: false }; });
    const npcs = zone.npcs.filter((n) => !n.still || art.ink).map((n, i) => { const p = person(n); if (n.still) p.root.visible = !!p.ud; else p.root.add(blob(0.26)); p.root.position.set(X(n.x + 0.5), 0, Z(n.z + 0.5)); p.root.rotation.y = n.still ? 2.3 : n.face !== undefined ? n.face : i; scene.add(p.root); return { n, p, line: -1, phase: i * 1.7 }; });
    const trader = zone.trader ? townsperson(0x6a4a2a, 0x2a1e14) : null; if (trader) { trader.root.position.set(X(zone.trader.x), 0, Z(zone.trader.z - 0.4)); scene.add(trader.root); }
    if (art.ink) { for (const o of npcs) if (!o.p.ud) inkifyTree(o.p.root, { convert: false }); if (trader) inkifyTree(trader.root, { convert: false }); for (const o of caches) inkifyTree(o.k.root, { convert: false }); }
    let post = null;   // v2.84 travel point: a signpost you can walk through, on a violet ring
    if (zone.travel) {
      post = new THREE.Group(); const wood = new THREE.MeshLambertMaterial({ color: 0x5a4028 }), board = new THREE.MeshLambertMaterial({ color: 0xe8d6a8 });
      const part = (w, h, d, m, x, y, z, r = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = r; post.add(o); };
      part(0.12, 1.9, 0.12, wood, 0, 0.95, 0); part(0.95, 0.24, 0.06, board, 0.22, 1.62, 0, 0.75); part(0.85, 0.22, 0.06, board, -0.12, 1.3, 0, -0.5);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: 0xc79bff })); gem.position.y = 2.12; post.add(gem);
      if (art.ink) inkifyTree(post, { convert: false });
      post.add(ringMesh(0xc79bff, 0.6, 0.07)); post.add(blob(0.3)); post.userData.gem = gem; post.position.set(X(zone.travel.x), 0, Z(zone.travel.z)); scene.add(post);
    }
    // Labels over the exits and the wild yard.
    const watcher = makeWatcher(scene);
    const labels = [];
    const addLabel = (l) => { l.userData.base = l.scale.clone(); labels.push(l); scene.add(l); };
    for (const ex of zone.exits) {
      const on = exitOpen(ex, done) || bondOpen(ex), l = labelSprite(ex.label + (on ? ' ➜' : ' 🔒'), on ? { color: '#eafff0', border: '#5dff8f' } : undefined);
      l.position.set(X(ex.x), ex.z > H - 3 ? 2.2 : 3.2, Z(ex.z) - 0.6); addLabel(l);
    }
    if (post) { const l = labelSprite('TRAVEL POINT', { color: '#f3e8ff', border: '#c79bff', h: 0.42 }); l.position.set(X(zone.travel.x), 2.75, Z(zone.travel.z)); addLabel(l); }
    for (const t of zone.labels || []) {
      const l = labelSprite(t.text, t.kind === 'wild' ? { color: '#fff', bg: 'rgba(120,14,28,.88)', border: '#ff5a6e', h: 0.55 } : { h: 0.42 });
      l.position.set(X(t.x), t.y, Z(t.z)); addLabel(l);
    }
    for (const s of zone.signs) { const l = labelSprite(s.text, { color: '#ffe3a0', bg: 'rgba(42,30,20,.95)', border: '#8a6a3a', h: 0.42 }); l.position.set(X(s.x), s.y, Z(s.z) + 0.1); addLabel(l); }
    // Tap-to-move target marker.
    const marker = ringMesh(0x5fe0ff, 0.3, 0.07); marker.visible = false; scene.add(marker);
    // Story missions: a gold beacon over whatever the objective points at.
    const beacons = [0, 1, 2, 3, 4, 5].map(() => {
      const g = new THREE.Group(), ring = ringMesh(0xffc860, 0.55, 0.08), pin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 4), new THREE.MeshBasicMaterial({ color: 0xffd36b }));
      pin.rotation.x = Math.PI; pin.position.y = 2.5; g.add(ring, pin); g.userData = { ring, pin }; g.visible = false; scene.add(g); return g;
    });
    // Weather around the player: falling snow in Ashford, drifting embers and sand in Khemet.
    const N = 260, sp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { sp[i * 3] = (Math.random() - 0.5) * 26; sp[i * 3 + 1] = Math.random() * 9; sp[i * 3 + 2] = (Math.random() - 0.5) * 26; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    const pt = look.particles;
    const snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: pt.color, size: 3, sizeAttenuation: false, transparent: true, opacity: pt.opacity, depthWrite: false }));
    snow.frustumCulled = false; scene.add(snow);
    const persp = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 90);
    const cart = haul.build(zone, pl);
    for (const k of ['wagon', 'wreck', 'rug']) if (cart[k]) { if (art.ink) inkifyTree(cart[k].root, { convert: false }); scene.add(cart[k].root); }
    if (cart.roll && art.ink) inkifyTree(cart.roll, { convert: false });
    built = { sky: { hemi, amb, sun: moon, shines }, ...cart, post, watcher, mates, beacons, labels, scene, ortho: camera, persp, city, pl, encs, caches, npcs, trader, marker, snow, viewH: 20, zone: zone.id };
  }
  /* ---------- day and night (v2.180, dayNight.js) ---------- */
  let skyT = 9, phase = '';
  const skyOn = () => !mission && !!SKIES[zone.theme];
  const hourNow = () => hourFor(deps.sky ? deps.sky() : 'moves', worldSave.hour);
  const dark = () => skyOn() && isNight(hourNow());
  function paintSky() {
    const on = skyOn(), h = hourNow(), s = on ? skyAt(look, zone.theme, h) : plainSky(look), L = built.sky, c = built.city;
    L.hemi.color.setHex(s.hemi[0]); L.hemi.groundColor.setHex(s.hemi[1]); L.hemi.intensity = s.hemi[2];
    L.amb.color.setHex(s.amb[0]); L.amb.intensity = s.amb[1]; L.sun.color.setHex(s.sun[0]); L.sun.intensity = s.sun[1];
    built.scene.fog.color.setHex(s.fog); renderer.setClearColor(s.clear, 1); skyPaint.value.setRGB(...s.paint);
    c.glow.material.opacity = 0.85 * s.lamp; c.glow.visible = s.lamp > 0.02; c.pool.material.opacity = 0.35 * s.lamp; c.pool.visible = s.lamp > 0.02;
    if (c.evening) { c.evening.material.opacity = s.eve; c.evening.visible = s.eve > 0.02; }
    for (const m of L.shines) m.color.setScalar(s.lit);
    const p = on ? phaseName(h) + ' · EXPLORING:' : 'EXPLORING:'; if (p !== phase) $('xWhen').textContent = phase = p;
  }
  // Who is out right now. `now` = without fading (you just walked in).
  function whoIsOut(dt, now = false) {
    const night = dark();
    for (const o of built.npcs) {
      if (!o.n.hours) continue;
      o.n.away = !mission && !isOut(o.n, night); const to = o.n.away ? 0 : 1;
      o.a = now || o.a === undefined ? to : Math.max(0, Math.min(1, o.a + Math.sign(to - o.a) * dt * 0.8));
      const ink = o.p.ud && o.p.ud.ink;
      if (ink && o.soft !== ink) { o.soft = ink; o.mats = []; ink.flip.traverse((q) => { if (q.isMesh) { q.material.transparent = true; q.material.alphaTest = 0.02; q.material.needsUpdate = true; o.mats.push(q.material); } }); }
      if (o.mats) for (const m of o.mats) m.opacity = o.a;
      o.p.root.visible = o.a > 0.01;
    }
  }
  function stepSky(dt) {
    if (skyOn() && !scene && !busy) worldSave.passTime(dt / CLOCK.perHour);
    if ((skyT += dt) > 0.2) { skyT = 0; paintSky(); }
    if (!scene) whoIsOut(dt);
  }
  function syncEntities() {
    for (const { e, v, ward } of built.encs) { v.root.visible = stillThere(e, done); if (ward) ward.visible = !isOpen(e, done); }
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
    const isoFog = LOOKS[zone.theme].isoFog || [52, 80]; built.scene.fog.near = pov ? 9 : isoFog[0]; built.scene.fog.far = pov ? 40 : isoFog[1];
    clearSprite({ p: built.pl });
    for (const o of built.npcs) clearSprite(o);
    for (const o of built.encs) if (o.e.looks) clearSprite({ p: o.v });
    if (built.city.roof) built.city.roof.visible = pov;   // a ceiling only makes sense from under it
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
  let quake = 0;   // v2.85 how hard the ground shakes right now (0-1); it calms down by itself
  const nearing = () => (zone.hear ? Math.max(0, Math.min(1, (me.z - zone.hear[0]) / (zone.hear[1] - zone.hear[0]))) : 0);   // 0 = far from the party, 1 = there
  function placeCamera(snap, dt = 0) {
    const f = scene && scene.focus;
    const goal = f ? _p.set(X(f.x), 0.6, Z(f.z)) : _p.set(X(me.x), 0.6, Z(me.z));
    const zoom = zone.zoom ? zone.zoom + nearing() * 0.35 : scene ? scene.zoom || 1.2 : 1, o = built.ortho;
    if (Math.abs(o.zoom - zoom) > 0.001) { o.zoom += (zoom - o.zoom) * (snap ? 1 : 1 - Math.exp(-dt * 3)); o.updateProjectionMatrix(); }
    if (snap || (!scene && camTarget.distanceTo(goal) > 8)) camTarget.copy(goal); else camTarget.lerp(goal, 1 - Math.exp(-dt * (scene ? 2.6 : 7)));
    if (!pov) { cam().position.copy(camTarget).addScaledVector(CAM_DIR, 60); cam().lookAt(camTarget); return; }
    // Shoulder view: behind Orphan Man and a little to his right, pulled in so a building never sits between.
    const pitch = Math.max(-1.0, Math.min(0.35, (built.wagon ? -0.46 : -0.3) + lookPitch));
    povDir.set(Math.sin(camYaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(camYaw) * Math.cos(pitch));
    const head = tmp.set(X(me.x), 1.25, Z(me.z)), wide = Math.min(1, (innerWidth / innerHeight) * 1.4);
    const sx = -Math.cos(camYaw) * 0.55 * wide, sz = Math.sin(camYaw) * 0.55 * wide;
    const B = 3.6 + (1 - wide) * 1.0 + (built.wagon ? 2.4 : 0); let back = B;   // v2.146 the wagon has to fit in too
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
    add(deps.thumb('symbol', 'player', 96, roamer()), true);
    for (const t of profile.team) add(deps.portrait(t) || deps.thumb(t, 'player', 96));
    const ed = document.createElement('div'); ed.className = 'ed'; ed.textContent = '✎ TEAM'; box.appendChild(ed);
    if (deps.passiveChip) deps.passiveChip(box);
  }
  function paintCounts() {
    const c = zone.caches.filter((x) => save.cache(x.id)).length, w = zone.encounters.filter((x) => !x.boss && !save.cleared(x.id)).length;
    const boss = zone.encounters.find((x) => x.boss);
    $('xCount').textContent = zone.room ? zone.short : 'CACHES ' + c + '/' + zone.caches.length + ' · WILD ' + w + (boss ? (save.cleared(boss.id) ? ' · BOSS ✓' : ' · BOSS') : '');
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
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    const fit = Math.min(cv.width / radarBase.width, cv.height / radarBase.height), k = fit > 1.5 ? fit * 0.85 : 1;   // a small room fills the dial
    if (k !== 1) { g.imageSmoothingEnabled = false; g.setTransform(k, 0, 0, k, (cv.width - radarBase.width * k) / 2, (cv.height - radarBase.height * k) / 2); }
    g.drawImage(radarBase, 0, 0);
    const dot = (x, z, color, r = 2.2) => { g.fillStyle = color; g.beginPath(); g.arc(x * 3, z * 3, r / k, 0, 7); g.fill(); };
    for (const e of zone.encounters) if (stillThere(e, done)) dot(e.x, e.z, save.cleared(e.id) ? '#8a5560' : e.boss ? (isOpen(e, done) ? '#ffc860' : '#3ff0e0') : '#ff4d5e', e.boss ? 3 : 2.2);
    for (const c of zone.caches) if (!save.cache(c.id)) dot(c.x + 0.5, c.z + 0.5, '#5dff8f');
    if (zone.trader) dot(zone.trader.x, zone.trader.z, '#ffd36b');
    if (zone.travel) dot(zone.travel.x, zone.travel.z, '#c79bff', 2.6);
    if (goal) for (const p of goal.at) dot(p.x, p.z, '#ffc860', 3);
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
  const bondOpen = (e) => e.id === 'bond' && !mission && !!deps.onBond && deps.bondOpen();   // the Bond Table starts Cleo's prologue
  const ACT = { encounter: ['⚔ SPAR', 'enc'], cache: ['✦ OPEN CACHE', ''], trader: ['◆ TRADE', ''], npc: ['💬 TALK', ''], spot: ['✦ USE', ''], travel: ['✈ TRAVEL MAP', ''], exit: ['🔒 LOCKED', 'lock'] };
  function paintAct() {
    const b = $('xAct');
    if (!near || busy) { b.classList.add('hidden'); return; }
    let [label, cls] = ACT[near.kind];
    let sub = near.kind === 'encounter' ? near.e.name.toUpperCase() : near.kind === 'exit' ? 'COMING SOON' : 'INTERACT';
    if (near.kind === 'travel') sub = 'TRAVEL POINT';
    if (near.kind === 'spot') { label = near.e.act; sub = near.e.sub; }
    if (near.kind === 'exit' && bondOpen(near.e)) { label = '▶ SIT DOWN'; cls = ''; sub = 'CLEO\'S PROLOGUE'; }   // v2.146
    if (near.kind === 'encounter' && near.e.boss) { if (isOpen(near.e, done)) label = '⚔ CHALLENGE'; else { label = '🔒 SEALED'; cls = 'lock'; } sub = 'BOSS · ' + near.e.name.split(',')[0].toUpperCase(); }
    if (near.kind === 'encounter' && mission) label = '⚔ ENGAGE';
    if (near.kind === 'encounter' && !mission) { if (rematch(near.e, done)) label = '⚔ SPAR AGAIN'; if (fightLevel(near.e.id)) sub += ' · LV ' + fightLevel(near.e.id); }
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
  function inside(key) { const el = bubbles.get(key), w = el.offsetWidth / 2 + 8; el.style.left = Math.max(w, Math.min(innerWidth - w, parseFloat(el.style.left))) + 'px'; }   // never cut off at the side of a phone
  const far = (o) => { const c = entityCentre(o.n, true); return Math.hypot(me.x - c.x, me.z - c.z); };
  const sayOf = (o) => { const l = o.n.night && dark() ? o.n.night : o.n.lines; return l[Math.max(0, o.line) % l.length]; };
  function updateBubbles(T) {
    for (const el of bubbles.values()) el.dataset.seen = '';
    const theirs = !scene && haul.bubbles();   // the two of them are talking: nobody else does
    // Nobody talks by themselves (Justin 2026-12-30: "only when you talk to them"): TALK sets o.told, walking off ends it.
    const talking = scene || theirs ? null : built.npcs.find((o) => o.told > T && !o.n.away && far(o) < RANGE.earshot);
    if (zone.banter && !scene && !mission) {   // a room: whoever you talk to answers, then the others chime in once
      const talk = built.banter || (built.banter = banterTalk(zone.banter)), told = talking;
      if (told) { talk.pause(T, 1.2); built.chat = 'soon'; }
      const l = !built.chat ? null : told ? { who: told.n.id, text: sayOf(told) } : talk.at(T), o = l && built.npcs.find((q) => q.n.id === l.who);
      if (l && !told) built.chat = 'on'; else if (!l && built.chat === 'on') built.chat = null;   // one conversation, then quiet again
      if (o) {
        const c = entityCentre(o.n, true); if (l.crash) { o.jolt = T; quake = Math.max(quake, 0.5); sfx.block(); }
        bubble('banter', l.text, X(c.x), 2.35, Z(c.z)); inside('banter');
      }
    } else if (talking) {
      const n = talking.n, c = entityCentre(n, true); bubble('n' + n.id, sayOf(talking), X(c.x), 1.75, Z(c.z)); inside('n' + n.id);
    }
    const folk = zone.fans && !scene && built.scene.getObjectByName('crowd');
    if (folk && folk.visible && !talking) {
      const f = (built.fans || (built.fans = fanTalk(zone.fans)))(T, folk.userData.crowd.list, me);
      if (f) { bubble('fan', f.text, X(f.p.x + f.p.px), 2.15, Z(f.p.z + f.p.pz)); inside('fan'); }
    }
    if (!mission && !scene) for (const e of offers(zone, save.seen, save.cleared)) { const n = zone.npcs.find((q) => q.id === e.giver), c = n && entityCentre(n, true); if (c) bubble('job' + e.id, '!', X(c.x), 1.9, Z(c.z), 'mark'); }   // v2.179 somebody has a job for you
    if (near && near.kind !== 'npc') {
      const c = entityCentre(near.e, near.kind === 'cache'), red = near.kind === 'encounter';
      bubble('mark', red && !mission ? '⚔' : '!', X(c.x), red ? 1.9 : near.kind === 'exit' ? 1.2 : 1.25 + 0.06 * Math.sin(T * 6), Z(c.z), 'mark' + (red ? ' red' : ''));
    }
    for (const [k, el] of bubbles) if (!el.dataset.seen) { el.remove(); bubbles.delete(k); }
  }

  /* ---------- interactions ---------- */
  function interact(n = near) {
    if (!n || busy) return;
    if (n.kind === 'encounter') return engage(n.e);
    if (n.kind === 'cache') return openCache(n.e);
    if (n.kind === 'trader') return openShop();
    if (n.kind === 'npc' && mission && mission.talk(n.e.id)) { if (deps.onTalk) deps.onTalk(); return missionBeat(() => playScene(mission.talk(n.e.id))); }
    if (n.kind === 'spot') return useSpot(n.e);
    if (n.kind === 'travel') return openTravel();
    if (n.kind === 'npc' && errandWith(n.e)) return;
    if (n.kind === 'npc') { const o = built.npcs.find((x) => x.n === n.e); for (const q of built.npcs) q.told = 0; o.line++; o.told = T + 2.4 + sayOf(o).length * 0.05; sfx.select(); return; }
    if (n.kind === 'exit') { if (exitOpen(n.e, done)) return travel(n.e); if (bondOpen(n.e)) return deps.onBond(); sfx.error(); toast('🔒 ' + n.e.msg); }
  }
  /* ---------- errands (v2.179, errands.js): small jobs in a city ---------- */
  // Reads the jobs again after something changed: the things to use, the line, the beacons, lights that came on.
  function refreshErrands() {
    if (mission || !zone.errands) { if (!mission) { goal = null; document.body.classList.remove('xJob'); paintGoal(); } return; }
    zone.spots = [...(ZONES[zone.id].spots || []), ...errandSpots(zone, save.seen)];
    const was = built; ensureBuilt(); goal = errandGoal(zone, save.seen); document.body.classList.toggle('xJob', !!goal); paintGoal();
    if (built !== was) { syncEntities(); paintRadarBase(); applyView(); near = null; }
    built.beacons.forEach((b, i) => { const p = goal && goal.at[i]; b.visible = !!p; if (p) b.position.set(X(p.x), 0, Z(p.z)); });
  }
  function errandWith(n) {
    const t = !mission && errandTalk(zone, n.id, save.seen, save.cleared); if (!t) return false;
    const still = here(); sfx.select(); busy = true; path = null; paintAct();
    playScene(t.scene).then(() => {
      if (!still()) return; busy = false;   // left in the middle of it: the job stays as it was
      t.flags.forEach((f) => save.see(f));
      if (t.gold) { save.addGold(t.gold); paintCounts(); sfx.bright(); toast('<b>' + t.errand.name.toUpperCase() + '</b><br>Done · +' + t.gold + ' GOLD', 2600); }
      refreshErrands();
    });
    return true;
  }
  function openCache(c) {
    if (!save.openCache(c.id)) return;
    sfx.bright();
    let msg;
    if (c.reward.card && !CARDS_ON) { save.addGold(100); msg = 'Capsule cache: <b>+100 GOLD</b>'; }
    else if (c.reward.card) {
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
    const offers = CARDS_ON ? save.offers(zone.id, profile.collection) : [], list = $('xShopList'); list.innerHTML = '';
    $('xShopInfo').innerHTML = (zone.trader.line ? '“' + zone.trader.line + '”<br>' : '') + 'You have <span class="gold">◆ ' + save.gold + ' gold</span>. Win wild fights and open caches to earn more.';
    // v2.19: the Black Market Thug is for hire here too (until he is on your roster).
    for (const [id, h] of Object.entries(HUMAN_UNLOCK)) {
      if (!h.price || profile.earned(id) || profile.demoLocked(id)) continue;
      const m = CONFIG.monsters[id], row = document.createElement('div');
      row.className = 'row'; row.style.setProperty('--rc', '#cfd8e2'); row.id = 'xHire-' + id;
      row.innerHTML = '<span class="ico">⚙</span><span class="tx"><span class="nm">' + m.name + '<i>HIRE</i></span><span class="ds" style="display:block">Joins your roster for good. ' + m.role + ' · ' + m.ability.name + '.</span></span>';
      const b = document.createElement('button'); b.className = 'buy primary'; b.textContent = '◆ ' + h.price; b.disabled = save.gold < h.price;
      b.addEventListener('click', () => {
        if (profile.earned(id) || !save.spend(h.price)) { sfx.error(); return; }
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
    if (!CARDS_ON) { if (!list.children.length) list.innerHTML = '<p class="note2">Nothing for sale right now. New stock is on the way.</p>'; }
    else if (!offers.some(Boolean)) list.insertAdjacentHTML('beforeend', '<p class="note2">Sold out — you own every card at max level.</p>');
  }
  function openShop() { sfx.select(); shop.classList.remove('hidden'); paintShop(); }
  $('xShopDone').addEventListener('click', () => { sfx.deselect(); shop.classList.add('hidden'); });

  // v2.206 a visit = from walking into a place until you leave it. Whatever is still waiting (a scene, a fade, a fight about to
  // start) asks `still()` first, so nothing of one story ever goes on over the menu or in the next city.
  let visit = 0;
  const here = () => { const v = visit; return () => active && v === visit; };
  async function engage(e) {
    if (busy) return;
    const still = here();
    if (e.boss && !isOpen(e, done)) { sfx.error(); toast('🔒 ' + e.locked); return; }
    busy = true; path = null; pending = null; built.marker.visible = false; paintAct();
    save.setPos(zone.id, me.x, me.z, me.face);
    if (mission) {   // v2.64 pick the squad first; backing out leaves you where you stand
      sfx.select(); const go = await deps.onMissionFight(mission, e);
      if (!still()) return; if (!go) { busy = false; return; }
      sfx.windup(); await fade(true); if (!still()) { fade(false); return; } leave(true); deps.onBattle(e); fade(false); return;
    }
    if (e.boss && zone.scenes && zone.scenes.bossBefore) await playScene(zone.scenes.bossBefore);
    if (!still()) return;
    sfx.windup(); toast(e.boss ? '⚔ <b>BOSS: ' + e.name.toUpperCase() + '</b><br>' + e.blurb : '⚔ <b>' + (e.human ? e.name.toUpperCase() : 'WILD ' + CONFIG.monsters[e.type].name.toUpperCase()) + '!</b><br>' + e.blurb, 1200);
    setTimeout(() => { if (!still()) return; leave(); deps.onBattle(e); }, 850);
  }
  // Walk through an open gate into another zone (fade out, swap the scene, fade in, then any story beats).
  const fadeEl = document.createElement('div'); fadeEl.id = 'xFade'; document.body.appendChild(fadeEl);
  const arrival = createArrival();   // v2.94 the painted card when you reach a city
  const fade = (on) => new Promise((res) => { fadeEl.classList.toggle('on', on); setTimeout(res, 420); });
  async function travel(x) {
    if (busy) return;
    const still = here(); busy = true; path = null; pending = null; built.marker.visible = false; paintAct(); sfx.select();
    save.setPos(zone.id, me.x, me.z, me.face);
    await fade(true); if (!still()) { fade(false); return; }
    if (!mission) worldSave.passTime(CLOCK.trip);
    useZone(x.to); save.setPos(zone.id, x.arrive.x, x.arrive.z, x.arrive.face); save.setWhere(zone.id);
    prepare(); busy = false;
    if (deps.onZone) deps.onZone(zone);
    const card = arrival.show(zone); if (!card) toast('<b>' + zone.name.toUpperCase() + '</b>', 1800);
    if (card) { busy = true; fade(false); await card; if (!still()) return; busy = false; } else await fade(false);
    if (still()) storyBeats();
  }

  /* ---------- story missions (v2.64) ---------- */
  let goal = null, haul = null;
  // Something in the mission happened: play it, then every beat that follows by itself, and redraw what changed.
  async function missionBeat(act) {
    if (!mission || busy) return;
    busy = true; path = null; pending = null; paintAct();
    const still = here(), m = mission; let fresh = !!act;   // fresh = something just happened (not: you walked back in)
    if (act) await act();
    await moveOn();
    for (let s = m.step(); mission === m && active && s && (s.k === 'scene' || s.k === 'video' || s.k === 'steps' || s.k === 'call' || s.k === 'stills'); s = m.step()) {
      if (s.k === 'steps') { built.beacons.forEach((b) => { b.visible = false; }); await deps.onMissionSteps(s); m.set('seen:' + s.id); fresh = true; }
      else if (s.k === 'call') { await deps.onMissionCall(s); if (mission !== m) break; m.set('seen:' + s.id); if (deps.onZone) deps.onZone(zone); fresh = true; }
      else if (s.k === 'stills') { await deps.onMissionStills(s); if (mission !== m) break; m.set('seen:' + s.id); if (deps.onZone) deps.onZone(zone); fresh = true; }
      else if (s.k === 'video') { await deps.onMissionVideo(s); m.set('seen:' + s.id); } else if (await playScene(s.id)) { fresh = true; if (s.card && mission === m) await arrival.picture(s.card.src, s.card.text, 3000, ''); } else break;
      await moveOn();
    }
    if (!still()) return;
    busy = false;
    const st = mission === m && active && m.step(); if (st && st.k === 'chase') startChase(st); else if (st && st.k === 'flee') startFlee(st); else if (st && st.k === 'dash') haul.start(st);
    else if (st && st.k === 'battle' && st.auto && fresh) { const e = zone.encounters.find((q) => q.id === st.fight); if (e) engage(e); }
    if (mission === m && active && m.finished) deps.onMissionDone(m);
  }
  // The next step may be somewhere else (v2.139 Sera goes home): a short black fade, and you stand in the new place.
  async function moveOn() {
    if (!mission || !active) return;
    if (deps.onMissionAhead) deps.onMissionAhead(mission.ahead());
    const still = here(), m = mission, to = m.zone(); if (to.id === zone.id) { refreshMission(); return; }
    await fade(true); if (mission !== m || !still()) { fade(false); return; }
    const at = m.step() && m.step().stand; if (at) save.setPos(to.id, ...at);
    useZone(); goal = null; prepare(); refreshMission(); if (deps.onZone) deps.onZone(zone); await fade(false);
  }
  function refreshMission() {
    if (!mission) return;
    const was = built, crim = zone.crimson, dark = zone.dark, hush = zone.hushed; useZone();
    ensureBuilt(); goal = mission.goal(); paintGoal();
    if (built !== was) {
      if (was && was.mates) built.mates.forEach((o, i) => { const w = was.mates[i]; if (w) { o.x = w.x; o.z = w.z; o.face = w.face; o.spot = w.spot; } });
      if (gridSolidAt(me.x, me.z)) { me.x = zone.spawn.x; me.z = zone.spawn.z; }
      paintSky(); whoIsOut(0, true); syncEntities(); paintRadarBase(); applyView(); near = null;
      if (((zone.dark && !dark) || (zone.hushed && !hush)) && deps.onZone) deps.onZone(zone);
      if (zone.crimson && !crim) { sfx.lava(); if (deps.onZone) deps.onZone(zone); }
    }
    built.beacons.forEach((b, i) => { const p = goal && goal.at[i]; b.visible = !!p; if (p) b.position.set(X(p.x), 0, Z(p.z)); });
  }
  /* ---------- the chase (v2.66): someone runs through the town, you run after them ---------- */
  let chase = null;
  const RUN = 1.3;   // everybody is faster while it lasts
  function startChase(s) {
    const m = mission, v = hubModel(s.runner, 'player', null, s.scale || 0.95); v.root.add(blob(0.3));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: 0xff2a3a, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); glow.position.y = 0.8; v.root.add(glow);
    if (art.ink) inkifyTree(v.root, { convert: false });
    let at = s.route[0]; const path = [], marks = [0];
    for (const c of s.route.slice(1)) { const leg = findPath(grid, { x: at[0], z: at[1] }, { x: c[0], z: c[1] }) || [{ x: c[0], z: c[1] }]; path.push(...leg); marks.push(path.length); at = c; }
    chase = { s, m, v, glow, path, marks, i: 0, x: s.route[0][0] + 0.5, z: s.route[0][1] + 0.5, face: 0, left: s.time, said: 0, shown: -1, scene: built.scene };
    built.scene.add(v.root); sfx.windup(); toast('<b>GO AFTER HIM!</b>', 1500);
  }
  function endChase() { if (!chase) return; chase.scene.remove(chase.v.root); chase = null; }
  async function lostHim() {
    const still = here(), s = chase.s; busy = true; endChase(); sfx.error(); toast('<b>YOU LOST HIM</b><br>Try again. He runs, so run.', 2200);
    await fade(true); if (!still()) { fade(false); return; } me.x = s.start[0] + 0.5; me.z = s.start[1] + 0.5; me.face = Math.PI; for (const o of built.mates) { o.x = me.x; o.z = me.z + 0.6; } placeCamera(true); await fade(false);
    if (!still()) return; busy = false; startChase(s);
  }
  function runChase(dt) {
    const c = chase, d = Math.hypot(me.x - c.x, me.z - c.z), home = c.i >= c.path.length;
    if (!home) {   // he stays just out of reach, and looks back when you fall behind
      const w = c.path[c.i], dx = w.x + 0.5 - c.x, dz = w.z + 0.5 - c.z, l = Math.hypot(dx, dz), v = SPEED * RUN * (d < 3 ? 1.25 : d < 5 ? 1 : d < 8 ? 0.7 : 0), st = Math.min(l, v * dt);
      if (l < 0.08) c.i++; else if (st) { c.x += dx / l * st; c.z += dz / l * st; c.face = Math.atan2(dx, dz); } else c.face = Math.atan2(me.x - c.x, me.z - c.z);
      const bb = c.v.ud.ink, legs = bb && bb.has('walk'); if (legs) bb.setFrame(st ? 'walk' : 'idle');
      c.v.body.position.y = st ? Math.abs(Math.sin(T * 13)) * (legs ? 0.04 : 0.08) : 0;
      const sh = c.s.shouts[c.said]; if (sh && c.i >= c.marks[sh[0]] - 1) { c.said++; toast('<b>' + sh[1] + '</b><br>' + sh[2], 2300); }
    }
    else if (c.v.ud.ink) c.v.ud.ink.setFrame('idle');
    if (c.v.ud.ink) c.v.ud.ink.tick(T * 1.7);   // his walk, sped up to a run
    c.v.root.position.set(X(c.x), 0, Z(c.z)); c.v.root.rotation.y = c.face;
    const hurry = 1 - c.left / c.s.time; c.glow.material.opacity = 0.45 + 0.4 * Math.abs(Math.sin(T * (3 + hurry * 7))); c.glow.scale.setScalar(1.6 + hurry);
    goal.at = [{ x: c.x, z: c.z }]; const b = built.beacons[0]; b.visible = true; b.position.set(X(c.x), 0, Z(c.z));
    c.left -= dt; const n = Math.max(0, Math.ceil(c.left));
    if (n !== c.shown) { c.shown = n; paintGoal(); if (n <= 10 && sfx.tick) sfx.tick(); }
    if (home && d < 2.4) { const m = c.m, id = c.s.id; endChase(); missionBeat(() => { m.set('seen:' + id); me.moving = false; }); } else if (c.left <= 0) lostHim();
  }
  /* ---------- the run (v2.85): the ground falls away behind you (collapse.js decides what goes when) ---------- */
  let flee = null;
  const FLEE_RUN = 1.18, setCell = (g, x, z, c) => { g[z] = g[z].slice(0, x) + c + g[z].slice(x + 1); };
  const puffs = [];
  function puff(x, z, color, size = 1) {   // a few reused clouds of dust or spray
    const sc = built.scene; let p = puffs.find((q) => q.t >= 1) || (puffs.length < 16 ? null : puffs[0]);
    if (!p) { p = { s: new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), transparent: true, depthWrite: false })) }; puffs.push(p); }
    p.t = 0; p.size = size; p.s.material.color.setHex(color); p.s.position.set(X(x), 0, Z(z)); p.s.visible = true; if (p.s.parent !== sc) sc.add(p.s);
  }
  function splash(x, z) { quake = 1; sfx.rumble(); sfx.crit(); for (let i = 0; i < 9; i++) puff(x + Math.cos(i * 0.7) * 0.9, z + Math.sin(i * 0.7) * 0.6, 0xc8dce4, 2.4); }
  function stepPuffs(dt) { for (const p of puffs) if (p.t < 1) { p.t += dt * 1.1; const k = Math.min(1, p.t); p.s.position.y = -0.2 + k * 1.3 * p.size * 0.6; p.s.scale.setScalar(p.size * (0.5 + k * 1.2)); p.s.material.opacity = 0.75 * (1 - k); if (p.t >= 1) p.s.visible = false; } }
  function startFlee(s) {
    const G = built.city.ground, run = zone.sink, m = mission; if (!G || !run) { m.set('seen:' + s.id); return; }
    grid = buildGrid(zone); const plan = createCollapse(grid, run);
    if (Math.hypot(me.x - run.start[0] - 0.5, me.z - run.start[1] - 0.5) > 4) toFleeStart(run);   // came back to the game mid-run
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 3), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.9, depthTest: false })); arrow.renderOrder = 9; built.scene.add(arrow);
    const live = plan.cells.filter((c) => G.has(c.k) && c.n > run.keep), opened = new Set();
    flee = { s, m, G, run, plan, live, opened, arrow, scene: built.scene, walk: grid.slice(), wait: [], drops: [], front: plan.steps(...run.start) + 13, d: plan.steps(...run.start), said: 0, boom: 0, done: false, face: 0 };
    sfx.windup(); toast('<b>RUN!</b><br>Follow the gold arrow. Don\'t stop.', 2000); paintGoal();
  }
  function toFleeStart(run) { me.x = run.start[0] + 0.5; me.z = run.start[1] + 0.5; me.face = Math.PI; path = null; pending = null; if (built) { built.marker.visible = false; for (const o of built.mates) { o.x = me.x; o.z = me.z + 0.3; } } placeCamera(true); }
  function endFlee() { if (!flee) return; flee.scene.remove(flee.arrow); flee.arrow.geometry.dispose(); flee.arrow.material.dispose(); flee = null; }
  async function fellIn() {
    const still = here(), { s, G, run, plan } = flee; busy = true; path = null; endFlee(); sfx.error(); quake = 0.8; puff(me.x, me.z, 0x9ab0b8, 2);
    toast('<b>THE GROUND WAS FASTER</b><br>Again. Keep moving and follow the arrow.', 2200);
    await fade(true); if (!still()) { fade(false); return; } grid = buildGrid(zone); for (const c of plan.cells) G.place(c.k); toFleeStart(run); paintRadarBase(); await fade(false);
    if (!still()) return; busy = false; startFlee(s);
  }
  function dropCell(c) {
    const f = flee; f.live.splice(f.live.indexOf(c), 1); setCell(grid, c.x, c.z, '~'); f.wait.push(c); f.drops.push({ c, t: 0, rx: hash(c.x, c.z, 1) - 0.5, rz: hash(c.x, c.z, 2) - 0.5 });
    if (hash(c.x, c.z, 3) > 0.55) puff(c.x + 0.5, c.z + 0.5, 0xa8a29a, 1.3);
    if (T > f.boom) { f.boom = T + 0.5; sfx.rumble(); }
  }
  function runFlee(dt) {
    const f = flee, { plan, run, G } = f, at = plan.steps(me.x, me.z); if (at !== null) f.d = at;
    const ahead = f.front - f.d;
    if (!f.done && f.d <= 2) { f.done = true; busy = true; path = null; f.arrow.visible = false; }
    f.front = Math.max(run.keep, f.front - dt * (f.done ? 34 : plan.speed(ahead)));
    quake = Math.max(quake, f.done ? 0.5 : 0.25 + 0.5 * Math.max(0, 1 - ahead / 8));
    for (const [i, h] of (run.holes || []).entries()) if (f.d <= h.at && !f.opened.has(i)) { f.opened.add(i); for (const [x, z] of h.cells) { const c = f.live.find((q) => q.x === x && q.z === z); if (c) c.at = T + 0.9 + hash(x, z, 4) * 0.5; } sfx.rumble(); }
    for (const c of f.live.slice()) {
      if (c.at ? T >= c.at : plan.falls(c, f.front)) dropCell(c);
      else if (c.at || plan.shakes(c, f.front)) G.place(c.k, Math.sin(T * 40 + c.x * 3 + c.z) * 0.035 - 0.03, Math.sin(T * 33 + c.z) * 0.05, Math.sin(T * 37 + c.x) * 0.05, 0.3);
    }
    for (const d of f.drops) { d.t += dt; G.place(d.c.k, -5 * d.t * d.t - 0.1, d.rx * d.t * 3, d.rz * d.t * 3, Math.min(0.6, 0.3 + d.t * 0.4)); } f.drops = f.drops.filter((d) => d.t < 0.95);
    // a hole only becomes a wall once you are clear of it; standing on it as it goes takes you along
    for (const c of f.wait.slice()) { const nx = Math.max(c.x, Math.min(me.x, c.x + 1)), nz = Math.max(c.z, Math.min(me.z, c.z + 1)); if (Math.hypot(me.x - nx, me.z - nz) > 0.3) { setCell(f.walk, c.x, c.z, '~'); f.wait.splice(f.wait.indexOf(c), 1); } }
    if (!f.done && f.wait.some((c) => Math.floor(me.x) === c.x && Math.floor(me.z) === c.z)) { fellIn(); return; }
    if (path && path.some((p) => cellAt(grid, p.x, p.z) === '~')) path = findPath(grid, { x: Math.floor(me.x), z: Math.floor(me.z) }, path[path.length - 1]);
    const sh = f.s.shouts[f.said]; if (sh && f.d <= sh[0]) { f.said++; toast('<b>' + (SPEAKERS[sh[1]] || SPEAKERS.hero).name.toUpperCase() + '</b><br>' + sh[2], 1900); }
    // the arrow: look a few steps down the way out
    let cx = Math.floor(me.x), cz = Math.floor(me.z);
    for (let i = 0; i < 4; i++) { let best = null, bd = plan.steps(cx, cz); if (bd === null) bd = 999; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = plan.steps(cx + a, cz + b), c = cellAt(grid, cx + a, cz + b); if (n !== null && n < bd && c !== '~') { bd = n; best = [cx + a, cz + b]; } } if (!best) break; [cx, cz] = best; }
    const want = Math.atan2(cx + 0.5 - me.x, cz + 0.5 - me.z); let da = want - f.face; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2; f.face += da * Math.min(1, dt * 9);
    f.arrow.position.set(X(me.x + Math.sin(f.face) * 1.15), 0.12, Z(me.z + Math.cos(f.face) * 1.15)); f.arrow.rotation.set(Math.PI / 2, 0, -f.face); f.arrow.scale.setScalar(1 + 0.15 * Math.sin(T * 9));
    if (f.done && f.front <= run.keep && !f.drops.length) { const { m, s } = f; endFlee(); busy = false; me.moving = false; missionBeat(() => { m.set('seen:' + s.id); }); }
  }
  /* ---------- Cleo's prologue (v2.146, wagonPlay.js): the wagon behind him, then the run with the carpet on his shoulder ---------- */
  haul = createWagonPlay({
    me, sfx, built: () => built, zone: () => zone, grid: () => grid, mission: () => mission, X, Z, bubble, puff, toast, person, blob, speed: 3.6,
    quake: (n) => { if (!(deps.calm && deps.calm())) quake = Math.max(quake, n); }, face: (v) => { if (art.ink) faceBillboard(v, cam()); },
    arrived: (s) => { const m = mission; me.moving = false; missionBeat(() => { m.set('seen:' + s.id); }); },
    async caught(s) {
      const still = here(); busy = true; path = null; sfx.error(); toast('<b>THEY LOOKED INSIDE</b><br>“Good evening,” says the carpet. Try again.', 2400);
      await fade(true); if (!still()) { fade(false); return; } me.x = s.from[0]; me.z = s.from[1]; me.face = 0; placeCamera(true); await fade(false); if (!still()) return; busy = false; haul.start(s);
    }
  });
  function paintGoal() {
    const el = $('xGoal'), job = !mission && goal, tip = mission && deps.walkTip && deps.walkTip();
    el.classList.toggle('hidden', !goal); if (!goal) return;
    el.innerHTML = '<small>' + (job ? 'JOB · ' + job.name.toUpperCase() : 'OBJECTIVE') + '</small><b></b>' + (flee ? '<p style="color:#ff8a8a;font-weight:900">THE GROUND IS FALLING BEHIND YOU</p>' : chase ? '<p style="color:#ff8a8a;font-weight:900">⏱ ORIN\'S WATCH · 0:' + String(Math.max(0, chase.shown)).padStart(2, '0') + '</p>' : tip ? '<p>' + tip + '</p>' : ''); el.querySelector('b').textContent = goal.text;
  }
  async function playGame(s) {   // v2.179 the shooting gallery in the bar, just for fun
    busy = true; path = null; sfx.select(); paintAct(); const still = here(); await deps.onGallery({}); if (still()) busy = false;
  }
  function useSpot(s) {
    if (!mission && s.game === 'gallery') return playGame(s);
    const job = !mission && errandUse(zone, s.id, save.seen);
    if (job) { job.flags.forEach((f) => save.see(f)); sfx.bright(); toast(job.say, 2200); refreshErrands(); return; }
    const u = mission && (mission.use(s.id) || (s.look && { scene: s.look })); if (!u) { sfx.error(); toast('Not yet.'); return; }
    sfx.select();
    if (u.scene) return missionBeat(() => playScene(u.scene));
    if (u.gallery) return missionBeat(async () => { const m = mission; if (await deps.onGallery({ story: true }) && mission === m) m.set('seen:' + u.gallery); });   // beaten, or you walk away and come back
    if (u.trap) {   // v2.147 lay a trap, or pick it up again
      if (u.left < 0) { sfx.error(); toast('<b>NO TRAPS LEFT</b><br>Pick one up first.', 1800); return; }
      return missionBeat(() => { mission.trap(u.trap, u.lay); toast((u.lay ? '<b>TRAP LAID</b>' : '<b>TRAP PICKED UP</b>') + '<br>' + s.sub + ' · ' + u.left + ' left to lay', 1700); });
    }
    return missionBeat(async () => { if (await deps.onMissionCode(mission, s, u)) { mission.solve(s.id); toast('🗝 <b>A KEY</b><br>It fits the cage.', 2200); } });
  }
  function person(n) {   // an NPC: its own sprite / piece when it has one, else a townsperson
    const cmd = n.art && n.art.startsWith('cmd:') ? n.art.slice(4) : null, art1 = cmd ? 'symbol' : n.art;
    const mon = CONFIG.monsters[art1], late = art.ink && mon && mon.coat && !hasSpriteArt(art1);   // late = its drawing is still loading (dressPeople swaps it in)
    if (!n.art || late || (!cmd && !mon && !(art.ink && hasSpriteArt(art1)))) return townsperson(n.coat || 0x4a4036, n.hat || 0x2a2420);
    return hubModel(art1, 'player', cmd, n.scale || 0.95);
  }
  // A pack on the map: its leader's drawing when the encounter dresses it as a local (`looks`), else the battle piece.
  function wildModel(e, big) {
    const l = e.looks && e.looks[e.type];
    return l && art.ink && hasSpriteArt(l.art) ? hubModel(l.art, 'enemy', null, 0.92) : hubModel(e.type, 'enemy', null, CONFIG.monsters[e.type].tall ? 1.35 : big ? 0.62 : 0.85);
  }
  // From above, the drawn people keep their full colours: the far haze is for the city, not for them.
  // v2.81 they are also drawn after the smoke and lamp glow (still hidden behind walls), so the ink lines stay black.
  function clearSprite(o) {
    const k = o.p.ud && o.p.ud.ink, m = k && k.mat; if (!m || m.fog === pov) return;
    m.fog = pov; m.transparent = !pov; m.needsUpdate = true;
    k.flip.traverse((c) => { if (c.isMesh && c.material === m) c.renderOrder = pov ? 0 : 6; });
  }
  // Drawn people whose art arrives after the place was built: swap the plain townsperson for the drawing.
  // v2.109 a boss with drawn art stands as tall as the people around him; a pixel sprite needs to be bigger to read.
  const drawnBoss = (e) => !!(e.boss && !e.cmd && art.ink && hasSpriteArt(e.rival));
  function bossModel(e) { return hubModel('symbol', 'enemy', e.cmd || 'cleo', e.cmd || drawnBoss(e) ? 0.95 : 1.15, e.rival); }
  function dressPeople() {
    const z = zone, want = z.npcs.filter((n) => n.art && !(CONFIG.monsters[n.art] && hasSpriteArt(n.art)) && !n.art.startsWith('cmd:')).map((n) => n.art);
    if (z.watcher) want.push(z.watcher.art);
    for (const e of z.encounters) if (e.boss && e.rival) want.push(e.rival);   // no effect when he has no drawn art
    for (const e of z.encounters) if (e.looks) want.push(...Object.values(e.looks).map((l) => l.art));   // drawn, or about to be on the battle board
    if (!art.ink || !want.length) return;
    loadLazyArt(want).then(() => {
      const b = builtBy[z.id]; if (!b) return;
      if (zone === z && !b.watcher) b.watcher = makeWatcher(b.scene);
      for (const o of b.encs) {
        const l = o.e.looks && o.e.looks[o.e.type];
        if (o.drawn || !(drawnBoss(o.e) || (l && hasSpriteArt(l.art)))) continue;
        const v = o.e.boss ? bossModel(o.e) : wildModel(o.e), old = o.v.root; o.drawn = true; for (const c of [...old.children]) if (c !== o.v.model) v.root.add(c);
        v.root.position.copy(old.position); v.root.rotation.y = old.rotation.y; v.root.visible = old.visible; b.scene.remove(old); b.scene.add(v.root); o.v = v; clearSprite({ p: v });
      }
      for (const o of b.npcs) {
        if (o.p.ud || !want.includes(o.n.art) || !hasSpriteArt(o.n.art)) continue;
        const p = person(o.n), old = o.p.root; if (!o.n.still) p.root.add(blob(0.26)); p.root.position.copy(old.position); p.root.rotation.y = old.rotation.y;
        b.scene.remove(old); b.scene.add(p.root); o.p = p; clearSprite(o);
      }
    });
  }
  // v2.78 a watcher (zone.watcher): someone who only ever stands at the edge of things and is gone when you come close.
  function makeWatcher(scene) {
    if (!zone.watcher || !art.ink || !hasSpriteArt(zone.watcher.art)) return null;
    const v = hubModel(zone.watcher.art, 'player', null, zone.watcher.scale || 0.95), mats = [];
    if (v.ud.ink) v.ud.ink.flip.traverse((o) => { if (o.isMesh) { o.material.transparent = true; o.material.alphaTest = 0.02; o.material.depthWrite = false; mats.push(o.material); } });
    v.root.visible = false; scene.add(v.root); return { v, mats, i: 0, a: 0, wait: 0 };
  }
  // v2.136 people with a `walk` stroll from cell to cell (squareZone.js) and stop to look at you when you come close.
  function stepWalker(o, dt) {
    const n = o.n, to = n.walk[(n.wi || 0) % n.walk.length], dx = to[0] - n.x, dz = to[1] - n.z, d = Math.hypot(dx, dz);
    o.going = false; if (Math.hypot(me.x - n.x - 0.5, me.z - n.z - 0.5) < 1.7) return;
    if (d < 0.05) { if (!n.rest) n.rest = T + 1 + hash(n.wi || 0, to[0], to[1]) * 3; else if (T > n.rest) { n.rest = 0; n.wi = ((n.wi || 0) + 1) % n.walk.length; } return; }
    const k = Math.min(1, dt * 0.85 * (n.pace || 1) / d); n.x += dx * k; n.z += dz * k; o.going = true;
    o.p.root.position.set(X(n.x + 0.5), 0, Z(n.z + 0.5)); o.p.root.rotation.y = Math.atan2(dx, dz);
  }
  // Opens a mission's place (main.js calls it for a new start, a resume, and the walk back after a fight).
  function enterMission(m) {
    endChase(); endFlee(); haul.end();
    // Gold and caches found on the way belong to the same purse as everywhere else.
    const w = worldSave; mission = m; goal = null; built = null;
    save = Object.defineProperty({ ...m.save, addGold: w.addGold, spend: w.spend, cache: w.cache, openCache: w.openCache, offers: w.offers, buy: w.buy, get where() { return m.save.where; } }, 'gold', { get: () => w.gold });
    useZone(); const st = m.step(); if (st && st.stand) save.setPos(zone.id, ...st.stand);   // v2.251 straight into the middle of the story: the scene starts where it is meant to
    document.body.classList.add('mission');
    enter();
  }
  function endMission() {
    if (!mission) return;
    endChase(); endFlee(); haul.end();
    for (const b of Object.values(builtBy)) if (b.mission) b.sig = null;   // v2.206 its people stand where the story left them: drawn afresh next time
    mission = null; save = worldSave; goal = null; document.body.classList.remove('mission', 'xJob'); $('xGoal').classList.add('hidden'); useZone(worldSave.where); built = null;
  }

  /* ---------- cut scenes (v2.22) ---------- */
  // Letterbox bars + a dialogue box; the camera glides to each shot's focus (always the isometric view).
  const sceneEl = document.createElement('div'); sceneEl.id = 'xScene'; sceneEl.className = 'hidden';
  sceneEl.innerHTML = '<i class="bar t"></i><i class="bar b"></i><div id="xProp" class="hidden"></div><button id="xSkip" class="panel">SKIP ▸▸</button><div id="xLine"><img id="xWho" alt=""><div><b id="xName"></b><p id="xText"></p></div><div id="xPick" class="hidden"></div><span id="xNext">▸</span></div>';
  document.body.appendChild(sceneEl);
  // v2.91 a memory: whoever he looks at flickers into somebody else for a moment (scene line `mem: [picture, picture]`).
  const memEl = document.createElement('div'); memEl.id = 'xMem'; memEl.className = 'hidden'; sceneEl.prepend(memEl);
  // v2.184 a crowd that chants along, press cameras (chant.js). Words and flashes come up over the people in front of the stage.
  const chant = createChant(sceneEl, {
    sfx, calm: () => !!(deps.calm && deps.calm()), beat: (l) => { quake = Math.max(quake, l * 0.45); },
    spots() { const c = zone.crowd && zone.crowd.rally || zone.npcs.map((n) => [n.x, n.z]), out = []; for (const [x, z] of c) { const p = new THREE.Vector3(X(x + 0.5), 1.5, Z(z + 0.5)).project(cam()); if (p.z < 1 && Math.abs(p.x) < 0.98 && p.y > -0.55 && p.y < 0.72) out.push({ x: (p.x + 1) / 2 * innerWidth, y: (1 - p.y) / 2 * innerHeight }); } return out; }
  });
  const npcOf = (id) => built && built.npcs.find((q) => q.n.id === id);
  // Somebody holds a microphone from now on (line field `mic: npc`).
  function holdMic(o) {
    const g = new THREE.Group(), stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.2, 8), new THREE.MeshLambertMaterial({ color: 0x20242c })), head = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshLambertMaterial({ color: 0xc8d0dc, emissive: 0x30343c }));
    head.position.y = 0.12; g.add(stem, head); g.position.set(0.2, 0.98, 0.24); g.rotation.z = 0.5; o.p.root.add(g);
  }
  let scene = null, propUp;   // propUp = the close-up on screen
  const named = (t) => (deps.heroName ? t.replace(/\{name\}/g, deps.heroName()) : t);
  const outfitOf = (who) => { const u = SPEAKERS[who] && SPEAKERS[who].unit, sk = u && wornSkin(u, 'player'); return sk && sk.art; };
  const speakerImg = (who) => who === 'you' ? deps.thumb('symbol', 'player', 96, roamer()) : outfitOf(who) ? 'assets/sprites/' + outfitOf(who) + '.png' : SPEAKERS[who] && SPEAKERS[who].img ? SPEAKERS[who].img : who === 'orphan' ? deps.thumb('symbol', 'player', 96, 'orphan') : who === 'enforcer' ? deps.thumb('enforcer', 'enemy', 96) : who === 'narrator' ? '' : portraitURL(who);
  /* v2.251 who stands where in a talk (staging.js): nobody covers anybody. The player takes a step aside if they have to, the
     companions walk to a spot of their own and stay there until the talk is over. `snap` = they already stand there. */
  function figures() {
    const at = (p) => ({ x: p.x + W / 2, z: p.z + H / 2 }), out = [];
    for (const o of built.npcs) if (o.p.root.visible && !o.run && !o.n.pose && !o.n.far) out.push({ id: o.n.id, ...(o.go ? { x: o.go.tx + W / 2, z: o.go.tz + H / 2 } : at(o.p.root.position)) });
    for (const o of built.encs) if (o.v.root.visible) out.push({ id: o.e.id, ...at(o.v.root.position) });
    if (built.trader) out.push({ id: 'trader', ...at(built.trader.root.position) });
    return out;
  }
  function strollTo(o, to, face) {
    const pts = wayTo(grid, o, to); if (!pts || pts.length > 9) return false;
    o.trip = { pts, to, face }; return true;
  }
  function stroll(o, dt) {   // one step on the way; true while walking
    const t = o.trip; if (!t) return false;
    const p = t.pts[0], dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), st = SPEED * 0.8 * dt;
    if (d > st) { o.x += dx / d * st; o.z += dz / d * st; o.face = Math.atan2(dx, dz); return true; }
    o.x = p.x; o.z = p.z; t.pts.shift(); if (t.pts.length) return true;
    if (t.face !== undefined) o.face = t.face; o.trip = null; return false;
  }
  function seat(o, spot, snap) {
    if (o.spot && Math.hypot(o.spot.x - spot.x, o.spot.z - spot.z) < 0.05) { o.spot = { ...o.spot, ...spot }; return; }
    o.spot = spot; if (snap || !strollTo(o, spot, spot.face)) { o.trip = null; o.x = spot.x; o.z = spot.z; if (spot.face !== undefined) o.face = spot.face; }
  }
  function offChair(o) { if (!gridSolidAt(o.x, o.z)) return; const c = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1]].find(([x, z]) => !gridSolidAt(o.x + x, o.z + z)); if (c) { o.x += c[0]; o.z += c[1]; } }
  function blockScene(snap, placed = false) {
    if (!built) return;
    const ppl = figures(), look = (p) => { const f = scene && scene.focus || ppl.reduce((a, q) => (!a || Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? q : a), null), t = f && Math.hypot(f.x - p.x, f.z - p.z) < 9 ? f : me; return Math.atan2(t.x - p.x, t.z - p.z); };
    if (!placed && !me.trip && !me.pose) { const p = stagePlayer(grid, me, ppl); if (p) { if (snap || !strollTo(me, p, look(p))) { me.x = p.x; me.z = p.z; } } }
    const free = built.mates.filter((o) => !o.spot || !o.spot.pose), sat = built.mates.filter((o) => o.spot && o.spot.pose).map((o) => o.spot);
    stageMates(grid, me.trip ? me.trip.to : me, free.map((o) => ({ x: o.x, z: o.z, keep: o.spot })), [...ppl, ...sat]).forEach((p, i) => { if (p !== free[i].spot) seat(free[i], { x: p.x, z: p.z, face: look(p) }, snap); });
  }
  function stageOf(l, quick = false) {
    if (l.focus !== undefined) scene.focus = l.focus;
    if (l.zoom) scene.zoom = l.zoom;   // v2.168 closer, for the rest of the talk
    if (l.at) { if (quick || !strollTo(me, { x: l.at[0], z: l.at[1] }, l.at[2])) { me.trip = null; me.x = l.at[0]; me.z = l.at[1]; me.face = l.at[2]; } me.up = l.up || 0; }   // [x, z, turn] = the player walks over there; `up` = height of the chair they sit on
    if (l.mates && built) for (const [type, m] of Object.entries(l.mates)) { const o = built.mates.find((q) => q.type === type); if (o) seat(o, { x: m[0], z: m[1], face: m[2], pose: m[3], up: m[4] || 0 }, quick); }   // v2.251 { type: [x, z, turn, drawing, height] } = a companion takes that place, a chair for example
    if (l.at && !quick) blockScene(false, true);
    if (l.pose) me.pose = l.pose;   // v2.177 the player stays in this drawing until the scene ends (sits by the fire)
  }
  // v2.177 `choice` on a line: [{label, sub, set: mission flag, cost: gold, charm: painting}]. A choice already made (a reload in
  // the middle of the scene) is skipped, so nobody pays twice. `when` / `until` are asked as the scene goes on, so lines can answer it.
  const told = (l) => !mission || (!(l.when && !mission.has(l.when)) && !(l.until && mission.has(l.until)) && !(l.choice && l.choice.some((o) => mission.has(o.set))));
  const nextLine = (from) => { let i = from; while (i < scene.lines.length && !told(scene.lines[i])) i++; return i; };
  function showPick() {
    const l = scene.lines[scene.i]; scene.pick = 0; $('xLine').classList.add('pick'); $('xPick').classList.remove('hidden'); $('xPick').innerHTML = '';
    l.choice.forEach((o, i) => {
      const poor = o.cost > save.gold, b = document.createElement('button'); b.disabled = poor; b.innerHTML = o.label + '<small>' + (o.cost ? o.cost + ' gold' + (poor ? ' · you have ' + save.gold : ' · ' + o.sub) : o.sub) + '</small>';
      b.addEventListener('click', (e) => { e.stopPropagation(); choose(i); }); $('xPick').appendChild(b);
    });
  }
  function choose(i) {
    const l = scene && scene.lines[scene.i], o = l && l.choice && l.choice[i]; if (!o || $('xPick').classList.contains('hidden')) return;
    if (o.cost && !save.spend(o.cost)) { sfx.error(); return; }
    if (o.cost) paintCounts(); if (o.charm) worldSave.setCharm(o.charm); mission.set(o.set); sfx.select(); goOn();
  }
  function movePick(d) { const b = [...$('xPick').children]; if (!scene || !b.length) return; for (let n = 0; n < b.length; n++) { scene.pick = (scene.pick + d + b.length) % b.length; if (!b[scene.pick].disabled) break; } b.forEach((q, i) => q.classList.toggle('on', i === scene.pick)); sfx.select(); }
  function showLine() {
    const l = scene.lines[scene.i], sp = l.who === 'you' ? { ...SPEAKERS.you, name: COMMANDERS[roamer()].name } : SPEAKERS[l.who] || SPEAKERS.narrator;
    stageOf(l); $('xPick').classList.add('hidden'); $('xLine').classList.remove('pick');
    const img = $('xWho'), src = speakerImg(l.who);
    img.style.display = src ? '' : 'none'; if (src) img.src = src;
    img.className = src.startsWith('assets/sprites/') ? 'full' : src.startsWith('assets/') ? 'photo' : '';
    $('xName').textContent = named(sp.name).toUpperCase(); $('xName').style.color = sp.color;
    $('xLine').classList.toggle('narr', l.who === 'narrator');
    if (l.play) { const o = built && built.npcs.find((q) => q.n.id === l.play[0]), bb = o && o.p.ud && o.p.ud.ink, ms = bb ? bb.play(l.play[1]) : 0; if (ms) { o.act = T + ms / 1000 + 0.35; sfx.windup(); } }   // then back to standing
    if (built) for (const o of built.npcs) { const p = l.point && l.point[0] === o.n.id ? { x: l.point[1], z: l.point[2] } : null, bb = o.p.ud && o.p.ud.ink; if (o.aim && !p && bb) bb.setFrame('idle'); o.aim = p; }   // v2.168 [who, x, z] = points that way while this line is up (drawing 'point')
    if (l.show !== propUp) { propUp = l.show; $('xProp').innerHTML = PROPS[l.show] || ''; $('xProp').classList.toggle('hidden', !PROPS[l.show]); if (PROPS[l.show]) sfx.select(); }   // a close-up (storyProps.js)
    memEl.classList.toggle('hidden', !l.mem); memEl.innerHTML = l.mem ? l.mem.map((s) => '<i style="background-image:url(' + s + ')"></i>').join('') : ''; if (l.mem) sfx.ultDrop();
    if (l.run) { const o = built && built.npcs.find((q) => q.n.id === l.run[0]); if (o) { o.run = { t: T, x: o.p.root.position.x, z: o.p.root.position.z, tx: X(l.run[1]), tz: Z(l.run[2]) }; for (let i = 0; i < 6; i++) setTimeout(() => sfx.boot(0.5 - i * 0.07), i * 190); } }   // [who, x, z] = they run there
    if (l.go) { const o = npcOf(l.go[0]); if (o) { o.go = { t: T, x: o.p.root.position.x, z: o.p.root.position.z, tx: X(l.go[1] + 0.5), tz: Z(l.go[2] + 0.5) }; sfx.swoosh(); } }   // [who, x, z] = a quick dash, and they stay there
    if (l.mic) { const o = npcOf(l.mic); if (o) { holdMic(o); sfx.feedback(); } }
    if (l.flash) chant.flash(l.flash);
    if (l.shout) sfx.shout();
    if (l.chant) chant.start(l.chant, goOn);
    if (l.act === 'unroll') haul.unroll();   // v2.146 Cleo's entrance (wagonPlay.js)
    if (l.quake) { quake = l.quake; sfx.rumble(); }
    if (l.rise) { const o = built && built.encs.find((q) => q.e.id === l.rise); if (o) { o.rise = T; splash(o.e.x, o.e.z); } }
    scene.t = 0; scene.shown = 0; $('xText').textContent = '';
  }
  function playScene(id) {
    const hits = haul.bumps(), lines = SCENES[id] && SCENES[id].map((l) => ({ ...l, text: named(l.bumps ? l.bumps[Math.min(2, hits)].replaceAll('{n}', hits) : l.text) }));
    if (!active || !lines || !lines.some(told) || save.seen(id) || scene) return Promise.resolve(false);
    return new Promise((resolve) => {
      scene = { id, lines, i: 0, focus: null, t: 0, shown: 0, resolve, pov };
      path = null; pending = null; if (built) built.marker.visible = false;
      if (pov) { pov = false; applyView(); }
      document.body.classList.add('xScene'); sceneEl.classList.remove('hidden');
      scene.i = nextLine(0); showLine(); blockScene(false); if (deps.onScene) deps.onScene(id);
    });
  }
  function endScene() {
    const s = scene; if (!s) return; chant.stop();
    save.see(s.id); scene = null; me.pose = null; me.up = 0;
    if (me.trip) { me.x = me.trip.to.x; me.z = me.trip.to.z; me.trip = null; }
    offChair(me);
    document.body.classList.remove('xScene'); sceneEl.classList.add('hidden');
    if (s.pov) { pov = true; camYaw = me.face; applyView(); }
    paintCounts(); paintRadar(); if (deps.onScene) deps.onScene(null);
    s.resolve(true);
  }
  function advance() {
    if (!scene) return; if (chant.on) { chant.tap(); return; }
    const text = scene.lines[scene.i].text;
    if (scene.shown < text.length) { scene.t = 99; return; }
    if (scene.lines[scene.i].choice) { if (scene.pick !== undefined && $('xPick').querySelector('.on')) choose(scene.pick); return; }   // tapping past a choice does nothing; keys and pads confirm the marked one
    sfx.select(); goOn();
  }
  function goOn() { scene.i = nextLine(scene.i + 1); if (scene.i >= scene.lines.length) endScene(); else showLine(); }
  // SKIP goes to the end, or to the next thing you have to decide.
  function skipScene() {
    if (!scene) return; const cur = scene.lines[scene.i]; if (cur.choice) { scene.t = 99; return; }
    let i = scene.i; while ((i = nextLine(i + 1)) < scene.lines.length) { stageOf(scene.lines[i], true); if (scene.lines[i].choice) { scene.i = i; showLine(); scene.t = 99; return; } }
    endScene();
  }
  sceneEl.addEventListener('click', (e) => { if (e.target.id === 'xSkip') return; advance(); });
  $('xSkip').addEventListener('click', () => { sfx.deselect(); skipScene(); });
  // Story beats for the current zone, in order (each plays once).
  async function storyBeats() {
    const still = here(), sc = zone.scenes || {};
    if (sc.enter) await playScene(sc.enter);
    if (!still()) return;
    const packs = sc.clearedBy || zone.encounters.filter((e) => !e.boss).map((e) => e.id);
    if (sc.cleared && packs.length && packs.every((id) => save.cleared(id))) await playScene(sc.cleared);
    if (!still()) return;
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
    for (const e of zone.encounters) if (stillThere(e, done)) cands.push({ kind: 'encounter', e, c: entityCentre(e), y: e.boss ? 1.1 : 0.6 });
    for (const c of zone.caches) if (!save.cache(c.id)) cands.push({ kind: 'cache', e: c, c: entityCentre(c, true), y: 0.3 });
    for (const n of zone.npcs) if (!n.still && !n.far && !n.away) cands.push({ kind: 'npc', e: n, c: entityCentre(n, true), y: 0.7 });
    for (const s of zone.spots || []) cands.push({ kind: 'spot', e: s, c: entityCentre(s), y: 0.7 });
    if (zone.travel) cands.push({ kind: 'travel', e: zone.travel, c: entityCentre(zone.travel), y: 1.1 });
    if (zone.trader) cands.push({ kind: 'trader', e: zone.trader, c: entityCentre(zone.trader), y: 1.0 });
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
      if (near && near.e === best.e) { if (best.kind !== 'encounter' || mission) interact(near); else sfx.select(); return; }   // v2.206 a fight only ever starts with its button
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
    if (best && best.kind === 'encounter') while (path.length > 1 && Math.hypot(path[path.length - 2].x + 0.5 - best.c.x, path[path.length - 2].z + 0.5 - best.c.z) < RANGE.encounter - 0.5) path.pop();   // stop in front of them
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
  // v2.50: tap the squad portraits (✎ TEAM) to open Edit Team over the hub; wild fights use this 5-slot team.
  $('xSquad').addEventListener('click', () => { if (!active || scene || busy || !deps.onTeam) return; sfx.select(); keys.clear(); stick = { x: 0, y: 0, id: null }; deps.onTeam(); });
  $('xCam').addEventListener('click', () => { sfx.select(); setPov(!pov); });
  // v2.83 dev: the travel map from anywhere in the story (main.js openTravel); standing still while it is open
  $('xTravel').classList.toggle('hidden', !deps.dev);
  function openTravel() { if (!active || scene || busy || !deps.onTravel) return; keys.clear(); stick = { x: 0, y: 0, id: null }; path = null; pending = null; built.marker.visible = false; deps.onTravel(); }
  $('xTravel').addEventListener('click', openTravel);
  addEventListener('keydown', (e) => {
    if (!active || e.defaultPrevented || (deps.blocked && deps.blocked())) return;
    const k = e.key.toLowerCase();
    if (!shop.classList.contains('hidden')) { if (k === 'escape') shop.classList.add('hidden'); return; }
    if (scene) { if (k === 'escape') skipScene(); else if (k.startsWith('arrow') || k === 'a' || k === 'd') movePick(k === 'arrowleft' || k === 'arrowup' || k === 'a' ? -1 : 1); else if (k === 'e' || k === 'enter' || k === ' ') { e.preventDefault(); advance(); } return; }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); e.preventDefault(); }
    else if (k === 'e' || k === 'enter' || k === ' ') { e.preventDefault(); interact(); }
    else if (k === 'escape') exitHub();
    else if (k === 'c') setPov(!pov);
    else if (k === 'm' && deps.dev) openTravel();
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  // Gamepad (v2.35, main.js calls this each frame while a pad is in use): left stick / d-pad walk, right stick
  // looks around in the shoulder view, A interact, RT camera, ☰ menu; in a cut scene A = next line, B = skip.
  let padMove = { x: 0, y: 0 }, padLook = false;
  function pad(f, dt) {
    padMove = { x: 0, y: 0 }; padLook = false;
    if (!active) return;
    if (arrival.on) { if (f.pressed.size) arrival.skip(); return; }
    if (scene) { if (f.pressed.has('A')) advance(); else if (f.pressed.has('B') || f.pressed.has('MENU')) { sfx.deselect(); skipScene(); } else if (f.pressed.has('LEFT') || f.pressed.has('UP')) movePick(-1); else if (f.pressed.has('RIGHT') || f.pressed.has('DOWN')) movePick(1); return; }
    const P = f.pressed, h = f.held;
    padMove.x = Math.max(-1, Math.min(1, f.ls.x + (h.has('LEFT') ? -1 : h.has('RIGHT') ? 1 : 0)));
    padMove.y = Math.max(-1, Math.min(1, f.ls.y + (h.has('UP') ? -1 : h.has('DOWN') ? 1 : 0)));
    if (pov && (f.rs.x || f.rs.y)) { camYaw -= f.rs.x * dt * 2.4; lookPitch = Math.max(-0.8, Math.min(0.55, lookPitch - f.rs.y * dt * 1.4)); padLook = true; }
    if (busy) return;
    if (P.has('A')) interact();
    else if (P.has('RT')) { sfx.select(); setPov(!pov); }
    else if (P.has('LT') && deps.dev) openTravel();
    else if (P.has('MENU') || P.has('VIEW')) { sfx.select(); exitHub(); }
  }
  addEventListener('blur', () => keys.clear());

  /* ---------- per-frame ---------- */
  const SPEED = 3.6, right = new THREE.Vector3(), fwd = new THREE.Vector3();
  let T = 0, radarT = 0, stride = 0, thump = 0;
  // A walk you do at your own pace: the party gets louder, words come up as you pass them, and at the line the story goes on.
  const trailEl = document.createElement('div'); trailEl.id = 'xTrail'; trailEl.className = 'hidden'; hud.appendChild(trailEl);
  let trailAt = -1, trailT = 0;
  // Kael walks (Justin): every step lands loud and shakes the picture, the edges are black and close in as he gets nearer.
  // Real vibration only where the browser has it (Android, most pads); an iPhone gets the shake and the sound.
  const darkEl = document.createElement('div'); darkEl.id = 'xDark'; darkEl.className = 'hidden'; document.body.appendChild(darkEl);
  function stomp(dt) {
    const was = Math.floor(stride), k = nearing();
    if (me.moving) stride += dt / zone.stomp; else stride = Math.ceil(stride - 0.02);
    built.pl.body.position.y = me.moving ? Math.abs(Math.sin(stride * Math.PI)) * 0.1 : 0; built.pl.body.rotation.x = 0;
    if (Math.floor(stride) > was && me.moving) {
      sfx.stomp(0.75 + 0.45 * k); thump = 0.65 + 0.5 * k;
      try { if (navigator.vibrate) navigator.vibrate(35 + 30 * k); for (const g of navigator.getGamepads ? navigator.getGamepads() : []) if (g && g.vibrationActuator && document.body.classList.contains('gp')) g.vibrationActuator.playEffect('dual-rumble', { duration: 130, strongMagnitude: 0.5 + 0.4 * k, weakMagnitude: 0.2 }).catch(() => {}); } catch { /* no motor */ }
    }
    darkEl.style.opacity = (0.86 + 0.14 * k).toFixed(3); darkEl.style.transform = 'scale(' + (1.16 - 0.16 * k - (deps.calm && deps.calm() ? 0 : 0.07 * thump)).toFixed(3) + ')';
  }
  function stepTrail() {
    if (deps.onHear) deps.onHear(zone.hear ? 0.12 + 0.88 * nearing() ** 1.6 : 1);
    walkStep();
    if (!zone.trail) { if (trailAt >= 0) { trailAt = -1; trailEl.classList.add('hidden'); } return; }
    if (scene || busy) { trailEl.classList.add('hidden'); return; }
    let i = -1; zone.trail.forEach((l, k) => { if (me.z >= l.z) i = k; });
    if (i > trailAt) { trailAt = i; trailT = T; const l = zone.trail[i]; trailEl.innerHTML = '<b></b><span></span>'; trailEl.firstChild.textContent = l.who; trailEl.lastChild.textContent = l.text; }
    trailEl.classList.toggle('hidden', trailAt < 0 || T - trailT > 3.6);
  }
  function walkStep() {
    if (scene || busy) return;
    const s = mission && mission.step(); if (s && s.k === 'walk' && (s.r ? Math.hypot(me.x - s.to[0], me.z - s.to[1]) < s.r : me.z >= s.to[1])) { const m = mission; me.moving = false; missionBeat(() => { m.set('seen:' + s.id); }); }
  }
  function frame(dt) {
    if (!built) return;
    T += dt;
    tickClock(T);   // Khemet's holographic Quota clocks (no-op until a clock exists; redraws once a second)
    let ix = stick.x + padMove.x, iy = stick.y + padMove.y;
    const padL = padLook; padLook = false; padMove = { x: 0, y: 0 };   // the pad sets it again next frame (a tap switches the pad off mid-walk)
    if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
    if (keys.has('d') || keys.has('arrowright')) ix += 1;
    if (keys.has('w') || keys.has('arrowup')) iy -= 1;
    if (keys.has('s') || keys.has('arrowdown')) iy += 1;
    let thunk = false, mx = 0, mz = 0, mag = Math.min(1, Math.hypot(ix, iy));
    const canMove = !busy && !scene && shop.classList.contains('hidden');
    if (scene) { scene.t += dt; const text = scene.lines[scene.i].text, n = Math.min(text.length, Math.floor(scene.t * 45)); if (n !== scene.shown) { scene.shown = n; $('xText').textContent = text.slice(0, n); } if (scene.shown >= text.length && scene.lines[scene.i].choice && $('xPick').classList.contains('hidden')) showPick(); }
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
    me.moving = mag > 0.15 && (mx || mz); const strolling = !!scene && stroll(me, dt);
    if (me.moving) {
      const step = SPEED * (zone.pace || 1) * (chase ? RUN : flee ? FLEE_RUN : haul.speed) * mag * dt, before = { x: me.x, z: me.z };
      const p = moveCircle(flee ? flee.walk : grid, me, mx * step, mz * step, 0.28); me.x = p.x; me.z = p.z;
      thunk = !path && Math.hypot(me.x - before.x, me.z - before.z) < step * 0.25;   // walked straight into something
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
    pl.body.position.y = strolling ? 0 : me.up ? me.up : me.moving ? Math.abs(Math.sin(T * 11 * (zone.pace || 1))) * 0.06 : Math.sin(T * 2) * 0.015;
    pl.body.rotation.x = me.moving && !zone.pace ? 0.1 : 0;
    if (zone.stomp) stomp(dt);
    if (built.wagon || built.roll || zone.whispers || haul.busy) haul.step(dt, thunk, busy || !!scene);
    if (pl.ud.ink && pl.ud.ink.has && pl.ud.ink.has('walk')) { pl.ud.ink.setFrame(me.pose && !strolling && pl.ud.ink.has(me.pose) ? me.pose : me.moving || strolling ? 'walk' : 'idle'); pl.ud.ink.tick(T); }
    // Story companions keep a step behind you.
    for (const o of built.mates) {
      if (o.spot && !scene && !busy) { o.spot = null; o.trip = null; offChair(o); }   // the talk is over: they come along again
      const dx = me.x - o.x, dz = me.z - o.z, d = Math.hypot(dx, dz), held = !!o.spot;
      if (held) o.moving = stroll(o, dt);
      else {
      o.moving = d > (o.moving ? 1.0 : 1.35);
      if (d > 6 || isSolid(grid, Math.floor(o.x), Math.floor(o.z))) { o.x = me.x; o.z = me.z; }
      else if (o.moving) { const st = Math.min(d - 0.9, SPEED * (chase ? RUN : flee ? FLEE_RUN : 1) * 1.08 * dt), p = moveCircle(flee ? flee.walk : grid, o, dx / d * st, dz / d * st, 0.2); o.x = p.x; o.z = p.z; o.face = Math.atan2(dx, dz); }
      if (built.mates.length > 1) for (const q of [me, ...built.mates]) {   // a group spreads out instead of standing in one spot
        if (q === o) continue; const i = built.mates.indexOf(o), ax = o.x - q.x, az = o.z - q.z, a = Math.hypot(ax, az), gap = 0.95; if (a >= gap) continue;
        const an = a > 0.05 ? Math.atan2(ax, az) : i * 2.1 + 0.6, st = Math.min(gap - a, 2.2 * dt), p = moveCircle(flee ? flee.walk : grid, o, Math.sin(an) * st, Math.cos(an) * st, 0.2); o.x = p.x; o.z = p.z;
      }
      if (!o.moving && !pov && !chase && !flee) {   // v2.148 once you stop they stand beside you on the screen, never in front of you (v2.251 everywhere, two of them left and right)
        const i = built.mates.indexOf(o), side = (o.x - me.x) - (o.z - me.z), to = built.mates.length > 1 ? (i % 2 ? 1 : -1) : side > 0.15 ? 1 : -1;
        if (side * to < 1.3 && i < 2) { const k = to * 1.4 * dt, p = moveCircle(grid, o, k, -k, 0.2); o.x = p.x; o.z = p.z; }
      }
      }
      o.v.root.position.set(X(o.x), 0, Z(o.z)); o.v.root.rotation.y = o.face; if (zone.whispers) o.v.root.visible = !pov || Math.hypot(X(o.x) - povPos.x, Z(o.z) - povPos.z) > 3.4; if (zone.party) o.v.root.visible = !pov;   // his men would fill the view from behind him
      const rest = held && !o.moving && o.spot.pose; o.v.body.position.y = rest ? o.spot.up : o.moving ? Math.abs(Math.sin(T * 11 + 1)) * 0.06 : Math.sin(T * 2 + 1) * 0.015;
      if (o.v.ud.ink && o.v.ud.ink.has && o.v.ud.ink.has('walk')) { o.v.ud.ink.setFrame(rest && o.v.ud.ink.has(rest) ? rest : o.moving ? 'walk' : 'idle'); o.v.ud.ink.tick(T); }
    }
    if (chase && !busy && !scene) runChase(dt);
    if (flee && !scene && (!busy || flee.done)) runFlee(dt);
    stepTrail();
    stepPuffs(dt);
    for (const b of built.beacons) if (b.visible) { b.scale.setScalar(scene ? 0.001 : 1); b.userData.pin.position.y = 2.45 + 0.14 * Math.sin(T * 4); b.userData.pin.rotation.y = T * 2; b.userData.pin.visible = !pov || Math.hypot(b.position.x - povPos.x, b.position.z - povPos.z) > (built.wagon ? 6.5 : 3); b.userData.ring.scale.setScalar(1 + 0.12 * Math.sin(T * 4)); }
    if (built.city.anim) built.city.anim(T, dt);
    // Wild monsters idle and watch you; NPCs bob and turn to you when close.
    for (const o of built.encs) {
      if (o.e.riseIn) {   // it stays under until its scene, then comes up out of the water
        const k = save.seen(o.e.riseIn) ? 1 : o.rise ? Math.min(1, (T - o.rise) / 1.1) : 0; o.v.root.visible = k > 0 && stillThere(o.e, done);
        o.v.root.position.y = -0.7 - 6 * (1 - (1 - (1 - k) ** 3)); 
      }
      if (!o.v.root.visible) continue;
      o.v.body.position.y = Math.sin(T * 2.2 + o.phase) * 0.04;
      for (const s of o.v.ud.spin || []) { if (s.kind === 'sway') s.o.userData.sway(T); else if (s.kind === 'spin') s.o.rotation.y += dt * s.speed; else s.o.rotation.x = -0.3 + Math.sin(T * 5 + o.phase) * 0.12 * s.s; }
      if (!CONFIG.monsters[o.e.type].footprint || o.e.riseIn) o.v.root.rotation.y = Math.atan2(me.x - o.e.x, me.z - o.e.z);
      if (o.v.ud.cmdAnim) o.v.ud.cmdAnim(T, dt);
      if (o.ward && o.ward.visible) { o.ward.material.opacity = 0.16 + 0.08 * Math.sin(T * 2.4); o.ward.rotation.y += dt * 0.6; }
    }
    stepSky(dt);
    if (built.watcher) stepWatcher(dt);
    for (const o of built.npcs) {
      if (o.n.walk && !scene) stepWalker(o, dt);
      if (o.run) { const k = Math.min(1, (T - o.run.t) / 1.5), r = o.p.root; r.position.set(o.run.x + (o.run.tx - o.run.x) * k, 0, o.run.z + (o.run.tz - o.run.z) * k); r.rotation.y = Math.atan2(o.run.tx - o.run.x, o.run.tz - o.run.z); o.p.body.position.y = Math.abs(Math.sin(k * 22)) * 0.1; r.visible = k < 1; continue; }
      const bb = o.p.ud && o.p.ud.ink, drawn = bb && bb.entry.loops && bb.entry.loops.idle;   // a drawn idle replaces the bob
      if (o.go) { const k = Math.min(1, (T - o.go.t) / 0.32), r = o.p.root; r.position.x = o.go.x + (o.go.tx - o.go.x) * k; r.position.z = o.go.z + (o.go.tz - o.go.z) * k; if (k >= 1) o.go = null; }
      if (o.n.pose) {   // lying where they fell: the last drawing of that pose, no turning, no bob
        if (bb && bb.seq && bb.seq(o.n.pose)) { if (bb.state !== o.n.pose) { bb.play(o.n.pose); bb.t0 = -99; } bb.tick(T); } else if (!bb) o.p.body.rotation.x = -1.45;
        continue;
      }
      if (o.n.still) continue;   // a sink, someone who doesn't notice you
      o.p.body.position.y = zone.cheer && !zone.hushed ? Math.max(0, Math.sin(T * 5.2 + o.phase * 2)) * 0.13 : drawn ? 0 : Math.abs(Math.sin(T * (o.going ? 7 : 1.6) + o.phase)) * (o.going ? 0.07 : 0.02);
      if (o.jolt) { const d = T - o.jolt; o.p.body.rotation.z = d < 0.8 ? Math.sin(d * 26) * 0.16 * (1 - d / 0.8) : 0; if (d < 0.35) o.p.body.position.y = Math.sin(d / 0.35 * Math.PI) * 0.25; if (d >= 0.8) o.jolt = 0; }   // something fell over next to them
      if (o.n.frame && bb && bb.has && bb.has(o.n.frame) && bb.state !== o.n.frame) bb.setFrame(o.n.frame);   // he stands there in this drawing
      if (o.aim && scene) { if (bb && bb.has && bb.has('point') && bb.state !== 'point') bb.setFrame('point'); o.p.root.rotation.y = Math.atan2(o.aim.x - o.n.x, o.aim.z - o.n.z); continue; }
      if (o.aim) { o.aim = null; if (bb) bb.setFrame('idle'); }   // the talk was skipped
      if (o.act && T > o.act) { o.act = 0; bb.setFrame('idle'); }
      if (o.n.walk && bb && bb.has && bb.has('walk') && !o.act && !o.n.frame) { const w = o.going && !scene ? 'walk' : 'idle'; if (bb.state !== w) bb.setFrame(w); if (o.going) { bb.tick(T); o.p.body.position.y = 0; } }   // v2.178 a drawn walk
      if (drawn) bb.tick(T);
      const c = entityCentre(o.n, true);
      if (Math.hypot(me.x - c.x, me.z - c.z) < RANGE.notice && o.n.face === undefined) o.p.root.rotation.y = Math.atan2(me.x - c.x, me.z - c.z) + (o.n.shy ? Math.PI : 0);   // shy = turns away (v2.148)
    }
    if (built.post) built.post.userData.gem.rotation.y = T * 1.2;
    if (built.trader) built.trader.body.rotation.y = Math.sin(T * 0.8) * 0.4;
    for (const { k } of built.caches) if (k.glow.visible) k.glow.material.opacity = 0.45 + 0.3 * Math.sin(T * 3);
    if (built.marker.visible) built.marker.scale.setScalar(1 + 0.15 * Math.sin(T * 8));
    // Snow follows the camera.
    const sp = built.snow.geometry.attributes.position, ca = sp.array;
    const fall = look.particles.fall;
    for (let i = 0; i < ca.length; i += 3) { ca[i + 1] -= dt * fall * (1 + (i % 7) * 0.09); ca[i] += Math.sin(T + i) * dt * (fall < 0 ? 0.5 : 0.15); if (ca[i + 1] < 0) ca[i + 1] += 9; else if (ca[i + 1] > 9) ca[i + 1] -= 9; }
    sp.needsUpdate = true; built.snow.position.set(camTarget.x, 0, camTarget.z);
    // Interactions.
    if (!busy && !scene) {
      near = nearestInteractable(zone, me, done, goal ? goal.at : []);
    }
    if (scene) near = null;
    paintAct();
    placeCamera(false, dt);
    darkEl.classList.toggle('hidden', !zone.stomp);
    if (thump > 0.01) { if (!(deps.calm && deps.calm())) { const c = cam(), a = thump * (pov ? 0.07 : 0.16); c.position.y -= a * Math.cos(T * 38); c.position.x += Math.sin(T * 53) * a * 0.4; c.position.z -= Math.sin(T * 53) * a * 0.4; } thump *= Math.exp(-dt * 7); }
    if (quake > 0.01) { const c = cam(), a = quake * (pov ? 0.05 : 0.11); c.position.x += Math.sin(T * 61) * a; c.position.y += Math.sin(T * 47 + 1) * a; c.position.z -= Math.sin(T * 61) * a; quake *= Math.exp(-dt * 1.6); }
    updateBubbles(T);
    if ((radarT += dt) > 0.15) { radarT = 0; paintRadar(); }
    if (art.ink) { const c = cam(); if (chase) faceBillboard(chase.v, c); faceBillboard(built.pl, c); if (built.watcher) faceBillboard(built.watcher.v, c); for (const o of built.encs) faceBillboard(o.v, c); for (const o of built.mates) faceBillboard(o.v, c); for (const o of built.npcs) if (o.p.ud) faceBillboard(o.p, c); }
    renderer.render(built.scene, cam());
  }
  // He fades in only while you are far away, and fades out as you come near or after a while; then the next spot.
  function stepWatcher(dt) {
    const w = built.watcher, s = zone.watcher.spots[w.i], d = Math.hypot(me.x - s[0], me.z - s[1]);
    const stay = mission || isOut(zone.watcher, dark());   // the man in the top hat only comes out after dark
    if (w.wait > 0) { w.wait -= dt; return; }
    if (!stay) { w.on = false; if (w.a === 0) return; }
    if (w.a === 0 && !w.on) { if (d < 5.5 || d > 13) { w.i = (w.i + 1) % zone.watcher.spots.length; w.wait = 0.4; return; } w.on = true; w.t = 0; w.v.root.position.set(X(s[0]), 0, Z(s[1])); w.v.root.visible = true; }
    w.t += dt; if (d < 4.6 || w.t > 26) w.on = false;
    w.a = Math.max(0, Math.min(1, w.a + (w.on ? dt * 0.5 : -dt * 1.1))); for (const m of w.mats) m.opacity = w.a * 0.92;
    if (!w.on && w.a === 0) { w.v.root.visible = false; w.i = (w.i + 1) % zone.watcher.spots.length; w.wait = 7; }
  }
  function arrive() {
    if (!pending) return;
    const p = pending; pending = null;
    const n = nearestInteractable(zone, me, done, goal ? goal.at : []);
    if (n && n.e === p.e && p.kind !== 'encounter') interact(n);
  }

  /* ---------- enter / leave ---------- */
  let prevClear = 0;
  // Sets up the current zone: scene, your spot, HUD.
  function prepare() {
    ensureBuilt(); dressPeople();
    // v2.33: encounters that gained a recruit later (Cleo's devotees in Khemet) pay it out if already beaten.
    const late = [];
    for (const z of Object.values(ZONES)) for (const e of z.encounters) if (e.recruit && worldSave.cleared(e.id) && profile.recruit(e.recruit)) late.push(CONFIG.monsters[e.recruit].name);
    if (late.length) setTimeout(() => toast('⚙ <b>' + late.join(', ') + '</b> joined your roster for battles you already won · add them in Edit Team', 3200), 400);
    const p = save.pos(zone.id);
    if (p && !gridSolidAt(p.x, p.z)) { me.x = p.x; me.z = p.z; me.face = p.face; } else { me.x = zone.spawn.x; me.z = zone.spawn.z; me.face = zone.spawn.face; }
    path = null; pending = null; built.marker.visible = false; near = null; me.trip = null;
    for (const o of built.mates) { o.x = me.x; o.z = me.z; o.spot = null; o.trip = null; }   // they came along: not where you stood in the last place
    document.body.classList.toggle('xRoom', !!zone.room);
    $('xZoneName').textContent = zone.name.toUpperCase(); if (zone.trader) $('xShopName').textContent = zone.trader.name.toUpperCase();
    paintSky(); whoIsOut(0, true);
    camYaw = me.face; lookPitch = 0; haul.reset(); if (mission) blockScene(true);
    syncEntities(); paintRadarBase(); paintCounts(); paintSquad(); applyView(); placeCamera(true); refreshErrands();
  }
  function enter() {
    if (!mission && save.where !== zone.id) useZone(save.where);
    busy = false; visit++;
    active = true; document.body.classList.add('exploring'); hud.classList.remove('hidden');
    prevClear = renderer.getClearAlpha();
    pov = deps.getCam ? deps.getCam() === 'pov' : pov;
    prepare();
    if (deps.onActive) deps.onActive(true);
    const beats = () => { if (mission) { refreshMission(); missionBeat(); } else storyBeats(); }, card = arrival.show(zone, true), still = here();
    if (card) { busy = true; card.then(() => { if (still()) { busy = false; beats(); } }); } else beats();
  }
  const gridSolidAt = (x, z) => !WALKABLE.has(cellAt(grid, Math.floor(x), Math.floor(z)));
  function leave(keep = false) {
    visit++; arrival.skip(true);
    endFlee(); haul.end(); quake = thump = 0; chant.stop();
    if (scene) { const s = scene; if (mission && !keep) { scene = null; me.pose = null; document.body.classList.remove('xScene'); sceneEl.classList.add('hidden'); if (deps.onScene) deps.onScene(null); s.resolve(false); } else endScene(); }   // leaving a mission mid-scene: it plays again next time
    if (deps.onHear) deps.onHear(1); darkEl.classList.add('hidden');
    active = false; document.body.classList.remove('exploring'); hud.classList.add('hidden'); shop.classList.add('hidden');
    for (const el of bubbles.values()) el.remove(); bubbles.clear(); keys.clear(); padMove = { x: 0, y: 0 };
    renderer.setClearColor(0x000000, prevClear); skyPaint.value.setRGB(1, 1, 1);
    if (deps.onActive) deps.onActive(false);
  }
  function exitHub() { arrival.reset(); save.setPos(zone.id, me.x, me.z, me.face); leave(); endMission(); deps.onExit(); }

  return {
    get active() { return active; }, arrival,
    enter, enterMission, get mission() { return mission; }, get goal() { return goal; }, endMission() { if (active) leave(); endMission(); }, stepOut() { if (!active) return; save.setPos(zone.id, me.x, me.z, me.face); leave(); endMission(); }, frame, exit: exitHub, pad, paintSquad, toast,
    // Called by main.js when a wild battle ends. Returns { gold, first } for the result screen.
    battleResult(enc, won) {
      if (!mission) { worldSave.passTime(CLOCK.fight); worldSave.setHour(worldSave.hour); }
      if (!won) return { gold: 0, first: false, recruit: null };
      if (mission) return { gold: 0, first: save.clear(enc.id), recruit: null };
      const first = save.clear(enc.id);
      const gold = first ? enc.gold : 0;
      if (gold) save.addGold(gold);
      // Quota humans: the gang leader joins your roster (once).
      const recruit = enc.recruit && profile.recruit(enc.recruit) ? enc.recruit : null;
      return { gold, first, recruit };
    },
    // v2.155 the place itself, without walking into it (a fight from before a reload goes on there)
    goTo(id) { if (!active && !mission) { if (placeAt(id) && worldSave.where !== id) worldSave.setWhere(id); if (zone.id !== worldSave.where) useZone(worldSave.where); } return zone; },
    get save() { return worldSave; }, get zone() { return zone; }, get scene() { return scene ? scene.id : null }, advance, skipScene, choose, playScene, travel,
    get life() { const l = built && built.scene.getObjectByName('inkLife'); return l ? l.userData.life : []; },
    get crowd() { const c = built && built.scene.getObjectByName('crowd'); return c && { ready: c.visible, list: c.userData.crowd.list, grid: c.userData.crowd.grid }; },
    stop() { path = null; pending = null; if (built) built.marker.visible = false; },
    // Test hooks.
    // v2.251 pairs of people who cover each other on the screen right now, and whether somebody is still walking to their spot
    get crush() { if (!built) return null; const l = [{ id: 'YOU', x: me.x, z: me.z }, ...built.mates.map((o) => ({ id: o.type, x: o.x, z: o.z })), ...figures()], out = []; l.forEach((a, i) => l.slice(i + 1).forEach((b) => { const c = cover(a, b); if (c > 0.15) out.push(a.id + '+' + b.id + ' ' + c.toFixed(2)); })); return { walking: !!me.trip || built.mates.some((o) => o.trip), pairs: out, all: l }; },
    haul,
    get dark() { return dark(); }, get hour() { return hourNow(); }, setHour(h) { worldSave.setHour(h); if (built) { paintSky(); whoIsOut(0, true); } },
    get watcher() { const w = built && built.watcher; return w && { i: w.i, a: w.a }; },
    pose: (id) => { const o = built && built.npcs.find((q) => q.n.id === id), m = !o && built && mission ? built.mates[mission.party.indexOf(id)] : null, bb = o ? o.p.ud && o.p.ud.ink : m && m.v.ud.ink; return bb ? bb.state + ' ' + bb.li : ''; },
    get flee() { return flee && { d: flee.d, front: flee.front, done: flee.done, left: flee.live.length }; }, get goalSteps() { return flee && ((x, z) => flee.plan.steps(x, z)); },
    get walker() { return walkAs(); },
    get chase() { return chase && { x: chase.x, z: chase.z, i: chase.i, n: chase.path.length, left: chase.left }; }, set chaseLeft(v) { if (chase) chase.left = v; },
    tapGround(x, z) { const p = findPath(grid, { x: Math.floor(me.x), z: Math.floor(me.z) }, { x: Math.floor(x), z: Math.floor(z) }); if (p) { path = p; pending = null; } return !!p; },
    free: (x, z) => !gridSolidAt(x, z), get me() { return me; }, get pov() { return pov; }, setPov, get camYaw() { return camYaw; }, get near() { return near; }, get busy() { return busy; },
    screenOf(x, z, y = 0.3) { if (!built) return null; _v.set(X(x), y, Z(z)).project(cam()); return { x: (_v.x * 0.5 + 0.5) * innerWidth, y: (-_v.y * 0.5 + 0.5) * innerHeight }; },
    // painted houses (v2.99): parts with a skin per kind, and the outline mesh
    houses: () => { const r = { ready: citySkinsReady(), skins: {}, lines: 0 }; built.city.group.traverse((o) => { if (o.userData.cityLine) r.lines++; const a = o.geometry && o.geometry.attributes.aSkin; if (a) for (let i = 2; i < a.array.length; i += 3) { const k = CITY_SKINS[a.array[i]]; r.skins[k] = (r.skins[k] || 0) + 1; } }); return r; },
    renderInfo: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles })
  };
}
