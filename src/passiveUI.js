// The screen where you spend the points of your character's leveled passive (storyPassive.js), its box on the result screen
// and the small LV chip in the city. Markup + CSS from here; the numbers and the save live elsewhere.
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

export function createPassiveUI({ save, sfx, dev = false, onChange = () => {} }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const ov = document.createElement('div'); ov.id = 'plOv'; ov.className = 'overlay hidden'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Your passive');
  ov.innerHTML = '<div class="sheet panel"></div>'; document.body.appendChild(ov);
  const sheet = ov.firstChild, isOpen = () => !ov.classList.contains('hidden');
  const bar = (i) => '<span class="plBar"><i style="width:' + Math.round(100 * i.frac) + '%"></i></span>';
  const progress = (i) => (i.need ? i.into + '/' + i.need + ' XP to level ' + (i.level + 1) : 'highest level');

  function paint(focus) {
    const s = save(), i = s.levelInfo, free = s.freePoints, pts = s.points;
    sheet.innerHTML = '<button class="pfX" aria-label="Close">✕</button><h2>YOUR PASSIVE · LV ' + i.level + '</h2><div style="font-size:12px;color:#c2cbd8">' + progress(i) + '</div>' + bar(i) +
      '<p class="plSub">Win story fights for XP. Beaten packs come back, bosses never get stronger than their own level. Works in Story mode only.</p>' +
      '<div class="free">' + (free ? pointsWord(free) + ' TO SPEND' : 'NO POINTS LEFT · ONE PER LEVEL') + '</div>' +
      TRACK_IDS.map((t) => { const d = TRACKS[t], n = pts[t];
        return '<div class="tr"><button data-t="' + t + '" data-d="-1" aria-label="Take a point out of ' + d.name + '"' + (n ? '' : ' disabled') + '>−</button><div><b style="color:' + d.color + '">' + d.name.toUpperCase() + ' ' + n + '</b><small>' + (n ? trackText(t, n) : d.text) + '</small><span class="pips">' +
          Array.from({ length: TRACK_MAX }, (_, k) => '<i' + (k < n ? ' style="background:' + d.color + '"' : '') + '></i>').join('') + '</span></div><button data-t="' + t + '" data-d="1" aria-label="Put a point into ' + d.name + '"' + (free && n < TRACK_MAX ? '' : ' disabled') + '>+</button></div>'; }).join('') +
      '<button class="done primary">DONE</button>' + (dev ? '<div style="display:flex;gap:8px;margin-top:10px"><button class="dv" data-l="1" style="flex:1">DEV: LEVEL 1</button><button class="dv" data-l="' + (i.level + 3) + '" style="flex:1">DEV: +3 LEVELS</button></div>' : '');
    sheet.querySelectorAll('.dv').forEach((b) => b.addEventListener('click', () => { save().setLevel(+b.dataset.l); sfx.select(); paint(); onChange(); }));
    sheet.querySelectorAll('.tr button').forEach((b) => b.addEventListener('click', () => { if (save().spendPoint(b.dataset.t, +b.dataset.d)) { (+b.dataset.d > 0 ? sfx.select : sfx.deselect)(); paint(b); onChange(); } else sfx.error(); }));
    for (const q of ['.pfX', '.done']) sheet.querySelector(q).addEventListener('click', close);
    if (focus) { const same = sheet.querySelector('[data-t="' + focus.dataset.t + '"][data-d="' + focus.dataset.d + '"]'); if (same && !same.disabled) same.focus({ preventScroll: true }); }
  }
  function open() { sfx.select(); paint(); ov.classList.remove('hidden'); sheet.scrollTop = 0; }
  function close() { if (!isOpen()) return; sfx.deselect(); ov.classList.add('hidden'); onChange(); }
  addEventListener('keydown', (e) => { if (isOpen() && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);

  // Result screen: r = addXp's answer, or null (not a story fight, or lost). `hint` = one line for whoever just lost to a boss.
  let last = null;
  function result(r, hint = '') {
    let box = document.getElementById('resultLv');
    if (!box) { box = document.createElement('div'); box.id = 'resultLv'; document.getElementById('resultXp').after(box); }
    last = [r, hint]; box.classList.toggle('hidden', !r && !hint); if (!r && !hint) return;
    const s = save(), i = s.levelInfo, free = s.freePoints, up = r && r.after > r.before;
    box.innerHTML = (r && r.gain ? '<span class="g">+' + r.gain + ' XP</span>' : '') + '<b>YOUR PASSIVE · LV ' + i.level + '</b><br>' + progress(i) + bar(i) + (up ? '<div class="up">★ LEVEL ' + r.after + '!</div>' : '') +
      (hint ? '<div style="margin-bottom:8px">' + hint + '</div>' : '') + (free || hint ? '<button id="btnPassive">' + (free ? 'SPEND ' + pointsWord(free) : 'LOOK AT YOUR PASSIVE') + '</button>' : '');
    const b = box.querySelector('button'); if (b) b.addEventListener('click', open);
  }
  // The chip under the squad portraits in the city.
  function chip(box) {
    const s = save(), free = s.freePoints, b = document.createElement('div');
    b.className = 'lv' + (free ? ' pt' : ''); b.setAttribute('role', 'button'); b.textContent = 'LV ' + s.level + (free ? ' · ' + pointsWord(free) : '');
    b.addEventListener('click', (e) => { e.stopPropagation(); open(); }); box.appendChild(b);
  }
  return { open, close, isOpen, el: ov, result, repaintResult: () => { if (last) result(...last); }, chip };
}
