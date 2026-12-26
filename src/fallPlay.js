// Somebody you had to keep standing goes down (v2.169, Justin, first for Seraphina against London Beak): she isn't just
// knocked away. She sinks to the ground, sits there, says her last words piece by piece, and collapses. Then the normal
// result screen comes up. The words are the battle's `fall` (beakHunt.js): { hero, name, words: [..] (each piece is added to
// the one before), log }. main.js hands over what it needs as `d`, the same way as for caughtPlay.js.
// People lose this fight a lot, so ONE tap (or key, or pad button) goes straight to the result.
import { gameNow } from './pace.js';
import { stageEl } from './holdPlay.js';
import { NAME_COL } from './escapePlay.js';

const GUARD = 700;   // a tap that was still meant for the fight doesn't skip it

export function createFallPlay(d) {
  let over = null, since = 0;
  const skip = () => { if (over && performance.now() - since > GUARD) over(); };
  async function play(tk) {
    const s = d.state(), T = d.battle().fall, her = s.units.find((u) => u.type === T.hero), v = d.view(her.id), y0 = v.body.scale.y;
    let out = false; const ended = new Promise((res) => { over = () => { out = true; res(); }; }); since = performance.now();
    const wait = (ms) => Promise.race([new Promise((r) => setTimeout(r, ms)), ended]), ok = () => !out && d.alive(tk);
    const ov = stageEl('hpOv'), box = stageEl('hpSay'), tip = document.createElement('div'); tip.id = 'fpTip'; tip.textContent = 'Tap to skip';
    tip.style.cssText = 'position:absolute;right:calc(16px + var(--sar,0px));top:calc(16px + var(--sat,0px));font:700 14px system-ui,-apple-system,sans-serif;color:#fffc;background:#0008;border-radius:10px;padding:8px 12px';
    ov.className = 'dim'; ov.replaceChildren(tip); ov.style.cssText = 'background:radial-gradient(circle at 50% 46%,transparent 24%,#02040ad0 88%)'; ov.onclick = skip; document.body.classList.add('holdEnd');
    const keys = (e) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); skip(); }; addEventListener('keydown', keys, true);
    const show = (k) => {
      if (v.ink) { if (v.ink.has(k)) v.ink.setFrame(k); return; }
      v.body.scale.y = y0 * ({ bend: 0.94, kneel: 0.8, sit: 0.68, lean: 0.62 }[k] || 1); v.body.rotation.z = k === 'lie' ? 1.5 : 0;   // Classic 3D has no drawings for it
    };
    const closed = () => { const q = v.ink && v.ink.seq && v.ink.seq('ko'); if (q) v.ink.play('ko', q.tex.length - 1); else show('lie'); };   // the last drawing of her knock-out: eyes shut
    try {
      for (const u of s.units) { const q = d.view(u.id); if (q) q.hp.sprite.visible = false; }
      v.castUntil = gameNow() + 1e9; v.root.visible = true; if (v.ink) v.ink.lean = 0; d.hush(); d.logLine(T.log, 'e');
      d.focus([her]); await wait(420); if (!ok()) return;
      show('bend'); d.push(v.root.position.clone().setY(0.6), 0.6, 2600); await wait(520); if (!ok()) return;
      show('kneel'); d.sfx.boot(0.5); await wait(700); if (!ok()) return;
      show('sit'); await wait(700); if (!ok()) return;
      box.style.setProperty('--c', NAME_COL[T.name] || '#ffb0a0'); box.style.zIndex = 61; let said = '';
      for (const w of T.words) {
        said += w; const b = document.createElement('b'); b.textContent = T.name.toUpperCase(); box.replaceChildren(b, '“' + said + '”'); box.classList.add('on');
        await wait(w === T.words[T.words.length - 1] ? 1150 : 900); if (!ok()) return;
      }
      d.logNote('<b>' + T.name + '</b>: “' + said + '”', 'p', 'say');
      show('lean'); await wait(420); if (!ok()) return;
      show('lie'); if (v.root.userData.base) v.root.userData.base.visible = false; d.sfx.boot(0.9); d.fx.burst(d.up(v.root.position, 0.1), 0xb8c4cc, { count: 10, speed: 1.1, size: 0.2, life: 0.6 }); await wait(620); if (!ok()) return;
      closed(); await wait(1300);
    } finally {
      removeEventListener('keydown', keys, true); over = null; box.classList.remove('on'); box.style.zIndex = ''; document.body.classList.remove('holdEnd'); ov.style.cssText = ''; ov.remove();
      if (d.alive(tk)) { closed(); if (v.root.userData.base) v.root.userData.base.visible = false; d.finished(); }
    }
  }
  return { play, skip, get on() { return !!over; } };
}
