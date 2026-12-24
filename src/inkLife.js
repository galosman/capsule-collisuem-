// Living things (v2.95, Justin's sheet: crow, calico cat, paper lantern, banner, four drawn frames each). They give the
// painted scenery (inkScenery.js) some life: crows circle a place and scatter when somebody uses an ULT, cats stroll
// around, lanterns swing on the walls, banners wave in the colours of the place. Ink style only.
//  - One draw call per place. Everything uses the scenery's `guard`: a crow or banner that would hide the board or a
//    street fades out. Cats in the cities do walk on the streets, but they are knee-high and run from you.
//  - Art: tools/ink-art/life.py cuts the sheet into assets/ink/life.webp (4 x 4 cells, one loop per row).
// Another place: a line in ARENA_LIFE (battle maps, by theme) or ZONE_LIFE (cities, by zone id).
import * as THREE from '../vendor/three.module.min.js';
import { VERT, FOG_GLSL, fogUniforms, seeded, withSheet } from './inkScenery.js';
import { findPath } from './hubZones.js';

// Banner colours: stripe and cloth. Never two stripes on white, or red / yellow / red and the like: no real flags.
const FLAG = {
  dojo: [0x2e4a38, 0xc85a40], khemet: [0x1c746c, 0xe6b25a], ashford: [0x6a2630, 0x9fb0c4], therma: [0xff70c8, 0x5a3a8c],
  south: [0x3a3430, 0xb8904e], aethel: [0x2c6e62, 0xd8ccA0], ruins: [0x3c4448, 0x8c8a80], market: [0x8a2f6a, 0xc49a4a], square: [0xb8553a, 0xe8c070]
};
// crows = how many circle; cats = how many walk along the edges in `walk` (n s w e); flags = how many banners.
export const ARENA_LIFE = {
  coliseum: { crows: 5, cats: 1, walk: 'nsw', flags: 4, flag: FLAG.dojo, ground: -0.48 },
  khemet: { crows: 5, cats: 1, walk: 'nsw', flags: 4, flag: FLAG.khemet, ground: -0.5 },
  ashford: { crows: 7, cats: 1, walk: 'nsw', flags: 3, flag: FLAG.ashford, ground: -0.48 },
  azurea: { crows: 5, flag: FLAG.therma, ground: -2.4 },
  south: { crows: 7, cats: 2, walk: 'nsw', flags: 3, flag: FLAG.south, ground: -0.48 },
  aethel: { crows: 4, flag: FLAG.aethel, ground: -0.48 },
  aethelRed: { crows: 7, flag: FLAG.ruins, ground: -0.48 },
  aethelRuins: { crows: 8, flag: FLAG.ruins, ground: -0.48 }
};
// lanterns = how many hang on house walls that face a street; crows circle over the empty side of the city.
export const ZONE_LIFE = {
  square: { cats: 3, flags: 6, flag: FLAG.square },
  ashford: { crows: 4, cats: 2, flags: 3, flag: FLAG.ashford },
  khemet: { crows: 4, cats: 3, flags: 5, flag: FLAG.khemet },
  therma: { crows: 3, cats: 3, flags: 4, flag: FLAG.therma, lanterns: 7 },
  south: { crows: 5, cats: 3, flags: 3, flag: FLAG.south },
  market: { cats: 2, lanterns: 9, flag: FLAG.market },
  aethel: { crows: 4, cats: 3, flag: FLAG.aethel },
  aethelRuins: { crows: 6, flag: FLAG.ruins }
};

