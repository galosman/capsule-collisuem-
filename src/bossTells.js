// Attacks a boss shows a whole turn ahead (v2.89). Always the same order, so you can learn them. Pure board shapes.
//   wave   a wall of water straight out from the boss, one tile wider than it on each side. Anything tall stops it: stand
//          behind a chimney stack or a lamp. It goes where most of your people stand.
//   coil   it whips around itself: everything within 2 tiles. Step back.
export const TELL_NAMES = { wave: 'Tidal Wave', coil: 'Coil Whip' };
const TALL = new Set(['Pillar']);
const OPEN = new Set(['Plains', 'Forest', 'Ice']), DIR4 = [[0, 1], [1, 0], [-1, 0], [0, -1]];

export function waveTiles(board, body, [dx, dz]) {
  const N = board.length, xs = body.map((t) => t.x), zs = body.map((t) => t.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), out = [];
  for (let k = dx ? z0 - 1 : x0 - 1; k <= (dx ? z1 + 1 : x1 + 1); k++) {
    let x = dx ? (dx > 0 ? x1 + 1 : x0 - 1) : k, z = dz ? (dz > 0 ? z1 + 1 : z0 - 1) : k;
    for (; x >= 0 && z >= 0 && x < N && z < N && !TALL.has(board[z][x]); x += dx, z += dz) out.push({ x, z });
  }
  return out;
}
export function coilTiles(board, body) {
  const N = board.length, xs = body.map((t) => t.x), zs = body.map((t) => t.z), out = [];
  for (let z = Math.min(...zs) - 2; z <= Math.max(...zs) + 2; z++) for (let x = Math.min(...xs) - 2; x <= Math.max(...xs) + 2; x++)
    if (x >= 0 && z >= 0 && x < N && z < N && !TALL.has(board[z][x]) && !body.some((t) => t.x === x && t.z === z)) out.push({ x, z });
  return out;
}
// The commander walks one tile per AP, so they always get a way out within `REACH` steps: if the attack covers every one, one
// tile stays free as a gap in the purple. `shut(x, z)` = somebody or something they cannot stand on.
export const REACH = 2;
export function wayOut(board, tiles, hero, shut) {
  const on = (x, z) => tiles.some((t) => t.x === x && t.z === z), seen = new Map([[hero.x + ',' + hero.z, 0]]), q = [hero]; let far = null;
  if (!on(hero.x, hero.z)) return { steps: 0, at: hero };
  for (let i = 0; i < q.length; i++) {
    const c = q[i], n = seen.get(c.x + ',' + c.z) + 1; if (n > REACH) break;
    for (const [dx, dz] of DIR4) {
      const x = c.x + dx, z = c.z + dz, k = x + ',' + z; if (seen.has(k) || !board[z] || !OPEN.has(board[z][x]) || shut(x, z)) continue;
      seen.set(k, n); q.push({ x, z }); if (!on(x, z)) return { steps: n, at: { x, z } }; if (!far) far = { x, z };
    }
  }
  return { steps: Infinity, at: far };   // `at` = where the gap goes (null = walled in completely)
}
function withGap(tell, board, hero, shut) {
  if (!hero) return tell; const w = wayOut(board, tell.tiles, hero, shut); if (w.steps <= REACH) return tell;
  const gap = w.at || hero; return { ...tell, tiles: tell.tiles.filter((t) => t.x !== gap.x || t.z !== gap.z) };
}
// What comes next. foes = [{ x, z }], hero = who breaks a tie.
export function nextTell(board, body, foes, hero, rule, round, shut = () => false) {
  if (round < rule.first || (round - rule.first) % rule.every) return null;
  const kind = rule.order[((round - rule.first) / rule.every) % rule.order.length];
  if (kind === 'coil') return withGap({ kind, dmg: rule.coil, tiles: coilTiles(board, body) }, board, hero, shut);
  let best = null, most = -1;
  for (const d of DIR4) {
    const tiles = waveTiles(board, body, d), on = (u) => tiles.some((t) => t.x === u.x && t.z === u.z), n = foes.filter(on).length * 10 + (hero && on(hero) ? 1 : 0) + tiles.length / 100;
    if (n > most) { most = n; best = tiles; }
  }
  return withGap({ kind, dmg: rule.wave, tiles: best }, board, hero, shut);
}
