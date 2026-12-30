// Sumi-e board tiles (v2.97, Justin: "sumi-e tiles would be nice"), ink style only. assets/ink/tiles.webp holds ten kinds of
// brush-painted tile, two paintings each, as three grey layers: ink, darker wash, light. paintInkTile mixes them with the
// tile colour of the place. Painted by tools/ink-art/paint-tiles.mjs. Until the sheet is in, the old tile picture shows.
const C = 256;
export const KINDS = ['meadow', 'sand', 'cobble', 'setts', 'slab', 'plank', 'moss', 'water', 'ice', 'lava'];
// Ground of each battle map; a map that isn't listed gets paving stones.
export const GROUND = { warfield: 'meadow', coliseum: 'meadow', khemet: 'sand', ashford: 'cobble', azurea: 'slab', cellar: 'slab', square: 'slab', bathroom: 'slab', market: 'plank', techroom: 'plank', hideout: 'plank', palace: 'slab', outskirts: 'slab', bar: 'plank', warroom: 'slab', blast: 'slab', pineroad: 'meadow', facYard: 'cobble', facDock: 'slab', facRoofs: 'slab', facHall: 'slab', facFoundry: 'slab' };
export const kindOf = (theme, type) => ({ Water: 'water', Ice: 'ice', Lava: 'lava', Forest: 'moss' })[type] || GROUND[theme] || 'setts';
const INKC = [20, 16, 15], LIGHT = { cobble: [240, 246, 255], water: [214, 240, 250], ice: [250, 254, 255], lava: [255, 150, 60], moss: [176, 206, 120] }, PAPER = [250, 238, 212];
const rgb = (n) => [(n >> 16) & 255, (n >> 8) & 255, n & 255];

let sheet = null; const waiting = [];
export function loadInkTiles() {
  if (sheet) return; sheet = new Image(); sheet.onload = () => { sheet.ready = true; for (const f of waiting.splice(0)) f(); }; sheet.onerror = () => { waiting.length = 0; }; sheet.src = 'assets/ink/tiles.webp';
}
// f runs now if the sheet is here, else once it arrives.
export const whenInkTiles = (f) => { loadInkTiles(); sheet.ready ? f() : waiting.push(f); };
export const inkTilesReady = () => !!(sheet && sheet.ready);
const layers = (kind, v) => {
  const c = document.createElement('canvas'); c.width = C * 3; c.height = C; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(sheet, v * 3 * C, KINDS.indexOf(kind) * C, C * 3, C, 0, 0, C * 3, C); return g.getImageData(0, 0, C * 3, C).data;
};
export function paintInkTile(c, theme, type, base, v) {
  const kind = kindOf(theme, type), D = layers(kind, v), g = c.getContext('2d'), out = g.createImageData(C, C), o = out.data, lava = kind === 'lava';
  const b = rgb(base), light = LIGHT[kind] || PAPER, deep = lava ? [22, 8, 12] : b.map((q, i) => q * [0.5, 0.52, 0.62][i]), kI = lava ? 0.7 : 0.93, kL = lava ? 1 : kind === 'cobble' || kind === 'water' ? 0.85 : 0.6;
  const top = lava ? [58, 14, 22] : b.map((q, i) => q * 0.94 + PAPER[i] * 0.1);
  for (let y = 0, p = 0; y < C; y++) for (let x = 0; x < C; x++, p += 4) {
    const q = (y * C * 3 + x) * 4, I = D[q] / 255 * kI, W = D[q + C * 4] / 255 * 0.8, L = D[q + C * 8] / 255 * kL;
    for (let i = 0; i < 3; i++) { let k = top[i] + (deep[i] - top[i]) * W; if (lava) k += (INKC[i] - k) * I; k += (light[i] - k) * L; if (!lava) k += (INKC[i] - k) * I; o[p + i] = k; } o[p + 3] = 255;
  }
  g.putImageData(out, 0, 0);
}
export function paintInkGlow(c, v) {   // what glows on a lava tile: its light layer
  const D = layers('lava', v), g = c.getContext('2d'), out = g.createImageData(C, C), o = out.data;
  for (let y = 0, p = 0; y < C; y++) for (let x = 0; x < C; x++, p += 4) { const k = D[(y * C * 3 + x + C * 2) * 4]; o[p] = o[p + 1] = o[p + 2] = k; o[p + 3] = 255; } g.putImageData(out, 0, 0);
}
// Quarter turns so neighbours never look stamped. Waves, planks and tufts keep their up side (half turns for planks).
export function turnOf(kind, x, z) { const h = Math.abs((x * 73856093) ^ (z * 19349663)) >> 3; return kind === 'water' || kind === 'meadow' ? 0 : kind === 'plank' ? (h % 2) * Math.PI : (h % 4) * Math.PI / 2; }
