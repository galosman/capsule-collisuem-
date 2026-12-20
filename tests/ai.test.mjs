import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, mulberry32, unitById, terrainAt, performMove } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { playAiTurn, playRandomTurn, playGame, assertInvariants } from './helpers.mjs';

const flat = () => { const s = createState(); s.board = s.board.map((r) => r.map(() => 'Plains')); return s; };

test('AI goes for the win when the enemy Symbol can be killed', () => {
  const s = flat();
  s.turn = 'enemy';
  const dragon = unitById(s, 'enemy-flameDragon'); dragon.x = 1; dragon.z = 5;
  const sym = unitById(s, 'player-symbol'); sym.hp = 3;
  const a = planAction(s, 'enemy', 'normal', mulberry32(1));
  assert.equal(a.type, 'attack');
  assert.equal(a.defenderId, 'player-symbol');
});

test('AI never walks its Symbol around unless it is standing in lava', () => {
  for (const level of ['easy', 'normal', 'hard']) {
    for (let seed = 0; seed < 5; seed++) {
      const s = createState({ map: 'random', seed });
      s.turn = 'enemy';
      const rng = mulberry32(seed);
      for (let i = 0; i < 10; i++) {
        const a = planAction(s, 'enemy', level, rng);
        assert.ok(!(a.type === 'move' && a.unitId === 'enemy-symbol'));
        if (a.type === 'end') break;
        if (a.type === 'move') performMove(s, unitById(s, a.unitId), a.x, a.z);
        else break;
      }
    }
  }
});

test('AI ends its turn when the match is over or it has no AP', () => {
  const s = createState(); s.turn = 'enemy'; s.ap = 0;
  assert.equal(planAction(s, 'enemy').type, 'end');
  s.ap = 6; s.winner = 'player';
  assert.equal(planAction(s, 'enemy').type, 'end');
  const t = createState();
  assert.equal(planAction(t, 'enemy').type, 'end', 'not its turn');
});

test('full AI-vs-AI matches terminate legally on both maps and all levels', () => {
  for (const map of ['classic', 'random']) {
    for (const level of ['easy', 'normal', 'hard']) {
      for (let i = 0; i < 6; i++) {
        const rng = mulberry32(50 + i);
        const s = createState({ map, seed: 200 + i });
        playGame(s, { player: (st) => playAiTurn(st, 'player', level, rng), enemy: (st) => playAiTurn(st, 'enemy', level, rng) });
        assert.ok(s.winner, `${map}/${level}/${i} produced no result`);
        assertInvariants(s);
      }
    }
  }
});

test('Normal AI beats a random-moving opponent almost every time', () => {
  let wins = 0;
  const N = 20;
  for (let i = 0; i < N; i++) {
    const rng = mulberry32(900 + i);
    const s = createState({ map: i % 2 ? 'random' : 'classic', seed: 40 + i });
    playGame(s, { player: (st) => playRandomTurn(st, 'player', rng), enemy: (st) => playAiTurn(st, 'enemy', 'normal', rng) });
    if (s.winner === 'enemy') wins++;
  }
  assert.ok(wins >= 18, 'AI won only ' + wins + '/' + N);
});

// Normal is only a little stronger than Easy until the old counter penalty in ai.js attackScore is fixed
// (see CLAUDE.md Pending): ~55% before Root Breaker (v2.12.1), ~52% after. This guards against Normal getting worse.
test('Normal AI at least matches Easy AI over many games', () => {
  let normalWins = 0, games = 0;
  for (let i = 0; i < 60; i++) {
    const rng = mulberry32(2000 + i);
    const s = createState({ map: 'classic' });
    const normalIsPlayer = i % 2 === 0;
    playGame(s, {
      player: (st) => playAiTurn(st, 'player', normalIsPlayer ? 'normal' : 'easy', rng),
      enemy: (st) => playAiTurn(st, 'enemy', normalIsPlayer ? 'easy' : 'normal', rng)
    });
    games++;
    if ((s.winner === 'player') === normalIsPlayer) normalWins++;
  }
  assert.ok(normalWins / games >= 0.5, 'normal won ' + normalWins + '/' + games);
  assert.ok(terrainAt(createState(), 0, 7));
});
