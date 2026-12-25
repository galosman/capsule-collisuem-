// Capsule Coliseum: how an Ink-Touched capsule looks on the board (v2.154; who gets one and the colours: inkTouched.js).
// Code only, no pictures. A drawn capsule (billboard) keeps its material and gets a bigger fragment shader: the look's tint and
// a rim found from the drawing's own alpha, so it follows every pose. A 3D piece gets copies of its materials with the tint and
// a fresnel rim. Sparkles are one Points per piece, moved by the graphics card, all sharing one geometry and one material a look.
import * as THREE from '../vendor/three.module.min.js';
import { VARIANTS, VARIANT_IDS, inkTint } from './inkTouched.js';

const uT = { value: 0 }, uPx = { value: 600 };
const RIM = 0.05;   // rim width on the board
const COLOR = Object.fromEntries(VARIANT_IDS.map((id) => [id, new THREE.Color(VARIANTS[id].glow)]));
const TINT = `
uniform float uInkT; uniform vec3 uInkC;
vec3 inkTint(vec3 lin, vec2 p){
  vec3 c = pow(max(lin, vec3(0.0)), vec3(0.4545)); float l = dot(c, vec3(0.299, 0.587, 0.114));
#if INK == 0
  vec3 G = vec3(0.898, 0.722, 0.357);
  c = mix(c, min(vec3(1.0), G * (0.55 + l * 0.85)), smoothstep(0.18, 0.7, l) * 0.82);
  c += G * 0.45 * pow(max(0.0, sin(p.y * 2.6 + p.x * 1.7 - uInkT * 1.5)), 22.0);
#elif INK == 1
  float d = l * l * 0.75; c = mix(vec3(d + 0.03, d * 0.8 + 0.01, d * 0.8 + 0.02), vec3(0.93, 0.34, 0.18), smoothstep(0.55, 0.95, l) * 0.8);
#else
  c = mix(vec3(0.035, 0.04, 0.055), vec3(0.96, 0.95, 0.92), smoothstep(0.3, 0.52, l));
#endif
  return pow(c, vec3(2.2));
}
float inkPulse(){
#if INK == 1
  return 0.72 + 0.28 * sin(uInkT * 4.2) * sin(uInkT * 1.3);
#else
  return 0.92 + 0.08 * sin(uInkT * 2.0);
#endif
}
`;
const head = (id) => '#define INK ' + VARIANT_IDS.indexOf(id) + '\n' + TINT;

