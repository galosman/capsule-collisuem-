// One Therma who changes form (v2.199): dome, meter, fire, ice, back to steady.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, cfgOf, ROSTER, openTesterUnits, abilityTargets, performAbility, performMonsterUlt, movableTiles, attackTargets, endTurn, previewDamage, mUltPct, mUltLeft, panicList, stunned, held, performShield, performAttack, shieldOf, underMoodDome, actionsLeft, squadCost, isValidTeam, CONFIG, randomTeam, mulberry32, cloneState } from '../src/rules.js';
import { MOOD, SHIELD, shieldTiles, shieldOdds, moodText } from '../src/thermaMoods.js';
import { GLASSES } from '../src/glasses.js';
import { COMMANDERS } from '../src/commanders.js';
import { createProfile } from '../src/profile.js';
import { planAction } from '../src/ai.js';
import { applyAction } from './helpers.mjs';

const TEAM = ['thermaMoods', 'ironKnight', 'seaSerpent', 'shadowFiend'], store = () => ({ getItem: () => JSON.stringify({ team: TEAM }), setItem() {} });
test('testers only, two slots, never a commander, her forms are nobody you can pick', () => {
  assert.ok(!ROSTER.includes('thermaMoods')); openTesterUnits(); assert.ok(ROSTER.includes('thermaMoods')); for (const t of ['thermaFire', 'thermaIce']) assert.ok(!ROSTER.includes(t));
  assert.equal(squadCost('thermaMoods'), 2); assert.ok(isValidTeam(TEAM)); assert.ok(!isValidTeam([...TEAM, 'forestGolem'])); assert.ok(!COMMANDERS.thermaMoods); assert.ok(COMMANDERS.therma, 'the commander stays');
  const p = createProfile(store()); assert.ok(p.team.includes('thermaMoods')); assert.equal(p.earned('thermaMoods'), false, 'not in Story mode');
  for (let i = 0; i < 40; i++) assert.ok(!randomTeam(6, mulberry32(i)).includes('thermaMoods'));
});
function setup() {
  const s = createState({ seed: 4, commanders: { player: 'cleo', enemy: 'kael' }, teams: { player: TEAM } }); for (const r of s.board) r.fill('Plains');
  for (const u of s.units) if (!cfgOf(u).isSymbol) { u.x = u.team === 'player' ? 0 : 7; u.z = s.units.indexOf(u) % 6 + 1; }
  const t = s.units.find((u) => u.type === 'thermaMoods'), foes = s.units.filter((u) => u.team === 'enemy' && !cfgOf(u).isSymbol).slice(0, 2), mates = s.units.filter((u) => u.team === 'player' && u !== t && !cfgOf(u).isSymbol).slice(0, 2);
  Object.assign(t, { x: 4, z: 4 }); foes.forEach((f, i) => Object.assign(f, { x: 3 + i, z: 2, hp: 300, maxHp: 300 })); mates.forEach((f, i) => Object.assign(f, { x: 3 + i * 2, z: 5 })); return { s, t, foes, mates };
}
const talk = (s, t, o) => { s.ap = 9; delete t.acted; delete s.done; const tg = abilityTargets(s, t).find((p) => p.unitId === o.id); return performAbility(s, t, tg.x, tg.z)[0]; };
const round = (s) => [...endTurn(s), ...endTurn(s)];

