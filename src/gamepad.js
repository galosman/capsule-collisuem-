// Gamepad / Xbox controller support (v2.35, Justin: "fully playable on Xbox via Microsoft Edge, as well as Bluetooth
// controllers on PC and iPhone"). HTML5 Gamepad API, Standard mapping (Xbox layout).
//
// Cost when no pad is connected: two event listeners. poll() returns null at once until a `gamepadconnected` event
// arrives (browsers only fire it after the first button press on a pad), so iPhone Safari does no extra work.
//
// This module is input plumbing only: it reads the pad, applies the deadzone + direction repeat, switches the
// page into "pad mode" (body.gp: Xbox glyph badges on buttons, virtual stick hidden) and drives focus around DOM
// menus. What each button does in a fight or in the hub lives in main.js (gpBattle) and explore.js (pad()).

export const BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const NAMES = Object.keys(BTN);
export const DEADZONE = 0.22;
export const REPEAT = { first: 230, every: 160 };   // ms: first repeat, then steady repeat while a direction is held

// Radial deadzone with rescale: inside the deadzone = 0, the edge of the deadzone maps to 0, full tilt stays 1.
export function deadzone(x, y, dz = DEADZONE) {
  const m = Math.hypot(x, y);
  if (m < dz) return { x: 0, y: 0 };
  const k = Math.min(1, (m - dz) / (1 - dz)) / m;
  return { x: x * k, y: y * k };
}
// Dominant direction of a stick (already deadzoned) or null. Screen convention: y down = 'down'.
export function dirOf(x, y, min = 0.45) {
  if (Math.hypot(x, y) < min) return null;
  return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
}
export const DIRV = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
// Repeat throttle: fires on the first frame a direction is held, then after `first` ms, then every `every` ms.
export function makeRepeater(rp = REPEAT) {
  let cur = null, next = 0;
  return (dir, now) => {
    if (!dir) { cur = null; return null; }
    if (dir !== cur) { cur = dir; next = now + rp.first; return dir; }
    if (now >= next) { next = now + rp.every; return dir; }
    return null;
  };
}
// Spatial navigation: from point `from` {x,y}, pick the candidate {x,y} best in direction `dir` (screen space).
// Candidates behind or level with the start are skipped; sideways distance costs more than forward distance.
export function pickDir(from, cands, dir) {
  const v = DIRV[dir]; if (!v) return null;
  let best = null, bs = Infinity;
  for (const c of cands) {
    const dx = c.x - from.x, dy = c.y - from.y, fwd = dx * v.x + dy * v.y;
    if (fwd <= 4) continue;
    const side = Math.abs(dx * v.y - dy * v.x), s = fwd + side * 2.2;
    if (s < bs) { bs = s; best = c; }
  }
  return best;
}

/* ------------------------------ DOM side ------------------------------ */
const CSS = `
body.gp [data-gp]::before{content:attr(data-gp);position:absolute;top:-7px;right:-6px;z-index:3;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:#0b0f16;color:#fff;border:1.5px solid #9fb4cc;font:900 9.5px/14px system-ui,-apple-system,sans-serif;letter-spacing:0;text-align:center;pointer-events:none;box-shadow:0 2px 6px #000a;white-space:nowrap}
body.gp [data-gp="A"]::before{background:#1f8a3a;border-color:#6ff08f}
body.gp [data-gp="B"]::before{background:#9a1f2a;border-color:#ff7b86}
body.gp [data-gp="X"]::before{background:#1d4fa8;border-color:#7fb2ff}
body.gp [data-gp="Y"]::before{background:#9a7a10;border-color:#ffe066;color:#1b1400}
body.gp .gpRel{position:relative}
body.gp #xStick{display:none}
.gpF{outline:3px solid #7fe3ff !important;outline-offset:2px !important;box-shadow:0 0 0 5px #7fe3ff33,0 0 18px #7fe3ffaa !important;border-radius:10px}
#gpToast{position:fixed;left:50%;top:calc(64px + var(--sat,0px));transform:translate(-50%,-8px);z-index:60;padding:8px 14px;border-radius:12px;background:#0b1424ee;border:1px solid #7fe3ff66;color:#dff6ff;font:800 12px system-ui,-apple-system,sans-serif;letter-spacing:.05em;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;white-space:nowrap}
#xbHint{margin:8px auto 12px;padding:10px 14px;max-width:560px;border-radius:12px;background:#0b1424;border:1.5px solid #7fe3ff;color:#dff6ff;font:600 15px/1.4 system-ui,-apple-system,sans-serif;text-align:center;letter-spacing:0;text-transform:none}
#gpToast.on{opacity:1;transform:translate(-50%,0)}
#gpCross{position:fixed;left:0;top:0;z-index:41;width:44px;height:44px;margin:-22px 0 0 -22px;pointer-events:none;display:none}
#gpCross::before,#gpCross::after{content:'';position:absolute;background:#fff;box-shadow:0 0 6px #000}
#gpCross::before{left:21px;top:0;width:2px;height:44px}#gpCross::after{top:21px;left:0;height:2px;width:44px}
#gpCross i{position:absolute;inset:8px;border:2.5px solid #ffd75a;border-radius:50%;box-shadow:0 0 10px #ffd75a88}
`;
// What can take focus in a menu. Disabled / hidden ones are filtered out at run time.
const FOCUSABLE = 'button, input, select, .ctile:not(.empty), .cmCard, .node';

