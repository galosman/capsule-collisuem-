// Capsule Coliseum v2.64 — story signage from Justin's reference pictures (/mnt/project-files/story-refs/):
// big-screen "QUOTA COLLAPSE WARNING" boards and civic banners (Therma City), neon signs incl. AZUREA (rainy rooftops),
// and floating holographic Quota clocks over Khemet's obelisks. All text is made up for the game (no real brands).
// Every texture is one small canvas drawn once and cached; the clock is one shared canvas redrawn at most once a second.
import * as THREE from '../vendor/three.module.min.js';

const cache = new Map();
const FONT = (w, px) => `${w} ${px}px system-ui,-apple-system,"Segoe UI",sans-serif`;
function tex(c) {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.shared = true; return t;
}
function once(k, make) { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); }
function fitText(g, text, maxW, px, weight = 900) {
  let s = px; g.font = FONT(weight, s);
  while (g.measureText(text).width > maxW && s > 10) { s -= 2; g.font = FONT(weight, s); }
  return s;
}

/* ------------------------------ big screens + banners ------------------------------ */
// 'collapse': red/white emergency broadcast board. 'freedom': gold-on-navy civic banner. 'mayor': vertical hall banner.
// 'directive': war-room screen. 'exchange': a Quota exchange ticker for Azurea's towers.
export function boardTexture(kind) {
  return once('b|' + kind, () => {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    if (kind === 'mayor') {
      c.width = 128; c.height = 320;
      g.fillStyle = '#1e3a6e'; g.fillRect(0, 0, 128, 320);
      g.strokeStyle = '#d8b45a'; g.lineWidth = 6; g.strokeRect(8, 8, 112, 304);
      g.fillStyle = '#d8b45a'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, 'MAYOR', 100, 30); g.fillText('MAYOR', 64, 52);
      fitText(g, 'THERMA', 104, 30); g.fillText('THERMA', 64, 88);
      g.beginPath(); g.arc(64, 170, 34, 0, 7); g.stroke();                       // the city seal
      g.beginPath(); g.moveTo(64, 142); g.lineTo(64, 198); g.moveTo(36, 170); g.lineTo(92, 170); g.stroke();
      g.font = FONT(800, 17); g.fillText('NORTHEAST', 64, 250); g.fillText('TERRITORY', 64, 274);
      return tex(c);
    }
    c.width = 512; c.height = kind === 'freedom' ? 96 : 288;
    const W = c.width, H = c.height;
    if (kind === 'freedom') {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#24467e'); gr.addColorStop(1, '#152c58');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#d8b45a'; g.lineWidth = 5; g.strokeRect(6, 6, W - 12, H - 12);
      g.fillStyle = '#f0d27a'; g.textAlign = 'center'; g.textBaseline = 'middle';
      fitText(g, 'WORLD FREEDOM AT ALL COST', W - 60, 46); g.fillText('WORLD FREEDOM AT ALL COST', W / 2, H / 2 + 2);
      return tex(c);
    }
    // screens: dark panel, coloured headline, scanlines, bezel
    const pal = {
      collapse: ['#2a0a12', '#ff3a4a', '#ffffff', ['QUOTA', 'COLLAPSE', 'WARNING']],
      directive: ['#08182a', '#3fd0ff', '#e8f6ff', ['WORLD FREEDOM', 'BY ALL COST']],
      exchange: ['#0a1022', '#ff5ad8', '#7fe8ff', ['QUOTA EXCHANGE', '▲ 40D  ▼ 12H  ▲ 3M']]
    }[kind] || ['#101418', '#ffffff', '#ffffff', [kind.toUpperCase()]];
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, pal[0]); gr.addColorStop(1, '#05070c');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = pal[3], lh = (H - 60) / lines.length;
    lines.forEach((t, i) => {
      const px = fitText(g, t, W - 70, Math.min(84, lh * 0.9));
      g.shadowColor = pal[1]; g.shadowBlur = 18; g.fillStyle = i === 0 || kind !== 'exchange' ? (i === lines.length - 1 && kind === 'collapse' ? pal[1] : pal[2]) : pal[2];
      g.font = FONT(900, px); g.fillText(t, W / 2, 30 + lh * (i + 0.5));
    });
    g.shadowBlur = 0;
    if (kind === 'collapse') {   // warning stripes top and bottom
      for (let x = -40; x < W + 40; x += 40) for (const y of [0, H - 14]) { g.fillStyle = '#ff3a4a'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20, y); g.lineTo(x + 34, y + 14); g.lineTo(x + 14, y + 14); g.fill(); }
    }
    g.fillStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 2);   // scanlines
    g.strokeStyle = '#1a1d22'; g.lineWidth = 12; g.strokeRect(0, 0, W, H);                    // bezel
    return tex(c);
  });
}

