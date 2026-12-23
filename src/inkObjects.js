// Sumi-e board objects (v2.98): the trees, pillars, crates, lamps, chimneys and tanks that stand ON the boards. Ink only.
//  - paintSurface: every face of an object shows a brush-painted skin (assets/ink/surfaces.webp, painted by
//    tools/ink-art/paint-surfaces.mjs). Skins multiply the object's own colour. Until the sheet is in, the old maps show.
//  - inkFinish: called on every obstacle: crate faces, washes on bare materials, one loose brush outline round the whole
//    object (one draw call instead of one set of thin lines per part).
//  - blockerFeet: a brushed square around the foot of everything that BLOCKS the way. Trees never get one: you can walk in.
//  - inkTrees: the trees of a Forest tile as painted cards that turn to the camera, one draw call for the whole board.
//    They thin out by themselves when they stand between the camera and a piece (seeThrough.js, userData.occCards).
import * as THREE from '../vendor/three.module.min.js';
import { INK_ART } from './inkArt.js';
import { ARENA_INK, FOG_GLSL, fogUniforms, withSheet } from './inkScenery.js';

const C = 256;
export const SURFACES = ['sandstone', 'brick', 'wood', 'crate', 'relic', 'metal', 'slate', 'iron', 'plain', 'foot'];
let sheet = null; const waiting = [];
function whenSurfaces(f) {
  if (!sheet) { sheet = new Image(); sheet.onload = () => { sheet.ready = true; for (const g of waiting.splice(0)) g(); }; sheet.onerror = () => { waiting.length = 0; }; sheet.src = 'assets/ink/surfaces.webp'; }
  sheet.ready ? f() : waiting.push(f);
}
export function paintSurface(c, kind, done) {
  const i = SURFACES.indexOf(kind); if (i < 0) return;
  whenSurfaces(() => { c.getContext('2d').drawImage(sheet, (i % 3) * C, Math.floor(i / 3) * C, C, C, 0, 0, c.width, c.height); done(); });
}
const texs = new Map();
function surfaceTexture(kind) {
  if (!texs.has(kind)) {
    const c = document.createElement('canvas'); c.width = c.height = C; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, C, C);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; paintSurface(c, kind, () => { t.needsUpdate = true; }); texs.set(kind, t);
  }
  return texs.get(kind);
}

/* ------------------------------ obstacles ------------------------------ */
const LINE = 0.035;          // width of the brush outline, world units
const crates = new Map();
const hsl = {};
let hullMat = null;
const hull = () => hullMat || (hullMat = Object.assign(new THREE.MeshBasicMaterial({ color: 0x14100d, side: THREE.BackSide }), { userData: { shared: true } }));
const closed = (g) => /^(Box|Cylinder|Cone|Dodecahedron|Sphere|Icosahedron|Octahedron)Geometry$/.test(g.type);
// uneven like a hand-drawn line, but the same for every copy of a corner, so the outline never tears open
const wobble = (x, y, z) => 0.6 + 0.9 * Math.abs(Math.sin(x * 12.9 + y * 7.3 + z * 23.1));

// Wrapped round a barrel or a column the painted side edges would meet as one black stripe: cut them off.
const rounds = new Map();
function round(m) {
  if (m.userData.skin === 'round') return m;
  if (!rounds.has(m)) { const k = m.clone(), t = m.map.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.x = 0.84; t.offset.x = 0.08; k.map = t; k.userData = { shared: true, skin: 'round', lit: true }; whenSurfaces(() => { t.needsUpdate = true; }); rounds.set(m, k); }
  return rounds.get(m);
}

