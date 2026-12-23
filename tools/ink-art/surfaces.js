// Brush-painted skins for the objects on the boards (v2.98): every face of a crate, pillar, tank or chimney shows one of
// these pictures. They multiply the object's own colour, so near-white = the plain colour, grey = wash, black = ink. The
// outer edge of each picture is a loaded brush stroke: that is what draws the corners of a box.
const C = 256, BASE = '#e4ded4', LITE = '#ffffff';
const ink = (g, p, w = 5, o = {}) => stroke(g, p, { w, a: 0.95, dry: 0.35, taper: [0.35, 0.75], ...o });
const pool = (g, x, y, rx, ry, a = 0.4, c = '#3c3430') => wash(g, blob(x, y, rx, ry), c, { a, rim: 0, layers: 12, bleed: 0.3 });
function edges(g, k = 1) {
  for (let s = 0; s < 4; s++) { g.save(); g.translate(C / 2, C / 2); g.rotate(s * Math.PI / 2); g.translate(-C / 2, -C / 2); const y = 6 * k; ink(g, [[-6, y], [80, y + gs() * 3], [175, y + gs() * 3], [C + 6, y]], 17 * k, { taper: [0.15, 0.35], press: 0.5 }); g.restore(); }
}
// dark at the foot, light from above: gives every face weight
const weight = (g, a = 0.5) => { for (let i = 0; i < 3; i++) pool(g, rr(60, 200), 236, 130, rr(30, 54), a * 0.6); for (let i = 0; i < 2; i++) pool(g, rr(60, 200), rr(40, 90), 60, 24, 0.5, LITE); };
function courses(g, rows, n, w = 5) {   // hand-laid blocks
  const h = C / rows; for (let r = 0; r < rows; r++) {
    if (r) ink(g, [[-4, r * h], [90, r * h + gs() * 4], [180, r * h + gs() * 4], [C + 4, r * h]], w, { dry: 0.5 });
    for (let i = 0; i < n; i++) { const x = (i + (r % 2 ? 0.5 : 0) + rr(-0.06, 0.06)) * C / n, t = rr(0, 0.5); if (t > 0.16) wash(g, [[x + 4, r * h + 4], [x + C / n - 4, r * h + 5], [x + C / n - 5, (r + 1) * h - 4], [x + 5, (r + 1) * h - 5]], '#4a4038', { a: t, rim: 0, bleed: 0.07, layers: 7 }); if (x > 14 && x < 242) ink(g, [[x, r * h + 3], [x + gs() * 2, (r + 1) * h - 3]], w * 0.85, { dry: 0.45 }); }
  }
}
const planks = (g, n) => { for (let i = 0; i < n; i++) { const x = i * C / n, w = C / n, t = rr(0, 0.5); if (t > 0.12) wash(g, [[x + 3, 2], [x + w - 3, 2], [x + w - 3, 254], [x + 3, 254]], '#4a3a2c', { a: t, rim: 0, bleed: 0.06, layers: 7 }); if (i) ink(g, [[x, -4], [x + gs() * 3, 90], [x + gs() * 3, 180], [x, 260]], 6, { dry: 0.4 });
  for (let k = 0; k < 4; k++) { const a = x + rr(9, w - 9), y = rr(6, 130); ink(g, [[a, y], [a + gs() * 4, y + 50], [a + gs() * 3, y + rr(70, 120)]], 2.2, { a: 0.6, dry: 0.7 }); } if (R() < 0.6) { const a = x + w / 2, y = rr(50, 200); g.strokeStyle = rgba(INK, 0.6); g.lineWidth = 2; for (const r of [4, 8]) { g.beginPath(); g.ellipse(a, y, r * 0.7, r * 1.3, 0.1, 0, 5.6); g.stroke(); } } } };
