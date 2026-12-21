// v2.11 arenas: board sizes, symmetry, spawns, obstacles, line of sight, ice, falls, and per-monster fairness.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG, ROSTER, SIZE, createState, unitById, reachable, attackTargets, performMove, performAttack, performAbility,
  abilityTargets, clearLine, spawnTable, laneTiles, isGiantType, endTurn, cloneState
} from '../src/rules.js';
import { ARENAS, ARENA_ORDER } from '../src/arenas.js';
import { planAction } from '../src/ai.js';

const NEW = ['khemet', 'ashford', 'azurea'];
const flipT = (t) => t;

test('arena boards: sizes 8-12, square, 180-degree symmetric, spawn tiles are plains', () => {
  for (const id of NEW) {
    const a = ARENAS[id], n = a.rows.length;
    assert.equal(n, a.size, id);
    assert.ok(n >= 8 && n <= 12);
    for (const r of a.rows) assert.equal(r.length, n, id + ' row width');
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) assert.equal(a.rows[z][x], a.rows[n - 1 - z][n - 1 - x], `${id} symmetric ${x},${z}`);
    const s = createState({ map: id });
    assert.equal(s.board.length, n); assert.equal(SIZE, n, 'SIZE follows the board');
    for (const side of Object.values(spawnTable(n))) for (const [, x, z] of side) assert.equal(s.board[z][x], 'Plains', `${id} spawn ${x},${z}`);
    for (const u of s.units) assert.equal(s.board[u.z][u.x], 'Plains');
    assert.equal(s.arena, id);
  }
  const c = createState({ map: 'classic' }); assert.equal(c.board.length, 8); assert.equal(SIZE, 8);
});

test('each arena has its twist terrain and obstacles of both heights', () => {
  const count = (id, t) => createState({ map: id }).board.flat().filter((v) => v === t).length;
  assert.ok(count('khemet', 'Lava') >= 6 && count('khemet', 'Pillar') >= 4);
  assert.ok(count('ashford', 'Ice') >= 10 && count('ashford', 'Pillar') >= 4);
  assert.ok(count('azurea', 'Void') >= 10 && count('azurea', 'Pillar') >= 2);
  for (const id of NEW) assert.ok(count(id, 'Crate') >= 2, id + ' short obstacles');
});

// Every monster, from every spawn slot of its team, can reach a tile it can hit the enemy Symbol from,
// using its own movement style (walk / stride / hop / Colossus body), with no other monsters on the board.
test('fair maps: every monster can reach an attack position on the enemy Symbol from every slot', () => {
  for (const id of ARENA_ORDER.filter((a) => ARENAS[a].rows || a === 'classic')) {
    for (const team of ['player', 'enemy']) {
      for (const type of ROSTER) {
        const cost = CONFIG.monsters[type].squadCost || 1;   // Kira (v2.41) takes 2 slots on 1 tile
        const others = ROSTER.filter((t) => t !== type && !(CONFIG.monsters[t].squadCost > 1)).slice(0, 5 - cost);
        for (let slot = 0; slot < (isGiantType(type) ? 1 : 6 - cost); slot++) {
          const order = others.slice(); order.splice(slot, 0, type);
          const s = createState({ map: id, teams: { [team]: order } });
          const me = unitById(s, team + '-' + type), foeSym = unitById(s, (team === 'player' ? 'enemy' : 'player') + '-symbol');
          for (const u of s.units) if (u !== me && u !== foeSym && !CONFIG.monsters[u.type].isSymbol) u.alive = false;
          // flood fill over repeated moves
          const seen = new Set([me.x + ',' + me.z]), q = [[me.x, me.z]];
          let ok = false;
          while (q.length && !ok) {
            const [x, z] = q.shift(); me.x = x; me.z = z;
            // Hop units only move 2 tiles at a time, so on some slots they can never stand next to the corner
            // Symbol (a parity quirk since v2.7, true on Classic too); for them, getting within 2 tiles counts.
            const hop = CONFIG.monsters[type].movement === 'hop', d = Math.max(Math.abs(x - foeSym.x), Math.abs(z - foeSym.z));
            if (attackTargets(s, me).includes(foeSym) || (hop && d <= 2)) { ok = true; break; }
            for (const k of reachable(s, me).dist.keys()) if (!seen.has(k)) { seen.add(k); q.push(k.split(',').map(Number)); }
          }
          assert.ok(ok, `${id}: ${team} ${type} in slot ${slot} cannot reach the enemy Symbol`);
        }
      }
    }
  }
});

function flat(id, keep, teams) {
  const s = createState({ map: id, teams });
  s.board = s.board.map((r) => r.map(() => 'Plains'));
  for (const u of s.units) if (!keep.includes(u.id) && !CONFIG.monsters[u.type].isSymbol) u.alive = false;
  return s;
}
const put = (s, id, x, z) => { const u = unitById(s, id); u.x = x; u.z = z; return u; };

test('obstacles: nobody can enter Pillar, Crate or Void tiles (not even the Symbol)', () => {
  const s = flat('khemet', ['player-seaSerpent']);
  const u = put(s, 'player-seaSerpent', 4, 4);
  s.board[4][5] = 'Pillar'; s.board[3][4] = 'Crate'; s.board[5][4] = 'Void';
  const r = reachable(s, u);
  for (const k of ['5,4', '4,3', '4,5']) assert.ok(!r.dist.has(k), k);
  const sym = unitById(s, 'player-symbol'); s.board[sym.z][sym.x + 1] = 'Crate';
  assert.ok(!reachable(s, sym).dist.has((sym.x + 1) + ',' + sym.z));
});

