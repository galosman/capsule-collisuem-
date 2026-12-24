// The end of the fight with Dad, on screen (v2.139, Justin): Sera throws paint, it knocks him out cold, she stands there
// shocked. Some of the paint hits the lamp, it bursts, and the room turns from warm to cold blue. The rules are dodgeGoal.js, the words are the battle's `last` (squareStory.js): { after: [[name, text], ..], log }.
// main.js hands over what it needs as `d`, the same way as for escapePlay.js. A tap skips the waiting.
import { THREE } from './models.js';
import { dodger, dodgeFoe } from './dodgeGoal.js';
import { stageEl } from './holdPlay.js';
import { splatTexture, NAME_COL } from './escapePlay.js';

export function createKnockPlay(d) {
  let hurry = null;
  const beat = (ms) => new Promise((res) => { const t = setTimeout(go, ms); function go() { clearTimeout(t); if (hurry === go) hurry = null; res(); } hurry = go; });
  const skip = () => { if (hurry) hurry(); };

  async function play(tk) {
    const s = d.state(), T = d.battle().last, ok = () => d.alive(tk), her = dodger(s), him = dodgeFoe(s), hv = d.view(her.id), v = d.view(him.id);
    s.winner = 'player'; s.winReason = 'story';
    const ov = stageEl('hpOv'), box = stageEl('hpSay'); ov.className = 'dim'; ov.replaceChildren(); ov.style.pointerEvents = ''; ov.onclick = skip; document.body.classList.add('holdEnd');
    const drop = new THREE.Sprite(new THREE.SpriteMaterial({ map: splatTexture(), color: 0x2fb8c6, transparent: true, depthTest: false, depthWrite: false })); drop.renderOrder = 9; drop.scale.setScalar(0.4); drop.visible = false; d.scene.add(drop);
    const stop = () => { d.scene.remove(drop); drop.material.dispose(); box.classList.remove('on'); document.body.classList.remove('holdEnd'); ov.remove(); };
    const say = async ([who, text]) => {
      box.style.setProperty('--c', NAME_COL[who] || '#ffd0a0'); const b = document.createElement('b'); b.textContent = who.toUpperCase(); box.replaceChildren(b, '“' + text + '”');
      d.logNote('<b>' + who + '</b>: “' + text + '”', 'p', 'say'); box.classList.add('on'); await beat(1500 + text.length * 45);
    };
    for (const u of s.units) { const q = d.view(u.id); if (q) q.hp.sprite.visible = false; }
    // 1. The throw.
    await d.camWait([her, him], 80); if (!ok()) return stop();
    const a0 = d.posOf(her), b0 = d.posOf(him); await d.faceTo(hv, a0, b0, 160);
    if (hv.ink && hv.ink.seq && hv.ink.seq('attack')) { hv.castUntil = performance.now() + 1100; hv.ink.play('attack'); await d.sleep(430); } else await d.sleep(200);
    if (!ok()) return stop(); d.sfx.swoosh();
    const head = () => { const p = v.root.position.clone(); p.y += Math.max(0.9, v.hp.sprite.position.y - 0.8); return p; };
    const a = d.up(hv.root.position, 1.1), b = head(), mid = a.clone().lerp(b, 0.5); mid.y += 1.1; drop.visible = true;
    await d.tween(420, (k) => { drop.position.set(0, 0, 0).addScaledVector(a, (1 - k) ** 2).addScaledVector(mid, 2 * k * (1 - k)).addScaledVector(b, k * k); drop.material.rotation = k * 7; });
    if (!ok()) return stop();
    drop.material.rotation = -0.3; d.sfx.crit(); d.flash(v); d.fx.burst(b, 0x2fb8c6, { count: 34, speed: 3, size: 0.22, life: 0.8 }); d.fx.splash(b, 0x2fb8c6, { tier: 2 }); if (d.juice()) d.fx.kick(0.3); d.logLine(T.log, 'p');
    // 2. He stumbles back, sways, and goes down. He stays there.
    const away = b0.clone().sub(a0).setY(0); if (away.length() < 0.01) away.set(1, 0, 0); away.normalize();
    const from = v.root.position.clone(), tilt = (r) => { if (v.ink) v.ink.lean = r; else v.body.rotation.z = r; }, side = d.side(from.clone().setY(0).lengthSq() > 0.5 ? from.clone().setY(0).negate() : away), grow = (k) => drop.scale.setScalar(0.62 * (1 + 0.3 * Math.sin(k * Math.PI)));
    const put = (k) => v.root.position.copy(from).addScaledVector(away, 0.28 * d.tile * k);
    await d.tween(300, (k) => { put(k); tilt(-side * 0.22 * k); grow(k); drop.position.copy(head()); });
    const lamp = d.lampAt(), bit = drop.clone(), h0 = head(); bit.material = drop.material.clone(); if (lamp) d.scene.add(bit);
    let hit = false; const crack = () => { if (hit) return; hit = true; d.scene.remove(bit); bit.material.dispose(); d.sfx.shatter(); if (lamp) d.fx.burst(lamp, 0xffd890, { count: 26, speed: 2.6, size: 0.14, life: 0.9 }); };
    await d.tween(950, (k) => {
      tilt(-side * (0.22 * (1 - k) + 0.1 * Math.sin(k * 9))); drop.position.copy(head());
      if (k < 0.34 && lamp) { const q = k / 0.34; bit.scale.setScalar(0.3); bit.position.lerpVectors(h0, lamp, q); bit.position.y += Math.sin(q * Math.PI) * 0.5; bit.material.rotation = q * 6; }
      else { crack(); d.lampTo(k < 0.46 ? 1 : k < 0.54 ? 0.25 : k < 0.66 ? 0.9 : k < 0.72 ? 0.35 : 1); }   // it flickers twice, then it's gone
    });
    crack(); d.lampTo(1);
    if (!ok()) return stop();
    await d.camWait([her, him, { x: him.x + 1, z: him.z }, { x: him.x, z: him.z + 1 }, { x: him.x - 1, z: him.z }, { x: him.x, z: him.z - 1 }], 0); if (!ok()) return stop();
    if (v.root.userData.base) v.root.userData.base.visible = false;
    v.castUntil = performance.now() + 60000; const down = -side * 1.5;
    await d.tween(520, (k) => { tilt(down * k * k); if (v.ink) v.ink.flat = k * k; drop.material.opacity = Math.max(0, 1 - k * 1.6); });
    drop.visible = false; if (!ok()) return stop();
    d.sfx.boot(0.9); if (d.juice()) d.fx.kick(0.22); d.fx.burst(d.up(v.root.position, 0.1), 0xb8c4cc, { count: 12, speed: 1.2, size: 0.2, life: 0.6 }); d.hush();
    // 3. Quiet. She only looks at him.
    await beat(1300); for (const l of T.after) { if (!ok()) return stop(); await say(l); }
    if (!ok()) return stop();
    box.classList.remove('on'); ov.style.transition = 'opacity .7s'; ov.classList.remove('dim'); ov.style.background = '#030406'; requestAnimationFrame(() => { ov.style.opacity = '1'; });
    await d.sleep(860); if (!ok()) return stop();
    d.scene.remove(drop); drop.material.dispose(); d.finished();   // the still pictures come up by themselves (squareStory.js, step `sera-floor`)
    await d.sleep(500); document.body.classList.remove('holdEnd'); ov.style.pointerEvents = 'none'; ov.style.opacity = '0'; await d.sleep(720); ov.remove();
  }
  return { play, skip };
}
