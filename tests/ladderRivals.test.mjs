import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, createState, cfgOf, symbolOf } from '../src/rules.js';
import { COMMANDERS } from '../src/commanders.js';
import { STAGES } from '../src/ladder.js';
import { RIVALS, RIVAL_IDS, SPRITES, SPRITE_W, SPRITE_H, spriteRows, rivalSetup, rivalForStage, rivalById } from '../src/ladderRivals.js';

test('one rival per ladder stage, none of them a commander', () => {
  assert.equal(RIVALS.length, STAGES.length);
  const cmdNames = Object.values(COMMANDERS).map((c) => c.name.toLowerCase());
  for (const r of RIVALS) {
    assert.ok(!cmdNames.includes(r.name.toLowerCase()), r.name + ' is a commander name');
    assert.ok(COMMANDERS[r.kit], r.id + ' kit');
    assert.ok(r.title && r.passive.name && r.passive.desc && r.ult.name && r.ult.desc);
    assert.ok(r.introDialogue.length && r.victoryLine && r.defeatLine);
    assert.match(r.colors.primary, /^#[0-9A-F]{6}$/i);
  }
  assert.equal(new Set(RIVAL_IDS).size, RIVALS.length);
  assert.equal(rivalForStage(0).id, 'gatekeeper');
  assert.equal(rivalForStage(4).id, 'champion');
  assert.equal(rivalById('tidecaller').name, 'Nerissa');
});

test('every rival has a well-formed pixel sprite', () => {
  for (const id of RIVAL_IDS) {
    const s = SPRITES[id]; assert.ok(s, id);
    for (const L of s.layers) { assert.equal(L.length, SPRITE_H); for (const r of L) assert.equal(r.length, SPRITE_W, id); }
    const rows = spriteRows(id);
    let filled = 0;
    for (const r of rows) for (const ch of r) if (ch !== '.') { assert.ok(s.pal[ch], id + ' colour ' + ch); filled++; }
    assert.ok(filled > 150, id + ' looks empty');
  }
});

test('a ladder fight: the enemy leader carries the rival name and its kit', () => {
  for (const [i, st] of STAGES.entries()) {
    const rs = rivalSetup(i);
    const s = createState({ mapRows: st.map, arena: st.arena || null, commanders: { player: 'cleo', enemy: rs.kit }, rival: rs.rival });
    const sym = symbolOf(s, 'enemy');
    assert.equal(cfgOf(sym).name, RIVALS[i].name);
    assert.equal(cfgOf(sym).rival, RIVALS[i].id);
    assert.equal(s.cmd.enemy, RIVALS[i].kit);
    assert.deepEqual(s.rival, { team: 'enemy', id: RIVALS[i].id, name: RIVALS[i].name });
    assert.equal(cfgOf(symbolOf(s, 'player')).name, 'Cleo');
  }
});

test("Nerissa's Rising Tide boosts Water, not Fire; the player's Cleo (v2.33) boosts no element", () => {
  const rs = rivalSetup(1);
  const s = createState({ commanders: { player: 'cleo', enemy: rs.kit }, rival: rs.rival });
  const u = (id) => s.units.find((v) => v.id === id);
  const base = (t) => CONFIG.monsters[t].atk;
  assert.ok(cfgOf(u('enemy-seaSerpent')).atk > base('seaSerpent'));
  assert.equal(cfgOf(u('enemy-flameDragon')).atk, base('flameDragon'));
  assert.equal(cfgOf(u('player-flameDragon')).atk, base('flameDragon'));
  assert.equal(cfgOf(u('player-seaSerpent')).atk, base('seaSerpent'));
});

test('no rival option = plain commanders, as before', () => {
  const s = createState({ commanders: { player: 'cleo', enemy: 'kael' } });
  assert.equal(s.rival, undefined);
  assert.equal(cfgOf(symbolOf(s, 'enemy')).name, 'Kael');
});
