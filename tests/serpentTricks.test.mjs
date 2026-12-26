// v2.172 Seaperiar dives away from big damage, and calls archers only Kira can hit (serpentTricks.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, endTurn, mulberry32, tilesOf, attackTargets, performUlt, sandsVictims, diveIfHurt, canDive, ultDodged, setArchers, CONFIG, chebyshev, reachable } from '../src/rules.js';
import { storyBattle } from '../src/storyBattles.js';
import { SERPENT, ARCHERS } from '../src/serpentTuning.js';
import { setHeroUlt } from '../src/commanders.js';
import { playAiTurn, stepOut, heroUlt, assertInvariants } from './helpers.mjs';
const fresh = (seed = 1) => createState({ seed, ...storyBattle('serpent') }), of = (s, t) => s.units.find((u) => u.type === t && u.alive), strong = (s) => { for (const u of s.units) if (u.team === 'player') u.hp = u.maxHp = 9999; return s; };
const archers = (s) => s.units.filter((u) => u.type === 'waterArcher' && u.alive), free = (s, b) => assert.ok(tilesOf(b).every((t) => s.board[t.z][t.x] !== 'Pillar' && s.board[t.z][t.x] !== 'Crate' && !s.units.some((u) => u !== b && u.alive && tilesOf(u).some((q) => q.x === t.x && q.z === t.z))));

