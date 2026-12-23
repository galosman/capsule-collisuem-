// Brush-painted walls and roofs of the walkable cities (v2.99). Every picture repeats without a seam: it is painted nine
// times with the same seed, shifted by one tile. Grey only: near-white = the house's own colour, dark = ink.
const C = 256, LITE = '#ffffff';
const ink = (g, p, w = 5, o = {}) => stroke(g, p, { w, a: 0.92, dry: 0.4, taper: [0.35, 0.7], ...o });
const pool = (g, x, y, rx, ry, a = 0.4, c = '#40404a') => wash(g, blob(x, y, rx, ry), c, { a, rim: 0, layers: 10, bleed: 0.28 });
const block = (g, x0, y0, x1, y1, a, c = '#4c4c50') => wash(g, [[x0, y0], [x1, y0 + 1], [x1 - 1, y1], [x0 + 1, y1 - 1]], c, { a, rim: 0, bleed: 0.06, layers: 6 });
function courses(g, rows, n, w, tone) {
  const h = C / rows; for (let r = 0; r < rows; r++) {
    const off = r % 2 ? 0.5 : 0;
    for (let i = 0; i < n; i++) { const x = (i + off + rr(-0.05, 0.05)) * C / n, t = rr(0, tone); if (t > 0.14) block(g, x + 4, r * h + 4, x + C / n - 5, (r + 1) * h - 4, t); if (R() < 0.94) ink(g, [[x, r * h + 3], [x + gs() * 2, r * h + h - 3]], w * 0.8, { dry: 0.5 }); }
    const a = rr(0, 60); ink(g, [[a, r * h], [a + 90, r * h + gs() * 2], [a + 190, r * h + gs() * 2], [a + C + 4, r * h]], w, { dry: 0.55 });
  }
}
const CITY = {
  brick(g) { pool(g, 70, 190, 70, 50, 0.3); pool(g, 190, 70, 60, 40, 0.5, LITE); courses(g, 8, 4, 4.4, 0.6); splat(g, 128, 128, 120, 18, INK, 0.5); },
  stone(g) { pool(g, 180, 180, 80, 50, 0.3); courses(g, 4, 2, 5.5, 0.45); for (const [x, y, a] of [[70, 40, 1.2], [190, 150, 2]]) { let X = x, Y = y, A = a; const P = [[X, Y]]; for (let k = 0; k < 5; k++) { A += gs() * 0.7; X += Math.cos(A) * 14; Y += Math.sin(A) * 14; P.push([X, Y]); } ink(g, P, 3.4); } splat(g, 128, 128, 120, 20, INK, 0.45); },
  concrete(g) { pool(g, 60, 80, 80, 60, 0.35); pool(g, 190, 200, 70, 50, 0.35); pool(g, 190, 60, 50, 40, 0.5, LITE); ink(g, [[0, 128], [90, 129 + gs()], [180, 127 + gs()], [C, 128]], 5, { dry: 0.6 }); ink(g, [[128, 0], [129, 90], [127, 180], [128, C]], 5, { dry: 0.6 });
    for (let i = 0; i < 6; i++) { const x = rr(10, 246), y = rr(0, 200); ink(g, [[x, y], [x + gs() * 3, y + 40], [x + gs() * 4, y + rr(60, 100)]], rr(3, 8), { a: 0.35, dry: 0.8 }); } },   // rain streaks
  roof(g) { const rows = 5, n = 5, h = C / rows, w = C / n; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const x = (i + (r % 2) * 0.5) * w, y = r * h, t = rr(0, 0.55); if (t > 0.15) block(g, x + 3, y + 3, x + w - 3, y + h - 4, t);
      ink(g, [[x + 1, y + 2], [x + 2, y + h * 0.7], [x + w * 0.3, y + h - 2], [x + w * 0.7, y + h - 2], [x + w - 2, y + h * 0.7]], 5.5, { dry: 0.35, taper: [0.5, 0.6] }); } },
  wood(g) { for (let i = 0; i < 4; i++) { const x = i * 64, t = rr(0, 0.45); if (t > 0.12) block(g, x + 3, -2, x + 61, C + 2, t); ink(g, [[x, 0], [x + gs() * 2, 90], [x + gs() * 2, 180], [x, C]], 5.5, { dry: 0.45 }); for (let k = 0; k < 4; k++) { const a = x + rr(10, 54), y = rr(0, 150); ink(g, [[a, y], [a + gs() * 3, y + 45], [a + gs() * 3, y + rr(60, 100)]], 2.4, { a: 0.6, dry: 0.7 }); } } },
  wash(g) { for (let i = 0; i < 6; i++) pool(g, rr(0, C), rr(0, C), rr(30, 70), rr(20, 50), rr(0.2, 0.45)); for (let i = 0; i < 4; i++) pool(g, rr(0, C), rr(0, C), rr(24, 50), rr(16, 30), 0.5, LITE); for (let i = 0; i < 7; i++) { const x = rr(0, 220), y = rr(0, C); ink(g, [[x, y], [x + 24, y + gs() * 4], [x + rr(36, 70), y + gs() * 4]], rr(3, 6), { a: 0.4, dry: 0.8 }); } splat(g, 128, 128, 128, 22, INK, 0.4); }
};
window.paintCity = () => {
  const kinds = Object.keys(CITY), out = document.createElement('canvas'); out.width = C * kinds.length; out.height = C; const o = out.getContext('2d');
  kinds.forEach((k, i) => { const c = document.createElement('canvas'); c.width = c.height = C; const g = c.getContext('2d'); g.fillStyle = '#e2e2e2'; g.fillRect(0, 0, C, C);
    for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) { seed([...k].reduce((n, q) => n * 31 + q.charCodeAt(0), 9) % 99991); g.save(); g.translate(dx * C, dy * C); CITY[k](g); g.restore(); } o.filter = 'grayscale(1)'; o.drawImage(c, i * C, 0); });
  return { url: out.toDataURL('image/webp', 0.84), kinds };
};
