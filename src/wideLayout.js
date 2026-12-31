// Capsule Coliseum v2.35 — widescreen TV / desktop HUD (Justin's "Widescreen TV & Landscape HUD Layout" spec).
// CSS-only layer over the phone HUD, active at >= 900 px wide AND >= 600 px tall (desktops, tablets, 16:9 TVs on
// Xbox Edge). Landscape phones keep their own compact layout (index.html, max-height 540px), portrait phones are untouched.
//  - TV safe zone: every pinned HUD piece sits --safe = clamp(16px, 2.5vw, 36px) from the screen edge (overscan).
//  - Battle: ☰ top-left, turn + AP chip top-centre, 🎵 ⚙ top-right; unit card bottom-left (max 380 px);
//    action cluster bottom-right = a row of round buttons (ULT, DANGER, TEAM) over the dock (UNDO, CAM, ABILITY, ATTACK, END).
//    The centre stays clear for the board. #btnDanger mirrors the ⚙ "Danger zone" switch (wide screens only).
//  - Hub: zone + counters top-left, bigger radar top-right, squad bottom-left, INTERACT / CAM / MENU bottom-right.
//    The thumbstick hides once you walk with the keyboard (body.kbd) and comes back on the next touch.
//  - Menus/modals: Commander cards, Edit Team, Deck and rewards go multi-column, capped at 720-960 px.
// Gamepad thread contract: pad mode = body.gp, glyphs = [data-gp]::before badges (so no ::before on HUD buttons here).
// main.js reserves() reads isWide() so the camera frames the board inside the safe zone.

export const WIDE_MQ = '(min-width: 900px) and (min-height: 600px)';
export const isWide = () => typeof matchMedia === 'function' && matchMedia(WIDE_MQ).matches;
// Same as the CSS --safe, in px.
export const safePx = () => Math.round(Math.min(36, Math.max(16, innerWidth * 0.025)));