const PAINT = {
  sandstone(g) { weight(g); courses(g, 4, 2); for (let i = 0; i < 2; i++) { let x = rr(40, 210), y = rr(20, 120), a = rr(1, 2.2); const P = [[x, y]]; for (let k = 0; k < 6; k++) { a += gs() * 0.7; x += Math.cos(a) * 15; y += Math.sin(a) * 15; P.push([x, y]); } ink(g, P, 3.4); } splat(g, 128, 150, 100, 26, INK, 0.5); edges(g); },
  brick(g) { weight(g, 0.4); courses(g, 7, 3, 4); splat(g, 128, 60, 110, 22, LITE, 0.8); edges(g); },
  wood(g) { planks(g, 5); for (const y of [30, 226]) for (let i = 0; i < 5; i++) dab(g, i * 51 + 25, y, 4, 0.6, 6); weight(g, 0.35); edges(g, 0.8); },
  crate(g) { planks(g, 4); weight(g, 0.35);   // a boarded crate: frame and one diagonal brace, so it reads from far off
    const bar = (a, b, w) => { g.lineCap = 'butt'; g.strokeStyle = '#efe6d8'; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * w / 2, ny = dx / l * w / 2; for (const s of [-1, 1]) ink(g, [[a[0] + nx * s, a[1] + ny * s], [(a[0] + b[0]) / 2 + nx * s + gs(), (a[1] + b[1]) / 2 + ny * s + gs()], [b[0] + nx * s, b[1] + ny * s]], 6); for (let k = 0; k < 3; k++) { const t = rr(0.1, 0.5), o = gs() * w * 0.25; ink(g, [[a[0] + dx * t + nx / w * o, a[1] + dy * t + ny / w * o], [a[0] + dx * (t + 0.35) + nx / w * o, a[1] + dy * (t + 0.35) + ny / w * o]], 2, { a: 0.5, dry: 0.7 }); } };
    bar([26, 230], [230, 26], 36); bar([2, 24], [254, 24], 38); bar([2, 232], [254, 232], 38); bar([24, 2], [24, 254], 38); bar([232, 2], [232, 254], 38); for (const x of [24, 232]) for (const y of [24, 232]) dab(g, x - 3, y - 2, 6, 0.5, 9); edges(g); },
  relic(g) { weight(g, 0.4); g.strokeStyle = INK; for (const y of [34, 214]) ink(g, [[8, y], [128, y + gs() * 3], [248, y]], 7);   // a carved Khemet block: the eye between two bands
    for (let i = 0; i < 7; i++) { ink(g, [[22 + i * 35, 14], [30 + i * 35, 26]], 5, { dry: 0.1 }); ink(g, [[30 + i * 35, 226], [22 + i * 35, 240]], 5, { dry: 0.1 }); }
    wash(g, blob(128, 118, 78, 34), '#c89a4a', { a: 0.55, rim: 0, bleed: 0.12 }); ink(g, [[36, 120], [80, 86], [130, 76], [184, 90], [222, 122]], 12, { dry: 0.15 }); ink(g, [[36, 120], [84, 146], [134, 152], [184, 142], [222, 122]], 9, { dry: 0.2 }); ink(g, [[34, 78], [90, 56], [150, 52], [220, 74]], 10, { dry: 0.3 }); ink(g, [[112, 152], [106, 176], [92, 196]], 9); ink(g, [[150, 152], [172, 180], [204, 186], [206, 168]], 7); g.fillStyle = INK; g.beginPath(); g.arc(128, 114, 22, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(120, 106, 6, 0, 7); g.fill(); edges(g); },
  metal(g) { weight(g, 0.45); for (let i = 0; i < 6; i++) ink(g, [[48, 58 + i * 26], [128, 58 + i * 26 + gs() * 2], [208, 58 + i * 26 + gs()]], 9, { dry: 0.4 }); g.save(); g.globalAlpha = 0.9; for (let i = 0; i < 4; i++) { const y = rr(20, 240), x = rr(20, 90); ink(g, [[x, y], [x + rr(60, 130), y + gs() * 3]], 4, { color: LITE, dry: 0.8 }); } g.restore(); for (const x of [26, 230]) for (const y of [26, 230]) dab(g, x - 3, y, 6, 0.4, 10); edges(g); },
  slate(g) { weight(g, 0.5); courses(g, 6, 3, 5); pool(g, rr(80, 180), rr(80, 180), 60, 40, 0.4, '#20202c'); edges(g); },
  iron(g) { for (let i = 0; i < 3; i++) pool(g, rr(40, 216), rr(40, 216), 50, 60, 0.4); for (let i = 0; i < 8; i++) { const x = rr(10, 246), y = rr(4, 120); ink(g, [[x, y], [x + gs() * 3, y + 60], [x + gs() * 3, y + rr(80, 130)]], rr(4, 9), { color: LITE, dry: 0.75, a: 0.9 }); } splat(g, 128, 128, 120, 26, INK, 0.6); edges(g, 0.8); },
  plain(g) { weight(g, 0.4); for (let i = 0; i < 4; i++) { const y = rr(40, 220), x = rr(10, 90); ink(g, [[x, y], [x + 60, y + gs() * 4], [x + rr(90, 150), y + gs() * 4]], rr(4, 8), { a: 0.35, dry: 0.8 }); } edges(g, 0.8); },
  foot(g) { g.fillStyle = '#fff'; g.fillRect(0, 0, C, C); g.save(); g.translate(128, 128); g.scale(0.80, 0.80); g.translate(-128, -128);   // the brushed square around the foot of everything that blocks the way
    soft(g, 128, 128, 136, 136, '#241c18', 0.62); for (let s = 0; s < 4; s++) { g.save(); g.translate(128, 128); g.rotate(s * Math.PI / 2); g.translate(-128, -128); ink(g, [[rr(6, 16), 16], [90, 14 + gs() * 4], [170, 16 + gs() * 4], [rr(240, 256), 17]], 21, { dry: 0.5, taper: [0.2, 0.6], press: 0.5 }); g.restore(); } splat(g, 128, 128, 150, 30, INK, 0.7); g.restore(); }
};
window.paintSurfaces = () => {
  const kinds = Object.keys(PAINT), out = document.createElement('canvas'); out.width = C * 3; out.height = C * Math.ceil(kinds.length / 3); const o = out.getContext('2d');
  kinds.forEach((k, i) => { seed([...k].reduce((n, q) => n * 31 + q.charCodeAt(0), 5) % 99991); const c = document.createElement('canvas'); c.width = c.height = C; const g = c.getContext('2d'); g.fillStyle = BASE; g.fillRect(0, 0, C, C); PAINT[k](g); o.drawImage(c, (i % 3) * C, Math.floor(i / 3) * C); });
  return { url: out.toDataURL('image/webp', 0.84), kinds };
};
