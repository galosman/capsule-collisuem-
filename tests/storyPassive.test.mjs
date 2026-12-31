// v2.114 the leveled passive of Story mode: XP, points, what they do in a fight, and that nothing else changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FIGHTS, LEVEL_MAX, TRACK_IDS, TRACK_MAX, MATCH, cleanPoints, grownFor, levelAt, levelInfo, spent, trackText } from '../src/storyPassive.js';
import { ZONES, nearestInteractable, stillThere } from '../src/hubZones.js';
import { STORY_BATTLES } from '../src/storyBattles.js';
import { createExploreSave } from '../src/exploreSave.js';
import { createState, previewDamage, symbolOf } from '../src/rules.js';
const store = (seed) => { const m = new Map(seed ? [['capsule.explore.v1', JSON.stringify(seed)]] : []); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
const pts = (protector, striker, tactician) => ({ protector, striker, tactician });

test('every city fight has a level, bosses pay once, prologues and Level 5 have none', () => {
  for (const z of Object.values(ZONES)) for (const e of z.encounters) { const f = FIGHTS[e.id]; assert.ok(f && f.lv > 0 && f.xp > 0, e.id); assert.equal(!!f.once, !!e.boss, e.id); }
  assert.deepEqual(Object.keys(STORY_BATTLES).filter((id) => FIGHTS[id]).sort(), ['beak', 'facboss', 'fachall', 'facroofs', 'facyard', 'petbeast', 'rafi', 'serpent', 'toll', 'valen']);
});
test('the straight route never gets ahead of a boss', () => {
  const route = [['ash-', 'khe-dune', 'khe-pyre', 'khe-tomb'], ['khe-boss', 'the-riot', 'the-rail', 'the-hq'], ['the-mayor', 'mar-guards', 'mar-debt', 'mar-cargo'], ['mar-boss']]; let xp = 0;
  for (const [i, boss] of ['khe-boss', 'the-mayor', 'mar-boss', 'serpent'].entries()) { for (const p of route[i]) for (const [id, f] of Object.entries(FIGHTS)) if (id.startsWith(p)) xp += f.xp; assert.ok(levelAt(xp) <= FIGHTS[boss].lv, boss + ' at level ' + levelAt(xp)); assert.ok(levelAt(xp) >= FIGHTS[boss].lv - 1, boss); }
});
test('levels and points', () => {
  assert.equal(levelAt(0), 1); assert.equal(levelAt(1e9), LEVEL_MAX); assert.equal(levelInfo(1e9).need, 0);
  assert.equal(spent(cleanPoints(pts(9, 9, 9), 6)), 5); assert.equal(spent(cleanPoints(pts(99, -3, NaN), 40)), TRACK_MAX); assert.equal(spent(cleanPoints(undefined, 9)), 0);
  const s = createExploreSave(store()); assert.equal(s.level, 1); assert.equal(s.spendPoint('striker'), false);
  const r = s.addXp(260); assert.deepEqual([r.before, r.after], [1, 3]); assert.equal(s.freePoints, 2);
  assert.ok(s.spendPoint('striker') && s.spendPoint('protector')); assert.equal(s.spendPoint('tactician'), false); assert.ok(s.spendPoint('striker', -1)); assert.equal(s.spendPoint('striker', -1), false); assert.equal(s.freePoints, 1); assert.equal(s.spendPoint('nope'), false);
  for (const t of TRACK_IDS) assert.ok(trackText(t, 3).length > 4);
});
test('a save from before gets the XP of what it has beaten, and keeps its points after a reload', () => {
  const st = store({ gold: 5, cleared: ['ash-ember', 'khe-boss', 'gone'] }), a = createExploreSave(st); assert.equal(a.level, levelAt(200)); assert.equal(a.gold, 5);
  assert.ok(a.spendPoint('protector')); const b = createExploreSave(st); assert.equal(b.points.protector, 1); assert.equal(b.level, a.level);
});
test('in a fight: nothing without points, even up to the fight\'s level, better above it', () => {
  assert.equal(grownFor(pts(0, 0, 0), 'khe-boss'), null); assert.equal(grownFor(pts(3, 3, 3), 'quay'), null);
  const at = grownFor(pts(1, 1, 1), 'khe-boss'), over = grownFor(pts(6, 6, 6), 'khe-boss'); assert.ok(at.deal > 0.9 && at.deal < 1.05 && at.take > 0.95 && at.take < 1.05); assert.ok(over.deal > 1.2 && over.take < 0.8); assert.equal(over.ap, 2);
  const hit = (g, by) => { const s = createState({ seed: 1, grown: g }), a = s.units.find((u) => u.team === by && u.type === 'flameDragon'), d = s.units.find((u) => u.team !== by && u.type === 'ironKnight'); return previewDamage(s, a, d).normal; };
  assert.ok(hit(over, 'player') > hit(null, 'player')); assert.ok(hit(over, 'enemy') < hit(null, 'enemy'));
  const a = createState({ seed: 1 }), b = createState({ seed: 1, grown: over }); assert.equal(b.ap, a.ap + 2); assert.equal(b.apBy.enemy, a.apBy.enemy); assert.equal(symbolOf(b, 'enemy').hp, symbolOf(a, 'enemy').hp); assert.equal(a.grown, undefined);
});
test('beaten packs stay and can be fought again, bosses do not', () => {
  for (const z of Object.values(ZONES)) for (const e of z.encounters) {
    const done = { cleared: () => true, cache: () => true, again: true }; assert.equal(stillThere(e, done), !e.boss); assert.equal(stillThere(e, { ...done, again: false }), false);
    const pos = { x: e.x, z: e.z }; const n = nearestInteractable(z, pos, done); if (e.boss) assert.ok(!n || n.kind !== 'encounter' || n.e !== e); 
  }
  const z = ZONES.ashford, e = z.encounters[0], n = nearestInteractable(z, { x: e.x, z: e.z }, { cleared: () => true, cache: () => true, again: true }); assert.equal(n.e, e);
});

test('level 10 is the top: an old level 30 save keeps its XP and the mix of its points', () => {
  assert.equal(LEVEL_MAX, 10); for (const [id, f] of Object.entries(FIGHTS)) assert.ok(f.lv <= LEVEL_MAX, id);
  const st = store({ xp: 11600, pts: pts(10, 10, 9), cleared: [] }), s = createExploreSave(st); assert.equal(s.level, 10); assert.deepEqual(s.points, pts(3, 3, 3)); assert.equal(s.freePoints, 0);
  s.addXp(80); assert.equal(s.level, 10); assert.equal(JSON.parse(st.getItem('capsule.explore.v1')).xp, 11680);
  assert.deepEqual(createExploreSave(store({ xp: 11600, pts: pts(0, 10, 0), cleared: [] })).points, pts(0, 9, 0));
});
test('up to its own level a fight answers every point, above it that stays the same', () => {
  for (const [id, f] of Object.entries(FIGHTS)) for (let n = 1; n < LEVEL_MAX; n++) assert.ok(Math.abs(grownFor(pts(0, 0, n), id).deal - 1 / (1 + MATCH * Math.min(n, f.lv - 1))) < 1e-9, id + ' ' + n);
});
