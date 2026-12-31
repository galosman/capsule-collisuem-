// v2.251 where people stand in a talk scene (staging.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { cover, covered, stagePlayer, stageMates, wayTo } from '../src/staging.js';
import { CAMPAIGN_ZONES } from '../src/campaignZones.js';
import { buildGrid, isSolid } from '../src/hubZones.js';

const open = Array.from({ length: 12 }, () => '.'.repeat(12));
test('cover is measured the way the camera sees it', () => {
  assert.equal(cover({ x: 5, z: 5 }, { x: 5, z: 5 }), 1);
  assert.ok(cover({ x: 5, z: 5 }, { x: 6, z: 6 }) > 0.25, 'right behind each other');
  assert.equal(cover({ x: 5, z: 5 }, { x: 6, z: 4 }), 0, 'side by side');
});
test('companions who arrive inside the player get spots of their own', () => {
  const me = { x: 5.5, z: 5.5 }, npc = { x: 6.5, z: 5.5 }, mates = [1, 2].map(() => ({ x: 5.5, z: 5.5 }));
  const p = stagePlayer(open, me, [npc]); assert.ok(p && covered(p, [npc]) < 0.12);
  const s = stageMates(open, p, mates, [npc]); assert.equal(s.length, 2);
  s.forEach((q, i) => assert.ok(covered(q, [p, npc, ...s.filter((_, j) => j !== i)]) < 0.12));
  const again = stageMates(open, p, mates.map((m, i) => ({ ...m, keep: s[i] })), [npc]); assert.deepEqual(again, s, 'and they stay there');
});
test('nobody is sent into a wall, a narrow place still works', () => {
  const g = ['######', '#....#', '######']; const [q] = stageMates(g, { x: 2.5, z: 1.5 }, [{ x: 2.5, z: 1.5 }], []);
  assert.ok(!isSolid(g, q.x, q.z)); assert.ok(cover(q, { x: 2.5, z: 1.5 }) < 0.12);
});
test('the way to a stool ends on the stool', () => {
  const g = buildGrid(CAMPAIGN_ZONES.sushibar), w = wayTo(g, { x: 5.5, z: 4.6 }, { x: 2.74, z: 4.74 });
  assert.ok(w); assert.deepEqual(w.at(-1), { x: 2.74, z: 4.74 }); for (const p of w.slice(0, -1)) assert.ok(!isSolid(g, p.x, p.z));
});
