// Capsule Coliseum v2.96 — the Quota aura: power so strong that it bends the world around a piece (Justin: "these power
// ups are no joke, it's the Quota literally breaking the barriers of physics").
//   aura     a brushed flame of energy in the character's own colour with black ink edges and lightning in it
//   ground   the floor cracks open and glows
//   rubble   stones break loose and hang in the air; on the release they are blown away
//   air      the picture itself bends: heat haze and a shock wave (only during a power-up, it re-reads the screen)
//   world    everything else goes dark for a moment
// main.js says how strong each piece's aura is every frame (`want`), and plays the big moment with charge() → release().
// Visual only: game state is never touched. Ink style only, off with Impact effects.
//
// The flame is Justin's drawn loop (AURA_SHEET), tinted per character; a code-drawn flame stands in until it has loaded.
// Another sheet: white energy on pure black, frames left to right then top to bottom, empty in the middle. `feet` = how
// far above the bottom edge of a frame the ground is, `hole` = width and height of the empty middle (all 0-1 of a frame).
import { THREE } from './models.js';
import { INK_OF, washColor } from './inkFx.js';

export const AURA_SHEET = { src: 'assets/fx/aura.webp', cols: 4, rows: 2, fps: 12, feet: 0.085, hole: [0.3, 0.48] };
// Stones, lightning, the shock ring and the cracked air: Justin's second sheet, cut by tools/cut-power-sheet.py (x, y, w, h).
export const POWER_SHEET = { src: 'assets/fx/power.webp', w: 1536, h: 896 };
export const POWER_CELLS = {
  branch: [14, 14, 387, 521], bolt: [415, 14, 261, 503], glass: [690, 14, 408, 491], stone3: [1112, 14, 282, 364],
  ring: [14, 549, 447, 325], stone2: [475, 549, 242, 323], stone1: [731, 549, 219, 321], stone0: [964, 549, 165, 251]
};
export const CRACKS_AIR = 1.3;   // from this power on the air itself cracks like glass

// How strong somebody's power-up is (1 = a commander) and how long they gather it, in ms. Kael is the strongest on purpose.
export const POWER = {
  kaelArbiter: { p: 2, ms: 1700 }, kael: { p: 1.7, ms: 1500 }, fieldKael: { p: 1.7, ms: 1500 },
  valenBoss: { p: 1.68, ms: 1150 }, valen: { p: 1.68, ms: 1150 },
  rio: { p: 1.25, ms: 750 }, londonBeak: { p: 1.35, ms: 700 }, thermaFire: { p: 1.25, ms: 800 }, thermaIce: { p: 1.2, ms: 900 }, sphinxBull: { p: 1.2, ms: 750 }, sphinxBullBig: { p: 1.2, ms: 750 }, seraphina: { p: 1.15, ms: 850 }
};
export const powerOf = (id, monster = false) => POWER[id] || (monster ? { p: 0.85, ms: 600 } : { p: 1, ms: 800 });
// The light of an aura. Anything not listed uses the character's ink colour.
export const AURA_COLOR = { rio: 0xb05aff, sphinxBull: 0x9a4aff, sphinxBullBig: 0x9a4aff, kael: 0xff3d24, fieldKael: 0xff3d24, kaelArbiter: 0xff3020, londonBeak: 0xff4a2a, valenBoss: 0x3fe8dc, valen: 0x3fe8dc, thermaFire: 0xff6a1e, thermaIce: 0x6fd0ff };
export const auraColor = (id, fallback) => (AURA_COLOR[id] !== undefined ? AURA_COLOR[id] : washColor(INK_OF[id] === undefined ? fallback : INK_OF[id]));
// Strength on screen at one moment: the resting aura, plus the surge on top of it.
export const auraLevel = (rest, surge, p) => Math.min(2.2, rest * (0.3 + 0.25 * p) + surge * p);

const MAX = 10, ART = 48, ROCKS = 72, REST_ROCKS = 5;
const NOISE = `
float h(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }`;

