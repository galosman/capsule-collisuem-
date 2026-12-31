import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG, createState, unitById, performAbility, abilityTargets, abilityBlocked, abilityOf, previewDamage,
  performAttack, performMove, movableTiles, attackTargets, endTurn, novaDamage, hasUsefulAction, laneTiles
} from '../src/rules.js';

const NEW = ['valkyrie', 'wraith', 'pyroclast', 'tidewarden', 'briarbow'];
// Flat plains board with only the listed units alive, placed where asked: { 'player-x': [x, z], ... }
function arena(teams, placed) {
  const s = createState({ teams });
  s.board = s.board.map((r) => r.map(() => 'Plains'));
  for (const u of s.units) {
    const p = placed[u.id];
    if (p) { u.x = p[0]; u.z = p[1]; } else if (!CONFIG.monsters[u.type].isSymbol) u.alive = false; else { u.x = u.team === 'player' ? 0 : 7; u.z = u.team === 'player' ? 7 : 0; }
  }
  return s;
}
const U = (s, id) => unitById(s, id);

test('who has abilities: 21 of 26, with a mix of types and costs', () => {
  const ab = Object.fromEntries(Object.entries(CONFIG.monsters).filter(([, m]) => m.ability).map(([t, m]) => [t, m.ability.id + ':' + m.ability.cost]));
  assert.deepEqual(ab, { ironKnight: 'fortify:2', forestGolem: 'regrowth:2', valkyrie: 'aegis:2', pyroclast: 'eruption:4', briarbow: 'volley:4', solarion: 'nova:6', enforcer: 'slam:4',
    scrapper: 'barricade:2', thug: 'stim:1', bountyHunter: 'mark:2', enforcerRecruit: 'baton:4', rescueKwame: 'stringLoop:1', rescueSora: 'offering:1', rescueTherma: 'glasses:1', fieldTherma: 'glasses:1', rimeback: 'glacierWall:3',
    horusBlade: 'horusStrike:3', compassScout: 'waypoint:2', veiledSpy: 'spot:2', trayServant: 'offering:1',
    kira: 'formation:1', talia: 'hitRun:3', bram: 'holdLine:2', ezra: 'longShot:3', jude: 'jam:2', fieldOrphan: 'aegis:2', fieldCleo: 'decree:2', fieldPhattra: 'jam:2', fieldKael: 'baton:4',
    londonBeak: 'lastCall:3', lucienHealer: 'mend:2', kwame: 'stringLoop:1', sora: 'offering:1', sphinxBullBig: 'fetch:2', rio: 'bounty:1', thermaMoods: 'glasses:1', thermaFire: 'flameBurst:3', thermaIce: 'stayBack:2', dockworker: 'holdLine:2', stoker: 'baton:4', watchman: 'mark:2', fishSeller: 'offering:1',
    youngKira: 'offering:1', youngBram: 'holdLine:2', youngTalia: 'hitRun:3', youngJude: 'jam:2', keyWarden: 'baton:4', dutyWatch: 'mark:2', seraphinaYoung: 'mark:2', lucien: 'offering:1', squareMason: 'holdLine:2', aethelSerpent: 'eruption:4', cleoHood: 'decree:2', cleoBrother: 'baton:3',
    beakBoss: 'lastCall:3', huntSeraphina: 'hitRun:3', huntLucien: 'offering:1', huntGuard: 'stringLoop:1', huntBrother: 'mark:2', roadSera: 'cleanse:3', roadLucien: 'offering:1', roadCarter: 'holdLine:2', roadRafi: 'soothe:2', valenBoss: 'redArc:3', warKwame: 'stringLoop:1', warSora: 'offering:1', warNadia: 'mark:2', undeadMaiden: 'attend:0', undeadCassius: 'arrowReign:0', valen: 'raise:1', firstMaiden: 'attend:0', kael: 'baton:4', seraphina: 'cleanSlate:2', orphan: 'aegis:2', cleo: 'decree:2', phattra: 'jam:2', cassius: 'arrowReign:3' });   // v2.41 Orphan Man on the field: Shield Projection
  for (const t of ['flameDragon', 'seaSerpent', 'shadowFiend', 'tidewarden', 'wraith']) assert.equal(CONFIG.monsters[t].ability, undefined, t + ' is stat-only');
});

test('Fortify: +60% DEF, rooted until its next turn, counters still work', () => {
  const s = arena(null, { 'player-ironKnight': [3, 3], 'enemy-flameDragon': [3, 1] });
  const k = U(s, 'player-ironKnight'), d = U(s, 'enemy-flameDragon');
  const before = previewDamage(s, d, k).normal;
  const ev = performAbility(s, k, 3, 3);
  assert.equal(ev[0].id, 'fortify'); assert.equal(s.ap, 4);
  assert.ok(k.status.fortify);
  assert.ok(previewDamage(s, d, k).normal < before, 'takes less damage');
  assert.equal(movableTiles(s, k).length, 0, 'cannot move');
  assert.equal(performMove(s, k, 3, 4), null);
  assert.equal(abilityBlocked(s, k), 'on', 'he is already braced');
  endTurn(s); // enemy turn: still fortified
  assert.ok(k.status.fortify);
  endTurn(s); // our turn again: expires
  assert.ok(!k.status.fortify);
  assert.ok(movableTiles(s, k).length > 0);
});

