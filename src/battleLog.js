// Capsule Coliseum v2.58 — battle log (Justin: "a player log to see what's happening throughout the game").
// The ticker only shows the last 3 lines for a few seconds; this keeps every line of the current fight, grouped by turn.
// No HUD piece of its own: it opens from ⚙ Battle settings (BATTLE LOG · OPEN) and from the result screen (VIEW LOG).
//
// main.js feeds it: logLine() = ticker + log, logNote() = log only (steps, burns, interceptions: too small for the ticker).
// add() writes a row now; defer() holds a row until the line it belongs to is written (a KO or an interception
// happens while the hit is still being animated, before its "A hits B for 20" line exists).

const CSS = `
#logOv{z-index:21}
#logOv .sheet{display:flex;flex-direction:column;width:min(520px,100%);height:min(640px,100%);padding:14px 14px 12px;text-align:left;overflow:hidden}
body.tmOn #logOv{display:none}
#logOv .lh{display:flex;align-items:center;gap:8px;margin-bottom:8px}
#logOv .lh h2{flex:1;margin:0;font-size:15px;letter-spacing:.16em;font-weight:900;color:#e8f2ff}
#logOv .lh button{flex:none;width:44px;min-height:44px;padding:0;font-size:18px}
#logOv .lf{display:flex;gap:6px;margin-bottom:8px}
#logOv .lf button{flex:1;min-height:44px;padding:0 4px;font-size:11px;font-weight:900;letter-spacing:.08em;opacity:.65}
#logOv .lf button.on{opacity:1;border-color:#7fcaff;color:#fff}
#logList{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;touch-action:pan-y;padding-right:4px}
#logList .lt{position:sticky;top:0;z-index:1;margin:8px 0 4px;padding:5px 8px;border-radius:5px;background:#1c2a40;color:#cfe3ff;font-size:10.5px;font-weight:900;letter-spacing:.14em}
#logList .lt:first-child{margin-top:0}
#logList .lt.e{background:#43202a;color:#ffd0d6}
#logList .lr{margin:0 0 3px;padding:4px 8px 4px 9px;border-left:3px solid #ffffff2e;font-size:13px;line-height:1.35;color:#d6e0ee;overflow-wrap:anywhere}
#logList .lr.p{border-color:#58baff}#logList .lr.p b{color:#7fcaff}
#logList .lr.e{border-color:#ff6a80}#logList .lr.e b{color:#ff9aa9}
#logList .lr.minor{font-size:12px;opacity:.72}
#logList .lr.ko{background:#ffffff14;font-weight:800;color:#fff}
#logList .lr.say{font-style:italic;color:#f0e6cf}#logList .lr.say b{font-style:normal}
#logList .none{padding:20px 8px;text-align:center;color:#9fb4cf;font-size:13px}
`;

const FILTERS = { all: 'ALL', p: 'YOU', e: 'ENEMY', ko: 'KOs' };
const MAX_ROWS = 1500;   // far beyond a normal fight; only keeps a very long one from growing without end

export function createBattleLog({ sfx = null, onOpen = () => {} } = {}) {
  let rows = [], held = [], filter = 'all', ov = null, list = null;

  // ---- data (no DOM needed) ----
  const push = (r) => { rows.push(r); if (rows.length > MAX_ROWS) rows.splice(0, rows.length - MAX_ROWS); };
  const flush = () => { if (!held.length) return; const h = held; held = []; h.forEach(push); paint(); };
  // Speech can start in the middle of a hit's animation: it waits with the held rows instead of releasing them early.
  const add = (html, side = '', kind = '') => { if (kind === 'say' && held.length) { defer(html, side, kind); return; } push({ html, side, kind }); if (held.length) flush(); else paint(); };
  const defer = (html, side = '', kind = '') => { held.push({ html, side, kind }); };
  const turn = (n, team) => { flush(); push({ turn: n, side: team === 'player' ? 'p' : 'e', html: 'TURN ' + n + ' · ' + (team === 'player' ? 'YOU' : 'ENEMY'), kind: 'turn' }); paint(); };
  const clear = () => { rows = []; held = []; filter = 'all'; paint(); };
  // Undo takes a move back, so its rows go too. A mark is the last row written before the move.
  const mark = () => rows[rows.length - 1] || null;
  const rewind = (m) => { const i = m ? rows.indexOf(m) : -1; if (m && i < 0) return; rows.length = i + 1; held = []; paint(); };
  // Rows for a filter; a turn header stays only if something under it does.
  function visible(f = filter) {
    if (f === 'all') return rows.slice();
    const out = []; let head = null;
    for (const r of rows) {
      if (r.kind === 'turn') { head = r; continue; }
      if (f === 'ko' ? r.kind !== 'ko' : r.side !== f) continue;
      if (head) { out.push(head); head = null; }
      out.push(r);
    }
    return out;
  }

  // ---- overlay ----
  const isOpen = () => !!ov && !ov.classList.contains('hidden');
  function paint(toEnd = false) {
    if (!isOpen()) return;
    const stick = toEnd || list.scrollHeight - list.scrollTop - list.clientHeight < 40;   // don't yank a reader who scrolled up
    const v = visible(), top = list.scrollTop;
    list.innerHTML = v.length ? v.map((r) => '<div class="' + (r.kind === 'turn' ? 'lt ' : 'lr ' + r.kind + ' ') + r.side + '">' + r.html + '</div>').join('') : '<div class="none">Nothing here yet.</div>';
    list.scrollTop = stick ? list.scrollHeight : top;
    for (const b of ov.querySelectorAll('.lf button')) { const on = b.dataset.f === filter; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }
  }
  function build() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    ov = document.createElement('div'); ov.id = 'logOv'; ov.className = 'overlay hidden';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Battle log');
    ov.innerHTML = '<div class="sheet panel"><div class="lh"><h2>BATTLE LOG</h2><button id="logX" aria-label="Close battle log">✕</button></div>' +
      '<div class="lf">' + Object.entries(FILTERS).map(([k, t]) => '<button data-f="' + k + '">' + t + '</button>').join('') + '</div><div id="logList"></div></div>';
    document.body.appendChild(ov); list = ov.querySelector('#logList');
    ov.addEventListener('click', (e) => {
      const b = e.target.closest('.lf button');
      if (b) { filter = b.dataset.f; if (sfx) sfx.tick(); paint(true); } else if (e.target === ov || e.target.closest('#logX')) close();
    });
    // While it is open the keyboard belongs to the log (arrows would otherwise step through the pieces behind it).
    addEventListener('keydown', (e) => { if (!isOpen()) return; e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } }, true);
  }
  function open() { if (!ov) build(); filter = 'all'; ov.classList.remove('hidden'); if (sfx) sfx.select(); paint(true); onOpen(); }
  function close() { if (isOpen()) { ov.classList.add('hidden'); if (sfx) sfx.tick(); } }

  // v2.155 for the fight that survives a reload
  const data = () => [...rows, ...held], restore = (list) => { rows = (list || []).slice(); held = []; filter = 'all'; paint(); };
  return { rows: data, restore, add, defer, flush, turn, clear, mark, rewind, visible, open, close, isOpen };
}
