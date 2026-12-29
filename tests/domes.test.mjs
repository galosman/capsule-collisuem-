// The commander's domes (src/domes.js): who is sealed off, what breaks a dome, the stacks, Quota Dome, and the computer around them.
import test from 'node:test'; import assert from 'node:assert/strict';
import { DOME, DOMES_CONFIG, DOME_KINDS, isDome } from '../src/domes.js'; import { ULT_RULE } from '../src/monsterUlts.js';
ULT_RULE.slots = 1;   // the Serpent's Maelstrom too, it is switched off in the game
import { mUltTargets, createState, performDome, performUlt, performAttack, performMove, domeBlocked, movableTiles, attackTargets, previewDamage, endTurn, livingUnits, unitById, symbolOf, cfgOf, cloneState, checkWipeout } from '../src/rules.js';
import { createDomeMind } from '../src/domePlan.js'; import { planAction } from '../src/ai.js'; import { setUp, readUlts } from '../src/ultSense.js'; import { act } from '../src/foresight.js'; import { autoAction } from '../src/autoPlay.js';

const people = (s, t) => livingUnits(s, t).filter((u) => !cfgOf(u).isSymbol && !cfgOf(u).isProp);
// An open field: one of yours at (4, 4), one of theirs at (6, 4), a second one of theirs far away.
function field(more = {}) {
  const s = createState({ arena: 'khemet', seed: 3, commanders: { player: 'cleo', enemy: 'kael' }, domes: { player: true }, teams: { player: ['ironKnight', 'forestGolem', 'flameDragon', 'seaSerpent', 'shadowFiend'], enemy: ['ironKnight', 'forestGolem', 'flameDragon', 'seaSerpent', 'shadowFiend'] }, ...more });
  for (const r of s.board) r.fill('Plains');
  const [me, pal, ...x] = people(s, 'player'), [foe, far, ...y] = people(s, 'enemy'); for (const u of [...x, ...y]) { u.alive = false; u.hp = 0; }
  const n = s.board.length; Object.assign(me, { x: 4, z: 4 }); Object.assign(foe, { x: 6, z: 4 }); Object.assign(pal, { x: 0, z: 5 }); Object.assign(far, { x: n - 1, z: 4 }); for (const u of [me, pal, foe, far]) u.hp = u.maxHp = 200;
  return { s, me, pal, foe, far };
}
const dome = (s) => s.units.filter((u) => isDome(u)).at(-1);
const round = (s) => { endTurn(s); endTurn(s); };

