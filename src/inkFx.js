// Capsule Coliseum v2.93 — sumi-e battle effects: slashes, splashes, cracks, smoke, waves and flying ink drops.
// The drawings are Justin's ink sheet (assets/fx/ink.webp, cut by tools/cut-ink-sheet.py): one grey picture, white = ink.
// The shader paints each mark along its stroke, lets it dry in ragged patches (nothing just fades) and lays a soft
// watercolour bleed in the character's own colour under the black ink. Everything is instanced: one draw call for marks
// lying on or standing behind the pieces (`low`), one for marks in front of them (`top`), none while nothing is painted.
// Visual only: game state is never touched. Until the picture has loaded the older glow effects play instead.
import { THREE } from './models.js';

// x, y, w, h in the 2048 x 1536 atlas, and the way the mark is painted (see `order` in the shader)
const RADIAL = 0, ACROSS = 1, ROUND = 2, UPWARD = 3;
const Q = (c, r, how) => [c * 512, r * 512, 512, 512, how];
export const CELLS = {
  curve: Q(0, 0, ACROSS), cross: Q(2, 0, ACROSS), ring: Q(3, 0, ROUND), s0: Q(0, 1, RADIAL), s1: Q(1, 1, RADIAL), s2: Q(2, 1, RADIAL), s3: Q(3, 1, RADIAL),
  crack: Q(0, 2, RADIAL), smoke: Q(1, 2, UPWARD), burst: Q(2, 2, RADIAL), wave: Q(3, 2, ACROSS),
  line: [512, 8, 512, 240, ACROSS], drop0: [522, 264, 144, 144, RADIAL], drop1: [682, 264, 144, 144, RADIAL], drop2: [842, 264, 144, 144, RADIAL]
};
const AW = 2048, AH = 1536;

// Each character's own ink. Anything not listed uses its element colour.
export const INK_OF = {
  cleo: 0xffc12e, fieldCleo: 0xffc12e, horusBlade: 0xffb52e, compassScout: 0x35d98a, veiledSpy: 0xb07cff, trayServant: 0xf4d58a,
  auctioneer: 0xffa040, phattra: 0x2fdc9c, fieldPhattra: 0x2fdc9c, therma: 0xb49cff, mayor: 0xb49cff, seraphina: 0x58bfff, roadSera: 0x58bfff, huntSeraphina: 0x58bfff, kael: 0xff7a2e, fieldKael: 0xff7a2e, kaelYoung: 0x4c8dff,
  rio: 0xff8a3a, orphan: 0x7fc4ff, fieldOrphan: 0x7fc4ff, kira: 0x3f9bff, talia: 0x2fd6d0, bram: 0xffa03a, ezra: 0xa48cff, jude: 0x5fe88a, lucienHealer: 0x5cc8f0, kwame: 0xffb04a, sora: 0x7fe8d0, sphinxBull: 0xd8a0a8, sphinxBullBig: 0x9a4aff, valen: 0x3fe8dc, valenBoss: 0x3fe8dc, firstMaiden: 0x9fe0ff, cassius: 0x8fb8b4, londonBeak: 0xff8a2e, thermaFire: 0xff7a2a, thermaIce: 0x5fc8ff, thermaMoods: 0xb49cff, fieldTherma: 0xb49cff
};
export const HEAVY = new Set(['bram', 'forestGolem', 'enforcer', 'ironKnight', 'rimeback', 'aethelSerpent', 'valen', 'valenBoss', 'cassius', 'sphinxBullBig']);   // their blows crack the ground
export const SHADOWY = new Set(['shadowFiend', 'wraith', 'talia', 'compassScout', 'veiledSpy']);               // they strike out of smoke

// Pure reds move toward orange so a splash never reads as blood.
export function washColor(hex) {
  let r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (r === mx && mx - mn > 60 && g - mn < (mx - mn) * 0.42 && b - mn < (mx - mn) * 0.5) { r = 255; g = 122; b = 46; }
  return (r << 16) | (g << 8) | b;
}
export const inkOf = (id, fallback) => washColor(INK_OF[id] === undefined ? fallback : INK_OF[id]);
// How big a splash a hit makes, 0 (small) to 3 (huge): by damage, one step up for a crit, always huge for a KO.
export const splashTier = (dmg, { crit = false, killed = false } = {}) => (killed ? 3 : Math.min(3, (dmg < 12 ? 0 : dmg < 26 ? 1 : 2) + (crit ? 1 : 0)));
const SPLASH_W = [1.9, 2.5, 3.2, 4.1];

