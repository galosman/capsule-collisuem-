import test from 'node:test';
import assert from 'node:assert/strict';
import { ZONES, zoneOf, withPreview, buildGrid, floodFrom, exitOpen, isOpen, RANGE } from '../src/hubZones.js';
import { SCENES, SPEAKERS } from '../src/story.js';
import { SPRITES, SPRITE_W, SPRITE_H, bossSetup, rivalById } from '../src/ladderRivals.js';
import { createState, isValidTeam, cfgOf } from '../src/rules.js';

const M = ZONES.market, done = (...ids) => ({ cleared: (id) => ids.includes(id), cache: () => false });

test('only testers can reach the Black Market until it opens', () => {
  assert.equal(M.tester, true);
  assert.equal(zoneOf('market').id, 'ashford'); assert.equal(zoneOf('market', true).id, 'market');
  assert.equal(zoneOf('ashford'), ZONES.ashford);
  assert.ok(!zoneOf('ashford').exits.some((x) => x.to === 'market'));
  assert.ok(zoneOf('ashford', true).exits.some((x) => x.to === 'market'));
});
test('the lift opens after the Black Market Crew, and both ends are walkable', () => {
  const A = withPreview(ZONES.ashford, true), up = A.exits.find((x) => x.to === 'market'), down = M.exits.find((x) => x.to === 'ashford');
  assert.equal(exitOpen(up, done()), false); assert.equal(exitOpen(up, done('ash-blackmarket')), true); assert.equal(exitOpen(down, done()), true);
  for (const [zone, at] of [[M, up.arrive], [A, down.arrive]]) {
    const seen = floodFrom(buildGrid(zone), Math.floor(zone.spawn.x), Math.floor(zone.spawn.z));
    assert.ok(seen.has(Math.floor(at.x) + ',' + Math.floor(at.z)), zone.id);
  }
  const seen = floodFrom(buildGrid(A), Math.floor(A.spawn.x), Math.floor(A.spawn.z));
  for (const e of [...A.encounters, ...A.exits]) assert.ok([...seen].some((k) => { const [x, z] = k.split(',').map(Number); return Math.hypot(x + 0.5 - e.x, z + 0.5 - e.z) <= RANGE.aggro; }), e.id);
});
test('no fight waits where the lift drops you', () => {
  const a = withPreview(ZONES.ashford, true).exits.find((x) => x.to === 'market').arrive;
  for (const e of M.encounters) assert.ok(Math.hypot(a.x - e.x, a.z - e.z) > RANGE.aggro + 0.5, e.id);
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
