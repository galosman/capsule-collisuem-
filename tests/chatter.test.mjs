import test from 'node:test';
import assert from 'node:assert/strict';
import { PAIRS, LEADERS, VOICES } from '../src/dialogLines.js';
import { createDirector, parseLine, pairOf, RULES } from '../src/chatter.js';
import { CONFIG, ROSTER } from '../src/rules.js';
import { COMMANDER_IDS } from '../src/commanders.js';

const KINDS = ['start', 'ko', 'hurt', 'fall', 'help', 'ult'];
const P = (id, who, leader = false) => ({ id, who, name: who, leader });
const zero = () => 0;

test('every line has a known speaker, a known moment and stays short', () => {
  const known = new Set([...COMMANDER_IDS, ...ROSTER]);
  for (const [k, moments] of Object.entries(PAIRS)) {
    const pair = k.split('+');
    for (const w of pair) assert.ok(known.has(w), k + ': unknown ' + w);
    for (const [kind, list] of Object.entries(moments)) {
      assert.ok(KINDS.includes(kind), k + '.' + kind);
      for (const e of list) {
        assert.ok(e.length >= 1 && e.length <= 3);
        if (kind === 'fall') assert.equal(e.length, 1, k + ': the fallen cannot answer');
        for (const l of e) { const { who, text } = parseLine(l); assert.ok(pair.includes(who), k + ': ' + l); assert.ok(text && text.length <= 60, 'too long: ' + l); }
      }
    }
  }
  for (const id of COMMANDER_IDS) for (const kind of ['start', 'ko', 'hurt', 'fall']) {
    assert.ok(LEADERS[id] && LEADERS[id][kind].length, id + ' needs ' + kind);
    for (const t of LEADERS[id][kind]) assert.ok(t.length <= 60);
  }
  for (const t of ROSTER) assert.ok(VOICES[t] && VOICES[t].start && VOICES[t].ko, CONFIG.monsters[t].name + ' needs a voice');
});

test('connected characters open the fight, and the lines go to the right pieces', () => {
  const side = [P('s', 'cleo', true), P('a', 'flameDragon'), P('b', 'veiledSpy')];
  const x = createDirector(zero).note('start', null, side, 0);
  assert.ok(x.bond); assert.deepEqual(x.lines.map((l) => l.id).sort(), ['b', 's']);
  const y = createDirector(zero).note('start', null, side.slice(0, 2), 0);
  assert.ok(!y.bond); assert.deepEqual(y.lines.map((l) => l.id), ['s', 'a']); assert.match(y.lines[0].text, /flameDragon/);
});

test('the friend reacts first, never the subject; the fallen never speak', () => {
  for (const [k, m] of Object.entries(PAIRS)) for (const [a, b] of [k.split('+'), k.split('+').reverse()]) for (const kind of KINDS.slice(1)) {
    const side = kind === 'fall' ? [P('f', a)] : [P('f', a), P('s', b)];
    const x = createDirector(zero).note(kind, P('s', b), side, 0);
    if (x && x.bond) assert.equal(x.lines[0].id, 'f', k + ' ' + kind);
    if (x && kind === 'fall') assert.ok(x.lines.every((l) => l.id === 'f'));
    assert.equal(pairOf(a, b), m);
  }
});

test('quiet gap, no repeats, cap per match', () => {
  const side = [P('s', 'orphan', true), P('b', 'bram'), P('k', 'kira'), P('t', 'talia'), P('j', 'jude'), P('e', 'ezra')];
  const d = createDirector(zero);
  assert.ok(d.note('start', null, side, 0));
  assert.equal(d.note('ko', side[1], side, 3000), null);
  assert.ok(d.note('fall', side[1], side.filter((u) => u !== side[1]), 11000), 'a friend falling may speak sooner');
  const seen = new Set(); let n = 2, now = 1e6;
  for (let i = 0; i < 300; i++, now += 1e5) {
    const x = d.note(KINDS[1 + i % 5], side[i % 6], side, now); if (!x) continue;
    n++; assert.ok(!seen.has(x.key), 'repeat ' + x.key); seen.add(x.key);
  }
  assert.equal(n, RULES.max);
  d.reset(); assert.ok(d.note('start', null, side, now));
});
