// Capsule Coliseum — combat effects: particles, shockwaves, glows, floating text, projectiles.
import { THREE, softTexture } from './models.js';
import { createFlames } from './flameStream.js';
import { wait, gameNow } from './pace.js';

export const sleep = wait;   // both follow the 1x / 2x button (pace.js)
export const ease = {
  out: (k) => 1 - Math.pow(1 - k, 3),
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  back: (k) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }
};

// Runs fn(k) for k in 0..1 over `ms`, once per animation frame.
export function tween(ms, fn) {
  return new Promise((resolve) => {
    const t0 = gameNow();
    const step = () => {
      const k = Math.min(1, (gameNow() - t0) / ms);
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
    this.brush = null;  // v2.93 InkFx (inkFx.js) in the ink style: strokes, splashes and drops on top of a little glow
    this.ink = false;   // v2.39 ink art style: effects drawn as ink washes (normal blending) instead of additive light
    this.reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  get inked() { return !!(this.brush && this.brush.live); }

  add(item) { this.items.push(item); return item; }

  burst(pos, color, { count = 22, speed = 2.6, size = 0.2, life = 0.75, gravity = 3.2 } = {}) {
    if (this.inked && count >= 12) {   // ink drops take over most of the glowing dots
      this.brush.spatter(pos, color, { count: Math.min(12, Math.round(count * 0.22)), speed: speed * 0.95, up: gravity < 1.5 ? 0.6 : 1, floor: pos.y - 0.8 });
      count *= 0.45; size *= 0.8;
    }
    const n = Math.round(count);
    const geo = new THREE.BufferGeometry();
    const p = new Float32Array(n * 3), v = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      p[i * 3] = pos.x; p[i * 3 + 1] = pos.y; p[i * 3 + 2] = pos.z;
      const a = Math.random() * 6.283, e = Math.random() * 1.2 - 0.1, s = speed * (0.4 + Math.random() * 0.8);
      v[i * 3] = Math.cos(a) * Math.cos(e) * s; v[i * 3 + 1] = Math.sin(e) * s + speed * 0.5; v[i * 3 + 2] = Math.sin(a) * Math.cos(e) * s;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const ink = this.ink, col = ink ? new THREE.Color(color).lerp(INK_C, 0.3) : color;
    const m = new THREE.PointsMaterial({ map: ink ? inkDotTexture() : softTexture(), color: col, size: ink ? size * 1.1 : size, transparent: true, opacity: 1, blending: ink ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false, toneMapped: !ink });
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

  // v2.154 glowing glitter that floats up and out (an Ink-Touched capsule appears); stays light in the ink style too
  sparkle(pos, color, count = 24) {
    const geo = new THREE.BufferGeometry(), p = new Float32Array(count * 3), v = [];
    for (let i = 0; i < count; i++) { const a = i * 2.4, s = 0.9 + Math.random() * 1.7; p.set([pos.x, pos.y, pos.z], i * 3); v.push(Math.cos(a) * s, 0.6 + Math.random() * 2.2, Math.sin(a) * s); }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.PointsMaterial({ map: softTexture(), color, size: 0.3, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false });
    const pts = new THREE.Points(geo, m); pts.frustumCulled = false; pts.renderOrder = 9; this.group.add(pts); let age = 0;
    this.add({
      update: (dt) => { age += dt; const drag = Math.exp(-dt * 2.4); for (let i = 0; i < v.length; i++) { p[i] += v[i] * dt; v[i] *= drag; } geo.attributes.position.needsUpdate = true; m.opacity = Math.max(0, 1 - age / 1.3) * (0.7 + 0.3 * Math.sin(age * 40)); return age < 1.3; },
      dispose: () => { this.group.remove(pts); geo.dispose(); m.dispose(); }
    });
  }

  ring(pos, color, { max = 1.9, life = 0.5, y = 0.06 } = {}) {
    if (this.inked) { this.brush.ring(pos, color, { max, life, y }); return; }
    const ink = this.ink;
    const m = new THREE.MeshBasicMaterial({ color: ink ? new THREE.Color(color).lerp(INK_C, 0.35) : color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: ink ? THREE.NormalBlending : THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(ink ? 0.88 : 0.82, 1, 40), m);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(pos.x, pos.y + y, pos.z); this.group.add(mesh);
    let age = 0;
    this.add({
      update: (dt) => { age += dt; const k = Math.min(1, age / life); mesh.scale.setScalar(0.2 + ease.out(k) * max); m.opacity = 0.85 * (1 - k); return k < 1; },
      dispose: () => { this.group.remove(mesh); mesh.geometry.dispose(); m.dispose(); }
    });
  }

  flash(pos, color, { size = 2.0, life = 0.28 } = {}) {
    if (this.inked) { size *= 0.62; life *= 0.7; }   // a short glint, so the ink stays readable
    const m = new THREE.SpriteMaterial({ map: softTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
    const sp = new THREE.Sprite(m); sp.position.copy(pos); sp.renderOrder = 9; this.group.add(sp);
    let age = 0;
    this.add({
      update: (dt) => { age += dt; const k = Math.min(1, age / life); sp.scale.setScalar(size * (0.5 + k)); m.opacity = 1 - k; return k < 1; },
      dispose: () => { this.group.remove(sp); m.dispose(); }
    });
  }

  text(str, pos, { color = '#ffffff', size = 1.0, life = 1.05, rise = 0.9, vivid = false, only = null } = {}) {
    // vivid = the colour exactly as given (the others go through the film look and come out paler); only = replaces the last one with the same name
    if (only) { this.lastText = this.lastText || {}; if (this.lastText[only]) this.lastText[only].gone = true; }
    const me = { gone: false }; if (only) this.lastText[only] = me;
    const c = document.createElement('canvas'); c.width = 384; c.height = 96;
    const g = c.getContext('2d'), fit = (weight, px, face) => { g.font = weight + ' ' + px + 'px ' + face; const w = g.measureText(str).width; if (w > 356) g.font = weight + ' ' + Math.floor(px * 356 / w) + 'px ' + face; };   // long words get smaller letters, not cut-off ones
    if (this.ink) {   // bold numerals in a wet black brush outline with a paper halo
      fit('900', 56, '"Arial Black","Helvetica Neue",Impact,system-ui,sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.strokeStyle = 'rgba(243,234,216,.9)'; g.lineWidth = 20; g.strokeText(str, 192, 50);
      g.strokeStyle = '#15120e'; g.lineWidth = 12; g.strokeText(str, 192, 50); g.lineWidth = 9; g.strokeText(str, 193.5, 51.5);
      g.fillStyle = color; g.fillText(str, 192, 50);
    } else {
    fit('800', 54, 'system-ui,-apple-system,sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.strokeStyle = '#0b1220'; g.lineWidth = 11; g.strokeText(str, 192, 50);
    g.fillStyle = color; g.fillText(str, 192, 50);
    }
    const tex = new THREE.CanvasTexture(c);
    if (vivid) tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: !vivid });
    const sp = new THREE.Sprite(m); sp.scale.set(1.9 * size, 0.475 * size, 1); sp.position.copy(pos); sp.position.y += 1.9; sp.renderOrder = 20; this.group.add(sp);
    const y0 = sp.position.y; let age = 0;
    this.add({
      update: (dt) => {
        if (me.gone) return false; age += dt; const k = Math.min(1, age / life);
        sp.position.y = y0 + ease.out(k) * rise + (k < 0.2 ? Math.sin(k / 0.2 * Math.PI) * 0.18 : 0);
        // pop: shoots up to ~125% in the first 10%, settles back to 100% by 25%
        const pop = k < 0.1 ? 0.45 + (k / 0.1) * 0.8 : k < 0.25 ? 1.25 - ((k - 0.1) / 0.15) * 0.25 : 1;
        sp.scale.set(1.9 * size * pop, 0.475 * size * pop, 1);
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
    // ink: a loaded brush follows the bolt and its stroke dries behind it
    const ink = this.inked ? this.brush.stroke(from, to, color, { width: 0.95, paint: 0.01, hold: ms / 1000, dry: 0.32 }) : null, tail = new THREE.Vector3();
    if (ink) head.renderOrder = 11;
    return tween(ms, (k) => {
      const e = ease.inOut(k);
      head.position.lerpVectors(from, to, e); head.position.y += Math.sin(k * Math.PI) * 0.45; head.scale.setScalar(0.6 + Math.sin(k * Math.PI) * 0.35);
      if (ink) { const b = ease.inOut(Math.max(0, k - 0.42)); tail.lerpVectors(from, to, b); tail.y += Math.sin(Math.max(0, k - 0.42) * Math.PI) * 0.45; this.brush.span(ink, head.position, tail); }
      if (!ink && k - last > 0.07) { last = k; const t = mk(0.45); t.position.copy(head.position); trail.push({ t, age: 0 }); }
      for (const q of trail) { q.age += 0.03; q.t.material.opacity = Math.max(0, 1 - q.age * 3); q.t.scale.multiplyScalar(0.96); }
    }).then(() => {
      this.group.remove(head); head.material.dispose();
      for (const q of trail) { this.group.remove(q.t); q.t.material.dispose(); }
    });
  }

  // v2.198 a flamethrower: fire keeps pouring from `from()` to `.aim` until `.stop()`; `.burn(tiles)` = burning ground (flameStream.js)
  flames(o) { return this.add(createFlames(this.group, o)); }

  // Melee slash: a bright crescent swipe (camera-facing, so it reads in every camera mode).
  slash(pos, color, { size = 1.7, life = 0.24, angle = null, side = Math.random() < 0.5 ? -1 : 1 } = {}) {
    if (this.inked) { this.brush.slash(pos, color, { size, side, big: size >= 2.1 }); return; }
    const m = this.ink ? new THREE.SpriteMaterial({ map: inkSlashTexture(), color, transparent: true, depthWrite: false, depthTest: false, toneMapped: false })
      : new THREE.SpriteMaterial({ map: slashTexture(), color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
    m.rotation = angle === null ? (Math.random() < 0.5 ? -0.7 : 2.4) + (Math.random() - 0.5) * 0.5 : angle;
    const sp = new THREE.Sprite(m); sp.position.copy(pos); sp.renderOrder = 10; this.group.add(sp);
    const r0 = m.rotation; let age = 0;
    this.add({
      update: (dt) => { age += dt; const k = Math.min(1, age / life); sp.scale.setScalar(size * (0.55 + ease.out(k) * 0.6)); m.rotation = r0 + k * 0.5; m.opacity = k < 0.3 ? 1 : 1 - (k - 0.3) / 0.7; return k < 1; },
      dispose: () => { this.group.remove(sp); m.dispose(); }
    });
  }

  // Short-lived afterimage dot (lunge trails). Shares the soft texture, one sprite each.
  streak(pos, color, { size = 0.5, life = 0.22 } = {}) {
    const m = new THREE.SpriteMaterial({ map: this.ink ? inkDotTexture() : softTexture(), color: this.ink ? new THREE.Color(color).lerp(INK_C, 0.4) : color, transparent: true, opacity: 0.8, blending: this.ink ? THREE.NormalBlending : THREE.AdditiveBlending, depthWrite: false });
    const sp = new THREE.Sprite(m); sp.position.copy(pos); sp.scale.setScalar(size); this.group.add(sp);
    let age = 0;
    this.add({
      update: (dt) => { age += dt; const k = Math.min(1, age / life); m.opacity = 0.8 * (1 - k); sp.scale.setScalar(size * (1 - 0.5 * k)); return k < 1; },
      dispose: () => { this.group.remove(sp); m.dispose(); }
    });
  }

  kick(amount) { if (!this.reduced) this.shake = Math.max(this.shake, amount); }

  // v2.93 the splash of a landed blow, a fall, an ULT and a painted tile; nothing in the classic style
  splash(at, color, o) { if (this.inked) this.brush.hit(at, color, o); }
  splashKo(at, color, o) { if (this.inked) this.brush.ko(at, color, o); }
  splashCast(at, color) { if (this.inked) this.brush.cast(at, color); }
  smoke(at, color, o) { if (this.inked) this.brush.smoke(at, color, o); }
  crack(at, color, o) { if (this.inked) this.brush.crack(at, color, o); }
  wave(at, color, o) { if (this.inked) this.brush.wave(at, color, o); }
  dab(at, color, o) { if (this.inked) this.brush.dab(at, color, o); }

  update(dt) {
    if (this.brush) this.brush.update(dt);
    for (let i = this.items.length - 1; i >= 0; i--) {
      if (!this.items[i].update(dt)) { this.items[i].dispose(); this.items.splice(i, 1); }
    }
    this.shake = Math.max(0, this.shake - dt * 2.4);
  }
}

// Crescent slash texture, drawn once.
let slashTex = null;
function slashTexture() {
  if (slashTex) return slashTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.translate(64, 64);
  for (let i = 0; i < 3; i++) {   // soft glow, body, hot core
    g.beginPath(); g.arc(0, 0, 44, -2.3, 0.75, false); g.arc(-10, 9, 36, 0.75, -2.3, true); g.closePath();
    g.shadowColor = '#fff'; g.shadowBlur = [18, 8, 0][i];
    g.fillStyle = ['rgba(255,255,255,.35)', 'rgba(255,255,255,.75)', '#ffffff'][i];
    if (i === 2) g.scale(0.97, 0.97);
    g.fill();
  }
  slashTex = new THREE.CanvasTexture(c);
  return slashTex;
}

// v2.39 ink art style textures.
const INK_C = new THREE.Color(0x1b1814);
let inkDot = null;
function inkDotTexture() {   // a wet ink droplet with a darker rim (splatter particles)
  if (inkDot) return inkDot;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(30, 32, 0, 32, 32, 30);
  gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(0.7, 'rgba(255,255,255,.95)'); gr.addColorStop(0.86, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.ellipse(32, 32, 28, 25, 0.4, 0, 7); g.fill();
  inkDot = new THREE.CanvasTexture(c); return inkDot;
}
let inkSlash = null;
function inkSlashTexture() {   // calligraphic brush crescent: black ink stroke with a pale core the material colour tints
  if (inkSlash) return inkSlash;
  const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d');
  g.translate(80, 80); g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {   // the stroke: many thin arcs, thick in the middle of the swing, dry-brush gaps at the tail
    const t = i / 25, r = 50 - t * 12, w = 3 + Math.sin(t * Math.PI) * 4;
    g.strokeStyle = 'rgba(18,15,12,' + (0.55 + 0.45 * Math.sin(t * Math.PI)) + ')'; g.lineWidth = w;
    g.beginPath(); g.arc(-t * 9, t * 8, r, -2.4 + t * 0.25, 0.7 - (i % 5 === 0 ? 0.4 : 0)); g.stroke();
  }
  g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; g.beginPath(); g.arc(-5, 4, 44, -2.1, 0.45); g.stroke();
  for (let i = 0; i < 9; i++) { const a = -2.2 + i * 0.33; g.fillStyle = 'rgba(18,15,12,.8)'; g.beginPath(); g.arc(Math.cos(a) * 62, Math.sin(a) * 62, 1.5 + (i % 3), 0, 7); g.fill(); }
  inkSlash = new THREE.CanvasTexture(c); return inkSlash;
}
