import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIG, createState, unitById, cfgOf, performAttack, performMove, movableTiles, attackTargets, endTurn, canAttack,
  ultReady, ultMeter, ultTargets, performUlt, reviveSpot, symbolOf, sandsVictims, abilityTargets, hasUsefulAction, previewDamage
} from '../src/rules.js';
import { COMMANDERS, COMMANDER_IDS, CMD, STARTER_COMMANDERS } from '../src/commanders.js';
import { planAction } from '../src/ai.js';

// Flat plains board, only the listed monsters alive (Symbols stay in their corners).
function arena(cmds, placed, teams = null) {
  const s = createState({ commanders: cmds, teams });
  s.board = s.board.map((r) => r.map(() => 'Plains'));
  for (const u of s.units) {
    const p = placed[u.id];
    if (p) { u.x = p[0]; u.z = p[1]; } else if (!CONFIG.monsters[u.type].isSymbol) u.alive = false; else { u.x = u.team === 'player' ? 0 : 7; u.z = u.team === 'player' ? 7 : 0; }
  }
  return s;
}
const U = (s, id) => unitById(s, id);
const fill = (s, team) => { s.ult[team].meter = 999; };

test('six commanders, Cleo + Therma + Phattra unlocked from the start; Kael leads alone (no Orin)', () => {
  assert.deepEqual(COMMANDER_IDS, ['cleo', 'therma', 'phattra', 'kael', 'seraphina', 'orphan']);
  assert.deepEqual(STARTER_COMMANDERS, ['cleo', 'therma', 'phattra']);
  assert.equal(COMMANDERS.kael.name, 'Kael');
  for (const id of COMMANDER_IDS) assert.ok(COMMANDERS[id].passive.desc && COMMANDERS[id].ult.desc && COMMANDERS[id].district);
});

test('no commanders = plain Symbol game, nothing changes', () => {
  const s = createState({});
  assert.equal(s.cmd, undefined);
  assert.equal(cfgOf(symbolOf(s, 'player')).name, 'Symbol');
  assert.equal(ultReady(s, 'player'), false);
});

test('the commander replaces the Symbol: its own HP, its name, and it is the win condition', () => {
  const s = createState({ commanders: { player: 'therma', enemy: 'cleo' } });
  const p = symbolOf(s, 'player'), e = symbolOf(s, 'enemy');
  assert.equal(cfgOf(p).name, 'Therma'); assert.equal(cfgOf(e).name, 'Cleo');
  assert.equal(p.maxHp, COMMANDERS.therma.hp); assert.equal(e.maxHp, COMMANDERS.cleo.hp);
  assert.ok(cfgOf(p).isSymbol && cfgOf(p).atk === 0);
  assert.equal(attackTargets(s, p).length, 0);
  assert.equal(movableTiles(s, p).length, 0, 'commanders are immovable');
  assert.equal(performMove(s, p, p.x + 1, p.z), null);
});

test('Cleo: +1 move on her first turn only, +5% damage (humans +10%); the old Solar Dynasty kit (rivals) keeps Fire +10% ATK', () => {
  const h = createState({ commanders: { player: 'cleo' }, teams: { player: ['horusBlade', 'veiledSpy', 'flameDragon', 'ironKnight', 'seaSerpent'] } });
  assert.equal(cfgOf(U(h, 'player-horusBlade')).move, CONFIG.monsters.horusBlade.move + 1);
  assert.equal(cfgOf(U(h, 'player-flameDragon')).move, CONFIG.monsters.flameDragon.move + 1);
  assert.equal(cfgOf(U(h, 'player-flameDragon')).atk, CONFIG.monsters.flameDragon.atk);
  const dragon = U(h, 'player-horusBlade'), foe = U(h, 'enemy-ironKnight');
  const plain = createState({ teams: { player: ['horusBlade', 'veiledSpy', 'flameDragon', 'ironKnight', 'seaSerpent'] } });
  assert.ok(previewDamage(h, dragon, foe).normal > previewDamage(plain, U(plain, 'player-horusBlade'), U(plain, 'enemy-ironKnight')).normal);
  endTurn(h); endTurn(h);
  assert.equal(cfgOf(U(h, 'player-horusBlade')).move, CONFIG.monsters.horusBlade.move, 'rush ends after the first turn');
  const s = createState({ commanders: { player: 'solar' } });
  assert.equal(cfgOf(U(s, 'player-flameDragon')).atk, Math.round(CONFIG.monsters.flameDragon.atk * 1.1));
  assert.equal(cfgOf(U(s, 'player-ironKnight')).atk, CONFIG.monsters.ironKnight.atk);
  assert.equal(cfgOf(U(s, 'enemy-flameDragon')).atk, CONFIG.monsters.flameDragon.atk);
});

