// The shooting gallery on screen (v2.179). Rules and points: gallery.js; the three shot styles are the game's own (timing.js),
// they open on top of this. playGallery({...}) resolves once you leave: { best, beat } = your best this visit, high score beaten.
// Losing costs nothing: TRY AGAIN starts the next run at once.
import { ROUNDS, BEAT, MAX_SCORE, duckPoints, shotPoints, boardWith, verdict, PRIZE } from './gallery.js';
import { SHOTS, duckShoot } from './timing.js';
import { duckResult, relaxPlan } from './shots.js';

const CSS = `#galOv{position:fixed;inset:0;z-index:38;color:#ffeeda;overflow:hidden;touch-action:manipulation;-webkit-user-select:none;user-select:none;background:#120a0c}
#galOv.hidden{display:none}#galOv canvas{position:absolute;inset:0;width:100%;height:100%}
#galTop{position:absolute;left:calc(12px + env(safe-area-inset-left));right:calc(12px + env(safe-area-inset-right));top:calc(10px + env(safe-area-inset-top));display:flex;justify-content:space-between;align-items:flex-start;gap:10px;font-weight:900;text-shadow:0 2px 6px #000}
#galTop small{display:block;font-size:10px;letter-spacing:.16em;color:#ffc878;font-weight:900}#galTop b{font-size:24px;line-height:1.1;font-variant-numeric:tabular-nums}#galTop div:last-child{text-align:right}#galTop .won b{color:#8affb0}
#galBox{position:absolute;left:50%;top:54%;transform:translate(-50%,-50%);width:min(400px,calc(100vw - 28px));max-height:calc(100% - 96px);overflow:auto;box-sizing:border-box;padding:16px 18px;border-radius:14px;background:#1a0f10ee;border:2px solid #a8743c;box-shadow:0 18px 50px #000c;text-align:center}
#galBox.hidden{display:none}#galBox h2{margin:0 0 4px;font-size:24px;letter-spacing:.04em}#galBox p{margin:4px 0 10px;font-size:14.5px;line-height:1.4;color:#f0dcc4}
#galBox .k{font-size:10.5px;letter-spacing:.2em;color:#ffc878;font-weight:900}#galBox .big{font-size:46px;font-weight:900;line-height:1;margin:6px 0;font-variant-numeric:tabular-nums}
#galBox table{width:100%;border-collapse:collapse;margin:6px 0 12px;font-weight:800;font-size:14.5px}#galBox td{padding:5px 8px;border-bottom:1px solid #ffffff1c;text-align:left}#galBox td:last-child{text-align:right;font-variant-numeric:tabular-nums}
#galBox tr.you td{color:#8affb0;background:#8affb018}#galBox tr.top td{color:#7ff0ff}
#galBox button{display:block;width:100%;min-height:48px;margin-top:8px}
@media (max-height:540px){#galBox{top:56%;padding:10px 16px;width:min(560px,calc(100vw - 40px));max-height:calc(100% - 62px)}#galBox h2{font-size:19px}#galBox .big{font-size:32px;margin:2px 0}#galBox p{font-size:13px;margin:2px 0 6px}#galBox td{padding:2px 8px;font-size:13px}#galBox .btns{display:flex;gap:8px}#galBox button{margin-top:4px;min-height:44px}#galTop b{font-size:19px}}
@media (min-width:1600px) and (min-height:900px){#galBox{zoom:1.3}#galTop{zoom:1.3}}`;
const rnd = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

