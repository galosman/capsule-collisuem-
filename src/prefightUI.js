// The pre-game page of Ranked (v2.245, Justin: "an edit team option or a little pre game menu ... something quick so we can keep going").
// `#prefight` sits over the menu: who waits, what kind of fight, your squad (one tap to change it), the re-roll, and FIGHT always at the
// bottom without scrolling. Rules and prices: ranked.js (REROLL).
import { kindRow, badge, styleBox } from './rankedUI.js';
import { atGate, atStop, stakes, rankName, KINDS, kindFor } from './ranked.js';

const css = `
#prefight .sheet{display:flex;flex-direction:column;overflow:hidden;padding:0;text-align:left}
#pgBody{flex:1 1 auto;min-height:0;overflow:auto;padding:12px 16px 6px;display:flex;flex-direction:column;gap:8px}#pgBody>*{flex:none}
#pgBtns{flex:none;padding:10px 16px 14px;display:grid;grid-template-columns:repeat(6,1fr);gap:8px;border-top:1px solid #ffffff1f}#pgBtns button{min-height:46px;padding:0 6px;font-size:13px}#pgTeam,#pgCmd{grid-column:span 3}#pgBack{grid-column:span 2}#pgGo{grid-column:span 4}#prefight #pgGo{min-height:54px}#prefight #pgGo{font-size:17px;letter-spacing:.08em}
.pgTop{display:flex;align-items:center;gap:10px}.pgTop h2{margin:0;font-size:19px;letter-spacing:.04em;line-height:1.1}.pgTop small{display:block;font-size:11px;color:#a9c4e6;margin-top:2px}.pgTop .rkStake{margin-left:auto}
#prefight p{margin:0;min-height:0;font-size:12.5px;line-height:1.35;color:#d8e4f6}#prefight .pgNote{color:#ff9aa8}
.pgKind{padding:10px;border-radius:12px;background:#07101e;border:1px solid #24405f}.pgKind.door{border-color:#ffc23a}
#pgRoll{width:100%;min-height:46px;margin-top:9px;font-size:13px;border-color:#e5b85b;background:linear-gradient(100deg,#3a2508,#14100b);color:#ffe7a6}#pgRoll:disabled{opacity:.6}
.pgSide{padding:9px 10px;border-radius:12px;background:#0b1a30;border:1px solid #2f6db5}.pgSide.e{background:#210f18;border-color:#a23a50}
.pgHd{display:flex;align-items:center;gap:9px}.pgHd img{flex:none;width:40px;height:40px;border-radius:50%;object-fit:cover;object-position:top;background:#0b1527;border:2px solid #45678f}.pgHd span{flex:1;min-width:0;font-size:11px;color:#a9c4e6}.pgHd b{display:block;font-size:14px;color:#fff}
.pgSq{display:flex;gap:5px;margin-top:8px}.pgSq span{flex:1;min-width:0;font-size:9px;letter-spacing:-.02em;line-height:1.15;font-weight:700;text-align:center;color:#dfe8f6;overflow-wrap:anywhere}.pgSq img{display:block;width:100%;max-width:46px;aspect-ratio:1;object-fit:cover;object-position:top;border-radius:9px;margin:0 auto 3px;background:#12233c}
@media (min-width:600px),(orientation:landscape){#prefight .sheet{width:min(760px,100%)}.pgVs{display:grid;grid-template-columns:1fr 1fr}}
.pgVs{display:grid;gap:10px}
.pgBench{display:flex;align-items:center;gap:7px;margin-top:8px;padding-top:8px;border-top:1px solid #ffffff1f}.pgBench p{flex:1;min-width:0}#prefight .pgSub{font-size:10.5px;line-height:1.3;color:#a9c4e6}#prefight .pgSub b{color:#fff}.pgBench .pgSub b{display:block;letter-spacing:.08em}
.pgBench button{position:relative;flex:1;min-width:0;min-height:50px;padding:3px 4px;display:flex;align-items:center;gap:5px;font-size:9.5px;line-height:1.1;letter-spacing:0;text-align:left;border-style:dashed}.pgBench button img{flex:none;width:34px;height:40px;border-radius:8px;object-fit:cover;object-position:top}.pgBench button span{min-width:0;overflow-wrap:anywhere}
@media (max-height:540px) and (orientation:landscape){#pgBody{padding:10px 14px 4px;gap:8px}#pgBtns{padding:8px 14px 10px;grid-template-columns:1fr 1.3fr 1.3fr 2.4fr}#pgBtns button,#prefight #pgGo{grid-column:auto;min-height:46px;order:1}#pgBtns #pgBack{order:0}}`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ctx: { sfx, unlock, data() -> {rec, stop, foe, note, gold, cost, can, left, me, team, bench}, reroll() -> paid?, seat(i), picking() -> the bench picker is open?, team(), commander(), fight() -> started? }
export function initPrefight(ctx) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const { sfx } = ctx, $ = (id) => document.getElementById(id), box = document.createElement('div');
  box.id = 'prefight'; box.className = 'overlay hidden'; box.innerHTML = '<div class="sheet panel"><div id="pgBody"></div><div id="pgBtns"><button id="pgTeam">EDIT TEAM</button><button id="pgCmd">COMMANDER</button><button id="pgBack">BACK</button><button id="pgGo" class="primary">FIGHT</button></div></div>'; $('team').before(box);
  const isOpen = () => !box.classList.contains('hidden');
  const squad = (l) => '<div class="pgSq">' + l.map((t) => '<span><img alt="" src="' + esc(t.img) + '">' + esc(t.name) + '</span>').join('') + '</div>';
  const head = (img, px, name, sub) => '<div class="pgHd"><img alt="" src="' + esc(img) + '"' + (px ? ' style="image-rendering:pixelated"' : '') + '><span><b>' + esc(name) + '</b>' + esc(sub) + '</span></div>';
  function paint() {
    if (!isOpen()) return;
    const d = ctx.data(), door = atGate(d.rec), done = atStop(d.rec, d.stop), s = stakes(d.rec), K = KINDS[kindFor(d.rec)], short = d.cost - d.gold;
    $('pgBody').innerHTML = '<div class="pgTop">' + badge(d.rec.div, 46) + '<div><h2>' + (door ? 'RANK-UP FIGHT' : 'NEXT FIGHT') + '</h2><small>' + rankName(d.rec.div) + '</small></div>' +
      (done ? '' : '<div class="rkStake"><b class="up">+' + s.win + '</b><b class="dn">−' + (d.rec.div ? s.loss : Math.min(s.loss, d.rec.pts)) + '</b></div>') + '</div>' + (d.note ? '<p class="pgNote">' + d.note + '</p>' : '') +
      '<div class="pgKind' + (door ? ' door' : '') + '">' + kindRow(d.foe.kind) + (d.left ? '<p>Your last fight isn\'t finished. Go BACK to resume it, or drop it here: that counts as a loss.</p>' : d.can ? '<button id="pgRoll"' + (short > 0 ? ' disabled' : '') + '>🎲 ' + (short > 0 ? 'RE-ROLL COSTS ◆ ' + d.cost + ' · YOU HAVE ' + d.gold : 'RE-ROLL ◆ ' + d.cost + ' · YOU HAVE ' + d.gold) + '</button>' + (short > 0 ? '<p style="margin-top:6px">Ranked wins and Story mode pay gold.</p>' : '') : '<p>Rank-up fights are always 5v5.</p>') + '</div>' +
      '<div class="pgVs"><div class="pgSide e">' + head(d.foe.img, d.foe.px, d.foe.name, d.foe.map + ' · ' + d.foe.play) + styleBox(d.foe.style) + (d.foe.team ? squad(d.foe.team) : '') + '</div>' +
      '<div class="pgSide">' + head(d.me.img, false, d.me.name, 'Your squad for ' + K.size + 'v' + K.size) + squad(d.team) + (d.bench.length ? '<div class="pgBench"><p class="pgSub"><b>BENCH</b> Swap them in near your commander. 1 AP, once a turn.</p>' + d.bench.map((t, i) => '<button data-seat="' + i + '" aria-label="Change ' + esc(t.name) + ' on the bench"><img alt="" src="' + esc(t.img) + '"><span>' + esc(t.name) + '</span></button>').join('') + '</div>' : '') + '</div></div>';
    $('pgGo').textContent = d.left ? 'DROP OLD FIGHT' : 'FIGHT ' + K.size + 'v' + K.size;
  }
  function open() { box.classList.remove('hidden'); paint(); $('pgBody').scrollTop = 0; }
  function close() { if (!isOpen()) return; sfx.deselect(); box.classList.add('hidden'); }
  const go = () => { box.classList.add('hidden'); if (!ctx.fight()) { box.classList.remove('hidden'); paint(); } };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; ctx.unlock();
    if (b.id === 'pgBack') close(); else if (b.id === 'pgGo') go();
    else if (b.id === 'pgTeam') { sfx.select(); ctx.team(); } else if (b.id === 'pgCmd') ctx.commander();
    else if (b.dataset.seat) ctx.seat(+b.dataset.seat);
    else if (b.id === 'pgRoll') { if (ctx.reroll()) sfx.bright(); else sfx.error(); paint(); }
  });
  // Esc = back, Enter = fight, unless another page lies on top (Edit Team, the commanders).
  addEventListener('keydown', (e) => {
    if (!isOpen() || !['Escape', 'Enter'].includes(e.key) || ctx.picking() || [...document.querySelectorAll('.overlay:not(.hidden)')].some((o) => o !== box && o.id !== 'menu')) return;
    if (e.key === 'Enter' && document.activeElement && box.contains(document.activeElement) && document.activeElement.tagName === 'BUTTON') return;
    e.preventDefault(); e.stopImmediatePropagation(); if (e.key === 'Enter') go(); else close();
  }, true);
  return { open, close, paint, get isOpen() { return isOpen(); } };
}
