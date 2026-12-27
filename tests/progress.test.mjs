import test from 'node:test';
import assert from 'node:assert/strict';
import { createProfile } from '../src/profile.js';
import { COMMANDER_IDS } from '../src/commanders.js';
import { CONFIG } from '../src/rules.js';
import { rewardsFor, XP, LEVEL_XP, MAX_LEVEL, FIELD_LEVEL, FIELD_FROM_START, REWARDS, RELATED, levelFor, levelInfo, rewardReady, rewardLabel, skinSource } from '../src/progress.js';
import { SKINS, skinUniforms, recolor } from '../src/skins.js';

const mem = (d) => { const m = new Map(); if (d) m.set('capsule.profile.v1', JSON.stringify(d)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const fights = (p, id, n) => { for (let i = 0; i < n; i++) p.addXp(id, i % 2 ? 'loss' : 'win'); };

test('10 levels with rising costs; level 5 takes about 9 fights at a 50% win rate', () => {
  assert.equal(MAX_LEVEL, 10);
  for (let i = 2; i < LEVEL_XP.length; i++) assert.ok(LEVEL_XP[i] - LEVEL_XP[i - 1] > LEVEL_XP[i - 1] - LEVEL_XP[i - 2]);
  const per = (XP.win + XP.loss) / 2, n = LEVEL_XP[FIELD_LEVEL - 1] / per;
  assert.ok(n >= 7 && n <= 12, 'fights to level 5: ' + n);
  assert.equal(levelFor(0), 1); assert.equal(levelFor(99), 1); assert.equal(levelFor(100), 2); assert.equal(levelFor(1e9), 10);
  assert.deepEqual(levelInfo(175), { level: 2, into: 75, need: 150, frac: 0.5 });
  assert.equal(levelInfo(LEVEL_XP[9]).need, 0);
});

test('XP belongs to the commander who led, is saved, and stops at level 10', () => {
  const st = mem(), p = createProfile(st);
  const g = p.addXp('orphan', 'win');
  assert.deepEqual(g, { id: 'orphan', gain: 100, from: 0, to: 100, before: 1, after: 2 });
  assert.equal(p.levelOf('cleo'), 1);
  assert.equal(createProfile(st).xpOf('orphan'), 100);
  fights(p, 'orphan', 60);
  assert.equal(p.levelOf('orphan'), 10); assert.equal(p.xpOf('orphan'), LEVEL_XP[9]);
  assert.equal(p.addXp('orphan', 'win').gain, 0);
  assert.equal(p.addXp('mist', 'win'), null); assert.equal(p.addXp('nobody', 'win'), null); assert.equal(p.addXp('cleo', 'quit'), null);
});

test('field versions are open from the start (v2.86), levels give only looks', () => {
  const p = createProfile(mem());
  assert.equal(FIELD_FROM_START, true);
  for (const id of COMMANDER_IDS) assert.equal(p.fieldOpen(id), true);
  assert.ok(!REWARDS.some((r) => r.kind === 'field'));
  p.keepField('cleo');   // the old saved flag still loads
});

test('recolours: earned by level, worn only when switched on, saved', () => {
  const st = mem(), p = createProfile(st);
  assert.equal(p.setSkin('orphan', true), false);
  while (p.levelOf('orphan') < 3) p.addXp('orphan', 'win');
  assert.equal(p.skinOn('orphan'), false, 'never switched on by itself');
  assert.equal(p.setSkin('orphan', true), true); assert.equal(p.setSkin('kira', true), false);
  while (p.levelOf('orphan') < 7) p.addXp('orphan', 'win');
  assert.equal(p.setSkin('kira', true), true);
  assert.deepEqual(createProfile(st).skins, ['orphan', 'kira']);
  p.setSkin('orphan', false); assert.deepEqual(createProfile(st).skins, ['kira']);
});

test('Therma has two recolours (v2.102): blue at level 5, only one worn at a time', () => {
  const st = mem(), p = createProfile(st), blue = rewardsFor('therma').find((r) => r.skin);
  assert.equal(blue.level, 5); assert.equal(rewardReady('therma', blue), true); assert.equal(rewardLabel('therma', 'Therma', blue), 'Therma recolor: Blue Suit');
  assert.ok(!rewardsFor('cleo').some((r) => r.cmd));
  while (p.levelOf('therma') < 3) p.addXp('therma', 'win');
  assert.equal(p.setSkin('therma', true), true); assert.equal(p.setSkin('therma:blue', true), false); assert.deepEqual(p.skins, ['therma']);
  while (p.levelOf('therma') < 5) p.addXp('therma', 'win');
  assert.equal(p.setSkin('therma:blue', true), true); assert.deepEqual(createProfile(st).skins, ['therma:blue']);
  p.setSkin('therma', true); assert.deepEqual(p.skins, ['therma']); p.setSkin('therma', false); assert.deepEqual(p.skins, []);
});

test('commander portrait as profile picture from level 2', () => {
  const st = mem(), p = createProfile(st);
  assert.equal(p.setAvatar('cmd:cleo'), false);
  p.addXp('cleo', 'win');
  assert.equal(p.setAvatar('cmd:cleo'), true); assert.equal(createProfile(st).avatar, 'cmd:cleo');
  assert.equal(p.setAvatar('cmd:mist'), false); assert.equal(p.setAvatar('cmd:nobody'), false);
});

test('old and damaged saves load; unearned recolours are dropped', () => {
  const old = createProfile(mem({ wins: 9, losses: 3, ladder: { cleared: 5 }, player: { name: 'J', avatar: 'wraith' }, commander: 'orphan' }));
  assert.equal(old.wins, 9); assert.equal(old.avatar, 'wraith'); assert.equal(old.commander, 'orphan'); assert.equal(old.levelOf('orphan'), 1);
  const bad = createProfile(mem({ xp: { orphan: -4, cleo: 'x', zed: 50, phattra: 1e9 }, skins: ['orphan', 'phattra', 7], fieldKept: 'no', player: { avatar: 'cmd:orphan' } }));
  assert.equal(bad.xpOf('orphan'), 0); assert.equal(bad.xpOf('cleo'), 0); assert.equal(bad.xpOf('zed'), 0); assert.equal(bad.levelOf('phattra'), 10);
  assert.deepEqual(bad.skins, ['phattra']); assert.equal(bad.avatar, '');
});

test('reward data fits the roster; missing content is announced, not given', () => {
  assert.deepEqual(Object.keys(RELATED).sort(), [...COMMANDER_IDS].sort());
  for (const u of Object.values(RELATED)) if (u) assert.ok(CONFIG.monsters[u] && SKINS[u], u);
  for (const id of COMMANDER_IDS) assert.ok(SKINS[id], id);
  const field = { level: FIELD_LEVEL, kind: 'field' }, acc = REWARDS.find((r) => r.kind === 'accessory'), cap = REWARDS.find((r) => r.kind === 'capsule');
  assert.equal(rewardReady('orphan', field), true); assert.equal(rewardReady('kael', field), true); assert.equal(rewardReady('seraphina', field), false);
  assert.equal(rewardReady('orphan', acc), false); assert.equal(rewardReady('therma', cap), false);
  assert.deepEqual(skinSource('kira'), { cmd: 'orphan', level: 7 }); assert.equal(skinSource('flameDragon'), null);
  assert.equal(rewardLabel('orphan', 'Orphan Man', cap, (t) => CONFIG.monsters[t].name), 'Kira recolor: Crimson Fatigues');
});

test('recolour maths: Phattra teal turns violet, skin and gold stay', () => {
  const U = skinUniforms(SKINS.phattra), same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 0.01);
  const [r, g, b] = recolor(U, 0.1, 0.45, 0.4); assert.ok(b > g && r > g);
  for (const c of [[0.72, 0.48, 0.34], [0.85, 0.65, 0.25], [0.95, 0.95, 0.93]]) assert.ok(same(recolor(U, ...c), c), String(c));
  assert.ok(same(recolor(skinUniforms(null), 0.2, 0.4, 0.6), [0.2, 0.4, 0.6]), 'no skin = unchanged');
});
