import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG, CLASSIC_MAP, SPAWNS, SIZE, parseMap, createState, generateBoard, isBoardFair, mulberry32,
  reachable, movableTiles, attackTargets, previewDamage, elementalMultiplier, performMove, performAttack,
  endTurn, unitById, unitAt, terrainAt, decideByHealth, hasUsefulAction, key, cloneState
} from '../src/rules.js';

const fresh = () => createState({ map: 'classic' });
const place = (s, id, x, z) => { const u = unitById(s, id); u.x = x; u.z = z; return u; };
// Empty, all-plains board for isolated mechanics tests.
const flat = () => { const s = fresh(); s.board = s.board.map((r) => r.map(() => 'Plains')); return s; };

test('original unit stats are unchanged', () => {
  const m = CONFIG.monsters;
  assert.deepEqual([m.flameDragon.hp, m.flameDragon.atk, m.flameDragon.def, m.flameDragon.move, m.flameDragon.range], [92, 29, 13, 3, 2]);
  assert.deepEqual([m.ironKnight.hp, m.ironKnight.atk, m.ironKnight.def, m.ironKnight.move, m.ironKnight.range], [112, 22, 25, 2, 1]);
  assert.deepEqual([m.seaSerpent.hp, m.seaSerpent.atk, m.seaSerpent.def, m.seaSerpent.move], [96, 23, 18, 3]);
  assert.deepEqual([m.shadowFiend.hp, m.shadowFiend.atk, m.shadowFiend.def, m.shadowFiend.move, m.shadowFiend.crit], [70, 26, 9, 4, 0.28]);
  assert.deepEqual([m.forestGolem.hp, m.forestGolem.atk, m.forestGolem.def, m.forestGolem.forestHeal], [125, 19, 24, 10]);
  assert.deepEqual([m.symbol.hp, m.symbol.def, m.symbol.atk], [180, 20, 0]);
  assert.equal(CONFIG.startingAP, 6);
  assert.equal(CONFIG.attackCost, 2);
  assert.equal(CONFIG.lavaDamage, 5);
});

test('classic map is 180-degree symmetric with safe spawns', () => {
  const b = parseMap(CLASSIC_MAP);
  assert.equal(b.length, SIZE);
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) assert.equal(b[z][x], b[SIZE - 1 - z][SIZE - 1 - x], `tile ${x},${z}`);
  for (const side of Object.values(SPAWNS)) for (const [, x, z] of side) assert.equal(b[z][x], 'Plains', `spawn ${x},${z}`);
  assert.ok(isBoardFair(b));
});

test('random boards are symmetric, fair and have plains spawn zones', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const b = generateBoard(seed);
    assert.ok(isBoardFair(b), 'fair ' + seed);
    for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) assert.equal(b[z][x], b[SIZE - 1 - z][SIZE - 1 - x]);
    for (const side of Object.values(SPAWNS)) for (const [, x, z] of side) assert.equal(b[z][x], 'Plains');
  }
  // same seed => same board
  assert.deepEqual(generateBoard(42), generateBoard(42));
});

test('new match: 12 units, 6 AP, player first', () => {
  const s = fresh();
  assert.equal(s.units.length, 12);
  assert.equal(s.ap, 6);
  assert.equal(s.turn, 'player');
  assert.equal(new Set(s.units.map((u) => key(u.x, u.z))).size, 12);
});

test('water blocks non-swimmers but not the Sea Serpent', () => {
  const s = flat();
  s.board[7][3] = 'Water';
  const serpent = unitById(s, 'player-seaSerpent'); // 2,7 next to the water
  assert.ok(reachable(s, serpent).dist.has(key(3, 7)), 'serpent can enter water');
  const dragon = place(s, 'player-flameDragon', 3, 6); // directly above the water
  assert.ok(!reachable(s, dragon).dist.has(key(3, 7)), 'dragon cannot enter water');
  assert.ok(reachable(s, dragon).dist.has(key(3, 5)), 'but can walk elsewhere');
});

test('the start formation boxes the Dragon in on foot, but it can fly out with Wing Dash', () => {
  const s = fresh();
  const dragon = unitById(s, 'player-flameDragon');
  const r = reachable(s, dragon);
  const walking = [...r.dist.keys()].filter((k) => !r.special.has(k) && r.dist.get(k) > 0);
  assert.equal(walking.length, 0);
  assert.ok(movableTiles(s, dragon).every((m) => r.special.get(key(m.x, m.z))?.style === 'fly'));
  assert.ok(movableTiles(s, unitById(s, 'player-shadowFiend')).length > 0);
});

