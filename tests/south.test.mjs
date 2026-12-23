import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ZONES, zoneOf, buildGrid, floodFrom, exitOpen, RANGE } from '../src/hubZones.js';
import { SCENES, SPEAKERS } from '../src/story.js';
import { ARENAS, ARENA_ORDER } from '../src/arenas.js';
import { isValidTeam, createState, cfgOf } from '../src/rules.js';

const S = ZONES.south, none = { cleared: () => false, cache: () => false };

test('only testers can reach the South until it opens', () => {
  assert.equal(S.tester, true); assert.equal(zoneOf('south').id, 'ashford'); assert.equal(zoneOf('south', true).id, 'south');
  assert.ok(!zoneOf('ashford').exits.some((x) => x.to === 'south')); assert.ok(!ARENA_ORDER.includes('south'));
});
test('the train runs both ways and drops you on walkable ground, clear of any fight', () => {
  const A = zoneOf('ashford', true), out = A.exits.find((x) => x.to === 'south'), back = S.exits.find((x) => x.to === 'ashford');
  assert.ok(exitOpen(out, none) && exitOpen(back, none));
  for (const [zone, at] of [[S, out.arrive], [A, back.arrive]]) {
    const seen = floodFrom(buildGrid(zone), Math.floor(zone.spawn.x), Math.floor(zone.spawn.z));
    assert.ok(seen.has(Math.floor(at.x) + ',' + Math.floor(at.z)), zone.id);
    for (const e of zone.encounters) assert.ok(Math.hypot(at.x - e.x, at.z - e.z) > RANGE.aggro + 0.5, e.id);
  }
});
test('its own town: no lift, no road to the Black Market; it hints and never names the man in the hat', () => {
  assert.ok(!S.exits.some((x) => x.to === 'market'));
  assert.ok(!/beak|kill|murder|blood/i.test(JSON.stringify([S.npcs, S.encounters, S.scenes].concat(Object.values(S.scenes).map((id) => SCENES[id])))));
});
const looks = S.encounters.flatMap((e) => Object.values(e.looks || {}));
test('the children only talk: never opponents', () => {
  const kids = ['ldnSweep', 'ldnMatchgirl'];
  for (const k of kids) { assert.ok(S.npcs.some((n) => n.art === k)); assert.ok(!looks.some((l) => l.art === k)); }
  for (const e of S.encounters) for (const t of Object.keys(e.looks || {})) assert.ok(e.team.includes(t), e.id + ' ' + t);
});
test('an enemy dressed as a local keeps its unit and still feels a Watch Jammer', () => {
  const st = createState({ arena: 'south', seed: 3, teams: { enemy: S.encounters[0].team }, commanders: { player: 'cleo', enemy: null } });
  const u = st.units.find((x) => x.type === 'thug' && x.team === 'enemy'), b = cfgOf(u); u.alias = 'Hired Docker';
  assert.equal(cfgOf(u).name, 'Hired Docker'); assert.equal(cfgOf(u).atk, b.atk);
  u.status = { jam: { by: 'player', turns: 2 } }; assert.equal(cfgOf(u).move, Math.max(1, b.move - 1));
});
test('scenes, teams, battle map and art files exist', () => {
  for (const id of Object.values(S.scenes)) for (const l of SCENES[id]) assert.ok(SPEAKERS[l.who], l.who);
  for (const e of S.encounters) assert.ok(isValidTeam(e.team), e.id);
  const rows = ARENAS[S.arena].rows, n = rows.length;
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) assert.equal(rows[z][x], rows[n - 1 - z][n - 1 - x], 'fair for both sides');
  for (const z of [n - 1, n - 2]) assert.equal(rows[z].slice(0, 4), '....', 'nothing walls in the starting corner');
  const man = JSON.parse(fs.readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url)));
  for (const id of [...S.npcs.map((n) => n.art), S.watcher.art, ...looks.map((l) => l.art)]) { assert.ok(man[id] && man[id].lazy, id); assert.ok(fs.existsSync(new URL(`../assets/sprites/${id}.png`, import.meta.url)), id); }
});
