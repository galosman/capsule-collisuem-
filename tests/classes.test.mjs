import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, ROSTER, createState, unitById, previewDamage, performAttack, guardFactor, guarded, AIM_BONUS } from '../src/rules.js';

// Flat board, only the listed units alive. Ids are team-type.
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
const noCrit = () => 0.99;
const TIDE = ['tidewarden', 'flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend'];
const GOLEM = ['forestGolem', 'flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend'];
const RANG = ['briarbow', 'pyroclast', 'valkyrie', 'ironKnight', 'seaSerpent'];

test('every monster has a class and a skill tag', () => {
  const want = {
    forestGolem: ['defender', 'auto', 'AUTO GUARD'], tidewarden: ['defender', 'timed', 'TIMED PARRY'], enforcer: ['defender', 'timed', 'TIMED PARRY'],
    briarbow: ['ranger', null, 'TIMING SHOT'], pyroclast: ['ranger', null, 'TIMING SHOT'], valkyrie: ['ranger', null, 'TIMING SHOT'],
    ironKnight: ['melee', null, 'STANDARD'], flameDragon: ['melee', null, 'STANDARD'], seaSerpent: ['melee', null, 'STANDARD'],
    shadowFiend: ['melee', null, 'STANDARD'], wraith: ['melee', null, 'STANDARD']
  };
  for (const [t, [cls, parry, tag]] of Object.entries(want)) {
    const c = CONFIG.monsters[t];
    assert.equal(c.unitClass, cls, t); assert.equal(c.parryType || null, parry, t); assert.equal(c.skillTag, tag, t);
  }
  for (const t of ROSTER) assert.ok(['defender', 'ranger', 'melee'].includes(CONFIG.monsters[t].unitClass), t);
  assert.equal(CONFIG.monsters.tidewarden.counterStrike, 2);
  assert.equal(CONFIG.monsters.enforcer.counterStrike, 3);
});

test('guard factors and rounding (floor, min 1)', () => {
  assert.equal(guardFactor('forestGolem'), 0.8);
  assert.equal(guardFactor('forestGolem', 'perfect'), 0.8, 'auto guard ignores taps');
  assert.equal(guardFactor('tidewarden'), 1);
  assert.equal(guardFactor('tidewarden', 'perfect'), 0.6);
  assert.equal(guardFactor('enforcer'), 0.85);
  assert.equal(guardFactor('enforcer', 'perfect'), 0.6);
  assert.equal(guardFactor('ironKnight', 'perfect'), 1);
  assert.equal(guarded(19, 0.8), 15);
  assert.equal(guarded(1, 0.6), 1);
});

test('Golem auto guard: 20% off basic hits, not off abilities', () => {
  const s = arena({ player: GOLEM }, { 'player-forestGolem': [3, 3], 'enemy-seaSerpent': [3, 2] });
  const g = U(s, 'player-forestGolem'), e = U(s, 'enemy-seaSerpent');
  s.turn = 'enemy';
  const p = previewDamage(s, e, g), raw = previewDamage(s, e, g, { ability: true }).normal;
  assert.equal(p.normal, Math.max(1, Math.floor(raw * 0.8)));
  const hp = g.hp, evs = performAttack(s, e, g, noCrit);
  assert.equal(evs[0].damage, p.normal); assert.equal(evs[0].guard, 'guard');
  assert.equal(g.hp, hp - p.normal);
});

test('Tidewarden timed parry: perfect = 40% off + Counter-Strike 2, miss = full damage', () => {
  const mk = () => arena({ player: TIDE }, { 'player-tidewarden': [3, 3], 'enemy-seaSerpent': [3, 2] });
  let s = mk(); s.turn = 'enemy';
  let t = U(s, 'player-tidewarden'), e = U(s, 'enemy-seaSerpent');
  const full = previewDamage(s, e, t).normal;
  let evs = performAttack(s, e, t, noCrit, { parry: 'miss' });
  assert.equal(evs[0].damage, full); assert.equal(evs[0].guard, 'missed');
  assert.ok(!evs.some((v) => v.strike));

  s = mk(); s.turn = 'enemy'; t = U(s, 'player-tidewarden'); e = U(s, 'enemy-seaSerpent');
  const eHp = e.hp;
  evs = performAttack(s, e, t, noCrit, { parry: 'perfect' });
  assert.equal(evs[0].damage, Math.max(1, Math.floor(full * 0.6))); assert.equal(evs[0].guard, 'parry');
  const st = evs.find((v) => v.strike);
  assert.ok(st, 'Counter-Strike'); assert.equal(st.damage, 2); assert.equal(st.defenderId, e.id);
  const counter = evs.find((v) => v.counter && !v.strike);
  assert.equal(e.hp, eHp - 2 - (counter ? counter.damage : 0));
});

