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
    const fade = (how) => { ov.style.transition = 'none'; ov.style.opacity = '0'; ov.style.background = '#030406'; ov.classList.remove('dim'); void ov.offsetWidth; ov.style.transition = 'opacity ' + how; ov.style.opacity = '1'; };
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
    const art = v.ink && v.ink.has('down'), pose = (k) => { if (art && v.ink.state !== k) v.ink.setFrame(k); };   // v2.141 Justin's drawings: hit, on his knees, out cold
    const away = b0.clone().sub(a0).setY(0); if (away.length() < 0.01) away.set(1, 0, 0); away.normalize();
    const from = v.root.position.clone(), tilt = (r) => { if (v.ink) v.ink.lean = r; else v.body.rotation.z = r; }, side = d.side(from.clone().setY(0).lengthSq() > 0.5 ? from.clone().setY(0).negate() : away), grow = (k) => drop.scale.setScalar(0.62 * (1 + 0.3 * Math.sin(k * Math.PI)));
    const put = (k) => v.root.position.copy(from).addScaledVector(away, 0.28 * d.tile * k);
    await d.tween(300, (k) => { pose('hit'); put(k); tilt(-side * 0.22 * k); grow(k); drop.position.copy(head()); });
    const lamp = d.lampAt(), bit = drop.clone(), h0 = head(); bit.material = drop.material.clone(); if (lamp) d.scene.add(bit);
    let hit = false; const crack = () => { if (hit) return; hit = true; d.scene.remove(bit); bit.material.dispose(); d.sfx.shatter(); if (lamp) d.fx.burst(lamp, 0xffd890, { count: 26, speed: 2.6, size: 0.14, life: 0.9 }); };
    await d.tween(950, (k) => {
      pose('hit'); tilt(-side * (0.22 * (1 - k) + 0.1 * Math.sin(k * 9))); drop.position.copy(head());
      if (k < 0.34 && lamp) { const q = k / 0.34; bit.scale.setScalar(0.3); bit.position.lerpVectors(h0, lamp, q); bit.position.y += Math.sin(q * Math.PI) * 0.5; bit.material.rotation = q * 6; }
      else { crack(); d.lampTo(k < 0.46 ? 1 : k < 0.54 ? 0.25 : k < 0.66 ? 0.9 : k < 0.72 ? 0.35 : 1); }   // it flickers twice, then it's gone
    });
    crack(); d.lampTo(1);
    if (!ok()) return stop();
    await d.camWait([her, him, { x: him.x + 1, z: him.z }, { x: him.x, z: him.z + 1 }, { x: him.x - 1, z: him.z }, { x: him.x, z: him.z - 1 }], 0); if (!ok()) return stop();
    if (v.root.userData.base) v.root.userData.base.visible = false;
    v.castUntil = performance.now() + 60000; const down = -side * 1.5;
    if (art) {   // his knees give way first, then he drops onto his side
      pose('knees'); drop.visible = false; d.sfx.boot(0.6); await d.tween(620, (k) => tilt(0.1 * Math.sin(k * 5) * side)); if (!ok()) return stop();
      pose('down'); await d.tween(200, (k) => { v.ink.lean = 0; v.root.position.y = from.y + 0.12 * (1 - k); });
    } else await d.tween(520, (k) => { tilt(down * k * k); if (v.ink) v.ink.flat = k * k; drop.material.opacity = Math.max(0, 1 - k * 1.6); });
    drop.visible = false; if (!ok()) return stop();
    d.sfx.boot(0.9); if (d.juice()) d.fx.kick(0.22); d.fx.burst(d.up(v.root.position, 0.1), 0xb8c4cc, { count: 12, speed: 1.2, size: 0.2, life: 0.6 }); d.hush();
    // 3. Quiet. She only looks at him.
    await beat(1300); for (const l of T.after) { if (!ok()) return stop(); await say(l); }
    if (!ok()) return stop();
    box.classList.remove('on');
    // 4. Justin's drawings: she goes to him, sits down, sighs, and lets herself drop. The picture fades while she falls.
    if (hv.ink && hv.ink.has('sit')) {
      const me = hv.root.position.clone(), free = (x, z) => x >= 0 && z >= 0 && x < s.board.length && z < s.board.length && !['Crate', 'Pillar'].includes(s.board[z][x]), cam = d.toCam(b0);
      const spot = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => [him.x + x, him.z + z]).filter(([x, z]) => free(x, z)).map(([x, z]) => d.world(x, z)).sort((p, q) => q.clone().sub(b0).normalize().dot(cam) - p.clone().sub(b0).normalize().dot(cam))[0];
      hv.castUntil = performance.now() + 60000; const show = (k) => hv.ink.setFrame(k), her2 = (spot || me).clone().setY(me.y), dist = her2.distanceTo(me);
      if (dist > 0.2) { d.faceTo(hv, me, her2, 120); show('walk'); const steps = Math.max(2, Math.round(dist * 1.6)); for (let i = 0; i < steps; i++) setTimeout(() => { if (ok()) d.sfx.boot(0.25); }, i * 1000 * dist / 1.7 / steps); await d.tween(1000 * dist / 1.7, (k) => hv.root.position.lerpVectors(me, her2, k)); if (!ok()) return stop(); }
      d.push(her2.clone().lerp(v.root.position, 0.45).setY(0.3), 0.6, 2600); show('bend'); await beat(420); if (!ok()) return stop(); show('kneel'); d.sfx.boot(0.3); await beat(900); if (!ok()) return stop();
      show('sit'); await beat(1000); if (!ok()) return stop(); const y = hv.body.scale.y;
      d.tween(1500, (k) => { hv.body.scale.y = y * (1 + 0.035 * Math.sin(Math.min(1, k * 1.6) * Math.PI) - 0.02 * Math.sin(k * Math.PI)); });   // one long breath
      if (T.sigh) await say(T.sigh); if (!ok()) return stop(); box.classList.remove('on'); hv.body.scale.y = y;
      show('lean'); await d.sleep(360); if (!ok()) return stop(); if (hv.root.userData.base) hv.root.userData.base.visible = false; show('lie'); d.sfx.boot(0.7); d.fx.burst(d.up(hv.root.position, 0.1), 0xb8c4cc, { count: 8, speed: 1, size: 0.18, life: 0.6 });
      fade('1.9s ease-in'); await d.sleep(1150);
    } else { fade('.7s'); }
    await d.sleep(860); if (!ok()) return stop();
    d.scene.remove(drop); drop.material.dispose(); d.finished();   // the still pictures come up by themselves (squareStory.js, step `sera-floor`)
    await d.sleep(500); document.body.classList.remove('holdEnd'); ov.style.pointerEvents = 'none'; ov.style.opacity = '0'; await d.sleep(720); ov.remove();
  }
  return { play, skip };
}
