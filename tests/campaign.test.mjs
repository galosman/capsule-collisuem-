// v2.65 story campaign: mission data is consistent, saves survive junk, story goals work, hints play once.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MISSIONS, createMission, originList, originOpen } from '../src/campaign.js';
import { buildGrid, isSolid, findPath } from '../src/hubZones.js';
import { CAMPAIGN_ZONES, zoneView } from '../src/campaignZones.js';
import { createCampaignSave } from '../src/campaignSave.js';
import { CAMPAIGN_SCENES, CAMPAIGN_SPEAKERS } from '../src/campaignScenes.js';
import { STORY_BATTLES, storyBattle, squadPool, fixSquad, freeSlots, fixedSquad } from '../src/storyBattles.js';
import { createState, endTurn, performAttack, squadCost, CONFIG, ROSTER, randomTeam, mulberry32 } from '../src/rules.js';
import { createCoach } from '../src/coach.js';
import { createProfile } from '../src/profile.js';

const store = (init = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
const none = () => false;

test('six origins, five of them playable', () => {
  const l = originList(); assert.equal(l.length, 6);
  assert.deepEqual(l.filter((o) => o.ready).map((o) => o.id).sort(), ['cleo', 'kael', 'orphan', 'seraphina', 'therma']);
  assert.deepEqual(l.filter((o) => originOpen(o.id)).map((o) => o.id), ['seraphina', 'kael'], 'players get the Square and the harbor');
  assert.deepEqual(l.filter((o) => originOpen(o.id, true)).map((o) => o.id).sort(), ['cleo', 'kael', 'orphan', 'seraphina', 'therma'], 'testers get the Cellar and the carpet too');
});

test('every mission step points at something that exists', () => {
  for (const m of Object.values(MISSIONS)) {
    let z = CAMPAIGN_ZONES[m.zone];
    for (const s of m.steps) {
      if (s.zone) z = CAMPAIGN_ZONES[s.zone];
      if (s.k === 'stills') for (const q of s.shots) { for (const f of [q.video, q.sound, q.score && q.score.src]) if (f) assert.ok(fs.existsSync(new URL('../' + f, import.meta.url)), f); assert.ok(q.title || fs.existsSync(new URL('../' + q.src, import.meta.url)), q.src); for (const [who] of q.lines) assert.ok(CAMPAIGN_SPEAKERS[who], who); }
      if (s.spot) assert.ok(z.spots.some((q) => q.id === s.spot), s.spot);
      for (const id of s.k === 'scene' ? [s.id] : s.scene ? [s.scene] : s.npcs ? Object.values(s.npcs) : []) assert.ok(CAMPAIGN_SCENES[id], id);
      for (const n of s.npc ? [s.npc] : s.npcs ? Object.keys(s.npcs) : []) assert.ok(z.npcs.some((q) => q.id === n), n);
      if (s.fight) assert.ok(STORY_BATTLES[s.fight] && z.encounters.some((e) => e.id === s.fight), s.fight);
      if (s.k === 'video' && !s.off) for (const f of [s.src, s.poster]) assert.ok(fs.existsSync(new URL('../' + f, import.meta.url)), f);
    }
  }
});

test('the chase route is walkable from end to end', () => {
  for (const m of Object.values(MISSIONS)) for (const s of m.steps.filter((q) => q.k === 'chase')) {
    const grid = buildGrid(zoneView(CAMPAIGN_ZONES[m.zone], () => false));
    assert.ok(!isSolid(grid, s.start[0], s.start[1])); s.route.forEach((c, i) => { assert.ok(!isSolid(grid, c[0], c[1]), 'solid ' + c); if (i) assert.ok(findPath(grid, { x: s.route[i - 1][0], z: s.route[i - 1][1] }, { x: c[0], z: c[1] }), 'no way to ' + c); });
    s.shouts.forEach((q) => assert.ok(q[0] < s.route.length));
  }
});

test('a mission walks from the first step to finished, and survives a reload', () => {
  for (const id of Object.keys(MISSIONS)) {
    const st = store(); let save = createCampaignSave(st), m = createMission(id, save), n = 0;
    while (!m.finished && n++ < 30) {
      const s = m.step();
      if (s.k === 'scene' || s.k === 'video' || s.k === 'chase' || s.k === 'flee' || s.k === 'steps' || s.k === 'call' || s.k === 'walk' || s.k === 'dash' || s.k === 'stills') m.set('seen:' + s.id); else if (s.k === 'talk') { assert.equal(m.talk(s.npc), s.scene); m.set('seen:' + s.scene); }
      else if (s.k === 'search') Object.entries(s.spots).forEach(([p, q]) => { assert.equal(m.use(p).scene, q); m.set('seen:' + q); assert.equal(m.use(p), null, 'searched once'); })
      else if (s.k === 'traps') s.spots.slice(0, s.n).forEach((q) => { assert.ok(m.use(q).lay); m.trap(q, true); })
      else if (s.k === 'gather') Object.values(s.npcs).forEach((q) => m.set('seen:' + q)); else if (s.k === 'code') m.solve(s.spot); else if (s.k === 'gallery') { assert.equal(m.use(s.spot).gallery, s.id); m.set('seen:' + s.id); } else if (s.k === 'spot') m.set('seen:' + s.scene); else m.set('won:' + s.fight);
      save = createCampaignSave(st); m = createMission(id, save);
    }
    assert.ok(m.finished, id); assert.equal(save.finish(id), true); assert.equal(save.originId, MISSIONS[id].chapter ? null : id); assert.equal(createCampaignSave(st).done(id), true);
  }
});

test('the first finished prologue is the origin; a second one does not replace it', () => {
  const s = createCampaignSave(store()); s.finish('orphan'); s.finish('kael'); assert.equal(s.originId, 'orphan');
});

test('junk in the save falls back to a fresh one', () => {
  for (const junk of ['{', '[]', 'null', '{"prologues":5,"hero":[],"originId":"x"}']) { const s = createCampaignSave(store({ 'capsule.campaign.v1': junk })); assert.equal(s.originId, null); assert.ok(createMission('kael', s).step()); }
});

test('story fights: the lead always stands on the board and takes their slots', () => {
  for (const b of Object.values(STORY_BATTLES)) {
    assert.equal(squadCost(b.lead), ['kaelYoung', 'seraphinaYoung', 'cleoHood', 'rescueTherma'].includes(b.lead) ? 1 : 2);
    const picks = fixSquad(b, null, none); assert.equal(picks.reduce((n, t) => n + squadCost(t), 0), freeSlots(b)); assert.ok(squadPool(b, none).length >= 3 || fixedSquad(b, none));
    const s = createState({ seed: 1, ...storyBattle(b.id, picks, none) });
    assert.ok(s.units.some((u) => u.team === 'player' && u.type === b.lead && u.alive), b.id);
    const spots = new Set(s.units.map((u) => u.x + ',' + u.z)); assert.equal(spots.size, s.units.length);
  }
});

test('the wheel: waves arrive, crimson spreads, holding out wins', () => {
  const b = STORY_BATTLES.wheel, s = createState({ seed: 1, ...storyBattle('wheel', b.pick, none) }), n = s.units.length; let waves = 0, spreads = 0;
  for (const u of s.units) { u.hp = u.maxHp = 9999; }
  for (let i = 0; i < 12 && !s.winner; i++) for (const e of endTurn(s) || []) { if (e.type === 'wave') waves++; if (e.type === 'spread') spreads++; for (const u of s.units) if (u.alive) u.hp = Math.max(u.hp, 500); }
  assert.equal(s.winner, 'player'); assert.equal(s.winReason, 'goal'); assert.ok(waves >= 3 && spreads >= 3 && s.units.length > n);
});

test('the cellar: whoever knocks out the Enforcer with the key wins; other Enforcers falling is not enough', () => {
  const s = createState({ seed: 1, ...storyBattle('breakout', null, none) }), me = s.units.find((u) => u.type === 'youngBram'), hit = (foe) => { me.x = 3; me.z = 3; foe.x = 3; foe.z = 2; foe.hp = 1; s.board[2][3] = 'Plains'; delete me.attackedAt; s.ap = 6; performAttack(s, me, foe, () => 0.5); };
  hit(s.units.find((u) => u.type === 'enforcerRecruit')); assert.equal(s.winner, null);
  hit(s.units.find((u) => u.type === 'keyWarden')); assert.equal(s.winner, 'player'); assert.equal(s.winReason, 'goal');
});

test('story people stay out of the normal roster', () => { for (const t of ['dutyHauler', 'dockworker', 'crimsonShade']) { assert.ok(CONFIG.monsters[t]); assert.ok(!ROSTER.includes(t)); } });

test('the harbor holds only people of Aethel, on both sides and in the picker', () => {
  const town = ['kaelYoung', 'dockworker', 'stoker', 'watchman', 'fishSeller', 'dutyHauler', 'dutyWatch', 'dutyClerk', 'crimsonShade', 'crimsonWraith'];
  for (const id of ['quay', 'wheel']) { const b = STORY_BATTLES[id]; for (const t of [b.lead, ...squadPool(b, () => true), ...b.enemy, ...((b.goal && b.goal.waves) || []).flatMap((w) => w.types)]) assert.ok(town.includes(t), id + ': ' + t); }
});

test('young Kael is a 1-slot capsule: in Story mode only once the harbor is finished, never a random foe', () => {
  assert.ok(ROSTER.includes('kaelYoung')); assert.equal(squadCost('kaelYoung'), 1);
  const st = store(), p = createProfile(st), team = ['kaelYoung', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem'];
  assert.equal(p.earned('kaelYoung'), false);
  assert.equal(p.recruit(MISSIONS.kael.recruit), true); assert.equal(p.setTeam(team), true); assert.equal(p.earned('kaelYoung'), true); assert.deepEqual(createProfile(st).team, team);
  for (let i = 0; i < 200; i++) assert.ok(!randomTeam(8, mulberry32(i)).includes('kaelYoung'));
});

test('finishing a prologue opens that commander, old saves load unchanged', () => {
  const st = store({ 'capsule.profile.v1': JSON.stringify({ wins: 3, commander: 'therma', ladder: { cleared: 1 } }) }), p = createProfile(st);
  assert.equal(p.commander, 'therma'); assert.equal(p.isCommanderEarned('kael'), false);
  assert.equal(p.unlockCommander('kael'), true); assert.equal(p.unlockCommander('hero'), false);
  assert.equal(createProfile(st).isCommanderEarned('kael'), true); assert.equal(createProfile(st).isCommanderEarned('orphan'), false);
});

test('hints: off means silent, each one retires after you do it', () => {
  const done = new Set(), n = { lead: 'Kael', goal: 'Win.', protect: 'Ro', round: 1, ap: 6, sel: false };
  const off = createCoach({ on: () => false, done: () => false, finish: () => {} }); assert.equal(off.current(n), null);
  const c = createCoach({ on: () => true, done: (id) => done.has(id), finish: (id) => done.add(id) });
  assert.match(c.current(n).text, /Kael/); c.note('select');
  const next = c.current({ ...n, sel: true }); assert.match(next.text, /Blue tiles/); assert.ok(done.size >= 1);
});

test('v2.70: torn outfit and Orin picture open with young Kael, and survive a reload', async () => {
  const { SKINS } = await import('../src/skins.js'), { readFileSync, existsSync } = await import('node:fs');
  const man = JSON.parse(readFileSync(new URL('../assets/sprites/manifest.json', import.meta.url)));
  const st = store(), p = createProfile(st);
  assert.equal(p.setSkin('kaelYoung', true), false); assert.equal(p.setAvatar('npc:orin'), false);
  p.recruit('kaelYoung');
  assert.equal(p.setSkin('kaelYoung', true), true); assert.equal(p.setAvatar('npc:orin'), true); assert.equal(p.setAvatar('npc:nobody'), false);
  const q = createProfile(st); assert.equal(q.skinOn('kaelYoung'), true); assert.equal(q.avatar, 'npc:orin');
  assert.ok(man[SKINS.kaelYoung.art]); assert.deepEqual(STORY_BATTLES.wheel.outfits, ['kaelYoung']);
  for (const id of ['kaelYoung', 'kaelTorn', 'orin']) for (const [n, l] of Object.entries(man[id].loops)) for (let i = 0; i < l.n; i++) assert.ok(existsSync(new URL('../assets/sprites/' + id + '/' + n + '_' + String(i).padStart(2, '0') + '.png', import.meta.url)), id + ' ' + n + i);
  for (const s of MISSIONS.kael.steps) if (s.k === 'video') assert.ok(existsSync(new URL('../' + s.src, import.meta.url)));
});

test('v2.131: duels have lighter commanders, prologues and chapters keep the health they were tuned with', () => {
  const hp = (s, t) => s.units.find((u) => u.team === t && CONFIG.monsters[u.type].isSymbol).maxHp;
  assert.equal(hp(createState({ seed: 1 }), 'player'), 125);
  const s = createState({ seed: 1, ...storyBattle('serpent') }); assert.equal(hp(s, 'player'), 180);
  assert.equal(hp(createState({ seed: 1, ...storyBattle('quay') }), 'enemy'), Math.round(180 * STORY_BATTLES.quay.symbolHp));
});
