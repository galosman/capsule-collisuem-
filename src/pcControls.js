// Keyboard + mouse controls for the PC (v2.125, Justin: "controls ... would help"). EVERY key of a fight is in KEYS, one line
// per action, so a "choose your own keys" screen only has to change that table. main.js (pcAct) says what an action does;
// walking around the cities is in explore.js, its keys are only listed here (HUB). The mouse is in main.js, "input".

// keys = KeyboardEvent.key in lower case · hold = works while held down · btn = the button that shows the key as a small badge
export const KEYS = [
  { id: 'up', keys: ['w'], hold: true }, { id: 'left', keys: ['a'], hold: true }, { id: 'down', keys: ['s'], hold: true }, { id: 'right', keys: ['d'], hold: true },
  { id: 'turnL', keys: ['q'], hold: true }, { id: 'turnR', keys: ['e'], hold: true },
  { id: 'confirm', keys: [' ', 'enter'], label: 'Confirm: attack, walk the shown path, use the skill or ULT' },
  { id: 'back', keys: ['escape'], label: 'Back, then the menu' },
  { id: 'next', keys: ['tab'], label: 'Next character (Shift + Tab: previous)' },
  { id: 'prevMine', keys: ['arrowleft'] }, { id: 'nextMine', keys: ['arrowright'] }, { id: 'prevFoe', keys: ['arrowup'] }, { id: 'nextFoe', keys: ['arrowdown'] },
  { id: 'skill', keys: ['f'], label: 'Skill', btn: 'btnAbility' },
  { id: 'ult', keys: ['r'], label: 'ULT', btn: 'ultBtn' },
  { id: 'sub', keys: ['b'], label: 'Sub (piece in your safe zone)', btn: 'subBtn' },
  { id: 'snap', keys: ['g'], label: 'Snap early (London Beak), dome (Therma), transform / second skill (Puffy & Ruffy)', btn: 'btnSnap' },
  { id: 'undo', keys: ['z'], label: 'Undo', btn: 'btnUndo' },
  { id: 'end', keys: ['n'], label: 'End turn', btn: 'btnEnd' },
  { id: 'cam', keys: ['c'], label: 'Change camera', btn: 'btnView' },
  { id: 'danger', keys: ['x'], label: 'Danger zone', btn: 'btnDanger' },
  { id: 'team', keys: ['t'], label: 'Team list', btn: 'jumpBtn' },
  { id: 'speed', keys: ['v'], label: 'Battle speed 1x / 2x', btn: 'btnSpeed' },
  { id: 'log', keys: ['l'], label: 'Battle log' },
  { id: 'help', keys: ['h'], label: 'This list' }
];
export const actionFor = (key) => { const k = String(key).toLowerCase(); return KEYS.find((a) => a.keys.includes(k)) || null; };
const CAP = { ' ': 'Space', enter: 'Enter', escape: 'Esc', tab: 'Tab', arrowleft: '◀', arrowright: '▶', arrowup: '▲', arrowdown: '▼' };
export const keyCap = (k) => CAP[k] || k.toUpperCase();
const capOf = (id) => keyCap(KEYS.find((a) => a.id === id).keys[0]);

// The list behind "Controls": [keys, what they do]
export function controlList() {
  const line = (id) => { const a = KEYS.find((x) => x.id === id); return [a.keys.map(keyCap), a.label]; };
  return [
    ['MOUSE', [
      [['Click'], 'Pick a character, a tile or an enemy. Click again to confirm'],
      [['Right click'], 'Back. On a character: its full card'],
      [['Left drag'], 'Move the camera (turns it in the MAP and BEHIND views)'],
      [['Right drag'], 'Turn the camera'],
      [['Wheel'], 'Zoom']
    ]],
    ['KEYBOARD, IN A FIGHT', [
      [['up', 'left', 'down', 'right'].map(capOf), 'Move the camera'], [['turnL', 'turnR'].map(capOf), 'Turn the camera'],
      line('confirm'), line('back'), line('next'), [['1–9'], 'Pick that character'],
      [['prevMine', 'nextMine'].map(capOf), 'Your characters'], [['prevFoe', 'nextFoe'].map(capOf), 'Look at the enemies'],
      ...KEYS.filter((a) => a.btn).map((a) => line(a.id)), line('log'), line('help')
    ]],
    ['TIMING PROMPTS', [[['Space'], 'Your tap: aim bar, parry. Hold it to draw a bow'], [['Click'], 'Duck Shoot targets']]],
    ['WALKING AROUND', [[['W', 'A', 'S', 'D'], 'Walk (or click where to go)'], [['E', 'Space'], 'Talk, open, fight'], [['C'], 'Change camera'], [['Esc'], 'Back to the menu']]]
  ];
}
// Touch wording to mouse wording, for the hint line.
export const mouseWords = (t) => t.replace(/hold any piece for full info/g, 'right click any piece for its card').replace(/\bTAP\b/g, 'CLICK').replace(/\bTap\b/g, 'Click').replace(/\btap\b/g, 'click');

