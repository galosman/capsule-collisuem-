// v2.41 Orphan Man's cellar squad: Kira (2-slot leader), Talia, Bram, Ezra, Jude.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  actionsLeft, CONFIG, createState, unitById, performAbility, abilityTargets, abilityBlocked, previewDamage, endTurn, cfgOf,
  isValidTeam, teamSlots, movableTiles, ORPHAN, mulberry32
} from '../src/rules.js';
import { ORPHAN_IDS, HUMAN_UNLOCK } from '../src/humansData.js';
import { createProfile } from '../src/profile.js';
import { applyAction } from './helpers.mjs';
import { planAction } from '../src/ai.js';

const SQUAD = ['kira', 'talia', 'bram', 'ezra'];
const ORIG = ['flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem'];
function arena(placed, teams = { player: SQUAD, enemy: ORIG }) {
  const s = createState({ teams });
  s.board = s.board.map((r) => r.map(() => 'Plains'));
  for (const u of s.units) {
    const p = placed[u.id];
    if (p) { u.x = p[0]; u.z = p[1]; } else if (!CONFIG.monsters[u.type].isSymbol) { u.alive = false; u.hp = 0; } else { u.x = u.team === 'player' ? 0 : 7; u.z = u.team === 'player' ? 7 : 0; }
  }
  return s;
}
const U = (s, id) => unitById(s, id);
const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test('five Neutral orphans; Kira takes 2 slots on 1 tile; unlocked with Orphan Man (stage 5)', () => {
  assert.deepEqual(ORPHAN_IDS, ['kira', 'talia', 'bram', 'ezra', 'jude']);
  for (const id of ORPHAN_IDS) { assert.equal(CONFIG.monsters[id].element, 'Neutral'); assert.equal(HUMAN_UNLOCK[id].stage, 5); }
  assert.equal(teamSlots(SQUAD), 5);
  assert.ok(isValidTeam(SQUAD));
  assert.ok(!isValidTeam(['kira', 'talia', 'bram', 'ezra', 'jude']), '6 slots is too many');
  assert.equal(CONFIG.monsters.kira.footprint, undefined);
  assert.equal(CONFIG.monsters.ezra.unitClass, 'ranger');
  assert.equal(CONFIG.monsters.ezra.shot, 'ring');
  const p = createProfile(memStore());
  assert.ok(!p.earned('kira'));
  const s = createState({ teams: { player: SQUAD } });
  assert.equal(s.units.filter((u) => u.team === 'player').length, 5, 'Symbol + 4 orphans');
});

test('Cellar Squad +2 DEF next to another orphan; Natural Leader +10% near Kira', () => {
  const s = arena({ 'player-talia': [3, 3], 'enemy-flameDragon': [3, 2], 'player-bram': [6, 6], 'player-kira': [6, 0] });
  const t = U(s, 'player-talia'), d = U(s, 'enemy-flameDragon'), b = U(s, 'player-bram'), k = U(s, 'player-kira');
  const alone = previewDamage(s, d, t).normal, hitAlone = previewDamage(s, t, d).normal;
  b.x = 4; b.z = 4;
  const p = previewDamage(s, d, t);
  assert.ok(p.squad && p.normal < alone, 'squad DEF');
  k.x = 3; k.z = 5;
  const h = previewDamage(s, t, d);
  assert.ok(h.led && h.normal > hitAlone, 'led by Kira');
  assert.ok(!previewDamage(s, k, d).led, 'Kira does not lead herself');
  assert.equal(ORPHAN.leadReach, 2);
});

test('Hold the Line: Bram rooted, adjacent allies take 30% less until his next turn', () => {
  const s = arena({ 'player-bram': [3, 4], 'player-talia': [3, 3], 'enemy-flameDragon': [3, 2] });
  const b = U(s, 'player-bram'), t = U(s, 'player-talia'), d = U(s, 'enemy-flameDragon');
  const before = previewDamage(s, d, t).normal;
  assert.ok(performAbility(s, b, 3, 4));
  assert.ok(previewDamage(s, d, t).normal < before);
  assert.equal(movableTiles(s, b).length, 0);
  endTurn(s); assert.ok(b.status.line, 'holds through the enemy turn');
  endTurn(s); assert.ok(!b.status.line, 'gone on his next turn');
});

test('Hit & Run gives a free move; Long Shot reaches 6 but not with a foe adjacent; Ezra weak up close', () => {
  const s = arena({ 'player-talia': [3, 3], 'player-ezra': [0, 0], 'enemy-flameDragon': [3, 2], 'enemy-ironKnight': [5, 0] });
  const t = U(s, 'player-talia'), e = U(s, 'player-ezra'), d = U(s, 'enemy-flameDragon'), k = U(s, 'enemy-ironKnight');
  const ap = s.ap;
  const ev = performAbility(s, t, 3, 2);
  assert.ok(ev && ev[0].freeMove && t.free.move);
  assert.equal(s.ap, ap - 3);
  assert.ok(abilityTargets(s, e).some((p) => p.unitId === k.id), 'range 6');
  k.x = 1; k.z = 0;
  assert.equal(abilityBlocked(s, e), 'close');
  assert.ok(previewDamage(s, e, k).close, 'point-blank basic shot');
});

test('Watch Jammer: no skills and -1 move until the end of its next turn; Formation Call refreshes skills', () => {
  const s = arena({ 'player-jude': [3, 4], 'player-bram': [5, 5], 'player-kira': [4, 5], 'enemy-forestGolem': [3, 2] }, { player: ['kira', 'jude', 'bram', 'talia'], enemy: ORIG });
  const j = U(s, 'player-jude'), g = U(s, 'enemy-forestGolem'), b = U(s, 'player-bram'), k = U(s, 'player-kira');
  const mv = cfgOf(g).move;
  s.ap = 10;
  assert.ok(performAbility(s, j, 3, 2));
  assert.equal(cfgOf(g).move, Math.max(1, mv - 1));
  assert.equal(abilityTargets(s, k).length, 1, 'Jude already used his skill');
  assert.ok(performAbility(s, b, 5, 5), 'Bram holds the line');
  assert.equal(abilityBlocked(s, b), 'on'); assert.equal(actionsLeft(s, b), 1);
  assert.ok(performAbility(s, k, 4, 5), 'Formation Call');
  assert.equal(actionsLeft(s, b), 2, 'Bram gets the action back'); assert.equal(actionsLeft(s, k), 1);
  assert.equal(abilityTargets(s, k).length, 0, 'nobody left to call');
  endTurn(s);
  assert.equal(abilityBlocked(s, g), 'jammed');
  endTurn(s); endTurn(s);
  assert.ok(!(g.status && g.status.jam), 'jam wears off');
});

test('AI plays full games with the squad without breaking', () => {
  for (let i = 0; i < 4; i++) {
    const s = createState({ map: 'classic', seed: 3 + i, teams: { player: SQUAD, enemy: ['jude', 'bram', 'talia', 'ezra', 'flameDragon'] } });
    const rng = mulberry32(9 + i); let n = 0;
    while (!s.winner && n++ < 400) {
      let g = 0; const t = s.turn;
      while (!s.winner && s.turn === t && g++ < 60) { if (!applyAction(s, planAction(s, t, 'normal', rng), rng)) break; }
      if (!s.winner) endTurn(s);
    }
    assert.ok(s.winner, 'game ends');
  }
});
