import test from 'node:test';
import assert from 'node:assert/strict';
import { CARDS, CARD_IDS, modFor, rewardChoices, randomDeck, slotsForWins, starterCollection } from '../src/cards.js';
import { createProfile } from '../src/profile.js';
import { createState, cfgOf, unitById, previewDamage, reachable, mulberry32, CONFIG } from '../src/rules.js';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('cards scale with level and only touch their target', () => {
  const m = modFor([{ id: 'sharpened', level: 2 }, { id: 'emberCore', level: 1 }], 'flameDragon');
  assert.equal(m.atk, 4 + 5);
  assert.equal(modFor([{ id: 'emberCore', level: 3 }], 'ironKnight').atk, 0);
  assert.equal(modFor([{ id: 'windrunner', level: 1 }], 'ironKnight').specialCost, 1);
});

test('without cards the game is byte-for-byte the original stats', () => {
  const s = createState();
  for (const u of s.units) { assert.equal(u.mod, undefined); assert.equal(cfgOf(u), CONFIG.monsters[u.type]); assert.equal(u.hp, CONFIG.monsters[u.type].hp); }
});

test('equipped cards change HP, ATK, DEF, crit, counter and the damage forecast', () => {
  const plain = createState();
  const s = createState({ cards: { player: [{ id: 'vitality', level: 3 }, { id: 'sharpened', level: 3 }, { id: 'mirrorShield', level: 2 }, { id: 'swiftWings', level: 1 }] } });
  const knight = unitById(s, 'player-ironKnight'), foe = unitById(s, 'enemy-flameDragon');
  assert.equal(knight.maxHp, Math.round(112 * 1.18));
  assert.equal(cfgOf(knight).atk, 22 + 6);
  assert.ok(Math.abs(cfgOf(knight).counter - (1.35 + 0.24)) < 1e-9);
  assert.equal(cfgOf(knight).move, 3);
  assert.ok(previewDamage(s, knight, foe).normal > previewDamage(plain, unitById(plain, 'player-ironKnight'), unitById(plain, 'enemy-flameDragon')).normal);
  assert.equal(unitById(s, 'enemy-ironKnight').mod, undefined, 'enemy untouched');
  const sym = unitById(s, 'player-symbol');
  assert.equal(cfgOf(sym).atk, 0, 'Symbol still cannot attack'); assert.equal(cfgOf(sym).move, 1, 'Symbol move unchanged');
});

test('Windrunner makes special moves cost 1 AP', () => {
  const s = createState({ cards: { player: [{ id: 'windrunner', level: 1 }] } });
  const f = unitById(s, 'player-shadowFiend'); f.x = 3; f.z = 3;
  for (const u of s.units) if (u.id !== f.id) u.alive = false;
  const r = reachable(s, f);
  assert.equal(r.dist.get('5,5'), 1);
});

test('state with cards survives JSON clone (undo snapshots)', () => {
  const s = createState({ cards: { player: [{ id: 'bulwark', level: 2 }] } });
  const c = JSON.parse(JSON.stringify(s));
  assert.equal(cfgOf(unitById(c, 'player-ironKnight')).def, 25 + 4);
});

test('reward choices are distinct, skip maxed cards, and respect rarity weights', () => {
  const rng = mulberry32(7);
  const col = { ...starterCollection(), vitality: 3 };
  const seen = {};
  for (let i = 0; i < 400; i++) {
    const c = rewardChoices(3, rng, col);
    assert.equal(new Set(c).size, 3);
    assert.ok(!c.includes('vitality'));
    for (const id of c) seen[id] = (seen[id] || 0) + 1;
  }
  assert.ok(seen.sharpened > seen.windrunner, 'commons show up more than rares');
  assert.ok(seen.windrunner > 0, 'rares still appear');
  const maxed = Object.fromEntries(CARD_IDS.map((id) => [id, CARDS[id].max]));
  assert.deepEqual(rewardChoices(3, rng, maxed), []);
});

test('random enemy deck has n distinct cards', () => {
  const d = randomDeck(4, mulberry32(3));
  assert.equal(d.length, 4); assert.equal(new Set(d.map((c) => c.id)).size, 4);
});

test('profile: starter deck, slots unlock with wins, duplicates level up', () => {
  const st = mem(); const p = createProfile(st);
  assert.deepEqual(p.deck, ['vitality', 'sharpened', 'bulwark']); assert.equal(p.slots, 3);
  assert.equal(slotsForWins(2), 4); assert.equal(slotsForWins(5), 5); assert.equal(slotsForWins(99), 5);
  assert.equal(p.recordResult(true).slotUnlocked, false);
  assert.equal(p.recordResult(true).slotUnlocked, true);
  assert.equal(p.slots, 4);
  const r = p.addCard('emberCore'); assert.equal(r.isNew, true); assert.equal(r.equipped, true);
  assert.equal(p.addCard('vitality').level, 2);
  assert.equal(p.addCard('vitality').level, 3); assert.equal(p.addCard('vitality').level, 3, 'capped');
});

test('profile: equip/unequip respects slot limit and ownership', () => {
  const p = createProfile(mem());
  assert.equal(p.toggle('windrunner'), false, 'not owned');
  p.addCard('keenEye'); // no free slot (3/3)
  assert.equal(p.isEquipped('keenEye'), false);
  assert.equal(p.toggle('keenEye'), false, 'deck full');
  assert.equal(p.toggle('bulwark'), true); assert.equal(p.isEquipped('bulwark'), false);
  assert.equal(p.toggle('keenEye'), true); assert.equal(p.isEquipped('keenEye'), true);
});

test('profile persists, and survives broken or missing storage', () => {
  const st = mem(); const p = createProfile(st); p.addCard('keenEye'); p.recordResult(true);
  const q = createProfile(st);
  assert.equal(q.wins, 1); assert.equal(q.level('keenEye'), 1);
  st.setItem('capsule.profile.v1', '{not json');
  assert.equal(createProfile(st).wins, 0);
  st.setItem('capsule.profile.v1', JSON.stringify({ wins: 1, collection: { fake: 3, sharpened: 99 }, deck: ['fake', 'sharpened', 'sharpened'] }));
  const r = createProfile(st); assert.deepEqual(r.deck, ['sharpened']); assert.equal(r.level('sharpened'), 3);
  const throwing = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
  const t = createProfile(throwing); t.addCard('keenEye'); assert.equal(t.level('keenEye'), 1);
  assert.doesNotThrow(() => createProfile(null).recordResult(false));
});
