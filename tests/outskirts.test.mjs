// v2.179 the Outskirts, the bar Off Hours, the jobs people give you, the shooting gallery and Phattra's high score.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { ZONES, zoneOf, buildGrid, floodFrom, exitOpen, nearestInteractable, isOpen, RANGE } from '../src/hubZones.js';
import { ROOMS } from '../src/storyRooms.js';
import { SCENES, SPEAKERS } from '../src/story.js';
import { ROSTER, createState } from '../src/rules.js';
import { FIGHTS } from '../src/storyPassive.js';
import { packFight } from '../src/quickQuota.js';
import { errandSpots, errandGoal, errandTalk, errandUse, offers, finished } from '../src/errands.js';
import { BEAT, ROUNDS, MAX_SCORE, BOARD, PRIZE, boardWith, duckPoints, shotPoints, verdict } from '../src/gallery.js';
import { createExploreSave } from '../src/exploreSave.js';
import { createProfile } from '../src/profile.js';
import { STREAK_TITLES } from '../src/streak.js';
import { CHAPTERS, MISSIONS, originOpen } from '../src/campaign.js';
import { CAMPAIGN_ZONES } from '../src/campaignZones.js';

const O = ZONES.outskirts, none = { cleared: () => false, cache: () => false }, cell = (x, z) => Math.floor(x) + ',' + Math.floor(z);
const mem = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; };
const near = (seen, p, r) => [...seen].some((k) => { const [x, z] = k.split(',').map(Number); return Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) < r; });
const man = JSON.parse(fs.readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url)));

