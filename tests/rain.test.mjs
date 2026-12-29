import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { RAIN, rainAt, rainFile, createRain } from '../src/rain.js';
import { THERMA_OPENING } from '../src/thermaStory.js';

test('every rainy place has a recording, small enough for a phone', () => {
  for (const [theme, r] of Object.entries(RAIN)) {
    const f = new URL('../' + rainFile(r.file), import.meta.url);
    assert.ok(existsSync(f), theme); assert.ok(statSync(f).size < 300000, theme); assert.ok(r.vol > 0 && r.vol <= 0.4, theme);
  }
  assert.ok(existsSync(new URL('../' + THERMA_OPENING[0].score.src, import.meta.url)));
});
test('no rain where none is drawn', () => { for (const t of ['khemet', 'coliseum', 'square', 'palace', null, undefined, 'constructor']) assert.equal(rainAt(t), null); });

test('starts, changes and stops with the place, the sound setting and the tab', async () => {
  const made = [], asked = [];
  const node = () => ({ connect(n) { return n; }, disconnect() {}, gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {}, setTargetAtTime() {} }, frequency: {} });
  const ctx = { currentTime: 0, decodeAudioData: async () => ({}), createGain: node, createBiquadFilter: node, createBufferSource: () => { const s = { ...node(), start() { s.on = true; }, stop() { s.on = false; } }; made.push(s); return s; } };
  const real = globalThis.fetch; globalThis.fetch = async (u) => { asked.push(u); return { ok: true, arrayBuffer: async () => new ArrayBuffer(1) }; };
  const rest = () => new Promise((r) => setTimeout(r, 5));
  let ch = null; const rain = createRain(() => ch), on = () => made.filter((s) => s.on).length;
  rain.set('therma'); await rest(); assert.equal(asked.length, 0, 'nothing is fetched while there is no sound');
  ch = { ctx, out: node() }; rain.set('therma'); rain.set('therma'); await rest(); assert.equal(on(), 1); assert.equal(rain.state().file, 'medium');
  rain.set('khemet'); assert.equal(on(), 0); assert.equal(rain.state(), null);
  rain.set('therma'); rain.set('khemet'); await rest(); assert.equal(on(), 0, 'left before it was loaded');
  rain.set('south'); await rest(); assert.equal(rain.state().file, 'light'); assert.equal(on(), 1);
  rain.hide(true); assert.equal(on(), 0); rain.hide(false); await rest(); assert.equal(on(), 1);
  ch = null; rain.set('south'); assert.equal(on(), 0, 'rain off');
  rain.set(null); ch = { ctx, out: node() }; rain.sample(); rain.sample(); await rest(); assert.equal(on(), 1, 'one short sample in the settings');
  globalThis.fetch = real;
});
