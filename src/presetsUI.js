// Capsule Coliseum: the page with the team presets (`#ready`), opened from Edit Team: the player's own (save, rename, delete) and the
// ready-made ones from presets.js. One card per team; a tap unfolds its tips and USE THIS TEAM.
import { PRESETS, PRESET_IDS, MINE_MAX } from './presets.js';
import { DEMO_LOCK } from './demo.js';

const css = `
#btnReady{width:100%;min-height:50px;margin:10px 0 0;padding:6px 12px;display:flex;align-items:center;gap:10px;text-align:left;letter-spacing:.05em}
#btnReady b{display:block;font-size:13px}#btnReady small{display:block;margin-top:1px;font-size:11.5px;letter-spacing:0;font-weight:700;color:#a9bdd8;text-transform:none}#btnReady i{margin-left:auto;font-style:normal;font-size:22px;line-height:1}
#ready .sheet{text-align:left}#ready .rdTop{display:flex;align-items:center;gap:10px;position:sticky;top:0;z-index:2;margin:0 -18px;padding:10px 18px;background:#0b1628;border-bottom:1px solid #1d3352}#ready .sheet{padding:0 18px 18px}
#ready .rdTop button{flex:none;width:44px;height:44px;border-radius:12px;font-size:30px;line-height:1;padding:0 0 4px;font-weight:900}#ready .rdTop .logo{font-size:21px;line-height:1.05;text-align:left}#ready .rdTop .logo-kicker{font-size:9px;text-align:left}
#rdList{display:grid;gap:9px;margin:12px 0}
.rdC{border-radius:14px;border:1.5px solid #2a4a6d;background:#0b1a30;overflow:hidden;align-self:start}.rdC.open{border-color:#e5b85b}
html .rdC button.rdH{display:block;width:100%;padding:10px 12px;text-align:left;background:none!important;border:0!important;box-shadow:none!important;color:#e8f1ff;letter-spacing:0;text-transform:none}
.rdN{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:900}.rdN em{margin-left:auto;font-style:normal;font-size:10px;letter-spacing:.1em;color:#9fe3b1}.rdN em.lk{color:#ffd36b}
.rdW{display:block;margin:2px 0 8px;font-size:12.5px;font-weight:600;color:#b4c6de}
.rdF{display:flex;gap:5px}.rdF span{flex:0 1 46px;min-width:0;aspect-ratio:1;border-radius:10px;overflow:hidden;background:#12233c}.rdF span.c{border-radius:50%;border:2px solid #e5b85b;box-sizing:border-box;margin-right:4px}.rdF span.w{border-color:#e5b85b}
.rdF img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}.rdC.lock .rdF img{filter:brightness(0);opacity:.65}
.rdB{padding:0 12px 12px;color:#dfe8f6;font-size:13.5px;line-height:1.42}.rdB p{margin:0 0 8px;font-size:12px;color:#9fb4d0}.rdB ol{margin:0 0 12px;padding:0 0 0 20px}.rdB li{margin:0 0 7px}.rdB li::marker{color:#ffd36b;font-weight:900}.rdB button{width:100%;min-height:48px}
#ready .rdS{margin:14px 2px 8px;font-size:10px;letter-spacing:.16em;font-weight:900;color:#8fa7c5}#rdMine{display:grid;gap:9px}.rdR{display:flex;gap:8px;margin-top:8px}html .rdR button{flex:1;min-height:44px;font-size:12px;padding:0 8px}.rdR button.sure{border-color:#e0606a;color:#ffb3b3}
#rdSave{width:100%;min-height:48px;font-size:13px;margin-top:9px}#rdForm{display:flex;gap:8px;margin-top:9px}#rdForm input{flex:1;min-width:0;min-height:46px;box-sizing:border-box;font-size:16px;padding:8px 12px;border-radius:12px;border:1px solid #5aa9ff;background:#07101e;color:#e8f1ff;outline:none}#rdForm button{flex:none;min-height:46px;padding:0 18px}
#rdBack{width:100%;min-height:46px;font-size:12px}
@media (min-width:720px){#ready .sheet{width:min(780px,100%)}#rdList,#rdMine{grid-template-columns:1fr 1fr}}`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ctx: { sfx, covered(): somebody's full card lies on top, size(), on(): id in use | null, open(id): not locked, pic(type, locked), face(cmd, locked), nameOf(type), cmdName(id), use(id), canGoBack(), goBack(),
//        get(id): the team, squad(id, size), mine(): the player's own, full(): the squad in Edit Team is complete, save(name, id?) -> id | null, drop(id), changed() }
export function initPresetsUI(ctx) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const { sfx } = ctx, $ = (id) => document.getElementById(id);
  const btn = document.createElement('button'); btn.id = 'btnReady'; document.querySelector('#team .thead').after(btn);
  const box = document.createElement('div'); box.id = 'ready'; box.className = 'overlay hidden'; $('team').after(box);
  box.innerHTML = '<div class="sheet panel"><div class="rdTop"><button id="rdClose" aria-label="Back to your team">‹</button><div><div class="logo-kicker" id="rdKick"></div><div class="logo">TEAM PRESETS</div></div></div><div id="rdMineBox"></div><div class="rdS">READY-MADE, WITH 3 TIPS EACH</div><div id="rdList"></div><button id="rdBack">PUT MY OLD TEAM BACK</button></div>';
  let unfolded = null, naming = null, sure = null;   // naming: 'new' or the id being renamed, sure: DELETE was tapped once

  function paintButton(show, on) {
    btn.classList.toggle('hidden', !show); $('btnReady2').classList.toggle('off', !show); if (!show) return;
    const n = PRESET_IDS.filter(ctx.open).length;
    btn.innerHTML = '<span><b>' + (on ? esc(ctx.get(on).name.toUpperCase()) : 'TEAM PRESETS') + '</b><small>' + (on ? 'You\'re using this team.' + (PRESETS[on] ? ' Tap for its 3 tips.' : '') : n + ' teams to try with tips, or save your own.') + '</small></span><i>›</i>';
  }
  const form = (name) => '<form id="rdForm"><input id="rdName" value="' + esc(name) + '" placeholder="Name your team" autocomplete="off" spellcheck="false" enterkeyhint="done"><button class="primary" type="submit">SAVE</button></form>';
  function mineBox() {
    const l = ctx.mine(), here = ctx.on();
    return '<div class="rdS">YOUR OWN' + (l.length ? ' · ' + l.length + ' OF ' + MINE_MAX : '') + '</div><div id="rdMine">' + l.map((t) => card(t.id)).join('') + '</div>' +
      (naming === 'new' ? form('') : l.length >= MINE_MAX || l.some((t) => t.id === here) ? '' : '<button id="rdSave">' + (ctx.full() ? '＋ SAVE MY TEAM AS IT IS' : 'FILL YOUR SQUAD TO SAVE IT') + '</button>');
  }
  function card(id) {
    const p = ctx.get(id), free = ctx.open(id), on = ctx.on() === id, open = free && unfolded === id, team = ctx.squad(id, ctx.size());
    return '<div class="rdC' + (open ? ' open' : '') + (free ? '' : ' lock') + '" data-id="' + id + '"><button class="rdH" aria-expanded="' + open + '"><span class="rdN">' + esc(p.name) + (on ? '<em>IN USE</em>' : free ? '' : '<em class="lk">' + DEMO_LOCK.toUpperCase() + '</em>') + '</span>' + (p.word ? '<span class="rdW">' + esc(p.word) + '</span>' : '<span class="rdW"></span>') +
      '<span class="rdF"><span class="c"><img alt="' + esc(ctx.cmdName(p.cmd)) + '" src="' + esc(ctx.face(p.cmd, !free)) + '"></span>' + team.map((t) => '<span' + (free ? ' data-type="' + t + '"' : '') + '><img alt="' + esc(free ? ctx.nameOf(t) : 'Locked') + '" src="' + esc(ctx.pic(t, !free)) + '"></span>').join('') + '</span></button>' +
      (open ? '<div class="rdB"><p><b>' + esc(ctx.cmdName(p.cmd)) + '</b> leads ' + esc(team.map(ctx.nameOf).join(', ').replace(/, ([^,]*)$/, ' and $1')) + '.</p>' + (p.tips ? '<ol>' + p.tips.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ol>' : '') + (on ? '' : '<button class="primary rdUse">USE THIS TEAM</button>') + (p.tips ? '' : naming === id ? form(p.name) : '<div class="rdR"><button class="rdRen">RENAME</button><button class="rdDel' + (sure === id ? ' sure">SURE? DELETE' : '">DELETE') + '</button></div>') + '</div>' : '') + '</div>';
  }
  function paint() {
    const n = ctx.size(); $('rdKick').textContent = 'FOR YOUR ' + n + 'V' + n + ' FIGHTS';
    $('rdMineBox').innerHTML = mineBox(); $('rdList').innerHTML = PRESET_IDS.slice().sort((a, b) => ctx.open(b) - ctx.open(a)).map(card).join(''); $('rdBack').classList.toggle('hidden', !ctx.canGoBack());
  }
  function open() { naming = sure = null; unfolded = ctx.on() || PRESET_IDS.find(ctx.open); paint(); box.classList.remove('hidden'); box.querySelector('.sheet').scrollTop = 0; }
  function close() { box.classList.add('hidden'); }
  for (const b of [btn, $('btnReady2')]) b.addEventListener('click', () => { sfx.select(); open(); });
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'rdClose') { sfx.deselect(); close(); return; }
    if (b.id === 'rdBack') { sfx.select(); close(); ctx.goBack(); return; }
    if (b.type === 'submit' && b.form) return;
    if (b.id === 'rdSave') { if (!ctx.full()) { sfx.error(); return; } sfx.select(); naming = 'new'; paint(); $('rdName').focus(); return; }
    const id = b.closest('.rdC').dataset.id;
    if (b.classList.contains('rdRen')) { sfx.select(); naming = id; sure = null; paint(); $('rdName').focus(); return; }
    if (b.classList.contains('rdDel')) { if (sure !== id) { sfx.select(); sure = id; paint(); return; } sfx.deselect(); ctx.drop(id); sure = unfolded = null; ctx.changed(); paint(); return; }
    if (!ctx.open(id)) { sfx.error(); return; }
    sfx.select();
    if (b.classList.contains('rdUse')) { close(); ctx.use(id); return; }
    unfolded = unfolded === id ? null : id; naming = sure = null; paint();
    const h = box.querySelector('.rdC[data-id="' + id + '"] .rdH'); h.focus({ preventScroll: true }); h.parentNode.scrollIntoView({ block: 'nearest' });
  });
  box.addEventListener('submit', (e) => {
    e.preventDefault(); const id = ctx.save($('rdName').value, naming === 'new' ? null : naming); if (!id) { sfx.error(); return; }
    $('rdName').blur(); sfx.select(); naming = null; unfolded = id; ctx.changed(); paint();
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ctx.covered() && !box.classList.contains('hidden')) { e.preventDefault(); e.stopImmediatePropagation(); sfx.deselect(); close(); } }, true);
  return { paintButton, open, close };
}