const SHELL_V = `
attribute vec4 iPos; attribute vec4 iSize; attribute vec3 iCol; uniform float uFront; uniform float uFeet; varying vec2 vQ; varying vec4 vS; varying vec3 vC;
void main() {
  vQ = vec2(position.x * 2.0, position.y + 0.5); vS = vec4(iSize.z, iSize.w, iPos.w, iSize.y / iSize.x); vC = iCol;
  vec4 mv = viewMatrix * vec4(iPos.xyz, 1.0); mv.xy += vec2(position.x * iSize.x, (position.y + 0.5 - uFeet) * iSize.y);
  gl_Position = projectionMatrix * mv;
  // the whole flame sits at the depth of the piece's chest, a little behind it (or in front of it)
  vec4 c = viewMatrix * vec4(iPos.xyz + vec3(0.0, 0.9, 0.0), 1.0); c.z += mix(-0.45, 0.6, uFront); c = projectionMatrix * c; gl_Position.z = c.z / c.w * gl_Position.w;
}`;
// premultiplied output: black ink covers, light only adds
const SHELL_F = `
uniform float uT; uniform float uFront; uniform float uBolt; uniform sampler2D uSheet; uniform vec4 uGrid; varying vec2 vQ; varying vec4 vS; varying vec3 vC; ${NOISE}
void main() {
  float s = vS.x, surge = vS.y, seed = vS.z, x = vQ.x, y = vQ.y; float pw = clamp(s, 0.0, 1.0);
  vec3 hot = mix(vC, vec3(1.0, 0.96, 0.86), 0.72);
  // lightning: thin jagged lines that jump to a new place several times a second
  float k = floor(uT * 11.0 + seed * 5.0), l1 = abs(n(vec2(y * 7.0 + k * 3.7, k)) - 0.5 + (n(vec2(y * 23.0, k + 2.0)) - 0.5) * 0.3 - x * (0.62 + 0.3 * h(vec2(k, 1.0))) + (h(vec2(k, 2.0)) - 0.5) * 0.8);
  float bolt = (smoothstep(0.034, 0.0, l1) + smoothstep(0.14, 0.0, l1) * 0.3) * uBolt * step(0.62 - 0.45 * surge, h(vec2(k, 3.0))) * smoothstep(0.35, 0.9, s) * smoothstep(0.1, 0.2, y) * (1.0 - smoothstep(0.55, 0.8, y)) * (1.0 - smoothstep(0.5, 0.75, abs(x)));
  if (uGrid.x > 0.0) {   // the drawn loop
    float f = mod(floor(uT * uGrid.z * (1.0 + 0.35 * surge) + seed * 8.0), uGrid.x * uGrid.y); vec2 cell = vec2(mod(f, uGrid.x), floor(f / uGrid.x));
    vec2 wob = (vec2(n(vec2(x * 3.0, y * 4.0 - uT * 5.0)), n(vec2(x * 3.0 + 5.0, y * 4.0 - uT * 5.0))) - 0.5) * vec2(0.05, 0.03) * y;   // keeps it moving between two drawings
    vec2 uv = (cell + clamp(vec2(x * 0.5 + 0.5, 1.0 - y) + wob, 0.004, 0.996)) / uGrid.xy;
    float v = texture2D(uSheet, uv).r, soft = texture2D(uSheet, uv, 2.4).r, wide = texture2D(uSheet, uv, 4.6).r;
    float base = smoothstep(uGrid.w + 0.012, uGrid.w + 0.13, y), a = smoothstep(0.1, 0.42, v), ink = smoothstep(0.1, 0.42, soft) * (1.0 - a) * 0.88;   // the drawn floor line melts into the glowing ground
    float part = mix(1.0, (1.0 - smoothstep(0.2, 0.46, y)) * smoothstep(0.2, 0.5, abs(x)) * 0.8, uFront), k0 = pw * base * part;
    vec3 c = mix(vC * 0.94, mix(vC, vec3(1.0, 0.98, 0.8), 0.86), smoothstep(0.76, 1.0, v)) * a + vec3(0.03, 0.02, 0.02) * ink, glow = vC * (wide * (0.4 + 0.45 * surge)) * (1.0 - ink) * (1.0 - a);
    gl_FragColor = vec4((c + glow + vec3(1.0) * bolt) * k0, clamp(a + ink + wide * 0.22 + bolt * 0.8, 0.0, 1.0) * k0); return;
  }
  float t = uT * (1.5 + surge * 1.6) + seed * 17.0, asp = vS.w;
  vec2 q = vec2(x * 1.5, y * asp * 1.5);
  float big = n(q * vec2(1.5, 0.75) + vec2(seed * 9.0, -t * 1.25)), mid = n(q * vec2(3.4, 1.5) + vec2(4.0, -t * 2.2)), fine = n(q * vec2(8.0, 3.2) + vec2(9.0, -t * 3.6));
  float lick = (big - 0.5) * 0.95 + (mid - 0.5) * 0.6 + (fine - 0.5) * 0.22;
  float up = clamp((y - 0.05) / 0.93, 0.0, 1.0), wide = 0.7 * pow(1.0 - up, 0.62) * (0.62 + 0.38 * smoothstep(0.0, 0.2, up));
  float f = wide - abs(x + (big - 0.5) * 0.4 * up) + lick * (0.16 + 0.42 * up) - 0.05;          // > 0 inside the flame
  float feet = smoothstep(0.0, 0.1, y);
  float rim = smoothstep(0.0, 0.05, f) * (1.0 - smoothstep(0.05, 0.3, f)), body = smoothstep(0.0, 0.42, f);
  float ink = smoothstep(-0.085, -0.03, f) * (1.0 - smoothstep(0.0, 0.05, f)) * smoothstep(0.34, 0.6, fine * 0.5 + mid * 0.6 + 0.12);
  float halo = exp(-max(0.0, -f) * 6.5) * (1.0 - smoothstep(0.55, 1.0, abs(x))) * (1.0 - smoothstep(0.8, 1.0, y));
  float streak = smoothstep(0.52, 0.86, n(vec2(x * 13.0 + seed, y * 1.3 - t * 1.7))) * body;     // energy racing upward
  float front = mix(1.0, (1.0 - smoothstep(0.1, 0.5, y)) * 0.55, uFront);
  vec3 light = vC * (rim * 1.05 + body * (0.34 + 0.2 * surge) + halo * 0.3 + streak * 0.5) + hot * (rim * rim * 0.55 * (0.5 + mid) + streak * 0.35 * surge) + vec3(1.0) * bolt;
  float k0 = pw * feet * front, cover = clamp(ink * 0.85 + rim * 0.55 + body * 0.24, 0.0, 1.0);
  light *= 1.0 - ink * 0.9;
  gl_FragColor = vec4((light + vec3(0.03, 0.02, 0.02) * ink) * k0, max(cover, bolt * 0.8) * k0);
}`;
const GROUND_V = `
attribute vec4 iPos; attribute vec4 iSize; attribute vec3 iCol; varying vec2 vQ; varying vec3 vS; varying vec3 vC;
void main() {
  vQ = position.xy * 2.0; vS = vec3(iSize.z, iSize.w, iPos.w); vC = iCol; float r = iPos.w > 1.0 ? 0.0 : 1.7 + 1.5 * min(iSize.z, 2.0);   // the second flame of a very strong aura has no ground of its own
  vec4 mv = viewMatrix * vec4(iPos.xyz + vec3(position.x * r * 2.0, 0.05, position.y * r * 2.0), 1.0); gl_Position = projectionMatrix * mv;
  vec4 c = projectionMatrix * vec4(mv.xyz * (1.0 - 0.28 / max(1.0, -mv.z)), 1.0); gl_Position.z = c.z / c.w * gl_Position.w;
}`;
const GROUND_F = `
uniform float uT; varying vec2 vQ; varying vec3 vS; varying vec3 vC; ${NOISE}
void main() {
  float r = length(vQ); if (r > 1.0) discard; float s = vS.x, surge = vS.y, seed = floor(vS.z * 50.0), pw = clamp(s, 0.0, 1.0), a = atan(vQ.y, vQ.x) / 6.2832 + 0.5;
  float line = 0.0, glow = 0.0;
  for (int i = 0; i < 2; i++) {   // jagged cracks running outward, the second set shorter and between the first
    float fi = float(i), m = 7.0 + fi * 6.0, w = a * m + (n(vec2(r * 7.0, seed + fi * 9.0 + 0.0)) - 0.5) * 1.1 * r, c = floor(w), len = (0.45 + 0.5 * h(vec2(c, seed + fi))) * (1.0 - fi * 0.35) * (0.35 + 0.65 * pw);
    float d = abs(fract(w) - 0.5 + (h(vec2(c, seed + 3.0)) - 0.5) * 0.5 + (n(vec2(r * 19.0, c + seed)) - 0.5) * 0.35) * r * 6.2832 / m, live = 1.0 - smoothstep(len * 0.7, len, r);
    line = max(line, smoothstep(0.022, 0.006, d) * live); glow = max(glow, smoothstep(0.075, 0.0, d) * live);
  }
  float beat = 0.75 + 0.25 * sin(uT * 7.0 - r * 9.0), pool = pow(1.0 - r, 2.2), up = smoothstep(0.12, 0.45, s);
  vec3 light = vC * (glow * 0.75 * beat * up + pool * (0.28 + 0.4 * surge)) + mix(vC, vec3(1.0), 0.65) * line * beat * up;
  float ink = smoothstep(0.02, 0.11, glow) * (1.0 - glow * 0.9) * 0.75 * up;
  gl_FragColor = vec4(light * pw, (ink + pool * 0.2 + line * 0.6) * pw);
}`;
const ART_V = `
attribute vec4 iPos; attribute vec4 iSize; attribute vec4 iUV; attribute vec3 iCol; attribute vec2 iFx; varying vec2 vUv; varying vec4 vK; varying vec3 vC; varying vec2 vP;
void main() {   // iPos.w = depth shift toward the lens, iSize = w, h, turn, kind (0 stone, 1 lightning, 2 ink mark, 3 ink mark lying on the ground)
  float c = cos(iSize.z), s = sin(iSize.z); vec2 q = position.xy * iSize.xy; q = vec2(q.x * c - q.y * s, q.x * s + q.y * c); vec4 mv;
  if (iSize.w > 2.5) mv = viewMatrix * vec4(iPos.xyz + vec3(q.x, 0.06, -q.y), 1.0); else { mv = viewMatrix * vec4(iPos.xyz, 1.0); mv.xy += q; }
  gl_Position = projectionMatrix * mv; vec4 d = projectionMatrix * vec4(mv.xyz * (1.0 - iPos.w / max(1.0, -mv.z)), 1.0); gl_Position.z = d.z / d.w * gl_Position.w;
  vUv = vec2(iUV.x + (position.x + 0.5) * iUV.z, iUV.y + (0.5 - position.y) * iUV.w); vK = vec4(iSize.w, iFx, 0.0); vC = iCol; vP = position.xy * 2.0;
}`;
const ART_F = `
uniform sampler2D uTex; varying vec2 vUv; varying vec4 vK; varying vec3 vC; varying vec2 vP;
void main() {
  vec4 t = texture2D(uTex, vUv); float a = t.a * vK.y, rimmed = (1.0 - smoothstep(0.86, 1.0, abs(vP.x))) * (1.0 - smoothstep(0.86, 1.0, abs(vP.y))); vec3 c, glow = vec3(0.0);
  if (vK.x < 0.5) c = t.rgb * mix(vec3(1.0, 0.97, 0.92), vC * 1.25 + 0.12, 0.2 + 0.3 * vK.z * smoothstep(0.55, 0.0, vP.y + 0.6));   // stones catch the light of the aura from below
  else { float soft = texture2D(uTex, vUv, 3.0).a * rimmed; c = mix(vec3(0.03, 0.02, 0.02), mix(vC, vec3(1.0, 0.97, 0.9), 0.35 + 0.65 * vK.z), smoothstep(0.35, 0.8, t.r)); glow = vC * soft * (vK.x < 1.5 ? 0.9 : 0.75) * vK.y; }
  gl_FragColor = vec4(c * a + glow * (1.0 - a), max(a, glow.r * 0.15));
}`;
const AIR_F = `
uniform sampler2D uTex; uniform vec2 uC; uniform vec4 uA; uniform float uT; uniform vec2 uTexel; varying vec2 vUv; ${NOISE}
void main() {   // uC = the piece on screen, uA = haze strength, ring radius, ring strength, reach (all in pixels / 0-1)
  vec2 p = gl_FragCoord.xy - uC; float d = length(p), k = d / uA.w; vec2 dir = p / max(d, 1.0);
  float haze = uA.x * (1.0 - smoothstep(0.35, 1.0, k)) * (0.25 + 0.75 * smoothstep(0.1, 0.35, k)), w = uA.w * 0.13, z = (d - uA.y) / w, ring = uA.z * exp(-z * z) * (1.0 - smoothstep(0.8, 1.0, k));
  if (haze + abs(ring) < 0.004) discard;
  vec2 q = p / uA.w * 9.0; vec2 off = (vec2(n(q + vec2(0.0, -uT * 5.0)), n(q * 1.3 + vec2(7.0, -uT * 6.0))) - 0.5) * haze * uA.w * 0.085 - dir * ring * uA.w * 0.07 * z;
  off -= dir * haze * uA.w * 0.02 * sin(k * 26.0 - uT * 16.0);
  vec2 lo = uTexel * 0.5, hi = 1.0 - lo; float split = 1.0 + abs(ring) * 0.25;
  vec4 c = texture2D(uTex, clamp(vUv + off * uTexel, lo, hi)); c.r = texture2D(uTex, clamp(vUv + off * split * uTexel, lo, hi)).r; c.b = texture2D(uTex, clamp(vUv + off / split * uTexel, lo, hi)).b;
  gl_FragColor = c;
}`;

