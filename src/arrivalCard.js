// The painted card when you arrive in a city (v2.94, Justin's Gemini panels): the picture fills the screen, the name is
// brushed over it, about 2.6 seconds, any tap or button skips it. Shown when you travel there or come in from the menu,
// not when you come back from a fight. A new card = a picture + a line in CARDS (keys = zone ids).
export const CARDS = {
  therma: 'assets/ink/card-therma.webp',
  south: 'assets/ink/card-south.webp',
  aethelRuins: 'assets/ink/card-aethel.webp'
};
const HOLD = 2600, OUT = 420, LOAD = 2500;   // ms; a picture that is not here in time is skipped
const CSS = `
#xArrive{position:fixed;inset:0;z-index:45;background:#0b0a0c;overflow:hidden;opacity:0;transition:opacity .28s;touch-action:none;cursor:pointer}
#xArrive.on{opacity:1}#xArrive.out{opacity:0;transition:opacity .42s}
#xArrive i{position:absolute;inset:-4%;background-size:cover;background-position:50% 40%;filter:blur(22px) brightness(.5)}
#xArrive img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 45%;animation:xaPush 3.4s ease-out both}
#xArrive:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#0000 52%,#0a090bd9 88%);pointer-events:none}
#xArrive div{position:absolute;z-index:1;left:0;right:0;bottom:calc(9% + env(safe-area-inset-bottom));text-align:center;color:#f4ead6;font:700 clamp(30px,9.5vw,54px)/1.05 Georgia,'Times New Roman',serif;letter-spacing:.06em;text-shadow:0 2px 14px #000,0 0 3px #000;animation:xaName .8s .15s ease-out both}
#xArrive div:before{content:"";position:absolute;left:50%;top:50%;width:min(86%,460px);height:2.1em;transform:translate(-50%,-50%) rotate(-2deg);z-index:-1;background:radial-gradient(60% 50% at 50% 50%,#0b090ae6 0%,#0b090ab0 55%,#0000 100%)}
@keyframes xaPush{from{transform:scale(1.02)}to{transform:scale(1.09)}}
@keyframes xaName{from{opacity:0;letter-spacing:.2em}to{opacity:1;letter-spacing:.06em}}
@media (orientation:landscape){#xArrive img{left:auto;right:7%;width:auto;aspect-ratio:3/5;object-fit:cover}#xArrive div{right:auto;left:6%;width:46%;bottom:auto;top:50%;transform:translateY(-50%);font-size:clamp(28px,5vw,72px)}}
/* a wide story picture: an upright phone glides across it, a wide screen shows all of it */
#xArrive.wide img{left:0;right:0;width:100%;aspect-ratio:auto;object-fit:cover;animation:xaPan 5.2s ease-in-out both}
#xArrive.wide:after{background:linear-gradient(180deg,#0000 62%,#0a090ba6 100%)}
#xArrive.wide div{left:0;right:0;width:auto;top:auto;bottom:calc(9% + env(safe-area-inset-bottom));transform:none;font-size:clamp(24px,5.4vw,54px)}
@keyframes xaPan{from{object-position:3% 50%}to{object-position:70% 50%}}`;

export function createArrival() {
  let last = null, el = null, done = null;
  const finish = () => { if (done) { const f = done; done = null; f(); } };
  addEventListener('keydown', (e) => { if (el && !el.classList.contains('out')) { e.stopImmediatePropagation(); e.preventDefault(); api.skip(); } }, true);
  const api = {
    get on() { return !!el; },
    reset() { last = null; },
    // null = no card here; otherwise a promise that ends when the card is gone. again = coming in, not travelling: only if you were elsewhere before.
    show(zone, again = false) {
      const src = CARDS[zone.id], same = again && last === zone.id; last = zone.id;
      if (!src || same || window.__e2eNoCards) return null;
      return run(src, zone.name.split(' – ')[0].split(',')[0]);
    },
    // One wide picture in the story, a little longer. Same skipping, same rule: no picture = it is left out.
    picture(src, text, hold = 4400, cls = 'wide') { return window.__e2eNoCards ? null : run(src, text, hold, cls); },   // cls '' = an upright picture
    skip(now = false) { if (!el) return; const e = el; el = null; e.classList.add('out'); setTimeout(() => e.remove(), OUT); if (now) finish(); else setTimeout(finish, 120); }
  };
  function run(src, text, hold = HOLD, cls = '') {
    if (!document.getElementById('xArriveCss')) { const st = document.createElement('style'); st.id = 'xArriveCss'; st.textContent = CSS; document.head.appendChild(st); }
    const e = el = document.createElement('div'), im = new Image(); e.id = 'xArrive'; e.className = 'on ' + cls;
    e.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); api.skip(); }); document.body.appendChild(e);
    const end = new Promise((r) => { done = r; }), late = setTimeout(() => el === e && !im.naturalWidth && api.skip(), LOAD);
    im.onerror = () => el === e && api.skip();
    im.onload = () => {
      clearTimeout(late); if (el !== e) return;
      const bg = document.createElement('i'), name = document.createElement('div'); bg.style.backgroundImage = `url(${src})`; name.textContent = text;
      im.alt = ''; e.append(bg, im, name); setTimeout(() => el === e && api.skip(), hold);
    };
    im.src = src; return end;
  }
  return api;
}