test('1, 2 and 3 AP, one shared clock, and it never blocks a tile', () => {
  assert.deepEqual(DOME_KINDS.map((k) => DOMES_CONFIG[k].cost), [1, 2, 3]); assert.ok(DOMES_CONFIG.woodDome.hp < DOMES_CONFIG.steelDome.hp && DOMES_CONFIG.steelDome.hp < DOMES_CONFIG.iceDome.hp);
  const { s, me } = field(), ap = s.ap; assert.ok(performDome(s, 'player', 'steelDome', 4, 4)); assert.equal(s.ap, ap - 2); assert.equal(domeBlocked(s, 'player', 'woodDome'), 'cd');
  assert.ok(movableTiles(s, me).length); for (let i = 1; i < DOME.cooldown; i++) { round(s); assert.equal(domeBlocked(s, 'player', 'woodDome'), 'cd'); } round(s); assert.equal(domeBlocked(s, 'player', 'woodDome'), null);
  assert.ok(!checkWipeout(cloneState(s)) && !s.winner);
});
test('nobody walks in or out, nothing hits through, both ways', () => {
  const { s, me, foe } = field(); performDome(s, 'player', 'woodDome', 4, 4); const d = dome(s);
  assert.ok(movableTiles(s, me).every((t) => t.x >= 3 && t.x <= 5 && t.z >= 3 && t.z <= 5)); assert.ok(!performMove(s, me, 7, 7)); assert.ok(!attackTargets(s, me).some((t) => t.id === foe.id));
  endTurn(s); assert.ok(movableTiles(s, foe).every((t) => !(t.x >= 3 && t.x <= 5 && t.z >= 3 && t.z <= 5)));
  const t = attackTargets(s, foe).map((u) => u.id); assert.ok(!t.includes(me.id) && t.includes(d.id)); assert.ok(performAttack(s, foe, d, () => 0.99)); assert.ok(d.hp < d.maxHp && me.hp === 200);
});
test('it traps an enemy too, but not twice in a row, and never a commander', () => {
  const { s, foe } = field(); performDome(s, 'player', 'steelDome', 6, 4); dome(s).hp = dome(s).maxHp = 9999; endTurn(s); assert.ok(movableTiles(s, foe).every((t) => Math.abs(t.x - 6) <= 1 && Math.abs(t.z - 4) <= 1)); endTurn(s); round(s);
  assert.ok(!dome(s).alive); s.domes.player.cd = 0; assert.equal(domeBlocked(s, 'player', 'woodDome', 6, 4), 'again'); round(s); s.domes.player.cd = 0; assert.equal(domeBlocked(s, 'player', 'woodDome', foe.x, foe.z), null);
  const k = symbolOf(s, 'enemy'); assert.equal(domeBlocked(s, 'player', 'woodDome', k.x, k.z), 'strong'); const own = symbolOf(s, 'player'); assert.equal(domeBlocked(s, 'player', 'woodDome', own.x, own.z), null);
});
test('stacks grow while it stands, are capped, and the clock starts once it is gone', () => {
  const { s, me, foe } = field(); performDome(s, 'player', 'steelDome', 4, 4); const d = dome(s); assert.ok(!me.stack); round(s); assert.equal(me.stack.def, 1); assert.equal(me.stack.turns, 0);
  d.life = 9; for (let i = 0; i < 5; i++) round(s); assert.equal(me.stack.def, DOME.cap); assert.equal(me.stack.atk, 0);
  const plain = cloneState(s), bare = unitById(plain, me.id); delete bare.stack; for (const q of [s, plain]) q.units.find((u) => isDome(u)).alive = false;
  assert.ok(previewDamage(s, foe, me).normal < previewDamage(plain, unitById(plain, foe.id), bare).normal);
  d.alive = true; d.life = 1; round(s); assert.ok(!d.alive && me.stack.turns === DOME.keep); for (let i = 0; i < DOME.keep; i++) { assert.ok(me.stack); round(s); } assert.ok(!me.stack);
});
test('Ice Dome: attack stacks, and breaking it chills', () => {
  const { s, me, foe } = field(); performDome(s, 'player', 'iceDome', 4, 4); const d = dome(s); round(s); assert.equal(me.stack.atk, 1); endTurn(s); d.hp = 1; 
  performAttack(s, foe, d, () => 0.99); assert.ok(!d.alive && foe.status.chill); const warm = cloneState(s); delete unitById(warm, foe.id).status.chill; const cost = (q) => movableTiles(q, unitById(q, foe.id)).filter((t) => t.x === 7).reduce((n, t) => n + t.cost, 0); assert.ok(cost(s) > cost(warm));
});
test('Quota Dome: unbreakable, drains everybody inside, never your last point', () => {
  const { s, me, foe } = field({ ults: { player: 'quotaDome' } }); Object.assign(foe, { x: 5, z: 5 }); me.hp = 5; s.ult.player.meter = 999; const ap = s.ap; assert.ok(performUlt(s, 'player', { x: 4, z: 4 })); assert.equal(s.ap, ap); const d = dome(s);
  assert.equal(domeBlocked(s, 'player', 'woodDome', 4, 4), 'overlap'); endTurn(s); assert.ok(!attackTargets(s, unitById(s, foe.id)).some((t) => t.id === d.id)); endTurn(s);
  assert.equal(me.hp, 1); assert.ok(foe.hp <= 201 - DOME.drain);   /* Kael's people take 10% less */ assert.deepEqual([me.stack.atk, me.stack.def], [1, 1]); assert.ok(!d.alive, 'it stands for one enemy turn'); assert.equal(me.stack.turns, DOME.keep); round(s); assert.ok(me.hp === 1 && me.stack); round(s); assert.ok(!me.stack);
});
test('an enemy whirlpool can\'t be opened under your dome', () => {
  const { s, foe } = field(); foe.type = 'seaSerpent'; performDome(s, 'player', 'steelDome', 4, 4); endTurn(s); const t = mUltTargets(s, foe); assert.ok(t.length && !t.some((q) => q.x >= 3 && q.x <= 5 && q.z >= 3 && q.z <= 5));
});
test('no domes unless the fight has them, and the state stays plain data', () => {
  const a = createState({ seed: 1, commanders: { player: 'cleo', enemy: 'kael' } }); assert.equal(performDome(a, 'player', 'woodDome', 3, 3), null); assert.ok(!a.domes);
  const { s } = field(); performDome(s, 'player', 'iceDome', 4, 4); assert.deepEqual(JSON.parse(JSON.stringify(s)), cloneState(s));
});
test('the computer plays whole fights with domes and only makes legal moves', () => {
  let n = 0, q = 0; const dice = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };   // the same fights every time
  for (let seed = 11; seed < 19; seed++) {
    const ults = seed % 2 ? null : { player: 'quotaDome' }; q = seed;
    const s = createState({ seed, arena: 'khemet', commanders: { player: 'cleo', enemy: 'kael' }, domes: { player: true }, ults }), mind = createDomeMind(planAction);
    for (let g = 0; g < 400 && !s.winner; g++) { const a = s.turn === 'player' ? mind.next(s, 'player') : planAction(s, 'enemy', 'normal', dice); if (a.type === 'dome' || (a.type === 'ult' && ults)) n++; if (a.type === 'end') endTurn(s); else assert.ok(act(s, a, dice), JSON.stringify(a)); }
  }
  assert.ok(n > 0); const { s } = field(); for (let i = 0; i < 12 && s.turn === 'player'; i++) { const a = autoAction(s); if (a.type === 'end') break; assert.ok(act(s, a, () => 0.5), JSON.stringify(a)); }
});