test('forest costs 2 and caps golem to a single forest step', () => {
  const s = flat();
  for (const u of s.units) if (u.id !== 'player-forestGolem') u.alive = false;
  s.board[5][2] = 'Forest';
  const golem = unitById(s, 'player-forestGolem'); // 2,6 move 2
  const r = reachable(s, golem);
  assert.equal(r.dist.get(key(2, 5)), 2);
  assert.ok(!r.dist.has(key(2, 4)) || r.special.has(key(2, 4)), 'cannot WALK past a forest with move 2 (only vault)');
});

test('units block movement', () => {
  const s = flat();
  const knight = unitById(s, 'player-ironKnight');
  const r = reachable(s, knight);
  assert.ok(!r.dist.has(key(1, 6)), 'occupied by Shadow Fiend');
});

test('move deducts AP, rejects over-budget moves and heals golem in forest', () => {
  const s = flat();
  for (const u of s.units) if (u.team === 'enemy') u.alive = false;
  s.board[4][2] = 'Forest';
  const golem = unitById(s, 'player-forestGolem'); golem.hp = 100;
  place(s, 'player-ironKnight', 0, 0); place(s, 'player-shadowFiend', 7, 0);
  golem.x = 2; golem.z = 5;
  const ev = performMove(s, golem, 2, 4);
  assert.equal(ev.cost, 2);
  assert.equal(s.ap, 4);
  assert.equal(ev.heal, 10);
  assert.equal(golem.hp, 110);
  s.board[3][2] = 'Forest';
  s.ap = 1;
  assert.equal(performMove(s, golem, 2, 3), null, 'forest step costs 2, only 1 AP left');
});

test('damage formula and elemental multipliers match the original', () => {
  const s = flat();
  const dragon = unitById(s, 'player-flameDragon'), knight = unitById(s, 'enemy-ironKnight');
  const p = previewDamage(s, dragon, knight);
  assert.equal(p.normal, Math.round(Math.max(3, 29 - 25 * 0.42)));
  assert.equal(p.crit, Math.round(Math.max(3, 29 - 25 * 0.42) * 1.55));
  assert.equal(elementalMultiplier('flameDragon', 'forestGolem'), 1.3);
  assert.equal(elementalMultiplier('flameDragon', 'seaSerpent'), 0.75);
  assert.equal(elementalMultiplier('seaSerpent', 'flameDragon'), 1.3);
  assert.equal(elementalMultiplier('forestGolem', 'seaSerpent'), 1.3);
  assert.equal(elementalMultiplier('ironKnight', 'shadowFiend'), 1.3);
  assert.equal(elementalMultiplier('shadowFiend', 'ironKnight'), 1.3);
  assert.equal(elementalMultiplier('ironKnight', 'flameDragon'), 1);
});

test('terrain modifies damage: forest defence, lava fire bonus', () => {
  const s = flat();
  const dragon = unitById(s, 'player-flameDragon'), fiend = unitById(s, 'enemy-shadowFiend');
  const base = previewDamage(s, dragon, fiend).normal;
  s.board[fiend.z][fiend.x] = 'Forest';
  assert.ok(previewDamage(s, dragon, fiend).normal > base, 'non-wood in forest takes more');
  s.board[fiend.z][fiend.x] = 'Plains';
  s.board[dragon.z][dragon.x] = 'Lava';
  assert.ok(previewDamage(s, dragon, fiend).normal > base, 'fire on lava hits harder');
});

test('attack costs 2 AP, applies damage, triggers counterattack when in range', () => {
  const s = flat();
  const knight = place(s, 'player-ironKnight', 3, 3), foe = place(s, 'enemy-shadowFiend', 4, 3);
  s.ap = 6;
  const events = performAttack(s, knight, foe, () => 0.99);
  assert.equal(s.ap, 4);
  assert.equal(events.length, 2, 'hit + counter');
  assert.equal(events[0].defenderId, foe.id);
  assert.equal(events[1].counter, true);
  assert.ok(foe.hp < foe.maxHp && knight.hp < knight.maxHp);
});

test('Iron Knight counterattacks with +35% attack', () => {
  const s = flat();
  const knight = place(s, 'enemy-ironKnight', 4, 3), fiend = place(s, 'player-shadowFiend', 3, 3);
  const base = previewDamage(s, knight, fiend, { counter: false }).normal;
  const ctr = previewDamage(s, knight, fiend, { counter: true }).normal;
  assert.ok(ctr > base);
  const events = performAttack(s, fiend, knight, () => 0.99);
  assert.equal(events[1].damage, ctr);
});

test('ranged attacker outside the target range takes no counter', () => {
  const s = flat();
  const dragon = place(s, 'player-flameDragon', 2, 3), knight = place(s, 'enemy-ironKnight', 4, 3);
  const events = performAttack(s, dragon, knight, () => 0.99);
  assert.equal(events.length, 1);
  assert.equal(events[0].ranged, true);
});

