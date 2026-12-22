// Commander 3D models: low-poly, built from capsules, cones, boxes, planes and tori (no model files).
// buildCommanderBody(THREE, id, helpers) returns { body, anim(T, dt), aura } — models.js adds the team base.
// anim() runs every frame (idle: bob / sway / cloak / wings / fog); aura is shown while the ULT is ready.

export function buildCommanderBody(THREE, id, { mat, softTexture }) {
  const body = new THREE.Group();
  const anims = [];
  const add = (mesh, x = 0, y = 0, z = 0, parent = body) => { mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh; };
  const capsule = (r, len, m, x, y, z, p) => add(new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), m), x, y, z, p);
  const sphere = (r, m, x, y, z, sx = 1, sy = 1, sz = 1, p) => { const o = add(new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), m), x, y, z, p); o.scale.set(sx, sy, sz); return o; };
  const cone = (r, h, m, x, y, z, seg = 8, open = false, p) => add(new THREE.Mesh(new THREE.ConeGeometry(r, h, seg, 1, open), m), x, y, z, p);
  const cyl = (rt, rb, h, m, x, y, z, seg = 10, open = false, p) => add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), m), x, y, z, p);
  const box = (w, h, d, m, x, y, z, p) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z, p);
  const torus = (r, t, m, x, y, z, p) => { const o = add(new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 28), m), x, y, z, p); o.rotation.x = Math.PI / 2; return o; };
  const glow = (hex, size, y, opacity = 0.55) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: hex, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(size); s.position.y = y; body.add(s); return s;
  };
  const emis = (hex, i = 1.2) => mat(hex, 0.3, 0.1, hex, i);
  const cloth = (hex) => { const m = mat(hex, 0.85, 0.02); m.side = THREE.DoubleSide; return m; };
  let auraColor = 0xffd36b;

  if (id === 'orphan' || id === 'hero') {   // hero: stand-in body in the Classic 3D style
    // Tall dark capsule, tattered hood + weathered travel cloak, scarred pale mask, glowing eyes. Grim.
    auraColor = 0xd8f0ff;
    const dark = mat(0x1c1c22, 0.7, 0.15), cloak = cloth(0x3a342e), hood = cloth(0x2b2723);
    capsule(0.2, 0.78, dark, 0, 0.82, 0);
    const cape = cyl(0.24, 0.46, 1.0, cloak, 0, 0.66, -0.02, 9, true);
    const tatters = new THREE.Group(); tatters.position.y = 0.16; body.add(tatters);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2, strip = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.2 + (i % 3) * 0.06), cloak);
      strip.position.set(Math.sin(a) * 0.45, -0.04, Math.cos(a) * 0.45); strip.rotation.y = a; tatters.add(strip);
    }
    sphere(0.16, dark, 0, 1.38, -0.02);
    const mask = sphere(0.14, mat(0xb9b4aa, 0.8, 0.05), 0, 1.37, 0.06, 0.95, 1.1, 0.75);
    box(0.02, 0.17, 0.01, mat(0x5a2a24, 0.9), 0.05, 1.38, 0.16).rotation.z = 0.5;          // scar
    box(0.015, 0.09, 0.01, mat(0x5a2a24, 0.9), -0.07, 1.32, 0.155).rotation.z = -0.3;
    for (const s of [-1, 1]) sphere(0.028, emis(0xcff4ff, 2.2), s * 0.055, 1.41, 0.155);
    // Open-faced hood: a sphere shell with a gap at the front so the mask shows.
    const hd = add(new THREE.Mesh(new THREE.SphereGeometry(0.215, 12, 8, Math.PI * 0.8, Math.PI * 1.4, 0, Math.PI * 0.62), hood), 0, 1.4, -0.01);
    hd.scale.set(1, 1.25, 1.05);
    cone(0.09, 0.22, hood, 0, 1.66, -0.13, 6).rotation.x = -1.1;                             // drooping hood tip
    cyl(0.2, 0.26, 0.12, hood, 0, 1.2, -0.01, 9, true);                                       // hood drape on the shoulders
    for (const s of [-1, 1]) capsule(0.07, 0.36, dark, s * 0.25, 0.86, 0.02).rotation.z = s * 0.12;
    glow(0x9fd8ff, 0.35, 1.41, 0.35);
    anims.push((T) => {
      tatters.children.forEach((st, i) => { st.rotation.x = Math.sin(T * 1.7 + i) * 0.25; });
      cape.rotation.z = Math.sin(T * 0.9) * 0.025; mask.rotation.y = Math.sin(T * 0.4) * 0.15;
    });
  } else if (id === 'cleo') {
    // Sandstone / gold and obsidian, Egyptian-style headdress, molten orange glow.
    auraColor = 0xff8a2a;
    const obsidian = mat(0x18130f, 0.25, 0.6), sand = mat(0xc9a46a, 0.75, 0.05), gold = mat(0xffcf5a, 0.25, 0.8, 0x7a4a08, 0.5), lava = emis(0xff7a1a, 1.6);
    cone(0.42, 0.95, sand, 0, 0.6, 0, 10);                                                 // robe
    capsule(0.19, 0.5, obsidian, 0, 0.95, 0);
    torus(0.21, 0.045, gold, 0, 1.18, 0);                                                   // collar
    torus(0.43, 0.025, lava, 0, 0.17, 0);                                                   // molten hem
    sphere(0.14, mat(0xa8774a, 0.6), 0, 1.38, 0.04);
    const nemes = new THREE.Group(); nemes.position.set(0, 1.42, -0.06); body.add(nemes);
    sphere(0.17, gold, 0, 0.04, -0.01, 1.05, 0.75, 1, nemes);
    for (const s of [-1, 1]) {
      const lap = box(0.09, 0.34, 0.06, gold, s * 0.17, -0.18, 0.06, nemes); lap.rotation.z = s * 0.12;
      for (let k = 0; k < 3; k++) box(0.095, 0.025, 0.065, mat(0x2a4fa8, 0.4, 0.4), s * 0.17, -0.08 - k * 0.09, 0.065, nemes).rotation.z = s * 0.12;
    }
    cone(0.03, 0.1, lava, 0, 0.13, 0.15, 6, false, nemes).rotation.x = 0.4;                  // uraeus
    for (const s of [-1, 1]) sphere(0.024, lava, s * 0.055, 1.4, 0.165);
    const embers = new THREE.Group(); embers.position.y = 0.75; body.add(embers);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; sphere(0.04, lava, Math.cos(a) * 0.55, Math.sin(i) * 0.15, Math.sin(a) * 0.55, 1, 1, 1, embers); }
    const g = glow(0xff7a1a, 1.2, 0.5, 0.35);
    anims.push((T, dt) => { embers.rotation.y += dt * 0.9; embers.position.y = 0.75 + Math.sin(T * 1.3) * 0.06; g.material.opacity = 0.28 + 0.12 * Math.sin(T * 3); });
  } else if (id === 'therma') {
    // Dark Gothic-futuristic long coat, swirling fog, cold blue light.
    auraColor = 0x6ec8ff;
    const coat = cloth(0x141a2a), dark = mat(0x0e1220, 0.5, 0.5), ice = emis(0x6ec8ff, 1.8), skin = mat(0xc9d4e6, 0.6);
    cyl(0.2, 0.44, 1.05, coat, 0, 0.62, 0, 10, true);
    capsule(0.18, 0.55, dark, 0, 0.92, 0);
    cyl(0.2, 0.15, 0.2, coat, 0, 1.24, 0, 10, true);                                        // high collar
    for (const y of [0.18, 0.55]) torus(y < 0.3 ? 0.44 : 0.32, 0.014, ice, 0, y, 0);
    box(0.02, 0.8, 0.02, ice, 0, 0.66, 0.205);                                             // coat seam light
    sphere(0.135, skin, 0, 1.44, 0.03);
    sphere(0.155, mat(0x1a2236, 0.4, 0.3), 0, 1.5, -0.05, 1.05, 0.9, 1);                    // hair
    cone(0.13, 0.42, mat(0x1a2236, 0.4, 0.3), 0, 1.28, -0.12, 8).rotation.x = Math.PI;      // long hair down the back
    box(0.2, 0.035, 0.04, ice, 0, 1.45, 0.15);                                              // cold visor line
    for (const s of [-1, 1]) capsule(0.065, 0.38, coat, s * 0.24, 0.88, 0).rotation.z = s * 0.1;
    const fog = new THREE.Group(); fog.position.y = 0.3; body.add(fog);
    for (let i = 0; i < 7; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: 0xa9d6ff, transparent: true, opacity: 0.28, depthWrite: false }));
      const a = i / 7 * Math.PI * 2; s.position.set(Math.cos(a) * 0.55, (i % 3) * 0.12, Math.sin(a) * 0.55); s.scale.setScalar(0.55 + (i % 2) * 0.2); fog.add(s);
    }
    glow(0x6ec8ff, 0.5, 1.4, 0.3);
    anims.push((T, dt) => { fog.rotation.y += dt * 0.5; fog.children.forEach((s, i) => { s.material.opacity = 0.2 + 0.12 * Math.sin(T * 1.4 + i * 1.3); s.position.y = (i % 3) * 0.12 + Math.sin(T + i) * 0.05; }); });
  } else if (id === 'kael') {
    // Cyber District: smaller capsule, neon cyan / magenta trim, visor face, hovering.
    auraColor = 0x38e6f0;
    const shell = mat(0x1b2030, 0.35, 0.7), cyan = emis(0x38e6f0, 2.0), mag = emis(0xe040c8, 1.8);
    const rig = new THREE.Group(); body.add(rig);
    capsule(0.22, 0.42, shell, 0, 0.74, 0, rig);
    torus(0.225, 0.018, cyan, 0, 0.62, 0, rig); torus(0.225, 0.018, mag, 0, 0.92, 0, rig);
    sphere(0.19, shell, 0, 1.18, 0, 1, 0.95, 1, rig);
    const visor = box(0.3, 0.08, 0.1, cyan, 0, 1.2, 0.14, rig);
    for (const s of [-1, 1]) { box(0.08, 0.16, 0.2, shell, s * 0.27, 0.95, 0, rig); box(0.085, 0.02, 0.205, mag, s * 0.27, 1.01, 0, rig); }
    cyl(0.008, 0.008, 0.22, cyan, 0.12, 1.42, -0.03, 4, false, rig);                          // antenna
    sphere(0.025, mag, 0.12, 1.54, -0.03, 1, 1, 1, rig);
    box(0.12, 0.26, 0.06, shell, 0, 0.85, -0.22, rig);                                       // pack
    for (let k = 0; k < 3; k++) box(0.08, 0.02, 0.065, k % 2 ? mag : cyan, 0, 0.78 + k * 0.06, -0.225, rig);
    const thr = glow(0x38e6f0, 0.45, 0.32, 0.5);
    anims.push((T) => { rig.position.y = 0.08 + Math.sin(T * 2.6) * 0.04; visor.material.emissiveIntensity = 1.6 + (Math.sin(T * 9) > 0.92 ? 1.5 : 0); thr.material.opacity = 0.35 + 0.2 * Math.sin(T * 7); });
  } else if (id === 'seraphina') {
    // White and pale gold, halo and wings of light, soft glow.
    auraColor = 0xfff0b0;
    const white = mat(0xf4f1ea, 0.45, 0.1, 0x6a6050, 0.25), gold = mat(0xf3d58a, 0.25, 0.75, 0x7a5a18, 0.6), light = emis(0xfff4c8, 2.2);
    cone(0.4, 1.0, white, 0, 0.62, 0, 12);
    capsule(0.17, 0.5, white, 0, 0.98, 0);
    torus(0.19, 0.03, gold, 0, 1.18, 0); torus(0.4, 0.02, gold, 0, 0.14, 0);
    sphere(0.135, mat(0xf2dcc8, 0.6), 0, 1.38, 0.03);
    sphere(0.15, mat(0xf6e6b0, 0.5, 0.2), 0, 1.44, -0.05, 1.05, 0.9, 1);                      // hair
    cone(0.14, 0.4, mat(0xf6e6b0, 0.5, 0.2), 0, 1.24, -0.1, 8).rotation.x = Math.PI;
    const halo = torus(0.15, 0.018, light, 0, 1.62, -0.02);
    const wings = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group(); pivot.position.set(s * 0.1, 1.05, -0.14); body.add(pivot);
      const wm = new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xffe9a8, emissiveIntensity: 0.9, transparent: true, opacity: 0.78, side: THREE.DoubleSide, roughness: 0.4 });
      for (let k = 0; k < 3; k++) {
        const f = new THREE.Mesh(new THREE.PlaneGeometry(0.5 - k * 0.1, 0.16), wm);
        f.position.set(s * (0.25 - k * 0.04), 0.08 - k * 0.12, -k * 0.025); f.rotation.z = s * (0.35 + k * 0.25); pivot.add(f);
      }
      pivot.userData.s = s; wings.push(pivot);
    }
    const g = glow(0xfff0b0, 1.3, 1.0, 0.3);
    anims.push((T) => {
      for (const w of wings) w.rotation.y = w.userData.s * (0.35 + Math.sin(T * 1.8) * 0.18);
      halo.rotation.z = T * 0.6; halo.position.y = 1.62 + Math.sin(T * 1.5) * 0.02; g.material.opacity = 0.24 + 0.1 * Math.sin(T * 1.2);
    });
  } else if (id === 'phattra') {
    // West Side renegade in stolen Khemet gold: white robe, emerald sash, gold collar + bracers, dark braided
    // hair, emerald earrings, a white cape with an emerald lining that sways. Icy-emerald glow (Life-Break).
    auraColor = 0x46e0a0;
    const white = mat(0xf1ece0, 0.6, 0.05), gold = mat(0xe2b84a, 0.25, 0.85, 0x6a4a08, 0.45), emerald = mat(0x1e8c62, 0.35, 0.3, 0x0a3a26, 0.4);
    const skin = mat(0x9a6a44, 0.6), hair = mat(0x1a1210, 0.5, 0.2), gem = emis(0x46e0a0, 1.8);
    cone(0.36, 0.9, white, 0, 0.58, 0, 10);                                                 // robe
    capsule(0.17, 0.48, white, 0, 0.96, 0);
    torus(0.185, 0.032, emerald, 0, 0.64, 0); torus(0.18, 0.026, gold, 0, 0.71, 0);          // emerald sash + gold belt
    torus(0.37, 0.02, gold, 0, 0.16, 0);                                                    // hem
    torus(0.17, 0.04, gold, 0, 1.15, 0); torus(0.13, 0.022, emerald, 0, 1.19, 0);           // broad collar
    sphere(0.035, gem, 0, 1.1, 0.19);                                                       // collar gem
    for (const s of [-1, 1]) {
      const arm = capsule(0.06, 0.34, skin, s * 0.24, 0.9, 0.03); arm.rotation.z = s * 0.18;
      torus(0.07, 0.025, gold, s * 0.27, 0.8, 0.03);                                        // bracer
      sphere(0.07, gold, s * 0.21, 1.13, 0, 1.2, 0.6, 1);                                   // shoulder plate
    }
    sphere(0.13, skin, 0, 1.38, 0.03);
    sphere(0.15, hair, 0, 1.44, -0.03, 1.05, 0.95, 1.05);                                   // short dark hair
    sphere(0.1, hair, 0.03, 1.5, 0.07, 1.3, 0.45, 0.9).rotation.z = -0.25;                 // side-swept fringe
    const braids = [];
    for (const s of [-1, 1]) {
      const b = capsule(0.025, 0.2, hair, s * 0.12, 1.26, 0.04); braids.push(b);
      torus(0.03, 0.01, gold, s * 0.12, 1.2, 0.04);                                         // braid ring
      cone(0.022, 0.08, gem, s * 0.145, 1.3, 0.05, 6).rotation.x = Math.PI;                 // emerald earring
    }
    box(0.04, 0.012, 0.01, mat(0x120c0a, 0.9), 0.055, 1.37, 0.155).rotation.z = -0.5;         // eye mark
    const cape = new THREE.Group(); cape.position.set(0, 1.15, -0.1); body.add(cape);
    const capeOut = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.0, 10, 1, true, Math.PI * 0.55, Math.PI * 0.9), cloth(0xf4f0e6));
    capeOut.position.y = -0.48; capeOut.castShadow = true; cape.add(capeOut);
    const capeIn = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.98, 10, 1, true, Math.PI * 0.55, Math.PI * 0.9), cloth(0x1e8c62));
    capeIn.position.y = -0.48; cape.add(capeIn);
    const g = glow(0x46e0a0, 0.9, 0.7, 0.22);
    anims.push((T) => {
      cape.rotation.x = 0.08 + Math.sin(T * 1.3) * 0.06; cape.rotation.z = Math.sin(T * 0.9) * 0.03;
      braids.forEach((b, i) => { b.rotation.z = Math.sin(T * 2 + i * 2) * 0.12; });
      g.material.opacity = 0.16 + 0.08 * Math.sin(T * 2.2); gem.emissiveIntensity = 1.5 + 0.5 * Math.sin(T * 3);
    });
  }

  // ULT-ready aura: a glowing ring and halo of light around the base, pulsing.
  const aura = new THREE.Group(); aura.visible = false;   // models.js attaches it to the root
  const ringM = new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 8, 40), ringM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; aura.add(ring);
  const pillar = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: auraColor, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
  pillar.scale.set(1.5, 2.4, 1); pillar.position.y = 1.0; aura.add(pillar);
  anims.push((T) => { if (!aura.visible) return; const k = 0.5 + 0.5 * Math.sin(T * 4); ring.scale.setScalar(1 + 0.12 * k); ringM.opacity = 0.45 + 0.45 * k; pillar.material.opacity = 0.25 + 0.25 * k; });

  return { body, aura, auraColor, anim: (T, dt) => { for (const f of anims) f(T, dt); } };
}
