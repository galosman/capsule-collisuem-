// Capsule Coliseum: the Daily Fight on screen: the button in the menu, its page (`#daily`), the box on the result screen, SHARE and COPY.
// Rules and texts: daily.js, bonus goals: goals.js.
import { BOARDS, dayNumber, untilNext, waitText, dailyFight, resultLine, shareText, shareUrl } from './daily.js';
import { goalText } from './goals.js';

const css = `
#btnDaily{width:100%;min-height:50px;text-align:left;display:flex;align-items:center;gap:12px;padding:5px 12px;border:2px solid #e5b85b;background:linear-gradient(100deg,#3a2508,#14100b);color:#ffe7a6;letter-spacing:.06em}
#btnDaily .dyN{flex:none;font-size:20px;line-height:1;font-weight:900;color:#ffd36b}#btnDaily b{display:block;font-size:13.5px}#btnDaily small{display:block;margin-top:1px;font-size:11px;letter-spacing:0;font-weight:700;color:#e6cfa0;text-transform:none}
#btnDaily.done{border-color:#4d6b52;background:#0d1a14;color:#cfe9d6}#btnDaily.done small{color:#9fc2aa}
#daily .sheet{text-align:center}#daily p{font-size:13px;line-height:1.4;min-height:0;margin:8px 0}
.dyVs{display:flex;flex-direction:column;gap:8px;margin:12px 0}.dySide{padding:9px 10px;border-radius:12px;background:#0b1a30;border:1px solid #2f6db5;text-align:left}.dySide.e{background:#210f18;border-color:#a23a50}
.dySide h4{margin:0 0 6px;font-size:10.5px;letter-spacing:.14em;color:#8dbfff}.dySide.e h4{color:#ff9aa8}.dyRow{display:flex;gap:6px}.dyRow span{flex:1;min-width:0;font-size:10.5px;line-height:1.15;font-weight:700;text-align:center;color:#dfe8f6}.dyRow img{display:block;width:100%;max-width:62px;aspect-ratio:1;object-fit:cover;object-position:top;border-radius:10px;margin:0 auto 4px;background:#12233c}.dyRow .c img{border-radius:50%;border:2px solid #e5b85b;box-sizing:border-box}
.dyGoal{color:#ffe3a1;font-weight:800}
.dyBox{margin:12px auto;padding:12px;border-radius:14px;background:#0b0f18;border:1.5px solid #e5b85b;max-width:380px;box-sizing:border-box}
.dyBox pre{margin:0 0 10px;white-space:pre-wrap;overflow-wrap:anywhere;font:700 13.5px/1.55 inherit;font-family:inherit;color:#fff;text-align:left;user-select:text;-webkit-user-select:text}
.dyBox .dyB{display:flex;gap:8px}.dyBox .dyB button{flex:1;min-height:46px}.dyBox .dyB button:last-child{flex:0 0 34%}.dyBox small{display:block;margin-top:9px;font-size:11.5px;color:#9fb4d0}
#resultDaily.hidden{display:none}
@media (min-width:600px),(orientation:landscape){.dyVs{flex-direction:row}.dySide{flex:1;min-width:0}}`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Puts text on the clipboard, also where the browser hides navigator.clipboard (pages inside other apps).
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* the old way */ }
  const t = document.createElement('textarea'); t.value = text; t.readOnly = true; t.style.cssText = 'position:fixed;left:0;top:0;opacity:0;font-size:16px'; document.body.appendChild(t);
  t.select(); t.setSelectionRange(0, text.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* not allowed */ } t.remove(); return ok;
}

