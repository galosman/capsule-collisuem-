import test from 'node:test';
import assert from 'node:assert/strict';
import { createBattleLog } from '../src/battleLog.js';

const texts = (l, f) => l.visible(f).map((r) => r.html);

test('deferred rows land after the line they belong to', () => {
  const l = createBattleLog();
  l.defer('Golem is knocked out', 'e', 'ko');
  assert.deepEqual(texts(l), []);
  l.add('Knight hits Golem', 'p');
  assert.deepEqual(texts(l), ['Knight hits Golem', 'Golem is knocked out']);
});

test('speech during a hit does not push the KO above its hit', () => {
  const l = createBattleLog();
  l.defer('Golem is knocked out', 'e', 'ko'); l.add('Cleo: Kneel.', 'p', 'say'); l.add('Knight hits Golem', 'p');
  assert.deepEqual(texts(l), ['Knight hits Golem', 'Golem is knocked out', 'Cleo: Kneel.']);
});

test('a new turn writes held rows under the old turn', () => {
  const l = createBattleLog();
  l.turn(1, 'player'); l.defer('late', 'p'); l.turn(1, 'enemy');
  assert.deepEqual(texts(l), ['TURN 1 · YOU', 'late', 'TURN 1 · ENEMY']);
});

test('undo takes back exactly the undone moves', () => {
  const l = createBattleLog();
  const m0 = l.mark(); l.add('move 1'); const m1 = l.mark(); l.add('move 2');
  l.rewind(m1); assert.deepEqual(texts(l), ['move 1']);
  l.rewind(m0); assert.deepEqual(texts(l), []);
});

test('filters keep only turns with something in them', () => {
  const l = createBattleLog();
  l.turn(1, 'player'); l.add('mine', 'p'); l.turn(1, 'enemy'); l.add('theirs', 'e'); l.add('fallen', 'p', 'ko');
  assert.deepEqual(texts(l, 'p'), ['TURN 1 · YOU', 'mine', 'TURN 1 · ENEMY', 'fallen']);
  assert.deepEqual(texts(l, 'ko'), ['TURN 1 · ENEMY', 'fallen']);
  l.clear(); assert.deepEqual(texts(l), []);
});
