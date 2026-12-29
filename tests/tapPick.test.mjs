import test from 'node:test'; import assert from 'node:assert/strict';
import { chooseTap, landing, TAP } from '../src/tapPick.js';
const tile = { x: 2, z: 3, use: true, d: 10 };
test('a usable tile wins over a bystander whose body only covers it', () => {
  assert.deepEqual(chooseTap({ tile, units: [{ id: 'b', d: 12 }] }), { x: 2, z: 3 });
  assert.deepEqual(chooseTap({ tile, units: [{ id: 'b', d: 4 }] }), { unitId: 'b' }, 'clearly on their chest = them');
  assert.deepEqual(chooseTap({ tile, units: [{ id: 'me', d: 0, self: true }] }), { x: 2, z: 3 }, 'the picked piece never blocks');
});
test('somebody you can hit counts in full, and beats a bystander', () => {
  assert.deepEqual(chooseTap({ tile, units: [{ id: 'foe', d: 9, want: true }] }), { unitId: 'foe' });
  assert.deepEqual(chooseTap({ tile: { ...tile, use: false }, units: [{ id: 'b', d: 1 }, { id: 'foe', d: 20, want: true }] }), { unitId: 'foe' });
});
test('a near miss snaps to a useful spot, a far one does not', () => {
  const spots = [{ tile: { x: 1, z: 1 }, px: 100, py: 100, r: 10 }, { id: 'foe', px: 200, py: 100, r: 10 }];
  assert.deepEqual(chooseTap({ spots, x: 100 + TAP.near - 2, y: 100 }), { x: 1, z: 1 });
  assert.deepEqual(chooseTap({ spots, x: 190, y: 100 }), { unitId: 'foe' });
  assert.equal(chooseTap({ spots, x: 150, y: 100 }), null);
  assert.deepEqual(chooseTap({ tile: { x: 5, z: 5, use: false }, spots, x: 150, y: 100 }), { x: 5, z: 5 });
});
test('a 2-slot character lands with either half, and either tile of the picked place confirms', () => {
  const foot = [{ x: 0, z: 0 }, { x: 1, z: 0 }], can = (x, z) => x === 2 && z === 5;
  assert.deepEqual(landing(foot, 2, 5, can), { x: 2, z: 5 }); assert.deepEqual(landing(foot, 3, 5, can), { x: 2, z: 5 });
  assert.equal(landing(foot, 4, 5, can), null);
  assert.deepEqual(landing(foot, 3, 5, () => true, { x: 2, z: 5 }), { x: 2, z: 5 });
});
