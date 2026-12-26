import { duckResult, zoneResult, reticleAt, reticleResult, relaxPlan, RELAX } from './shots.js';
// Capsule Coliseum v2.9 — action-timing overlays (DOM + CSS only, compositor-friendly transforms).
// aimBar():      Ranger shot. A cursor sweeps the bar once (~0.9 s); tap anywhere to lock. → 'miss' | 'green' | 'gold'
// parryPrompt(): Timed-parry defender. A ring shrinks onto the unit (~0.8 s); tap when it closes. → 'perfect' | 'miss'
// The result is decided from elapsed time at the tap, not from what was painted, so a dropped frame never costs a hit.

export const AIM = { ms: 900, green: [0.36, 0.64], gold: [0.47, 0.53] };
export const PARRY_T = { ms: 800, window: [0.5, 1.0], grace: 90 };  // perfect window = last half of the shrink (+ a little grace)

export function aimResult(f, z = AIM) {
  if (f >= z.gold[0] && f <= z.gold[1]) return 'gold';
  if (f >= z.green[0] && f <= z.green[1]) return 'green';
  return 'miss';
}
// v2.157 ⚙ Timing: 'standard' | 'relaxed' (150 ms more and a "!" when it's time) | 'auto' (main.js never opens a prompt then)
export const TIMINGS = ['standard', 'relaxed', 'auto'];
let easy = false;
export const setTiming = (v) => { easy = v === 'relaxed'; };
const parryFrom = () => PARRY_T.ms * PARRY_T.window[0] - (easy ? RELAX.green : 0), parryTo = () => PARRY_T.ms + PARRY_T.grace + (easy ? RELAX.green : 0);
export function parryResult(elapsedMs) { return elapsedMs >= parryFrom() && elapsedMs <= parryTo() ? 'perfect' : 'miss'; }

