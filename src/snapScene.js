// Capsule Coliseum v2.71: the moment London Beak snaps (Justin's line and splash art). A full-screen card that runs
// right before his hat flies off on the board: the face, "You'rrre perfecttt..." lettered arcade style, "just perfect",
// and then the words fall apart into the sound he makes. Tap / A / Enter / Space / Esc skips it.
//
// VOICE: Justin records the line himself (no AI voices). Save the clip as assets/audio/londonBeak_snap.mp3 and it plays
// by itself; until then the card runs silently. To match the lettering to the clip, change `at` (when a line starts)
// and `ms` (how long it takes to write itself), both in milliseconds from the start of the card, and `end`.
import { isMuted, playClip, cine as sfxCine } from './audio.js';

export const SNAP_SCENE = {
  art: 'assets/cutscenes/londonBeak_finish.jpg',
  voice: 'assets/audio/londonBeak_snap.mp3',
  lines: [
    { text: 'You\'rrre perfecttt...', at: 300, ms: 1250, kind: 'big' },
    { text: 'just perfect', at: 1850, ms: 420, kind: 'low' },
    { text: 'hhgk-kkh-heh...', at: 2500, ms: 520, kind: 'break' }
  ],
  end: 3450
};

const CSS = `
#snapOv{position:fixed;inset:0;z-index:36;display:none;overflow:hidden;background:#070505;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
#snapOv.show{display:block}
#snapOv .face{position:absolute;inset:0;overflow:hidden;animation:snIn .22s cubic-bezier(.2,1.5,.4,1)}
#snapOv .face img{position:absolute;left:50%;top:0;height:64%;width:100%;object-fit:cover;object-position:50% 40%;-webkit-mask:linear-gradient(#000 78%,#0000);mask:linear-gradient(#000 78%,#0000);transform-origin:50% 45%;transform:translateX(-50%) scale(1.02);animation:snPush 3.6s linear forwards}
#snapOv .shade{position:absolute;inset:0;background:linear-gradient(180deg,#0000 42%,#070505cc 62%,#070505 80%),radial-gradient(ellipse at 50% 34%,#0000 48%,#3a0508aa 100%)}
#snapOv .say{position:absolute;left:0;right:0;bottom:max(7vh,calc(env(safe-area-inset-bottom) + 28px));padding:0 max(14px,env(safe-area-inset-left));text-align:center;color:#fff4e6;
  font-family:'HelveticaNeue-CondensedBlack',Impact,'Arial Narrow',system-ui,sans-serif;font-weight:900;line-height:.98}
#snapOv .ln{display:block;visibility:hidden}
#snapOv .ln.on{visibility:visible}
#snapOv .w{display:inline-block;white-space:nowrap;margin:0 .12em}
#snapOv .w i{display:inline-block;font-style:normal;opacity:0;transform-origin:50% 100%}
#snapOv .big{font-size:min(16.5vw,15vh);letter-spacing:-.01em;transform:rotate(-3deg);-webkit-text-stroke:.035em #1a0506;paint-order:stroke fill;text-shadow:.05em .06em 0 #c4121c,.09em .11em 0 #1a0506}
#snapOv .big i{animation:snPop .3s cubic-bezier(.2,1.7,.4,1) both,snWob .5s ease-in-out .3s infinite alternate}
#snapOv .low{font-size:min(8vw,6.4vh);margin-top:.35em;color:#ffb9a6;letter-spacing:.06em;text-shadow:0 0 .5em #000}
#snapOv .low i{animation:snFade .2s linear both}
#snapOv .break{position:absolute;left:0;right:0;bottom:100%;font-size:min(9.6vw,10vh);letter-spacing:.03em;color:#ff4a4a;-webkit-text-stroke:.03em #140304;paint-order:stroke fill;text-shadow:.05em 0 0 #7fe7ff88,-.05em 0 0 #ffffff88}
#snapOv .break i{animation:snFade .05s linear both,snJit .16s steps(2,jump-none) infinite}
#snapOv.broken .face{animation:snShake .12s steps(2,jump-none) infinite}
#snapOv.broken .big i{animation:snBig .14s steps(2,jump-none) infinite;opacity:.55}
#snapOv.broken .low{opacity:.4}
#snapOv.cut::after{content:'';position:absolute;inset:0;background:#fff;animation:snCut .16s linear forwards}
@media (orientation:landscape){
  #snapOv .face img{height:100%;object-position:50% 34%;-webkit-mask:none;mask:none}
  #snapOv .shade{background:linear-gradient(180deg,#0000 40%,#070505d0 78%,#070505 100%),radial-gradient(ellipse at 50% 40%,#0000 45%,#3a0508aa 100%)}
  #snapOv .say{bottom:max(5vh,calc(env(safe-area-inset-bottom) + 12px))}
  #snapOv .big{font-size:min(9.5vw,19vh)}#snapOv .low{font-size:min(4vw,8vh)}#snapOv .break{font-size:min(7vw,14vh)}
}
@keyframes snIn{from{transform:scale(1.35);opacity:0}}
@keyframes snPush{to{transform:translateX(-50%) scale(1.2)}}
@keyframes snPop{from{opacity:0;transform:scale(2.6,.4) translateY(-.3em)}to{opacity:1;transform:none}}
@keyframes snWob{to{transform:scale(var(--sx,1),var(--sy,1.08)) translateY(-.03em)}}
@keyframes snFade{to{opacity:1}}
@keyframes snJit{0%{transform:translate(var(--jx),var(--jy)) rotate(var(--jr))}100%{transform:translate(calc(var(--jx)*-1),calc(var(--jy)*-.6)) rotate(calc(var(--jr)*-1.3)) scaleY(1.25)}}
@keyframes snBig{0%{transform:translate(var(--jy),var(--jx)) rotate(var(--jr))}100%{transform:translate(calc(var(--jx)*1.2),var(--jy)) skewX(12deg)}}
@keyframes snShake{0%{transform:translate(-6px,4px) scale(1.04)}100%{transform:translate(7px,-5px) scale(1.05)}}
@keyframes snCut{from{opacity:0}to{opacity:.9}}
`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (c) => (c === '&' ? '&amp;' : c === '<' ? '&lt;' : c);