export const onXbox = (ua = navigator.userAgent) => /xbox/i.test(ua);

export function createGamepad(opts = {}) {
  let connected = false, on = false, styled = false;
  const prev = new Array(17).fill(false);
  const rep = makeRepeater();
  let focusEl = null, toastT = null, lastPoll = 0;

  function style() {
    if (styled) return; styled = true;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  }
  function toast(text) {
    style();
    let t = document.getElementById('gpToast');
    if (!t) { t = document.createElement('div'); t.id = 'gpToast'; document.body.appendChild(t); }
    t.textContent = text; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200);
  }
  const anyPad = () => { const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of l) if (p && p.connected !== false) return p; return null; };
  // Edge on an Xbox moves a mouse pointer with the controller until "Use game controls" is picked, and until then a
  // page can't see the controller at all. So the menu says how, and the line goes away as soon as it works.
  const xbHint = () => {
    const tag = document.querySelector('#menu .tag'); let e = document.getElementById('xbHint');
    if (!onXbox() || connected || !tag) { if (e) e.remove(); return; }
    if (e) return;
    style(); e = document.createElement('p'); e.id = 'xbHint'; tag.after(e);
    e.innerHTML = '🎮 <b>Play with the controller:</b> hold ☰, pick <b>Use game controls</b>, then press A.';
  };
  xbHint();
  addEventListener('gamepadconnected', (e) => { connected = true; xbHint(); style(); toast('🎮 Controller connected'); if (opts.onConnect) opts.onConnect(e.gamepad); });
  addEventListener('gamepaddisconnected', () => { connected = !!anyPad(); xbHint(); if (!connected) { setMode(false); toast('Controller disconnected'); } });

  function setMode(v) {
    if (v === on) return; on = v;
    document.body.classList.toggle('gp', on);
    if (!on) setFocus(null);
    if (opts.onMode) opts.onMode(on);
  }
  // Any tap or click hands the page back to touch / mouse at once.
  document.addEventListener('pointerdown', (e) => { if (on && e.isTrusted && e.pointerType !== '') setMode(false); }, true);

  /* ---- polling (once per animation frame) ---- */
  function poll(now = performance.now()) {
    if (!connected) return null;
    const p = anyPad(); if (!p) return null;
    const b = p.buttons, held = new Set(), pressed = new Set(), released = new Set();
    for (let i = 0; i < 17 && i < b.length; i++) {
      const v = b[i], down = typeof v === 'object' ? v.pressed || v.value > 0.5 : v > 0.5;
      const n = NAMES[i] || 'HOME';
      if (down) held.add(n);
      if (down && !prev[i]) pressed.add(n);
      if (!down && prev[i]) released.add(n);
      prev[i] = down;
    }
    const ax = p.axes || [];
    const ls = deadzone(ax[0] || 0, ax[1] || 0), rs = deadzone(ax[2] || 0, ax[3] || 0);
    let d = held.has('UP') ? 'up' : held.has('DOWN') ? 'down' : held.has('LEFT') ? 'left' : held.has('RIGHT') ? 'right' : dirOf(ls.x, ls.y);
    const dir = rep(d, now);
    const any = pressed.size > 0 || !!d || Math.hypot(rs.x, rs.y) > 0;
    if (any) { style(); setMode(true); }
    const dt = lastPoll ? Math.min(0.1, (now - lastPoll) / 1000) : 0.016; lastPoll = now;
    return { pressed, released, held, ls, rs, dir, any, on, id: p.id, dt };
  }

  /* ---- DOM focus navigation ---- */
  const visible = (el) => {
    if (!el || el.disabled) return false;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0;
  };
  const centre = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, el }; };
  function setFocus(el) {
    if (focusEl === el) return;
    if (focusEl) focusEl.classList.remove('gpF');
    focusEl = el;
    if (el) { el.classList.add('gpF'); try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch { /* old Safari */ } }
  }
  // The box that scrolls for this menu: the focused button's scrolling parent, else the first one in the menu.
  const scrolls = (el) => { if (!el || el.scrollHeight <= el.clientHeight + 4) return false; const o = getComputedStyle(el).overflowY; return o === 'auto' || o === 'scroll'; };
  function scroller(root) {
    for (let e = focusEl; e && e !== document.body; e = e.parentElement) { if (scrolls(e)) return e; if (e === root) break; }
    if (scrolls(root)) return root;
    for (const e of root.querySelectorAll('*')) if (scrolls(e) && e.getClientRects().length) return e;
    return null;
  }
  function list(root) { return [...root.querySelectorAll(FOCUSABLE)].filter((el) => visible(el) && !el.closest('.hidden')); }
  // Drive one menu/modal: d-pad/stick move the highlight ring, A presses, B runs `back`.
  function nav(root, f, back) {
    const els = list(root);
    if (!els.length) { setFocus(null); if (f.pressed.has('B') && back) back(); return; }
    let fresh = false;
    if (!focusEl || !els.includes(focusEl)) { fresh = true; setFocus(els.find((e) => e.id === 'btnResume') || els.find((e) => e.id === 'btnStart') || els.find((e) => e.classList.contains('ultRow')) || els.find((e) => e.classList.contains('primary')) || els[0]); }
    const el = focusEl;
    if (f.dir && !fresh) {   // the first press only shows where the ring is
      if (el.type === 'range' && (f.dir === 'left' || f.dir === 'right')) {
        el.value = String(+el.value + (f.dir === 'right' ? 1 : -1) * (+el.step || 1) * (+el.dataset.pad || 5)); for (const k of ['input', 'change']) el.dispatchEvent(new Event(k, { bubbles: true }));
      } else {
        const c = pickDir(centre(el), els.filter((e) => e !== el).map(centre), f.dir);
        if (c) { setFocus(c.el); if (opts.onMove) opts.onMove(); }
        else if (f.dir === 'up' || f.dir === 'down') { const sc = scroller(root); if (sc) sc.scrollBy({ top: (f.dir === 'down' ? 1 : -1) * sc.clientHeight * 0.4, behavior: 'smooth' }); }   // nothing further that way: scroll the text
      }
    }
    // right stick scrolls long descriptions (monster cards, rival pages, team lists)
    if (f.rs.y) { const sc = scroller(root); if (sc) sc.scrollTop += f.rs.y * (f.dt || 0.016) * 1100; }
    if (f.pressed.has('A')) {
      if (el.tagName === 'INPUT' && el.type !== 'range' && el.type !== 'button') el.focus();
      else if (el.type !== 'range') el.click();
    }
    if (f.pressed.has('B') && back) back();
  }
  function clearFocus() { setFocus(null); }

  /* ---- timing prompts (aim bar, parry ring, Duck Shoot, standby styles) ---- */
  // Bar / ring / weak spot / parry: A = the tap. Draw & Release: hold A, let go in the green.
  // Duck Shoot: the left stick moves a crosshair, A fires where it points (a little aim assist).
  let cross = null, cx = innerWidth / 2, cy = innerHeight / 2;
  const fire = (target, type, x, y) => target.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 77, pointerType: 'mouse', isPrimary: true }));
  function timing(ov, f, dt) {
    const duck = !!ov.dataset.duck, hold = !!ov.dataset.hold;
    if (duck) {
      if (!cross) { cross = document.createElement('div'); cross.id = 'gpCross'; cross.innerHTML = '<i></i>'; document.body.appendChild(cross); cx = innerWidth / 2; cy = innerHeight / 2; }
      const sp = Math.min(innerWidth, innerHeight) * 1.9;
      const lx = f.ls.x + (f.held.has('LEFT') ? -1 : f.held.has('RIGHT') ? 1 : 0), ly = f.ls.y + (f.held.has('UP') ? -1 : f.held.has('DOWN') ? 1 : 0);
      cx = Math.max(0, Math.min(innerWidth, cx + lx * sp * dt)); cy = Math.max(0, Math.min(innerHeight, cy + ly * sp * dt));
      // Aim assist (v2.37.1, Justin went 0 for 5 with a pad): the crosshair is pulled onto the oldest live target,
      // fully when the stick is idle, a little while you steer.
      let mag = null;
      for (const t of ov.querySelectorAll('.tg:not(.hit):not(.gone)')) { if (!mag || +t.dataset.i < +mag.dataset.i) mag = t; }
      if (mag) { const r = mag.getBoundingClientRect(), k = 1 - Math.exp(-dt * (Math.hypot(lx, ly) > 0.2 ? 4 : 16)); cx += (r.left + r.width / 2 - cx) * k; cy += (r.top + r.height / 2 - cy) * k; }
      cross.style.display = 'block'; cross.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
      if (f.pressed.has('A')) {
        let tgt = null, bd = Infinity;
        for (const t of ov.querySelectorAll('.tg:not(.hit):not(.gone)')) { const r = t.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy); if (d < bd && d < r.width * 1.1 + 18) { bd = d; tgt = t; } }
        fire(tgt || ov, 'pointerdown', cx, cy);
      }
      return;
    }
    if (cross) cross.style.display = 'none';
    if (f.pressed.has('A')) fire(ov, 'pointerdown', innerWidth / 2, innerHeight / 2);
    if (hold && f.released.has('A')) fire(window, 'pointerup', innerWidth / 2, innerHeight / 2);
  }
  function timingOff() { if (cross) cross.style.display = 'none'; }

  return { poll, nav, clearFocus, timing, timingOff, toast, get on() { return on; }, get connected() { return connected; }, get focus() { return focusEl; }, setMode };
}