const CSS = `
#tmOv{position:fixed;inset:0;z-index:40;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
#tmOv.hidden{display:none}
body.tmOn #hint,body.tmOn #card,body.tmOn #ticker,body.tmOn #preview,body.tmOn #rivalChip{visibility:hidden}
#tmOv .track{background:#0e1828}
#tmOv .aim{position:absolute;left:50%;top:56%;transform:translate(-50%,-50%);width:min(82vw,360px);text-align:center;pointer-events:none}
#tmOv .aim .sub{text-align:center;font:700 11px system-ui,-apple-system,sans-serif;color:#c9d6ea;margin-top:8px;letter-spacing:.05em;text-shadow:0 1px 4px #000}
#tmOv .aim .lab{font:800 15px system-ui,-apple-system,sans-serif;letter-spacing:.12em;color:#fff;text-shadow:0 2px 6px #000;margin-bottom:8px}
#tmOv .track{position:relative;height:26px;border-radius:13px;background:#0e1828;border:2px solid #ffffff55;overflow:hidden;box-shadow:0 4px 18px #0009}
#tmOv .green{position:absolute;top:0;bottom:0;background:#3ddc84cc}
#tmOv .gold{position:absolute;top:0;bottom:0;background:#ffd75a;box-shadow:0 0 10px #ffd75a}
#tmOv .cur{position:absolute;top:-3px;bottom:-3px;left:0;width:5px;margin-left:-2px;border-radius:3px;background:#fff;box-shadow:0 0 8px #fff;will-change:transform}
#tmOv .cur.run{animation:tmSweep var(--ms) linear forwards}
@keyframes tmSweep{from{transform:translateX(0)}to{transform:translateX(var(--w))}}
#tmOv .cue{position:absolute;left:50%;top:34%;margin-left:-32px;width:64px;height:64px;border-radius:50%;background:#ffd75a;color:#1b1406;font:900 46px/62px system-ui,-apple-system,sans-serif;text-align:center;box-shadow:0 0 22px #ffd75a;opacity:0;pointer-events:none}
#tmOv .cue.on{animation:tmCue .16s ease-out forwards}
@keyframes tmCue{from{transform:scale(1.7);opacity:0}to{transform:scale(1);opacity:1}}
#tmOv .res{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);font:900 34px system-ui,-apple-system,sans-serif;letter-spacing:.06em;text-shadow:0 3px 10px #000;pointer-events:none}
#tmOv .pr{position:absolute;width:0;height:0;pointer-events:none}
#tmOv .pr .ring{position:absolute;left:-90px;top:-90px;width:180px;height:180px;border-radius:50%;border:5px solid #7fd4ff;box-shadow:0 0 14px #7fd4ff;will-change:transform,opacity}
#tmOv .pr .ring.run{animation:tmShrink var(--ms) linear forwards}
#tmOv .pr .core{position:absolute;left:-34px;top:-34px;width:68px;height:68px;border-radius:50%;border:3px solid #ffffffcc;background:#7fd4ff22}
#tmOv .pr .tx{position:absolute;left:-120px;width:240px;top:-128px;text-align:center;font:900 20px system-ui,-apple-system,sans-serif;color:#fff;letter-spacing:.08em;text-shadow:0 2px 8px #000}
#tmOv .dk{position:absolute;left:50%;top:15%;transform:translateX(-50%);text-align:center;pointer-events:none;width:92vw}
#tmOv .dk .lab{font:800 15px system-ui,-apple-system,sans-serif;letter-spacing:.12em;color:#fff;text-shadow:0 2px 6px #000}
#tmOv .dk .cnt{font:900 22px system-ui,-apple-system,sans-serif;color:#ffd75a;text-shadow:0 2px 8px #000;margin-top:4px}
#tmOv .dk .sub{position:static;text-align:center;width:auto;font:700 11px system-ui,-apple-system,sans-serif;color:#c9d6ea;margin-top:4px;letter-spacing:.05em;text-shadow:0 1px 4px #000}
#tmOv .tg{position:absolute;border-radius:50%;margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);width:var(--s);height:var(--s);
  background:radial-gradient(circle,#fff 0 14%,#e8433f 15% 32%,#fff 33% 50%,#e8433f 51% 68%,#fff 69%);box-shadow:0 3px 12px #000a,0 0 0 3px #fff8;
  animation:tmPop .14s ease-out both,tmDrift var(--life) linear both;will-change:transform,opacity,translate}
#tmOv .tg::after{content:'';position:absolute;inset:-7px;border-radius:50%;border:3px solid #ffd75a;animation:tmLife var(--life) linear forwards}
#tmOv .tg.hit{animation:tmHit .22s ease-out forwards;pointer-events:none}
#tmOv .tg.hit::after{display:none}
#tmOv .tg.gone{animation:tmGone .18s ease-in forwards;pointer-events:none}
@keyframes tmDrift{from{translate:0 0}to{translate:var(--dx) var(--dy)}}
#tmOv .mf{position:absolute;font:900 16px system-ui,-apple-system,sans-serif;color:#ff6b6b;text-shadow:0 2px 6px #000;pointer-events:none;transform:translate(-50%,-50%);animation:tmGone .5s ease-in forwards}
@keyframes tmPop{from{transform:scale(.2);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes tmLife{from{transform:scale(1.35);opacity:.9}to{transform:scale(1);opacity:.25}}
@keyframes tmHit{to{transform:scale(1.6);opacity:0;filter:brightness(2)}}
@keyframes tmGone{to{transform:scale(.3);opacity:0}}
#tmOv .shot{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(86vw,340px);text-align:center;pointer-events:none}
#tmOv .shot .lab{font:800 15px system-ui,-apple-system,sans-serif;letter-spacing:.12em;color:#fff;text-shadow:0 2px 6px #000;margin-bottom:10px}
#tmOv .shot .sub{position:static;text-align:center;font:700 11px system-ui,-apple-system,sans-serif;color:#c9d6ea;margin-top:10px;letter-spacing:.05em;text-shadow:0 1px 4px #000}
#tmOv .lk{position:relative;width:200px;height:200px;margin:0 auto}
#tmOv .lk .tgt{position:absolute;left:50%;top:50%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;border:4px solid #5df0a0;box-shadow:0 0 14px #5df0a0,inset 0 0 12px #5df0a066}
#tmOv .lk .dot{position:absolute;left:50%;top:50%;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;background:#ffd75a;box-shadow:0 0 10px #ffd75a}
#tmOv .lk .rg{position:absolute;left:50%;top:50%;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;border:4px solid #fff;box-shadow:0 0 10px #fff;transform:scale(var(--s0));will-change:transform}
#tmOv .lk .rg.run{animation:tmLock var(--ms) linear forwards}
@keyframes tmLock{from{transform:scale(var(--s0))}to{transform:scale(var(--s1))}}
#tmOv .hd{position:relative;width:46px;height:230px;margin:0 auto;border-radius:23px;background:#0e1828;border:2px solid #ffffff55;overflow:hidden;box-shadow:0 4px 18px #0009}
#tmOv .hd i{position:absolute;left:0;right:0}
#tmOv .hd .g{background:#3ddc84cc}
#tmOv .hd .k{background:#ffd75a;box-shadow:0 0 10px #ffd75a}
#tmOv .hd .fill{bottom:0;height:100%;background:linear-gradient(#ffffffee,#7fd4ffaa);transform-origin:bottom;transform:scaleY(0);will-change:transform}
#tmOv .hd .fill.run{animation:tmFill var(--ms) linear forwards}
#tmOv .hd.over{border-color:#ff6b6b}
@keyframes tmFill{from{transform:scaleY(0)}to{transform:scaleY(1)}}
#tmOv .ws{position:relative;width:min(70vw,240px);height:min(70vw,240px);margin:0 auto;border-radius:18px;border:2px solid #ffffff44;background:radial-gradient(circle,#2a3a55cc,#0e1828dd);box-shadow:0 4px 18px #0009}
#tmOv .ws .sp{position:absolute;border-radius:50%;background:radial-gradient(circle,#ffd75a 0 30%,#ff8a3d88 31% 70%,transparent 71%);box-shadow:0 0 16px #ff8a3d;animation:tmPulse .5s ease-in-out infinite alternate}
#tmOv .ws .ret{position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 8px #fff;will-change:transform}
#tmOv .ws .ret::before,#tmOv .ws .ret::after{content:'';position:absolute;background:#fff}
#tmOv .ws .ret::before{left:50%;top:-10px;bottom:-10px;width:2px;margin-left:-1px}
#tmOv .ws .ret::after{top:50%;left:-10px;right:-10px;height:2px;margin-top:-1px}
@keyframes tmPulse{to{transform:scale(1.15)}}
@keyframes tmShrink{from{transform:scale(1);opacity:.55}to{transform:scale(.38);opacity:1}}
`;

