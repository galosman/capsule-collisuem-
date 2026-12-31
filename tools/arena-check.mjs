// v2.11: lists every (arena, team, monster, slot) that cannot reach the enemy Symbol. node tools/arena-check.mjs [arena]   STEAM=0 | 1 = while that group of vents is blowing (vents.js)
import { CONFIG, ROSTER, createState, unitById, reachable, attackTargets, isGiantType } from '../src/rules.js';
import { ARENAS } from '../src/arenas.js';
import '../src/daily.js';
const ids = process.argv[2] ? process.argv.slice(2) : ['classic', 'khemet', 'ashford', 'azurea', 'south', 'court', 'court24', 'court12', 'court13', 'court14', 'court15', 'lane'];
for (const id of ids) {
  const bad = [];
  for (const team of ['player', 'enemy']) for (const type of ROSTER) {
    const others = ROSTER.filter((t) => t !== type && !isGiantType(t)).slice(0, isGiantType(type) ? 3 : 4);
    for (let slot = 0; slot < (isGiantType(type) ? 1 : 5); slot++) {
      const order = others.slice(); order.splice(slot, 0, type);
      const s = createState({ map: id, teams: { [team]: order } });
      if (process.env.STEAM) for (const t of s.vents.sets[+process.env.STEAM]) s.board[t.z][t.x] = 'Steam';
      const me = unitById(s, team + '-' + type) || s.units.find((u) => u.team === team && u.type === type), foeSym = unitById(s, (team === 'player' ? 'enemy' : 'player') + '-symbol');
      if (!me) continue;   // this team is over the slot limit (another two-slot piece): nothing to place
      for (const u of s.units) if (u !== me && u !== foeSym && !CONFIG.monsters[u.type].isSymbol) u.alive = false;
      const seen = new Set([me.x + ',' + me.z]), q = [[me.x, me.z]]; let ok = false;
      const hop = CONFIG.monsters[type].movement === 'hop';
      while (q.length) { const [x, z] = q.shift(); me.x = x; me.z = z;
        if (attackTargets(s, me).includes(foeSym) || (hop && Math.max(Math.abs(x - foeSym.x), Math.abs(z - foeSym.z)) <= 2)) { ok = true; break; }
        for (const k of reachable(s, me).dist.keys()) if (!seen.has(k)) { seen.add(k); q.push(k.split(',').map(Number)); } }
      if (!ok) bad.push(team[0] + ':' + type + '@' + slot);
    }
  }
  console.log(id, bad.length ? bad.join(' ') : 'OK');
}
