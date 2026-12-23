// Capsule Coliseum — procedural arena textures (v2.23). Small canvases drawn once, cached and shared by
// every tile/obstacle material, so there are no image downloads and no per-tile textures.
// Tile maps are full colour (the material colour stays white-ish) and carry their own dark grout + bevel,
// so each tile reads clearly in the tactical and shoulder views. Obstacle maps are light grey detail that
// multiplies the obstacle's own colour.
import * as THREE from '../vendor/three.module.min.js';
import { art } from './artStyle.js';
import { inkTileEdges } from './inkWorld.js';
import { whenInkTiles, paintInkTile, paintInkGlow } from './inkTiles.js';
import { paintSurface } from './inkObjects.js';
import { storyPaint } from './storyArenas.js';

const S = 256;
const cache = new Map();
function seeded(n) { let a = n | 0; return () => { a = (a * 1664525 + 1013904223) | 0; return ((a >>> 0) / 4294967296); }; }
const hexCss = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const shade = (n, k) => {   // k > 0 lighter, < 0 darker
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (c) => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k))));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
};

function canvas() { const c = document.createElement('canvas'); c.width = c.height = S; return [c, c.getContext('2d')]; }
function toTex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;           // clamped to the GPU max by three; keeps the shoulder view's low angle crisp
  t.userData.shared = true;   // never disposed by board teardown
  return t;
}

