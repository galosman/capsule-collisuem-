// A phone call on its own screen (v2.91, the opening of "Level 5"). The words are data (levelFive.js CALL), this only plays
// them: the Vice President stays a black shape in front of his window, because he has no face or name yet. Once there is
// art for him, draw it in `office` instead of `shape`. Kael is his portrait. Tap = finish the line / next, SKIP = leave.
const CSS = `#pcOv{position:fixed;inset:0;z-index:70;background:#000;color:#fff;overflow:hidden;cursor:pointer;touch-action:manipulation;transition:opacity .6s}
#pcOv.out{opacity:0}#pcOv .pcView{position:absolute;inset:0;opacity:0;transition:opacity .3s}#pcOv .pcView.on{opacity:1}
#pcOv canvas{position:absolute;inset:0;width:100%;height:100%}
#pcKael{background:radial-gradient(circle at 50% 38%,#12222c,#04070a 70%)}
#pcKael div{position:absolute;left:50%;top:38%;width:min(94vw,64vh);aspect-ratio:1;transform:translate(-50%,-50%);background-size:cover;filter:brightness(.72) contrast(1.12) saturate(.8);-webkit-mask-image:radial-gradient(circle at 50% 46%,#000 42%,transparent 70%);mask-image:radial-gradient(circle at 50% 46%,#000 42%,transparent 70%)}
#pcKael.on div{animation:pcPush 9s ease-out both}@keyframes pcPush{from{transform:translate(-50%,-50%) scale(1)}to{transform:translate(-50%,-50%) scale(1.09)}}
#pcKael::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(#0000 0 3px,#0004 3px 4px)}
#pcPhoto{background:radial-gradient(circle at 50% 38%,#1a1512,#050403 75%)}
#pcPhoto div{position:absolute;left:50%;top:calc(50% - 74px);height:min(68vh,112vw);aspect-ratio:1150/1450;transform:translate(-50%,-50%) rotate(-2deg);background-size:cover;border:8px solid #d9cbaa;box-shadow:0 18px 60px #000;filter:brightness(.86) sepia(.18)}
#pcOv.calm .pcView,#pcOv.calm #pcKael.on div{animation:none;transition:none}
#pcBox{position:absolute;left:50%;bottom:calc(26px + env(safe-area-inset-bottom));width:min(700px,calc(100vw - 32px));transform:translateX(-50%);padding:14px 18px 18px;box-sizing:border-box;border-radius:14px;background:#06080ed9;border:1px solid #ffffff24;min-height:132px}
#pcWho{display:flex;align-items:center;gap:10px;font-weight:900;font-size:13px;letter-spacing:.08em}#pcWho span,#pcWho small{white-space:nowrap}#pcWho small{opacity:.6;font-size:9px;font-weight:700;letter-spacing:.04em}#pcWave{position:static!important;width:60px!important;height:20px!important;margin-left:auto;flex:none}
#pcText{margin:9px 0 0;font-size:18px;line-height:1.42;font-weight:600}#pcText.think{font-style:italic;color:#b9cbd6}
#pcBox.dead{text-align:center;color:#ff5a50;border-color:#ff5a5066}#pcBox.dead #pcWho{display:none}#pcBox.dead #pcText{margin:28px 0;letter-spacing:.16em;font-weight:900;font-size:17px}
#pcSkip{position:absolute;right:calc(14px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));padding:10px 16px;border-radius:12px;border:1px solid #ffffff66;background:#000a;color:#fff;font-weight:800;font-size:13px}
#pcBlack{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity 3.4s ease-in}#pcBlack.on{opacity:1}
@media (max-height:540px){#pcPhoto div{height:58vh;top:33%;border-width:5px}#pcBox{bottom:10px;min-height:0;padding:9px 14px 11px}#pcText{font-size:15px;margin-top:4px}#pcBox.dead #pcText{margin:12px 0}#pcKael div{width:min(60vw,92vh)}}
@media (min-width:1600px) and (min-height:900px){#pcBox{width:960px;bottom:44px}#pcText{font-size:27px}#pcWho{font-size:18px}#pcWho small{font-size:13px}}`;
const SPEED = 38;   // letters per second
let cur = null;
export const callOpen = () => !!cur;
export const callNext = () => { if (cur) cur.next(); };
export const skipCall = () => { if (cur) cur.end(); };
export const callState = () => (cur ? cur.state() : null);