test('Mistwalker (old Therma kit, rival Brakka): Stride monsters +1 move', () => {
  const s = createState({ commanders: { player: 'mist' } });
  assert.equal(cfgOf(U(s, 'player-shadowFiend')).move, CONFIG.monsters.shadowFiend.move + 1);
  assert.equal(cfgOf(U(s, 'player-ironKnight')).move, CONFIG.monsters.ironKnight.move);
});

test('Uplink (old Kael kit, rival Sekhar): +1 AP on every 3rd turn', () => {
  const s = createState({ commanders: { player: 'uplink' } });
  const aps = [];
  for (let i = 0; i < 6; i++) { endTurn(s); endTurn(s); aps.push(s.ap); }
  assert.deepEqual(aps, [6, 7, 6, 6, 7, 6]);   // player turns 2..7: 3rd and 6th get +1
});

test('Grace (old Seraphina kit, rival Old Thorne): monsters heal 12 at the start of her turn (not the Commander, not above max)', () => {
  const s = createState({ commanders: { player: 'grace' } });
  const d = U(s, 'player-flameDragon'), sym = symbolOf(s, 'player');
  d.hp = d.maxHp - 10; sym.hp -= 10; const k = U(s, 'player-ironKnight'); k.hp = k.maxHp - 2;
  endTurn(s); const evs = endTurn(s);
  assert.equal(d.hp, d.maxHp); assert.equal(k.hp, k.maxHp); assert.equal(sym.hp, sym.maxHp - 10);
  assert.ok(evs.some((e) => e.type === 'passive' && e.id === 'grace'));
});

test('Nothing Left to Lose (old Orphan Man kit, rival Valen): allies gain +2 ATK per fallen monster, capped at +4', () => {
  const s = arena({ player: 'march' }, { 'player-flameDragon': [3, 3], 'player-ironKnight': [4, 4], 'player-seaSerpent': [5, 5], 'player-shadowFiend': [6, 6], 'enemy-seaSerpent': [3, 2] });
  const fiend = U(s, 'player-shadowFiend'), base = cfgOf(fiend).atk;
  s.turn = 'enemy'; s.ap = 99;
  for (const id of ['player-flameDragon', 'player-ironKnight', 'player-seaSerpent']) {
    const v = U(s, id); v.hp = 1; v.x = 3; v.z = 3; const e = U(s, 'enemy-seaSerpent'); e.acted = null;
    assert.ok(performAttack(s, e, v, () => 0.99));
    assert.equal(v.alive, false);
  }
  assert.equal(fiend.rage, 4);
  assert.equal(cfgOf(fiend).atk, base + 4);
});

test('meter fills from damage dealt, taken and KOs; ULT is once per match', () => {
  const s = arena({ player: 'uplink', enemy: 'cleo' }, { 'player-flameDragon': [3, 3], 'enemy-ironKnight': [3, 2] });
  const d = U(s, 'player-flameDragon'), k = U(s, 'enemy-ironKnight');
  const hp0 = k.hp;
  performAttack(s, d, k, () => 0.99);
  const dealt = hp0 - k.hp, taken = d.maxHp - d.hp;
  assert.ok(dealt > 0);
  assert.ok(Math.abs(ultMeter(s, 'player') - (dealt * 0.3 + taken * 0.22)) < 1e-9);
  assert.ok(Math.abs(ultMeter(s, 'enemy') - (dealt * 0.22 + taken * 0.3)) < 1e-9);
  fill(s, 'player'); assert.ok(ultReady(s, 'player'));
  assert.ok(performUlt(s, 'player'));
  assert.equal(ultReady(s, 'player'), false);
  fill(s, 'player');
  assert.equal(performUlt(s, 'player'), null, 'used already');
});