/* ------------------------------ neon ------------------------------ */
// Glowing tube lettering on a transparent canvas (vertical = one letter per line, like the AZUREA sign).
export function neonTexture(text, color = '#ff5ad8', vertical = false) {
  return once('n|' + text + '|' + color + '|' + vertical, () => {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    const letters = vertical ? [...text] : [text];
    c.width = vertical ? 96 : 512; c.height = vertical ? 80 * letters.length + 32 : 128;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    // dark sign backing with a tube border
    g.fillStyle = 'rgba(10,8,20,.78)'; g.beginPath(); g.roundRect(4, 4, c.width - 8, c.height - 8, 14); g.fill();
    g.strokeStyle = color; g.lineWidth = 4; g.shadowColor = color; g.shadowBlur = 14; g.stroke();
    letters.forEach((t, i) => {
      const px = vertical ? 64 : fitText(g, t, c.width - 60, 78, 800);
      g.font = FONT(800, px);
      const y = vertical ? 16 + 80 * (i + 0.5) : c.height / 2 + 2;
      for (const [blur, col] of [[26, color], [10, color], [0, '#ffffff']]) { g.shadowBlur = blur; g.shadowColor = color; g.fillStyle = col; g.fillText(t, c.width / 2, y); }
    });
    return tex(c);
  });
}

/* ------------------------------ holographic Quota clock ------------------------------ */
// One shared canvas: "[ 10 : 33 ]" in cyan-gold, counting down like a Quota watch.
let clockC = null, clockT = null, clockShown = -1;
export function clockTexture() {
  if (clockT) return clockT;
  clockC = document.createElement('canvas'); clockC.width = 256; clockC.height = 96;
  clockT = tex(clockC); drawClock(0); return clockT;
}
function drawClock(sec) {
  const g = clockC.getContext('2d'), W = 256, H = 96;
  g.clearRect(0, 0, W, H);
  const left = 40 * 60 - (sec % (40 * 60)), mm = String(Math.floor(left / 60)).padStart(2, '0'), ss = String(left % 60).padStart(2, '0');
  g.strokeStyle = '#6ff0ff'; g.lineWidth = 4; g.shadowColor = '#3fd0ff'; g.shadowBlur = 12;
  g.beginPath(); g.moveTo(26, 14); g.lineTo(12, 14); g.lineTo(12, 82); g.lineTo(26, 82); g.moveTo(W - 26, 14); g.lineTo(W - 12, 14); g.lineTo(W - 12, 82); g.lineTo(W - 26, 82); g.stroke();
  g.fillStyle = 'rgba(6,34,52,.72)'; g.fillRect(14, 16, W - 28, 64);   // dark glass so it reads on the parchment sky too
  g.font = FONT(800, 52); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#e8fbff'; g.fillText(mm + ':' + ss, W / 2, H / 2 + 2);
  g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 16; y < 80; y += 4) g.fillRect(14, y, W - 28, 1);
}
// Call from an animation loop with seconds; redraws only when the shown second changes.
export function tickClock(t) {
  if (!clockT) return;
  const s = Math.floor(t); if (s === clockShown) return;
  clockShown = s; drawClock(s); clockT.needsUpdate = true;
}

/* ------------------------------ meshes ------------------------------ */
const planes = new Map();
const planeGeo = (w, h) => { const k = w + 'x' + h; if (!planes.has(k)) { const p = new THREE.PlaneGeometry(w, h); p.userData.shared = true; planes.set(k, p); } return planes.get(k); };
// Unlit sign quad (emissive look without a light). transparent for neon / holograms.
export function signMesh(map, w, h, { transparent = false, additive = false, opacity = 1, color = 0xffffff } = {}) {
  const m = new THREE.Mesh(planeGeo(w, h), new THREE.MeshBasicMaterial({
    map, color, transparent: transparent || additive, opacity, toneMapped: false, depthWrite: !(transparent || additive),
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide
  }));
  return m;
}