const rnd = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const ease = (x) => x * x * (3 - 2 * x);

// The parts that never move: the city behind the glass, painted once per screen size.
function paintCity(w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), u = Math.min(w, h);
  let q = c.createLinearGradient(0, 0, 0, h * 0.7); q.addColorStop(0, '#0b1020'); q.addColorStop(0.6, '#3a1c2c'); q.addColorStop(1, '#8a3830'); c.fillStyle = q; c.fillRect(0, 0, w, h);
  for (let row = 0; row < 3; row++) {
    c.fillStyle = ['#2c1a28', '#1a1420', '#0e0d15'][row]; const bw = u * (0.09 + row * 0.03);
    for (let i = 0; i * bw < w + bw; i++) {
      const top = h * (0.2 + row * 0.1 + rnd(i, row + 1) * 0.2), x = i * bw - bw * 0.3; c.fillStyle = ['#2c1a28', '#1a1420', '#0e0d15'][row]; c.fillRect(x, top, bw * 0.94, h);
      for (let k = 0; k < 26; k++) { if (rnd(i * 31 + k, row) < 0.55) continue; c.fillStyle = rnd(k, i) > 0.8 ? '#ff7a5acc' : '#ffcf8a77'; c.fillRect(x + bw * (0.12 + (k % 4) * 0.2), top + u * 0.02 + Math.floor(k / 4) * u * 0.032, bw * 0.08, u * 0.012); }
    }
  }
  c.fillStyle = '#05060a'; const n = w > h ? 5 : 3; for (let i = 0; i <= n; i++) c.fillRect((w * i) / n - u * 0.012, 0, u * 0.024, h);   // window frame
  c.fillRect(0, h * 0.11, w, u * 0.018);
  return cv;
}

