// Pictures or short clips with a few words, full screen (v2.139): the end of Sera's prologue. The words and the shots are in
// squareStory.js: shots = [{ src, video, sound, hold, music, lines: [[speaker, text], ...], playOut }]. `video` = a clip without sound
// (tall 9:16), `src` its first picture (shown until it runs, or for good if the phone can't play it), `sound` = the clip's sound
// as its own file (goes through the game's sound, so iPhones play it and the sound switch counts). `score` = { src, loop, vol, to ('rain' = on the Rain slider) } on the first shot = one piece of music through all shots, whatever the pace of
// the taps; it fades out after the last picture. `pan` = [from, to, ms] slides an upright phone's view over a wide clip.
// `playOut` = the clip runs to
// its last picture before the next shot takes over: that is what the straight cut to a clip with the same framing needs.
// Between two shots it switches straight over, no
// fade: the slow push towards the picture keeps going across the cut, so two pictures with the same framing read as one move.
// `title` instead of `src` = white words on black ("8 YEARS PRIOR"); without lines a shot moves on by itself after `hold`.
// `fade` = the picture comes up out of black. `pan` works for pictures too.
// Pictures are 16:9. An upright phone shows the middle of them, so keep what matters in the middle half.
const CSS = `#ssOv{position:fixed;inset:0;z-index:70;background:#000;opacity:0;transition:opacity .5s;overflow:hidden;touch-action:manipulation}#ssOv.on{opacity:1}
#ssPush{position:absolute;inset:0;animation:ssPush 26s linear both}@keyframes ssPush{from{transform:scale(1.01)}to{transform:scale(1.13)}}#ssOv.calm #ssPush{animation:none}
#ssPush img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;visibility:hidden}#ssPush img.on{visibility:visible}#ssPush .t{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;visibility:hidden;color:#f6f2ea;font:600 clamp(24px,6.6vmin,54px) Georgia,serif;letter-spacing:.2em;text-indent:.2em;text-align:center}#ssPush .t.on{visibility:visible;animation:ssIn 1.1s ease-out both}#ssPush img.fade.on{animation:ssIn 1.3s ease-out both}@keyframes ssIn{from{opacity:0}to{opacity:1}}
#ssOv.film #ssPush{animation:none;top:0;height:auto;bottom:0}#ssPush .f{position:absolute;inset:0;visibility:hidden}#ssPush .f.on{visibility:visible}#ssPush .f video,#ssPush .f img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:var(--px,50%) 50%;visibility:inherit;-webkit-mask-image:none;mask-image:none}
#ssPush .f i{display:none}#ssOv::after{content:'';position:absolute;left:0;right:0;bottom:0;height:34vh;background:linear-gradient(transparent,#000c);pointer-events:none}#ssOv #ssSay,#ssOv #ssTap{z-index:2}
/* a wide window shows the whole tall clip, its first picture blurred behind it */
@media (min-aspect-ratio:3/4){#ssPush .f video,#ssPush .f img{object-fit:contain}#ssPush .f i{display:block;position:absolute;inset:-60px;background-size:cover;background-position:50% 40%;filter:blur(34px) brightness(.42)}}
/* a wide clip on an upright phone: a band across the middle, so two people fit into it */
@media (max-aspect-ratio:3/4){#ssPush .f.wide video,#ssPush .f.wide img{top:21%;height:48%}#ssPush .f.wide i{display:block;position:absolute;inset:-60px;background-size:cover;background-position:50% 40%;filter:blur(34px) brightness(.42)}}
@media (orientation:portrait){#ssPush{top:9vh;bottom:auto;height:58vh}#ssPush img{-webkit-mask-image:linear-gradient(transparent,#000 9%,#000 91%,transparent);mask-image:linear-gradient(transparent,#000 9%,#000 91%,transparent)}}
#ssSay{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(9vh + env(safe-area-inset-bottom));width:min(88vw,640px);text-align:center;color:#f6f2ea;font:600 19px/1.45 Georgia,serif;text-shadow:0 2px 10px #000,0 0 3px #000;opacity:0;transition:opacity .3s}#ssSay.on{opacity:1}
#ssSay b{display:block;font:800 12px system-ui,-apple-system,sans-serif;letter-spacing:.16em;color:var(--c,#ffd0a0);margin-bottom:5px}
#ssTap{position:absolute;right:calc(18px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));color:#fff9;font:700 11px system-ui,sans-serif;letter-spacing:.12em}`;
let now = null;
export const stillsOpen = () => !!now;
export const stillsTap = () => { if (now) now.tap(); };
export const stillsSkip = () => { if (now) now.skip(); };
export const stillsState = () => (now ? { shot: now.shot, line: now.line, film: now.film ? now.film() : null } : null);

// Clips are fetched whole beforehand (main.js calls this while you walk up to the scene), so nothing stalls half way.
const got = new Map();
export function loadShots(shots) {
  for (const s of shots) if (s.score && !got.has(s.score.src)) got.set(s.score.src, fetch(s.score.src).then((r) => r.arrayBuffer()).catch(() => { got.delete(s.score.src); }));   // now in the browser's cache, so the first note comes with the first picture
  for (const s of shots) if (s.video && !got.has(s.video)) got.set(s.video, fetch(s.video).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => URL.createObjectURL(new Blob([b], { type: 'video/mp4' }))).catch(() => { got.delete(s.video); return null; }));
  return Promise.all(shots.map((s) => got.get(s.video)));
}
function dropShots(shots) { for (const s of shots) { if (s.score) got.delete(s.score.src); const p = got.get(s.video); got.delete(s.video); if (p) p.then((u) => u && URL.revokeObjectURL(u)); } }

