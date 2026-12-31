// The smuggler (rough version): tie him up, the window, he breaks loose; people go down instead of out (wrapBoss.js, smugglerBoss.js).
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { createState, endTurn, performAbility, performAttack, abilityTargets, previewDamage, unitById, cloneState, knots, bound, washable, downedOf, CONFIG, movableTiles, ROSTER } from '../src/rules.js';
import { storyBattle, STORY_BATTLES } from '../src/storyBattles.js';
import { SMUGGLER, SMUGGLER_BATTLE } from '../src/smugglerBoss.js';
import { FIGHTS } from '../src/storyPassive.js';
import { planAction } from '../src/ai.js';

const dull = () => 0.999, one = (s, t) => s.units.find((u) => u.type === t), W = SMUGGLER.wrap;
const fight = () => { const s = createState({ seed: 3, ...storyBattle('facboss', ['huntGuard', 'roadLucien']) }); for (const u of s.units) if (['smGuard', 'smRunner'].includes(u.type)) u.alive = false; delete s.goal.waves; s.ap = 20; const b = one(s, 'smBoss'); b.x = 4; b.z = 4; const k = one(s, 'huntGuard'); k.x = 4; k.z = 5; return s; };
const tieBoss = (s) => { const k = one(s, 'huntGuard'), b = one(s, 'smBoss'), t = abilityTargets(s, k).find((q) => q.unitId === b.id); assert.ok(t, 'something to tie him to'); delete k.acted; s.ap = 20; return performAbility(s, k, t.x, t.z, t.how); };
const wrapped = () => { const s = fight(); for (let i = 0; i < W.need; i++) tieBoss(s); return s; };
const drop = (s, type) => { const u = one(s, type); u.hp = 1; const b = one(s, 'smBoss'); u.x = b.x + 1; u.z = b.z; s.turn = 'enemy'; s.ap = 20; performAttack(s, b, u, dull); return u; };

test('loose: little gets through; tied often enough: full damage and he does nothing', () => {
  const s = fight(), b = one(s, 'smBoss'), k = one(s, 'huntGuard'), before = previewDamage(s, k, b).normal;
  for (let i = 1; i < W.need; i++) { tieBoss(s); assert.equal(knots(s), i); assert.ok(!bound(s, b)); }
  assert.ok(tieBoss(s)[0].tie.bound); assert.ok(bound(s, b)); assert.equal(s.goal.bound, W.turns);
  assert.ok(previewDamage(s, k, b).normal >= before / W.shell - 3); assert.ok(!abilityTargets(s, k).some((t) => t.unitId === b.id));
  endTurn(s); assert.equal(s.turn, 'enemy'); assert.equal(movableTiles(s, b).length, 0); assert.ok(!performAttack(s, b, k, dull));
  assert.deepEqual(cloneState(s), JSON.parse(JSON.stringify(s)));
});
test('the window lasts its turns, then he breaks out of everything and it starts over', () => {
  const s = wrapped(); let ev = []; for (let i = 0; i < W.turns; i++) { assert.ok(bound(s, one(s, 'smBoss'))); ev = endTurn(s); if (i < W.turns - 1) endTurn(s); }
  assert.ok(ev.some((e) => e.type === 'loose')); assert.equal(knots(s), 0); assert.ok(!bound(s, one(s, 'smBoss')));
});
test('he tears a string off every turn he is loose', () => {
  const s = fight(); tieBoss(s); tieBoss(s); endTurn(s); const ev = endTurn(s); assert.deepEqual(ev.filter((e) => e.type === 'tear').map((e) => [e.n, e.left]), [[W.tear, 2 - W.tear]]);
});
test('Art Cleanse: only in the window, once, and it never frees him', () => {
  const loose = fight(), reach = (s) => { const u = one(s, 'roadSera'); u.x = 5; u.z = 4; return u; };
  assert.ok(!abilityTargets(loose, reach(loose)).some((t) => t.unitId === one(loose, 'smBoss').id));
  const s = wrapped(), u = reach(s), b = one(s, 'smBoss'), hp = b.hp; assert.ok(washable(s, b)); performAbility(s, u, b.x, b.z);
  assert.equal(b.hp, hp - Math.round(b.maxHp * W.wash)); assert.ok(b.alive && !b.freed && !washable(s, b));
});
test('down, not out: one turn to heal them back up, with as much health as the heal gives', () => {
  const s = fight(), k = drop(s, 'huntGuard'); assert.ok(!k.alive && !s.winner); assert.deepEqual(downedOf(s, 'player'), [k]);
  endTurn(s); const l = one(s, 'roadLucien'); l.x = k.x; l.z = k.z + 1; s.ap = 20; const ev = performAbility(s, l, k.x, k.z)[0];
  assert.ok(k.alive && ev.heals.some((h) => h.unitId === k.id && h.up)); assert.equal(k.hp, l && CONFIG.monsters.roadLucien.ability.heal); assert.equal(downedOf(s, 'player').length, 0);
});
test('nobody comes: out for good, and without Kwame or Seraphina the fight is lost', () => {
  for (const [who, lost] of [['roadLucien', false], ['huntGuard', true], ['roadSera', true]]) { const s = fight(), u = drop(s, who); endTurn(s); assert.ok(!s.winner, who); const ev = endTurn(s); assert.ok(ev.some((e) => e.type === 'gone' && e.ids.includes(u.id))); assert.equal(s.winner === 'enemy', lost, who); assert.equal(downedOf(s, 'player').length, 0); }
});
test('only this fight has downed people and strings to tie a boss up', () => {
  for (const [id, b] of Object.entries(STORY_BATTLES)) if (id !== 'facboss') assert.ok(!b.goal || (!b.goal.downs && !b.goal.wrap), id);
  assert.ok(FIGHTS.facboss.once && !ROSTER.includes('smBoss')); assert.equal(CONFIG.monsters.smBoss.name, 'The Smuggler');
});
test('nothing about him is made up: no name, no face, not a word', () => {
  assert.ok(!/clown|mob|deform|circus/i.test(JSON.stringify([SMUGGLER_BATTLE, CONFIG.monsters.smBoss]))); assert.ok(fs.existsSync(new URL('../assets/sprites/smBoss.png', import.meta.url)));
});
test('the computer on your side knows the plan', () => {
  const s = fight(); let tied = 0; for (let n = 0; n < 12; n++) { const a = planAction(s, 'player', 'normal', dull); if (a.type !== 'ability') break; const u = unitById(s, a.unitId); if (!performAbility(s, u, a.x, a.z, a.how)) break; if (u.type === 'huntGuard') tied++; } assert.ok(tied >= 2 && knots(s) >= 2);
});
