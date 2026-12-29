import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG, CLASSIC_MAP, SPAWNS, SIZE, parseMap, createState, generateBoard, isBoardFair, mulberry32,
  reachable, movableTiles, attackTargets, previewDamage, elementalMultiplier, performMove, performAttack,
  endTurn, unitById, unitAt, terrainAt, decideByHealth, hasUsefulAction, key, cloneState, specialMoves, performAbility
} from '../src/rules.js';

const fresh = () => createState({ map: 'classic' });
const place = (s, id, x, z) => { const u = unitById(s, id); u.x = x; u.z = z; return u; };
// Empty, all-plains board for isolated mechanics tests.
const flat = () => { const s = fresh(); s.board = s.board.map((r) => r.map(() => 'Plains')); return s; };

test('original unit stats (v2.6: stat-only monsters got a boost)', () => {
  const m = CONFIG.monsters;
  assert.deepEqual([m.flameDragon.hp, m.flameDragon.atk, m.flameDragon.def, m.flameDragon.move, m.flameDragon.range], [90, 26, 13, 3, 2]);
  assert.deepEqual([m.ironKnight.hp, m.ironKnight.atk, m.ironKnight.def, m.ironKnight.move, m.ironKnight.range], [112, 22, 25, 2, 1]);
  assert.deepEqual([m.seaSerpent.hp, m.seaSerpent.atk, m.seaSerpent.def, m.seaSerpent.move], [102, 24, 19, 3]);
  assert.deepEqual([m.shadowFiend.hp, m.shadowFiend.atk, m.shadowFiend.def, m.shadowFiend.move, m.shadowFiend.crit], [70, 26, 9, 4, 0.28]);
  assert.deepEqual([m.forestGolem.hp, m.forestGolem.atk, m.forestGolem.def, m.forestGolem.forestHeal], [125, 19, 24, 10]);
  assert.deepEqual([m.symbol.hp, m.symbol.def, m.symbol.atk], [125, 20, 0]);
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
  const fiend = place(s, 'player-shadowFiend', 3, 6); // directly above the water
  assert.ok(!reachable(s, fiend).dist.has(key(3, 7)), 'the fiend cannot enter water');
  assert.ok(reachable(s, fiend).dist.has(key(3, 5)), 'but can walk elsewhere');
});

test('the start formation boxes the Dragon in until a neighbour steps aside', () => {
  const s = fresh();
  const dragon = unitById(s, 'player-flameDragon');
  assert.equal(movableTiles(s, dragon).length, 0);
  assert.ok(movableTiles(s, unitById(s, 'player-shadowFiend')).length > 0);
  assert.ok(performMove(s, unitById(s, 'player-shadowFiend'), 1, 5));
  assert.ok(movableTiles(s, dragon).length > 0);
});

test('forest costs 2 for walkers and uses up their Move', () => {
  const s = createState({ map: 'classic', teams: { player: ['pyroclast', 'flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend'] } });
  s.board = s.board.map((r) => r.map(() => 'Plains'));
  for (const u of s.units) if (u.id !== 'player-pyroclast') u.alive = false;
  const p = unitById(s, 'player-pyroclast'); p.x = 1; p.z = 7;   // move 2, walks
  s.board[6][1] = 'Forest';
  const r = reachable(s, p);
  assert.equal(r.dist.get(key(1, 6)), 2);
  assert.ok(!r.dist.has(key(1, 5)), 'forest 2 uses up Move 2');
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
  golem.x = 2; golem.z = 6;
  const ev = performMove(s, golem, 2, 4);   // golems hop: 2 tiles for 2 AP
  assert.equal(ev.cost, 2);
  assert.equal(s.ap, 4);
  assert.equal(ev.heal, 10);
  assert.equal(golem.hp, 110);
  s.ap = 1;
  assert.equal(performMove(s, golem, 2, 2), null, 'a hop costs 2, only 1 AP left');
});

