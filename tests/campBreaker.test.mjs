// v2.258 the computer notices a camp, plays against it and remembers it (campWatch.js, campBreaker.js; Justin 2026-12-31).
import test from 'node:test'; import assert from 'node:assert/strict';
import { createState, endTurn, symbolOf, livingUnits, cfgOf, mulberry32 } from '../src/rules.js';
import { campSquad, camping, camped } from '../src/campWatch.js';
import { createForesight, thinksAhead, act } from '../src/foresight.js';
import { quickRule } from '../src/quickQuota.js';
const make = (mine, o = {}) => createState({ squad: 3, map: 'quickAshford', win: 'quick', bigTurns: quickRule('skirmish'), seed: 5, teams: { player: mine, enemy: ['ironKnight', 'seaSerpent', 'wraith'] }, commanders: { player: 'cleo', enemy: 'kael' }, breakCamps: true, ...o });
const PLAIN = ['shadowFiend', 'talia', 'wraith'];
const people = (s, t) => livingUnits(s, t).filter((u) => !cfgOf(u).isSymbol);
const home = (s) => people(s, 'player').forEach((u, i) => Object.assign(u, [{ x: 0, z: 3 }, { x: 1, z: 3 }, { x: 2, z: 3 }][i]));
const away = (s) => people(s, 'player').forEach((u, i) => Object.assign(u, { x: 5, z: 1 + i }));
test('two turns at home in a row = a camp, going out makes it stop', () => {
  const s = make(PLAIN), round = (f) => { f(s); endTurn(s); endTurn(s); };
  Object.assign(symbolOf(s, 'player'), { x: 0, z: 5 });
  assert.equal(camping(s, 'player'), false); round(home); assert.equal(camping(s, 'player'), false); round(home); assert.equal(camping(s, 'player'), true);
  round(home); assert.equal(camped(s, 'player'), true); round(away); round(away); round(away); assert.equal(camping(s, 'player'), false); assert.equal(camped(s, 'player'), false);
});
test('a squad made for it, or a camper of the last fight, meets a prepared computer from turn 1', () => {
  for (const t of [['rio', 'flameDragon'], ['ezra', 'lucienHealer', 'bram']]) { const s = make(t); assert.ok(campSquad(s, 'player')); assert.ok(camping(s, 'player')); }
  assert.equal(camping(make(PLAIN), 'player'), false); assert.equal(camping(make(PLAIN, { breakCamps: { ready: true } }), 'player'), true); assert.equal(make(PLAIN, { breakCamps: { tries: 6 } }).breakCamps, 6);
});
test('without the switch nothing is watched (story, daily, practice)', () => {
  const s = make(['rio', 'flameDragon'], { breakCamps: false }); assert.equal(s.camp, undefined); assert.equal(camping(s, 'player'), false);
  
});
test('duels without thinking ahead stay as they were', () => { const s = createState({ commanders: { player: 'cleo', enemy: 'kael' } }); assert.equal(thinksAhead(s, 'normal'), false); });
test('its turns against a camp are legal and end, and planning leaves the fight alone', () => {
  for (const o of [{}, { win: null, map: 'khemet', bigTurns: false }]) for (let seed = 1; seed < 4; seed++) {
    const s = make(['rio', 'flameDragon'], { ...o, seed }), rng = mulberry32(seed), mind = createForesight(); endTurn(s);
    let n = 0, a; do { const was = JSON.stringify(s); a = mind.next(s, 'enemy', 'normal', rng); assert.equal(JSON.stringify(s), was); if (a.type !== 'end') assert.ok(act(s, a, rng), JSON.stringify(a)); } while (a.type !== 'end' && !s.winner && n++ < 60);
    assert.ok(n < 60);
  }
});