let ov = null;
function overlay() {
  if (ov) return ov;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  ov = document.createElement('div'); ov.id = 'tmOv'; ov.className = 'hidden'; document.body.appendChild(ov);
  return ov;
}

// Controller presses arrive one poll late and TVs add display lag: pad taps count as this much earlier (ms).
export const PAD_ID = 77, PAD_LAG = 70;
const padOn = () => document.body.classList.contains('gp');

// Test hook: force a result instead of waiting for a tap ({ aim: 'gold', parry: 'perfect' }).
export const forced = { aim: null, parry: null, delay: 0 };
export const clock = { t0: null };  // test hook: when the current prompt's clock started

// Relaxed: a "!" pops up the moment a tap would count.
const cueTop = (o, y) => { const c = document.createElement('div'); c.className = 'cue'; c.textContent = '!'; if (y) c.style.top = y; o.appendChild(c); return c; };
let onCue = null; export const setCueSound = (f) => { onCue = f; };
const cueOn = (c) => { if (c && c.isConnected && !c.classList.contains('on')) { c.classList.add('on'); if (onCue) onCue(); } };
function run(build, durMs, decide, idle, show, cueAt = null, tail = 120) {
  const o = overlay();
  return new Promise((resolve) => {
    o.innerHTML = ''; build(o); const cue = easy && cueAt !== null ? cueTop(o) : null; let ct = null; o.classList.remove('hidden'); document.body.classList.add('tmOn');
    o.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); };  // between prompts: eat stray taps
    // The clock starts on the frame the animation starts, so the math matches what the player sees.
    let t0 = null, done = false, to = null;
    const finish = (r) => {
      if (done) return; done = true;
      o.removeEventListener('pointerdown', tap); clearTimeout(to); clearTimeout(ct); if (cue) cue.remove();
      show(o, r);
      setTimeout(() => { o.innerHTML = ''; resolve(r); }, 380);
      setTimeout(() => { if (!o.firstChild) { document.body.classList.remove('tmOn'); o.classList.add('hidden'); } }, 900);
    };
    const tap = (e) => { e.preventDefault(); e.stopPropagation(); finish(decide(t0 === null ? 0 : Math.max(0, performance.now() - t0 - (e.pointerId === PAD_ID ? PAD_LAG : 0)))); };
    o.addEventListener('pointerdown', tap);
    requestAnimationFrame(() => {
      const el = o.querySelector('.anim'); if (el) el.classList.add('run');
      t0 = clock.t0 = performance.now(); if (!forced[build.kind]) to = setTimeout(() => finish(idle), durMs + tail);
      if (cue) ct = setTimeout(() => cueOn(cue), cueAt);
    });
    const f = forced[build.kind];
    if (f) setTimeout(() => finish(f), forced.delay || Math.min(450, durMs * 0.6));
  });
}

