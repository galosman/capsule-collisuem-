// How the Quota Black Market looks (v2.77), after Justin's five pictures: rusted riveted iron, wet gratings, warm lanterns,
// red and blue watch faces, steam, and the slums with their chimneys far below in the fog.
//  - marketLooks(kit): the walkable place (explore.js LOOKS entry, same merged-geometry kit as campaignLooks.js).
//  - marketObstacle / marketSurroundings / MARKET_LOOK / marketTile: the same place as a battlefield (storyArenas.js uses them).
import * as THREE_ from '../vendor/three.module.min.js';

const C = {
  rust: [0x6b4a38, 0x5e4234, 0x74503c, 0x553c32], iron: 0x2e2a2a, steel: 0x4a4442, plate: [0x5c5048, 0x544a44, 0x645649, 0x4e4540], grate: 0x2c2826, bar: 0x6a5a4e,
  plank: [0x7a5a3c, 0x6e5034, 0x866444], wood: 0x4a3222, brass: 0xb8863e, warm: 0xffc070, red: 0xff4a55, blue: 0x5fe6f0, cloth: [0x8a7a5c, 0x7a4a3a, 0x9a8a68],
  coat: [0x7a6048, 0x5c6654, 0x8a6a4c, 0x566072, 0x80524a, 0x5a5660], skin: [0xd9ab86, 0xc08a64, 0xe2bc98], brick: [0x9a6656, 0x86605a, 0xa8705a], slate: [0x5a6678, 0x66728a, 0x505a6a]
};

// A riveted lift cage hanging on its chains. (cx, cz) = centre, 1.8 wide. Also stands in Ashford's street.
export function liftCage({ put, BOX, CYL }, S, G, cx, cz, lamp, lamps, y0 = 0, s = 1.8) {
  const h = s / 2, top = 2.3;
  put(S, BOX, cx, y0 + 0.08, cz, s, 0.16, s, C.rust[1]); put(S, BOX, cx, y0 + top, cz, s + 0.06, 0.14, s + 0.06, C.rust[0]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) put(S, BOX, cx + a * h, y0 + top / 2, cz + b * h, 0.13, top, 0.13, C.rust[2]);
  for (let i = 1; i < 6; i++) { const o = -h + (i / 6) * s; for (const a of [-1, 1]) { put(S, BOX, cx + o, y0 + top / 2, cz + a * h, 0.035, top, 0.035, C.iron); put(S, BOX, cx + a * h, y0 + top / 2, cz + o, 0.035, top, 0.035, C.iron); } }
  for (const a of [-1, 1]) { put(S, BOX, cx, y0 + 1.1, cz + a * h, s, 0.06, 0.06, C.rust[2]); put(S, BOX, cx + a * h, y0 + 1.1, cz, 0.06, 0.06, s, C.rust[2]); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) put(S, BOX, cx + a * h / 2, y0 + top + 0.45, cz + b * h / 2, 0.04, 1.55, 0.04, C.iron, 0, b * -0.75, null, a * 0.6);
  put(S, CYL, cx, y0 + top + 1.0, cz, 0.2, 0.34, 0.2, C.steel, 0, Math.PI / 2); put(S, BOX, cx, y0 + top + 4, cz, 0.06, 6, 0.06, C.iron);
  put(G, BOX, cx + h, y0 + top + 0.16, cz + h, 0.16, 0.18, 0.16, lamp); lamps.push({ x: cx + h, y: y0 + top + 0.16, z: cz + h, color: lamp, s: 1 });
}

const texCache = new Map();
function canvasTex(id, w, h, draw) {
  if (!texCache.has(id)) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE_.CanvasTexture(c); t.colorSpace = THREE_.SRGBColorSpace; t.anisotropy = 4; t.userData.shared = true; texCache.set(id, t); }
  return texCache.get(id);
}
// The chalkboard over the bar.
const ratesTexture = () => canvasTex('rates', 512, 256, (g, w, h) => {
  g.fillStyle = '#5a4028'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c211f'; g.fillRect(14, 14, w - 28, h - 28);
  g.fillStyle = '#ece6d6'; g.textAlign = 'center'; g.font = '800 33px Georgia,serif'; g.fillText('QUOTA TRANSFERS', w / 2, 56); g.font = '700 22px Georgia,serif'; g.fillText('DAILY RATES', w / 2, 84);
  g.fillRect(60, 96, w - 120, 2); g.font = '600 25px Georgia,serif';
  [['1 HOUR', '4 ◆'], ['1 DAY', '90 ◆'], ['1 WEEK', '550 ◆'], ['SPLIT BOND', 'ASK']].forEach(([a, b], i) => { g.textAlign = 'left'; g.fillText(a, 74, 132 + i * 32); g.textAlign = 'right'; g.fillText(b, w - 74, 132 + i * 32); });
});
const plateTexture = (id, text, bg = '#3a2820', ink = '#f0c878') => canvasTex(id, 512, 112, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(9, 9, w - 18, h - 18);
  let px = 54; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ink; do { g.font = '800 ' + px + 'px Georgia,serif'; px -= 2; } while (g.measureText(text).width > w - 60); g.fillText(text, w / 2, h / 2 + 3);
});

// The Quota Exchange board (from Justin's episode video): price lines that crawl, redrawn about twice a second.
let exT = null, exAt = -1;
function exchangeTexture() { if (!exT) { exT = canvasTex('exchange', 512, 224, () => {}); tickExchange(0); } return exT; }
function tickExchange(t) {
  const n = Math.floor(t * 2); if (!exT || n === exAt) return; exAt = n;
  const g = exT.image.getContext('2d'), w = 512, h = 224;
  g.fillStyle = '#07131a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(95,230,240,.16)'; g.lineWidth = 1; g.beginPath(); for (let x = 32; x < w; x += 32) { g.moveTo(x, 50); g.lineTo(x, h); } for (let y = 66; y < h; y += 32) { g.moveTo(0, y); g.lineTo(w, y); } g.stroke();
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '800 31px system-ui,sans-serif'; g.fillStyle = '#d8fbff'; g.fillText('QUOTA EXCHANGE', 20, 29);
  const up = Math.sin(n * 0.13) > 0; g.textAlign = 'right'; g.fillStyle = up ? '#5fe6f0' : '#ff4a55'; g.fillText((up ? '\u25b2 ' : '\u25bc ') + (88 + Math.round(9 * Math.sin(n * 0.13))) + ' \u25c6', w - 20, 29);
  for (const [c, a, y0, k] of [['#5fe6f0', 26, 112, 0.31], ['#ff4a55', 34, 154, 0.23]]) { g.strokeStyle = c; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= 32; i++) { const u = i + n, y = y0 + Math.sin(u * k) * a + Math.sin(u * 1.7 + a) * 9 + Math.sin(u * 0.9) * 7; i ? g.lineTo(i * 16, y) : g.moveTo(0, y); } g.stroke(); }
  g.strokeStyle = '#2a201a'; g.lineWidth = 10; g.strokeRect(0, 0, w, h); exT.needsUpdate = true;
}

