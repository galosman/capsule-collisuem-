// Commander UI (v2.12): the gold ULT button with its meter, the ULT panel (describe / pick a row /
// pick a fallen monster / USE) and the Choose Commander screen. Markup + CSS are built here.
import { COMMANDERS, COMMANDER_IDS, ultCharge, ultCooldown, ultUses, ultSpeed, usesText, CMD } from './commanders.js';
import { portraitEntry } from './commanderPortraits.js';
import { MONSTER_ULTS } from './monsterUlts.js';
import { DOMES_CONFIG } from './domes.js';
import { DEMO_LOCK } from './demo.js';
import { rewardsFor, rewardSkin, FIELD_LEVEL, XP, MAX_LEVEL, rewardReady, rewardUnit, rewardLabel } from './progress.js';
import { skinOf } from './skins.js';
import { MISSIONS, originOpen } from './campaign.js';
import { canField, advisorsFor, fieldUlt, FIELD, FIELD_UNITS } from './fieldCommanders.js';

const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `
#ultBtn{position:fixed;left:calc(10px + var(--sal,0px));bottom:calc(var(--ultB,96px));z-index:7;width:64px;height:64px;padding:0;border-radius:50%;border:0;
  background:conic-gradient(#ffc23a calc(var(--m,0)*1%),#2a2f3d 0);display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px #0008}
#ultBtn i{position:absolute;inset:5px;border-radius:50%;background:#101828;display:flex;flex-direction:column;align-items:center;justify-content:center;font-style:normal}
#ultBtn b{font-size:13px;font-weight:900;letter-spacing:.1em;color:#ffe7a6}#ultBtn small{font-size:9.5px;color:#a9b6c9;font-weight:800}
#ultBtn.ready{animation:ultPulse 1.1s ease-in-out infinite}#ultBtn.ready i{background:linear-gradient(#ffcf4d,#e0a21a)}#ultBtn.ready b,#ultBtn.ready small{color:#1d1400}
#ultBtn.used{opacity:.45}#ultBtn.used i{background:#161b24}
@keyframes ultPulse{0%,100%{box-shadow:0 0 0 0 #ffc23a99,0 4px 14px #0008}50%{box-shadow:0 0 0 10px #ffc23a00,0 4px 14px #0008}}
#ultPanel{position:fixed;left:8px;right:8px;bottom:calc(var(--ultB,96px) + 72px);z-index:8;max-width:420px;margin:0 auto;padding:12px 14px;text-align:left}
#ultPanel h4{margin:0;font-size:15px;letter-spacing:.08em;color:#ffd75a}#ultPanel .who{font-size:10.5px;letter-spacing:.12em;color:#a9c4e6;font-weight:900}
#ultPanel p{font-size:12.5px;line-height:1.45;margin:6px 0 8px;color:#d5e2f4}#ultPanel .pick{font-size:12px;font-weight:800;color:#ffe7a6;margin-bottom:8px}
#ultPanel .row{display:flex;gap:8px}#ultPanel .row button{flex:1}
#ultPanel .fallen{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}#ultPanel .fallen button{width:64px;padding:2px;border-radius:10px;font-size:9px}
#ultPanel .fallen img{width:56px;height:56px;object-fit:contain;display:block}#ultPanel .fallen button.on{outline:3px solid #ffc23a;outline-offset:-2px}
body.tmOn #ultBtn,body.tmOn #ultPanel{display:none}
#ultPanel .rwRow{display:flex;gap:5px;flex-wrap:wrap;margin:6px 0}#ultPanel .rwRow button{flex:1 1 0;min-width:44px;padding:7px 2px;font-size:10.5px;font-weight:900}
#ultPanel .rwRow button.on{background:linear-gradient(#ffcf4d,#e0a21a);color:#1d1400}
#ultPanel .rwEl.Fire{color:#ff8a6a}#ultPanel .rwEl.Water{color:#7cc8ff}#ultPanel .rwEl.Wood{color:#8fe09a}#ultPanel .rwEl.Light{color:#ffe08a}#ultPanel .rwEl.Dark{color:#c6a8ff}#ultPanel .rwEl.on{color:#1d1400}
@media (max-height:520px) and (orientation:landscape){#ultPanel{left:auto;right:calc(8px + var(--sar,0px));top:58px;bottom:auto;width:300px;max-width:300px;margin:0;padding:10px 12px}#ultPanel:has(.ultList){width:350px;max-width:350px}#ultPanel p{display:none}#ultPanel .ultList{max-height:calc(100vh - 150px)}#ultPanel .ultRow{min-height:42px}}
/* v2.209 while a ULT is aimed (body.ultAim) the panel is one slim bar at the very bottom: name + what it would do, everybody it can go on as portraits, USE. The other buttons step aside. */
#ultPanel .aimTop{display:flex;align-items:center;gap:8px}#ultPanel .aimTop button{flex:none;min-width:44px;min-height:44px;padding:0 8px;font-size:12px;font-weight:900}#ultPanel .aimTop .tx{flex:1;min-width:0}
#ultPanel .aimTop h4{font-size:12.5px;line-height:1.15;overflow-wrap:anywhere}#ultPanel .aimTop .pick{margin:2px 0 0;font-size:11.5px;line-height:1.25;font-weight:700}
#ultPanel .aimLow{display:flex;gap:8px;margin-top:7px;align-items:stretch}#ultPanel .aimLow #ultUse{flex:1 0 92px;min-height:48px;padding:0 8px;font-size:13px}#ultPanel .aimLow:has(.aimPics) #ultUse{flex:none;width:92px}
#ultPanel .aimPics{flex:1;min-width:0;display:flex;gap:6px;overflow-x:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;scrollbar-width:none;padding:3px}#ultPanel .aimPics::-webkit-scrollbar{display:none}
#ultPanel .aimPics button{position:relative;flex:none;width:54px;min-height:0;padding:2px 2px 3px;border-radius:10px;touch-action:manipulation}#ultPanel .aimPics img{display:block;width:40px;height:40px;margin:0 auto;object-fit:contain;border-radius:7px;pointer-events:none}
#ultPanel .aimPics b{display:block;font-size:9px;line-height:1.2;font-weight:800;letter-spacing:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}#ultPanel .aimPics s{display:block;height:4px;margin-top:2px;border-radius:3px;background:#8886;overflow:hidden;pointer-events:none}
#ultPanel .aimPics s i{display:block;height:100%;background:#3f8cff}#ultPanel .aimPics .e s i{background:#e8344c}#ultPanel .aimPics em{position:absolute;right:1px;top:1px;min-width:19px;padding:1px 3px;border-radius:9px;background:#b3261e;color:#fff!important;font:900 10.5px system-ui,sans-serif;pointer-events:none}
#ultPanel .aimPics button.on{outline:3px solid #ffc23a;outline-offset:-1px;background:linear-gradient(#ffe7a0,#efc04c)!important;color:#1d1400}#ultPanel .aimOpt{display:none;margin-top:6px}#ultPanel.opts .aimOpt{display:block}
@media (max-width:899px) and (orientation:portrait){body.ultAim #ultPanel{bottom:calc(8px + var(--sab,0px));padding:8px 9px}}
@media (max-height:520px) and (orientation:landscape){body.ultAim #ultPanel{padding:8px 9px}}
@media not all and (min-width:900px) and (min-height:600px){body.ultAim :is(#ticker,#dock,#card,#preview,#ultBtn,#jumpBtn,#btnAuto,#hint:not(.coach)){visibility:hidden!important}body.ultAim.gp #hint{visibility:visible!important}body.ultAim #hint{bottom:calc(158px + var(--sab,0px))!important}}
body.looking :is(#hud,#ultBtn,#jumpBtn,#btnAuto,#btnDanger,#rivalChip,#say,#circleArrow){visibility:hidden!important}
#lookPill{display:none;position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + var(--sab,0px));z-index:9;min-height:48px;padding:6px 18px;border-radius:14px;border:2px solid #1b1814;background:#f3ead8f2;color:#1b1814;font:700 12px system-ui,-apple-system,sans-serif;white-space:nowrap}#lookPill b{display:block;font-size:14px;letter-spacing:.06em}body.looking #lookPill{display:block}
.cmOv{z-index:30}.cmList{display:flex;flex-direction:column;gap:10px;margin-top:10px}
.cmCard{display:flex;gap:10px;text-align:left;padding:10px;border-radius:14px;border:1.5px solid #ffffff1c;background:#0c1a2e;align-items:flex-start;cursor:pointer}
.cmCard.on{border-color:#ffc23a;box-shadow:0 0 0 2px #ffc23a55}.cmCard.lk{opacity:.55}
.cmPic{width:84px;height:84px;flex:none;border-radius:12px;background:#08111d;object-fit:contain}
.cmPic.px{image-rendering:pixelated;image-rendering:crisp-edges}.cmPic.ph{object-fit:cover}
.cmTxt{min-width:0;font-size:11.5px;line-height:1.4;color:#c6d5e9}.cmTxt b.n{display:block;font-size:15px;letter-spacing:.08em;color:#eef4ff}
.cmTxt .d{font-size:10px;letter-spacing:.12em;font-weight:900}.cmTxt .t{display:block;margin-top:5px}.cmTxt .t em{font-style:normal;font-weight:900}
.cmHp{display:flex;align-items:center;gap:7px;margin-top:4px}.cmHp b{flex:none;width:46px;font-size:11px;color:#eef4ff}.cmHp i{flex:1;max-width:150px;height:6px;border-radius:3px;background:#ffffff1c;overflow:hidden}.cmHp u{display:block;height:100%;border-radius:3px;background:#5fd08a}
.cmTxt .lock{display:block;margin-top:6px;font-weight:900;color:#f4c66a}
.cmSrc{margin-top:10px;padding:10px;border-radius:14px;background:#0c1a2e;border:1.5px solid #ffffff1c;text-align:left;font-size:11.5px;line-height:1.4;color:#c6d5e9}
#ultPanel .ultList{display:flex;flex-direction:column;gap:5px;margin-top:7px;max-height:46vh;overflow-y:auto}
#ultPanel .ultRow{flex:none;display:flex;align-items:center;gap:9px;width:100%;min-height:44px;padding:2px 10px 2px 4px;text-align:left}#ultPanel .ultRow[disabled]{opacity:.5}
#ultPanel .ultRow img{width:36px;height:36px;flex:none;border-radius:8px;object-fit:cover}#ultPanel .ultTop{display:flex;align-items:center;justify-content:space-between}#ultPanel .ultTop button{width:44px;min-height:40px;padding:0}#ultPanel .ultRow i{font-style:normal;font-weight:700;font-size:10px;letter-spacing:0;opacity:.75;margin-left:6px;white-space:nowrap}#ultPanel .ultRow span{flex:1;min-width:0}#ultPanel .ultRow b{display:block;font-size:12.5px;letter-spacing:.05em}
#ultBtn small{letter-spacing:-.02em}#ultPanel .ultRow.on{background:linear-gradient(#5a4310,#3a2a08);box-shadow:0 0 0 2px #ffc23a,0 0 14px #ffc23a88}#ultPanel .ultRow u{display:block;height:5px;margin-top:3px;border-radius:5px;background:#8884;overflow:hidden;text-decoration:none}#ultPanel .ultRow u s{display:block;height:100%;border-radius:5px;background:#e0a21a}
#ultPanel .ultRow small{display:block;font-size:10.5px;line-height:1.25;font-weight:600;letter-spacing:0;opacity:.85}#ultPanel .ultRow em{flex:none;font-style:normal;font-weight:900;font-size:10.5px}
.cmSrc .seg{display:flex;gap:6px;margin:6px 0}.cmSrc .seg button{flex:1;font-size:11px}.cmSrc .seg button.on{background:linear-gradient(#ffcf4d,#e0a21a);color:#1d1400}
.cmAdv{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:8px;margin-top:6px}.cmAdv>div{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 6px;border-radius:12px;background:#0f2238;border:1.5px solid #ffffff1c;cursor:pointer;text-align:center}
.cmAdv>div.on{border-color:#ffd75a;box-shadow:0 0 0 2px #ffd75a55}.cmAdv img{width:64px;height:64px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:2px solid #ffffff33}
.cmAdv b{color:#eef4ff;letter-spacing:.06em}.cmAdv small{color:#9fb4d0;font-size:10.5px}
.cmLv{display:flex;align-items:center;gap:7px;margin-top:4px;font-size:10px;font-weight:900;letter-spacing:.08em;color:#ffd75a}
.xpBar{flex:1;height:7px;border-radius:7px;background:#ffffff1c;overflow:hidden}.xpBar i{display:block;height:100%;border-radius:7px;background:linear-gradient(90deg,#e0a21a,#ffe08a)}
.cmLv small{font-size:10px;color:#9fb4d0;letter-spacing:0}
.cmRw{grid-column:1/-1;margin-top:0}.rwLine{display:flex;align-items:center;gap:9px;margin-top:8px;min-height:44px}
.rwLine .lv{flex:none;width:36px;margin:0;padding:0;font-weight:900;color:#ffd75a;font-size:11px}.rwLine img,.rwLine .q{flex:none;width:44px;height:44px;border-radius:10px;background:#0f2238;object-fit:contain}
.rwLine .q{display:grid;place-items:center;font-size:17px;color:#7f94b0}.rwLine img.ph{object-fit:cover}.rwLine .tx{flex:1;min-width:0;color:#eef4ff}.rwLine .tx small{display:block;color:#9fb4d0;font-size:10.5px}
.rwLine.lk img{filter:brightness(.6) saturate(.6)}.rwLine.lk .tx{color:#9fb4d0}.rwLine button{flex:none;min-width:74px;font-size:11px;padding:9px 8px}.rwLine button.on{background:linear-gradient(#ffcf4d,#e0a21a);color:#1d1400}
#resultXp{margin:4px 0 14px;padding:10px 12px;border-radius:14px;background:#0c1a2e;border:1.5px solid #ffc23a55;text-align:left;font-size:12px;color:#c6d5e9}
#resultXp .hd{display:flex;align-items:center;gap:10px}#resultXp .hd img{width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid #ffc23a}
#resultXp .hd b{color:#eef4ff;letter-spacing:.06em;font-size:14px}#resultXp .hd .g{margin-left:auto;font-weight:900;color:#ffd75a;font-size:15px;white-space:nowrap}
#resultXp .xpBar{display:block;flex:none;margin-top:8px;height:9px}#resultXp .xpBar i{transition:width .9s ease-out}
#resultXp .up{margin-top:9px;font-weight:900;letter-spacing:.1em;color:#ffd75a}#resultXp .nx{margin-top:7px;font-size:11px;color:#9fb4d0}
.cmSrc .mu{display:block;margin-top:4px}.cmSrc .mu em{font-style:normal;font-weight:900;color:#ffd75a}
#ultPanel .domeRow{display:flex;gap:6px;margin:8px 0}#ultPanel .domeRow button{flex:1 1 0;min-width:0;min-height:52px;padding:5px 2px;font-size:11px;font-weight:900;border-bottom:4px solid var(--dc)}#ultPanel .domeRow button small{display:block;font-size:10px;font-weight:700;opacity:.9}
#ultPanel .domeRow button.on{background:linear-gradient(#ffcf4d,#e0a21a);color:#1d1400}#ultPanel .domeRow button[disabled]{opacity:.45}#ultPanel .ultRow svg{width:36px;height:36px;flex:none}
#ultPanel .fallen button small{display:block;color:#ffd75a;font-weight:900;font-size:8px;letter-spacing:-.02em;overflow-wrap:anywhere}
`;

