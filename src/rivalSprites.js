// Draws the ladder rivals' pixel sprites (ladderRivals.js) onto canvases, cached.
// fullCanvas(id): the whole sprite, transparent background (board billboard, rival card).
// portraitURL(id): head-and-shoulders crop on the rival's own background, square (round portraits).
import { SPRITES, SPRITE_W, SPRITE_H, spriteRows, rivalById } from './ladderRivals.js';

// v2.109 a boss with drawn art: `face` (portrait) and `full` (whole figure) pictures replace the pixel ones everywhere but
// on the Classic 3D board, and are shown smooth. The board piece = assets/sprites/<id>.
export const isDrawn = (r) => !!(r && (r.photo || r.face));

const cache = new Map();
function paint(ctx, id, scale, ox = 0, oy = 0) {
  const pal = SPRITES[id].pal, rows = spriteRows(id);
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = pal[r[x]]; if (c) { ctx.fillStyle = c; ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale); } } });
}
export function fullCanvas(id, scale = 8) {
  const k = 'f|' + id + '|' + scale;
  if (cache.has(k)) return cache.get(k);
  if (!SPRITES[id]) return null;
  const c = document.createElement('canvas'); c.width = SPRITE_W * scale; c.height = SPRITE_H * scale;
  paint(c.getContext('2d'), id, scale);
  cache.set(k, c); return c;
}
export function fullURL(id) {
  const ph = rivalById(id) && (rivalById(id).photo || rivalById(id).full); if (ph) return ph;   // v2.39: a boss with a photo instead of a sprite
  const k = 'fu|' + id;
  if (!cache.has(k)) { const c = fullCanvas(id, 8); cache.set(k, c ? c.toDataURL('image/png') : ''); }
  return cache.get(k);
}
// 18 x 18 sprite pixels around the head, on a radial gradient in the rival's colours.
export function portraitURL(id) {
  const k = 'p|' + id;
  if (cache.has(k)) return cache.get(k);
  const r = rivalById(id); if (r && (r.photo || r.face)) return r.photo || r.face;
  if (!r || !SPRITES[id]) return '';
  const S = 8, N = 18 * S, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(N / 2, N * 0.4, N * 0.05, N / 2, N / 2, N * 0.72);
  grd.addColorStop(0, r.bg[0]); grd.addColorStop(1, r.bg[1]);
  g.fillStyle = grd; g.fillRect(0, 0, N, N);
  paint(g, id, S, -1 * S, 0);
  const url = c.toDataURL('image/png'); cache.set(k, url); return url;
}
