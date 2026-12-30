// Capsule Coliseum v2.37 — "Ultimate Finish" cutscene (Naruto Storm style), DOM/CSS side.
//
// When a ULT leads to a KO (see main.js `maybeFinish`) the game calls play():
//   1. Video check: assets/cutscenes/{id}_ult_ko.mp4 (HEAD probe, cached). If it plays, the HUD fades out and it
//      runs fullscreen inline (playsinline, object-fit: cover). Voice line assets/audio/{id}_ult_ko.mp3 is played
//      through Web Audio when present (silent if missing, respects the sound toggle).
//   2. No video (or it fails to start): the 3D cinematic that main.js passes in (`cinematic`) runs instead.
//   Tier 'light' (a plain KO, see main.js FINISH_PTS): no video, a short 3D punch-in, then the banner over the board.
//   3. Both end on the ULTIMATE FINISH splash card: assets/cutscenes/{id}_finish.jpg (16:9 art), falling back to the
//      leader's portrait, with the finisher quote, ~2.6 s: slam, freeze, slow push-in with flashing streak lines round the edge, then it drifts left and fades (v2.62.1).
// Tap / A on a gamepad / Enter / Space / Esc skips at any moment. Nothing here touches game state: the rules have
// already resolved the KO, main.js only waits for this promise before the defeated unit dissolves.
//
// To add art: drop {id}_finish.jpg (1280x720 jpg, ~150 KB), {id}_ult_ko.mp4 (H.264, short) and/or
// assets/audio/{id}_ult_ko.mp3 in place. {id} = commander id (cleo, therma, kael, seraphina, orphan, phattra),
// ladder rival id, or monster type for monster ULTs. No code change needed.

export const FINISH_QUOTES = {
  cleo: 'Anything... anything for my world.',   // Justin's splash art caption (his first spec line: "The desert claims what is owed.")
  therma: 'Breathe. It\'s over now.',             // v2.39: the therapist who changes how people feel
  phattra: 'Nobody cages me twice.',
  kael: 'For Aethel. For Orin.',                // v2.39: Crimson Wave, the brother he couldn't save
  orphan: 'This is bigger than me now!',   // v2.53.2: lettered on Justin's splash art (was 'Every number adds up. You\'re covered.' from his v2.39 notes)
  thermaMoods: 'Breathe. It\'s over now.',
  thermaIce: 'Why is it so cold in here?',     // v2.227 lettered on Justin's art
  thermaFire: 'Session closed!',                // v2.227 lettered on Justin's art
  rio: 'Contract closed.',
  sphinxBullBig: 'Our own water bowl!',   // Justin's name for the attack
  valen: 'I don\'t lose.',   // placeholder, Justin writes his words
  londonBeak: 'You, you are perfect!!!',        // v2.71 Justin's caption on his splash art
  seraphina: 'Every stroke was meant.'          // v2.39: artist-turned-Enforcer (placeholder line)
};
// Splash art that already has the quote lettered into it: the card doesn't print it twice.
export const ART_HAS_CAPTION = new Set(['cleo', 'orphan', 'thermaFire', 'thermaIce']);
// v2.227: art whose words reach the edges. It is never cropped, and {id}_finish_tall.jpg is the picture for an upright screen.
export const TALL_ART = new Set(['thermaFire', 'thermaIce']);
export const DEFAULT_QUOTE = 'The coliseum has spoken.';

