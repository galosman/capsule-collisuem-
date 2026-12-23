// A small sumi-e brush for a 2D canvas (runs in the browser, see paint.mjs): bristled strokes that run dry, layered
// watercolour washes, dabs and splatter. Everything is seeded, so painting again gives the same picture.
const INK = '#15110e';
let SD = 1; const seed = (n) => { SD = (n * 48271 + 11) % 2147483647 || 1; };
const R = () => ((SD = (SD * 16807) % 2147483647) / 2147483647), rr = (a, b) => a + R() * (b - a), pick = (a) => a[Math.floor(R() * a.length)];
const gs = () => (R() + R() + R() + R() - 2) / 1.2;   // roughly normal
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const mixc = (a, b, t) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), f = (s) => Math.round(((p >> s) & 255) * (1 - t) + ((q >> s) & 255) * t); return '#' + ((f(16) << 16) | (f(8) << 8) | f(0)).toString(16).padStart(6, '0'); };

function spline(pts, step = 2) {
  const P = [pts[0], ...pts, pts[pts.length - 1]], out = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); }
  }
  out.push(pts[pts.length - 1]); return out;
}
// One loaded stroke. w = width, dry 0-1 = how much paper shows between the hairs near the end, taper [start, end] 0-1.
function stroke(g, pts, { w = 8, color = INK, a = 0.92, dry = 0.35, taper = [0.25, 0.7], press = 0.25, wob = 0.6 } = {}) {
  const L = spline(pts), n = L.length, hairs = Math.max(3, Math.round(w * 1.15)), ph = R() * 9;
  const nor = L.map((p, i) => { const q = L[Math.min(n - 1, i + 1)], o = L[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
  const wid = L.map((_, i) => { const t = i / (n - 1), s = Math.min(1, t / 0.14), e = Math.min(1, (1 - t) / 0.4); return w / 2 * (1 - taper[0] * (1 - s)) * (1 - taper[1] * (1 - e) ** 1.4) * (1 - press / 2 + press * Math.sin(t * 7 + ph) * 0.5 + press * 0.3 * Math.sin(t * 19 + ph * 2)); });
  g.lineCap = 'round'; g.lineJoin = 'round';
  // the wet core
  g.fillStyle = rgba(color, a * (1 - dry * 0.45)); g.beginPath();
  const stop = dry > 0.55 ? 0 : Math.floor(n * (1 - dry * 0.45));   // a dry brush has no wet core, only hairs
  for (let i = 0; i < stop; i++) { const k = wid[i] * (0.9 + 0.12 * gs() * wob); g.lineTo(L[i][0] + nor[i][0] * k, L[i][1] + nor[i][1] * k); }
  for (let i = stop - 1; i >= 0; i--) { const k = wid[i] * (0.9 + 0.12 * gs() * wob); g.lineTo(L[i][0] - nor[i][0] * k, L[i][1] - nor[i][1] * k); }
  g.fill();
  // single hairs, each running dry at its own point
  for (let h = 0; h < hairs; h++) {
    const o = (h + 0.5) / hairs * 2 - 1, from = Math.floor(R() * n * 0.05), end = n * (1 - dry * R() * 0.8); let on = true, k = 0;
    g.strokeStyle = rgba(color, a * rr(0.35, 1)); g.lineWidth = Math.max(0.6, w / hairs * rr(0.7, 1.5) * (dry > 0.55 ? 1.7 : 1)); g.beginPath(); let down = false;
    for (let i = from; i < end; i += 2) {
      if (k-- <= 0) { on = R() > dry * 0.75 * (i / n); k = 3 + R() * 9; }
      const x = L[i][0] + nor[i][0] * wid[i] * o + gs() * 0.25, y = L[i][1] + nor[i][1] * wid[i] * o + gs() * 0.25;
      if (!on) { down = false; continue; } down ? g.lineTo(x, y) : g.moveTo(x, y); down = true;
    }
    g.stroke();
  }
}
const deform = (P, v, n) => { for (let k = 0; k < n; k++) { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); o.push(a, [(a[0] + b[0]) / 2 + gs() * l * v, (a[1] + b[1]) / 2 + gs() * l * v]); } P = o; } return P; };
const poly = (g, P) => { g.beginPath(); P.forEach((p) => g.lineTo(p[0], p[1])); g.closePath(); };
// Watercolour: many see-through layers of the same shape, each with its own bled edge; a darker rim where the water dried.
function wash(g, P, color, { a = 0.7, layers = 14, bleed = 0.22, rim = 0.35, base = 0 } = {}) {
  const B = deform(P, bleed * 0.6, 2); if (base) { g.fillStyle = rgba(color, base); poly(g, B); g.fill(); }
  const la = 1 - (1 - a) ** (1 / (layers * 0.62)); g.fillStyle = rgba(color, la);
  for (let i = 0; i < layers; i++) { poly(g, deform(B, bleed, 3)); g.fill(); }
  if (rim) { g.strokeStyle = rgba(mixc(color, '#000000', 0.45), rim); g.lineWidth = 1.6; poly(g, deform(B, bleed * 0.35, 2)); g.stroke(); }
}
const blob = (x, y, rx, ry, n = 9) => Array.from({ length: n }, (_, i) => { const t = i / n * 6.283, k = rr(0.82, 1.15); return [x + Math.cos(t) * rx * k, y + Math.sin(t) * ry * k]; });
function dab(g, x, y, len, ang, w, color = INK, a = 0.85) { const dx = Math.cos(ang) * len, dy = Math.sin(ang) * len; stroke(g, [[x, y], [x + dx * 0.5 + gs(), y + dy * 0.5 + gs()], [x + dx, y + dy]], { w, color, a, dry: 0.15, taper: [0.5, 0.95] }); }
function splat(g, x, y, r, n, color = INK, a = 0.85) { for (let i = 0; i < n; i++) { const t = R() * 6.283, d = r * R() ** 0.6, s = Math.max(0.6, (1 - d / r) * r * 0.09 * R() + 0.7); g.fillStyle = rgba(color, a * rr(0.4, 1)); g.beginPath(); g.ellipse(x + Math.cos(t) * d, y + Math.sin(t) * d, s * rr(1, 1.9), s, t, 0, 7); g.fill(); } }
function soft(g, x, y, rx, ry, color, a) { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, rgba(color, a)); q.addColorStop(0.5, rgba(color, a * 0.55)); q.addColorStop(1, rgba(color, 0)); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
// Fade the bottom (or all four sides) of what is on the layer into nothing, like ink running out into wet paper.
function fadeOut(g, w, h, { bottom = 0, sides = 0 } = {}) { g.save(); g.globalCompositeOperation = 'destination-out'; const f = (x0, y0, x1, y1) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }; if (bottom) f(0, h, 0, h - bottom); if (sides) { f(0, 0, sides, 0); f(w, 0, w - sides, 0); } g.restore(); }
