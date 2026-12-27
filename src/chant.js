// A crowd that starts to chant (v2.184, the press conference). Scene line field `chant: 'WORDS'`: the crowd shouts them again
// and again, a little louder every time; every tap joins in and makes it grow faster. It can't be failed and it ends by
// itself, so nobody has to tap. `flash: n` on any line = n press cameras go off. Used by explore.js.
//   deps { sfx, calm(), spots() -> [{x, y}] screen points of the crowd }
export const CHANT = { beat: 1150, start: 0.18, perBeat: 0.09, perTap: 0.07, after: 2 };   // ms between shouts, loudness 0-1, shouts after it is full
// Pure: the loudness after one shout / one tap.
export const grow = (level, tap) => Math.min(1, level + (tap ? CHANT.perTap : CHANT.perBeat));
export const longest = () => (Math.ceil((1 - CHANT.start) / CHANT.perBeat) + CHANT.after + 1) * CHANT.beat;

const CSS = `
#xChant{position:absolute;inset:0;pointer-events:none;overflow:hidden}#xChant.hidden{display:none}
#xChant b{position:absolute;white-space:nowrap;font:950 calc(13px + 15px*var(--l,0)) "HelveticaNeue-CondensedBlack",Impact,sans-serif;letter-spacing:.04em;color:#fff3c8;-webkit-text-stroke:4px #160f1c;paint-order:stroke fill;transform:translate(-50%,-50%) rotate(var(--r));animation:xcUp 1.1s ease-out forwards}
@keyframes xcUp{0%{opacity:0;margin-top:14px}14%{opacity:1;margin-top:-4px}60%{opacity:1}100%{opacity:0;margin-top:-34px}}
#xChant i{position:absolute;width:190px;height:190px;margin:-95px 0 0 -95px;border-radius:50%;background:radial-gradient(circle,#fff 0,#e8f2ffd0 14%,#cfe2ff50 34%,transparent 66%);animation:xcFl .34s ease-out forwards}
@keyframes xcFl{0%{opacity:0}18%{opacity:1}100%{opacity:0}}
#xJoin{position:absolute;left:50%;bottom:calc(11vh + 14px + var(--sab));transform:translateX(-50%);width:min(420px,calc(100% - 40px));text-align:center;color:#ffe7b0;font:900 17px/1.2 system-ui,-apple-system,sans-serif;letter-spacing:.06em;text-shadow:0 2px 6px #000}
#xJoin.hidden{display:none}#xJoin span{display:block;height:12px;margin-top:8px;border-radius:7px;background:#0a0c14d0;border:1.5px solid #c9a96a;overflow:hidden}#xJoin em{display:block;height:100%;width:100%;transform-origin:left;transform:scaleX(var(--l,0));background:linear-gradient(90deg,#e08a2a,#ffe08a);transition:transform .18s}
body.xChanting #xLine{display:none}`;

export function createChant(host, deps) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'xChant'; el.className = 'hidden';
  const join = document.createElement('div'); join.id = 'xJoin'; join.className = 'hidden'; join.innerHTML = '<div>TAP TO SHOUT ALONG</div><span><em></em></span>';
  host.append(el, join);
  let words = '', level = 0, timer = 0, left = 0, done = null, taps = 0;
  const later = (node, ms) => setTimeout(() => node.remove(), ms);
  function word() {
    const at = deps.spots(); if (!at.length) return;
    const put = [];
    for (let i = 0, n = 1 + Math.round(level * 5); i < n; i++) {
      const b = document.createElement('b'); b.textContent = words; b.style.setProperty('--l', level.toFixed(3)); el.appendChild(b); const half = b.offsetWidth / 2 + 8, tall = b.offsetHeight * 0.9; let p = null;
      for (let k = 0; k < 14 && !p; k++) { const q = at[Math.floor(Math.random() * at.length)], x = Math.max(half, Math.min(innerWidth - half, q.x)); if (!put.some((o) => Math.abs(o.x - x) < half * 1.7 && Math.abs(o.y - q.y) < tall)) p = { x, y: q.y }; }
      if (!p) { b.remove(); break; }   // no room left: words on top of words can't be read
      put.push(p); b.style.left = p.x + 'px'; b.style.top = p.y + 'px'; b.style.setProperty('--r', (Math.random() * 10 - 5).toFixed(1) + 'deg'); b.style.animationDelay = Math.round(Math.random() * 160) + 'ms'; later(b, 1400);
    }
  }
  const paint = () => { el.style.setProperty('--l', level.toFixed(3)); join.style.setProperty('--l', level.toFixed(3)); };
  function shout() {
    deps.sfx.chant(level); word(); if (deps.beat) deps.beat(level); if (level > 0.6) c.flash(1 + Math.round(level * 2));
    if (level >= 1 && --left < 0) { const f = done; c.stop(); if (f) f(); return; }
    level = grow(level, false); paint(); timer = setTimeout(shout, CHANT.beat);
  }
  const c = {
    get on() { return !!words; }, get level() { return words ? level : 0; }, get taps() { return taps; },
    start(w, fin) { c.stop(); words = w; level = CHANT.start; left = CHANT.after; done = fin; taps = 0; paint(); el.classList.remove('hidden'); join.classList.remove('hidden'); document.body.classList.add('xChanting'); shout(); },
    tap() { if (!words) return; taps++; level = grow(level, true); paint(); deps.sfx.clap(); },
    flash(n) {
      if (deps.calm && deps.calm()) return;
      const at = deps.spots(); if (!at.length) return; el.classList.remove('hidden');
      for (let i = 0; i < n; i++) setTimeout(() => { const p = at[Math.floor(Math.random() * at.length)], f = document.createElement('i'); f.style.left = p.x + 'px'; f.style.top = p.y + 'px'; el.appendChild(f); later(f, 400); deps.sfx.shutter(); }, i * 170 + Math.random() * 90);
    },
    stop() { clearTimeout(timer); words = ''; done = null; join.classList.add('hidden'); document.body.classList.remove('xChanting'); }
  };
  return c;
}