const CSS = `
body.ufOn #hud,body.ufOn #ultBtn,body.ufOn #ultPanel,body.ufOn #jumpBtn,body.ufOn #jumpBar,body.ufOn #rivalChip,body.ufOn #cutIn,body.ufOn #gpCross{opacity:0!important;pointer-events:none!important;transition:opacity .25s}
#ufOv{position:fixed;inset:0;z-index:36;display:none;overflow:hidden;-webkit-tap-highlight-color:transparent;touch-action:none;user-select:none;-webkit-user-select:none}
#ufOv.show{display:block}
#ufOv .bar{position:absolute;left:0;right:0;height:9vh;background:#000;transition:transform .35s ease-out;z-index:1}
#ufOv .bar.t{top:0;transform:translateY(-100%)}
#ufOv .bar.b{bottom:0;transform:translateY(100%)}
#ufOv.cine .bar{transform:none}
#ufOv .vig{position:absolute;inset:0;opacity:0;transition:opacity .3s;background:radial-gradient(ellipse at center,transparent 38%,#000b 100%);pointer-events:none}
#ufOv .spd{position:absolute;left:50%;top:50%;width:220vmax;height:220vmax;margin:-110vmax 0 0 -110vmax;opacity:0;pointer-events:none;
  background:repeating-conic-gradient(from 0deg,#ffffff00 0deg 3.2deg,#ffffff2e 3.4deg 3.7deg,#ffffff00 3.9deg 7deg);-webkit-mask:radial-gradient(circle,transparent 16%,#000 42%);mask:radial-gradient(circle,transparent 16%,#000 42%);animation:ufSpin 1.6s linear infinite}
#ufOv.cine .vig{opacity:1}
#ufOv.cine .spd{opacity:.55;transition:opacity .4s .9s}
@keyframes ufSpin{to{transform:rotate(7deg)}}
#ufOv video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;display:none;z-index:2}
#ufOv.vid video{display:block}
#ufOv .card{position:absolute;inset:0;display:none;z-index:3}
#ufOv.splash .card{display:block}
#ufOv .half{position:absolute;inset:0;overflow:hidden;background:#05070c;transition:transform .7s cubic-bezier(.5,0,.75,.4),opacity .7s ease-in}
#ufOv .half.b{display:none}
#ufOv.out .half.a{transform:translateX(-9%) scale(1.14);opacity:0}
#ufOv.out .half .ban{transform:translateX(-14%);opacity:0;transition:transform .55s ease-in,opacity .45s ease-in}
#ufOv .edge{position:absolute;inset:0;z-index:3;pointer-events:none;box-shadow:inset 0 0 0 3px var(--uc),inset 0 0 46px -6px var(--uc);animation:ufGlow .42s steps(2,jump-none) infinite;transition:opacity .45s}
#ufOv .edge::before,#ufOv .edge::after{content:'';position:absolute;inset:0;
  -webkit-mask:radial-gradient(ellipse 72% 70% at 50% 50%,transparent 66%,#000 100%);mask:radial-gradient(ellipse 72% 70% at 50% 50%,transparent 66%,#000 100%)}
#ufOv .edge::before{background:repeating-conic-gradient(from 2deg at 50% 50%,transparent 0deg 4.1deg,#fff 4.3deg 4.6deg,transparent 4.8deg 9.3deg);animation:ufStreak .27s steps(1,end) infinite}
#ufOv .edge::after{background:repeating-conic-gradient(from 5deg at 50% 50%,transparent 0deg 6.6deg,var(--uc) 6.8deg 7.3deg,transparent 7.5deg 12.7deg);animation:ufStreak .27s steps(1,end) -.135s infinite}
#ufOv.out .edge{opacity:0}
#ufOv.lite .edge{display:none}
@keyframes ufStreak{0%{opacity:.85;transform:scale(1)}33%{opacity:.15;transform:scale(1.05) rotate(1.4deg)}66%{opacity:.6;transform:scale(1.02) rotate(-1deg)}}
@keyframes ufGlow{0%{opacity:1}50%{opacity:.55}}
#ufOv .blur{position:absolute;inset:-6%;width:112%;height:112%;object-fit:cover;filter:blur(14px) brightness(.45) saturate(1.3)}
#ufOv .frame{position:absolute;left:50%;top:50%;width:min(100vw,177.78vh);height:min(56.25vw,100vh);transform:translate(-50%,-50%);overflow:hidden;box-shadow:0 0 0 2px #fff4,0 0 40px #000}
#ufOv .half .frame.sq{width:min(92vw,62vh);height:min(92vw,62vh)}
@media (orientation:landscape){
  /* v2.69.1: the banner gets its own strip at the top and the art sits fully below it, so no face is ever covered */
  #ufOv .half{--bh:clamp(64px,16vh,150px)}
  #ufOv .half .ban.hi{top:0;transform:none;height:var(--bh);padding:0;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center}
  #ufOv .half .frame.art{top:var(--bh);height:calc(100vh - var(--bh));width:min(100vw,calc((100vh - var(--bh)) * 1.7778));transform:translateX(-50%)}
  #ufOv .frame.art img{transform-origin:50% 96%}
  #ufOv .ban.hi b{font-size:calc(var(--bh) * .46)}
  #ufOv .ban.hi small{margin-top:calc(var(--bh) * .05);font-size:max(10px,calc(var(--bh) * .1))}}
@media (orientation:portrait){#ufOv .frame{top:38%}#ufOv .half .ban{top:79%}
  #ufOv .frame.art{width:100vw;height:68vh;top:34%;box-shadow:none;-webkit-mask:linear-gradient(#000 74%,transparent 89%);mask:linear-gradient(#000 74%,transparent 89%)}
  #ufOv .frame.art img{object-position:46% 40%}
  #ufOv .ban.hi .noq{display:block}}
#ufOv .ban .noq{display:none}
#ufOv .frame img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:contrast(1.18) saturate(1.2);animation:ufPunch .3s cubic-bezier(.2,1.4,.4,1) both,ufDrift 2.6s cubic-bezier(.25,.1,.3,1) .5s forwards}
#ufOv .frame img.fit{object-fit:contain;filter:contrast(1.15) saturate(1.2) drop-shadow(0 0 30px var(--uc))}
#ufOv .frame img.px{image-rendering:pixelated}
#ufOv .frame::after{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 45%,#000c 100%),repeating-linear-gradient(115deg,#ffffff0a 0 2px,transparent 2px 22px)}
#ufOv .ban{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;z-index:2;pointer-events:none;padding:clamp(20px,3.6vh,30px) 0 clamp(18px,3.4vh,28px)}
#ufOv .ban .stripe{position:absolute;inset:0;--sl:clamp(8px,1.6vh,14px);background:var(--uc);clip-path:polygon(0 var(--sl),100% 0,100% calc(100% - var(--sl)),0 100%);-webkit-clip-path:polygon(0 var(--sl),100% 0,100% calc(100% - var(--sl)),0 100%);-webkit-mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);mask:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent)}
#ufOv .ban .stripe::before{content:'';position:absolute;inset:3px 0;background:#000d;clip-path:inherit;-webkit-clip-path:inherit}
#ufOv .ban b{position:relative;display:block;font-size:clamp(30px,min(10.5vw,17vh),96px);font-weight:950;font-style:italic;letter-spacing:.04em;line-height:1;transform:skewX(-10deg);
  background:linear-gradient(180deg,#fff 0%,#ffe680 40%,#ff9a1a 75%,#c2410c 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:2px #000;filter:drop-shadow(0 4px 0 #000) drop-shadow(0 0 18px var(--uc));animation:ufSlam .32s cubic-bezier(.2,1.6,.4,1) both}
#ufOv .ban q{position:relative;display:block;margin-top:clamp(6px,1.4vh,12px);color:#fff;font-size:clamp(15px,4.4vw,30px);font-weight:800;font-style:italic;text-shadow:0 2px 0 #000,0 0 14px #000;animation:ufFade .5s .25s both;padding:0 6vw}
#ufOv .ban small{position:relative;display:block;margin-top:6px;color:var(--uc);font-size:clamp(10px,2.6vw,14px);font-weight:900;letter-spacing:.3em;text-shadow:0 2px 6px #000;animation:ufFade .5s .4s both}
#ufOv .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:4}
#ufOv.boom .flash{animation:ufFlash .45s ease-out}
#ufOv.lite .half{background:transparent}
#ufOv.lite .blur,#ufOv.lite .frame{display:none}
#ufOv.lite .ban{top:50%}
#ufOv.lite .ban .stripe{height:clamp(54px,15vh,104px)}
#ufOv.lite .ban b{font-size:clamp(26px,8vw,64px)}
#ufOv.lite .ban q{font-size:clamp(13px,3.6vw,22px)}
#ufOv.lite.boom .flash{animation:ufFlashL .3s ease-out}
@keyframes ufFlashL{0%{opacity:.5}100%{opacity:0}}
#ufOv .skip{position:absolute;right:max(12px,env(safe-area-inset-right));bottom:max(12px,calc(env(safe-area-inset-bottom) + 6px));z-index:5;color:#fffc;background:#000a;border:1px solid #fff3;border-radius:999px;padding:6px 12px;font-size:11px;font-weight:800;letter-spacing:.14em;pointer-events:none}
@keyframes ufPunch{from{transform:scale(1.12)}to{transform:scale(1)}}
@keyframes ufDrift{from{transform:scale(1)}to{transform:scale(1.1) translateX(-3%)}}
@keyframes ufSlam{0%{transform:skewX(-10deg) scale(2.6);opacity:0}100%{transform:skewX(-10deg) scale(1);opacity:1}}
@keyframes ufFade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes ufFlash{0%{opacity:.95}100%{opacity:0}}
#ufOv .frame.art.whole img{object-fit:contain;filter:contrast(1.06) saturate(1.08);animation:ufPunchW .3s cubic-bezier(.2,1.4,.4,1) both,ufDriftW 2.6s cubic-bezier(.25,.1,.3,1) .5s forwards}
#ufOv .frame.art.whole::after{display:none}
@keyframes ufPunchW{from{transform:scale(1.06)}to{transform:scale(1)}}
@keyframes ufDriftW{from{transform:scale(1)}to{transform:scale(1.025)}}
@media (orientation:portrait){
  #ufOv .frame.art.whole{width:100vw;height:72vh;top:0;transform:translateX(-50%);-webkit-mask:none;mask:none}
  #ufOv .frame.art.whole img{object-position:50% 60%}
  #ufOv .half .ban.whole{top:82%}
  #ufOv .half .ban.hi.whole .noq{display:none}}
@media (orientation:landscape){#ufOv.wholeArt .skip{bottom:auto;top:max(8px,env(safe-area-inset-top))}}
@media (prefers-reduced-motion:reduce){#ufOv .frame img,#ufOv .ban b,#ufOv .edge,#ufOv .edge::before,#ufOv .edge::after{animation:none}}
`;

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function initUltFinish({ sfx, cineSfx, playClip, videoSound, base = 'assets/' }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const ov = document.createElement('div'); ov.id = 'ufOv'; ov.setAttribute('aria-hidden', 'true');
  ov.innerHTML = '<div class="vig"></div><div class="spd"></div><div class="bar t"></div><div class="bar b"></div><div class="card"></div><div class="flash"></div><div class="skip">PRESS A / TAP TO SKIP</div>';
  const vid = document.createElement('video');
  vid.setAttribute('playsinline', ''); vid.setAttribute('webkit-playsinline', ''); vid.playsInline = true;
  vid.preload = 'metadata'; vid.controls = false; vid.disablePictureInPicture = true; vid.setAttribute('disablepictureinpicture', '');
  ov.insertBefore(vid, ov.querySelector('.card'));
  document.body.appendChild(ov);
  const card = ov.querySelector('.card');

  const info = { active: false, phase: null, played: 0, last: null };
  let skipNow = null, onSkip = null;

  // --- file checks (cached per session) ---
  const probes = new Map();
  function exists(url, ms = 1500) {
    if (!probes.has(url)) probes.set(url, (async () => {
      const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const t = setTimeout(() => ac && ac.abort(), ms);
      try { const r = await fetch(url, { method: 'HEAD', cache: 'no-cache', signal: ac ? ac.signal : undefined }); return r.ok; }
      catch (e) { return false; } finally { clearTimeout(t); }
    })());
    return probes.get(url);
  }
  const imgs = new Map();
  function loadImg(url, ms = 1500) {
    if (!imgs.has(url)) imgs.set(url, new Promise((res) => {
      const im = new Image(); let done = false;
      const fin = (ok) => { if (!done) { done = true; res(ok ? url : null); } };
      im.onload = () => fin(true); im.onerror = () => fin(false); setTimeout(() => fin(false), ms); im.src = url;
    }).then((u) => { if (!u) imgs.delete(url); return u; }));
    return imgs.get(url);
  }
  // Warm the cache at fight start so the finish starts instantly.
  const artFile = (id) => base + 'cutscenes/' + id + (TALL_ART.has(id) && window.matchMedia('(orientation: portrait)').matches ? '_finish_tall.jpg' : '_finish.jpg');
  function prefetch(ids) { for (const id of ids) { if (!id) continue; exists(base + 'cutscenes/' + id + '_ult_ko.mp4'); loadImg(artFile(id)); } }

  // --- skip: tap, gamepad A, Enter / Space / Esc ---
  ov.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (skipNow) skipNow(); });
  ov.addEventListener('click', (e) => { e.stopPropagation(); });
  window.addEventListener('keydown', (e) => {
    if (!info.active) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape' || e.key === 'a' || e.key === 'A') { e.preventDefault(); e.stopImmediatePropagation(); if (skipNow) skipNow(); }
  }, true);
  let padPrev = null;
  function padA() {
    const pads = (navigator.getGamepads && navigator.getGamepads()) || [];
    for (const p of pads) if (p && p.buttons && p.buttons[0] && p.buttons[0].pressed) return true;
    return false;
  }
  function padLoop() {
    if (!info.active) return;
    let a = false; try { a = padA(); } catch (e) { /* no gamepad API */ }
    if (a && padPrev === false && skipNow) skipNow();   // only a fresh press: the A that confirmed the ULT doesn't count
    padPrev = a; requestAnimationFrame(padLoop);
  }

  // --- video ---
  async function playVideo(url, skipP) {
    videoSound(vid); vid.src = url;
    let started = false;
    try { await vid.play(); started = true; } catch (e) {
      try { vid.muted = true; await vid.play(); started = true; } catch (e2) { started = false; }   // iOS: no gesture → muted inline
    }
    if (!started) return false;
    ov.classList.add('vid'); info.phase = 'video';
    await Promise.race([skipP, new Promise((res) => {
      let last = -1, still = 0;
      const tick = setInterval(() => {
        if (vid.ended || vid.error) { clearInterval(tick); res(); return; }
        if (vid.currentTime === last) { if ((still += 250) > 3000) { clearInterval(tick); res(); } } else { still = 0; last = vid.currentTime; }
      }, 250);
      const cap = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration * 1000 + 1500 : 20000;
      setTimeout(() => { clearInterval(tick); res(); }, Math.min(cap, 30000));
    })]);
    return true;
  }
  function stopVideo() { try { vid.pause(); } catch (e) { /* ok */ } vid.removeAttribute('src'); try { vid.load(); } catch (e) { /* ok */ } ov.classList.remove('vid'); }

  // --- splash card ---
  function paintCard({ art, portrait, pixel, quote, name, kind, id }) {
    const lettered = art && ART_HAS_CAPTION.has(id);   // the art carries the line; portrait crops it, so print it there
    const pic = art || portrait;
    const whole = art && TALL_ART.has(id) ? ' whole' : '';
    const img = pic ? '<img class="' + (art ? '' : 'fit') + (pixel && !art ? ' px' : '') + '" alt="" src="' + esc(pic) + '">' : '';
    const half = (k) => '<div class="half ' + k + '">' + (pic ? '<img class="blur" alt="" src="' + esc(pic) + '">' : '') + '<div class="frame' + (art ? ' art' + whole : ' sq') + '">' + img + '</div>' +
      '<div class="ban' + (art ? ' hi' + whole : '') + '"><div class="stripe"></div><b>ULTIMATE FINISH</b>' + (quote ? '<q' + (lettered ? ' class="noq"' : '') + '>' + esc(quote) + '</q>' : '') + '<small>' + esc(name.toUpperCase()) + (kind ? ' · ' + esc(kind) : '') + '</small></div></div>';
    card.innerHTML = half('a') + half('b') + '<div class="edge"></div>';
    ov.classList.toggle('wholeArt', !!whole);   // the skip pill moves up, so it never sits on the lettering
  }

  // opts: { id, name, color, quote, portrait: {src, pixel}, kind, cinematic: async () => {}, stopCinematic: () => {} }
  async function play(opts) {
    if (info.active) return;
    info.active = true; info.phase = 'start'; info.played++;
    const rec = { id: opts.id, mode: null, art: false, skipped: false }; info.last = rec;
    const skipP = new Promise((res) => { skipNow = () => { if (!rec.skipped) { rec.skipped = true; if (onSkip) onSkip(); res('skip'); } }; });
    const skipped = () => rec.skipped;
    ov.style.setProperty('--uc', opts.color || '#ffb020');
    ov.className = 'show'; document.body.classList.add('ufOn');
    padPrev = null; requestAnimationFrame(padLoop);
    const vidUrl = base + 'cutscenes/' + opts.id + '_ult_ko.mp4', artUrl = artFile(opts.id);
    const artP = opts.tier === 'light' ? Promise.resolve(null) : loadImg(artUrl);
    const stopVoice = opts.tier === 'light' ? () => {} : playClip(base + 'audio/' + opts.id + '_ult_ko.mp3');
    let stopCine = null;
    onSkip = () => { if (stopCine) stopCine(); };
    try {
      // 1 + 2: video, else the 3D cinematic
      const full = opts.tier !== 'light'; rec.tier = full ? 'full' : 'light';
      const hasVid = full && await Promise.race([exists(vidUrl), skipP.then(() => false)]);
      let played = false;
      if (hasVid && !skipped()) { rec.mode = 'video'; played = await playVideo(vidUrl, skipP); stopVideo(); }
      if (!played && !skipped()) {
        rec.mode = '3d'; info.phase = 'cine'; ov.classList.add('cine');
        stopCine = opts.stopCinematic || null;
        try { await Promise.race([Promise.resolve().then(() => opts.cinematic && opts.cinematic()), skipP]); } catch (e) { /* never block the battle */ }
        if (stopCine) stopCine(); stopCine = null;
        ov.classList.remove('cine');
      }
      // 3: splash card
      if (!skipped()) {
        const art = full ? await Promise.race([artP, wait(400).then(() => null)]) : null;
        if (!full) ov.classList.add('lite');
        rec.art = !!art;
        paintCard({ art, portrait: opts.portrait && opts.portrait.src, pixel: opts.portrait && opts.portrait.pixel, quote: opts.quote || DEFAULT_QUOTE, name: opts.name || '', kind: opts.kind || '', id: opts.id });
        info.phase = 'splash'; ov.classList.add('splash', 'boom'); if (full) cineSfx.stinger(); else cineSfx.impact();
        // full: slam, a short freeze, then the art keeps slowly pushing in while it holds; it leaves drifting left
        await Promise.race([wait(full ? 2600 : 1100), skipP]);
        if (!skipped()) { info.phase = 'out'; if (full) cineSfx.whoosh(0, 0.7); else cineSfx.glass(); ov.classList.add('out'); await Promise.race([wait(full ? 680 : 420), skipP]); }
      }
    } catch (e) { /* fall through to cleanup: the battle must go on */ }
    stopVoice(); stopVideo(); if (stopCine) stopCine();
    skipNow = null; onSkip = null;
    ov.className = ''; card.innerHTML = ''; document.body.classList.remove('ufOn');
    info.active = false; info.phase = null;
  }

  return { play, prefetch, info, skip: () => { if (skipNow) skipNow(); } };
}
