// Story mode travel map (v2.83): Justin's clean atlas picture with our own pins on it. Tap a place, then EXPLORE.
// The painted world map (worldMap.js) stays the "YOU ARE HERE" picture after a prologue.
//
// Names live in placeNames.js. x / y = where on the picture, 0-1 from its top left; `side` = where the name goes (t b l r).
// SPOTS are places you can walk (ids = hub zones, hubZones.js); LANDMARKS are only written on the map.
// NEVER label the storm city in the northeast: it is a story secret. The walled factory city in the southeast and the far
// north (Azurea?) are undecided, so they have no names either.
import { PLACE_NAMES } from './placeNames.js';
import { MAP_RATIO, lerpView, toScreen } from './worldMap.js';
import { pickDir } from './gamepad.js';

export const ATLAS_IMG = 'assets/map/atlas.webp', ATLAS_SMALL = 'assets/map/atlas-small.webp', ATLAS_TITLE = 'World Atlas';
export const SPOTS = {
  square: { x: 0.585, y: 0.745, side: 'r' },   // v2.136 Ashford's old art quarter, up the hill
  ashford: { x: 0.47, y: 0.82, side: 'b' },
  khemet: { x: 0.243, y: 0.395, side: 't' },
  market: { x: 0.422, y: 0.505, side: 'l' },
  therma: { x: 0.586, y: 0.43, side: 't' },
  south: { x: 0.385, y: 0.715, side: 'l' },
  tollbridge: { x: 0.645, y: 0.655, side: 'r' },   // v2.177 the road out of Ashford to the northeast
  outskirts: { x: 0.595, y: 0.56, side: 'l' },   // v2.179 outside Therma City's south gate
  // dev only: the prologues (`origin` = campaign.js id). Everybody else reads these two as plain landmarks.
  aethel: { x: 0.724, y: 0.575, side: 'b', origin: 'kael' },
  docks: { x: 0.536, y: 0.64, side: 'b', origin: 'orphan' },
  aethelRuins: { x: 0.785, y: 0.5, side: 'l', origin: 'aethelReturn' },   // v2.85 a later chapter, same harbor
  tramyard: { x: 0.665, y: 0.45, side: 't', origin: 'level5' }
};
export const LANDMARKS = {
  mainCity: { x: 0.505, y: 0.555 }, docks: { x: 0.56, y: 0.665 }, slums: { x: 0.285, y: 0.6 }, aethel: { x: 0.735, y: 0.56 }
};

// Pure camera maths (tested). A view = { w: drawn width of the map in px, x, y: map point (0-1) at the window's centre }.
export const fitW = (vw, vh) => Math.min(vw, vh * MAP_RATIO);                 // the whole picture
export const maxW = (vw, vh) => Math.max(1500, vh * MAP_RATIO * 2.2);
export function clampView(v, vw, vh) {   // never past the picture's edge; centred when the picture is smaller than the window
  const w = Math.max(fitW(vw, vh), Math.min(maxW(vw, vh), v.w)), h = w / MAP_RATIO;
  const keep = (c, half) => half >= 0.5 ? 0.5 : Math.max(half, Math.min(1 - half, c));
  return { w, x: keep(v.x, vw / 2 / w), y: keep(v.y, vh / 2 / h) };
}
// Opens with every place in sight: the whole picture on a big screen, closer around the pins on a phone.
export function startView(vw, vh, ids) {
  const f = fitW(vw, vh); if (f >= 1000) return clampView({ w: f, x: 0.5, y: 0.5 }, vw, vh);
  const X = ids.map((id) => SPOTS[id].x), Y = ids.map((id) => SPOTS[id].y), x0 = Math.min(...X), x1 = Math.max(...X);
  return clampView({ w: Math.max(f, Math.min(640, (vw - 16) / (x1 - x0)), Math.min(vh * MAP_RATIO, (vw - 110) / (x1 - x0))), x: (x0 + x1) / 2, y: (Math.min(...Y) + Math.max(...Y)) / 2 }, vw, vh);
}
export function zoomAt(v, k, px, py, vw, vh) {   // the map point under (px, py) stays under the finger
  const w = Math.max(fitW(vw, vh), Math.min(maxW(vw, vh), v.w * k)), dx = px - vw / 2, dy = py - vh / 2;
  return clampView({ w, x: v.x + dx / v.w - dx / w, y: v.y + (dy / v.w - dy / w) * MAP_RATIO }, vw, vh);
}
// The pin a tap means: the nearest one within reach (pins are drawn with their tip on the place, so aim at their head).
export function spotAt(v, vw, vh, px, py, ids, reach = 46) {
  let best = null, bd = reach;
  for (const id of ids) { const q = toScreen(v, vw, vh, SPOTS[id]), d = Math.hypot(q.x - px, q.y - 20 - py); if (d < bd) { bd = d; best = id; } }
  return best;
}