/* ------------------------------ the walkable market ------------------------------ */
export function marketLooks({ THREE, Merge, put, BOX, CYL, CONE, ROCK, QUAD, PRISM, hash, finishCity, cellAt, softTexture }) {
  function buildMarket(zone, grid, open = new Set()) {
    const S = new Merge(), G = new Merge(), R = new Merge(), group = new THREE.Group(), lamps = [], pools = [], W = zone.w, H = zone.h;
    const X = (x) => x - W / 2, Z = (z) => z - H / 2, at = (x, z) => (x < 0 || z < 0 || x >= W || z >= H ? '~' : cellAt(grid, x, z));
    const kit = { put, BOX, CYL }, air = (x, z) => at(x, z) === '~';
    const lantern = (x, y, z, s = 1, color = C.warm) => { put(G, BOX, x, y, z, 0.17 * s, 0.24 * s, 0.17 * s, color); put(S, CONE, x, y + 0.2 * s, z, 0.16 * s, 0.15 * s, 0.16 * s, C.iron); put(S, BOX, x, y - 0.14 * s, z, 0.2 * s, 0.04, 0.2 * s, C.iron); lamps.push({ x, y, z, color: 0xffac50, s }); };
    // A buyer or a guard: coat, hat, and often a watch in the raised hand.
    const folk = (x, y, z, k, face = 0, watch = null) => {
      const coat = C.coat[Math.floor(hash(k, 1) * 6)], fx = Math.sin(face), fz = Math.cos(face), hat = hash(k, 3);
      put(S, BOX, x, y + 0.2, z, 0.26, 0.4, 0.16, 0x1e1c20, face); put(S, CYL, x, y + 0.66, z, 0.21, 0.62, 0.17, coat, face);
      put(S, BOX, x, y + 0.42, z, 0.4, 0.24, 0.3, coat, face); put(S, ROCK, x, y + 1.1, z, 0.15, 0.17, 0.15, C.skin[Math.floor(hash(k, 2) * 3)]);
      if (hat > 0.8) { put(S, CYL, x, y + 1.19, z, 0.2, 0.03, 0.2, 0x181618); put(S, CYL, x, y + 1.34, z, 0.115, 0.28, 0.115, 0x1c1a1c); }
      else if (hat > 0.4) { put(S, CYL, x, y + 1.19, z, 0.2, 0.03, 0.2, coat); put(S, CYL, x, y + 1.25, z, 0.12, 0.12, 0.12, coat); }
      else put(S, ROCK, x - fx * 0.07, y + 1.15, z - fz * 0.07, 0.17, 0.18, 0.17, coat);
      if (watch) { put(S, BOX, x + fx * 0.17 + fz * 0.17, y + 1.0, z + fz * 0.17 - fx * 0.17, 0.08, 0.46, 0.08, coat, face, 0.5); const wx = x + fx * 0.28 + fz * 0.17, wz = z + fz * 0.28 - fx * 0.17; put(G, BOX, wx, y + 1.24, wz, 0.1, 0.12, 0.1, watch); lamps.push({ x: wx, y: y + 1.24, z: wz, color: watch, s: 0.5 }); }
    };
    const glow = (k) => (hash(k, 9) > 0.45 ? C.red : C.blue);

    // Decks: plates, gratings (dark holes with bars), planks. Rails and girders wherever a deck ends in the air.
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5);
      if (c === '~') continue;
      if (c === '#') continue;
      const boards = c === 'H' || c === 'S' || ((c === 'k' || c === 'j' || c === 'e' || c === 'M' || 'npLbxcKU'.includes(c)) && ((x >= 21 && z <= 7) || (x >= 26 && z >= 19) || (x >= 18 && x <= 22 && z >= 11 && z <= 15)));
      const grate = c === '=' || (!boards && x >= 14 && x <= 26 && z >= 8 && z <= 18);
      if (boards) { put(S, BOX, px, -0.16, pz, 1, 0.26, 1, C.wood); for (let i = 0; i < 3; i++) put(S, QUAD, px, 0.004, pz + (i - 1) * 0.333, 1, 1, 0.31, C.plank[Math.floor(hash(x >> 1, z * 3 + i) * 3)]); }
      else if (grate) { put(S, BOX, px, -0.12, pz, 1, 0.16, 1, C.grate); put(S, BOX, px, 0, pz - 0.47, 1, 0.05, 0.06, C.bar); put(S, BOX, px - 0.47, 0, pz, 0.06, 0.05, 1, C.bar); for (let i = 1; i < 4; i++) { put(S, BOX, px, -0.012, pz - 0.47 + i * 0.235, 1, 0.03, 0.035, C.bar); put(S, BOX, px - 0.47 + i * 0.235, -0.012, pz, 0.035, 0.03, 1, C.bar); } }
      else {
        put(S, BOX, px, -0.16, pz, 0.985, 0.32, 0.985, C.plate[Math.floor(h * 4)]);
        for (const [a, b] of [[-0.4, -0.4], [0.4, 0.4]]) put(S, BOX, px + a, 0.012, pz + b, 0.07, 0.03, 0.07, 0x8a7462);
        if (h > 0.88) put(S, QUAD, px, 0.006, pz, 0.7, 1, 0.42, 0x48484a, h * 6); else if (h < 0.16) put(S, BOX, px, 0.012, pz, 0.9, 0.03, 0.24, C.plank[x % 3], h * 9);
      }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!air(x + dx, z + dz)) continue;
        const ex = px + dx * 0.47, ez = pz + dz * 0.47, a = dz ? 1 : 0, b = dx ? 1 : 0, rail = C.rust[2];
        put(S, BOX, px + dx * 0.5, -0.3, pz + dz * 0.5, a || 0.1, 0.5, b || 0.1, C.rust[Math.floor(h * 4)]);                 // the edge girder
        put(S, BOX, ex, 0.78, ez, a || 0.07, 0.07, b || 0.07, rail); put(S, BOX, ex, 0.42, ez, a || 0.045, 0.045, b || 0.045, C.iron);
        for (const o of [-0.5, 0, 0.5]) put(S, BOX, ex + a * o, 0.4, ez + b * o, o ? 0.08 : 0.035, 0.8, o ? 0.08 : 0.035, o ? rail : C.iron);
        if ((x + z) % 3 === 0 && (dx > 0 || dz > 0)) { put(S, BOX, px - dx * 0.2, -1.15, pz + dz * -0.2, 0.13, 1.7, 0.13, C.rust[1], 0, dz * 0.7, null, dx * -0.7); }   // braces under the deck
      }
      if ((x * 5 + z * 3) % 11 === 0) put(S, BOX, px, -1.6, pz, 0.24, 3, 0.24, C.rust[3]);
    }

    // The iron wall on the north and west: arches, pipes, lit niches, and a gallery of onlookers on top of its front row.
    const wallH = 6.4, gal = 2.75;
    for (let i = 0; i < W; i++) {
      put(S, BOX, X(i + 0.5), wallH / 2 - 0.6, Z(0.5), 1, wallH + 1.2, 1, C.rust[(i >> 1) % 4]); if (i > 1) put(S, BOX, X(i + 0.5), gal / 2 - 0.6, Z(1.5), 1, gal + 1.2, 1, C.rust[((i + 3) >> 1) % 4]);
    }
    for (let i = 1; i < H; i++) { put(S, BOX, X(0.5), wallH / 2 - 0.6, Z(i + 0.5), 1, wallH + 1.2, 1, C.rust[(i >> 1) % 4]); if (i > 1) put(S, BOX, X(1.5), gal / 2 - 0.6, Z(i + 0.5), 1, gal + 1.2, 1, C.rust[((i + 1) >> 1) % 4]); }
    const n = Math.max(W, H);
    for (let i = 2; i < n; i++) for (const side of [0, 1]) {
      if (i >= (side ? H : W)) continue;
      const P = (u, v, y, su, sy, sv, col, m = S, geo = BOX) => (side ? put(m, geo, X(v), y, Z(i + 0.5 + u), sv, sy, su, col) : put(m, geo, X(i + 0.5 + u), y, Z(v), su, sy, sv, col));
      P(0, 2.0, gal - 0.02, 1, 0.16, 0.12, C.rust[2]); P(0, 1.95, gal + 0.7, 1, 0.06, 0.06, C.rust[2]); P(0, 1.95, gal + 0.36, 1, 0.04, 0.04, C.iron);
      P(-0.5, 1.95, gal + 0.35, 0.07, 0.7, 0.07, C.rust[2]);
      P(0, 1.06, 5.35, 1, 0.5, 0.24, C.rust[3]); P(0, 1.1, 4.6, 1, 0.2, 0.2, 0x7a5236, S); P(0, 1.02, 5.85, 1, 0.14, 0.4, C.steel);
      if (i % 4 === 0) { P(0, 1.12, 4.0, 0.42, 5, 0.3, C.rust[1]); for (let r = 0; r < 4; r++) P(0.14, 1.29, 3.2 + r * 0.6, 0.06, 0.06, 0.04, 0x9a806a); }
      if (i % 4 === 2) { P(0, 1.04, 3.9, 0.7, 1.0, 0.06, C.warm, G); P(0, 1.06, 3.9, 0.06, 1.05, 0.08, C.iron); P(0, 1.06, 3.9, 0.75, 0.06, 0.08, C.iron); }
      const r = hash(i, side, 4), front = side ? at(2, i) : at(i, 2);
      if (r > 0.3) { const f = side ? Math.PI / 2 : 0, u = (hash(i, side, 5) - 0.5) * 0.4; side ? folk(X(1.62), gal, Z(i + 0.5 + u), i * 3 + 100, f, r > 0.72 ? glow(i) : null) : folk(X(i + 0.5 + u), gal, Z(1.62), i * 3, f, r > 0.72 ? glow(i + 40) : null); }
      if ('.PH~'.includes(front) && i % 3 === 0) { P(0, 2.02, 1.35, 0.72, 1.5, 0.06, 0x1a1412); P(0, 2.05, 1.3, 0.5, 0.9, 0.04, r > 0.5 ? 0xd88a40 : 0x3a2a20, G); P(0, 2.06, 2.14, 0.84, 0.1, 0.1, C.rust[2]); }
      if (i % 5 === 1) { P(0.2, 2.1, 1.3, 0.14, 2.6, 0.14, 0x7a5236, S); P(0.2, 2.1, 2.1, 0.22, 0.14, 0.22, C.steel); }
    }
    // Posters by the dealers.
    for (const [x, k] of [[7.4, 1], [11.5, 2], [15.3, 3]]) for (let i = 0; i < 2; i++) put(S, BOX, X(x + i * 0.32), 1.35 + i * 0.16 - k * 0.04, Z(2) + 0.03, 0.26, 0.36, 0.02, 0xd8ccb0);

    // Stalls: an awning, a counter, and glass cases full of watches (red = overdue, blue = time left).
    const watches = (x0, z0, w, d, along) => { const m = Math.floor((along ? d : w) / 0.24); for (let i = 0; i < m; i++) for (const o of [-0.12, 0.12]) { const u = -((along ? d : w) / 2) + (i + 0.5) * 0.24, col = glow(i * 7 + x0 * 3 + z0 + o * 10); put(G, CYL, along ? x0 + o : x0 + u, 0.98, along ? z0 + u : z0 + o, 0.075, 0.05, 0.075, col); } };
    const stall = (x0, z0, w, d, k, along) => {   // cells x0..x0+w, z0..z0+d; front = south (or east when `along`)
      const cx = X(x0 + w / 2), cz = Z(z0 + d / 2);
      const fx = along ? X(x0 + w) - 0.3 : cx, fz = along ? cz : Z(z0 + d) - 0.3, cw = along ? 0.56 : w - 0.1, cd = along ? d - 0.1 : 0.56;
      put(S, BOX, fx, 0.42, fz, cw, 0.84, cd, 0x5a3e2a); put(S, BOX, fx, 0.87, fz, cw + 0.08, 0.07, cd + 0.08, C.wood); put(G, BOX, fx, 0.925, fz, cw - 0.08, 0.02, cd - 0.08, 0x2a2024);
      watches(fx, fz, cw, cd, along);
      const y = 2.0, tilt = 0.3;
      if (along) { for (let i = 0; i < d * 2; i++) put(S, BOX, X(x0 + w / 2) + 0.2, y, Z(z0 + 0.25 + i * 0.5), w + 0.7, 0.05, 0.5, C.cloth[(i % 2) * 2 ? k : 0], 0, 0, null, -tilt); }
      else for (let i = 0; i < w * 2; i++) put(S, BOX, X(x0 + 0.25 + i * 0.5), y, cz + 0.2, 0.5, 0.05, d + 0.7, i % 2 ? C.cloth[k] : C.cloth[0], 0, tilt);
      for (const o of [-1, 1]) put(S, BOX, along ? fx + 0.42 : fx + o * (w / 2 - 0.08), 0.9, along ? fz + o * (d / 2 - 0.08) : fz + 0.42, 0.07, 1.8, 0.07, C.wood);
      lantern(along ? fx + 0.1 : fx, 1.62, along ? fz : fz + 0.1, 0.9); pools.push({ x: along ? fx + 0.9 : fx, z: along ? fz : fz + 0.9, r: 2, color: 0xffa860 }); pools.push({ x: fx, z: fz, r: 1.0, color: 0xff5060 });
    };
    stall(4, 2, 3, 2, 1, false); stall(8, 2, 3, 1, 2, false); stall(12, 2, 3, 1, 1, false); stall(2, 9, 1, 3, 1, true); stall(2, 14, 1, 3, 2, true);
    for (const [x, k] of [[9.5, 60], [13.5, 61]]) folk(X(x), 0, Z(2.3), k, 0); for (const z of [10.5, 15.5]) folk(X(2.3), 0, Z(z), z * 9, Math.PI / 2);

    // Single-cell things.
    const face = (x, z) => Math.atan2(20.5 - x, 13.3 - z);
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z), h = hash(x, z), px = X(x + 0.5), pz = Z(z + 0.5);
      if (c === 'L') { put(S, CYL, px, 0.95, pz, 0.05, 1.9, 0.05, C.iron); put(S, CYL, px, 0.08, pz, 0.14, 0.16, 0.14, C.iron); put(S, BOX, px + 0.12, 1.98, pz, 0.36, 0.05, 0.05, C.iron); lantern(px + 0.24, 1.74, pz); pools.push({ x: px, z: pz, r: 1.9, color: 0xffa850 }); }
      else if (c === 'p') { const ring = x >= 14 && x <= 26 && z >= 8 && z <= 18; folk(px, 0, pz, x * 5 + z, ring ? face(x, z) : z < 5 ? Math.PI : h * 6, ring || h > 0.6 ? glow(x + z * 2) : null); if (ring) folk(px + 0.34, 0, pz + 0.26, x * 7 + z, face(x, z)); }
      else if (c === 'x') { const s = 0.66 + h * 0.16; put(S, BOX, px, s / 2, pz, s, s, s, C.plank[(x + z) % 3], h); put(S, BOX, px, s / 2, pz, s + 0.03, 0.07, s + 0.03, C.wood, h); if (h > 0.45) { put(S, BOX, px, s + 0.2, pz, 0.44, 0.4, 0.44, C.plank[(x + 1) % 3], h + 0.6); } }
      else if (c === 'b') { put(S, CYL, px, 0.38, pz, 0.3, 0.76, 0.3, 0x6a4a30); for (const y of [0.18, 0.58]) put(S, CYL, px, y, pz, 0.32, 0.05, 0.32, C.iron); }
      else if (c === 's') for (const [a, b, s] of [[-0.18, 0.1, 0.26], [0.2, -0.05, 0.3], [0, 0.24, 0.22]]) put(S, ROCK, px + a, s * 0.8, pz + b, s, s, s, 0x9a865e, a * 9);
      else if (c === 'K') { put(S, BOX, px, 0.9, pz, 0.62, 5.8, 0.62, C.rust[1]); put(S, BOX, px, 0.9, pz, 0.8, 5.7, 0.16, C.rust[2]); put(S, BOX, px, 0.12, pz, 0.92, 0.24, 0.92, C.steel); for (let y = 0.5; y < 3.6; y += 0.5) put(S, BOX, px + 0.26, y, pz + 0.1, 0.06, 0.06, 0.06, 0xa08a74); put(R, BOX, px, 5.4, pz, 0.62, 3.4, 0.62, C.rust[1]); }
      else if (c === 'U') {   // iron stairs up through the wall, toward Therma City
        for (let i = 0; i < 5; i++) put(S, BOX, px, 0.12 + i * 0.24, pz + 0.4 - i * 0.2, 0.86, 0.1, 0.24, C.rust[i % 4]);
        for (const sx of [-0.46, 0.46]) put(S, BOX, px + sx, 1.0, pz - 0.1, 0.07, 2.0, 0.07, C.rust[2]);
        const lit = open.has('therma') ? 0x7fd8ff : C.red; put(G, BOX, px, 2.1, pz - 0.44, 0.9, 1.5, 0.05, lit); lamps.push({ x: px, y: 2.1, z: pz - 0.2, color: lit });
      }
      else if (c === 'q') {   // the quota cart: a red screen, a blue screen, a tin roof
        put(S, BOX, px, 0.5, pz, 0.85, 0.56, 0.95, 0x7a2e2a); put(S, BOX, px, 0.8, pz, 0.95, 0.06, 1.05, C.wood); for (const o of [-1, 1]) put(S, CYL, px + 0.1, 0.24, pz + o * 0.5, 0.24, 0.07, 0.24, C.iron, 0, Math.PI / 2);
        put(G, BOX, px - 0.1, 1.04, pz - 0.22, 0.1, 0.38, 0.4, C.red); put(G, BOX, px + 0.12, 0.86, pz + 0.22, 0.42, 0.04, 0.4, C.blue); for (const a of [-1, 1]) for (const b of [-1, 1]) put(S, BOX, px + a * 0.4, 1.2, pz + b * 0.46, 0.05, 0.9, 0.05, C.iron); put(S, PRISM, px, 1.64, pz, 1.2, 0.26, 1.2, 0x6a3a34);
        lamps.push({ x: px, y: 1.05, z: pz, color: C.red, s: 1.2 }); pools.push({ x: px + 0.8, z: pz, r: 1.6, color: 0xff4a50 });
      } else if (c === 'j') {   // a table, mugs, papers, two stools
        put(S, CYL, px, 0.56, pz, 0.46, 0.07, 0.46, 0x7a5636); put(S, CYL, px, 0.28, pz, 0.07, 0.56, 0.07, C.wood); put(S, QUAD, px, 0.61, pz + 0.05, 0.4, 1, 0.3, 0xd8c8a0, h * 5); for (const o of [-0.26, 0.24]) put(G, CYL, px + o, 0.68, pz - 0.15, 0.06, 0.15, 0.06, 0xd89a40); folk(px - 0.42, -0.12, pz - 0.36, x * 3 + 7, 0.9); folk(px + 0.36, -0.12, pz - 0.42, x * 3 + 8, -0.7, glow(x));
      }
    }
    // Lift cages (one per 2x2), cables up to the city, more of them hanging out in the open air.
    liftCage(kit, S, G, X(4), Z(22), open.has('khemet') ? 0x3aff7a : C.red, lamps); liftCage(kit, S, G, X(11), Z(22), C.red, lamps); liftCage(kit, S, G, X(9.6), Z(14.2), C.warm, lamps, 1.6, 1.4); liftCage(kit, S, G, X(16.6), Z(24.6), C.warm, lamps, -1.4, 1.4); liftCage(kit, S, G, X(29.6), Z(8.4), C.warm, lamps, -0.6, 1.3);
    for (const [x, z] of [[14.6, 6.8], [22.6, 8.6], [12.6, 16.6], [27.7, 17.2]]) for (let i = 0; i < 22; i++) put(S, BOX, X(x), 1.2 + i * 0.26, Z(z), 0.05, 0.2, 0.12, C.iron, i % 2 ? 0 : Math.PI / 2);   // chains

    // The auction stage: planks on a braced octagon, four posts, a ring of lanterns, the quota engine and its hoses.
    const sx = X(20.5), sz = Z(13.5);
    for (const [x, z] of [[18.9, 11.9], [22.1, 11.9], [18.9, 15.1], [22.1, 15.1]]) { put(S, BOX, X(x), 1.45, Z(z), 0.14, 2.9, 0.14, C.plank[0]); lantern(X(x), 2.55, Z(z) + 0.2, 1.1); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r = 2.45; put(S, BOX, sx + Math.sin(a) * r, 2.98, sz + Math.cos(a) * r, 2.1, 0.2, 0.2, C.plank[i % 2], a); put(S, BOX, sx + Math.sin(a) * r, 3.12, sz + Math.cos(a) * r, 2.2, 0.08, 0.34, C.rust[2], a); put(S, BOX, sx + Math.sin(a) * 2.2, -1.5, sz + Math.cos(a) * 2.2, 0.16, 3, 0.16, C.rust[1]); }
    pools.push({ x: sx, z: sz, r: 3.6, color: 0xffb060 });
    { const x = X(21.5), z = Z(13);
      put(S, BOX, x, 0.42, z, 0.84, 0.84, 1.7, 0x6a4a30); put(S, CYL, x, 1.1, z - 0.1, 0.36, 1.2, 0.36, C.brass, 0, Math.PI / 2); put(S, CYL, x, 1.55, z + 0.3, 0.13, 0.7, 0.13, C.brass); put(S, CYL, x, 1.95, z + 0.3, 0.2, 0.1, 0.2, C.brass); put(S, CYL, x - 0.1, 1.6, z - 0.4, 0.1, 0.6, 0.1, 0x8a5a34);
      for (const [y, o] of [[0.5, -0.5], [0.5, 0.45], [1.1, -0.05]]) { put(S, CYL, x - 0.42, y, z + o, 0.24, 0.05, 0.24, C.brass, 0, 0, null, Math.PI / 2); put(G, CYL, x - 0.45, y, z + o, 0.18, 0.05, 0.18, C.red, 0, 0, null, Math.PI / 2); put(S, CYL, x + 0, y, z + 0.86, 0.02, 0.02, 0.02, C.brass); }
      put(S, CYL, x, 0.55, z + 0.86, 0.24, 0.05, 0.24, C.brass, 0, Math.PI / 2); put(G, CYL, x, 0.55, z + 0.89, 0.18, 0.05, 0.18, C.red, 0, Math.PI / 2);
      for (let i = 0; i < 9; i++) put(S, BOX, x + 0.5 + Math.sin(i * 0.8) * 0.12, 0.06 + Math.max(0, 0.5 - i * 0.2), z + 0.7 + i * 0.17, 0.09, 0.09, 0.22, 0x8a1e24, Math.cos(i * 0.8) * 0.5);
      lamps.push({ x: x - 0.3, y: 0.9, z: z + 0.7, color: C.red, s: 1.8 }); pools.push({ x: x - 0.4, z: z + 0.8, r: 1.8, color: 0xff3a44 }); }

    // The bar: shelves of bottled hours, the rates board, a canvas roof.
    { const z = Z(3.86); put(S, BOX, X(26), 0.5, z, 6, 1.0, 0.34, 0x5e402a); put(S, BOX, X(26), 1.03, z, 6.2, 0.08, 0.5, 0x7a5636); put(S, BOX, X(23.2), 0.5, Z(3.2), 0.34, 1, 1.4, 0x5e402a);
      for (let i = 0; i < 14; i++) for (const y of [1.0, 1.5]) { const v = hash(i, y * 9), x = X(23.2 + i * 0.42); if (i < 5 || i > 8) put(v > 0.55 ? G : S, CYL, x, y + 0.14, Z(2.16), 0.06, 0.24, 0.06, v > 0.78 ? C.red : v > 0.55 ? C.blue : [0x5a7a4a, 0x8a5a2a][i % 2]); }
      for (const y of [0.97, 1.47]) put(S, BOX, X(26), y, Z(2.16), 6, 0.05, 0.24, C.wood);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.45), new THREE.MeshBasicMaterial({ map: ratesTexture() })); b.position.set(X(26.2), 2.55, Z(2.2)); b.rotation.x = -0.12; group.add(b);
      for (const x of [22.4, 30.2]) { put(S, BOX, X(x), 1.3, Z(3.9), 0.16, 2.6, 0.16, C.plank[1]); lantern(X(x), 2.1, Z(4.15)); }
      for (const x of [24.4, 26.8, 28]) { put(S, CYL, X(x), 0.3, Z(4.55), 0.05, 0.6, 0.05, C.wood); put(S, CYL, X(x), 0.62, Z(4.55), 0.17, 0.06, 0.17, 0x7a5636); }
      folk(X(26.8), 0, Z(4.7), 311, Math.PI, C.blue); pools.push({ x: X(25), z: Z(5), r: 3, color: 0xffa850 }, { x: X(29), z: Z(5), r: 2.4, color: 0xffa850 });
      put(G, BOX, X(24.4), 1.16, z, 0.5, 0.18, 0.26, 0x4a2a2e); put(G, CYL, X(24.3), 1.2, z, 0.08, 0.2, 0.08, C.red); put(G, CYL, X(24.52), 1.2, z, 0.08, 0.2, 0.08, C.blue); lamps.push({ x: X(24.4), y: 1.2, z, color: C.red, s: 0.8 }); }

    // The Bond Table: two chairs, one ledger, two watches on one cord. Kept clear for the scene to come.
    { const x = X(30), z = Z(22);
      put(S, QUAD, x, 0.012, z, 3.6, 1, 3.2, 0x5a1e24); put(S, QUAD, x, 0.016, z, 3.2, 1, 2.8, 0x7a2a2e); put(S, CYL, x, 0.62, z, 0.9, 0.09, 0.9, 0x4a3020); put(S, CYL, x, 0.3, z, 0.16, 0.6, 0.16, C.wood);
      put(S, BOX, x, 0.7, z, 0.62, 0.05, 0.44, 0xe8dcc0); put(S, BOX, x, 0.73, z, 0.03, 0.04, 0.44, 0x5a3a28);
      for (const [o, col] of [[-0.55, C.red], [0.55, C.blue]]) { put(S, CYL, x + o, 0.7, z, 0.15, 0.06, 0.15, C.brass); put(G, CYL, x + o, 0.74, z, 0.11, 0.05, 0.11, col); lamps.push({ x: x + o, y: 0.78, z, color: col, s: 1 }); put(S, BOX, x + o * 2.2, 0.32, z, 0.42, 0.64, 0.46, 0x3a2620); put(S, BOX, x + o * 2.55, 0.85, z, 0.08, 1.0, 0.46, 0x3a2620); for (let i = 0; i < 4; i++) put(G, BOX, x + o * (0.2 + i * 0.2), 0.69, z + 0.3 + Math.sin(i) * 0.03, 0.12, 0.02, 0.03, col); }
      for (const [a, b] of [[28.1, 20.1], [31.9, 20.1], [31.9, 23.7]]) { put(S, BOX, X(a), 1.2, Z(b), 0.12, 2.4, 0.12, C.wood); }
      for (let i = 0; i < 10; i++) { put(S, BOX, X(28.2 + i * 0.4), 1.35, Z(20.1) + (i % 2) * 0.07, 0.4, 2.0, 0.07, i % 2 ? 0x5a1a20 : 0x6e2228); if (i < 9) put(S, BOX, X(31.9) + (i % 2) * 0.07, 1.35, Z(20.3 + i * 0.4), 0.07, 2.0, 0.4, i % 2 ? 0x5a1a20 : 0x6e2228); }
      lantern(x, 2.2, z, 1.1); put(S, BOX, x, 5, z, 0.03, 5.2, 0.03, C.iron); pools.push({ x, z, r: 2.4, color: 0xffa050 }); }

    // Signs.
    const sign = (id, text, x, y, z, w, ry = 0, bg, ink) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.22), new THREE.MeshBasicMaterial({ map: plateTexture(id, text, bg, ink), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); };
    sign('s1', 'HOURS BOUGHT & SOLD', X(11), 2.5, Z(3.35), 2.4); sign('s2', 'NO REFUNDS', X(3.5), 2.45, Z(12.5), 1.6, Math.PI / 2, '#5a1e20', '#f0d8b0'); sign('s3', 'BONDS & CONTRACTS', X(28.2), 1.5, Z(19.1), 2, 0, '#2a2024', '#d8b45a');

    // Two exchange boards: one hung behind the auction, one by the lifts.
    const board = (x, y, z, w, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.4375), new THREE.MeshBasicMaterial({ map: exchangeTexture(), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); };
    board(X(17.6), 1.75, Z(7.5), 4.4, 0); for (const o of [-2.25, 2.25]) { put(S, BOX, X(17.6) + o, 1.4, Z(7.45), 0.14, 3.4, 0.14, C.rust[2]); put(S, BOX, X(17.6) + o, 5, Z(7.45), 0.05, 4, 0.05, C.iron); } for (const y of [0.74, 2.78]) put(S, BOX, X(17.6), y, Z(7.45), 4.6, 0.12, 0.12, C.rust[2]);
    board(X(2.12), 1.6, Z(20.2), 2.6, Math.PI / 2); lamps.push({ x: X(17.6), y: 1.8, z: Z(7.7), color: C.blue, s: 1.6 }); pools.push({ x: X(18), z: Z(8.7), r: 2, color: 0x4fc8d8 });

    // Below: the slums. Rows of roofs, lit windows, chimneys, a black canal; fog and smoke drift between.
    const SY = -9.5;
    put(S, BOX, 0, SY - 0.3, 0, 90, 0.4, 90, 0x20262c); put(S, BOX, 4, SY - 0.05, 0, 3, 0.1, 90, 0x3a4c58, 0.5);
    for (let i = -6; i <= 8; i++) for (let j = -6; j <= 8; j++) {
      const h = hash(i + 20, j + 20), bx = i * 4.4 + h * 1.0, bz = j * 4.6 + hash(i, j, 3), hh = 2.6 + hash(i, j, 5) * 3, w = 3.0 + h * 0.7; if (Math.abs((bx - 4) * Math.cos(0.5) - bz * Math.sin(0.5)) < 2.6 || bx + bz < -26) continue;
      const turn = h > 0.5; put(S, BOX, bx, SY + hh / 2, bz, turn ? w : 2.6, hh, turn ? 2.6 : w, C.brick[Math.floor(h * 3)]); put(S, PRISM, bx, SY + hh, bz, w + 0.2, 1.3, 2.9, C.slate[Math.floor(h * 9) % 3], turn ? 0 : Math.PI / 2);
      put(S, BOX, bx + 0.6, SY + hh + 1.2, bz + 0.3, 0.4, 1.4, 0.4, 0x4a302a);
      for (let k = 0; k < 4; k++) if (hash(i, j, 10 + k) > 0.45) { const y = SY + 0.9 + (k >> 1) * 1.2, o = (k % 2 - 0.5) * 1.3; put(G, BOX, turn ? bx + o : bx + 1.32, y, turn ? bz + 1.32 : bz + o, turn ? 0.4 : 0.04, 0.55, turn ? 0.04 : 0.4, 0xffc060); }
    }
    for (const [x, z] of [[17, 4], [9, 17], [21, 12], [2, 22]]) { put(S, CYL, x, SY + 4.5, z, 0.55, 9, 0.55, 0x4a3430); put(S, CYL, x, SY + 9, z, 0.66, 0.3, 0.66, 0x2a2020); }
    const drift = [], puff = (x, y, z, w, h, color, o) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color, transparent: true, opacity: o, depthWrite: false })); s.position.set(x, y, z); s.scale.set(w, h, 1); s.userData.inked = true; group.add(s); return s; };
    for (let i = 0; i < 9; i++) { const s = puff(-14 + (i % 3) * 15, -4.5, -10 + Math.floor(i / 3) * 12, 20, 9, 0x8a98a4, 0.22); drift.push([s, s.position.x, i, 'fog']); }
    for (const [i, [x, y, z]] of [[17, SY + 10, 4], [9, SY + 10, 17], [21, SY + 10, 12]].entries()) { const s = puff(x, y, z, 5, 5, 0x3a3a3e, 0.5); drift.push([s, x, i, 'smoke', y]); }
    for (const [i, [x, y, z]] of [[X(21.5), 1.8, Z(13.4)], [X(12), 0.4, Z(7.4)], [X(2.6), 2.4, Z(13)]].entries()) { const s = puff(x, y, z, 1.4, 1.4, i ? 0xb8b8b8 : 0xffa890, 0.4); drift.push([s, x, i, 'steam', y]); }

    // Seen only from below (the BEHIND camera): the Middle City's rusted belly. Girders, cross beams, pipes.
    const top = 7.2; put(R, BOX, 0, top + 0.5, 0, W + 30, 0.3, H + 30, 0x5a4a42);
    for (let i = -2; i < 12; i++) { put(R, BOX, X(i * 4), top, 0, 0.5, 1.0, H + 24, C.rust[(i + 4) % 4]); put(R, BOX, X(i * 4), top - 0.5, 0, 0.9, 0.12, H + 24, C.rust[2]); }
    for (let i = -1; i < 9; i++) put(R, BOX, 0, top + 0.1, Z(i * 4), W + 24, 0.6, 0.36, C.rust[(i + 5) % 4]);
    for (const [z, r] of [[4.8, 0.24], [5.5, 0.16], [12, 0.3], [19.5, 0.2]]) put(R, CYL, 0, top - 0.8, Z(z), r, W + 20, r, 0x7a5236, 0, 0, null, Math.PI / 2);
    const lit = () => new THREE.MeshLambertMaterial({ vertexColors: true }), roof = R.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })); roof.visible = false; roof.userData.inked = true;
    group.add(S.mesh(lit()), G.mesh(new THREE.MeshBasicMaterial({ vertexColors: true })), roof);
    const city = finishCity(group, lamps, pools); city.roof = roof;
    city.anim = (t) => { tickExchange(t); for (const [s, x, i, kind, y] of drift) {
      if (kind === 'fog') { s.position.x = x + Math.sin(t * 0.06 + i * 1.7) * 5; s.material.opacity = 0.15 + 0.06 * Math.sin(t * 0.2 + i); }
      else { const k = (t * (kind === 'smoke' ? 0.12 : 0.35) + i * 0.37) % 1; s.position.y = y + k * (kind === 'smoke' ? 4 : 1.6); s.position.x = x + k * 0.8; const w = (kind === 'smoke' ? 3 : 0.7) * (1 + k * 1.4); s.scale.set(w, w, 1); s.material.opacity = (1 - k) * 0.5; }
    } };
    return city;
  }
  return {
    market: { build: buildMarket, clear: 0x2b343d, fog: 0x2f3942, hemi: [0xb8c4d0, 0x4a3a30, 1.5], amb: [0x5a5450, 0.7], sun: [0xffe0bc, 1.35], sunPos: [-5, 14, 9],
      particles: { color: 0xa8bccc, fall: 6, opacity: 0.35, size: 0.035 },
      radar: { '#': '#3a2820', K: '#3a2820', '~': '#141c22', '.': '#6a584a', P: '#7a6450', '=': '#5a4e44', H: '#7a5634', S: '#b8863e', T: '#e0a040', w: '#a83a40', C: '#8a5a40', k: '#8a5a34', e: '#c83040', M: '#ff4a55', q: '#a83a40', L: '#ffb060' } }
  };
}