test('range 1 cannot hit 2 tiles away; dragon can', () => {
  const s = flat();
  const knight = place(s, 'player-ironKnight', 3, 3), dragon = place(s, 'player-flameDragon', 2, 3);
  const foe = place(s, 'enemy-shadowFiend', 5, 3);
  assert.equal(attackTargets(s, knight).length, 0);
  assert.equal(attackTargets(s, dragon).length, 0);
  place(s, 'enemy-shadowFiend', 4, 3);
  assert.equal(attackTargets(s, dragon).length, 1);
  assert.equal(attackTargets(s, knight).length, 1);
  assert.ok(foe);
});

test('cannot attack without AP, out of turn, or the Symbol attacking', () => {
  const s = flat();
  const dragon = place(s, 'player-flameDragon', 3, 3), foe = place(s, 'enemy-shadowFiend', 4, 3);
  s.ap = 1;
  assert.equal(performAttack(s, dragon, foe, () => 0.5), null);
  s.ap = 6; s.turn = 'enemy';
  assert.equal(performAttack(s, dragon, foe, () => 0.5), null);
  assert.deepEqual(attackTargets(s, unitById(s, 'player-symbol')), []);
});

test('killing the Symbol wins the match and the Symbol never counters', () => {
  const s = flat();
  const dragon = place(s, 'player-flameDragon', 6, 2);
  const sym = unitById(s, 'enemy-symbol'); sym.hp = 1;
  const events = performAttack(s, dragon, sym, () => 0.5);
  assert.equal(events.length, 1);
  assert.equal(s.winner, 'player');
  assert.equal(sym.alive, false);
  assert.equal(performMove(s, dragon, 6, 3), null, 'no actions after the match ends');
});

test('end turn: AP refills, turn flips, lava hurts non-fire units only', () => {
  const s = flat();
  s.board[7][1] = 'Lava'; s.board[6][1] = 'Lava';
  s.ap = 2;
  endTurn(s); // -> enemy
  assert.equal(s.turn, 'enemy'); assert.equal(s.ap, 6);
  const dragon = unitById(s, 'player-flameDragon'), fiend = unitById(s, 'player-shadowFiend');
  const before = [dragon.hp, fiend.hp];
  const ev = endTurn(s); // -> player, lava ticks for player's units
  assert.equal(s.turn, 'player'); assert.equal(s.turnNumber, 2);
  assert.equal(dragon.hp, before[0], 'fire is immune');
  assert.equal(fiend.hp, before[1] - 5);
  assert.ok(ev.some((e) => e.type === 'lava' && e.unitId === fiend.id));
});

test('lava can kill a Symbol and lose the game', () => {
  const s = flat();
  s.board[7][0] = 'Lava';
  const sym = unitById(s, 'player-symbol'); sym.hp = 5;
  endTurn(s); endTurn(s);
  assert.equal(sym.alive, false);
  assert.equal(s.winner, 'enemy');
});

test('turn limit resolves by Symbol health', () => {
  const s = flat();
  unitById(s, 'enemy-symbol').hp = 90;
  decideByHealth(s);
  assert.equal(s.winner, 'player');
  assert.equal(s.winReason, 'limit');
  const t = flat();
  decideByHealth(t);
  assert.equal(t.winner, 'draw');
});

test('hasUsefulAction reflects moves and attacks', () => {
  const s = fresh();
  assert.equal(hasUsefulAction(s), true);
  s.ap = 0;
  assert.equal(hasUsefulAction(s), false);
});

test('cloneState is a deep copy (used for undo)', () => {
  const s = fresh();
  const c = cloneState(s);
  c.units[0].hp = 1;
  assert.notEqual(s.units[0].hp, 1);
});

test('seeded rng is deterministic', () => {
  const a = mulberry32(5), b = mulberry32(5);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
  assert.ok(unitAt(fresh(), 0, 7));
  assert.equal(terrainAt(fresh(), 0, 7), 'Plains');
});

/* ---------------------------- special movement ---------------------------- */

function lone(id, x, z, mutate) {
  const s = flat();
  for (const u of s.units) if (u.id !== id) u.alive = false;
  const u = unitById(s, id); u.x = x; u.z = z;
  if (mutate) mutate(s, u);
  return { s, u, r: reachable(s, u) };
}
const tiles = (r) => new Set([...r.special.keys()]);

test('Iron Knight leaps in an L-shape over units', () => {
  const { s, u, r } = lone('player-ironKnight', 3, 3, (s) => { const f = unitById(s, 'enemy-shadowFiend'); f.alive = true; f.x = 3; f.z = 2; });
  assert.ok(tiles(r).has(key(4, 1)) && tiles(r).has(key(2, 1)), 'jumps over the unit north of it');
  assert.equal(r.special.get(key(4, 1)).style, 'leap');
  assert.equal(r.dist.get(key(4, 1)), 2);
});