// ctx: { save, sfx, unlock, dev, start(n), pic(type), face(cmd), nameOf(type), cmdName(id), blocked() }
export function initDailyUI(ctx) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const { save, sfx } = ctx, $ = (id) => document.getElementById(id), url = shareUrl(location.href);
  const btn = document.createElement('button'); btn.id = 'btnDaily'; $('menuFront').appendChild(btn);   // the menu's front spot, right under the big button
  const box = document.createElement('div'); box.id = 'daily'; box.className = 'overlay hidden'; box.innerHTML = '<div class="sheet panel"><div id="dyIn"></div></div>'; $('team').after(box);
  const res = document.createElement('div'); res.id = 'resultDaily'; res.className = 'hidden'; $('resultXp').before(res);
  let day = dayNumber(), shown = null;

  // The text to send, with SHARE (the phone's own sheet) and COPY next to it.
  function shareBox(n, r) {
    const text = shareText(n, r, url), d = document.createElement('div'), can = typeof navigator.share === 'function'; d.className = 'dyBox';
    d.innerHTML = '<pre></pre><div class="dyB">' + (can ? '<button class="primary dyShare">SHARE</button>' : '') + '<button class="dyCopy' + (can ? '' : ' primary') + '"' + (can ? '' : ' style="flex:1"') + '>COPY</button></div><small>' + (n === dayNumber() ? 'Next fight in ' + waitText(untilNext()) + '.' : 'Daily Fight #' + dayNumber() + ' is waiting.') + '</small>';
    d.querySelector('pre').textContent = text;
    const copy = async () => { const b = d.querySelector('.dyCopy'), ok = await copyText(text); (ok ? sfx.select : sfx.error)(); b.textContent = ok ? 'COPIED ✓' : 'HOLD THE TEXT'; setTimeout(() => { b.textContent = 'COPY'; }, 2200); };
    d.querySelector('.dyCopy').addEventListener('click', copy);
    if (can) d.querySelector('.dyShare').addEventListener('click', async () => { sfx.select(); try { await navigator.share({ text }); } catch (e) { if (!e || e.name !== 'AbortError') await copy(); } });
    return d;
  }
  function paintMenu(hide) {
    btn.classList.toggle('hidden', hide); if (hide) return;
    const n = dayNumber(), r = save.get(n); btn.classList.toggle('done', !!r);
    btn.innerHTML = '<span class="dyN">#' + n + '</span><span><b>DAILY FIGHT</b><small>' + esc(r ? resultLine(r) + '. Tap to share.' : 'The same fight for the whole world today.') + '</small></span>';
  }
  const side = (cls, title, cmd, team) => '<div class="dySide ' + cls + '"><h4>' + title + '</h4><div class="dyRow"><span class="c"><img alt="" src="' + esc(ctx.face(cmd)) + '">' + esc(ctx.cmdName(cmd)) + '</span>' + team.map((t) => '<span><img alt="" src="' + esc(ctx.pic(t)) + '">' + esc(ctx.nameOf(t)) + '</span>').join('') + '</div></div>';
  function paint() {
    const f = dailyFight(day), B = BOARDS[f.map], r = save.get(day); shown = r;
    $('dyIn').innerHTML = '<div class="logo-kicker">DAILY FIGHT #' + day + '</div><div class="logo">' + esc(B.name.toUpperCase()) + '</div><p>' + esc(B.twist) + '</p><div id="dyRes"></div>' +
      '<div class="dyVs">' + side('p', 'YOU', f.cmd, f.team) + side('e', 'THEM', f.foeCmd, f.foeTeam) + '</div>' +
      '<p>First to 2 KOs wins. <span class="dyGoal">⭐ Bonus: ' + esc(goalText(f.goal)) + '.</span></p>' +
      '<p>' + (r ? 'Today\'s result is in. Playing again is just for fun.' : 'The same fight and the same squad for everybody. <b>Your first try counts.</b>') + '</p>' +
      '<div class="stack"><button id="dyStart"' + (r ? '' : ' class="primary"') + '>' + (r ? 'PLAY IT AGAIN' : 'START') + '</button>' + (ctx.dev ? '<div class="seg"><button data-d="-1">DEV: DAY BEFORE</button><button data-d="0">DEV: FORGET RESULT</button><button data-d="1">DEV: NEXT DAY</button></div>' : '') + '<button id="dyBack">BACK</button></div>';
    if (r) $('dyRes').appendChild(shareBox(day, r));
  }
  function open() { if (ctx.blocked()) return; day = dayNumber(); paint(); box.classList.remove('hidden'); box.querySelector('.sheet').scrollTop = 0; }
  function close() { box.classList.add('hidden'); paintMenu(btn.classList.contains('hidden')); }
  btn.addEventListener('click', () => { ctx.unlock(); sfx.select(); open(); });
  $('dyIn').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'dyBack') { sfx.deselect(); close(); } else if (b.id === 'dyStart') { box.classList.add('hidden'); ctx.start(day); }
    else if (b.dataset.d) { sfx.select(); if (b.dataset.d === '0') save.forget(day); else day = Math.max(1, day + +b.dataset.d); paint(); }
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.classList.contains('hidden')) { e.preventDefault(); e.stopImmediatePropagation(); sfx.deselect(); close(); } }, true);
  // After a fight. o: { n, r, first } | null
  function result(o) {
    res.classList.toggle('hidden', !o); res.innerHTML = ''; if (!o) return;
    if (o.first) res.appendChild(shareBox(o.n, o.r));
    else { const q = document.createElement('p'); q.textContent = 'Just for fun. Your result of the day stays: ' + resultLine(save.get(o.n)) + '.'; res.appendChild(q); }
  }
  return { paintMenu, open, close, result, get shown() { return shown; } };
}
