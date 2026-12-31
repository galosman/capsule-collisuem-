// Kwame's String Loop (src/stringLoop.js): what each kind of tie does, and when it falls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, CONFIG, unitById, abilityTargets, performAbility, performAttack, performMove, movableTiles, endTurn, chebyshev, cloneState, previewDamage, roped, ropeSpot } from '../src/rules.js';
import { STRING, endOf, stringsOf } from '../src/stringLoop.js';
import { forecastAttack } from '../src/forecast.js';
import { planAction } from '../src/ai.js';

const dull = () => 0.999;
// An empty 8x8 board: `put` = [team, type, x, z]
function field(put, rock = []) {
  const s = createState({ board: null, map: 'classic', rng: dull });
  s.board = Array.from({ length: 8 }, () => Array(8).fill('Plains')); for (const [x, z, t] of rock) s.board[z][x] = t;
  const tpl = JSON.stringify(s.units.find((u) => !CONFIG.monsters[u.type].isSymbol));
  for (const u of s.units) if (!CONFIG.monsters[u.type].isSymbol) u.alive = false; else { u.x = u.team === 'player' ? 0 : 7; u.z = u.team === 'player' ? 7 : 0; }
  s.units = s.units.filter((u) => u.alive);
  put.forEach(([team, type, x, z], i) => { const hp = CONFIG.monsters[type].hp; s.units.push({ ...JSON.parse(tpl), id: team[0] + i, team, type, x, z, hp, maxHp: hp, alive: true, status: {} }); });
  s.ap = 20; return s;
}
const U = (s, id) => unitById(s, id);
const tie = (s, a, b) => performAbility(s, U(s, 'p0'), U(s, a).x, U(s, a).z, typeof b === 'string' ? endOf(U(s, b)) : endOf(b));

test('two enemies: a hit on one also hurts the other, for as long as the string holds', () => {
  const s = field([['player', 'warKwame', 3, 3], ['player', 'ironKnight', 2, 1], ['enemy', 'thug', 3, 1], ['enemy', 'scrapper', 5, 2]]);
  assert.ok(tie(s, 'e2', 'e3')); assert.equal(s.ap, 20 - STRING.cost);
  const f = forecastAttack(s, U(s, 'p1'), U(s, 'e2')), hp = U(s, 'e3').hp;
  const [ev] = performAttack(s, U(s, 'p1'), U(s, 'e2'), dull);
  assert.equal(ev.ties[0].unitId, 'e3'); assert.equal(ev.ties[0].damage, Math.round(ev.damage * STRING.carry)); assert.equal(U(s, 'e3').hp, hp - ev.ties[0].damage);
  assert.equal(f.list.find((c) => c.id === 'e3').to, U(s, 'e3').hp, 'the preview knows');
  endTurn(s);
  const d = chebyshev(U(s, 'e2'), U(s, 'e3'));
  assert.ok(movableTiles(s, U(s, 'e3')).length && movableTiles(s, U(s, 'e3')).every((t) => chebyshev(t, U(s, 'e2')) <= d), 'on a leash');
  endTurn(s); assert.equal(stringsOf(s).length, 0, 'gone at his next turn');
});

test('the other end can be knocked out by it, a wipeout included', () => {
  const s = field([['player', 'warKwame', 3, 3], ['player', 'ironKnight', 2, 1], ['enemy', 'thug', 3, 1], ['enemy', 'scrapper', 5, 2]]);
  tie(s, 'e2', 'e3'); U(s, 'e3').hp = 2; U(s, 'e2').hp = 5;
  const [ev] = performAttack(s, U(s, 'p1'), U(s, 'e2'), dull);
  assert.ok(ev.killed && ev.ties[0].killed); assert.equal(s.winner, 'player'); assert.equal(stringsOf(s).length, 0);
});

test('an enemy tied to him feels what his side takes at that end, not the other way round', () => {
  const s = field([['player', 'warKwame', 3, 3], ['enemy', 'thug', 4, 3], ['enemy', 'scrapper', 3, 4]]);
  tie(s, 'e1', 'p0'); const k = U(s, 'p0').hp;
  let [ev] = performAttack(s, U(s, 'p0'), U(s, 'e1'), dull); assert.equal(ev.ties, undefined); assert.equal(U(s, 'p0').hp <= k, true);
  endTurn(s); s.ap = 20; const e = U(s, 'e1').hp;
  [ev] = performAttack(s, U(s, 'e2'), U(s, 'p0'), dull);
  assert.equal(ev.ties[0].unitId, 'e1'); assert.equal(U(s, 'e1').hp, e - Math.round(ev.damage * STRING.carry));
});

test('two of yours split a blow, and the string never knocks anybody out', () => {
  const s = field([['player', 'warKwame', 3, 3], ['player', 'warSora', 4, 4], ['enemy', 'thug', 5, 4]]);
  const whole = previewDamage(s, U(s, 'e2'), U(s, 'p1')).normal; tie(s, 'p1', 'p0'); U(s, 'p0').hp = 3; endTurn(s); s.ap = 20;
  const [ev] = performAttack(s, U(s, 'e2'), U(s, 'p1'), dull);
  assert.equal(ev.ties[0].kind, 'share'); assert.equal(U(s, 'p0').hp, 1); assert.equal(ev.damage, whole - 2);
  const s2 = field([['player', 'warKwame', 3, 3], ['player', 'warSora', 4, 4], ['enemy', 'thug', 5, 4]]);
  tie(s2, 'p1', 'p0'); endTurn(s2); s2.ap = 20; const [e2] = performAttack(s2, U(s2, 'e2'), U(s2, 'p1'), dull);
  assert.equal(e2.ties[0].damage, Math.floor(whole / 2)); assert.equal(e2.damage + e2.ties[0].damage, whole);
});

