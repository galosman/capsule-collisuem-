// v2.154: Quick Quota, Ink-Touched capsules, the Coliseum win streak, the 1x / 2x clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, createState, endTurn, performAttack, livingUnits, mulberry32, randomTeam, isBoardFair } from '../src/rules.js';
import { QUICK, isQuickPack, packFight } from '../src/quickQuota.js';
import { WIN_MODES } from '../src/objectives.js';
import { ZONES } from '../src/hubZones.js';
import { ARENAS } from '../src/arenas.js';
import { planAction } from '../src/ai.js';
import { VARIANTS, VARIANT_IDS, INK, inkOdds, inkSure, rollVariants, pickVariant, inkTint, inkImage } from '../src/inkTouched.js';
import { settleStreak, unlockToast, MILESTONES, DIALS, STREAK_TITLES } from '../src/streak.js';
import { createProfile } from '../src/profile.js';
import { setPace, pace, gameNow, steady } from '../src/pace.js';
import { applyAction } from './helpers.mjs';
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
const quick = (o = {}) => createState({ map: 'quickKhemet', seed: 3, squad: 3, win: 'quick', bigTurns: WIN_MODES.quick.turnRule, teams: { player: ['ironKnight', 'flameDragon', 'forestGolem'], enemy: ['ironKnight', 'seaSerpent', 'forestGolem'] }, commanders: { player: 'cleo', enemy: 'kael' }, ...o });

test('Quick Quota: the second KO wins on the spot', () => {
  const s = quick(), me = s.units.find((u) => u.team === 'player' && u.type === 'flameDragon'), foes = livingUnits(s, 'enemy').filter((u) => u.type !== 'symbol');
  assert.equal(foes.length, 3); assert.equal(s.board.length, 6); assert.equal(s.ap, 4 * QUICK.ap);
  for (const [i, f] of foes.slice(0, 2).entries()) {
    foes.forEach((q, n) => { if (q !== f && q.alive) { q.x = 5; q.z = 1 + n; } });
    f.x = me.x; f.z = me.z - 1; f.hp = 1; me.acted = 0; s.ap = 8; delete me.actStamp;
    s.board[f.z][f.x] = 'Plains';
    const ev = performAttack(s, me, f, () => 0.99); assert.ok(ev && !f.alive);
    assert.equal(s.win.score.player, i + 1); assert.equal(s.winner, i ? 'player' : null);
  }
  assert.equal(s.winReason, 'objective'); assert.equal(livingUnits(s, 'enemy').length, 2);
});
test('Quick Quota: both at two KOs at once, the team on turn wins; the limit counts KOs', () => {
  const s = quick(); WIN_MODES.quick.deaths(s, [{ team: 'player' }, { team: 'player' }, { team: 'enemy' }, { team: 'enemy' }]); assert.equal(s.winner, 'player');
  const t = quick(); t.win.score.enemy = 1; t.turnNumber = QUICK.turns; endTurn(t); assert.equal(t.winner, null); endTurn(t); assert.equal(t.winner, 'enemy'); assert.equal(t.winReason, 'limit');
});
test('Quick Quota: whole fights between computers end fast on every little board', () => {
  for (const [i, map] of WIN_MODES.quick.maps.entries()) {
    assert.equal(ARENAS[map].size, 6); assert.ok(isBoardFair(quick({ map }).board), map);
    for (let g = 0; g < 4; g++) {
      const rng = mulberry32(50 + g + i * 9), s = quick({ map, seed: g, teams: { player: randomTeam(3, rng), enemy: randomTeam(3, rng) } });
      for (let k = 0; k < 30 && !s.winner; k++) { for (let n = 0; n < 60 && !s.winner; n++) { const a = planAction(s, s.turn, 'normal', rng); if (a.type === 'end' || !applyAction(s, a, rng)) break; } if (!s.winner) endTurn(s); }
      assert.ok(s.winner, 'no winner on ' + map); assert.ok(s.turnNumber <= QUICK.turns + 1);
    }
  }
});

test('the packs in the story cities are Quick Quotas with their leader in front, bosses are not', () => {
  let n = 0;
  for (const z of Object.values(ZONES)) for (const e of z.encounters) {
    if (e.boss) { assert.ok(!isQuickPack(e), e.id); continue; }
    const f = packFight(e, z), s = createState({ ...f.opts, seed: 1, teams: { player: ['ironKnight', 'flameDragon', 'forestGolem'], enemy: f.team }, commanders: { player: 'cleo', enemy: null } }), foes = livingUnits(s, 'enemy').filter((u) => u.type !== 'symbol');
    assert.equal(s.board.length, 6); assert.equal(s.win.mode, 'quick'); assert.deepEqual(foes.map((u) => u.type), f.team, e.id); assert.ok(foes.every((u) => u.hp === u.maxHp && Math.abs(u.hp / CONFIG.monsters[u.type].hp - (e.foeHp || QUICK.pack)) < 0.02), e.id); assert.ok(f.team.length >= QUICK.kos); assert.equal(f.team[0], e.type, e.id); n++;
    for (const t of Object.keys(e.looks || {})) assert.ok(f.team.includes(t) || e.team.includes(t), e.id);
  }
  assert.ok(n >= 11);
});