// The wall you shoot at: lamps, three shelves with tin ducks, rings and bottles, the gun counter in front.
function paint(g, w, h) {
  const u = Math.min(w, h), bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#2a1518'); bg.addColorStop(1, '#120a0c'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let x = 0, i = 0; x < w; i++) { const bw = u * (0.09 + rnd(i) * 0.03); g.fillStyle = ['#3b2220', '#33201e', '#412723'][i % 3]; g.fillRect(x, h * 0.1, bw - 2, h * 0.7); x += bw; }
  const y0 = h * 0.24, gap = h * 0.17;
  for (let r = 0; r < 3; r++) {
    const y = y0 + r * gap; g.fillStyle = '#0006'; g.fillRect(0, y + 8, w, u * 0.03); g.fillStyle = '#7a4f2c'; g.fillRect(0, y, w, u * 0.022); g.fillStyle = '#a8743c'; g.fillRect(0, y, w, 2);
    for (let x = u * 0.08, i = 0; x < w; x += u * 0.17, i++) {
      if (rnd(i, r + 4) < 0.2) continue; const s = u * 0.045;
      if (r === 0) { g.fillStyle = ['#d8b23a', '#c8923a'][i % 2]; g.beginPath(); g.ellipse(x, y - s * 0.7, s, s * 0.62, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + s * 0.8, y - s * 1.45, s * 0.42, 0, 7); g.fill(); g.fillStyle = '#c8502a'; g.fillRect(x + s * 1.15, y - s * 1.5, s * 0.4, s * 0.16); g.fillStyle = '#1a1010'; g.fillRect(x + s * 0.85, y - s * 1.58, 3, 3); }
      if (r === 1) for (const [k, c] of [[1, '#efe4cf'], [0.7, '#b83a34'], [0.4, '#efe4cf'], [0.16, '#b83a34']]) { g.fillStyle = c; g.beginPath(); g.arc(x, y - s * 1.05, s * k, 0, 7); g.fill(); }
      if (r === 2) { g.fillStyle = ['#3f8a6a', '#8a5a2a', '#4a7a9a'][i % 3]; g.fillRect(x - s * 0.35, y - s * 1.3, s * 0.7, s * 1.3); g.fillRect(x - s * 0.13, y - s * 2, s * 0.26, s * 0.8); g.fillStyle = '#fff5'; g.fillRect(x - s * 0.24, y - s * 1.2, s * 0.1, s); }
    }
  }
  for (const x of w > h ? [0.2, 0.5, 0.8] : [0.28, 0.72]) { const q = g.createRadialGradient(w * x, h * 0.09, 0, w * x, h * 0.09, u * 0.6); q.addColorStop(0, '#ffc87866'); q.addColorStop(1, '#ffc87800'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = '#1a1010'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * x, 0); g.lineTo(w * x, h * 0.06); g.stroke(); g.fillStyle = '#2f3a3c'; g.beginPath(); g.moveTo(w * x - u * 0.09, h * 0.09); g.lineTo(w * x + u * 0.09, h * 0.09); g.lineTo(w * x + u * 0.03, h * 0.055); g.lineTo(w * x - u * 0.03, h * 0.055); g.fill(); g.fillStyle = '#ffe9b8'; g.fillRect(w * x - u * 0.06, h * 0.09, u * 0.12, 4); }
  const cy = h * 0.88; g.fillStyle = '#5a3622'; g.fillRect(0, cy, w, h - cy); g.fillStyle = '#8a5a34'; g.fillRect(0, cy, w, u * 0.03); g.fillStyle = '#0004'; for (let i = 0; i < 6; i++) g.fillRect(0, cy + u * (0.05 + i * 0.03), w, 1);
  const v = g.createRadialGradient(w / 2, h * 0.45, u * 0.3, w / 2, h * 0.5, Math.max(w, h) * 0.75); v.addColorStop(0, '#0000'); v.addColorStop(1, '#000b'); g.fillStyle = v; g.fillRect(0, 0, w, h);
}

let ov = null, cur = null;
export const galleryOpen = () => !!cur;
export const leaveGallery = () => { if (cur) cur.leave(); };
export const galleryState = () => (cur ? { phase: cur.phase, score: cur.score, round: cur.round, best: cur.best } : null);

