// Sumi-e board tiles (v2.97). Each tile is three grey layers painted in white on black: I = ink, W = darker wash, L = light
// (snow, foam, glow). The game mixes them with the colour of the place (src/inkTiles.js), so one painting serves every map.
// The middle stays calm because pieces stand there. Two paintings per kind; the board also turns them.
const C = 256, WHITE = '#ffffff';
const ink = (g, p, w = 4, o = {}) => stroke(g, p, { w, color: WHITE, a: 0.95, dry: 0.4, taper: [0.4, 0.85], ...o });
const pool = (g, x, y, rx, ry, a = 0.5, o = {}) => wash(g, blob(x, y, rx, ry), WHITE, { a, rim: 0, layers: 12, bleed: 0.3, ...o });
const rimOf = (g, P, a, w = 2) => { g.strokeStyle = rgba(WHITE, a); g.lineWidth = w; poly(g, P); g.stroke(); };
function frame(I, W, k = 1) {   // the tile's own edge: four loaded brush strokes that don't quite meet
  for (let s = 0; s < 4; s++) {
    I.save(); I.translate(C / 2, C / 2); I.rotate(s * Math.PI / 2); I.translate(-C / 2, -C / 2);
    const y = rr(3, 7); stroke(I, [[rr(-6, 6), y], [80, y + gs() * 3], [170, y + gs() * 3], [C + rr(-10, 6), y + gs() * 2]], { w: rr(11, 16) * k, color: WHITE, a: 0.95, dry: 0.45, taper: [0.2, 0.55], press: 0.45 });
    if (R() < 0.6) stroke(I, [[rr(10, 60), y + 9], [rr(110, 220), y + 9 + gs() * 2]], { w: 3 * k, color: WHITE, a: 0.6, dry: 0.9 });
    I.restore();
    W.save(); W.translate(C / 2, C / 2); W.rotate(s * Math.PI / 2); W.translate(-C / 2, -C / 2); pool(W, 128, 2, 140, rr(14, 24), 0.6); W.restore();
  }
}
const blade = (g, x, y, h, lean, w = 4) => ink(g, [[x, y], [x + lean * 0.3, y - h * 0.55], [x + lean, y - h]], w, { dry: 0.15, taper: [0.1, 0.98] });
const tuftAt = (I, x, y, n, h) => { for (let i = 0; i < n; i++) blade(I, x + gs() * 9, y, h * rr(0.6, 1.1), gs() * 20, rr(2.5, 4.5)); };
const crackAt = (I, x, y, a, n, w = 3) => { const P = [[x, y]]; for (let i = 0; i < n; i++) { a += rr(-0.7, 0.7); x += Math.cos(a) * 15; y += Math.sin(a) * 15; P.push([x, y]); if (i > 1 && R() < 0.3 && w > 2) crackAt(I, x, y, a + pick([-1, 1]), 3, w * 0.55); } ink(I, P, w, { dry: 0.2 }); };
function stones(I, W, L, rows, { gap = 8, joint = 4, snow = 0 } = {}) {   // hand-drawn paving: uneven stones, each with its own wash
  const h = (C - 20) / rows; for (let r = 0; r < rows; r++) {
    const n = pick([2, 2, 3]) + (rows > 3 ? 1 : 0), cuts = [10]; for (let i = 1; i < n; i++) cuts.push(10 + (C - 20) * (i + rr(-0.16, 0.16)) / n); cuts.push(C - 10);
    for (let i = 0; i < n; i++) {
      const [x0, x1, y0, y1] = [cuts[i] + gap / 2, cuts[i + 1] - gap / 2, 10 + r * h + gap / 2, 10 + (r + 1) * h - gap / 2], q = 9;
      const P = deform([[x0 + q, y0], [x1 - q, y0 + gs() * 2], [x1, y0 + q], [x1 + gs() * 2, y1 - q], [x1 - q, y1], [x0 + q, y1 + gs() * 2], [x0, y1 - q], [x0 + gs() * 2, y0 + q]], 0.035, 1);
      const t = rr(0, 0.55); if (t > 0.12) wash(W, P, WHITE, { a: t, rim: 0, bleed: 0.07, layers: 6 }); pool(W, (x0 + x1) / 2 + 8, y1 - 8, (x1 - x0) * 0.42, h * 0.16, 0.45);
      ink(I, [...P, P[0]].filter((_, k, a) => k % 2 === 0 || k === a.length - 1), joint, { dry: 0.35, taper: [0.2, 0.4], press: 0.6 });
      if (R() < 0.3) for (let k = 0; k < 3; k++) ink(I, [[rr(x0 + 12, x1 - 20), y0 + 12 + k * 6], [rr(x0 + 30, x1 - 8), y0 + 12 + k * 6]], 1.6, { a: 0.5, dry: 0.8 });
      if (snow && R() < 0.5) { pool(L, rr(x0, x1), y0 + 6, (x1 - x0) * rr(0.25, 0.5), h * rr(0.12, 0.2), 0.75); }
    }
  }
}
const TILES = {
  meadow(I, W, L) { for (let i = 0; i < 4; i++) pool(W, rr(30, 226), rr(30, 226), rr(30, 70), rr(20, 48), 0.32); for (let i = 0; i < 3; i++) pool(L, rr(40, 216), rr(40, 216), rr(24, 50), rr(16, 32), 0.22);
    for (const [x, y] of pick([[[46, 74], [206, 226], [196, 96]], [[52, 222], [208, 80], [110, 236]]])) tuftAt(I, x + gs() * 8, y, 7, 38); for (let i = 0; i < 9; i++) dab(I, rr(30, 226), rr(30, 226), rr(5, 11), rr(-2.2, -1), 2.4, WHITE, 0.6); },
  sand(I, W, L) { for (let i = 0; i < 4; i++) pool(W, rr(20, 236), rr(20, 236), rr(50, 100), rr(12, 30), 0.34); let y = rr(26, 40); while (y < 240) { const x = rr(14, 90), x1 = rr(140, 244); ink(I, [[x, y], [(x * 2 + x1) / 3, y - rr(3, 9)], [(x + x1 * 2) / 3, y + rr(2, 8)], [x1, y - 2]], rr(2.5, 5), { a: 0.62, dry: 0.85 }); ink(L, [[x + 8, y + 7], [(x + x1) / 2, y + 5], [x1 - 10, y + 7]], 7, { a: 0.35, dry: 0.9 }); y += rr(26, 48); }
    crackAt(I, pick([22, 230]), rr(40, 210), pick([0.4, 2.7]), 6, 4); splat(I, rr(50, 200), rr(50, 200), 60, 12, WHITE, 0.55); },
  cobble(I, W, L) { stones(I, W, L, 3, { snow: 1, joint: 5 }); splat(L, 128, 128, 128, 34, WHITE, 0.6); },
  setts(I, W, L) { stones(I, W, L, 4, { joint: 4 }); pool(W, rr(50, 200), rr(50, 200), 60, 40, 0.35); if (R() < 0.6) crackAt(I, rr(60, 190), rr(60, 190), R() * 6, 4, 3); },
  slab(I, W, L) { for (const v of [0, 1]) { const m = 128 + gs() * 8, P = [[14, m], [90, m + gs() * 4], [170, m + gs() * 4], [242, m]]; ink(I, v ? P.map(([a, b]) => [b, a]) : P, 6, { dry: 0.5, taper: [0.2, 0.5] }); }
    for (const [x, y] of [[66, 66], [190, 66], [66, 190], [190, 190]]) { const a = rr(0, 0.5); if (a > 0.1) pool(W, x, y, 58, 58, a, { bleed: 0.1 }); if (R() < 0.6) for (let k = 0; k < 4; k++) ink(I, [[x - 34 + gs() * 6, y - 14 + k * 9], [x + 34 + gs() * 8, y - 16 + k * 9]], 1.8, { a: 0.4, dry: 0.9 }); }
    pool(L, rr(60, 200), rr(60, 200), 42, 14, 0.5); splat(I, rr(60, 200), rr(60, 200), 50, 10, WHITE, 0.5); },
  plank(I, W, L) { for (let i = 0; i < 4; i++) { const x0 = 10 + i * 59, x1 = x0 + 59; pool(W, x0 + 30, 128, 26, 120, rr(0.05, 0.5), { bleed: 0.12 }); if (i) ink(I, [[x0, 10], [x0 + gs() * 2, 90], [x0 + gs() * 2, 170], [x0, 246]], 6, { taper: [0.2, 0.4] });
      for (let k = 0; k < 4; k++) { const x = rr(x0 + 10, x1 - 10), y = rr(14, 120); ink(I, [[x, y], [x + gs() * 5, y + 50], [x + gs() * 4, y + rr(80, 120)]], 2, { a: 0.5, dry: 0.75 }); } const j = rr(50, 210); ink(I, [[x0 + 5, j], [x1 - 5, j + gs() * 2]], 4); for (const d of [-10, 10]) for (const x of [x0 + 14, x1 - 14]) dab(I, x, j + d, 4, 0.8, 5, WHITE, 0.9); } },
  moss(I, W, L) { for (let i = 0; i < 7; i++) pool(W, rr(30, 226), rr(30, 226), rr(28, 56), rr(22, 44), 0.5); for (let i = 0; i < 26; i++) { const x = rr(22, 234), y = rr(34, 238), n = 6; for (let k = 0; k < n; k++) dab(I, x, y, rr(10, 20), -Math.PI * (0.1 + 0.8 * k / (n - 1)) + gs() * 0.15, 2.6, WHITE, 0.75); } for (let i = 0; i < 18; i++) dab(L, rr(20, 236), rr(20, 236), rr(5, 10), -1.5 + gs(), 3.5, WHITE, 0.45); },
  water(I, W, L) { for (let i = 0; i < 5; i++) pool(W, rr(20, 236), rr(20, 236), rr(60, 110), rr(16, 34), 0.5);
    for (const [y, o] of [[56, 0], [116, 62], [176, 10], [232, 70]]) for (let x = -30 + o; x < 250; x += 124) { const r = rr(38, 46), P = []; for (let t = Math.PI; t <= Math.PI * 2.02; t += 0.3) P.push([x + 46 + Math.cos(t) * r, y + Math.sin(t) * r * 0.62]); ink(L, P, rr(7, 10), { a: 0.85, dry: 0.5, taper: [0.7, 0.8] }); ink(I, P.map(([a, b]) => [a + 2, b + 8]), 4, { a: 0.75, dry: 0.5, taper: [0.7, 0.8] }); const Q = P.map(([a, b]) => [x + 46 + (a - x - 46) * 0.5, y + (b - y) * 0.5]); ink(L, Q, 4, { a: 0.6, dry: 0.6 }); }
    splat(L, rr(60, 200), rr(60, 200), 60, 12, WHITE, 0.7); },
  ice(I, W, L) { pool(W, 180, 190, 90, 60, 0.4); pool(W, 60, 70, 60, 36, 0.3); for (let i = 0; i < 3; i++) { const o = rr(-60, 60) + i * 50; ink(L, [[40 + o, 246], [110 + o, 130], [190 + o, 12]], rr(9, 20), { a: 0.6, dry: 0.9 }); } const x = rr(90, 170), y = rr(90, 170); for (let k = 0; k < 5; k++) crackAt(I, x, y, k * 1.26 + gs() * 0.3, 6, 3.4); for (let k = 0; k < 5; k++) crackAt(L, x + 3, y + 3, k * 1.26 + 0.6 + gs() * 0.3, 4, 3); },
  lava(I, W, L) { for (let i = 0; i < 6; i++) pool(W, rr(20, 236), rr(20, 236), rr(40, 70), rr(30, 50), 0.6); const go = (x, y, a, n, w) => { const P = [[x, y]]; for (let i = 0; i < n; i++) { a += rr(-0.55, 0.55); x += Math.cos(a) * 17; y += Math.sin(a) * 17; P.push([x, y]); if (i > 1 && i < n - 1 && w > 5 && R() < 0.45) go(x, y, a + pick([-1, 1]) * rr(0.7, 1.2), 4, w * 0.6); } for (let k = 3; k; k--) stroke(L, P, { w: w * k * 0.9, color: WHITE, a: k === 1 ? 1 : 0.22, dry: 0.1, taper: [0.5, 0.9], press: 0.6 }); };
    go(14, rr(90, 160), 0, 14, 13); go(rr(80, 170), 14, 1.6, 7, 10); go(rr(110, 200), 242, -1.5, 6, 10); for (let i = 0; i < 12; i++) ink(I, [[rr(16, 230), rr(16, 230)], [rr(16, 230), rr(16, 230)]].map((p, k, A) => k ? [A[0][0] + gs() * 30, A[0][1] + gs() * 30] : p), 6, { a: 0.6, dry: 0.8 }); }
};
window.paintTiles = () => {
  const kinds = Object.keys(TILES), V = 2, out = document.createElement('canvas'); out.width = C * V * 3; out.height = C * kinds.length; const o = out.getContext('2d'); o.fillStyle = '#000'; o.fillRect(0, 0, out.width, out.height);
  kinds.forEach((k, r) => { for (let v = 0; v < V; v++) { seed([...k].reduce((n, q) => n * 31 + q.charCodeAt(0), 7 + v * 577) % 99991); const g = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = C; return c.getContext('2d'); }); TILES[k](...g); frame(g[0], g[1], k === 'ice' || k === 'water' ? 0.8 : 1); g.forEach((q, i) => {   // the wash bleeds softly into the paper; lava light gets a halo
        const X = (v * 3 + i) * C, Y = r * C; o.save(); o.beginPath(); o.rect(X, Y, C, C); o.clip();
        if (i === 1) { o.filter = 'blur(7px)'; o.drawImage(q.canvas, X, Y); o.filter = 'none'; o.globalAlpha = 0.35; }
        if (i === 2 && k === 'lava') { o.filter = 'blur(12px)'; o.globalAlpha = 0.8; o.drawImage(q.canvas, X, Y); o.filter = 'none'; o.globalAlpha = 1; }
        o.drawImage(q.canvas, X, Y); o.restore();
      }); } });
  return { kinds, url: out.toDataURL('image/webp', 0.8) };
};