// `lean` 0..1 = he drops back in the chair and puts his feet on the desk.
function office(g, w, h, city, t, lean, live) {
  const u = Math.min(w, h * 0.8), cx = w / 2, desk = h * (h > w ? 0.63 : 0.66), black = '#040509';
  g.drawImage(city, 0, 0);
  g.strokeStyle = 'rgba(200,190,220,.2)'; g.lineWidth = Math.max(1, u * 0.002); g.beginPath();
  for (let i = 0; i < 60; i++) { const x = rnd(i, 5) * w, y = ((rnd(i, 7) + t * (0.8 + rnd(i, 9) * 0.5)) % 1) * desk; g.moveTo(x, y); g.lineTo(x - u * 0.004, y + u * 0.04); } g.stroke();
  const shape = () => {
    g.save(); g.translate(cx, desk); g.rotate(lean * 0.07); g.translate(0, lean * u * 0.05 + Math.sin(t * 1.3) * u * 0.002);
    g.fillStyle = black; g.beginPath(); g.roundRect(-u * 0.21, -u * 0.6, u * 0.42, u * 0.75, u * 0.09); g.fill();   // chair
    const rim = g.createLinearGradient(0, -u * 0.6, 0, u * 0.02); rim.addColorStop(0, 'rgba(255,140,110,.75)'); rim.addColorStop(0.5, 'rgba(255,120,95,.4)'); rim.addColorStop(1, 'rgba(255,100,80,0)'); g.strokeStyle = rim; g.lineWidth = u * 0.004; g.stroke();   // the city lights him from behind
    g.fillStyle = '#0a0a11'; g.beginPath(); g.moveTo(-u * 0.32, u * 0.1); g.quadraticCurveTo(-u * 0.31, -u * 0.21, -u * 0.1, -u * 0.25); g.lineTo(-u * 0.055, -u * 0.3); g.lineTo(u * 0.055, -u * 0.3); g.lineTo(u * 0.1, -u * 0.25); g.quadraticCurveTo(u * 0.31, -u * 0.21, u * 0.32, u * 0.1); g.fill(); g.stroke();   // shoulders
    for (const e of [-1, 1]) { g.beginPath(); g.ellipse(e * u * 0.079, -u * 0.375, u * 0.013, u * 0.026, e * 0.12, 0, 7); g.fill(); g.stroke(); }   // ears
    g.beginPath(); g.moveTo(-u * 0.078, -u * 0.4); g.bezierCurveTo(-u * 0.088, -u * 0.51, u * 0.088, -u * 0.51, u * 0.078, -u * 0.4); g.quadraticCurveTo(u * 0.079, -u * 0.33, u * 0.056, -u * 0.298); g.quadraticCurveTo(u * 0.03, -u * 0.262, 0, -u * 0.262); g.quadraticCurveTo(-u * 0.03, -u * 0.262, -u * 0.056, -u * 0.298); g.quadraticCurveTo(-u * 0.079, -u * 0.33, -u * 0.078, -u * 0.4); g.fill(); g.stroke();   // head
    g.fillStyle = '#23242e'; g.beginPath(); g.moveTo(-u * 0.05, -u * 0.255); g.lineTo(0, -u * 0.13); g.lineTo(u * 0.05, -u * 0.255); g.fill(); g.fillStyle = '#7a1f22'; g.beginPath(); g.moveTo(-u * 0.013, -u * 0.235); g.lineTo(u * 0.013, -u * 0.235); g.lineTo(u * 0.02, -u * 0.04); g.lineTo(0, 0); g.lineTo(-u * 0.02, -u * 0.04); g.fill();   // collar, tie
    g.restore();
  };
  shape();
  g.fillStyle = '#07080d'; g.fillRect(0, desk, w, h - desk); g.fillStyle = 'rgba(255,110,90,.35)'; g.fillRect(0, desk, w, Math.max(1, u * 0.004));
  if (lean > 0.01) for (const s of [-1, 1]) {   // the soles of two very good shoes
    const y = desk - u * 0.075 * lean + (1 - lean) * u * 0.1; g.save(); g.beginPath(); g.rect(0, 0, w, desk + 1); g.clip(); g.translate(cx + u * 0.3 + s * u * 0.05, y); g.rotate(s * 0.16 + Math.sin(t * 2.1) * 0.05);
    g.fillStyle = '#15151d'; g.strokeStyle = 'rgba(255,140,110,.6)'; g.lineWidth = u * 0.004; g.beginPath(); g.moveTo(0, -u * 0.1); g.bezierCurveTo(u * 0.05, -u * 0.1, u * 0.046, -u * 0.02, u * 0.026, u * 0.02); g.bezierCurveTo(u * 0.022, u * 0.04, u * 0.036, u * 0.08, 0, u * 0.082); g.bezierCurveTo(-u * 0.036, u * 0.08, -u * 0.022, u * 0.04, -u * 0.026, u * 0.02); g.bezierCurveTo(-u * 0.046, -u * 0.02, -u * 0.05, -u * 0.1, 0, -u * 0.1); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-u * 0.026, u * 0.03); g.lineTo(u * 0.026, u * 0.03); g.stroke(); g.restore();
  }
  // the transmitter: a red light while the line is open
  const px = cx - u * 0.27, py = desk - u * 0.012, a = live ? 0.55 + Math.sin(t * 5) * 0.2 : 0;
  g.fillStyle = '#12131b'; g.beginPath(); g.roundRect(px - u * 0.05, py - u * 0.02, u * 0.1, u * 0.036, u * 0.01); g.fill();
  if (a) { const k = g.createRadialGradient(px, py - u * 0.02, 0, px, py - u * 0.02, u * 0.24); k.addColorStop(0, 'rgba(255,70,60,' + a + ')'); k.addColorStop(1, 'rgba(255,40,40,0)'); g.fillStyle = k; g.fillRect(px - u * 0.24, py - u * 0.26, u * 0.48, u * 0.48); }
  const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,.65)'); v.addColorStop(0.25, 'rgba(0,0,0,0)'); v.addColorStop(0.75, 'rgba(0,0,0,.15)'); v.addColorStop(1, 'rgba(0,0,0,.8)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}