// zone = { green: [a,b], gold: [c,d] } from rules.aimZone(); sub = small line under the bar (accuracy / miss risk).
export function aimBar(zone = AIM, sub = '', label = 'TAP IN THE GREEN!') {
  const build = (o) => {
    const w = Math.min(innerWidth * 0.82, 360) - 4;
    o.innerHTML = '<div class="aim"><div class="lab">' + label + '</div><div class="track">' +
      '<i class="green" style="left:' + zone.green[0] * 100 + '%;width:' + (zone.green[1] - zone.green[0]) * 100 + '%"></i>' +
      '<i class="gold" style="left:' + zone.gold[0] * 100 + '%;width:' + (zone.gold[1] - zone.gold[0]) * 100 + '%"></i>' +
      '<i class="cur anim" style="--ms:' + AIM.ms + 'ms;--w:' + w + 'px"></i></div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>';
    o.dataset.zone = JSON.stringify(zone);
  };
  build.kind = 'aim';
  return run(build, AIM.ms, (ms) => aimResult(ms / AIM.ms, zone), 'miss', (o, r) => {
    const c = o.querySelector('.cur'); if (c) { const m = getComputedStyle(c).transform; c.classList.remove('run'); c.style.transform = m === 'none' ? '' : m; }
    const t = document.createElement('div'); t.className = 'res';
    t.textContent = r === 'gold' ? 'BULLSEYE!' : r === 'green' ? 'CRITICAL!' : 'MISS';
    t.style.color = r === 'gold' ? '#ffd75a' : r === 'green' ? '#5df0a0' : '#c9d6ea';
    o.appendChild(t);
  }, zone.green[0] * AIM.ms);
}

