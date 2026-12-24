// "Level 5" on screen (v2.88): Kael's turn in the hold fight and the blow that ends it. The rules are holdGoal.js, the
// words are levelFive.js. main.js hands over what it needs as `d` (views, effects, tween, camera, log).
//
// The last blow plays by itself, on purpose: the board stops taking taps, the music is gone, Kael swings, and Orphan Man
// moves without an order. v2.91 (Justin): his aura shakes the yard and his own men run, what is left of the shield is like
// hitting the core of the earth, and the baton breaks. Then black, two lines, and the story goes on. A tap only skips the waiting.
import { holdTurn, holdLast, holdBreaks, inFormation, holdFoe, HOLD } from './holdGoal.js';

const CSS = `#hpSay{position:fixed;left:50%;bottom:calc(var(--dockH,72px) + 26px + var(--sab,0px));transform:translate(-50%,8px);z-index:9;width:min(430px,calc(100vw - 28px));padding:10px 14px;border-radius:14px;background:#0b0d15f2;border:1.5px solid var(--c,#fff8);color:#fff;font:700 15px/1.3 system-ui,-apple-system,sans-serif;opacity:0;transition:opacity .2s,transform .2s;pointer-events:none;text-align:center}
#hpSay.on{opacity:1;transform:translate(-50%,0)}#hpSay b{display:block;font-size:11px;letter-spacing:.16em;color:var(--c,#fff);margin-bottom:2px}
#hpOv{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .5s;touch-action:manipulation;cursor:pointer}
#hpOv.dim{opacity:1;background:transparent}#hpOv.black{opacity:1;background:#030406;transition:none}#hpOv.white{opacity:1;background:#fff;transition:none}#hpOv.out{opacity:0;background:#030406}
#hpOv p{margin:0 28px;max-width:560px;text-align:center;color:#f2f4fa;font:800 clamp(21px,5.6vw,38px)/1.3 system-ui,-apple-system,sans-serif;opacity:0;transition:opacity .45s}#hpOv p.on{opacity:1}
body.holdEnd #hud,body.holdEnd #ultBtn,body.holdEnd #jumpBtn,body.holdEnd #btnDevWin,body.holdEnd #banner,body.holdEnd #btnDanger{opacity:0!important;pointer-events:none!important;transition:opacity .4s}
@media (orientation:landscape) and (max-height:540px){#hpSay{bottom:calc(14px + var(--sab,0px))}}`;

// A piece of the stage: the speech box (hpSay) or the black in front of everything (hpOv). escapePlay.js uses them too.
export const stageEl = (id, tag = 'div') => { let e = document.getElementById(id); if (!e) { if (!document.getElementById('hpCss')) { const s = document.createElement('style'); s.id = 'hpCss'; s.textContent = CSS; document.head.appendChild(s); } e = document.createElement(tag); e.id = id; document.body.appendChild(e); } return e; };

