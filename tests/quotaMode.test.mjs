// "Make Your Quota" (src/quotaMode.js): who fills how much, two Quotas = 100%, the moving circle, fair maps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, endTurn, cfgOf, cloneState, livingUnits, decideByHealth } from '../src/rules.js';
import { QUOTA, fillFor, fillNow, inCircle, nextMark } from '../src/quotaMode.js';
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
  const e = round(s).find((v) => v.type === 'fill'); assert.equal(s.win.score.player, 50); assert.ok(e.made && e.moved && !e.won); assert.equal(nextMark(s, 'player'), 100);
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

/* ---- the clock, three versions on trial ---- */
const clocked = (clock) => make({ winOpts: { clock } });
const quiet = (s) => { for (const u of s.units) if (!cfgOf(u).isSymbol) { u.x = u.team === 'player' ? 0 : s.board.length - 1; } };
test('no clock unless asked for', () => { assert.equal(make().win.clock, undefined); });
test('hit: time up hurts everybody outside, never kills, spares the commander, and the circle moves', () => {
  const s = clocked('hit'), n = QUOTA.clock.hit.rounds; put(s, 'player', 1); put(s, 'enemy', 1);
  const weak = livingUnits(s, 'player').find((u) => !cfgOf(u).isSymbol && !s.win.spots[0].tiles.some((t) => t.x === u.x && t.z === u.z)); weak.hp = 3;
  const hp = new Map(s.units.map((u) => [u.id, u.hp])), tiles = s.win.spots[0].tiles; let ev = [];
  for (let i = 0; i < n; i++) { endTurn(s); ev = endTurn(s); }
  const c = ev.find((e) => e.type === 'clock' && e.hits); assert.ok(c); assert.equal(weak.hp, 1); assert.equal(s.win.no, 1); assert.equal(s.win.clock.left, n);
  for (const u of livingUnits(s)) { const safe = cfgOf(u).isSymbol || tiles.some((t) => t.x === u.x && t.z === u.z); assert.equal(c.hits.some((h) => h.unitId === u.id), !safe, u.id); assert.ok(safe ? u.hp >= hp.get(u.id) : u.hp >= 1); }
});
test('most: the higher % wins when time is up, level = the next % wins', () => {
  const s = clocked('most'); s.win.score.enemy = 5; s.win.clock.left = 1; quiet(s); round(s); assert.equal(s.winner, 'enemy'); assert.equal(s.winReason, 'objective');
  const q = clocked('most'); q.win.clock.left = 1; quiet(q); round(q); assert.equal(q.winner, null); assert.ok(q.win.clock.sudden);
  put(q, 'player', 1); round(q); assert.equal(q.winner, 'player');
});
test('beat: the lower % starts again at 0 and has to get past the higher one in time', () => {
  const start = () => { const s = clocked('beat'); s.win.score.player = 24; s.win.score.enemy = 12; s.win.clock.left = 1; quiet(s); round(s); return s; };
  const s = start(); assert.equal(s.win.clock.chaser, 'enemy'); assert.equal(s.win.clock.beat, 24); assert.equal(s.win.score.enemy, 0); assert.equal(s.win.no, 1);
  put(s, 'player', 3); round(s); assert.equal(s.win.score.player, 24, 'the leader only defends now');
  s.win.clock.left = 1; quiet(s); round(s); assert.equal(s.winner, 'player');
  const q = start(); q.win.score.enemy = 24; put(q, 'enemy', 1); round(q); assert.equal(q.winner, 'enemy');
  const l = clocked('beat'); l.win.clock.left = 1; quiet(l); round(l); assert.equal(l.win.clock.chaser, undefined); assert.equal(l.win.clock.left, QUOTA.clock.beat.rounds);
});
