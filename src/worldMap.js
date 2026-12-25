// Justin's world map (v2.79): when a prologue ends, the camera drops from the whole world onto the place it happened,
// "YOU ARE HERE". Data first, so spots are one-line edits; names live in placeNames.js. The Story travel map is travelMap.js.
//
// x / y = where on the picture, 0-1 from its top left. `wide: true` = also named on the whole-world view.
// NEVER name the storm city in the northeast corner here: what it is, is a story secret.
import { PLACE_NAMES as N } from './placeNames.js';
export const MAP_IMG = 'assets/map/world.webp', MAP_RATIO = 16 / 9;
export const PLACES = {
  aethel: { name: N.aethel, x: 0.796, y: 0.382 },
  docks: { name: N.docks, x: 0.5435, y: 0.601 },
  khemet: { name: N.khemet, x: 0.167, y: 0.228, wide: true },
  market: { name: N.market, x: 0.45, y: 0.52 },   // the main city's southwest, near its western entrance
  slums: { name: N.slums, x: 0.101, y: 0.449 },
  mainCity: { name: N.mainCity, x: 0.5435, y: 0.332, wide: true },
  therma: { name: N.therma, x: 0.656, y: 0.345, wide: true },
  ashford: { name: N.ashford, x: 0.4775, y: 0.808, wide: true }
};
// Which place each prologue ends on, and the line under its name. Phattra's place is Claude's guess.
export const ORIGIN_PLACE = {
  kael: { at: 'aethel', line: 'Kael\'s home. Nobody ever rebuilt it.' },
  orphan: { at: 'docks', line: 'The Cellar, under the south edge of the city.' },
  cleo: { at: 'market', line: 'Under the Middle City. The carpet never came back up.' },
  therma: { at: 'therma', line: 'The northeast side of the city.' },
  seraphina: { at: 'ashford', line: 'Seraphina\'s hometown.' },
  phattra: { at: 'slums', line: 'Outside the walls of Khemet.' }
};

