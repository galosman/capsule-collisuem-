// The screen where you spend the points of your character's leveled passive (storyPassive.js), its box on the result screen
// and the small LV chip in the city. Markup + CSS from here; the numbers and the save live elsewhere.
import { PAINTINGS } from './seraRoad.js';
import { DROPS, DROP_IDS, sourceText } from './ultDrops.js';
import { ultSpeed, usesText } from './commanders.js';
import { TRACKS, TRACK_IDS, TRACK_MAX, trackText } from './storyPassive.js';

const CSS = `
#plOv{z-index:26}
#plOv .sheet{position:relative;width:min(460px,100%);text-align:left;padding:18px 18px 16px}
#plOv h2{margin:0 44px 2px 0;font-size:19px;letter-spacing:.1em;color:#f3ead6}
#plOv .plSub{margin:0 0 12px;font-size:12.5px;line-height:1.45;color:#c2cbd8}
#plOv .pfX{position:absolute;right:12px;top:12px;width:44px;min-height:44px;padding:0;font-size:18px}
.plBar{display:block;height:9px;border-radius:5px;background:#0008;border:1px solid #ffffff2b;overflow:hidden;margin:6px 0 10px}
.plBar i{display:block;height:100%;background:linear-gradient(90deg,#c9962e,#ffd75a)}
#plOv .free{font-size:13px;font-weight:900;letter-spacing:.06em;color:#ffd75a;margin:0 0 8px}
#plOv .tr{display:grid;grid-template-columns:44px 1fr 44px;gap:10px;align-items:center;padding:10px 0;border-top:1px solid #ffffff1f}
#plOv .tr button{min-height:44px;padding:0;font-size:22px;font-weight:900}
#plOv .tr button:disabled{opacity:.3}
#plOv .tr b{font-size:14px;letter-spacing:.08em}#plOv .tr small{display:block;font-size:12px;line-height:1.35;color:#c2cbd8;margin-top:2px}
#plOv .pips{display:flex;gap:3px;margin-top:6px}#plOv .pips i{flex:1;height:6px;border-radius:3px;background:#ffffff22}
#plOv .tabs{display:flex;gap:8px;margin:0 52px 12px 0}#plOv .tabs button{flex:1;min-height:44px;padding:0 6px;font-size:12px}#plOv .tabs .on{background:#c9962e;color:#140d02;border-color:#ffe2a0}
#plOv .ul{display:grid;grid-template-columns:18px 1fr auto;gap:10px;align-items:center;width:100%;min-height:52px;padding:9px 10px;margin:0 0 7px;text-align:left;border-radius:12px;border:1.5px solid #ffffff26;background:#0c1a2e;color:#eef4ff;font:inherit;letter-spacing:normal;text-transform:none}
#plOv .ul.on{border-color:#ffd75a;background:#2b2410}#plOv .ul.no{background:#0a0d14;border-style:dashed;color:#8f9bad}
#plOv .ul>i{width:16px;height:16px;border-radius:50%;background:var(--c,#444);box-shadow:0 0 8px var(--c,transparent)}
#plOv .ul b{font-size:13.5px;letter-spacing:.06em}#plOv .ul small{display:block;letter-spacing:normal;font-weight:400;font-size:12px;line-height:1.4;color:#c2cbd8;margin-top:2px}#plOv .ul.no small{color:#a3adbd}
#plOv .ul em{font-style:normal;font-weight:900;font-size:11px;letter-spacing:.06em;color:#ffd75a}
#resultUlt{margin:4px 0 14px;padding:12px;border-radius:14px;background:#2b2410;border:1.5px solid #ffd75a;text-align:left;font-size:12.5px;line-height:1.45;color:#e9dfc6}
#resultUlt b{display:block;font-size:16px;letter-spacing:.06em;color:#fff}#resultUlt .k{font-weight:900;letter-spacing:.1em;color:#ffd75a;font-size:11px}#resultUlt button{width:100%;margin-top:9px;min-height:44px}
#resultUlt.dry{background:#0c1a2e;border-color:#ffffff33;color:#c6d5e9}
#plOv .sy{display:flex;gap:10px;align-items:center;padding:10px 0 0;border-top:1px solid #ffffff1f}#plOv .sy div{flex:1}#plOv .sy b{font-size:13px;letter-spacing:.08em}#plOv .sy small{display:block;font-size:12px;line-height:1.35;color:#c2cbd8}#plOv .sy button{flex:none;min-width:64px;min-height:44px}#plOv .sy button[aria-pressed=true]{background:#c9962e;color:#140d02;border-color:#ffe2a0}
#plOv .done{width:100%;margin-top:12px}
#resultLv{margin:4px 0 14px;padding:10px 12px;border-radius:14px;background:#0c1a2e;border:1.5px solid #ffffff33;text-align:left;font-size:12px;color:#c6d5e9}
#resultLv b{color:#eef4ff;letter-spacing:.06em;font-size:14px}#resultLv .g{float:right;font-weight:900;color:#ffd75a;font-size:15px}
#resultLv .up{font-weight:900;letter-spacing:.08em;color:#ffd75a;margin:2px 0 8px}#resultLv button{width:100%}
#xSquad .lv{position:absolute;left:78px;top:46px;height:26px;padding:0 9px;border-radius:13px;border:1.5px solid #c9a96a;background:#0a0d14d9;color:#ffd27a;font-size:10px;font-weight:900;letter-spacing:.08em;display:grid;place-items:center;white-space:nowrap}
#xSquad .lv.pt{background:#c9962e;color:#140d02;border-color:#ffe2a0}
#xSquad .lv::after{content:'';position:absolute;inset:-9px -6px}
@media (max-height:540px) and (orientation:landscape){#plOv .sheet{padding:12px 16px}#plOv .tr{padding:6px 0}#plOv .plSub{margin-bottom:6px}}
`;
const pointsWord = (n) => n + (n === 1 ? ' POINT' : ' POINTS');

