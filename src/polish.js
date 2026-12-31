// Capsule Coliseum v2.33 — polish UI built from JS (no index.html markup needed):
//  - the ⚙ battle settings panel (loudness of every kind of sound, danger zone, move path preview, impact effects),
//  - the anime-style Commander ULT cut-in banner,
//  - the "restoring graphics" note shown while iPhone Safari gives the WebGL context back.

const CSS = `
#btnGear{position:relative}
#btnGear.dz::after{content:'';position:absolute;right:5px;top:5px;width:7px;height:7px;border-radius:50%;background:#ff4d5e;box-shadow:0 0 6px #ff4d5e}
#setPanel{position:absolute;right:calc(8px + var(--sar,0px));top:calc(62px + var(--sat,0px));z-index:12;width:min(300px,calc(100vw - 16px));padding:10px 12px;border-radius:14px;display:flex;flex-direction:column;gap:2px;max-height:calc(100dvh - 74px - var(--sat,0px) - var(--sab,0px));overflow-y:auto}
#setPanel.hidden{display:none}
body:has(#setPanel:not(.hidden)) :is(#jumpBtn,#ultBtn,#btnDanger,#circleArrow,#say){visibility:hidden!important}
#setPanel h4{margin:0 0 4px;flex:none;font-size:11px;letter-spacing:.22em;color:#a9c4e6;font-weight:900}
#setPanel #setSound{flex:none;margin-bottom:10px}
#setPanel .srow{display:flex;flex:none;align-items:center;gap:10px;padding:4px 0;border-top:1px solid #ffffff14}
#setPanel .srow:first-of-type{border-top:0}
#setPanel .srow .tx{flex:1;min-width:0;font-size:13px;font-weight:800;color:#e8f2ff;line-height:1.2}
#setPanel .srow .tx small{display:block;font-size:10.5px;font-weight:600;color:#9fb4cf;margin-top:2px}
#setPanel .srow button{flex:none;width:62px;min-height:44px;padding:0;font-size:12px;font-weight:900;letter-spacing:.06em}
#setPanel .srow button.on{background:linear-gradient(#1f7a4a,#125a34);border-color:#5df0a0;color:#dfffe9}
#setPanel .srow.sub{border-top:0;padding-top:0;cursor:pointer;letter-spacing:normal;text-transform:none;margin:0}
#setPanel .srow.sub .tx,#setPanel .srow.sub .tx small{letter-spacing:normal}
#setPanel .srow.sub input{flex:none;width:22px;height:22px;margin:0 2px 0 4px;accent-color:#7fe3ff}
#setPanel .srow input#setFocus{flex:none;width:96px;height:44px;margin:0;accent-color:#7fe3ff}
#setPanel .srow .fv{flex:none;width:52px;text-align:right;font-size:11px;font-weight:900;letter-spacing:.06em;color:#bfe3ff}
#cutIn{position:fixed;left:0;right:0;top:30%;height:min(150px,24vh);z-index:16;pointer-events:none;display:none;overflow:hidden}
#cutIn.show{display:block}
#cutIn .band{position:absolute;inset:0;transform:skewY(-6deg);background:linear-gradient(90deg,#0b1220ee,var(--cc) 55%,#0b1220ee);border-top:3px solid #fff;border-bottom:3px solid #fff;box-shadow:0 0 30px var(--cc)}
#cutIn .band::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,#ffffff18 0 2px,transparent 2px 26px);animation:ciLines .9s linear}
#cutIn .who{position:absolute;top:50%;display:flex;align-items:center;gap:14px;transform:translateY(-50%)}
#cutIn .pic{width:min(104px,18vh);height:min(104px,18vh);border-radius:12px;border:3px solid #fff;object-fit:cover;background:#0b1220;box-shadow:0 0 24px var(--cc);flex:none}
#cutIn .pic.px{image-rendering:pixelated}
#cutIn .tx{color:#fff;text-shadow:0 3px 14px #000;max-width:calc(88vw - min(104px,18vh) - 14px)}
#cutIn .tx small{display:block;font-size:11px;letter-spacing:.32em;font-weight:900;opacity:.85}
#cutIn .tx b{display:block;font-size:clamp(20px,6.2vw,42px);font-weight:950;letter-spacing:.06em;line-height:1.05;font-style:italic}
#cutIn.p .band{animation:ciInL 1s cubic-bezier(.2,.8,.2,1) both}
#cutIn.e .band{animation:ciInR 1s cubic-bezier(.2,.8,.2,1) both}
#cutIn.p .who{left:6%;animation:ciWhoL 1s cubic-bezier(.2,.8,.2,1) both}
#cutIn.e .who{right:6%;flex-direction:row-reverse;text-align:right;animation:ciWhoR 1s cubic-bezier(.2,.8,.2,1) both}
#cutIn .brush{display:none}
html.ink #cutIn{overflow:visible}
html.ink #cutIn .brush{display:block;position:absolute;left:-22%;right:-22%;top:-125%;bottom:-125%;background:url(assets/fx/stroke.webp) center/100% 100% no-repeat}
html.ink #cutIn .band{border-color:#120f0c;inset:9% 0;background:linear-gradient(90deg,#120f0ce6,var(--cc) 58%,#120f0ce6)}
html.ink #cutIn.p .brush{animation:ciInL 1s cubic-bezier(.2,.8,.2,1) both}
html.ink #cutIn.e .brush{animation:ciInR 1s cubic-bezier(.2,.8,.2,1) both}
@keyframes ciInL{0%{transform:skewY(-6deg) translateX(-105%);opacity:1}18%,82%{transform:skewY(-6deg) translateX(0);opacity:1}100%{transform:skewY(-6deg) translateX(105%);opacity:.2}}
@keyframes ciInR{0%{transform:skewY(-6deg) translateX(105%);opacity:1}18%,82%{transform:skewY(-6deg) translateX(0);opacity:1}100%{transform:skewY(-6deg) translateX(-105%);opacity:.2}}
@keyframes ciWhoL{0%{transform:translate(-140%,-50%)}22%{transform:translate(0,-50%)}80%{transform:translate(9%,-50%);opacity:1}100%{transform:translate(160%,-50%);opacity:0}}
@keyframes ciWhoR{0%{transform:translate(140%,-50%)}22%{transform:translate(0,-50%)}80%{transform:translate(-9%,-50%);opacity:1}100%{transform:translate(-160%,-50%);opacity:0}}
@keyframes ciLines{from{background-position:0 0}to{background-position:260px 0}}
@media (prefers-reduced-motion:reduce){#cutIn .band,#cutIn .brush,#cutIn .who{animation-duration:1ms!important}}
#preview .kob{display:inline-block;background:#e8213f;color:#fff;font-weight:950;padding:1px 7px;border-radius:6px;letter-spacing:.1em;box-shadow:0 0 10px #ff2a4a99;margin-right:2px}
#card .bar::before{content:'';position:absolute;z-index:1;left:var(--fa,0%);top:0;bottom:0;width:var(--fw,0%);background:repeating-linear-gradient(120deg,#fff3ee 0 4px,#e8213f 4px 8px)}#card .bar.heal::before{background:#43d17a}
body.rush #btnSpeed{outline:3px solid #ffd75a;outline-offset:1px}
#hint.next{pointer-events:auto;cursor:pointer;min-height:44px;box-sizing:border-box;border-color:#5df0a0;padding:5px 16px;display:flex;flex-direction:column;justify-content:center;gap:1px;touch-action:manipulation}#hint.next small{font-size:10.5px;opacity:.8}#hint.next b{font-size:13.5px;white-space:nowrap}#hint.next{width:max-content;padding:5px 12px}html.ink #hint.next{background:#3556e8;color:#fff}
#preview .pvK{font-size:14.5px}#preview .pvT{font-size:11px;font-weight:700;opacity:.88;margin-top:2px}
#preview .pvHow{display:flex;gap:8px;justify-content:center;margin:2px 0 6px}#preview .pvHow button{min-height:44px;padding:0 14px;font-size:12.5px;font-weight:900;opacity:.6}#preview .pvHow button.on{opacity:1;outline:2px solid #c98a2e;outline-offset:1px}
#preview .kob.maybe{background:#7a2433;box-shadow:none}
#setPanel #setTime{min-width:84px;font-size:11.5px;padding-left:6px;padding-right:6px}
#setPanel .srow.vo{display:none}body.hasVoices #setPanel .srow.vo{display:flex}   /* only once there are recordings */
html.lite *{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
#glNote{position:fixed;left:50%;top:45%;transform:translate(-50%,-50%);z-index:40;padding:14px 18px;border-radius:14px;text-align:center;font-weight:800;color:#e8f2ff;display:none;max-width:80vw}
#glNote.show{display:block}
#glNote button{margin-top:10px;min-height:40px;padding:0 16px}
`;