const CSS = `
#btnDanger{display:none}
@media ${WIDE_MQ}{
  :root{--safe:clamp(16px,2.5vw,36px);--sL:calc(var(--safe) + var(--sal));--sR:calc(var(--safe) + var(--sar));--sT:calc(var(--safe) + var(--sat));--sB:calc(var(--safe) + var(--sab));--clW:min(470px,42vw);--rowB:calc(var(--sB) + 74px)}
  /* top bar: corners + centred turn chip */
  #topbar{left:var(--sL);right:var(--sR);top:var(--sT);max-width:none;margin:0;justify-content:flex-end}
  #topbar button{width:50px;min-height:50px;font-size:19px}
  #btnMenu{margin-right:auto}
  #turnChip{position:absolute;left:50%;top:0;transform:translateX(-50%);flex:none;width:min(560px,calc(100vw - 2 * var(--safe) - 260px));min-height:50px;padding:6px 14px}
  #goalChip{top:calc(var(--sT) + 58px)!important}
  #ticker{left:var(--sL);top:calc(var(--sT) + 62px);width:min(320px,26vw)}
  #setPanel{right:var(--sR)!important;top:calc(var(--sT) + 60px)!important}
  #rivalChip{right:var(--sR)!important;top:calc(var(--sT) + 62px)!important}
  /* unit card bottom-left */
  #card{left:var(--sL);right:auto;bottom:var(--sB);width:min(380px,30vw);padding:10px 14px 11px}
  #card #cName{font-size:18px}
  /* action cluster bottom-right */
  #dock{left:auto;right:var(--sR);bottom:var(--sB);width:var(--clW);display:flex;gap:8px}
  #dock button{min-height:58px}
  #btnUndo,#btnView{width:66px;flex:none}#dock.aiming #btnUndo{width:140px}
  #btnAbility,#btnAttack{flex:1.2}#btnEnd{flex:1.5}
  #ultBtn{left:auto!important;right:calc(var(--sR) + 132px)!important;bottom:var(--rowB)!important}
  #btnDanger{display:flex;flex-direction:column;align-items:center;justify-content:center;position:fixed;right:calc(var(--sR) + 66px);bottom:calc(var(--rowB) + 4px);z-index:7;width:56px;height:56px;min-height:0;padding:0;border-radius:50%;border:1.5px solid #ff7f93;background:#1a0d14e6;color:#ffc2cb;font:900 9.5px system-ui,-apple-system,sans-serif;letter-spacing:.06em;line-height:1.1;pointer-events:auto}
  #btnDanger b{font-size:16px;line-height:1}
  #btnDanger.on{background:linear-gradient(#c93752,#8f1f38);color:#fff;box-shadow:0 0 0 3px #ff4d5e44,0 0 16px #ff4d5e88}
  #jumpBtn{right:var(--sR)!important;bottom:calc(var(--rowB) + 4px)!important}
  #jumpBar{left:auto!important;right:var(--sR)!important;bottom:calc(var(--rowB) + 72px)!important;width:min(560px,50vw);margin:0!important}
  #ultPanel{left:auto!important;right:var(--sR)!important;bottom:calc(var(--rowB) + 76px)!important;width:min(420px,40vw);margin:0!important}
  /* hint + forecast float over the bottom centre, between card and cluster (higher when they would touch) */
  #hint{bottom:calc(var(--sB) + 8px);max-width:calc(100vw - 2 * var(--safe) - 2 * max(var(--clW),min(380px,30vw)) - 40px)}
  #preview{bottom:calc(var(--sB) + 56px)}
  @media (max-width:1359px){#hint{bottom:calc(var(--sB) + 150px);max-width:min(520px,56vw)}#preview{bottom:calc(var(--sB) + 196px)}}
  body.tmOn #btnDanger,body.titleOn #btnDanger,body.exploring #btnDanger{display:none}
  /* menus and modals */
  #menu:not(.title) .sheet,#result .sheet{width:min(560px,100%)}
  #result #rewardList{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
  #result.hasReward .sheet{width:min(760px,100%)}
  .cmOv .sheet{width:min(960px,100%)}
  .cmOv .cmList{display:grid;grid-template-columns:1fr 1fr;align-items:stretch}
  .cmOv .cmCard{height:100%}
  #team .sheet,#deck .sheet{width:min(960px,100%)}
  #teamRoster,#deckSlots,#deckColl{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr))}
  #teamRoster.compact{grid-template-columns:repeat(auto-fill,minmax(280px,1fr))}
  #team .tslots{max-width:520px;margin-left:auto;margin-right:auto}
  #xShop .sheet{width:min(560px,100%)}
  .pfOv .sheet{width:min(560px,100%)}
  /* hub */
  body #xGoal{left:var(--sL);top:calc(var(--sT) + 72px)}
  body #xZone{left:var(--sL);top:var(--sT);padding:9px 16px 9px 11px}
  body #xZone .cmp{width:36px;height:36px;font-size:15px}body #xZone small{font-size:10px}body #xZone b{font-size:16px}
  body #xCount,body #xGold{position:fixed;left:var(--sL);top:calc(var(--sT) + 64px);margin:0;padding:6px 12px;border-radius:10px;background:rgba(12,16,24,.82);border:1px solid #c9a96a66;font-size:11.5px}
  body #xGold{top:calc(var(--sT) + 100px);font-size:13px;padding:5px 12px;color:#ffd36b}
  body #xMap{right:var(--sR);top:var(--sT);width:auto;padding:8px}
  body #xRadar{width:150px;height:150px}body #xRadar canvas{width:126px;height:98px}
  body #xSquad{left:var(--sL);top:auto;bottom:var(--sB);gap:6px}
  body #xSquad .sq{width:46px;height:46px;border-radius:11px}body #xSquad .sq.lead{width:54px;height:54px;margin-top:-8px}
  body #xStick{left:var(--sL);bottom:calc(var(--sB) + 74px)}
  body #xAct{right:var(--sR);bottom:var(--sB);min-width:170px;min-height:72px;border-radius:36px;font-size:16px}
  body #xCam,body #xMenu,body #xTravel{top:auto;bottom:calc(var(--sB) + 86px);width:124px;min-height:44px}
  body #xCam{right:var(--sR)}body #xMenu{right:calc(var(--sR) + 134px)}body #xTravel{right:calc(var(--sR) + 268px)}
  body #xToast{bottom:calc(var(--sB) + 180px)}
  body #xSkip{right:var(--sR)}
}
/* Big screens (TV at 1080p and up): everything pinned to the edges reads 20% larger from the couch. */
@media (min-width:1600px) and (min-height:900px){
  #topbar,#ticker,#card,#dock,#hint,#preview,#setPanel,#rivalChip,#ultBtn,#ultPanel,#jumpBtn,#jumpBar,#btnDanger,#btnAuto,#xHud>*{zoom:1.2}
}
/* invisible but still touchable: a thumb landing where the stick was grabs it, and the touch brings it back */
body.kbd #xHud #xStick{opacity:0;transition:opacity .25s}
`;

export function initWideLayout({ settings }) {
  const st = document.createElement('style'); st.id = 'wideCss'; st.textContent = CSS; document.head.appendChild(st);

  // DANGER: a one-tap mirror of the ⚙ panel's Danger zone switch (the panel button stays the source of truth).
  const hud = document.getElementById('hud'), src = () => document.getElementById('setDanger');
  const b = document.createElement('button');
  b.id = 'btnDanger'; b.type = 'button'; b.innerHTML = '<b>⚠</b>DANGER';
  const paint = () => { const on = !!settings.danger; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', 'Danger zone ' + (on ? 'on' : 'off')); };
  b.addEventListener('click', (e) => { e.stopPropagation(); const s = src(); if (s) s.click(); paint(); });
  hud.appendChild(b); paint();
  const s = src(); if (s && typeof MutationObserver === 'function') new MutationObserver(paint).observe(s, { attributes: true, attributeFilter: ['aria-pressed'] });

  // Hub: walking with the keyboard hides the thumbstick; the next touch brings it back.
  const MOVE = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
  addEventListener('keydown', (e) => { if (document.body.classList.contains('exploring') && MOVE.has(String(e.key).toLowerCase())) document.body.classList.add('kbd'); });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' || e.pointerType === 'pen') document.body.classList.remove('kbd'); }, true);

  // Result sheet widens only while it shows a reward row.
  const res = document.getElementById('result'), rw = document.getElementById('reward');
  if (res && rw && typeof MutationObserver === 'function') {
    const sync = () => res.classList.toggle('hasReward', !rw.classList.contains('hidden'));
    new MutationObserver(sync).observe(rw, { attributes: true, attributeFilter: ['class'] }); sync();
  }
  return { paint };
}