test('tied to an object: no walking for one turn, fighting is fine, not twice in a row', () => {
  const s = field([['player', 'warKwame', 3, 3], ['enemy', 'thug', 3, 4], ['enemy', 'scrapper', 6, 6]], [[4, 5, 'Pillar'], [6, 5, 'Crate']]);
  assert.ok(ropeSpot(s, 4, 5)); assert.ok(tie(s, 'e1', { x: 4, z: 5 })); endTurn(s);
  assert.ok(roped(U(s, 'e1'))); assert.equal(movableTiles(s, U(s, 'e1')).length, 0); s.ap = 20;
  assert.ok(performAttack(s, U(s, 'e1'), U(s, 'p0'), dull));
  endTurn(s); s.ap = 20; assert.ok(!roped(U(s, 'e1'))); assert.equal(stringsOf(s).length, 0);
  assert.ok(!abilityTargets(s, U(s, 'p0')).some((t) => t.unitId === 'e1' && t.how[0] === 't'), 'not again right away');
  endTurn(s); endTurn(s); s.ap = 20; assert.ok(abilityTargets(s, U(s, 'p0')).some((t) => t.unitId === 'e1' && t.how[0] === 't'));
});

test('several strings at once, never the same one twice; the oldest goes when there are too many, and all of them fall with him', () => {
  const s = field([['player', 'warKwame', 3, 3], ['enemy', 'thug', 3, 4], ['enemy', 'scrapper', 5, 3]], [[4, 5, 'Pillar']]);
  tie(s, 'e1', { x: 4, z: 5 }); assert.ok(roped(U(s, 'e1'))); tie(s, 'e1', 'e2');
  assert.equal(stringsOf(s).length, 2); assert.ok(roped(U(s, 'e1')), 'the first one holds');
  assert.equal(performAbility(s, U(s, 'p0'), 3, 4), null, 'two actions a turn');
  assert.ok(!abilityTargets({ ...s, turnNumber: s.turnNumber + 1 }, U(s, 'p0')).some((t) => t.unitId === 'e1' && t.how === 'u:e2'));
  for (let n = stringsOf(s).length; n <= STRING.max; n++) { delete U(s, 'p0').acted; tie(s, 'p0', n % 2 ? 'e1' : 'e2'); }
  assert.equal(stringsOf(s).length, STRING.max); assert.ok(!roped(U(s, 'e1')), 'the oldest one is gone');
  endTurn(s); s.ap = 20; U(s, 'p0').hp = 1; performAttack(s, U(s, 'e1'), U(s, 'p0'), dull); assert.equal(stringsOf(s).length, 0);
  assert.deepEqual(cloneState(s), JSON.parse(JSON.stringify(s)));
});

test('a boss feels it too but walks off, and that snaps it; nobody at the back can be tied', () => {
  const s = field([['player', 'warKwame', 3, 3], ['enemy', 'valenBoss', 4, 3], ['enemy', 'thug', 3, 1]], [[5, 4, 'Pillar']]);
  s.goal = { kind: 'beat', who: 'valenBoss' };
  assert.ok(!abilityTargets(s, U(s, 'p0')).some((t) => t.unitId === 'e1' && t.how[0] === 't')); tie(s, 'e1', 'p0'); endTurn(s); s.ap = 20;
  const far = movableTiles(s, U(s, 'e1')).find((t) => chebyshev(t, U(s, 'p0')) > 1); assert.ok(far);
  const mv = performMove(s, U(s, 'e1'), far.x, far.z); assert.equal(mv.snap, true); assert.equal(stringsOf(s).length, 0);
  const near = field([['player', 'warKwame', 1, 6], ['enemy', 'thug', 2, 5]]);
  assert.ok(!abilityTargets(near, U(near, 'p0')).some((t) => CONFIG.monsters[U(near, t.unitId).type].isSymbol || (t.to.unitId && CONFIG.monsters[U(near, t.to.unitId).type].isSymbol)));
});

test('the computer ties two enemies or ties one to whoever is in danger with the last AP', () => {
  let ties = 0;
  for (const mates of [['flameDragon', 'ironKnight'], ['shadowFiend', 'forestGolem'], ['warNadia', 'thug'], ['valkyrie', 'horusBlade']]) for (const foes of [['thug', 'enforcerRecruit'], ['scrapper', 'bram']]) {
    const s = field([['player', 'warKwame', 3, 3], ['player', mates[0], 5, 4], ['player', mates[1], 3, 5], ['enemy', foes[0], 4, 4], ['enemy', foes[1], 4, 5]]); s.ap = 8; s.units.find((u) => u.team === 'enemy').alive = false;
    for (let n = 0; n < 12 && !s.winner; n++) {
      const b = planAction(s, 'player', 'normal', () => 0.5); if (b.type === 'end') break;
      if (b.type === 'move') performMove(s, U(s, b.unitId), b.x, b.z); else if (b.type === 'attack') performAttack(s, U(s, b.attackerId), U(s, b.defenderId), dull);
      else { const evs = performAbility(s, U(s, b.unitId), b.x, b.z, b.how); assert.ok(evs, JSON.stringify(b)); if (evs[0].id === 'stringLoop') ties++; }
    }
  }
  assert.ok(ties > 0);
});