const CSS = `#storyBar{display:block;position:relative;width:100%;min-height:0;margin:4px 0 0;padding:0;aspect-ratio:16/9;border-radius:12px;border:2px solid #b98a3e;background:#ecdcb4 url(${ATLAS_SMALL}) center/100% 100%;overflow:hidden;cursor:pointer;text-align:left}
#storyBar .dotp{position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:#1d6fb5;border:2px solid #fff;box-shadow:0 1px 4px #000a;font:900 9px/12px system-ui,sans-serif;color:#fff;text-align:center}
#storyBar .dotp.cleared{background:#b98217}#storyBar .dotp.locked{background:#6d655a;opacity:.85}
#storyBar .dotp.sel{width:22px;height:22px;margin:-11px 0 0 -11px;line-height:18px;font-size:12px;background:#c2371c;box-shadow:0 0 0 4px #c2371c55,0 1px 5px #000a}
#storyBar .open{position:absolute;right:8px;bottom:8px;padding:6px 11px;border-radius:14px;background:#17130ee8;color:#ffe7a6;border:1px solid #d8a94a;font:900 11px/1 system-ui,-apple-system,sans-serif;letter-spacing:.08em}
#atOv{position:fixed;inset:0;z-index:45;display:flex;flex-direction:column;background:#17130e;color:#fff;user-select:none;-webkit-user-select:none;font-family:system-ui,-apple-system,sans-serif}
#atOv.hidden{display:none}
#atStage{position:relative;flex:1;min-width:0;min-height:0;overflow:hidden;background:#ecdcb4;touch-action:none;cursor:grab}
#atMap{position:absolute;left:0;top:0;width:2400px;height:1350px;transform-origin:0 0;will-change:transform;pointer-events:none}
#atMap img{position:absolute;inset:0;width:100%;height:100%}#atBig{opacity:0;transition:opacity .3s}#atBig.on{opacity:1}
#atMap b{position:absolute;left:25%;width:50%;top:2.7%;text-align:center;font:700 44px/1 Georgia,"Times New Roman",serif;letter-spacing:.14em;text-transform:uppercase;color:#4a3420}
.atP{position:absolute;left:0;top:0;width:0;height:0;min-height:0;padding:0;margin:0;border:0;background:none;box-shadow:none;pointer-events:none}
.atP i{position:absolute;left:-15px;top:-37px;width:30px;height:30px;box-sizing:border-box;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#1d6fb5;border:2.5px solid #fff;box-shadow:-2px 2px 5px #0007}
.atP i>em{display:block;transform:rotate(45deg);font:900 14px/25px system-ui,sans-serif;color:#fff;text-align:center}
.atP.cleared i{background:#b98217}.atP.locked i{background:#6d655a}
.atP s{position:absolute;white-space:nowrap;text-decoration:none;padding:5px 9px;border-radius:7px;background:#1c1914ee;border:1px solid #d8a94a;color:#ffe9b8;font-weight:900;font-size:12.5px;line-height:1;letter-spacing:.06em;text-transform:uppercase}
.atP.locked s{color:#cfc6b6;border-color:#8b8374}
.atP.b s{left:0;top:7px;transform:translateX(-50%)}.atP.t s{left:0;top:-64px;transform:translateX(-50%)}.atP.sel.t s{top:-70px}.atP.l s{right:21px;top:-34px}.atP.r s{left:21px;top:-34px}
.atP.sel{z-index:2}.atP.sel i{background:#c2371c;scale:1.22;transform-origin:50% 50%;translate:0 -4px}.atP.sel s{background:#c2371c;color:#fff;border-color:#fff}
.atP u{display:none;position:absolute;left:-22px;top:-11px;width:44px;height:22px;border-radius:50%;border:3px solid #c2371c}.atP.sel u{display:block;animation:atPulse 1.7s ease-out infinite}
@keyframes atPulse{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.5);opacity:0}}
.atL{position:absolute;left:0;top:0;white-space:nowrap;pointer-events:none;font:italic 700 13px/1 Georgia,"Times New Roman",serif;letter-spacing:.05em;color:#33230f;text-shadow:0 0 3px #f6ead0,0 0 3px #f6ead0,0 0 5px #f6ead0,0 0 7px #f6ead0}
#atStage.mid .atL,#atStage.far .atP:not(.sel) s{display:none}
#atOv button.rb{position:absolute;width:46px;height:46px;min-height:0;padding:0;border-radius:50%;background:#1c1914ee;border:1.5px solid #d8a94a;color:#ffe9b8;font:900 22px/1 system-ui,sans-serif;display:grid;place-items:center}
#atX{left:calc(12px + env(safe-area-inset-left));top:calc(12px + env(safe-area-inset-top))}
#atIn{right:12px;top:calc(12px + env(safe-area-inset-top))}#atOut{right:12px;top:calc(66px + env(safe-area-inset-top))}
#atCard{box-sizing:border-box;padding:14px 16px calc(14px + env(safe-area-inset-bottom));border-top:2px solid #d8a94a;background:#1c1914;max-height:46%;overflow-y:auto}
#atCard h3{margin:0;font-size:19px}#atCard p{margin:5px 0 0;font-size:13.5px;line-height:1.4;color:#e4dccb}#atCard .meta{margin-top:7px;font-size:12px;line-height:1.5;color:#b7ab95}
#atGo{display:block;width:100%;margin-top:12px}#atGo:disabled{opacity:.55}
#atRooms{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}#atRooms:empty{display:none}#atRooms:before{content:"ROOMS";grid-column:1/-1;font:900 11px/1 system-ui,sans-serif;letter-spacing:.14em;color:#d8a94a}#atRooms button{min-height:44px;padding:6px 8px;font-size:13px}
@media (orientation:landscape){#atOv{flex-direction:row}#atCard{width:clamp(250px,30%,420px);max-height:none;border-top:0;border-left:2px solid #d8a94a;padding:18px calc(16px + env(safe-area-inset-right)) 16px 16px}}
@media (min-width:900px) and (min-height:600px){.atP s{font-size:15px}.atL{font-size:17px}#atCard h3{font-size:26px}#atCard p{font-size:17px}#atCard .meta{font-size:15px}}
@media (prefers-reduced-motion:reduce){.atP.sel u{animation:none}}`;