test('Regrowth heals adjacent allies (Symbol too) by 15, needs someone wounded', () => {
  const s = arena(null, { 'player-forestGolem': [1, 6], 'player-seaSerpent': [2, 6], 'player-flameDragon': [5, 5], 'enemy-ironKnight': [6, 1] });
  const g = U(s, 'player-forestGolem'), serp = U(s, 'player-seaSerpent'), sym = U(s, 'player-symbol'), drag = U(s, 'player-flameDragon');
  assert.deepEqual(abilityTargets(s, g), [], 'nobody hurt');
  serp.hp -= 30; sym.hp -= 6; drag.hp -= 30;
  const ev = performAbility(s, g, 1, 6)[0];
  assert.equal(serp.hp, serp.maxHp - 15);
  assert.equal(sym.hp, sym.maxHp, 'capped at max');
  assert.equal(drag.hp, drag.maxHp - 30, 'not adjacent');
  assert.deepEqual(ev.heals.map((h) => h.heal).sort((a, b) => a - b), [6, 15]);
});

test('Aegis halves the next hit only, and expires on your next turn', () => {
  const s = arena({ player: NEW }, { 'player-valkyrie': [3, 5], 'player-tidewarden': [3, 3], 'enemy-flameDragon': [3, 1] });
  const v = U(s, 'player-valkyrie'), t = U(s, 'player-tidewarden'), d = U(s, 'enemy-flameDragon');
  assert.ok(abilityTargets(s, v).some((p) => p.unitId === t.id));
  assert.ok(!abilityTargets(s, v).some((p) => p.unitId === v.id), 'not itself');
  const full = previewDamage(s, d, t).normal;
  performAbility(s, v, 3, 3);
  assert.ok(t.status.aegis);
  endTurn(s); // enemy attacks
  const shielded = previewDamage(s, d, t).normal;
  assert.ok(shielded <= Math.ceil(full / 2) + 1 && shielded < full, `${shielded} vs ${full}`);
  const hp = t.hp;
  const ev = performAttack(s, d, t, () => 0.99);
  assert.equal(hp - t.hp, shielded);
  assert.ok(ev[0].shielded);
  assert.ok(!t.status.aegis, 'used up');
  // re-shield and let it expire unused
  endTurn(s); performAbility(s, v, 3, 3); endTurn(s); assert.ok(t.status.aegis); endTurn(s); assert.ok(!t.status.aegis);
});

test('Eruption: 4 AP, 1.1x on the target, 30% splash on adjacent enemies, no counter', () => {
  const s = arena({ player: NEW }, { 'player-pyroclast': [3, 6], 'enemy-ironKnight': [3, 3], 'enemy-seaSerpent': [4, 3], 'enemy-shadowFiend': [6, 6] });
  const p = U(s, 'player-pyroclast'), k = U(s, 'enemy-ironKnight'), serp = U(s, 'enemy-seaSerpent'), f = U(s, 'enemy-shadowFiend');
  const targets = abilityTargets(s, p).map((t) => t.unitId).sort();
  assert.deepEqual(targets, ['enemy-ironKnight', 'enemy-seaSerpent', 'enemy-shadowFiend']);
  const base = previewDamage(s, p, k).normal;
  const kHp = k.hp, sHp = serp.hp, pHp = p.hp;
  const ev = performAbility(s, p, 3, 3)[0];
  assert.equal(s.ap, 2);
  assert.ok(kHp - k.hp >= base, 'at least a normal hit');
  assert.ok(serp.hp < sHp, 'splash');
  assert.equal(f.hp, f.maxHp, 'not adjacent to the target');
  assert.equal(p.hp, pHp, 'no counterattack');
  assert.equal(ev.hits.length, 2);
  s.ap = 6; assert.equal(abilityBlocked(s, p), null, 'one action left'); assert.ok(performAbility(s, p, 3, 3)); s.ap = 6; assert.equal(abilityBlocked(s, p), 'done', 'two actions a turn');
});

test('Piercing Volley hits every enemy in a 5-tile lane, skips allies, needs an enemy in the lane', () => {
  const s = arena({ player: NEW }, { 'player-briarbow': [2, 6], 'player-wraith': [2, 5], 'enemy-ironKnight': [2, 4], 'enemy-forestGolem': [2, 2], 'enemy-flameDragon': [2, 0] });
  const b = U(s, 'player-briarbow'), w = U(s, 'player-wraith');
  const lanes = new Set(abilityTargets(s, b).map((t) => t.dir.join()));
  assert.deepEqual([...lanes], ['0,-1'], 'only the lane with enemies');
  const ev = performAbility(s, b, 2, 3)[0];
  assert.deepEqual(ev.hits.map((h) => h.unitId), ['enemy-ironKnight', 'enemy-forestGolem']);
  assert.equal(w.hp, w.maxHp, 'ally untouched');
  assert.equal(U(s, 'enemy-flameDragon').hp, U(s, 'enemy-flameDragon').maxHp, 'tile 6 is out of reach');
  assert.equal(s.ap, 2);
});

