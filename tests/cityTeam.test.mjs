// v2.229 Kwame and Sora as playable characters (src/cityTeam.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../src/quotaMode.js';
import { ROSTER, createState, endTurn, unitById, performAbility, performAttack, abilityTargets, abilityBlocked, attackTargets, squadCost, isValidTeam, randomTeam, monsterUltOf, fieldTeam, mulberry32 } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { CITY_TEAM } from '../src/cityTeam.js';
import { stringsOf, endOf } from '../src/stringLoop.js';
import { performSub } from '../src/safeZone.js';
import { createProfile } from '../src/profile.js';
import { DEMO } from '../src/demo.js';
import { portraitOf } from '../src/portraits.js';
import { applyAction, assertInvariants, bonesGo } from './helpers.mjs';

const TWO = ['kwame', 'sora'], FOES = ['ironKnight', 'forestGolem', 'seaSerpent', 'shadowFiend', 'flameDragon'];
const start = (at, o = {}) => { const s = createState({ teams: { player: [...TWO, 'ironKnight', 'forestGolem', 'flameDragon'], enemy: FOES }, commanders: { player: 'therma', enemy: 'cleo' }, seed: 5, ...o }); s.board = s.board.map((r) => r.map(() => 'Plains')); for (const [id, [x, z]] of Object.entries(at)) Object.assign(unitById(s, id), { x, z }); s.ap = 9; return s; };

test('open to everybody in the free modes, not in Story mode, "In the full game" in the demo', () => {
  for (const t of TWO) { assert.ok(ROSTER.includes(t)); assert.equal(squadCost(t), 1); assert.equal(monsterUltOf(t), null); assert.ok(fs.existsSync(new URL('../' + portraitOf(t), import.meta.url))); }
  const m = new Map(), store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) };
  let story = false; const p = createProfile(store, { story: () => story }); for (const t of TWO) assert.ok(p.isUnlocked(t)); story = true; for (const t of TWO) assert.ok(!p.isUnlocked(t));
  const d = createProfile(store, { demo: DEMO }); for (const t of TWO) assert.ok(d.demoLocked(t));
});
test('all their drawings are there', () => {
  const m = JSON.parse(fs.readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url)));
  for (const t of TWO) for (const k of ['idle', 'walk', 'attack', 'hit', 'ko', 'skill']) assert.ok(m[t].loops[k] || m[t].reuse[k], t + ' ' + k);
});
test('Sora hits from 2 tiles away and heals herself or a neighbour', () => {
  const s = start({ 'player-sora': [3, 5], 'player-ironKnight': [4, 5], 'enemy-seaSerpent': [3, 3] }), u = unitById(s, 'player-sora'), k = unitById(s, 'player-ironKnight');
  assert.ok(attackTargets(s, u).some((f) => f.id === 'enemy-seaSerpent'));
  assert.ok(!abilityTargets(s, u).length); u.hp -= 30; k.hp -= 30; assert.equal(abilityTargets(s, u).length, 2);
  const [a, b] = [u.hp, k.hp]; performAbility(s, u, u.x, u.z); performAbility(s, u, k.x, k.z); assert.equal(u.hp, a + CITY_TEAM.sora.ability.heal); assert.equal(k.hp, b + CITY_TEAM.sora.ability.heal); assert.ok(abilityBlocked(s, u), 'two actions, then done');
});
test('Kwame ties, and the string falls when an end is subbed out', () => {
  const s = start({ 'player-kwame': [3, 5], 'player-flameDragon': [4, 5], 'enemy-seaSerpent': [3, 4], 'enemy-shadowFiend': [4, 3] }), u = unitById(s, 'player-kwame'), a = unitById(s, 'enemy-seaSerpent'), b = unitById(s, 'enemy-shadowFiend');
  assert.ok(performAbility(s, u, a.x, a.z, endOf(b))); assert.equal(stringsOf(s).length, 1); const hp = b.hp;
  const [ev] = performAttack(s, unitById(s, 'player-flameDragon'), a, () => 0.999); assert.ok(ev); assert.ok(b.hp < hp, 'the other one feels it');
  const t = createState({ squad: 3, teams: { player: ['kwame', 'ironKnight', 'flameDragon'], enemy: FOES.slice(0, 3) }, commanders: { player: 'therma', enemy: 'cleo' }, subs: { cost: 1, bench: { player: ['sora'], enemy: ['shadowFiend'] } }, seed: 3 });
  const k = unitById(t, 'player-kwame'), w = t.units.find((o) => o.team === 'player' && o !== k && o.type === 'ironKnight'); Object.assign(w, { x: k.x, z: k.z - 1 }); t.ap = 9;
  assert.ok(performAbility(t, k, k.x, k.z, endOf(w))); assert.equal(stringsOf(t).length, 1); assert.ok(performSub(t, w, 'sora')); assert.equal(stringsOf(t).length, 0);
});
test('as Therma\'s advisor nobody stands on the board twice', () => {
  const six = ['kwame', 'sora', 'ironKnight', 'forestGolem', 'flameDragon'];
  assert.ok(isValidTeam(six)); const a = fieldTeam('therma', six, 'rescueKwame'); assert.ok(!a.includes('kwame') && a.includes('sora')); const b = fieldTeam('therma', six, 'rescueSora'); assert.ok(b.includes('kwame') && !b.includes('sora'));
});
test('the computer fields them and uses both skills, whole fights without an illegal step', () => {
  const seen = new Set(), did = {}, ties = new Set(); for (let i = 0; i < 300; i++) for (const t of randomTeam(5, mulberry32(i))) seen.add(t); for (const t of TWO) assert.ok(seen.has(t));
  for (let i = 0; i < 16; i++) {
    const rng = mulberry32(60 + i), team = [...TWO, 'ironKnight', 'flameDragon', 'thug'], s = createState({ seed: i, teams: { player: team, enemy: team }, commanders: { player: 'kael', enemy: 'therma' }, map: ['classic', 'khemet', 'ashford', 'azurea'][i % 4] });
    for (let t = 0; t < 120 && !s.winner; t++) { const who = s.turn; for (let g = 0; g < 60 && !s.winner && s.turn === who; g++) { const a = planAction(s, who, 'normal', rng), u = unitById(s, a.unitId); if (u) { did[u.team + u.type + a.type] = 1; if (u.type === 'kwame' && a.how) { const o = a.how[0] === 'u' && unitById(s, a.how.slice(2)), v = s.units.find((q) => q.alive && q.x === a.x && q.z === a.z); ties.add(!o ? 'object' : v.team !== who && o.team !== who ? 'two foes' : 'mixed'); } } if (!applyAction(s, a, rng)) break; assertInvariants(s); } bonesGo(s, rng); if (!s.winner) endTurn(s); }
    assert.ok(s.winner);
  }
  for (const w of ['player', 'enemy']) for (const t of TWO) assert.ok(did[w + t + 'ability'], w + t); assert.ok(ties.has('two foes'), [...ties].join());
});
