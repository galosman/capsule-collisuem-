// Still pictures with a few words, full screen (v2.139): the end of Sera's prologue. The words and the pictures are in
// squareStory.js: shots = [{ src, hold, music, lines: [[speaker, text], ...] }]. Between two shots it switches straight over, no
// fade: the slow push towards the picture keeps going across the cut, so two pictures with the same framing read as one move.
// Pictures are 16:9. An upright phone shows the middle of them, so keep what matters in the middle half.
const CSS = `#ssOv{position:fixed;inset:0;z-index:70;background:#000;opacity:0;transition:opacity .5s;overflow:hidden;touch-action:manipulation}#ssOv.on{opacity:1}
#ssPush{position:absolute;inset:0;animation:ssPush 26s linear both}@keyframes ssPush{from{transform:scale(1.01)}to{transform:scale(1.13)}}#ssOv.calm #ssPush{animation:none}
#ssPush img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;visibility:hidden}#ssPush img.on{visibility:visible}
@media (orientation:portrait){#ssPush{top:9vh;bottom:auto;height:58vh}#ssPush img{-webkit-mask-image:linear-gradient(transparent,#000 9%,#000 91%,transparent);mask-image:linear-gradient(transparent,#000 9%,#000 91%,transparent)}}
#ssSay{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(9vh + env(safe-area-inset-bottom));width:min(88vw,640px);text-align:center;color:#f6f2ea;font:600 19px/1.45 Georgia,serif;text-shadow:0 2px 10px #000,0 0 3px #000;opacity:0;transition:opacity .3s}#ssSay.on{opacity:1}
#ssSay b{display:block;font:800 12px system-ui,-apple-system,sans-serif;letter-spacing:.16em;color:var(--c,#ffd0a0);margin-bottom:5px}
#ssTap{position:absolute;right:calc(18px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));color:#fff9;font:700 11px system-ui,sans-serif;letter-spacing:.12em}`;
let now = null;
export const stillsOpen = () => !!now;
export const stillsTap = () => { if (now) now.tap(); };
export const stillsSkip = () => { if (now) now.skip(); };
export const stillsState = () => (now ? { shot: now.shot, line: now.line } : null);

export function playStills({ shots, who, name = '', calm = false, onShot = null }) {
  if (now) return Promise.resolve();
  if (!document.getElementById('ssCss')) { const s = document.createElement('style'); s.id = 'ssCss'; s.textContent = CSS; document.head.appendChild(s); }
  const ov = document.createElement('div'), push = document.createElement('div'), say = document.createElement('div'), hint = document.createElement('div');
  ov.id = 'ssOv'; push.id = 'ssPush'; say.id = 'ssSay'; hint.id = 'ssTap'; hint.textContent = 'TAP'; if (calm) ov.classList.add('calm'); ov.append(push, say, hint); document.body.appendChild(ov);
  const imgs = shots.map((s) => { const i = new Image(); i.alt = ''; i.src = s.src; push.appendChild(i); return i; });
  return (async () => {
    let go = null, over = false; const me = now = { shot: -1, line: -1, tap: () => go && go(), skip: () => { over = true; if (go) go(); } };
    // A pause: a tap ends it early, but not in its first moments, so an extra tap from the line before can't eat the next one.
    const rest = (ms) => new Promise((res) => { if (over) return res(); const t0 = performance.now(), end = () => { clearTimeout(t); go = null; res(); }, t = ms ? setTimeout(end, ms) : 0; go = () => { if (over || performance.now() - t0 > 220) end(); }; });
    ov.addEventListener('pointerup', (e) => { e.stopPropagation(); me.tap(); });
    // Every picture has to be ready before the first one shows, or the cut would flash black.
    await Promise.race([Promise.all(imgs.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 6000))]);
    requestAnimationFrame(() => ov.classList.add('on'));
    for (let n = 0; n < shots.length && !over; n++) {
      say.classList.remove('on'); if (n) { hint.style.visibility = 'hidden'; await rest(shots[n - 1].after || 700); if (over) break; }
      me.shot = n; me.line = -1; imgs.forEach((i, k) => i.classList.toggle('on', k === n)); if (onShot) onShot(shots[n]);
      hint.style.visibility = 'hidden'; await rest(shots[n].hold || 1200);
      for (const [id, text] of shots[n].lines) {
        if (over) break; me.line++; const w = who[id] || { name: id, color: '#ffd0a0' }, b = document.createElement('b'); b.textContent = w.name.toUpperCase(); say.style.setProperty('--c', w.color); say.replaceChildren(b, text.replace(/\{name\}/g, name)); say.classList.add('on'); hint.style.visibility = ''; await rest(0);
      }
    }
    // Black first, then hand over: whatever comes next is set up behind it.
    push.style.transition = 'opacity .6s'; push.style.opacity = '0'; say.classList.remove('on'); hint.remove(); await new Promise((r) => setTimeout(r, over ? 60 : 640));
    now = null; ov.style.pointerEvents = 'none'; setTimeout(() => { ov.classList.remove('on'); setTimeout(() => ov.remove(), 520); }, 380);
  })();
}
