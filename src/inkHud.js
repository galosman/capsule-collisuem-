// Capsule Coliseum v2.39 — Sumi-e HUD layer (html.ink). Pure CSS + one fixed rice-paper overlay; no WebGL post-processing.
// The battle HUD becomes hand-brushed parchment cards with crisp black ink borders (turn/AP chip, unit card, hint,
// damage preview, dock buttons, ULT + TEAM buttons, ⚙ panel); menu sheets become black-ink lacquer cards with a paper
// edge, so every existing light-on-dark text inside them stays readable. Gamepad glyphs, the widescreen layout and
// timing prompts keep their own rules (this layer only recolours).

const CSS = `
html.ink{--ink:#1b1814;--paper:#f3ead8;--paper2:#e6d9bf;--indigo:#2b47c8;--verm:#d8401c;--ochre:#d9a032}
html.ink #inkPaper{position:fixed;inset:0;pointer-events:none;z-index:0;   /* v2.45: a soft dark ink vignette, no paper grain over the scene */
  background:radial-gradient(130% 100% at 50% 45%,#0000 58%,#05060c55 85%,#030408a0 100%);opacity:.9}
html.ink body.exploring #inkPaper,html.ink body.titleOn #inkPaper{opacity:.55}
html.ink #hud .panel,html.ink #setPanel,html.ink #jumpBar,html.ink #ultPanel{background:linear-gradient(170deg,#f7f0e2 0%,#efe4cd 70%,#e5d6b8 100%);color:var(--ink);
  border:2px solid var(--ink);border-radius:5px;box-shadow:3px 4px 0 #1b181430,inset 0 0 0 3px #f7f0e2,inset 0 0 0 4px #1b181422;-webkit-backdrop-filter:none;backdrop-filter:none}
html.ink #hud button,html.ink #ultPanel button,html.ink #setPanel button,html.ink #jumpBtn{background:linear-gradient(#f6eee0,#e4d6bb);color:var(--ink);border:2px solid var(--ink);border-radius:6px;box-shadow:2px 3px 0 #1b181440}
html.ink #hud button:disabled{opacity:.45}
html.ink #hud button.primary,html.ink #btnEnd.primary{background:linear-gradient(#3654d8,#22389e);color:#f7f0e2;border-color:var(--ink)}
html.ink #hud button.danger{background:linear-gradient(#e2502a,#a52c12);color:#fff6ea}
html.ink #hud button.glow{animation:inkGlow 1.1s ease-in-out infinite}
@keyframes inkGlow{50%{box-shadow:2px 3px 0 #1b181440,0 0 0 4px #2b47c855}}
html.ink #btnAbility{background:linear-gradient(#f2cf7a,#d9a032)!important;color:var(--ink)!important;border:2px solid var(--ink)!important}
html.ink #btnAbility.on{background:linear-gradient(#ffdf8a,#e8a81a)!important;box-shadow:0 0 0 3px #d9a03288,2px 3px 0 #1b181440!important}
html.ink #turnBadge{background:var(--indigo);color:#f7f0e2;border-radius:3px}
html.ink #turnBadge.enemy{background:var(--verm);color:#fff6ea}
html.ink #apNum{color:var(--ink)}
html.ink .apdot{background:#f7f0e2;border:2px solid var(--ink);width:11px;height:11px}
html.ink .apdot.on{background:var(--indigo);box-shadow:none}
html.ink #turnNo,html.ink .c-stats{color:#62594c}
html.ink .c-stats b,html.ink #cName,html.ink #cHp{color:var(--ink)}
html.ink #card .bar,html.ink #hud .bar{background:#d8ccb2;border:1.5px solid var(--ink);border-radius:2px;height:10px}
html.ink #card .bar>i{border-radius:0;background:linear-gradient(90deg,#3a8a4a,#7cbf6a)}
html.ink #hint{background:#f3ead8f2;color:var(--ink);border:2px solid var(--ink);border-radius:4px;box-shadow:2px 3px 0 #1b181430}
html.ink #preview{color:var(--ink)}
html.ink #preview .adv{color:#b85a00}html.ink #preview .res{color:#3a5a88}
html.ink .tick{background:#f3ead8e0;color:#2c2721;border:1.5px solid #1b181466;border-radius:3px}
html.ink .tick.p b{color:var(--indigo)}html.ink .tick.e b{color:var(--verm)}
html.ink #banner{color:var(--ink);text-shadow:0 0 18px #f3ead8,0 0 4px #f3ead8}
html.ink #banner.p{color:var(--indigo)}html.ink #banner.e{color:var(--verm)}
html.ink #banner small{color:#4a4238}
html.ink #ultBtn{box-shadow:0 0 0 2px var(--ink),3px 4px 0 #1b181440}
html.ink #ultBtn i{background:#f3ead8;border:2px solid var(--ink)}
html.ink #ultBtn b{color:var(--ink)}html.ink #ultBtn small{color:#5d554a}
html.ink #ultBtn.ready i{background:linear-gradient(#ffd76a,#e0a21a)}
html.ink #jumpBtn.on{background:var(--indigo);color:#f7f0e2}
html.ink #jumpBar .jl,html.ink #setPanel h4{color:#5d554a}
html.ink #jumpBar .jc{background:#f7f0e2;border:1.5px solid var(--ink);color:var(--ink)}
html.ink #jumpBar .jc.e{border-color:var(--verm)}
html.ink #jumpBar .jc b{color:var(--ink)}
html.ink #setPanel .srow{border-top-color:#1b181426}
html.ink #setPanel .srow .tx{color:var(--ink)}html.ink #setPanel .srow .tx small{color:#5d554a}
html.ink #setPanel .srow button.on{background:linear-gradient(#3654d8,#22389e);color:#f7f0e2}
html.ink #ultPanel,html.ink #ultPanel *{color:var(--ink)}
html.ink #ultPanel .rwEl.Fire{color:#c2361a!important}html.ink #ultPanel .rwEl.Water{color:#1f5fa8!important}html.ink #ultPanel .rwEl.Wood{color:#2a7a3a!important}
html.ink #ultPanel .rwEl.Light{color:#a8780a!important}html.ink #ultPanel .rwEl.Dark{color:#5a2a9a!important}html.ink #ultPanel button.on{color:var(--ink)!important}
html.ink #rivalChip{background:#f3ead8;color:var(--ink);border:2px solid var(--ink)}
html.ink .sheet{background:linear-gradient(170deg,#24201b,#16130f)!important;border:1.5px solid #e6d9bf88!important;border-radius:6px!important;box-shadow:0 0 0 4px #16130f,0 0 0 5px #e6d9bf44,0 18px 40px #0009!important}
html.ink .overlay{background:radial-gradient(100% 80% at 50% 30%,#3a2e1e99,#120e0acc)}
html.ink #menu.title{background:linear-gradient(180deg,#16130f33,#16130f00 30%,#16130f22 60%,#16130fbb)}
html.ink #menu.title .sheet{background:#1b1814e8!important}
@media (orientation:portrait) and (max-width:899px){
  html.ink #menu.title .logo{background:linear-gradient(#2a2520,#1b1814 55%,#9a2410);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 1px 6px #f3ead8)}
  html.ink #menu.title .logo-kicker{color:#b8341a;text-shadow:0 0 6px #f3ead8}
  html.ink #menu.title .tag{color:#2c2721;text-shadow:0 0 6px #f3ead8,0 0 2px #f3ead8}
  html.ink #menu.title .sheet{background:linear-gradient(180deg,#0000 0,#0000 var(--heroEnd,300px),#1b1814ee calc(var(--heroEnd,300px) + 46px))!important;box-shadow:none!important;border:none!important}
}
html.ink .logo{background:linear-gradient(#fffaf0,#f0dcb0 70%,#d9a032);-webkit-background-clip:text;background-clip:text}
html.ink body #xHud .xp{background:rgba(27,24,20,.86);border:1.5px solid #e6d9bf88;border-radius:6px}
html.ink button.primary{background:linear-gradient(#3654d8,#22389e);border-color:#9fb0ff}
html.ink button.danger{background:linear-gradient(#e2502a,#a52c12);border-color:#ffb49a}
`;

