// v2.256 steam vents: maps that shift (vents.js + ventTurn in rules.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, endTurn, unitById, symbolOf, spawnTable, clearLine, reachable, cloneState, mulberry32, tilesOf, randomTeam } from '../src/rules.js';
import { ARENAS } from '../src/arenas.js';
import { VENTS, ventAt, ventChip } from '../src/vents.js';
import { planAction } from '../src/ai.js';
import { applyAction, assertInvariants } from './helpers.mjs';

const MAPS = Object.keys(ARENAS).filter((id) => ARENAS[id].vents);
const round = (s) => { endTurn(s); return [endTurn(s)].flat().find((e) => e.type === 'vents'); };
const hall = (o = {}) => createState({ map: 'steamHall', teams: { player: ['ironKnight', 'flameDragon', 'veiledSpy', 'compassScout', 'trayServant'] }, ...o });

test('vents lie on open floor, mirrored, away from the start tiles, and the two groups never overlap', () => {
  assert.deepEqual(MAPS.sort(), ['quickSteam', 'steamHall']);
  for (const id of MAPS) {
    const a = ARENAS[id], n = a.rows.length, starts = new Set(Object.values(spawnTable(n)).flat().map(([, x, z]) => x + ',' + z)), seen = new Set();
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) assert.equal(a.rows[z][x], a.rows[n - 1 - z][n - 1 - x], id);
    for (const set of a.vents) for (const [x, z] of set) {
      assert.equal(a.rows[z][x], '.', `${id} ${x},${z} is open floor`);
      assert.ok(set.some(([i, j]) => i === n - 1 - x && j === n - 1 - z), `${id} ${x},${z} mirrored`);
      assert.ok(!starts.has(x + ',' + z) && !seen.has(x + ',' + z), `${id} ${x},${z}`); seen.add(x + ',' + z);
    }
  }
});

test('the rhythm: glow for a round, steam for a round, then the other group', () => {
  const s = hall(), [a, b] = s.vents.sets, at = (l) => l.every((t) => s.board[t.z][t.x] === 'Steam');
  assert.equal(ventChip(s), 'STEAM VENTS');
  let ev = round(s); assert.equal(s.turnNumber, VENTS.first); assert.deepEqual(ev.warn, a); assert.ok(ventAt(s, a[0].x, a[0].z)); assert.equal(ventChip(s), 'STEAM NEXT TURN');
  ev = round(s); assert.deepEqual(ev.up, a); assert.ok(at(a)); assert.equal(s.vents.next, null);
  assert.ok(!clearLine(s, { x: 4, z: 3 }, { x: 4, z: 6 }), 'no shooting through'); assert.equal(ventChip(s), 'STEAM: NO WAY THROUGH');
  ev = round(s); assert.deepEqual(ev.down, a); assert.deepEqual(ev.warn, b); assert.equal(s.board.flat().filter((t) => t === 'Steam').length, 0);
  ev = round(s); assert.ok(at(b));
  ev = round(s); assert.deepEqual(ev.warn, a, 'and from the start again');
  assert.equal(createState({ map: 'khemet' }).vents, undefined, 'other maps never change');
});

test('whoever stays is pushed off and burnt a little, never to death; both sides have had a turn to leave', () => {
  const s = hall(); round(s); const [k, d] = ['player-ironKnight', 'player-flameDragon'].map((id) => unitById(s, id)), foe = s.units.find((u) => u.team === 'enemy' && u.type !== 'symbol');
  k.x = 4; k.z = 4; d.x = 5; d.z = 5; d.hp = 3; foe.x = 3; foe.z = 5; const hp = k.hp;
  const ev = round(s); assert.equal(ev.moved.length, 3);
  assert.equal(k.hp, hp - VENTS.dmg); assert.equal(d.hp, 1);
  for (const u of [k, d, foe]) assert.notEqual(s.board[u.z][u.x], 'Steam');
  assertInvariants(s);
  const c = hall(); round(c); const sym = symbolOf(c, 'player'); sym.x = 4; sym.z = 4; const full = sym.hp; round(c); assert.equal(sym.hp, full, 'a commander is only pushed'); assert.ok(sym.x !== 4 || sym.z !== 4);
});

test('a two-tile body moves as a whole, a built wall breaks', () => {
  const s = createState({ map: 'steamHall', teams: { player: ['enforcer', 'flameDragon', 'ironKnight', 'veiledSpy'] } }); round(s);
  const e = unitById(s, 'player-enforcer'); e.x = 3; e.z = 4;
  s.units.push({ id: 'w1', type: 'iceWall', team: 'player', x: 6, z: 5, hp: 24, alive: true, owner: 'x', life: 2, status: {} });
  const ev = round(s); assert.deepEqual(ev.broken, ['w1']); assert.ok(!unitById(s, 'w1') || !unitById(s, 'w1').alive);
  for (const t of tilesOf(e)) assert.notEqual(s.board[t.z][t.x], 'Steam');
});

test('nobody walks through steam, and the computer leaves glowing tiles', () => {
  const s = hall(); round(s); round(s); const k = unitById(s, 'player-ironKnight'); k.x = 4; k.z = 6 + 1; for (const key of reachable(s, k).dist.keys()) { const [x, z] = key.split(',').map(Number); assert.notEqual(s.board[z][x], 'Steam'); }
  let left = 0, n = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const rng = mulberry32(seed), g = createState({ map: 'steamHall', seed, teams: { player: randomTeam(5, rng), enemy: randomTeam(5, rng) } }); let burnt = 0, i = 0;
    while (!g.winner && i++ < 40) { let c = 0; const t = g.turn; while (!g.winner && g.turn === t && c++ < 40) if (!applyAction(g, planAction(g, t, 'normal', rng), rng)) break; else for (const u of g.units) if (u.alive) for (const p of tilesOf(u)) assert.notEqual(g.board[p.z][p.x], 'Steam', u.id); if (g.winner) break; if (g.turn === t) { const ev = [endTurn(g)].flat().find((e) => e.type === 'vents'); if (ev) { burnt += ev.moved.length; if (ev.up.length) n++; } } assertInvariants(g); JSON.parse(JSON.stringify(g)); }
    left += burnt; assert.ok(g.winner || i < 41, 'the fight ends');
  }
  console.log('eruptions', n, 'caught', left);
  assert.ok(left <= n * 1.2, `caught ${left} in ${n} eruptions`);
});