export const LOOPS = { crow: { row: 0, seq: [0, 3, 1, 2, 1, 3], fps: 11 }, cat: { row: 1, seq: [0, 1, 2, 3], fps: 6 }, lantern: { row: 2, seq: [0, 1, 3, 2, 3, 1], fps: 3.2 }, flag: { row: 3, seq: [0, 1, 2, 3], fps: 5 } };
const ANCHOR = { crow: [0.5, 0.5], cat: [0.5, 0.035], lantern: [0.5, 0.98], flag: [0.15, 0.015] };   // the point of the cell that sits on the thing's position
const FRAG = `
uniform sampler2D uMap; uniform vec3 uStripe, uCloth; varying vec2 vUv; varying vec4 vLook; varying float vFog;
${FOG_GLSL.decl}
void main() {
  vec4 t = texture2D(uMap, vUv); float a = t.a * vLook.a; if (a < 0.02) discard; vec3 col = t.rgb;
  if (vUv.y < 0.25) {   // banner row: the blue becomes the stripes, the pale cloth takes the cloth colour
    float l = dot(col, vec3(0.3, 0.55, 0.15)), blue = smoothstep(0.02, 0.09, col.b - col.r) * smoothstep(0.02, 0.08, l), pale = smoothstep(0.3, 0.55, l) * (1.0 - blue);
    col = mix(col, uStripe * clamp(l * 6.0, 0.25, 1.5), blue); col = mix(col, uCloth * clamp(l * 1.15, 0.0, 1.1), pale);
  }
  if (vUv.y > 0.75) col = vec3(dot(col, vec3(0.33)));   // crows are black, not blue
  col *= vLook.rgb;
  ${FOG_GLSL.mix}
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;

// `list` = things {kind, x, y, z, size, step(dt, t, me)}; a step moves its thing and may set hide / frame / vx / vz.
function flock(list, rect, flag, tint) {
  const n = list.length, g = new THREE.InstancedBufferGeometry(), at = {}, col = new THREE.Color(tint);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  for (const [k, w] of Object.entries({ iPos: 3, iUv: 4, iSize: 4, iLook: 4, iGuard: 1 })) { at[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * w), w); at[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at[k]); }
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, defines: { SOFT: '0.9' }, uniforms: { uMap: { value: null }, uTime: { value: 0 }, uRect: { value: new THREE.Vector4(rect[0], rect[1], 0, 0) }, uStripe: { value: new THREE.Color(flag[0]) }, uCloth: { value: new THREE.Color(flag[1]) }, ...fogUniforms() }, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.raycast = () => {}; mesh.userData.inked = true; mesh.userData.life = list; mesh.name = 'inkLife';
  let last = 0; const right = new THREE.Vector3(), up = new THREE.Vector3();
  mesh.onBeforeRender = (r, s, cam) => {
    const now = performance.now() / 1000, dt = Math.min(0.05, now - last); last = now;
    right.setFromMatrixColumn(cam.matrixWorld, 0).setY(0).normalize(); up.setFromMatrixColumn(cam.matrixWorld, 1).lerp(up.clone().set(0, 1, 0), 0.58).normalize();   // the same lean as in VERT
    list.forEach((p, i) => {
      p.step(dt, now, mesh.userData.me ? mesh.userData.me() : null, cam);
      const L = LOOPS[p.kind], [ax, ay] = ANCHOR[p.kind], f = p.frame !== undefined && p.frame !== null ? p.frame : L.seq[Math.floor((now + p.seed * 9) * L.fps * (p.rate || 1)) % L.seq.length], S = p.size;
      const side = (p.vx || 0) * right.x + (p.vz || 0) * right.z; if (Math.abs(side) > 0.12) p.left = side < 0;   // both walk and fly to the right in the drawing
      const u0 = (f * 256 + 1) / 1024, u1 = (f * 256 + 255) / 1024, v0 = 1 - (L.row * 256 + 1) / 1024, v1 = 1 - (L.row * 256 + 255) / 1024, dx = (0.5 - (p.left ? 1 - ax : ax)) * S;
      at.iPos.array.set([p.x + right.x * dx - up.x * ay * S, p.y - up.y * ay * S, p.z + right.z * dx - up.z * ay * S], i * 3); at.iUv.array.set(p.left ? [u1, v0, u0, v1] : [u0, v0, u1, v1], i * 4);
      at.iSize.array.set([S, p.hide ? 0 : S, 0, S * 0.3], i * 4); at.iLook.array.set([col.r * (p.shade || 1), col.g * (p.shade || 1), col.b * (p.shade || 1), p.a === undefined ? 1 : p.a], i * 4); at.iGuard.array[i] = p.free ? 0 : 1;
    });
    for (const k of Object.keys(at)) at[k].needsUpdate = true;
  };
  withSheet('assets/ink/life.webp', (t) => { m.uniforms.uMap.value = t; mesh.visible = true; });
  return mesh;
}

/* ------------------------------ behaviour (pure, tested) ------------------------------ */
// A crow on a wobbly circle around c. scatter(dir) = off it goes, away from the board, and it drifts back a few seconds later.
export function crow(rnd, c, R, y, size) {
  const p = { kind: 'crow', shade: 0.4, seed: rnd(), size, a0: rnd() * 6.283, w: (0.16 + rnd() * 0.1), R: R * (0.9 + rnd() * 0.25), h: y * (0.8 + rnd() * 0.5), flee: 0, x: 0, y: 0, z: 0 };
  const seat = (t) => { const a = p.a0 + p.w * t, r = p.R + Math.sin(t * 0.5 + p.seed * 20) * R * 0.06; return [c[0] + Math.cos(a) * r, c[1] + p.h + Math.sin(t * 0.8 + p.seed * 30) * 0.4, c[2] + Math.sin(a) * r]; };
  p.step = (dt, t) => {
    if (p.flee > 0) {
      p.flee -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 + dt * 0.5; p.vz *= 1 + dt * 0.5; p.rate = 1.7; p.frame = null; p.a = Math.min(1, p.flee / 0.7); p.hide = p.flee < 0.05;
      if (p.flee <= 0) p.back = 3 + p.seed * 2.5; return;
    }
    if (p.back > 0) { p.back -= dt; p.hide = true; if (p.back > 0) return; p.a = 0; }
    p.hide = false; p.a = Math.min(1, (p.a === undefined ? 1 : p.a) + dt * 0.5); p.rate = 0.75;
    p.frame = (t * 0.23 + p.seed * 7) % 1 > 0.72 ? 3 : null;   // a short glide now and then
    const [x, y1, z] = seat(t); p.vx = -Math.sin(p.a0 + p.w * t); p.vz = Math.cos(p.a0 + p.w * t); p.x = x; p.y = y1; p.z = z;
  };
  p.scatter = (dir, half) => {   // dir = angle you look towards; the ones you can't see take off from the edge over there
    if (p.flee > 0) return; const here = Math.cos(Math.atan2(p.z, p.x) - dir) > 0.5 && !p.hide, a = here ? Math.atan2(p.z, p.x) : dir + (p.seed - 0.5) * 1.9, r = half * 1.15 + 1 + p.seed * 2.4;
    if (!here) { p.x = Math.cos(a) * r; p.z = Math.sin(a) * r; p.y = c[1] + 0.4 + p.seed * 0.8; }
    const b = a + (p.seed - 0.5) * 1.6, v = 2.6 + p.seed * 1.8; p.vx = Math.cos(b) * v; p.vz = Math.sin(b) * v; p.vy = 2.2 + p.seed * 1.6; p.flee = 2.6; p.back = 0; p.hide = false;
  };
  return p;
}
// Up and down one side of the board, with stops.
export function edgeCat(rnd, half, side, ground) {
  const p = { kind: 'cat', free: true, seed: rnd(), size: 1.2, x: 0, y: ground, z: 0, s: (rnd() - 0.5) * half, dir: rnd() < 0.5 ? 1 : -1, stop: 0 }, off = (half + 1.25) * (side === 'n' || side === 'w' ? -1 : 1), v = 0.85, ns = side === 'n' || side === 's';
  p.step = (dt) => {
    if (p.stop > 0) { p.stop -= dt; p.frame = 0; }
    else { p.frame = null; p.s += p.dir * v * dt; if (Math.abs(p.s) > half + 0.8) { p.s = Math.sign(p.s) * (half + 0.8); p.dir *= -1; p.stop = 1.5 + rnd() * 3; } else if (rnd() < dt * 0.09) p.stop = 1 + rnd() * 3; }
    p.x = ns ? p.s : off; p.z = ns ? off : p.s; p.vx = ns ? p.dir : 0; p.vz = ns ? 0 : p.dir;
  };
  return p;
}
// Through the streets from corner to corner; bolts when you come close.
export function streetCat(rnd, grid, spots, W, H) {
  const pick = () => spots[Math.floor(rnd() * spots.length)], s = pick(), p = { kind: 'cat', free: true, seed: rnd(), size: 0.8, cx: s[0] + 0.5, cz: s[1] + 0.5, x: 0, y: 0.02, z: 0, path: null, stop: rnd() * 3, scared: 0 };
  p.step = (dt, t, me) => {
    p.scared = Math.max(0, p.scared - dt);
    if (me && !p.scared && Math.hypot(me.x - p.cx, me.z - p.cz) < 1.5) {
      p.scared = 2.5; p.stop = 0; const far = [pick(), pick(), pick(), pick(), pick()].sort((a, b) => Math.hypot(b[0] - me.x, b[1] - me.z) - Math.hypot(a[0] - me.x, a[1] - me.z))[1]; p.path = route(far);
    }
    if (p.stop > 0) { p.stop -= dt; p.frame = 0; if (p.stop <= 0) p.path = route(pick()); }
    else if (!p.path || !p.path.length) { p.path = null; p.stop = 1.5 + rnd() * 4; }
    else {
      const [nx, nz] = p.path[0], dx = nx - p.cx, dz = nz - p.cz, d = Math.hypot(dx, dz), v = (p.scared ? 3.4 : 0.9) * dt; p.frame = null; p.rate = p.scared ? 2 : 1; p.vx = dx / (d || 1); p.vz = dz / (d || 1);
      if (d <= v) { p.cx = nx; p.cz = nz; p.path.shift(); } else { p.cx += p.vx * v; p.cz += p.vz * v; }
    }
    p.x = p.cx - W / 2; p.z = p.cz - H / 2;
  };
  const route = (to) => { const r = findPath(grid, { x: Math.floor(p.cx), z: Math.floor(p.cz) }, { x: to[0], z: to[1] }, 1500); return r ? r.map((q) => [q.x + (q.x % 1 ? 0 : 0.5), q.z + (q.z % 1 ? 0 : 0.5)]) : null; };
  return p;
}
const still = (kind, x, y, z, size, seed) => ({ kind, x, y, z, size, seed, step() {} });
// House walls with a street right below them, spread out along the rows.
export function wallSpots(grid, walk, n) {
  const all = []; for (let z = 1; z < grid.length; z++) for (let x = 2; x < grid[z].length - 1; x++) if (grid[z - 1][x] === '#' && walk(grid[z][x])) all.push([x + 0.5, z + 0.12]);
  const k = Math.max(1, all.length / n); return Array.from({ length: Math.min(n, all.length) }, (_, i) => all[Math.floor(i * k + k / 2)]);
}

/* ------------------------------ places ------------------------------ */
export function arenaLife(theme, half) {
  const D = ARENA_LIFE[theme]; if (!D) return null; const rnd = seeded(theme.length * 77 + Math.round(half * 3)), list = [];
  for (let i = 0; i < (D.crows || 0); i++) list.push(crow(rnd, [0, 0, 0], half * 1.1 + 2.6, 3, 2));
  for (let i = 0; i < (D.cats || 0); i++) list.push(edgeCat(rnd, half, D.walk[(i + theme.length) % D.walk.length], D.ground));
  for (let i = 0; i < (D.flags || 0); i++) { const k = half + 1.7, [x, z] = [[-k, -k * 0.55], [k * 0.45, -k], [-k * 0.6, k + 1.6], [-k, k * 0.5]][i]; list.push(still('flag', x, D.ground, z, 3, rnd())); }
  if (!list.length) return null;
  const m = flock(list, [half + 0.35, half + 0.35], D.flag, 0xffffff);
  m.userData.scatter = (cam) => { const d = cam.getWorldDirection(new THREE.Vector3()), a = Math.atan2(d.z, d.x); for (const p of list) if (p.scatter) p.scatter(a, half); };
  return m;
}
// me = () => the player's cell position, so the cats can run.
export function zoneLife(zone, grid, walk, me, tint = 0xffffff) {
  const D = ZONE_LIFE[zone.id]; if (!D) return null; const W = zone.w, H = zone.h, rnd = seeded(zone.id.length * 41 + H), list = [];
  for (let i = 0; i < (D.crows || 0); i++) { const s = i % 2; list.push(crow(rnd, s ? [W / 2 + 5.5, 0, H * 0.12] : [-W * 0.12, 0, H / 2 + 5.5], 3.2, 2.4, 1.6)); }
  if (D.cats) {
    const s = zone.spawn, spots = [], q = [[Math.floor(s.x), Math.floor(s.z)]], seen = new Set([q[0].join()]);   // streets you can reach
    for (const [x, z] of q) { spots.push([x, z]); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = [x + a, z + b], c = grid[k[1]] && grid[k[1]][k[0]]; if (c && walk(c) && c !== 'S' && !seen.has(k.join())) { seen.add(k.join()); q.push(k); } } }
    for (let i = 0; i < D.cats; i++) list.push(streetCat(rnd, grid, spots, W, H));
  }
  const X = W / 2 + 2.9, Z = H / 2 + 2.9; for (let i = 0; i < (D.flags || 0); i++) { const u = (Math.floor(i / 2) + 0.6 + rnd() * 0.25) / Math.ceil(D.flags / 2) - 0.5; list.push(i % 2 ? still('flag', X, 0, u * H, 2.7, rnd()) : still('flag', u * W, 0, Z, 2.7, rnd())); }
  for (const [x, z] of D.lanterns ? wallSpots(grid, walk, D.lanterns) : []) list.push({ ...still('lantern', x - W / 2, 2.7, z - H / 2, 1.25, rnd()), free: true });
  if (!list.length) return null; const m = flock(list, [W / 2 + 0.1, H / 2 + 0.1], D.flag, tint); m.userData.me = me; return m;
}
