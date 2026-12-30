import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/quotaMode.js';
import { createState, endTurn, mulberry32, randomTeam, cloneState, livingUnits, symbolOf, cfgOf } from '../src/rules.js';
import { createForesight, thinksAhead, standing } from '../src/foresight.js';
import { applyAction, assertInvariants } from './helpers.mjs';

const fight = (seed, bigTurns = true) => { const rng = mulberry32(seed); return createState({ map: 'court14', seed, squad: 6, win: 'quota', bigTurns, winOpts: { overtime: true }, teams: { player: randomTeam(6, rng), enemy: randomTeam(6, rng) }, commanders: { player: 'kael', enemy: 'therma' } }); };

test('only with double AP, and never on Easy', () => {
  const big = fight(1), plain = fight(1, false);
  assert.ok(thinksAhead(big, 'normal') && thinksAhead(big, 'hard'));
  assert.ok(!thinksAhead(big, 'easy') && !thinksAhead(plain, 'hard'));
});

test('thinking never touches the real fight, and every action it picks is legal', () => {
  const s = fight(7), rng = mulberry32(3), mind = createForesight();
  for (let t = 0; t < 6 && !s.winner; t++) {
    for (let g = 0; g < 60 && !s.winner; g++) {
      const before = JSON.stringify(cloneState(s)), a = mind.next(s, s.turn, 'normal', rng);
      assert.equal(JSON.stringify(s), before);
      if (!applyAction(s, a, rng)) break;
      assertInvariants(s);
    }
    if (!s.winner) endTurn(s);
  }
  assert.ok(s.turnNumber > 1);
});

test('thinking in small steps gives the same turn, and stops when the fight is gone', async () => {
  const s = fight(9), a = createForesight(), b = createForesight(); let pauses = 0;
  const one = a.next(s, 'player', 'normal', mulberry32(5)), two = await b.nextSoon(s, 'player', 'normal', mulberry32(5), null, async () => { pauses++; return true; });
  assert.deepEqual(two, one); assert.ok(pauses > 0);
  assert.deepEqual(await createForesight().nextSoon(s, 'player', 'normal', mulberry32(5), null, async () => false), { type: 'end' });
});

test('it takes a win that is there', () => {
  const s = fight(11), sym = symbolOf(s, 'enemy'), u = livingUnits(s, 'player').find((x) => !cfgOf(x).isSymbol && cfgOf(x).atk > 0);
  sym.hp = 1; const free = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => ({ x: sym.x + x, z: sym.z + z })).find((p) => p.x >= 0 && p.z >= 0 && p.x < s.board.length && p.z < s.board.length && !livingUnits(s).some((o) => o.x === p.x && o.z === p.z));
  u.x = free.x; u.z = free.z;
  const mind = createForesight(), rng = mulberry32(1);
  for (let g = 0; g < 40 && !s.winner; g++) if (!applyAction(s, mind.next(s, 'player', 'hard', rng), rng)) break;
  assert.equal(s.winner, 'player');
});

test('standing: people, health, commanders and the win % all count', () => {
  const s = fight(2); s.units = s.units.filter((u) => cfgOf(u).isSymbol || livingUnits(s, u.team).indexOf(u) < 4); const even = standing(s, 'player');
  s.win.score.player = 40; assert.ok(standing(s, 'player') > even && standing(s, 'enemy') < 0);
  s.win.score.player = 0; livingUnits(s, 'enemy')[1].hp -= 20; assert.ok(standing(s, 'player') > even);
  s.winner = 'enemy'; assert.equal(standing(s, 'player'), -1000);
});
