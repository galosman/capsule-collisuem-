// Live title screen (v2.34, Justin: "a live moving background with some of the pieces moving around and other
// elements of the world in the starting menu").
// While the title menu is up (no fight running) the idle board comes alive: pieces wander tile to tile, square up to
// nearby foes and spar (melee lunges, ranged bolts, sparks), and the sky gets floating capsules and a circling flock.
// Everything is visual only: the game state is never touched, and the next fight rebuilds every view anyway.
// Nothing runs off the menu: update() returns at once and the extras group is hidden (iPhone battery/perf).
import { CONFIG } from './rules.js';

const DIR8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export function initMenuLive({ THREE, scene, fx, posAt, softTexture, getState, getViews }) {
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  const anim = [];
  const glowTex = softTexture();

  // --- floating capsules: two-tone balls with a band and a soft glow, drifting in a wide ring above the arena ---
  const ballGeo = new THREE.SphereGeometry(0.34, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const bandGeo = new THREE.TorusGeometry(0.34, 0.045, 6, 22); bandGeo.rotateX(Math.PI / 2);
  const btnGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12); btnGeo.rotateX(Math.PI / 2);
  const white = new THREE.MeshStandardMaterial({ color: 0xf2f5fa, roughness: 0.35, metalness: 0.1 });
  const band = new THREE.MeshStandardMaterial({ color: 0x1b2232, roughness: 0.5, metalness: 0.6 });
  const tops = [0xff633d, 0x55b9f2, 0x72c77c, 0xffdf8a, 0xa98aff, 0xff5a7a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.3, metalness: 0.15, emissive: c, emissiveIntensity: 0.25 }));
  const caps = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const top = new THREE.Mesh(ballGeo, tops[i]), bot = new THREE.Mesh(ballGeo, white); bot.rotation.x = Math.PI;
    const b = new THREE.Mesh(bandGeo, band), btn = new THREE.Mesh(btnGeo, white); btn.position.z = 0.34;
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: tops[i].color, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(1.6);
    g.add(top, bot, b, btn, glow); g.scale.setScalar(1.35); group.add(g);
    caps.push({ g, a: (i / 6) * Math.PI * 2 + 0.3, r: 1, y: 2.6 + (i % 3) * 0.9, sp: 0.06 + (i % 2) * 0.03, ph: i * 1.3 });
  }
  anim.push((T, R) => {
    for (const c of caps) {
      const a = c.a + T * c.sp, r = R * (0.62 + 0.12 * Math.sin(T * 0.2 + c.ph));
      c.g.position.set(Math.cos(a) * r, c.y + Math.sin(T * 0.9 + c.ph) * 0.35, Math.sin(a) * r);
      c.g.rotation.set(Math.sin(T * 0.7 + c.ph) * 0.5, T * 0.8 + c.ph, Math.cos(T * 0.5 + c.ph) * 0.3);
    }
  });

  // --- a flock circling high over the arena: two flapping wing triangles per bird ---
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.14, 0, 0, 0.14, 0.62, 0.02, 0.02], 3));
  wingGeo.computeVertexNormals();
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x2a3550, side: THREE.DoubleSide, fog: false });
  const birds = [];
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group(), l = new THREE.Mesh(wingGeo, birdMat), r = new THREE.Mesh(wingGeo, birdMat); r.scale.x = -1;
    g.add(l, r); g.scale.setScalar(0.32 + (i % 3) * 0.06); group.add(g);
    birds.push({ g, l, r, off: i * 0.16 + (i % 2) * 0.05, lane: (i % 3) * 0.7 - 0.7, ph: i * 0.9 });
  }
  anim.push((T, R) => {
    for (const b of birds) {
      const a = T * 0.16 + b.off, r = R * 1.05 + b.lane;
      b.g.position.set(Math.cos(a) * r, 8.5 + b.lane * 0.8 + Math.sin(T * 0.6 + b.ph) * 0.4, Math.sin(a) * r);
      b.g.rotation.y = -a;   // fly along the circle
      const f = Math.sin(T * 9 + b.ph) * 0.65; b.l.rotation.z = f; b.r.rotation.z = -f;
    }
  });

  // --- ranged bolts (small pool of glowing sprites) ---
  const bolts = [];
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(0.55); s.visible = false; group.add(s); bolts.push({ s, t: 0, dur: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), done: null });
  }

  // --- the pieces ---
  let seenState = null, occ = new Map(), acts = new Map(), nextAt = 0, wasOn = false, T = 0;
  const K = (x, z) => x + ',' + z;
  const elemColor = (type) => { const c = CONFIG.monsters[type]; return (c && CONFIG.elements[c.element] && CONFIG.elements[c.element].color) || 0xffffff; };
  function resetFor(state) {
    seenState = state; occ = new Map(); acts.clear(); nextAt = T + 0.6;
    for (const u of state.units) if (u.alive) {
      const fp = CONFIG.monsters[u.type] && CONFIG.monsters[u.type].footprint;
      const w = fp ? fp.cols : 1, h = fp ? fp.rows : 1;
      for (let dx = 0; dx < w; dx++) for (let dz = 0; dz < h; dz++) occ.set(K(u.x + dx, u.z + dz), u.id);
    }
    pos.clear();
    for (const u of state.units) if (u.alive) pos.set(u.id, { x: u.x, z: u.z });
  }
  const pos = new Map();   // visual tile of each piece (the state keeps its real spawn tile)
  const canWander = (u) => {
    const c = CONFIG.monsters[u.type];
    return u.alive && c && !c.isSymbol && !c.footprint && !c.isProp;
  };
  function standable(state, u, x, z) {
    const n = state.board.length;
    if (x < 0 || z < 0 || x >= n || z >= n || occ.has(K(x, z))) return false;
    const t = CONFIG.terrain[state.board[z][x]], c = CONFIG.monsters[u.type];
    if (!t || t.move === Infinity || t.gap || t.obstacle) return false;
    if (t.impassableTo && t.impassableTo.includes(c.element)) return false;
    if (state.board[z][x] === 'Lava' && c.element !== 'Fire') return false;
    return true;
  }
  const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
  function turnTo(v, ang, k) {
    let a = v.root.rotation.y, d = ang - a;
    while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    v.root.rotation.y = a + d * k;
  }
  function foesNear(state, u, p) {
    let best = null, bd = 1e9;
    for (const f of state.units) {
      if (!f.alive || f.team === u.team || !canWander(f)) continue;
      const q = pos.get(f.id); if (!q) continue;
      const d = Math.max(Math.abs(q.x - p.x), Math.abs(q.z - p.z));
      if (d < bd) { bd = d; best = f; }
    }
    return best ? { f: best, d: bd } : null;
  }
  // Pick one idle piece and give it something to do: spar with a foe in reach, else step (mostly toward a foe).
  function direct(state, views) {
    const idle = state.units.filter((u) => canWander(u) && !acts.has(u.id) && views.get(u.id));
    if (!idle.length) return;
    const u = idle[Math.floor(Math.random() * idle.length)], v = views.get(u.id), p = pos.get(u.id);
    const c = CONFIG.monsters[u.type], near = foesNear(state, u, p);
    const reach = Math.min(3, c.range || 1);
    if (near && near.d <= reach && !acts.has(near.f.id) && Math.random() < 0.75) {
      const tv = views.get(near.f.id); if (!tv) return;
      acts.set(u.id, { kind: reach > 1 && near.d > 1 ? 'shoot' : 'lunge', v, tv, tid: near.f.id, t: 0, dur: 0.62, hit: false, color: elemColor(u.type) });
      return;
    }
    // step: 8 directions, weighted toward the nearest foe, a little toward the centre, plus noise
    const n = state.board.length, mid = (n - 1) / 2, q = near ? pos.get(near.f.id) : null;
    let best = null, bs = -1e9;
    for (const [dx, dz] of DIR8) {
      const x = p.x + dx, z = p.z + dz;
      if (!standable(state, u, x, z)) continue;
      if (dx && dz && (!standable(state, u, p.x + dx, p.z) && !standable(state, u, p.x, p.z + dz))) continue;
      let s = Math.random() * 2.2;
      if (q) s -= 0.9 * Math.max(Math.abs(q.x - x), Math.abs(q.z - z));
      s -= 0.18 * (Math.abs(x - mid) + Math.abs(z - mid));
      if (near && near.d <= 1) s -= 1.5;    // already next to a foe: drift off instead of crowding
      if (s > bs) { bs = s; best = [x, z]; }
    }
    if (!best) return;
    occ.delete(K(p.x, p.z)); occ.set(K(best[0], best[1]), u.id);
    const from = posAt(u.type, p.x, p.z), to = posAt(u.type, best[0], best[1]);
    pos.set(u.id, { x: best[0], z: best[1] });
    acts.set(u.id, { kind: 'step', v, t: 0, dur: c.flying ? 0.8 : 0.55, from, to, ang: facing(from, to), fly: !!c.flying });
  }

  const tmp = new THREE.Vector3();
  function play(dt, views) {
    for (const [id, a] of acts) {
      a.t += dt; const k = Math.min(1, a.t / a.dur), v = a.v;
      if (a.kind === 'step') {
        turnTo(v, a.ang, Math.min(1, dt * 14));
        v.root.position.lerpVectors(a.from, a.to, k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
        v.root.position.y += Math.sin(Math.PI * k) * (a.fly ? 0.75 : 0.32);
        if (k >= 1) { v.root.position.copy(a.to); acts.delete(id); if (!a.fly) fx.ring(a.to, 0xbfd8ff, { max: 0.9, life: 0.3 }); }
      } else {
        const tv = a.tv, home = a.home || (a.home = v.root.position.clone());
        turnTo(v, facing(home, tv.root.position), Math.min(1, dt * 16));
        if (a.kind === 'lunge') {
          const s = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.42;
          v.root.position.copy(home).lerp(tv.root.position, Math.max(0, s));
        } else if (!a.bolt && k > 0.2) {
          const b = bolts.find((x) => !x.s.visible);
          if (b) { b.s.visible = true; b.s.material.color.setHex(a.color); b.t = 0; b.dur = 0.28; b.from.copy(home).setY(home.y + 0.8); b.to.copy(tv.root.position).setY(tv.root.position.y + 0.6); a.bolt = b; }
        }
        const hitAt = a.kind === 'lunge' ? 0.45 : 0.62;
        if (!a.hit && k >= hitAt) {
          a.hit = true; tmp.copy(tv.root.position); tmp.y += 0.6;
          fx.burst(tmp, a.color, { count: 14, speed: 2.2, life: 0.55 }); fx.flash(tmp, a.color, { size: 1.4, life: 0.22 });
          a.recoil = 0;
        }
        if (a.hit) {   // the target flinches
          a.recoil += dt; const r = Math.max(0, 1 - a.recoil / 0.3);
          tv.body.scale.set(1 + 0.12 * r, 1 - 0.16 * r, 1 + 0.12 * r);
        }
        if (k >= 1) { v.root.position.copy(home); tv.body.scale.set(1, 1, 1); acts.delete(id); }
      }
    }
    for (const b of bolts) if (b.s.visible) {
      b.t += dt; const k = Math.min(1, b.t / b.dur);
      b.s.position.lerpVectors(b.from, b.to, k); b.s.position.y += Math.sin(Math.PI * k) * 0.4;
      if (k >= 1) b.s.visible = false;
    }
  }

  function setHp(views, on) { for (const v of views.values()) if (v.hp && v.root.visible) v.hp.sprite.visible = on; }

  // on: title menu is showing. Returns quickly when off.
  function update(dt, on) {
    const views = getViews(), state = getState();
    if (!on) {
      if (wasOn) {
        wasOn = false; group.visible = false; acts.clear();
        for (const b of bolts) b.s.visible = false;
        setHp(views, true);
        for (const v of views.values()) v.body.scale.set(1, 1, 1);
      }
      return;
    }
    T += dt;
    if (!wasOn || seenState !== state) { resetFor(state); setHp(views, false); }
    wasOn = true; group.visible = true;
    const R = state.board.length * 1.35 / 2 + 2.5;
    for (const f of anim) f(T, R);
    play(dt, views);
    if (T >= nextAt) { direct(state, views); nextAt = T + 0.35 + Math.random() * 0.55; }
  }
  return { update, get busy() { return acts.size; }, group };
}