const CAP = { low: 56, top: 120 };
const BILL = 0, FLAT = 1, ALONG = 2;   // facing the camera / lying on the ground / a strip along a direction in the world
const FLOATS = { aPos: 4, aSize: 4, aDir: 3, aUV: 4, aCol: 4, aAnim: 3 };

const VERT = `
attribute vec4 aPos; attribute vec4 aSize; attribute vec3 aDir; attribute vec4 aUV; attribute vec4 aCol; attribute vec3 aAnim;
varying vec2 vUv; varying vec2 vQ; varying vec4 vCol; varying vec4 vAnim;
void main() {
  vec2 q = position.xy * aSize.xy; float c = cos(aSize.z), s = sin(aSize.z); vec2 r = vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  vec4 mv; float lift = 0.0; vQ = vec2(position.x + 0.5, 0.5 - position.y);
  if (aPos.w < 0.5) { mv = viewMatrix * vec4(aPos.xyz, 1.0); mv.xy += r; mv.xyz += normalize(mv.xyz) * aDir.x; }
  else if (aPos.w < 1.5) { mv = viewMatrix * vec4(aPos.xyz + vec3(r.x, 0.0, r.y), 1.0); vQ.y = position.y + 0.5; lift = 0.28; }
  else { vec3 side = normalize(cross(aDir, cameraPosition - aPos.xyz) + vec3(0.0, 1e-5, 0.0)); mv = viewMatrix * vec4(aPos.xyz + aDir * q.x + side * q.y, 1.0); }
  gl_Position = projectionMatrix * mv;
  if (lift > 0.0) {   // ground marks win against slightly higher neighbour tiles
    vec4 near = projectionMatrix * vec4(mv.xyz * (1.0 - lift / max(1.0, -mv.z)), 1.0); gl_Position.z = near.z / near.w * gl_Position.w;
  }
  vUv = aUV.xy + vQ * aUV.zw; vCol = aCol; vAnim = vec4(aAnim, aSize.w);
}`;
const FRAG = `
uniform sampler2D uAtlas; varying vec2 vUv; varying vec2 vQ; varying vec4 vCol; varying vec4 vAnim;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.85); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() {
  vec2 c = vQ - 0.5; float how = vAnim.w;
  float order = how < 0.5 ? length(c) * 1.5 : how < 1.5 ? vQ.x : how < 2.5 ? fract((atan(c.y, c.x) - 1.3) / 6.2832) : 1.0 - vQ.y;
  float grain = n(vUv * 130.0) * 0.65 + n(vUv * 520.0) * 0.35;
  float ink = texture2D(uAtlas, vUv).r;
  vec2 rim = smoothstep(0.0, 0.08, vQ) * smoothstep(0.0, 0.08, 1.0 - vQ);
  float bleed = smoothstep(0.04, 0.5, texture2D(uAtlas, vUv, 3.2).r) * rim.x * rim.y;
  float painted = 1.0 - smoothstep(vAnim.x - 0.1, vAnim.x, order + (grain - 0.5) * 0.08);
  float d = vAnim.y;                                     // drying: thin ink goes first, in patches, the colour last
  float wet = smoothstep(d * 1.5 - 0.5, d * 1.5, grain * 0.6 + ink * 0.4);
  float tint = smoothstep(d * 1.3 - 0.3, d * 1.3, grain);
  float a1 = ink * painted * wet, a0 = bleed * painted * tint * 0.8;
  float a = max(a1, a0) * vAnim.z;
  if (a < 0.006) discard;
  float black = smoothstep(0.3, 0.95, a1) * vCol.a;
  gl_FragColor = vec4(mix(vCol.rgb * (0.85 + 0.3 * grain), vec3(0.012, 0.0105, 0.009), black), a);
  #include <colorspace_fragment>
}`;

const out = (k) => 1 - Math.pow(1 - k, 3);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (...l) => l[Math.floor(Math.random() * l.length)];
const _c = new THREE.Color(), _v = new THREE.Vector3();

