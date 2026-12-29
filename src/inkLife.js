// Living things (v2.95, Justin's sheet: crow, calico cat, paper lantern, banner, four drawn frames each). They give the
// painted scenery (inkScenery.js) some life: crows circle a place and scatter when somebody uses an ULT, cats stroll
// around, lanterns swing on the walls, banners wave in the colours of the place. Ink style only.
//  - One draw call per place. Everything uses the scenery's `guard`: a crow or banner that would hide the board or a
//    street fades out. Cats in the cities do walk on the streets, but they are knee-high and run from you.
//  - v2.178 (Justin's second sheet): crows also SIT (on the ground, on banner poles, in the streets) and take off on an ULT or
//    when you come close; chimneys smoke; washing sways on lines, and now and then (or on an ULT) a gust throws it over the line; a second lantern with a tassel.
//  - Art: tools/ink-art/life.py cuts both sheets into assets/ink/life.webp (4 x 8 cells, one loop per row).
// Another place: a line in ARENA_LIFE (battle maps, by theme) or ZONE_LIFE (cities, by zone id), or a field `life: {...}` on
// the zone itself (same words). Smoke: the city builder returns `smoke: [[x, y, z], ...]` = the tops of its chimneys (world).
import * as THREE from '../vendor/three.module.min.js';
import { VERT, FOG_GLSL, fogUniforms, seeded, withSheet } from './inkScenery.js';
import { findPath } from './hubZones.js';

// Banner colours: stripe and cloth. Never two stripes on white, or red / yellow / red and the like: no real flags.
const FLAG = {
  dojo: [0x2e4a38, 0xc85a40], khemet: [0x1c746c, 0xe6b25a], ashford: [0x6a2630, 0x9fb0c4], therma: [0xff70c8, 0x5a3a8c],
  south: [0x3a3430, 0xb8904e], aethel: [0x2c6e62, 0xd8ccA0], ruins: [0x3c4448, 0x8c8a80], market: [0x8a2f6a, 0xc49a4a], square: [0xb8553a, 0xe8c070]
};
// crows = how many circle; sit = how many sit around the board; wash = washing lines out there; cats = how many walk along the edges in `walk` (n s w e); flags = how many banners.
export const ARENA_LIFE = {
  coliseum: { crows: 3, sit: 5, cats: 1, walk: 'nsw', flags: 4, flag: FLAG.dojo, ground: -0.48 },
  khemet: { crows: 3, sit: 4, cats: 1, walk: 'nsw', flags: 4, flag: FLAG.khemet, ground: -0.5 },
  ashford: { crows: 4, sit: 5, wash: 3, cats: 1, walk: 'nsw', flags: 3, flag: FLAG.ashford, ground: -0.48 },
  azurea: { crows: 5, flag: FLAG.therma, ground: -2.4 },
  south: { crows: 4, sit: 5, wash: 3, cats: 2, walk: 'nsw', flags: 3, flag: FLAG.south, ground: -0.48 },
  pineroad: { crows: 5, sit: 4, flag: FLAG.ashford, ground: -0.48 },   // v2.183
  tollbridge: { crows: 5, flag: FLAG.ashford, ground: -0.48 },   // the river is all around the board, so nothing sits there
  outskirts: { crows: 3, sit: 4, wash: 2, cats: 2, walk: 'nsw', flags: 2, flag: FLAG.south, ground: -0.48 },
  aethel: { crows: 4, flag: FLAG.aethel, ground: -0.48 },
  aethelRed: { crows: 7, flag: FLAG.ruins, ground: -0.48 },
  warfield: { crows: 9, sit: 5, flag: FLAG.ruins, ground: -0.48 },   // v2.208
  aethelRuins: { crows: 8, flag: FLAG.ruins, ground: -0.48 }
};
// sit = crows in the streets (they fly up when you come close); wash = washing lines outside the low walls; washAt = [x, z] cells where one
// stands inside (cells nobody walks on); lanterns = how many hang on house walls that face a street; crows circle over the empty side of the city.
export const ZONE_LIFE = {
  square: { sit: 5, lanterns: 5, cats: 3, flags: 6, flag: FLAG.square },
  ashford: { crows: 3, sit: 6, wash: 4, washAt: [[16.5, 18], [21.5, 18.4], [5, 18.2]], cats: 2, flags: 3, flag: FLAG.ashford },
  khemet: { crows: 3, sit: 5, cats: 3, flags: 5, flag: FLAG.khemet },
  therma: { crows: 3, sit: 4, cats: 3, flags: 4, flag: FLAG.therma, lanterns: 7 },
  south: { crows: 3, sit: 6, wash: 6, cats: 3, flags: 3, flag: FLAG.south },
  pineroad: { crows: 3, sit: 5, flag: FLAG.ashford },
  tollbridge: { crows: 3, sit: 5, cats: 1, flags: 2, flag: FLAG.ashford },
  tollStory: { crows: 3, sit: 4, flags: 2, flag: FLAG.ashford },
  outskirts: { crows: 3, sit: 5, wash: 3, cats: 3, flags: 2, flag: FLAG.south, lanterns: 3 },
  market: { cats: 2, lanterns: 9, flag: FLAG.market },
  aethel: { crows: 4, sit: 4, cats: 3, flag: FLAG.aethel },
  aethelRuins: { crows: 6, flag: FLAG.ruins }
};

