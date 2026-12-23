import test from 'node:test';
import assert from 'node:assert/strict';
import { readDevMode, setDevMode } from '../src/devMode.js';
import * as PR from '../src/practice.js';
import { ROSTER, ORIGINAL_TEAM, CONFIG, endTurn, performAttack, performMove, movableTiles, symbolOf, unitById, unitAt, ultReady, isProp, terrainAt, canAttack } from '../src/rules.js';
import { COMMANDER_IDS } from '../src/commanders.js';
import { ARENA_ORDER } from '../src/arenas.js';

const mem = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, m }; };
const board = (o = {}) => PR.practiceState({ map: 'classic', cmds: { player: 'cleo', enemy: 'therma' }, lists: { player: ORIGINAL_TEAM, enemy: ORIGINAL_TEAM }, ...o });
const O = PR.PRACTICE_DEFAULTS;

test('dev switch: regular players never see it, ?dev works as before, the choice sticks', () => {
  const s = mem();
  assert.deepEqual(readDevMode('', s), { tester: false, dev: false, demo: false });
  setDevMode(s, true);
  assert.deepEqual(readDevMode('', s), { tester: false, dev: false, demo: false }, 'a stored choice alone opens nothing');
  const t = mem();
  assert.deepEqual(readDevMode('?dev', t), { tester: true, dev: true, demo: false });
  assert.deepEqual(readDevMode('', t), { tester: true, dev: false, demo: false }, 'the plain address stays the real game until the switch is used');
  setDevMode(t, false);
  assert.deepEqual(readDevMode('?dev', t), { tester: true, dev: false, demo: false }, 'off beats an old ?dev bookmark');
  setDevMode(t, true);
  assert.deepEqual(readDevMode('', t), { tester: true, dev: true, demo: false });
  setDevMode(t, 'demo');
  assert.deepEqual(readDevMode('?dev', t), { tester: true, dev: false, demo: true }, 'demo preview');
  setDevMode(t, 'off'); assert.equal(readDevMode('', t).demo, false);
  assert.equal(readDevMode('', mem(), true).demo, true, 'the demo switched on for everybody');
  setDevMode(t, 'on'); assert.deepEqual(readDevMode('', t, true), { tester: true, dev: true, demo: false });
  assert.deepEqual(readDevMode('?dev', null), { tester: true, dev: true, demo: false });
});

test('every map and commander builds a legal board', () => {
  for (const map of [...ARENA_ORDER, ...PR.storyMaps()]) for (const cmd of COMMANDER_IDS) {
    const s = board({ map, cmds: { player: cmd, enemy: 'kael' }, seed: 7 });
    assert.ok(PR.mapName(map));
    assert.equal(s.units.length, 12, map);
    const seen = new Set();
    for (const u of s.units) { const k = u.x + ',' + u.z; assert.ok(!seen.has(k), map + ' overlap'); seen.add(k); assert.ok(Number.isFinite(CONFIG.terrain[terrainAt(s, u.x, u.z)].move), map); }
  }
});

test('free roam: endless moves and AP on your turn only', () => {
  const s = board(); PR.fillPractice(s, O);
  const k = s.units.find((u) => u.id === 'player-ironKnight');   // normally one move a turn
  for (let i = 0; i < 6; i++) { const t = movableTiles(s, k)[0]; assert.ok(performMove(s, k, t.x, t.z)); PR.fillPractice(s, O); assert.equal(s.ap, PR.FREE_AP); }
  endTurn(s); PR.fillPractice(s, O); assert.equal(s.ap, 6);
  endTurn(s); PR.fillPractice(s, { ...O, free: false }); assert.equal(s.ap, 6);
});