test('a team without a commander never gets a meter', () => {
  const s = arena({ player: 'kael' }, { 'player-flameDragon': [3, 3], 'enemy-ironKnight': [3, 2] });
  performAttack(s, U(s, 'player-flameDragon'), U(s, 'enemy-ironKnight'), () => 0.99);
  assert.equal(ultMeter(s, 'enemy'), 0);
  assert.equal(ultReady(s, 'enemy'), false);
});

test('Overclock: a full extra set of AP this turn', () => {
  const s = createState({ commanders: { player: 'uplink' } }); fill(s, 'player');
  s.ap = 4; const ev = performUlt(s, 'player');
  assert.equal(ev.id, 'overclock'); assert.equal(s.ap, 10);
});

test('Last March: one free move and one free attack per monster, gone after the turn', () => {
  const s = arena({ player: 'march' }, { 'player-flameDragon': [3, 4], 'player-ironKnight': [5, 5], 'enemy-seaSerpent': [3, 2] });
  fill(s, 'player'); s.ap = 0;
  assert.ok(performUlt(s, 'player'));
  const d = U(s, 'player-flameDragon'), e = U(s, 'enemy-seaSerpent');
  assert.ok(movableTiles(s, d).length > 0, 'can move with 0 AP');
  assert.ok(performMove(s, d, 3, 3));
  assert.equal(s.ap, 0);
  assert.equal(movableTiles(s, d).length, 0, 'only one free move');
  assert.ok(canAttack(s, d, e));
  assert.ok(performAttack(s, d, e, () => 0.99));
  assert.equal(canAttack(s, d, e), false, 'only one free attack');
  endTurn(s);
  assert.equal(U(s, 'player-ironKnight').free, undefined);
});

test('Sands of the Dead: row damage now + burn for 2 of their turns, Commander included', () => {
  const s = arena({ player: 'solar' }, { 'enemy-flameDragon': [2, 4], 'enemy-ironKnight': [6, 4], 'enemy-seaSerpent': [6, 3] });
  fill(s, 'player');
  const a = U(s, 'enemy-flameDragon'), b = U(s, 'enemy-ironKnight'), c = U(s, 'enemy-seaSerpent');
  assert.equal(sandsVictims(s, 'player', 4).length, 2);
  assert.equal(sandsVictims(s, 'player', 0).length, 1, 'the enemy Commander sits on row 0');
  assert.equal(ultTargets(s, 'player').length, 8);
  const ev = performUlt(s, 'player', { z: 4 });
  assert.equal(ev.hits.length, 2);
  assert.equal(a.hp, a.maxHp - CMD.sandsHit); assert.equal(c.hp, c.maxHp);
  endTurn(s);   // enemy turn starts: burn 1
  assert.equal(a.hp, a.maxHp - CMD.sandsHit - CMD.sandsBurn);
  endTurn(s); endTurn(s);   // burn 2
  assert.equal(b.hp, b.maxHp - CMD.sandsHit - 2 * CMD.sandsBurn);
  endTurn(s); endTurn(s);   // no more
  assert.equal(b.hp, b.maxHp - CMD.sandsHit - 2 * CMD.sandsBurn);
});

test('Fogfall: the enemy cannot target or damage the team during its next turn, then it lifts', () => {
  const s = arena({ player: 'mist' }, { 'player-flameDragon': [3, 3], 'enemy-ironKnight': [3, 2], 'enemy-pyroclast': [4, 1] }, { enemy: ['ironKnight', 'pyroclast', 'flameDragon', 'seaSerpent', 'shadowFiend'] });
  fill(s, 'player'); performUlt(s, 'player');
  endTurn(s);
  const k = U(s, 'enemy-ironKnight'), d = U(s, 'player-flameDragon');
  assert.equal(attackTargets(s, k).length, 0);
  assert.equal(performAttack(s, k, d), null);
  assert.equal(abilityTargets(s, U(s, 'enemy-pyroclast')).length, 0);
  assert.equal(planAction(s, 'enemy').type === 'attack', false);
  endTurn(s);   // the player's turn: fog gone
  endTurn(s);
  assert.ok(attackTargets(s, k).includes(d));
});