test('a ULT aimed at her while she can dive hits nothing, afterwards it lands', () => {
  for (const id of ['sands', 'maelstrom']) {
    setHeroUlt(id);
    const s = fresh(), b = of(s, 'aethelSerpent'), at = { x: b.x, z: b.z }; s.ult.player.meter = 999; assert.ok(ultDodged(s, 'player', at));
    const ev = performUlt(s, 'player', at); assert.equal(ev.dive.why, 'ult'); assert.equal(ev.hits.length, 0); assert.equal(b.hp, b.maxHp); assert.ok(chebyshev(b, at) >= 2); free(s, b);
    assert.ok(!canDive(s)); s.ult.player = { ...s.ult.player, meter: 9999, used: 0, at: null }; const again = performUlt(s, 'player', { x: b.x, z: b.z });
    if (again) { assert.ok(!again.dive); assert.ok(b.hp < b.maxHp); }
  }
  setHeroUlt('maelstrom');
});
test('hurt badly in one turn she goes under once, then not again until the cooldown is over', () => {
  const s = strong(fresh(2)), b = of(s, 'aethelSerpent'), D = SERPENT.dive; b.hp -= D.hurt - 1; assert.equal(diveIfHurt(s), null); b.hp -= 1;
  const ev = diveIfHurt(s); assert.equal(ev.why, 'hurt'); free(s, b); b.hp -= 60; assert.equal(diveIfHurt(s), null);
  while (s.turnNumber < 1 + D.rest) { assert.ok(!canDive(s)); endTurn(s); } while (s.turn !== 'player') endTurn(s);
  assert.ok(canDive(s)); assert.equal(diveIfHurt(s), null, 'old wounds do not count'); b.hp -= D.hurt; assert.ok(diveIfHurt(s));
});
test('archers rise on time, out of reach for everybody but Kira, whatever falls into the water', () => {
  for (let seed = 0; seed < 25; seed++) {
    const s = strong(fresh(seed)), rng = mulberry32(seed); let seen = 0;
    for (let i = 0; i < 30 && !s.winner; i++) {
      const evs = endTurn(s); assertInvariants(s); if (evs.some((e) => e.type === 'archers' && e.phase === 'rise')) { seen++; assert.equal((s.turnNumber - SERPENT.archers.first) % SERPENT.archers.every, 0); }
      const up = archers(s); assert.ok(up.length <= SERPENT.archers.n);
      if (s.turn === 'player') for (const a of up) {
        assert.equal(s.board[a.z][a.x], 'Water');
        assert.ok(s.board.some((row, z) => row.some((t, x) => t === 'Plains' && attackTargets(s, of(s, 'kira'), { x, z }).includes(a))), 'Kira has a spot to shoot from');
        for (const t of ['bram', 'talia']) assert.ok(!attackTargets(s, of(s, t), { x: a.x, z: a.z }).includes(a));
        assert.ok(!sandsVictims(s, 'player', a.z).includes(a), 'a ULT runs right through it');
      }
      if (rng() < 0.4 && up[0]) { up[0].hp = 0; up[0].alive = false; }
    }
    assert.ok(seen >= 2);
  }
});
test('wherever Kira stands and whatever broke, every archer can be shot by her this turn (v2.175.1)', () => {
  let n = 0; const one = (s, u) => [...reachable(s, u).dist.keys()].map((k) => k.split(',').map(Number));
  for (let seed = 0; seed < 20; seed++) {
    const s = fresh(seed), rng = mulberry32(seed);
    for (let g = 0; g < 60 && !s.winner; g++) {
      const k = of(s, 'kira');
      if (g % 7 === 5 && k && s.turn === 'enemy') { k.hp = k.maxHp; const land = s.board.flatMap((row, z) => row.map((t, x) => [x, z, t])).filter(([x, z, t]) => t === 'Plains' && !s.units.some((u) => u.alive && tilesOf(u).some((q) => q.x === x && q.z === z))); [k.x, k.z] = land[Math.floor(rng() * land.length)]; }   // anywhere at all
      if (s.turn === 'player' && k) for (const a of archers(s)) {
        const spots = [[k.x, k.z], ...one(s, k)].flatMap(([x, z]) => [[x, z], ...one(s, { ...k, x, z })]); n++;
        assert.ok(spots.some(([x, z]) => attackTargets(s, k, { x, z }).includes(a)), 'seed ' + seed + ' round ' + s.turnNumber);
      }
      playAiTurn(s, s.turn, 'normal', rng); const ev = s.winner ? [] : endTurn(s); assert.ok(!of(s, 'kira') || !ev.some((e) => e.type === 'archers' && e.phase === 'gone'), 'they move, they never just vanish');
    }
  }
  assert.ok(n > 60);
});
test('they shoot as you end your turn, never the commander; Kira down = they sink and stay away, the fight goes on', () => {
  const s = strong(fresh(4)); while (!archers(s).length) endTurn(s); const hero = s.units.find((u) => u.type === 'symbol'), k = of(s, 'kira'), a = archers(s)[0]; k.x = a.x > 5 ? a.x - 2 : a.x + 2; k.z = 2;
  s.tell = undefined; const hp = hero.hp, ev = endTurn(s).find((e) => e.type === 'archers' && e.phase === 'shoot'); assert.ok(ev && ev.shots.every((h) => h.damage > 0 && h.unitId !== hero.id)); assert.equal(hero.hp, hp);
  k.hp = 0; k.alive = false; endTurn(s); while (s.turn !== 'player') endTurn(s);
  assert.equal(archers(s).length, 0); assert.ok(!s.winner); for (let i = 0; i < 20; i++) endTurn(s); assert.equal(archers(s).length, 0);
  const b = of(s, 'aethelSerpent'); assert.ok(b && !s.winner);
});
test('every version can be picked, and a fight with archers still up is won by beating her', () => {
  assert.ok(ARCHERS[SERPENT.archers.version]);
  for (const id of Object.keys(ARCHERS)) { setArchers(id); assert.equal(CONFIG.monsters.waterArcher.hp, ARCHERS[id].hp); }
  setArchers(SERPENT.archers.version); let won = 0;
  for (let i = 0; i < 40; i++) { const s = fresh(i), rng = mulberry32(i); of(s, 'aethelSerpent').hp = 120; let n = 0; while (!s.winner && n++ < 120) { stepOut(s); heroUlt(s); playAiTurn(s, s.turn, 'normal', rng); if (!s.winner) endTurn(s); } if (s.winner === 'player') { won++; assert.ok(!of(s, 'aethelSerpent')); } }
  assert.ok(won > 5);
});
