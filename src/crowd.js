// Passers-by (Justin, 2026-12-27: Therma City "should be super populated"): a street full of people walking, standing in
// little groups and cheering, all in ONE draw call. Ink style only. They are only there to be looked at: nobody can talk to
// them, they never block the way, step aside for you, and whoever would hide you from the camera turns see-through.
// The people you can talk to are ordinary `npcs` of the zone.
//
// A NEW PLACE: a field `crowd` on the zone (hubZones.js):
//   sheet = a picture of standing people, `across` x `down` cells, feet in the middle of each cell's bottom edge
//           (Therma City's: tools/therma-people/crowd.py)
//   walk = how many walk about, stand = how many stand talking in twos and threes, rally = [[x, z], ...] = people who
//   listen to somebody at `to` [x, z] and cheer now and then, night = share of them who are still out after dark,
//   off = cells nobody walks on ('D' = the glyphs of that ground)
import * as THREE from '../vendor/three.module.min.js';
import { FOG_GLSL, fogUniforms, seeded, withSheet } from './inkScenery.js';
import { findPath, floodFrom } from './hubZones.js';

export const TALL = 2.2;          // height of a cell in the world; the drawn people of explore.js are as tall
const ROOM = 0.95, REACH = 9;     // how far they step away from you, how far one walk goes (cells)

/* ------------------------------ behaviour (pure, tested) ------------------------------ */
// The ground they may use: everything you can reach from where you arrive, except `off` and the places where fights wait.
export function crowdGrid(zone, grid) {
  const off = zone.crowd.off || '', busy = zone.encounters.filter((e) => !e.boss);
  return grid.map((r, z) => [...r].map((c, x) => (off.includes(c) || busy.some((e) => Math.hypot(e.x - x - 0.5, e.z - z - 0.5) < 2) ? '#' : c)).join(''));
}
export function makeCrowd(zone, grid, seed = 7) {
  const D = zone.crowd, rnd = seeded(seed), g = crowdGrid(zone, grid), looks = D.across * D.down, s = zone.spawn;
  const spots = [...floodFrom(g, Math.floor(s.x), Math.floor(s.z))].map((k) => k.split(',').map(Number));
  // Nobody stands around in front of things you want to reach.
  const keep = [...zone.npcs.map((n) => [n.x + 0.5, n.z + 0.5, 1.2]), ...zone.caches.map((n) => [n.x + 0.5, n.z + 0.5, 1.5]), ...zone.exits.map((n) => [n.x, n.z, 1.8]), ...zone.encounters.map((n) => [n.x, n.z, 2.2]), [s.x, s.z, 2]];
  if (zone.trader) keep.push([zone.trader.x, zone.trader.z, 2.2]); if (zone.travel) keep.push([zone.travel.x, zone.travel.z, 1.6]);
  const free = spots.filter(([x, z]) => keep.every(([a, b, r]) => Math.hypot(a - x - 0.5, b - z - 0.5) > r)), pick = (l) => l[Math.floor(rnd() * l.length)], list = [];
  let last = Math.floor(rnd() * looks); const look = () => (last = (last + 11) % looks);   // everybody once before anybody twice (11 and the number of looks share no divisor)
  const one = (x, z, more) => { const p = { x, z, look: look(), seed: rnd(), px: 0, pz: 0, vx: 0, vz: 0, going: false, a: 1, size: 0.94 + rnd() * 0.1, ...more }; list.push(p); return p; };
  for (const [x, z] of D.rally || []) one(x + 0.5 + (rnd() - 0.5) * 0.35, z + 0.5 + (rnd() - 0.5) * 0.35, { mode: 'rally', fx: D.to[0] - x - 0.5, fz: D.to[1] - z - 0.5 });
  for (let i = 0; i < (D.stand || 0) && free.length;) {
    const n = Math.min(D.stand - i, rnd() < 0.6 ? 2 : 3), [cx, cz] = pick(free), a0 = rnd() * 6.283;
    for (let k = 0; k < n; k++, i++) { const a = a0 + (k / n) * 6.283; one(cx + 0.5 + Math.cos(a) * 0.42, cz + 0.5 + Math.sin(a) * 0.42, { mode: 'stand', fx: -Math.cos(a), fz: -Math.sin(a) }); }
  }
  for (let i = 0; i < (D.walk || 0) && spots.length; i++) {
    const [x, z] = pick(spots); one(x + 0.5, z + 0.5, { mode: 'walk', cx: x + 0.5, cz: z + 0.5, ox: (rnd() - 0.5) * 0.5, oz: (rnd() - 0.5) * 0.5, v: 0.75 + rnd() * 0.55, stop: rnd() * 2.5, path: null });
  }
  // The order decides who goes home at night: mix them, or only the walkers would leave.
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const route = (p) => {
    const near = [pick(spots), pick(spots), pick(spots)].find(([x, z]) => Math.hypot(x - p.cx, z - p.cz) < REACH); if (!near) return null;
    const r = findPath(g, { x: Math.floor(p.cx), z: Math.floor(p.cz) }, { x: near[0], z: near[1] }, 400); return r && r.map((q) => [q.x + 0.5, q.z + 0.5]);
  };
  function step(dt, me, share = 1) {
    let paths = 3;   // new routes per picture, so nothing ever hitches
    list.forEach((p, i) => {
      p.a = Math.max(0, Math.min(1, p.a + (i < share * list.length ? dt : -dt) * 0.7));
      if (p.mode === 'walk') {
        p.going = false;
        if (p.stop > 0) p.stop -= dt;
        else if (!p.path || !p.path.length) { if (p.path) { p.path = null; p.stop = rnd() < 0.55 ? 0.01 : 1 + rnd() * 4; } else if (paths-- > 0) p.path = route(p); }
        else {
          const [nx, nz] = p.path[0], dx = nx - p.cx, dz = nz - p.cz, d = Math.hypot(dx, dz), v = p.v * dt; p.going = true;
          if (d <= v) { p.cx = nx; p.cz = nz; p.path.shift(); } else { p.vx = dx / d; p.vz = dz / d; p.cx += p.vx * v; p.cz += p.vz * v; }
        }
        p.x = p.cx + p.ox; p.z = p.cz + p.oz;
      }
      // Out of your way, and back again.
      let tx = 0, tz = 0; if (me) { const dx = p.x - me.x, dz = p.z - me.z, d = Math.hypot(dx, dz); if (d < ROOM) { const k = (ROOM - d) / (d || 1); tx = (d ? dx : 1) * k; tz = dz * k; } }
      const k = 1 - Math.exp(-dt * 9); p.px += (tx - p.px) * k; p.pz += (tz - p.pz) * k;
    });
  }
  return { list, step, grid: g, spots };
}

