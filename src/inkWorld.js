// Capsule Coliseum v2.39 — Sumi-e / ink-wash look for the 3D arenas (geometry unchanged, so camera rotation and
// the shoulder view still work). Applied once at load when the ink art style is on:
//  - applyInkLooks(): paper skies, warm flat light, paper-coloured exponential fog (distance fades into the page),
//    washed tile palettes, ink grid lines. Lava, braziers and lamps keep their warm/elemental glow as focal accents.
//  - inkCanvas(): post-pass for the procedural tile / obstacle textures (softer colour, darker crack lines, paper grain).
//  - inkifyTree(): after an arena is built, swaps its materials for matte ink-wash versions (cached, so shared
//    materials are converted once), adds crisp black EdgesGeometry outlines to props, pillars, rooftops and walls,
//    and turns additive glows into normal-blended washes (additive light vanishes on a bright page).
import * as THREE from '../vendor/three.module.min.js';
import { LOOKS } from './arenaLook.js';

const PAPER = {
  coliseum: { bg: 'radial-gradient(120% 90% at 50% 22%,#f7f0e1 0%,#eadfc6 55%,#cdb994 100%)', fog: 0xe8dcc3, ground: 0xb3a07a },
  khemet: { bg: 'radial-gradient(120% 95% at 50% 18%,#f8ecd2 0%,#ecd4a8 50%,#c79a62 100%)', fog: 0xeedbb4, ground: 0xc8955c },
  ashford: { bg: 'linear-gradient(180deg,#eceae4 0%,#dcdad3 45%,#c3c3bd 100%)', fog: 0xdedcd5, ground: 0x9ea2a3 },
  azurea: { bg: 'linear-gradient(180deg,#e9e7ef 0%,#d7d5e3 50%,#b4b3c9 100%)', fog: 0xdcdae6, ground: 0xb4b2c8 },
  therma: { bg: 'linear-gradient(180deg,#ebe8e1 0%,#d8d4ca 50%,#bdb7aa 100%)', fog: 0xdcd8ce, ground: 0xa49c8c }
};
export function applyInkLooks() {
  for (const [theme, L] of Object.entries(LOOKS)) {
    const P = PAPER[theme] || PAPER.coliseum;
    Object.assign(L, {
      bg: P.bg,
      hemi: [0xfff7ea, 0x80725f, 2.1], key: [0xfff0da, theme === 'khemet' ? 2.9 : 2.5],
      fill: [L.fill[0], Math.min(L.fill[1], theme === 'khemet' ? 26 : 12)],
      rim: [0xffffff, 0.25], fog: null, fogExp: [P.fog, theme === 'azurea' ? 0.006 : 0.008],
      edge: 0x1b1814, edgeOpacity: 0.5, stone: 0x5e564c, inkPaper: P.ground, inkWash: P.fog,
      frameColor: 0x2a2622, baseColor: 0x4a4238
    });
    const t = L.tiles || (L.tiles = {});
    const T = {
      coliseum: { Plains: 0xddd1b8, Forest: 0x96a07c, Water: 0x8299ad, Lava: 0x6a2a20 },
      khemet: { Plains: 0xe3cc9e, Forest: 0x9a8a5a, Water: 0x7d93a6, Lava: 0x5c0f1e },
      ashford: { Plains: 0xbdbbb3, Ice: 0xe2ebef, Water: 0x7f92a1, Forest: 0x8a9a84, Lava: 0x7a3a2a },
      azurea: { Plains: 0xb9b8c6, Lava: 0x7a3a2a, Ice: 0xdde6ee, Water: 0x7f92a1, Forest: 0x8a9a84 }
    }[theme];
    if (T) Object.assign(t, T);
    if (L.floor !== undefined) L.floor = P.ground;   // v2.43.1: the ground keeps a wash of its own colour, so boards stand on it instead of floating on the page
  }
}

// Ink-wash pass on a procedural texture canvas (in place): softer colour, ink-dark lines, paper grain.
export function inkCanvas(c, { strength = 1 } = {}) {
  const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  let s = c.width * 7 + 3; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255;
    const l = 0.299 * r + 0.587 * gg + 0.114 * b, k = 0.38 * strength;
    r += (l - r) * k; gg += (l - gg) * k; b += (l - b) * k;
    r += (0.95 - r) * 0.08; gg += (0.91 - gg) * 0.08; b += (0.84 - b) * 0.08;
    if (l < 0.3) { const t = (0.3 - l) / 0.3 * 0.6; r += (0.1 - r) * t; gg += (0.09 - gg) * t; b += (0.08 - b) * t; }
    const n = 0.94 + rnd() * 0.09;
    d[i] = Math.min(255, r * n * 255); d[i + 1] = Math.min(255, gg * n * 255); d[i + 2] = Math.min(255, b * n * 255);
  }
  g.putImageData(im, 0, 0);
  // a few faint brush washes across the surface
  g.globalAlpha = 0.07 * strength; g.fillStyle = '#3a3026';
  for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(rnd() * c.width, rnd() * c.height, 20 + rnd() * 60, 6 + rnd() * 16, rnd() * 3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  return c;
}

