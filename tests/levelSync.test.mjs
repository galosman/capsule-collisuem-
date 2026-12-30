// v2.207 level sync: the helper, the saves around it, and fights that only ever see the synced level.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getEffectiveCommanderLevel as eff, pointsAt, fightSync, syncRules, PROLOGUE_XP } from '../src/levelSync.js';
import { FIGHTS, LEVEL_MAX, cleanPoints, levelAt, spent, stepAt } from '../src/storyPassive.js';
import { ORIGINS, MISSIONS, WARNINGS } from '../src/campaign.js';
import { createExploreSave } from '../src/exploreSave.js';
import { createCampaignSave, ORIGIN_IDS } from '../src/campaignSave.js';
import { createBattleSave } from '../src/battleSave.js';
import { STORY_BATTLES, storyBattle } from '../src/storyBattles.js';
import { createState, endTurn, mulberry32 } from '../src/rules.js';
import { playAiTurn } from './helpers.mjs';

const mem = (o = {}) => { const m = { ...o }; return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; };
const FULL = { protector: 3, striker: 3, tactician: 3 };
const xpFor = (lv) => { let x = 0; for (let l = 1; l < lv; l++) x += stepAt(l); return x; };

test('boundary matrix: every level against every cap', () => {
  const levels = [0, 1, 2, 3, 4, 10, 18, 29, 30, 99, -1, NaN, null, undefined, 3.7], caps = [undefined, null, 0, 1, 3, 5, 6, 30]; let n = 0;
  for (const l of levels) for (const c of caps) {
    const r = eff(l, { syncCap: c }), tag = String(l) + ' x ' + String(c); n++;
    const t = typeof l === 'number' && l >= 1 ? Math.min(LEVEL_MAX, Math.floor(l)) : 1, cap = c == null ? LEVEL_MAX : Math.min(LEVEL_MAX, Math.max(1, c));
    assert.equal(r.trueLevel, t, tag); assert.equal(r.effectiveLevel, Math.min(t, cap), tag);
    assert.ok(Number.isInteger(r.effectiveLevel) && r.effectiveLevel >= 1 && r.effectiveLevel <= r.trueLevel, 'never a boost: ' + tag);
    assert.equal(r.isClamped, t > cap, tag);
    const off = eff(l, { syncCap: c, sync: false }); assert.equal(off.effectiveLevel, t, 'sync off: ' + tag); assert.equal(off.isClamped, false);
  }
  assert.equal(n, 120);
});

test('points at a lower level: same mix, never more than you own, exact count', () => {
  for (let l = 1; l <= LEVEL_MAX; l++) for (const mix of [FULL, { protector: 9, striker: 0, tactician: 0 }, { protector: 1, striker: 1, tactician: 1 }, { protector: 0, striker: 7, tactician: 2 }]) {
    const p = pointsAt(mix, l); assert.equal(spent(p), Math.min(spent(mix), l - 1)); for (const t in p) assert.ok(p[t] <= mix[t] && Number.isInteger(p[t]));
  }
});

test('every prologue is synced to 3, the main story is not unless you ask', () => {
  for (const id of ORIGIN_IDS) assert.equal(syncRules({ origin: ORIGINS[id] }).syncCap, 3, id);
  for (const id of Object.keys(FIGHTS)) {
    assert.equal(fightSync(30, FULL, { fightId: id }).info.effectiveLevel, LEVEL_MAX, id);
    const on = fightSync(30, FULL, { fightId: id, storySync: true }).info; assert.equal(on.effectiveLevel, FIGHTS[id].lv); assert.equal(on.isClamped, FIGHTS[id].lv < LEVEL_MAX);
    assert.equal(fightSync(1, null, { fightId: id, storySync: true }).info.effectiveLevel, 1, 'never a boost');
  }
  assert.deepEqual(fightSync(30, FULL, { fightId: 'level5' }), { info: null, grown: null });
  assert.ok(WARNINGS[ORIGINS.phattra.difficultyWarning]);
});

