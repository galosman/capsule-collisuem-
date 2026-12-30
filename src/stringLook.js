// What Kwame's string looks like (rules + numbers: stringLoop.js): one rope that sags and sways between two points, with a loop
// around each end. Drawn by code; main.js says where the ends are, every frame. Three draw calls per string.
import * as THREE from '../vendor/three.module.min.js';

const SEG = 18, SIDES = 6;
const share = (o) => { o.userData.shared = true; return o; };
let loopGeo = null, twist = null;
function twistTexture() {   // a rope's strands, running round it
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 32, 32); g.strokeStyle = '#8a6a3a'; g.lineWidth = 7;
  for (const o of [-32, 0, 32]) { g.beginPath(); g.moveTo(o - 4, 36); g.lineTo(o + 36, -4); g.stroke(); }
  const t = share(new THREE.CanvasTexture(c)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
// foe = the other side holds it. `set(a, b, T, grow, ra, rb)`: the two ends, the time, how much of it is there (0 to 1), how wide the loops are (0 = none)
export function buildString(foe = false, ghost = false) {
  twist = twist || twistTexture(); loopGeo = loopGeo || share(new THREE.TorusGeometry(1, 0.075, 6, 30));
  const g = new THREE.Group(), geo = new THREE.BufferGeometry(), n = (SEG + 1) * (SIDES + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let i = 0; i <= SEG; i++) for (let j = 0; j <= SIDES; j++) { const k = i * (SIDES + 1) + j; uv[k * 2] = j / SIDES; uv[k * 2 + 1] = i; if (i < SEG && j < SIDES) idx.push(k, k + 1, k + SIDES + 1, k + 1, k + SIDES + 2, k + SIDES + 1); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ map: twist, color: foe ? 0xff8a70 : 0xffd98a, transparent: ghost, opacity: ghost ? 0.7 : 1, side: THREE.DoubleSide, toneMapped: false, fog: false });
  const rope = new THREE.Mesh(geo, mat), loops = [0, 1].map(() => { const m = new THREE.Mesh(loopGeo, mat); m.rotation.x = Math.PI / 2; return m; });
  rope.frustumCulled = false; g.add(rope, ...loops);
  const p = new THREE.Vector3(), q = new THREE.Vector3(), side = new THREE.Vector3();
  g.userData.set = (a, b, T, grow, ra, rb) => {
    const len = a.distanceTo(b); side.set(-(b.z - a.z), 0, b.x - a.x); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
    const sag = Math.min(0.32, 0.1 + len * 0.045) * (1 + 0.12 * Math.sin(T * 2.1)), R = 0.075;
    for (let i = 0; i <= SEG; i++) {
      const k = i / SEG * grow, dip = 4 * k * (1 - k); p.lerpVectors(a, b, k); p.y -= sag * dip; p.addScaledVector(side, 0.05 * dip * Math.sin(T * 1.6 + k * 5));
      for (let j = 0; j <= SIDES; j++) { const w = j / SIDES * Math.PI * 2, o = (i * (SIDES + 1) + j) * 3; q.copy(side).multiplyScalar(Math.cos(w) * R); pos[o] = p.x + q.x; pos[o + 1] = p.y + Math.sin(w) * R; pos[o + 2] = p.z + q.z; }
    }
    geo.attributes.position.needsUpdate = true;
    [[loops[0], a, ra], [loops[1], b, grow >= 1 ? rb : 0]].forEach(([m, at, r]) => { m.visible = r > 0; m.position.copy(at); m.scale.set(r, r, 1); });
  };
  g.userData.drop = () => { geo.dispose(); mat.dispose(); };
  return g;
}