test('testers only: no way in from the city, no chapter button for a regular player', () => {
  assert.equal(zoneOf('outskirts').id, 'ashford'); assert.equal(zoneOf('outskirts', true).id, 'outskirts');
  assert.ok(!zoneOf('therma').exits.some((x) => x.to === 'outskirts')); assert.equal(originOpen('highScore'), false); assert.equal(originOpen('highScore', true), true);
});
test('the south gate works both ways, the road south reaches the toll bridge, everything is reachable', () => {
  const T = zoneOf('therma', true), Z = zoneOf('outskirts', true), out = T.exits.find((x) => x.to === 'outskirts'), back = Z.exits.find((x) => x.to === 'therma'), a = floodFrom(buildGrid(Z), Math.floor(Z.spawn.x), Math.floor(Z.spawn.z)), b = floodFrom(buildGrid(T), Math.floor(T.spawn.x), Math.floor(T.spawn.z));
  assert.ok(exitOpen(out, none) && exitOpen(back, none)); const down = Z.exits.find((x) => x.id === 'out-south'), up = zoneOf('tollbridge', true).exits.find((x) => x.to === 'outskirts'); assert.equal(down.to, 'tollbridge'); assert.ok(a.has(cell(up.arrive.x, up.arrive.z)), 'from the toll bridge'); assert.ok(a.has(cell(out.arrive.x, out.arrive.z)) && b.has(cell(back.arrive.x, back.arrive.z))); assert.ok(near(b, out, RANGE.exit), 'gate in the city');
  for (const e of Z.exits) assert.ok(near(a, e, RANGE.exit), e.id); for (const e of Z.encounters) assert.ok(a.has(cell(e.x, e.z)), e.id);
  for (const n of [...Z.npcs, ...Z.caches]) assert.ok(near(a, { x: n.x + 0.5, z: n.z + 0.5 }, 1.8), n.id); assert.ok(near(a, Z.trader, RANGE.trader));
  for (const e of Z.errands) for (const s of e.steps) for (const q of s.spots || []) assert.ok(near(a, q, 1.5), q.id);
  for (const n of Z.npcs) for (const [x, z] of n.walk || []) assert.ok(a.has(x + ',' + z), n.id + ' ' + x + ',' + z);
  for (const x of [out, back]) for (const e of Z.encounters.concat(T.encounters)) assert.ok(Math.hypot(e.x - x.arrive.x, e.z - x.arrive.z) > RANGE.aggro + 0.5 || !(Z.encounters.includes(e) === (x === out)), e.id);
});
test('three fights: real squads, a level each, no children, every face exists', () => {
  assert.equal(O.encounters.length, 3);
  for (const e of O.encounters) {
    assert.ok(FIGHTS[e.id] && isOpen(e, none), e.id); assert.equal(e.team.length, 5); for (const t of e.team) assert.ok(ROSTER.includes(t), t);
    const f = packFight(e, O); assert.ok(createState({ arena: f.arena, squad: f.squad, teams: { enemy: f.team || e.team.slice(0, 3) } }).units.length);
    for (const l of Object.values(e.looks || {})) assert.ok(man[l.art], l.art);
  }
  for (const n of [...O.npcs, ...ROOMS.bar.npcs]) assert.ok(man[n.art] && n.lines.length, n.id);
});
test('every scene has words and known speakers; nothing in the bar tells Phattra\'s story', () => {
  const ids = [...Object.values(O.scenes), ...O.errands.flatMap((e) => [e.ask, ...e.steps.map((s) => s.scene).filter(Boolean)]), ...MISSIONS.highScore.steps.map((s) => s.scene || (s.k === 'scene' && s.id)).filter(Boolean)];
  for (const id of ids) { assert.ok(SCENES[id] && SCENES[id].length, id); for (const l of SCENES[id]) assert.ok(SPEAKERS[l.who], id + ' ' + l.who); }
  const text = JSON.stringify([ids.map((i) => SCENES[i]), O.npcs, ROOMS.bar]); assert.doesNotMatch(text, /boyfriend|baby|pregnan|storm city|Cleo|bet\b|wager/i);
});
test('a job runs from the "!" to the gold, one step at a time, and survives a reload', () => {
  for (const e of O.errands) {
    const st = mem(); let s = createExploreSave(st), guard = 0; const see = (l) => l.forEach((f) => s.see(f)); assert.ok(offers(O, s.seen).includes(e)); assert.equal(errandGoal(O, s.seen), null);
    see(errandTalk(O, e.giver, s.seen).flags); assert.ok(!offers(O, s.seen).includes(e)); let gold = 0;
    while (!finished(e, s.seen) && guard++ < 20) {
      s = createExploreSave(st); const g = errandGoal(O, s.seen), spots = errandSpots(O, s.seen); assert.ok(g.text && g.at.length, e.id);
      if (spots.length) { const u = errandUse(O, spots[0].id, s.seen); assert.ok(u.say); see(u.flags); assert.equal(errandUse(O, spots[0].id, s.seen), null); }
      else { const n = O.npcs.map((q) => errandTalk(O, q.id, s.seen)).find((t) => t && t.errand === e); see(n.flags); gold += n.gold; }
    }
    assert.ok(finished(e, s.seen), e.id); assert.equal(gold, e.gold); assert.equal(errandTalk(O, e.giver, s.seen)?.errand === e, false);
  }
});
test('the bar: door, people, gallery, and one booth nobody sits in', () => {
  const B = ROOMS.bar, g = buildGrid(B), a = floodFrom(g, Math.floor(B.spawn.x), Math.floor(B.spawn.z)), s = B.spots.find((q) => q.game === 'gallery');
  assert.ok(near(a, s, 1.5)); for (const n of B.npcs) assert.ok(near(a, { x: n.x + 0.5, z: n.z + 0.5 }, 1.8), n.id);
  assert.equal(nearestInteractable(B, { x: s.x, z: s.z + 0.6 }, none).e, s); for (const n of B.npcs) assert.ok(n.x > 3 || n.z < 5 || n.z > 8, 'the corner booth is kept free');
});
test('the gallery: three rounds that get harder, a score that is hard but never needs perfection', () => {
  assert.deepEqual(ROUNDS.map((r) => r.style), ['duck', 'ring', 'reticle']); assert.equal(MAX_SCORE, 1500);
  const ring = [0, 1, 2, 3].map((i) => ROUNDS[1].plan(i, () => 0.5)); for (let i = 1; i < 4; i++) assert.ok(ring[i].ms < ring[i - 1].ms);
  assert.equal(duckPoints(8, 8), 400); assert.equal(duckPoints(8, 8, 1), 280); assert.equal(duckPoints(0, 8, 3), 0);
  const clean = 400 + 4 * shotPoints(ROUNDS[1], 'green') + 3 * shotPoints(ROUNDS[2], 'green'); assert.ok(clean > BEAT, 'a clean run beats it'); assert.ok(280 + 4 * 125 + 3 * 200 > BEAT, 'so do bullseyes after a slip');
  assert.equal(shotPoints(ROUNDS[1], 'miss'), 0); assert.equal(verdict(BEAT).beat, false); assert.equal(verdict(BEAT + 1).beat, true); assert.equal(BOARD[0].score, BEAT);
  assert.equal(boardWith('ME', BEAT)[0].you, undefined); assert.ok(boardWith('ME', BEAT + 5)[0].you); assert.equal(boardWith('ME', 0).length, BOARD.length);
});
test('your best score and the title stay; the title is looks only', () => {
  const st = mem(), s = createExploreSave(st); s.setGallery(700); s.setGallery(400); assert.equal(createExploreSave(st).gallery, 700);
  const ps = mem(), p = createProfile(ps); assert.ok(STREAK_TITLES[PRIZE.title]); assert.equal(p.winTitle(PRIZE.title), true); assert.equal(p.winTitle(PRIZE.title), false); assert.equal(createProfile(ps).titleOpen(PRIZE.title), true); assert.equal(p.winTitle('nope'), false);
});
test('the mission: a drink, the gallery, one line, and it stops there', () => {
  const M = MISSIONS.highScore; assert.ok(CHAPTERS.highScore.preview && CAMPAIGN_ZONES[M.zone]); assert.deepEqual(M.steps.map((s) => s.k), ['scene', 'talk', 'gallery', 'scene']); assert.equal(M.steps[2].beat, BEAT);
  for (const id of M.art) assert.ok(man[id], id); assert.ok(CAMPAIGN_ZONES[M.zone].spots.some((q) => q.id === M.steps[2].spot));
});
