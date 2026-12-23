import test from 'node:test'; import assert from 'node:assert/strict';
import { createSky, mixPose, SKY } from '../src/skyView.js';
const from = { x: 3, y: 0, z: 4, d: 12, th: 0.3, ph: 0.75 }, goal = { x: 0, z: 0, d: 30 }, lim = { full: 30, near: 14, half: 8 }, wpp = (d) => d / 1000;
const run = (s, n, g = goal) => { let p; for (let i = 0; i < n; i++) p = s.step(1 / 60, g, lim); return p; };
test('sky view: swings in on one curve, no jump at the start, exact at the end', () => {
  const s = createSky(); s.start(from); let last = from, max = 0;
  for (let i = 0; i < 60; i++) { const p = s.step(1 / 60, goal, lim); max = Math.max(max, Math.abs(p.ph - last.ph), Math.abs(p.d - last.d) / 20); if (!i) assert.ok(Math.abs(p.d - 12) < 0.05 && Math.abs(p.ph - 0.75) < 0.01); last = p; }
  assert.ok(max < 0.06, 'largest step ' + max); assert.ok(s.settled); assert.ok(Math.abs(last.d - 30) < 0.01 && Math.abs(last.ph - SKY.tilt) < 1e-6 && Math.abs(last.th) < 1e-6);
});
test('sky view: turns the short way round', () => { assert.ok(Math.abs(mixPose({ ...from, th: 3 }, { ...from, th: -3 }, 0.5).th - Math.PI) < 0.01); });
test('sky view: pinching keeps the spot between the fingers, zoom has limits', () => {
  const s = createSky(); s.start(from); run(s, 80); const spot = () => { const w = s.want; return w.x + 150 * wpp(w.d); }, a = spot();
  s.zoomBy(1.5, 150, 0, wpp); assert.ok(Math.abs(spot() - a) < 1e-6); assert.ok(Math.abs(run(s, 80).d - 20) < 0.05);
  s.zoomBy(50); assert.ok(Math.abs(s.want.d - 14) < 1e-6); s.zoomBy(0.001); assert.ok(Math.abs(s.want.d - 30) < 1e-6); assert.ok(Math.abs(s.want.x) < 1e-6, 'whole board = centred again');
});
test('sky view: slides only when zoomed in and never off the board', () => {
  const s = createSky(); s.start(from); run(s, 80); s.slide(5, 5); assert.equal(s.want.x, 0);
  s.zoomBy(2); s.slide(100, -100); const w = s.want; assert.ok(w.x > 2 && w.x < 8 && w.z < -2 && w.z > -8);
  s.start(from); run(s, 2); assert.equal(s.zoom, 1, 'every aim starts with the whole board');
});
test('sky view: a goal that jumps (panel grows) is followed softly', () => { const s = createSky(); s.start(from); run(s, 80); const p = s.step(1 / 60, { x: 0, z: 0, d: 40 }, { ...lim, full: 40 }); assert.ok(Math.abs(p.d - 30) < 1); });