// Fine grain: a few hundred translucent dots, light and dark.
function grain(g, rnd, n = 900, a = 0.08, size = 2) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a * (0.4 + rnd())})` : `rgba(255,255,255,${a * 0.8 * (0.4 + rnd())})`;
    const s = size * (0.5 + rnd()); g.fillRect(rnd() * S, rnd() * S, s, s);
  }
}
// Soft blotches for large-scale colour variation.
function blotches(g, rnd, n, color, a) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * S, y = rnd() * S, r = 20 + rnd() * 60, gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color.replace('A', String(a * (0.5 + rnd())))); gr.addColorStop(1, color.replace('A', '0'));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}
// Random-walk crack with a light lip.
function crack(g, rnd, x, y, len, dark = 'rgba(30,14,6,.55)', lip = 'rgba(255,235,200,.18)', w = 1.6) {
  const pts = [[x, y]]; let a = rnd() * 6.28;
  for (let i = 0; i < len; i++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 7; y += Math.sin(a) * 7; pts.push([x, y]); }
  for (const [col, off, lw] of [[lip, 1.2, w], [dark, 0, w]]) {
    g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px + off, py + off) : g.moveTo(px + off, py + off))); g.stroke();
  }
}
// Tile edge: dark grout, then a bevel (light top-left, dark bottom-right).
function grout(g, w = 7, a = 0.6) {
  g.strokeStyle = `rgba(0,0,0,${a})`; g.lineWidth = w * 2; g.strokeRect(0, 0, S, S);
  g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(w, w, S - 2 * w, 3); g.fillRect(w, w, 3, S - 2 * w);
  g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(w, S - w - 4, S - 2 * w, 4); g.fillRect(S - w - 4, w, 4, S - 2 * w);
}

// Branching glowing veins, drawn on both the colour map and the emissive map with the same seed.
function veins(g, seed, color, glow, width) {
  const rnd = seeded(seed);
  g.lineCap = 'round'; g.strokeStyle = color; g.shadowColor = glow; g.shadowBlur = 10;
  const walk = (x, y, a, n, w) => {
    g.lineWidth = w; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < n; i++) {
      a += (rnd() - 0.5) * 0.8; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y);
      if (rnd() < 0.12 && w > 1.5) { g.stroke(); walk(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.6 + rnd() * 0.6), 6 + rnd() * 8, w * 0.6); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); }
    }
    g.stroke();
  };
  for (let i = 0; i < 4; i++) walk(rnd() * S, rnd() * S, rnd() * 6.28, 14 + rnd() * 12, width * (0.7 + rnd() * 0.6));
  g.shadowBlur = 0;
}

/* ------------------------------ tiles ------------------------------ */
const PAINT = {
  // Khemet: weathered sandstone with strata and cracks.
  'khemet.Plains': (g, rnd, base) => {
    g.fillStyle = hexCss(base); g.fillRect(0, 0, S, S);
    blotches(g, rnd, 8, 'rgba(120,60,20,A)', 0.18); blotches(g, rnd, 6, 'rgba(255,220,160,A)', 0.14);
    for (let y = 10; y < S; y += 14 + rnd() * 18) {
      g.strokeStyle = rnd() < 0.5 ? 'rgba(90,45,15,.16)' : 'rgba(255,225,170,.14)'; g.lineWidth = 1 + rnd() * 2; g.beginPath();
      for (let x = 0; x <= S; x += 16) g.lineTo(x, y + Math.sin(x * 0.04 + y) * 2.5); g.stroke();
    }
    grain(g, rnd, 1100, 0.09);
    for (let i = 0; i < 2; i++) crack(g, rnd, 30 + rnd() * 190, 30 + rnd() * 190, 6 + rnd() * 8);
  },
  'khemet.Lava': (g, rnd, base, seed) => {
    g.fillStyle = '#2a070c'; g.fillRect(0, 0, S, S);
    blotches(g, rnd, 10, 'rgba(90,16,20,A)', 0.6); grain(g, rnd, 700, 0.12, 3);
    veins(g, seed, '#ffb347', '#ff3a1a', 4);
  },
  'khemet.Forest': (g, rnd, base) => { PAINT['khemet.Plains'](g, rnd, 0x9a7038); blotches(g, rnd, 8, 'rgba(70,90,30,A)', 0.35); },
  // Ashford: snow-dusted cobblestones.
  'ashford.Plains': (g, rnd, base) => {
    g.fillStyle = '#1e232b'; g.fillRect(0, 0, S, S);
    const n = 4, cs = S / n;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
      const off = r % 2 ? cs / 2 : 0, x = c * cs + off + (rnd() - 0.5) * 6, y = r * cs + (rnd() - 0.5) * 6, w = cs - 8 - rnd() * 6, h = cs - 8 - rnd() * 6;
      for (const dx of off ? [0, -S] : [0]) {
        g.fillStyle = shade(base, (rnd() - 0.5) * 0.3); g.beginPath(); g.roundRect(x + dx + 4, y + 4, w, h, 12); g.fill();
        g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(x + dx + 7, y + 6, w - 10, h * 0.35, 9); g.fill();
      }
    }
    grain(g, rnd, 700, 0.08);
    // snow drifts collect in the gaps and on one side
    for (let i = 0; i < 26; i++) {
      const x = rnd() * S, y = rnd() * S, r = 8 + rnd() * 22, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(240,246,255,.85)'); gr.addColorStop(0.6, 'rgba(230,240,255,.45)'); gr.addColorStop(1, 'rgba(230,240,255,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.4 + rnd() * 0.5})`; g.fillRect(rnd() * S, rnd() * S, 1.5, 1.5); }
  },
  'ashford.Ice': (g, rnd, base) => {
    const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, shade(base, 0.25)); gr.addColorStop(1, shade(base, -0.15));
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 5; i++) crack(g, rnd, rnd() * S, rnd() * S, 8 + rnd() * 10, 'rgba(255,255,255,.55)', 'rgba(60,110,150,.25)', 1.2);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.save(); g.translate(S / 2, S / 2); g.rotate(-0.6); g.fillRect(-S, -18, S * 2, 14); g.fillRect(-S, 12, S * 2, 5); g.restore();
  },
  'ashford.Water': (g, rnd, base) => ripples(g, rnd, 0x1d3a55),
  'ashford.Forest': (g, rnd, base) => { PAINT['ashford.Plains'](g, rnd, 0x47604f); },
  // Azurea: dark rooftop slate/concrete with panel seams and rivets.
  'azurea.Plains': (g, rnd, base) => {
    g.fillStyle = shade(base, -0.12); g.fillRect(0, 0, S, S);
    blotches(g, rnd, 8, 'rgba(10,12,30,A)', 0.25); blotches(g, rnd, 5, 'rgba(180,190,230,A)', 0.08);
    grain(g, rnd, 1400, 0.1, 1.5);
    const m = S / 2;
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(m - 2, 0, 3, S); g.fillRect(0, m - 2, S, 3);
    g.fillStyle = 'rgba(200,210,255,.12)'; g.fillRect(m + 1, 0, 1, S); g.fillRect(0, m + 1, S, 1);
    for (const [x, y] of [[24, 24], [S - 24, 24], [24, S - 24], [S - 24, S - 24], [m - 14, m - 14], [m + 14, m + 14], [m - 14, m + 14], [m + 14, m - 14]]) {
      g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.arc(x + 1, y + 1, 3.4, 0, 7); g.fill();
      g.fillStyle = 'rgba(190,200,230,.55)'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill();
    }
    // v2.64 rain: dark wet puddles with a cyan / magenta neon sheen
    for (let i = 0; i < 3; i++) {
      const x = 30 + rnd() * 196, y = 30 + rnd() * 196, rx = 18 + rnd() * 34, ry = 8 + rnd() * 16;
      g.fillStyle = 'rgba(8,10,24,.35)'; g.beginPath(); g.ellipse(x, y, rx, ry, rnd() * 3, 0, 7); g.fill();
      g.fillStyle = rnd() < 0.5 ? 'rgba(79,232,255,.22)' : 'rgba(255,90,216,.2)'; g.beginPath(); g.ellipse(x - rx * 0.2, y - ry * 0.2, rx * 0.5, ry * 0.25, 0.2, 0, 7); g.fill();
    }
    if (rnd() < 0.7) { const x = 20 + rnd() * 80, y = rnd() < 0.5 ? 40 : 170; g.fillStyle = 'rgba(150,160,190,.25)'; g.fillRect(x, y, 70, 10); g.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 6; i++) g.fillRect(x + 4 + i * 11, y + 2, 6, 6); }
  },
  'azurea.Water': (g, rnd) => ripples(g, rnd, 0x1d3a55),
  'azurea.Ice': (g, rnd, base) => PAINT['ashford.Ice'](g, rnd, base)
};
function ripples(g, rnd, base) {
  g.fillStyle = hexCss(base); g.fillRect(0, 0, S, S);
  blotches(g, rnd, 8, 'rgba(90,170,230,A)', 0.2);
  g.strokeStyle = 'rgba(190,230,255,.22)'; g.lineWidth = 2;
  for (let i = 0; i < 9; i++) { const x = rnd() * S, y = rnd() * S, w = 20 + rnd() * 40; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 5, x + w, y); g.stroke(); }
}
Object.assign(PAINT, storyPaint({ S, shade, hexCss, blotches, grain, crack, ripples, veins }));   // v2.64 story maps
// Every other theme/type: the flat colour with soft variation and grain.
function generic(g, rnd, base) {
  g.fillStyle = hexCss(base); g.fillRect(0, 0, S, S);
  blotches(g, rnd, 7, 'rgba(0,0,0,A)', 0.12); blotches(g, rnd, 5, 'rgba(255,255,255,A)', 0.08);
  grain(g, rnd, 900, 0.07);
}