test('Ink-Touched odds: 1 in 20, 1 in 50, doubled from 3 wins, nothing in the story', () => {
  assert.equal(inkOdds('quick'), 1 / 20); assert.equal(inkOdds('skirmish'), 1 / 50); assert.equal(inkOdds('ranked', 3), 1 / 25); assert.equal(inkOdds('quick', 2), 1 / 20); assert.equal(inkOdds('wild', 9), 0); assert.equal(inkOdds('mission'), 0);
  const units = [1, 2, 3].map((n) => ({ id: 'e' + n, type: 'wraith' })), rng = mulberry32(7); let hits = 0;
  for (let i = 0; i < 20000; i++) hits += Object.keys(rollVariants(units, { mode: 'quick', rng })).length;
  assert.ok(Math.abs(hits / 60000 - 0.05) < 0.005, String(hits / 60000));
  assert.deepEqual(rollVariants(units, { mode: 'wild', streak: 5, rng: () => 0 }), {});
});
test('Ink-Touched: every 5th win in a row guarantees one; zero_quota is the rare one', () => {
  const units = [{ id: 'a', type: 'wraith' }, { id: 'b', type: 'forestGolem' }];
  for (const n of [5, 10, 25]) { assert.ok(inkSure('quick', n)); assert.equal(Object.keys(rollVariants(units, { mode: 'quick', streak: n, rng: () => 0.999 })).length, 1); }
  for (const n of [0, 4, 6]) assert.ok(!inkSure('quick', n));
  const rng = mulberry32(3), c = {}; for (let i = 0; i < 20000; i++) { const v = pickVariant(rng); c[v] = (c[v] || 0) + 1; }
  assert.ok(c.zero_quota / 20000 > 0.08 && c.zero_quota / 20000 < 0.12); assert.equal(Object.keys(c).length, 3);
  assert.equal(rollVariants(units, { mode: 'quick', force: 'zero_quota', rng: () => 0.9 }).b, 'zero_quota');
});
test('Ink-Touched pictures: monochrome is monochrome, gold is gold, a rim grows outside', () => {
  const z = inkTint('zero_quota', 0.9, 0.2, 0.2); assert.ok(Math.max(...z) - Math.min(...z) < 0.05);
  const g = inkTint('gilded_ink', 0.7, 0.7, 0.7); assert.ok(g[0] > g[2] + 0.2);
  const img = { width: 48, height: 48, data: new Uint8ClampedArray(48 * 48 * 4) }, at = (x, y) => (y * 48 + x) * 4; img.data.set([200, 40, 40, 255], at(20, 20)); inkImage(img, 'zero_quota');
  assert.deepEqual([...img.data.slice(at(21, 20), at(21, 20) + 4)], [0x38, 0xe8, 0xff, 255]); assert.equal(img.data[at(30, 30) + 3], 0);
});