const _v = new THREE.Vector3(), _q = new THREE.Vector3(), _m = new THREE.Matrix4(), _r = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _sz = new THREE.Vector2();
const ease = (cur, to, k) => cur + (to - cur) * Math.min(1, k);

export class QuotaAura {
  constructor(scene, { calm = false, sheet = AURA_SHEET } = {}) {
    this.on = true; this.calm = calm; this.list = new Map(); this.T = 0; this.warm = 3; this.loose = []; this.tremor = 0; this.face = 0; this.tall = 0.8;
    const plane = new THREE.PlaneGeometry(1, 1), g = this.geo = new THREE.InstancedBufferGeometry(); g.index = plane.index; g.setAttribute('position', plane.attributes.position); this.at = {};
    for (const [k, n] of [['iPos', 4], ['iSize', 4], ['iCol', 3]]) { this.at[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, this.at[k]); }
    g.instanceCount = 0; this.time = { value: 0 }; const tex = { value: null }, grid = { value: new THREE.Vector4() }, feet = { value: 0.06 }; this.sheet = null; this.codeBolt = { value: 1 };
    const mat = (v, f, front, depthTest = true) => new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: { uT: this.time, uFront: { value: front }, uSheet: tex, uGrid: grid, uFeet: feet, uBolt: this.codeBolt }, transparent: true, depthWrite: false, depthTest, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const put = (m, order) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; o.visible = false; scene.add(o); return o; };
    this.ground = put(mat(GROUND_V, GROUND_F, 0), 1); this.back = put(mat(SHELL_V, SHELL_F, 0), 1.5); this.front = put(mat(SHELL_V, SHELL_F, 1), 8);
    // the drawn pieces: stones, lightning, ring, cracked air
    const ag = this.artGeo = new THREE.InstancedBufferGeometry(); ag.index = plane.index; ag.setAttribute('position', plane.attributes.position); this.artAt = {};
    for (const [k, n] of [['iPos', 4], ['iSize', 4], ['iUV', 4], ['iCol', 3], ['iFx', 2]]) { this.artAt[k] = new THREE.InstancedBufferAttribute(new Float32Array(ART * n), n).setUsage(THREE.DynamicDrawUsage); ag.setAttribute(k, this.artAt[k]); }
    ag.instanceCount = 0; const artTex = { value: null }; this.drawn = false; this.marks = [];
    this.art = new THREE.Mesh(ag, new THREE.ShaderMaterial({ vertexShader: ART_V, fragmentShader: ART_F, uniforms: { uTex: artTex }, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }));
    this.art.frustumCulled = false; this.art.renderOrder = 7; this.art.visible = false; scene.add(this.art);
    // pebbles: dark rock with a black ink outline (the same stones a little bigger, seen from inside)
    const rock = new THREE.IcosahedronGeometry(1, 0), P = rock.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 0.72 + 0.4 * Math.abs(Math.sin(x * 5.1 + y * 9.7 + z * 3.3)); P.setXYZ(i, x * k, y * k * 0.78, z * k); } rock.computeVertexNormals();
    this.rocks = new THREE.InstancedMesh(rock, new THREE.MeshLambertMaterial({ color: 0x8d8a86, flatShading: true }), ROCKS); this.lines = new THREE.InstancedMesh(rock, new THREE.MeshBasicMaterial({ color: 0x0c0a08, side: THREE.BackSide }), ROCKS); this.lines.instanceMatrix = this.rocks.instanceMatrix;
    this.lines.material.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position * 1.24;'); };
    for (const o of [this.rocks, this.lines]) { o.frustumCulled = false; o.visible = false; o.count = 0; scene.add(o); }
    this.seeds = Array.from({ length: ROCKS }, (_, i) => { const r = (k) => { const x = Math.sin(i * 78.233 + k * 37.719) * 43758.5453; return x - Math.floor(x); }; return { a: r(1) * 6.283, r: 0.55 + r(2) * 1.15, v: 0.35 + r(3) * 0.5, p: r(4), s: 0.05 + r(5) ** 3 * 0.17, w: (r(6) - 0.5) * 5, o: r(7) }; });
    // the bent air
    this.air = null;
    this.load = () => {
      if (!sheet || this.loading) return; this.loading = true; const img = new Image();
      img.onload = () => { const t = new THREE.Texture(img); t.format = THREE.RedFormat; t.unpackAlignment = 1; t.flipY = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; tex.value = t; grid.value.set(sheet.cols, sheet.rows, sheet.fps, sheet.feet); feet.value = sheet.feet; this.sheet = { ...sheet, ratio: img.width / sheet.cols / (img.height / sheet.rows) }; this.warm = 3; };
      img.src = sheet.src;
      const pi = new Image(); pi.onload = () => { const t = new THREE.Texture(pi); t.flipY = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; artTex.value = t; this.drawn = true; this.codeBolt.value = 0; this.warm = 3; }; pi.src = POWER_SHEET.src;
    };
    if (typeof document !== 'undefined') { this.dark = document.createElement('div'); this.dark.id = 'qaDark'; this.dark.setAttribute('aria-hidden', 'true'); this.dark.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;opacity:0;display:none'; document.body.appendChild(this.dark); }
  }

  get count() { return this.list.size; }
  info() { return [...this.list.values()].map((a) => ({ id: a.id, level: +a.level.toFixed(2), rest: +a.rest.toFixed(2), surge: +a.surge.toFixed(2), p: a.p })); }
  clear() { this.list.clear(); this.loose.length = this.marks.length = 0; this.tremor = 0; this.write(); if (this.dark) this.dark.style.display = 'none'; }

  // The resting aura of one piece for this frame. pos = its feet, height = how tall it stands, rest 0-1 (0 lets it die down).
  want(id, rest, pos, [height, width], color, power) {
    let a = this.list.get(id);
    if (!a) { if (!rest || this.list.size >= MAX) return; a = this.make(id, color, power); }
    a.to = rest; a.x = pos.x; a.y = pos.y; a.z = pos.z; a.h = height; a.w = width; if (a.mode === 'rest') { a.color = color; a.p = power; }
  }
  make(id, color, p) { const a = { id, color, p, rest: 0, to: 0, surge: 0, age: 0, mode: 'rest', x: 0, y: 0, z: 0, h: 1.8, w: 0.9, seed: Math.random(), level: 0, ring: -1 }; this.list.set(id, a); return a; }
  // The power gathers over `ms` and holds until release().
  charge(id, pos, [height, width], color, { p = 1, ms = 800 } = {}) {
    if (!this.on) return; if (!this.list.has(id) && this.list.size >= MAX) this.list.delete(this.list.keys().next().value);
    const a = this.list.get(id) || this.make(id, color, p); Object.assign(a, { x: pos.x, y: pos.y, z: pos.z, h: height, w: width, color, p, ms: ms / 1000, age: 0, mode: 'charge', from: a.surge, glass: 0 });
    this.ring(a, 0.8 + 0.35 * p, 0.5);
  }
  // It breaks loose: shock wave, stones blown away. `stay` keeps the full aura burning (Kael at the end of "Level 5").
  release(id, { stay = false } = {}) {
    const a = this.list.get(id); if (!a || a.mode === 'rest') return; a.mode = stay ? 'stay' : 'fall'; a.age = 0; a.ring = 0; a.surge = 1.15;
    if (!this.on) return; this.ring(a, 1.15 + 0.45 * a.p, 0.6); if (a.glass) a.broken = this.T;
    const n = Math.min(26, Math.round(13 * a.p));
    for (let i = 0; i < n; i++) { const q = this.seeds[(i * 5 + 3) % ROCKS], sp = (3.2 + q.v * 4) * (0.7 + 0.3 * a.p); this.loose.push({ x: a.x + Math.cos(q.a) * q.r, y: a.y + 0.3 + q.p * 1.5, z: a.z + Math.sin(q.a) * q.r, vx: Math.cos(q.a) * sp, vy: 1.6 + q.o * 3.2, vz: Math.sin(q.a) * sp, s: q.s * 1.1, w: q.w * 3, floor: a.y, age: 0 }); }
    while (this.loose.length > 40) this.loose.shift();
  }
  // Justin's order: the ring first, then the stones lift, lightning flickers, and for the strongest the air cracks.
  ring(a, size, life) { this.marks.push({ cell: 'ring', kind: 3, x: a.x, y: a.y, z: a.z, w: size * 5.2, turn: Math.random() * 6.283, color: a.color, life, age: 0, grow: 0.25 }); }
  bolt(a) {
    const branch = Math.random() < 0.55, k = (0.55 + Math.random() * 0.5) * (0.8 + 0.25 * a.p), side = Math.random() < 0.5 ? -1 : 1, an = Math.random() * 6.283, r = 0.35 + Math.random() * 0.55 * a.p;
    this.marks.push({ cell: branch ? 'branch' : 'bolt', kind: 1, x: a.x + Math.cos(an) * r, y: a.y + a.h * (0.35 + Math.random() * 0.75), z: a.z + Math.sin(an) * r, w: side * k * (branch ? 1.5 : 0.85), turn: (Math.random() - 0.5) * 1.5, color: a.color, life: 0.1 + Math.random() * 0.09, age: 0, grow: 1 });
  }
  // Somebody with the full power still on: let it go.
  calmDown(id) { const a = this.list.get(id); if (a && a.mode !== 'rest') { a.mode = 'fall'; a.age = 0; } }

  update(dt) {
    this.T += dt; this.time.value = this.T; this.tremor = 0;
    if (!this.list.size && !this.loose.length && !this.marks.length) { if (this.warm > 0) { this.warm--; this.write(this.warm > 0); } else if (this.back.visible || this.rocks.visible || this.art.visible) this.write(); return; }
    for (const a of this.list.values()) {
      a.age += dt; a.rest = ease(a.rest, a.to, dt * 2.6);
      if (a.mode === 'charge') { const k = Math.min(1, a.age / a.ms); a.surge = Math.max(a.from * (1 - k), k * k * (0.72 + 0.28 * k)); if (a.age > a.ms + 9) { a.mode = 'fall'; a.age = 0; } }
      else if (a.mode === 'stay') a.surge = 1 + 0.15 * Math.exp(-a.age * 4);
      else if (a.mode === 'fall') { a.surge = Math.max(0, a.surge - dt * (a.age < 0.35 ? 0.35 : 0.95)); if (a.surge <= 0) a.mode = 'rest'; }
      if (a.ring >= 0) { a.ring += dt * 1.55; if (a.ring > 1) a.ring = -1; }
      const wild = a.mode === 'rest' ? (a.p >= CRACKS_AIR ? a.rest * 1.1 : 0) : 3 + 8 * Math.min(1, a.surge) * Math.min(1.6, a.p);   // bolts per second
      if (this.drawn && dt && Math.random() < wild * dt && this.marks.length < 14) this.bolt(a);
      if (a.p >= CRACKS_AIR && a.mode !== 'rest' && !a.glass && a.surge > 0.7) { a.glass = this.T || 0.001; a.broken = 0; a.turn = Math.random() * 6.283; }
      if (a.glass && !a.broken && a.mode === 'fall') a.broken = this.T; if (a.glass && a.broken && this.T - a.broken > 0.55) a.glass = 0;
      a.level = auraLevel(a.rest, a.surge, a.p); if (a.mode !== 'fall') this.tremor = Math.max(this.tremor, a.surge * a.p);
      if (a.mode === 'rest' && !a.to && a.rest < 0.02) this.list.delete(a.id);
    }
    for (let i = this.loose.length - 1; i >= 0; i--) { const q = this.loose[i]; q.age += dt; q.vy -= 9 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.floor + 0.05) { q.y = q.floor + 0.05; q.vy = Math.abs(q.vy) * 0.3; q.vx *= 0.5; q.vz *= 0.5; } if (q.age > 1.5) this.loose.splice(i, 1); }
    for (let i = this.marks.length - 1; i >= 0; i--) if ((this.marks[i].age += dt) > this.marks[i].life) this.marks.splice(i, 1);
    this.write();
  }
  write(warm = false) {
    let i = 0; const A = this.at, c = new THREE.Color();
    for (const a of this.list.values()) {
      const s = a.level, S = this.sheet, g = 1 + Math.max(0, s - 0.6) * 0.2; c.setHex(a.color, THREE.LinearSRGBColorSpace);   // the shaders work in screen colours
      let H = (a.h * 1.35 + 0.4) * g * 1.1, W = H * 0.92; if (S) { H = a.h * 1.04 / S.hole[1] * g * this.tall; W = Math.max(H * S.ratio, Math.min(H * S.ratio * 1.7, a.w * 0.78 / S.hole[0])); }   // the empty middle is fitted around the piece, wider for wide ones
      const add = (k, seed, lv) => { if (i >= MAX) return; A.iPos.setXYZW(i, a.x, a.y, a.z, seed); A.iSize.setXYZW(i, W * k, H * k, lv, Math.min(1.15, a.surge)); A.iCol.setXYZ(i, c.r, c.g, c.b); i++; };
      if (a.p >= 1.5 && s > 1) add(1.3, 1 + a.seed, Math.min(0.75, (s - 1) * 1.2));   // a second, bigger flame behind it
      add(1, a.seed, s);
    }
    if (warm) { A.iPos.setXYZW(0, 0, 0, 0, 0); A.iSize.setXYZW(0, 0, 0, 0, 0); i = 1; }   // one empty draw at the start of the first fight, so the shaders are ready before they are needed
    this.geo.instanceCount = i; for (const k in A) A[k].needsUpdate = true;
    this.ground.visible = this.back.visible = i > 0; this.front.visible = i > 0 && (warm || [...this.list.values()].some((a) => a.level > 0.7));
    let r = 0; const put = (x, y, z, s, spin) => { if (r >= ROCKS) return; _m.compose(_v.set(x, y, z), _r.setFromEuler(_e.set(spin, spin * 0.7, spin * 0.4)), _s.setScalar(s)); this.rocks.setMatrixAt(r++, _m); };
    for (const a of this.list.values()) {
      const lift = Math.min(1, a.level), n = Math.round(REST_ROCKS * a.rest * Math.min(1.6, a.p) + 30 * a.surge * Math.min(1.5, a.p)), top = a.h * (0.55 + 0.5 * a.surge), hang = a.surge > 0.05;
      if (a.mode === 'fall' && a.age < 0.5 && !this.calm) continue;   // they have just been blown away
      for (let k = 0; k < n; k++) {
        const q = this.seeds[(k + Math.floor(a.seed * 40)) % ROCKS], u = (this.T * q.v * (hang ? 0.45 : 0.32) + q.p) % 1, spread = q.r * (1 + 0.35 * a.surge), shake = hang ? Math.sin(this.T * 47 + k * 9) * 0.02 * a.surge : 0, an = q.a + this.T * 0.25;
        put(a.x + Math.cos(an) * spread + shake, a.y + 0.05 + u * top * (0.5 + q.o), a.z + Math.sin(an) * spread, q.s * lift * Math.min(1, u * 7) * Math.min(1, (1 - u) * 4), this.T * q.w + k);
      }
    }
    for (const q of this.loose) put(q.x, q.y, q.z, q.s * Math.min(1, (1.5 - q.age) * 3), q.age * q.w);
    this.writeArt(warm);
    if (warm) put(0, -50, 0, 0.001, 0);
    this.rocks.count = this.lines.count = r; this.rocks.visible = this.lines.visible = r > 0; this.rocks.instanceMatrix.needsUpdate = r > 0;
  }

  writeArt(warm) {
    let n = 0; const A = this.artAt, c = new THREE.Color(), S = POWER_SHEET;
    const add = (cell, kind, x, y, z, w, turn, color, alpha, light, push = 0, tall = 0) => {
      if (n >= ART || alpha <= 0) return; const [u, v, cw, ch] = POWER_CELLS[cell]; c.setHex(color, THREE.LinearSRGBColorSpace);
      A.iPos.setXYZW(n, x, y, z, push); A.iSize.setXYZW(n, w, tall || Math.abs(w) * ch / cw, turn, kind); A.iUV.setXYZW(n, u / S.w, v / S.h, cw / S.w, ch / S.h); A.iCol.setXYZ(n, c.r, c.g, c.b); A.iFx.setXY(n, Math.min(1, alpha), light); n++;
    };
    if (this.drawn) {
      for (const q of this.marks) if (q.kind === 3) { const k = q.age / q.life, e = 1 - (1 - k) ** 3, w = q.w * (q.grow + (1 - q.grow) * e); add('ring', 3, q.x, q.y, q.z, w, q.turn, q.color, 1.2 * (1 - k * k), 0.5, 0.28, w * 1.12); }   // the drawing is an ellipse seen from the side; lying on the floor it is stretched back to a circle
      for (const a of this.list.values()) if (a.glass) {   // cracked air: snaps in, hangs there, bursts outward on the release
        const t = this.T - a.glass, b = a.broken ? (this.T - a.broken) / 0.55 : 0, w = a.h * (1.35 + 0.4 * a.p) * (t < 0.07 ? 0.5 + 0.5 * t / 0.07 : t < 0.35 ? 1 : 1.12) * (1 + b * 0.7); add('glass', 2, a.x, a.y + a.h * 0.72, a.z, w, a.turn, a.color, 1 - b, 0.6, -0.5);
      }
      // big stones drift up around the piece, higher and more of them as the power builds
      for (const a of this.list.values()) {
        if (a.mode === 'fall' && a.age < 0.4) continue; const m = Math.round((a.p >= CRACKS_AIR ? 2 * a.rest : 0) + 6 * Math.min(1, a.surge * 1.3) * Math.min(1.5, a.p));
        for (let i = 0; i < m; i++) { const q = this.seeds[(i * 7 + 11 + Math.floor(a.seed * 30)) % ROCKS], an = i / Math.max(4, m) * 6.283 + a.seed * 6 + this.T * 0.12, r0 = (0.95 + q.o * 0.75) * (0.85 + 0.2 * a.p), near = Math.max(0, Math.cos(an - this.face)), up = Math.min(1, a.mode === 'rest' ? a.rest : a.surge * 1.3 + 0.1 - i * 0.04);
          const r = r0 * (1 + 0.55 * near);   // stones on the viewer's side keep clear of the piece
          if (up > 0.03) add('stone' + (i % 4), 0, a.x + Math.cos(an) * r + Math.sin(this.T * 41 + i * 7) * 0.012 * a.surge, a.y + 0.15 + up * a.h * (0.15 + 0.75 * q.p) + Math.sin(this.T * 1.7 + i * 2) * 0.05, a.z + Math.sin(an) * r, (0.34 + 0.2 * (i % 4)) * (0.8 + 0.3 * q.v) * (i % 2 ? 1 : -1), Math.sin(this.T * 0.9 + i) * 0.1, a.color, up * 3, Math.min(1, a.level)); }
      }
      for (const q of this.marks) if (q.kind === 1) add(q.cell, 1, q.x, q.y, q.z, q.w, q.turn, q.color, q.age < q.life * 0.25 || q.age > q.life * 0.45 ? 1 : 0.35, 1 - 0.7 * q.age / q.life, 0.4);
    }
    if (warm && !n) add('stone0', 0, 0, -50, 0, 0.001, 0, 0xffffff, 1, 0);
    this.artGeo.instanceCount = n; this.art.visible = n > 0; if (n) for (const k in A) A[k].needsUpdate = true;
  }

  // After the picture is drawn: bend the air around the strongest power-up, and darken the rest of the world.
  after(renderer, camera) {
    { const m = camera.matrixWorldInverse.elements; this.tall = Math.max(0.62, Math.min(1, Math.abs(m[5]) * 1.08)); }   // seen from above a standing piece looks shorter, so its flame does too
    { const l = this.list.values().next().value; if (l) this.face = Math.atan2(camera.position.z - l.z, camera.position.x - l.x); }
    let a = null, best = 0.03; for (const q of this.list.values()) { const k = q.surge * q.p; if (k > best) { best = k; a = q; } }
    const D = this.dark; if (!a) { if (D && D.style.display !== 'none') { D.style.display = 'none'; D.style.opacity = 0; } this.bent = false; return; }
    const cv = renderer.domElement, c = _v.set(a.x, a.y + a.h * 0.5, a.z).project(camera), e = _q.set(0, a.h, 0).applyQuaternion(camera.quaternion).length(), dist = Math.max(1, camera.position.distanceTo(_s.set(a.x, a.y, a.z)));
    if (c.z > 1) return;
    const px = e * camera.projectionMatrix.elements[5] / dist / 2;   // the piece's height as a share of the screen
    if (D) { const x = (c.x * 0.5 + 0.5) * 100, y = (0.5 - c.y * 0.5) * 100, R = Math.round(px * cv.clientHeight * (0.9 + 0.4 * a.p)); D.style.display = ''; D.style.background = `radial-gradient(circle at ${x.toFixed(1)}% ${y.toFixed(1)}%,#0000 ${R}px,#07050acc ${R * 2.6 | 0}px)`; D.style.opacity = Math.min(1, a.surge * (0.45 + 0.35 * a.p)).toFixed(3); }
    if (this.calm) return;
    renderer.getDrawingBufferSize(_sz); const W = Math.min(1024, _sz.x), H = Math.min(1024, _sz.y), cx = (c.x * 0.5 + 0.5) * _sz.x, cy = (c.y * 0.5 + 0.5) * _sz.y;
    if (cx < -W / 2 || cy < -H / 2 || cx > _sz.x + W / 2 || cy > _sz.y + H / 2) return;
    if (!this.air) { const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }', fragmentShader: AIR_F, uniforms: { uTex: { value: null }, uC: { value: new THREE.Vector2() }, uA: { value: new THREE.Vector4() }, uT: this.time, uTexel: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false }), s = new THREE.Scene(), o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); o.frustumCulled = false; s.add(o); this.air = { s, m, cam: new THREE.Camera(), tex: null }; }
    const A = this.air, U = A.m.uniforms; if (!A.tex || A.tex.image.width !== W || A.tex.image.height !== H) { if (A.tex) A.tex.dispose(); A.tex = new THREE.FramebufferTexture(W, H); A.tex.minFilter = A.tex.magFilter = THREE.LinearFilter; U.uTex.value = A.tex; U.uTexel.value.set(1 / W, 1 / H); }
    const ox = Math.round(Math.max(0, Math.min(_sz.x - W, cx - W / 2))), oy = Math.round(Math.max(0, Math.min(_sz.y - H, cy - H / 2))), reach = Math.min(500, px * _sz.y * (1.25 + 0.6 * a.p));
    const ring = a.ring >= 0 ? a.ring : 0; U.uC.value.set(cx - ox, cy - oy); U.uA.value.set(Math.min(0.55, a.surge * (0.12 + 0.18 * a.p)), ring * reach, a.ring >= 0 ? (1 - ring) * Math.min(1.5, a.p) : 0, reach);
    renderer.copyFramebufferToTexture(new THREE.Vector2(ox, oy), A.tex);
    // draw it back over the same patch (gl_FragCoord counts from the corner of the canvas)
    U.uC.value.set(cx, cy); const pr = renderer.getPixelRatio(), auto = renderer.autoClear; renderer.autoClear = false; renderer.setViewport(ox / pr, oy / pr, W / pr, H / pr); renderer.render(A.s, A.cam); renderer.setViewport(0, 0, _sz.x / pr, _sz.y / pr); renderer.autoClear = auto; this.bent = true;
  }
}
