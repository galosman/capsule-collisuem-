// Sumi-e houses (v2.99): the walls, roofs, fences and stalls of the walkable cities in the brush style. Ink style only.
// A city is one merged mesh with a colour per corner (explore.js Merge). Here every part also gets a painted skin
// (assets/ink/city.webp, painted by tools/ink-art/paint-city.mjs) that repeats in world space and multiplies the part's own
// colour, so a new house gets its bricks by itself, and a brush outline (one extra draw call for the whole city).
// skinOf picks the skin from the shape and the colour. To force one, pass it: put() reads `Merge.skin`.
import * as THREE from '../vendor/three.module.min.js';

export const CITY_SKINS = ['brick', 'stone', 'concrete', 'roof', 'wood', 'wash'];
const TILE = [1.7, 2.1, 2.6, 1.5, 1.1, 4.6], C = 256, K = Object.fromEntries(CITY_SKINS.map((k, i) => [k, i]));
const hsl = {}, col = new THREE.Color();

// sx, sy, sz = size of the part; roof = it is a gable. Pure.
export function skinOf({ roof = false, round = false, sx, sy, sz, color }) {
  if (roof) return sx * sz > 0.6 ? K.roof : K.wash;
  if (sx * sz > 40 && sy < 1.2) return K.wash;   // open ground around the city
  col.set(color).getHSL(hsl, THREE.SRGBColorSpace); const { h, s, l } = hsl, big = sy >= 1.2 && Math.max(sx, sz) >= 0.7 && Math.min(sx, sz) >= 0.5, red = h < 0.055 || h > 0.88;
  if (big && !round) { if (s < 0.12) return K.concrete; if (red && l < 0.5) return K.brick; if (h < 0.17) return K.stone; return K.concrete; }
  if (h > 0.03 && h < 0.13 && s > 0.2 && l < 0.39 && Math.max(sx, sy, sz) > 0.3) return K.wood;
  return K.wash;
}
// Which parts get an outline: everything that stands up, no floor tiles, no hair-thin rails.
export const outlined = ({ sx, sy, sz, top }) => top > 0.14 && sy > 0.1 && [sx, sy, sz].sort((a, b) => a - b)[1] > 0.16;

let tex = null;
function skins() {
  if (tex) return tex;
  const n = CITY_SKINS.length; tex = new THREE.DataArrayTexture(new Uint8Array(C * C * n).fill(226), C, C, n);
  tex.format = THREE.RedFormat; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapNearestFilter; tex.generateMipmaps = true; tex.unpackAlignment = 1; tex.needsUpdate = true;
  const im = new Image(); im.onload = () => {
    const c = document.createElement('canvas'); c.width = C * n; c.height = C; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    for (let k = 0; k < n; k++) { const d = g.getImageData(k * C, 0, C, C).data; for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const v = d[(y * C + x) * 4]; tex.image.data[(k * C + C - 1 - y) * C + x] = k === K.wash ? Math.min(255, 128 + v * 0.52) : v; } }
    tex.needsUpdate = true; tex.userData.ready = true;
  }; im.src = 'assets/ink/city.webp';
  return tex;
}
export const citySkinsReady = () => !!(tex && tex.userData.ready);

// Everything is worked out once, while the city is built: where on which skin every corner lies, and how bright its wall is
// (dark walls are lifted, or the brush lines drown in the night). Drawing it costs one texture read, that matters on phones.
// p, n = corners and normals of a part (flat arrays from index `from`), c = its colours; returns the skin places.
export function paintPart(k, p, n, c, from, out) {
  for (let i = from; i < p.length; i += 9) {
    const nx = Math.abs(n[i] + n[i + 3] + n[i + 6]), ny = Math.abs(n[i + 1] + n[i + 4] + n[i + 7]), nz = Math.abs(n[i + 2] + n[i + 5] + n[i + 8]), top = ny > 2.4;
    const q = top && k !== K.roof && k !== K.wood ? K.wash : k, t = TILE[q], tall = q === K.roof ? 1.35 : 1;
    for (let v = i; v < i + 9; v += 3) {
      if (top) out.push(p[v] / t, p[v + 2] / t, q); else out.push((nx > nz ? p[v + 2] : p[v]) / t, p[v + 1] / t * tall, q);
      let g = 1.15; if (q === K.wash) g = 1; else if (q < K.wood && !top) { const x = Math.min(1, Math.max(c[v], c[v + 1], c[v + 2]) / 0.3); g = 2.7 + (1.25 - 2.7) * x * x * (3 - 2 * x); }
      c[v] *= g; c[v + 1] *= g; c[v + 2] *= g;
    }
  }
}
// Turns a Lambert city material into a painted one. The mesh needs the attribute aSkin (Merge adds it).
export function paintCity(m) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uSkins = { value: skins() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSkin; varying vec3 vSkin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = aSkin;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray uSkins; varying vec3 vSkin;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= texture(uSkins, vSkin).r;');
  };
  m.customProgramCacheKey = () => 'inkCity'; return m;
}
const hullMat = new THREE.MeshBasicMaterial({ color: 0x100d0c, side: THREE.BackSide });
export function cityOutline(pos) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeBoundingSphere();
  const o = new THREE.Mesh(g, hullMat); o.userData.inked = o.userData.cityLine = true; o.renderOrder = 1; o.raycast = () => {}; return o;
}
// a loose line: a little thicker here, thinner there, the same at every copy of a corner
export const lineWidth = (x, y, z) => 0.03 * (0.65 + 0.8 * Math.abs(Math.sin(x * 9.1 + y * 5.3 + z * 13.7)));