test('Resurrection: a fallen monster returns at 50% HP next to the Commander and can act', () => {
  const s = arena({ player: 'grace' }, { 'player-ironKnight': [1, 6], 'enemy-ironKnight': [5, 1] });
  const d = U(s, 'player-flameDragon');
  fill(s, 'player');
  const t = ultTargets(s, 'player');
  assert.equal(t.length, 4);
  assert.ok(t.some((x) => x.unitId === 'player-flameDragon'));
  const spot = reviveSpot(s, d), sym = symbolOf(s, 'player');
  assert.ok(Math.max(Math.abs(spot.x - sym.x), Math.abs(spot.z - sym.z)) <= 2);
  const ev = performUlt(s, 'player', { unitId: d.id });
  assert.ok(ev && d.alive);
  assert.equal(d.hp, Math.ceil(d.maxHp / 2));
  assert.ok(movableTiles(s, d).length > 0);
});

test('commander ULTs need the meter and the team turn', () => {
  const s = createState({ commanders: { player: 'kael', enemy: 'therma' } });
  assert.equal(performUlt(s, 'player'), null);
  fill(s, 'enemy');
  assert.equal(performUlt(s, 'enemy'), null, 'not the enemy turn');
});

import { createProfile } from '../src/profile.js';
const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
test('profile: Cleo by default; Story mode earns them by beating them on the ladder (Kael 3, Seraphina 4, Orphan Man 5), saved', () => {
  const st = mem(), p = createProfile(st, { story: () => true });
  assert.equal(p.commander, 'cleo');
  assert.ok(p.isCommanderUnlocked('therma'));
  assert.equal(p.setCommander('kael'), false);
  p.clearStage(0); p.clearStage(1);
  assert.equal(p.setCommander('kael'), false);
  p.clearStage(2);
  assert.equal(p.setCommander('kael'), true);
  assert.equal(p.isCommanderUnlocked('seraphina'), false);
  p.clearStage(3);
  assert.ok(p.isCommanderUnlocked('seraphina')); assert.equal(p.isCommanderUnlocked('orphan'), false);
  p.clearStage(4);
  assert.ok(p.isCommanderUnlocked('orphan'));
  assert.equal(createProfile(st, { story: () => true }).commander, 'kael');
  assert.ok(createProfile(mem(), { unlockAll: true }).setCommander('orphan'));
  st.setItem('capsule.profile.v1', JSON.stringify({ commander: 'orin' }));
  assert.equal(createProfile(st).commander, 'cleo');
});

test('v2.132: every commander has their own health, rivals, bosses and advisors keep their own numbers', () => {
  const hp = (o, t = 'player') => symbolOf(createState(o), t).maxHp, mid = CONFIG.monsters.symbol.hp;
  const all = COMMANDER_IDS.map((id) => { assert.equal(hp({ commanders: { player: id, enemy: 'cleo' } }), COMMANDERS[id].hp); return COMMANDERS[id].hp; });
  assert.equal(new Set(all).size, all.length, 'all different');
  assert.ok(Math.min(...all) >= 105, 'a rush at the base never becomes the best plan (tools/base-sim.mjs)');
  const boss = { team: 'enemy', id: 'mayor', name: 'Mayor Therma' };
  assert.equal(hp({ commanders: { player: 'cleo', enemy: 'therma' }, rival: boss }, 'enemy'), mid, 'a boss that borrows a kit');
  assert.equal(hp({ commanders: { player: 'orphan', enemy: 'therma' }, symbolHpMult: { player: 2 } }), COMMANDERS.orphan.hp * 2);
  assert.ok(COMMANDERS.kael.passive.desc.includes(CMD.kaelAbsorb * 100 + '%') && COMMANDERS.orphan.passive.desc.includes('+' + CMD.orphanDef + ' DEF') && COMMANDERS.orphan.passive.desc.includes(CMD.orphanShare * 100 + '%'));
  assert.ok(COMMANDERS.phattra.passive.desc.includes(Math.round(CMD.phattraDash * 100) + '%') && COMMANDERS.cleo.passive.desc.includes('+' + CMD.cleoDmg * 100 + '%') && COMMANDERS.cleo.passive.desc.includes('+' + Math.round(CMD.cleoHumanDmg * 100) + '%'), 'the cards tell the live numbers');
});
