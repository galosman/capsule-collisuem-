// The way out of a fight you can't win, on screen (v2.138, Justin): a few words, paint in their eyes, and everybody runs.
// The rules are escapeGoal.js, the words are the battle's `last` (squareStory.js): { talk, blind, run, log }, each line
// [name, text]. main.js hands over what it needs as `d`, the same way as for Level 5 (holdPlay.js). A tap skips the waiting.
import { gameNow } from './pace.js';
import { THREE } from './models.js';
import { escapeRunners, escapeFoes, runPath } from './escapeGoal.js';
import { stageEl } from './holdPlay.js';

const PAINT = [0x2fb8c6, 0xffc93a, 0xf0568c], COL = { Seraphina: '#ffb0a0', Lucien: '#cfe0ff' };
export const NAME_COL = COL;
let splat = null;
export function splatTexture() {
  if (splat) return splat;
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 128; g.fillStyle = '#fff';
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  dot(64, 58, 27);
  for (let i = 0; i < 11; i++) { const a = i * 0.571 + 0.2, r = 27 + (i * 37 % 17), w = 5 + (i * 13 % 6); g.lineWidth = w; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(64, 58); g.lineTo(64 + Math.cos(a) * r, 58 + Math.sin(a) * r); g.stroke(); dot(64 + Math.cos(a) * r, 58 + Math.sin(a) * r, w * 0.8); }
  for (const [x, l] of [[50, 34], [66, 48], [79, 30]]) { g.fillRect(x - 3.5, 58, 7, l); dot(x, 58 + l, 5); }   // it runs down
  splat = new THREE.CanvasTexture(c); splat.colorSpace = THREE.SRGBColorSpace; return splat;
}

