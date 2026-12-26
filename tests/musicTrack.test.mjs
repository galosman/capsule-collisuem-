import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { THEMES } from '../src/music.js';
import { SCENE_MUSIC } from '../src/sceneMusic.js';
import { COLD_SCENES } from '../src/coldStory.js';
import { FRAME, PIECE, pieceAt, lastPiece, pieceOf } from '../src/musicTrack.js';

const songs = Object.entries(THEMES).filter(([, t]) => t.track);

test('only The Square, Ashford\'s market, plays the recorded song', () => {
  assert.equal(THEMES.exploreSquare.track.src, 'assets/music/ashford-market.mp3');
  for (const id of ['exploreKhemet', 'explore']) assert.equal(THEMES[id].track, undefined);
});

for (const [id, t] of songs) test(`${id}: the file can be cut at any frame and loops inside the song`, () => {
  const b = fs.readFileSync(new URL('../' + t.track.src, import.meta.url));
  assert.equal(b.length % FRAME.bytes, 0);
  for (let i = 0; i < b.length; i += FRAME.bytes) assert.ok(b[i] === 0xff && b[i + 1] === 0xfb && (b[i + 2] & 0xfc) === 0x74, 'frame at ' + i);   // 96k, 48 kHz
  assert.ok(t.track.loop <= b.length / FRAME.bytes * FRAME.sec);
});

test('Midnight Quota is the dark talking music, quieter than the walking song', () => {
  assert.equal(THEMES.darkTalk.track.src, 'assets/music/midnight-quota.mp3');
  assert.ok(THEMES.darkTalk.track.gain < THEMES.exploreSquare.track.gain);
  for (const [id, theme] of Object.entries(SCENE_MUSIC)) { assert.ok(THEMES[theme], theme); assert.ok(COLD_SCENES[id], id); }
});

for (const [name, t] of songs) test(name + ': the pieces cover the whole song and overlap', () => {
  const { loop } = t.track, bytes = fs.readFileSync(new URL('../' + t.track.src, import.meta.url)).length, n = lastPiece(loop);
  assert.equal(pieceAt(0, bytes, loop).start, 0);
  assert.equal(pieceAt(n, bytes, loop).end, bytes);
  for (let k = 0; k < n; k++) assert.equal(pieceAt(k, bytes, loop).end - pieceAt(k + 1, bytes, loop).start, (PIECE.before + PIECE.blend + PIECE.after) * FRAME.bytes);
  assert.equal(pieceOf(loop - 0.01, loop), n);
  assert.equal(pieceOf(16, loop), 1);
});
