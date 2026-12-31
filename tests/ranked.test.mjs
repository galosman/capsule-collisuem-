import test from 'node:test';
import assert from 'node:assert/strict';
import { RANKS, DIVS, LEGEND, SHIELD, freshRank, cleanRank, settle, stakes, atGate, rankName, foeFor, fieldOf, subsOf, kindFor, playOf, KINDS, KIND_IDS, FOES, RATING, RATING_OF, draft, reroll, canReroll, REROLL } from '../src/ranked.js';
import { DEMO } from '../src/demo.js';
import { QUICK } from '../src/quickQuota.js';
import { benchOf, benchable, inZoneTile, SAFE } from '../src/safeZone.js';
import { ORIGINAL_TEAM, squadCost, ROSTER, isValidTeam, mulberry32, createState } from '../src/rules.js';
import { createForesight } from '../src/foresight.js';
import { createProfile } from '../src/profile.js';
import { applyAction } from './helpers.mjs';
const mem = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const at = (o) => ({ ...freshRank(5), ...o });

test('ranks: Bronze III up to Legend, a division is 100 points and the rest carries over', () => {
  assert.equal(rankName(0), 'Bronze III'); assert.equal(rankName(8), 'Gold I'); assert.equal(rankName(LEGEND), 'Legend');
  const s = settle(at({ pts: 90 }), 'win'); assert.equal(s.rec.div, 1); assert.equal(s.rec.pts, 20); assert.equal(s.move, 'up'); assert.equal(s.rank, false);
});
test('a rival guards every new rank: stop at 100, win the rank-up fight, the door stays open', () => {
  let s = settle(at({ div: 2, pts: 95 }), 'win'); assert.equal(s.move, 'gate'); assert.equal(s.rec.pts, 100); assert.ok(atGate(s.rec)); assert.ok(foeFor(s.rec).gate);
  assert.equal(foeFor(s.rec).name, 'Brakka');
  const lost = settle(s.rec, 'loss'); assert.equal(lost.rec.div, 2); assert.ok(!atGate(lost.rec) && lost.rec.pts === 88);
  s = settle(s.rec, 'win'); assert.equal(s.rec.div, 3); assert.equal(s.rec.gate, 1); assert.ok(s.rank);
  s = settle({ ...s.rec, div: 2, pts: 95, streak: 0 }, 'win'); assert.equal(s.rec.div, 3, 'no second rank-up fight after a drop');
});
test('the demo climb ends at Bronze I: the rank is safe there, fights go on for nothing; the full game never stops', () => {
  const stop = DEMO.rankStop; assert.equal(rankName(stop), 'Bronze I');
  let s = settle(at({ div: 1, pts: 90, streak: 4 }), 'win', stop); assert.equal(s.move, 'stop'); assert.equal(s.rec.div, 2); assert.equal(s.rec.pts, 0); assert.equal(s.rec.best, 2);
  for (const w of ['loss', 'loss', 'win', 'win', 'win', 'win', 'draw', 'loss']) { const old = s.rec; s = settle(old, w, stop); assert.equal(s.delta, 0); assert.equal(s.move, null); assert.equal(s.rec.div, 2); assert.equal(s.rec.pts, 0); assert.equal(s.rec.n, old.n + 1); assert.ok(!atGate(s.rec)); }
  assert.equal(s.rec.wins, 5); assert.equal(s.rec.losses, 3);
  assert.equal(settle(at({ div: 1, pts: 90 }), 'win').move, 'up'); assert.equal(settle(at({ div: 1, pts: 5 }), 'loss', stop).rec.pts, -7);
  const st = mem(), d = createProfile(st, { demo: DEMO }), full = createProfile(mem()); assert.equal(full.rankStop, null);
  for (let i = 0; i < 30; i++) { d.settleRank('win'); full.settleRank('win'); }
  assert.ok(d.rankDone && d.rank.div === 2 && d.rank.wins === 30); assert.ok(full.rank.div > 2 && !full.rankDone); assert.ok(createProfile(st, { demo: DEMO }).rankDone);
});
test('losing: a 30 point cushion, then you drop; Bronze III is the floor', () => {
  let s = settle(at({ div: 12, gate: 4, pts: 0 }), 'loss'); assert.equal(s.rec.div, 12); assert.equal(s.rec.pts, -23);
  s = settle(s.rec, 'loss'); assert.equal(s.rec.div, 11); assert.equal(s.rec.pts, 54); assert.equal(s.move, 'down'); assert.ok(s.rank);
  s = settle(at({ pts: 5 }), 'loss'); assert.equal(s.rec.pts, 0); assert.equal(s.delta, -5);
});
test('the shield charges with losses and saves one drop, Gold and below only', () => {
  const low = settle(at({ div: 7, gate: 2, pts: -20, shield: SHIELD }), 'loss'); assert.equal(low.move, 'shield'); assert.equal(low.rec.div, 7); assert.equal(low.rec.pts, 0); assert.equal(low.rec.shield, 0);
  assert.equal(settle(at({ div: 10, gate: 3, pts: -20, shield: SHIELD }), 'loss').move, 'down');
  assert.equal(settle(at({ div: 4, gate: 1, pts: 50 }), 'loss').rec.shield, 1);
});
test('streaks pay from the third win; Legend has no end but gets steeper, and can be lost', () => {
  assert.equal(stakes(at({ streak: 1 })).hot, 0); assert.ok(stakes(at({ streak: 2 })).hot > 0); assert.equal(stakes(at({ streak: 40 })).hot, 12);
  const top = at({ div: LEGEND, gate: 6, pts: 950 }); const s = settle(top, 'win'); assert.equal(s.rec.div, LEGEND); assert.equal(s.rec.pts, 966); assert.equal(s.rec.bestPts, 966);
  assert.ok(stakes(top).loss > stakes({ ...top, pts: 0 }).loss); assert.equal(settle({ ...top, pts: -20 }, 'loss').rec.div, LEGEND - 1);
  const d = settle(top, 'draw'); assert.equal(d.delta, 0); assert.equal(d.rec.n, 1);
});
test('settle never changes the old record; a broken save is cleaned, an old save starts at Bronze III and keeps its ladder', () => {
  const r = at({ pts: 40 }), copy = { ...r }; settle(r, 'win'); assert.deepEqual(r, copy);
  const c = cleanRank({ div: 99, pts: 'x', gate: -3, wins: -1 }); assert.equal(c.div, LEGEND); assert.equal(c.pts, 0); assert.equal(c.gate, 6);
  assert.equal(cleanRank({ div: 2, pts: 100, gate: 1 }).pts, 99);
  const st = mem({ 'capsule.profile.v1': JSON.stringify({ wins: 9, ladder: { cleared: 4 } }) }), p = createProfile(st);
  assert.equal(p.ladderCleared, 4); assert.equal(p.rank.div, 0); p.settleRank('win'); assert.equal(p.rank.pts, 30);
  const again = createProfile(st); assert.deepEqual(again.rank, p.rank); assert.equal(again.ladderCleared, 4);
});
test('opponents: always legal, the same one until the fight is over, never extra AP or health', () => {
  assert.equal(FOES.length, RANKS.length);
  for (let div = 0; div <= LEGEND; div++) for (let n = 0; n < 12; n++) {
    const rec = at({ div, n, gate: Math.floor(div / DIVS), seed: 31 + n }), f = foeFor(rec);
    assert.deepEqual(foeFor(rec), f); if (f.team) assert.ok(isValidTeam(f.team, f.size)); else assert.ok(f.rival >= 0);
    assert.ok(!('enemyAP' in f) && !('symbolHp' in f)); assert.ok(f.stage >= 0 || f.map);
  }
  assert.ok(new Set(Array.from({ length: 30 }, (_, n) => foeFor(at({ n })).cmd)).size >= 5);
  for (const by of Object.values(RATING_OF)) for (const id of Object.keys(by)) assert.ok(ROSTER.includes(id), id);
  const sum = (k) => { const rng = mulberry32(3); let t = 0; for (let i = 0; i < 60; i++) t += draft(k, rng).reduce((a, x) => a + (RATING[x] || 50), 0); return t; }; assert.ok(sum(12) > sum(1));
});
test('the deep thinker plays legal turns with normal AP, on its own and between pictures', async () => {
  const s = createState({ map: 'classic', seed: 3 }), mind = createForesight(), rng = mulberry32(4), t = { ...FOES[3].think, plans: 3, again: 2 }; let g = 0, pauses = 0;
  while (s.turn === 'player' && g++ < 40) { const a = g % 2 ? mind.next(s, 'player', 'hard', rng, null, t) : await mind.nextSoon(s, 'player', 'hard', rng, null, async () => { pauses++; }, t); if (!applyAction(s, a, rng)) break; }
  assert.ok(g > 1);
});

