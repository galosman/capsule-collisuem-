// Steam vents on screen (rules: vents.js): an iron grate on every vent tile all the time, an orange striped plate while it is about to
// blow, a wall of steam while it blows. Three draw calls at most, nothing is loaded.
import { THREE, TS, world } from './models.js';

const PUFFS = 16, HIGH = 1.75;   // clouds per tile, how high they climb
const canvas = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t; };
const grate = () => canvas((g) => {
  g.fillStyle = '#15100ce6'; g.fillRect(14, 14, 100, 100); g.strokeStyle = '#7b6248'; g.lineWidth = 6; g.strokeRect(14, 14, 100, 100);
  g.fillStyle = '#8f7355'; for (let i = 0; i < 6; i++) g.fillRect(20, 24 + i * 15, 88, 5);
  g.fillStyle = '#c8a06a'; for (const [x, y] of [[14, 14], [114, 14], [14, 114], [114, 114]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
});
const plate = () => canvas((g) => {
  g.fillStyle = 'rgba(255,104,10,.72)'; g.fillRect(4, 4, 120, 120); g.save(); g.beginPath(); g.rect(4, 4, 120, 120); g.rect(24, 24, 80, 80); g.clip('evenodd');
  g.strokeStyle = '#ffd23a'; g.lineWidth = 11; for (let i = -128; i < 256; i += 28) { g.beginPath(); g.moveTo(i, 134); g.lineTo(i + 140, -6); g.stroke(); } g.restore();
  g.strokeStyle = '#fff3c0'; g.lineWidth = 7; g.lineCap = 'round'; for (const x of [44, 64, 84]) { g.beginPath(); g.moveTo(x, 90); g.bezierCurveTo(x - 14, 74, x + 14, 56, x, 38); g.stroke(); }
});
const VERT = `
attribute vec4 puff;   // where it starts, its own random number
uniform float t, on; varying vec2 vUv; varying float vA, vS;
void main() {
  float k = fract(t * (0.42 + puff.w * 0.22) + puff.w * 7.3), a = puff.w * 40.0;
  vec4 mv = modelViewMatrix * vec4(puff.x + sin(a + k * 3.0) * 0.16, puff.y + k * ${HIGH.toFixed(2)}, puff.z + cos(a * 1.7) * 0.12, 1.0);
  mv.xy += position.xy * (0.55 + 0.75 * k); vUv = uv * 2.0 - 1.0; vA = smoothstep(0.0, 0.12, k) * (1.0 - smoothstep(0.55, 1.0, k)) * on; vS = a;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
varying vec2 vUv; varying float vA, vS;
void main() {
  float r = length(vUv) + 0.12 * sin(atan(vUv.y, vUv.x) * 5.0 + vS); if (r > 1.0) discard;
  gl_FragColor = vec4(mix(vec3(0.80, 0.80, 0.82), vec3(1.0, 0.985, 0.95), smoothstep(0.9, 0.1, r)), (1.0 - smoothstep(0.35, 1.0, r)) * vA * 0.42);
}`;

export function createVentLook(scene) {
  const group = new THREE.Group(); scene.add(group);
  let shown = '', warn = null, steam = null, texG = null, texP = null, on = 0;
  const flat = (tiles, map, lift, size, order) => {
    const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }), tiles.length), M = new THREE.Matrix4();
    tiles.forEach((t, i) => { const p = world(t.x, t.z); m.setMatrixAt(i, M.makeTranslation(p.x, p.y + lift, p.z)); }); m.renderOrder = order; m.frustumCulled = false; group.add(m); return m;
  };
  const cloud = (tiles) => {
    const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), d = new Float32Array(tiles.length * PUFFS * 4);
    tiles.forEach((t, i) => { const p = world(t.x, t.z); for (let k = 0; k < PUFFS; k++) d.set([p.x + (Math.random() - 0.5) * TS * 0.8, p.y + 0.05, p.z + (Math.random() - 0.5) * TS * 0.8, Math.random()], (i * PUFFS + k) * 4); });
    geo.index = q.index; geo.setAttribute('position', q.attributes.position); geo.setAttribute('uv', q.attributes.uv); geo.setAttribute('puff', new THREE.InstancedBufferAttribute(d, 4)); geo.instanceCount = tiles.length * PUFFS;
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, on: { value: 0 } } }));
    m.frustumCulled = false; m.renderOrder = 7; group.add(m); return m;
  };
  const keyOf = (s) => (s && s.vents ? [s.board.length, s.seed, s.vents.sets.length, s.vents.n, !!s.vents.next, s.vents.up ? s.vents.up.map((t) => t.x + ',' + t.z).join(';') : ''].join('|') : '');
  return {
    // Draws what the state says. Called as the vents change, and by frame() for anything else (a new fight, a reload).
    sync(s) {
      const k = keyOf(s); if (k === shown) return; shown = k; warn = steam = null; on = 0;
      for (const m of group.children) { m.geometry.dispose(); m.material.dispose(); if (m.dispose) m.dispose(); } group.clear(); if (!k) return;
      texG = texG || grate(); texP = texP || plate();
      flat(s.vents.sets.flat(), texG, 0.045, TS - 0.12, 1);
      if (s.vents.next) warn = flat(s.vents.next, texP, 0.06, TS - 0.05, 2);
      if (s.vents.up && s.vents.up.length) steam = cloud(s.vents.up);
    },
    frame(T, dt) {
      if (warn) warn.material.opacity = 0.82 + 0.18 * Math.sin(T * 4);
      if (steam) { on = Math.min(1, on + dt * 3); steam.material.uniforms.t.value = T; steam.material.uniforms.on.value = on; }
    },
    info: () => ({ parts: group.children.length, warn: warn ? warn.count : 0, steam: steam ? steam.geometry.instanceCount / PUFFS : 0 })
  };
}
