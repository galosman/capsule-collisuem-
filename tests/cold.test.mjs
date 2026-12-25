// v2.148 Cleo's prologue, the cold version: the way through the market works, the words keep to Justin's rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COLD_ZONE, COLD_MISSION, COLD_SCENES, COLD_SPEAKERS, COLD_BATTLE, WHISPERS } from '../src/coldStory.js';
import { WAGON_SCENES } from '../src/wagonStory.js';
import { CAMPAIGN_ZONES, zoneView } from '../src/campaignZones.js';
import { buildGrid, findPath, isSolid } from '../src/hubZones.js';
import { originOpen, MISSIONS } from '../src/campaign.js';
import { STORY_BATTLES } from '../src/storyBattles.js';

const grid = (...flags) => buildGrid(zoneView(COLD_ZONE, (f) => flags.includes(f)));
const way = (g, a, b) => findPath(g, { x: Math.floor(a[0]), z: Math.floor(a[1]) }, { x: Math.floor(b[0]), z: Math.floor(b[1]) });
const lines = Object.values(COLD_SCENES).flat();

test('testers only, and wired in', () => {
  assert.equal(originOpen('cleo'), false); assert.equal(originOpen('cleo', true), true);
  assert.equal(MISSIONS.cleo, COLD_MISSION); assert.equal(CAMPAIGN_ZONES.marketCold, COLD_ZONE); assert.equal(STORY_BATTLES.bondtable, COLD_BATTLE);
  for (const s of COLD_MISSION.steps) if (s.k === 'scene' || s.k === 'talk') assert.ok(COLD_SCENES[s.id || s.scene], s.id || s.scene);
});
test('every line has a speaker, the brother has no name, nobody tells the family secret', () => {
  for (const l of lines) assert.ok((l.who === 'narrator' || COLD_SPEAKERS[l.who]) && l.text);
  assert.equal(COLD_SPEAKERS.bro.name, 'Brother');
  assert.ok(!/uncle|mother/i.test(JSON.stringify([COLD_SCENES, WHISPERS, COLD_ZONE.npcs, COLD_MISSION.coda])));
  for (const w of WHISPERS) for (const [who, t] of w.lines) { assert.ok(['bro', 'cleo'].includes(who)); assert.ok(t.length <= 46, t); }
});
test('Cleo is cold: few words, no exclamation marks, no thank you', () => {
  for (const [id, sc] of Object.entries(COLD_SCENES)) if (id !== 'cold-table') for (const l of sc) if (l.who === 'cleoC') { assert.ok(!/!|sorry|please/i.test(l.text), l.text); assert.ok(l.text.split(' ').length <= 16, l.text); }
});
test('Justin\'s scene at the table keeps its words and its order, in both versions', () => {
  const t = COLD_SCENES['cold-table'].map((l) => l.text).join(' | '); let at = -1; assert.equal(WAGON_SCENES['wag-out'], COLD_SCENES['cold-table']);
  for (const s of ['CLEO. I ought to have you…', 'Shut it. This isn\'t about my family\'s past with you, scum.', 'Royal slop, ending up here. How prestigious.', 'You\'re going to make a deal with me. You won\'t resist.', 'It\'ll cost you more than what you think.', 'I know what it takes, hag. My brother will lay his life for Khemet, and so will I.', 'Cleo, this is safe, right?']) { const i = t.indexOf(s); assert.ok(i > at, s); at = i; }
});
test('the guard holds them up, then it goes all the way round, past every whisper', () => {
  const z = COLD_ZONE, start = [z.spawn.x, z.spawn.z], shut = grid(), g = grid('seen:cold-guard');
  assert.ok(!isSolid(g, ...start)); assert.ok(way(shut, start, [5, 17]), 'to the guard'); assert.equal(way(shut, start, [11, 6]), null, 'not past the guard');
  const stops = [start, [11, 6], [27, 6], ...COLD_MISSION.steps.filter((s) => s.k === 'walk').map((s) => s.to)], path = [];
  for (let i = 1; i < stops.length; i++) { const p = way(g, stops[i - 1], stops[i]); assert.ok(p, 'way to ' + stops[i]); path.push(...p); }
  assert.ok(path.length > 50, 'a real walk, ' + path.length);
  for (const w of WHISPERS) assert.ok(path.some((c) => Math.hypot(c.x + 0.5 - w.at[0], c.z + 0.5 - w.at[1]) < w.r), 'whisper at ' + w.at);
  for (const n of z.npcs) for (const m of z.npcs) assert.ok(n === m || n.x !== m.x || n.z !== m.z, n.id);
  for (const n of z.npcs) if (n.walk) for (const q of n.walk) assert.ok(!isSolid(g, q[0] + 0.5, q[1] + 0.5), n.id + ' ' + q);
});