test('streak: wins add up, a loss keeps the best and the rewards, a draw changes nothing', () => {
  let r = { current: 0, best: 0 }; const got = [];
  for (let i = 0; i < 25; i++) { const s = settleStreak(r, 'win'); r = s.rec; got.push(...s.reached.map((m) => m.wins)); }
  assert.deepEqual(got, [3, 5, 10, 15, 25]); assert.deepEqual(r, { current: 25, best: 25 });
  r = settleStreak(r, 'draw').rec; assert.equal(r.current, 25); r = settleStreak(r, 'loss').rec; assert.deepEqual(r, { current: 0, best: 25 });
  for (let i = 0; i < 5; i++) { const s = settleStreak(r, 'win'); r = s.rec; assert.equal(s.reached.length, 0); }
  assert.equal(unlockToast([MILESTONES[2]]), '★ UNLOCKED: "Level 5 Threat" Title & Khemet Gold Watch Dial');
  for (const m of MILESTONES) { assert.ok(!m.dial || DIALS[m.dial]); assert.ok(!m.title || STREAK_TITLES[m.title]); }
});
test('profile: streak, dials, titles, ring and variants are saved; what you do not own cannot be worn', () => {
  const st = mem(), p = createProfile(st);
  assert.equal(p.title, 'Rookie'); assert.equal(p.setDial('khemet_gold'), false); assert.equal(p.setTitle('on_quota'), false); assert.equal(p.setRing(true), false);
  for (let i = 0; i < 5; i++) p.settleStreak('win');
  assert.equal(p.title, 'On Quota'); assert.equal(p.dial, 'cellar_cyan'); assert.ok(p.setTitle('cellar_survivor')); p.settleStreak('loss');
  assert.equal(p.setVariant('wraith', 'gilded_ink'), false); assert.equal(p.unlockVariant('wraith', 'gilded_ink'), true); assert.equal(p.unlockVariant('wraith', 'gilded_ink'), false); assert.equal(p.unlockVariant('nobody', 'gilded_ink'), false);
  assert.ok(p.setVariant('wraith', 'gilded_ink'));
  const q = createProfile(st), raw = JSON.parse(st.getItem('capsule.profile.v1'));
  assert.deepEqual(q.streak, { current: 0, best: 5 }); assert.equal(q.title, 'Cellar Survivor'); assert.equal(q.dial, 'cellar_cyan'); assert.equal(q.variantOf('wraith'), 'gilded_ink');
  assert.deepEqual(raw.unlockedVariants, [{ unitId: 'wraith', variantId: 'gilded_ink' }]); assert.deepEqual(raw.coliseumStreak, { current: 0, best: 5 });
  for (const k of ['unlockedWatchDials', 'equippedWatchDial', 'unlockedTitles', 'equippedTitle']) assert.ok(k in raw, k);
  q.setVariant('wraith', ''); assert.equal(createProfile(st).variantOf('wraith'), '');
  for (let i = 0; i < 15; i++) q.settleStreak('win'); assert.ok(q.ringOn && q.dialOpen('dark_quota'));
});
test('profile: an old save opens, a broken one is repaired, dev mode opens everything', () => {
  const st = mem(); st.setItem('capsule.profile.v1', JSON.stringify({ wins: 7, coliseumStreak: { current: 'x', best: -4 }, unlockedVariants: [null, { unitId: 'wraith', variantId: 'nope' }], equippedVariants: { wraith: 'zero_quota' }, equippedWatchDial: 'zero_quota' }));
  const p = createProfile(st); assert.equal(p.wins, 7); assert.deepEqual(p.streak, { current: 0, best: 0 }); assert.equal(p.variantOf('wraith'), ''); assert.equal(p.dial, ''); assert.deepEqual(p.unlockedVariants, []);
  const d = createProfile(mem(), { unlockAll: true }); assert.ok(d.setDial('zero_quota') && d.setRing(true) && VARIANT_IDS.every((v) => d.setVariant('wraith', v)));
});

test('2x: the fight clock runs twice as fast, a cinematic keeps its time', async () => {
  setPace(() => 2); let real = performance.now(), g = gameNow(); await new Promise((r) => setTimeout(r, 60));
  const dr = performance.now() - real, dg = gameNow() - g; assert.ok(dg > dr * 1.8 && dg < dr * 2.2, dg + ' in ' + dr);
  await steady(async () => { assert.equal(pace(), 1); await steady(async () => {})(); assert.equal(pace(), 1); })(); assert.equal(pace(), 2);
  await assert.rejects(steady(async () => { throw new Error('x'); })()); assert.equal(pace(), 2); setPace(() => 1);
});
test('the shield for going first: Skirmish and city packs yes, the Daily Fight no, one switch per place turns it off', async () => {
  const { QUICK, quickRule, packFight } = await import('../src/quickQuota.js'), { dailySetup, dailyFight } = await import('../src/daily.js'), { ZONES } = await import('../src/hubZones.js');
  const T = { player: ['ironKnight', 'flameDragon', 'forestGolem'], enemy: ['ironKnight', 'flameDragon', 'forestGolem'] };
  const wards = (o) => { const s = createState({ seed: 3, teams: T, ...o }); return ['player', 'enemy'].map((t) => s.units.filter((u) => u.team === t && u.status && u.status.ward).length); };
  assert.deepEqual(wards({ map: 'quickKhemet', squad: 3, win: 'quick', bigTurns: WIN_MODES.quick.turnRule }), [3, 0]);
  assert.deepEqual(wards(packFight(ZONES.ashford.encounters[0], ZONES.ashford).opts), [3, 0]); assert.deepEqual(wards(dailySetup(dailyFight(3))), [0, 0]);
  QUICK.shield.skirmish = false; try { assert.ok(!quickRule('skirmish').first && !WIN_MODES.quick.turnRule.first); } finally { QUICK.shield.skirmish = true; }
});
