// A plain townsperson built from a few boxes: people without a drawing, in the walkable cities and in Classic 3D fights.
import * as THREE from '../vendor/three.module.min.js';
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 8), HEAD = new THREE.SphereGeometry(1, 10, 8);
const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
export function townsperson(coat, hat) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); body.add(o); return o; };
  const dark = lam(0x22252c);
  add(BOX, dark, -0.09, 0.22, 0, 0.12, 0.44, 0.14); add(BOX, dark, 0.09, 0.22, 0, 0.12, 0.44, 0.14);
  add(CYL, lam(coat), 0, 0.68, 0, 0.21, 0.6, 0.18);
  add(BOX, lam(0x8a2f2a), 0, 0.98, 0.02, 0.3, 0.08, 0.22);
  add(HEAD, lam(0xd9ab86), 0, 1.13, 0, 0.13, 0.14, 0.13);
  add(CYL, lam(hat), 0, 1.26, 0, 0.17, 0.04, 0.17); add(CYL, lam(hat), 0, 1.33, 0, 0.11, 0.14, 0.11);
  return { root: g, body };
}