// Colour map for a tile of `type` on `theme`, base colour `base`. variant 0/1 = checker variation.
export function tileTexture(theme, type, base, variant = 0) {
  const k = 't|' + theme + '|' + type + '|' + base + '|' + variant;
  if (cache.has(k)) return cache.get(k);
  const [c, g] = canvas(), seed = 11 + variant * 977 + type.length * 31, rnd = seeded(seed);
  (PAINT[theme + '.' + type] || generic)(g, rnd, base, seed);
  grout(g, type === 'Lava' ? 6 : 7, type === 'Ice' ? 0.4 : 0.6);
  if (art.ink) inkTileEdges(c, seed);   // v2.46 hand-brushed ink tile edges (colours kept)
  const t = toTex(c); cache.set(k, t);
  if (art.ink) whenInkTiles(() => { paintInkTile(c, theme, type, base, variant ? 1 : 0); t.needsUpdate = true; });   // v2.97 brush-painted tiles
  return t;
}
// Emissive mask for lava tiles: only the veins glow.
export function lavaEmissiveTexture(theme, variant = 0) {
  const k = 'le|' + theme + '|' + variant;
  if (cache.has(k)) return cache.get(k);
  const [c, g] = canvas(), seed = 11 + variant * 977 + 4 * 31;
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  veins(g, seed, '#ffffff', '#ffffff', 4);
  const t = toTex(c); cache.set(k, t);
  if (art.ink) whenInkTiles(() => { paintInkGlow(c, variant ? 1 : 0); t.needsUpdate = true; });
  return t;
}