// v2.176.2: it kept asking for a whirlpool behind a dome, and its turn ended right there.
test('the computer never opens a Maelstrom through a dome', () => {
  const foe = { id: 'p', type: 'ironKnight', x: 4, z: 3 }, s = createState({ seed: 3, arena: 'classic', commanders: { player: 'cleo', enemy: 'kael' }, domes: { player: true } });
  s.board = s.board.map((r) => r.map(() => 'Plains')); s.turn = 'enemy'; s.ap = 1;
  const snake = s.units.find((u) => u.team === 'enemy' && u.type === 'seaSerpent'), men = s.units.filter((u) => u.team === 'player' && !cfgOf(u).isSymbol);
  for (const u of s.units) if (u !== snake && !cfgOf(u).isSymbol && !men.slice(0, 3).includes(u)) u.alive = false;
  Object.assign(snake, { x: 3, z: 0 }); men.slice(0, 3).forEach((u, i) => Object.assign(u, { x: foe.x - 1 + i, z: foe.z, hp: 5 })); s.ult.enemy.meter = 999;
  const cast = () => setUp(s, readUlts(s, 'enemy', () => 0), false);
  assert.equal(cast().action.type, 'mult', 'without a dome it goes for the three of them');
  s.turn = 'player'; s.ap = 9; assert.ok(performDome(s, 'player', 'steelDome', foe.x, foe.z)); s.turn = 'enemy'; s.ap = 1;
  const c = cast(); assert.ok(!c, JSON.stringify(c));
});