function dressSprite(bb, id) {
  const m = bb.mat, was = m.onBeforeCompile, uRim = { value: new THREE.Vector2(0.03, 0.03) }; let geo = null;
  bb.plane.onBeforeRender = () => {   // the rim stays as wide on the board whatever size the drawing is
    if (geo === bb.plane.geometry) return; geo = bb.plane.geometry; if (!geo.boundingBox) geo.computeBoundingBox();
    const b = geo.boundingBox; uRim.value.set(RIM / Math.max(0.1, b.max.x - b.min.x), RIM / Math.max(0.1, b.max.y - b.min.y));
  };
  m.onBeforeCompile = (s, r) => {
    was(s, r); Object.assign(s.uniforms, { uInkT: uT, uInkC: { value: COLOR[id] }, uRim });
    s.fragmentShader = head(id) + 'uniform vec2 uRim;\n' + s.fragmentShader.replace('vec3(1.0), uFlash);', `vec3(1.0), 0.0);
    {
      float a0 = texture2D(map, vMapUv).a, hi = 0.0, lo = 1.0;
      for (int i = 0; i < 8; i++) { float q = float(i) * 0.7854; vec2 uv = vMapUv + vec2(cos(q), sin(q)) * uRim; float a = texture2D(map, clamp(uv, 0.0, 1.0)).a; hi = max(hi, a); lo = min(lo, a); }
      vec3 glow = uInkC * inkPulse();
      if (a0 >= 0.5) { diffuseColor.rgb = inkTint(diffuseColor.rgb, vMapUv * 4.0); diffuseColor.rgb = mix(diffuseColor.rgb, glow, (1.0 - lo) * 0.45); }
      else if (hi >= 0.5) diffuseColor = vec4(glow + vec3(0.12), opacity);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), uFlash);
    }`);
  };
  m.customProgramCacheKey = () => 'inkSprite-' + id; m.needsUpdate = true;
}
function dressSolid(root, id) {
  const made = new Map(), c = new THREE.Color();
  const hook = (m) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uInkT: uT, uInkC: { value: COLOR[id] } });
      s.fragmentShader = head(id) + s.fragmentShader.replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
        { vec3 vp = vViewPosition; gl_FragColor.rgb = inkTint(min(gl_FragColor.rgb, vec3(1.0)) * 0.82, vp.xy * 1.4);
          float f = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vp))), 0.0, 1.0), 2.2); gl_FragColor.rgb = mix(gl_FragColor.rgb, uInkC * 1.1 * inkPulse(), smoothstep(0.12, 0.5, f)); }`);
    };
    m.customProgramCacheKey = () => 'inkSolid-' + id; m.userData.rehook = hook;
  };
  root.traverse((o) => {
    const m = o.material; if (!o.isMesh || !m || Array.isArray(m) || m.blending === THREE.AdditiveBlending || !m.color) return;
    if (!made.has(m)) {
      const n = m.clone(); n.userData = { ...m.userData, shared: false };
      if (m.isMeshStandardMaterial) hook(n);
      else { c.copy(m.color).convertLinearToSRGB(); n.color.setRGB(...inkTint(id, c.r, c.g, c.b), THREE.SRGBColorSpace); }
      made.set(m, n);
    }
    o.material = made.get(m);
  });
}

/* ---------------- sparkles ---------------- */
let dots = null; const dotMats = {};
function dotGeo() {
  if (dots) return dots;
  const n = 9, p = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.34 + 0.24 * ((i * 0.618) % 1); p.set([Math.cos(a) * r, 0, Math.sin(a) * r], i * 3); s[i] = (i * 0.618034) % 1; }
  dots = new THREE.BufferGeometry(); dots.setAttribute('position', new THREE.BufferAttribute(p, 3)); dots.setAttribute('seed', new THREE.BufferAttribute(s, 1)); dots.userData.shared = true;
  return dots;
}
function dotMat(id) {
  if (dotMats[id]) return dotMats[id];
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT, uPx, uC: { value: new THREE.Color().setHex(VARIANTS[id].glow, THREE.LinearSRGBColorSpace) } }, defines: { INK: VARIANT_IDS.indexOf(id) },
    vertexShader: `attribute float seed; uniform float uT, uPx; varying float vA, vS;
      void main(){ float t = fract(uT * (INK == 1 ? 0.7 : 0.16) + seed * 7.0 + modelMatrix[3].x), k = seed * 6.283; vec3 p = position;
      #if INK == 1
        p.y = 0.2 + 1.5 * fract(seed * 5.0 + floor(uT * 0.7 + seed * 7.0) * 0.37); vA = step(t, 0.3) * step(0.4, fract(t * 23.0));
      #else
        p.y = 0.1 + t * 1.9; p.x += sin(t * 5.0 + k) * 0.13; p.z += cos(t * 4.0 + k) * 0.13; vA = smoothstep(0.0, 0.15, t) * smoothstep(1.0, 0.7, t);
      #endif
        vS = seed * 9.0 + t * 7.0; vec4 q = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = uPx * (INK == 1 ? 0.3 : 0.15) / -q.z; }`,
    fragmentShader: `uniform vec3 uC; varying float vA, vS;
      void main(){ vec2 p = gl_PointCoord - 0.5; float a = 0.0, w = 0.0;
      #if INK == 0
        float c = cos(vS), s = sin(vS); p = mat2(c, -s, s, c) * p; a = step(abs(p.x) * (1.6 + 1.2 * abs(s)) + abs(p.y), 0.42); w = 0.5 + 0.5 * sin(vS * 2.0);
      #elif INK == 1
        float c = cos(vS * 3.0), s = sin(vS * 3.0); p = mat2(c, -s, s, c) * p; float z = abs(p.x - 0.1 * (abs(fract(p.y * 4.0) - 0.5) * 4.0 - 1.0)); a = smoothstep(0.09, 0.02, z) * step(abs(p.y), 0.44); w = smoothstep(0.05, 0.0, z);
      #else
        float d = length(p); a = smoothstep(0.5, 0.1, d) * 0.85; w = smoothstep(0.24, 0.05, d);
      #endif
        a *= vA; if (a < 0.03) discard; gl_FragColor = vec4(mix(uC, vec3(1.0), w * 0.7), a); }`
  });
  m.userData.shared = true; return (dotMats[id] = m);
}

/* ---------------- the name over an enemy ---------------- */
const tags = {};
function tagMat(id) {
  if (tags[id]) return tags[id];
  const V = VARIANTS[id], c = document.createElement('canvas'); c.width = 320; c.height = 64; const g = c.getContext('2d');
  g.font = '900 31px system-ui,-apple-system,"Segoe UI",sans-serif'; const t = '★ ' + V.name.toUpperCase(), w = Math.min(310, g.measureText(t).width + 34), x = (320 - w) / 2;
  g.fillStyle = 'rgba(8,9,14,.86)'; g.strokeStyle = V.color; g.lineWidth = 4; g.beginPath(); g.roundRect(x + 2, 8, w - 4, 48, 14); g.fill(); g.stroke();
  g.fillStyle = V.color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 160, 34, w - 20);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }); m.userData.shared = true;
  return (tags[id] = m);
}

// Dresses a finished piece. Returns { id, dots, tag } (tag only when `label`), all children of root.
export function dressVariant(root, id, { label = false, y = 2.4, scale = 1 } = {}) {
  if (!VARIANTS[id]) return null;
  if (root.userData.ink) dressSprite(root.userData.ink, id); else dressSolid(root.userData.body, id);
  const pts = new THREE.Points(dotGeo(), dotMat(id)); pts.frustumCulled = false; pts.renderOrder = 4; pts.raycast = () => {}; pts.scale.set(scale, 1, scale); root.add(pts);
  let tag = null; if (label) { tag = new THREE.Sprite(tagMat(id)); tag.scale.set(1.5, 0.3, 1); tag.position.y = y + 0.27; tag.renderOrder = 31; tag.raycast = () => {}; root.add(tag); }
  return { id, dots: pts, tag };
}
export function tickInk(t, renderer, camera) {
  uT.value = t % 3600; uPx.value = renderer.domElement.height / (2 * Math.tan((camera.fov || 40) * Math.PI / 360));
}

/* ---------------- the reveal: an ink ring bursting out over the tile ---------------- */
export function inkRing(id, pos) {
  const V = VARIANTS[id], geo = new THREE.PlaneGeometry(5.2, 5.2); geo.rotateX(-Math.PI / 2);
  const uK = { value: 0 }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uK, uC: { value: new THREE.Color().setHex(V.ring, THREE.LinearSRGBColorSpace) } },
    vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uK; uniform vec3 uC; varying vec2 vP;
      void main(){ float d = length(vP), a = atan(vP.y, vP.x), R = 0.12 + 0.72 * uK, rough = 0.022 * sin(a * 3.0 + 1.0) + 0.012 * sin(a * 8.0) + 0.006 * sin(a * 21.0);
        float w = 0.13 * (1.0 - uK * 0.75), ring = smoothstep(w, w * 0.35, abs(d - R + rough)), soft = 0.4 * smoothstep(R, 0.0, d) * (1.0 - uK), f = 1.0 - smoothstep(0.6, 1.0, uK);
        vec3 ink = mix(vec3(0.03, 0.03, 0.05), uC, smoothstep(w, w * 0.2, abs(d - R + rough * 0.6 - 0.02))); float al = max(ring, soft) * f; if (al < 0.01) discard; gl_FragColor = vec4(mix(uC, ink, ring), al); }` });
  const q = new THREE.Mesh(geo, m); q.position.set(pos.x, pos.y + 0.12, pos.z); q.renderOrder = 3; q.raycast = () => {};
  return { mesh: q, set: (k) => { uK.value = k; }, done: () => { q.removeFromParent(); geo.dispose(); m.dispose(); } };
}