test('Counter-Strike needs the attacker in range', () => {
  const s = arena({ player: TIDE }, { 'player-tidewarden': [3, 3], 'enemy-flameDragon': [3, 1] });
  s.turn = 'enemy';
  const evs = performAttack(s, U(s, 'enemy-flameDragon'), U(s, 'player-tidewarden'), noCrit, { parry: 'perfect' });
  assert.equal(evs[0].guard, 'parry');
  assert.ok(!evs.some((v) => v.strike), 'dragon at range 2 is out of Tidewarden range 1');
});

test('Enforcer: perfect parry + Counter-Strike 3, missed tap still guards 15%', () => {
  const team = ['enforcer', 'flameDragon', 'ironKnight', 'seaSerpent'];
  const mk = () => {
    const s = createState({ teams: { player: team } });
    s.board = s.board.map((r) => r.map(() => 'Plains'));
    const en = s.units.find((u) => u.type === 'enforcer');
    for (const u of s.units) if (!CONFIG.monsters[u.type].isSymbol && u !== en && u.id !== 'enemy-seaSerpent') u.alive = false;
    en.x = 3; en.z = 3; const e = U(s, 'enemy-seaSerpent'); e.x = 3; e.z = 2; s.turn = 'enemy';
    return { s, en, e };
  };
  let { s, en, e } = mk();
  const raw = previewDamage(s, e, en, { ability: true }).normal;
  let evs = performAttack(s, e, en, noCrit, { parry: 'miss' });
  assert.equal(evs[0].damage, Math.max(1, Math.floor(raw * 0.85))); assert.equal(evs[0].guard, 'fallback');
  ({ s, en, e } = mk());
  evs = performAttack(s, e, en, noCrit, { parry: 'perfect' });
  assert.equal(evs[0].damage, Math.max(1, Math.floor(raw * 0.6)));
  assert.equal(evs.find((v) => v.strike).damage, 3);
});

test('Ranger green bar: +0 outside, +2 green, +3 gold; melee gets nothing', () => {
  for (const [aim, b] of Object.entries(AIM_BONUS)) {
    const s = arena({ player: RANG }, { 'player-briarbow': [3, 5], 'enemy-seaSerpent': [3, 2] });
    const a = U(s, 'player-briarbow'), d = U(s, 'enemy-seaSerpent');
    const base = previewDamage(s, a, d).normal;
    const evs = performAttack(s, a, d, noCrit, { aim });
    assert.equal(evs[0].damage, base + b, aim);
    assert.equal(evs[0].bonus, b);
  }
  const s = arena({ player: RANG }, { 'player-ironKnight': [3, 3], 'enemy-seaSerpent': [3, 2] });
  const k = U(s, 'player-ironKnight'), d = U(s, 'enemy-seaSerpent');
  assert.equal(previewDamage(s, k, d, { aim: 'gold' }).normal, previewDamage(s, k, d).normal);
});

test('AI / no-timing attacks: rangers get no bonus, timed defenders take the miss result', () => {
  const s = arena({ player: TIDE }, { 'player-tidewarden': [3, 3], 'enemy-seaSerpent': [3, 2] });
  s.turn = 'enemy';
  const t = U(s, 'player-tidewarden'), e = U(s, 'enemy-seaSerpent');
  const full = previewDamage(s, e, t).normal;
  assert.equal(performAttack(s, e, t, noCrit)[0].damage, full);
});
