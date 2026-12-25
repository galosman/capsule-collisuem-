// Caught, not killed (v2.149, Justin): the last blow never kills. Seraphina ends the fight with her art-based ULT: broad
// strokes of paint hang in the air, cross him one after the other, then wind around him and hold him on the ground.
// The words are the battle's `last` (beakHunt.js): { who, hero, ult, before, after, log }, each line [name, text].
// main.js hands over what it needs as `d`, the same way as for escapePlay.js. A tap skips the waiting.
// Any fight can end like this: give it a `last` with kind 'caught' and its boss unit `caught: true` (no fading away).
import { gameNow } from './pace.js';
import { THREE } from './models.js';
import { stageEl } from './holdPlay.js';
import { splatTexture, NAME_COL } from './escapePlay.js';

const PAINT = [0x2fd0e0, 0xffc93a, 0xff4f96, 0xf6f1e4, 0x7a6cff];
const COL = { ...NAME_COL, 'London Beak': '#ff6a5a', 'The Brother': '#ffd890' };
const EIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];

// One stroke of a wide dry brush, left to right: full in the middle, bristles at both ends.
let brush = null;
function brushTexture() {
  if (brush) return brush;
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 512; c.height = 64;
  for (let i = 0; i < 46; i++) {
    const y = 5 + i * 1.18, h = (n) => { const q = Math.sin(i * 12.9 + n * 78.2) * 43758.5; return q - Math.floor(q); }, edge = Math.abs(i - 23) / 23;
    g.strokeStyle = `rgba(255,255,255,${0.95 - 0.35 * h(1) * edge})`; g.lineWidth = 1.3 + 1.5 * h(2); g.beginPath(); g.moveTo(6 + 46 * h(3) * edge, y); g.lineTo(506 - 170 * h(4) * (0.35 + edge), y + 2 * h(5) - 1); g.stroke();
  }
  brush = new THREE.CanvasTexture(c); brush.colorSpace = THREE.SRGBColorSpace; return brush;
}
// A flat ribbon along `pts`, `wide` across `up`. paint(k) shows the first part of it, as if the brush were still moving.
function ribbon(pts, wide, across, color, order) {
  const n = pts.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
  pts.forEach((p, i) => {
    const u = i / (n - 1), w = wide * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.15))) / 2, a = across(i, u);
    pos.set([p.x + a.x * w, p.y + a.y * w, p.z + a.z * w, p.x - a.x * w, p.y - a.y * w, p.z - a.z * w], i * 6); uv.set([u, 1, u, 0], i * 4);
    if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1); }
  });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.setDrawRange(0, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: brushTexture(), color, transparent: true, depthWrite: false, depthTest: order < 9, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = order; m.frustumCulled = false;
  m.userData.paint = (k) => geo.setDrawRange(0, Math.floor(Math.max(0, Math.min(1, k)) * (n - 1)) * 6); return m;
}

