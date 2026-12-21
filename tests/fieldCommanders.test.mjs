// v2.41 field commanders: Orphan Man on the board with an advisor holding the back line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, cfgOf, apMaxOf, endTurn, teamUp, previewDamage, attackTargets, movableTiles, monstersLeft, ultReady, ROSTER, fieldTeam, isValidTeam, chebyshev } from '../src/rules.js';
import { FIELD, ADVISORS, advisorsFor } from '../src/fieldCommanders.js';

const mk = (adv = 'kira', enemy = 'kael') => createState({ commanders: { player: 'orphan', enemy }, field: { player: { advisor: adv } } });
const mine = (s) => s.units.filter((u) => u.team === 'player');
const orphan = (s) => s.units.find((u) => u.type === 'fieldOrphan');

test('field team: advisor in the Symbol spot, Orphan Man + 3 monsters, 5 slots', () => {
  const s = mk('bram');
  const sym = mine(s).find((u) => cfgOf(u).isSymbol);
  assert.equal(sym.adv, 'bram'); assert.equal(cfgOf(sym).name, 'Bram'); assert.equal(sym.cmd, undefined);
  assert.equal(sym.maxHp, Math.round(180 * ADVISORS.bram.hpMult));
  const o = orphan(s);
  assert.equal(o.cmd, 'orphan'); assert.equal(cfgOf(o).commander, 'orphan');
  assert.equal(mine(s).length, 5);
  assert.ok(!ROSTER.includes('fieldOrphan'), 'not pickable in Edit Team');
  assert.deepEqual(fieldTeam('orphan', ['enforcer', 'flameDragon', 'ironKnight', 'seaSerpent']), ['enforcer', 'flameDragon', 'fieldOrphan']);
  assert.equal(fieldTeam('kael', ['flameDragon']), null);
  assert.deepEqual(fieldTeam('orphan', ['kira', 'bram', 'talia', 'ezra'], 'kira'), ['bram', 'talia', 'ezra', 'fieldOrphan'], 'the advisor is not fielded twice');
});

test('no field without a valid advisor, and the enemy side is unaffected', () => {
  const s = createState({ commanders: { player: 'orphan', enemy: 'kael' }, field: { player: { advisor: 'nobody' } } });
  assert.ok(!s.field); assert.ok(mine(s).find((u) => cfgOf(u).isSymbol).cmd === 'orphan');
  const k = createState({ commanders: { player: 'kael' }, field: { player: { advisor: 'kira' } } });
  assert.ok(!k.field, 'Kael has no advisors yet');
});

test('+2 AP while he stands; none once he falls; his ULT goes with him', () => {
  const s = mk();
  assert.equal(s.ap, 6 + FIELD.orphan.bonusAp); assert.equal(apMaxOf(s, 'enemy'), 6);
  const o = orphan(s); o.alive = false; o.hp = 0;
  assert.equal(apMaxOf(s, 'player'), 6);
  s.ult.player.meter = 999; assert.equal(ultReady(s, 'player'), false);
  assert.ok(!s.winner, 'losing him does not lose the match');
});

test('he cannot attack, moves, and does not count for wipeout', () => {
  const s = mk(); const o = orphan(s);
  assert.equal(attackTargets(s, o).length, 0);
  assert.ok(movableTiles(s, o).length > 0, 'room to move at the start');
  for (const u of mine(s)) if (!cfgOf(u).isSymbol && u !== o) u.alive = false;
  assert.equal(monstersLeft(s, 'player'), 0);
});

test('team-up: Kira +damage, Bram -damage taken, only within 2 tiles of him', () => {
  for (const adv of ['kira', 'bram']) {
    const s = mk(adv), o = orphan(s);
    const ally = mine(s).find((u) => !cfgOf(u).isSymbol && u !== o), foe = s.units.find((u) => u.team === 'enemy' && !cfgOf(u).isSymbol);
    ally.x = 3; ally.z = 4; foe.x = 3; foe.z = 3; o.x = 4; o.z = 5;
    const kind = ADVISORS[adv].boost.kind;
    assert.equal(teamUp(s, ally, kind), ADVISORS[adv].boost.pct);
    const near = kind === 'dmg' ? previewDamage(s, ally, foe).normal : previewDamage(s, foe, ally).normal;
    o.x = 7; o.z = 7; assert.ok(chebyshev(o, ally) > 2); assert.equal(teamUp(s, ally, kind), 0);
    const far = kind === 'dmg' ? previewDamage(s, ally, foe).normal : previewDamage(s, foe, ally).normal;
    if (kind === 'dmg') assert.ok(near > far, adv + ' boosts damage'); else assert.ok(near < far, adv + ' cuts damage');
  }
});

test('advisor falls = match lost', async () => {
  const s = mk(); const { applyAction } = await import('./helpers.mjs');
  const sym = mine(s).find((u) => cfgOf(u).isSymbol);
  assert.equal(advisorsFor('orphan').length, 2);
  sym.hp = 1;
  const foe = s.units.find((u) => u.team === 'enemy' && u.type === 'flameDragon');
  foe.x = sym.x + 1; foe.z = sym.z - 1; endTurn(s);
  assert.ok(applyAction(s, { type: 'attack', attackerId: foe.id, defenderId: sym.id }, () => 0.5));
  assert.equal(s.winner, 'enemy');
});
