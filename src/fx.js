// Capsule Coliseum — combat effects: particles, shockwaves, glows, floating text, projectiles.
import { THREE, softTexture } from './models.js';

// Game speed (v2.12): 1 = normal, 2 = fast forward. Every animation wait and tween is divided by it.
export const speed = { k: 1 };
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms / speed.k));
export const ease = {
  out: (k) => 1 - Math.pow(1 - k, 3),
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  back: (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }
};

// Runs fn(k) for k in 0..1 over `ms`, once per animation frame.
export function tween(ms, fn) {
  return new Promise((resolve) => {
    const t0 = performance.now(), dur = ms / speed.k;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      fn(k);
      if (k < 1) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });
}

export class Fx {
  constructor(scene) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.items = [];
    this.shake = 0;
    this.reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  add(item) { this.items.push(item); return item; }

  burst(pos, color, { count = 22, speed = 2.6, size = 0.2, life = 0.75, gravity = 3.2 } = {}) {
    const n = Math.round(count);
    const geo = new THREE.BufferGeometry();
    const p = new Float32Array(n * 3), v = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p[i * 3] = pos.x; p[i * 3 + 1] = pos.y; p[i * 3 + 2] = pos.z;
      const a = Math.random() * 6.283, e = Math.random() * 1.2 - 0.1, s = speed * (0.4 + Math.random() * 0.8);
      v[i * 3] = Math.cos(a) * Math.cos(e) * s; v[i * 3 + 1] = Math.sin(e) * s + speed * 0.5; v[i * 3 + 2] = Math.sin(a) * Math.cos(e) * s;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({ map: softTexture(), color, size, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
    const pts = new THREE.Points(geo, m); pts.frustumCulled = false; this.group.add(pts);
    let age = 0;
    this.add({
      update: (dt) => {
        age += dt;
        const a = geo.attributes.position.array;
        for (let i = 0; i < n; i++) { v[i * 3 + 1] -= gravity * dt; a[i * 3] += v[i * 3] * dt; a[i * 3 + 1] += v[i * 3 + 1] * dt; a[i * 3 + 2] += v[i * 3 + 2] * dt; }
        geo.attributes.position.needsUpdate = true; m.opacity = Math.max(0, 1 - age / life);
        return age < life;
      },
      dispose: () => { this.group.remove(pts); geo.dispose(); m.dispose(); }
    });
  }

  ring(pos, color, { max = 1.9, life = 0.5, y = 0.06 } = {}) {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), m);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(pos.x, pos.y + y, pos.z); this.group.add(mesh);
    let age = 0;
    this.add({
      update: (dt) => { age += dt; const k = Math.min(1, age / life); mesh.scale.setScalar(0.2 + ease.out(k) * max); m.opacity = 0.85 * (1 - k); return k < 1; },
      dispose: () => { this.group.remove(mesh); mesh.geometry.dispose(); m.dispose(); }
    });
  }

  flash(pos, color, { size = 2.0, life = 0.28 } = {}) {
    const m = new THREE.SpriteMaterial({ map: softTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
    const sp = new THREE.Sprite(m); sp.position.copy(pos); sp.renderOrder = 9; this.group.add(sp);
    let age = 0;
    this.add({
      update: (dt) => { age += dt; const k = Math.min(1, age / life); sp.scale.setScalar(size * (0.5 + k)); m.opacity = 1 - k; return k < 1; },
      dispose: () => { this.group.remove(sp); m.dispose(); }
    });
  }

  text(str, pos, { color = '#ffffff', size = 1.0, life = 1.05, rise = 0.9 } = {}) {
    const c = document.createElement('canvas'); c.width = 384; c.height = 96;
    const g = c.getContext('2d');
    g.font = '800 54px system-ui,-apple-system,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.strokeStyle = '#0b1220'; g.lineWidth = 11; g.strokeText(str, 192, 50);
    g.fillStyle = color; g.fillText(str, 192, 50);
    const tex = new THREE.CanvasTexture(c);
    const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(m); sp.scale.set(1.9 * size, 0.475 * size, 1); sp.position.copy(pos); sp.position.y += 1.9; sp.renderOrder = 20; this.group.add(sp);
    const y0 = sp.position.y; let age = 0;
    this.add({
      update: (dt) => {
        age += dt; const k = Math.min(1, age / life);
        sp.position.y = y0 + ease.out(k) * rise;
        sp.scale.setScalar(1); sp.scale.set(1.9 * size * (k < 0.15 ? 0.6 + k * 2.7 : 1), 0.475 * size * (k < 0.15 ? 0.6 + k * 2.7 : 1), 1);
        m.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3; return k < 1;
      },
      dispose: () => { this.group.remove(sp); tex.dispose(); m.dispose(); }
    });
  }

  // Glowing bolt with a fading trail. Resolves when it lands.
  projectile(from, to, color, ms = 340) {
    const mk = (s) => { const m = new THREE.SpriteMaterial({ map: softTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }); const sp = new THREE.Sprite(m); sp.scale.setScalar(s); sp.renderOrder = 8; this.group.add(sp); return sp; };
    const head = mk(0.7), trail = [];
    let last = 0;
    return tween(ms, (k) => {
      const e = ease.inOut(k);
      head.position.lerpVectors(from, to, e); head.position.y += Math.sin(k * Math.PI) * 0.45; head.scale.setScalar(0.6 + Math.sin(k * Math.PI) * 0.35);
      if (k - last > 0.07) { last = k; const t = mk(0.45); t.position.copy(head.position); trail.push({ t, age: 0 }); }
      for (const q of trail) { q.age += 0.03; q.t.material.opacity = Math.max(0, 1 - q.age * 3); q.t.scale.multiplyScalar(0.96); }
    }).then(() => {
      this.group.remove(head); head.material.dispose();
      for (const q of trail) { this.group.remove(q.t); q.t.material.dispose(); }
    });
  }

  kick(amount) { if (!this.reduced) this.shake = Math.max(this.shake, amount); }

  update(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      if (!this.items[i].update(dt)) { this.items[i].dispose(); this.items.splice(i, 1); }
    }
    this.shake = Math.max(0, this.shake - dt * 2.4);
  }
}
