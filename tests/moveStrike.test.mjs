// v2.255 Move & Strike: which enemies can be hit after a walk, and which tile the first tap suggests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState, cloneState, unitById, performMove, performAttack, canAttack, movableTiles, cfgOf, chebyshev } from '../src/rules.js';
import { strikeReach, afterWalk, bestSpot } from '../src/moveStrike.js';

const field = (mine, foe, gap) => {
  const s = createState({ first: 'player', teams: { player: [mine, 'forestGolem', 'seaSerpent', 'shadowFiend', 'flameDragon'].filter((t, i, a) => a.indexOf(t) === i).slice(0, 5) } });
  for (const row of s.board) for (let i = 0; i < row.length; i++) if (typeof row[i] === 'string') row[i] = 'Plains'; else row[i].type = 'Plains';
  const a = s.units.find((u) => u.team === 'player' && u.type === mine), d = s.units.find((u) => u.team === 'enemy' && u.type === foe);
  for (const u of s.units) if (u !== a && u !== d && !cfgOf(u).isSymbol) { u.alive = false; u.hp = 0; }
  a.x = 3; a.z = 4; d.x = 3; d.z = 4 - gap; s.ap = 6; return { s, a, d };
};
const same = (s, f) => { const was = JSON.stringify(s); f(); assert.equal(JSON.stringify(s), was, 'looking changes nothing'); };

test('every tile offered really allows the walk and the blow', () => {
  for (const [mine, gap] of [['ironKnight', 2], ['shadowFiend', 3], ['flameDragon', 3], ['forestGolem', 3]]) {
    const { s, a, d } = field(mine, 'flameDragon', gap);
    same(s, () => {
      const list = strikeReach(s, a).get(d.id); assert.ok(list && list.length, mine);
      for (const m of list) { const c = cloneState(s), u = unitById(c, a.id), t = unitById(c, d.id); assert.ok(performMove(c, u, m.x, m.z)); assert.ok(canAttack(c, u, t)); assert.ok(performAttack(c, u, t, () => 0.99)); }
      const best = bestSpot(s, a, d.id, list); assert.ok(list.includes(best)); assert.ok(afterWalk(s, a, d.id, best.x, best.z));
    });
  }
});
test('no AP for both, nobody is offered', () => { const { s, a, d } = field('ironKnight', 'flameDragon', 2); s.ap = 2; assert.equal(strikeReach(s, a).has(d.id), false); });
test('a hidden enemy is never given away', () => {
  const { s, a, d } = field('flameDragon', 'shadowFiend', 3); assert.ok(strikeReach(s, a).has(d.id));
  d.stealth = true; assert.equal(strikeReach(s, a).has(d.id), false);
});
test('a shooter keeps its distance', () => {
  const { s, a, d } = field('flameDragon', 'ironKnight', 3), list = strikeReach(s, a).get(d.id), m = bestSpot(s, a, d.id, list);
  assert.equal(chebyshev({ ...a, x: m.x, z: m.z }, d), cfgOf(a).range); assert.equal(m.cost, Math.min(...list.map((q) => q.cost)));
});
test('it does not stop on a tile a boss is about to hit when another one works', () => {
  const { s, a, d } = field('flameDragon', 'ironKnight', 3), list = strikeReach(s, a).get(d.id), first = bestSpot(s, a, d.id, list);
  s.tell = { by: d.id, tiles: [{ x: first.x, z: first.z }] }; const next = bestSpot(s, a, d.id, list); assert.ok(next.x !== first.x || next.z !== first.z);
  assert.ok(movableTiles(s, a).some((m) => m.x === next.x && m.z === next.z));
});
