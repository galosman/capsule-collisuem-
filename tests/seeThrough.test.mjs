// v2.47 see-through buildings: an obstacle between the camera and a piece fades, then comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.min.js';
import { createSeeThrough, GHOST } from '../src/seeThrough.js';

function scene() {
  const root = new THREE.Group(), shared = new THREE.MeshStandardMaterial({ color: 0x888888 });
  const pillar = new THREE.Group(); pillar.userData.occ = true;
  pillar.add(new THREE.Mesh(new THREE.BoxGeometry(1, 3, 1), shared)); pillar.position.set(0, 1.5, 0); root.add(pillar);
  const other = new THREE.Mesh(new THREE.BoxGeometry(1, 3, 1), shared); other.userData.occ = true; other.position.set(8, 1.5, 0); root.add(other);
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial(), 2); inst.userData.occInst = true;
  const m = new THREE.Matrix4();
  inst.setMatrixAt(0, m.compose(new THREE.Vector3(0, 1, 4), new THREE.Quaternion(), new THREE.Vector3(2, 4, 1)));
  inst.setMatrixAt(1, m.compose(new THREE.Vector3(20, 1, 4), new THREE.Quaternion(), new THREE.Vector3(2, 4, 1)));
  root.add(inst);
  return { root, pillar, other, inst, shared };
}

test('a pillar between the camera and a piece fades, the rest stays solid, and it comes back', () => {
  const { root, pillar, other, shared } = scene(), st = createSeeThrough(); st.track(root);
  const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 1, 3);
  const piece = [new THREE.Vector3(0, 0.6, -3)];
  for (let i = 0; i < 30; i++) st.update(cam, piece, 0.05);
  const mat = pillar.children[0].material;
  assert.notEqual(mat, shared, 'faded pillar uses its own material copy');
  assert.ok(mat.transparent && Math.abs(mat.opacity - GHOST) < 0.01, 'pillar is a ghost: ' + mat.opacity);
  assert.equal(other.material, shared, 'the pillar off the line stays solid');
  assert.equal(st.stats().faded, 1);
  cam.position.set(5, 1, 3);   // clear view now
  for (let i = 0; i < 30; i++) st.update(cam, piece, 0.05);
  assert.equal(pillar.children[0].material, shared, 'shared material restored');
  assert.equal(st.stats().faded, 0);
});

test('a city block in the way moves into a see-through copy; clear() forgets the tree', () => {
  const { root, inst } = scene(), st = createSeeThrough(); st.track(root);
  const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 1, 8);
  st.update(cam, [new THREE.Vector3(0, 0.6, 0)], 0.05);
  assert.equal(st.stats().inst, 1, 'only the blocking building is ghosted');
  const ghost = root.children.find((o) => o.userData.ghostOf);
  assert.ok(ghost && ghost.count === 1 && ghost.material.transparent);
  const m = new THREE.Matrix4(); inst.getMatrixAt(0, m); assert.equal(m.elements[0], 0, 'original instance shrunk away');
  st.clear(root);
  assert.deepEqual(st.stats(), { items: 0, cards: 0, cardsFaded: 0, faded: 0, inst: 0 });
});
