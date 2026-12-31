import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../src/profile.js';
import { CONFIG } from '../src/rules.js';
import { LINES, LINE_IDS, voiceOf, findLine, clipPath, createBarks, pickLine } from '../src/barks.js';

const ALL = { everyone: Object.fromEntries(LINE_IDS.map((l) => [l, [0.5, 0.6]])) };
const make = (have = ALL, rng = () => 0) => { let t = 1e6; const plays = [], stops = []; const b = createBarks({ play: (u, r) => { plays.push([u, r]); return () => stops.push(u); }, now: () => t, rng }); b.setHave(have); return { b, plays, stops, on: (ms) => { t += ms; } }; };

test('silent without recordings', () => {
  const { b, plays } = make({}); assert.equal(b.any, false);
  for (const l of LINE_IDS) assert.equal(b.say('u1', 'kira', l, { sure: true }), false);
  assert.equal(b.ready(['kira']), 0); assert.equal(plays.length, 0);
});
test('every file in voices.json exists, and no other', () => {
  const have = JSON.parse(fs.readFileSync('assets/audio/voices/voices.json', 'utf8')), want = [];
  for (const [v, ls] of Object.entries(have)) for (const [l, takes] of Object.entries(ls)) { assert.ok(LINES[l], l); takes.forEach((s, n) => { assert.ok(s > 0 && s < 4); want.push(clipPath(v, l, n)); }); }
  const found = fs.readdirSync('assets/audio/voices', { recursive: true }).filter((f) => f.endsWith('.mp3')).map((f) => 'assets/audio/voices/' + f);
  assert.deepEqual(found.sort(), want.sort());
});
test('one set of recordings gives everybody a voice, own recordings win', () => {
  assert.equal(findLine(ALL, 'kira', 'hi').voice, 'everyone');
  const own = { ...ALL, man: { hi: [1] }, woman: { hi: [1] }, kira: { hi: [1] } };
  assert.deepEqual(findLine(own, 'youngKira', 'hi'), { voice: 'kira', takes: [1], rate: 1 });
  assert.equal(findLine(own, 'youngKira', 'ko').voice, 'everyone');
  assert.equal(findLine(own, 'roadSera', 'hi').voice, 'woman'); assert.equal(findLine(own, 'fieldKael', 'hi').voice, 'man');
  assert.equal(findLine({ man: { hi: [1] } }, 'cleo', 'hi'), null);
});
test('beasts only make sounds, the quiet ones stay quiet', () => {
  for (const id of ['flameDragon', 'londonBeak', 'beakBoss', 'valen', 'sphinxBull']) { assert.equal(findLine(ALL, id, 'hi'), null, id); assert.ok(findLine(ALL, id, 'ahhh'), id); }
  for (const id of ['boneSoldier', 'smBoss', 'firstMaiden', 'undeadCassius', 'seraDad']) for (const l of LINE_IDS) assert.equal(findLine(ALL, id, l), null, id);
  for (const id of Object.keys(CONFIG.monsters)) { const r = voiceOf(id).rate; assert.ok(r >= 0.55 && r <= 1.2, id); }
});
test('one voice at a time, important ones cut in, no nagging', () => {
  const { b, plays, stops, on } = make();
  assert.ok(b.say('a', 'kira', 'ow')); assert.equal(b.say('b', 'bram', 'hi'), false);
  assert.ok(b.say('b', 'bram', 'ahhh')); assert.equal(stops.length, 1);
  assert.equal(b.say('a', 'kira', 'crit', { sure: true }), false);
  on(3000); assert.ok(b.say('a', 'kira', 'hi')); on(3000); assert.equal(b.say('a', 'kira', 'hi', { sure: true }), false); assert.ok(b.say('c', 'talia', 'hi')); on(12000); assert.ok(b.say('a', 'kira', 'hi'));
  for (let i = 1; i < plays.length; i++) assert.notEqual(plays[i][0], plays[i - 1][0]);
});
test('chance is respected, sure is sure', () => {
  const { b } = make(ALL, () => 0.99); assert.equal(b.say('a', 'kira', 'hi'), false); assert.ok(b.say('a', 'kira', 'hi', { sure: true }));
});
test('picking: hi first, what when pestered or used up', () => {
  const seen = new Map();
  assert.deepEqual(pickLine(seen, 'a', 0, false), { line: 'hi', sure: true });
  assert.equal(pickLine(seen, 'a', 1000, false).line, 'hi'); assert.equal(pickLine(seen, 'a', 2000, false).line, 'what');
  assert.equal(pickLine(seen, 'a', 20000, false).line, 'hi'); assert.equal(pickLine(seen, 'b', 0, true).line, 'hi'); assert.equal(pickLine(seen, 'b', 9000, true).line, 'what');
});
