import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, endTurn, cloneState, mulberry32, randomTeam, unitById, CONFIG } from '../src/rules.js';
import { WIN_MODES, readyModes, heldBy, addScore, holdersOf } from '../src/objectives.js';
import { planAction } from '../src/ai.js';
import { applyAction, assertInvariants } from './helpers.mjs';

// A stand-in mode, only for these tests: a 2x2 spot in the middle, one point per own turn you end holding it alone.
const mid = (n) => { const a = n / 2 - 1; return [[a, a], [a + 1, a], [a, a + 1], [a + 1, a + 1]].map(([x, z]) => ({ x, z })); };
WIN_MODES.test = {
  name: 'Test', short: 'TEST', ready: false,
  setup: (s) => ({ need: 3, spots: [{ id: 'mid', tiles: mid(s.board.length) }] }),
  turn: (s, ended) => { if (heldBy(s, s.win.spots[0]) !== ended) return []; addScore(s, ended, 1); return [{ type: 'objective', team: ended, text: 'point' }]; },
  goals: (s) => s.win.spots.map((p) => ({ tiles: p.tiles, w: 8 })),
  chip: (s) => s.win.score.player + ' : ' + s.win.score.enemy
};
const put = (s, u, x, z) => { u.x = x; u.z = z; };
const fresh = (o = {}) => createState({ map: 'classic', seed: 3, win: 'test', ...o });

test('a normal duel carries no objective, and an unknown mode is ignored', () => {
  assert.equal(createState({ map: 'classic' }).win, undefined);
  assert.equal(createState({ map: 'classic', win: 'nope' }).win, undefined);
  assert.ok(!readyModes().includes('test'));
});

test('holding: fighters count, the base does not, both sides = contested', () => {
  const s = fresh(), sp = s.win.spots[0], t = sp.tiles, me = s.units.filter((u) => u.team === 'player'), foe = s.units.filter((u) => u.team === 'enemy');
  assert.equal(heldBy(s, sp), null);
  put(s, me.find((u) => u.type === 'symbol'), t[0].x, t[0].z); assert.equal(heldBy(s, sp), null);
  put(s, me.find((u) => u.type !== 'symbol'), t[1].x, t[1].z); assert.equal(heldBy(s, sp), 'player'); assert.equal(holdersOf(s, sp, 'player').length, 1);
  put(s, foe.find((u) => u.type !== 'symbol'), t[2].x, t[2].z); assert.equal(heldBy(s, sp), 'both');
});

test('points at the end of a turn win the fight, and Undo copies them', () => {
  const s = fresh(), t = s.win.spots[0].tiles; put(s, s.units.find((u) => u.team === 'player' && u.type !== 'symbol'), t[0].x, t[0].z);
  for (let i = 0; i < 2; i++) { assert.ok(endTurn(s).some((e) => e.type === 'objective')); assert.equal(s.winner, null); assert.ok(!endTurn(s).some((e) => e.type === 'objective')); }
  assert.deepEqual(cloneState(s).win, s.win);
  endTurn(s); assert.equal(s.winner, 'player'); assert.equal(s.winReason, 'objective');
});

test('killing the base still wins in an objective mode', () => {
  const s = fresh(); assert.equal(s.winner, null); s.turn = 'player';
  for (const u of s.units) if (u.team === 'enemy' && u.type !== 'symbol') { u.hp = 1; }
  const last = s.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol'); for (const u of last.slice(1)) { u.hp = 0; u.alive = false; }
  const a = unitById(s, 'player-ironKnight'); put(s, a, last[0].x, last[0].z + 1);
  applyAction(s, { type: 'attack', attackerId: a.id, defenderId: last[0].id }, () => 0.5);
  assert.equal(s.winner, 'player'); assert.equal(s.winReason, 'wipeout');
});

function play(seed, map, brains) {
  const rng = mulberry32(seed), s = createState({ map, seed, win: 'test', teams: { player: randomTeam(5, rng), enemy: randomTeam(5, rng) } });
  s.win.need = 6; let k = 0;
  while (!s.winner && k++ < 120) {
    let g = 0; const t = s.turn, win = s.win;
    while (!s.winner && s.turn === t && g++ < 80) {
      if (!brains[t]) delete s.win;          // this side only knows the duel
      const a = planAction(s, t, 'normal', rng); s.win = win;
      if (!applyAction(s, a, rng)) break; assertInvariants(s);
    }
    if (!s.winner) endTurn(s);
  }
  return s;
}
test('the computer player plays for the objective: it beats one that only fights', () => {
  let smart = 0, byGoal = 0, stall = 0; const N = 40, maps = ['classic', 'khemet', 'random', 'azurea'];
  for (let i = 0; i < N; i++) {
    const side = i % 2 ? 'player' : 'enemy', s = play(500 + i, maps[(i >> 1) % 4], { [side]: true });
    if (!s.winner) stall++; else if (s.winner === side) { smart++; if (s.winReason === 'objective') byGoal++; }
  }
  console.log(`goal-aware CPU wins ${smart}/${N}, ${byGoal} by the objective, stalls ${stall}`);
  assert.equal(stall, 0); assert.ok(smart >= N * 0.6, 'wins ' + smart); assert.ok(byGoal >= N * 0.3, 'by objective ' + byGoal);
});