// Duck Shoot: plan = rules.duckPlan() {n, life, gap, size}. Targets pop up one after another at random spots
// (several can be up at once) and drift; tap each before its gold ring closes. A stray tap is a misfire (-1 hit).
// Resolves 'gold' (all hit) | 'green' (60%+) | 'miss' via rules.duckResult, passed in as `judge`.
export function duckShoot(plan, judge, sub = '') {
  const o = overlay();
  return new Promise((resolve) => {
    // Controller (v2.37.1): bigger, slower targets with less drift; the crosshair also has aim assist (gamepad.js).
    if (padOn()) plan = { ...plan, size: Math.round(plan.size * 1.4), life: Math.round(plan.life * 1.6), gap: Math.round(plan.gap * 1.35), drift: Math.round((plan.drift || 0) * 0.4) };
    const n = plan.n, s = plan.size;
    o.innerHTML = '<div class="dk"><div class="lab">TAP THE TARGETS!</div><div class="cnt">0 / ' + n + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>';
    o.dataset.duck = JSON.stringify(plan);
    o.classList.remove('hidden'); document.body.classList.add('tmOn');
    o.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); };
    const cnt = o.querySelector('.cnt');
    let hits = 0, out = 0, strays = 0, started = false, done = false; const timers = [], live = [];
    const count = () => { cnt.textContent = hits + ' / ' + n + (strays ? ' · MISFIRE ×' + strays : ''); };
    // A tap that hits no target is a misfire: it cancels one hit (no more spam-tapping the screen).
    const stray = (e) => {
      if (done || !started) return; strays++; count();
      const m = document.createElement('div'); m.className = 'mf'; m.textContent = 'MISFIRE';
      m.style.left = e.clientX + 'px'; m.style.top = e.clientY + 'px'; o.appendChild(m); setTimeout(() => m.remove(), 520);
    };
    o.addEventListener('pointerdown', stray);
    const finish = (r) => {
      if (done) return; done = true; timers.forEach(clearTimeout); o.removeEventListener('pointerdown', stray);
      o.querySelectorAll('.tg:not(.hit)').forEach((t) => { freeze(t); t.classList.add('gone'); });
      const t = document.createElement('div'); t.className = 'res';
      t.textContent = r === 'gold' ? 'BULLSEYE!' : r === 'green' ? 'CRITICAL!' : 'MISS';
      t.style.color = r === 'gold' ? '#ffd75a' : r === 'green' ? '#5df0a0' : '#c9d6ea';
      o.appendChild(t);
      setTimeout(() => { o.innerHTML = ''; delete o.dataset.duck; resolve(r); }, 520);
      setTimeout(() => { if (!o.firstChild) { document.body.classList.remove('tmOn'); o.classList.add('hidden'); } }, 1000);
    };
    const settle = () => { if (++out >= n) finish(judge(hits, n, strays)); };
    const freeze = (t) => { const tr = getComputedStyle(t).translate; if (tr && tr !== 'none') t.style.translate = tr; };
    // Spots: middle band of the screen (clear of the top HUD + bottom dock), not on top of a live target.
    const spot = () => {
      const W = innerWidth, H = innerHeight, m = s * 0.6 + 8 + (plan.drift || 0);
      const x0 = m, x1 = W - m, y0 = Math.max(H * 0.28, 150), y1 = Math.min(H * 0.78, H - 120);
      let best = null;
      for (let k = 0; k < 12; k++) {
        const p = { x: x0 + Math.random() * (x1 - x0), y: y0 + Math.random() * Math.max(1, y1 - y0) };
        const d = live.reduce((a, q) => Math.min(a, Math.hypot(q.x - p.x, q.y - p.y)), 1e9);
        if (!best || d > best.d) best = { ...p, d };
        if (d > s * 1.5) break;
      }
      return best;
    };
    const spawn = (i) => {
      if (done) return;
      const p = spot(), el = document.createElement('div'); el.className = 'tg'; el.dataset.i = i;
      const a = Math.random() * Math.PI * 2, d = plan.drift || 0;
      el.style.cssText = 'left:' + p.x + 'px;top:' + p.y + 'px;--s:' + s + 'px;--life:' + plan.life + 'ms;--dx:' + Math.round(Math.cos(a) * d) + 'px;--dy:' + Math.round(Math.sin(a) * d * 0.7) + 'px';
      const rec = { x: p.x, y: p.y }; live.push(rec);
      const drop = () => { const j = live.indexOf(rec); if (j >= 0) live.splice(j, 1); };
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation(); if (done || el.dataset.st) return;
        el.dataset.st = 'hit'; freeze(el); el.classList.add('hit'); hits++; count(); drop(); settle();
      });
      timers.push(setTimeout(() => { if (el.dataset.st) return; el.dataset.st = 'gone'; freeze(el); el.classList.add('gone'); drop(); settle(); }, plan.life));
      o.appendChild(el);
    };
    requestAnimationFrame(() => {
      clock.t0 = performance.now();
      const f = forced.aim;
      if (f) { timers.push(setTimeout(() => finish(f), forced.delay || 450)); return; }
      started = true;
      for (let i = 0; i < n; i++) timers.push(setTimeout(() => spawn(i), i * plan.gap));
    });
  });
}