const put = (s, t, size, x, z, hot = true) => { s.ap = 9; delete t.acted; return performShield(s, t, size, x, z, () => (hot ? 0 : 0.9)); };
test('the dome: anywhere, three sizes and prices, your people under it take less, never the commander', () => {
  const { s, t, foes, mates } = setup(), dmg = (o) => previewDamage(s, foes[0], o, {}).normal, outside = dmg(mates[0]), her = dmg(t); s.ap = 9;
  const ev = performShield(s, t, 'small', mates[0].x, mates[0].z, () => 0); assert.equal(s.ap, 8); assert.equal(ev.zone.tiles.length, 4); assert.deepEqual(ev.inside, [mates[0].id]);
  assert.ok(Math.abs(dmg(mates[0]) / outside - (1 - SHIELD.cut)) < 0.08); assert.equal(dmg(t), her); assert.equal(dmg(mates[1]), outside === dmg(mates[1]) ? outside : dmg(mates[1]));
  assert.ok(previewDamage(s, foes[0], mates[0], {}).moodDome); const sym = s.units.find((u) => u.team === 'player' && cfgOf(u).isSymbol); put(s, t, 'medium', sym.x, sym.z, false); assert.equal(s.ap, 7); assert.ok(!underMoodDome(s, sym));
  assert.equal(s.zones.filter((z) => z.id === 'moodDome').length, 1, 'one at a time'); assert.ok(!underMoodDome(s, mates[0]));
  assert.equal(shieldTiles(8, 5, 0, 0).length, 25); assert.deepEqual(shieldTiles(8, 3, 7, 7)[0], { x: 5, z: 5 }); assert.deepEqual(SHIELD.sizes.map((z) => [z.cost, z.push]), [[1, 2], [2, 2], [3, 3]]);
  for (const word of [SHIELD.cut * 100 + '%', SHIELD.turns + ' enemy turns']) assert.ok(SHIELD.desc.includes(word));
});
test('it stands for two enemy turns, falls with her, and is one of her two actions', () => {
  const { s, t, mates } = setup(); put(s, t, 'small', mates[0].x, mates[0].z); assert.equal(actionsLeft(s, t), 1); round(s); assert.ok(underMoodDome(s, mates[0])); assert.ok(round(s).some((e) => e.id === 'moodDome' && e.ended)); assert.ok(!underMoodDome(s, mates[0]));
  t.mood = 0; put(s, t, 'small', mates[0].x, mates[0].z); s.turn = 'enemy'; s.ap = 9; const f = s.units.find((u) => u.team === 'enemy' && u.type === 'ironKnight'); t.hp = 1; Object.assign(f, { x: t.x, z: t.z - 1 }); performAttack(s, f, t, () => 0.5); assert.ok(!t.alive); assert.ok(!underMoodDome(s, mates[0]));
});
test('the coin: the big one tips her over from the middle, but one ice first makes it two fire', () => {
  const { s, t } = setup(); assert.equal(put(s, t, 'big', 4, 4).mood.form, 'thermaFire'); assert.ok(shieldOf(s, 'player'), 'the dome stays when she changes'); assert.equal(performShield(s, t, 'small', 1, 1), null, 'no new ones in a form');
  const b = setup(); b.t.mood = -1; const ev = put(b.s, b.t, 'big', 4, 4); assert.equal(ev.mood.form, undefined); assert.equal(b.t.mood, 2); assert.equal(put(b.s, b.t, 'small', 4, 4, false).mood.to, 0);
  assert.deepEqual(shieldOdds(-1, 3), [{ to: 2, form: false }, { to: -4, form: true }]); assert.equal(put(b.s, b.t, 'medium', 4, 4, false).mood.to, -2);
});
test('the meter: mixing keeps her steady, three the same way and she loses control', () => {
  const { s, t, foes, mates } = setup(); let ev = talk(s, t, mates[0]); assert.deepEqual(ev.mood, { from: 0, to: 1 }); assert.match(moodText(t), /FIRE 1 of 3/);
  round(s); talk(s, t, foes[0]); assert.equal(t.mood, 0); assert.equal(moodText(t), 'Steady');
  for (let i = 0; i < 2; i++) { round(s); talk(s, t, mates[0]); } round(s); t.hp = 77; ev = talk(s, t, mates[0]);
  assert.equal(ev.mood.form, 'thermaFire'); assert.equal(t.type, 'thermaFire'); assert.equal(t.base, 'thermaMoods'); assert.equal(t.hp, 77, 'her health stays'); assert.equal(cfgOf(t).ability.id, 'flameBurst');
  assert.ok(!round(s).some((e) => e.type === 'mood')); assert.ok(!round(s).some((e) => e.type === 'mood')); const back = round(s).filter((e) => e.type === 'mood');
  assert.equal(back.length, 1); assert.equal(back[0].to, 'thermaMoods'); assert.equal(t.type, 'thermaMoods'); assert.equal(t.mood, 0); assert.equal(t.formLeft, undefined);
});
test('calming three times: ice. Every form has its own ULT on one shared bar, the steady one does not move the meter', () => {
  const { s, t, foes } = setup(); s.ult.player.meter = 100; const ult = performMonsterUlt(s, t); assert.equal(ult.id, 'humanDrug'); assert.equal(t.drug, GLASSES.ult.times); assert.equal(mUltLeft(s, t), 0);
  const tg = abilityTargets(s, t).find((p) => p.unitId === foes[0].id); performAbility(s, t, tg.x, tg.z); assert.equal(t.mood || 0, 0); round(s);
  for (let i = 0; i < 3; i++) { talk(s, t, foes[0]); if (i < 2) round(s); } assert.equal(t.type, 'thermaIce'); assert.equal(mUltLeft(s, t), 1); assert.equal(mUltPct(s, t), 0, 'used while steady: the bar starts over');
  assert.deepEqual(JSON.parse(JSON.stringify(s)), cloneState(s), 'can be saved');
});
const cold = () => { const o = setup(); Object.assign(o.t, { base: 'thermaMoods', type: 'thermaIce', formLeft: 9 }); return o; };
test('Stay Back: a light hit, they and their neighbours cannot walk next turn but can still attack, never twice in a row', () => {
  const { s, t, foes } = cold(); s.ap = 9; const ev = performAbility(s, t, foes[0].x, foes[0].z)[0]; assert.deepEqual(ev.held.sort(), foes.map((f) => f.id).sort()); assert.ok(ev.hits[0].damage > 0);
  endTurn(s); assert.ok(held(foes[0])); assert.equal(movableTiles(s, foes[0]).length, 0); t.x = 3; t.z = 3; assert.ok(attackTargets(s, foes[0]).length); endTurn(s); assert.ok(!held(foes[0]));
  s.ap = 9; delete t.acted; assert.deepEqual(performAbility(s, t, foes[0].x, foes[0].z)[0].held, [], 'not two turns in a row'); assert.equal(abilityTargets(s, t).length, 0, 'once per turn');
  s.ult.player.meter = 200; const own = panicList(s, t); assert.ok(!own.some((o) => foes.includes(o)), 'Panic can\'t freeze them right after either');
});
test('Panic: everybody close freezes for a turn, her own people too, commanders do not', () => {
  const { s, t, foes, mates } = cold(); s.ult.player.meter = 200; const far = s.units.find((u) => u.team === 'enemy' && !foes.includes(u) && !cfgOf(u).isSymbol); assert.equal(panicList(s, t).length, 4);
  const ev = performMonsterUlt(s, t); assert.deepEqual(ev.iced.sort(), [...foes, ...mates].map((u) => u.id).sort()); assert.ok(!ev.iced.includes(far.id));
  assert.deepEqual(ev.hits.map((h) => h.unitId).sort(), foes.map((u) => u.id).sort(), 'the cold bites enemies only'); assert.ok(ev.hits.every((h) => h.damage >= 9 && h.damage <= 12)); assert.ok([...mates, far].every((u) => u.hp === u.maxHp));
  endTurn(s); assert.ok(stunned(s, foes[0])); endTurn(s); assert.ok(!foes[0].status.iced); assert.ok(stunned(s, mates[0]) && mates[0].status.iced); endTurn(s); assert.ok(!mates[0].status.iced && !stunned(s, t));
});
test('whole fights between computers with her on both sides end', () => {
  for (let k = 0; k < 6; k++) { const rng = mulberry32(k), s = createState({ seed: k, commanders: { player: 'cleo', enemy: 'kael' }, teams: { player: TEAM, enemy: TEAM } }); let n = 0;
    while (!s.winner && n++ < 160) { const who = s.turn; let g = 0; while (!s.winner && s.turn === who && g++ < 60) if (!applyAction(s, planAction(s, who, 'normal', rng), rng)) break; if (!s.winner) endTurn(s); } assert.ok(s.winner, 'fight ' + k); }
});
test('Panic bites a commander who cannot be frozen, and can knock somebody out', () => {
  const { s, t, foes } = cold(); s.ult.player.meter = 200; const boss = s.units.find((u) => u.team === 'enemy' && cfgOf(u).isSymbol); Object.assign(boss, { x: t.x, z: t.z - 2 }); foes[0].hp = 3;
  const ev = performMonsterUlt(s, t); assert.ok(!foes[0].alive && !ev.iced.includes(foes[0].id)); assert.ok(boss.hp < boss.maxHp && !ev.iced.includes(boss.id));
});
