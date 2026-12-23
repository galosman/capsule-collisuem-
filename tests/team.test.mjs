import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG, ROSTER, ORIGINAL_TEAM, TEAM_SIZE, createState, isValidTeam, unitById, specialMoves, performMove,
  previewDamage, endTurn, mulberry32, key
} from '../src/rules.js';
import { createProfile } from '../src/profile.js';
import { playAiTurn, playGame } from './helpers.mjs';

const NEW = ['valkyrie', 'wraith', 'pyroclast', 'tidewarden', 'briarbow'];
const flat = (teams) => { const s = createState({ teams }); s.board = s.board.map((r) => r.map(() => 'Plains')); return s; };
const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('roster has the 5 originals, the 5 newer capsules, rare Solarion, the Enforcer the 4 humans, Rimeback and the 4 devotees', () => {
  assert.deepEqual(ROSTER, [...ORIGINAL_TEAM, ...NEW, 'solarion', 'enforcer', 'scrapper', 'thug', 'bountyHunter', 'enforcerRecruit', 'rimeback', 'horusBlade', 'compassScout', 'veiledSpy', 'trayServant', 'kira', 'talia', 'bram', 'ezra', 'jude', 'kaelYoung', 'londonBeak']);
  assert.equal(TEAM_SIZE, 5);
});

test('createState uses the chosen team and falls back to the originals', () => {
  const s = createState({ teams: { player: NEW } });
  assert.deepEqual(s.units.filter((u) => u.team === 'player').map((u) => u.type), ['symbol', ...NEW]);
  assert.deepEqual(s.units.filter((u) => u.team === 'enemy').map((u) => u.type), ['symbol', ...ORIGINAL_TEAM]);
  assert.equal(unitById(s, 'player-wraith').maxHp, 76);
  // invalid teams are ignored
  for (const bad of [['wraith'], [...NEW.slice(0, 4), 'wraith'], [...NEW.slice(0, 4), 'symbol'], [...NEW.slice(0, 4), 'nope']]) {
    assert.ok(!isValidTeam(bad));
    assert.deepEqual(createState({ teams: { player: bad } }).units.filter((u) => u.team === 'player').map((u) => u.type), ['symbol', ...ORIGINAL_TEAM]);
  }
  // default game unchanged
  assert.deepEqual(createState().units.map((u) => u.id), createState({ teams: null }).units.map((u) => u.id));
});

test('Wraith Phase Step works through performMove for 2 AP', () => {
  const s = flat({ player: NEW });
  const wraith = unitById(s, 'player-wraith'), tide = unitById(s, 'player-tidewarden');
  wraith.x = 4; wraith.z = 4; tide.x = 4; tide.z = 3;
  assert.deepEqual(specialMoves(s, wraith).map((m) => [m.x, m.z]), [[4, 2]]);
  const ev = performMove(s, wraith, 4, 2);
  assert.equal(ev.cost, 2); assert.equal(ev.skill, 'Phase Step'); assert.equal(s.ap, 4);
  assert.equal(specialMoves(s, unitById(s, 'player-valkyrie')).length, 0, 'Valkyrie has no dash any more');
});

test('Solarion is locked until the ladder is cleared (dev mode unlocks it)', () => {
  const store = memStore();
  const p = createProfile(store);
  const withSol = ['solarion', ...ORIGINAL_TEAM.slice(0, 4)];
  assert.ok(!p.isUnlocked('solarion'));
  assert.ok(!p.setTeam(withSol));
  for (let i = 0; i < 5; i++) p.clearStage(i);
  assert.ok(p.isUnlocked('solarion'));
  assert.ok(p.setTeam(withSol));
  assert.deepEqual(createProfile(store).team, withSol);
  // a locked Solarion in a hand-edited save is dropped
  store.setItem('capsule.profile.v1', JSON.stringify({ team: withSol }));
  assert.ok(!createProfile(store).team.includes('solarion'));
  assert.ok(createProfile(memStore(), { unlockAll: true }).setTeam(withSol));
});

test('Pyroclast is lava-proof and gets +2 attacking from lava; Tidewarden swims', () => {
  const s = flat({ player: NEW });
  const py = unitById(s, 'player-pyroclast'), foe = unitById(s, 'enemy-ironKnight');
  py.x = 4; py.z = 4; foe.x = 4; foe.z = 2;
  const onPlains = previewDamage(s, py, foe).normal;
  s.board[4][4] = 'Lava';
  const onLava = previewDamage(s, py, foe).normal;
  assert.ok(onLava >= Math.round((onPlains) * 1.0) + 2, `lava ${onLava} vs plains ${onPlains}`);
  endTurn(s); endTurn(s); // back to player: lava tick
  assert.equal(py.hp, py.maxHp);
  const tide = unitById(s, 'player-tidewarden');
  s.board[tide.z - 1][tide.x] = 'Water';
  assert.ok(performMove(s, tide, tide.x, tide.z - 1), 'enters water');
});

test('Briarbow heals in forest and shoots 3 tiles', () => {
  const s = flat({ player: NEW });
  const b = unitById(s, 'player-briarbow'); b.hp = 50; b.x = 4; b.z = 5;
  s.board[3][4] = 'Forest';
  const ev = performMove(s, b, 4, 3);   // Briarbow hops 2 tiles
  assert.equal(ev.heal, 8);
  assert.equal(CONFIG.monsters.briarbow.range, 3);
});

test('profile team: default, save, sanitise', () => {
  const store = memStore();
  const p = createProfile(store);
  assert.deepEqual(p.team, ORIGINAL_TEAM);
  assert.ok(!p.setTeam(['wraith']));
  assert.ok(!p.setTeam([...NEW.slice(0, 4), 'wraith']));
  assert.ok(p.setTeam(NEW));
  assert.deepEqual(createProfile(store).team, NEW, 'persists');
  store.setItem('capsule.profile.v1', JSON.stringify({ team: ['wraith', 'wraith', 'nope', 'symbol'] }));
  const q = createProfile(store);
  assert.equal(q.team.length, 5); assert.equal(q.team[0], 'wraith'); assert.equal(new Set(q.team).size, 5);
  // old saves without a team get the originals
  store.setItem('capsule.profile.v1', JSON.stringify({ wins: 3 }));
  assert.deepEqual(createProfile(store).team, ORIGINAL_TEAM);
});

test('AI plays full games with new-monster teams without illegal moves', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const rng = mulberry32(seed);
    const s = createState({ map: 'random', seed, teams: { player: NEW, enemy: [NEW[0], NEW[2], ...ORIGINAL_TEAM.slice(0, 3)] } });
    playGame(s, { player: (st) => playAiTurn(st, 'player', 'normal', rng), enemy: (st) => playAiTurn(st, 'enemy', 'normal', rng) });
    assert.ok(s.winner, 'game finished ' + seed);
  }
});
