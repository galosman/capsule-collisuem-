// How the commander's domes look (numbers: domes.js). A rounded square shell over 3x3 tiles: painted ribs around a see-through skin, so
// whoever is inside stays readable. Two draw calls each, painted once by code. Used by models.js; main.js moves it (rise, hit, shatter).
import * as THREE from '../vendor/three.module.min.js';
import { DOMES_CONFIG } from './domes.js';

const H = 2.15, HALF = 1.46;   // height, half the width in tiles
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
// A point of the shell: `a` once around (0..1), `t` from the ground (0) to the top (1).
function point(a, t, w, grow = 1) {
  const p = a * Math.PI * 2, c = Math.cos(p), s = Math.sin(p), e = t * Math.PI / 2, r = w * Math.pow(Math.max(0, Math.cos(e)), 0.62) * grow, q = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.62);
  return new THREE.Vector3(q(c) * r, H * Math.pow(Math.sin(e), 0.86) * grow, q(s) * r);
}
function shell(w) {
  const pos = [], uv = [], idx = [], U = 48, V = 10;
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const p = point(i / U, j / V, w); pos.push(p.x, p.y, p.z); uv.push(i / U, j / V); }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + U + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// Every rib as one mesh: `up` = beams from the ground to the top, `round` = heights (0..1) of the hoops.
function ribs(w, up, round, thick) {
  const pos = [], nor = [], idx = []; let base = 0;
  const add = (pts, closed) => {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), closed ? 48 : 14, thick, 5, closed), p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); } for (const k of g.index.array) idx.push(base + k); base += p.length / 3; g.dispose();
  };
  for (let i = 0; i < up; i++) add(Array.from({ length: 10 }, (_, j) => point((i + 0.5) / up, j / 9.6, w, 1.005)), false);
  for (const t of round) add(Array.from({ length: 32 }, (_, i) => point(i / 32, t, w, 1.005)), true);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
