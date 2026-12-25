// Screens for placement and subs (rules: safeZone.js). DOM only; main.js ("placement + subs") decides what is in them.
//   #plSheet  before the fight: your bench, theirs, RESET, START FIGHT (the board stays visible above it)
//   #plPick   pick somebody for a bench seat
//   #subBtn   round SUB button, only there while the picked piece stands in your safe zone and could be swapped
//   #subPanel who can come in, and with how much health
import { WIDE_MQ } from './wideLayout.js';

const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `
#plSheet,#subPanel{position:fixed;z-index:8;color:#e8f2ff;font-family:system-ui,-apple-system,sans-serif;background:#0b1626f5;border:1.5px solid #58baff88;border-radius:16px;box-shadow:0 10px 34px #000b}
#plSheet{left:calc(8px + var(--sal,0px));right:calc(8px + var(--sar,0px));bottom:calc(8px + var(--sab,0px));max-width:520px;margin:0 auto;padding:11px 12px 12px}
#plSheet h4,#subPanel h4{margin:0;font-size:15px;letter-spacing:.07em;color:#ffe2a0}
#plSheet p,#subPanel p{margin:4px 0 8px;font-size:12.5px;line-height:1.4;color:#c9d8ec}
#plSheet p.bad{color:#ffb0a4}
#plSheet .bn{display:flex;gap:10px;margin-bottom:10px}#plSheet .bn>div{flex:1;min-width:0}
#plSheet .bl{font-size:10px;font-weight:900;letter-spacing:.1em;color:#8ea3c0;margin-bottom:4px}
#plSheet .br{display:flex;gap:6px;flex-wrap:wrap}
#plSheet .bc{position:relative;width:58px;min-height:0;padding:3px 2px 4px;border-radius:11px;border:1.5px solid #58baff88;background:#132a45;color:#e8f2ff;font:800 9.5px/1.15 system-ui,-apple-system,sans-serif;letter-spacing:0;text-align:center}
#plSheet .bc.e{border-color:#ff7f9366;background:#2a1420}
#plSheet .bc img{display:block;width:44px;height:44px;margin:0 auto 2px;object-fit:cover;border-radius:8px;pointer-events:none}
#plSheet .bc span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#plSheet button.bc::after{content:'✎';position:absolute;top:1px;right:3px;font-size:12px;color:#9fd4ff}
#plSheet .go{display:flex;gap:8px}#plSheet .go button{min-height:48px;font-weight:900;letter-spacing:.06em}#plReset{flex:none;width:92px}#plStart{flex:1;background:linear-gradient(#ffcf4d,#e0a21a);color:#1d1400;border:0;font-size:15px}
#plPick{position:fixed;inset:0;z-index:24;display:flex;align-items:center;justify-content:center;background:#05070cdd;padding:calc(12px + var(--sat,0px)) 12px calc(12px + var(--sab,0px));font-family:system-ui,-apple-system,sans-serif}
#plPick .box{width:min(620px,100%);max-height:100%;display:flex;flex-direction:column;border-radius:16px;background:#0d1626;border:1.5px solid #58baff88;color:#e8f2ff}
#plPick .ph{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;font-weight:900;letter-spacing:.06em}#plPick .ph button{width:48px;min-height:44px;padding:0}
#plPick .gr{overflow-y:auto;-webkit-overflow-scrolling:touch;display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;padding:2px 12px 14px}
#plPick .gr button{padding:6px 4px;min-height:124px;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:11px;line-height:1.15;letter-spacing:0}
#plPick .gr button.on{outline:3px solid #ffc23a;outline-offset:-2px}#plPick .gr small{letter-spacing:0;font-size:9.5px;font-weight:600;opacity:.8}
#plPick .gr img{width:64px;height:64px;object-fit:cover;border-radius:10px;background:#07101e;pointer-events:none}
#subBtn{position:fixed;left:calc(14px + var(--sal,0px));bottom:calc(var(--ultB,96px) + 74px);z-index:7;width:56px;height:56px;min-height:0;padding:0;border-radius:50%;border:1.5px solid #7fe0ff;background:#0d3346f2;color:#dff8ff;font:900 12px/1.1 system-ui,-apple-system,sans-serif;letter-spacing:.06em;box-shadow:0 4px 14px #0008;touch-action:manipulation}
#subBtn small{display:block;font-size:9.5px;font-weight:800;opacity:.85;letter-spacing:0}
#subBtn:disabled{opacity:.55}#subBtn.on{background:#7fe0ff;color:#06202c}
#subPanel{left:8px;right:8px;bottom:calc(var(--ultB,96px) + 72px);max-width:420px;margin:0 auto;padding:11px 12px;text-align:left}
#subPanel .tp{display:flex;align-items:center;justify-content:space-between;gap:8px}#subPanel .tp button{width:44px;min-height:40px;padding:0}
#subPanel .rw{display:flex;align-items:center;gap:10px;width:100%;min-height:54px;margin-top:6px;padding:4px 10px 4px 5px;text-align:left;border-radius:12px;border:1.5px solid #7fe0ff66;background:#11304a;color:#eef8ff;letter-spacing:0}
#subPanel .rw img{flex:none;width:44px;height:44px;border-radius:9px;object-fit:cover}#subPanel .rw span{flex:1;min-width:0;font-size:13px;font-weight:900}
#subPanel .rw small{display:block;letter-spacing:0;font-size:11px;font-weight:600;opacity:.85}#subPanel .rw em{flex:none;font-style:normal;font-weight:900;font-size:12.5px;color:#9ff0b8;text-align:right}
#plSheet.hidden,#plPick.hidden,#subBtn.hidden,#subPanel.hidden{display:none}
body.tmOn :is(#subBtn,#subPanel),body.ufOn :is(#subBtn,#subPanel),body.exploring :is(#subBtn,#subPanel,#plSheet),body:has(#setPanel:not(.hidden)) :is(#subBtn,#plSheet),body:has(#ultPanel:not(.hidden)) #subBtn,body:has(#jumpBar:not(.hidden)) :is(#subBtn,#subPanel){display:none}
body.placing :is(#dock,#hint,#card,#ultBtn,#jumpBtn,#btnAuto,#btnDanger,#preview,#ticker){visibility:hidden!important;pointer-events:none!important}
@media (orientation:landscape) and (max-height:540px){
  #plSheet{left:auto;margin:0;width:min(330px,44vw);top:calc(54px + var(--sat,0px));bottom:auto;max-height:calc(100vh - 62px);overflow-y:auto}
  #subBtn{left:calc(84px + var(--sal,0px));bottom:calc(var(--ultB,96px) + 4px)}
  #subPanel{left:auto;right:calc(8px + var(--sar,0px));top:58px;bottom:auto;width:310px;margin:0}
}
@media ${WIDE_MQ}{
  #plSheet{left:auto;right:var(--sR);bottom:var(--sB);width:400px;margin:0}
  #subBtn{left:auto;right:calc(var(--sR) + 206px);bottom:calc(var(--rowB) + 4px)}
  #subPanel{left:auto;right:var(--sR);bottom:calc(var(--rowB) + 72px);width:400px;margin:0}
}
@media (min-width:1600px) and (min-height:900px){#plSheet,#subBtn,#subPanel{zoom:1.2}}
`;

