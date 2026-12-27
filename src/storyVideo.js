// Full-screen story video (v2.65). Loaded only when it plays. Always ends: it finishes, the player skips, or, when the
// phone can't play it, the still picture stands in until a tap (or 6 s).
import { videoSound } from './audio.js';
const CSS = `#svOv{position:fixed;inset:0;z-index:70;background:#000;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .35s}
#svOv.on{opacity:1}#svOv video,#svOv img{width:100%;height:100%;object-fit:contain}
/* tall: an upright phone shows the middle of the picture, much larger, fading into the black above and below */
@media (orientation:portrait){#svOv.tall video,#svOv.tall img{height:104vw;object-fit:cover;object-position:54% 50%;-webkit-mask-image:linear-gradient(transparent,#000 14%,#000 88%,transparent);mask-image:linear-gradient(transparent,#000 14%,#000 88%,transparent)}}
/* fill: a tall 9:16 movie fills an upright phone; anywhere wider it stands whole, its still blurred behind it */
#svOv.fill video,#svOv.fill>img{position:relative}#svOv.fill>i{position:absolute;inset:-60px;background-size:cover;background-position:50% 35%;filter:blur(34px) brightness(.4)}
@media (max-aspect-ratio:3/4){#svOv.fill{overflow:hidden}#svOv.fill video,#svOv.fill>img{object-fit:cover}#svOv.fill>i{display:none}}
/* band: a wide movie on any window, its still blurred behind it instead of black bars */
#svOv.band{overflow:hidden}#svOv.band video,#svOv.band>img{position:relative}#svOv.band>i{position:absolute;inset:-60px;background-size:cover;background-position:60% 50%;filter:blur(34px) brightness(.3)}
#svSkip{position:absolute;right:calc(14px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));padding:10px 16px;border-radius:12px;border:1px solid #ffffff66;background:#000a;color:#fff;font-weight:800;font-size:13px}`;
let end = null;
export const videoOpen = () => !!end;
export const skipVideo = () => { if (end) end(); };

// `dark` = the video fades in from black: its still picture isn't shown while it loads.
// `cut` = a moment in the video, in seconds: `onCut` runs once when it gets there, or at the end if it never does (skipped,
// or the phone can't play it).
export function playStoryVideo({ src, poster, tall = false, fill = false, band = false, dark = false, cut = 0, onCut = null }) {
  if (end) return Promise.resolve();
  if (!document.getElementById('svCss')) { const s = document.createElement('style'); s.id = 'svCss'; s.textContent = CSS; document.head.appendChild(s); }
  return new Promise((done) => {
    const ov = document.createElement('div'); ov.id = 'svOv'; ov.className = tall ? 'tall' : fill ? 'fill' : band ? 'band' : '';
    const v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; if (!dark) v.poster = poster; videoSound(v); v.src = src;
    const b = document.createElement('button'); b.id = 'svSkip'; b.className = 'primary'; b.textContent = 'SKIP';
    if (fill || band) { const i = document.createElement('i'); i.style.backgroundImage = 'url(' + poster + ')'; ov.append(i); }
    ov.append(v, b); document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on'));
    let over = false, timer = 0, still = false, fired = !onCut;
    const cutNow = () => { if (!fired) { fired = true; onCut(); } };
    const watch = () => { if (over || fired) return; if (v.currentTime >= cut) cutNow(); else requestAnimationFrame(watch); };
    if (onCut) requestAnimationFrame(watch);
    end = () => {
      if (over) return; over = true; end = null; clearTimeout(timer); cutNow();
      v.pause(); v.removeAttribute('src'); v.load();   // frees the decoder, iPhones only have a few
      ov.classList.remove('on'); setTimeout(() => { ov.remove(); done(); }, 350);
    };
    const fallback = () => {
      if (over || still) return; still = true; cutNow();
      const i = new Image(); i.src = poster; i.alt = ''; v.replaceWith(i); b.textContent = 'CONTINUE'; clearTimeout(timer); timer = setTimeout(() => end && end(), 6000);
    };
    b.onclick = (e) => { e.stopPropagation(); if (end) end(); };
    v.onended = () => end && end(); v.onerror = fallback;
    timer = setTimeout(() => { if (!v.currentTime) fallback(); }, 8000);   // a stalled download
    v.play().catch(() => { v.muted = true; return v.play(); }).catch(fallback);
  });
}