// One line as words of single letters. A letter that repeats ("rrr", "ttt") stretches further each time.
function letters(l) {
  const n = l.text.replace(/ /g, '').length; let k = 0, run = 0, prev = '';
  const rnd = (a) => ((Math.random() * 2 - 1) * a).toFixed(3);
  return l.text.split(' ').map((w) => '<span class="w">' + [...w].map((c) => {
    run = c === prev && c !== '.' ? run + 1 : 0; prev = c;
    const d = Math.round(l.ms * k++ / n), sy = (1.06 + run * 0.16).toFixed(2), sx = (1 + run * 0.08).toFixed(2);
    return '<i style="animation-delay:' + d + 'ms' + (l.kind === 'low' ? '' : ',' + (d + (l.kind === 'big' ? 300 : 0)) + 'ms') + ';--sx:' + sx + ';--sy:' + sy + ';--jx:' + rnd(0.09) + 'em;--jy:' + rnd(0.12) + 'em;--jr:' + rnd(16) + 'deg">' + esc(c) + '</i>';
  }).join('') + '</span>').join('');
}

export function createSnapScene() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const ov = document.createElement('div'); ov.id = 'snapOv'; document.body.appendChild(ov);
  const info = { active: false, played: 0, skipped: false };
  let skip = null, img = null;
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
  const prefetch = () => { if (!img) { img = new Image(); img.src = SNAP_SCENE.art; } return img; };
  async function play() {
    if (info.active) return;
    info.active = true; info.skipped = false; info.played++;
    const im = prefetch(), S = SNAP_SCENE;
    let done = false; const skipped = new Promise((r) => { skip = () => { done = true; r(); }; });
    if (!im.complete) await Promise.race([new Promise((r) => { im.onload = im.onerror = r; }), wait(900), skipped]);   // slow phone: at most a beat
    let stop = () => {};
    if (!done) {
      const by = (k) => S.lines.filter((l) => l.kind === k).map((l) => '<span class="ln ' + k + '" data-at="' + l.at + '">' + letters(l) + '</span>').join('');
      ov.innerHTML = '<div class="face">' + (im.naturalWidth ? '<img alt="" src="' + S.art + '">' : '') + '</div><div class="shade"></div><div class="say">' + by('break') + by('big') + by('low') + '</div>';
      ov.className = 'show'; requestAnimationFrame(() => pad(null));
      if (!isMuted()) stop = playClip(S.voice);
      sfxCine.riser(0, S.end / 1000);
      const timers = [...ov.querySelectorAll('.ln')].map((el) => setTimeout(() => {
        el.classList.add('on'); if (el.classList.contains('break')) { ov.classList.add('broken'); sfxCine.glass(); }
      }, +el.dataset.at));
      await Promise.race([wait(S.end), skipped]);
      timers.forEach(clearTimeout);
      if (!done) { ov.classList.add('cut'); await wait(150); }
    }
    skip = null; if (done) stop();
    ov.className = ''; ov.innerHTML = ''; info.active = false;
  }
  return { play, prefetch, info, skip: doSkip };
}