/* ------------------------------ the market as a battlefield ------------------------------ */
export const MARKET_LOOK = {
  bg: 'radial-gradient(110% 70% at 50% 0%,#1c1512 0%,#3a3330 26%,#5a6670 58%,#39434c 100%)', keepBg: true,
  hemi: [0xb4c2d0, 0x3a2a20, 1.5], key: [0xffdcb0, 2.4], fill: [0xff9a48, 34], fillY: 2.4, rim: [0x9fc4dc, 0.8], fog: [0x4a555e, 20, 58], fogExp: [0x4a555e, 0.0062],
  tiles: { Plains: 0x6e5c4e, Water: 0x2a3a44, Forest: 0x6a5236, Lava: 0x7a3a2a, Ice: 0x9cc8e6 }, frame: false, tileDepth: 0.55, edge: 0x140e0a, stone: 0x6a5648, floor: 0x232a30
};
// Rusted plate with rivets; some tiles are gratings or patched with planks. T = arenaTex helpers.
export const marketTile = (T) => (g, rnd, base) => {
  const { S, shade, blotches, grain } = T, kind = rnd();
  g.fillStyle = shade(base, -0.1); g.fillRect(0, 0, S, S);
  if (kind < 0.5) {
    g.fillStyle = shade(base, -0.72); g.fillRect(26, 26, S - 52, S - 52);
    g.fillStyle = shade(base, 0.02); for (let i = 0; i < 9; i++) { g.fillRect(26, 26 + i * 25, S - 52, 7); g.fillRect(26 + i * 25, 26, 7, S - 52); }
  } else { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(S / 2 - 2, 0, 4, S); g.fillStyle = 'rgba(255,225,190,.14)'; g.fillRect(S / 2 + 2, 0, 2, S); }
  blotches(g, rnd, 8, 'rgba(130,66,30,A)', 0.28); blotches(g, rnd, 5, 'rgba(20,16,14,A)', 0.3); grain(g, rnd, 1200, 0.1, 2);
  for (const x of [14, S - 14]) for (let y = 14; y < S; y += 57) { g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(x + 1.5, y + 1.5, 6, 0, 7); g.fill(); g.fillStyle = shade(base, 0.35); g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); }
};
export function marketObstacle(kit, kind, x, z) {
  const THREE = THREE_, { M, MT, shared, glowSprite } = kit, g = new THREE.Group(), alt = (x * 7 + z * 3) % 2 === 0;
  const mesh = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); g.add(m); return m; }, box = (id, w, h, d) => shared('g.bm.' + id, () => new THREE.BoxGeometry(w, h, d));
  const rust = shared('bm.rust', () => MT('metal', 0x86583e, 0.8, 0.25)), iron = shared('bm.iron', () => MT('iron', 0x2c2a2c, 0.5, 0.6)), wood = shared('bm.wood', () => MT('wood', 0x7e5a3a, 0.85));
  let anim = null;
  if (kind === 'Pillar' && alt) {   // a riveted column with a lantern
    mesh(box('col', 0.5, 2.7, 0.5), rust, 0, 1.35, 0); mesh(box('fl', 0.82, 2.7, 0.14), rust, 0, 1.35, 0); mesh(box('foot', 0.96, 0.24, 0.96), iron, 0, 0.12, 0); mesh(box('cap', 0.96, 0.2, 0.96), iron, 0, 2.7, 0);
    mesh(box('lan', 0.2, 0.3, 0.2), shared('bm.lan', () => M(0xffd08a, 0.3, 0.1, 0xffa040, 1.6)), 0, 1.75, 0.46); mesh(box('arm', 0.05, 0.05, 0.5), iron, 0, 1.95, 0.28);
    const h = glowSprite(0xffa848, 1.4, 1.4, 0.7); h.position.set(0, 1.75, 0.5); g.add(h); const ph = x + z * 2; anim = (t) => { h.material.opacity = 0.6 + 0.12 * Math.sin(t * 8 + ph) * Math.sin(t * 3 + ph); };
  } else if (kind === 'Pillar') {   // a lift cage on its chain
    mesh(box('cf', 0.94, 0.12, 0.94), rust, 0, 0.1, 0); mesh(box('cf', 0.94, 0.12, 0.94), rust, 0, 1.95, 0); mesh(box('ch', 0.06, 1.5, 0.06), iron, 0, 2.75, 0);
    const bars = shared('g.bm.bars', () => new THREE.BoxGeometry(0.045, 1.8, 0.045)), pts = []; for (let i = 0; i < 5; i++) for (const s of [-0.43, 0.43]) { pts.push([-0.43 + i * 0.215, s]); if (i % 4) pts.push([s, -0.43 + i * 0.215]); }
    const im = new THREE.InstancedMesh(bars, iron, pts.length), o = new THREE.Object3D(); pts.forEach(([a, b], i) => { o.position.set(a, 1.02, b); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); g.add(im);
    const h = glowSprite(0xff4a55, 0.9, 0.9, 0.8); h.position.set(0, 0.5, 0); g.add(h); const ph = x * 2 + z; anim = (t) => { h.material.opacity = 0.45 + 0.35 * Math.sin(t * 2.4 + ph); };
  } else if (alt) {   // a dealer's case of watches
    mesh(box('case', 0.86, 0.5, 0.6), wood, 0, 0.25, 0); mesh(box('top', 0.92, 0.06, 0.66), iron, 0, 0.53, 0);
    const face = shared('g.bm.face', () => new THREE.CylinderGeometry(0.09, 0.09, 0.05, 10));
    for (let i = 0; i < 6; i++) mesh(face, i % 3 === 1 ? shared('bm.wb', () => M(0x5fe6f0, 0.3, 0.1, 0x3fd0e0, 1.2)) : shared('bm.wr', () => M(0xff5a60, 0.3, 0.1, 0xff2a38, 1.2)), -0.28 + (i % 3) * 0.28, 0.58, i < 3 ? -0.13 : 0.13);
    const h = glowSprite(0xff5a60, 1, 0.7, 0.5); h.position.y = 0.7; g.add(h);
  } else {
    const b = mesh(box('crate', 0.78, 0.6, 0.78), wood, 0, 0.3, 0); b.rotation.y = 0.2; for (const y of [0.1, 0.5]) mesh(box('strap', 0.82, 0.07, 0.82), iron, 0, y, 0).rotation.y = 0.2;
  }
  return { obj: g, anim };
}
export function marketSurroundings(kit, size, ts, look, rnd) {
  const THREE = THREE_, { M, MT, glowSprite, boxes, windows, particles, occInst } = kit, group = new THREE.Group(), anim = [], half = size * ts / 2, SY = -11;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(70, 32), M(look.floor, 0.95)); floor.rotation.x = -Math.PI / 2; floor.position.y = SY; group.add(floor);
  // the slums far below
  const blds = [], roofs = [], wins = [], stacks = [];
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    const x = i * 5 + rnd() * 1.6, z = j * 5 + rnd() * 1.6, h = 2.4 + rnd() * 3, r = rnd() < 0.5 ? 0 : Math.PI / 2; blds.push({ x, y: SY + h / 2, z, w: 3.6, h, d: 2.8, r }); roofs.push({ x, y: SY + h + 0.2, z, w: 3.8, h: 0.5, d: 2.2, r }); stacks.push({ x: x + 0.8, y: SY + h + 0.8, z, w: 0.4, h: 1.3, d: 0.4, r });
    for (let k = 0; k < 3; k++) if (rnd() < 0.6) { const o = (k - 1) * 0.9; wins.push({ x: r ? x + 1.43 : x + o, y: SY + 0.8 + rnd() * (h - 1.4), z: r ? z + o : z + 1.43, s: 0.4 }); }
  }
  group.add(boxes(blds, MT('brick', 0x6a4a42, 0.95)), boxes(roofs, M(0x2e3540, 0.9)), boxes(stacks, M(0x4a322c, 0.9)), windows(wins, 0xffb050));
  // iron legs of the city all round, a gallery full of bidders between them, girders overhead
  const legs = [], beams = [], deck = [], rails = [], coats = [[], [], []], heads = [], glows = [], R = half + 4.6;
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + 0.26, x = Math.cos(a) * (R + 2), z = Math.sin(a) * (R + 2), r = -a + Math.PI / 2; legs.push({ x, y: 0, z, w: 1.1, h: 22, d: 1.1, r }); beams.push({ x: Math.cos(a) * (R + 1.2), y: 6.6, z: Math.sin(a) * (R + 1.2), w: 0.7, h: 0.8, d: 3.4, r }); }
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * 6.283, r = -a + Math.PI / 2, w = 6.283 * R / 24 + 0.3; deck.push({ x: Math.cos(a) * R, y: 0.7, z: Math.sin(a) * R, w, h: 0.28, d: 1.9, r }); beams.push({ x: Math.cos(a) * (R + 2), y: 7.4, z: Math.sin(a) * (R + 2), w: w * 1.3, h: 0.9, d: 0.7, r });
    for (const y of [1.2, 1.6]) rails.push({ x: Math.cos(a) * (R - 0.85), y, z: Math.sin(a) * (R - 0.85), w: w * 0.97, h: 0.07, d: 0.07, r });
    for (let k = 0; k < 3; k++) if (rnd() < 0.72) { const b = a + (k - 1) * 0.08, d = R - 0.3 + rnd() * 0.6, x = Math.cos(b) * d, z = Math.sin(b) * d; coats[Math.floor(rnd() * 3)].push({ x, y: 1.4, z, w: 0.42, h: 1.1, d: 0.32, r }); heads.push({ x, y: 2.1, z, w: 0.25, h: 0.3, d: 0.25, r }); if (rnd() < 0.3) glows.push([x * 0.985, 2.15, z * 0.985]); }
  }
  const rust = MT('metal', 0x7a5038, 0.85, 0.2); group.add(occInst(boxes(legs, rust)), occInst(boxes(beams, rust)), occInst(boxes(deck, rust)), boxes(rails, M(0x8a5a40, 0.7, 0.3)));
  coats.forEach((l, i) => { if (l.length) group.add(occInst(boxes(l, M([0x4a3a2c, 0x33363e, 0x5a4030][i], 0.9)))); }); group.add(occInst(boxes(heads, M(0x3a2e28, 0.9))));
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(glows.flat(), 3)); group.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: glowSprite(0xffffff, 1).material.map, color: 0xff5a60, size: 1.0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.26, f = glowSprite(0xffa848, 2.4, 2.4, 0.75); f.position.set(Math.cos(a) * (R + 1.2), 3.4, Math.sin(a) * (R + 1.2)); group.add(f); anim.push((t) => { f.material.opacity = 0.62 + 0.14 * Math.sin(t * 7 + i * 2) * Math.sin(t * 3 + i); }); }
  const mist = particles(44, 0xa8b6c2, 5, half + 9, 3, (a, i, t, s) => { a[i * 3] += 0.008; if (a[i * 3] > half + 9) a[i * 3] = -(half + 9); a[i * 3 + 1] = -5 + Math.sin(t * 0.2 + s) * 1.2; }, 0.16, false); group.add(mist.pts); anim.push(mist.anim);
  return { group, anim };
}
