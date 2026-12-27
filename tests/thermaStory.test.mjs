// v2.191 the opening of Therma's prologue.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { THERMA_OPENING, THERMA_MISSION } from '../src/thermaStory.js';
import { MISSIONS, ORIGINS, originOpen } from '../src/campaign.js';
import { CAMPAIGN_SPEAKERS } from '../src/campaignScenes.js';
import { createState, performAttack, performAbility, endTurn, stuckLeft } from '../src/rules.js';
import { STORY_BATTLES, storyBattle } from '../src/storyBattles.js';
import { createCampaignSave } from '../src/campaignSave.js';

test('8 years prior, her lines, the next patient, then the movie', () => {
  assert.equal(THERMA_OPENING[0].title, '8 YEARS PRIOR');
  const lines = THERMA_OPENING.flatMap((s) => s.lines); for (const [who, text] of lines) { assert.ok(CAMPAIGN_SPEAKERS[who], who); assert.ok(text.length < 100, text); }
  assert.ok(lines.some(([, t]) => /still have faith/.test(t))); assert.match(lines.at(-1)[1], /Next patient.*ready to have you come in/);
  assert.deepEqual(THERMA_MISSION.steps.map((s) => s.k), ['stills', 'video', 'scene', 'walk', 'scene', 'battle', 'scene']);
});
test('testers only, and half a prologue never becomes your origin', () => {
  assert.equal(MISSIONS.therma, THERMA_MISSION); assert.ok(ORIGINS.therma.preview && !originOpen('therma') && originOpen('therma', true));
  const save = createCampaignSave(null); assert.equal(save.finish('therma', !THERMA_MISSION.part), true); assert.equal(save.originId, null); assert.equal(save.done('therma'), true);
});

test('the first rescue: everybody can be reached, staying next to them gets them out, all four = won, too late or Therma down = lost', () => {
  const mk = () => createState({ seed: 1, ...storyBattle('rescue', ['rescueKwame', 'rescueSora']) }), b = STORY_BATTLES.rescue, s = mk();
  assert.deepEqual(s.units.filter((u) => u.team === 'player').map((u) => u.type).sort(), ['rescueKwame', 'rescueSora', 'rescueTherma']);
  for (const t of b.goal.trapped) assert.equal(s.board[t.z][t.x], 'Crate');
  // no fire ever closes the last way to somebody
  const bad = new Set(b.goal.spread.flatMap((w) => w.tiles.map(String))), free = (x, z) => s.board[z] && ['Plains'].includes(s.board[z][x]) && !bad.has(String([x, z]));
  const seen = new Set(['5,9']), q = [[5, 9]]; while (q.length) { const [x, z] = q.shift(); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = String([x + a, z + c]); if (!seen.has(k) && free(x + a, z + c)) { seen.add(k); q.push([x + a, z + c]); } } }
  for (const t of b.goal.trapped) assert.ok([-1, 0, 1].some((i) => [-1, 0, 1].some((j) => seen.has(String([t.x + i, t.z + j])))), t.name);
  const k = s.units.find((u) => u.type === 'rescueKwame'); for (const u of s.units) if (u.team === 'enemy') { u.alive = false; u.hp = 0; }
  let n = 0; s.turnNumber = 5; s.goal.turns = 99; for (const [x, z] of [[2, 5], [7, 5], [2, 2], [7, 2]]) { k.x = x; k.z = z; endTurn(s); for (const u of s.units) if (u.team === 'enemy') { u.alive = false; } const ev = endTurn(s); assert.deepEqual(ev.find((e) => e.type === 'saved').out, [{ i: n++, by: k.id }]); }
  assert.equal(s.winner, 'player'); assert.equal(s.winReason, 'goal');
  const late = mk(); for (const u of late.units) u.hp = u.maxHp = 9999; for (let i = 0; i < 20 && !late.winner; i++) endTurn(late); assert.equal(late.winner, 'enemy'); assert.equal(stuckLeft(late).length, 4);
  const down = mk(); down.units.find((u) => u.type === 'rescueTherma').hp = 1; const e = down.units.find((u) => u.team === 'enemy'), th = down.units.find((u) => u.type === 'rescueTherma'); endTurn(down); e.x = th.x + 1; e.z = th.z; performAttack(down, e, th, () => 0.9); assert.equal(down.winner, 'enemy');
});
test('Therma talks to two people at once, and nobody is stunned', () => {
  const s = createState({ seed: 1, ...storyBattle('rescue', ['rescueKwame', 'rescueSora']) }), t = s.units.find((u) => u.type === 'rescueTherma'), [e, f] = s.units.filter((u) => u.team === 'enemy');
  t.x = 5; t.z = 5; e.x = 4; e.z = 4; f.x = 5; f.z = 4;
  const [ev] = performAbility(s, t, e.x, e.z); assert.deepEqual(ev.pair, [e.id, f.id]); assert.equal(e.status.hush.n, 1); assert.ok(s.units.every((u) => !u.fume));
});