const played = (id, grown, seed = 7) => { const s = createState({ seed, ...storyBattle(id), grown }), rng = mulberry32(seed); let n = 0; while (!s.winner && n++ < 40) { playAiTurn(s, s.turn, 'normal', rng); if (!s.winner) endTurn(s); } return JSON.stringify(s); };
test('the top level synced to 3 plays the same fight as a real level 3, to the last number', () => {
  for (const [id, o] of [['quay', 'kael'], ['wheel', 'kael'], ['breakout', 'orphan'], ['bondtable', 'cleo'], ['rescue', 'therma']]) {
    const c = fightSync(30, { protector: 0, striker: 9, tactician: 0 }, { fightId: id, origin: ORIGINS[o] }), three = fightSync(3, { protector: 0, striker: 2, tactician: 0 }, { fightId: id, origin: ORIGINS[o] });
    assert.deepEqual(c.grown, three.grown); assert.equal(played(id, c.grown), played(id, three.grown), id);
    assert.notEqual(played(id, c.grown), played(id, fightSync(30, { protector: 0, striker: 9, tactician: 0 }, { fightId: id, origin: ORIGINS[o], full: true }).grown), id + ' at full level differs');
  }
});

test('nothing in the fight rules reads a saved level by itself', () => {
  for (const f of ['rules', 'ai', 'foresight', 'bossTells', 'ultSense', 'forecast', 'domes']) {
    const s = fs.readFileSync(new URL('../src/' + f + '.js', import.meta.url), 'utf8');
    assert.ok(!/exploreSave|storyPassive|levelSync|progress\.js|trueLevel/.test(s.replace(/\/\/.*$/gm, '')), f);
  }
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.ok(!/grownFor\(/.test(main), 'main.js only gets finished numbers from levelSync.js');
});

test('a save is untouched by syncing, and a level up while synced is kept', () => {
  for (const [xp, lv] of [[xpFor(4) - 10, 3], [xpFor(9) - 10, 8]]) {
    const st = mem(), s = createExploreSave(st); s.addXp(xp); assert.equal(s.level, lv); s.spendPoint('striker'); const before = JSON.stringify(st.m);
    const run = fightSync(s.level, s.points, { fightId: 'quay', origin: ORIGINS.kael }), g = JSON.stringify(run.grown);
    assert.equal(JSON.stringify(st.m), before);
    const r = s.addXp(50); assert.equal(r.after, lv + 1); assert.equal(JSON.stringify(run.grown), g, 'the running fight keeps its numbers');
    const again = createExploreSave(st); assert.equal(again.level, lv + 1); assert.equal(again.points.striker, 1);
  }
});

test('ranked gifts: three promotions, up to level 3, never twice, whatever came first', () => {
  const st = mem(), a = createExploreSave(st);
  assert.deepEqual([0, 1, 1, 2, 3, 3, 9, 20].map((b) => a.rankGift(b)), [0, 1, 0, 1, 0, 0, 0, 0]); assert.equal(a.level, 3);
  a.addXp(50); const x = a.levelInfo; assert.equal(createExploreSave(st).rankGift(20), 0); assert.deepEqual(createExploreSave(st).levelInfo, x);
  const b = createExploreSave(mem()); b.addXp(xpFor(3)); assert.equal(b.rankGift(1) + b.rankGift(2) + b.rankGift(3), 0); assert.equal(b.level, 3);
  const c = createExploreSave(mem()); c.addXp(xpFor(2) + 30); assert.equal(c.rankGift(2), 1); assert.equal(c.level, 3); assert.equal(c.levelInfo.into, 30);
  const d = createExploreSave(mem()); d.addXp(xpFor(8)); assert.equal(d.rankGift(20), 0); assert.equal(d.level, 8);
  const e = createExploreSave(mem()); e.addXp(100); e.rankGift(1); e.addXp(500); assert.equal(e.level, 5); assert.equal(e.rankGift(3), 0);
  for (const bad of [NaN, null, undefined, -3, 'x']) assert.equal(createExploreSave(mem()).rankGift(bad), 0);
});

test('old and broken saves: safe defaults, nothing lost', () => {
  const K = 'capsule.explore.v1', C = 'capsule.campaign.v1';
  const old = createExploreSave(mem({ [K]: JSON.stringify({ where: 'ashford', xp: xpFor(8), pts: { protector: 3, striker: 2, tactician: 2 } }) }));
  assert.equal(old.level, 8); assert.equal(old.storySync, false); assert.equal(spent(old.points), 7);
  const max = createExploreSave(mem({ [K]: JSON.stringify({ xp: 999999, pts: { protector: 10, striker: 10, tactician: 10 } }) })); assert.equal(max.level, LEVEL_MAX); assert.equal(spent(max.points), LEVEL_MAX - 1);
  for (const v of ['{', 'null', '[]', '{"xp":"a","gifts":"b","storySync":"yes"}', '{"xp":-5,"gifts":99}']) { const s = createExploreSave(mem({ [K]: v })); assert.equal(s.level, 1, v); assert.equal(s.storySync, false); }
  for (const v of ['{', '{"era":"nonsense","originId":"nobody","full":["kael","nobody",5]}', '{"full":"kael"}']) { const s = createCampaignSave(mem({ [C]: v })); assert.equal(s.originId, null); assert.equal(s.fullLevel('orphan'), false); assert.equal(s.fullLevel('nobody'), false); }
  assert.equal(cleanPoints(null, LEVEL_MAX).striker, 0); assert.equal(levelAt(NaN), 1);
});

test('switches never leak: 200 quick changes, one prologue at a time, main story apart', () => {
  const st = mem(), c = createCampaignSave(st), e = createExploreSave(st); e.addXp(xpFor(LEVEL_MAX)); e.spendPoint('striker');
  for (let i = 0; i < 200; i++) { c.setFullLevel('kael', i % 2 === 0); assert.equal(c.fullLevel('kael'), i % 2 === 0); for (const o of ORIGIN_IDS) if (o !== 'kael') assert.equal(c.fullLevel(o), false); assert.equal(e.storySync, false); }
  c.setFullLevel('phattra', true); c.setFullLevel('phattra', true); assert.equal(st.m['capsule.campaign.v1'].split('phattra').length - 1, 1);
  e.setStorySync(true); assert.equal(createCampaignSave(st).fullLevel('cleo'), false); assert.equal(e.level, LEVEL_MAX);
  const w = (o) => fightSync(e.level, e.points, { fightId: 'quay', origin: ORIGINS[o], full: c.fullLevel(o), storySync: e.storySync }).info;
  assert.equal(w('phattra').effectiveLevel, LEVEL_MAX); assert.equal(w('kael').effectiveLevel, 3); assert.equal(w('kael').reason, 'prologue');
});

test('a reloaded fight has exactly the numbers it had, no double sync', () => {
  const st = mem(), slot = createBattleSave(st, '9.9.9'), y = fightSync(30, FULL, { fightId: 'quay', origin: ORIGINS.kael }), s = createState({ seed: 3, ...storyBattle('quay'), grown: y.grown }), rng = mulberry32(3);
  playAiTurn(s, 'player', 'normal', rng); slot.save({ state: s, match: { mode: 'mission', fight: 'quay', sync: y.info } });
  const back = JSON.parse(JSON.stringify(slot.load().fight)); assert.deepEqual(back.state.grown, s.grown); assert.deepEqual(back.match.sync, y.info);
});

test('every prologue fight pays once-only XP, together one level', () => {
  for (const id of ORIGIN_IDS) { const m = MISSIONS[id]; if (!m) continue; const f = m.steps.filter((s) => s.k === 'battle' && !s.off).map((s) => s.fight || s.id || s.battle); for (const q of f) assert.ok(PROLOGUE_XP[q], id + ' ' + q); }
  for (const id of Object.keys(PROLOGUE_XP)) assert.ok(STORY_BATTLES[id], id);
  assert.equal(PROLOGUE_XP.quay + PROLOGUE_XP.wheel, stepAt(1)); assert.equal(PROLOGUE_XP.square + PROLOGUE_XP.dad, stepAt(1));
});
