import test from 'node:test';
import assert from 'node:assert/strict';
import { SKIES, CLOCK, shares, isNight, phaseName, hourFor, skyAt, isOut, wrap, DARK_MAPS, plainSky } from '../src/dayNight.js';
import { ZONES, withPreview, buildGrid, isSolid, nearestInteractable } from '../src/hubZones.js';
import { SOUTH } from '../src/southZone.js';
import { createExploreSave } from '../src/exploreSave.js';

const look = { clear: 0x102030, fog: 0x102030, hemi: [0xffffff, 0x000000, 1], amb: [0x808080, 0.5], sun: [0xffeedd, 1.2] };
test('the day is made of day, dusk and night, always adding up to one, without jumps', () => {
  let last = null;
  for (let h = 0; h <= 24; h += 0.05) {
    const s = shares(h); assert.ok(Math.abs(s.day + s.dusk + s.night - 1) < 1e-9);
    if (last) for (const k of ['day', 'dusk', 'night']) assert.ok(Math.abs(s[k] - last[k]) < 0.05, `${k} jumps at ${h}`);
    last = s;
  }
  assert.deepEqual([phaseName(13), phaseName(1), phaseName(7), phaseName(19)], ['DAY', 'NIGHT', 'SUNRISE', 'SUNSET']);
  assert.ok(!isNight(13) && isNight(1) && isNight(23) && !isNight(CLOCK.start)); assert.equal(wrap(25), 1); assert.equal(wrap(-1), 23);
  assert.ok(!isNight(hourFor('day', 1)) && isNight(hourFor('night', 13)) && hourFor('moves', 5) === 5 && hourFor(undefined, 5) === 5);
});
test('every city has a complete light for every hour, brighter by day, lamps on at night', () => {
  const light = (s) => s.hemi[2] + s.sun[1];
  for (const [id, S] of Object.entries(SKIES)) {
    for (const k of ['day', 'dusk', 'night']) assert.ok(k === S.base ? !S[k] : S[k], `${id} ${k}`);
    for (let h = 0; h < 24; h += 0.5) { const s = skyAt(look, id, h); for (const n of [s.clear, s.fog, ...s.hemi, ...s.amb, ...s.sun, ...s.paint, s.lamp, s.lit, s.eve]) assert.ok(Number.isFinite(n) && n >= 0, id); assert.ok(s.clear <= 0xffffff); }
    const d = skyAt(look, id, 13), n = skyAt(look, id, 1); if (S.base !== 'day') assert.ok(light(d) > light(n), id); assert.ok(n.lamp > d.lamp && n.eve === 1 && d.eve === 0, id);
  }
  assert.deepEqual(skyAt(look, 'market', 1), plainSky(look), 'no sky down there');
  for (const z of Object.values(ZONES)) assert.ok(SKIES[z.theme] || z.room || z.id === 'market' || /market|bar|hours/i.test(z.theme + z.id), `${z.id} has no sky`);
  assert.ok(DARK_MAPS.includes('south'));
});
test('London Beak by day: a vegetable seller like anybody else; after dark he is gone and the top hat is out', () => {
  const him = SOUTH.npcs.find((n) => n.art === 'vegSeller'), done = { cleared: () => false, cache: () => false }, by = { x: him.x + 0.5, z: him.z + 1.2 };
  assert.ok(isOut(him, false) && !isOut(him, true)); assert.ok(!isOut(SOUTH.watcher, false) && isOut(SOUTH.watcher, true));
  assert.doesNotMatch(JSON.stringify(him), /beak|perfect|alone|mask|kill|hat man/i, 'nothing gives him away');
  assert.equal(nearestInteractable(SOUTH, by, done).e.id, him.id); him.away = true; const n = nearestInteractable(SOUTH, by, done); him.away = false; assert.ok(!n || n.e.id !== him.id, 'nobody to talk to');
});
test('children go home at night, nobody a job needs ever does, and an empty spot blocks nobody', () => {
  for (const z0 of Object.values(ZONES)) {
    const z = withPreview(z0, true), g = buildGrid(z), jobs = JSON.stringify(z.errands || []);
    for (const n of z.npcs) { if (!n.hours) continue; assert.ok(['day', 'night'].includes(n.hours)); assert.ok(!jobs.includes(`"${n.id}"`), n.id); assert.ok(!isSolid(g, n.x, n.z), `${z.id} ${n.id}`); }
  }
  for (const id of ['s-matchgirl', 's-sweep']) assert.equal(SOUTH.npcs.find((n) => n.id === id).hours, 'day');
  assert.equal(ZONES.ashford.npcs.find((n) => n.id === 'slPaper').hours, 'day');
});
test('the clock is saved with your position, old saves start in the afternoon', () => {
  const m = {}, st = { getItem: (k) => m[k] || null, setItem: (k, v) => { m[k] = v; } };
  st.setItem('capsule.explore.v1', JSON.stringify({ gold: 5, where: 'ashford' }));
  const s = createExploreSave(st); assert.equal(s.hour, CLOCK.start); s.passTime(10); assert.equal(createExploreSave(st).hour, CLOCK.start, 'not written every moment');
  s.setPos('ashford', 5, 5); assert.equal(createExploreSave(st).hour, wrap(CLOCK.start + 10)); s.setHour(25); assert.equal(createExploreSave(st).hour, 1);
});
