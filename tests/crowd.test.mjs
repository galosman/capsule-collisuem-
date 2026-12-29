import { FANS, fanTalk } from '../src/seraFame.js';
import { CAMPAIGN_ZONES } from '../src/campaignZones.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ZONES, placeAt, buildGrid, withPreview, isSolid } from '../src/hubZones.js';
import { makeCrowd } from '../src/crowd.js';
import { TEAM, BANTER, banterTalk } from '../src/thermaTeam.js';
import { HUNT_SPEAKERS, HUNT_ZONE } from '../src/beakHunt.js';

const man = JSON.parse(fs.readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url)));
const PLACES = [...Object.values(ZONES), placeAt('warroom')].filter((z) => z.crowd);
test('Therma City is packed, and everybody walks where people can walk', () => {
  assert.ok(PLACES.length >= 2);
  for (const z of PLACES) {
    assert.ok(fs.existsSync(new URL('../' + z.crowd.sheet, import.meta.url)));
    for (const zone of [z, withPreview(z, true)]) {
      const g = buildGrid(zone), c = makeCrowd(zone, g), D = zone.crowd; assert.equal(c.list.length, D.walk + D.stand + (D.rally || []).length, zone.id);
      assert.ok(new Set(c.list.map((p) => p.look)).size >= Math.min(c.list.length, D.across * D.down) - 1, 'hardly anybody looks the same');
      const from = c.list.map((p) => [p.x, p.z]); for (let i = 0; i < 1200; i++) { c.step(1 / 30, null); if (i % 20 === 0) for (const p of c.list) if (p.mode === 'walk') assert.ok(!isSolid(c.grid, p.cx, p.cz), `${zone.id} ${p.cx} ${p.cz}`); }
      const moved = c.list.filter((p, i) => p.mode === 'walk' && Math.hypot(p.x - from[i][0], p.z - from[i][1]) > 1).length; assert.ok(moved > D.walk * 0.6, moved + ' went somewhere');
    }
  }
  const t = ZONES.therma; assert.ok(makeCrowd(t, buildGrid(t)).list.length >= 110);
});
test('they step aside for you, and some go home at night', () => {
  const z = ZONES.therma, c = makeCrowd(z, buildGrid(z)), p = c.list.find((q) => q.mode === 'stand'), me = { x: p.x + 0.1, z: p.z };
  for (let i = 0; i < 60; i++) c.step(1 / 30, me); assert.ok(Math.hypot(p.x + p.px - me.x, p.z + p.pz - me.z) > 0.85);
  for (let i = 0; i < 90; i++) c.step(1 / 30, null, 0.5); assert.ok(Math.abs(p.px) < 0.02); const out = c.list.filter((q) => q.a > 0.5).length; assert.ok(Math.abs(out - c.list.length / 2) <= 1);
});
test('all 20 of Justin\'s people are there: 16 in the city, the four assistants in the war room, Kwame in The Night Walk', () => {
  const city = ZONES.therma.npcs.map((n) => n.art), team = TEAM.map((n) => n.art); assert.equal(new Set([...city, ...team]).size, 20); assert.deepEqual(team, ['tcKwame', 'tcSora', 'tcRafi', 'tcNadia']);
  for (const id of [...city, ...team]) { assert.ok(man[id] && man[id].lazy, id); assert.ok(fs.existsSync(new URL(`../assets/sprites/${id}.png`, import.meta.url))); }
  assert.equal(man.huntGuard.as, 'tcKwame'); assert.equal(HUNT_SPEAKERS.huntGuard.name, 'Kwame'); assert.ok(HUNT_ZONE.npcs.some((n) => n.art === 'huntGuard'));
});
test('the banter: only the four, short enough for a phone, everybody gets a turn', () => {
  const ids = TEAM.map((n) => n.id), said = new Set();
  for (const t of BANTER) { assert.ok(t.length >= 3); for (const [who, text] of t) { said.add(who); assert.ok(ids.includes(who)); assert.ok(text.length <= 44, text); } } assert.equal(said.size, 4);
  for (const n of TEAM) for (const l of n.lines) assert.ok(l.length <= 44, l);
  const b = banterTalk(BANTER), seen = new Set(); let lines = 0; for (let t = 0; t < 400; t += 0.1) { const l = b.at(t); if (l && l.fresh) { lines++; seen.add(l.text); } }
  assert.equal(seen.size, new Set(BANTER.flat().map((l) => l[1])).size, 'every line once before anything repeats'); assert.ok(lines >= seen.size);
});
test('at the press conference strangers recognize Seraphina, one at a time, in lines that fit on a phone', () => {
  assert.equal(CAMPAIGN_ZONES.pressDay.fans, FANS); for (const l of FANS) assert.ok(l.length <= 44, l);
  const f = fanTalk(FANS, () => 0.5), near = { x: 1, z: 1, a: 1 }, list = [{ x: 9, z: 9, a: 1 }, near]; assert.equal(f(0, list, { x: 1, z: 1 }), null);
  const s = f(2, list, { x: 1, z: 1 }); assert.equal(s.p, near); assert.equal(f(2.5, list, { x: 1, z: 1 }), s); assert.equal(f(3, list, { x: 20, z: 1 }), null);
});
