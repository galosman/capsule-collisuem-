// Seaperiar's two tricks (v2.172, Justin 2026-12-26: she teleports "when she senses big damage or a bad position", and she
// "spawns water archers where only Kira can hit them"). Pure board logic, used by rules.js; numbers in serpentTuning.js.
//   goal.dive = { hurt, rest, away }: she goes under and comes up at least `away` tiles off, (a) right before a ULT that
//     would catch her, so it hits nothing, or (b) once your side has taken `hurt` HP off her in one turn. Then she can't do it
//     again until `rest` rounds later. That is the way to beat it: hurt her first, she dives, now the ULT is safe to use.
//   goal.archers = { first, every, n, reach, who }: from round `first`, every `every` rounds, archers made of water rise until
//     `n` are up. They stand in the water, two tiles from the nearest ground, so only somebody who shoots two tiles (`who`,
//     Kira) reaches them, and always where Kira can get to and shoot in the same turn; whoever is out of reach moves there. As you end your turn each one shoots whoever is nearest, never the commander. Is Kira down, they all
//     sink and none come back (Justin: an army nobody can hit would be too much).
const LAND = new Set(['Plains', 'Forest', 'Ice']);
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
const noise = (x, z, k) => { const s = Math.sin(x * 91.7 + z * 247.3 + k * 53.1) * 43758.5453; return s - Math.floor(s); };

// How many rounds until she can dive again (0 = now).
export const diveIn = (s) => Math.max(0, ((s.goal && s.goal.diveAt) || 0) - s.turnNumber);
// Where a 2x2 body comes up. fits(x, z) = the whole body can be there; avoid = tiles a ULT is about to hit.
export function diveSpot(s, body, foes, hero, fits, avoid = []) {
  const rule = s.goal.dive, N = s.board.length, size = body.length > 1 ? 2 : 1, from = body[0];
  let best = null, top = -Infinity;
  for (let z = 0; z <= N - size; z++) for (let x = 0; x <= N - size; x++) {
    if (cheb({ x, z }, from) < rule.away || !fits(x, z)) continue;
    const tiles = []; for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) tiles.push({ x: x + i, z: z + j });
    if (tiles.some((t) => avoid.some((a) => a.x === t.x && a.z === t.z))) continue;
    const gap = (u) => Math.min(...tiles.map((t) => cheb(t, u))), near = Math.min(...foes.map(gap));
    const v = Math.min(near, 4) * 3 + tiles.filter((t) => s.board[t.z][t.x] === 'Water').length * 0.75 - (hero && gap(hero) < 3 ? 9 : 0) + noise(x, z, s.turnNumber);
    if (v > top) { top = v; best = { x, z }; }
  }
  return best;
}
// A spot in the water that can only be reached from two tiles away. ground(x, z) = Kira can stand there this turn; see(a, b).
export function archerSpot(s, x, z, ground, see, near = false) {   // near = right next to the quay is fine too
  if (!s.board[z] || s.board[z][x] !== 'Water') return false;
  let ok = false;
  for (let j = z - 2; j <= z + 2; j++) for (let i = x - 2; i <= x + 2; i++) {
    if (!s.board[j] || !LAND.has(s.board[j][i])) continue;
    if (!near && cheb({ x: i, z: j }, { x, z }) < 2) return false;
    if (!ok && ground(i, j) && see({ x: i, z: j }, { x, z })) ok = true;
  }
  return ok;
}
// The best free spot: the first archer near Kira, every other one as far as it gets from those already there.
export function pickArcherSpot(s, up, kira, ground, see, taken, near = false) {
  let best = null, top = -Infinity;
  for (let z = 0; z < s.board.length; z++) for (let x = 0; x < s.board.length; x++) {
    if (taken(x, z) || !archerSpot(s, x, z, ground, see, near)) continue;
    const v = (up.length ? Math.min(...up.map((u) => cheb(u, { x, z }))) : -cheb(kira, { x, z })) + noise(x, z, s.turnNumber);
    if (v > top) { top = v; best = { x, z }; }
  }
  return best;
}
