import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ZONES, zoneOf, withPreview, buildGrid, floodFrom, exitOpen, isOpen, RANGE } from '../src/hubZones.js';
import { SCENES, SPEAKERS } from '../src/story.js';
import { SPRITES, SPRITE_W, SPRITE_H, bossSetup, rivalById } from '../src/ladderRivals.js';
import { createState, isValidTeam, cfgOf } from '../src/rules.js';

const M = ZONES.market, done = (...ids) => ({ cleared: (id) => ids.includes(id), cache: () => false });

test('only testers can reach the Black Market until it opens', () => {
  assert.equal(M.tester, true);
  assert.equal(zoneOf('market').id, 'ashford'); assert.equal(zoneOf('market', true).id, 'market');
  for (const id of ['khemet', 'therma']) {
    assert.equal(zoneOf(id), ZONES[id]); assert.ok(!zoneOf(id).exits.some((x) => x.to === 'market'));
    assert.ok(zoneOf(id, true).exits.some((x) => x.to === 'market'));
  }
});
test('Khemet and Therma City both lead to the market and back, and every end is walkable', () => {
  const reach = (z) => floodFrom(buildGrid(z), Math.floor(z.spawn.x), Math.floor(z.spawn.z));
  for (const id of ['khemet', 'therma']) {
    const Z = withPreview(ZONES[id], true), into = Z.exits.find((x) => x.to === 'market'), out = M.exits.find((x) => x.to === id);
    for (const [zone, at] of [[M, into.arrive], [Z, out.arrive]]) assert.ok(reach(zone).has(Math.floor(at.x) + ',' + Math.floor(at.z)), zone.id);
    for (const [zone, e] of [[Z, into], [M, out]]) assert.ok([...reach(zone)].some((k) => { const [x, z] = k.split(',').map(Number); return Math.hypot(x + 0.5 - e.x, z + 0.5 - e.z) <= 1.6; }), zone.id + ' ' + e.id);
    for (const e of M.encounters) assert.ok(Math.hypot(into.arrive.x - e.x, into.arrive.z - e.z) > RANGE.aggro + 0.5, e.id);
    for (const e of [...Z.encounters, ...Z.exits, ...Z.caches]) assert.ok([...reach(Z)].some((k) => { const [x, z] = k.split(',').map(Number); return Math.hypot(x + 0.5 - e.x, z + 0.5 - e.z) <= 2.2; }), Z.id + ' ' + e.id);
  }
});
test('the Seal of Khemet opens the way in, and the old road to Therma City stays open without the market', () => {
  const into = withPreview(ZONES.khemet, true).exits.find((x) => x.to === 'market');
  assert.equal(exitOpen(into, done()), false); assert.equal(exitOpen(into, done('khe-boss')), true);
  const up = M.exits.find((x) => x.to === 'therma'); assert.equal(exitOpen(up, done()), false); assert.equal(exitOpen(up, done('khe-boss')), true);
  for (const tester of [false, true]) assert.equal(exitOpen(zoneOf('ashford', tester).exits.find((x) => x.to === 'therma'), done('khe-boss')), true);
});
test('every scene exists and its speakers are known; the bond scene gives nothing away', () => {
  for (const id of Object.values(M.scenes)) for (const l of SCENES[id]) { assert.ok(SPEAKERS[l.who], l.who); assert.ok(!/cleo|brother|jail/i.test(l.text), l.text); }
  assert.ok(!/cleo|brother|jail/i.test(JSON.stringify(M)));
});
test('the Auctioneer: sealed until the three fights, sprite, and a playable fight', () => {
  const b = M.encounters.find((e) => e.boss), packs = M.encounters.filter((e) => !e.boss).map((e) => e.id);
  assert.equal(isOpen(b, done(...packs.slice(1))), false); assert.equal(isOpen(b, done(...packs)), true);
  const s = SPRITES.auctioneer; for (const L of s.layers) { assert.equal(L.length, SPRITE_H); for (const r of L) { assert.equal(r.length, SPRITE_W, r); for (const c of r) assert.ok(c === '.' || s.pal[c], c); } }
  assert.ok(isValidTeam(b.team)); const rs = bossSetup(b.rival);
  const st = createState({ arena: M.arena, seed: 3, teams: { enemy: b.team }, commanders: { player: 'cleo', enemy: rs.kit }, rival: rs.rival });
  assert.equal(cfgOf(st.units.find((u) => u.team === 'enemy' && u.type === 'symbol')).name, rivalById('auctioneer').name);
});

test('the people in the market fights wear the drawings of the market', () => {
  for (const e of M.encounters) for (const [type, l] of Object.entries(e.looks || {})) {
    assert.ok(e.team.includes(type), e.id + ' ' + type);
    assert.ok(fs.existsSync(new URL(`../assets/sprites/${l.art}.png`, import.meta.url)), l.art);
  }
  assert.ok(M.encounters.find((e) => e.boss).looks.enforcerRecruit);
});