export function playStills({ shots, who, name = '', calm = false, onShot = null, clip = null }) {
  if (now) return Promise.resolve();
  if (!document.getElementById('ssCss')) { const s = document.createElement('style'); s.id = 'ssCss'; s.textContent = CSS; document.head.appendChild(s); }
  const ov = document.createElement('div'), push = document.createElement('div'), say = document.createElement('div'), hint = document.createElement('div');
  ov.id = 'ssOv'; push.id = 'ssPush'; say.id = 'ssSay'; hint.id = 'ssTap'; hint.textContent = 'TAP'; if (calm) ov.classList.add('calm'); ov.append(push, say, hint); document.body.appendChild(ov);
  const score = shots[0].score;
  const vids = [], imgs = shots.map((s, k) => {
    if (s.title) { const t = document.createElement('div'); t.className = 't'; t.textContent = s.title; push.appendChild(t); return null; }
    const i = new Image(); i.alt = ''; i.src = s.src; if (s.fade) i.className = 'fade'; if (s.pan && !s.video) i.style.objectPosition = s.pan[0] + '% 50%'; if (!s.video) { push.appendChild(i); return i; }
    const f = document.createElement('div'), back = document.createElement('i'), v = document.createElement('video'); f.className = 'f'; back.style.backgroundImage = 'url(' + s.src + ')';
    v.muted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'auto'; vids[k] = v; if (s.pan) { f.classList.add('wide'); f.style.setProperty('--px', s.pan[0] + '%'); } f.append(back, i, v); push.appendChild(f); ov.classList.add('film'); return i;
  }), layers = [...push.children];
  return (async () => {
    let go = null, over = false; const me = now = { shot: -1, line: -1, tap: () => go && go(), skip: () => { over = true; if (go) go(); if (me.leave) me.leave(); } };
    // A pause: a tap ends it early, but not in its first moments, so an extra tap from the line before can't eat the next one.
    const rest = (ms) => new Promise((res) => { if (over) return res(); const t0 = performance.now(), end = () => { clearTimeout(t); go = null; res(); }, t = ms ? setTimeout(end, ms) : 0; go = () => { if (over || performance.now() - t0 > 220) end(); }; });
    ov.addEventListener('pointerup', (e) => { e.stopPropagation(); me.tap(); });
    // Every picture has to be ready before the first one shows, or the cut would flash black.
    await Promise.race([Promise.all([...imgs.filter(Boolean).map((i) => i.decode().catch(() => {})), loadShots(shots).then((u) => u.forEach((q, k) => { if (q && vids[k]) { vids[k].src = q; vids[k].load(); } }))]), new Promise((r) => setTimeout(r, 6000))]);
    // Runs a clip from its first picture; resolves as soon as that is really on screen, so the shot before stays until then.
    const roll = (v) => new Promise((res) => { if (!v || !v.src) return res(); const t = setTimeout(res, 900), ok = () => { clearTimeout(t); res(); }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(ok); else v.addEventListener('timeupdate', ok, { once: true }); v.play().catch(ok); });
    // To the last picture; a clip that stands still (saving power, tab in the background) doesn't hold up the story.
    const ran = (v) => new Promise((res) => { if (!v || !v.src || v.ended || v.paused) return res(); const t = setTimeout(res, Math.max(0, (v.duration || 8) - v.currentTime) * 1000 + 1500); v.addEventListener('ended', () => { clearTimeout(t); res(); }, { once: true }); me.leave = () => { clearTimeout(t); res(); }; });
    let hush = null, song = null;
    me.film = () => { const v = vids[me.shot]; return v ? { t: v.currentTime, ended: v.ended, w: v.videoWidth } : null; };
    requestAnimationFrame(() => ov.classList.add('on'));
    for (let n = 0; n < shots.length && !over; n++) {
      say.classList.remove('on'); if (n) { hint.style.visibility = 'hidden'; await rest(shots[n - 1].after || 700); if (!over && shots[n - 1].playOut) await ran(vids[n - 1]); if (over) break; }
      me.shot = n; me.line = -1; await roll(vids[n]); if (over) break; layers.forEach((i, k) => i.classList.toggle('on', k === n)); if (shots[n].pan && !calm) { const [a, b, ms] = shots[n].pan; for (const q of layers[n].tagName === 'IMG' ? [layers[n]] : layers[n].querySelectorAll('img,video')) if (q.animate) q.animate([{ objectPosition: a + '% 50%' }, { objectPosition: b + '% 50%' }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' }); } if (onShot) onShot(shots[n]); if (clip && score && !song) song = clip(score.src, score.loop, score.vol, score.to); if (clip && shots[n].sound) { if (hush) hush(); hush = clip(shots[n].sound); }
      hint.style.visibility = 'hidden'; await rest(shots[n].hold || 1200);
      for (const [id, text] of shots[n].lines) {
        if (over) break; me.line++; const w = who[id] || { name: id, color: '#ffd0a0' }, b = document.createElement('b'); b.textContent = w.name.toUpperCase(); say.style.setProperty('--c', w.color); say.replaceChildren(b, text.replace(/\{name\}/g, name)); say.classList.add('on'); hint.style.visibility = ''; await rest(0);
      }
    }
    // Black first, then hand over: whatever comes next is set up behind it.
    push.style.transition = 'opacity .6s'; push.style.opacity = '0'; say.classList.remove('on'); hint.remove(); await new Promise((r) => setTimeout(r, over ? 60 : 640));
    if (hush) hush(); if (song) song(over ? 1.5 : 6); for (const v of vids) if (v) { v.pause(); v.removeAttribute('src'); v.load(); } dropShots(shots);
    now = null; ov.style.pointerEvents = 'none'; setTimeout(() => { ov.classList.remove('on'); setTimeout(() => ov.remove(), 520); }, 380);
  })();
}
