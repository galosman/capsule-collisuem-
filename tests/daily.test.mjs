import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, ROSTER, isValidTeam, RARE, performAttack, unitById } from '../src/rules.js';
import { COMMANDER_IDS } from '../src/commanders.js';
import { ARENAS } from '../src/arenas.js';
import { FIGHTS } from '../src/dailyFights.js';
import { GOALS, goalText, goalMet } from '../src/goals.js';
import { BOARDS, dayNumber, untilNext, waitText, dailyFight, dailySetup, dailyDice, dailyResult, shareText, shareUrl, createDailySave, GAVE_UP } from '../src/daily.js';

const mem = () => { const m = {}; return { m, getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };

test('the day changes at midnight on the player\'s clock, never skips or repeats', () => {
  assert.equal(dayNumber(new Date(2026, 11, 25, 0, 0, 1)), 1); assert.equal(dayNumber(new Date(2026, 11, 25, 23, 59)), 1); assert.equal(dayNumber(new Date(2026, 11, 26, 0, 0)), 2);
  for (let i = 0, d = new Date(2026, 11, 25, 12); i < 800; i++, d.setDate(d.getDate() + 1)) assert.equal(dayNumber(d), i + 1);   // leap years and clock changes included
  assert.equal(dayNumber(new Date(2020, 0, 1)), 1);
  assert.equal(waitText(untilNext(new Date(2027, 0, 5, 21, 30))), '2 h 30 min'); assert.equal(waitText(20000), '1 min');
});
test('every fight in the list can be played: known people, 3 slots, a board, a goal', () => {
  assert.ok(FIGHTS.length >= 90);
  FIGHTS.forEach((_, i) => {
    const f = dailyFight(i + 1);
    assert.ok(BOARDS[f.map] && ARENAS[f.map], f.map); assert.ok(GOALS[f.goal.id] && !/undefined|NaN/.test(goalText(f.goal)), 'goal of day ' + (i + 1));
    for (const c of [f.cmd, f.foeCmd]) assert.ok(COMMANDER_IDS.includes(c), c); assert.notEqual(f.cmd, f.foeCmd);
    for (const t of [f.team, f.foeTeam]) { assert.ok(isValidTeam(t, 3), t.join()); assert.ok(t.every((u) => ROSTER.includes(u) && !RARE.includes(u))); }
    const s = createState(dailySetup(f)); assert.deepEqual(s.units.filter((u) => u.team === 'player' && u.type !== 'symbol').map((u) => u.type).sort(), [...f.team].sort());
    assert.equal(s.board.length, 6); assert.equal(s.ap, 8); assert.equal(s.win.mode, 'quick');
  });
  for (let i = 1; i < FIGHTS.length; i++) assert.notEqual(FIGHTS[i][0], FIGHTS[i - 1][0], 'another board every day');
  assert.deepEqual({ ...dailyFight(FIGHTS.length + 1), n: 0, seed: 0 }, { ...dailyFight(1), n: 0, seed: 0 });
});
test('boards look the same from both sides', () => {
  for (const [id, b] of Object.entries(BOARDS)) { assert.equal(b.rows.length, 6); assert.deepEqual(b.rows.map((r) => [...r].reverse().join('')).reverse(), b.rows, id); }
});
test('the same moves have the same luck, on every phone and after a reload', () => {
  const f = dailyFight(1), a = createState(dailySetup(f)), b = JSON.parse(JSON.stringify(createState(dailySetup(f))));
  assert.deepEqual(a, createState(dailySetup(f)));
  const roll = (s) => { const d = dailyDice(f.seed, s); return [d(), d(), d()]; };
  assert.deepEqual(roll(a), roll(b)); const was = roll(a); a.units[1].hp -= 1; assert.notDeepEqual(roll(a), was); assert.notDeepEqual(roll(b), (() => { const d = dailyDice(f.seed + 31, b); return [d(), d(), d()]; })());
});
test('KOs are kept per turn and end up in the text, without giving the fight away', () => {
  const s = createState(dailySetup(dailyFight(1))), me = s.units.find((u) => u.team === 'player' && u.type !== 'symbol'), foe = s.units.find((u) => u.team === 'enemy' && u.type !== 'symbol');
  foe.x = me.x; foe.z = me.z - 1; foe.hp = 1; for (const u of s.units) if (u !== foe && u !== me && u.x === foe.x && u.z === foe.z) { u.x = 5; u.z = 5; } s.board[foe.z][foe.x] = 'Plains'; s.turnNumber = 2;
  performAttack(s, me, unitById(s, foe.id), () => 0.99); assert.deepEqual(s.win.falls, [[2, 'enemy']]);
  s.winner = 'player'; s.winReason = 'objective'; s.turnNumber = 3; s.win.falls.push([3, 'player'], [3, 'enemy']);
  const r = dailyResult(s, true), t = shareText(4, r, shareUrl('https://x.io/game/index.html?dev#a'));
  assert.equal(t, 'Capsule Coliseum · Daily Fight #4\n🏆 Won in 3 turns ⭐\n⬜ 💥 💥💀\nCan you beat that? https://x.io/game/?daily');
  s.winReason = 'symbol'; assert.match(shareText(4, dailyResult(s), 'u'), /👑/); s.winner = 'enemy'; assert.match(shareText(4, dailyResult(s), 'u'), /Beaten in turn 3\n.*☠️/); s.winner = 'draw'; assert.match(shareText(4, dailyResult(s), 'u'), /Draw after 3/);
  assert.match(shareText(4, GAVE_UP, 'u'), /Walked out\nCan you do better/);
});
test('the first result of a day stays; a broken save is no problem', () => {
  const st = mem(), d = createDailySave(st), win = { won: 1, turns: 4, goal: true, rounds: [{ k: 1, l: 0 }, { k: 1, l: 0, c: true }] };
  assert.equal(d.settle(3, win), true); assert.equal(d.settle(3, GAVE_UP), false); assert.deepEqual(createDailySave(st).get(3), win); assert.equal(createDailySave(st).won, 1);
  for (const bad of ['nope', '5', '{"days":{"1":{"won":7},"x":{"won":1},"2":{"won":1,"rounds":5}}}']) { const m = mem(); m.setItem('capsule.daily.v1', bad); const q = createDailySave(m); assert.equal(q.get(1), null); assert.ok(q.played <= 1); }
  assert.equal(createDailySave(null).get(1), null);
});
test('goals: only after a win, each one says what it means', () => {
  const s = createState(dailySetup(dailyFight(1))); s.turnNumber = 4; for (const id in GOALS) assert.equal(goalMet({ id, n: 9 }, s), false);
  s.winner = 'player'; s.winReason = 'objective';
  assert.ok(goalMet({ id: 'fast', n: 4 }, s)); assert.ok(!goalMet({ id: 'fast', n: 3 }, s)); assert.ok(goalMet({ id: 'clean' }, s)); s.win.score.enemy = 1; assert.ok(!goalMet({ id: 'clean' }, s));
  assert.ok(!goalMet({ id: 'crown' }, s)); assert.ok(goalMet({ id: 'calm' }, s)); s.ult.player.used = 1; assert.ok(!goalMet({ id: 'calm' }, s)); s.ult.player.used = 0; s.ult.player.spent = { 'player-x': 1 }; assert.ok(!goalMet({ id: 'calm' }, s));
  assert.ok(goalMet({ id: 'healthy' }, s)); s.units.find((u) => u.team === 'player' && u.type !== 'symbol').hp = 5; assert.ok(!goalMet({ id: 'healthy' }, s));
  assert.equal(goalMet({ id: 'gone' }, s), false); assert.equal(goalText(null), '');
});
