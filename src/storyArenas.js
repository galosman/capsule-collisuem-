// Looks for the story-only battle maps (v2.65): Aethel Harbor (day), Aethel after the penalty lands (aethelRed), the Cellar.
// arenaLook.js merges STORY_LOOKS into LOOKS and hands its helpers over as `kit` (material / geometry cache, instancing,
// particles), so everything here shares the same caches and disposal rules. arenaTex.js merges STORY_PAINT.
import * as THREE from '../vendor/three.module.min.js';

import { MARKET_LOOK, marketTile, marketObstacle, marketSurroundings } from './blackMarketLook.js';
import { SQUARE_LOOK, squareTile, squareObstacle, squareSurroundings } from './squareLook.js';
import { BATH_LOOK, bathTile, bathObstacle, bathSurroundings } from './homeLook.js';
import { ROOM_LOOKS, isRoom, roomTiles, roomObstacle, roomSurroundings } from './storyRoomsLook.js';
import { BRIDGE_LOOK, bridgeTile, bridgeObstacle, bridgeSurroundings, PINE_LOOK, pineTile, pineObstacle, pineSurroundings } from './seraRoadLook.js';
import { OUTSKIRTS_LOOK, outskirtsTile, outskirtsObstacle, outskirtsSurroundings } from './outskirtsLook.js';
import { WAR_LOOK, warTile, warObstacle, warSurroundings } from './warLook.js';
import { BLAST_LOOK, blastTile, blastObstacle, blastSurroundings } from './blastLook.js';
import { TRAMYARD_LOOK, tramTile, tramObstacle, tramSurroundings } from './levelFiveLook.js';
import { FACTORY_LOOKS, isFactory, factoryTiles, factoryObstacle, factorySurroundings } from './factoryLook.js';

