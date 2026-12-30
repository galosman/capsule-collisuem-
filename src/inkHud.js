// Capsule Coliseum v2.39 — Sumi-e HUD layer (html.ink). Pure CSS + one fixed rice-paper overlay; no WebGL post-processing.
// The battle HUD becomes hand-brushed parchment cards with crisp black ink borders (turn/AP chip, unit card, hint,
// damage preview, dock buttons, ULT + TEAM buttons, ⚙ panel); menu sheets become black-ink lacquer cards with a paper
// edge, so every existing light-on-dark text inside them stays readable. Gamepad glyphs, the widescreen layout and
// timing prompts keep their own rules (this layer only recolours).

const CSS = `
html.ink{--ink:#1b1814;--paper:#f3ead8;--paper2:#e6d9bf;--indigo:#2b47c8;--verm:#d8401c;--ochre:#d9a032}
html.ink #inkPaper{position:fixed;inset:0;pointer-events:none;z-index:0;   /* v2.45 soft dark ink vignette */
  background:radial-gradient(130% 100% at 50% 45%,#0000 62%,#3a2c1a33 88%,#2a1e1066 100%);opacity:.9}
html.ink #inkPaper::after{content:"";position:absolute;inset:0;background-image:var(--washi);background-size:240px 240px;   /* v2.46 washi grain */
  mix-blend-mode:multiply;opacity:.16}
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
html.ink #btnTwo{background:linear-gradient(#c8a8f0,#8a5ac8)!important;color:var(--ink)!important;border:2px solid var(--ink)!important}
html.ink #btnShield{background:linear-gradient(#8fb8e8,#4f7fc0)!important;color:var(--ink)!important;border:2px solid var(--ink)!important}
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
html.ink #setPanel .srow .tx{color:var(--ink)}html.ink #setPanel .srow .tx small{color:#5d554a}html.ink #setPanel .srow .fv{color:#2b47c8}
html.ink #setPanel .srow button.on{background:linear-gradient(#3654d8,#22389e);color:#f7f0e2}
html.ink #ultPanel,html.ink #ultPanel *{color:var(--ink)}
html.ink #ultPanel .ultRow.on{background:linear-gradient(#ffe7a0,#efc04c)!important}html.ink #ultPanel .ultRow.on u s{background:#a8660a}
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
html.ink #topbar #btnSpeed.on{color:#22389e!important;box-shadow:inset 0 0 0 2px #22389e}
/* v2.46 rough ink-brush borders (border-image from a generated SVG, so sizes and hit targets don't change) */
html.ink #hud .panel,html.ink #setPanel,html.ink #jumpBar,html.ink #ultPanel,html.ink #hint,html.ink #rivalChip{border-image:var(--brushP) 24 / 7px / 2px round}
html.ink #hud button,html.ink #ultPanel button,html.ink #setPanel button,html.ink #jumpBtn{border-image:var(--brushB) 24 / 6px / 2px round}
html.ink #btnEnd{border-image:var(--brushB) 24 / 7px / 2px round!important}
html.ink #hud .panel,html.ink #hint,html.ink #btnMenu,html.ink #btnSpeed:not(.on),html.ink #btnMusic,html.ink #btnGear,html.ink #btnUndo,html.ink #btnView,html.ink #btnAttack:not(.primary):not(.danger),html.ink #jumpBtn:not(.on){background-image:var(--washi),linear-gradient(170deg,#f7f0e2,#e9dcc2)!important;background-size:240px 240px,100% 100%!important;background-blend-mode:multiply}
html.ink #hud button.primary,html.ink #btnEnd.primary{background-image:var(--washi),radial-gradient(120% 140% at 30% 20%,#4a68e0 0%,#2a42b0 45%,#1a2a78 100%)!important;background-size:240px 240px,100% 100%!important;background-blend-mode:multiply}
`;

// v2.46 washi grain: warm fibres + mottled pulp, tiled under mix-blend-mode multiply (darkens, never washes out).
function washiURL() {
  try {
    const N = 240, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
    g.fillStyle = '#fbf3e4'; g.fillRect(0, 0, N, N);
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 90; i++) {   // pulp mottling
      const x = rnd() * N, y = rnd() * N, r = 8 + rnd() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(150,120,80,${0.05 + rnd() * 0.07})`); gr.addColorStop(1, 'rgba(150,120,80,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    g.lineCap = 'round';
    for (let i = 0; i < 55; i++) {   // kozo fibres
      const x = rnd() * N, y = rnd() * N, a = rnd() * 6.3, L = 6 + rnd() * 18;
      g.strokeStyle = `rgba(120,95,60,${0.06 + rnd() * 0.1})`; g.lineWidth = 0.5 + rnd() * 0.9;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 0.6) * L * 0.5, y + Math.sin(a + 0.6) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
    }
    return 'url(' + c.toDataURL('image/png') + ')';
  } catch (e) { return 'none'; }
}
// v2.46 a rough brushed rectangle as an SVG data URI for border-image: a loaded stroke + a dry second pass, both pushed
// through turbulence displacement so the edges fray like a brush on paper. Drawn at 96 px, sliced at 24 and repeated.
function brushURL(seed) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const n = 96, path = (o, j) => {
    const pts = [], k = 8, e = (v) => (v + (rnd() - 0.5) * j).toFixed(1), L = n - 2 * o;
    for (let i = 0; i < k; i++) pts.push([o + L * i / k, o]);
    for (let i = 0; i < k; i++) pts.push([n - o, o + L * i / k]);
    for (let i = 0; i < k; i++) pts.push([n - o - L * i / k, n - o]);
    for (let i = 0; i < k; i++) pts.push([o, n - o - L * i / k]);
    return 'M' + pts.map(([x, y]) => e(x) + ' ' + e(y)).join('L') + 'Z';
  };
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${n}' height='${n}' viewBox='0 0 ${n} ${n}'>` +
    `<filter id='b' x='-10%' y='-10%' width='120%' height='120%'><feTurbulence type='fractalNoise' baseFrequency='.09' numOctaves='2' seed='${seed % 97}'/>` +
    `<feDisplacementMap in='SourceGraphic' scale='7'/></filter><g filter='url(%23b)' fill='none' stroke='%231b1814' stroke-linejoin='round' stroke-linecap='round'>` +
    `<path d='${path(9, 3)}' stroke-width='11' opacity='.95'/>` +
    `<path d='${path(13, 4)}' stroke-width='3.5' opacity='.5'/></g></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/</g, '%3C').replace(/>/g, '%3E')}")`;
}

export function initInkHud() {
  const st = document.createElement('style'); st.id = 'inkCss'; st.textContent = CSS; document.head.appendChild(st);
  const paper = document.createElement('div'); paper.id = 'inkPaper'; paper.setAttribute('aria-hidden', 'true');
  const root = document.documentElement.style;
  root.setProperty('--washi', washiURL());
  root.setProperty('--brushP', brushURL(11)); root.setProperty('--brushB', brushURL(23));
  const scene = document.getElementById('scene');
  if (scene && scene.parentNode) scene.parentNode.insertBefore(paper, scene.nextSibling); else document.body.appendChild(paper);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#e9dcc3');
}
