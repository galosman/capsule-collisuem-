// The harbor serpent (v2.85): a big low-poly sea serpent rising out of the ground or the water, about 3 tiles tall.
// Drawn from code until there is art for it (assets/sprites/aethelSerpent.png + a manifest entry replaces it by itself).
// Origin = the middle of its 2x2 tiles, facing +Z. userData.sway(t) moves the neck; main.js and explore.js call it.
export function buildSerpentMesh(THREE) {
  const M = (color, rough = 0.42, metal = 0.12, em = 0x000000, ei = 0.4) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: em, emissiveIntensity: ei, flatShading: true });
  const skin = M(0x2f6f73), dark = M(0x1c464c), belly = M(0xb9b48c, 0.6), fin = M(0xb8483a, 0.5, 0.05, 0x501408, 0.5), bone = M(0xe9e2c8, 0.5), eye = M(0xffd24a, 0.3, 0, 0xffa800, 1.6), mouth = M(0x7a1f2a, 0.6);
  const body = new THREE.Group(), add = (geo, m, x, y, z, to = body) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; to.add(o); return o; };
  const seg = (r, m, x, y, z, sx, sy, sz, to) => { const o = add(new THREE.SphereGeometry(r, 10, 7), m, x, y, z, to); o.scale.set(sx, sy, sz); return o; };
  const spike = (h, x, y, z, rx, rz, to, r = 0.1) => { const o = add(new THREE.ConeGeometry(r, h, 4), fin, x, y, z, to); o.rotation.set(rx, 0, rz); return o; };
  // coils lying around the tiles: arcs that come out of the ground and go back in
  for (const [x, z, R, r, ry] of [[-0.5, -0.55, 0.52, 0.27, 0.5], [0.62, -0.35, 0.42, 0.22, -0.7]]) {
    const o = add(new THREE.TorusGeometry(R, r, 7, 12, Math.PI), skin, x, 0.02, z); o.rotation.y = ry;
    for (let i = 1; i < 5; i++) { const a = i / 5 * Math.PI, s = spike(0.3, x + Math.cos(a) * (R + r) * Math.cos(ry), Math.sin(a) * (R + r) + 0.06, z - Math.cos(a) * (R + r) * Math.sin(ry), 0, a - Math.PI / 2); s.rotation.y = ry; }
  }
  const tail = add(new THREE.ConeGeometry(0.17, 0.9, 6), dark, 0.9, 0.42, 0.55); tail.rotation.set(0.25, 0, -0.5); const fluke = add(new THREE.ConeGeometry(0.34, 0.42, 3), fin, 1.12, 0.86, 0.66); fluke.scale.z = 0.3; fluke.rotation.z = 2.6;
  // the neck: rings of scales stacked in an S, each hanging on the one below so the whole thing can sway
  const neck = []; let at = new THREE.Group(); at.position.set(0, 0, -0.1); body.add(at);
  const N = 7;
  for (let i = 0; i < N; i++) {
    const r = 0.46 - i * 0.032, g = new THREE.Group(); g.position.set(0, i ? 0.32 : 0.1, 0); at.add(g); at = g; neck.push({ g, bend: [0.0, -0.22, -0.2, 0.05, 0.3, 0.32, 0.28][i] });
    seg(r, i % 2 ? skin : dark, 0, 0.12, 0, 1, 0.72, 1.02, g); seg(r * 0.8, belly, 0, 0.12, r * 0.38, 0.86, 0.6, 0.72, g);
    spike(0.42 - i * 0.02, 0, 0.18, -r * 1.02, -1.9, 0, g, 0.12);
  }
  const head = new THREE.Group(); head.position.set(0, 0.34, 0.12); at.add(head);
  seg(0.36, skin, 0, 0.1, 0.02, 1, 0.74, 1.05, head); const snout = add(new THREE.CylinderGeometry(0.15, 0.3, 0.62, 6), skin, 0, 0.09, 0.45, head); snout.rotation.x = Math.PI / 2; snout.scale.z = 0.62;
  const jaw = new THREE.Group(); jaw.position.set(0, -0.06, 0.1); head.add(jaw); const low = add(new THREE.CylinderGeometry(0.11, 0.25, 0.6, 6), dark, 0, -0.06, 0.32, jaw); low.rotation.x = Math.PI / 2; low.scale.z = 0.4; const tongue = add(new THREE.BoxGeometry(0.2, 0.03, 0.5), mouth, 0, 0.0, 0.28, jaw); tongue.castShadow = false; jaw.rotation.x = 0.32;
  for (const s of [-1, 1]) {
    seg(0.07, eye, s * 0.24, 0.24, 0.24, 1, 0.8, 1, head); const brow = add(new THREE.BoxGeometry(0.2, 0.06, 0.24), dark, s * 0.23, 0.32, 0.24, head); brow.rotation.z = s * -0.45;
    const horn = add(new THREE.ConeGeometry(0.075, 0.62, 5), bone, s * 0.22, 0.38, -0.26, head); horn.rotation.set(-1.0, 0, s * -0.3);
    const ear = add(new THREE.ConeGeometry(0.3, 0.62, 3), fin, s * 0.44, 0.08, -0.14, head); ear.scale.z = 0.22; ear.rotation.z = s * -1.9;
    for (let i = 0; i < 4; i++) { const up = add(new THREE.ConeGeometry(0.03, 0.13, 4), bone, s * (0.2 - i * 0.03), -0.05, 0.34 + i * 0.12, head); up.rotation.x = Math.PI; if (i < 3) add(new THREE.ConeGeometry(0.026, 0.11, 4), bone, s * (0.17 - i * 0.03), 0.05, 0.28 + i * 0.12, jaw); }
  }
  spike(0.5, 0, 0.36, -0.1, -0.9, 0, head, 0.14);
  body.userData.sway = (t) => { neck.forEach((n, i) => { n.g.rotation.x = n.bend + 0.035 * Math.sin(t * 1.5 - i * 0.55); n.g.rotation.z = 0.05 * Math.sin(t * 1.1 - i * 0.6); }); head.rotation.x = 0.08 + 0.05 * Math.sin(t * 1.5 - 4); jaw.rotation.x = 0.3 + 0.1 * Math.sin(t * 2.2); };
  body.userData.sway(0);
  return body;
}
