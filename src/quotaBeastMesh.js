// The stand-in for the Quota beast (quotaBeast.js) in Classic 3D: the dog with the cat on its back, as house pets
// or cursed and huge. Facing +Z, feet on 0. userData.sway(t) breathes and moves the tail.
export const PET_BODY = { petBeast: 'small', petBeastBig: 'big', sphinxBull: 'small', sphinxBullBig: 'big' };
export function buildPetMesh(THREE, type) {
  const kind = PET_BODY[type], big = kind === 'big', nap = false;
  const M = (color, em = 0x000000, ei = 0.5, rough = 0.7) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05, emissive: em, emissiveIntensity: ei, flatShading: true });
  const fur = M(big ? 0x4a3a58 : 0xc99a68), pale = M(big ? 0x6a5878 : 0xf0dcb8), ink = M(0x241634, 0x3a1466, 0.6, 0.35), glow = M(0xb070ff, 0x9a4aff, 1.8), nose = M(0x1a1416), eye = big ? M(0xe8c8ff, 0xc080ff, 2.2) : M(0x1a1416), red = M(0xc83a34), gold = M(0xf0c04a, 0x6a4a08, 0.6, 0.3), fang = M(0xf4ead2);
  const root = new THREE.Group(), all = new THREE.Group(); root.add(all); all.scale.setScalar(type === 'sphinxBullBig' ? 1.35 : big ? 1.75 : 1);
  const add = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1, to = all) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; to.add(o); return o; };
  const ball = (r, m, ...a) => add(new THREE.IcosahedronGeometry(r, 1), m, ...a), cone = (r, h, m, ...a) => add(new THREE.ConeGeometry(r, h, 5), m, ...a);
  const low = nap ? -0.17 : 0, chest = ball(0.2, fur, 0, 0.36 + low, 0.08, 1, 0.95, 1.05), rump = ball(0.19, fur, 0, 0.34 + low, -0.2, 1, 0.95, 1.05); ball(0.15, pale, 0, 0.31 + low, 0.18, 0.9, 0.9, 0.8);
  for (const x of [-0.12, 0.12]) for (const z of [0.16, -0.24]) {
    if (nap) ball(0.07, pale, x * 1.3, 0.07, z + 0.06, 1, 0.7, 1.6); else { add(new THREE.CylinderGeometry(0.055, 0.05, 0.28, 6), fur, x, 0.16, z); ball(0.068, pale, x, 0.05, z + 0.03, 1, 0.7, 1.3); if (big) for (const s of [-0.03, 0.03]) cone(0.016, 0.08, fang, x + s, 0.03, z + 0.13).rotation.x = Math.PI / 2; }
  }
  // the Quota on its back: ink that runs down the sides, with glowing cracks; on the big one it stands up in spikes
  for (let i = 0; i < 4; i++) ball(0.11 - i * 0.008, ink, (i % 2 ? 0.04 : -0.04), 0.49 + low, 0.12 - i * 0.12, 1.3, 0.6, 1);
  for (const [x, z] of [[0.17, 0.04], [-0.17, -0.08], [0.16, -0.2]]) ball(0.045, ink, x, 0.4 + low, z, 0.7, 1.9, 1);
  for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(0.02, 0.02, 0.13), glow, (i - 1) * 0.06, 0.565 + low, 0.08 - i * 0.12).rotation.y = i - 1;
  if (big) for (let i = 0; i < 6; i++) { const o = cone(0.06, 0.3 - Math.abs(i - 2) * 0.03, i % 2 ? ink : glow, (i % 2 ? 0.05 : -0.05), 0.62, 0.2 - i * 0.1); o.rotation.x = -0.5; o.rotation.z = i % 2 ? -0.25 : 0.25; }
  const head = new THREE.Group(); head.position.set(0, nap ? 0.2 : big ? 0.56 : 0.6, 0.3); if (nap) head.rotation.set(0.25, 0.5, 0.2); all.add(head);
  ball(0.17, fur, 0, 0, 0, 1, 0.92, 0.95, head); ball(0.085, pale, 0, -0.045, 0.14, 1.05, 0.8, 1.2, head); ball(0.03, nose, 0, -0.01, 0.245, 1.2, 0.8, 0.8, head);
  for (const s of [-1, 1]) {
    const ear = ball(0.075, big ? ink : fur, s * 0.15, big ? 0.13 : 0.05, -0.02, 0.5, 1.7, 0.9, head); ear.rotation.z = s * (big ? -0.5 : 0.45);
    if (nap) add(new THREE.BoxGeometry(0.06, 0.012, 0.012), nose, s * 0.07, 0.03, 0.15, 1, 1, 1, head); else ball(big ? 0.036 : 0.027, eye, s * 0.075, 0.04, 0.14, 1, big ? 0.6 : 1.1, 0.7, head);
    if (big) cone(0.02, 0.09, fang, s * 0.05, -0.12, 0.2, 1, 1, 1, head).rotation.x = Math.PI;
  }
  const col = add(new THREE.TorusGeometry(0.13, 0.026, 6, 14), red, 0, (nap ? 0.22 : 0.47), 0.2); col.rotation.x = 1.0; const tag = add(new THREE.CylinderGeometry(0.045, 0.045, 0.014, 10), gold, 0, nap ? 0.1 : 0.35, 0.3); tag.rotation.x = Math.PI / 2 - 0.2;   // the collar: the same one on all three
  const tail = new THREE.Group(); tail.position.set(0, 0.4 + low, -0.36); all.add(tail); ball(0.05, fur, 0, 0.05, -0.05, 1, 1.4, 1, tail); ball(0.045, big ? ink : fur, 0, 0.14, -0.1, 1, 1.5, 1, tail); ball(0.04, big ? glow : pale, 0, 0.23, -0.11, 1, 1.4, 1, tail);
  // the cat on the dog's back
  const cat = M(big ? 0x2e2c34 : 0xe0b8b0), coat = big ? M(0x8a2028) : cat;
  ball(0.1, coat, 0, 0.66, -0.12, 0.9, 1.3, 0.9); ball(0.085, cat, 0, 0.86, -0.06); for (const s of [-1, 1]) { cone(0.045, 0.14, cat, s * 0.05, 0.98, -0.07); ball(0.016, M(0xf0c040, 0xf0a020, 1.4), s * 0.032, 0.875, 0.015); }
  const y = [chest.scale.y, rump.scale.y];
  root.userData.sway = (t) => { const b = Math.sin(t * (nap ? 1.6 : big ? 2.6 : 3)); chest.scale.y = y[0] * (1 + 0.05 * b); rump.scale.y = y[1] * (1 + 0.05 * b); if (!nap) { tail.rotation.z = (big ? 0.35 : 0.6) * Math.sin(t * (big ? 3 : 9)); head.rotation.z = 0.08 * Math.sin(t * 1.3); } };
  root.userData.sway(0);
  return root;
}
