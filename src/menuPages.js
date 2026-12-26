// Capsule Coliseum: the main menu in pages (v2.162). The front page only holds what you need for the next fight; everything else
// is one tap behind it. The markup is in index.html (`.mpg[data-page=...]`), what stands on it is painted by paintMenu in main.js.
//   A new menu option: put it on the page it belongs to (setup / settings / how / dev), not on the front.
//   A new page: another `.mpg` with a `.mBack` button, plus any button with data-open="<its name>".
const $ = (id) => document.getElementById(id);
const TAP = 450, NEAR = 40;   // double tap on an empty spot of a page = back

export function initMenuPages({ sfx, onPage }) {
  const menu = $('menu'), sheet = menu.querySelector('.sheet'), pages = [...menu.querySelectorAll('.mpg')], flat = !!window.__e2eFlatMenu;
  let at = 'main', mainTop = 0, last = null;
  const animate = (p, back) => { p.classList.remove('in', 'out'); void p.offsetWidth; p.classList.add('in'); if (back) p.classList.add('out'); };
  function show(id, quiet = false) {
    if (flat || id === at) return;
    const back = id === 'main'; if (at === 'main') mainTop = sheet.scrollTop;
    at = id; menu.dataset.at = id;
    for (const p of pages) { p.classList.toggle('hidden', p.dataset.page !== id); if (p.dataset.page === id && !quiet) animate(p, back); }
    sheet.scrollTop = back && !quiet ? mainTop : 0;
    if (!quiet) (back ? sfx.deselect : sfx.select)();
    onPage(id);
  }
  const back = () => show('main');
  if (flat) { menu.classList.add('flat', 'next'); $('testOpts').classList.remove('hidden'); }
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) { if (b.dataset.open) show(b.dataset.open); else if (b.classList.contains('mBack')) back(); return; }
    const p = e.target.closest('#skirmishOpts p.more, #skirmishOpts p.all'); if (p) { p.classList.toggle('more'); p.classList.toggle('all'); }
  });
  menu.addEventListener('click', (e) => {   // on the click, not the lift: otherwise the second tap would also press what comes up underneath
    if (at === 'main' || e.target.closest('button,input,select,a,label,p')) { last = null; return; }
    const now = performance.now();
    if (last && now - last.t < TAP && Math.hypot(e.clientX - last.x, e.clientY - last.y) < NEAR) { last = null; back(); return; }
    last = { t: now, x: e.clientX, y: e.clientY };
  });
  if (!flat) for (const p of menu.querySelectorAll('#skirmishOpts .group p')) p.classList.add('more');
  // MORE / LESS under a card (.mFold): the small print of the rank, the rival and the story place.
  const folds = {};
  function fold(box, id) {
    if (flat) folds[id] = true;
    box.classList.add('mFold'); box.classList.toggle('open', !!folds[id]);
    const b = document.createElement('button'); b.className = 'mMore'; b.textContent = folds[id] ? 'LESS' : 'MORE'; b.setAttribute('aria-expanded', !!folds[id]); box.appendChild(b);
    b.addEventListener('click', () => { folds[id] = !folds[id]; sfx.select(); box.classList.toggle('open', folds[id]); b.textContent = folds[id] ? 'LESS' : 'MORE'; b.setAttribute('aria-expanded', !!folds[id]); onPage(at); });
  }
  function toggle(btn, box) { const b = $(btn), x = $(box); b.addEventListener('click', () => { const hid = x.classList.toggle('hidden'); b.setAttribute('aria-expanded', !hid); sfx.select(); onPage(at); }); }
  toggle('btnTests', 'testOpts');
  $('btnNextFight').addEventListener('click', () => { const on = menu.classList.toggle('next'); $('btnNextFight').setAttribute('aria-expanded', on); sfx.select(); });
  return { show, back, fold, flat, reset: () => { if (flat) return; menu.classList.remove('next'); $('btnNextFight').setAttribute('aria-expanded', false); show('main', true); }, get at() { return at; } };
}
