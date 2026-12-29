// v2.203 flyers over water (Justin 2026-12-29): they may stop there for one turn, then they have to land and are Tired.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, reachable, performMove, endTurn, movableTiles, attackTargets, canAttack, cfgOf, key, unitById, terrainAt, overWater, mustLand, tired, landSpot, standsOn, CONFIG, mulberry32 } from '../src/rules.js';
import { planAction } from '../src/ai.js';

// A lake (columns 3 to 5) in an open field, only the named pieces and both bases on it.
function lake(keep = ['player-flameDragon'], wide = [3, 4, 5]) {
  const s = createState({ map: 'classic', teams: { player: ['flameDragon', 'valkyrie', 'ironKnight', 'seaSerpent', 'shadowFiend'], enemy: ['ironKnight', 'flameDragon', 'seaSerpent', 'shadowFiend', 'forestGolem'] } });
  s.board = s.board.map((r) => r.map((_, x) => (wide.includes(x) ? 'Water' : 'Plains')));
  for (const u of s.units) if (!cfgOf(u).isSymbol && !keep.includes(u.id) && u.id !== 'enemy-ironKnight') u.alive = false;
  const put = (id, x, z) => { const u = unitById(s, id); u.x = x; u.z = z; return u; };
  put('enemy-ironKnight', 7, 0);
  return { s, put };
}
const round = (s) => { const a = endTurn(s), b = endTurn(s); return a.concat(b); };

test('a flyer may end its move over water, everybody else still can not', () => {
  const { s, put } = lake(['player-flameDragon', 'player-shadowFiend']);
  const d = put('player-flameDragon', 2, 4), f = put('player-shadowFiend', 2, 6);
  assert.equal(reachable(s, d).dist.get(key(3, 4)), 2);
  assert.ok(!reachable(s, f).dist.has(key(3, 6)));
  assert.ok(performMove(s, d, 3, 4)); assert.ok(overWater(s, d) && !mustLand(s, d));
});

test('back on land by the next turn: nothing happens', () => {
  const { s, put } = lake(); const d = put('player-flameDragon', 2, 4); performMove(s, d, 3, 4);
  let ev = round(s); assert.ok(!ev.some((e) => e.type === 'land')); assert.equal(d.x, 3); assert.ok(mustLand(s, d));
  assert.ok(performMove(s, d, 2, 4)); ev = round(s);
  assert.ok(!ev.some((e) => e.type === 'land') && !tired(d) && !d.hover); assert.ok(movableTiles(s, d).length);
});

test('still up there: it drops onto the nearest free land, can not walk for one turn, but can fight', () => {
  const { s, put } = lake(['player-flameDragon', 'player-valkyrie']); const d = put('player-flameDragon', 2, 4); put('player-valkyrie', 2, 4).x = 0; performMove(s, d, 3, 4);
  round(s);
  const spot = landSpot(s, d), ev = endTurn(s).find((e) => e.type === 'land');
  assert.deepEqual({ ...ev, team: undefined }, { type: 'land', why: 'hover', unitId: d.id, team: undefined, from: { x: 3, z: 4 }, to: spot });
  assert.equal(d.x, 2); assert.equal(terrainAt(s, d.x, d.z), 'Plains'); assert.ok(tired(d)); assert.equal(cfgOf(d).move, 0, 'the other side can see it');
  endTurn(s); assert.equal(s.turn, 'player'); assert.ok(tired(d)); assert.equal(movableTiles(s, d).length, 0); assert.equal(performMove(s, d, d.x - 1, d.z), null);
  const k = put('enemy-ironKnight', d.x - 1, d.z); assert.ok(attackTargets(s, d).includes(k) && canAttack(s, d, k));
  put('enemy-ironKnight', 7, 0); round(s); assert.ok(!tired(d) && movableTiles(s, d).length > 0, 'rested after one turn');
});

test('from water to water, or touching land in between, does not buy a second turn', () => {
  const { s, put } = lake(); const d = put('player-flameDragon', 2, 4); performMove(s, d, 3, 4); round(s);
  assert.ok(performMove(s, d, 2, 4)); assert.ok(performMove(s, d, 3, 4));
  assert.ok(endTurn(s).some((e) => e.type === 'land')); assert.ok(tired(d));
});

test('the same for the enemy side', () => {
  const { s, put } = lake(['enemy-flameDragon']); const d = put('enemy-flameDragon', 6, 4); endTurn(s);
  assert.ok(performMove(s, d, 5, 4)); endTurn(s); endTurn(s); assert.ok(mustLand(s, d));
  assert.ok(endTurn(s).some((e) => e.type === 'land' && e.unitId === d.id)); assert.ok(tired(d));
  endTurn(s); assert.equal(s.turn, 'enemy'); assert.ok(tired(d)); assert.equal(movableTiles(s, d).length, 0); endTurn(s); assert.ok(!tired(d));
});

test('the landing place: free, solid, not lava if there is a choice; nowhere to go = it stays up', () => {
  const { s, put } = lake(['player-valkyrie', 'player-shadowFiend']); const v = put('player-valkyrie', 3, 4);
  assert.deepEqual(landSpot(s, v), { x: 2, z: 4 });
  put('player-shadowFiend', 2, 4); assert.equal(landSpot(s, v).x, 2); assert.notEqual(landSpot(s, v).z, 4);
  s.board[3][2] = 'Lava'; assert.deepEqual(landSpot(s, v), { x: 2, z: 5 });
  s.board = s.board.map((r) => r.map(() => 'Water')); assert.equal(landSpot(s, v), null);
  v.hover = 1; assert.ok(!endTurn(s).some((e) => e.type === 'land')); assert.ok(!tired(v));
});

test('borrowed wings: gone over water = down and Tired; water people never count as hovering', () => {
  const { s, put } = lake(['player-shadowFiend', 'player-seaSerpent']); const f = put('player-shadowFiend', 2, 4), w = put('player-seaSerpent', 4, 2);
  f.wings = { by: 'player', turns: 1 }; w.wings = { by: 'player', turns: 3 };
  assert.ok(performMove(s, f, 3, 4)); const ev = endTurn(s).filter((e) => e.type === 'land');
  assert.equal(ev.length, 1); assert.equal(ev[0].unitId, f.id); assert.equal(ev[0].why, 'wings'); assert.ok(tired(f) && !w.hover && !tired(w));
});

test('nobody is put down over water at the start or from the bench', () => {
  for (const type of ['flameDragon', 'valkyrie']) { assert.ok(!standsOn({ type }, 'Water')); assert.ok(standsOn({ type }, 'Plains')); }
  assert.ok(standsOn({ type: 'seaSerpent' }, 'Water')); assert.equal(CONFIG.hoverTurns, 2);
});

test('the computer brings its flyer back to land instead of letting it drop', () => {
  let back = 0;
  for (let i = 0; i < 12; i++) {
    const { s, put } = lake(['enemy-flameDragon', 'player-flameDragon'], [3, 4]); put('player-flameDragon', 0, 7); const d = put('enemy-flameDragon', 4, 1 + (i % 6)); endTurn(s); d.hover = 1;
    const rng = mulberry32(i); let g = 0;
    while (s.turn === 'enemy' && g++ < 20) { const a = planAction(s, 'enemy', 'normal', rng); if (a.type === 'move') performMove(s, unitById(s, a.unitId), a.x, a.z); else break; }
    if (!overWater(s, d)) back++;
  }
  assert.equal(back, 12);
});
