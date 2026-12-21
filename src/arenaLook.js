// Capsule Coliseum — arena looks (v2.11): sky, light, tile palettes, obstacles and surroundings per theme.
// Low-poly and instanced where it matters, so a 12x12 board stays smooth on an iPhone.
import * as THREE from '../vendor/three.module.min.js';
import { obstacleTexture } from './arenaTex.js';

export const LOOKS = {
  coliseum: {
    bg: 'radial-gradient(120% 90% at 50% 18%,#16294a 0%,#0a1224 55%,#050810 100%)',
    hemi: [0xa9cfff, 0x25301f, 2.0], key: [0xffe5c2, 3.0], fill: [0x398cff, 30], rim: [0x8fb0ff, 0.6], fog: null,
    tiles: {}, frame: true, edge: 0xb5d4df, stone: 0x8fa08a
  },
  khemet: {
    bg: 'radial-gradient(120% 95% at 50% 12%,#ff8a3d 0%,#c2341c 28%,#5a1210 62%,#1c0606 100%)',
    // v2.23 moods: warm golden sun, red lava underglow (low fill + red ground bounce), ember haze
    hemi: [0xffb07a, 0x5a1006, 1.55], key: [0xffc066, 3.5], fill: [0xff3a14, 46], fillY: 0.9, rim: [0xff7a3a, 0.9], fog: [0x4a120c, 22, 60], fogExp: [0x5a1a10, 0.0095],
    tiles: { Plains: 0xc89156, Lava: 0x5c0f1e, Forest: 0x7a5a2a, Water: 0x2b4f6a },
    laneGlow: 0xff2a3a, lavaEmissive: 0xd4102a, frame: true, frameColor: 0x2a1a14, baseColor: 0x3a2214, edge: 0xffd2a0, stone: 0xa87b4a,
    floor: 0x6e3c1e
  },
  ashford: {
    bg: 'linear-gradient(180deg,#0d1420 0%,#1d2838 40%,#2a3442 70%,#0b0f16 100%)',
    // cold overcast sky, warm gaslamp fill
    hemi: [0xa4b8d0, 0x1a2230, 1.45], key: [0xc4d2e6, 2.1], fill: [0xffa448, 34], fillY: 2.4, rim: [0x9fc0e8, 0.55], fog: [0x1c2533, 18, 55], fogExp: [0x283240, 0.012],
    tiles: { Plains: 0x5a6170, Ice: 0xa6d6f2, Water: 0x2a4d6e, Forest: 0x3d5a4a, Lava: 0x7a3a2a },
    frame: true, frameColor: 0x2b2f36, baseColor: 0x161a22, edge: 0xcfe6ff, stone: 0x7c8494, floor: 0x262c36
  },
  azurea: {
    bg: 'linear-gradient(180deg,#05060f 0%,#11163a 38%,#2a1f55 66%,#3a2d63 82%,#1a1a2e 100%)',
    // cool moonlight, magenta neon fill, cyan neon rim from behind
    hemi: [0x7a8cff, 0x14102a, 1.25], key: [0xaabeff, 2.5], fill: [0xff4fd8, 36], rim: [0x4fe8ff, 1.7], fog: [0x22204a, 24, 70], fogExp: [0x22204a, 0.0075],
    tiles: { Plains: 0x66708e, Lava: 0x7a3a2a, Ice: 0x9cc8e6, Water: 0x2a4d6e, Forest: 0x3d5a4a },
    frame: false, tileDepth: 0.9, edge: 0x4fe8ff, edgeOpacity: 0.32, stone: 0x8a92aa
  }
};
export const lookOf = (theme) => LOOKS[theme] || LOOKS.coliseum;

const M = (color, roughness = 0.7, metalness = 0.05, emissive = 0x000000, ei = 0.5) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity: ei });
// Same, with a procedural detail map (arenaTex.js) that multiplies the colour.
const MT = (tex, color, roughness = 0.8, metalness = 0.05, emissive = 0x000000, ei = 0.5) => { const m = M(color, roughness, metalness, emissive, ei); m.map = obstacleTexture(tex); return m; };
const cache = new Map();
// Cached across boards; marked so the board teardown never disposes them.
const shared = (k, make) => { if (!cache.has(k)) { const v = make(); if (v && v.userData) v.userData.shared = true; cache.set(k, v); } return cache.get(k); };

