// Capsule Coliseum: the win streak on screen (v2.154): the pill in the menu, the CUSTOMIZE drawer (watch dial, title, ally ring,
// Ink-Touched looks), the lines on the result screen, the unlock toast. Rules: streak.js, inkTouched.js. Dials: watchDial.js.
import { DIALS, STREAK_TITLES, STAR_TITLES, PLACE_TITLES, RING, winsFor, nextMilestone, rewardText, unlockToast } from './streak.js';
import { VARIANTS, VARIANT_IDS, INK, oddsText, inkSure } from './inkTouched.js';
import { dialSVG } from './watchDial.js';

const css = `
.stkPill{display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:99px;background:#0b1527;border:1px solid #2a4468;color:#eaf2ff;font-size:13px;font-weight:900;white-space:nowrap}
.stkPill.hot{border-color:#ff9d3c;box-shadow:0 0 12px #ff9d3c44}.stkPill small{font-weight:700;color:#9fb4d0;font-size:11px}
#stkNote{margin:0;text-align:center;min-height:0;font-size:11.5px;color:#9fb4d0;line-height:1.35}
#resultRun{display:flex;flex-direction:column;align-items:center;gap:8px;margin:0 auto 12px;max-width:380px}
#resultRun.hidden{display:none}
.inkGot{width:100%;box-sizing:border-box;display:flex;gap:9px;align-items:center;text-align:left;padding:5px 6px 5px 8px;border-radius:12px;background:radial-gradient(circle at 15% 50%,color-mix(in srgb,var(--v) 30%,#090c14),#090c14 70%);border:1.5px solid var(--v)}
.inkGot img{width:44px;height:44px;object-fit:contain;flex:none}.inkGot div{flex:1;min-width:0}.inkGot b{display:block;color:var(--v);font-size:10.5px;letter-spacing:.1em}.inkGot span{display:block;font-size:13px;font-weight:800;line-height:1.25;color:#fff}.inkGot button{flex:none;min-height:44px;padding:0 12px;font-size:11.5px}
.gotLine{font-size:12.5px;font-weight:800;line-height:1.35;color:#ffe3a1}
#btnFlex{position:relative}#btnFlex.dot::after{content:'';position:absolute;right:8px;top:8px;width:9px;height:9px;border-radius:50%;background:#ff4b5c;box-shadow:0 0 0 2px #0b1527}
#stkToast{position:fixed;z-index:80;left:50%;top:calc(12px + env(safe-area-inset-top,0px));transform:translate(-50%,-160%);width:max-content;max-width:min(92vw,520px);box-sizing:border-box;padding:11px 16px;border-radius:12px;background:#0b0f18;border:1.5px solid #e5b85b;color:#ffe3a1;font-size:13.5px;font-weight:800;line-height:1.35;text-align:center;box-shadow:0 8px 28px #000a;transition:transform .35s cubic-bezier(.2,1.3,.4,1);pointer-events:none}
#stkToast.on{transform:translate(-50%,0)}
#flex .fxS{margin:16px 0 8px;font-size:11px;letter-spacing:.16em;font-weight:900;color:#8dbfff;text-align:left}
#flex .fxG{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
#flex .fxB{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:86px;padding:8px 5px;border-radius:12px;background:#0b1527;border:1px solid #243b5a;color:#e6effc;font-size:11.5px;font-weight:800;line-height:1.2;text-align:center}
#flex .fxB small{font-size:10px;font-weight:700;color:#8ea3c0}#flex .fxB.on{border-color:#e5b85b;box-shadow:inset 0 0 0 1px #e5b85b}#flex .fxB.no{color:#5d7190;background:#0a111d;border-style:dashed}
#flex .fxB.t{min-height:52px}
#flex .fxV{display:flex;gap:10px;align-items:center;padding:8px 0;border-top:1px solid #1b2c45;text-align:left}#flex .fxV img{width:58px;height:58px;object-fit:contain;flex:none}#flex .fxV .n{font-size:13px;font-weight:800;margin-bottom:5px}
#flex .fxV .seg{flex-wrap:wrap}#flex .fxV .seg button{font-size:11px;min-height:44px;padding:0 9px}
#flex p{font-size:12px;color:#9fb4d0;line-height:1.4;text-align:left;margin:6px 0}
.wdial{flex:none;display:block}.wdial .num{animation:none}.wdial.shift .num{animation:dShift 5s linear infinite}.wdial.ember .crack{animation:dEmber 1.8s ease-in-out infinite}.wdial.cyan .rimglow{animation:dEmber 2.4s ease-in-out infinite}
@keyframes dShift{0%,100%{fill:#38e8ff}35%{fill:#2fb8c9}50%{fill:#7ff7e4}75%{fill:#38a4ff}}@keyframes dEmber{50%{opacity:.45}}
#turnDial{display:flex;margin:-3px 0}#turnDial:empty{display:none}
@media (max-width:460px){#turnChip.dial #apDots{display:none}}
@media (prefers-reduced-motion:reduce){.wdial *{animation:none!important}}
.vchip{display:inline-block;margin:4px 0 0;padding:5px 9px;border-radius:99px;border:1px solid var(--v,#5d7190);color:var(--v,#b9c8dd);font-size:10.5px;font-weight:900;letter-spacing:.04em;background:#0a0e17}
html #banner.ink{top:20%;color:var(--glow)!important;text-shadow:0 0 3px #05060a,0 0 6px #05060a,0 2px 14px #000,0 0 26px var(--glow)!important}html #banner.ink small{color:#fff;letter-spacing:.14em;text-shadow:0 0 4px #000,0 0 8px #000}
#cVar{color:var(--v);border:1px solid var(--v)}`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ctx: { fresh(set?) = the red dot, profile, sfx, roster, nameOf(type), thumb(type, variant), changed(), dev: null | (kind) => text }
export function initColiseumUI(ctx) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const el = (tag, id, html = '') => { const e = document.createElement(tag); e.id = id; e.innerHTML = html; return e; };
  const { profile, sfx } = ctx, $ = (id) => document.getElementById(id);
  const flexBtn = el('button', 'btnFlex', '<span class="stkPill" id="stkPill"></span>CUSTOMIZE'), note = el('p', 'stkNote');
  $('btnRivals').after(flexBtn); document.querySelector('.mGo').before(note);   // a tile on the menu's front page; the note only when it matters
  const run = el('div', 'resultRun'); run.className = 'hidden'; $('resultText').after(run);
  const toast = el('div', 'stkToast'); toast.setAttribute('role', 'status'); document.body.appendChild(toast);
  const dial = el('span', 'turnDial'); $('turnChip').insertBefore(dial, $('turnChip').firstChild);
  const box = el('div', 'flex', '<div class="sheet panel"><div class="logo-kicker">REWARDS</div><div class="logo">CUSTOMIZE</div><div id="fxIn"></div><div class="stack"><button id="btnFlexDone" class="primary">DONE</button></div></div>');
  box.className = 'overlay hidden'; $('team').after(box);
  const pill = (s, extra = '') => '🔥 Streak: ' + s.current + extra;

  function paintMenu(mode, inGame) {   // mode: 'quick' | 'skirmish' | 'ladder' | 'ranked' | null (no streaks here)
    const s = profile.streak, n = nextMilestone(s.best), sure = !!mode && inkSure(mode, s.current); flexBtn.classList.toggle('dot', !!ctx.fresh()); $('stkPill').textContent = '🔥 ' + s.current; $('stkPill').classList.toggle('hot', s.current >= INK.hot); flexBtn.setAttribute('aria-label', 'Customize. Win streak: ' + s.current);
    note.classList.toggle('hidden', !sure && !(mode && inGame && s.current)); if (!mode) { note.textContent = ''; return; }
    note.textContent = (sure ? '★ Your next fight has an Ink-Touched enemy for sure.' : '★ Ink-Touched: ' + oddsText(mode, s.current) + ' for each enemy' + (s.current >= INK.hot ? ', doubled by your streak.' : '.')) +
      (n ? ' ' + n.wins + ' wins in a row: ' + rewardText(n) + '.' : '') + (inGame && s.current ? ' Quitting or restarting ends the streak.' : '');
  }
  function paintHud(turn, on) { const id = on ? profile.dial : ''; $('turnChip').classList.toggle('dial', !!id); const k = id + turn; if (dial.dataset.k !== k) { dial.dataset.k = k; dial.innerHTML = id ? dialSVG(id, 34, turn) : ''; } }

  /* ---------------- the drawer ---------------- */
  const tile = (o) => '<button class="fxB' + (o.cls || '') + (o.on ? ' on' : '') + (o.open ? '' : ' no') + '" data-k="' + o.k + '" data-v="' + (o.v || '') + '" aria-pressed="' + !!o.on + '">' + (o.pic || '') + '<span>' + esc(o.t) + '</span>' + (o.open ? '' : '<small>🔒 ' + (o.stars ? o.stars + ' ⭐ bonus goals' : o.how ? o.how : o.need + ' wins in a row') + '</small>') + '</button>';
  function paintFlex() {
    const s = profile.streak, got = {}; for (const u of ctx.roster) { const v = VARIANT_IDS.filter((id) => profile.variantOpen(u, id)); if (v.length) got[u] = v; }
    const owned = Object.keys(got), n = profile.unlockedVariants.length;
    $('fxIn').innerHTML = '<p style="text-align:center"><span class="stkPill' + (s.current >= INK.hot ? ' hot' : '') + '">' + pill(s, ' <small>best ' + s.best + '</small>') + '</span> <span class="stkPill">⭐ ' + profile.stars + '</span></p>' + (note.textContent ? '<p style="text-align:center">' + esc(note.textContent) + '</p>' : '') +
      '<div class="fxS">WATCH DIAL</div><div class="fxG">' + tile({ k: 'dial', t: 'No dial', open: true, on: !profile.dial }) + Object.keys(DIALS).map((id) => tile({ k: 'dial', v: id, t: profile.dialOpen(id) ? DIALS[id].short : '???', open: profile.dialOpen(id), on: profile.dial === id, need: winsFor('dial', id), pic: dialSVG(id, 44, 2, !profile.dialOpen(id)) })).join('') + '</div>' +
      '<div class="fxS">TITLE</div><div class="fxG">' + tile({ k: 'title', cls: ' t', t: profile.ladderTitle, open: true, on: !profile.wornTitle }) + Object.keys(STREAK_TITLES).filter((id) => !PLACE_TITLES[id] || profile.titleOpen(id) || ctx.tester).map((id) => tile({ how: (PLACE_TITLES[id] || {}).how, k: 'title', cls: ' t', v: id, t: STREAK_TITLES[id], open: profile.titleOpen(id), on: profile.wornTitle === id, need: winsFor('title', id), stars: (STAR_TITLES[id] || {}).stars })).join('') + '</div>' +
      '<div class="fxS">ALLY RING</div><div class="fxG">' + tile({ k: 'ring', cls: ' t', t: 'Off', open: true, on: !profile.ringOn }) + tile({ k: 'ring', cls: ' t', v: '1', t: RING.name, open: profile.ringOpen, on: profile.ringOn, need: winsFor('ring') }) + '</div>' +
      '<div class="fxS">INK-TOUCHED · ' + n + ' / ' + ctx.roster.length * VARIANT_IDS.length + '</div>' +
      (owned.length ? owned.map((u) => { const w = profile.variantOf(u); return '<div class="fxV"><img alt="" loading="lazy" src="' + ctx.thumb(u, w) + '"><div><div class="n">' + esc(ctx.nameOf(u)) + '</div><div class="seg">' + ['', ...got[u]].map((v) => '<button data-k="ink" data-u="' + u + '" data-v="' + v + '"' + (v === w ? ' class="on"' : '') + '>' + (v ? VARIANTS[v].short : 'Normal') + '</button>').join('') + '</div></div></div>'; }).join('')
        : '<p>None yet. Now and then an enemy in the Coliseum turns up in gold, crimson or pure ink. Knock it out, win the fight, and you can wear that look on your own capsule.</p>');
  }
  function openFlex() { sfx.select(); ctx.fresh(false); flexBtn.classList.remove('dot'); paintFlex(); box.classList.remove('hidden'); box.querySelector('.sheet').scrollTop = 0; }
  function closeFlex() { if (box.classList.contains('hidden')) return; sfx.deselect(); box.classList.add('hidden'); ctx.changed(); }
  $('btnFlex').addEventListener('click', openFlex); $('btnFlexDone').addEventListener('click', closeFlex);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.classList.contains('hidden')) { e.preventDefault(); e.stopImmediatePropagation(); closeFlex(); } }, true);
  $('fxIn').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-k]'); if (!b) return; const { k, v, u } = b.dataset;
    const ok = k === 'dial' ? profile.setDial(v) : k === 'title' ? profile.setTitle(v) : k === 'ring' ? profile.setRing(!!v) : profile.setVariant(u, v);
    (ok ? sfx.select : sfx.error)(); if (!ok) return;
    const y = box.querySelector('.sheet').scrollTop; paintFlex(); box.querySelector('.sheet').scrollTop = y;
    const f = [...$('fxIn').querySelectorAll('button[data-k]')].find((q) => q.dataset.k === k && q.dataset.v === v && q.dataset.u === u); if (f) f.focus({ preventScroll: true });
  });

  /* ---------------- after a fight ---------------- */
  let tt = 0;
  function say(text, ms = 4600) { clearTimeout(tt); toast.textContent = text; toast.classList.add('on'); tt = setTimeout(() => toast.classList.remove('on'), ms); }
  // Something new is one small line on the result sheet (never a popup) and leaves a red dot on CUSTOMIZE until you look.
  function line(text) { const d = document.createElement('div'); d.className = 'gotLine'; d.textContent = text; run.appendChild(d); run.classList.remove('hidden'); ctx.fresh(true); }
  // r: { s: what settleStreak returned, ended: the streak that just ended } | null; got: [{ unitId, variantId, fresh }]
  function result(r, got = []) {
    run.classList.toggle('hidden', !r && !got.length); run.innerHTML = '';
    for (const g of got) {
      const V = VARIANTS[g.variantId], d = document.createElement(g.fresh ? 'div' : 'span');
      if (g.fresh) {
        d.className = 'inkGot'; d.style.setProperty('--v', V.color);
        d.innerHTML = '<img alt="" src="' + ctx.thumb(g.unitId, g.variantId) + '"><div><b>★ NEW LOOK · ' + V.tier + '</b><span>' + V.name + ' ' + esc(ctx.nameOf(g.unitId)) + '</span></div><button>WEAR IT</button>';
        d.querySelector('button').addEventListener('click', (e) => { profile.setVariant(g.unitId, g.variantId); sfx.select(); e.target.textContent = 'WORN ✓'; e.target.disabled = true; });
      } else { d.className = 'stkPill'; d.style.color = V.color; d.textContent = '★ ' + V.name + ' ' + ctx.nameOf(g.unitId) + ' beaten again'; }
      run.appendChild(d);
    }
    if (got.some((g) => g.fresh)) ctx.fresh(true);
    if (got.some((g) => g.fresh)) setTimeout(sfx.variant, 350);
    if (r) {
      const s = r.s.rec, p = document.createElement('span'); p.className = 'stkPill' + (s.current >= INK.hot ? ' hot' : '');
      p.innerHTML = pill(s, r.s.before.current >= 2 && !s.current ? ' <small>it ended at ' + r.s.before.current + '</small>' : s.current && s.current === s.best && s.best > r.s.before.best && s.best > 1 ? ' <small>your best</small>' : ''); run.appendChild(p);
      if (r.s.reached.length) { line(unlockToast(r.s.reached)); if (!got.some((g) => g.fresh)) setTimeout(sfx.variant, 350); }
    }
  }
  return { paintMenu, paintHud, result, line, say, openFlex, closeFlex, get open() { return !box.classList.contains('hidden'); } };
}