test('damage formula and elemental multipliers match the original', () => {
  const s = flat();
  const dragon = unitById(s, 'player-flameDragon'), knight = unitById(s, 'enemy-ironKnight');
  const p = previewDamage(s, dragon, knight);
  assert.equal(p.normal, Math.round(Math.max(3, 26 - 25 * 0.42)));
  assert.equal(p.crit, Math.round(Math.max(3, 26 - 25 * 0.42) * 1.55));
  // v2.33: the element edge is small (+12% / -10%), positioning matters more.
  assert.equal(elementalMultiplier('flameDragon', 'forestGolem'), 1.12);
  assert.equal(elementalMultiplier('flameDragon', 'seaSerpent'), 0.9);
  assert.equal(elementalMultiplier('seaSerpent', 'flameDragon'), 1.12);
  assert.equal(elementalMultiplier('forestGolem', 'seaSerpent'), 1.12);
  assert.equal(elementalMultiplier('ironKnight', 'shadowFiend'), 1.12);
  assert.equal(elementalMultiplier('shadowFiend', 'ironKnight'), 1.12);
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

test('attack costs 2 AP, applies damage, the Iron Knight counterattacks when in range', () => {
  const s = flat();
  const foe = place(s, 'player-shadowFiend', 3, 3), knight = place(s, 'enemy-ironKnight', 4, 3);
  s.ap = 6;
  const events = performAttack(s, foe, knight, () => 0.99);
  assert.equal(s.ap, 4);
  assert.equal(events.length, 3, 'double hit + counter');
  assert.equal(events[0].defenderId, knight.id);
  assert.equal(events[2].counter, true);
  assert.ok(foe.hp < foe.maxHp && knight.hp < knight.maxHp);
});

test('Iron Knight counterattacks at 80%; other monsters never counter (v2.10)', () => {
  const s = flat();
  const knight = place(s, 'enemy-ironKnight', 4, 3), fiend = place(s, 'player-shadowFiend', 3, 3);
  const base = previewDamage(s, knight, fiend, { counter: false }).normal;
  const ctr = previewDamage(s, knight, fiend, { counter: true }).normal;
  assert.ok(ctr < base);
  const s2 = flat();
  const serp = place(s2, 'enemy-seaSerpent', 4, 3), f2 = place(s2, 'player-shadowFiend', 3, 3);
  assert.equal(performAttack(s2, f2, serp, () => 0.99).filter((e) => e.counter).length, 0, 'Sea Serpent does not counter');
  const events = performAttack(s, fiend, knight, () => 0.99);
  assert.equal(events.find((e) => e.counter).damage, ctr);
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
const spTiles = (s, u) => new Set(specialMoves(s, u).map((m) => key(m.x, m.z)));

test('Shadow Fiend skips diagonally over a block, exactly two tiles', () => {
  const { s, u } = lone('player-shadowFiend', 3, 3);
  for (const k of ['5,5', '1,1', '5,1', '1,5']) assert.ok(spTiles(s, u).has(k), k);
  assert.ok(!spTiles(s, u).has('4,4'));
});

test('only the assassins keep a movement special', () => {
  const withSpecial = Object.keys(CONFIG.monsters).filter((t) => CONFIG.monsters[t].special);
  assert.deepEqual(withSpecial.sort(), ['shadowFiend', 'wraith']);
  for (const t of ['flameDragon', 'seaSerpent', 'ironKnight', 'forestGolem']) assert.equal(tiles(lone('player-' + t, 3, 3).r).size, 0, t);
});

test('special moves cost 2 AP, respect AP, and the event describes the style', () => {
  // boxed in on all four sides so the diagonal skip is the only way to reach 5,5
  const { s, u } = lone('player-shadowFiend', 3, 3, (s) => { for (const [id, x, z] of [['enemy-ironKnight', 4, 3], ['enemy-forestGolem', 2, 3], ['enemy-seaSerpent', 3, 4], ['enemy-flameDragon', 3, 2]]) { const f = unitById(s, id); f.alive = true; f.x = x; f.z = z; } });
  s.ap = 1; assert.equal(performMove(s, u, 5, 5), null);
  s.ap = 6;
  const ev = performMove(s, u, 5, 5);
  assert.equal(s.ap, 4); assert.equal(ev.style, 'leap'); assert.equal(ev.skill, 'Shadow Step');
  assert.deepEqual([u.x, u.z], [5, 5]);
});

test('special moves never land on water for non-swimmers or on occupied tiles', () => {
  const L = lone('player-shadowFiend', 3, 3, (s) => { s.board[5][5] = 'Water'; const f = unitById(s, 'enemy-ironKnight'); f.alive = true; f.x = 1; f.z = 1; });
  assert.ok(!spTiles(L.s, L.u).has('5,5'), 'water');
  assert.ok(!spTiles(L.s, L.u).has('1,1'), 'occupied');
  assert.ok(spTiles(L.s, L.u).has('5,1'));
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
  assert.equal(ev.filter((e) => e.counter).length, 1);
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

/* ---------------------------- natural movement styles ---------------------------- */
test('movement styles: stride, hop, march, walk', () => {
  const M = (t) => CONFIG.monsters[t].movement || 'walk';
  assert.deepEqual(['shadowFiend', 'wraith', 'seaSerpent', 'valkyrie'].map(M), ['stride', 'stride', 'stride', 'stride']);
  assert.deepEqual(['forestGolem', 'briarbow', 'ironKnight'].map(M), ['hop', 'hop', 'march']);
  assert.deepEqual(['flameDragon', 'pyroclast', 'tidewarden', 'solarion'].map(M), ['walk', 'walk', 'walk', 'walk']);
});

test('stride: 2 straight tiles for 1 AP, still capped by Move, blocked by units in between', () => {
  const { s, u, r } = lone('player-seaSerpent', 3, 3); // move 3
  assert.equal(r.dist.get('3,1'), 1, '2 tiles for 1 AP');
  assert.equal(r.dist.get('3,2'), 1, 'single steps allowed');
  assert.equal(r.dist.get('4,1'), 2, 'stride + step');
  assert.ok(!r.dist.has('3,7') && !r.dist.has('7,3'), 'Move 3 caps distance');
  const ev = performMove(s, u, 3, 1);
  assert.equal(ev.cost, 1); assert.equal(s.ap, 5);
  assert.deepEqual(ev.path.map((p) => [p.x, p.z]), [[3, 2], [3, 1]]);
  const b = lone('player-seaSerpent', 3, 3, (s) => { const f = unitById(s, 'enemy-ironKnight'); f.alive = true; f.x = 3; f.z = 2; });
  assert.notEqual(b.r.dist.get('3,1'), 1, 'cannot stride through a unit');
  const f = lone('player-seaSerpent', 3, 3, (s) => { s.board[2][3] = 'Forest'; });
  assert.equal(f.r.dist.get('3,1'), 2, 'forest in the stride costs ceil(3/2) = 2');
});

test('hop: only 2-tile jumps over anything for 2 AP, never single steps', () => {
  const { s, u, r } = lone('player-forestGolem', 3, 3, (s) => { s.board[3][4] = 'Water'; const f = unitById(s, 'enemy-ironKnight'); f.alive = true; f.x = 3; f.z = 2; });
  assert.ok(!r.dist.has('3,4') && !r.dist.has('2,3'), 'no single steps');
  assert.equal(r.dist.get('5,3'), 2, 'over water');
  assert.equal(r.dist.get('3,1'), 2, 'over a unit');
  assert.ok(!r.dist.has('5,5'), 'Move 2 = one hop per move');
  const ev = performMove(s, u, 5, 3);
  assert.ok(ev.path[0].hop); assert.equal(s.ap, 4);
  const w = lone('player-forestGolem', 3, 3, (s) => { s.board[3][5] = 'Water'; });
  assert.ok(!w.r.dist.has('5,3'), 'cannot land in water');
});

test('Solarion can move while charging, at double AP; the beam fires from where it ends up', () => {
  const s = createState({ teams: { player: ['solarion', 'valkyrie', 'ironKnight', 'forestGolem', 'briarbow'] } });
  s.board = s.board.map((r) => r.map(() => 'Plains'));
  for (const u of s.units) if (u.type !== 'symbol' && u.id !== 'player-solarion' && u.id !== 'enemy-flameDragon') u.alive = false;
  const sol = unitById(s, 'player-solarion'); sol.x = 3; sol.z = 6;
  const d = unitById(s, 'enemy-flameDragon'); d.x = 4; d.z = 1;
  assert.ok(performAbility(s, sol, 3, 3));
  endTurn(s); endTurn(s);
  assert.equal(reachable(s, sol).dist.get('4,6'), 2, '1 tile costs 2 AP while charging');
  assert.equal(attackTargets(s, sol).length, 0, 'no attacks while charging');
  assert.ok(performMove(s, sol, 4, 6)); assert.equal(s.ap, 4);
  endTurn(s); const evs = endTurn(s);
  const fire = evs.find((e) => e.type === 'ability' && e.phase === 'fire');
  assert.deepEqual(fire.lane[0], { x: 4, z: 5 }, 'lane follows Solarion');
  assert.deepEqual(fire.hits.map((h) => h.unitId), ['enemy-flameDragon']);
});

test('Root Breaker: Wood ignores a quarter of a Water target DEF', async () => {
  const { previewDamage, ELEMENT_PIERCE, CONFIG: C } = await import('../src/rules.js');
  const s = createState({ map: 'classic' });
  const golem = s.units.find((u) => u.type === 'forestGolem'), serp = s.units.find((u) => u.type === 'seaSerpent' && u.team !== golem.team);
  const p = previewDamage(s, golem, serp, { attackerAt: { x: 0, z: 0 }, defenderAt: { x: 1, z: 0 } });
  assert.equal(ELEMENT_PIERCE, 0.75);
  assert.ok(p.pierce);
  const g = C.monsters.forestGolem, d = C.monsters.seaSerpent;
  assert.equal(p.normal, Math.round((g.atk - d.def * 0.75 * 0.42) * 1.12));
  const knight = s.units.find((u) => u.type === 'ironKnight' && u.team === golem.team);
  assert.ok(!previewDamage(s, knight, serp).pierce);
});

/* ---------------------------- v2.12: AP cap, march, flying ---------------------------- */
test('one move never costs more than 2 AP (a full Move 3 walk is 2 AP)', () => {
  const s = createState({ map: 'classic', teams: { player: ['tidewarden', 'flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend'] } });
  s.board = s.board.map((r) => r.map(() => 'Plains'));
  for (const u of s.units) if (u.id !== 'player-flameDragon') u.alive = false;
  const d = place(s, 'player-flameDragon', 3, 5);   // move 3
  const r = reachable(s, d);
  assert.equal(r.dist.get(key(3, 4)), 1);
  assert.equal(r.dist.get(key(3, 3)), 2);
  assert.equal(r.dist.get(key(3, 2)), 2, '3 tiles for 2 AP');
  assert.ok(!r.dist.has(key(3, 1)), 'still capped by Move');
  const ev = performMove(s, d, 3, 2); assert.equal(ev.cost, 2); assert.equal(s.ap, 4);
});

test('Iron Knight marches: 1 tile per AP in any of 8 directions, no squeezing between blocks', () => {
  const s = flat();
  for (const u of s.units) if (u.id !== 'player-ironKnight') u.alive = false;
  const k = place(s, 'player-ironKnight', 3, 3);
  let r = reachable(s, k);
  assert.equal(r.dist.get(key(4, 4)), 1, 'diagonal step');
  assert.equal(r.dist.get(key(5, 5)), 2, '2 diagonals');
  assert.equal(r.dist.get(key(3, 4)), 1, 'straight step');
  assert.ok(!r.dist.has(key(6, 6)), 'Move 2');
  s.board[3][4] = 'Water'; s.board[4][3] = 'Water';
  r = reachable(s, k);
  assert.ok(!r.dist.has(key(4, 4)) || r.dist.get(key(4, 4)) > 1, 'no diagonal squeeze between two blocked tiles');
});

test('flyers cross water, trees, crates and gaps, may stop over water (v2.203) but not over crates or gaps; tall pillars and units still block', () => {
  const mk = () => {
    const s = createState({ map: 'khemet', teams: { player: ['valkyrie', 'flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend'] } });
    s.board = s.board.map((r) => r.map(() => 'Plains'));
    for (const u of s.units) if (u.id !== 'player-flameDragon') u.alive = false;
    return s;
  };
  let s = mk(); let d = place(s, 'player-flameDragon', 4, 4);
  s.board[4][5] = 'Water';
  let r = reachable(s, d);
  assert.equal(r.dist.get(key(5, 4)), 2, 'may stop over water');
  assert.equal(r.dist.get(key(6, 4)), 2, 'flies over water (2 + 1 of Move 3, capped at 2 AP)');
  assert.ok(!r.dist.has(key(7, 4)), 'crossing costs 2 of the Move');
  assert.ok(r.paths.get(key(6, 4)).every((p) => p.fly));
  s.board[4][5] = 'Crate'; r = reachable(s, d); assert.ok(!r.dist.has(key(5, 4)), 'not on a crate'); assert.equal(r.dist.get(key(6, 4)), 2, 'over a crate');
  s.board[4][5] = 'Void'; r = reachable(s, d); assert.equal(r.dist.get(key(6, 4)), 2, 'over a gap');
  s.board[4][5] = 'Pillar'; r = reachable(s, d); assert.ok(!r.dist.has(key(6, 4)) || r.paths.get(key(6, 4)).length > 2, 'not straight through a pillar');
  s.board[4][5] = 'Forest'; r = reachable(s, d);
  assert.equal(r.dist.get(key(5, 4)), 1, 'trees cost 1 for a flyer');
  assert.ok(r.dist.has(key(7, 4)), 'forest does not eat the Move');
  s = mk(); d = place(s, 'player-flameDragon', 4, 4); s.board[4][5] = 'Ice';
  r = reachable(s, d); assert.ok(r.dist.has(key(5, 4)), 'flyers can stop on ice (no slide)');
  const v = unitById(s, 'player-valkyrie'); v.alive = true; v.x = 4; v.z = 3;
  s.board[3][5] = 'Water'; s.board[3][6] = 'Plains'; r = reachable(s, v);
  assert.ok(r.dist.has(key(6, 3)) && r.dist.has(key(5, 3)), 'Valkyrie flies too');
  assert.ok(!CONFIG.monsters.seaSerpent.flying && !CONFIG.monsters.wraith.flying);
});

test('Iron Knight: heavy armor, moves once and attacks once per turn', () => {
  const s = flat();
  for (const u of s.units) if (!['player-ironKnight', 'enemy-seaSerpent', 'enemy-shadowFiend', 'player-symbol', 'enemy-symbol'].includes(u.id)) u.alive = false;
  const k = place(s, 'player-ironKnight', 3, 3);
  const a = place(s, 'enemy-seaSerpent', 3, 1), b = place(s, 'enemy-shadowFiend', 4, 1);
  s.turn = 'player'; s.ap = 6;
  assert.ok(performMove(s, k, 3, 2));
  assert.equal(performMove(s, k, 2, 2), null, 'second move refused');
  assert.ok(performAttack(s, k, a, () => 0.99));
  assert.equal(performAttack(s, k, b, () => 0.99), null, 'second attack refused');
  assert.equal(attackTargets(s, k).length, 0);
  endTurn(s); endTurn(s);
  assert.ok(attackTargets(s, k).length > 0 || performMove(s, k, 3, 3), 'fresh turn: can act again');
  const f = unitById(s, 'player-flameDragon'); assert.ok(!CONFIG.monsters.flameDragon.oneMove, 'others unchanged');
});
