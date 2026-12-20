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
export function parryResult(elapsedMs) {
  const f = elapsedMs / PARRY_T.ms;
  return f >= PARRY_T.window[0] && elapsedMs <= PARRY_T.ms + PARRY_T.grace ? 'perfect' : 'miss';
}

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
  animation:tmPop .14s ease-out both;will-change:transform,opacity}
#tmOv .tg::after{content:'';position:absolute;inset:-7px;border-radius:50%;border:3px solid #ffd75a;animation:tmLife var(--life) linear forwards}
#tmOv .tg.hit{animation:tmHit .22s ease-out forwards;pointer-events:none}
#tmOv .tg.hit::after{display:none}
#tmOv .tg.gone{animation:tmGone .18s ease-in forwards;pointer-events:none}
@keyframes tmPop{from{transform:scale(.2);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes tmLife{from{transform:scale(1.35);opacity:.9}to{transform:scale(1);opacity:.25}}
@keyframes tmHit{to{transform:scale(1.6);opacity:0;filter:brightness(2)}}
@keyframes tmGone{to{transform:scale(.3);opacity:0}}
@keyframes tmShrink{from{transform:scale(1);opacity:.55}to{transform:scale(.38);opacity:1}}
`;

let ov = null;
function overlay() {
  if (ov) return ov;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  ov = document.createElement('div'); ov.id = 'tmOv'; ov.className = 'hidden'; document.body.appendChild(ov);
  return ov;
}

// Test hook: force a result instead of waiting for a tap ({ aim: 'gold', parry: 'perfect' }).
export const forced = { aim: null, parry: null, delay: 0 };
export const clock = { t0: null };  // test hook: when the current prompt's clock started

function run(build, durMs, decide, idle, show) {
  const o = overlay();
  return new Promise((resolve) => {
    o.innerHTML = ''; build(o); o.classList.remove('hidden'); document.body.classList.add('tmOn');
    o.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); };  // between prompts: eat stray taps
    // The clock starts on the frame the animation starts, so the math matches what the player sees.
    let t0 = null, done = false, to = null;
    const finish = (r) => {
      if (done) return; done = true;
      o.removeEventListener('pointerdown', tap); clearTimeout(to);
      show(o, r);
      setTimeout(() => { o.innerHTML = ''; resolve(r); }, 380);
      setTimeout(() => { if (!o.firstChild) { document.body.classList.remove('tmOn'); o.classList.add('hidden'); } }, 900);
    };
    const tap = (e) => { e.preventDefault(); e.stopPropagation(); finish(decide(t0 === null ? 0 : performance.now() - t0)); };
    o.addEventListener('pointerdown', tap);
    requestAnimationFrame(() => {
      const el = o.querySelector('.anim'); if (el) el.classList.add('run');
      t0 = clock.t0 = performance.now(); if (!forced[build.kind]) to = setTimeout(() => finish(idle), durMs + 120);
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
  });
}

// Duck Shoot: plan = rules.duckPlan() {n, life, gap, size}. Targets pop up one after another at random spots
// (several can be up at once); tap each before its gold ring closes. Stray taps cost nothing.
// Resolves 'gold' (all hit) | 'green' (60%+) | 'miss' via rules.duckResult, passed in as `judge`.
export function duckShoot(plan, judge, sub = '') {
  const o = overlay();
  return new Promise((resolve) => {
    const n = plan.n, s = plan.size;
    o.innerHTML = '<div class="dk"><div class="lab">TAP THE TARGETS!</div><div class="cnt">0 / ' + n + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>';
    o.dataset.duck = JSON.stringify(plan);
    o.classList.remove('hidden'); document.body.classList.add('tmOn');
    o.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); };
    const cnt = o.querySelector('.cnt');
    let hits = 0, out = 0, done = false; const timers = [], live = [];
    const finish = (r) => {
      if (done) return; done = true; timers.forEach(clearTimeout);
      o.querySelectorAll('.tg:not(.hit)').forEach((t) => t.classList.add('gone'));
      const t = document.createElement('div'); t.className = 'res';
      t.textContent = r === 'gold' ? 'BULLSEYE!' : r === 'green' ? 'CRITICAL!' : 'MISS';
      t.style.color = r === 'gold' ? '#ffd75a' : r === 'green' ? '#5df0a0' : '#c9d6ea';
      o.appendChild(t);
      setTimeout(() => { o.innerHTML = ''; delete o.dataset.duck; resolve(r); }, 520);
      setTimeout(() => { if (!o.firstChild) { document.body.classList.remove('tmOn'); o.classList.add('hidden'); } }, 1000);
    };
    const settle = () => { if (++out >= n) finish(judge(hits, n)); };
    // Spots: middle band of the screen (clear of the top HUD + bottom dock), not on top of a live target.
    const spot = () => {
      const W = innerWidth, H = innerHeight, m = s * 0.6 + 8;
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
      el.style.cssText = 'left:' + p.x + 'px;top:' + p.y + 'px;--s:' + s + 'px;--life:' + plan.life + 'ms';
      const rec = { x: p.x, y: p.y }; live.push(rec);
      const drop = () => { const j = live.indexOf(rec); if (j >= 0) live.splice(j, 1); };
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation(); if (done || el.dataset.st) return;
        el.dataset.st = 'hit'; el.classList.add('hit'); hits++; cnt.textContent = hits + ' / ' + n; drop(); settle();
      });
      timers.push(setTimeout(() => { if (el.dataset.st) return; el.dataset.st = 'gone'; el.classList.add('gone'); drop(); settle(); }, plan.life));
      o.appendChild(el);
    };
    requestAnimationFrame(() => {
      clock.t0 = performance.now();
      const f = forced.aim;
      if (f) { timers.push(setTimeout(() => finish(f), forced.delay || 450)); return; }
      for (let i = 0; i < n; i++) timers.push(setTimeout(() => spawn(i), i * plan.gap));
    });
  });
}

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
  });
}
