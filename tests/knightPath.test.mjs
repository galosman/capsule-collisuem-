import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../src/quotaMode.js';
import { createState, endTurn, mulberry32, livingUnits, chebyshev } from '../src/rules.js';
import { planAction } from '../src/ai.js';
import { applyAction } from './helpers.mjs';

// v2.116: he may not squeeze diagonally between two blocked tiles, but the computer thought he could and left him standing there.
test('the Iron Knight walks around the obstacles in front of his start tile', () => {
  const s = createState({ map: 'court14', seed: 1, squad: 6, win: 'quota', bigTurns: true, teams: { player: ['ironKnight', 'flameDragon', 'valkyrie', 'wraith', 'pyroclast', 'tidewarden'], enemy: ['ironKnight', 'flameDragon', 'valkyrie', 'wraith', 'pyroclast', 'tidewarden'] } });
  const rng = mulberry32(5), knight = s.units.find((u) => u.team === 'player' && u.type === 'ironKnight');
  // Only the two Knights are left, far apart: nothing else to spend the turn on.
  for (const u of livingUnits(s)) if (!['ironKnight', 'symbol'].includes(u.type)) u.alive = false;
  knight.x = 3; knight.z = 10;
  for (let t = 0; t < 6 && !s.winner; t++) {
    for (let g = 0; g < 20 && !s.winner; g++) if (!applyAction(s, planAction(s, s.turn, 'normal', rng), rng)) break;
    if (!s.winner) endTurn(s);
  }
  assert.ok(chebyshev(knight, { x: 3, z: 10 }) >= 3, 'still at ' + knight.x + ',' + knight.z);
});