function banner(o, r) {
  const t = document.createElement('div'); t.className = 'res';
  t.textContent = r === 'gold' ? 'BULLSEYE!' : r === 'green' ? 'CRITICAL!' : 'MISS';
  t.style.color = r === 'gold' ? '#ffd75a' : r === 'green' ? '#5df0a0' : '#c9d6ea';
  o.appendChild(t);
}
const subLine = (sub) => sub ? '<div class="sub">' + sub + '</div>' : '';

// Lock-On Ring (standby). plan = shots.ringPlan().
export function lockOn(plan, sub = '') {
  const s1 = plan.start - (plan.start - 1) / plan.at;
  const build = (o) => {
    o.innerHTML = '<div class="shot"><div class="lab">TAP WHEN IT LOCKS ON!</div><div class="lk"><i class="tgt"></i><i class="dot"></i>' +
      '<i class="rg anim" style="--s0:' + plan.start + ';--s1:' + s1.toFixed(3) + ';--ms:' + plan.ms + 'ms"></i></div>' + subLine(sub) + '</div>';
  };
  build.kind = 'aim';
  return run(build, plan.ms, (ms) => zoneResult(ms / plan.ms, plan), 'miss', (o, r) => {
    const c = o.querySelector('.rg'); if (c) { const m = getComputedStyle(c).transform; c.classList.remove('run'); c.style.transform = m === 'none' ? '' : m; }
    banner(o, r);
  }, plan.green[0] * plan.ms);
}

// Weak Spot (standby). plan = shots.reticlePlan(). The reticle is moved from the same clock the result uses.
export function weakSpot(plan, sub = '') {
  let box = null, ret = null, live = true, cue = null;
  const build = (o) => {
    o.innerHTML = '<div class="shot"><div class="lab">TAP ON THE WEAK SPOT!</div><div class="ws"><i class="sp"></i><i class="ret"></i></div>' + subLine(sub) + '</div>';
    box = o.querySelector('.ws'); ret = o.querySelector('.ret');
    o.dataset.ret = JSON.stringify(plan);
    // Sizes are read on the first frame: the overlay is still hidden while build() runs.
    const t0 = performance.now(), sp = o.querySelector('.sp'); let W = 0;
    const place = () => {
      if (!live || !ret.isConnected) return;
      if (!W) {
        W = box.clientWidth / 2; const d = Math.max(16, plan.green * 2 * W);
        if (W) sp.style.cssText = 'left:' + (W + plan.spot.x * W - d / 2) + 'px;top:' + (W + plan.spot.y * W - d / 2) + 'px;width:' + d + 'px;height:' + d + 'px';
      }
      const ms = clock.t0 && clock.t0 >= t0 ? performance.now() - clock.t0 : 0, q = reticleAt(plan, ms);
      ret.style.transform = 'translate(' + (W + q.x * W) + 'px,' + (W + q.y * W) + 'px)';
      if (cue && reticleResult(plan, ms) !== 'miss') cueOn(cue); else if (cue) cue.classList.remove('on');
      requestAnimationFrame(place);
    };
    if (easy) cue = cueTop(o, '16%');
    place();
  };
  build.kind = 'aim';
  return run(build, plan.ms, (ms) => reticleResult(plan, ms), 'miss', (o, r) => { live = false; if (cue) cue.remove(); delete o.dataset.ret; banner(o, r); });
}

