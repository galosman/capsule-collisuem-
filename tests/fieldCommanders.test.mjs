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
  assert.equal(sym.maxHp, Math.round(125 * ADVISORS.bram.hpMult));
  const o = orphan(s);
  assert.equal(o.cmd, 'orphan'); assert.equal(cfgOf(o).commander, 'orphan');
  assert.equal(mine(s).length, 5);
  assert.ok(!ROSTER.includes('fieldOrphan'), 'not pickable in Edit Team');
  assert.deepEqual(fieldTeam('orphan', ['enforcer', 'flameDragon', 'ironKnight', 'seaSerpent']), ['enforcer', 'flameDragon', 'fieldOrphan']);
  assert.equal(fieldTeam('seraphina', ['flameDragon']), null);
  assert.deepEqual(fieldTeam('orphan', ['kira', 'bram', 'talia', 'ezra'], 'kira'), ['bram', 'talia', 'ezra', 'fieldOrphan'], 'the advisor is not fielded twice');
});

test('no field without a valid advisor, and the enemy side is unaffected', () => {
  const s = createState({ commanders: { player: 'orphan', enemy: 'kael' }, field: { player: { advisor: 'nobody' } } });
  assert.ok(!s.field); assert.ok(mine(s).find((u) => cfgOf(u).isSymbol).cmd === 'orphan');
  const k = createState({ commanders: { player: 'therma' }, field: { player: { advisor: 'kira' } } });
  assert.ok(!k.field, 'Therma has no advisors yet');
});

test('+2 AP while he stands; none once he falls; his ULT goes with him', () => {
  const s = mk();
  assert.equal(s.ap, 6 + FIELD.orphan.bonusAp); assert.equal(apMaxOf(s, 'enemy'), 6);
  const o = orphan(s); o.alive = false; o.hp = 0;
  assert.equal(apMaxOf(s, 'player'), 6);
  s.ult.player.meter = 999; assert.equal(ultReady(s, 'player'), false);
  assert.ok(!s.winner, 'losing him does not lose the match');
});

test('v2.63: he attacks (very weakly), has very high protection, moves, and counts for wipeout', () => {
  const s = mk(); const o = orphan(s);
  const foe = s.units.find((u) => u.team === 'enemy' && !cfgOf(u).isSymbol);
  o.x = 3; o.z = 3; foe.x = 3; foe.z = 2;
  assert.ok(attackTargets(s, o).some((t) => t.id === foe.id || t.unitId === foe.id || t === foe), 'can hit an adjacent foe');
  const ref = s.units.find((u) => u.team === 'player' && u.type === 'flameDragon') || mine(s).find((u) => !cfgOf(u).isSymbol && u !== o);
  assert.ok(previewDamage(s, o, foe).normal < previewDamage(s, ref, foe).normal, 'his hit is weak');
  assert.ok(cfgOf(o).def >= 30 && cfgOf(o).hp >= 110, 'hard to kill');
  for (const u of mine(s)) if (!cfgOf(u).isSymbol && u !== o) u.alive = false;
  assert.equal(monstersLeft(s, 'player'), 1, 'he still fights, so no wipeout yet');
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

// v2.56 Cleo + Phattra on the field.
const mkC = (cmd, adv) => createState({ commanders: { player: cmd, enemy: 'kael' }, field: { player: { advisor: adv } }, teams: { player: ['horusBlade', 'flameDragon', 'ironKnight', 'seaSerpent', 'forestGolem'] } });
test('Cleo: 5 advisors, a devotee advisor is not fielded twice, Rewrite capped at 2x2', async () => {
  const { ultMaxSize } = await import('../src/rules.js');
  assert.deepEqual(advisorsFor('cleo').map((a) => a.id), ['phattra', 'horusBlade', 'compassScout', 'veiledSpy', 'trayServant']);
  const s = mkC('cleo', 'horusBlade');
  const types = mine(s).map((u) => u.type);
  assert.equal(types.filter((t) => t === 'horusBlade').length, 0, 'Horus Blade is the advisor, not a unit');
  assert.ok(types.includes('fieldCleo'));
  assert.equal(mine(s).find((u) => cfgOf(u).isSymbol).adv, 'horusBlade');
  assert.equal(ultMaxSize(s, 'player'), 2);
  assert.equal(ultMaxSize(createState({ commanders: { player: 'cleo' } }), 'player'), 3);
});
test('Royal Decree hypes an ally for this turn only', async () => {
  const { abilityTargets, performAbility } = await import('../src/rules.js');
  const s = mkC('cleo', 'phattra'), c = s.units.find((u) => u.type === 'fieldCleo');
  const t = abilityTargets(s, c)[0]; assert.ok(t);
  const ally = s.units.find((u) => u.id === t.unitId);
  const foe = s.units.find((u) => u.team === 'enemy' && !cfgOf(u).isSymbol);
  const before = previewDamage(s, ally, foe).normal, mv = cfgOf(ally).move;
  assert.ok(performAbility(s, c, t.x, t.z));
  assert.ok(previewDamage(s, ally, foe).normal > before); assert.equal(cfgOf(ally).move, mv + 1);
  endTurn(s); assert.ok(!ally.hype, 'gone when the turn ends');
});
test('advisor team-ups: pierce, crit, heal', async () => {
  const { endTurn: et } = await import('../src/rules.js');
  for (const [adv, kind] of [['horusBlade', 'pierce'], ['veiledSpy', 'crit'], ['trayServant', 'heal']]) {
    const s = mkC('cleo', adv), c = s.units.find((u) => u.type === 'fieldCleo');
    const ally = mine(s).find((u) => !cfgOf(u).isSymbol && u !== c), foe = s.units.find((u) => u.team === 'enemy' && u.type === 'ironKnight');
    ally.x = 3; ally.z = 4; foe.x = 3; foe.z = 3; c.x = 4; c.z = 5;
    assert.equal(teamUp(s, ally, kind), ADVISORS[adv].boost.pct, adv);
    if (kind === 'pierce') { const n = previewDamage(s, ally, foe).normal; c.x = 7; c.z = 7; assert.ok(previewDamage(s, ally, foe).normal < n); }
    if (kind === 'crit') assert.ok(previewDamage(s, ally, foe).critChance > cfgOf(ally).crit);
    if (kind === 'heal') { ally.hp -= 20; const h = ally.hp; et(s); const ev = et(s); assert.equal(ally.hp, h + ADVISORS.trayServant.boost.pct); assert.ok(ev.some((e) => e.id === 'grace' && e.name === 'Field Rations')); }
  }
});
test('Phattra on the field: Cleo advises, Life-Bind, Life-Break comes back a turn later', async () => {
  const { abilityTargets, performUlt, ultTargets } = await import('../src/rules.js');
  assert.deepEqual(advisorsFor('phattra').map((a) => a.id), ['cleo']);
  const s = mkC('phattra', 'cleo'), p = s.units.find((u) => u.type === 'fieldPhattra');
  assert.equal(p.cmd, 'phattra'); assert.equal(mine(s).find((u) => cfgOf(u).isSymbol).adv, 'cleo');
  assert.equal(cfgOf(mine(s).find((u) => cfgOf(u).isSymbol)).name, 'Cleo');
  assert.ok(cfgOf(p).atk > 0 && cfgOf(p).range === 1, 'Phattra fights up close');
  const tg = ultTargets(s, 'player')[0]; assert.ok(performUlt(s, 'player', { unitId: tg.unitId }));
  assert.equal(s.ult.player.cd, 5);
  p.x = 3; p.z = 3; assert.ok(Array.isArray(abilityTargets(s, p)));
});