function glowTex() {
  return shared('glowTex', () => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  });
}
const glowSprite = (color, sx, sy = sx, opacity = 0.9) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.set(sx, sy, 1); return s;
};

/* ------------------------------ obstacles ------------------------------ */
// Tall (blocks sight): Khemet citadel pillar / statue, Ashford iron gaslamp, Azurea water tower / Gothic spire.
// Short (Hop jumps it): Khemet relic block, Ashford supply crate / rubble, Azurea rooftop AC unit.
// Returns { obj, anim? }. (x, z) only varies the model.
export function buildObstacle(kind, theme, x, z) {
  const g = new THREE.Group(), alt = (x * 7 + z * 3) % 2 === 0;
  let anim = null;
  if (theme === 'khemet') {
    if (kind === 'Pillar') {
      const sand = shared('kh.sand', () => MT('sandstone', 0xe0ae70, 0.85)), obs = shared('kh.obs', () => M(0x1a1220, 0.3, 0.4, 0x3a0a2a, 0.4));
      const gold = shared('kh.gold', () => M(0xffcf6a, 0.3, 0.7, 0x6a3a06, 0.5));
      const base = new THREE.Mesh(shared('g.kh.base', () => new THREE.BoxGeometry(1.05, 0.3, 1.05)), sand); base.position.y = 0.15;
      const col = new THREE.Mesh(shared('g.kh.col', () => new THREE.CylinderGeometry(0.34, 0.4, 1.9, 8)), sand); col.position.y = 1.25;
      const band = new THREE.Mesh(shared('g.kh.band', () => new THREE.CylinderGeometry(0.42, 0.42, 0.12, 8)), gold); band.position.y = 0.75;
      const cap = new THREE.Mesh(alt ? shared('g.kh.cap', () => new THREE.ConeGeometry(0.5, 0.7, 4)) : shared('g.kh.cap2', () => new THREE.BoxGeometry(0.95, 0.28, 0.95)), obs);
      cap.position.y = alt ? 2.55 : 2.34; if (alt) cap.rotation.y = Math.PI / 4;
      const eye = glowSprite(0xff3a5a, 0.55, 0.55, 0.75); eye.position.set(0, 1.5, 0.42);
      g.add(base, col, band, cap, eye);
      const ph = x + z; anim = (t) => { eye.material.opacity = 0.45 + 0.35 * Math.sin(t * 2.2 + ph); };
    } else {
      const stone = shared('kh.relic', () => MT('sandstone', 0xa87442, 0.8)), gold = shared('kh.gold', () => M(0xffcf6a, 0.3, 0.7, 0x6a3a06, 0.5));
      const b = new THREE.Mesh(shared('g.kh.relic', () => new THREE.BoxGeometry(0.82, 0.55, 0.82)), stone); b.position.y = 0.28; b.rotation.y = alt ? 0.2 : -0.15;
      const trim = new THREE.Mesh(shared('g.kh.trim', () => new THREE.BoxGeometry(0.86, 0.08, 0.86)), gold); trim.position.y = 0.5; trim.rotation.y = b.rotation.y;
      const glyph = glowSprite(0xffb347, 0.4, 0.4, 0.6); glyph.position.set(0, 0.3, 0.45);
      g.add(b, trim, glyph);
    }
  } else if (theme === 'ashford') {
    if (kind === 'Pillar') {
      const iron = shared('as.iron', () => MT('iron', 0x2a3038, 0.45, 0.7));
      const post = new THREE.Mesh(shared('g.as.post', () => new THREE.CylinderGeometry(0.07, 0.11, 2.3, 6)), iron); post.position.y = 1.15;
      const foot = new THREE.Mesh(shared('g.as.foot', () => new THREE.CylinderGeometry(0.22, 0.28, 0.3, 6)), iron); foot.position.y = 0.15;
      const arm = new THREE.Mesh(shared('g.as.arm', () => new THREE.BoxGeometry(0.5, 0.05, 0.05)), iron); arm.position.set(0.16, 2.2, 0);
      const lamp = new THREE.Mesh(shared('g.as.lamp', () => new THREE.BoxGeometry(0.24, 0.32, 0.24)), shared('as.lampm', () => M(0xffd59a, 0.2, 0.1, 0xffb050, 1.8)));
      lamp.position.set(0.36, 2.0, 0);
      const halo = glowSprite(0xff9a3a, 1.6, 1.6, 0.75); halo.position.set(0.36, 2.0, 0);
      const pool = new THREE.Mesh(shared('g.as.pool', () => new THREE.CircleGeometry(0.75, 16)), shared('as.poolm', () => new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xffa040, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })));
      pool.rotation.x = -Math.PI / 2; pool.position.set(0.2, 0.035, 0);
      g.add(post, foot, arm, lamp, halo, pool);
      g.rotation.y = alt ? 0 : Math.PI;
      const ph = x * 1.3 + z; anim = (t) => { halo.material.opacity = 0.6 + 0.12 * Math.sin(t * 9 + ph) * Math.sin(t * 3.1 + ph); };
    } else if (alt) {
      const wood = shared('as.wood', () => MT('wood', 0x7a5530, 0.85)), band = shared('as.band', () => M(0x2a2a2e, 0.5, 0.6));
      const b = new THREE.Mesh(shared('g.as.crate', () => new THREE.BoxGeometry(0.78, 0.62, 0.78)), wood); b.position.y = 0.31; b.rotation.y = 0.25;
      const s1 = new THREE.Mesh(shared('g.as.strap', () => new THREE.BoxGeometry(0.82, 0.07, 0.82)), band); s1.position.y = 0.48; s1.rotation.y = 0.25;
      const snow = new THREE.Mesh(shared('g.as.snowcap', () => new THREE.BoxGeometry(0.7, 0.06, 0.7)), shared('as.snow', () => M(0xeef6ff, 0.9))); snow.position.y = 0.65; snow.rotation.y = 0.25;
      g.add(b, s1, snow);
    } else {
      const brick = shared('as.brick', () => MT('brick', 0x7a5248, 0.9));
      for (let i = 0; i < 5; i++) {
        const r = new THREE.Mesh(shared('g.as.rub', () => new THREE.DodecahedronGeometry(0.24, 0)), brick);
        r.position.set(Math.cos(i * 1.3) * 0.22, 0.16 + (i === 4 ? 0.22 : 0), Math.sin(i * 1.3) * 0.22); r.rotation.set(i, i * 2, 0); g.add(r);
      }
    }
  } else if (theme === 'azurea') {
    if (kind === 'Pillar') {
      if (alt) {   // water tower
        const wood = shared('az.wood', () => MT('wood', 0x6a4430, 0.8)), iron = shared('az.iron', () => MT('iron', 0x3a3f4e, 0.42, 0.75));
        for (const [lx, lz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
          const leg = new THREE.Mesh(shared('g.az.leg', () => new THREE.CylinderGeometry(0.04, 0.04, 1.0, 4)), iron); leg.position.set(lx, 0.5, lz); g.add(leg);
        }
        const tank = new THREE.Mesh(shared('g.az.tank', () => new THREE.CylinderGeometry(0.48, 0.48, 1.0, 10)), wood); tank.position.y = 1.5;
        const roof = new THREE.Mesh(shared('g.az.troof', () => new THREE.ConeGeometry(0.55, 0.5, 10)), iron); roof.position.y = 2.25;
        const beacon = glowSprite(0x4fe8ff, 0.5, 0.5, 0.9); beacon.position.y = 2.62;
        g.add(tank, roof, beacon);
        const ph = x + z * 2; anim = (t) => { const k = 0.5 + 0.5 * Math.sin(t * 2 + ph); beacon.material.opacity = 0.35 + 0.6 * k; beacon.scale.setScalar(0.4 + 0.25 * k); };
      } else {     // Gothic spire
        const stone = shared('az.stone', () => MT('slate', 0x464c66, 0.6, 0.2));
        const b = new THREE.Mesh(shared('g.az.sbase', () => new THREE.BoxGeometry(0.8, 1.2, 0.8)), stone); b.position.y = 0.6;
        const sp = new THREE.Mesh(shared('g.az.spire', () => new THREE.ConeGeometry(0.42, 1.6, 4)), stone); sp.position.y = 2.0; sp.rotation.y = Math.PI / 4;
        const win = new THREE.Mesh(shared('g.az.win', () => new THREE.PlaneGeometry(0.22, 0.42)), shared('az.winm', () => new THREE.MeshBasicMaterial({ color: 0xffd07a })));
        win.position.set(0, 0.75, 0.41);
        const beacon = glowSprite(0xff4040, 0.45, 0.45, 0.9); beacon.position.y = 2.85;
        g.add(b, sp, win, beacon);
        const ph = x * 2 + z; anim = (t) => { beacon.material.opacity = (Math.sin(t * 2.4 + ph) > 0.2) ? 0.95 : 0.15; };
      }
    } else {       // rooftop AC unit
      const metal = shared('az.ac', () => MT('metal', 0x99a2b6, 0.38, 0.75)), dark = shared('az.acd', () => M(0x1e222c, 0.6, 0.4));
      const b = new THREE.Mesh(shared('g.az.acb', () => new THREE.BoxGeometry(0.85, 0.5, 0.7)), metal); b.position.y = 0.25;
      const fan = new THREE.Mesh(shared('g.az.fan', () => new THREE.CylinderGeometry(0.24, 0.24, 0.04, 12)), dark); fan.position.y = 0.52;
      const blade = new THREE.Mesh(shared('g.az.blade', () => new THREE.BoxGeometry(0.42, 0.02, 0.06)), metal); blade.position.y = 0.55;
      g.add(b, fan, blade);
      anim = (t) => { blade.rotation.y = t * 6; };
    }
  } else {   // coliseum fallback (not used by the classic maps)
    const stone = shared('co.stone', () => M(0x5a6a80, 0.8));
    const m = new THREE.Mesh(kind === 'Pillar' ? shared('g.co.p', () => new THREE.CylinderGeometry(0.35, 0.4, 2, 8)) : shared('g.co.c', () => new THREE.BoxGeometry(0.8, 0.5, 0.8)), stone);
    m.position.y = kind === 'Pillar' ? 1 : 0.25; g.add(m);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { obj: g, anim };
}

/* ------------------------------ surroundings ------------------------------ */
function seeded(n) { let a = n; return () => { a = (a * 1664525 + 1013904223) | 0; return ((a >>> 0) / 4294967296); }; }

// Falling / drifting particles: one Points object, updated on the CPU (a few hundred points).
function particles(n, color, size, spread, height, step, opacity = 0.8, additive = true) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n), rnd = seeded(n * 13 + 5);
  for (let i = 0; i < n; i++) { const a = rnd() * 6.28, r = rnd() * spread; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = rnd() * height; pos[i * 3 + 2] = Math.sin(a) * r; seed[i] = rnd() * 6.28; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTex(), color, size, transparent: true, opacity, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  const anim = (t) => { const a = geo.attributes.position.array; for (let i = 0; i < n; i++) step(a, i, t, seed[i], height); geo.attributes.position.needsUpdate = true; };
  return { pts, anim };
}

