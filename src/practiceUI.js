// Practice mode panel (v2.69): a small PRACTICE pill under the top bar that unfolds into one sheet with every setting,
// plus the "add a character" picker. Built from JS, no index.html markup. All decisions live in main.js (ctx).
import { WIDE_MQ } from './wideLayout.js';

const CSS = `
#prBtn{position:fixed;right:calc(10px + var(--sar,0px));top:calc(64px + var(--sat,0px));z-index:7;min-height:44px;padding:0 13px;border-radius:19px;border:1.5px solid #ffc23a;background:#2a1d08f0;color:#ffe2a0;font:900 11.5px system-ui,-apple-system,sans-serif;letter-spacing:.08em;box-shadow:0 4px 14px #0008;touch-action:manipulation}
#prBtn.done{background:#1f7a4a;border-color:#5df0a0;color:#eafff2}
#prPanel{position:fixed;left:calc(8px + var(--sal,0px));right:calc(8px + var(--sar,0px));bottom:calc(8px + var(--sab,0px));z-index:13;max-height:50dvh;max-width:560px;margin:0 auto;display:flex;flex-direction:column;border-radius:16px;background:#0b1424;border:1.5px solid #ffc23a88;box-shadow:0 -6px 34px #000b;color:#e8f2ff;font-family:system-ui,-apple-system,sans-serif}
#prPanel .ph{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid #ffffff1c}
#prPanel .ph b{flex:1;font-size:13px;letter-spacing:.16em;color:#ffd36b}
#prPanel .pb{overflow-y:auto;-webkit-overflow-scrolling:touch;padding:2px 12px 12px}
#prPanel h4{margin:13px 0 6px;font-size:10.5px;letter-spacing:.18em;color:#9fb4cf;font-weight:900}
#prPanel button,#prPick button{min-height:44px;padding:0 10px;font-size:12px;border:1px solid #34557c;background:#12233c;color:#e8f2ff;border-radius:11px;box-shadow:none}
#prPanel button:disabled{opacity:.4}
#prPanel .g2{display:grid;grid-template-columns:1fr 1fr;gap:7px}
#prPanel .g3{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
#prPanel .tg{display:flex;align-items:center;gap:8px;text-align:left;min-height:50px}
#prPanel .tg span{flex:1;min-width:0;line-height:1.2}
#prPanel .tg small{margin-top:2px;font-size:10px;letter-spacing:0;color:#9fb4cf;font-weight:600}
#prPanel .tg i{flex:none;font-style:normal;font-size:10.5px;font-weight:900;color:#8ea3c0}
#prPanel .tg.on{background:#14432d;border-color:#5df0a0}#prPanel .tg.on i{color:#8dffc0}
#prPanel button.on{background:#1b6fb6;border-color:#7fc8ff}
#prPanel button.red{border-color:#c94b60;color:#ffc3cc}
#prPanel .ln{display:flex;align-items:center;gap:9px;min-height:44px;font-size:12.5px;font-weight:800}
#prPanel .ln>span{flex:none;width:86px;line-height:1.2}
#prPanel .ln input[type=range]{flex:1;min-width:0;height:34px;accent-color:#ffc23a}
#prPanel .ln output{flex:none;width:62px;text-align:right;font-variant-numeric:tabular-nums;color:#ffe2a0}
#prPanel .ln select{flex:1;min-width:0;min-height:44px;font:800 16px system-ui,-apple-system,sans-serif;border-radius:11px;border:1px solid #34557c;background:#12233c;color:#e8f2ff;padding:0 8px}
#prPick{position:fixed;inset:0;z-index:24;display:flex;align-items:center;justify-content:center;background:#05070cdd;padding:calc(12px + var(--sat,0px)) 12px calc(12px + var(--sab,0px))}
#prPick .box{width:min(620px,100%);max-height:100%;display:flex;flex-direction:column;border-radius:16px;background:#0d1626;border:1.5px solid #ffc23a88;color:#e8f2ff;font-family:system-ui,-apple-system,sans-serif}
#prPick .ph{display:flex;gap:8px;align-items:center;padding:10px 12px}
#prPick input{flex:1;min-width:0;min-height:44px;border-radius:11px;border:1px solid #34557c;background:#07101e;color:#fff;font-size:16px;padding:0 12px}
#prPick .gr{overflow-y:auto;-webkit-overflow-scrolling:touch;display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px;padding:2px 12px 14px}
#prPick .gr button{padding:6px 4px;min-height:104px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:4px;font-size:11px;line-height:1.15;letter-spacing:0}
#prPick .gr img{width:64px;height:64px;object-fit:cover;border-radius:10px;background:#07101e;pointer-events:none}
#prBtn.hidden,#prPanel.hidden,#prPick.hidden,#prPick .gr button.hidden{display:none}
body.tmOn #prBtn,body.tmOn #prPanel,body.ufOn #prBtn,body.ufOn #prPanel,body.exploring #prBtn,body.exploring #prPanel{display:none}
body:has(#setPanel:not(.hidden)) #prBtn{visibility:hidden}
body.prOpen #dock,body.prOpen #btnDanger,body.prOpen #ultBtn,body.prOpen #jumpBtn,body.prOpen #hint{visibility:hidden}
@media (orientation:landscape) and (max-height:540px){#prBtn{top:calc(52px + var(--sat,0px))}#prPanel{left:auto;width:min(360px,48vw);margin:0;max-height:none;top:calc(52px + var(--sat,0px))}}
@media ${WIDE_MQ}{#prBtn{right:var(--sR);top:calc(var(--sT) + 62px)}#prPanel{left:auto;right:var(--sR);bottom:var(--sB);top:calc(var(--sT) + 62px);width:380px;margin:0;max-height:none}}
@media (min-width:1600px) and (min-height:900px){#prBtn,#prPanel{zoom:1.2}}
`;

