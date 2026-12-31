// "Make Your Quota" (src/quotaMode.js): who fills how much, two Quotas = 100%, the moving circle, fair maps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, endTurn, cfgOf, cloneState, livingUnits, decideByHealth } from '../src/rules.js';
import { QUOTA, circlePlan, fillFor, fillNow, inCircle, nextMark } from '../src/quotaMode.js';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ARENAS } from '../src/arenas.js';

const six = ['ironKnight', 'flameDragon', 'forestGolem', 'shadowFiend', 'seaSerpent', 'briarbow'];
const make = (o = {}) => createState({ map: 'court', squad: 6, win: 'quota', teams: { player: six, enemy: six }, commanders: { player: 'cleo', enemy: 'kael' }, ...o });
const men = (s, team) => livingUnits(s, team).filter((u) => !cfgOf(u).isSymbol);
function put(s, team, n, from = 0) { men(s, team).slice(0, n).forEach((u, i) => { const t = s.win.spots[0].tiles[from + i]; u.x = t.x; u.z = t.z; }); }
const round = (s) => [...endTurn(s), ...endTurn(s)];

test('one to three people are big steps, everybody after that adds very little', () => {
  const f = [0, 1, 2, 3, 4, 5, 6].map(fillFor); for (const n of [1, 2, 3]) assert.ok(f[n] - f[n - 1] >= 4); for (const n of [4, 5, 6]) assert.equal(f[n] - f[n - 1], 1);
});
test('counted once a round, after both teams have gone; more people = the %, a tie = nobody', () => {
  const s = make(); put(s, 'player', 3); put(s, 'enemy', 1, 10);
  assert.equal(fillNow(s, 'player'), fillFor(3)); assert.equal(fillNow(s, 'enemy'), 0);
  assert.ok(!endTurn(s).some((v) => v.type === 'fill')); assert.equal(s.win.score.player, 0);
  const e = endTurn(s).find((v) => v.type === 'fill'); assert.equal(e.team, 'player'); assert.equal(s.win.score.player, fillFor(3));
  put(s, 'enemy', 3, 10); assert.ok(!round(s).some((v) => v.type === 'fill')); assert.equal(s.win.score.player, fillFor(3));
});
test('the commander does not count, a Quota stops at its 50%', () => {
  const s = make(), c = s.units.find((u) => u.team === 'player' && cfgOf(u).isSymbol), t = s.win.spots[0].tiles[0]; c.x = t.x; c.z = t.z;
  assert.equal(inCircle(s, 'player'), 0); put(s, 'player', 3, 5); s.win.score.player = 45;
  const e = round(s).find((v) => v.type === 'fill'); assert.equal(s.win.score.player, 50); assert.ok(e.made && e.moved && !e.won); assert.deepEqual(s.win.makers, Object.fromEntries(men(s, 'player').slice(0, 3).map((u) => [u.id, 1]))); assert.equal(nextMark(s, 'player'), 100);
});
test('two Quotas = 100% = the win, for either team; nobody loses what they have', () => {
  for (const team of ['player', 'enemy']) {
    const s = make(), other = team === 'player' ? 'enemy' : 'player'; s.win.score[other] = 30; let k = 0;
    while (!s.winner && k++ < 20) { put(s, team, 3); for (const u of men(s, other)) { u.x = 15; u.z = 0; } round(s); }
    assert.equal(s.winner, team); assert.equal(s.winReason, 'objective'); assert.deepEqual(s.win.score, { [team]: 100, [other]: 30 }); assert.equal(s.win.no, 1);
  }
});
test('the next spot shows when a Quota is close and is the one the circle moves to; with `stay` it stays', () => {
  const s = make(); put(s, 'player', 1); round(s); assert.equal(s.win.next, null);
  s.win.score.player = 50 - QUOTA.warn - 1; round(s); const n = s.win.next.cx; s.win.score.player = 49; round(s); assert.equal(s.win.no, 1); assert.equal(s.win.spots[0].cx, n); assert.equal(s.win.next, null);
  s.win.score.player = 90; put(s, 'player', 1); round(s); assert.equal(s.win.next, null, 'the winning Quota moves nothing');
  const q = make({ winOpts: { stay: true } }); q.win.score.player = 49; put(q, 'player', 1); round(q); assert.equal(q.win.score.player, 50); assert.equal(q.win.next, null); assert.equal(q.win.spots[0].cx, 7.5);
});
test('at the turn limit the higher % wins', () => { const s = make(); s.win.score.enemy = 11; decideByHealth(s); assert.equal(s.winner, 'enemy'); });
test('undo (a JSON copy) keeps everything', () => { const s = make(); put(s, 'player', 2); endTurn(s); const c = cloneState(s); round(s); round(c); assert.deepEqual(c.win, s.win); });
test('QUOTA.base is the only thing that changes commander health here', () => {
  const hp = (s) => s.units.find((u) => cfgOf(u).isSymbol).maxHp; assert.equal(hp(make()), Math.round(hp(make({ win: null })) * QUOTA.base));
});
for (const id of ['court14', 'court', 'court24']) test(id + ' is the same for both teams, and every place of the circle is free ground', () => {
  const r = ARENAS[id].rows, n = r.length;
  for (let z = 0; z < n; z++) { assert.equal(r[z].length, n); for (let x = 0; x < n; x++) { assert.equal(r[z][x], r[x][z]); assert.equal(r[z][x], r[n - 1 - z][n - 1 - x]); } }
  const s = make({ map: id, winOpts: { stay: false } });
  for (let k = 0; k < 3; k++) { assert.equal(s.win.spots[0].tiles.length, 32); for (const t of s.win.spots[0].tiles) assert.equal(r[t.z][t.x], '.'); s.win.score.player = 49; put(s, 'player', 1); round(s); }
});
test('every size: fair for both, a free circle in the middle, a full squad at home', () => {
  for (const id of ['court12', 'court13', 'court14', 'court15', 'lane']) {
    const s = make({ map: id }), r = ARENAS[id].rows, n = r.length;
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) assert.equal(r[z][x], r[n - 1 - z][n - 1 - x], id);
    for (const t of s.win.spots[0].tiles) assert.equal(r[t.z][t.x], '.', id);
    assert.equal(men(s, 'player').length, 6); for (const u of s.units) assert.ok('.FI'.includes(r[u.z][u.x]), id + ' ' + u.id);
  }
});
test('the 10x16 map is 10 wide, and the circle never moves off it', () => {
  assert.ok(ARENAS.lane.rows.every((r) => r.replace(/_/g, '').length === 10)); assert.equal(make({ map: 'lane', winOpts: { stay: false } }).win.stay, true);
});
test('every capsule can walk or hop to the enemy base from every start tile of the public map', () => {
  assert.equal(execFileSync(process.execPath, [fileURLToPath(new URL('../tools/arena-check.mjs', import.meta.url)), 'court14'], { encoding: 'utf8' }).trim(), 'court14 OK');
});
test('the circle moves after every Quota unless told to stay', () => { const s = make(); assert.equal(s.win.stay, false); s.win.score.enemy = 49; put(s, 'enemy', 1); round(s); assert.notEqual(s.win.spots[0].cx, 7.5); });

