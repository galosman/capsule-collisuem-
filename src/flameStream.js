// A flamethrower (v2.198, Justin about fire Therma's Flame Burst: "I want the move to be like a flamethrower"): fire that keeps
// pouring from a pair of hands to wherever it is aimed, and goes on burning on the ground for a moment. One draw call, nothing
// is loaded. Any character can use it: `const jet = fx.flames({ from: () => handPosition })`, move `jet.aim` while it runs,
// `jet.lick(tile, seconds)` = small flames stay on a tile for a moment, `jet.burn(tiles)` = they stay until `burn(null)`, `jet.stop()` = the stream runs dry and cleans up after itself.
import { THREE } from './models.js';

export const JET = { max: 260, rate: 230, life: 0.44, wide: 0.34, licks: 34, ground: 9 };   // most flames at once, flames per second, seconds one flies, spread at the far end, flames per second on a tile just hit and on one that burns for turns

const VERT = `
attribute vec4 spot;   // where it is, how big
attribute vec3 heat;   // 0..1 how burnt out, its own random number, 1 = on the ground
varying vec2 vUv; varying vec3 vHeat;
void main() {
  vUv = uv * 2.0 - 1.0; vHeat = heat;
  vec4 mv = modelViewMatrix * vec4(spot.xyz, 1.0);
  float a = heat.y * 6.283 + heat.x * 1.6 * (heat.y - 0.5), s = sin(a), c = cos(a);
  vec2 q = heat.z > 0.5 ? position.xy * vec2(0.8, 1.25) : mat2(c, s, -s, c) * position.xy;
  mv.xy += q * spot.w; mv.z += 0.55;   // a little closer to the lens, so it burns around people and not behind them
  gl_Position = projectionMatrix * mv;
}`;
// Drawn like the flames in her pictures: a white-yellow heart, orange, a deep orange rim, all with ragged edges.
const FRAG = `
varying vec2 vUv; varying vec3 vHeat;
float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
void main() {
  float age = vHeat.x, seed = vHeat.y * 40.0;
  vec2 p = vUv; if (vHeat.z > 0.5) p.x *= 1.0 + 0.9 * smoothstep(-0.4, 1.0, p.y);   // flames on the ground run to a tip
  float rag = n(p * 2.6 + seed - vec2(0.0, age * 2.5)) * 0.62 + n(p * 6.0 + seed) * 0.28;
  float f = 1.0 - length(p) - rag * (0.45 + 0.55 * age);
  if (f < 0.02) discard;
  float hot = f * 1.55 + 0.3 - age * 0.72;
  vec3 c = mix(vec3(0.86, 0.20, 0.03), vec3(1.0, 0.44, 0.06), smoothstep(0.05, 0.22, hot));
  c = mix(c, vec3(1.0, 0.78, 0.22), smoothstep(0.34, 0.46, hot));
  c = mix(c, vec3(1.0, 0.97, 0.76), smoothstep(0.62, 0.8, hot));
  float a = smoothstep(0.02, 0.09, f) * (1.0 - smoothstep(0.72, 1.0, age));
  gl_FragColor = vec4(c * a, a * 0.62);   // half light, half paint: it glows, and still shows on a bright map
}`;

export function createFlames(group, { from, max = JET.max, power = 1 } = {}) {
  const geo = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1);
  geo.index = quad.index; geo.setAttribute('position', quad.attributes.position); geo.setAttribute('uv', quad.attributes.uv);
  const spot = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), heat = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  spot.setUsage(THREE.DynamicDrawUsage); heat.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('spot', spot); geo.setAttribute('heat', heat); geo.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 8; group.add(mesh);
  const bits = [], tiles = [], rnd = (a) => (Math.random() * 2 - 1) * a;
  let owed = 0, running = !!from, age = 0, ground = null, due = 0;
  const jet = {
    aim: new THREE.Vector3(),
    lick(at, sec = 0.8) { tiles.push({ at: at.clone(), left: sec, all: sec, owed: 0 }); },
    burn(list) { ground = list && list.length ? list.map((p) => p.clone()) : null; },
    stop() { running = false; },
    get count() { return bits.length; },
    update(dt) {
      age += dt;
      if (running) {
        const a = from(), len = a.distanceTo(jet.aim) || 1;
        for (owed += dt * JET.rate * power; owed >= 1; owed--) if (bits.length < max) {
          const b = jet.aim.clone(); b.x += rnd(JET.wide); b.y += rnd(JET.wide * 0.8); b.z += rnd(JET.wide);
          bits.push({ a: a.clone(), b, t: Math.random() * dt, life: JET.life * (0.8 + Math.random() * 0.45) * Math.max(0.8, Math.min(1.5, len / 1.8)), s: 0.75 + Math.random() * 0.5, r: Math.random(), up: 0.25 + Math.random() * 0.45 });
        }
      }
      for (const q of tiles) {
        q.left -= dt; const k = Math.max(0, q.left / q.all);
        for (q.owed += dt * JET.licks * (0.35 + 0.65 * k); q.owed >= 1; q.owed--) if (q.left > 0 && bits.length < max) {
          const a = q.at.clone(); a.x += rnd(0.38); a.z += rnd(0.38); const b = a.clone(); b.y += 0.35 + Math.random() * 0.45;
          bits.push({ a, b, t: 0, life: 0.34 + Math.random() * 0.26, s: (0.45 + Math.random() * 0.35) * (0.6 + 0.4 * k), r: Math.random(), low: 1 });
        }
      }
      if (ground) for (due += dt * JET.ground * ground.length; due >= 1; due--) if (bits.length < max) {
        const a = ground[Math.floor(Math.random() * ground.length)].clone(); a.x += rnd(0.42); a.z += rnd(0.42); const b = a.clone(); b.y += 0.25 + Math.random() * 0.35;
        bits.push({ a, b, t: 0, life: 0.45 + Math.random() * 0.35, s: 0.35 + Math.random() * 0.35, r: Math.random(), low: 1 });
      }
      for (let i = tiles.length - 1; i >= 0; i--) if (tiles[i].left <= 0) tiles.splice(i, 1);
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t >= b.life) { bits[i] = bits[bits.length - 1]; bits.pop(); } }
      bits.forEach((b, i) => {
        const k = b.t / b.life, go = b.low ? k : 1 - Math.pow(1 - Math.min(1, k * 1.25), 1.5), rise = b.low ? 0 : b.up * Math.max(0, k - 0.45);   // shoots out, slows down where it lands, curls up
        const size = b.low ? b.s * (0.7 + 0.5 * Math.sin(k * 3.1)) : b.s * (0.4 + 0.95 * Math.min(1, k * 1.4));   // thin at the hands, wide at the end
        spot.setXYZW(i, b.a.x + (b.b.x - b.a.x) * go, b.a.y + (b.b.y - b.a.y) * go + rise, b.a.z + (b.b.z - b.a.z) * go, size); heat.setXYZ(i, k, b.r, b.low ? 1 : 0);
      });
      geo.instanceCount = bits.length; spot.needsUpdate = heat.needsUpdate = true;
      return running ? age < 12 : !!ground || bits.length > 0 || tiles.length > 0;   // 12 s = nobody ever forgets to turn it off
    },
    dispose() { group.remove(mesh); geo.dispose(); quad.dispose(); mat.dispose(); }
  };
  return jet;
}
