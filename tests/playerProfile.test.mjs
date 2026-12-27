import test from 'node:test';
import assert from 'node:assert/strict';
import { createProfile, titleFor, cleanName, NAME_MAX } from '../src/profile.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };

test('player name is cleaned, capped and saved', () => {
  const st = mem(), p = createProfile(st);
  assert.equal(p.name, '');
  assert.equal(p.setName('  Justin <b>the</b>\n Great  '), 'Justin bthe/b Gr'.slice(0, NAME_MAX));
  assert.equal(createProfile(st).name, p.name);
  assert.equal(cleanName('x'.repeat(40)).length, NAME_MAX);
});

test('titles follow ladder progress', () => {
  assert.equal(titleFor(0), 'Rookie');
  assert.equal(titleFor(5), 'Champion');
  assert.equal(titleFor(99), 'Champion');
  const p = createProfile(mem());
  assert.equal(p.title, 'Rookie');
  p.clearStage(0); p.clearStage(1);
  assert.equal(p.title, 'Contender');
});

test('avatar must be an open monster or an earned picture', () => {
  const st = mem(), p = createProfile(st);
  assert.equal(p.setAvatar('valkyrie'), true);
  assert.equal(p.avatar, 'valkyrie');
  assert.equal(p.setAvatar('npc:orin'), false); // a story picture, not earned
  assert.equal(p.setAvatar('nope'), false);
  assert.equal(createProfile(st).avatar, 'valkyrie');
  assert.equal(createProfile(mem(), { unlockAll: true }).setAvatar('solarion'), true);
  assert.equal(p.setAvatar(''), true);
});

test('favorite monster counts finished fights', () => {
  const st = mem(), p = createProfile(st);
  assert.equal(p.favorite, '');
  p.recordResult(true, ['wraith', 'valkyrie', 'wraith']);
  p.recordResult(false, ['wraith', 'symbol']);
  assert.equal(p.used.wraith, 2);
  assert.equal(p.used.symbol, undefined);
  assert.equal(p.favorite, 'wraith');
  assert.equal(p.wins, 1); assert.equal(p.losses, 1);
  assert.equal(createProfile(st).favorite, 'wraith');
});

test('old saves without player data still load', () => {
  const st = mem(); st.setItem('capsule.profile.v1', JSON.stringify({ wins: 3, ladder: { cleared: 2 }, player: { name: 5, avatar: 'zzz' }, used: { wraith: -2, valkyrie: 'x' } }));
  const p = createProfile(st);
  assert.equal(p.wins, 3); assert.equal(p.name, '5'); assert.equal(p.avatar, ''); assert.deepEqual(p.used, {});
});

test('character records: fights, wins, knock-outs and circles are counted and survive a reload; old saves start empty', () => {
  const st = mem(), p = createProfile(st); assert.deepEqual(p.record, {});
  p.recordResult(true, ['wraith', 'kira'], { kos: { wraith: 2 }, circles: { kira: 1 } }); p.recordResult(false, ['wraith'], { kos: { wraith: 1 } }); p.recordResult(true, ['wraith']);
  const want = { wraith: { f: 3, w: 2, k: 3, c: 0 }, kira: { f: 1, w: 1, k: 0, c: 1 } };
  assert.deepEqual(p.record, want); assert.deepEqual(createProfile(st).record, want);
});