export function createPassiveUI({ save, sfx, dev = false, ults = false, own = () => null, reached = () => true, grant = () => [], onChange = () => {} }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const ov = document.createElement('div'); ov.id = 'plOv'; ov.className = 'overlay hidden'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Your passive');
  ov.innerHTML = '<div class="sheet panel"></div>'; document.body.appendChild(ov);
  const sheet = ov.firstChild, isOpen = () => !ov.classList.contains('hidden');
  const bar = (i) => '<span class="plBar"><i style="width:' + Math.round(100 * i.frac) + '%"></i></span>';
  const progress = (i) => (i.need ? i.into + '/' + i.need + ' XP to level ' + (i.level + 1) : 'highest level');

  // "YOUR ULT" (ultDrops.js): your own one, everything you found, and where the rest is. `ults` = testers only for now.
  let page = 'passive';
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  const tabs = () => (ults ? '<div class="tabs"><button data-p="passive" class="' + (page === 'passive' ? 'on' : '') + '">YOUR PASSIVE</button><button data-p="ult" class="' + (page === 'ult' ? 'on' : '') + '">YOUR ULT' + (save().newUlts.length ? ' · NEW' : '') + '</button></div>' : '');
  const bindTabs = () => sheet.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => { if (page === b.dataset.p) return; page = b.dataset.p; sfx.select(); paint(); sheet.scrollTop = 0; }));
  const speed = (u) => (u.cooldown ? 'every ' + u.cooldown + ' turns' : ultSpeed(u.charge) + ', ' + usesText(u.uses));
  function paintUlts() {
    const s = save(), have = s.ults, fresh = s.newUlts, me = own();
    const row = (id, u, color, tag, more = '') => '<button class="ul' + ((s.ult || '') === id ? ' on' : '') + '" data-u="' + id + '" style="--c:' + color + '"><i></i><span><b>' + u.name.toUpperCase() + '</b><small>' + (id ? u.desc : u.short + '. ' + more) + '<br><span style="color:#8fa3bd">' + speed(u)[0].toUpperCase() + speed(u).slice(1) + '</span></small></span><em>' + ((s.ult || '') === id ? 'EQUIPPED' : tag) + '</em></button>';
    const found = DROP_IDS.filter((id) => have.includes(id)), rest = DROP_IDS.filter((id) => !have.includes(id));
    sheet.innerHTML = '<button class="pfX" aria-label="Close">✕</button>' + tabs() + '<p class="plSub">Tap the ULT your commander takes into Story fights. ' + found.length + ' of ' + DROP_IDS.length + ' found.</p>' +
      (me ? row('', me.ult, typeof me.colors.glow === 'number' ? hex(me.colors.glow) : me.colors.glow, 'EQUIP', 'In chapters: the ULT of your own character. ') : '') + found.map((id) => row(id, DROPS[id].ult, hex(DROPS[id].color), fresh.includes(id) ? 'NEW' : 'EQUIP')).join('') +
      rest.map((id) => { const d = DROPS[id], secret = !!d.from.secret; return '<div class="ul no"><i></i><span><b>' + (secret || !reached(id) ? '???' : d.ult.name.toUpperCase()) + '</b><small>' + (secret || reached(id) ? sourceText(id, s.dryOf(d.from.pack)) : 'Further on in the story.') + '</small></span><em>' + (secret ? 'SECRET' : '') + '</em></div>'; }).join('') +
      '<button class="done primary">DONE</button>' + (dev ? '<div style="display:flex;gap:8px;margin-top:10px"><button class="dv" data-all="1" style="flex:1">DEV: ALL ULTS</button><button class="dv" data-all="" style="flex:1">DEV: NONE</button></div>' : '');
    s.seeUlts(); bindTabs();
    sheet.querySelectorAll('.ul[data-u]').forEach((b) => b.addEventListener('click', () => { save().setUlt(b.dataset.u || null); sfx.select(); const y = sheet.scrollTop; paint(); sheet.scrollTop = y; onChange(); }));
    sheet.querySelectorAll('.dv').forEach((b) => b.addEventListener('click', () => { if (b.dataset.all) DROP_IDS.forEach((id) => save().addUlt(id)); else save().dropUlts(); sfx.select(); paint(); onChange(); }));
    for (const q of ['.pfX', '.done']) sheet.querySelector(q).addEventListener('click', close);
  }
  function paint(focus) {
    if (page === 'ult') { paintUlts(); return; }
    const s = save(), i = s.levelInfo, free = s.freePoints, pts = s.points;
    sheet.innerHTML = '<button class="pfX" aria-label="Close">✕</button>' + tabs() + '<h2>YOUR PASSIVE · LV ' + i.level + '</h2><div style="font-size:12px;color:#c2cbd8">' + progress(i) + '</div>' + bar(i) +
      '<p class="plSub">Win story fights for XP. Beaten packs come back, bosses never get stronger than their own level. Works in Story mode only.</p>' +
      (PAINTINGS[s.charm] ? '<p class="plSub" id="plCharm">🎨 Lucien’s painting, <b>' + PAINTINGS[s.charm].name + '</b>: ' + PAINTINGS[s.charm].text + ' until you win a Story fight.</p>' : '') +
      '<div class="free">' + (free ? pointsWord(free) + ' TO SPEND' : 'NO POINTS LEFT · ONE PER LEVEL') + '</div>' +
      TRACK_IDS.map((t) => { const d = TRACKS[t], n = pts[t];
        return '<div class="tr"><button data-t="' + t + '" data-d="-1" aria-label="Take a point out of ' + d.name + '"' + (n ? '' : ' disabled') + '>−</button><div><b style="color:' + d.color + '">' + d.name.toUpperCase() + ' ' + n + '</b><small>' + (n ? trackText(t, n) : d.text) + '</small><span class="pips">' +
          Array.from({ length: TRACK_MAX }, (_, k) => '<i' + (k < n ? ' style="background:' + d.color + '"' : '') + '></i>').join('') + '</span></div><button data-t="' + t + '" data-d="1" aria-label="Put a point into ' + d.name + '"' + (free && n < TRACK_MAX ? '' : ' disabled') + '>+</button></div>'; }).join('') +
      (i.level > 1 ? '<div class="sy"><div><b>LEVEL SYNC</b><small>' + (s.storySync ? 'On: a story fight never counts more than its own level.' : 'Off: your full level counts in every story fight. Switch it on for tighter fights.') + ' Rewards stay the same.</small></div><button id="plSync" aria-pressed="' + s.storySync + '">' + (s.storySync ? 'ON' : 'OFF') + '</button></div>' : '') +
      '<button class="done primary">DONE</button>' + (dev ? '<div style="display:flex;gap:8px;margin-top:10px"><button class="dv" data-l="1" style="flex:1">DEV: LEVEL 1</button><button class="dv" data-l="' + (i.level + 3) + '" style="flex:1">DEV: +3 LEVELS</button></div>' : '');
    bindTabs();
    const sy = sheet.querySelector('#plSync'); if (sy) sy.addEventListener('click', () => { save().setStorySync(!save().storySync); sfx.select(); const y = sheet.scrollTop; paint(); sheet.scrollTop = y; });
    sheet.querySelectorAll('.dv').forEach((b) => b.addEventListener('click', () => { save().setLevel(+b.dataset.l); grant(); sfx.select(); paint(); onChange(); }));
    sheet.querySelectorAll('.tr button').forEach((b) => b.addEventListener('click', () => { if (save().spendPoint(b.dataset.t, +b.dataset.d)) { (+b.dataset.d > 0 ? sfx.select : sfx.deselect)(); paint(b); onChange(); } else sfx.error(); }));
    for (const q of ['.pfX', '.done']) sheet.querySelector(q).addEventListener('click', close);
    if (focus) { const same = sheet.querySelector('[data-t="' + focus.dataset.t + '"][data-d="' + focus.dataset.d + '"]'); if (same && !same.disabled) same.focus({ preventScroll: true }); }
  }
  function open(p = 'passive') { page = ults && p === 'ult' ? 'ult' : 'passive'; sfx.select(); paint(); ov.classList.remove('hidden'); sheet.scrollTop = 0; }
  function close() { if (!isOpen()) return; sfx.deselect(); ov.classList.add('hidden'); onChange(); }
  addEventListener('keydown', (e) => { if (isOpen() && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);

  // Result screen: r = addXp's answer, or null (not a story fight, or lost). `hint` = one line for whoever just lost to a boss.
  let last = null;
  // `help` = { text, label, done, run }: one more line with its own button (lost while level sync was on).
  function result(r, hint = '', help = null) {
    let box = document.getElementById('resultLv');
    if (!box) { box = document.createElement('div'); box.id = 'resultLv'; document.getElementById('resultXp').after(box); }
    last = [r, hint, help]; box.classList.toggle('hidden', !r && !hint && !help); if (!r && !hint && !help) return;
    const s = save(), i = s.levelInfo, free = s.freePoints, up = r && r.after > r.before;
    box.innerHTML = (r && r.gain ? '<span class="g">+' + r.gain + ' XP</span>' : '') + '<b>YOUR PASSIVE · LV ' + i.level + '</b><br>' + progress(i) + bar(i) + (up ? '<div class="up">★ LEVEL ' + r.after + '!</div>' : '') +
      (hint ? '<div style="margin-bottom:8px">' + hint + '</div>' : '') + (free || hint ? '<button id="btnPassive">' + (free ? 'SPEND ' + pointsWord(free) : 'LOOK AT YOUR PASSIVE') + '</button>' : '') +
      (help ? '<div style="margin:8px 0">' + help.text + '</div><button id="btnFullLevel"' + (help.used ? ' disabled' : '') + '>' + (help.used ? help.done : help.label) + '</button>' : '');
    const h = box.querySelector('#btnFullLevel'); if (h) h.addEventListener('click', () => { help.run(); help.used = true; result(...last); });
    const b = box.querySelector('#btnPassive'); if (b) b.addEventListener('click', () => open());
  }
  // What the won fight dropped: ids, or one quiet line about this city's ULT (`dry` = its id) while it still hides.
  let lastDrop = null;
  function drops(ids, dry = null) {
    let box = document.getElementById('resultUlt');
    if (!box) { box = document.createElement('div'); box.id = 'resultUlt'; (document.getElementById('resultLv') || document.getElementById('resultXp')).before(box); }
    lastDrop = ids ? [ids, dry] : null; const some = !!(ids && ids.length); box.classList.toggle('hidden', !some && !dry); box.classList.toggle('dry', !some); if (!some && !dry) { box.innerHTML = ''; return; }
    const s = save();
    box.innerHTML = some ? ids.map((id, i) => { const u = DROPS[id].ult, on = s.ult === id; return '<div' + (i ? ' style="margin-top:12px"' : '') + '><span class="k">★ NEW ULT</span><b>' + u.name.toUpperCase() + '</b>' + u.desc + '<button data-u="' + id + '"' + (on ? ' disabled' : ' class="primary"') + '>' + (on ? 'EQUIPPED' : 'EQUIP FOR STORY FIGHTS') + '</button></div>'; }).join('') : 'No ULT this time. ' + sourceText(dry, s.dryOf(DROPS[dry].from.pack));
    box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { save().setUlt(b.dataset.u); save().seeUlts(); sfx.select(); drops(...lastDrop); }));
  }
  // The chip under the squad portraits in the city.
  function chip(box) {
    const s = save(), free = s.freePoints, b = document.createElement('div');
    b.className = 'lv' + (free ? ' pt' : ''); b.setAttribute('role', 'button'); b.textContent = 'LV ' + s.level + (free ? ' · ' + pointsWord(free) : '');
    b.addEventListener('click', (e) => { e.stopPropagation(); open(); }); box.appendChild(b);
  }
  return { open, close, isOpen, el: ov, result, drops, repaintResult: () => { if (last) result(...last); }, chip };
}