/* ------------------------------ obstacles ------------------------------ */
// Light-grey detail maps that multiply an obstacle material's colour.
const OBS = {
  sandstone: (g, rnd) => {   // stacked blocks with weathering
    g.fillStyle = '#f2ece4'; g.fillRect(0, 0, S, S); blotches(g, rnd, 10, 'rgba(120,80,40,A)', 0.2); grain(g, rnd, 1200, 0.1);
    for (let y = 0, r = 0; y < S; y += 64, r++) {
      g.fillStyle = 'rgba(70,40,15,.45)'; g.fillRect(0, y, S, 3);
      for (let x = (r % 2) * 48; x < S; x += 96) g.fillRect(x, y, 3, 64);
    }
    for (let i = 0; i < 3; i++) crack(g, rnd, rnd() * S, rnd() * S, 6, 'rgba(60,30,10,.5)', 'rgba(255,255,255,.2)', 1.4);
  },
  brick: (g, rnd) => {
    g.fillStyle = '#b9b2ae'; g.fillRect(0, 0, S, S);
    for (let y = 0, r = 0; y < S; y += 32, r++) for (let x = (r % 2) ? -32 : 0; x < S; x += 64) {
      g.fillStyle = `rgb(${225 + rnd() * 30},${205 + rnd() * 30},${200 + rnd() * 30})`; g.fillRect(x + 3, y + 3, 58, 26);
    }
    grain(g, rnd, 900, 0.1); blotches(g, rnd, 6, 'rgba(255,255,255,A)', 0.35);   // frost
  },
  wood: (g, rnd) => {
    g.fillStyle = '#e8dccb'; g.fillRect(0, 0, S, S);
    for (let x = 0; x < S; x += 64) { g.fillStyle = 'rgba(60,35,15,.5)'; g.fillRect(x, 0, 3, S); }
    g.strokeStyle = 'rgba(90,55,25,.25)'; g.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) { const x = rnd() * S; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, S * 0.3, x - 6, S * 0.7, x + 3, S); g.stroke(); }
    grain(g, rnd, 600, 0.08);
    g.fillStyle = 'rgba(50,50,55,.6)'; for (const x of [10, 74, 138, 202]) for (const y of [18, S - 24]) g.fillRect(x, y, 6, 6);
  },
  metal: (g, rnd) => {   // brushed panel with vent slots and rivets
    g.fillStyle = '#e4e8f0'; g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 2) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${0.03 + rnd() * 0.05})`; g.fillRect(0, y, S, 1); }
    g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 0; i < 7; i++) g.fillRect(40, 40 + i * 22, S - 80, 9);
    g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 7; i++) g.fillRect(40, 49 + i * 22, S - 80, 2);
    for (const [x, y] of [[14, 14], [S - 14, 14], [14, S - 14], [S - 14, S - 14]]) { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 4; g.strokeRect(2, 2, S - 4, S - 4);
  },
  slate: (g, rnd) => {   // dark Gothic stone courses
    g.fillStyle = '#d6d8e2'; g.fillRect(0, 0, S, S); blotches(g, rnd, 8, 'rgba(20,20,40,A)', 0.25); grain(g, rnd, 1300, 0.12);
    for (let y = 0, r = 0; y < S; y += 43, r++) { g.fillStyle = 'rgba(10,10,30,.5)'; g.fillRect(0, y, S, 3); for (let x = (r % 2) * 40; x < S; x += 80) g.fillRect(x, y, 3, 43); }
  },
  iron: (g, rnd) => {
    g.fillStyle = '#d0d4da'; g.fillRect(0, 0, S, S); grain(g, rnd, 1500, 0.14, 2);
    blotches(g, rnd, 8, 'rgba(120,60,30,A)', 0.25);   // rust
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1; for (let i = 0; i < 30; i++) { const x = rnd() * S, y = rnd() * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20 + rnd() * 30, y + (rnd() - 0.5) * 8); g.stroke(); }
  }
};
export function obstacleTexture(kind) {
  const k = 'o|' + kind;
  if (cache.has(k)) return cache.get(k);
  const [c, g] = canvas(); (OBS[kind] || OBS.sandstone)(g, seeded(kind.length * 101 + 7));
  const t = toTex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; cache.set(k, t);
  if (art.ink) paintSurface(c, kind, () => { t.needsUpdate = true; });   // v2.98 brush-painted skins
  return t;
}

/* ------------------------------ soft sprites ------------------------------ */
// Contact shadow: dark centre fading out (drawn as an unlit transparent quad under each piece).
export function contactShadowTexture() {
  if (cache.has('contact')) return cache.get('contact');
  const [c, g] = canvas(), gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  gr.addColorStop(0, 'rgba(0,0,0,.9)'); gr.addColorStop(0.45, 'rgba(0,0,0,.7)'); gr.addColorStop(0.75, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  const t = toTex(c, false); cache.set('contact', t); return t;
}