// Matte ink-wash version of a lit material: hue kept at ~45% saturation, lightness remapped so darks stay ink-dark.
const conv = new WeakSet();
const hsl = {};
function inkColor(col) {
  col.getHSL(hsl);
  const l = 0.08 + 0.86 * Math.pow(hsl.l, 0.85);
  col.setHSL(hsl.h, hsl.s * 0.45, l);
}
// Converted in place (the mode is fixed for the whole page load), so arena animations that hold a material keep working.
function inkMaterial(m) {
  if (conv.has(m)) return m;
  conv.add(m);
  if (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial) {
    inkColor(m.color);
    if (m.roughness !== undefined) m.roughness = Math.max(0.85, m.roughness);
    if (m.metalness !== undefined) m.metalness = 0;
    if (m.emissive) {   // keep strong glows (lava, flames, windows) as accents, drop faint self-glow
      const e = m.emissive, lum = (e.r + e.g + e.b) / 3 * m.emissiveIntensity;
      if (lum < 0.18) m.emissive.setHex(0x000000);
    }
  } else if (m.isSpriteMaterial || m.isPointsMaterial || m.isMeshBasicMaterial) {
    if (m.blending === THREE.AdditiveBlending) {
      m.blending = THREE.NormalBlending; m.opacity = Math.min(1, m.opacity * 0.7);
      if (m.color) { const c = m.color; c.getHSL(hsl); if (hsl.l > 0.85) c.setHSL(hsl.h, hsl.s, 0.6); }   // white snow/sparkle -> grey ink speckle
    } else if (m.isMeshBasicMaterial && !m.map && m.colorWrite !== false) inkColor(m.color);
  }
  m.needsUpdate = true;
  return m;
}
const edgeCache = new Map();
let lineMat = null;
function edgesOf(geo) {
  if (edgeCache.has(geo.uuid)) return edgeCache.get(geo.uuid);
  const e = new THREE.EdgesGeometry(geo, 33); e.userData.shared = !!geo.userData.shared;
  if (e.userData.shared) edgeCache.set(geo.uuid, e);
  return e;
}
export function inkLineMaterial() {
  if (!lineMat) { lineMat = new THREE.LineBasicMaterial({ color: 0x15120e, transparent: true, opacity: 0.85 }); lineMat.userData.shared = true; }
  return lineMat;
}
export function inkifyTree(root, { edges = true, paper = 0xe8dcc3, wash = paper, maxVerts = 2500, maxRadius = 4 } = {}) {
  const add = [];
  root.traverse((o) => {
    if (o.userData.inked) return;
    o.userData.inked = true;
    if (o.material && !Array.isArray(o.material)) o.material = inkMaterial(o.material);
    // big distant shapes (dunes, pyramids, far towers) fade toward the page like a light background wash
    if (o.isMesh && !o.isInstancedMesh && o.geometry && o.material.color && !o.material.transparent && !o.material.userData.wash) {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const sc = Math.max(o.scale.x, o.scale.y, o.scale.z), far = Math.hypot(o.position.x, o.position.z);
      if (o.geometry.boundingSphere.radius * sc > 5 && far > 14) { o.material = o.material.clone(); o.material.color.lerp(new THREE.Color(wash), 0.3); o.material.userData.wash = true; }
    }
    // the far ground plane under an arena: a flat wash in the map's ground colour
    if (o.isMesh && o.geometry && (o.geometry.type === 'CircleGeometry' || o.geometry.type === 'PlaneGeometry') && o.material.color && !o.material.transparent && !o.material.map) {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      if (o.geometry.boundingSphere.radius > 12) { o.material = o.material.clone(); o.material.color.setHex(paper); o.material.emissive && o.material.emissive.setHex(0); }
    }
    if (!edges || !o.isMesh || o.isInstancedMesh || o.userData.x !== undefined) return;
    const m = o.material, g = o.geometry;
    if (!g || m.transparent || m.colorWrite === false || !g.attributes.position || g.attributes.position.count > maxVerts) return;
    if (g.type === 'PlaneGeometry' || g.type === 'CircleGeometry' || g.type === 'RingGeometry') return;
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (g.boundingSphere.radius > maxRadius || g.boundingSphere.radius < 0.05) return;
    add.push(o);
  });
  for (const o of add) { const l = new THREE.LineSegments(edgesOf(o.geometry), inkLineMaterial()); l.userData.inked = true; l.raycast = () => {}; o.add(l); }
  return root;
}
