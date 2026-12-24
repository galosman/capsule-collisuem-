import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, endTurn, mulberry32, symbolOf, livingUnits } from '../src/rules.js';
import { autoAction } from '../src/autoPlay.js';
import { planAction } from '../src/ai.js';
import { STORY_BATTLES, storyBattle } from '../src/storyBattles.js';
import { isHold, holdTurn, holdLast, holdKids, inFormation } from '../src/holdGoal.js';
import { applyAction, assertInvariants } from './helpers.mjs';

function autoTurn(s, rng) { let g = 0; while (!s.winner && s.turn === 'player' && g++ < 60) { if (!applyAction(s, autoAction(s, 'player', 'normal', rng), rng)) break; assertInvariants(s); } assert.ok(g < 60, 'the turn ends by itself'); }

test('auto play finishes ordinary fights with legal actions only', () => {
  for (let i = 0; i < 8; i++) {
    const rng = mulberry32(i + 1), s = createState({ seed: i, commanders: { player: 'cleo', enemy: 'kael' } }); let n = 0;
    while (!s.winner && n++ < 200) { autoTurn(s, rng); if (s.winner) break; if (s.turn === 'player') endTurn(s); let g = 0; while (!s.winner && s.turn === 'enemy' && g++ < 60) if (!applyAction(s, planAction(s, 'enemy', 'normal', rng), rng)) break; if (!s.winner) endTurn(s); }
    assert.ok(s.winner);
  }
});

test('auto play says end when it is not its turn', () => {
  const s = createState({ seed: 3 }); endTurn(s); assert.equal(autoAction(s).type, 'end');
});

test('serpent: the commander steps out of attacks that are shown', () => {
  const b = STORY_BATTLES.serpent; let shown = 0, caught = 0, ults = 0;
  for (let i = 0; i < 12; i++) {
    const rng = mulberry32(70 + i), s = createState({ seed: i, ...storyBattle('serpent', b.lend.slice()) }); let n = 0;
    while (!s.winner && n++ < 40) {
      const h = symbolOf(s, 'player'), on = () => s.tell && s.tell.tiles.some((t) => t.x === h.x && t.z === h.z), was = on(); autoTurn(s, rng);
      if (was && !s.winner) { shown++; if (on()) caught++; }
      if (s.winner) break; endTurn(s); let g = 0; while (!s.winner && s.turn === 'enemy' && g++ < 60) if (!applyAction(s, planAction(s, 'enemy', 'normal', rng), rng)) break; if (!s.winner) endTurn(s);
    }
    if (s.ult.player.used || s.ult.player.cd) ults++;
  }
  assert.ok(ults > 0, 'your own character uses their ULT');
  assert.ok(shown > 3); assert.ok(caught / shown < 0.2, caught + ' of ' + shown + ' caught');
});

test('Level 5: everybody gets behind the shield, and the fight reaches its ending', () => {
  const s = createState({ seed: 5, ...storyBattle('level5', STORY_BATTLES.level5.lend.slice()) }), rng = mulberry32(9); assert.ok(isHold(s)); let last = false, rounds = 0;
  while (!last && rounds++ < 10) {
    autoTurn(s, rng); if (rounds === 2) assert.equal(holdKids(s).filter((u) => !inFormation(s, u) && !(u.status && u.status.stun)).length, 0);
    endTurn(s); const r = holdTurn(s); if (r.last) { holdLast(s); last = true; } else endTurn(s);
  }
  assert.ok(last); assert.equal(s.winner, 'player'); assert.ok(rounds >= 3, 'held ' + rounds + ' rounds'); assert.ok(livingUnits(s, 'player').length);
});
