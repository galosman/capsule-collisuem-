import test from 'node:test';
import assert from 'node:assert/strict';
import { framePoints, distForTile, closeTilePx } from '../src/closeCam.js';

const TS = 1.35, tanH = Math.tan(19 * Math.PI / 180), rad = (d) => d * Math.PI / 180;
const tile = (x, z, n) => { const cx = (x - (n - 1) / 2) * TS, cz = (z - (n - 1) / 2) * TS, h = TS / 2; return [[-h, -h], [h, -h], [-h, h], [h, h]].map(([a, b]) => ({ x: cx + a, y: 0, z: cz + b })); };
// project a point with the returned framing: pixels from the centre of the free area
function px(p, g, v) {
  const o = [Math.sin(v.theta) * Math.sin(v.phi), Math.cos(v.phi), Math.cos(v.theta) * Math.sin(v.phi)], r = [Math.cos(v.theta), 0, -Math.sin(v.theta)];
  const u = [-Math.sin(v.theta) * Math.cos(v.phi), Math.sin(v.phi), -Math.cos(v.theta) * Math.cos(v.phi)];
  const q = [p.x - g.x, p.y, p.z - g.z], dot = (a) => q[0] * a[0] + q[1] * a[1] + q[2] * a[2], k = v.H / (2 * tanH * (g.d - dot(o)));
  return [dot(r) * k, dot(u) * k];
}
const SCREENS = { phone: { H: 844, free: { w: 374, h: 548 }, theta: rad(16), phi: rad(40) }, landscape: { H: 390, free: { w: 284, h: 312 }, theta: rad(30), phi: rad(45) }, tv: { H: 1080, free: { w: 1900, h: 900 }, theta: rad(30), phi: rad(45) } };

for (const [name, s] of Object.entries(SCREENS)) {
  const v = { ...s, tanH }, base = distForTile(closeTilePx(s.free), TS, tanH, s.H);
  test(name + ': tiles are at least 44 px (thumb size) at rest', () => assert.ok(closeTilePx(s.free) >= 44));
  for (const n of [8, 10, 11, 12]) for (const bias of [0, 0.6, 0.9]) test(`${name} ${n}x${n} bias ${bias}: every point ends up inside the free area`, () => {
    for (const list of [[[0, n - 1]], [[0, n - 1], [1, n - 1], [2, n - 2]], [[2, 2], [6, 5]], [[0, 0], [n - 1, n - 1]]]) {
      const pts = list.flatMap(([x, z]) => [...tile(x, z, n), { ...tile(x, z, n)[0], y: 2.1 }]);
      const g = framePoints(pts, { ...v, base, max: 200, bias });
      assert.ok(g.d >= base - 1e-9);
      for (const p of pts) { const [x, y] = px(p, g, v); assert.ok(Math.abs(x) <= s.free.w / 2 + 3 && Math.abs(y) <= s.free.h / 2 + 3, `${list} -> ${x | 0},${y | 0}`); }
    }
  });
}
test('distance never goes past max', () => { const v = { ...SCREENS.phone, tanH }; assert.equal(framePoints([...tile(0, 0, 12), ...tile(11, 11, 12)], { ...v, base: 20, max: 25 }).d, 25); });
test('bias shows more of the board than centring on a corner squad', () => {
  const v = { ...SCREENS.phone, tanH }, pts = [...tile(0, 9, 10), ...tile(1, 8, 10)], a = framePoints(pts, { ...v, base: 20, max: 60 }), b = framePoints(pts, { ...v, base: 20, max: 60, bias: 0.9 });
  assert.ok(Math.hypot(b.x, b.z) < Math.hypot(a.x, a.z) - 1);
});
