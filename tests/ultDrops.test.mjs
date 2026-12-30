// v2.174 the ULTs you find in Story mode (src/ultDrops.js) and what they do (rules.js).
import test from 'node:test'; import assert from 'node:assert/strict';
import { DROPS, DROP_IDS, PACK, QUICK_WIN, CITY_NAMES, rollDrops, owedDrops, bossDrop, cityDrop, sourceText, isDrop } from '../src/ultDrops.js';
import { createState, performUlt, performMove, movableTiles, endTurn, ultReady, ultDef, ultLeft, ultTargets, symbolOf, unitById, unitAt, livingUnits, previewDamage, attackTargets, performAttack, treeCut, medicPiece, terrainAt, cfgOf, SIZE, unitById as U } from '../src/rules.js';
import { createExploreSave } from '../src/exploreSave.js';
import { FIGHTS } from '../src/storyPassive.js';
import { COMMANDERS } from '../src/commanders.js';
import { setUltFill, ultFill } from '../src/practice.js';

const mem = (o = {}) => ({ getItem: (k) => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = v; }, o });
const fight = (id, more = {}) => { const s = createState({ arena: 'khemet', seed: 4, commanders: { player: 'cleo', enemy: 'kael' }, ults: { player: id }, ...more }); s.ult.player.meter = 999; return s; };
const put = (s, u, x, z) => { const o = unitAt(s, x, z); if (o && o !== u) { o.alive = false; o.hp = 0; } u.x = x; u.z = z; s.board[z][x] = 'Plains'; };
const people = (s, t) => livingUnits(s, t).filter((u) => !cfgOf(u).isSymbol);