const AETHEL_TILES = { Plains: 0x9c9080, Water: 0x4d7078, Forest: 0x6f7a58, Lava: 0x5c0f1e, Ice: 0x9cc8e6 };
export const STORY_LOOKS = {
  ...FACTORY_LOOKS,   // v2.238 the old ironworks in the South (factoryLook.js)
  ...ROOM_LOOKS,   // v2.163 tech room, hideout, palace, war room (storyRoomsLook.js)
  aethel: {   // overcast noon, wet stone, warm lamps (Justin's harbor pictures)
    bg: 'linear-gradient(180deg,#8fa0a8 0%,#c9cfc9 45%,#a9aca4 100%)',
    hemi: [0xdfe8ee, 0x5a5348, 1.75], key: [0xfff0d8, 2.7], fill: [0xffc078, 20], fillY: 2.6, rim: [0xcfe0ea, 0.6], fog: [0xc4cac6, 22, 60], fogExp: [0xc4cac6, 0.009],
    tiles: AETHEL_TILES, frame: true, frameColor: 0x5a5044, baseColor: 0x3f3a34, edge: 0x2a241c, stone: 0x8a7f70, floor: 0x476670
  },
  aethelRed: {   // forty days gone: the same quay under a crimson sky
    bg: 'linear-gradient(180deg,#2a0a10 0%,#7a1a20 45%,#3a0c12 100%)', keepBg: true,
    hemi: [0xd8b0ac, 0x2a1416, 1.4], key: [0xffd8c8, 2.3], fill: [0xff2a3a, 16], fillY: 0.9, rim: [0xff4a4a, 1.1], fog: [0x5a141a, 20, 56], fogExp: [0x5a141a, 0.012],
    tiles: { ...AETHEL_TILES, Plains: 0x85756c, Water: 0x4a2a34 }, lavaEmissive: 0xff2030, laneGlow: 0xff2a3a, frame: true, frameColor: 0x3a2826, baseColor: 0x241616, edge: 0x1a0808, stone: 0x6a5850, floor: 0x3a1c26
  },
  aethelRuins: {   // v2.85 years later: burnt out, cold and grey, what is left of the quay
    bg: 'linear-gradient(180deg,#2a343c 0%,#6f7c82 46%,#4a555a 100%)', keepBg: true,
    hemi: [0xcad8e0, 0x38342f, 1.6], key: [0xf2ead8, 2.4], fill: [0x6fb4c8, 12], fillY: 1.4, rim: [0xa8d0e0, 0.9], fog: [0x66737a, 20, 56], fogExp: [0x5c686e, 0.013],
    tiles: { ...AETHEL_TILES, Plains: 0x7d776c, Water: 0x355a64 }, frame: false, baseColor: 0x2b2a28, edge: 0x14120f, stone: 0x6c665c, floor: 0x2f4a54
  },
  south: {   // the South: soot, brown rain light, gas lamps (Justin's industrial town pictures)
    bg: 'radial-gradient(60% 34% at 24% 6%,#0c0b0bcc,#0000 74%),radial-gradient(52% 30% at 80% 12%,#0c0b0baa,#0000 72%),linear-gradient(180deg,#2a2826 0%,#5e564c 46%,#3a3632 100%)', keepBg: true,
    hemi: [0xb4babc, 0x2e251e, 1.5], key: [0xe6dcc8, 2.2], fill: [0xffa448, 38], fillY: 2.4, rim: [0x9aa8b4, 0.6], fog: [0x4a443e, 20, 56], fogExp: [0x3a352f, 0.0065],
    tiles: { Plains: 0x6a635a, Water: 0x2c4440, Forest: 0x4c5040, Lava: 0x7a3a2a, Ice: 0x9cc8e6 }, frame: true, frameColor: 0x2a2522, baseColor: 0x181513, edge: 0x0c0a08, stone: 0x6c665d, floor: 0x2b2724
  },
  cellar: {   // vaulted stone, candle light, no sky
    bg: 'radial-gradient(90% 70% at 50% 40%,#2c241d 0%,#15110e 60%,#080706 100%)', keepBg: true,
    hemi: [0xb0a090, 0x1c1612, 1.35], key: [0xffdcae, 2.0], fill: [0xff9a3a, 46], fillY: 2.0, rim: [0x7f9ac0, 0.7], fog: [0x15110e, 16, 46], fogExp: [0x15110e, 0.016],
    tiles: { Plains: 0x6b6259, Water: 0x2a3a3e, Forest: 0x54503c, Lava: 0x7a3a2a, Ice: 0x9cc8e6 }, frame: true, frameColor: 0x2a241f, baseColor: 0x17130f, edge: 0x0a0806, stone: 0x5f564c, floor: 0x1c1814
  },
  bathroom: BATH_LOOK,   // v2.139 Seraphina's home (homeLook.js)
  square: SQUARE_LOOK,   // v2.136 Ashford's art quarter (squareLook.js)
  pineroad: PINE_LOOK,   // v2.183 the forest road near Therma City (seraRoadLook.js)
  tollbridge: BRIDGE_LOOK,   // v2.177 the old bridge out of Ashford (seraRoadLook.js)
  warfield: WAR_LOOK,   // v2.208 Crimsonburg (warLook.js)
  blast: BLAST_LOOK,   // v2.192 the street under Therma's dome (blastLook.js)
  tramyard: TRAMYARD_LOOK,   // v2.88 the old tram stop (levelFiveLook.js)
  outskirts: OUTSKIRTS_LOOK,   // v2.179 outside Therma City's south gate (outskirtsLook.js)
  market: MARKET_LOOK   // v2.77 the Quota Black Market (blackMarketLook.js)
};
export const isStoryTheme = (t) => !!STORY_LOOKS[t];

