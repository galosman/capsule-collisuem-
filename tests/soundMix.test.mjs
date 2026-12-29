import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KINDS, readMix, levels, setLevel, flip, gainOf } from '../src/soundMix.js';

test('a new player hears everything, music at its usual 60%', () => {
  assert.deepEqual(levels(readMix({})), { all: 1, music: 0.6, fx: 1, rain: 0.5, voice: 1 });
});
test('old saves keep their choices: muted silenced effects and voices, music had its own switch', () => {
  const s = readMix({ muted: true, music: true, musicVol: 0.2 });
  assert.deepEqual(levels(s), { all: 1, music: 0.2, fx: 0, rain: 0, voice: 0 });
  assert.ok(!('muted' in s));
  assert.deepEqual(levels(readMix({ muted: false, music: false, musicVol: 0.8 })), { all: 1, music: 0, fx: 1, rain: 0.5, voice: 1 });
  assert.equal(levels(readMix({ fxOn: false })).rain, 0, 'no effects meant no rain');
  assert.deepEqual(levels(readMix(s)), levels(s), 'reading twice changes nothing');
});
test('broken numbers in a save fall back or are clamped', () => {
  assert.deepEqual(levels(readMix({ soundVol: 'x', musicVol: null, fxVol: 7, voiceVol: -1 })), { all: 1, music: 0.6, fx: 1, rain: 0.5, voice: 0 });
});
test('slider and speaker', () => {
  const s = readMix({});
  setLevel(s, 'fx', 0.3); flip(s, 'fx'); assert.equal(levels(s).fx, 0);
  flip(s, 'fx'); assert.equal(levels(s).fx, 0.3, 'off and on again keeps the loudness');
  setLevel(s, 'music', 0); assert.equal(levels(s).music, 0);
  flip(s, 'music'); assert.equal(levels(s).music, 0.6, 'on after a slider at zero is audible');
  flip(s, 'voice'); setLevel(s, 'voice', 0.5); assert.equal(levels(s).voice, 0.5, 'moving the slider switches it on');
  assert.ok(gainOf(1) === 1 && gainOf(0.5) < 0.5 && gainOf(0) === 0);
});
test('no sound goes past the settings', () => {
  const src = readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8');
  const direct = src.split('\n').filter((l) => /connect\(ctx\.destination\)/.test(l) && !/createBuffer\(1, 1, 22050\)/.test(l));
  assert.equal(direct.length, 1, 'only the main channel reaches the speakers');
  assert.equal(new Set(KINDS.flatMap((k) => [k.on, k.vol])).size, KINDS.length * 2);
});