function grainURL() {
  try {
    const c = document.createElement('canvas'); c.width = c.height = 180; const g = c.getContext('2d'), im = g.createImageData(180, 180);
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < im.data.length; i += 4) {   // rice-paper fibres: sparse dark specks + faint light flecks
      const r = rnd(), dark = r < 0.5;
      im.data[i] = dark ? 60 : 255; im.data[i + 1] = dark ? 45 : 250; im.data[i + 2] = dark ? 25 : 235; im.data[i + 3] = Math.round((dark ? 0.06 : 0.05) * 255 * rnd());
    }
    g.putImageData(im, 0, 0);
    g.strokeStyle = 'rgba(80,60,30,.05)'; g.lineWidth = 1;
    for (let i = 0; i < 26; i++) { const x = rnd() * 180, y = rnd() * 180; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y + rnd() * 8, x + 14 + rnd() * 18, y + (rnd() - 0.5) * 10); g.stroke(); }
    return 'url(' + c.toDataURL('image/png') + ')';
  } catch (e) { return 'none'; }
}

export function initInkHud() {
  const st = document.createElement('style'); st.id = 'inkCss'; st.textContent = CSS; document.head.appendChild(st);
  const paper = document.createElement('div'); paper.id = 'inkPaper'; paper.setAttribute('aria-hidden', 'true');
  paper.style.setProperty('--grain', grainURL());
  const scene = document.getElementById('scene');
  if (scene && scene.parentNode) scene.parentNode.insertBefore(paper, scene.nextSibling); else document.body.appendChild(paper);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#e9dcc3');
}