test('one ladder, three kinds of fight: every three fights bring each once, never the same twice in a row, rank-up fights are 5v5', () => {
  for (let seed = 1; seed < 40; seed++) {
    const run = Array.from({ length: 60 }, (_, n) => kindFor(at({ seed, n })));
    assert.deepEqual(run.slice(0, 3), ['quick', 'duel', 'circle']);
    for (let i = 0; i < 60; i += 3) assert.equal(new Set(run.slice(i, i + 3)).size, 3);
    for (let i = 1; i < 60; i++) assert.notEqual(run[i], run[i - 1]);
  }
  for (let n = 0; n < 9; n++) { const f = foeFor(at({ div: 5, pts: 100, gate: 1, n })); assert.ok(f.gate && f.kind === 'duel' && f.rival >= 0); }
  assert.ok(new Set(Array.from({ length: 30 }, (_, s) => kindFor(at({ seed: s + 1, n: 4 })))).size === 3, 'the order differs from player to player');
});
test('each kind brings its own rules, the same for both; in a 3v3 whoever goes first starts with a shield', () => {
  assert.deepEqual(KIND_IDS.map((k) => KINDS[k].size), [3, 5, 6]);
  for (let n = 0; n < 3; n++) {
    const f = foeFor(at({ n })), rng = mulberry32(9), s = createState({ ...fieldOf(f), seed: 4, teams: { player: draft(1, rng, f.kind), enemy: f.team }, commanders: { player: 'cleo', enemy: 'cleo' } });
    assert.equal((s.win && s.win.mode) || null, KINDS[f.kind].win); assert.equal(s.apBy ? s.apBy.player : 1, s.apBy ? s.apBy.enemy : 1);
    const hp = (t) => s.units.find((u) => u.id === t + '-symbol').maxHp, ward = (t) => s.units.filter((u) => u.team === t && u.status && u.status.ward); assert.equal(hp('player'), hp('enemy'));
    assert.equal(ward('enemy').length, 0); assert.equal(ward('player').length > 0, f.kind === 'quick'); if (f.kind === 'quick') assert.deepEqual(ward('player')[0].status.ward, QUICK.first);
    if (f.kind === 'circle') assert.ok(s.win.clock, 'overtime');
  }
  for (let i = 0; i < RANKS.length; i++) for (const k of KIND_IDS) { const p = playOf(i, k); assert.ok(p.word && p.draft >= 1); if (k !== 'duel') assert.ok(p.think, 'double AP would think on its own otherwise'); }
});