test('Shadow Fiend skips diagonally over a block, exactly two tiles', () => {
  const { r } = lone('player-shadowFiend', 3, 3);
  for (const k of ['5,5', '1,1', '5,1', '1,5']) assert.ok(tiles(r).has(k), k);
  assert.ok(!tiles(r).has('4,4'));
});

test('Sea Serpent slides diagonally up to 3 and is blocked by units', () => {
  const open = lone('player-seaSerpent', 0, 0);
  assert.ok(tiles(open.r).has('3,3'), 'full 3-tile diagonal slide');
  assert.ok(!tiles(open.r).has('4,4'), 'max 3');
  const blocked = lone('player-seaSerpent', 0, 0, (s) => { const f = unitById(s, 'enemy-flameDragon'); f.alive = true; f.x = 2; f.z = 2; });
  assert.ok(!tiles(blocked.r).has('3,3') && !tiles(blocked.r).has('2,2'), 'blocked at the unit');
});

test('Flame Dragon flies straight 2-4 tiles over units, never onto them', () => {
  const { r } = lone('player-flameDragon', 3, 3, (s) => { const f = unitById(s, 'enemy-ironKnight'); f.alive = true; f.x = 5; f.z = 3; });
  assert.ok(tiles(r).has('6,3'), 'flies over the knight');
  assert.ok(!tiles(r).has('5,3'), 'cannot land on it');
  assert.equal(r.special.get('6,3').style, 'fly');
});

test('Forest Golem vaults two tiles straight', () => {
  const { r } = lone('player-forestGolem', 3, 3, (s) => { for (const [x, z] of [[4, 3], [2, 3], [3, 4], [3, 2]]) s.board[z][x] = 'Forest'; });
  for (const k of ['5,3', '1,3', '3,5', '3,1']) assert.ok(tiles(r).has(k), k + ' (walking there would cost 3+)');
});

test('special moves cost 2 AP, respect AP, and the event describes the style', () => {
  const { s, u } = lone('player-ironKnight', 3, 3);
  s.ap = 1; assert.equal(performMove(s, u, 4, 1), null);
  s.ap = 6;
  const ev = performMove(s, u, 4, 1);
  assert.equal(s.ap, 4); assert.equal(ev.style, 'leap'); assert.equal(ev.skill, 'Knight Leap');
  assert.deepEqual([u.x, u.z], [4, 1]);
});

test('special moves never land on water for non-swimmers or on occupied tiles', () => {
  const { r } = lone('player-forestGolem', 3, 3, (s) => { s.board[3][5] = 'Water'; const f = unitById(s, 'enemy-ironKnight'); f.alive = true; f.x = 3; f.z = 5; });
  assert.ok(!tiles(r).has('5,3'), 'water');
  assert.ok(!tiles(r).has('3,5'), 'occupied');
});

test('killing the last enemy monster wins even if its Symbol stands', () => {
  const s = flat();
  for (const u of s.units) if (u.team === 'enemy' && u.type !== 'symbol' && u.type !== 'ironKnight') { u.alive = false; u.hp = 0; }
  const k = place(s, 'enemy-ironKnight', 4, 4); k.hp = 1;
  const d = place(s, 'player-flameDragon', 4, 2);
  const ev = performAttack(s, d, k, () => 0.99);
  assert.ok(ev && ev[0].killed);
  assert.equal(s.winner, 'player');
  assert.equal(s.winReason, 'wipeout');
  assert.equal(unitById(s, 'enemy-symbol').alive, true);
});

test('a counterattack that kills the last attacker wins for the defender', () => {
  const s = flat();
  for (const u of s.units) if (u.team === 'player' && u.type !== 'symbol' && u.type !== 'shadowFiend') { u.alive = false; u.hp = 0; }
  const f = place(s, 'player-shadowFiend', 4, 4); f.hp = 1;
  const k = place(s, 'enemy-ironKnight', 4, 5);
  const ev = performAttack(s, f, k, () => 0.99);
  assert.equal(ev.length, 2);
  assert.equal(s.winner, 'enemy');
  assert.equal(s.winReason, 'wipeout');
});

test('lava killing the last monster ends the match', () => {
  const s = flat();
  for (const u of s.units) if (u.team === 'enemy' && u.type !== 'symbol' && u.type !== 'ironKnight') { u.alive = false; u.hp = 0; }
  const k = place(s, 'enemy-ironKnight', 3, 3); k.hp = 2; s.board[3][3] = 'Lava';
  endTurn(s);
  assert.equal(s.winner, 'player');
  assert.equal(s.winReason, 'wipeout');
});
