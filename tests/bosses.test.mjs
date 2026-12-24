// v2.112 the story bosses: attacks shown a turn ahead, always the same order, always a way out; help is optional.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSSES, HELP, HELP_FIGHTS, bossOptions, withHelp } from '../src/bossTuning.js';
import { ZONES } from '../src/hubZones.js';
import { bossSetup } from '../src/ladderRivals.js';
import { attackTiles, wayOut } from '../src/bossTells.js';
import { createState, endTurn, symbolOf, unitAt } from '../src/rules.js';
import { storyBattle } from '../src/storyBattles.js';
import { SERPENT } from '../src/serpentTuning.js';

const encs = Object.values(ZONES).flatMap((z) => z.encounters.map((e) => ({ ...e, z })));
const make = (id, seed, help) => { const e = encs.find((q) => q.id === id), rs = bossSetup(e.rival), o = { arena: e.z.arena || e.z.theme, ...bossOptions(id, e.symbolHp) }; return createState({ seed, ...(help ? withHelp(o) : o), teams: { enemy: e.team }, commanders: { player: 'cleo', enemy: rs.kit }, rival: rs.rival }); };
test('every story boss has its numbers in bossTuning.js', () => { for (const e of encs.filter((q) => q.boss)) assert.ok(BOSSES[e.id], e.id); });
test('shown a whole turn ahead, in the listed order, the commander can always walk out', () => {
  for (const id of Object.keys(BOSSES)) for (let seed = 0; seed < 6; seed++) {
    const s = make(id, seed), names = []; for (const u of s.units) u.hp = u.maxHp = 9999;
    for (let i = 0; i < 26; i++) {
      for (const u of s.units) if (u.team === 'player' && s.turn === 'enemy') { const x = (u.x * 5 + i + seed) % s.board.length, z = (u.z * 3 + i) % s.board.length; if (s.board[z][x] === 'Plains' && !unitAt(s, x, z)) { u.x = x; u.z = z; } }
      const evs = endTurn(s);
      if (s.turn === 'player') { if (s.tell) { names.push(s.tell.name); assert.ok(s.tell.hint && s.tell.chip); const w = wayOut(s.board, s.tell.tiles, symbolOf(s, 'player'), (x, z) => !!unitAt(s, x, z)); assert.ok(w.steps <= 2 || !w.at, id + ' no way out'); } }
      else assert.equal(s.tell, undefined);
      for (const e of evs) if (e.type === 'strike') for (const h of e.hits) assert.ok(h.unitId.startsWith('player'), 'only your side is hit');
    }
    const want = BOSSES[id].tell.attacks.map((a) => a.name); names.forEach((n, i) => assert.equal(n, want[i % want.length])); assert.ok(names.length >= 5);
  }
});
test('shapes', () => {
  const b = Array.from({ length: 7 }, () => Array(7).fill('Plains')), foes = [{ x: 1, z: 1 }, { x: 1, z: 5 }, { x: 5, z: 5 }], at = (a) => attackTiles(b, [{ x: 6, z: 0 }], foes, foes[0], a), on = (l, u) => l.some((t) => t.x === u.x && t.z === u.z);
  const c = at({ kind: 'cross' }); assert.equal(c.length, 13); assert.ok(foes.every((u) => on(c, u)));
  assert.equal(at({ kind: 'marks', n: 1 }).length, 9); assert.ok(foes.every((u) => on(at({ kind: 'marks', n: 3 }), u)));
  assert.equal(at({ kind: 'band', width: 3 }).length, 21); assert.equal(at({ kind: 'ring', reach: 3 }).length, 15);
});
test('help: more AP and health for you, softer big attacks, nothing changes without it', () => {
  for (const id of Object.keys(BOSSES)) {
    const a = make(id, 1), b = make(id, 1, true); assert.equal(b.apBy.player, a.apBy.player + HELP.ap); assert.equal(b.apBy.enemy, a.apBy.enemy); assert.equal(symbolOf(b, 'enemy').hp, symbolOf(a, 'enemy').hp);
    assert.equal(symbolOf(b, 'player').hp, Math.round(symbolOf(a, 'player').hp * HELP.hp)); a.boss.tell.attacks.forEach((t, i) => assert.ok(b.boss.tell.attacks[i].dmg < t.dmg));
    assert.equal(b.boss.tell.attacks.length, BOSSES[id].tell.attacks.length);
  }
  const s = createState({ seed: 1, ...withHelp(storyBattle('serpent')) }); assert.equal(s.apBy.player, SERPENT.playerAp + HELP.ap); assert.ok(s.goal.tell.wave < SERPENT.tell.wave);
  assert.equal(storyBattle('serpent').story.goal.tell.wave, SERPENT.tell.wave); assert.ok(!HELP_FIGHTS.includes('level5'));
});