export function createHoldPlay(d) {
  const el = stageEl;
  const COL = { Kael: '#ff9a9a', Jude: '#8dffb0', 'Orphan Man': '#bfe6ff' }, calm = () => !d.juice();
  let ending = false, hurry = null;
  // Waits that a tap can cut short (only while the ending plays).
  const beat = (ms) => new Promise((res) => { const t = setTimeout(go, ms); function go() { clearTimeout(t); if (hurry === go) hurry = null; res(); } hurry = go; });
  const skip = () => { if (hurry) hurry(); };

  async function say(who, text, tk) {
    const e = el('hpSay'); e.style.setProperty('--c', COL[who] || '#ffd0a0'); e.replaceChildren(); const b = document.createElement('b'); b.textContent = who.toUpperCase(); e.append(b, '“' + text + '”');
    d.logNote('<b>' + who + '</b>: “' + text + '”', who === 'Kael' ? 'e' : 'p', 'say'); requestAnimationFrame(() => e.classList.add('on'));
    await d.sleep(850 + text.length * 34); if (d.alive(tk)) e.classList.remove('on'); await d.sleep(160);
  }
  const hush = () => { const e = document.getElementById('hpSay'); if (e) e.classList.remove('on'); };

  // One heavy swing. `ms` = how long he takes to lift the baton; `land` runs when it connects.
  async function swing(v, to, ms, land) {
    const p = v.root.position.clone(), dir = to.clone().sub(p).setY(0); if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize();
    const side = v.ink ? d.screenSide(dir, v.sign || 1) : 0, hit = p.clone().addScaledVector(dir, 0.42);
    await d.faceTo(v, p, to, 160); d.sfx.windup();
    await d.tween(ms, (k) => { const e = 1 - (1 - k) ** 3; v.root.position.copy(p).addScaledVector(dir, -0.2 * e); if (v.ink) v.ink.lean = side * 0.26 * e; });
    d.sfx.swoosh(); if (v.ink) d.smear(v);
    await d.tween(95, (k) => { v.root.position.copy(p).addScaledVector(dir, -0.2 + 0.62 * k * k); if (v.ink) v.ink.lean = side * (0.26 - 0.62 * k); });
    await land(dir);
    await d.tween(300, (k) => { v.root.position.lerpVectors(hit, p, 1 - (1 - k) ** 3); if (v.ink) v.ink.lean = -side * 0.36 * (1 - k); });
    v.root.position.copy(p); if (v.ink) v.ink.lean = 0;
  }
  async function playBlow(ev, tk) {
    const foe = d.unit(ev.attackerId), hit = d.unit(ev.unitId), fv = d.view(foe.id), hv = d.view(hit.id), gv = d.view(ev.guardId), q = hv.root.position.clone(), g = gv.root.position.clone();
    await d.camWait([foe, hit, d.unit(ev.guardId)], 100); if (!d.alive(tk)) return;
    await swing(fv, q, 380 + 60 * d.state().turnNumber, async (dir) => {
      d.cine.impact(); d.fx.kick(calm() ? 0.15 : 0.35 + 0.05 * d.state().turnNumber);
      if (ev.shielded) {   // the shield flares where the baton lands
        const at = q.clone().addScaledVector(dir, -0.45); at.y += 0.9;
        d.sfx.block(); d.fx.flash(at, 0x9fe4ff, { size: 3 }); d.dome(g, d.state().goal.shield, 0.55); d.fx.ring(g, 0x8fdcff, { max: HOLD.reach * 1.6, life: 0.7 });
        d.fx.text('SHIELD −' + ev.cost + '%', d.up(g, 2.1), { color: '#9fe4ff', size: 0.95, life: 1.5 });
      } else {
        d.flash(hv); d.sfx.crit(); d.fx.burst(d.up(q, 0.6), 0xffd0b0, { count: 26, speed: 3, size: 0.22 });
        d.fx.text('OUT OF FORMATION', d.up(q, 1.4), { color: '#ff8a7a', size: 0.7, life: 1.6 }); d.fx.text('-' + ev.damage, d.up(q, 0.5), { color: '#ffffff', size: 1.1 });
        d.setFrac(hv, ev.hpAfter / hit.maxHp);
      }
      d.setFrac(gv, ev.guardHp / d.unit(ev.guardId).maxHp); d.refresh();
      await d.sleep(calm() ? 40 : 110);
    });
    const why = ev.notes.length ? ' (' + ev.notes.map(([n, w]) => (n > 0 ? '+' : '−') + Math.abs(n) + ' ' + w).join(', ') + ')' : '';
    d.logLine(ev.shielded ? '<b>Kael</b> hits the shield: −' + ev.cost + '%. ' + ev.shield + '% left' + why + '.' : '<b>Kael</b> catches <b>' + d.name(hit) + '</b> alone: ' + ev.damage + ' damage, stunned for a turn. Shield ' + ev.shield + '%.', 'e');
    await d.sleep(260);
  }

  // His whole turn. Resolves to 'over' when the fight has ended (the last blow played), else 'go'.
  async function turn(tk) {
    const s = d.state(), lines = holdBreaks(s) ? d.battle().talk.at(-1) : d.battle().talk[Math.min(s.turnNumber, d.battle().talk.length - 1) - 1];
    d.focus([holdFoe(s)]); await d.sleep(260);
    for (const [who, text] of lines) { if (!d.alive(tk)) { hush(); return 'over'; } await say(who, text, tk); }
    hush(); if (!d.alive(tk)) return 'over';
    const r = holdTurn(s); if (!r) return 'go';
    if (r.last) { await last(tk); return 'over'; }
    if (r.move) { await d.camWait([r.move.from, holdFoe(s)]); if (!d.alive(tk)) return 'over'; await d.animateMove(r.move); if (!d.alive(tk)) return 'over'; }
    if (r.blow) await playBlow(r.blow, tk);
    if (r.signal && d.alive(tk)) {   // Jude, still bent over the radio
      const v = d.view(r.signal.unitId); d.fx.text(r.signal.gain ? 'SIGNAL ' + r.signal.signal + '%' : 'SIGNAL INTERRUPTED', d.up(v.root.position, 2), { color: r.signal.gain ? '#8dffb0' : '#ff8a7a', size: 0.8, life: 1.5 }); if (r.signal.gain) d.fx.ring(v.root.position, 0x6dffa0, { max: 1.4, life: 0.7 });
      d.logNote('<b>Jude</b>' + (r.signal.gain ? ' keeps working on the signal: ' + r.signal.signal + '%.' : ' drops the radio for a moment. No progress on the signal.'), 'p'); d.refresh(); await d.sleep(350);
    }
    return d.alive(tk) ? 'go' : 'over';
  }

  async function last(tk) {
    const s = d.state(), T = d.battle().last, r = holdLast(s); if (!r) return;
    ending = true; hush(); d.quiet(true); document.body.classList.add('holdEnd');
    const ov = el('hpOv'), line = document.createElement('p'); ov.className = 'dim'; ov.replaceChildren(line); ov.onclick = skip;
    const fv = d.view(r.foeId), gv = d.view(r.guardId), kv = d.view(r.kidId), foe = d.unit(r.foeId), guard = d.unit(r.guardId), kid = d.unit(r.kidId);
    const F0 = () => fv.root.position.clone(), g0 = gv.root.position.clone(), F = d.posOf(foe), G = d.posOf(guard), K = d.posOf(kid), ok = () => d.alive(tk);
    const stop = () => { d.powerOff(fv); ending = false; d.quiet(false); document.body.classList.remove('holdEnd'); ov.remove(); };
    d.logLine(T.swing, 'e');
    // 1. the shield goes. No music from here on.
    await d.camWait([holdFoe(s), guard], 60); if (!ok()) return stop();
    d.cine.glass(); d.sfx.shatter(); d.dome(g0, 0, 0.9); d.fx.burst(d.up(g0, 1), 0x9fe4ff, { count: 60, speed: 4, size: 0.22, life: 1.1 }); d.setFrac(gv, 1 / guard.maxHp); d.fx.kick(calm() ? 0.1 : 0.3);
    await beat(900); if (!ok()) return stop();
    // 1b. his Quota comes out. The ground shakes, and the two who came with him run.
    const fa = d.up(F0(), 0.5); let shaking = true; const quake = () => { if (!shaking || !ok()) return; d.fx.kick(calm() ? 0.05 : 0.22); d.fx.ring(d.up(fv.root.position, 0.1), 0xff3a3a, { max: 3.4, life: 0.8 }); d.fx.burst(d.up(fv.root.position, 0.4), 0xff4a3a, { count: 12, speed: 2.4, size: 0.2, life: 0.9 }); setTimeout(quake, 420); };
    if (d.aura()) { await d.power(fv); if (!ok()) { shaking = false; return stop(); } d.burst(fv); }   // v2.96 the strongest power-up in the game; it burns until his baton breaks
    d.sfx.rumble(); d.fx.flash(fa, 0xff3030, { size: 4 }); quake();
    const men = d.men(), M = d.battle().men; d.focus([foe, { x: 0, z: 0 }, { x: 7, z: 0 }]); await beat(700); if (!ok()) { shaking = false; return stop(); }
    if (men.length) { d.sfx.rumble(); await say('Enforcer', M.run[0], tk); if (ok()) { const away = d.menRun(); await say('Enforcer', M.run[1], tk); await away; } }
    hush(); if (!ok()) { shaking = false; return stop(); }
    d.logLine('The ground shakes. Kael\'s own men run from him.', 'e');
    shaking = false;
    // 1c. he sees what the kid is holding (Justin: Therma's tech, about to call for backup).
    await d.camWait([kid, foe], 60); d.fx.ring(d.up(kv.root.position, 0.1), 0x6dffa0, { max: 2, life: 0.8 });
    for (const [who, text] of T.notice) { if (!ok()) break; await say(who, text, tk); } hush(); if (!ok()) return stop();
    // 2. Kael walks past him, to the kid.
    const a = fv.root.position.clone(); d.focus([kid, foe]); await d.faceTo(fv, a, F, 200);
    const steps = Math.max(2, Math.round(a.distanceTo(F) / 0.9)); let n = -1;
    await d.tween(Math.min(1500, 260 * steps), (k) => { fv.root.position.lerpVectors(a, F, k); fv.root.position.y = F.y + Math.abs(Math.sin(k * Math.PI * steps)) * 0.07; const q = Math.floor(k * steps); if (q !== n && k < 1) { n = q; d.sfx.boot(0.6); } });
    fv.root.position.copy(F); if (!ok()) return stop();
    await d.faceTo(kv, K, F, 160); await d.faceTo(fv, F, K, 200); await beat(500); if (!ok()) return stop();
    // 3. the swing, and he is simply there.
    const dir = K.clone().sub(F).setY(0).normalize(), side = fv.ink ? d.screenSide(dir, fv.sign || 1) : 0, kb = K.clone().addScaledVector(dir, 0.55);
    await d.tween(1150, (k) => { fv.root.position.copy(F).addScaledVector(dir, -0.26 * k); if (fv.ink) fv.ink.lean = side * 0.34 * k; });
    if (!ok()) return stop();
    d.sfx.swoosh(); if (gv.ink && gv.ink.has('walk')) gv.ink.setFrame('walk'); d.faceTo(gv, g0, G, 60);
    let smears = 0;
    await d.tween(250, (k) => {
      gv.root.position.lerpVectors(g0, G, 1 - (1 - k) ** 2); if (gv.ink && k > smears * 0.24) { smears++; d.smear(gv); }
      if (k > 0.45) { const e = (k - 0.45) / 0.55; kv.root.position.lerpVectors(K, kb, e); fv.root.position.copy(F).addScaledVector(dir, -0.26 + 0.7 * e * e); if (fv.ink) fv.ink.lean = side * (0.34 - 0.8 * e); }
    });
    if (gv.ink) gv.ink.setFrame('hit');
    // what is left of the shield, all of it in this one spot. The baton breaks on it.
    const at = F.clone().lerp(G, 0.6); at.y += 1;
    d.cine.impact(); d.cine.braam(0.05); d.sfx.block(); d.sfx.shatter();
    if (!calm()) { ov.className = 'white'; await d.sleep(70); ov.className = 'dim'; }
    d.powerOff(fv); d.dome(G, 60, 1.1); d.fx.ring(G, 0x8fdcff, { max: 5, life: 0.9 }); d.fx.burst(at, 0xd8e0ea, { count: 34, speed: 4.5, size: 0.14, life: 1 }); d.fx.kick(calm() ? 0.12 : 0.6);
    if (fv.ink && fv.ink.has('broken')) fv.ink.setFrame('broken'); const f1 = fv.root.position.clone(), f2 = F.clone().addScaledVector(dir, -0.35), bits = d.shards(at, dir);
    d.logLine(T.broke, 'e');
    await d.tween(calm() ? 700 : 1300, (k) => { bits.at(k); const e = 1 - (1 - Math.min(1, k * 1.8)) ** 3; fv.root.position.lerpVectors(f1, f2, e); if (fv.ink) fv.ink.lean = side * (0.3 * Math.sin(e * Math.PI) - 0.46 * (1 - e)); });
    d.sfx.bright(); d.fx.ring(kv.root.position, 0x6dffa0, { max: 7, life: 1.4 }); d.fx.text('SIGNAL SENT', d.up(kv.root.position, 2.1), { color: '#8dffb0', size: 1, life: 1.8 }); d.logLine('<b>Jude</b>\'s signal goes out.', 'p');   // it was already on its way
    const fall = gv.ink && gv.ink.seq && gv.ink.seq('ko') ? gv.ink.play('ko') : 0; await beat(Math.max(700, Math.min(1500, fall))); bits.done(); if (!ok()) return stop();
    // 4. black. Two lines, no sound.
    ov.className = 'black'; await beat(1100);
    for (const t of [T.order, T.moved]) { line.textContent = t; line.classList.add('on'); await beat(2300); line.classList.remove('on'); await beat(500); }
    if (!ok()) return stop();
    d.logNote(T.order + ' ' + T.moved, 'e');
    d.finished(r.held);   // back to the yard, still under the black
    await d.sleep(500); ending = false; document.body.classList.remove('holdEnd'); ov.className = 'out'; ov.style.pointerEvents = 'none'; d.quiet(false); await d.sleep(520); ov.remove();
  }
  return { turn, last, skip, get ending() { return ending; }, reach: HOLD.reach, inFormation };
}
