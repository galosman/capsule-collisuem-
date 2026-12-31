// v2.257 Orphan Man's cover in small squads, and hit and run people (Justin 2026-12-31: the 3v3 camp felt unbeatable).
import test from 'node:test'; import assert from 'node:assert/strict';
import { createState, endTurn, performMove, performAttack, previewDamage, symbolOf, leavesCover, orphanRule, CONFIG } from '../src/rules.js';
import { COMMANDERS, CMD } from '../src/commanders.js';
import { HEROES } from '../src/heroes.js';
const no = () => 0.99;
function field(squad, mine, cmd = 'orphan') {
  const foes = ['seaSerpent', 'ironKnight', 'wraith', 'forestGolem', 'briarbow'].slice(0, squad), s = createState({ squad, seed: 3, teams: { player: mine, enemy: foes }, commanders: { player: cmd, enemy: 'kael' } });
  s.board = s.board.map((r) => r.map(() => 'Plains')); s.units.filter((u) => u.type !== 'symbol').forEach((u, i) => { u.x = i % 8; u.z = u.team === 'player' ? 7 : 0; });
  s.units.filter((u) => u.type === 'symbol' && u.team === 'player').forEach((u) => { u.x = 7; u.z = 7; u.home = { x: 7, z: 7 }; }); s.ap = 99;
  const at = (id, x, z) => Object.assign(s.units.find((u) => u.id === id), { x, z }); return { s, at, om: symbolOf(s, 'player') };
}
const again = (u) => { delete u.acted; delete u.attackedAt; };
test('3v3: one block per enemy turn, half of the blow', () => {
  const { s, at, om } = field(3, ['flameDragon', 'forestGolem', 'shadowFiend']), d = at('player-flameDragon', 5, 5), e = at('enemy-seaSerpent', 5, 4); assert.equal(orphanRule(s).blocks, 1);
  endTurn(s); s.ap = 99; const full = previewDamage(s, e, d).normal, r = performAttack(s, e, d, no)[0], stop = Math.ceil(full / 2);
  assert.equal(r.icpt.saved, stop); assert.equal(r.damage, full - stop); assert.equal(d.maxHp - d.hp, full - stop); assert.equal(om.maxHp - om.hp, Math.round(stop * CMD.orphanShare));
  again(e); assert.equal(performAttack(s, e, d, no)[0].icpt, undefined, 'only once');
});
test('5v5 keeps two full blocks', () => {
  const { s, at } = field(5, ['flameDragon', 'forestGolem', 'shadowFiend', 'ironKnight', 'wraith']), d = at('player-flameDragon', 5, 5), e = at('enemy-seaSerpent', 5, 4); endTurn(s); s.ap = 99;
  for (const want of [true, true, false]) { again(e); const r = performAttack(s, e, d, no)[0]; assert.equal(!!r.icpt, want); assert.equal(r.damage === 0, want); }
});
test('attack, then walk on: no cover until the next own turn; walk first, then attack: covered', () => {
  for (const run of [true, false]) {
    const { s, at } = field(5, ['flameDragon', 'forestGolem', 'shadowFiend', 'ironKnight', 'wraith']), d = at('player-flameDragon', run ? 5 : 5, run ? 5 : 6), e = at('enemy-seaSerpent', 5, 4); e.hp = e.maxHp = 400;
    if (!run) { assert.equal(leavesCover(s, d, 5, 5), null); assert.ok(performMove(s, d, 5, 5)); }
    performAttack(s, d, e, no);
    if (run) { assert.ok(leavesCover(s, d, 5, 6)); assert.equal(performMove(s, d, 5, 6).bare, true); }
    e.x = 5; e.z = run ? 5 : 4; endTurn(s); s.ap = 99; again(e); const r = performAttack(s, e, d, no)[0]; assert.equal(!!r.icpt, !run);
    endTurn(s); assert.ok(!d.ran, 'covered again from the next own turn on');
  }
});
test('as a squad character: half in 3v3, all of it in 5v5, never for hit and run', () => {
  for (const [n, mine] of [[3, ['orphan', 'flameDragon']], [5, ['orphan', 'flameDragon', 'forestGolem', 'shadowFiend']]]) for (const ran of [false, true]) {
    const { s, at } = field(n, mine, 'cleo'), d = at('player-flameDragon', 3, 4), e = at('enemy-seaSerpent', 3, 3); at('player-orphan', 3, 5); endTurn(s); s.ap = 99; if (ran) d.ran = true;
    const full = previewDamage(s, e, d).normal, r = performAttack(s, e, d, no)[0]; assert.equal(!!r.icpt, !ran); assert.equal(r.damage, ran ? full : n === 3 ? full - Math.ceil(full / 2) : 0);
  }
});
test('the words say it', () => { for (const t of [COMMANDERS.orphan.passive.desc, HEROES.orphan.trait]) { assert.match(t, /up to 3/); assert.match(t, /only half/); assert.match(t, /attacks and then walks on/); } assert.equal(CMD.orphanSmall.stops, 0.5); assert.equal(CMD.orphanSmall.upTo, 3); });
