// Capsule Coliseum v2.100 (Justin: "zoom in on her taking off her glasses when she ults"): Therma's ULT close-up. It plays
// instead of the usual cut-in, for the Mayor too: she reaches for her glasses, takes them off, her eyes light up.
// The 3 pictures are Justin's own ULT drawings, coloured by tools/color-therma.py --closeup. Tap / A / Enter / Space / Esc
// skips it; off with Impact effects. To change the pace, edit `at` (start of a shot) and `end`, in milliseconds.
import { cine as sfxCine } from './audio.js';
import { recolorImage } from './skins.js';

// eye = the spot between her eyes, as a share of the picture (every shot is hung up on it); zoom = from, to
export const SHOTS = [
  { src: 'assets/cutscenes/therma_glasses_0.webp', at: 0, eye: [0.510, 0.284], zoom: [1, 1.28] },
  { src: 'assets/cutscenes/therma_glasses_1.webp', at: 850, eye: [0.520, 0.310], zoom: [1.24, 1.38] },
  { src: 'assets/cutscenes/therma_glasses_2.webp', at: 1450, eye: [0.522, 0.292], zoom: [1.95, 1.7] }
];
export const SHOT_END = 2400;

const CSS = `
#glOv{position:fixed;inset:0;z-index:36;display:none;overflow:hidden;background:#0a1020;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;--w:min(200vw,172vh);--y:41%}
#glOv.show{display:block;animation:glIn .16s linear}
#glOv .bg{position:absolute;inset:-20%;background:radial-gradient(circle at 50% 44%,color-mix(in srgb,var(--cc) 55%,#16233c) 0,#121c33 42%,#070b16 78%)}
#glOv .rays{position:absolute;left:50%;top:var(--y);width:240vmax;height:240vmax;margin:-120vmax;opacity:0;background:repeating-conic-gradient(#fff0 0 5deg,#ffffff2e 6deg 7deg,#fff0 8deg 11deg);-webkit-mask:radial-gradient(#0000 9%,#000 40%);mask:radial-gradient(#0000 9%,#000 40%)}
#glOv .sh{position:absolute;width:var(--w);aspect-ratio:6/5;left:calc(50% - var(--ex)*var(--w));top:calc(var(--y) - var(--ey)*var(--w)*5/6);transform-origin:calc(var(--ex)*100%) calc(var(--ey)*100%);visibility:hidden;will-change:transform}
#glOv .sh>*{width:100%;height:100%;display:block}
#glOv .sh.on{visibility:visible;animation:glZoom var(--d) cubic-bezier(.2,.7,.3,1) both}
#glOv .glow{position:absolute;left:50%;top:var(--y);width:150vmax;height:60vmax;margin:-30vmax 0 0 -75vmax;opacity:0;background:radial-gradient(ellipse 50% 9% at 50% 50%,#eaffffcc,var(--cc) 35%,#0000 72%);mix-blend-mode:screen}
#glOv .tx{position:absolute;left:0;right:0;bottom:max(9vh,calc(env(safe-area-inset-bottom) + 34px));text-align:center;color:#fff;opacity:0;text-shadow:0 .06em 0 #0a1020,0 0 .5em var(--cc),0 0 .16em #0a1020;font-family:'HelveticaNeue-CondensedBlack',Impact,'Arial Narrow',system-ui,sans-serif;transform:rotate(-3deg)}
#glOv .tx small{display:block;font:900 clamp(12px,3.4vw,18px) system-ui,sans-serif;letter-spacing:.3em}
#glOv .tx b{display:block;font-size:min(17vw,17vh);line-height:1;font-weight:900;letter-spacing:.01em;-webkit-text-stroke:.03em #0a1020;paint-order:stroke fill}
#glOv .fl{position:absolute;inset:0;background:#eaffff;opacity:0;pointer-events:none}
#glOv.off .rays{animation:glRays 1.1s linear both}
#glOv.off .glow{animation:glGlow 1s ease-out both}
#glOv.off .tx{animation:glText .34s cubic-bezier(.2,1.5,.4,1) .08s both}
#glOv.off .fl{animation:glFlash .32s ease-out both}
#glOv.out{opacity:0;transition:opacity .17s linear}
@media (orientation:landscape){#glOv{--y:46%;--w:min(200vw,148vh)}#glOv .tx{bottom:max(5vh,calc(env(safe-area-inset-bottom) + 10px))}}
@keyframes glIn{from{opacity:0}}
@keyframes glZoom{from{transform:scale(var(--a))}to{transform:scale(var(--b))}}
@keyframes glRays{0%{opacity:0;transform:rotate(0) scale(.6)}20%{opacity:1}100%{opacity:.7;transform:rotate(9deg) scale(1)}}
@keyframes glGlow{0%{opacity:0;transform:scale(.1,.6)}22%{opacity:1;transform:scale(1.1,1.3)}100%{opacity:.5;transform:scale(1,.8)}}
@keyframes glText{from{opacity:0;transform:rotate(-3deg) scale(1.9)}to{opacity:1;transform:rotate(-3deg)}}
@keyframes glFlash{from{opacity:.95}to{opacity:0}}
`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createGlassesShot() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const ov = document.createElement('div'); ov.id = 'glOv'; ov.setAttribute('aria-hidden', 'true'); document.body.appendChild(ov);
  const info = { active: false, played: 0, skipped: false, shot: -1, seen: [], slow: 1 };   // slow = test hook: stretches the shots for screenshots
  let skip = null, imgs = null; const dyed = new Map();   // recolour name -> canvases
  const doSkip = () => { if (skip) { info.skipped = true; skip(); } };
  ov.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); doSkip(); });
  ov.addEventListener('click', (e) => e.stopPropagation());
  window.addEventListener('keydown', (e) => { if (info.active && ['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); doSkip(); } }, true);
  function pad(prev) {
    if (!info.active) return;
    let a = false; try { for (const p of navigator.getGamepads() || []) if (p && p.buttons[0] && p.buttons[0].pressed) a = true; } catch (e) { /* no gamepads */ }
    if (a && prev === false) return doSkip();
    requestAnimationFrame(() => pad(a));
  }
  const load = (src) => new Promise((r) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().then(() => r(i), () => r(i)) : r(i)); i.onerror = () => r(null); i.src = src; });
  // Loads the pictures ahead of time; a worn recolour (skins.js) is painted once, one picture at a time.
  function prefetch(skin = null) {
    if (!imgs) imgs = Promise.all(SHOTS.map((s) => load(s.src))).then((l) => { if (l.includes(null)) { imgs = null; return null; } return l; });
    if (!skin) return imgs;
    if (!dyed.has(skin.name)) dyed.set(skin.name, imgs.then(async (l) => {
      if (!l) { dyed.delete(skin.name); return null; }
      const out = [];
      for (const i of l) {
        await wait(60);
        const c = document.createElement('canvas'); c.width = i.naturalWidth * 0.7 | 0; c.height = i.naturalHeight * 0.7 | 0;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, c.width, c.height);
        const d = g.getImageData(0, 0, c.width, c.height); g.putImageData(recolorImage(d, skin), 0, 0); out.push(c);
      }
      return out;
    }));
    return dyed.get(skin.name);
  }
  // Resolves true once shown (or skipped), false when the pictures aren't there: then the usual cut-in plays.
  async function play({ color = '#6ec8ff', name = 'Therma', ult = 'Glasses Off', skin = null } = {}) {
    if (info.active) return false;
    const pics = await Promise.race([prefetch(skin), wait(1200).then(() => null)]); if (!pics) return false;
    info.active = true; info.skipped = false; info.played++; info.shot = -1; info.seen = []; const z = info.slow;
    let done = false; const skipped = new Promise((r) => { skip = () => { done = true; r(); }; });
    ov.style.setProperty('--cc', color);
    ov.innerHTML = '<div class="bg"></div><div class="rays"></div>' + SHOTS.map((s, i) => '<div class="sh" style="--ex:' + s.eye[0] + ';--ey:' + s.eye[1] + ';--a:' + s.zoom[0] + ';--b:' + s.zoom[1] + ';--d:' + ((SHOTS[i + 1] ? SHOTS[i + 1].at : SHOT_END) - s.at + 60) * z + 'ms"></div>').join('') +
      '<div class="glow"></div><div class="tx"><small>' + esc(name.toUpperCase()) + ' · ULTIMATE</small><b>' + esc(ult.toUpperCase()) + '</b></div><div class="fl"></div>';
    const sh = [...ov.querySelectorAll('.sh')]; sh.forEach((el, i) => { const p = pics[i]; if (p.tagName === 'IMG') p.alt = ''; el.appendChild(p); });
    ov.className = 'show'; requestAnimationFrame(() => pad(null));
    sfxCine.riser(SHOTS[2].at / 1000);
    const show = (i) => { info.shot = i; info.seen.push(i); sh.forEach((el, k) => el.classList.toggle('on', k === i)); if (i === 1) sfxCine.whoosh(0, 0.4); if (i === 2) { ov.classList.add('off'); sfxCine.impact(); sfxCine.braam(0.02); } };
    show(0); const timers = [1, 2].map((i) => setTimeout(() => show(i), SHOTS[i].at * z));
    await Promise.race([wait(SHOT_END * z), skipped]);
    timers.forEach(clearTimeout); skip = null; info.shot = -1;
    ov.classList.add('out'); if (!done) await wait(170);
    ov.className = ''; ov.innerHTML = ''; info.active = false;
    return true;
  }
  return { play, prefetch, info, skip: doSkip };
}