const PAINT = {
  woodDome(g, W, Hh, r) {   // boards with gaps between them
    for (let x = 0; x < W; x += 16) { const v = 105 + r() * 50, low = Hh * (0.02 + r() * 0.1); g.fillStyle = 'rgba(' + [v + 46, v, v * 0.52].map(Math.round).join() + ',0.42)'; g.fillRect(x + 1, low, 13, Hh); g.strokeStyle = 'rgba(48,26,10,0.5)'; g.lineWidth = 1.4; for (let i = 0; i < 3; i++) { const q = x + 3 + r() * 9; g.beginPath(); g.moveTo(q, low); g.bezierCurveTo(q + 3, Hh * 0.4, q - 3, Hh * 0.6, q, Hh); g.stroke(); } }
  },
  steelDome(g, W, Hh) {   // plates and rivets
    g.fillStyle = 'rgba(150,178,210,0.26)'; g.fillRect(0, 0, W, Hh);
    for (let y = 0; y < Hh; y += 42) for (let x = 0; x < W; x += 64) { g.fillStyle = (x / 64 + y / 42) % 2 ? 'rgba(210,228,248,0.16)' : 'rgba(60,84,116,0.2)'; g.fillRect(x, y, 64, 42); g.strokeStyle = 'rgba(22,34,52,0.75)'; g.lineWidth = 2.5; g.strokeRect(x, y, 64, 42); g.fillStyle = 'rgba(235,244,255,0.8)'; for (const [a, b] of [[7, 7], [57, 7], [7, 35], [57, 35]]) { g.beginPath(); g.arc(x + a, y + b, 2.2, 0, 7); g.fill(); } }
  },
  iceDome(g, W, Hh, r) {   // facets and frost
    g.fillStyle = 'rgba(150,222,255,0.24)'; g.fillRect(0, 0, W, Hh);
    for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * Hh; g.fillStyle = 'rgba(235,250,255,' + (0.08 + r() * 0.2).toFixed(2) + ')'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) g.lineTo(x + (r() - 0.5) * 90, y + (r() - 0.5) * 70); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.3; g.stroke(); }
    const f = g.createLinearGradient(0, Hh, 0, Hh * 0.6); f.addColorStop(0, 'rgba(255,255,255,0.65)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, W, Hh);
  },
  quotaDome(g, W, Hh) {   // the ticks of a watch, all the way round
    g.fillStyle = 'rgba(255,190,50,0.15)'; g.fillRect(0, 0, W, Hh); g.strokeStyle = 'rgba(255,232,150,0.9)';
    for (let x = 0; x < W; x += W / 48) { const big = Math.round(x / (W / 48)) % 4 === 0; g.lineWidth = big ? 3.5 : 1.5; g.beginPath(); g.moveTo(x + 2, Hh); g.lineTo(x + 2, Hh - (big ? 44 : 24)); g.stroke(); }
    g.lineWidth = 2; for (const y of [0.3, 0.55]) { g.beginPath(); g.moveTo(0, Hh * y); g.lineTo(W, Hh * y); g.stroke(); }
    g.fillStyle = 'rgba(255,214,110,0.9)'; g.font = '900 21px Georgia,serif'; g.textAlign = 'center'; ['XII', 'III', 'VI', 'IX', 'XII', 'III', 'VI', 'IX'].forEach((t, i) => g.fillText(t, (i + 0.5) * W / 8, Hh * 0.5));
  }
};
const RIB = { woodDome: [8, [0.02, 0.42], 0.06, 0x7a4c22], steelDome: [8, [0.02, 0.3, 0.6], 0.045, 0x8ea6c4], iceDome: [8, [0.02], 0.05, 0xd8f4ff], quotaDome: [12, [0.02, 0.45], 0.035, 0xffc23a] };
const made = {};
function parts(type, TS) {
  if (made[type]) return made[type];
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; PAINT[type](c.getContext('2d'), 512, 128, rnd(77 + type.length));
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = THREE.RepeatWrapping; map.anisotropy = 4;
  const [up, round, thick, color] = RIB[type], w = HALF * TS, glow = type === 'quotaDome' || type === 'iceDome';
  const g = shell(w), rb = ribs(w, up, round, thick); g.userData.shared = rb.userData.shared = true;
  return (made[type] = { g, rb, map, color, glow });
}
// The piece models.js puts on the board. body.userData.dome = { skin, rib, glow } for main.js.
export function buildDome(type, TS) {
  const p = parts(type, TS), body = new THREE.Group();
  const skin = new THREE.Mesh(p.g, new THREE.MeshBasicMaterial({ map: p.map, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  const rib = new THREE.Mesh(p.rb, new THREE.MeshStandardMaterial({ color: p.color, roughness: type === 'woodDome' ? 0.85 : 0.35, metalness: type === 'steelDome' ? 0.6 : 0.1, emissive: p.color, emissiveIntensity: p.glow ? 0.55 : 0.12, transparent: true }));
  skin.renderOrder = 6; rib.castShadow = type !== 'quotaDome'; body.add(skin, rib); body.userData.dome = { skin, rib };
  return body;
}
export const domeColor = (type) => DOMES_CONFIG[type].color;

// A small number that stands next to a piece: stacks on a person, turns left on a dome. `parts` = [[text, colour], ...].
export function tag(list) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), F = '900 40px system-ui,-apple-system,sans-serif'; g.font = F;
  const ws = list.map(([t]) => g.measureText(t).width); c.width = Math.ceil(ws.reduce((a, b) => a + b, 0) + 14 * (list.length - 1) + 30); c.height = 56;
  g.fillStyle = 'rgba(9,15,26,0.86)'; g.beginPath(); g.roundRect(0, 0, c.width, 56, 20); g.fill();
  g.font = F; g.textBaseline = 'middle'; let x = 15; list.forEach(([t, col], i) => { g.fillStyle = col; g.fillText(t, x, 30); x += ws[i] + 14; });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })), h = 0.3;
  s.scale.set(h * c.width / 56, h, 1); s.renderOrder = 12; s.userData.key = list.map((q) => q[0]).join('|');
  return s;
}
export function dropTag(s) { if (s.parent) s.parent.remove(s); s.material.map.dispose(); s.material.dispose(); }