export function createCaughtPlay(d) {
  let hurry = null;
  const beat = (ms) => new Promise((res) => { const t = setTimeout(go, ms); function go() { clearTimeout(t); if (hurry === go) hurry = null; res(); } hurry = go; });
  const skip = () => { if (hurry) hurry(); };

  async function play(tk) {
    const s = d.state(), T = d.battle().last, ok = () => d.alive(tk), him = s.units.find((u) => u.type === T.who), her = s.units.find((u) => u.type === T.hero), v = d.view(him.id), hv = d.view(her.id), made = [];
    const ov = stageEl('hpOv'), box = stageEl('hpSay'); ov.className = 'dim'; ov.replaceChildren(); ov.style.cssText = ''; ov.onclick = skip; document.body.classList.add('holdEnd');
    const clean = () => { for (const m of made.splice(0)) { d.scene.remove(m); if (m.geometry && !m.isSprite) m.geometry.dispose(); m.material.dispose(); } }, stop = () => { clean(); box.classList.remove('on'); document.body.classList.remove('holdEnd'); ov.remove(); };
    const say = async ([who, text]) => {
      box.style.setProperty('--c', COL[who] || '#ffd0a0'); const b = document.createElement('b'); b.textContent = who.toUpperCase(); box.replaceChildren(b, '“' + text + '”');
      d.logNote('<b>' + who + '</b>: “' + text + '”', 'p', 'say'); box.classList.add('on'); await beat(1300 + text.length * 45);
    };
    const pose = (q, k) => { if (q.ink && q.ink.has(k)) q.ink.setFrame(k); }, lean = (q, r) => { if (q.ink) q.ink.lean = r; else q.body.rotation.z = r; };
    for (const u of s.units) { const q = d.view(u.id); if (q) q.hp.sprite.visible = false; }
    v.castUntil = hv.castUntil = gameNow() + 1e9; v.root.visible = true;

    // 1. She stands in front of him, whether she was knocked out or not: a free tile two steps away, else next to him.
    const n = s.board.length, taken = (x, z) => s.units.some((u) => u.alive && u !== her && u !== him && u.x === x && u.z === z), open = (x, z) => x >= 0 && z >= 0 && x < n && z < n && !['Crate', 'Pillar', 'Void', 'Water'].includes(s.board[z][x]) && !taken(x, z);
    const spot = EIGHT.flatMap(([x, z]) => [2, 1].map((k) => ({ x: him.x + x * k, z: him.z + z * k, k, ok: k === 1 || open(him.x + x, him.z + z) }))).filter((q) => q.ok && open(q.x, q.z)).sort((a, b) => b.k - a.k || Math.hypot(a.x - her.x, a.z - her.z) - Math.hypot(b.x - her.x, b.z - her.z))[0] || her;
    const from = hv.root.position.clone(), to = d.world(spot.x, spot.z).setY(d.posOf(her).y), at = v.root.position.clone(), down = !hv.root.visible;
    her.x = spot.x; her.z = spot.z; if (down) { hv.root.visible = true; if (hv.root.userData.base) hv.root.userData.base.visible = true; }
    d.focus([her, him]); lean(v, 0.12); await d.faceTo(hv, to, at, 60);
    await d.tween(down ? 60 : 420, (k) => { hv.root.position.lerpVectors(from, to, k * (2 - k)); hv.root.position.y += Math.sin(k * Math.PI) * 0.5; }); if (!ok()) return stop();
    hv.root.position.copy(to); d.sfx.boot(0.4); await d.faceTo(v, at, to, 160);
    let sway = true; const t0 = performance.now(), wob = () => { if (!sway || !ok()) return; lean(v, 0.1 * Math.sin((performance.now() - t0) / 260)); requestAnimationFrame(wob); }; wob();
    await d.camWait([her, him], 60); for (const l of T.before) { if (!ok()) return stop(); await say(l); }
    box.classList.remove('on'); if (!ok()) return stop();

    // 2. Her ULT.
    await d.power(hv); if (!ok()) return stop();
    if (d.juice()) { d.sfx.ultDrop(); await d.cutIn(T.ult, hv); if (!ok()) return stop(); }
    d.burst(hv); d.logLine('<b>Seraphina</b> unleashes <b>' + T.ult + '</b>!', 'p'); if (d.juice()) d.fx.kick(0.2);
    d.push(at.clone().setY(at.y + 0.9), 0.72, 700);
    const mid = d.up(at, 1.05), cam = d.toCam(mid), right = new THREE.Vector3(cam.z, 0, -cam.x), upv = new THREE.Vector3(0, 1, 0), dir = at.clone().sub(to).setY(0).normalize();
    const place = (x, y, z = 0) => mid.clone().addScaledVector(right, x).addScaledVector(upv, y).addScaledVector(cam, 0.5 + z);
    const R = 1.75, strokes = [[-0.75, 0.5], [0.8, 0.42], [-0.12, -0.55], [1.5, 0.3], [-1.35, 0.36]];
    for (let i = 0; i < strokes.length; i++) {
      const [ang, bow] = strokes[i], flip = i % 2 ? -1 : 1, ax = Math.cos(ang) * R * flip, ay = Math.sin(ang) * R * flip, len = Math.hypot(ax, ay), nx = -ay / len, ny = ax / len;
      const pts = Array.from({ length: 25 }, (_, k) => { const q = k / 24 * 2 - 1, b = bow * (1 - q * q) * 0.8; return place(ax * q + nx * b, ay * q + ny * b, i * 0.03); }), side = right.clone().multiplyScalar(nx).addScaledVector(upv, ny);
      const m = ribbon(pts, 0.5, () => side, PAINT[i], 9 + i); d.scene.add(m); made.push(m); d.sfx.swoosh(); lean(hv, (i % 2 ? -1 : 1) * 0.2);
      await d.tween(170, (k) => { m.userData.paint(k); hv.root.position.copy(to).addScaledVector(dir, 0.35 * Math.sin(k * Math.PI)); }); if (!ok()) return stop();
      d.sfx.hit(); d.flash(v); d.fx.burst(mid, PAINT[i], { count: 16, speed: 2.8, size: 0.2, life: 0.7 }); if (d.juice()) d.fx.kick(0.1 + i * 0.03);
      await d.sleep(i === strokes.length - 1 ? 260 : 70);
    }
    // 3. The strokes let go and wind around him.
    sway = false; lean(hv, 0); const air = made.slice(); d.sfx.swoosh();
    const coils = [0, 1, 2].map((i) => {
      const pts = Array.from({ length: 49 }, (_, k) => { const a = k / 48 * Math.PI * 2.5 + i * 2.1, r = 0.62 - 0.05 * i; return new THREE.Vector3(at.x + Math.cos(a) * r, at.y + 0.42 + i * 0.38 + 0.16 * Math.sin(a * 0.8 + i), at.z + Math.sin(a) * r); });
      const m = ribbon(pts, 0.2, () => upv, PAINT[i], 6); d.scene.add(m); made.push(m); return m;
    });
    await d.tween(620, (k) => { for (const m of air) m.material.opacity = 1 - k; coils.forEach((m, i) => m.userData.paint(k * 1.5 - i * 0.22)); }); if (!ok()) return stop();
    d.sfx.crit(); d.flash(v); if (d.juice()) d.fx.kick(0.34); d.fx.splash(mid, PAINT[0], { tier: 3 }); d.fx.burst(mid, PAINT[2], { count: 40, speed: 3.4, size: 0.24, life: 0.9 });
    // 4. He goes down and stays down. The paint stays on the ground around him.
    lean(v, 0); const ko = v.ink && v.ink.seq && v.ink.seq('ko') ? v.ink.play('ko') : (pose(v, 'ko'), 0), lie = d.side(dir) * 1.4;
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.4, m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: splatTexture(), color: PAINT[i % 5], transparent: true, depthWrite: false, toneMapped: false })), r = 0.35 + 0.18 * (i % 3);
      m.rotation.set(-Math.PI / 2, 0, a * 2); m.position.set(at.x + Math.cos(a) * r, 0.07 + i * 0.004, at.z + Math.sin(a) * r); m.scale.setScalar(0.62 + 0.14 * (i % 3)); m.renderOrder = 2; d.scene.add(m); made.push(m);
    }
    await d.tween(Math.max(ko, 520), (k) => { if (!ko && !(v.ink && v.ink.has('ko'))) lean(v, lie * k * k); const f = Math.min(1, k * 1.3), y = 1 - 0.55 * f; coils.forEach((m) => { m.scale.y = y; m.position.y = at.y * (1 - y); }); });
    if (!ok()) return stop(); d.calm(hv); d.sfx.boot(0.9); d.logLine(T.log, 'p'); await beat(650);
    for (const l of T.after) { if (!ok()) return stop(); await say(l); }
    if (!ok()) return stop(); box.classList.remove('on'); ov.onclick = null; d.finished();
    await d.sleep(1300); stop();
  }
  return { play, skip };
}