// name = your name on the board, best = your best so far (free play), story = the mission (a win ends it),
// easy = the relaxed timing setting, sfx, onScore(score) after every full run -> true if it opened the prize, dev = a button that wins.
export function playGallery({ name = 'YOU', best = 0, story = false, easy = false, sfx, onScore = () => false, dev = false }) {
  if (!ov) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); ov = document.createElement('div'); ov.id = 'galOv'; document.body.appendChild(ov); }
  ov.innerHTML = '<canvas></canvas><div id="galTop"><div><small>SCORE</small><b id="galScore">0</b></div><div id="galBeat"><small>TO BEAT</small><b>' + BEAT + '</b></div></div><div id="galBox"></div>'; ov.classList.remove('hidden');
  const cv = ov.querySelector('canvas'), box = ov.querySelector('#galBox');
  const size = () => { const k = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * k; cv.height = innerHeight * k; const g = cv.getContext('2d'); g.scale(k, k); paint(g, innerWidth, innerHeight); };
  size(); addEventListener('resize', size);
  return new Promise((resolve) => {
    const me = cur = { phase: 'intro', score: 0, round: 0, best, beat: false, leave: () => { if (me.phase === 'intro' || me.phase === 'end') done(); } };
    const done = () => { if (cur !== me) return; cur = null; removeEventListener('resize', size); ov.classList.add('hidden'); ov.innerHTML = ''; resolve({ best: me.best, beat: me.beat }); };
    const score = (n) => { me.score = n; ov.querySelector('#galScore').textContent = n; ov.querySelector('#galBeat').classList.toggle('won', n > BEAT); };
    const table = (n) => '<table>' + boardWith(name, n).map((r) => '<tr class="' + (r.you ? 'you' : r.name === 'NO SLEEP' ? 'top' : '') + '"><td></td><td>' + r.score + '</td></tr>').join('') + '</table>';
    const names = (n) => { const rows = boardWith(name, n); box.querySelectorAll('tr').forEach((tr, i) => { tr.firstChild.textContent = i + 1 + '. ' + rows[i].name; }); };
    const btn = (id, f) => { const b = box.querySelector(id); if (b) b.addEventListener('click', f); };
    const show = (html) => { box.innerHTML = html; box.classList.remove('hidden'); box.scrollTop = 0; };
    const intro = () => {
      me.phase = 'intro';
      show('<div class="k">SHOOTING GALLERY · FREE</div><h2>THREE ROUNDS</h2><p>Ducks, rings, then the hard one. Beat ' + BEAT + ' to own the wall.</p>' + table(me.best) + '<div class="btns"><button id="galGo" class="primary">SHOOT</button><button id="galOut">LEAVE</button></div>');
      names(me.best); btn('#galGo', run); btn('#galOut', done);
    };
    // Between rounds: what comes next, then it starts on your tap (so nobody is surprised by the first target).
    const card = (r, i) => new Promise((ok) => { me.phase = 'card'; show('<div class="k">ROUND ' + (i + 1) + ' OF ' + ROUNDS.length + '</div><h2>' + r.name + '</h2><p>' + r.how + '</p><div class="btns"><button id="galNext" class="primary">READY</button></div>'); btn('#galNext', () => { sfx.select(); box.classList.add('hidden'); ok(); }); });
    async function run() {
      sfx.select(); score(0);
      for (const [i, r] of ROUNDS.entries()) {
        me.round = i; await card(r, i); if (cur !== me) return; me.phase = 'shoot';
        for (let k = 0; k < r.shots; k++) {
          const left = r.shots > 1 ? 'SHOT ' + (k + 1) + ' OF ' + r.shots : '', plan = r.plan(k, Math.random);
          let got;
          if (r.style === 'duck') { let q = null; const res = await duckShoot(easy ? relaxPlan('duck', plan) : plan, (h, n, s) => { q = [h, n, s]; return duckResult(h, n, s); }, left); got = q ? duckPoints(...q) : res === 'gold' ? r.max : res === 'green' ? duckPoints(6, 8) : 0; }
          else got = shotPoints(r, await SHOTS[r.style](plan, left));
          if (cur !== me) return; if (got) sfx.bright(); else sfx.error(); score(me.score + got);
        }
      }
      end();
    }
    function end() {
      const v = verdict(me.score, me.best); me.phase = 'end'; me.beat = me.beat || v.beat; const prize = onScore(me.score); me.best = Math.max(me.best, me.score); if (v.beat) sfx.finishDrop ? sfx.finishDrop() : sfx.bright();
      show('<div class="k">' + (v.beat ? '★ ★ ★' : 'YOUR SCORE') + '</div><div class="big">' + me.score + '</div><h2>' + v.head + '</h2><p>' + v.text + (prize ? '<br><b>Title unlocked: ' + PRIZE.name + '</b> · wear it in CUSTOMIZE' : '') + '</p>' + table(me.score) +
        '<div class="btns">' + (v.beat && story ? '<button id="galOut" class="primary">PUT THE GUN DOWN</button>' : '<button id="galGo" class="primary">TRY AGAIN</button><button id="galOut">LEAVE</button>') + (dev && !v.beat ? '<button id="galDev">DEV: BEAT IT</button>' : '') + '</div>');
      names(me.score); btn('#galGo', run); btn('#galOut', done); btn('#galDev', () => { score(MAX_SCORE); end(); });
    }
    intro();
  });
}
