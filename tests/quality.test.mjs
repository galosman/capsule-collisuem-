import test from 'node:test'; import assert from 'node:assert/strict';
import { createTuner, LEVELS, LOWEST, ratioFor, TUNE } from '../src/quality.js';
import { KEYS, actionFor, controlList, mouseWords } from '../src/pcControls.js';

// runs `secs` of play; cost(level) = ms per picture at that level
const play = (t, secs, cost, now) => { const end = now + secs * 1000; const seen = []; while (now < end) { const ms = cost(t.level); now += ms; const l = t.push(ms, now); if (seen.at(-1) !== l) seen.push(l); } return { now, seen }; };

test('a fast computer keeps the full picture', () => { const t = createTuner(); assert.deepEqual(play(t, 120, () => 16.7, 0).seen, [0]); });
test('single hiccups change nothing', () => { const t = createTuner(); let n = 0; assert.deepEqual(play(t, 60, () => (++n % 20 ? 16.7 : 400), 0).seen, [0]); });
test('a slow graphics chip steps down until it runs well, and stays there', () => {
  const t = createTuner(), cost = (l) => [40, 32, 24, 17][l]; const { seen } = play(t, 15, cost, 0);
  assert.deepEqual(seen, [0, 1, 2]);
});
test('a crawling computer goes straight to the lowest level', () => { const t = createTuner(); assert.deepEqual(play(t, 12, (l) => [200, 160, 120, 80][l], 0).seen, [0, LOWEST]); });
test('a 30-a-second cap (Low Power Mode) gets the full picture back', () => {
  const t = createTuner(); const a = play(t, 20, () => 33.3, 0); assert.equal(t.level, 0);
  let low = 0, now = a.now, n = 0; while (now < 600000) { now += 33.3; n++; if (t.push(33.3, now) > 0) low++; } assert.ok(low / n < 0.08, 'share of low pictures ' + low / n);
});
test('it climbs back up when the computer has room again', () => { const t = createTuner(); const a = play(t, 12, (l) => [40, 33, 30, 17][l], 0); assert.equal(t.level, LOWEST); play(t, 200, () => 16.7, a.now); assert.equal(t.level, 0); });
test('trying to climb does not turn into flickering', () => {
  const t = createTuner(); const { seen } = play(t, 1200, (l) => [40, 35, 30, 16.7][l], 0); assert.ok(seen.length < 16, 'changes in 20 minutes: ' + seen.length);
});
test('levels only ever get cheaper; high is what the game always drew', () => {
  for (let i = 1; i < LEVELS.length; i++) assert.ok(LEVELS[i].scale <= LEVELS[i - 1].scale);
  assert.equal(ratioFor(0, 3), 2); assert.equal(ratioFor(0, 1), 1); assert.ok(TUNE.smooth < TUNE.slow);
});
test('no key does two things, and every button key is in the list', () => {
  const all = KEYS.flatMap((k) => k.keys); assert.equal(new Set(all).size, all.length); assert.ok(!all.includes('p'), 'P is auto play');
  assert.equal(actionFor('W').id, 'up'); assert.equal(actionFor('Escape').id, 'back'); assert.equal(actionFor('j'), null);
  const text = JSON.stringify(controlList()); for (const k of KEYS) if (k.btn) assert.ok(k.label && text.includes(k.label));
});
test('touch words become mouse words', () => assert.equal(mouseWords('Tap a gold tile, or tap another'), 'Click a gold tile, or click another'));
