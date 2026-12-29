// What you see of Therma's three moods on the board (rules + numbers: thermaMoods.js, iceTherma.js): the domes she puts up, the
// meter over her head, ice on people who are held or frozen, ice spikes that run along the ground. Everything is drawn by code;
// geometries and materials are shared, main.js only adds and removes the pieces.
import * as THREE from '../vendor/three.module.min.js';
import { MOOD, LOCKED, formOf } from './thermaMoods.js';
import { TS } from './models.js';

const share = (o) => { o.userData.shared = true; return o; };
const lazy = (make) => { let v; return () => v || (v = make()); };
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

/* ---- the dome: a thin shell, bright at the rim, over n×n tiles (a square with round corners, so nobody under it sticks out).
   Blue = yours, violet = theirs. Two draw calls. ---- */
const bend = (a, p) => 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), p) + Math.pow(Math.abs(Math.sin(a)), p), 1 / p);
function squared(geo, R, flat) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = R * bend(Math.atan2(z, x), 5); p.setXYZ(i, x * k, p.getY(i) * flat, z * k); }
  geo.computeVertexNormals(); return share(geo);
}
const domeGeos = new Map();
const domeGeo = (n) => { if (!domeGeos.has(n)) domeGeos.set(n, [squared(new THREE.SphereGeometry(1, 48, 14, 0, Math.PI * 2, 0, Math.PI / 2), n * 0.485 * TS, (0.75 + n * 0.16) * TS), squared(new THREE.RingGeometry(1 - 0.075 / n * 2, 1, 72).rotateX(-Math.PI / 2), n * 0.49 * TS, 1)]); return domeGeos.get(n); };
export function buildMoodDome(n, foe = false) {
  const g = new THREE.Group(), [shell, edge] = domeGeo(n), skin = new THREE.Mesh(shell, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 }, c: { value: new THREE.Color(foe ? 0xb04cff : 0x4a9cff) } },
    vertexShader: 'varying vec3 n; varying vec3 e; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalize(normalMatrix * normal); e = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float k; uniform vec3 c; varying vec3 n; varying vec3 e; void main() { float f = pow(1.0 - abs(dot(normalize(n), normalize(e))), 2.6); gl_FragColor = vec4(c * (0.07 + 0.95 * f) * k, 1.0); }'
  }));
  const ring = new THREE.Mesh(edge, new THREE.MeshBasicMaterial({ color: foe ? 0xd08aff : 0x7cc0ff, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  skin.renderOrder = 7; ring.renderOrder = 3; ring.position.y = 0.07; g.add(skin, ring);
  g.userData.tick = (T, grow) => { const b = 0.5 + 0.5 * Math.sin(T * 1.7); skin.material.uniforms.k.value = (0.8 + 0.2 * b) * grow; ring.material.opacity = (0.55 + 0.25 * b) * grow; g.scale.setScalar(0.6 + 0.4 * grow); };
  g.userData.drop = () => { skin.material.dispose(); ring.material.dispose(); };
  return g;
}

/* ---- the meter: ice on the left, fire on the right; in a form it says how long it still lasts ---- */
const texts = new Map();
export function moodTexture(type, mood, left) {
  const form = formOf(type), k = form ? form + left : 'm' + mood; if (texts.has(k)) return texts.get(k);
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'), N = MOOD.steps;
  g.lineJoin = 'round';
  if (form) {
    g.fillStyle = form === 'fire' ? '#d8491a' : '#2f7fc4'; g.strokeStyle = '#0c0a10'; g.lineWidth = 6; g.beginPath(); g.roundRect(8, 9, 240, 46, 14); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.font = '900 30px "HelveticaNeue-CondensedBlack",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((form === 'fire' ? 'ON FIRE' : 'ICE COLD') + (left >= LOCKED ? '' : ' · ' + left), 128, 34);
  } else for (let i = -N; i <= N; i++) {
    const x = 128 + i * 35, on = i < 0 ? mood <= i : i > 0 ? mood >= i : true, end = Math.abs(i) === N, r = i === 0 ? 9 : end ? 16 : 12;
    g.beginPath(); if (i === 0) g.arc(x, 32, r, 0, 7); else { g.moveTo(x, 32 - r * 1.3); g.lineTo(x + r, 32); g.lineTo(x, 32 + r * 1.3); g.lineTo(x - r, 32); g.closePath(); }
    g.fillStyle = i === 0 ? '#f2ecff' : on ? (i < 0 ? '#5fc4ff' : '#ff7a2a') : '#15121ecc'; g.fill();
    g.strokeStyle = '#0c0a10'; g.lineWidth = 8; g.stroke(); g.strokeStyle = i < 0 ? '#a8e2ff' : i > 0 ? '#ffc08a' : '#ffffff'; g.lineWidth = 3; g.stroke();
  }
  const t = share(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; texts.set(k, t); return t;
}

/* ---- ice ---- */
const iceMat = lazy(() => share(new THREE.MeshStandardMaterial({ color: 0xa8e4ff, emissive: 0x3f9fd8, emissiveIntensity: 0.45, roughness: 0.2, metalness: 0.05, transparent: true, opacity: 0.88, flatShading: true })));
const blockMat = lazy(() => share(new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide })));
const lineMat = lazy(() => share(new THREE.LineBasicMaterial({ color: 0xf2fcff, transparent: true, opacity: 0.85 })));
// Several leaning crystals as one mesh: `list` = [x, z, height, thickness]
function crystals(list, seed) {
  const r = rnd(seed), pos = [], nor = [];
  for (const [x, z, h, w] of list) {
    const c = new THREE.ConeGeometry(w, h, 5).toNonIndexed(); c.translate(0, h / 2 - 0.04, 0); c.rotateZ((r() - 0.5) * 0.6 - x * 0.35); c.rotateX((r() - 0.5) * 0.6 + z * 0.35); c.translate(x, 0, z);
    pos.push(...c.attributes.position.array); nor.push(...c.attributes.normal.array); c.dispose();
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return share(g);
}
const around = (n, R, h, w, seed) => { const r = rnd(seed); return Array.from({ length: n }, (_, i) => { const a = (i + r() * 0.6) / n * Math.PI * 2, d = R * (0.85 + r() * 0.3); return [Math.cos(a) * d, Math.sin(a) * d, h * (0.6 + r() * 0.7), w * (0.8 + r() * 0.5)]; }); };
const feetGeo = lazy(() => crystals(around(9, 0.4, 0.42, 0.09, 11), 5)), spikeGeo = lazy(() => crystals([[0, 0, 0.95, 0.15], ...around(5, 0.26, 0.5, 0.1, 23)], 9));
const blockGeo = lazy(() => { const g = new THREE.CylinderGeometry(0.42, 0.62, 1, 7, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.1 * Math.sin(a * 3 + p.getY(i) * 4); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.translate(0, 0.5, 0); return share(g); });
const blockLines = lazy(() => share(new THREE.EdgesGeometry(blockGeo(), 14)));
// What sticks to a piece: 'rime' = feet frozen to the floor, 'iced' = a block of ice around all of them (h = how tall they are)
export function iceOn(kind, h = 1.6, wide = 1) {
  const g = new THREE.Group(), feet = new THREE.Mesh(feetGeo(), iceMat()); feet.scale.set(wide, 1, wide); feet.position.y = 0.04; g.add(feet);
  if (kind === 'iced') { const b = new THREE.Mesh(blockGeo(), blockMat()), l = new THREE.LineSegments(blockLines(), lineMat()); for (const m of [b, l]) { m.scale.set(1.15 * wide, h + 0.12, 1.15 * wide); m.renderOrder = 8; g.add(m); } }
  return g;
}
export function iceSpike(size = 1) { const m = new THREE.Mesh(spikeGeo(), iceMat()); m.rotation.y = Math.random() * 6; m.scale.setScalar(0.01); m.userData.size = size; m.castShadow = true; return m; }