test('Nova Cannon: needs all 6 AP, charges 2 turns, then blasts the whole lane, allies too', () => {
  const s = arena({ player: ['solarion', ...NEW.slice(0, 4)] }, {
    'player-solarion': [3, 7], 'player-wraith': [3, 5], 'enemy-ironKnight': [3, 3], 'enemy-flameDragon': [3, 0], 'enemy-seaSerpent': [5, 5]
  });
  const sol = U(s, 'player-solarion'), w = U(s, 'player-wraith'), k = U(s, 'enemy-ironKnight'), d = U(s, 'enemy-flameDragon');
  s.ap = 5; assert.equal(abilityBlocked(s, sol), 'ap');
  s.ap = 6;
  const ev = performAbility(s, sol, 3, 4)[0];
  assert.equal(ev.phase, 'charge'); assert.equal(s.ap, 0);
  assert.deepEqual(ev.lane, laneTiles(sol, [0, -1]));
  assert.equal(sol.status.charge.turns, 2);
  endTurn(s); endTurn(s); // our next turn: 1 left
  assert.equal(sol.status.charge.turns, 1);
  assert.equal(attackTargets(s, sol).length, 0, 'no attacks while charging');
  assert.equal(abilityBlocked(s, sol), 'charging');
  const exp = { w: novaDamage(sol, w), k: novaDamage(sol, k), d: novaDamage(sol, d) };
  const hp = { w: w.hp, k: k.hp, d: d.hp, serp: U(s, 'enemy-seaSerpent').hp };
  endTurn(s); const evs = endTurn(s); // fires at the start of the turn after
  const fire = evs.find((e) => e.type === 'ability' && e.phase === 'fire');
  assert.ok(fire, 'fired');
  assert.deepEqual(fire.hits.map((h) => h.unitId), ['player-wraith', 'enemy-ironKnight', 'enemy-flameDragon']);
  assert.equal(hp.k - k.hp, exp.k); assert.equal(hp.w - w.hp, Math.min(hp.w, exp.w));
  assert.equal(U(s, 'enemy-seaSerpent').hp, hp.serp, 'off the lane');
  assert.ok(!sol.status.charge);
  assert.ok(exp.k >= 50, 'it is a big blast: ' + exp.k);
});

test('Nova Cannon is cancelled if Solarion is knocked out while charging', () => {
  const s = arena({ player: ['solarion', ...NEW.slice(0, 4)] }, { 'player-solarion': [3, 7], 'player-wraith': [6, 6], 'enemy-ironKnight': [3, 3], 'enemy-shadowFiend': [3, 6] });
  const sol = U(s, 'player-solarion');
  performAbility(s, sol, 3, 4);
  endTurn(s);
  sol.hp = 1; performAttack(s, U(s, 'enemy-shadowFiend'), sol, () => 0.99);
  assert.ok(!sol.alive);
  endTurn(s); endTurn(s); const evs = endTurn(s);
  assert.ok(!evs.some((e) => e.type === 'ability'));
  assert.equal(U(s, 'enemy-ironKnight').hp, U(s, 'enemy-ironKnight').maxHp);
});

test('ability kills can win the match', () => {
  const s = arena({ player: NEW }, { 'player-pyroclast': [3, 3], 'enemy-ironKnight': [6, 6] });
  const sym = U(s, 'enemy-symbol'); sym.x = 3; sym.z = 1; sym.hp = 1;
  performAbility(s, U(s, 'player-pyroclast'), 3, 1);
  assert.equal(s.winner, 'player'); assert.equal(s.winReason, 'symbol');
});

test('Windrunner card trims ability cost by 1 (not the Nova Cannon)', () => {
  const s = createState({ teams: { player: ['solarion', 'pyroclast', 'ironKnight', 'valkyrie', 'briarbow'] }, cards: { player: [{ id: 'windrunner', level: 1 }] } });
  assert.equal(abilityOf(U(s, 'player-pyroclast')).cost, 3);
  assert.equal(abilityOf(U(s, 'player-ironKnight')).cost, 1);
  assert.equal(abilityOf(U(s, 'player-solarion')).cost, 6);
});

test('hasUsefulAction counts abilities', () => {
  const s = arena(null, { 'player-ironKnight': [3, 3], 'enemy-ironKnight': [7, 7] });
  const k = U(s, 'player-ironKnight');
  for (const u of s.units) if (u.type === 'symbol') u.alive = false;
  performAbility(s, k, 3, 3);   // fortified: rooted, ability used, no targets in range
  assert.equal(hasUsefulAction(s), false);
});