export function initCommanderUI(ctx) {
  const { profile, sfx, thumb } = ctx;
  const $ = (id) => document.getElementById(id);
  const click = () => { try { sfx.select(); } catch (e) { /* audio locked */ } };
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  // Portrait for a commander: Justin's pixel art if supplied, else a snapshot of the 3D model.
  const portrait = (id, size = 128) => { const e = portraitEntry(id); return e ? { src: e.src, px: e.pixel, photo: true } : { src: thumb('symbol', 'player', size, id), px: false, photo: false }; };

  /* ---------- ULT button + panel ---------- */
  const btn = document.createElement('button'); btn.id = 'ultBtn'; btn.className = 'hidden'; btn.setAttribute('aria-label', 'Ultimates');
  btn.innerHTML = '<i><b>ULT</b><small>0%</small></i>'; document.body.appendChild(btn);
  const panel = document.createElement('div'); panel.id = 'ultPanel'; panel.className = 'panel hidden'; document.body.appendChild(panel);
  // v2.130 one list for the whole team: pickKey = whose ULT is being aimed ('cmd' or a unit id), null = the list.
  let optOpen = false, open = false, pickKey = null, pickRow = null, pickUnit = null, pickTile = null, seen = '';
  // Rewrite the Quota (v2.33): square size, effect and element are kept between casts' panels.
  const pickArea = { x: null, z: null, size: 3, effect: 'element', el: 'Water' };
  const drop = () => { pickKey = pickRow = pickUnit = pickTile = null; pickArea.x = pickArea.z = null; };
  const close = () => { open = false; optOpen = false; drop(); panel.classList.add('hidden'); ctx.onMode(null); };
  const toList = () => { drop(); ctx.onMode(null); paint(); };
  // The left button of a ULT's own panel: back to the list, or out when there is no list.
  /* The slim bar while aiming: { s, name, text, opt: [label, html] the choices folded behind one button, tap(label) instead when
     there are only two, use: [words, ok], go() }. The portraits come from ctx.targets(): everybody this ULT can go on, a tap puts it there. */
  function aimBar({ s, name, text, opt = null, flip = null, use, go, back = null }) {
    const old = panel.querySelector('.aimPics'), x = old ? old.scrollLeft : 0, list = ctx.targets(pickKey);
    panel.innerHTML = '<div class="aimTop">' + (back || backBtn(s).replace('◀ BACK', '◀').replace('>CANCEL', ' aria-label="Cancel">✕')) + '<div class="tx"><h4>' + esc(name.toUpperCase()) + '</h4><div class="pick">' + text + '</div></div>' +
      (flip ? '<button id="aimFlip">' + flip[0] + ' ⇄</button>' : opt ? '<button id="aimMore" aria-expanded="' + optOpen + '">' + opt[0] + (optOpen ? ' ▴' : ' ▾') + '</button>' : '') + '</div>' +
      (opt ? '<div class="aimOpt">' + opt[1] + '</div>' : '') +
      '<div class="aimLow">' + (list.length ? '<div class="aimPics">' + list.map((t) => '<button data-to="' + esc(t.id) + '" class="' + (t.team === 'enemy' ? 'e' : 'm') + (t.on ? ' on' : '') + '" aria-label="' + esc(t.name) + '"><img alt="" src="' + esc(t.img) + '"><b>' + esc(t.name) + '</b><s><i style="width:' + t.hp + '%"></i></s>' + (t.n > 1 ? '<em>×' + t.n + '</em>' : '') + '</button>').join('') + '</div>' : '') +
      '<button id="ultUse" class="primary"' + (use[1] ? '' : ' disabled') + '>' + use[0] + '</button></div>';
    panel.classList.remove('hidden'); panel.classList.toggle('opts', !!opt && optOpen); bindBack();
    const row = panel.querySelector('.aimPics'), on = row && row.querySelector('.on');
    if (row) { row.scrollLeft = x; if (on && (on.offsetLeft < row.scrollLeft || on.offsetLeft + 54 > row.scrollLeft + row.clientWidth)) row.scrollLeft = on.offsetLeft - (row.clientWidth - 54) / 2; }
    panel.querySelectorAll('.aimPics button').forEach((b) => b.addEventListener('click', () => ctx.aimAt(pickKey, b.dataset.to)));
    if (flip) $('aimFlip').addEventListener('click', () => { click(); flip[1](); });
    if (opt) $('aimMore').addEventListener('click', () => { click(); optOpen = !optOpen; paint(); ctx.refresh(); });
    $('ultUse').addEventListener('click', go);
  }
  const backBtn = (s) => (s.options.length > 1 || s.domes ? '<button id="ultBack">◀ BACK</button>' : '<button id="ultCancel">CANCEL</button>');
  const bindBack = () => { const b = $('ultBack'), c = $('ultCancel'); if (b) b.addEventListener('click', () => { click(); toList(); }); if (c) c.addEventListener('click', () => { const back = pickKey === 'shield' && shieldUnit; click(); close(); if (back) ctx.pick(back); }); };
  btn.addEventListener('click', () => {
    const s = ctx.status(); if (!s || !s.canAct) return;
    if (open) { click(); close(); return; }
    if (!s.domes && (!s.left || (s.options.length === 1 && !s.ready))) {
      try { sfx.error(); } catch (e) { /* */ }
      ctx.log(s.down ? 'Your field commander has fallen — no ULT left for the rest of this fight.' : s.frozen ? 'Your Commander is frozen — no ULT this turn.' : !s.left ? 'Every ULT of your team has been used.' : s.cd ? s.options[0].name + ' is ready again in ' + s.cd + ' turn' + (s.cd > 1 ? 's' : '') + '.' : s.turnUsed ? 'One ULT per turn. The next one can go off on your next turn.' : 'ULT ' + s.pct + '% — it builds up as your monsters deal and take damage.');
      return;
    }
    click(); open = true; drop();
    if (s.options.length === 1 && !s.domes) choose(s.options[0]); else toList();
  });
  // Somebody's ULT was picked: open its own panel and the way to aim it.
  function choose(o) {
    drop(); pickKey = o.key;
    if (o.key !== 'cmd') { pickUnit = o.key; ctx.onMode(MONSTER_ULTS[o.type].kind === 'tile' ? 'mtile' : 'mself'); paint(); return; }
    const U0 = o.ult, kind = U0.kind;
    if (U0.modes) { pickArea.effect = U0.modes.includes(pickArea.effect) ? pickArea.effect : U0.modes[0]; pickArea.size = U0.size || 3; }
    else if (U0.shape || U0.fixed) { pickArea.effect = 'wave'; pickArea.size = U0.size || pickArea.size; }
    else if (!['element', 'wings'].includes(pickArea.effect)) { pickArea.effect = 'element'; pickArea.size = 3; }
    ctx.onMode(kind === 'row' ? 'row' : kind === 'enemy' || kind === 'ally' ? 'unit' : kind === 'area' ? 'area' : U0.aura ? 'aura' : null); paint();
  }
  const look = (s) => JSON.stringify([s.options.map((o) => [o.key, o.ready, o.why, o.pct, o.left]), s.domes]);
  // The commander's domes (domes.js): one row in the list, then pick a dome, tap the board, put it up.
  const DOME_PIC = '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M4 29a14 16 0 0 1 28 0z" fill="#7cc8ff88" stroke="#1b1814" stroke-width="2.6"/><path d="M18 13v16M10 16.5c2 3 3 8 3 12.5M26 16.5c-2 3-3 8-3 12.5" stroke="#1b1814" stroke-width="1.8" fill="none"/></svg>';
  const domeRow = (d) => '<button id="domeOpen" class="ultRow' + (d.ready ? ' on' : '') + '"' + (d.ready ? '' : ' disabled') + '>' + DOME_PIC + '<span><b>DOMES</b><small>Lock somebody in or keep them safe</small></span><em>' + (d.why || '1 TO 3 AP') + '</em></button>';
  let domeKind = 'steelDome';
  function openDomes() {
    const s = ctx.status(); if (!s || !s.canAct || !s.domes || !s.domes.ready) return false;
    open = true; drop(); pickKey = 'dome'; const fits = s.domes.list.filter((d) => !d.why).map((d) => d.kind); if (!fits.includes(domeKind)) domeKind = fits[fits.length - 1];
    ctx.onMode('dome'); paint(); return true;
  }
  function paintDome(s) {
    const A = pickArea, c = DOMES_CONFIG[domeKind], at = A.x != null ? ctx.domeInfo(domeKind, A.x, A.z) : null;
    aimBar({ s, name: c.name, text: at ? at.text : esc(c.short) + '. Tap the board or a face. One dome every ' + s.domes.every + ' turns.',
      opt: [esc(c.name.replace(' Dome', '').toUpperCase()), '<div class="domeRow">' + s.domes.list.map((d) => '<button data-dome="' + d.kind + '" style="--dc:#' + d.color.toString(16).padStart(6, '0') + '" class="' + (d.kind === domeKind ? 'on' : '') + '"' + (d.why ? ' disabled' : '') + '>' + esc(d.name.toUpperCase()) + '<small>' + d.cost + ' AP</small></button>').join('') + '</div>'],
      use: ['PUT IT UP<br>' + c.cost + ' AP', at && !at.why], go: () => { const k = domeKind, x = A.x, z = A.z; close(); ctx.useDome(k, x, z); } });
    panel.querySelectorAll('.domeRow button').forEach((b) => b.addEventListener('click', () => { click(); domeKind = b.dataset.dome; optOpen = false; paint(); ctx.refresh(); }));
  }
  // Therma's dome (thermaMoods.js SHIELD): size, tap the board, put it up. Opened by her own button, not from the list.
  let shieldId = 'medium', shieldUnit = null;
  function openShield(unitId) {
    const s = ctx.status(), sizes = ctx.shieldSizes(unitId); if (!s || !s.canAct || !sizes.some((z) => !z.why)) return false;
    open = true; drop(); pickKey = 'shield'; shieldUnit = unitId; const fits = sizes.filter((z) => !z.why).map((z) => z.id); if (!fits.includes(shieldId)) shieldId = fits[fits.length - 1];
    ctx.onMode('shield'); paint(); return true;
  }
  const setShield = (id) => { shieldId = id; paint(); ctx.refresh(); };
  function stepShield(d) { const l = ctx.shieldSizes(shieldUnit).filter((z) => !z.why).map((z) => z.id); if (l.length) { click(); setShield(l[(l.indexOf(shieldId) + d + l.length) % l.length]); } }
  function paintShield() {
    const A = pickArea, sizes = ctx.shieldSizes(shieldUnit), z = sizes.find((q) => q.id === shieldId), info = ctx.shieldInfo(shieldUnit, shieldId, A.x, A.z);
    aimBar({ s: null, back: '<button id="ultCancel" aria-label="Cancel">✕</button>', name: z.name + ' dome ' + z.n + '×' + z.n, text: info,
      opt: ['SIZE', '<div class="domeRow">' + sizes.map((q) => '<button data-shield="' + q.id + '" style="--dc:#4a9cff" class="' + (q.id === shieldId ? 'on' : '') + '"' + (q.why ? ' disabled' : '') + '>' + q.name.toUpperCase() + ' ' + q.n + '×' + q.n + '<small>' + q.cost + ' AP</small></button>').join('') + '</div>'],
      use: ['PUT IT UP<br>' + z.cost + ' AP', A.x != null && !z.why], go: () => { const id = shieldId, u = shieldUnit, x = A.x, y = A.z; close(); ctx.useShield(u, id, x, y); } });
    panel.querySelectorAll('.domeRow button').forEach((b) => b.addEventListener('click', () => { click(); optOpen = false; setShield(b.dataset.shield); }));
  }
  function paintList(s) {
    seen = look(s);
    const pic = (o) => (o.key === 'cmd' ? portrait(o.cmd, 128).src : ctx.unitPic(o.type));
    panel.innerHTML = '<div class="ultTop"><div><h4>' + (s.ready ? 'PICK ONE ULT' : 'YOUR ULTS') + '</h4><div class="who">' + (s.ready ? '0 AP · ONE PER TURN' : s.turnUsed ? 'ONE PER TURN · BACK NEXT TURN' : 'THEY BUILD UP AS YOU FIGHT') + '</div></div><button id="ultCancel" aria-label="Close">✕</button></div>' +
      '<div class="ultList">' + (s.domes ? domeRow(s.domes) : '') + s.options.map((o) => '<button data-key="' + esc(o.key) + '" class="ultRow' + (o.ready ? ' on' : '') + '"' + (o.ready ? '' : ' disabled') + '><img alt="" src="' + esc(pic(o)) + '"><span><b>' + esc(o.name.toUpperCase()) + '<i>' + esc(o.who) + '</i></b><small>' + esc(o.short) + '</small>' + (o.gone ? '' : '<u><s style="width:' + o.pct + '%"></s></u>') + '</span><em>' + (o.uses > 1 && !o.gone ? o.left + '× LEFT<br>' : '') + esc(o.why || 'READY ▶') + '</em></button>').join('') + '</div>';
    panel.classList.remove('hidden'); bindBack();
    if ($('domeOpen')) $('domeOpen').addEventListener('click', () => { click(); openDomes(); });
    panel.querySelectorAll('.ultRow[data-key]').forEach((b) => b.addEventListener('click', () => { const o = ctx.status().options.find((q) => q.key === b.dataset.key); if (o && o.ready) { click(); choose(o); } }));
  }
  // A monster's ULT: Maelstrom wants a tile on the board, the others just USE.
  function paintMonster(s, o) {
    const m = MONSTER_ULTS[o.type], tile = m.kind === 'tile';   // compact while picking a tile, so the board stays visible
    aimBar({ s, name: m.name, text: tile ? (m.reach ? (pickTile ? ctx.jetCaught(o.key, pickTile) : 'Tap the side she should set on fire, or a face.') : pickTile ? ctx.poolCaught(o.key, pickTile) : 'Tap a gold tile or a face.') : esc(m.desc) + (m.play === 'panic' ? ' ' + ctx.panicCaught(o.key) : ''),
      use: [tile ? 'USE' : 'USE ' + esc(m.name.toUpperCase()), !tile || !!pickTile], go: () => { const id = o.key, t = pickTile; close(); ctx.useMonster(id, t); } });
  }
  const setTile = (t) => { if (!open) return; pickTile = t; click(); paint(); ctx.refresh(); };
  function paint() {
    const s = ctx.status();
    if (!open || !s || !s.canAct) { if (open) close(); return; }
    if (!pickKey) { paintList(s); return; }
    if (pickKey === 'dome') { if (s.domes && s.domes.ready) paintDome(s); else toList(); return; }
    if (pickKey === 'shield') { if (ctx.shieldSizes(shieldUnit).some((z) => !z.why)) paintShield(); else close(); return; }
    const mine = s.options.find((o) => o.key === pickKey);
    if (!mine || !mine.ready) { if (s.options.length > 1) toList(); else close(); return; }
    if (pickKey !== 'cmd') { paintMonster(s, mine); return; }
    const c = COMMANDERS[s.cmd], u = mine.ult;
    let pick = '', ok = true;
    if (u.kind === 'row') { pick = pickRow == null ? 'Tap the board or a face to choose a row.' : 'Row ' + (pickRow + 1) + ': ' + ctx.rowVictims(pickRow) + ' enem' + (ctx.rowVictims(pickRow) === 1 ? 'y' : 'ies') + ' in the rift.' + (ctx.ultWarn({ z: pickRow }) || ''); ok = pickRow != null; }
    if (u.kind === 'enemy') {
      const f = pickUnit && ctx.unitName(pickUnit);
      pick = f ? 'Target: ' + esc(f) + ' — frozen until your next turn.' : 'Tap a glowing enemy or a face to freeze it.';
      ok = !!f;
    }
    if (u.id === 'closingTime') { const n = ctx.doomed(u.under); pick = n ? '<b>' + n + '</b> enem' + (n === 1 ? 'y falls' : 'ies fall') + ' right now.' : 'Nobody is that weak yet.'; ok = n > 0; }
    if (u.kind === 'ally') {   // v2.39 Masterstroke
      const f = pickUnit && ctx.unitName(pickUnit);
      pick = f ? 'Chosen: ' + esc(f) + ' — cleansed, free move + free attack, next hit ignores DEF.' : 'Tap one of your people, or a face.';
      ok = !!f;
    }
    if (u.kind === 'area' && (u.modes || u.shape || u.fixed)) {   // v2.39 Glasses Off (CALM / HYPE) and Crimson Wave (+ cross)
      const A = pickArea, dome = u.id === 'quotaDome' && A.x != null ? ctx.domeInfo(u.id, A.x, A.z) : null, caught = A.x != null ? ctx.areaCaught(A.x, A.z, A.size, A.effect) : null;
      const who = A.effect === 'hype' ? 'of yours hyped' : A.effect === 'calm' ? 'enem' + (caught && caught.foes === 1 ? 'y' : 'ies') + ' calmed' : 'enem' + (caught && caught.foes === 1 ? 'y' : 'ies') + (u.fixed ? ' caught' : ' hit for <b>' + s.pen + '</b>');
      const n = caught ? (A.effect === 'hype' ? caught.mine : caught.foes) : 0;
      const what = u.modes ? (A.effect === 'hype' ? 'Yours: +' + Math.round(CMD.hypeDmg * 100) + '% damage, +1 move, this turn and next.' : 'Enemies can\'t attack or use abilities next turn.') : u.fixed ? esc(u.short || u.desc) : '<b>' + s.pen + '</b> damage to every enemy in the cross.';
      aimBar({ s, name: u.name, text: dome ? dome.text : caught ? '<b>' + n + '</b> ' + who + '.' + (ctx.ultWarn(A) || '') : what + ' Tap the board or a face.',
        flip: u.modes ? [A.effect.toUpperCase(), () => { A.effect = u.modes[(u.modes.indexOf(A.effect) + 1) % u.modes.length]; paint(); ctx.refresh(); }] : null,
        use: ['USE', caught && !(dome && dome.why)], go: () => { const t = { x: A.x, z: A.z, effect: A.effect }; close(); ctx.use(t); } });
      return;
    }
    if (u.kind === 'area') {   // compact: size + effect buttons, then tap the board
      const A = pickArea, els = ['Fire', 'Water', 'Wood', 'Light', 'Dark', 'Neutral'];
      if (A.size > (s.maxSize || 3)) A.size = s.maxSize || 3;   // v2.56 field Cleo: up to 2x2
      const caught = A.x != null ? ctx.areaCaught(A.x, A.z, A.size) : null;
      aimBar({ s, name: u.name, text: caught ? '<b>' + caught.foes + '</b> enem' + (caught.foes === 1 ? 'y' : 'ies') + ', <b>' + caught.mine + '</b> of yours (+' + Math.round(CMD.rewriteAtk * 100) + '% ATK).' : 'Tap the board or a face.',
        opt: [(A.effect === 'wings' ? 'WINGS' : A.el === 'Neutral' ? '⚙' : A.el.toUpperCase()) + ' ' + A.size + '×' + A.size,
          '<div class="rwRow">' + [1, 2, 3].filter((n) => n <= (s.maxSize || 3)).map((n) => '<button data-size="' + n + '" class="' + (A.size === n ? 'on' : '') + '">' + n + '×' + n + '</button>').join('') + '</div>' +
          '<div class="rwRow">' + els.map((e) => '<button data-el="' + e + '" class="rwEl ' + e + (A.effect === 'element' && A.el === e ? ' on' : '') + '">' + (e === 'Neutral' ? '⚙' : e.toUpperCase()) + '</button>').join('') +
          '<button data-wings="1" class="' + (A.effect === 'wings' ? 'on' : '') + '">WINGS</button></div>'],
        use: ['USE', !!caught], go: () => { const t = { x: A.x, z: A.z, size: A.size, effect: A.effect, el: A.el }; close(); ctx.use(t); } });
      panel.querySelectorAll('.rwRow button').forEach((b) => b.addEventListener('click', () => {
        click();
        if (b.dataset.size) A.size = Number(b.dataset.size);
        else if (b.dataset.wings) A.effect = 'wings';
        else { A.effect = 'element'; A.el = b.dataset.el; }
        paint(); ctx.refresh();
      }));
      return;
    }
    if (['row', 'enemy', 'ally'].includes(u.kind) || u.aura) {
      aimBar({ s, name: u.name, text: pick || esc(u.desc), use: [u.aura ? 'USE ' + esc(u.name.toUpperCase()) : 'USE', ok],
        go: () => { const t = u.kind === 'row' ? { z: pickRow } : u.aura ? {} : { unitId: pickUnit }; close(); ctx.use(t); } });
      return;
    }
    if (u.kind === 'fallen') {
      const list = ctx.fallen();
      pick = list.length ? '<div class="fallen">' + list.map((f) => '<button data-id="' + esc(f.id) + '" class="' + (pickUnit === f.id ? 'on' : '') + '"><img alt="" src="' + thumb(f.type, 'player', 128) + '">' + esc(f.name) + '</button>').join('') + '</div>' : 'No fallen monster can return yet.';
      ok = !!pickUnit;
    }
    panel.innerHTML = '<div class="who">' + esc(c.name.toUpperCase()) + (u.cooldown ? ' · ACTIVE · 0 AP · ' + u.cooldown + '-TURN COOLDOWN' : ' · ULTIMATE · 0 AP') + '</div><h4>' + esc(u.name.toUpperCase()) + '</h4><p>' + esc(u.desc) + '</p>' +
      (pick ? '<div class="pick">' + pick + '</div>' : '') + '<div class="row">' + backBtn(s) + '<button id="ultUse" class="primary"' + (ok ? '' : ' disabled') + '>USE ' + esc(u.name.toUpperCase()) + '</button></div>';
    panel.classList.remove('hidden');
    bindBack();
    $('ultUse').addEventListener('click', () => {
      const target = u.kind === 'row' ? { z: pickRow } : u.kind === 'fallen' || u.kind === 'enemy' || u.kind === 'ally' ? { unitId: pickUnit } : {};
      close(); ctx.use(target);
    });
    panel.querySelectorAll('.fallen button').forEach((b) => b.addEventListener('click', () => { click(); pickUnit = b.dataset.id; paint(); }));
  }
  // Called by main.js when the board is tapped while placing Rewrite the Quota's square.
  const setArea = (x, z) => { if (!open) return; optOpen = false; pickArea.x = x; pickArea.z = z; click(); paint(); ctx.refresh(); };
  // Called by main.js when the board is tapped while picking a row.
  const setRow = (z) => { if (!open) return; pickRow = z; click(); paint(); ctx.refresh(); };
  // Called by main.js when an enemy is tapped while picking a Life-Break target.
  const setUnit = (id) => { if (!open) return; pickUnit = id; click(); paint(); ctx.refresh(); };

  // Meter / visibility, called from refreshUI.
  function sync() {
    const s = ctx.status();
    const dock = $('dock'), card = $('card');
    const b = (dock ? dock.offsetHeight : 70) + 14 + (card && !card.classList.contains('hidden') ? card.offsetHeight + 8 : 0);
    document.documentElement.style.setProperty('--ultB', 'calc(' + b + 'px + env(safe-area-inset-bottom, 0px))');
    if (!s) { btn.classList.add('hidden'); if (open) close(); return; }
    btn.classList.remove('hidden');
    btn.style.setProperty('--m', s.left ? s.pct : 0);
    btn.classList.toggle('ready', s.ready && s.canAct); btn.classList.toggle('used', !s.left && !(s.domes && s.domes.ready));
    // The ring shows the ULT that is closest to ready.
    const hot = s.options.filter((o) => o.ready);
    btn.querySelector('small').textContent = s.ready ? (hot.length > 1 ? hot.length + ' READY' : s.pen && hot[0].key === 'cmd' ? 'READY ' + s.pen : 'READY') : !s.left ? (s.down ? 'DOWN' : 'USED') : s.cd ? 'CD ' + s.cd : s.frozen && s.options.length === 1 ? 'FROZEN' : s.pct + '%';
    if (!open) return;
    if (!s.canAct) close(); else if (pickKey === 'shield' ? !ctx.shieldSizes(shieldUnit).some((z) => !z.why) : pickKey ? (pickKey === 'dome' ? !(s.domes && s.domes.ready) : !s.options.some((o) => o.key === pickKey && o.ready)) : look(s) !== seen) paint();
  }

  /* ---------- Choose Commander screen ---------- */
  const ov = document.createElement('div'); ov.className = 'overlay cmOv hidden'; ov.id = 'cmOv';
  ov.innerHTML = '<div class="sheet panel pfSheet"><button class="pfX" aria-label="Close">✕</button><div id="cmBody"></div></div>';
  document.body.appendChild(ov);
  const closeChooser = () => { ov.classList.add('hidden'); ctx.onChange(); };
  ov.querySelector('.pfX').addEventListener('click', () => { click(); closeChooser(); });
  ov.addEventListener('click', (e) => { if (e.target === ov) { click(); closeChooser(); } });
  const speed = (id) => { if (ultCooldown(id)) return 'every ' + ultCooldown(id) + ' turns'; return ultSpeed(ultCharge(id)) + ', ' + usesText(ultUses(id)); };
  // v2.62 commander levels: the level line on every card, and the reward track under the chosen one.
  function levelLine(id) {
    const i = profile.levelInfo(id);
    return '<span class="cmLv">LV ' + i.level + '<span class="xpBar"><i style="width:' + Math.round(100 * i.frac) + '%"></i></span><small>' + (i.need ? i.into + '/' + i.need + ' XP' : 'MAX') + '</small></span>';
  }
  // The demo leaves out recolours of capsules it doesn't have.
  const inGame = (id, r) => !rewardUnit(id, r) || !profile.demoLocked(rewardUnit(id, r));
  const label = (id, r) => rewardLabel(id, COMMANDERS[id].name, r, ctx.monsterName);
  const rewardPic = (id, r) => {
    const u = rewardUnit(id, r), sk = u && skinOf(rewardSkin(id, r));
    if (sk) return '<img alt="" src="' + (r.kind === 'skin' ? thumb('symbol', 'player', 128, id, sk) : thumb(u, 'player', 128, null, sk)) + '">';
    if (r.kind === 'accessory' || !rewardReady(id, r)) return '<span class="q">?</span>';
    const p = portrait(id, 128); return r.kind === 'field' ? '<img alt="" src="' + thumb('symbol', 'player', 128, id) + '">' : '<img class="ph" alt="" src="' + esc(p.src) + '">';
  };
  // One reward row. An earned recolour / picture gets a switch.
  function rewardRow(id, r) {
    const ready = rewardReady(id, r), open = ready && (r.kind === 'field' ? profile.fieldOpen(id) : profile.rewardOpen(id, r)), u = rewardSkin(id, r);
    const on = open && (u ? profile.skinOn(u) : r.kind === 'avatar' && profile.avatar === 'cmd:' + id);
    const sub = !ready ? 'Coming soon' : !open ? 'Reach level ' + r.level : r.kind === 'field' ? 'Unlocked. Pick it below.' : u ? (on ? 'Wearing it' : 'Unlocked') : on ? 'Your picture' : 'Unlocked';
    return '<div class="rwLine' + (open ? '' : ' lk') + '" data-kind="' + r.kind + '"><span class="lv">LV ' + r.level + '</span>' + rewardPic(id, r) + '<span class="tx">' + esc(label(id, r)) + '<small>' + sub + '</small></span>' +
      (open && u ? '<button data-skin="' + u + '" class="' + (on ? 'on' : '') + '">' + (on ? 'ON' : 'WEAR') + '</button>' : open && r.kind === 'avatar' ? '<button data-av="' + id + '" class="' + (on ? 'on' : '') + '">' + (on ? 'ON' : 'USE') + '</button>' : '') + '</div>';
  }
  // v2.70 the outfit of the capsule this commander's prologue gave you (young Kael), once you own it.
  function outfitRow(id) {
    const u = MISSIONS[id] && MISSIONS[id].recruit, sk = u && skinOf(u); if (!sk || !sk.art || !profile.skinOpen(u)) return '';
    const on = profile.skinOn(u);
    return '<div class="rwLine" data-kind="outfit"><span class="lv">STORY</span><img alt="" src="assets/sprites/' + sk.art + '.png"><span class="tx">' + esc(ctx.monsterName(u) + ' outfit: ' + sk.name) + '<small>' + (on ? 'Wearing it' : 'Unlocked') + '</small></span><button data-skin="' + u + '" class="' + (on ? 'on' : '') + '">' + (on ? 'ON' : 'WEAR') + '</button></div>';
  }
  function rewardsBox(id) {
    return '<div class="cmSrc cmRw" id="cmRewards"><b style="letter-spacing:.1em;color:#eef4ff">' + esc(COMMANDERS[id].name.toUpperCase()) + ' REWARDS</b><br>Fight with ' + esc(COMMANDERS[id].name) + ' to level up: ' + XP.win + ' XP for a win, ' + XP.loss + ' for a loss.' + rewardsFor(id).filter((r) => inGame(id, r)).map((r) => rewardRow(id, r)).join('') + outfitRow(id) + '</div>';
  }
  function bindRewards(root, again) {
    root.querySelectorAll('button[data-skin]').forEach((b) => b.addEventListener('click', () => { const u = b.dataset.skin; if (profile.setSkin(u, !profile.skinOn(u))) { click(); ctx.onSkin(); again(); } }));
    root.querySelectorAll('button[data-av]').forEach((b) => b.addEventListener('click', () => { const a = 'cmd:' + b.dataset.av; if (profile.setAvatar(profile.avatar === a ? '' : a)) { click(); again(); } }));
  }
  // Result screen: XP earned, the bar filling, and what a level-up unlocked. g = profile.addXp's answer, or null.
  function paintResult(box, g, animate = true) {
    box.classList.toggle('hidden', !g); if (!g) { box.innerHTML = ''; return; }
    const c = COMMANDERS[g.id], i = profile.levelInfo(g.id), up = g.after > g.before, p = portrait(g.id, 128);
    const got = rewardsFor(g.id).filter((r) => r.level > g.before && r.level <= g.after && rewardReady(g.id, r) && inGame(g.id, r));
    const next = rewardsFor(g.id).find((r) => r.level > g.after && rewardReady(g.id, r) && inGame(g.id, r) && !(r.kind === 'field' && profile.fieldOpen(g.id)));
    box.innerHTML = '<div class="hd"><img alt="" src="' + esc(p.src) + '"><div><b>' + esc(c.name.toUpperCase()) + '</b><br>Level ' + i.level + (i.need ? ' · ' + i.into + '/' + i.need + ' XP' : ' · MAX') + '</div><span class="g">' + (g.gain ? '+' + g.gain + ' XP' : 'MAX LEVEL') + '</span></div>' +
      '<span class="xpBar"><i></i></span>' + (up ? '<div class="up">★ LEVEL ' + g.after + '!' + (got.length ? ' UNLOCKED:' : '') + '</div>' + got.map((r) => rewardRow(g.id, r)).join('') : '') +
      (next ? '<div class="nx">Next at level ' + next.level + ': ' + esc(label(g.id, next)) + '</div>' : '');
    const bar = box.querySelector('.xpBar i'), end = Math.round(100 * i.frac) + '%';
    if (animate) { bar.style.width = (up ? 0 : Math.round(100 * (i.need ? Math.max(0, i.into - g.gain) / i.need : 1))) + '%'; bar.getBoundingClientRect(); }
    bar.style.width = end;
    bindRewards(box, () => paintResult(box, g, false));
  }
  // Everybody's own health (v2.132), the bar measured against the toughest one.
  const toughest = Math.max(...COMMANDER_IDS.map((id) => COMMANDERS[id].hp));
  const healthLine = (c) => '<span class="cmHp"><b>' + c.hp + ' HP</b><i><u style="width:' + Math.round(100 * c.hp / toughest) + '%"></u></i></span>';
  function openChooser() {
    const again = !ov.classList.contains('hidden'), top = ov.querySelector('.sheet').scrollTop;   // a repaint keeps its place
    let html = '<div class="pfName" style="margin-top:6px">COMMANDER</div><div class="pfSub">Your leader replaces the Symbol. Protect them — if they fall, you lose.' + (ctx.story() && !profile.demo ? ' <b>Story mode:</b> commanders join as you earn them. In Skirmish, Ladder and Practice everyone is open.' : '') + '</div><div class="cmList">';
    for (const id of COMMANDER_IDS) {
      const c = COMMANDERS[id], un = profile.isCommanderUnlocked(id), on = profile.commander === id, later = profile.demoLocked(id), p = later ? { src: thumb('symbol', 'player', 128, id) } : portrait(id, 128);
      const stage = c.unlockAt;
      html += '<div class="cmCard' + (on ? ' on' : '') + (un ? '' : ' lk') + '" data-id="' + id + '" role="button">' +
        (later ? '<span class="cmPic sil"><img alt="' + esc(c.name) + '" src="' + esc(p.src) + '"></span>' : '<img class="cmPic' + (p.px ? ' px' : '') + (p.photo ? ' ph' : '') + '" alt="' + esc(c.name) + '" src="' + esc(p.src) + '"' + (un ? '' : ' style="filter:brightness(.25) saturate(0)"') + '>') +
        '<div class="cmTxt"><b class="n">' + esc(c.name.toUpperCase()) + (on ? ' ✓' : '') + '</b><span class="d" style="color:' + c.colors.primary + '">' + esc(c.district.toUpperCase()) + (c.title ? ' · ' + esc(c.title.toUpperCase()) : '') + '</span>' + healthLine(c) + (un ? levelLine(id) : '') +
        '<span class="t"><em>Passive · ' + esc(c.passive.name) + ':</em> ' + esc(c.passive.desc) + '</span>' +
        '<span class="t"><em style="color:#ffd75a">' + (ultCooldown(id) ? 'ACTIVE' : 'ULT') + ' · ' + esc(c.ult.name) + ':</em> ' + esc(c.ult.desc) + ' <i style="color:#8ea3c0">(' + (ultCooldown(id) ? 'usable ' : '') + speed(id) + ')</i></span>' +
        (un ? '' : later ? '<span class="lock">🔒 ' + DEMO_LOCK + '</span>' : '<span class="lock">🔒 Clear ladder stage ' + stage + (Object.values(MISSIONS).some((m) => m.base === id && !m.chapter && originOpen(m.id)) ? ' or finish their story prologue' : '') + ' to lead with them in Story mode</span>') + '</div></div>';
      if (on) html += rewardsBox(id);
    }
    html += '</div><div class="cmSrc" id="cmSrc"><b style="letter-spacing:.1em;color:#eef4ff">EVERYBODY\'S ULTS</b><br>Every ULT builds up by itself while your team deals and takes damage, some fast, some slowly. The ULT button shows your commander\'s and the ones of these characters if they are on your team, and the ready ones light up. One ULT per turn.' +
      Object.entries(MONSTER_ULTS).filter(([t]) => !profile.demoLocked(t)).map(([t, m]) => '<span class="mu"><em>' + esc(ctx.monsterName(t)) + ' · ' + esc(m.name) + ':</em> ' + esc(m.desc) + ' <i style="color:#8ea3c0">(' + ultSpeed(m.charge) + ', ' + usesText(m.uses) + ')</i></span>').join('') + '</div>';
    // v2.41 field commanders: lead from the board (2 slots) with an advisor holding the back line.
    const cid = profile.commander;
    if (canField(cid)) {
      const fa = ctx.field(), fOpen = profile.fieldOpen(cid), u = FIELD_UNITS[FIELD[cid].type], nm = COMMANDERS[cid].name;
      const P = FIELD[cid].she ? { He: 'She', he: 'she', him: 'her', His: 'Her', his: 'her' } : { He: 'He', he: 'he', him: 'him', His: 'His', his: 'his' };
      html += '<div class="cmSrc" id="cmField"><b style="letter-spacing:.1em;color:#eef4ff">' + esc(nm.toUpperCase()) + ' FIGHTS FROM</b><div class="seg"><button data-f="home" class="' + (fa ? '' : 'on') + '">THE BACK LINE</button><button data-f="field" class="' + (fa ? 'on' : '') + '"' + (fOpen ? '' : ' disabled') + '>' + (fOpen ? '' : '🔒 ') + 'THE FIELD</button></div>' +
        (!fOpen ? 'Reach level ' + FIELD_LEVEL + ' with ' + esc(nm) + ' to bring ' + P.him + ' onto the board (now level ' + profile.levelOf(cid) + ').' :
        (fa ? P.He + ' takes 2 team slots and fights on the board (your first 3 slots join ' + P.him + '): ' + esc(u.hp + ' HP, ATK ' + u.atk + ', DEF ' + u.def + ', Move ' + u.move + ', +' + FIELD[cid].bonusAp + ' AP') + ' for your team each turn while ' + P.he + ' stands. ' + P.He + ' attacks like any capsule' + (u.support ? (u.def >= 25 ? ' (a very weak hit, very high protection)' : ' (range ' + u.range + ', but a weak hit)') : '') + '. <b style="color:#ffd75a">' + esc(u.ability.name) + '</b>: ' + esc(u.ability.desc) + ' ' + (fieldUlt(cid) ? '<b style="color:#ffd75a">ULT · ' + esc(fieldUlt(cid).name) + '</b>: ' + esc(fieldUlt(cid).desc) : P.His + ' ULT is weaker.') + ' If ' + P.he + ' falls you keep fighting, but the ULT is gone for the rest of the fight, with ' + P.his + ' passive and AP.<br><b style="color:#ffd75a">PICK AN ADVISOR</b>: they hold the back line in ' + P.his + ' place. Lose them and you lose.' +
          '<div class="cmAdv">' + advisorsFor(cid).map((a) => '<div data-adv="' + a.id + '" role="button" class="' + (fa === a.id ? 'on' : '') + '"><img alt="" src="' + esc(a.img) + '"><b>' + esc(a.name.toUpperCase()) + (fa === a.id ? ' ✓' : '') + '</b><small>' + esc(a.title) + '</small><span>' + esc(a.desc) + '</span></div>').join('') + '</div>'
          : P.He + ' stays at the back line as your king piece. Switch to THE FIELD to bring ' + P.him + ' onto the board with an advisor holding the line.')) + '</div>';
    }
    $('cmBody').innerHTML = html + '<div class="pfRow"><button id="cmDone" class="primary">DONE</button></div>';
    ov.classList.remove('hidden'); ov.querySelector('.sheet').scrollTop = again ? top : 0;
    bindRewards(ov, openChooser);
    $('cmDone').addEventListener('click', () => { click(); closeChooser(); });
    ov.querySelectorAll('#cmField .seg button').forEach((b) => b.addEventListener('click', () => { click(); ctx.setField(b.dataset.f === 'field' ? (ctx.field() || advisorsFor(cid)[0].id) : null); openChooser(); }));
    ov.querySelectorAll('#cmField .cmAdv>div').forEach((b) => b.addEventListener('click', () => { click(); ctx.setField(b.dataset.adv); openChooser(); }));
    ov.querySelectorAll('.cmCard').forEach((el) => el.addEventListener('click', () => {
      const id = el.dataset.id;
      if (!profile.setCommander(id)) { try { sfx.error(); } catch (e) { /* */ } return; }
      click(); openChooser();
    }));
  }
  // Menu: the commander card on the front page (index.html).
  $('btnCommander').addEventListener('click', () => { click(); openChooser(); });
  function paintMenu() {
    const id = profile.commander, c = COMMANDERS[id], p = portrait(id, 128);
    const img = $('cmSumPic'); if (img.getAttribute('src') !== p.src) img.src = p.src;
    img.style.imageRendering = p.px ? 'pixelated' : ''; img.style.objectFit = p.photo ? 'cover' : 'contain';
    $('cmSumName').textContent = c.name + ' · LV ' + profile.levelOf(id);
    const fa = canField(id) && ctx.field() && advisorsFor(id).find((a) => a.id === ctx.field());
    $('cmSumSub').textContent = (fa ? 'ON THE FIELD · advisor ' + fa.name : c.district) + ' · ULT: ' + ((fa && fieldUlt(id)) || c.ult).name;
  }
  return { paintResult, openShield, stepShield, shield: () => shieldId, shieldUnit: () => shieldUnit, openDomes, dome: () => domeKind, sync, paint, setRow, setUnit, setTile, setArea, area: () => (open ? pickArea : null), tile: () => (open ? pickTile : null), paintMenu, openChooser, isOpen: () => open, row: () => (open ? pickRow : null), unit: () => (open ? pickUnit : null), portrait, close };
}
