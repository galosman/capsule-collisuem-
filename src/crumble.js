// The quay breaking up under a fight (v2.85, the harbor serpent). Pure logic on the board, used by rules.js.
//   goal.crumble = { first, every, n, keep, dmg }: from round `first`, every `every` rounds, `n` tiles start to crack. They
//   are shown for a whole turn of yours, then they fall and become Water. At least `keep` tiles always stay.
// Promises (tested): the ground that is left is one connected piece that the commander stands on, nothing falls right next to
// them, and nobody dies from it: whoever still stands there is washed onto the nearest solid tile and loses `dmg` HP.
const LAND = new Set(['Plains', 'Forest', 'Ice']);
const DIR4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const noise = (x, z, k) => { const s = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };

export const landFrom = (board, x, z, out) => {   // every solid tile connected to (x, z), leaving out the ones in `out`
  const n = board.length, seen = new Set(), q = [[x, z]], ok = (i, j) => i >= 0 && j >= 0 && i < n && j < n && LAND.has(board[j][i]) && !out.has(i + ',' + j);
  if (!ok(x, z)) return seen; seen.add(x + ',' + z);
  while (q.length) { const [a, b] = q.pop(); for (const [dx, dz] of DIR4) { const i = a + dx, j = b + dz, k = i + ',' + j; if (ok(i, j) && !seen.has(k)) { seen.add(k); q.push([i, j]); } } }
  return seen;
};
// The next tiles to go: from the edges inward, the side nearest `toward` first. hero = { x, z }.
export function pickCracks(board, rule, hero, toward, round) {
  const N = board.length, out = new Set(), picked = [];
  let land = landFrom(board, hero.x, hero.z, out);
  while (picked.length < rule.n && land.size > rule.keep) {
    const cand = [...land].map((k) => k.split(',').map(Number)).filter(([x, z]) => Math.max(Math.abs(x - hero.x), Math.abs(z - hero.z)) > 1 &&
      DIR4.some(([dx, dz]) => { const i = x + dx, j = z + dz; return i < 0 || j < 0 || i >= N || j >= N || board[j][i] === 'Water' || out.has(i + ',' + j); }));
    cand.sort((a, b) => score(a) - score(b));
    const pick = cand.find(([x, z]) => landFrom(board, hero.x, hero.z, new Set([...out, x + ',' + z])).size === land.size - 1);
    if (!pick) break;
    out.add(pick[0] + ',' + pick[1]); picked.push({ x: pick[0], z: pick[1] }); land = landFrom(board, hero.x, hero.z, out);
  }
  return picked;
  function score([x, z]) { return Math.hypot(x - toward.x, z - toward.z) + noise(x, z, round) * 2.5; }
}
export const landLeft = (board, hero) => landFrom(board, hero.x, hero.z, new Set()).size;