export function inkFinish(root) {
  root.updateMatrixWorld(true);
  const pos = [], idx = [], inv = root.matrixWorld.clone().invert(), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), s = new THREE.Vector3();
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry || !closed(o.geometry)) return;
    o.userData.inked = true;   // no thin edge lines (inkWorld.js)
    const m = o.material, glows = m.emissive && m.emissiveIntensity >= 1 && m.emissive.getHex() !== 0;
    if (m.isMeshStandardMaterial && !glows) {
      if (!m.userData.lit) {   // paint isn't polished metal, and black iron must still show its brushwork
        m.userData.lit = true; m.metalness = Math.min(m.metalness, 0.1); m.roughness = Math.max(m.roughness, 0.75); m.color.getHSL(hsl); if (hsl.l < 0.3) m.color.setHSL(hsl.h, hsl.s * 0.85, Math.min(0.33, hsl.l * 1.25 + 0.09));
      }
      if (m.userData.skin === 'wood' && o.geometry.type === 'BoxGeometry') {
        if (!crates.has(m)) { const k = m.clone(); k.map = surfaceTexture('crate'); k.userData = { shared: true, skin: 'crate' }; crates.set(m, k); }
        o.material = crates.get(m);
      } else if (!m.map) { m.map = surfaceTexture('plain'); m.needsUpdate = true; }
    }
    if (/^(Cylinder|Cone)/.test(o.geometry.type) && o.material.map && !glows) o.material = round(o.material);
    if (o.isInstancedMesh) return;
    const g = o.geometry, P = g.attributes.position; if (!g.boundingBox) g.computeBoundingBox();
    g.boundingBox.getSize(s); if (Math.max(s.x, s.y, s.z) < 0.2 || o.userData.spins) return;
    m4.multiplyMatrices(inv, o.matrixWorld); const base = pos.length / 3;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const w = LINE * wobble(v.x, v.y, v.z);
      v.x *= 1 + 2 * w / Math.max(s.x, 0.02); v.y *= 1 + 2 * w / Math.max(s.y, 0.02); v.z *= 1 + 2 * w / Math.max(s.z, 0.02);
      v.applyMatrix4(m4); pos.push(v.x, Math.max(v.y, 0.004), v.z);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(base + i);
  });
  if (!idx.length) return root;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const line = new THREE.Mesh(g, hull()); line.userData.inked = line.userData.brushLine = true; line.raycast = () => {}; root.add(line);
  return root;
}