// Resolves when the call is over or skipped. onCut runs once when the line goes dead (or at the end, if skipped before).
export function playPhoneCall({ lines, callers, sfx = null, calm = false, onCut = () => {} }) {
  if (cur) return Promise.resolve();
  if (!document.getElementById('pcCss')) { const s = document.createElement('style'); s.id = 'pcCss'; s.textContent = CSS; document.head.appendChild(s); }
  return new Promise((done) => {
    const ov = document.createElement('div'); ov.id = 'pcOv'; if (calm) ov.className = 'calm';
    ov.innerHTML = '<div class="pcView" id="pcVp"><canvas></canvas></div><div class="pcView" id="pcKael"><div></div></div><div class="pcView" id="pcPhoto"><div></div></div><div id="pcBlack"></div><div id="pcBox"><div id="pcWho"><span></span><small></small><canvas id="pcWave" width="148" height="40"></canvas></div><p id="pcText"></p></div><button id="pcSkip" class="primary">SKIP</button>';
    document.body.appendChild(ov);
    const q = (s) => ov.querySelector(s), cv = q('#pcVp canvas'), g = cv.getContext('2d'), wv = q('#pcWave').getContext('2d'), text = q('#pcText'), box = q('#pcBox');
    q('#pcKael div').style.backgroundImage = 'url(' + callers.kael.img + ')';
    const pic = lines.find((l) => l.photo); if (pic) q('#pcPhoto div').style.backgroundImage = 'url(' + pic.photo + ')';   // one picture per call, loaded while it rings
    let i = -1, at = 0, over = false, raf = 0, dead = false, lean = 0, zoom = 1.12, last = performance.now(), city = null, w = 0, h = 0, shown = -1, full = 0;
    const cutNow = () => { if (!dead) { dead = true; onCut(); } };
    const size = () => { const d = Math.min(1.5, window.devicePixelRatio || 1); w = cv.width = Math.round(innerWidth * d); h = cv.height = Math.round(innerHeight * d); city = paintCity(w, h); };
    const show = () => {
      const l = lines[i], who = callers[l.who]; at = performance.now(); shown = -1; full = 0;
      q('#pcVp').classList.toggle('on', l.view === 'vp'); q('#pcKael').classList.toggle('on', l.view === 'kael'); q('#pcPhoto').classList.toggle('on', l.view === 'photo'); box.classList.toggle('dead', !!l.cut); text.classList.toggle('think', !!l.mute);
      if (who) { q('#pcWho span').textContent = who.name; q('#pcWho small').textContent = l.mute ? '' : who.sub; q('#pcWho').style.color = who.color; }
      if (l.cut) { if (sfx) sfx.hangup(); cutNow(); }
      if (l.fade) q('#pcBlack').classList.add('on');
    };
    const end = () => {
      if (over) return; over = true; cur = null; cancelAnimationFrame(raf); cutNow(); removeEventListener('resize', size); removeEventListener('keydown', key, true);
      ov.classList.add('out'); setTimeout(() => ov.remove(), 600); done();   // the next scene starts under the fade
    };
    const step = () => { if (++i >= lines.length) end(); else show(); };
    const next = () => { const l = lines[i]; if (over) return; if (l.cut) return; if (!full) { at = -1e9; return; } step(); };
    const key = (e) => { if (e.key === 'Escape') end(); else if (e.key === 'Enter' || e.key === ' ' || e.key === 'e') next(); else return; e.preventDefault(); e.stopPropagation(); };
    const frame = (now) => {
      if (over) return; raf = requestAnimationFrame(frame); const l = lines[i], dt = Math.min(0.1, (now - last) / 1000), t = now / 1000; last = now;
      const n = l.cut ? l.text.length : Math.min(l.text.length, Math.floor(((now - at) / 1000) * SPEED));
      if (n !== shown) { shown = n; text.textContent = l.text.slice(0, n); }
      if (n >= l.text.length && !full) full = now;
      if (full && l.auto && now - full > l.auto) { step(); return; }
      lean += ((l.alone ? 1 : 0) - lean) * Math.min(1, dt * 2.2); zoom += ((l.alone ? 1 : 1.12) - zoom) * Math.min(1, dt * 0.5);
      if (l.view === 'vp') { g.setTransform(zoom, 0, 0, zoom, (w / 2) * (1 - zoom), h * 0.4 * (1 - zoom)); office(g, w, h, city, calm ? 0 : t, ease(lean), !dead); }
      wv.clearRect(0, 0, 148, 40); if (!dead) { const talk = l.who === 'vp' && n < l.text.length; wv.fillStyle = callers.vp.color; for (let k = 0; k < 18; k++) { const a = talk ? 4 + rnd(k, Math.floor(t * 14)) * 32 : 3; wv.fillRect(k * 8 + 2, 20 - a / 2, 4, a); } }
    };
    cur = { next, end, state: () => ({ i, text: lines[i].text, dead, lean }) };
    ov.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.id === 'pcSkip') end(); else next(); });
    addEventListener('resize', size); addEventListener('keydown', key, true);
    size(); if (sfx) sfx.ring(); step(); raf = requestAnimationFrame(frame);
  });
}