export const LOOPS = { crow: { row: 0, seq: [0, 3, 1, 2, 1, 3], fps: 11 }, cat: { row: 1, seq: [0, 1, 2, 3], fps: 6 }, lantern: { row: 2, seq: [0, 1, 3, 2, 3, 1], fps: 3.2 }, flag: { row: 3, seq: [0, 1, 2, 3], fps: 5 },
  raven: { row: 4, seq: [1, 2, 3, 2], fps: 11 }, tassel: { row: 5, seq: [0, 1, 2, 3], fps: 2.6 }, smoke: { row: 6, seq: [0, 1, 2, 3], fps: 1 }, wash: { row: 7, seq: [0, 1, 2, 1], fps: 2.6 } };
const ROWS = 8, SIT = 0;   // SIT = the raven's sitting drawing
const ANCHOR = { crow: [0.5, 0.5], cat: [0.5, 0.035], lantern: [0.5, 0.98], flag: [0.15, 0.015], raven: [0.5, 0.5], tassel: [0.5, 0.98], smoke: [0.5, 0.015], wash: [0.5, 0.015] };   // the point of the cell that sits on the thing's position
const FRAG = `
uniform sampler2D uMap; uniform vec3 uStripe, uCloth, uSky; varying vec2 vUv; varying vec4 vLook; varying float vFog;
${FOG_GLSL.decl}
void main() {
  vec4 t = texture2D(uMap, vUv); float a = t.a * vLook.a; if (a < 0.02) discard; vec3 col = t.rgb;
  float row = floor((1.0 - vUv.y) * 8.0);
  if (row == 3.0) {   // banner row: the blue becomes the stripes, the pale cloth takes the cloth colour
    float l = dot(col, vec3(0.3, 0.55, 0.15)), blue = smoothstep(0.02, 0.09, col.b - col.r) * smoothstep(0.02, 0.08, l), pale = smoothstep(0.3, 0.55, l) * (1.0 - blue);
    col = mix(col, uStripe * clamp(l * 6.0, 0.25, 1.5), blue); col = mix(col, uCloth * clamp(l * 1.15, 0.0, 1.1), pale);
  }
  if (row == 0.0 || row == 4.0) col = vec3(dot(col, vec3(0.33)));   // crows are black, not blue
  col *= vLook.rgb * (row == 2.0 || row == 5.0 ? vec3(1.0) : uSky);   // lanterns shine by themselves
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
      const u0 = (f * 256 + 1) / 1024, u1 = (f * 256 + 255) / 1024, v0 = 1 - (L.row * 256 + 1) / (ROWS * 256), v1 = 1 - (L.row * 256 + 255) / (ROWS * 256), dx = (0.5 - (p.left ? 1 - ax : ax)) * S + (p.ox || 0), dy = (p.oy || 0) - ay * S;   // ox / oy = shift on the picture, for something that sits on another card
      at.iPos.array.set([p.x + right.x * dx + up.x * dy, p.y + up.y * dy, p.z + right.z * dx + up.z * dy], i * 3); at.iUv.array.set(p.left ? [u1, v0, u0, v1] : [u0, v0, u1, v1], i * 4);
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
// A crow that sits: looks around, hops now and then. fly(angle) = up and away; a few seconds later it comes back down to its place.
// `near` = flies up by itself when you (`me`, cells) come that close; perch = [right, up] on the picture of the pole it sits on.
export function sitter(rnd, x, y, z, size, { near = 0, cell = null, perch = null } = {}) {
  const FEET = 0.223 * size, p = { kind: 'raven', shade: cell ? 1.25 : 0.62, seed: rnd(), size, x, y: y + FEET, z, free: !!cell, left: rnd() < 0.5, frame: SIT, mode: 'sit', t: 1 + rnd() * 5, hop: 0 };
  if (perch) { p.ox = perch[0]; p.oy = perch[1]; }
  const home = [x, y + FEET, z];
  p.step = (dt, t, me) => {
    const d = me && cell ? Math.hypot(me.x - cell[0], me.z - cell[1]) : 99;
    if (p.mode === 'sit') {
      p.vx = p.vz = 0; p.frame = SIT; p.t -= dt; if (p.t <= 0) { p.t = 1.5 + rnd() * 5; if (rnd() < 0.45) p.left = !p.left; else p.hop = 0.3; }
      p.hop = Math.max(0, p.hop - dt); p.y = home[1] + (perch ? 0 : Math.sin((p.hop / 0.3) * Math.PI) * 0.14 * size);
      if (near && d < near) p.fly(Math.atan2(z + cell[1] - me.z - z, x + cell[0] - me.x - x) + (rnd() - 0.5));
    } else if (p.mode === 'up') {
      p.frame = null; p.rate = 1.5; p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 1 + dt * 0.6; p.vz *= 1 + dt * 0.6; p.a = Math.min(1, Math.max(0, p.t / 0.6)); if (p.t <= 0) { p.mode = 'gone'; p.hide = true; p.t = 5 + p.seed * 5; }
    } else if (p.mode === 'gone') {
      p.t -= dt; if (p.t > 0 || (near && d < near + 2.5)) return; p.mode = 'down'; p.t = 0; p.hide = false; p.a = 0; p.from = [home[0] + Math.cos(p.seed * 40) * 5, home[1] + 4, home[2] + Math.sin(p.seed * 40) * 5]; p.vx = home[0] - p.from[0]; p.vz = home[2] - p.from[2];
    } else {
      p.t += dt / 2.2; const u = Math.min(1, p.t), e = 1 - (1 - u) * (1 - u); p.a = Math.min(1, u * 3); p.rate = 1; p.frame = u > 0.55 && u < 0.85 ? 2 : null;
      p.x = p.from[0] + (home[0] - p.from[0]) * e; p.y = p.from[1] + (home[1] - p.from[1]) * e; p.z = p.from[2] + (home[2] - p.from[2]) * e; if (u >= 1) { p.mode = 'sit'; p.t = 2 + rnd() * 4; }
    }
  };
  p.fly = (a) => { if (p.mode === 'up' || p.mode === 'gone') return; const v = 2.4 + p.seed * 1.4; p.mode = 'up'; p.t = 2.2; p.hop = 0; p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = 2.4 + p.seed * 1.2; };
  return p;
}
// A washing line: sways, and every quarter of a minute or so a gust (drawing 3) flips it up. gust(delay) = now.
export function washing(rnd, x, y, z, size, free = false) {
  const p = { ...still('wash', x, y, z, size, rnd()), free, wait: 3 + rnd() * 14, blow: 0, frame: null };
  p.step = (dt) => {
    if (p.blow > 0) { const u = 1 - (p.blow -= dt) / 1.7; p.frame = u < 0.12 ? 1 : u < 0.24 ? 2 : u < 0.72 ? (u > 0.44 && u < 0.52 ? 2 : 3) : u < 0.86 ? 2 : 1; if (p.blow <= 0) { p.frame = null; p.wait = 11 + rnd() * 12; } return; }
    p.wait -= dt; if (p.wait <= 0) p.gust();
  };
  p.gust = (delay = 0) => { if (delay) { p.wait = Math.min(p.wait, delay); return; } if (p.blow <= 0) p.blow = 1.7; };
  return p;
}
// Puffs of drawn smoke over a chimney at x, y, z: each grows, thins out and starts again, half a turn after the other.
export function smoke(rnd, x, y, z, size, n = 2) {
  const s0 = rnd(), w = 0.16 + rnd() * 0.05;
  return Array.from({ length: n }, (_, i) => {
    const p = { kind: 'smoke', free: true, seed: s0, size, x, y, z, left: rnd() < 0.5, frame: 0 };
    p.step = (dt, t) => { const u = (t * w + s0 + i / n) % 1; p.frame = Math.min(3, Math.floor(u * 4)); p.size = size * (0.35 + u * 0.95); p.y = y + u * u * size * 0.9; p.x = x + u * u * size * 0.35; p.a = Math.min(1, u * 7) * Math.pow(1 - u, 0.8) * 0.8; };
    return p;
  });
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
  // Sitting crows: one on every other banner pole, the rest on the ground a little outside the board.
  const poles = list.filter((p) => p.kind === 'flag');
  for (let i = 0; i < (D.sit || 0); i++) {
    const f = i % 2 ? null : poles[i / 2]; if (f) { list.push(sitter(rnd, f.x, f.y, f.z, 1.5, { perch: [-0.27, 2.3] })); continue; }
    const s = (i * 0.37 + rnd() * 0.2) % 1, off = half + 1.1 + rnd() * 0.9, u = (s - 0.5) * 2 * half; list.push(sitter(rnd, ...(i % 4 < 2 ? [u, D.ground, -off] : [-off, D.ground, u]), 1.5));
  }
  for (let i = 0; i < (D.wash || 0); i++) { const k = half + 2.6, [x, z] = [[k * 0.1, -k - 0.6], [-k - 0.6, 0], [k + 0.4, -k * 0.35]][i]; list.push(washing(rnd, x, D.ground, z, 3.3)); }
  if (!list.length) return null;
  const m = flock(list, [half + 0.35, half + 0.35], D.flag, 0xffffff);
  m.userData.scatter = (cam) => { const d = cam.getWorldDirection(new THREE.Vector3()), a = Math.atan2(d.z, d.x); for (const p of list) if (p.scatter) p.scatter(a, half); else if (p.fly) p.fly(Math.atan2(p.z, p.x) + (p.seed - 0.5)); else if (p.gust) p.gust(0.05 + p.seed * 0.3); };
  return m;
}
// me = () => the player's cell position, so the cats can run.
// chimneys = the tops the city builder reports.
export function zoneLife(zone, grid, walk, me, chimneys = [], tint = 0xffffff) {
  const D = zone.life || ZONE_LIFE[zone.id] || (chimneys.length ? {} : null); if (!D) return null; const W = zone.w, H = zone.h, rnd = seeded(zone.id.length * 41 + H), list = [];
  for (let i = 0; i < (D.crows || 0); i++) { const s = i % 2; list.push(crow(rnd, s ? [W / 2 + 5.5, 0, H * 0.12] : [-W * 0.12, 0, H / 2 + 5.5], 3.2, 2.4, 1.6)); }
  if (D.cats || D.sit) {
    const s = zone.spawn, spots = [], q = [[Math.floor(s.x), Math.floor(s.z)]], seen = new Set([q[0].join()]);   // streets you can reach
    for (const [x, z] of q) { spots.push([x, z]); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = [x + a, z + b], c = grid[k[1]] && grid[k[1]][k[0]]; if (c && walk(c) && c !== 'S' && !seen.has(k.join())) { seen.add(k.join()); q.push(k); } } }
    for (let i = 0; i < (D.cats || 0); i++) list.push(streetCat(rnd, grid, spots, W, H));
    const room = spots.filter(([x, z]) => Math.hypot(x - s.x, z - s.z) > 3);   // spread out over the streets, not where you arrive
    for (let i = 0; i < (D.sit || 0) && room.length; i++) { const [x, z] = room[Math.floor((i + 0.2 + rnd() * 0.6) / D.sit * room.length)], c = [x + 0.25 + rnd() * 0.5, z + 0.25 + rnd() * 0.5]; list.push(sitter(rnd, c[0] - W / 2, 0.02, c[1] - H / 2, 1.15, { near: 1.9, cell: c })); }
  }
  const X = W / 2 + 2.9, Z = H / 2 + 2.9; for (let i = 0; i < (D.flags || 0); i++) { const u = (Math.floor(i / 2) + 0.6 + rnd() * 0.25) / Math.ceil(D.flags / 2) - 0.5; list.push(i % 2 ? still('flag', X, 0, u * H, 2.7, rnd()) : still('flag', u * W, 0, Z, 2.7, rnd())); }
  for (let i = 0; i < (D.wash || 0); i++) { const u = (Math.floor(i / 2) + 0.3 + rnd() * 0.3) / Math.ceil(D.wash / 2) - 0.5; list.push(i % 2 ? washing(rnd, X + 0.8, 0, u * H, 3.4) : washing(rnd, u * W, 0, Z + 0.8, 3.4)); }
  for (const [x, z] of D.washAt || []) list.push(washing(rnd, x - W / 2, 0, z - H / 2, 3, true));
  (D.lanterns ? wallSpots(grid, walk, D.lanterns) : []).forEach(([x, z], i) => list.push({ ...still(i % 2 ? 'lantern' : 'tassel', x - W / 2, 2.7, z - H / 2, 1.25, rnd()), free: true }));
  const every = Math.max(1, chimneys.length / 9); for (let i = 0; i < Math.min(9, chimneys.length); i++) { const [x, y, z, s] = chimneys[Math.floor(i * every)]; list.push(...smoke(rnd, x, y, z, s || 1.5)); }   // nine smoking chimneys are plenty
  if (!list.length) return null; const m = flock(list, [W / 2 + 0.1, H / 2 + 0.1], D.flag || FLAG.ruins, tint); m.userData.me = me; return m;
}
