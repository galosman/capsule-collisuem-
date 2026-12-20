// v2.35 gamepad helpers (pure parts of src/gamepad.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { deadzone, dirOf, makeRepeater, pickDir, DEADZONE, REPEAT } from '../src/gamepad.js';

test('deadzone kills drift and rescales the rest', () => {
  assert.deepEqual(deadzone(0.15, -0.1), { x: 0, y: 0 });
  assert.equal(DEADZONE, 0.22);
  const e = deadzone(0.23, 0); assert.ok(e.x > 0 && e.x < 0.05);
  const f = deadzone(1, 0); assert.ok(Math.abs(f.x - 1) < 1e-9);
});
test('dirOf picks the dominant axis', () => {
  assert.equal(dirOf(0, 0), null);
  assert.equal(dirOf(0.9, 0.2), 'right');
  assert.equal(dirOf(-0.2, -0.8), 'up');
  assert.equal(dirOf(0, 0.6), 'down');
});
test('repeater: first press, then after the first delay, then every 160 ms', () => {
  const r = makeRepeater();
  assert.equal(r('up', 0), 'up');
  assert.equal(r('up', 100), null);
  assert.equal(r('up', REPEAT.first), 'up');
  assert.equal(r('up', REPEAT.first + 100), null);
  assert.equal(r('up', REPEAT.first + REPEAT.every), 'up');
  assert.equal(r(null, 999), null);
  assert.equal(r('up', 1000), 'up');
  assert.equal(r('left', 1010), 'left');
});
test('pickDir prefers straight ahead over sideways', () => {
  const c = [{ x: 100, y: 0, n: 'right' }, { x: 0, y: 100, n: 'down' }, { x: 60, y: 90, n: 'diag' }, { x: 0, y: -50, n: 'up' }];
  assert.equal(pickDir({ x: 0, y: 0 }, c, 'down').n, 'down');
  assert.equal(pickDir({ x: 0, y: 0 }, c, 'up').n, 'up');
  assert.equal(pickDir({ x: 0, y: 0 }, c, 'left'), null);
});