// Tile painters: laid setts for the quay, worn flagstones below ground. `T` = arenaTex helpers.
export const storyPaint = (T) => {
  const { S, shade, hexCss, blotches, grain, crack, ripples } = T;
  const setts = (g, rnd, base) => {
    g.fillStyle = shade(base, -0.55); g.fillRect(0, 0, S, S);
    const rows = 5, h = S / rows;
    for (let r = 0; r < rows; r++) {
      const w = S / 3, off = r % 2 ? -w / 2 : 0;
      for (let c = 0; c < 4; c++) { g.fillStyle = shade(base, (rnd() - 0.5) * 0.28); g.beginPath(); g.roundRect(c * w + off + 3, r * h + 3, w - 6, h - 6, 8); g.fill(); g.fillStyle = 'rgba(255,250,235,.12)'; g.fillRect(c * w + off + 9, r * h + 6, w - 20, 4); }
    }
    blotches(g, rnd, 6, 'rgba(40,50,60,A)', 0.2); grain(g, rnd, 800, 0.08);
  };
  const crimson = (g, rnd, base, seed) => { g.fillStyle = '#2a070c'; g.fillRect(0, 0, S, S); blotches(g, rnd, 10, 'rgba(120,14,24,A)', 0.6); grain(g, rnd, 600, 0.12, 3); T.veins(g, seed, '#ff6a6a', '#ff1030', 4); };
  const flags = (g, rnd, base) => {
    g.fillStyle = shade(base, -0.6); g.fillRect(0, 0, S, S);
    for (const [x, y, w, h] of [[0, 0, 150, 120], [150, 0, 106, 120], [0, 120, 96, 136], [96, 120, 160, 136]]) { g.fillStyle = shade(base, (rnd() - 0.5) * 0.24); g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h - 8, 7); g.fill(); }
    blotches(g, rnd, 7, 'rgba(10,8,6,A)', 0.35); grain(g, rnd, 1100, 0.1); crack(g, rnd, 40 + rnd() * 160, 40 + rnd() * 160, 7);
  };
  return {
    ...factoryTiles(T), ...roomTiles(T), 'market.Plains': marketTile(T), 'outskirts.Plains': outskirtsTile(T), 'outskirts.Water': (g, rnd, base) => ripples(g, rnd, base), 'tramyard.Plains': tramTile(T), 'blast.Plains': blastTile(T), 'warfield.Plains': warTile(T), 'pineroad.Plains': pineTile(T), 'tollbridge.Plains': bridgeTile(T), 'square.Plains': squareTile(T), 'bathroom.Plains': bathTile(T),
    'aethelRuins.Plains': (g, rnd, base) => { setts(g, rnd, base); blotches(g, rnd, 6, 'rgba(14,12,10,A)', 0.42); crack(g, rnd, 60 + rnd() * 130, 60 + rnd() * 130, 6); },
    'tollbridge.Water': (g, rnd, base) => ripples(g, rnd, base), 'aethelRuins.Water': (g, rnd, base) => ripples(g, rnd, base), 'aethel.Plains': setts, 'aethelRed.Plains': setts, 'cellar.Plains': flags, 'south.Plains': (g, rnd, base) => { setts(g, rnd, base); blotches(g, rnd, 5, 'rgba(12,11,10,A)', 0.4); },
    'aethel.Water': (g, rnd, base) => ripples(g, rnd, base), 'aethelRed.Water': (g, rnd, base) => ripples(g, rnd, base), 'cellar.Water': (g, rnd, base) => ripples(g, rnd, base), 'south.Water': (g, rnd, base) => ripples(g, rnd, base),
    'aethel.Lava': crimson, 'aethelRed.Lava': crimson, 'cellar.Lava': crimson
  };
};