/* ---- overtime ---- */
const { from, every, hurt } = QUOTA.overtime;
const ot = () => make({ winOpts: { overtime: true } });
const apart = (s) => { for (const u of men(s, 'player')) u.x = 0; for (const u of men(s, 'enemy')) u.x = s.board.length - 1; };
test('no overtime unless asked for', () => { assert.equal(make().win.clock, undefined); });
test('the timer starts at round 7 and the first heavy hit lands when it runs out, then again and again', () => {
  const s = ot(), hits = [], starts = [];
  while (s.turnNumber < from + 2 * every && !s.winner) { apart(s); for (const u of s.units) u.hp = u.maxHp; const n = s.turnNumber; for (const e of round(s)) if (e.type === 'clock') { if (e.hits) hits.push(n); if (e.start) starts.push(s.turnNumber); } }
  assert.deepEqual(starts, [from]); assert.deepEqual(hits, [from + every - 1, from + 2 * every - 1]);
});
test('a heavy hit costs everybody outside, never kills, spares the commander, and the circle moves', () => {
  const s = ot(); apart(s); put(s, 'player', 1); put(s, 'enemy', 1, 9); s.win.clock.left = 1;
  const inside = [men(s, 'player')[0], men(s, 'enemy')[0]].map((u) => u.id), weak = men(s, 'player')[3]; weak.hp = 3;
  const ev = round(s).find((e) => e.hits); assert.equal(weak.hp, 1); assert.equal(s.win.no, 1); assert.equal(s.win.clock.left, every);
  for (const u of livingUnits(s)) { const h = ev.hits.find((x) => x.unitId === u.id), safe = cfgOf(u).isSymbol || inside.includes(u.id); assert.equal(!h, safe, u.id); if (h && u !== weak) assert.equal(h.dmg, Math.round(u.maxHp * hurt)); }
});
test('a commander fighting on the field is spared too, the rest of the squad is not', () => {
  const s = make({ winOpts: { overtime: true }, commanders: { player: 'kael', enemy: 'cleo' }, field: { player: { advisor: 'enforcerRecruit' } } });
  const lead = s.units.find((u) => u.team === 'player' && u.cmd && !cfgOf(u).isSymbol); assert.ok(lead);
  apart(s); s.win.clock.left = 1; const ev = round(s).find((e) => e.hits);
  assert.ok(!ev.hits.some((h) => h.unitId === lead.id)); assert.equal(lead.hp, lead.maxHp); assert.ok(ev.hits.some((h) => s.units.find((u) => u.id === h.unitId).team === 'player'));
});
test('a Quota made as the timer runs out moves the circle, so the hit waits a round', () => {
  const s = ot(); apart(s); s.win.score.player = 49; put(s, 'player', 1); s.win.clock.left = 1;
  const ev = round(s); assert.ok(ev.find((e) => e.type === 'fill').made); assert.ok(!ev.some((e) => e.hits)); assert.equal(s.win.clock.left, 1);
  apart(s); assert.ok(round(s).some((e) => e.hits));
});

test('circlePlan says when the circle goes away', () => {
  const s = make({ winOpts: { overtime: true } }); assert.deepEqual(circlePlan(s), { clock: false, left: 0, last: false, moves: false });
  put(s, 'player', 3); s.win.score.player = 40; assert.ok(circlePlan(s).moves, 'a Quota is about to be made'); s.win.score.player = 90; assert.ok(!circlePlan(s).moves, 'the winning one moves nothing');
  s.win.score.player = 0; Object.assign(s.win.clock, { over: true, left: 2 }); assert.deepEqual(circlePlan(s), { clock: true, left: 2, last: false, moves: false });
  s.win.clock.left = 1; const p = circlePlan(s), no = s.win.no; assert.ok(p.last && p.moves); round(s); assert.equal(s.win.no, no + 1);
});