const MARK = { cleared: '✓', open: '★', locked: '🔒' };
/* deps: ids           the places this player may see
         look(id)      'cleared' | 'open' | 'locked'
         current()     the place EXPLORE goes to
         card(id)      { html, go: button text, off: true when it can't be pressed }
         pick(id)      an unlocked place was tapped
         go(id)        the button was pressed
         rooms         [{ id, name }] small places inside the cities (storyRooms.js): a row of buttons, one tap goes there
         instant       dev: a tap on a place goes there at once */
export function createTravelMap(deps) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const { ids, sfx } = deps, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ov = null, stage, map, card, go, pins = {}, marks = [], view = null, sel = null, raf = 0;
  const size = () => [stage.clientWidth, stage.clientHeight];
  const isOpen = () => !!ov && !ov.classList.contains('hidden');

  function build() {
    ov = document.createElement('div'); ov.id = 'atOv'; ov.className = 'hidden';
    ov.innerHTML = `<div id="atStage"><div id="atMap"><img src="${ATLAS_SMALL}" alt="" draggable="false"><img id="atBig" alt="" draggable="false"><b></b></div>
      <button id="atX" class="rb" aria-label="Close the map">✕</button><button id="atIn" class="rb" aria-label="Zoom in">+</button><button id="atOut" class="rb" aria-label="Zoom out">−</button></div>
      <div id="atCard"><div></div><button id="atGo" class="primary"></button><div id="atRooms"></div></div>`;
    const q = (s) => ov.querySelector(s); stage = q('#atStage'); map = q('#atMap'); card = q('#atCard').firstChild; go = q('#atGo'); q('#atMap b').textContent = ATLAS_TITLE;
    const big = q('#atBig'); big.onload = () => big.classList.add('on'); big.src = ATLAS_IMG;
    for (const [id, p] of Object.entries(LANDMARKS)) { if (ids.includes(id)) continue; const e = document.createElement('div'); e.className = 'atL'; e.textContent = PLACE_NAMES[id]; stage.insertBefore(e, q('#atX')); marks.push({ e, p }); }
    for (const id of ids) {
      const b = document.createElement('button'); b.dataset.z = id; b.innerHTML = '<u></u><i><em></em></i><s></s>'; b.lastChild.textContent = PLACE_NAMES[id];
      b.addEventListener('click', () => tap(id)); stage.insertBefore(b, q('#atX')); pins[id] = b;   // fingers go through the stage (nearest pin wins); this is for keyboards and screen readers
    }
    q('#atX').addEventListener('click', close); go.addEventListener('click', press);
    q('#atIn').addEventListener('click', () => zoom(1.5)); q('#atOut').addEventListener('click', () => zoom(1 / 1.5));
    for (const r of deps.rooms || []) { const b = document.createElement('button'); b.dataset.room = r.id; b.textContent = r.name; b.addEventListener('click', () => { close(true); sfx.select(); deps.go(r.id); }); q('#atRooms').appendChild(b); }
    gestures(); document.body.appendChild(ov);
    addEventListener('resize', () => { if (isOpen()) { stop(); view = clampView(view, ...size()); paint(); } });
    addEventListener('keydown', key, true);
  }
  function paint() {
    const [vw, vh] = size(), o = toScreen(view, vw, vh, { x: 0, y: 0 });
    map.style.transform = `translate(${o.x}px,${o.y}px) scale(${view.w / 2400})`;
    stage.classList.toggle('far', view.w < 600); stage.classList.toggle('mid', view.w < 780);   // small: less writing
    for (const id of ids) { const s = toScreen(view, vw, vh, SPOTS[id]); pins[id].style.transform = `translate(${s.x}px,${s.y}px)`; }
    for (const { e, p } of marks) { const s = toScreen(view, vw, vh, p); e.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%)`; }
  }
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  function glide(to, ms = 420) {
    stop(); const [vw, vh] = size(), a = view, b = clampView(to, vw, vh), t0 = performance.now();
    if (still) { view = b; paint(); return; }
    const tick = (now) => { const t = Math.max(0, Math.min(1, (now - t0) / ms)); view = clampView(lerpView(a, b, 1 - Math.pow(1 - t, 3)), vw, vh); paint(); raf = t < 1 ? requestAnimationFrame(tick) : 0; };
    raf = requestAnimationFrame(tick);
  }
  const zoom = (k) => { const [vw, vh] = size(); glide(zoomAt(view, k, vw / 2, vh / 2, vw, vh), 260); };

  function refresh() {
    for (const id of ids) { const l = deps.look(id), b = pins[id]; b.className = 'atP ' + SPOTS[id].side + ' ' + l + (id === sel ? ' sel' : ''); b.querySelector('em').textContent = MARK[l]; b.setAttribute('aria-label', PLACE_NAMES[id] + ' ' + l); }
    const c = deps.card(sel); card.innerHTML = c.html; go.textContent = c.go; go.disabled = !!c.off; card.parentElement.scrollTop = 0;
  }
  function choose(id) {
    sel = id; const locked = deps.look(id) === 'locked';
    if (locked) sfx.error(); else { sfx.select(); deps.pick(id); }
    refresh(); const [vw, vh] = size(), q = toScreen(view, vw, vh, SPOTS[id]);
    if (view.w < 600 || q.x < 50 || q.x > vw - 50 || q.y < 60 || q.y > vh - 40) glide({ w: Math.max(view.w, 640), x: SPOTS[id].x, y: SPOTS[id].y });   // only when it is near the edge or out of sight
  }
  function tap(id) { if (deps.instant && deps.look(id) !== 'locked') { close(true); sfx.select(); deps.go(id); } else choose(id); }
  function press() { if (go.disabled) { sfx.error(); return; } const id = sel; close(true); deps.go(id); }
  function open() {
    if (!ov) build();
    ov.classList.remove('hidden'); sel = deps.current(); refresh();
    const [vw, vh] = size(); view = startView(vw, vh, ids); paint(); sfx.select();
  }
  function close(quiet) { if (!isOpen()) return; stop(); ov.classList.add('hidden'); if (quiet !== true) sfx.deselect(); }

  function gestures() {   // one finger slides, two pinch, a short tap picks the nearest pin, the wheel zooms
    const pts = new Map(); let moved = 0, pinched = false;
    const at = (e) => { const r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    stage.addEventListener('pointerdown', (e) => { if (e.target.closest('.rb') || (e.pointerType === 'mouse' && e.button)) return; stop(); if (!pts.size) { moved = 0; pinched = false; } pts.set(e.pointerId, at(e)); if (pts.size > 1) pinched = true; try { stage.setPointerCapture(e.pointerId); } catch { /* synthetic pointer */ } });
    stage.addEventListener('pointermove', (e) => {
      const a = pts.get(e.pointerId); if (!a) return; const b = at(e), [vw, vh] = size(), other = [...pts].find(([id]) => id !== e.pointerId);
      pts.set(e.pointerId, b); moved += Math.hypot(b.x - a.x, b.y - a.y); if (moved < 7 && !pinched) return;
      if (other) {
        const o = other[1], d0 = Math.hypot(a.x - o.x, a.y - o.y), d1 = Math.hypot(b.x - o.x, b.y - o.y);
        view = zoomAt(view, d1 / Math.max(20, d0), (b.x + o.x) / 2, (b.y + o.y) / 2, vw, vh);
        view = clampView({ ...view, x: view.x - (b.x - a.x) / 2 / view.w, y: view.y - (b.y - a.y) / 2 / view.w * MAP_RATIO }, vw, vh);
      } else view = clampView({ ...view, x: view.x - (b.x - a.x) / view.w, y: view.y - (b.y - a.y) / view.w * MAP_RATIO }, vw, vh);
      paint();
    });
    const up = (e, lifted) => {
      const p = pts.get(e.pointerId); if (!p) return; pts.delete(e.pointerId);
      if (lifted && !pts.size && !pinched && moved < 10) { const id = spotAt(view, ...size(), p.x, p.y, ids); if (id) tap(id); }
    };
    stage.addEventListener('pointerup', (e) => up(e, true)); stage.addEventListener('pointercancel', (e) => up(e, false));
    stage.addEventListener('wheel', (e) => { e.preventDefault(); stop(); const p = at(e); view = zoomAt(view, Math.exp(-e.deltaY * 0.0015), p.x, p.y, ...size()); paint(); }, { passive: false });
  }
  function step(dir) {
    const c = ids.map((id) => ({ id, x: SPOTS[id].x * 1600, y: SPOTS[id].y * 900 })), n = pickDir(c.find((p) => p.id === sel), c.filter((p) => p.id !== sel), dir);
    if (n) choose(n.id);
  }
  function key(e) {
    if (!isOpen()) return; e.stopImmediatePropagation();
    const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key], b = document.activeElement;
    if (dir) { e.preventDefault(); step(dir); }
    else if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === '+' || e.key === '=') zoom(1.5); else if (e.key === '-') zoom(1 / 1.5);
    else if ((e.key === 'Enter' || e.key === ' ') && !(b && ov.contains(b))) { e.preventDefault(); if (!e.repeat) press(); }
  }
  // Controller: stick / d-pad jumps between places, A explores, B closes, right stick slides, triggers or bumpers zoom.
  function pad(f, dt) {
    go.dataset.gp = 'A'; go.classList.add('gpRel');
    if (f.dir) step(f.dir);
    const k = (f.held.has('RT') || f.held.has('RB') ? 1 : 0) - (f.held.has('LT') || f.held.has('LB') ? 1 : 0), [vw, vh] = size();
    if (k || f.rs.x || f.rs.y) { stop(); view = zoomAt(view, Math.exp(k * dt * 1.6), vw / 2, vh / 2, vw, vh); view = clampView({ ...view, x: view.x + f.rs.x * dt * 700 / view.w, y: view.y + f.rs.y * dt * 700 / view.w * MAP_RATIO }, vw, vh); paint(); }
    if (f.pressed.has('B') || f.pressed.has('VIEW')) close(); else if (f.pressed.has('A')) press();
  }
  function preview(bar) {   // the small map in the Story menu; tapping it anywhere opens the big one
    bar.innerHTML = ids.map((id) => { const l = deps.look(id); return `<span class="dotp ${l}${id === deps.current() ? ' sel' : ''}" data-z="${id}" style="left:${SPOTS[id].x * 100}%;top:${SPOTS[id].y * 100}%">${l === 'cleared' ? '✓' : ''}</span>`; }).join('') + '<span class="open">OPEN MAP</span>';
    bar.setAttribute('aria-label', 'Open the travel map. Now at ' + PLACE_NAMES[deps.current()]); bar.onclick = open;
  }
  return { open, close, isOpen, preview, pad, look: (id) => deps.look(id), get sel() { return sel; }, at: (id) => { const r = stage.getBoundingClientRect(), s = toScreen(view, r.width, r.height, SPOTS[id]); return { x: r.left + s.x, y: r.top + s.y - 20 }; }, get view() { return view; }, get gliding() { return !!raf; } };
}