test('every drop has its texts, a source that exists and a short line that fits a phone', () => {
  for (const id of DROP_IDS) {
    const d = DROPS[id], f = d.from; assert.equal(d.ult.id, id); assert.ok(d.ult.name && d.ult.desc && d.color >= 0 && d.ult.short.length <= 42, id);
    if (f.boss) { assert.ok(FIGHTS[f.boss] && FIGHTS[f.boss].once && d.who, id); assert.equal(bossDrop(f.boss), id); }
    if (f.pack) assert.ok(Object.keys(FIGHTS).some((k) => cityDrop(k) === id), id);
    if (f.secret) assert.ok(d.hint && sourceText(id) === d.hint);
  }
  for (const id of Object.keys(FIGHTS).filter((k) => FIGHTS[k].once && k !== 'toll' && k !== 'rafi' && k !== 'petbeast' && k !== 'valen' && !k.startsWith('fac'))) assert.ok(bossDrop(id), id + ' gives nothing');
  for (const id of ['whiteAura', 'fireAura', 'treeAura']) { assert.equal(DROPS[id].ult.turns, 3); assert.match(DROPS[id].ult.desc, /The price:/); }
});
test('a pack gives its ULT within PACK.sure wins, a boss at once, nothing twice', () => {
  let dry = 0, n = 0; for (; ;) { n++; const r = rollDrops({ fight: 'khe-dune', rounds: 9 }, [], dry, () => 0.99); dry = r.dry; if (r.got.length) { assert.deepEqual(r.got, ['resurrection']); break; } }
  assert.equal(n, PACK.sure);
  assert.deepEqual(rollDrops({ fight: 'khe-dune', rounds: 9 }, [], 0, () => 0).got, ['resurrection']);
  assert.deepEqual(rollDrops({ fight: 'khe-dune', rounds: 9 }, ['resurrection'], 0, () => 0), { got: [], dry: null });
  assert.deepEqual(rollDrops({ fight: 'khe-boss', rounds: 1 }, [], 0, () => 0), { got: ['tombSeal'], dry: null });
  assert.deepEqual(rollDrops({ fight: 'khe-boss', rounds: 9 }, ['tombSeal'], 0, () => 0).got, []);
  assert.deepEqual(rollDrops({ fight: 'ash-tide', rounds: QUICK_WIN, ink: true }, ['lastMarch']).got, ['inkStorm', 'stolenMinute']);
});
test('bosses beaten before count, so does the level', () => {
  assert.deepEqual(owedDrops([], (b) => b === 'serpent', 1), ['tidalWave']); assert.deepEqual(owedDrops(['tidalWave'], (b) => b === 'serpent', 5), ['fireAura']);
});
test('the save keeps what you found and throws out nonsense', () => {
  const o = {}, a = createExploreSave(mem(o)); assert.ok(a.addUlt('rally')); assert.ok(!a.addUlt('rally')); assert.ok(!a.addUlt('toString')); a.setUlt('rally'); a.setDry('ash', 4);
  const b = createExploreSave(mem(o)); assert.deepEqual([b.ults, b.ult, b.dryOf('ash'), b.newUlts], [['rally'], 'rally', 4, ['rally']]);
  assert.equal(b.setUlt('tidalWave'), null); b.seeUlts(); assert.deepEqual(b.newUlts, []);
  const k = Object.keys(o)[0], d = JSON.parse(o[k]); d.ults = ['rally', 'x', 'rally', 3]; d.ult = 'tidalWave'; d.dry = { ash: 99, zz: 2 }; o[k] = JSON.stringify(d);
  const c = createExploreSave(mem(o)); assert.deepEqual([c.ults, c.ult, c.dryOf('ash')], [['rally'], null, PACK.sure - 1]);
  assert.ok(Object.keys(CITY_NAMES).every((x) => c.dryOf(x) >= 0) && !isDrop('hasOwnProperty'));
});
test('a found ULT replaces the commander\'s own, only on that side', () => {
  const s = createState({ seed: 1, commanders: { player: 'phattra', enemy: 'phattra' }, ults: { player: 'rally' } });
  assert.equal(ultDef(s, 'player').id, 'rally'); assert.equal(ultDef(s, 'enemy').id, COMMANDERS.phattra.ult.id); assert.ok(!ultReady(s, 'player'));
  setUltFill(s, 'player', 1); assert.ok(ultReady(s, 'player')); assert.equal(ultFill(s, 'player'), 1); assert.ok(performUlt(s, 'player')); assert.equal(ultLeft(s, 'player'), 0);
});
test('every found ULT can be used, and the fight goes on', () => {
  for (const id of DROP_IDS) {
    const s = fight(id), foe = people(s, 'enemy')[0], mine = people(s, 'player')[0]; foe.hp = 5; if (id === 'resurrection') { mine.alive = false; mine.hp = 0; }
    const k = ultDef(s, 'player').kind, t = k === 'row' ? { z: foe.z } : id === 'quotaDome' ? { x: mine.x, z: mine.z } /* theirs stand next to their commander */ : k === 'area' ? { x: foe.x, z: foe.z } : k === 'enemy' ? { unitId: foe.id } : k === 'fallen' ? { unitId: mine.id } : {};
    assert.ok(performUlt(s, 'player', t), id); JSON.parse(JSON.stringify(s)); for (let i = 0; i < 8 && !s.winner; i++) endTurn(s);
    for (const u of s.units) assert.ok(u.hp <= u.maxHp && !u.solo, id + ' leaves something behind'); assert.ok(!(s.zones || []).length, id);
  }
});
test('White Aura: two tiles for 1 AP, the circle walks along and heals only who is in it', () => {
  const s = fight('whiteAura'), c = medicPiece(s, 'player'), [a, b] = people(s, 'player'); for (let x = 1; x < 6; x++) s.board[5][x] = 'Plains';
  put(s, c, 3, 5); put(s, a, 2, 5); put(s, b, 9, 0); for (const u of [a, b]) u.hp = 10; const ap = s.ap;
  const ev = performUlt(s, 'player'); assert.equal(a.hp, 24); assert.equal(b.hp, 10); assert.equal(ev.heals.length, 1);
  assert.ok(movableTiles(s, c).some((t) => t.x === 5 && t.z === 5 && t.cost === 1)); performMove(s, c, 5, 5); assert.equal(s.ap, ap - 1);
  endTurn(s); endTurn(s); assert.equal(a.hp, 24, 'left behind'); assert.equal(s.zones[0].x, 5);
});
test('Tree Aura: less damage inside, a real circle, the commander is rooted', () => {
  const s = fight('treeAura'), c = medicPiece(s, 'player'), [a] = people(s, 'player'), [f] = people(s, 'enemy'); put(s, c, 4, 4); put(s, a, 6, 4); put(s, f, 7, 4);
  const before = previewDamage(s, f, a).normal; performUlt(s, 'player'); const now = previewDamage(s, f, a); assert.ok(now.tree && Math.abs(now.normal - before * 0.65) <= 1, before + ' ' + now.normal);
  assert.deepEqual(movableTiles(s, c), []); a.x = 6; a.z = 6; assert.equal(treeCut(s, a), 1); a.x = 5; a.z = 6; assert.ok(treeCut(s, a) < 1);
});
test('Fire Aura: the commander attacks, the squad gets weaker, the extra health goes again', () => {
  const s = fight('fireAura'), c = medicPiece(s, 'player'), [a] = people(s, 'player'), [f] = people(s, 'enemy'); put(s, c, 4, 4); put(s, f, 5, 4); put(s, a, 6, 4); f.hp = f.maxHp = 300;
  assert.deepEqual(attackTargets(s, c), []); const hp = c.maxHp, was = previewDamage(s, a, f).normal; performUlt(s, 'player'); assert.equal(c.maxHp, hp + 40);
  assert.ok(attackTargets(s, c).includes(f)); assert.ok(previewDamage(s, a, f).weak && previewDamage(s, a, f).normal < was); assert.ok(performAttack(s, c, f, () => 0.9)); assert.ok(f.hp < 300);
  for (let i = 0; i < 5; i++) endTurn(s); assert.equal(c.maxHp, hp); assert.ok(!s.alone || !s.alone.player);
});
test('Stolen Minute, Closing Time, Steam Curtain', () => {
  const s = fight('stolenMinute'), full = createState({ arena: 'khemet', seed: 4, commanders: { player: 'cleo', enemy: 'kael' } }); performUlt(s, 'player'); endTurn(s); endTurn(full); assert.equal(s.ap, full.ap - 2); endTurn(s); endTurn(s); endTurn(full); endTurn(full); assert.equal(s.ap, full.ap);
  const d = fight('closingTime'), [x, y] = people(d, 'enemy'), base = symbolOf(d, 'enemy'); x.hp = 3; base.hp = 3; performUlt(d, 'player'); assert.ok(!x.alive && y.alive && base.alive);
  const f = fight('steamCurtain'); performUlt(f, 'player'); endTurn(f); for (const u of livingUnits(f, 'enemy')) assert.deepEqual(attackTargets(f, u), []);
});
test('bosses shrug off freezing and falling', () => {
  const s = fight('tombSeal'); assert.ok(ultTargets(s, 'player').every((t) => !U(s, t.unitId).cmd)); assert.ok(SIZE >= 8 && terrainAt(s, 0, 0) && unitById(s, s.units[0].id));
});