export class InkFx {
  constructor(scene) {
    this.on = true; this.ready = false; this.marks = []; this.drops = [];
    const tex = this.tex = new THREE.Texture();   // one channel: 3 MB on the graphics chip instead of 12
    tex.format = THREE.RedFormat; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true; tex.flipY = false; tex.unpackAlignment = 1;
    const plane = new THREE.PlaneGeometry(1, 1);
    this.layers = {};
    for (const [name, order, depthTest] of [['low', 1, true], ['top', 10, false]]) {
      const g = new THREE.InstancedBufferGeometry(); g.index = plane.index; g.setAttribute('position', plane.attributes.position);
      const at = {};
      for (const [k, n] of Object.entries(FLOATS)) { at[k] = new THREE.InstancedBufferAttribute(new Float32Array(CAP[name] * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at[k]); }
      g.instanceCount = 0;
      const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uAtlas: { value: tex } }, transparent: true, depthWrite: false, depthTest, side: THREE.DoubleSide, toneMapped: false });
      const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = order; mesh.visible = false; scene.add(mesh);
      this.layers[name] = { mesh, g, at, n: 0 };
    }
  }

  load(url = 'assets/fx/ink.webp') {
    const img = new Image(); img.onload = () => { this.tex.image = img; this.tex.needsUpdate = true; this.ready = true; }; img.src = url;
  }
  get live() { return this.on && this.ready; }
  get count() { return { marks: this.marks.length, drops: this.drops.length }; }
  clear() { this.marks.length = this.drops.length = 0; this.write(); }

  // One brush mark. paint / hold / dry in seconds; `follow(m, dt)` may move it while it lives.
  mark(o) {
    const m = Object.assign({ layer: 'top', cell: 's1', mode: BILL, w: 1, h: 1, rot: 0, dx: 0, dy: 0, dz: 0, dark: 1, alpha: 1, paint: 0.1, hold: 0.15, dry: 0.35, delay: 0, grow: 0, age: 0 }, o);
    m.x = o.pos.x; m.y = o.pos.y; m.z = o.pos.z; m.col = washColor(o.color);
    const same = this.marks.filter((q) => q.layer === m.layer);
    if (same.length >= CAP[m.layer] - (m.layer === 'top' ? 70 : 2)) this.marks.splice(this.marks.indexOf(same[0]), 1);   // the oldest mark makes room
    this.marks.push(m); return m;
  }
  // Ink drops: thrown from `pos`, stretched along their flight; some leave a dot where they land.
  spatter(pos, color, { count = 10, speed = 3, dir = null, up = 1, size = 0.13, floor = 0, stain = 0.35 } = {}) {
    const col = washColor(color);
    for (let i = 0; i < count; i++) {
      if (this.drops.length >= 68) this.drops.shift();
      const a = Math.random() * 6.283, s = speed * rnd(0.35, 1.1);
      let vx = Math.cos(a) * s, vz = Math.sin(a) * s;
      if (dir) { vx = vx * 0.45 + dir.x * s * 0.95; vz = vz * 0.45 + dir.z * s * 0.95; }
      this.drops.push({ x: pos.x + vx * 0.04, y: pos.y + rnd(-0.15, 0.15), z: pos.z + vz * 0.04, vx, vz, vy: rnd(0.5, 1.5) * speed * 0.55 * up, r: size * rnd(0.45, 1.25), col, dark: Math.random() < 0.6 ? 1 : 0.25, floor, cell: pick('drop0', 'drop1', 'drop2'), stain: Math.random() < stain, age: 0 });
    }
  }

  /* ---- the vocabulary the battle uses ---- */
  // Melee: one swing of the brush across the target; a crit crosses it out.
  slash(pos, color, { size = 1.7, side = 1, big = false } = {}) {
    const f = side < 0 ? -1 : 1, s = size * 1.5;
    if (big) this.mark({ cell: 'cross', pos, w: s * 0.84 * f, h: s * 0.84, rot: rnd(-0.12, 0.12), color, paint: 0.13, hold: 0.16, dry: 0.34, grow: 0.08 });
    else if (Math.random() < 0.65) this.mark({ cell: 'curve', pos, w: s * f, h: s * pick(1, 1, -1), rot: f * rnd(-0.25, 0.25), color, paint: 0.1, hold: 0.12, dry: 0.3, grow: 0.1 });
    else this.mark({ cell: 'line', pos, w: s * 1.25 * f, h: s * 0.59, rot: f * pick(0.5, -0.5) + rnd(-0.12, 0.12), color, paint: 0.09, hold: 0.12, dry: 0.3, grow: 0.1 });
  }
  // A blow lands: a splash opens behind the target (size by tier 0-3), drops fly away from the attacker.
  // heavy = the ground cracks, wave = a great wave rears up behind the target instead, smoke = the attacker struck out of the shadows.
  hit(at, color, { dir = null, tier = 1, heavy = false, wave = false, smoke = null, side = 1 } = {}) {
    const y = at.y, p = { x: at.x, y: y + 1.05, z: at.z }, w = SPLASH_W[tier];
    if (!wave) this.mark({ layer: 'low', cell: 's' + tier, pos: p, dx: 0.12, w, h: w, rot: rnd(0, 6.28), color, paint: 0.13, hold: 0.14 + tier * 0.03, dry: 0.42 + tier * 0.06, grow: 0.12 });
    if (heavy) this.crack(at, color, { size: 2.3 + tier * 0.45 });
    if (wave) this.wave(at, color, { side, size: 2.3 + tier * 0.4 });
    if (smoke) this.smoke(smoke, color, { size: 1.9 });
    this.spatter(p, color, { count: 6 + tier * 5, speed: 2.6 + tier * 0.55, dir, floor: y });
  }
  crack(at, color, { size = 2.8, hold = 1.6 } = {}) {
    this.mark({ layer: 'low', cell: 'crack', mode: FLAT, pos: { x: at.x, y: at.y + 0.055, z: at.z }, w: size, h: size * 1.15, rot: rnd(-0.3, 0.3), color, paint: 0.16, hold, dry: 1.3 });
  }
  wave(at, color, { side = 1, size = 2.8 } = {}) {
    const f = side < 0 ? -1 : 1;
    this.mark({ layer: 'low', cell: 'wave', pos: { x: at.x, y: at.y + 0.5 + size * 0.22, z: at.z }, dx: 0.1, w: size * f, h: size, color, alpha: 0.95, paint: 0.24, hold: 0.2, dry: 0.45, grow: 0.12 });
  }
  smoke(at, color, { size = 2.2, layer = 'low', rise = 0.35 } = {}) {
    const m = this.mark({ layer, cell: 'smoke', pos: { x: at.x, y: at.y + size * 0.42, z: at.z }, w: size * pick(1, -1), h: size, rot: rnd(-0.12, 0.12), color, dark: 0.8, alpha: 0.9, paint: 0.3, hold: 0.25, dry: 0.7, grow: 0.12 });
    m.vy = rise;
  }
  // A piece falls: the biggest splash there is, and an ink stain that dries over the next seconds.
  ko(at, color, { big = false } = {}) {
    const k = big ? 1.4 : 1, p = { x: at.x, y: at.y + 1, z: at.z };
    this.mark({ layer: 'low', cell: 's3', pos: p, dx: 0.1, w: 4.3 * k, h: 4.3 * k, rot: rnd(0, 6.28), color, paint: 0.18, hold: 0.24, dry: 0.65, grow: 0.14 });
    this.mark({ layer: 'low', cell: 's1', mode: FLAT, pos: { x: at.x, y: at.y + 0.05, z: at.z }, w: 2.7 * k, h: 2.7 * k, rot: rnd(0, 6.28), color, alpha: 0.85, paint: 0.3, hold: 2.2, dry: 2 });
    if (big) this.mark({ layer: 'low', cell: 'burst', pos: p, dx: 0.3, w: 7, h: 7, color, paint: 0.16, hold: 0.3, dry: 0.5, grow: 0.2 });
    this.spatter(p, color, { count: big ? 34 : 22, speed: big ? 4.8 : 3.9, floor: at.y, size: 0.15, stain: 0.5 });
  }
  // A ring brushed onto the ground in one turn (every fx.ring in the ink style).
  ring(at, color, { max = 1.9, life = 0.5, y = 0.06 } = {}) {
    const s = 0.5 + max * 1.05;
    this.mark({ layer: 'low', cell: 'ring', mode: FLAT, pos: { x: at.x, y: at.y + y, z: at.z }, w: s, h: s, rot: rnd(0, 6.28), color, dark: 0.85, alpha: 0.92, paint: life * 0.5, hold: life * 0.15, dry: life * 0.7, grow: 0.25 });
  }
  // An ULT begins: speed lines burst behind the caster and a great circle is brushed around them.
  cast(at, color) {
    const p = { x: at.x, y: at.y + 1.1, z: at.z };
    this.mark({ layer: 'low', cell: 'burst', pos: p, dx: 0.4, w: 6.4, h: 6.4, color, paint: 0.2, hold: 0.45, dry: 0.6, grow: 0.16 });
    this.mark({ layer: 'low', cell: 'ring', mode: FLAT, pos: { x: at.x, y: at.y + 0.056, z: at.z }, w: 3.8, h: 3.8, rot: rnd(0, 6.28), color, paint: 0.42, hold: 1, dry: 1 });
    this.spatter(p, color, { count: 26, speed: 3.6, up: 1.5, floor: at.y, size: 0.15 });
  }
  // A splash on one tile (area ULTs paint every tile they touch).
  dab(at, color, { size = 2, hold = 0.6 } = {}) {
    this.mark({ layer: 'low', cell: pick('s0', 's1', 's2'), mode: FLAT, pos: { x: at.x, y: at.y + rnd(0.05, 0.058), z: at.z }, w: size, h: size, rot: rnd(0, 6.28), color, dark: 0.85, alpha: 0.9, paint: 0.18, hold, dry: 0.8 });
  }
  // A single stroke from a to b, in the air (dashes, beams) — returns the mark.
  stroke(a, b, color, { width = 0.5, paint = 0.14, hold = 0.12, dry = 0.35, layer = 'top', dark = 1 } = {}) {
    const m = this.mark({ layer, cell: 'line', mode: ALONG, pos: a, w: 1, h: width, color, dark, paint, hold, dry });
    this.span(m, a, b); return m;
  }
  span(m, a, b) {
    _v.set(b.x - a.x, b.y - a.y, b.z - a.z); const len = Math.max(0.001, _v.length()); _v.multiplyScalar(1 / len);
    m.x = (a.x + b.x) / 2; m.y = (a.y + b.y) / 2; m.z = (a.z + b.z) / 2; m.dx = _v.x; m.dy = _v.y; m.dz = _v.z; m.w = len * 1.05;
  }

  update(dt) {
    if (!this.marks.length && !this.drops.length) { if (this.layers.low.n || this.layers.top.n) this.write(); return; }
    for (let i = this.marks.length - 1; i >= 0; i--) { const m = this.marks[i]; m.age += dt; if (m.vy) m.y += m.vy * dt; if (m.age >= m.delay + m.paint + m.hold + m.dry) this.marks.splice(i, 1); }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]; d.age += dt; d.vy -= 9.5 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      if (d.y > d.floor + 0.04 && d.age < 1.6) continue;
      this.drops.splice(i, 1);
      if (d.stain && d.age < 1.6 && this.marks.length < 60) { const s = d.r * rnd(2.2, 3.6); this.mark({ layer: 'low', cell: pick('drop0', 'drop1', 'drop2'), mode: FLAT, pos: { x: d.x, y: d.floor + 0.05, z: d.z }, w: s, h: s, rot: rnd(0, 6.28), color: d.col, dark: d.dark, alpha: 0.8, paint: 0.05, hold: 0.9, dry: 1 }); }
    }
    this.write();
  }
  write() {
    const L = this.layers; L.low.n = L.top.n = 0;
    for (const m of this.marks) {
      const t = m.age - m.delay; if (t < 0) continue;
      const p = out(Math.min(1, t / m.paint)), d = Math.max(0, (t - m.paint - m.hold) / m.dry), g = 1 + m.grow * out(Math.min(1, t / (m.paint + m.hold + m.dry)));
      this.put(L[m.layer], m, m.x, m.y, m.z, m.w * g, m.h * g, m.rot, m.col, m.dark, p * 1.2, d, m.alpha);
    }
    for (const q of this.drops) {
      const sp = Math.hypot(q.vx, q.vy, q.vz) || 1; q.mode = ALONG; q.dx = q.vx / sp; q.dy = q.vy / sp; q.dz = q.vz / sp;
      this.put(L.top, q, q.x, q.y, q.z, q.r * (1.2 + sp * 0.28), q.r, 0, q.col, q.dark, 1.2, 0, 1);
    }
    for (const l of Object.values(L)) {
      l.mesh.visible = l.n > 0; l.g.instanceCount = l.n; if (!l.n) continue;
      for (const [k, a] of Object.entries(l.at)) { a.updateRange.offset = 0; a.updateRange.count = l.n * FLOATS[k]; a.needsUpdate = true; }
    }
  }
  put(l, m, x, y, z, w, h, rot, col, dark, paint, dry, alpha) {
    const i = l.n; if (i >= l.at.aPos.count) return; l.n++;
    const [cx, cy, cw, ch, how] = CELLS[m.cell], a = l.at;
    _c.setHex(col);
    a.aPos.setXYZW(i, x, y, z, m.mode); a.aSize.setXYZW(i, w, h, rot, how); a.aDir.setXYZ(i, m.dx, m.dy, m.dz);
    a.aUV.setXYZW(i, cx / AW, cy / AH, cw / AW, ch / AH); a.aCol.setXYZW(i, _c.r, _c.g, _c.b, dark); a.aAnim.setXYZ(i, paint, dry, alpha);
  }
}
