// Full-screen story video (v2.65). Loaded only when it plays. Always ends: it finishes, the player skips, or, when the
// phone can't play it, the still picture stands in until a tap (or 6 s).
const CSS = `#svOv{position:fixed;inset:0;z-index:70;background:#000;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .35s}
#svOv.on{opacity:1}#svOv video,#svOv img{width:100%;height:100%;object-fit:contain}
#svSkip{position:absolute;right:calc(14px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));padding:10px 16px;border-radius:12px;border:1px solid #ffffff66;background:#000a;color:#fff;font-weight:800;font-size:13px}`;
let end = null;
export const videoOpen = () => !!end;
export const skipVideo = () => { if (end) end(); };

export function playStoryVideo({ src, poster, muted = false, volume = 1 }) {
  if (end) return Promise.resolve();
  if (!document.getElementById('svCss')) { const s = document.createElement('style'); s.id = 'svCss'; s.textContent = CSS; document.head.appendChild(s); }
  return new Promise((done) => {
    const ov = document.createElement('div'); ov.id = 'svOv';
    const v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.poster = poster; v.muted = muted; v.volume = volume; v.src = src;
    const b = document.createElement('button'); b.id = 'svSkip'; b.className = 'primary'; b.textContent = 'SKIP';
    ov.append(v, b); document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on'));
    let over = false, timer = 0, still = false;
    end = () => {
      if (over) return; over = true; end = null; clearTimeout(timer);
      v.pause(); v.removeAttribute('src'); v.load();   // frees the decoder, iPhones only have a few
      ov.classList.remove('on'); setTimeout(() => { ov.remove(); done(); }, 350);
    };
    const fallback = () => {
      if (over || still) return; still = true;
      const i = new Image(); i.src = poster; i.alt = ''; v.replaceWith(i); b.textContent = 'CONTINUE'; clearTimeout(timer); timer = setTimeout(() => end && end(), 6000);
    };
    b.onclick = (e) => { e.stopPropagation(); if (end) end(); };
    v.onended = () => end && end(); v.onerror = fallback;
    timer = setTimeout(() => { if (!v.currentTime) fallback(); }, 8000);   // a stalled download
    v.play().catch(() => { v.muted = true; return v.play(); }).catch(fallback);
  });
}