export function initPolish({ settings, saveSettings, sfx, onChange, onLog = null, onKeys = null, onQuality = null, onMap = null, dev = null, auto = null, soundRows }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  const gear = document.createElement('button');
  gear.id = 'btnGear'; gear.className = 'panel'; gear.setAttribute('aria-label', 'Battle settings'); gear.textContent = '⚙';
  document.getElementById('btnMusic').after(gear);
  const panel = document.createElement('div');
  panel.id = 'setPanel'; panel.className = 'panel hidden';
  const row = (id, label, sub) => '<div class="srow"><div class="tx">' + label + '<small>' + sub + '</small></div><button id="' + id + '"></button></div>';
  panel.innerHTML = '<h4>SOUND</h4><div id="setSound"></div><h4>BATTLE SETTINGS</h4>' +
    '<div class="srow"><div class="tx">Battle log<small>Everything that happened this fight</small></div><button id="setLog">OPEN</button></div>' +
    '<div class="srow"><div class="tx">Timing<small id="setTimeS"></small></div><button id="setTime"></button></div>' +
    row('setDanger', 'Danger zone', 'Red tiles: where enemies can hit you next turn') +
    row('setPath', 'Move path preview', 'Tap a blue tile to see the route, tap again to go') +
    row('setJuice', 'Impact effects', 'Ink splashes, hit-stop, ULT cut-ins and finishes') +
    row('setChat', 'Character dialog', 'Short lines between your commander and capsules') +
    row('setVoices', 'Fight voices', 'Short shouts: hi, what, dangerous. Movies keep their sound').replace('srow', 'srow vo') +
    '<div class="srow"><div class="tx">Focus fade<small>Other pieces fade when you pick one</small></div><input id="setFocus" type="range" min="0" max="1" step="0.05" aria-label="Focus fade strength"><span class="fv" id="setFocusV"></span></div>' +
    '<label class="srow sub" id="setFoesRow"><input id="setFadeFoes" type="checkbox"><span class="tx">Fade enemies too<small>Off: only your own pieces fade</small></span></label>' +
    '<div class="srow"><div class="tx">Graphics<small id="setQualS"></small></div><button id="setQual">AUTO</button></div>' +
    '<div class="srow pcOnly"><div class="tx">Mouse + keyboard<small>All the controls in one list (key H)</small></div><button id="setKeys">SHOW</button></div>' +
    (auto ? '<div class="srow"><div class="tx">Auto play<small>Dev: the computer plays your side, on or off any time</small></div><button id="setAuto"></button></div>' : '') +
    (onMap ? '<div class="srow"><div class="tx">Travel map<small>Dev: leave this fight and go anywhere</small></div><button id="setMap">OPEN</button></div>' : '') +
    (dev ? '<div class="srow"><div class="tx">Dev mode<small id="setDevS">Cheats and test buttons. Reloads the game</small></div><button id="setDev"></button></div>' : '');
  document.getElementById('hud').appendChild(panel);
  soundRows.add(document.getElementById('setSound'));

  const toggles = { setDanger: 'danger', setPath: 'pathPreview', setJuice: 'juice', setChat: 'chatter', setVoices: 'voices' };
  // v2.157 timed shots and parries: who wants them easier picks it here, bosses and Ranked included
  const TIME_TXT = { standard: 'Timed shots and parries at full speed', relaxed: 'More time, and a ! when to tap', auto: 'No tapping: always a good hit or a parry, never the gold bonus' };
  const paintTime = () => { const v = TIME_TXT[settings.timing] ? settings.timing : 'standard', b = document.getElementById('setTime'); b.textContent = v.toUpperCase(); b.classList.toggle('on', v !== 'standard'); document.getElementById('setTimeS').textContent = TIME_TXT[v]; };
  document.getElementById('setTime').addEventListener('click', (e) => { e.stopPropagation(); const k = Object.keys(TIME_TXT); settings.timing = k[(k.indexOf(settings.timing) + 1) % k.length]; saveSettings(); sfx.select(); paintTime(); onChange('timing'); });
  const paint = () => {
    paintTime();
    for (const [id, k] of Object.entries(toggles)) { const b = document.getElementById(id); b.textContent = settings[k] ? 'ON' : 'OFF'; b.classList.toggle('on', !!settings[k]); b.setAttribute('aria-pressed', String(!!settings[k])); }
    gear.classList.toggle('dz', !!settings.danger);
    const f = +settings.focusFade || 0, fi = document.getElementById('setFocus');
    if (document.activeElement !== fi) fi.value = String(f);
    document.getElementById('setFadeFoes').checked = settings.fadeFoes !== false;
    document.getElementById('setFoesRow').style.opacity = f <= 0.001 ? '.45' : '';
    document.getElementById('setFocusV').textContent = f <= 0.001 ? 'OFF' : f < 0.25 ? 'SOFT' : f < 0.5 ? 'LIGHT' : f < 0.8 ? 'MEDIUM' : 'STRONG';
  };
  // v2.47 (Justin): how much the other pieces fade while you pick one, Off to Strong
  const fi = document.getElementById('setFocus');
  fi.addEventListener('input', (e) => { e.stopPropagation(); settings.focusFade = +fi.value; settings.focusSet = true; paint(); onChange('focusFade'); });
  fi.addEventListener('change', () => { saveSettings(); sfx.tick(); });
  const ff = document.getElementById('setFadeFoes');
  document.getElementById('setFoesRow').addEventListener('click', (e) => e.stopPropagation());
  ff.addEventListener('change', () => { settings.fadeFoes = ff.checked; saveSettings(); sfx.select(); paint(); onChange('fadeFoes'); });
  for (const [id, k] of Object.entries(toggles)) document.getElementById(id).addEventListener('click', (e) => {
    e.stopPropagation(); settings[k] = !settings[k]; saveSettings(); sfx.select(); paint(); onChange(k);
  });
  const open = (on) => { if (on) paint(); panel.classList.toggle('hidden', !on); gear.classList.toggle('on', on); };
  gear.addEventListener('click', (e) => { e.stopPropagation(); open(panel.classList.contains('hidden')); sfx.tick(); });
  // Tapping anywhere else closes it (the tap still goes through to the board).
  document.addEventListener('pointerdown', (e) => { if (!panel.classList.contains('hidden') && !panel.contains(e.target) && e.target !== gear) open(false); }, true);
  if (onMap) document.getElementById('setMap').addEventListener('click', (e) => { e.stopPropagation(); open(false); onMap(); });
  document.getElementById('setLog').addEventListener('click', (e) => { e.stopPropagation(); open(false); if (onLog) onLog(); });
  document.getElementById('setQual').addEventListener('click', (e) => { e.stopPropagation(); if (onQuality) onQuality(); });
  document.getElementById('setKeys').addEventListener('click', (e) => { e.stopPropagation(); open(false); if (onKeys) onKeys(); });
  let paintAuto = null;
  if (auto) {   // v2.113 cheats on: the computer plays your side (also the round AUTO button and key P)
    const b = document.getElementById('setAuto');
    paintAuto = () => { b.textContent = auto.on() ? 'ON' : 'OFF'; b.classList.toggle('on', auto.on()); b.disabled = !auto.ok(); };
    b.addEventListener('click', (e) => { e.stopPropagation(); auto.set(); }); paintAuto();
  }
  if (dev) {   // v2.69 testers only: cheats on / off. In a fight it asks once more, because the reload ends the fight.
    const b = document.getElementById('setDev'), note = document.getElementById('setDevS'), idle = note.textContent; let sure = null;
    const show = () => { b.textContent = dev.on ? 'ON' : 'OFF'; b.classList.toggle('on', dev.on); b.setAttribute('aria-pressed', String(dev.on)); note.textContent = idle; };
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (dev.ask() && !sure) { sfx.select(); b.textContent = 'SURE?'; note.textContent = 'This fight will be lost. Tap again to switch'; sure = setTimeout(() => { sure = null; show(); }, 3000); return; }
      clearTimeout(sure); sure = null; dev.set();
    });
    show();
  }
  paint();

  // ULT cut-in: a slanted band slides across with the leader's portrait and the ULT name (~1 s).
  const ci = document.createElement('div'); ci.id = 'cutIn'; ci.setAttribute('aria-hidden', 'true'); document.body.appendChild(ci);
  let ciTimer = null;
  function cutIn({ side, color, src, pixel, name, ult, kind = 'ULTIMATE' }) {
    return new Promise((resolve) => {
      const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      ci.className = ''; void ci.offsetWidth;
      ci.style.setProperty('--cc', color);
      ci.innerHTML = '<i class="brush"></i><div class="band"></div><div class="who">' + (src ? '<img class="pic' + (pixel ? ' px' : '') + '" alt="" src="' + esc(src) + '">' : '') +
        '<div class="tx"><small>' + esc(name.toUpperCase()) + ' · ' + esc(kind) + '</small><b>' + esc(ult.toUpperCase()) + '</b></div></div>';
      ci.className = 'show ' + (side === 'player' ? 'p' : 'e');
      clearTimeout(ciTimer);
      ciTimer = setTimeout(() => { ci.className = ''; resolve(); }, 1000);
    });
  }

  const gl = document.createElement('div'); gl.id = 'glNote'; gl.className = 'panel'; document.body.appendChild(gl);
  function glNote(mode) {
    if (!mode) { gl.classList.remove('show'); return; }
    gl.innerHTML = mode === 'stuck' ? 'Graphics were reset by the phone.<br><button id="glReload" class="primary">RELOAD GRAPHICS</button>' : 'Restoring graphics…';
    gl.classList.add('show');
    const b = document.getElementById('glReload'); if (b) b.onclick = () => location.reload();
  }

  return { cutIn, glNote, paint, paintAuto, close: () => open(false) };
}