test('the re-roll: another kind of fight with the same commander, for this fight only, never for a rank-up fight', () => {
  for (let seed = 1; seed < 12; seed++) for (let n = 0; n < 12; n++) {
    const a = at({ seed, n, div: 4, gate: 2 }), b = reroll(a), c = reroll(b), d = reroll(c);
    assert.equal(new Set([a, b, c].map(kindFor)).size, 3); assert.notEqual(kindFor(b), kindFor(at({ seed, n: n + 1, div: 4, gate: 2 })), 'not what comes next anyway');
    assert.deepEqual(d, a, 'round it goes to the same fight'); assert.deepEqual(foeFor(d), foeFor(a));
    assert.equal(foeFor(b).cmd, foeFor(a).cmd); assert.ok(isValidTeam(foeFor(b).team, KINDS[kindFor(b)].size));
    for (const w of ['win', 'loss', 'draw']) assert.deepEqual(settle(b, w), settle(a, w), 'the same points, and the next fights come as dealt');
    assert.equal(settle(b, 'win').rec.swap, undefined); assert.equal(cleanRank(b).swap, b.swap); assert.equal(cleanRank({ ...a, swap: 'x' }).swap, undefined);
  }
  const door = at({ div: 2, pts: 100 }); assert.ok(!canReroll(door)); assert.equal(kindFor({ ...door, swap: 'quick' }), 'duel');
  assert.ok(REROLL.win > 0 && REROLL.win < REROLL.cost);
  const st = mem(), p = createProfile(st); p.rerollRank(); assert.equal(kindFor(createProfile(st).rank), kindFor(p.rank)); assert.notEqual(kindFor(p.rank), 'quick');
});
test('subs in every ranked fight: a full, legal bench for both at every rank, 1 / 2 / 2 seats, a small zone on the small board', () => {
  for (let div = 0; div <= LEGEND; div += 2) for (let n = 0; n < 6; n++) for (const pts of [0, 100]) {
    const rec = at({ div, n, pts, gate: Math.floor(div / DIVS), seed: 7 + n }), f = foeFor(rec), team = f.team || ORIGINAL_TEAM, seats = { quick: 1, duel: 2, circle: 2 }[f.kind];
    assert.equal(f.bench.length, seats); assert.equal(new Set(f.bench).size, seats); for (const t of f.bench) assert.ok(benchable(t, team), t + ' ' + team);
    const mine = ROSTER.filter((t) => squadCost(t) === 1), s = createState({ ...fieldOf(f), subs: subsOf(f, mine.slice(-seats)), seed: 4, teams: { player: mine.slice(0, KINDS[f.kind].size), enemy: f.team }, commanders: { player: 'cleo', enemy: f.cmd || 'mist' } });
    assert.deepEqual(benchOf(s, 'enemy').map((u) => u.type), f.bench); assert.equal(benchOf(s, 'player').length, seats); assert.equal(s.subs.cost, SAFE.cost); assert.ok(s.subs.walk);
    for (const u of s.units.filter((q) => f.kind === 'quick' && !q.id.endsWith('symbol'))) assert.ok(inZoneTile(s, u.team, u.x, u.z), 'the start tiles are inside');
    if (f.kind === 'quick') assert.ok(!inZoneTile(s, 'player', s.home.player.x + 2, s.home.player.z - 2), 'not half the board');
  }
});