// spots: [{x, y, z}] = the middle of every tile that is blocked by a pillar or a crate
export function blockerFeet(spots, size) {
  const geo = new THREE.PlaneGeometry(size, size); geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: surfaceTexture('foot'), blending: THREE.MultiplyBlending, transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const im = new THREE.InstancedMesh(geo, mat, spots.length), d = new THREE.Object3D();
  spots.forEach((p, i) => { d.position.set(p.x, p.y, p.z); d.rotation.y = (i % 4) * Math.PI / 2; d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
  im.renderOrder = -1; im.raycast = () => {}; im.userData.inked = true; im.userData.feet = spots.length; return im;
}

/* ------------------------------ trees ------------------------------ */
// Which painted trees stand on a map's Forest tiles: [sheet, pieces, height]. Not listed = the meadow trees.
export const TREES = { khemet: ['desert', ['palm', 'scrub', 'palm'], 1.25], ashford: ['town', ['firSnow', 'bareSnow', 'firSnow'], 1.25], south: ['wild', ['bare', 'reeds', 'bare'], 1.15] };
const MEADOW = ['wild', ['pine', 'blossom', 'bamboo', 'pine'], 1.1];
// where they stand on the tile: around the edge, so the middle stays free for a piece
const SPOTS = [[-0.31, -0.3, 1], [0.33, -0.24, 0.84], [-0.35, 0.3, 0.66], [0.3, 0.36, 0.55]];
export function treeSpots(theme, tiles, ts) {   // pure
  const [set, kinds, h] = TREES[theme] || MEADOW, list = [];
  for (const t of tiles) {
    const n = Math.abs((t.tx * 73856093) ^ (t.tz * 19349663)) >> 3;
    SPOTS.forEach(([x, z, k], i) => { const a = (n >> (i * 2)) & 3, j = a / 3 - 0.5; list.push({ art: kinds[(n + i) % kinds.length], x: t.x + (x + j * 0.1) * ts, y: t.y, z: t.z + (z - j * 0.08) * ts, h: h * k * (0.92 + a * 0.06), flip: !!((n >> i) & 1) }); });
  }
  return { set, list };
}
// Solid cards: alpha-to-coverage gives soft brush edges AND the see-through steps without any sorting or blending.
const VERT = `
attribute vec3 iPos; attribute vec4 iUv; attribute vec3 iSize; attribute float iFade;
uniform float uTime; varying vec2 vUv; varying float vFade; varying float vFog; varying float vUp;
void main() {
  vUv = vec2(mix(iUv.x, iUv.z, uv.x), mix(iUv.w, iUv.y, uv.y)); vFade = iFade; vUp = uv.y;
  vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])), up = normalize(mix(vec3(0.0, 1.0, 0.0), vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]), 0.42));
  float bend = 0.07 * position.y * position.y * iSize.y * sin(uTime * 1.3 + iPos.x * 0.9 + iPos.z * 1.3);
  vec4 mv = viewMatrix * vec4(iPos + right * (position.x * iSize.x + bend) + up * (position.y * iSize.y), 1.0);
  vFog = -mv.z; gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
uniform sampler2D uMap; uniform vec3 uTint; varying vec2 vUv; varying float vFade; varying float vFog; varying float vUp;
${FOG_GLSL.decl}
void main() {
  vec4 t = texture2D(uMap, vUv); if (t.a < 0.12) discard; vec3 col = t.rgb * uTint * mix(0.78, 1.0, smoothstep(0.0, 0.3, vUp));
${FOG_GLSL.mix}
  gl_FragColor = vec4(col, clamp((t.a - 0.12) * 1.8, 0.0, 1.0) * vFade);
  #include <colorspace_fragment>
}`;
export function inkTrees(theme, tiles, ts) {
  const { set, list } = treeSpots(theme, tiles, ts), S = INK_ART[set], n = list.length, g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const iPos = [], iUv = [], iSize = [], boxes = [], fade = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1), 1);
  for (const p of list) {
    const [x, y, w, h] = S.items[p.art], u0 = (x + 0.5) / S.w, u1 = (x + w - 0.5) / S.w, v0 = 1 - (y + 0.5) / S.h, v1 = 1 - (y + h - 0.5) / S.h, W = p.h * w / h, r = W * 0.36;
    iPos.push(p.x, p.y, p.z); iUv.push(...(p.flip ? [u1, v0, u0, v1] : [u0, v0, u1, v1])); iSize.push(W, p.h, 0);
    boxes.push(new THREE.Box3(new THREE.Vector3(p.x - r, p.y, p.z - r), new THREE.Vector3(p.x + r, p.y + p.h, p.z + r)));
  }
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(iPos), 3)); g.setAttribute('iUv', new THREE.InstancedBufferAttribute(new Float32Array(iUv), 4)); g.setAttribute('iSize', new THREE.InstancedBufferAttribute(new Float32Array(iSize), 3)); g.setAttribute('iFade', fade);
  const A = ARENA_INK[theme], m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uMap: { value: null }, uTime: { value: 0 }, uTint: { value: new THREE.Color((A && A.tint) || 0xffffff) }, ...fogUniforms() }, fog: true, side: THREE.DoubleSide, toneMapped: false, alphaToCoverage: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });   // the page behind the canvas must not shine through a faded tree
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.raycast = () => {}; mesh.userData.inked = true; mesh.userData.trees = n;
  mesh.userData.occCards = { boxes, set: (i, a) => { fade.array[i] = a; fade.needsUpdate = true; } };
  mesh.onBeforeRender = () => { m.uniforms.uTime.value = performance.now() / 1000 % 1000; };
  withSheet(`assets/ink/${set}.webp`, (t) => { m.uniforms.uMap.value = t; mesh.visible = true; });
  return mesh;
}