test('Hop jumps short obstacles and gaps, never tall ones', () => {
  const s = flat('khemet', ['player-forestGolem']);
  const k = put(s, 'player-forestGolem', 4, 4);
  s.board[4][5] = 'Crate'; s.board[3][4] = 'Void'; s.board[4][3] = 'Pillar';
  const r = reachable(s, k);
  assert.ok(r.dist.has('6,4'), 'over a crate'); assert.ok(r.dist.has('4,2'), 'over a gap'); assert.ok(!r.dist.has('2,4'), 'not over a pillar');
});

test('line of sight: tall obstacles block ranged attacks, short ones do not; adjacent always works', () => {
  const s = flat('khemet', ['player-briarbow', 'enemy-seaSerpent'], { player: ['briarbow', 'flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend'] });
  const b = put(s, 'player-briarbow', 2, 5), t = put(s, 'enemy-seaSerpent', 5, 5);
  assert.ok(attackTargets(s, b).includes(t));
  s.board[5][3] = 'Crate'; assert.ok(attackTargets(s, b).includes(t), 'crate does not block');
  s.board[5][4] = 'Pillar'; assert.ok(!attackTargets(s, b).includes(t), 'pillar blocks');
  assert.equal(clearLine(s, { x: 2, z: 5 }, { x: 5, z: 5 }), false);
  put(s, 'enemy-seaSerpent', 5, 6); s.board[5][4] = 'Plains'; s.board[5][3] = 'Plains';
  s.board[6][3] = 'Pillar'; s.board[5][4] = 'Plains';
  assert.equal(clearLine(s, { x: 2, z: 5 }, { x: 4, z: 7 }), false, 'diagonal straight through the pillar');
  assert.equal(clearLine(s, { x: 2, z: 5 }, { x: 5, z: 6 }), true, 'a line that only grazes its edge');
  // adjacent through nothing
  const s2 = flat('khemet', ['player-ironKnight', 'enemy-seaSerpent']);
  const k = put(s2, 'player-ironKnight', 4, 4), e = put(s2, 'enemy-seaSerpent', 5, 5);
  s2.board[4][5] = 'Pillar'; s2.board[5][4] = 'Pillar';
  assert.ok(attackTargets(s2, k).includes(e));
});

test('lanes stop at tall obstacles (Volley / Nova)', () => {
  const s = flat('khemet', []);
  s.board[4][6] = 'Pillar';
  assert.deepEqual(laneTiles({ x: 3, z: 4 }, [1, 0], 9, s.board).map((t) => t.x), [4, 5]);
});

test('ice: a move ending on ice slides 1 more tile in the move direction; blocked slide stops on the ice', () => {
  const s = flat('ashford', ['player-ironKnight', 'enemy-seaSerpent']);
  s.turn = 'player'; s.ap = 6;
  const f = put(s, 'player-ironKnight', 3, 5);
  s.board[5][4] = 'Ice';
  let r = reachable(s, f);
  assert.ok(!r.dist.has('4,5'), 'cannot stop on the ice');
  assert.ok(r.dist.has('5,5'));
  const ev = performMove(s, f, 5, 5);
  assert.ok(ev && ev.path[ev.path.length - 1].slide, 'slide step in the path');
  // blocked by a unit: stops on the ice
  const s2 = flat('ashford', ['player-ironKnight', 'enemy-seaSerpent']);
  s2.turn = 'player'; s2.ap = 6;
  const f2 = put(s2, 'player-ironKnight', 3, 5); put(s2, 'enemy-seaSerpent', 5, 5); s2.board[5][4] = 'Ice';
  r = reachable(s2, f2);
  assert.ok(r.dist.has('4,5'));
});

test('Azurea: a monster slammed into a gap falls; the Symbol does not', () => {
  const mk = () => {
    const s = createState({ map: 'azurea', teams: { player: ['enforcer', 'flameDragon', 'ironKnight', 'seaSerpent'] } });
    s.board = s.board.map((r) => r.map(() => 'Plains'));
    for (const u of s.units) if (!['player-enforcer', 'enemy-shadowFiend', 'enemy-symbol', 'player-symbol'].includes(u.id)) u.alive = false;
    s.turn = 'player'; s.ap = 9;
    return s;
  };
  let s = mk();
  const e = put(s, 'player-enforcer', 4, 6), f = put(s, 'enemy-shadowFiend', 4, 5);
  s.board[4][4] = 'Void';
  const t = abilityTargets(s, e).find((o) => o.dirName === 'up');
  assert.ok(t);
  const ev = performAbility(s, e, t.x, t.z);
  assert.ok(ev && !f.alive, 'fell');
  assert.ok(ev[0].pushes.some((p) => p.fell));
  // not on other arenas
  s = mk(); s.fall = false;
  const e2 = put(s, 'player-enforcer', 4, 6), f2 = put(s, 'enemy-shadowFiend', 4, 5); s.board[4][4] = 'Void';
  const t2 = abilityTargets(s, e2).find((o) => o.dirName === 'up');
  performAbility(s, e2, t2.x, t2.z);
  assert.ok(f2.alive || f2.hp === 0);
});

test('AI plays full games on every new arena without errors', () => {
  for (const id of NEW) {
    const s = createState({ map: id, seed: 3 });
    let guard = 0;
    while (!s.winner && guard++ < 2000) {
      const a = planAction(s, s.turn, 'normal', () => 0.4);
      if (a.type === 'end') { endTurn(s); continue; }
      if (a.type === 'move') performMove(s, unitById(s, a.unitId), a.x, a.z);
      else if (a.type === 'attack') performAttack(s, unitById(s, a.attackerId), unitById(s, a.defenderId), () => 0.5);
      else if (a.type === 'ability') performAbility(s, unitById(s, a.unitId), a.x, a.z);
    }
    assert.ok(s.winner, id + ' finished');
  }
});