// Pure camera maths (tested). A view = { w: drawn width of the map in px, x, y: map point (0-1) at the screen's centre }.
export const wideView = (vw, vh) => ({ w: Math.min(vw, vh * MAP_RATIO), x: 0.5, y: 0.5 });
// Close: about a quarter of the world on an upright phone, half on a wide screen, never past the picture's edge.
export function closeView(vw, vh, place) {
  const w = Math.max(vh * 1.3 * MAP_RATIO, vw * 1.9), h = w / MAP_RATIO, keep = (c, half) => Math.max(half, Math.min(1 - half, c));
  return { w, x: keep(place.x, vw / 2 / w), y: keep(place.y, vh / 2 / h) };
}
export function lerpView(a, b, k) {
  const w = a.w * Math.pow(b.w / a.w, k), t = a.w === b.w ? k : (1 / a.w - 1 / w) / (1 / a.w - 1 / b.w);   // zooms at an even pace, heading straight for the place
  return { w, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
export const toScreen = (v, vw, vh, p) => ({ x: vw / 2 + (p.x - v.x) * v.w, y: vh / 2 + (p.y - v.y) * v.w / MAP_RATIO });

const CSS = `#wmOv{position:fixed;inset:0;z-index:69;background:radial-gradient(#1d2430,#07090d);overflow:hidden;color:#fff;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
#wmOv>*{transition:opacity .35s}#wmOv.load>*,#wmOv.out>*{opacity:0!important}
#wmImg{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform;pointer-events:none}
.wmL{position:absolute;left:0;top:0;white-space:nowrap;pointer-events:none;font-weight:900;font-size:clamp(10px,1.25vw,20px);letter-spacing:.1em;text-transform:uppercase;color:#ffeecb;text-shadow:0 0 4px #000,0 0 4px #000,0 1px 8px #000}
.wmL.hid{opacity:0}
#wmPin{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;opacity:0}#wmOv.there #wmPin{opacity:1}
#wmPin i{position:absolute;left:-9px;top:-9px;width:18px;height:18px;border-radius:50%;background:#ffc23a;border:3px solid #120c04;box-shadow:0 0 0 2px #ffc23a,0 0 18px #ffc23a}
#wmPin u{position:absolute;left:-26px;top:-26px;width:52px;height:52px;border-radius:50%;border:3px solid #ffc23a;opacity:0}#wmOv.there #wmPin u{animation:wmPulse 1.7s ease-out infinite}
@keyframes wmPulse{0%{transform:scale(.35);opacity:1}100%{transform:scale(1.7);opacity:0}}
#wmTag{position:absolute;bottom:26px;left:0;width:max-content;max-width:min(300px,calc(100vw - 28px));padding:9px 16px 11px;border-radius:12px;background:#0d1119f0;border:2px solid #ffc23a;text-align:center;box-shadow:0 8px 30px #000a}
#wmOv.there #wmTag{animation:wmDrop .42s cubic-bezier(.3,1.5,.5,1)}@keyframes wmDrop{0%{translate:0 -46px;opacity:0}}
#wmTag small{display:block;font-size:12px;font-weight:900;letter-spacing:.2em;color:#ffc23a}#wmTag b{display:block;font-size:27px;line-height:1.15;letter-spacing:.04em;text-transform:uppercase}#wmTag span{display:block;font-size:13px;line-height:1.3;color:#d5deec;margin-top:2px}
#wmGo{position:absolute;border:1px solid #ffffff55;color:#fff;left:50%;transform:translateX(-50%);bottom:calc(22px + env(safe-area-inset-bottom));padding:10px 18px;border-radius:20px;background:#000a;font-weight:800;font-size:13px;letter-spacing:.12em;white-space:nowrap}
@media (min-width:900px) and (min-height:600px){#wmTag b{font-size:38px}#wmTag small{font-size:15px}#wmTag span{font-size:17px}#wmTag{max-width:440px;padding:14px 24px 16px}#wmGo{font-size:16px}}`;

let step = null, pre = null;
export const mapOpen = () => !!step;
export const mapTap = () => { if (step) step(); };
export const preloadMap = () => { if (!pre) { pre = new Image(); pre.src = MAP_IMG; } };

// Resolves once the player taps on. First tap = go straight to the place, second = continue. No picture = no map, no wait.
export function showYouAreHere(origin, { sfx } = {}) {
  const o = ORIGIN_PLACE[origin], here = o && PLACES[o.at]; if (!here || step) return Promise.resolve();
  if (!document.getElementById('wmCss')) { const s = document.createElement('style'); s.id = 'wmCss'; s.textContent = CSS; document.head.appendChild(s); }
  return new Promise((done) => {
    const ov = document.createElement('div'); ov.id = 'wmOv'; ov.className = 'load';
    const img = new Image(); img.id = 'wmImg'; img.alt = ''; ov.append(img);
    const labels = Object.entries(PLACES).filter(([id, p]) => p.wide && id !== o.at).map(([, p]) => { const e = document.createElement('div'); e.className = 'wmL'; e.textContent = p.name; ov.append(e); return { e, p }; });
    const pin = document.createElement('div'); pin.id = 'wmPin'; pin.innerHTML = '<u></u><i></i><div id="wmTag"><small>YOU ARE HERE</small><b></b><span></span></div>';
    const tag = pin.lastChild; tag.children[1].textContent = here.name; tag.children[2].textContent = o.line;
    const go = document.createElement('button'); go.id = 'wmGo'; go.textContent = 'TAP TO SKIP'; ov.append(pin, go); document.body.appendChild(ov);
    const HOLD = 1300, ZOOM = 2700, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let t0 = 0, there = false, raf = 0, k = 0;
    const paint = () => {
      const vw = ov.clientWidth, vh = ov.clientHeight, v = lerpView(wideView(vw, vh), closeView(vw, vh, here), k), base = img.naturalWidth || 2560;
      const a = toScreen(v, vw, vh, { x: 0, y: 0 }); img.style.transform = `translate(${a.x}px,${a.y}px) scale(${v.w / base})`;
      const h = toScreen(v, vw, vh, here); pin.style.transform = `translate(${h.x}px,${h.y}px)`;
      const tw = tag.offsetWidth, th = tag.offsetHeight, tx = Math.max(14, Math.min(vw - tw - 14, h.x - tw / 2)), below = h.y - th - 30 < 8;   // the sign stays on screen
      tag.style.left = tx - h.x + 'px'; tag.style.bottom = below ? 'auto' : ''; tag.style.top = below ? '26px' : 'auto';
      const box = [];
      for (const { e, p } of labels) {
        const q = toScreen(v, vw, vh, p), w = e.offsetWidth, lh = e.offsetHeight, l = q.x - w / 2, t = q.y - lh / 2;
        const clash = box.some((b) => l < b[0] + b[2] + 6 && b[0] < l + w + 6 && t < b[1] + b[3] + 2 && b[1] < t + lh + 2);
        const onTag = there && l < tx + tw + 8 && tx < l + w + 8 && t < (below ? h.y + 26 + th : h.y + 30) && (below ? h.y - 30 : h.y - 26 - th) < t + lh;
        e.style.transform = `translate(${l}px,${t}px)`; const hid = clash || onTag || l < 4 || l + w > vw - 4; e.classList.toggle('hid', hid); if (!hid) box.push([l, t, w, lh]);
      }
    };
    const land = () => { there = true; k = 1; cancelAnimationFrame(raf); ov.classList.add('there'); go.textContent = 'TAP TO CONTINUE'; paint(); if (sfx && sfx.bright) sfx.bright(); };
    const tick = (now) => {
      if (there) return; const t = Math.max(0, Math.min(1, (now - t0 - HOLD) / ZOOM)); k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      if (t >= 1) land(); else { paint(); raf = requestAnimationFrame(tick); }
    };
    let over = false;
    const close = () => { if (over) return; over = true; step = null; clearTimeout(slow); cancelAnimationFrame(raf); removeEventListener('resize', paint); removeEventListener('keydown', key, true); ov.classList.add('out'); setTimeout(() => { ov.remove(); done(); }, 350); };
    const key = (e) => { if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) mapTap(); } };
    const slow = setTimeout(close, 9000);
    step = () => { if (there) close(); else if (t0) land(); };
    ov.addEventListener('click', (e) => { e.stopPropagation(); mapTap(); });
    addEventListener('resize', paint); addEventListener('keydown', key, true);
    img.onerror = close;
    img.onload = () => { if (over) return; clearTimeout(slow); ov.classList.remove('load'); t0 = performance.now(); if (still) land(); else { if (sfx && sfx.swoosh) setTimeout(() => !there && !over && sfx.swoosh(), HOLD); raf = requestAnimationFrame(tick); } };
    img.src = MAP_IMG;
  });
}