export function storyObstacle(kit, kind, theme, x, z) {
  if (isFactory(theme)) return factoryObstacle(kit, theme, kind, x, z);
  if (isRoom(theme)) return roomObstacle(kit, kind, theme, x, z);
  if (theme === 'market') return marketObstacle(kit, kind, x, z);
  if (theme === 'outskirts') return outskirtsObstacle(kit, kind, x, z);
  if (theme === 'square') return squareObstacle(kit, kind, x, z);
  if (theme === 'bathroom') return bathObstacle(kit, kind, x, z);
  if (theme === 'pineroad') return pineObstacle(kit, kind, x, z);
  if (theme === 'tollbridge') return bridgeObstacle(kit, kind, x, z);
  if (theme === 'warfield') return warObstacle(kit, kind, x, z);
  if (theme === 'blast') return blastObstacle(kit, kind, x, z);
  if (theme === 'tramyard') return tramObstacle(kit, kind, x, z);
  const { M, MT, shared, glowSprite } = kit, g = new THREE.Group(), alt = (x * 7 + z * 3) % 2 === 0, mesh = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); g.add(m); return m; };
  let anim = null;
  const wood = shared('st.wood', () => MT('wood', 0x8a6238, 0.85)), iron = shared('st.iron', () => MT('iron', 0x2c2e32, 0.5, 0.6)), barrel = shared('g.st.barrel', () => new THREE.CylinderGeometry(0.27, 0.24, 0.62, 10)), hoop = shared('g.st.hoop', () => new THREE.CylinderGeometry(0.285, 0.285, 0.06, 10));
  const cask = (px, pz, py = 0.31) => { mesh(barrel, wood, px, py, pz); mesh(hoop, iron, px, py + 0.14, pz); mesh(hoop, iron, px, py - 0.14, pz); };
  if (kind === 'Pillar' && theme === 'cellar') {   // a stone pier with a candle bracket
    const st = shared('st.pier', () => MT('sandstone', 0x7a6f63, 0.95));
    mesh(shared('g.st.pier', () => new THREE.BoxGeometry(0.86, 1.9, 0.86)), st, 0, 0.95, 0); mesh(shared('g.st.pcap', () => new THREE.BoxGeometry(1.04, 0.24, 1.04)), st, 0, 2.0, 0); mesh(shared('g.st.pfoot', () => new THREE.BoxGeometry(1.0, 0.22, 1.0)), st, 0, 0.11, 0);
    if ((x + z) % 3 === 0) { const f = glowSprite(0xffa040, 0.9, 1.1, 0.8); f.position.set(0, 1.25, 0.56); g.add(f); const ph = x * 2 + z; anim = (t) => { f.material.opacity = 0.65 + 0.2 * Math.sin(t * 9 + ph) * Math.sin(t * 4.3 + ph); }; }
  } else if (kind === 'Pillar') {
    if (alt) {   // chimney stack of a net loft
      const br = shared('st.brick', () => MT('brick', 0xa2543c, 0.9));
      mesh(shared('g.st.stack', () => new THREE.BoxGeometry(0.8, 2.1, 0.8)), br, 0, 1.05, 0); mesh(shared('g.st.scap', () => new THREE.BoxGeometry(0.94, 0.16, 0.94)), shared('st.lead', () => M(0x4a4c50, 0.7)), 0, 2.14, 0);
      for (const px of [-0.2, 0.2]) mesh(shared('g.st.pot', () => new THREE.CylinderGeometry(0.1, 0.13, 0.36, 8)), shared('st.pot', () => M(0xb56a48, 0.9)), px, 2.4, 0);
    } else {   // harbor lamp: brass lantern on an iron post (red once the crimson is in)
      const red = theme === 'aethelRed', out = theme === 'aethelRuins', c = red ? 0xff3040 : out ? 0x3a4448 : 0xffc060;
      mesh(shared('g.st.plinth', () => new THREE.BoxGeometry(0.62, 0.5, 0.62)), shared('st.plinth', () => MT('sandstone', 0x9a9080, 0.9)), 0, 0.25, 0);
      mesh(shared('g.st.post', () => new THREE.CylinderGeometry(0.07, 0.1, 1.5, 6)), iron, 0, 1.2, 0);
      mesh(shared('g.st.lamp', () => new THREE.CylinderGeometry(0.2, 0.13, 0.38, 6)), shared('st.lamp' + c, () => M(c, 0.3, 0.1, c, out ? 0 : 1.4)), 0, 2.1, 0); mesh(shared('g.st.hat', () => new THREE.ConeGeometry(0.26, 0.24, 6)), iron, 0, 2.4, 0);
      if (out) { g.rotation.z = 0.13; return { obj: g, anim: null }; }   // dead and leaning
      const h = glowSprite(c, 1.5, 1.5, red ? 0.9 : 0.55); h.position.y = 2.1; g.add(h);
      if (red) { const ph = x + z; anim = (t) => { h.material.opacity = 0.55 + 0.35 * Math.sin(t * 5 + ph); }; }
    }
  } else if (theme === 'south' && !alt) {   // a barrow load of coal
    const coal = shared('st.coal', () => M(0x1c1d20, 0.45, 0.2)), lump = shared('g.st.coal', () => new THREE.DodecahedronGeometry(0.2, 0));
    for (let i = 0; i < 9; i++) { const r = i < 6 ? 0.27 : 0.12, m = mesh(lump, coal, Math.cos(i * 1.05 + x) * r, i < 6 ? 0.14 : 0.36, Math.sin(i * 1.05 + x) * r); m.rotation.set(i, i * 2 + z, 0); }
  } else if (alt) { cask(-0.2, 0.08); cask(0.24, -0.14); if (theme !== 'cellar') cask(0.1, 0.26, 0.31); }
  else {
    const b = mesh(shared('g.st.crate', () => new THREE.BoxGeometry(0.78, 0.6, 0.78)), wood, 0, 0.3, 0); b.rotation.y = 0.2;
    for (const y of [0.1, 0.5]) mesh(shared('g.st.strap', () => new THREE.BoxGeometry(0.82, 0.07, 0.82)), iron, 0, y, 0).rotation.y = 0.2;
  }
  return { obj: g, anim };
}

