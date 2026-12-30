import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { THEMES } from '../src/music.js';
import { SCENE_MUSIC } from '../src/sceneMusic.js';
import { COLD_SCENES } from '../src/coldStory.js';
import { HUNT_SCENES } from '../src/beakHunt.js';
import { MISSIONS } from '../src/campaign.js';
import { PET_BATTLE } from '../src/quotaBeast.js';
import { STORY_BATTLES } from '../src/storyBattles.js';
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
  for (const [id, theme] of Object.entries(SCENE_MUSIC)) { assert.ok(THEMES[theme], theme); assert.ok(COLD_SCENES[id] || HUNT_SCENES[id], id); }
});

test('Seaperiar, London Beak and the bandits have their own songs', () => {
  const song = (b) => THEMES[b.music].track.src.split('/').pop();
  assert.deepEqual([song(STORY_BATTLES.serpent), song(STORY_BATTLES.beak), song(STORY_BATTLES.rafi), song({ music: 'arena' })], ['iron-tally.mp3', 'last-toll.mp3', 'twelve-iron-ticks.mp3', 'twelve-iron-ticks.mp3']);
});

test('the cat and dog track plays from the first sight of the two until they transform, then Boss 1', () => {
  const steps = MISSIONS.rafiRoad.steps, i = steps.findIndex((s) => s.id === 'bs-found');
  assert.deepEqual([steps[i - 1].music, steps[i].music, steps[i + 1].music, PET_BATTLE.music, PET_BATTLE.goal.phases[1].music], [undefined, 'coldTalk', 'coldTalk', 'coldTalk', 'beastFight']);
  const scene = PET_BATTLE.scenes[1], at = scene.findIndex((q) => 'music' in q);   // no silence before it
  assert.equal(scene[at].music, 'phase'); assert.ok(scene[at + 1].become);
  for (const m of Object.values(MISSIONS)) for (const s of m.steps) if (s.music) assert.ok(THEMES[s.music], s.music);
});

for (const [name, t] of songs) test(name + ': the pieces cover the whole song and overlap', () => {
  const { loop } = t.track, bytes = fs.readFileSync(new URL('../' + t.track.src, import.meta.url)).length, n = lastPiece(loop);
  assert.equal(pieceAt(0, bytes, loop).start, 0);
  assert.equal(pieceAt(n, bytes, loop).end, bytes);
  for (let k = 0; k < n; k++) assert.equal(pieceAt(k, bytes, loop).end - pieceAt(k + 1, bytes, loop).start, (PIECE.before + PIECE.blend + PIECE.after) * FRAME.bytes);
  assert.equal(pieceOf(loop - 0.01, loop), n);
  assert.equal(pieceOf(16, loop), 1);
});