const CSS = `
body.keys:not(.gp) [data-key]::before{content:attr(data-key);position:absolute;top:-7px;right:-5px;z-index:3;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:5px;background:#f4ead2;color:#17130e;border:1.5px solid #17130e;font:900 10px/15px system-ui,-apple-system,sans-serif;letter-spacing:0;text-align:center;pointer-events:none;box-shadow:0 2px 0 #17130e88}
body.keys .keyRel{position:relative}
body:not(.pc) .pcOnly{display:none!important}
#kcOv{position:fixed;inset:0;z-index:70;display:flex;align-items:center;justify-content:center;padding:16px;background:#04070dc4}
#kcOv.hidden{display:none}
#kcOv .kcBox{width:min(820px,100%);max-height:100%;overflow-y:auto;padding:18px 22px;border-radius:16px;background:#0b1526;border:1px solid #ffffff2a;color:#e8f2ff;font:600 13px/1.35 system-ui,-apple-system,sans-serif}
#kcOv h3{margin:0 0 4px;font-size:18px;letter-spacing:.08em}
#kcOv .kcCols{columns:2;column-gap:28px}
#kcOv section{break-inside:avoid-column;margin:0 0 10px}#kcOv section.long{break-inside:auto}
#kcOv h4{margin:8px 0 4px;font-size:11px;letter-spacing:.16em;color:#a9c4e6}
#kcOv .kr{display:flex;gap:10px;align-items:baseline;padding:4px 0;border-top:1px solid #ffffff12;break-inside:avoid}
#kcOv .kr span:first-child{flex:none;width:112px;display:flex;flex-wrap:wrap;gap:3px}
#kcOv kbd{display:inline-block;min-width:20px;padding:1px 6px;box-sizing:border-box;border-radius:5px;background:#f4ead2;color:#17130e;font:800 11px/17px system-ui,-apple-system,sans-serif;text-align:center}
#kcOv button{display:block;margin:12px 0 0 auto;min-height:44px;padding:0 24px}
@media (max-width:640px){#kcOv .kcCols{columns:1}}
`;

// on(id, event) does the action and says whether it was one (true = the key is used up). digit(n) = keys 1-9.
export function initPcControls({ on, digit, sfx, quiet = () => false }) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const body = document.body, held = new Set();
  const fine = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (matchMedia('(any-hover: hover) and (any-pointer: fine)').matches) body.classList.add('pc');

  let ov = null;
  const isOpen = () => !!ov && !ov.classList.contains('hidden');
  function open(v = true) {
    if (v && !ov) {
      ov = document.createElement('div'); ov.id = 'kcOv'; ov.className = 'hidden'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Controls');
      ov.innerHTML = '<div class="kcBox"><h3>CONTROLS</h3><div class="kcCols">' + controlList().map(([h, rows]) => '<section' + (rows.length > 8 ? ' class="long"' : '') + '><h4>' + h + '</h4>' +
        rows.map(([k, t]) => '<div class="kr"><span>' + k.map((x) => '<kbd>' + x + '</kbd>').join('') + '</span><span>' + t + '</span></div>').join('') + '</section>').join('') + '</div><button class="primary" id="kcDone">DONE</button></div>';
      body.appendChild(ov);
      ov.addEventListener('click', (e) => { if (e.target === ov || e.target.id === 'kcDone') { sfx.deselect(); open(false); } });
    }
    held.clear(); if (ov) ov.classList.toggle('hidden', !v);
  }
  // While the list is open it owns the keyboard.
  addEventListener('keydown', (e) => {
    if (!isOpen()) return; e.stopImmediatePropagation();
    if (['escape', 'enter', ' ', 'h'].includes(e.key.toLowerCase())) { e.preventDefault(); if (!e.repeat) { sfx.deselect(); open(false); } }
  }, true);

  let tagged = false;
  function badges() {
    body.classList.add('pc', 'keys'); if (tagged) return; tagged = true;
    for (const a of KEYS) { const el = a.btn && document.getElementById(a.btn); if (!el) continue; el.dataset.key = keyCap(a.keys[0]); if (getComputedStyle(el).position === 'static') el.classList.add('keyRel'); }
  }
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !/^(range|checkbox)$/.test(e.target.type))) return;
    if (e.target && e.target.type === 'range' && /^Arrow/.test(e.key)) return;
    const n = /^[1-9]$/.test(e.key) ? +e.key : 0, a = n ? null : actionFor(e.key);
    if (!n && !a) return;
    if (a && a.hold) { if (!quiet()) { held.add(a.id); badges(); } return; }
    if (e.repeat && !['prevMine', 'nextMine', 'prevFoe', 'nextFoe', 'next'].includes(a && a.id)) { if (a && a.id === 'confirm' && !quiet()) e.preventDefault(); return; }
    if (n ? digit(n) : on(a.id, e)) { e.preventDefault(); if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur(); if (!quiet()) badges(); }
  });
  addEventListener('keyup', (e) => { const a = actionFor(e.key); if (!a) return; held.delete(a.id); if (a.id === 'confirm') on('confirmUp', e); });
  addEventListener('blur', () => held.clear());
  addEventListener('pointerdown', (e) => { if (e.isTrusted && e.pointerType === 'touch') body.classList.remove('keys'); }, true);

  return { held, open, isOpen, get mouse() { return fine(); }, words: (t) => (fine() ? mouseWords(t) : t) };
}