export function storySurroundings(kit, theme, size, ts, look, rnd) {
  if (isFactory(theme)) return factorySurroundings(kit, theme, size, ts, look);
  if (isRoom(theme)) return roomSurroundings(kit, theme, size, ts, look);
  if (theme === 'market') return marketSurroundings(kit, size, ts, look, rnd);
  if (theme === 'outskirts') return outskirtsSurroundings(kit, size, ts, look, rnd);
  if (theme === 'square') return squareSurroundings(kit, size, ts, look, rnd);
  if (theme === 'bathroom') return bathSurroundings(kit, size, ts);
  if (theme === 'pineroad') return pineSurroundings(kit, size, ts, look, rnd);
  if (theme === 'tollbridge') return bridgeSurroundings(kit, size, ts, look, rnd);
  if (theme === 'warfield') return warSurroundings(kit, size, ts, look, rnd);
  if (theme === 'blast') return blastSurroundings(kit, size, ts, look, rnd);
  if (theme === 'tramyard') return tramSurroundings(kit, size, ts, look, rnd);
  const { M, MT, shared, glowSprite, boxes, windows, particles, occInst } = kit;
  const group = new THREE.Group(), anim = [], half = size * ts / 2, red = theme === 'aethelRed', ruin = theme === 'aethelRuins';
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 40), M(look.floor, theme === 'cellar' ? 0.95 : 0.35, theme === 'cellar' ? 0 : 0.2)); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.55; floor.receiveShadow = true; group.add(floor);
  if (theme === 'cellar') {
    // vaulted walls all round, shelves of candles, dust in the light
    const wall = [], R = half + 2.6, n = 20, st = MT('sandstone', 0x574d43, 0.95);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = Math.cos(a) * (R + 1.5), z = Math.sin(a) * (R + 1.5); wall.push({ x, y: 1.6, z, w: 2.6 + half * 0.12, h: 4.4, d: 1, r: -a + Math.PI / 2 }); if (i % 2) wall.push({ x: Math.cos(a) * (R + 0.7), y: 1.9, z: Math.sin(a) * (R + 0.7), w: 0.8, h: 5, d: 0.9, r: -a + Math.PI / 2 }); }
    group.add(occInst(boxes(wall, st)));
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.16, f = glowSprite(0xffa040, 1.5, 1.8, 0.75); f.position.set(Math.cos(a) * (R + 0.2), 1.5, Math.sin(a) * (R + 0.2)); group.add(f); const ph = i * 1.9; anim.push((t) => { f.material.opacity = 0.6 + 0.2 * Math.sin(t * 8 + ph) * Math.sin(t * 3.7 + ph); }); }
    const dust = particles(70, 0xffd9a0, 0.09, half + 3, 4, (a, i, t, s, h) => { a[i * 3 + 1] += 0.002 + Math.sin(t * 0.5 + s) * 0.0015; if (a[i * 3 + 1] > h) a[i * 3 + 1] = 0; a[i * 3] += Math.sin(t * 0.3 + s) * 0.002; }, 0.5);
    group.add(dust.pts); anim.push(dust.anim);
    return { group, anim };
  }
  // brick warehouses across the water, slate roofs, lit windows, a few mill chimneys
  const blds = [], roofs = [], wins = [];
  const ring = (R, count, h0, h1) => { for (let i = 0; i < count; i++) {
    const a = i / count * 6.283 + rnd() * 0.08, h = h0 + rnd() * (h1 - h0), w = 2.6 + rnd() * 1.6, x = Math.cos(a) * R, z = Math.sin(a) * R, r = -a + Math.PI / 2;
    if (ruin) { for (const s of [-1, 0, 1]) { const q = h * (0.3 + rnd() * 0.6), o = s * w / 3; blds.push({ x: x + Math.sin(a) * o, y: q / 2 - 0.5, z: z - Math.cos(a) * o, w: w / 3, h: q, d: 1.6, r }); } continue; }   // broken walls
    blds.push({ x, y: h / 2 - 0.5, z, w, h, d: 2.4, r }); roofs.push({ x, y: h - 0.3, z, w: w * 1.06, h: 0.4, d: 2.6, r });
    for (let k = 0; k < 4; k++) if (rnd() < (ruin ? 0 : 0.6)) { const off = (rnd() - 0.5) * w * 0.7; wins.push({ x: x - Math.cos(a) * 1.23 + Math.sin(a) * off, y: 0.7 + rnd() * (h - 1.6), z: z - Math.sin(a) * 1.23 - Math.cos(a) * off, s: 0.34 }); }
  } };
  ring(half + 7.5, 18, 3, 6); ring(half + 13, 22, 5, 9); const sooty = theme === 'south';
  // `far` = plain far-off shapes: the ink style hangs a painting there instead (inkScenery.js)
  const painted = ruin || sooty, far = (o) => { if (painted) o.userData.plain = true; return o; };
  group.add(...[occInst(boxes(blds, MT('brick', red ? 0x7a3a34 : ruin ? 0x4e403a : sooty ? 0x6e4234 : 0xa8614a, 0.92))), ...(ruin ? [] : [boxes(roofs, M(red ? 0x2a1c20 : sooty ? 0x2c2f35 : 0x4d545c, 0.85)), windows(wins, red ? 0xff5a4a : 0xffd890)])].map(far));
  for (let i = 0; i < (ruin ? 0 : 5); i++) {
    const a = i * 1.27 + 0.5, R = half + 12, st = new THREE.Mesh(shared('g.st.mill', () => new THREE.CylinderGeometry(0.42, 0.6, 11, 8)), shared('st.mill', () => MT('brick', 0x8a4a38, 0.9))); st.position.set(Math.cos(a) * R, 5, Math.sin(a) * R); st.userData.occ = true; group.add(far(st));
    const puff = glowSprite(red ? 0x2a1014 : sooty ? 0x151413 : 0x6a6a6a, sooty ? 8 : 6, sooty ? 5 : 4, 0.35); puff.material.blending = THREE.NormalBlending; puff.position.set(st.position.x, 12, st.position.z); group.add(far(puff)); anim.push((t) => { const k = (t * 0.4 + i) % 3; puff.position.y = 11.5 + k; puff.material.opacity = (sooty ? 0.85 : 0.4) * (1 - k / 3); });
  }
  if (theme === 'south') { southWharf(kit, group, anim, half, far); return { group, anim }; }
  // the great water wheel stands over the far side of the board
  const W = new THREE.Group(), wood = shared('st.wheel', () => MT('wood', 0x7a4a2c, 0.85)), iron = shared('st.wiron', () => MT('iron', 0x2c2e32, 0.5, 0.6)), r0 = 3.7;
  for (const s of [-0.65, 0.65]) { const rim = new THREE.Mesh(shared('g.st.rim', () => new THREE.TorusGeometry(3.7, 0.2, 6, 28)), wood); rim.position.z = s; W.add(rim); for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(shared('g.st.spoke', () => new THREE.BoxGeometry(7.3, 0.2, 0.14)), wood); sp.position.z = s; sp.rotation.z = i / 6 * Math.PI; W.add(sp); } }
  const pads = []; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; pads.push([Math.cos(a) * r0, Math.sin(a) * r0, a]); }
  const inst = new THREE.InstancedMesh(shared('g.st.pad', () => new THREE.BoxGeometry(0.75, 0.1, 1.4)), wood, pads.length), d = new THREE.Object3D(); pads.forEach(([x, y, a], i) => { d.position.set(x, y, 0); d.rotation.set(0, 0, a); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); }); W.add(inst);
  const hub = new THREE.Mesh(shared('g.st.hub', () => new THREE.CylinderGeometry(0.5, 0.5, 2.2, 12)), iron); hub.rotation.x = Math.PI / 2; W.add(hub);
  W.position.set(0, 2.2, -(half + 3.2)); W.userData.occ = true; group.add(far(W)); if (ruin) { W.position.y = 0.6; W.rotation.set(0.12, 0.1, 0.5); } else anim.push((t) => { W.rotation.z = -t * (red ? 0.08 : 0.35); });   // in the ruins it hangs, half sunk
  if (red) {   // crimson arcs around the wheel, embers and blank pages in the air
    const arcs = [0, 1, 2, 3].map((i) => { const q = glowSprite(0xff2030, 3.4, 3.4, 0.7); q.position.set(Math.cos(i * 1.6) * 3.4, 2.4 + Math.sin(i * 1.6) * 3.2, -(half + 2.2)); group.add(q); return q; }); anim.push((t) => arcs.forEach((q, i) => { q.material.opacity = 0.35 + 0.45 * Math.abs(Math.sin(t * 3 + i * 2.1)); }));
    const em = particles(110, 0xff3040, 0.17, half + 6, 7, (a, i, t, s, h) => { let y = a[i * 3 + 1] + 0.014; if (y > h) y = 0; a[i * 3 + 1] = y; a[i * 3] += Math.sin(t * 0.6 + s) * 0.004; }); group.add(em.pts); anim.push(em.anim);
    const pg = particles(40, 0xf2e6d4, 0.26, half + 6, 6, (a, i, t, s, h) => { let y = a[i * 3 + 1] - 0.012; if (y < 0) y = h; a[i * 3 + 1] = y; a[i * 3] += Math.sin(t * 1.4 + s) * 0.014; }, 0.8, false); group.add(pg.pts); anim.push(pg.anim);
  } else {
    const mist = particles(46, 0xf0f4f2, 1.9, half + 7, 1.6, (a, i, t, s) => { a[i * 3] += 0.006; if (a[i * 3] > half + 7) a[i * 3] = -(half + 7); a[i * 3 + 1] = -0.2 + Math.sin(t * 0.3 + s) * 0.3; }, 0.13, false); group.add(mist.pts); anim.push(mist.anim);
  }
  return { group, anim };
}

