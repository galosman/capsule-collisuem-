// The boots walking up ("Level 5"). The in-game stand-in until Justin's footsteps video is in (levelFive.js FOOTSTEPS):
// Kael's own drawn legs come down the wet lane, four slow steps, one step from the camera. Works silently; tap to skip.
// Loaded only when it plays. onFirst = the first boot lands (main.js cuts the music there).
const CSS = `#fsOv{position:fixed;inset:0;z-index:70;background:#07090f;opacity:0;transition:opacity .45s;touch-action:manipulation}#fsOv.on{opacity:1}#fsOv canvas{width:100%;height:100%;display:block}
#fsSkip{position:absolute;right:calc(14px + env(safe-area-inset-right));top:calc(14px + env(safe-area-inset-top));padding:10px 16px;border-radius:12px;border:1px solid #ffffff66;background:#000a;color:#fff;font-weight:800;font-size:13px}`;
const STEPS = [1.5, 2.9, 4.3, 5.7], END = 8.2, WALK = 1.05;   // seconds: when each boot lands, when it is over, how long a stride takes
let end = null;
export const stepsOpen = () => !!end;
export const skipSteps = () => { if (end) end(); };
const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

export async function playFootsteps({ onFirst = () => {}, thud = () => {}, calm = false } = {}) {
  if (end) return;
  if (!document.getElementById('fsCss')) { const s = document.createElement('style'); s.id = 'fsCss'; s.textContent = CSS; document.head.appendChild(s); }
  const ov = document.createElement('div'), cv = document.createElement('canvas'), b = document.createElement('button'); ov.id = 'fsOv'; b.id = 'fsSkip'; b.className = 'primary'; b.textContent = 'SKIP'; ov.append(cv, b); document.body.appendChild(ov);
  let over = false, raf = 0, resolve; const done = new Promise((r) => { resolve = r; });
  let first = false; const firstStep = () => { if (!first) { first = true; onFirst(); } };
  end = () => { if (over) return; over = true; end = null; cancelAnimationFrame(raf); firstStep(); ov.classList.remove('on'); setTimeout(() => { ov.remove(); resolve(); }, 450); };
  ov.addEventListener('click', () => end && end());
  const legs = await Promise.all(['l', 'r'].map((k) => load('assets/cutscenes/kael_boot_' + k + '.webp'))); if (over) return done;
  if (!legs[0] || !legs[1]) { end(); return done; }
  const DARK = '#090b13';   // above the knee he is only a shape
  legs.forEach((im, k) => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-atop'; const q = x.createLinearGradient(0, 0, 0, im.height * 0.34); q.addColorStop(0, DARK); q.addColorStop(0.3, DARK); q.addColorStop(1, DARK + '00'); x.fillStyle = q; x.fillRect(0, 0, im.width, im.height * 0.34); legs[k] = c; });
  requestAnimationFrame(() => ov.classList.add('on'));
  const g = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1); let w = 0, h = 0, bg = null;
  const rnd = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  // the lane never moves, so it is painted once per screen size: dark houses, blurred party lights far behind, wet stone
  const paint = () => {
    w = cv.width = Math.round(innerWidth * dpr); h = cv.height = Math.round(innerHeight * dpr); bg = document.createElement('canvas'); bg.width = w; bg.height = h; const c = bg.getContext('2d'), hz = h * 0.5;
    let q = c.createLinearGradient(0, 0, 0, hz); q.addColorStop(0, '#0a0d18'); q.addColorStop(1, '#2a2436'); c.fillStyle = q; c.fillRect(0, 0, w, hz);
    q = c.createLinearGradient(0, hz, 0, h); q.addColorStop(0, '#2c2836'); q.addColorStop(0.35, '#1a1c28'); q.addColorStop(1, '#0c0e16'); c.fillStyle = q; c.fillRect(0, hz, w, h - hz);
    for (const s of [-1, 1]) { c.fillStyle = '#0b0d15'; c.beginPath(); c.moveTo(w / 2 + s * w * 0.17, 0); c.lineTo(w / 2 + s * w * 0.13, hz * 1.02); c.lineTo(w / 2 + s * w, h * 0.86); c.lineTo(w / 2 + s * w, 0); c.fill(); }
    c.globalCompositeOperation = 'lighter';
    const dot = (x, y, r, col, a) => { const k = c.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, col + Math.round(a * 255).toString(16).padStart(2, '0')); k.addColorStop(0.72, col + Math.round(a * 150).toString(16).padStart(2, '0')); k.addColorStop(1, col + '00'); c.fillStyle = k; c.fillRect(x - r, y - r, r * 2, r * 2); };
    const cols = ['#ffb860', '#ff8a5a', '#ffe08a', '#7ad8d0'], u = Math.min(w, h);
    for (let i = 0; i < 15; i++) { const t = i / 14, x = w / 2 + (t - 0.5) * w * 0.3, y = hz * (0.7 + Math.sin(t * Math.PI) * 0.1); dot(x, y, u * 0.026, cols[i % 4], 0.75); dot(x, hz + (hz - y) * 0.7, u * 0.03, cols[i % 4], 0.22); }
    dot(w * 0.06, h * 0.3, u * 0.34, '#ff4fa8', 0.2); dot(w * 0.95, h * 0.24, u * 0.36, '#3fc8e8', 0.22); dot(w / 2, hz, u * 0.3, '#ffa050', 0.2);
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = Math.max(1, u * 0.003); for (let i = -7; i <= 7; i++) { c.beginPath(); c.moveTo(w / 2 + i * w * 0.035, hz); c.lineTo(w / 2 + i * w * 0.3, h); c.stroke(); } for (let i = 1; i < 8; i++) { const y = hz + (h - hz) * (i / 8) ** 2; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    for (let i = 0; i < 9; i++) { const y = hz + (h - hz) * (0.12 + rnd(i) * 0.85), k = (y - hz) / (h - hz), x = w * (0.1 + rnd(i, 2) * 0.8), rx = w * (0.04 + k * 0.14); c.fillStyle = 'rgba(140,165,215,.11)'; c.beginPath(); c.ellipse(x, y, rx, rx * 0.16, 0, 0, 7); c.fill(); }
  };
  paint(); const onSize = () => paint(); addEventListener('resize', onSize); done.then(() => removeEventListener('resize', onSize));
  // Boot k lands at STEPS[k]; even = his right (picture 'l'), odd = his left. depth 0 = far, 1 = right in front of the lens.
  const depthAt = (n) => Math.max(0.02, 0.16 + n * 0.21), lit = [false, false, false, false], t0 = performance.now(); let shake = 0;
  const ease = (x) => x * x * (3 - 2 * x);
  const leg = (side, t) => {
    let from = side === 0 ? -0.6 : -0.2, to = from, p = 1;
    STEPS.forEach((s, k) => { if (k % 2 === side && t > s - WALK) { from = k - 2 + (k < 2 ? 0.7 : 0); to = k; p = Math.min(1, (t - (s - WALK)) / WALK); } });
    const n = from + (to - from) * ease(p), lift = p < 1 ? Math.sin(p * Math.PI) : 0;
    return { side, d: depthAt(n), lift, tilt: p < 1 ? (p < 0.5 ? 1 : -1) * Math.sin(p * Math.PI) * 0.05 : 0 };
  };
  const frame = (now) => {
    if (over) return; const t = (now - t0) / 1000; raf = requestAnimationFrame(frame);
    STEPS.forEach((s, k) => { if (!lit[k] && t >= s) { lit[k] = true; if (k === 0) firstStep(); thud(0.45 + k * 0.18); shake = calm ? 0 : 0.4 + k * 0.2; } });
    shake *= 0.86; const hz = h * 0.5, u = Math.min(w * 1.25, h), sy = Math.sin(t * 60) * shake * u * 0.012;
    g.setTransform(1, 0, 0, 1, 0, sy); g.fillStyle = '#07090f'; g.fillRect(0, -40, w, h + 80); g.drawImage(bg, 0, 0);
    const scaleAt = (d) => (0.16 + d * d * 1.05) * u * 1.05 / 760, floorAt = (d) => hz + (h - hz) * (0.1 + Math.min(1, d) ** 1.35 * 0.86);
    STEPS.forEach((s, k) => { const a = t - s; if (a < 0 || a > 1.8) return; const d = depthAt(k), y = floorAt(d), x = w / 2 + (k % 2 ? 1 : -1) * 150 * scaleAt(d); for (let i = 0; i < 3; i++) { const q = a - i * 0.16; if (q < 0) continue; const r = (60 + q * 330) * scaleAt(d) * 1.5; g.strokeStyle = 'rgba(190,210,250,' + Math.max(0, 0.5 - q * 0.36) + ')'; g.lineWidth = Math.max(1, u * 0.0035); g.beginPath(); g.ellipse(x, y, r, r * 0.2, 0, 0, 7); g.stroke(); } });
    const tops = [];
    for (const l of [leg(0, t), leg(1, t)].sort((a, b2) => a.d - b2.d)) {
      const im = legs[l.side], s = scaleAt(l.d), iw = im.width * s, ih = im.height * s, x = w / 2 + (l.side ? 1 : -1) * 150 * s, y = floorAt(l.d) - l.lift * 95 * s, sh = g.createRadialGradient(x, floorAt(l.d), 0, x, floorAt(l.d), 170 * s);
      sh.addColorStop(0, 'rgba(0,0,0,.6)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(0, floorAt(l.d)); g.scale(1, 0.22); g.translate(0, -floorAt(l.d)); g.fillStyle = sh; g.fillRect(x - 200 * s, floorAt(l.d) - 200 * s, 400 * s, 400 * s); g.restore();
      if (l.lift < 0.05) { g.save(); g.globalAlpha = 0.16; g.translate(x, floorAt(l.d)); g.scale(1, -0.5); g.drawImage(im, -iw / 2, -ih, iw, ih); g.restore(); }   // wet ground
      g.save(); g.translate(x, y); g.rotate(l.tilt); g.drawImage(im, -iw / 2, -ih + 12 * s, iw, ih); g.restore();
      tops.push({ x, y: y - ih + 40 * s, s, side: l.side ? 1 : -1 });
    }
    const m = (tops[0].s + tops[1].s) / 2, hip = Math.min(tops[0].y, tops[1].y) - 300 * m; g.fillStyle = DARK;   // thighs up to one pair of hips, body above
    for (const p of tops) { g.beginPath(); g.moveTo(p.x - 118 * p.s, p.y); g.lineTo(p.x + 118 * p.s, p.y); g.lineTo(w / 2 + (p.side > 0 ? 270 : 40) * m, hip); g.lineTo(w / 2 + (p.side > 0 ? -40 : -270) * m, hip); g.fill(); }
    g.beginPath(); g.moveTo(w / 2 - 270 * m, hip + 2); g.lineTo(w / 2 + 270 * m, hip + 2); g.lineTo(w / 2 + 400 * m, hip - 640 * m); g.quadraticCurveTo(w / 2 + 360 * m, hip - 860 * m, w / 2 + 90 * m, hip - 900 * m); g.lineTo(w / 2 - 90 * m, hip - 900 * m); g.quadraticCurveTo(w / 2 - 360 * m, hip - 860 * m, w / 2 - 400 * m, hip - 640 * m); g.fill();
    g.beginPath(); g.ellipse(w / 2, hip - 1060 * m, 125 * m, 165 * m, 0, 0, 7); g.fill();
    const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(5,6,11,1)'); v.addColorStop(0.16, 'rgba(5,6,11,.94)'); v.addColorStop(0.42, 'rgba(5,6,11,0)'); v.addColorStop(1, 'rgba(5,6,11,.25)'); g.fillStyle = v; g.fillRect(0, -40, w, h + 80);
    g.strokeStyle = 'rgba(180,200,240,.22)'; g.lineWidth = Math.max(1, u * 0.0016); g.beginPath(); for (let i = 0; i < 46; i++) { const x = rnd(i, 5) * w, y = ((rnd(i, 7) + t * (1.4 + rnd(i, 9) * 0.6)) % 1) * h; g.moveTo(x, y); g.lineTo(x - u * 0.004, y + u * 0.035); } g.stroke();
    if (t > END) end && end();
  };
  raf = requestAnimationFrame(frame);
  return done;
}