// ctx: { opts, status(), set(key, value), act(name, arg), roster(), thumb(type), onShow(open), sfx }
export function initPracticeUI(ctx) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = (tag, id, html = '') => { const e = document.createElement(tag); e.id = id; e.className = 'hidden'; e.innerHTML = html; document.body.appendChild(e); return e; };
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const btn = el('button', 'prBtn', '🛠 PRACTICE');
  const tg = (k, name, sub) => '<button class="tg" data-t="' + k + '"><span>' + name + '<small>' + sub + '</small></span><i></i></button>';
  const act = (name, label, cls = '') => '<button data-a="' + name + '" class="' + cls + '">' + label + '</button>';
  const range = (id, label, min, max, step) => '<div class="ln"><span>' + label + '</span><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" aria-label="' + label + '"><output id="' + id + 'V"></output></div>';
  const pick = (id, label) => '<div class="ln"><span>' + label + '</span><select id="' + id + '" aria-label="' + label + '"></select></div>';
  const panel = el('div', 'prPanel', '<div class="ph"><b>PRACTICE</b><button id="prFold">▾ HIDE</button></div><div class="pb">' +
    '<div class="g2" style="margin-top:10px">' +
    tg('free', 'Free roam', 'No turns, endless AP') + tg('foe', 'Enemy acts', 'It plays when you skip a turn') +
    tg('noKo', 'No KOs', 'Hits heal right back') + tg('ult', 'ULT ready', 'Use it again and again') + '</div>' +
    '<div class="g2" style="margin-top:7px">' + act('skip', 'SKIP TURN') + act('heal', 'HEAL EVERYONE') + '</div>' +
    '<h4 id="prWho"></h4><div id="prPiece">' + range('prHp', 'HP', 1, 100, 1) + '<div class="g2">' + act('move', 'PUT ANYWHERE') + act('remove', 'REMOVE', 'red') + '</div></div>' +
    '<h4>CHARACTERS</h4><div class="g2">' + act('addMine', '+ ADD TO YOURS') + act('addFoe', '+ ADD AN ENEMY') + '</div>' +
    pick('prCmdP', 'Your commander') + pick('prCmdE', 'Enemy commander') +
    '<h4>BATTLEFIELD</h4>' + pick('prMap', 'Map') + act('reset', 'PUT EVERYONE BACK AT THE START') +
    '<h4>FINE TUNING</h4>' + range('prUltP', 'Your ULT', 0, 100, 5) + range('prUltE', 'Enemy ULT', 0, 100, 5) + range('prApP', 'Your AP', 1, 20, 1) + range('prApE', 'Enemy AP', 1, 20, 1) +
    '<div class="g3" id="prLv"><button data-l="easy">EASY</button><button data-l="normal">NORMAL</button><button data-l="hard">HARD</button></div></div>');
  const picker = el('div', 'prPick', '<div class="box"><div class="ph"><input id="prFind" type="search" placeholder="Search characters…" autocomplete="off" autocapitalize="off" spellcheck="false"><button id="prPickX">CLOSE</button></div><div class="gr"></div></div>');
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Practice settings');
  const $ = (id) => document.getElementById(id);

  let open = false, side = 'player', token = 0;
  const setOpen = (on) => { open = !!on; sync(); };
  let shown = false;
  btn.addEventListener('click', () => { ctx.sfx.select(); if (ctx.status() && ctx.status().tool) ctx.act('done'); else setOpen(!open); });
  $('prFold').addEventListener('click', () => { ctx.sfx.tick(); setOpen(false); });
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.t) { ctx.sfx.select(); ctx.set(b.dataset.t, !ctx.opts()[b.dataset.t]); }
    else if (b.dataset.l) { ctx.sfx.select(); ctx.set('level', b.dataset.l); }
    else if (b.dataset.a === 'addMine' || b.dataset.a === 'addFoe') { ctx.sfx.select(); showPicker(b.dataset.a === 'addMine' ? 'player' : 'enemy'); }
    else if (b.dataset.a) { ctx.sfx.select(); if (b.dataset.a === 'move') open = false; ctx.act(b.dataset.a); }
  });
  const live = { prHp: 'hp', prUltP: 'ultP', prUltE: 'ultE', prApP: 'apP', prApE: 'apE' };
  for (const [id, name] of Object.entries(live)) $(id).addEventListener('input', () => ctx.act(name, +$(id).value));
  for (const [id, name] of [['prCmdP', 'cmdP'], ['prCmdE', 'cmdE'], ['prMap', 'map']]) $(id).addEventListener('change', () => { ctx.sfx.select(); ctx.act(name, $(id).value); });

  async function showPicker(team) {
    side = team; const my = ++token, gr = picker.querySelector('.gr');
    gr.innerHTML = ctx.roster().map((r) => '<button data-type="' + r.type + '" data-s="' + esc(r.name.toLowerCase()) + '"><img alt=""><span>' + esc(r.name) + '</span></button>').join('');
    $('prFind').value = ''; picker.classList.remove('hidden');
    let n = 0;
    for (const b of [...gr.children]) {   // pictures a few at a time so the list opens at once
      if (my !== token || picker.classList.contains('hidden')) return;
      b.firstChild.src = ctx.thumb(b.dataset.type);
      if (++n % 4 === 0) await new Promise((ok) => setTimeout(ok, 0));
    }
  }
  const closePicker = () => { token++; picker.classList.add('hidden'); };
  $('prPickX').addEventListener('click', () => { ctx.sfx.tick(); closePicker(); });
  $('prFind').addEventListener('input', () => { const q = $('prFind').value.trim().toLowerCase(); for (const b of picker.querySelectorAll('.gr button')) b.classList.toggle('hidden', !b.dataset.s.includes(q)); });
  picker.addEventListener('click', (e) => {
    if (e.target === picker) { closePicker(); return; }
    const b = e.target.closest('[data-type]'); if (!b) return;
    ctx.sfx.select(); closePicker(); open = false; ctx.act('add', { type: b.dataset.type, team: side });
  });

  const val = (id, v, text, max) => { const i = $(id); if (max != null) i.max = String(max); if (document.activeElement !== i || +i.value !== v) i.value = String(v); $(id + 'V').textContent = text; };
  const fillSelect = (id, list, v) => {
    const s = $(id), sig = JSON.stringify(list);
    if (s.dataset.sig !== sig) { s.dataset.sig = sig; s.innerHTML = list.map(([k, n]) => '<option value="' + k + '">' + esc(n) + '</option>').join(''); }
    if (s.value !== v) s.value = v;
  };
  // Called on every UI refresh; cheap while the panel is folded.
  function sync() {
    const s = ctx.status();
    btn.classList.toggle('hidden', !s || (open && !s.tool)); if (!s) { open = false; if (!picker.classList.contains('hidden')) closePicker(); }
    const show = !!s && open && !s.tool;
    panel.classList.toggle('hidden', !show); document.body.classList.toggle('prOpen', show);
    if (show !== shown) { shown = show; ctx.onShow(show); }   // the camera makes room
    if (!s) return;
    btn.textContent = s.tool ? '✓ DONE' : '🛠 PRACTICE'; btn.classList.toggle('done', !!s.tool);
    if (!show) return;
    const o = ctx.opts();
    for (const b of panel.querySelectorAll('[data-t]')) { const on = !!o[b.dataset.t]; b.classList.toggle('on', on); b.querySelector('i').textContent = on ? 'ON' : 'OFF'; b.setAttribute('aria-pressed', String(on)); }
    for (const b of panel.querySelectorAll('[data-l]')) b.classList.toggle('on', b.dataset.l === o.level);
    const p = s.piece;
    $('prWho').textContent = p ? 'PICKED: ' + p.name.toUpperCase() + (p.team === 'enemy' ? ' (ENEMY)' : '') : 'TAP ANY PIECE TO EDIT IT';
    $('prPiece').classList.toggle('hidden', !p); $('prPiece').style.display = p ? '' : 'none';
    if (p) { val('prHp', p.hp, p.hp + ' / ' + p.maxHp, p.maxHp); panel.querySelector('[data-a=remove]').disabled = !p.canRemove; }
    for (const a of ['skip', 'heal', 'reset', 'addMine', 'addFoe', 'move']) panel.querySelector('[data-a=' + a + ']').disabled = s.busy;
    for (const id of ['prCmdP', 'prCmdE', 'prMap', 'prHp', 'prUltP', 'prUltE', 'prApP', 'prApE']) $(id).disabled = s.busy;
    if (s.busy) panel.querySelector('[data-a=remove]').disabled = true;
    fillSelect('prCmdP', s.cmds, s.cmdP); fillSelect('prCmdE', s.cmds, s.cmdE); fillSelect('prMap', s.maps, s.map);
    val('prUltP', s.ultP, s.ultP + '%'); val('prUltE', s.ultE, s.ultE + '%');
    val('prApP', s.apP, o.free ? '∞' : String(s.apP)); val('prApE', s.apE, String(s.apE));
  }
  return { sync, setOpen, get open() { return open; }, picking: () => !picker.classList.contains('hidden'), closePicker };
}