/* ---------------- the animated ally ring (15 wins in a row) ---------------- */
let ringGeo = null, ringMat = null;
export function allyRing(fp = null) {
  if (!ringGeo) {
    ringGeo = new THREE.PlaneGeometry(1.7, 1.7); ringGeo.rotateX(-Math.PI / 2); ringGeo.userData.shared = true;
    ringMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT },
      vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uT; varying vec2 vP;
        void main(){ float d = length(vP), a = atan(vP.y, vP.x) + uT * 0.6, r = smoothstep(0.045, 0.015, abs(d - 0.8)), n = smoothstep(0.03, 0.01, abs(d - 0.91)) * step(0.5, fract(a * 3.8197 - uT * 0.35));
          float k = 0.5 + 0.5 * sin(a * 2.0); vec3 c = mix(vec3(0.22, 0.91, 1.0), vec3(1.0, 0.79, 0.36), smoothstep(0.35, 0.65, k)); float al = r * (0.45 + 0.5 * pow(abs(k * 2.0 - 1.0), 2.0)) + n * 0.6;
          if (al < 0.02) discard; gl_FragColor = vec4(c, al); }` });
    ringMat.userData.shared = true;
  }
  const q = new THREE.Mesh(ringGeo, ringMat); q.position.y = 0.055; q.renderOrder = 2; q.raycast = () => {}; if (fp) q.scale.set(fp.cols * 0.95, 1, fp.rows * 0.95);
  return q;
}