export function createEscapePlay(d) {
  let hurry = null;
  const beat = (ms) => new Promise((res) => { const t = setTimeout(go, ms); function go() { clearTimeout(t); if (hurry === go) hurry = null; res(); } hurry = go; });
  const skip = () => { if (hurry) hurry(); };

  async function play(tk) {
    const s = d.state(), T = d.battle().last, ok = () => d.alive(tk), runners = escapeRunners(s), foes = escapeFoes(s), marks = [];
    s.winner = 'player'; s.winReason = 'story';
    const thrower = runners.find((u) => u.type === T.thrower) || runners[0], friend = runners.find((u) => u.type === T.friend) || runners[0];
    const ov = stageEl('hpOv'), box = stageEl('hpSay'); ov.className = 'dim'; ov.replaceChildren(); ov.style.pointerEvents = ''; ov.onclick = skip; document.body.classList.add('holdEnd');
    const stop = () => { for (const m of marks) { d.scene.remove(m); m.material.dispose(); } box.classList.remove('on'); document.body.classList.remove('holdEnd'); ov.remove(); };
    const say = async ([who, text], extra = 0) => {
      box.style.setProperty('--c', COL[who] || '#ffd0a0'); const b = document.createElement('b'); b.textContent = who.toUpperCase(); box.replaceChildren(b, '“' + text + '”');
      d.logNote('<b>' + who + '</b>: “' + text + '”', 'p', 'say'); box.classList.add('on'); await beat(1100 + text.length * 45 + extra);
    };
    const head = (v) => { const p = v.root.position.clone(); p.y += Math.max(0.9, v.hp.sprite.position.y - 0.8); return p; };

    for (const u of s.units) { const v = d.view(u.id); if (v) v.hp.sprite.visible = false; }
    // 1. The two of them take a look at what they got into.
    d.focus([thrower, friend]); await beat(500);
    d.faceTo(d.view(friend.id), d.posOf(friend), d.posOf(thrower), 200); await d.faceTo(d.view(thrower.id), d.posOf(thrower), d.posOf(friend), 200);
    for (const l of T.talk) { if (!ok()) return stop(); await say(l, 350); }
    if (!ok()) return stop(); box.classList.remove('on');

    // 2. Paint, right in their eyes.
    const tv = d.view(thrower.id), p = d.posOf(thrower);
    await d.camWait([thrower, ...foes], 80); if (!ok()) return stop();
    await d.faceTo(tv, p, d.posOf(foes[0]), 160);
    if (tv.ink && tv.ink.seq && tv.ink.seq('attack')) { tv.castUntil = gameNow() + 1100; tv.ink.play('attack'); await d.sleep(430); } else await d.sleep(200);
    d.sfx.swoosh();
    await Promise.all(foes.map(async (u, i) => {
      const v = d.view(u.id), color = PAINT[i % 3], a = d.up(tv.root.position, 1.1), b = head(v), drop = new THREE.Sprite(new THREE.SpriteMaterial({ map: splatTexture(), color, transparent: true, depthTest: false, depthWrite: false })); drop.renderOrder = 9; drop.scale.setScalar(0.4); d.scene.add(drop); marks.push(drop);
      await d.sleep(i * 90); const mid = a.clone().lerp(b, 0.5); mid.y += 1.1;
      await d.tween(420, (k) => { drop.position.set(0, 0, 0).addScaledVector(a, (1 - k) ** 2).addScaledVector(mid, 2 * k * (1 - k)).addScaledVector(b, k * k); drop.material.rotation = k * 7; });
      if (!ok()) return;
      drop.material.rotation = i * 0.5 - 0.5; drop.userData.at = v; d.sfx.hit(); d.flash(v); d.fx.burst(b, color, { count: 26, speed: 2.8, size: 0.2, life: 0.7 }); d.fx.splash(b, color, { tier: 1 }); if (d.juice()) d.fx.kick(0.12);
      d.tween(240, (k) => { const e = 1 + 0.35 * Math.sin(k * Math.PI); drop.scale.set(0.62 * e, 0.62 * e, 1); });
    }));
    if (!ok()) return stop();
    d.logLine(T.blind, 'p');
    // They stagger about until it is over; the paint stays on their faces.
    const t0 = performance.now(), home = foes.map((u) => d.view(u.id).root.position.clone()); let blind = true;
    const stagger = () => { if (!ok()) return; const t = (performance.now() - t0) / 1000; foes.forEach((u, i) => { const v = d.view(u.id); v.root.position.set(home[i].x + Math.sin(t * 5 + i * 2) * 0.1, home[i].y, home[i].z + Math.cos(t * 4 + i) * 0.07); if (v.ink) v.ink.lean = Math.sin(t * 7 + i * 2) * 0.13; const m = marks[i]; if (m.userData.at) m.position.copy(head(v)); }); if (blind) requestAnimationFrame(stagger); };
    stagger(); await beat(1000);

    // 3. Run!
    if (ok()) {
      say(T.run); await d.camWait(runners, 40);
      const steps = runners.map((u) => runPath(s, u).map((c) => d.world(c.x, c.z)));
      runners.forEach((u) => { const v = d.view(u.id); v.castUntil = gameNow() + 9000; if (v.ink && v.ink.has('walk')) v.ink.setFrame('walk'); });
      for (let i = 0; i < 7; i++) setTimeout(() => { if (ok()) d.sfx.boot(0.5 - i * 0.05); }, 150 * i);
      await Promise.all(runners.map(async (u, i) => {
        const v = d.view(u.id), way = steps[i]; await d.sleep(u === thrower ? 260 : u === friend ? 60 : 160);
        way[0] = v.root.position.clone();
        for (let k = 1; k < way.length && ok(); k++) { const a = way[k - 1], b = way[k]; d.faceTo(v, a, b, 80); await d.tween(165 * Math.max(1, a.distanceTo(b) / d.tile), (q) => { v.root.position.lerpVectors(a, b, q); v.root.position.y += Math.abs(Math.sin((k + q) * Math.PI)) * 0.09; }); }
        if (ok()) v.root.visible = false;
      }));
    }
    if (!ok()) { blind = false; return stop(); }
    d.logLine(T.log, 'p'); box.classList.remove('on'); ov.style.transition = 'opacity .45s'; ov.classList.remove('dim'); ov.style.background = '#030406'; requestAnimationFrame(() => { ov.style.opacity = '1'; });
    await d.sleep(620); blind = false; if (!ok()) return stop();
    for (const m of marks.splice(0)) { d.scene.remove(m); m.material.dispose(); }
    d.finished();   // back to the streets, still under the black
    await d.sleep(350); document.body.classList.remove('holdEnd'); ov.style.pointerEvents = 'none'; ov.style.opacity = '0'; await d.sleep(480); ov.remove();
  }
  return { play, skip };
}