// The South's wharf: a brick viaduct behind the board with a steam train crossing it, drizzle and drifting smoke.
function southWharf(kit, group, anim, half, far) {
  const { M, MT, shared, glowSprite, boxes, particles, occInst } = kit, brick = MT('brick', 0x74483a, 0.92), iron = M(0x1c1f22, 0.5, 0.6), z = -(half + 4.4), top = 4.4, bay = 4.2, parts = [];
  for (let i = -6; i <= 6; i++) {
    const x = i * bay; parts.push({ x, y: top / 2 - 0.5, z, w: 1.1, h: top + 0.4, d: 2.2 });
    for (let k = 0; k < 7; k++) { const u = (k + 0.5) / 7 * 2 - 1, y = 2 + Math.sqrt(1 - u * u) * 1.5; parts.push({ x: x + bay / 2 + u * 1.55, y: (y + top) / 2, z, w: 0.46, h: top - y, d: 2 }); }
  }
  parts.push({ x: 0, y: top + 0.1, z, w: bay * 13, h: 0.25, d: 2.4 });
  group.add(far(occInst(boxes(parts, brick))), far(boxes([-1.1, 1.1].map((s) => ({ x: 0, y: top + 0.6, z: z + s, w: bay * 13, h: 0.06, d: 0.06 })), iron)));
  const train = new THREE.Group(), body = [{ x: 0, y: 0.7, z: 0, w: 2.2, h: 0.7, d: 0.7 }, { x: -1.4, y: 0.9, z: 0, w: 0.8, h: 1.2, d: 0.9 }, { x: 0.8, y: 1.3, z: 0, w: 0.24, h: 0.6, d: 0.24 }, { x: -2.6, y: 0.6, z: 0, w: 1.2, h: 0.7, d: 0.8 }], glass = [];
  for (let c = 0; c < 4; c++) { const x = -4.8 - c * 3; body.push({ x, y: 0.8, z: 0, w: 2.8, h: 1.1, d: 0.9 }); for (let i = 0; i < 5; i++) glass.push({ x: x - 1.05 + i * 0.52, y: 0.95, z: 0, w: 0.32, h: 0.38, d: 0.94 }); }
  train.add(boxes(body, M(0x33211e, 0.6, 0.2)), boxes(glass, new THREE.MeshBasicMaterial({ color: 0xffca78 })));
  const steam = [0, 1, 2].map(() => { const p = glowSprite(0xb8b4ac, 2, 1.4, 0.5); p.material.blending = THREE.NormalBlending; group.add(far(p)); return p; });
  train.position.set(-99, top + 0.1, z); group.add(far(train));
  anim.push((t) => {
    const u = (t % 30) / 11, on = u < 1; train.visible = on; train.position.x = -26 + u * 70;
    steam.forEach((p, i) => { const k = (t * 1.1 + i / 3) % 1; p.visible = on; p.position.set(train.position.x + 0.8 - k * 2.6, top + 2 + k * 1.5, z); p.scale.set(1 + k * 2.4, 0.8 + k * 1.6, 1); p.material.opacity = 0.6 * (1 - k); });
  });
  const smoke = particles(34, 0x1a1816, 3.4, half + 9, 3, (a, i, t, s) => { a[i * 3] -= 0.008; if (a[i * 3] < -(half + 9)) a[i * 3] = half + 9; a[i * 3 + 1] = 4.6 + (s % 1) * 2.4 + Math.sin(t * 0.3 + s) * 0.3; }, 0.16, false); group.add(smoke.pts); anim.push(smoke.anim);
  const rain = particles(170, 0xa8b4bc, 0.07, half + 6, 8, (a, i, t, s, h) => { let y = a[i * 3 + 1] - 0.14; if (y < -0.3) y = h; a[i * 3 + 1] = y; }, 0.55, false); group.add(rain.pts); anim.push(rain.anim);
}