// Draw & Release (standby). plan = shots.holdPlan(). Press and hold to fill the meter, lift in the green.
// Full meter = overdraw misfire. No press within 2.5 s = miss.
export function drawRelease(plan, sub = '') {
  const o = overlay();
  return new Promise((resolve) => {
    const g = plan.green, k = plan.gold;
    o.innerHTML = '<div class="shot"><div class="lab">HOLD… AND RELEASE IN THE GREEN!</div><div class="hd">' +
      '<i class="g" style="bottom:' + g[0] * 100 + '%;height:' + (g[1] - g[0]) * 100 + '%"></i>' +
      '<i class="k" style="bottom:' + k[0] * 100 + '%;height:' + (k[1] - k[0]) * 100 + '%"></i>' +
      '<i class="fill" style="--ms:' + plan.ms + 'ms"></i></div>' + subLine(sub) + '</div>';
    o.dataset.hold = JSON.stringify(plan);
    o.classList.remove('hidden'); document.body.classList.add('tmOn');
    o.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); };
    const fill = o.querySelector('.fill');
    let t0 = null, done = false, to = null, idle = null, ct = null; const cue = easy ? cueTop(o, '14%') : null;
    const finish = (r) => {
      if (done) return; done = true; clearTimeout(to); clearTimeout(idle); clearTimeout(ct); if (cue) cue.remove();
      o.removeEventListener('pointerdown', down); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      const m = getComputedStyle(fill).transform; fill.classList.remove('run'); fill.style.transform = m === 'none' ? '' : m;
      banner(o, r);
      setTimeout(() => { o.innerHTML = ''; delete o.dataset.hold; resolve(r); }, 420);
      setTimeout(() => { if (!o.firstChild) { document.body.classList.remove('tmOn'); o.classList.add('hidden'); } }, 950);
    };
    const down = (e) => {
      e.preventDefault(); e.stopPropagation(); if (done || t0 !== null) return;
      clearTimeout(idle); fill.classList.add('run'); t0 = clock.t0 = performance.now(); if (cue) ct = setTimeout(() => cueOn(cue), g[0] * plan.ms);
      to = setTimeout(() => { o.querySelector('.hd').classList.add('over'); finish('miss'); }, plan.ms);
    };
    const up = () => { if (done || t0 === null) return; finish(zoneResult((performance.now() - t0) / plan.ms, plan)); };
    o.addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    const f = forced.aim;
    if (f) { setTimeout(() => finish(f), forced.delay || 450); return; }
    idle = setTimeout(() => finish('miss'), 2500);
  });
}

// Registry: style id (shots.js SHOT_STYLES) -> player (plan, sub) => Promise<'miss'|'green'|'gold'>.
const fit = (style, plan) => (easy ? relaxPlan(style, plan, AIM.ms) : plan);
export const SHOTS = {
  bar: (plan, sub) => aimBar(fit('bar', plan), sub),
  duck: (plan, sub) => duckShoot(fit('duck', plan), duckResult, sub),
  ring: (plan, sub) => lockOn(fit('ring', plan), sub),
  hold: (plan, sub) => drawRelease(fit('hold', plan), sub),
  reticle: (plan, sub) => weakSpot(fit('reticle', plan), sub)
};

// x, y = screen position of the defending unit.
export function parryPrompt(x, y) {
  const build = (o) => {
    const cx = Math.max(80, Math.min(innerWidth - 80, x)), cy = Math.max(150, Math.min(innerHeight - 120, y));
    o.innerHTML = '<div class="pr" style="left:' + cx + 'px;top:' + cy + 'px"><div class="core"></div><div class="ring anim" style="--ms:' + PARRY_T.ms + 'ms"></div><div class="tx">TAP TO PARRY!</div></div>';
  };
  build.kind = 'parry';
  return run(build, PARRY_T.ms, parryResult, 'miss', (o, r) => {
    const t = o.querySelector('.tx'); if (t) { t.textContent = r === 'perfect' ? 'PARRY!' : 'MISSED'; t.style.color = r === 'perfect' ? '#7fd4ff' : '#c9d6ea'; }
    const ring = o.querySelector('.ring'); if (ring && r === 'perfect') { ring.style.borderColor = '#fff'; }
  }, parryFrom(), easy ? 120 + RELAX.green : 120);
}