test('no KOs: hits stop at 1 HP, then heal back to full or to the HP you set', () => {
  const s = board(); PR.fillPractice(s, O);
  const a = unitById(s, 'player-flameDragon'), d = unitById(s, 'enemy-forestGolem');
  a.x = 4; a.z = 4; d.x = 4; d.z = 3;
  for (const u of s.units) if (u !== a && u !== d && unitAt(s, u.x, u.z, u)) assert.fail('overlap');
  PR.setHp(s, d.id, 5); assert.ok(canAttack(s, a, d));
  performAttack(s, a, d, () => 0); assert.ok(d.alive); assert.ok(d.hp >= 1 && d.hp <= 2, 'stopped short of a KO (Therma shaves a point)');
  PR.fillPractice(s, O); assert.equal(d.hp, 5);
  PR.setHp(s, d.id, 9999); assert.equal(d.hp, d.maxHp);
  PR.fillPractice(s, { ...O, noKo: false }); d.hp = 5;
  performAttack(s, a, d, () => 0); assert.ok(!d.alive); assert.equal(s.winner, null);
  PR.restoreAll(s); assert.ok(d.alive && d.hp === d.maxHp);
});

test('losing every monster, the turn limit or a commander never ends practice', () => {
  const s = board(); PR.fillPractice(s, { ...O, noKo: false });
  for (const u of PR.pieces(s, 'enemy')) PR.removePiece(s, u.id);
  for (let i = 0; i < 140; i++) endTurn(s);
  assert.equal(s.winner, null);
  const c = symbolOf(s, 'enemy'); c.alive = false; c.hp = 0; s.winner = 'player';
  assert.deepEqual(PR.undoWin(s), [c.id]); assert.ok(c.alive && !s.winner);
});

test('add, move and remove any character', () => {
  const s = board({ map: 'azurea', lists: { player: [], enemy: [] } });
  for (const t of ROSTER.slice(0, PR.MAX_PIECES)) { const u = PR.addPiece(s, t, 'player', 5, 5, true); assert.ok(u, t); assert.ok(PR.canStand(s, u, u.x, u.z)); }
  assert.equal(PR.addPiece(s, ROSTER[0], 'player', 5, 5, true), null, 'limit');
  const a = PR.addPiece(s, 'ironKnight', 'enemy', 6, 2, true), b = PR.addPiece(s, 'ironKnight', 'enemy', 6, 2, true);
  assert.notEqual(a.id, b.id);
  assert.equal(PR.movePiece(s, a.id, b.x, b.z), false, 'occupied');
  const t = PR.standTiles(s, a)[0]; assert.ok(PR.movePiece(s, a.id, t.x, t.z));
  assert.deepEqual(PR.removePiece(s, a.id), [a.id]);
  assert.deepEqual(PR.removePiece(s, symbolOf(s, 'player').id), [], 'commanders stay');
});

test('ULT meter and AP controls', () => {
  for (const cmd of COMMANDER_IDS) {
    const s = board({ cmds: { player: cmd, enemy: 'kael' } });
    PR.setUltFill(s, 'player', 1); assert.ok(ultReady(s, 'player'), cmd);
    PR.setUltFill(s, 'player', 0); assert.ok(!ultReady(s, 'player'), cmd);
  }
  const s = board(); PR.setAp(s, 'player', 11); assert.equal(s.ap, 11);
  PR.setAp(s, 'enemy', 2); endTurn(s); assert.equal(s.ap, 2);
});

test('rebuilding keeps pieces where they stood; a fielded commander comes along once', () => {
  const at = [{ type: 'wraith', team: 'player', x: 3, z: 4, hp: 20 }];
  const s = board({ at, posts: { player: { x: 2, z: 6 }, enemy: { x: 7, z: 0 } } });
  const w = s.units.find((u) => u.type === 'wraith'); assert.deepEqual([w.x, w.z, w.hp], [3, 4, 20]);
  assert.equal(symbolOf(s, 'player').x, 2); assert.equal(s.units.filter((u) => !isProp(u)).length, 3);
  const f = board({ cmds: { player: 'orphan', enemy: 'cleo' }, field: { player: { advisor: 'kira' } }, lists: { player: ['wraith'], enemy: [] } });
  assert.equal(f.units.filter((u) => u.type === 'fieldOrphan').length, 1); assert.equal(PR.pieces(f, 'player').length, 1);
});
