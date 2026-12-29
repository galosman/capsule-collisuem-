// How the computer plays monster ULTs (src/ultSense.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, endTurn, cfgOf, chebyshev, livingUnits, unitById, performMonsterUlt, monsterUltOf } from '../src/rules.js';
import { MONSTER_ULTS, ULT_RULE } from '../src/monsterUlts.js';
import { planAction } from '../src/ai.js';
import { SENSE } from '../src/ultSense.js';
import { applyAction } from './helpers.mjs';

ULT_RULE.slots = 1;   // the one-slot ULTs too, they are switched off in the game
const calm = () => 0.5;
// The computer plays `mine`, everything else is parked far away; every unit can be placed and hurt.
function setup(cmd, spots, { ap = 6 } = {}) {
  const types = ['flameDragon', 'forestGolem', 'shadowFiend', 'seaSerpent', 'ironKnight'];
  const s = createState({ seed: 3, map: 'classic', teams: { player: types, enemy: types }, commanders: { player: cmd, enemy: 'therma' } });
  s.board = s.board.map((row) => row.map(() => 'Plains')); s.ap = ap; s.ult.player.used = 9;
  for (const u of s.units) if (!cfgOf(u).isSymbol) { const p = spots[u.id]; if (p) { u.x = p[0]; u.z = p[1]; if (p[2]) u.hp = p[2]; } else u.alive = false; }
  return s;
}
const charge = (s, id) => { s.ult.player.meter = 100; for (const u of livingUnits(s, 'player')) if (monsterUltOf(u.type) && u.id !== id) s.ult.player.spent[u.id] = 9; };
function turn(s) { const did = []; for (let g = 0; g < 40 && !s.winner; g++) { const a = planAction(s, 'player', 'hard', calm); if (!applyAction(s, a, calm)) break; did.push(a); } return did; }

test('every monster ULT names a way to play it that the computer knows', () => {
  for (const m of Object.values(MONSTER_ULTS)) assert.ok(SENSE.worth[m.play] !== undefined, m.name);
});

test('the Dragon walks into the crowd before it lights the flames', () => {
  const s = setup('cleo', { 'player-flameDragon': [3, 5], 'enemy-ironKnight': [2, 2], 'enemy-seaSerpent': [4, 2], 'enemy-forestGolem': [3, 1] });
  charge(s, 'player-flameDragon');
  const did = turn(s), cast = did.findIndex((a) => a.type === 'mult'), d = unitById(s, 'player-flameDragon');
  assert.ok(cast > 0 && did.slice(0, cast).some((a) => a.type === 'move' && a.unitId === d.id), JSON.stringify(did));
  assert.ok(livingUnits(s, 'enemy').filter((f) => f.hp < f.maxHp).length >= 2, 'at least two of them burn');
});

test('the Golem opens the grove at the end of the turn, with the hurt ones in it', () => {
  const s = setup('cleo', { 'player-forestGolem': [2, 6], 'player-ironKnight': [1, 4, 40], 'player-seaSerpent': [3, 4, 35], 'enemy-ironKnight': [2, 1], 'enemy-shadowFiend': [3, 1] }, { ap: 4 });
  charge(s, 'player-forestGolem');
  const did = turn(s), g = unitById(s, 'player-forestGolem');
  assert.equal(did[did.length - 1].type, 'mult', JSON.stringify(did));
  assert.ok(['player-ironKnight', 'player-seaSerpent'].filter((id) => chebyshev(unitById(s, id), g) <= 1).length >= 1);
});

test('the Fiend drinks before its first blow, and a weaker commander ULT leaves the turn to it', () => {
  const s = setup('cleo', { 'player-shadowFiend': [3, 3], 'enemy-ironKnight': [3, 2], 'enemy-forestGolem': [4, 2] });
  s.ult.player.used = 0; charge(s, 'player-shadowFiend');
  const did = turn(s), cast = did.findIndex((a) => a.type === 'mult'), hit = did.findIndex((a) => a.type === 'attack');
  assert.ok(cast >= 0 && !did.some((a) => a.type === 'ult'), JSON.stringify(did)); assert.ok(hit < 0 || cast < hit);
});

test('somebody next to an enemy Dragon in flames steps away when there is nothing to win by staying', () => {
  const s = setup('cleo', { 'player-forestGolem': [6, 6], 'enemy-flameDragon': [3, 3], 'player-ironKnight': [4, 3, 10] }, { ap: 6 });
  s.turn = 'enemy'; s.ult.enemy.meter = 100; assert.ok(performMonsterUlt(s, unitById(s, 'enemy-flameDragon'))); const k = unitById(s, 'player-ironKnight'); k.hp = 10; k.alive = true;
  s.ult.player.meter = 0; endTurn(s); s.ap = 1; turn(s);
  assert.ok(chebyshev(k, unitById(s, 'enemy-flameDragon')) > 1, k.x + ',' + k.z);
});