/* ------------------------------ drawing ------------------------------ */
// Two quads per person: the shadow on the ground, then the card. The drawing only shows them standing, so the shader lets
// them walk: below the knee the left and the right half of the picture lift and swing in turn.
const VERT = `
attribute float aCard; attribute vec4 iAt; attribute vec4 iUv; attribute vec3 iMove; varying vec2 vQ; varying vec4 vUv; varying vec4 vLook; varying float vFog;
void main() {
  vQ = uv; vUv = iUv; vLook = vec4(aCard, iAt.w, iMove.x, iMove.y); vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0])), at = vec3(iAt.x, 0.0, iAt.z), wp; float S = iAt.y;
  if (aCard > 0.5) wp = at + right * position.x * S * ${(144 / 256).toFixed(4)} + vec3(0.0, position.y * S + iMove.z, 0.0);
  else wp = at + vec3(position.x * 0.62, 0.026, (position.y - 0.5) * 0.62);
  if (iAt.w < 0.01) wp = vec3(0.0, -9999.0, 0.0);
  vec4 mv = viewMatrix * vec4(wp, 1.0); vFog = isOrthographic ? 0.0 : -mv.z; gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
uniform sampler2D uMap; uniform float uDim; varying vec2 vQ; varying vec4 vUv; varying vec4 vLook; varying float vFog;
${FOG_GLSL.decl}
void main() {
  if (vLook.x < 0.5) { float r = length(vQ - 0.5) * 2.0, a = smoothstep(1.0, 0.35, r) * 0.34 * vLook.y; if (a < 0.02) discard; gl_FragColor = vec4(0.0, 0.0, 0.0, a); return; }
  vec2 q = vQ; float knee = max(0.0, 1.0 - q.y / 0.31), side = q.x < 0.5 ? -1.0 : 1.0, s = sin(vLook.z) * side;
  q.y -= max(0.0, s) * 0.045 * knee * vLook.w; q.x -= cos(vLook.z) * side * 0.05 * knee * vLook.w;
  if (q.y < 0.0 || q.x < 0.0 || q.x > 1.0) discard;
  vec4 t = texture2D(uMap, vec2(mix(vUv.x, vUv.z, q.x), mix(vUv.y, vUv.w, q.y))); if (t.a < 0.42) discard;
  vec3 col = t.rgb * uDim;
  ${FOG_GLSL.mix}
  gl_FragColor = vec4(col, min(1.0, t.a * 1.3) * vLook.y);
  #include <colorspace_fragment>
}`;
// loud = () => how much they are chanting (0-1): everybody jumps. me = () => your cell position, share = () => how many are out right now (0-1), dim = () => how bright they are.
export function crowdMesh(zone, grid, { me, share = () => 1, dim = () => 1, loud = () => 0 }) {
  const D = zone.crowd; if (!D) return null; const crowd = makeCrowd(zone, grid), { list } = crowd, n = list.length, W = zone.w / 2, H = zone.h / 2;
  const g = new THREE.InstancedBufferGeometry(), at = {}, quad = [-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], uv = [0, 0, 1, 0, 1, 1, 0, 1];
  g.setAttribute('position', new THREE.Float32BufferAttribute([...quad, ...quad], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([...uv, ...uv], 2)); g.setAttribute('aCard', new THREE.Float32BufferAttribute([0, 0, 0, 0, 1, 1, 1, 1], 1));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); g.instanceCount = n;
  for (const [k, w] of Object.entries({ iAt: 4, iUv: 4, iMove: 3 })) { at[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * w), w); at[k].setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, at[k]); }
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...fogUniforms(), uMap: { value: null }, uDim: { value: 1 } }, transparent: true, depthWrite: true, fog: true, side: THREE.DoubleSide, toneMapped: false });
  const mesh = new THREE.Mesh(g, m); mesh.name = 'crowd'; mesh.frustumCulled = false; mesh.visible = false; mesh.raycast = () => {}; mesh.renderOrder = 5.9; mesh.userData = { inked: true, crowd };   // after the city, just before the people you can talk to
  let last = 0; const right = new THREE.Vector3(), back = new THREE.Vector3(), order = list.map((p) => p);
  mesh.onBeforeRender = (r, s, cam) => {
    const now = performance.now() / 1000, dt = Math.min(0.05, now - last), you = me(), flat = !!cam.isOrthographicCamera; last = now; crowd.step(dt, you, share()); m.uniforms.uDim.value = dim();
    right.setFromMatrixColumn(cam.matrixWorld, 0).setY(0).normalize(); back.setFromMatrixColumn(cam.matrixWorld, 2);   // back = towards the camera
    const tilt = Math.max(0.2, back.y / Math.hypot(back.x, back.z)); back.setY(0).normalize();
    for (const p of order) { p.wx = p.x + p.px - W; p.wz = p.z + p.pz - H; p.d = p.wx * back.x + p.wz * back.z; }
    order.sort((a, b) => a.d - b.d);   // far ones first
    const mx = you.x - W, mz = you.z - H, md = mx * back.x + mz * back.z, ms = mx * right.x + mz * right.z;
    order.forEach((p, i) => {
      const S = TALL * p.size, fx = p.mode === 'walk' ? p.vx : p.fx, fz = p.mode === 'walk' ? p.vz : p.fz, side = fx * right.x + fz * right.z; if (Math.abs(side) > 0.15) p.left = side < 0;
      const front = p.d - md, off = Math.abs(p.wx * right.x + p.wz * right.z - ms);   // between you and the camera
      const want = flat ? (front > 0.1 && front < S / tilt + 0.3 && off < 0.75 ? 0.28 : 1) : Math.max(0, Math.min(1, (Math.hypot(p.wx - cam.position.x, p.wz - cam.position.z) - 1.7) / 1.2)) * (front > -0.2 && off < 0.7 ? 0.3 : 1);
      p.veil = p.veil === undefined ? want : p.veil + (want - p.veil) * (1 - Math.exp(-dt * 8)); p.gait = (p.gait || p.seed * 6.283) + dt * p.going * (p.v || 0) * 8.5;
      const jump = p.going ? 0 : loud() * 0.26 * Math.max(0, Math.sin(now * 7 + p.seed * 2.2)), cheer = Math.max(jump, p.mode === 'rally' ? Math.max(0, Math.sin(now * 5.4 + p.seed * 6)) * 0.13 * Math.max(0, Math.min(1, Math.sin(now * 0.45) * 3)) : 0), bob = p.going ? Math.abs(Math.cos(p.gait)) * 0.045 : cheer;
      const c = p.look % D.across, l = Math.floor(p.look / D.across), u0 = (c + 0.004) / D.across, u1 = (c + 0.996) / D.across, v1 = 1 - (l + 0.004) / D.down, v0 = 1 - (l + 0.996) / D.down;
      at.iAt.array.set([p.wx, S, p.wz, p.a * p.veil], i * 4); at.iUv.array.set(p.left ? [u1, v0, u0, v1] : [u0, v0, u1, v1], i * 4); at.iMove.array.set([p.gait, p.going ? 1 : 0, bob], i * 3);
    });
    for (const k of Object.keys(at)) at[k].needsUpdate = true;
  };
  withSheet(D.sheet, (t) => { m.uniforms.uMap.value = t; mesh.visible = true; });
  return mesh;
}