// Instanced boxes (buildings, walls): one draw call.
function boxes(list, material) {
  const inst = new THREE.InstancedMesh(shared('g.unitbox', () => new THREE.BoxGeometry(1, 1, 1)), material, list.length);
  const d = new THREE.Object3D();
  list.forEach((b, i) => { d.position.set(b.x, b.y, b.z); d.rotation.set(0, b.r || 0, 0); d.scale.set(b.w, b.h, b.d); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); });
  return inst;
}

// v2.47: city blocks may turn see-through (seeThrough.js) when they hide a piece
const occInst = (inst) => { inst.userData.occInst = true; return inst; };

// Lit windows as one instanced plane mesh facing the board.
function windows(list, color) {
  const inst = new THREE.InstancedMesh(shared('g.win', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 }), list.length);
  const d = new THREE.Object3D();
  list.forEach((w, i) => { d.position.set(w.x, w.y, w.z); d.lookAt(0, w.y, 0); d.scale.set(w.s, w.s * 1.4, 1); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); });
  return inst;
}

// Theme dressing around a board of `size` tiles (tile size ts). Coliseum uses models.buildArena instead.
export function buildSurroundings(theme, size, ts) {
  const group = new THREE.Group(), anim = [], half = size * ts / 2, rnd = seeded(size * 31 + theme.length);
  const look = lookOf(theme);
  if (theme === 'khemet') {
    const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M(look.floor, 0.95)); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.55; floor.receiveShadow = true; group.add(floor);
    // dunes
    const dune = M(0x5e2c16, 1);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + rnd() * 0.3, R = half + 15 + rnd() * 12; const d = new THREE.Mesh(shared('g.dune', () => new THREE.SphereGeometry(1, 14, 6, 0, 6.28, 0, 1.2)), dune); d.position.set(Math.cos(a) * R, -0.7, Math.sin(a) * R); d.scale.set(5 + rnd() * 4, 0.8 + rnd() * 1.0, 3 + rnd() * 3); d.rotation.y = a; group.add(d); }
    // citadel obelisks around the arena with molten braziers
    const sand = MT('sandstone', 0xd49c60, 0.85), obsid = M(0x1a1220, 0.3, 0.4, 0x3a0a2a, 0.4), R = half + 3.4;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.28 + 0.26, o = new THREE.Group(); o.position.set(Math.cos(a) * R, -0.5, Math.sin(a) * R);
      const col = new THREE.Mesh(shared('g.kh.ob', () => new THREE.BoxGeometry(0.7, 3.4, 0.7)), sand); col.position.y = 1.7; col.castShadow = true;
      const tip = new THREE.Mesh(shared('g.kh.tip', () => new THREE.ConeGeometry(0.55, 0.9, 4)), obsid); tip.position.y = 3.85; tip.rotation.y = Math.PI / 4;
      const flame = glowSprite(i % 2 ? 0xff5a1a : 0xff2a4a, 1.4, 1.9); flame.position.y = 4.6;
      const core = glowSprite(0xffe2a0, 0.55, 0.8, 1); core.position.y = 4.45;
      o.add(col, tip, flame, core); o.userData.occ = true; group.add(o);
      const ph = i * 1.7; anim.push((t) => { const k = 1 + Math.sin(t * 7 + ph) * 0.08 + Math.sin(t * 13 + ph) * 0.05; flame.scale.set(1.4 * k, 1.9 * k, 1); core.material.opacity = 0.75 + 0.25 * Math.sin(t * 11 + ph); });
    }
    // distant pyramids
    for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(shared('g.pyr', () => new THREE.ConeGeometry(1, 1, 4)), M(0x5a2a18, 1)); const a = 3.6 + i * 0.7; p.position.set(Math.cos(a) * 38, 4, Math.sin(a) * 38); p.scale.set(9 + i * 3, 10 + i * 3, 9 + i * 3); p.rotation.y = Math.PI / 4; group.add(p); }
    // embers rising + sand-ash drifting sideways
    const em = particles(90, 0xff8a3a, 0.18, half + 6, 7, (a, i, t, s, h) => { let y = a[i * 3 + 1] + 0.012 + Math.sin(t + s) * 0.002; if (y > h) y = 0; a[i * 3 + 1] = y; a[i * 3] += Math.sin(t * 0.6 + s) * 0.003; });
    const ash = particles(110, 0xd9b48a, 0.12, half + 8, 6, (a, i, t, s, h) => { a[i * 3] += 0.018 + Math.sin(t * 0.7 + s) * 0.004; a[i * 3 + 1] -= 0.004; if (a[i * 3] > half + 8) a[i * 3] = -(half + 8); if (a[i * 3 + 1] < 0) a[i * 3 + 1] = h; }, 0.5, false);
    group.add(em.pts, ash.pts); anim.push(em.anim, ash.anim);
  } else if (theme === 'ashford') {
    const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M(look.floor, 0.95)); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.55; floor.receiveShadow = true; group.add(floor);
    const snowFloor = new THREE.Mesh(new THREE.RingGeometry(half + 1.2, half + 7, 40), M(0xdfe8f2, 1)); snowFloor.rotation.x = -Math.PI / 2; snowFloor.position.y = -0.52; group.add(snowFloor);
    // brick terraces and factories around the square
    const blds = [], wins = [];
    const ring = (R, count, hMin, hMax) => {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * 6.28 + rnd() * 0.1, h = hMin + rnd() * (hMax - hMin), w = 2.2 + rnd() * 1.8;
        const x = Math.cos(a) * R, z = Math.sin(a) * R;
        blds.push({ x, y: h / 2 - 0.5, z, w, h, d: 2.4, r: -a + Math.PI / 2 });
        for (let k = 0; k < 4; k++) if (rnd() < 0.55) { const wy = 0.6 + rnd() * (h - 1.2); const off = (rnd() - 0.5) * w * 0.7; wins.push({ x: x - Math.cos(a) * 1.22 + Math.sin(a) * off, y: wy, z: z - Math.sin(a) * 1.22 - Math.cos(a) * off, s: 0.28 }); }
      }
    };
    ring(half + 5.5, 18, 3, 7); ring(half + 11, 22, 6, 12);
    group.add(occInst(boxes(blds, M(0x3a2a2a, 0.95))), windows(wins, 0xffc070));
    // smokestacks with smog puffs
    const brick = M(0x4a3030, 0.9);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + 0.4, R = half + 12, st = new THREE.Mesh(shared('g.stack', () => new THREE.CylinderGeometry(0.5, 0.7, 12, 8)), brick);
      st.position.set(Math.cos(a) * R, 5.5, Math.sin(a) * R); st.userData.occ = true; group.add(st);
      const puff = glowSprite(0x4a5060, 6, 4, 0.35); puff.material.blending = THREE.NormalBlending; puff.position.set(st.position.x, 12.5, st.position.z); group.add(puff);
      const ph = i; anim.push((t) => { puff.position.y = 12.5 + ((t * 0.4 + ph) % 3); puff.material.opacity = 0.35 * (1 - ((t * 0.4 + ph) % 3) / 3); });
    }
    // perimeter gaslamps (glow only, no extra real lights)
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.39, R = half + 2.2; const s = glowSprite(0xff9a3a, 1.7, 1.7, 0.6); s.position.set(Math.cos(a) * R, 2.3, Math.sin(a) * R); group.add(s);
      const post = new THREE.Mesh(shared('g.as.post2', () => new THREE.CylinderGeometry(0.06, 0.09, 2.8, 6)), M(0x15181d, 0.5, 0.6)); post.position.set(s.position.x, 0.9, s.position.z); post.userData.occ = true; group.add(post); }
    // heavy snowfall through the smog
    const snow = particles(200, 0xffffff, 0.14, half + 7, 9, (a, i, t, s, h) => { let y = a[i * 3 + 1] - 0.022 - (s % 1) * 0.01; if (y < -0.4) y = h; a[i * 3 + 1] = y; a[i * 3] += Math.sin(t * 1.3 + s) * 0.006; a[i * 3 + 2] += Math.cos(t * 1.1 + s) * 0.004; }, 0.85, false);
    group.add(snow.pts); anim.push(snow.anim);
  } else if (theme === 'azurea') {
    // cloud sea far below the rooftops
    const cloudMat = new THREE.MeshBasicMaterial({ map: glowTex(), color: 0xa8a8ee, transparent: true, opacity: 0.6, depthWrite: false });
    // a soft glow layer right under the rooftops, so every gap reads as a drop into bright cloud
    const under = new THREE.Mesh(new THREE.PlaneGeometry(size * ts + 8, size * ts + 8), new THREE.MeshBasicMaterial({ color: 0x5a5aa8, transparent: true, opacity: 0.85, depthWrite: false }));
    under.rotation.x = -Math.PI / 2; under.position.y = -2.6; group.add(under);
    const clouds = [];
    for (let i = 0; i < 26; i++) {
      const c = new THREE.Mesh(shared('g.cloud', () => new THREE.PlaneGeometry(1, 1)), cloudMat);
      c.rotation.x = -Math.PI / 2; const a = rnd() * 6.28, R = rnd() * (half + 18);
      c.position.set(Math.cos(a) * R, -2.0 - rnd() * 2.5, Math.sin(a) * R); c.scale.set(10 + rnd() * 10, 6 + rnd() * 6, 1); group.add(c); clouds.push([c, rnd() * 6]);
    }
    anim.push((t) => { for (const [c, s] of clouds) { c.position.x += 0.004; if (c.position.x > half + 22) c.position.x = -(half + 22); } });
    // skyscraper silhouettes with lit windows and Gothic tops
    const blds = [], wins = [], spires = [];
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * 6.28 + rnd() * 0.12, R = half + 6 + rnd() * 12, h = 8 + rnd() * 16, w = 2 + rnd() * 2.2;
      const x = Math.cos(a) * R, z = Math.sin(a) * R, y0 = -8;
      blds.push({ x, y: y0 + h / 2, z, w, h, d: w, r: -a });
      spires.push({ x, y: y0 + h + 1.2, z, w: w * 0.35, h: 2.4, d: w * 0.35, r: -a + 0.785 });
      for (let k = 0; k < 6; k++) if (rnd() < 0.6) wins.push({ x: x - Math.cos(a) * (w / 2 + 0.02) + Math.sin(a) * (rnd() - 0.5) * w * 0.7, y: y0 + 1 + rnd() * (h - 2), z: z - Math.sin(a) * (w / 2 + 0.02) - Math.cos(a) * (rnd() - 0.5) * w * 0.7, s: 0.3 });
    }
    const neon = wins.filter((w, i) => i % 3 === 0), cool = wins.filter((w, i) => i % 3 !== 0);
    group.add(occInst(boxes(blds, M(0x161a2c, 0.7, 0.3))), occInst(boxes(spires, M(0x22263a, 0.6, 0.3))), windows(cool, 0x7fe8ff), windows(neon, 0xff5ad8));
    // city bokeh: big soft neon dots drifting slowly around the rooftops (one draw call per colour)
    for (const [col, n0] of [[0x4fe8ff, 22], [0xff5ad8, 18]]) {
      const b = particles(n0, col, 0.9, half + 9, 6, (a, i, t, s) => { a[i * 3 + 1] = 0.5 + ((s * 7 + t * 0.12) % 1) * 6; a[i * 3] += Math.sin(t * 0.2 + s) * 0.004; }, 0.22);
      group.add(b.pts); anim.push(b.anim);
    }
    // stars
    const n = 160, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = rnd() * 6.28, e = 0.25 + rnd() * 1.1, R = 90; pos[i * 3] = Math.cos(a) * Math.cos(e) * R; pos[i * 3 + 1] = Math.sin(e) * R; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * R; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe6ff, size: 0.5, sizeAttenuation: true, transparent: true, opacity: 0.8, depthWrite: false })); group.add(stars);
    // city fog wisps drifting between the roofs
    const fogp = particles(60, 0x8a8ad8, 1.6, half + 4, 2, (a, i, t, s) => { a[i * 3] += 0.006; if (a[i * 3] > half + 4) a[i * 3] = -(half + 4); a[i * 3 + 1] = -1.2 + Math.sin(t * 0.3 + s) * 0.4; }, 0.12, false);
    group.add(fogp.pts); anim.push(fogp.anim);
  }
  return { group, anim };
}
