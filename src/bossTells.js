// Attacks a boss shows a whole turn ahead (v2.89). Always the same order, so you can learn them. Pure board shapes.
//   wave   a wall of water straight out from the boss, one tile wider than it on each side. Anything tall stops it: stand
//          behind a chimney stack or a lamp. It goes where most of your people stand.
//   coil   it whips around itself: everything within 2 tiles. Step back.
// v2.112 the commander bosses (bossTuning.js) list their own `attacks`: { kind, name, dmg, hint, chip, .. } in a fixed order:
//   cross  one whole row + one whole column, through the most people      ring   everything within `reach` of the boss
//   prey   3x3 on whoever stands most alone; the boss lands there itself (beakHunt.js)
//          `follow: 1` = how often he turns after somebody who only just gets off the purple (follows / followTell)
//   band   `width` rows or columns side by side, from edge to edge        marks  `n` 3x3 spots on your people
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
export function coilTiles(board, body, r = 2) {
  const N = board.length, xs = body.map((t) => t.x), zs = body.map((t) => t.z), out = [];
  for (let z = Math.min(...zs) - r; z <= Math.max(...zs) + r; z++) for (let x = Math.min(...xs) - r; x <= Math.max(...xs) + r; x++)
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
const SHUT = new Set(['Pillar', 'Crate', 'Void']);
const pickTiles = (board, on) => board.flatMap((row, z) => row.map((t, x) => ({ x, z, t }))).filter((q) => !SHUT.has(q.t) && on(q.x, q.z)).map(({ x, z }) => ({ x, z }));
// Whoever stands farthest from a friend (a tie: the weakest). The commander only when nobody else is left.
export function preyOf(foes, hero) {
  const list = foes.filter((u) => !hero || u.x !== hero.x || u.z !== hero.z), alone = (u) => Math.min(99, ...foes.filter((f) => f !== u).map((f) => Math.max(Math.abs(f.x - u.x), Math.abs(f.z - u.z))));
  return (list.length ? list : foes).reduce((b, u) => (!b || alone(u) > alone(b) || (alone(u) === alone(b) && u.hp < b.hp) ? u : b), null);
}
// v2.169 a weak escape: somebody steps off the purple but stops right beside it (within 2 tiles of where he aims).
export function follows(tell, from, x, z) {
  if (!tell || !tell.at || !tell.follow) return false;
  const on = (a, b) => tell.tiles.some((t) => t.x === a && t.z === b);
  return on(from.x, from.z) && !on(x, z) && Math.max(Math.abs(x - tell.at.x), Math.abs(z - tell.at.z)) <= 2;
}
// He turns after them: the purple moves onto their new spot, still during your turn. The commander keeps a way out.
export const followTell = (tell, board, at, hero, shut) => withGap({ ...tell, follow: tell.follow - 1, at: { x: at.x, z: at.z },
  tiles: pickTiles(board, (x, z) => Math.abs(x - at.x) <= 1 && Math.abs(z - at.z) <= 1) }, board, hero, shut);
// Tiles of one listed attack: it goes where most of your people stand (a tie: where the commander is).
export function attackTiles(board, body, foes, hero, a) {
  const N = board.length, worth = (on) => foes.filter((u) => on(u.x, u.z)).length * 10 + (hero && on(hero.x, hero.z) ? 1 : 0);
  const most = (list) => list.reduce((b, on) => { const w = worth(on); return !b || w > b.w ? { on, w } : b; }, null).on, idx = Array.from({ length: N }, (_, i) => i);
  if (a.kind === 'ring') return coilTiles(board, body, a.reach || 2).filter((t) => !SHUT.has(board[t.z][t.x]));
  if (a.kind === 'cross') return pickTiles(board, most(idx.flatMap((i) => idx.map((j) => (x, z) => x === i || z === j))));
  if (a.kind === 'band') return pickTiles(board, most(idx.slice(0, N - a.width + 1).flatMap((i) => [(x) => x >= i && x < i + a.width, (_, z) => z >= i && z < i + a.width])));
  if (a.kind === 'prey') { const p = preyOf(foes, hero); return p ? pickTiles(board, (x, z) => Math.abs(x - p.x) <= 1 && Math.abs(z - p.z) <= 1) : []; }
  const spots = [], hit = (x, z) => spots.some((c) => Math.abs(c.x - x) <= 1 && Math.abs(c.z - z) <= 1);   // marks
  for (let k = 0; k < a.n; k++) {
    const left = foes.filter((u) => !hit(u.x, u.z)); if (!left.length) break;
    const near = (c) => left.filter((u) => Math.abs(u.x - c.x) <= 1 && Math.abs(u.z - c.z) <= 1).length * 10 + (hero && c.x === hero.x && c.z === hero.z ? 1 : 0);
    spots.push(left.reduce((b, c) => (near(c) > near(b) ? c : b)));
  }
  return pickTiles(board, hit);
}
// What comes next. foes = [{ x, z }], hero = who breaks a tie.
export function nextTell(board, body, foes, hero, rule, round, shut = () => false) {
  if (round < rule.first || (round - rule.first) % rule.every) return null;
  if (rule.attacks) {
    const a = rule.attacks[((round - rule.first) / rule.every) % rule.attacks.length], { kind, name, dmg, hint, chip, follow = 0 } = a, prey = kind === 'prey' && preyOf(foes, hero);
    return withGap({ kind, name, dmg, hint, chip, ...(prey ? { at: { x: prey.x, z: prey.z }, follow } : {}), tiles: attackTiles(board, body, foes, hero, a) }, board, hero, shut);
  }
  const kind = rule.order[((round - rule.first) / rule.every) % rule.order.length];
  if (kind === 'coil') return withGap({ kind, dmg: rule.coil, tiles: coilTiles(board, body) }, board, hero, shut);
  let best = null, most = -1;
  for (const d of DIR4) {
    const tiles = waveTiles(board, body, d), on = (u) => tiles.some((t) => t.x === u.x && t.z === u.z), n = foes.filter(on).length * 10 + (hero && on(hero) ? 1 : 0) + tiles.length / 100;
    if (n > most) { most = n; best = tiles; }
  }
  return withGap({ kind, dmg: rule.wave, tiles: best }, board, hero, shut);
}
