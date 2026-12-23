// "Make Your Quota" (src/quotaMode.js): who fills how much, the watch, what a miss costs, the moving circle, fair maps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, endTurn, cfgOf, cloneState, livingUnits } from '../src/rules.js';
import { QUOTA, fillFor, fillNow, inCircle } from '../src/quotaMode.js';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ARENAS } from '../src/arenas.js';

const six = ['ironKnight', 'flameDragon', 'forestGolem', 'shadowFiend', 'seaSerpent', 'briarbow'];
const make = (o = {}) => createState({ map: 'court', squad: 6, win: 'quota', teams: { player: six, enemy: six }, commanders: { player: 'cleo', enemy: 'kael' }, ...o });
const men = (s, team) => livingUnits(s, team).filter((u) => !cfgOf(u).isSymbol);
function put(s, team, n, from = 0) { men(s, team).slice(0, n).forEach((u, i) => { const t = s.win.spots[0].tiles[from + i]; u.x = t.x; u.z = t.z; }); }
const round = (s) => [...endTurn(s), ...endTurn(s)];

test('one to three people are big steps, everybody after that adds very little', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6].map(fillFor), [0, 10, 18, 25, 27, 28, 29]);
});
test('only the side with more people fills, at the end of its own turn; a tie freezes both', () => {
  const s = make(); put(s, 'player', 3); put(s, 'enemy', 1, 10);
  assert.equal(fillNow(s, 'player'), 25); assert.equal(fillNow(s, 'enemy'), 0);
  const e = endTurn(s).find((v) => v.type === 'fill'); assert.equal(e.add, 25); assert.equal(s.win.score.player, 25);
  put(s, 'enemy', 3, 10); assert.equal(inCircle(s, 'enemy'), 3); assert.equal(fillNow(s, 'enemy'), 0);
  assert.ok(!endTurn(s).some((v) => v.type === 'fill'));
});
test('the commander does not count, a full Quota stops at its goal', () => {
  const s = make(), c = s.units.find((u) => u.team === 'player' && cfgOf(u).isSymbol), t = s.win.spots[0].tiles[0]; c.x = t.x; c.z = t.z;
  assert.equal(inCircle(s, 'player'), 0); put(s, 'player', 3, 5); s.win.score.player = 40; endTurn(s); assert.equal(s.win.score.player, QUOTA.need[0]);
});
test('watch at zero: only the short team pays, commander too, then a bigger Quota starts somewhere else', () => {
  const s = make({ seed: 1, winOpts: { stay: false } }); s.win.left = 1; s.win.score.player = s.win.need;
  const foes = livingUnits(s, 'enemy').map((u) => [u, u.hp]), mine = livingUnits(s, 'player').map((u) => u.hp), at = s.win.spots[0].cx, e = round(s).find((v) => v.type === 'quota');
  assert.deepEqual(e.late, ['enemy']); for (const [u, hp] of foes) assert.equal(u.hp, hp - Math.ceil(u.maxHp * QUOTA.pay[0]));
  assert.deepEqual(livingUnits(s, 'player').map((u) => u.hp), mine);
  assert.equal(s.win.need, QUOTA.need[1]); assert.deepEqual(s.win.score, { player: 0, enemy: 0 }); assert.equal(s.win.left, QUOTA.rounds[1]); assert.equal(s.win.spots[0].cx, at + QUOTA.side);
});
test('the next spot shows two rounds early and is the one the circle moves to; with `stay` it stays', () => {
  const s = make({ winOpts: { stay: false } }); s.win.left = 4; round(s); assert.equal(s.win.next, null); round(s); assert.equal(s.win.left, 2);
  const n = s.win.next.cx; round(s); round(s); assert.equal(s.win.no, 1); assert.equal(s.win.spots[0].cx, n);
  const q = make({ winOpts: { stay: true } }); q.win.left = 1; round(q); assert.equal(q.win.next, null); assert.equal(q.win.spots[0].cx, 7.5);
});
test('a commander can fall to a missed Quota; both at once = whoever filled more', () => {
  const low = (s, t) => { s.units.find((u) => u.team === t && cfgOf(u).isSymbol).hp = 1; };
  let s = make(); s.win.left = 1; low(s, 'enemy'); round(s); assert.equal(s.winner, 'player'); assert.equal(s.winReason, 'objective');
  s = make(); s.win.left = 1; low(s, 'enemy'); low(s, 'player'); s.win.score.enemy = 10; round(s); assert.equal(s.winner, 'enemy');
  s = make(); s.win.left = 1; low(s, 'enemy'); low(s, 'player'); round(s); assert.equal(s.winner, 'draw');
});
test('undo (a JSON copy) keeps everything', () => { const s = make(); put(s, 'player', 2); endTurn(s); const c = cloneState(s); round(s); round(c); assert.deepEqual(c.win, s.win); });
test('commanders are tougher here and nowhere else', () => {
  const hp = (s) => s.units.find((u) => cfgOf(u).isSymbol).maxHp; assert.equal(hp(make()), Math.round(hp(make({ win: null })) * QUOTA.base));
});
for (const id of ['court14', 'court', 'court24']) test(id + ' is the same for both teams, and every place of the circle is free ground', () => {
  const r = ARENAS[id].rows, n = r.length;
  for (let z = 0; z < n; z++) { assert.equal(r[z].length, n); for (let x = 0; x < n; x++) { assert.equal(r[z][x], r[x][z]); assert.equal(r[z][x], r[n - 1 - z][n - 1 - x]); } }
  const s = make({ map: id, winOpts: { stay: false } });
  for (let k = 0; k < 3; k++) { assert.equal(s.win.spots[0].tiles.length, 32); for (const t of s.win.spots[0].tiles) assert.equal(r[t.z][t.x], '.'); s.win.left = 1; for (const u of s.units) u.hp = u.maxHp; round(s); }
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
test('the circle moves after every Quota unless told to stay', () => { const s = make(); assert.equal(s.win.stay, false); s.win.left = 1; round(s); assert.notEqual(s.win.spots[0].cx, 7.5); });
