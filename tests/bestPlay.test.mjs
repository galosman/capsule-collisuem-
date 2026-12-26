import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../src/rules.js';
import { WIN_MODES } from '../src/objectives.js';
import '../src/quickQuota.js';
import { bestPlay, noteKo } from '../src/bestPlay.js';
import { createProfile } from '../src/profile.js';
import { STAR_TITLES, starsNote } from '../src/streak.js';
import { QUICK_GOALS, GOALS, goalText } from '../src/goals.js';

const fight = () => { const s = createState({ map: 'quickKhemet', seed: 3, squad: 3, win: 'quick', bigTurns: WIN_MODES.quick.turnRule, teams: { player: ['ironKnight', 'flameDragon', 'forestGolem'], enemy: ['wraith', 'seaSerpent', 'briarbow'] }, commanders: { player: 'cleo', enemy: 'kael' } }); s.winner = 'player'; s.units.forEach((u) => { u.hp = u.maxHp - 20; }); return s; };
const K = 'player-ironKnight', D = 'player-flameDragon', E = ['enemy-wraith', 'enemy-seaSerpent', 'enemy-briarbow'];
const tale = (s, ...l) => { const t = []; for (const [turn, who, by, how] of l) { s.turnNumber = turn; noteKo(t, s, who, by, how); } return t; };

test('nothing special, no line', () => {
  const s = fight(); assert.equal(bestPlay([], s), null); assert.equal(bestPlay(undefined, s), null);
  assert.equal(bestPlay(tale(s, [2, E[0], K], [3, E[1], D]), s), null);
});
test('each kind says exactly what happened', () => {
  let s = fight(); assert.deepEqual(bestPlay(tale(s, [2, E[0], K], [2, E[1], K]), s), { unitId: K, type: 'ironKnight', name: 'Iron Knight', text: '2 KOs in one turn.' });
  s = fight(); s.units.find((u) => u.id === D).hp = s.units.find((u) => u.id === D).maxHp; assert.equal(bestPlay(tale(s, [2, E[0], D], [4, E[1], D]), s).text, '2 KOs without a scratch.');
  s = fight(); assert.match(bestPlay(tale(s, [2, E[0], K, 'strike']), s).text, /^Parried/);
  s = fight(); s.units.find((u) => u.id === K).hp = 9; assert.equal(bestPlay(tale(s, [2, E[0], D], [4, E[1], K]), s).text, 'Landed the last blow with 9 health left.');
  s = fight(); assert.match(bestPlay(tale(s, [1, 'player-forestGolem', E[0]], [2, E[0], D], [4, E[1], K]), s).text, /Turned it around/); s.winner = 'enemy'; assert.equal(bestPlay(tale(s, [1, 'player-forestGolem', E[0]], [2, E[0], D], [4, E[1], K]), s), null);
});
test('a KO is noted once, and only for somebody on the other side', () => {
  const s = fight(), t = tale(s, [1, E[0], K], [1, E[0], D], [2, D, K], [2, 'enemy-symbol', null]);
  assert.deepEqual(t.map((k) => [k.who, k.by]), [[E[0], K], [D, null], ['enemy-symbol', null]]); assert.deepEqual(JSON.parse(JSON.stringify(t)), t);
});
test('stars: they add up, are kept and open two titles', () => {
  const m = {}, st = { getItem: (k) => m[k] || null, setItem: (k, v) => { m[k] = v; } }, p = createProfile(st); assert.equal(p.stars, 0); assert.ok(!p.titleOpen('overachiever'));
  let got = []; for (let i = 0; i < STAR_TITLES.perfectionist.stars; i++) got.push(...p.addStar().titles);
  assert.deepEqual(got, ['overachiever', 'perfectionist']); assert.equal(p.title, 'Overachiever'); const q = createProfile(st); assert.equal(q.stars, 20); assert.ok(q.setTitle('perfectionist')); assert.equal(q.title, 'Perfectionist');
  assert.match(starsNote(3), /3 of 5/); assert.match(starsNote(50), /50/); for (const g of QUICK_GOALS) assert.ok(GOALS[g.id] && !/undefined/.test(goalText(g)));
});
