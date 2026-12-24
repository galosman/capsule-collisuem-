// "You were never going to win this" story goal (v2.138, Justin's ending for the first fight in The Square). Pure rules, no DOM.
//   goal: { kind: 'escape', turns: 5, noKo: true }
// Nobody can fall (`noKo`, rules.js), so whatever happens the fight reaches the start of round `turns` of yours. There it
// ends as played (winReason 'story') and escapePlay.js plays the way out. The words are the battle's `last` (squareStory.js).
import { livingUnits, isProp } from './rules.js';

export const isEscape = (s) => !!(s && s.goal && s.goal.kind === 'escape');
export const escapeRunners = (s) => livingUnits(s, 'player').filter((u) => !isProp(u));
export const escapeFoes = (s) => livingUnits(s, 'enemy').filter((u) => !isProp(u) && u.type !== 'symbol');

// The way off the board for one piece: tiles to the nearest edge on your side (left or bottom), then two steps beyond it.
// Never through a statue or a stall, around the other side if there is a way, no squeezing past corners.
export function runPath(s, u) {
  const n = s.board.length, foes = new Set(livingUnits(s, 'enemy').map((q) => q.x + ',' + q.z)), solid = (x, z) => ['Pillar', 'Crate', 'Void', 'Water'].includes(s.board[z][x]);
  const search = (shy) => {
    const from = new Map([[u.x + ',' + u.z, null]]), q = [[u.x, u.z]], shut = (x, z) => x < 0 || z < 0 || x >= n || z >= n || solid(x, z) || (shy && foes.has(x + ',' + z));
    while (q.length) {
      const [x, z] = q.shift();
      if (x === 0 || z === n - 1) {
        const path = []; for (let k = x + ',' + z; k; k = from.get(k)) { const [a, b] = k.split(',').map(Number); path.unshift({ x: a, z: b }); }
        const out = x === 0 ? [-1, 0] : [0, 1]; path.push({ x: x + out[0], z: z + out[1] }, { x: x + out[0] * 2, z: z + out[1] * 2 });
        return path;
      }
      for (const [dx, dz] of [[-1, 0], [0, 1], [-1, 1], [1, 0], [0, -1], [-1, -1], [1, 1], [1, -1]]) {
        const a = x + dx, b = z + dz, k = a + ',' + b;
        if (from.has(k) || shut(a, b) || (dx && dz && (shut(a, z) || shut(x, b)))) continue;
        from.set(k, x + ',' + z); q.push([a, b]);
      }
    }
    return null;
  };
  return search(true) || search(false) || [{ x: u.x, z: u.z }, { x: -1, z: u.z }, { x: -2, z: u.z }];
}
