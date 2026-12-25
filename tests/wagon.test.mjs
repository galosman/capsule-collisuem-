// v2.146 the carpet version (kept aside as a chapter since v2.148): the way through the market works, the wagon never gets stuck, the run can be won and lost.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COLD_SPEAKERS } from '../src/coldStory.js';
import { WAGON_ZONE, WAGON_MISSION, WAGON_SCENES, WAGON_SPEAKERS, BANTER, BUMPS, SORRY, IDLE, DASH } from '../src/wagonStory.js';
import { followWagon, hunterStep, ROPE } from '../src/wagonPlay.js';
import { CAMPAIGN_ZONES, zoneView } from '../src/campaignZones.js';
import { buildGrid, findPath, isSolid, moveCircle, ZONES } from '../src/hubZones.js';
import { originOpen, MISSIONS, createMission } from '../src/campaign.js';
import { createCampaignSave } from '../src/campaignSave.js';

const grid = (...flags) => buildGrid(zoneView(WAGON_ZONE, (f) => flags.includes(f)));
const way = (g, a, b) => findPath(g, { x: Math.floor(a[0]), z: Math.floor(a[1]) }, { x: Math.floor(b[0]), z: Math.floor(b[1]) });
const all = WAGON_MISSION.steps.map((s) => 'seen:' + (s.id || s.scene));
const until = (id) => all.slice(0, all.indexOf('seen:' + id) + 1);

test('testers only, and the market itself still tells nobody', () => {
  assert.equal(originOpen('cleoCarpet'), false); assert.equal(originOpen('cleoCarpet', true), true); assert.equal(MISSIONS.cleoCarpet, WAGON_MISSION); assert.ok(CAMPAIGN_ZONES.marketWagon);
  assert.ok(ZONES.market.exits.some((e) => e.id === 'bond'));
});
test('every line has a speaker and words; the brother has no name', () => {
  for (const [id, lines] of Object.entries(WAGON_SCENES)) for (const l of lines) { assert.ok(l.who === 'narrator' || WAGON_SPEAKERS[l.who] || COLD_SPEAKERS[l.who], id + ' ' + l.who); assert.ok(l.text || l.bumps.length === 3, id); }
  for (const [who] of [...BANTER.flatMap((b) => b.lines), ...IDLE, ...DASH]) assert.ok(['bro', 'carpet'].includes(who));
  assert.equal(WAGON_SPEAKERS.bro.name, 'Brother'); assert.ok(BUMPS.length > 3 && SORRY.length);
  // Short enough for one line over somebody's head on a phone.
  for (const t of [...BUMPS, ...SORRY, ...[...BANTER.flatMap((b) => b.lines), ...IDLE, ...DASH].map((l) => l[1])]) assert.ok(t.length <= 46, t);
});
test('Justin\'s scene with the teller keeps its words and its order', () => {
  const t = WAGON_SCENES['wag-out'].map((l) => l.text).join(' | '); let at = -1;
  for (const s of ['CLEO. I ought to have you…', 'Shut it. This isn\'t about my family\'s past with you, scum.', 'Royal slop, ending up here. How prestigious.', 'You\'re going to make a deal with me. You won\'t resist.', 'It\'ll cost you more than what you think.', 'I know what it takes, hag. My brother will lay his life for Khemet, and so will I.', 'Cleo, this is safe, right?']) { const i = t.indexOf(s); assert.ok(i > at, s); at = i; }
});
test('the guard holds them up, the short way is shut, then it goes all the way round', () => {
  const z = WAGON_ZONE, start = [z.spawn.x, z.spawn.z], shut = grid(), g = grid(...until('wag-guard'));
  assert.ok(!isSolid(g, ...start)); assert.ok(way(shut, start, [5, 17]), 'to the guard'); assert.equal(way(shut, start, [11, 6]), null, 'not past the guard'); assert.ok(way(g, start, [20, 21]).length > 26, 'the short way stays shut');
  const bridge = WAGON_MISSION.steps.find((s) => s.id === 'wag-bridge').to;
  assert.ok(way(g, start, [11, 6]) && way(g, start, [27, 6]) && way(g, [27, 6], bridge));
  const run = WAGON_MISSION.steps.find((s) => s.k === 'dash'), r = grid(...until('wag-wheel'));
  assert.ok(way(r, run.from, run.to).length > 18, 'a real run'); for (const h of run.hunters) assert.ok(way(r, [h[1], h[2]], run.to), 'hunter at ' + h);
  for (const q of [run.from, run.to, ...z.wagon.jolts]) assert.ok(!isSolid(r, ...q), 'free ' + q);
  for (const n of z.npcs) for (const m of z.npcs) assert.ok(n === m || n.x !== m.x || n.z !== m.z, n.id);
});
// Walks a path like the player does and drags the wagon along.
function walk(g, from, to, each, step = 0.05) {
  const me = { x: from[0], z: from[1] }, path = way(g, from, to); let n = 0;
  while (path.length && n++ < 4000) { const c = path[0], dx = c.x + 0.5 - me.x, dz = c.z + 0.5 - me.z, d = Math.hypot(dx, dz); if (d < 0.12) { path.shift(); continue; } const p = moveCircle(g, me, dx / d * step, dz / d * step, 0.28); me.x = p.x; me.z = p.z; if (each(me) === false) return { me, n, stopped: true }; }
  assert.ok(!path.length, 'got there'); return { me, n };
}
test('the wagon stays on its rope all the way', () => {
  const g = grid(...until('wag-guard')), w = { x: 7.5, z: 23.85, face: 0 }; let far = 0, bumps = 0;
  walk(g, [7.5, 22.7], [27, 6], (me) => { if (followWagon(g, w, me)) bumps++; far = Math.max(far, Math.hypot(me.x - w.x, me.z - w.z)); });
  assert.ok(far < ROPE + 0.45, 'rope ' + far); assert.ok(bumps < 12, 'bumps ' + bumps);
});
test('the run: straight there wins, dawdling loses', () => {
  const s = WAGON_MISSION.steps.find((q) => q.k === 'dash'), g = grid(...until('wag-wheel')), dt = 1 / 60;
  const run = (lazy) => { const hs = s.hunters.map(([, x, z, wait]) => ({ x, z, wait })); let t = 0, near = 9;
    const r = walk(g, s.from, s.to, (me) => { for (let k = 0; k < (lazy ? 3 : 1); k++) { t += dt; for (const h of hs) { if (t < h.wait) continue; if (hunterStep(g, h, me, 3.6 * s.pace * s.hunt * dt, dt)) return false; near = Math.min(near, Math.hypot(h.x - me.x, h.z - me.z)); } } }, 3.6 * s.pace * dt); return { ...r, t, near }; };
  const a = run(false); assert.ok(!a.stopped, 'caught after ' + a.t); assert.ok(a.t > 5); console.log('run', a.t.toFixed(1) + ' s, closest', a.near.toFixed(1)); assert.ok(run(true).stopped, 'too slow gets caught');
});
test('bump flags survive and never count as a story step', () => {
  const m = new Map(), st = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  const q = createMission('cleoCarpet', createCampaignSave(st)), was = q.step(); q.set('bump:1'); assert.equal(q.step(), was); assert.ok(createMission('cleoCarpet', createCampaignSave(st)).has('bump:1'));
});