// ctx: { sfx, onReset(), onStart(), onSeat(i), onPick(i, type), onSubBtn(), onSub(id) }
export function createSubsUI(ctx) {
  const st = document.createElement('style'); st.id = 'subsCss'; st.textContent = CSS; document.head.appendChild(st);
  const el = (tag, id) => { const e = document.createElement(tag); e.id = id; e.className = 'hidden'; document.body.appendChild(e); return e; };
  const sheet = el('div', 'plSheet'), picker = el('div', 'plPick'), btn = el('button', 'subBtn'), panel = el('div', 'subPanel');
  let shown = '', shownSub = '', seat = 0;
  const set = (e, html, was) => { if (html !== was) e.innerHTML = html; return html; };
  sheet.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'plStart') ctx.onStart(); else if (b.id === 'plReset') ctx.onReset(); else if (b.dataset.i) ctx.onSeat(+b.dataset.i);
  });
  picker.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) { if (e.target === picker) api.closePicker(); return; }
    if (b.dataset.t) { api.closePicker(true); ctx.onPick(seat, b.dataset.t); } else api.closePicker();
  });
  btn.addEventListener('click', () => ctx.onSubBtn());
  panel.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.id) ctx.onSub(b.dataset.id); else ctx.onSubBtn(); });
  const chip = (c, i, mine) => (mine ? '<button class="bc" data-i="' + i + '" aria-label="Change ' + esc(c.name) + '">' : '<div class="bc e">') + '<img alt="" src="' + c.pic + '"><span>' + esc(c.name) + '</span>' + (mine ? '</button>' : '</div>');
  const api = {
    // v: null | { move, bench: [{name, pic}], foe: [{name, pic}], picked: name | null, note }
    place(v) {
      sheet.classList.toggle('hidden', !v); document.body.classList.toggle('placing', !!v);
      if (!v) { api.closePicker(true); return; }
      const benches = v.bench.length || v.foe.length ? '<div class="bn"><div><div class="bl">YOUR BENCH</div><div class="br">' + v.bench.map((c, i) => chip(c, i, true)).join('') + '</div></div><div><div class="bl">THEIR BENCH</div><div class="br">' + v.foe.map((c, i) => chip(c, i, false)).join('') + '</div></div></div>' : '';
      shown = set(sheet, '<h4>' + (v.move ? 'PLACE YOUR CAPSULES' : 'PICK YOUR BENCH') + '</h4><p class="' + (v.note ? 'bad' : '') + '">' +
        esc(v.note || (!v.move ? 'Tap somebody on your bench to change them.' : v.picked ? 'Where should ' + v.picked + ' start? Tap a gold tile, or a teammate to trade places.' : 'Tap one of yours, then a tile in your safe zone. You see their side when the fight starts.')) + '</p>' +
        benches + '<div class="go">' + (v.move ? '<button id="plReset">RESET</button>' : '') + '<button id="plStart">START FIGHT</button></div>', shown);
    },
    openPicker(i, list) {   // list: [{type, name, pic, sub, far, on}]
      seat = i;
      picker.innerHTML = '<div class="box"><div class="ph"><span>WHO SITS ON THE BENCH?</span><button aria-label="Close">✕</button></div><div class="gr">' + list.map((c) => '<button data-t="' + c.type + '" class="' + (c.on ? 'on' : '') + '"><img alt="" loading="lazy" src="' + c.pic + '">' + esc(c.name) + '<small>' + esc(c.sub) + '<br>' + esc(c.far) + '</small></button>').join('') + '</div></div>';
      picker.classList.remove('hidden');
    },
    closePicker(quiet) { if (picker.classList.contains('hidden')) return; picker.classList.add('hidden'); picker.innerHTML = ''; if (!quiet) ctx.sfx.deselect(); },
    picking: () => !picker.classList.contains('hidden'),
    // v: null | { cost, off: short reason | null, open, name, share, rows: [{id, name, pic, sub, hp, max}] }
    sub(v) {
      btn.classList.toggle('hidden', !v); panel.classList.toggle('hidden', !(v && v.open));
      if (!v) return;
      btn.disabled = !!v.off; btn.classList.toggle('on', !!v.open);
      const t = 'SUB<small>' + (v.off || v.cost + ' AP') + '</small>'; if (btn.innerHTML !== t) btn.innerHTML = t;
      if (v.open) shownSub = set(panel, '<div class="tp"><h4>SUB OUT ' + esc(v.name.toUpperCase()) + '</h4><button aria-label="Close">✕</button></div><p><b>' + v.cost + ' AP.</b> Whoever comes in has the same share of health (' + v.share + '%) and can\'t act until your next turn.</p>' +
        v.rows.map((r) => '<button class="rw" data-id="' + r.id + '"><img alt="" src="' + r.pic + '"><span>' + esc(r.name) + '<small>' + esc(r.sub) + '</small></span><em>' + r.hp + '/' + r.max + ' HP</em></button>').join(''), shownSub);
    },
    subOpen: () => !panel.classList.contains('hidden')
  };
  return api;
}
