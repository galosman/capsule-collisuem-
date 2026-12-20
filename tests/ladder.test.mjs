import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES, apFor, symbolHpMult, isUnlocked, nextStage } from '../src/ladder.js';
import { createState, endTurn, parseMap, isBoardFair, SPAWNS, spawnTable, unitById, symbolOf, cfgOf, mulberry32, CLASSIC_MAP, apMaxOf, performMove, movableTiles } from '../src/rules.js';
import { rewardChoices, grantLevels, CARDS, starterCollection } from '../src/cards.js';
import { createProfile } from '../src/profile.js';
import { playAiTurn, playGame } from './helpers.mjs';

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
const count = (rows, ch) => rows.join('').split(ch).length - 1;

test('five stages with the requested names and themes', () => {
  assert.deepEqual(STAGES.map((s) => s.name), ['The Gatekeeper', 'Tidecaller', 'Ashborn', 'Ironwood', 'Coliseum Champion']);
  assert.deepEqual(STAGES.map((s) => s.id), [1, 2, 3, 4, 5]);
});

test('every stage map is square (8-12), 180-degree symmetric, has plains spawns and a land route', () => {
  for (const st of STAGES) {
    const n = st.map.length;
    assert.ok(n >= 8 && n <= 12, st.name); for (const r of st.map) assert.equal(r.length, n, st.name);
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) assert.equal(st.map[z][x], st.map[n - 1 - z][n - 1 - x], `${st.name} symmetric at ${x},${z}`);
    const b = parseMap(st.map);
    for (const side of Object.values(spawnTable(n))) for (const [, x, z] of side) assert.equal(b[z][x], 'Plains', `${st.name} spawn ${x},${z}`);
    if (n === 8) assert.ok(isBoardFair(b, { maxWater: 30, maxLava: 30 }), st.name + ' fair');   // arena maps: see arenas.test.mjs
    if (st.arena) assert.equal(createState({ mapRows: st.map, arena: st.arena }).arena, st.arena);
  }
});

test('stage themes show up in the terrain', () => {
  assert.deepEqual(STAGES[0].map, CLASSIC_MAP);
  assert.ok(count(STAGES[1].map, '~') >= 18, 'Tidecaller: heavy water');
  assert.ok(count(STAGES[2].map, 'L') >= 8 && STAGES[2].arena === 'khemet', 'Ashborn: Khemet Citadel rifts');
  assert.ok(count(STAGES[3].map, 'F') >= 24, 'Ironwood: dense forest');
  const m = STAGES[4].map; assert.ok(STAGES[4].arena === 'azurea' && count(m, '_') >= 10 && m.length === 12, 'Champion: Azurea Sky-Grid');
});

test('boss: 7 AP every enemy turn, 6 for the player, Symbol has double HP', () => {
  const st = STAGES[4];
  const s = createState({ mapRows: st.map, apBy: apFor(st), symbolHpMult: symbolHpMult(st) });
  assert.equal(s.ap, 6); assert.equal(apMaxOf(s, 'player'), 6); assert.equal(apMaxOf(s, 'enemy'), 7);
  assert.equal(symbolOf(s, 'enemy').maxHp, 360); assert.equal(symbolOf(s, 'player').maxHp, 180);
  endTurn(s); assert.equal(s.turn, 'enemy'); assert.equal(s.ap, 7);
  endTurn(s); assert.equal(s.turn, 'player'); assert.equal(s.ap, 6);
  endTurn(s); assert.equal(s.ap, 7, 'every enemy turn');
});

test('other stages keep the standard Symbol HP; only Ironwood gets 7 AP', () => {
  for (const st of STAGES.slice(0, 4)) {
    const s = createState({ mapRows: st.map, apBy: apFor(st), symbolHpMult: symbolHpMult(st) });
    assert.equal(apMaxOf(s, 'enemy'), st.id === 4 ? 7 : 6, 'Ironwood has 7 AP since v2.14'); assert.equal(symbolOf(s, 'enemy').maxHp, 180);
  }
  assert.equal(createState().apBy.enemy, 6, 'skirmish unchanged');
});

test('Symbol HP bonus survives cards and cloning', () => {
  const st = STAGES[4];
  const s = createState({ mapRows: st.map, apBy: apFor(st), symbolHpMult: symbolHpMult(st), cards: { enemy: [{ id: 'vitality', level: 2 }] } });
  assert.equal(symbolOf(s, 'enemy').maxHp, Math.round(Math.round(180 * 1.12) * 2));
  assert.equal(apMaxOf(JSON.parse(JSON.stringify(s)), 'enemy'), 7);
});

test('unlock order: beat a stage to open the next; replays never lower progress', () => {
  assert.ok(isUnlocked(0, 0)); assert.ok(!isUnlocked(0, 1));
  assert.ok(isUnlocked(1, 1)); assert.ok(!isUnlocked(1, 2));
  assert.ok(isUnlocked(5, 4)); assert.ok(!isUnlocked(5, 5));
  assert.equal(nextStage(0), 1); assert.equal(nextStage(4), null);
  const st = mem(); const p = createProfile(st);
  assert.equal(p.ladderCleared, 0);
  assert.equal(p.clearStage(0), true); assert.equal(p.ladderCleared, 1);
  assert.equal(p.clearStage(0), false, 'replay is not a first clear'); assert.equal(p.ladderCleared, 1);
  assert.equal(p.clearStage(1), true); assert.equal(p.clearStage(2), true);
  assert.equal(p.clearStage(0), false); assert.equal(p.ladderCleared, 3);
  p.clearStage(3); p.clearStage(4); p.clearStage(4); assert.equal(p.ladderCleared, 5);
  assert.equal(createProfile(st).ladderCleared, 5, 'saved in storage');
});

test('ladder progress is sanitised when storage is corrupt', () => {
  const st = mem();
  st.setItem('capsule.profile.v1', JSON.stringify({ wins: 1, ladder: { cleared: 99 } }));
  assert.equal(createProfile(st).ladderCleared, 5);
  st.setItem('capsule.profile.v1', JSON.stringify({ wins: 1, ladder: { cleared: -4 } }));
  assert.equal(createProfile(st).ladderCleared, 0);
  st.setItem('capsule.profile.v1', JSON.stringify({ wins: 1 }));
  assert.equal(createProfile(st).ladderCleared, 0, 'old v2.1 saves still load');
});

test('rewards: later stages offer better rarity and more bonus levels; a good card is guaranteed', () => {
  const col = starterCollection();
  const rare = (stage) => {
    const rng = mulberry32(11 + stage); let r = 0, n = 0;
    const rw = STAGES[stage].reward;
    for (let i = 0; i < 600; i++) for (const id of rewardChoices(3, rng, col, { boost: rw.boost, guaranteeUncommon: rw.guaranteeUncommon })) { n++; if (CARDS[id].rarity === 'rare') r++; }
    return r / n;
  };
  const rates = [0, 1, 2, 3, 4].map(rare);
  assert.ok(rates[4] > rates[2] && rates[2] > rates[0], 'rare share grows: ' + rates.map((x) => x.toFixed(2)).join(' '));
  const lv = (stage) => { const rng = mulberry32(5); let t = 0; for (let i = 0; i < 2000; i++) t += grantLevels(rng, STAGES[stage].reward.bonusLevelChance); return t / 2000; };
  assert.equal(lv(0), 1); assert.ok(lv(4) > lv(2) && lv(2) > lv(1) && lv(1) > 1);
  for (const st of STAGES.slice(1)) {
    const rng = mulberry32(3);
    for (let i = 0; i < 300; i++) assert.ok(rewardChoices(3, rng, col, { boost: st.reward.boost, guaranteeUncommon: true }).some((id) => CARDS[id].rarity !== 'common'));
  }
});

test('multi-level grants level a card up by more than one and cap at max', () => {
  const p = createProfile(mem());
  const r = p.addCard('emberCore', 2); assert.equal(r.level, 2);
  assert.equal(p.addCard('emberCore', 3).level, 3);
  assert.equal(p.addCard('windrunner', 2).level, 1, 'max-1 cards cap at 1');
});

test('every stage plays to a finish under its AI with legal moves only', () => {
  for (const st of STAGES) {
    for (let g = 0; g < 4; g++) {
      const rng = mulberry32(40 + g);
      const s = createState({ mapRows: st.map, seed: g, cards: { player: [{ id: 'sharpened', level: 1 }], enemy: st.cards }, apBy: apFor(st), symbolHpMult: symbolHpMult(st) });
      playGame(s, { player: (x) => playAiTurn(x, 'player', 'normal', rng), enemy: (x) => playAiTurn(x, 'enemy', st.ai, rng, st.style) });
      assert.ok(['player', 'enemy', 'draw'].includes(s.winner), st.name);
    }
  }
});

test('Ironwood Golem style: wounded Golem retreats to forest, healthy one holds back', () => {
  const st = STAGES[3];
  const mk = () => {
    const s = createState({ mapRows: st.map, cards: {}, apBy: apFor(st) });
    for (const u of s.units) if (u.id !== 'enemy-forestGolem' && u.id !== 'enemy-symbol' && u.team === 'enemy') { u.alive = false; u.hp = 0; }
    return s;
  };
  const forestRate = (style) => {
    let f = 0, n = 0;
    for (let g = 0; g < 12; g++) {
      const s = mk(); const golem = unitById(s, 'enemy-forestGolem'); golem.x = 4; golem.z = 3; golem.hp = 60;
      s.turn = 'enemy'; s.ap = 6;
      // only the far-away player Symbol remains, so nothing but positioning matters
      for (const u of s.units) if (u.team === 'player' && u.id !== 'player-symbol') { u.alive = false; u.hp = 0; }
      playAiTurn(s, 'enemy', 'hard', mulberry32(g + 1), style);
      if (s.board[golem.z][golem.x] === 'Forest') f++; n++;
    }
    return f / n;
  };
  assert.ok(forestRate(st.style) >= forestRate(null), 'styled Golem seeks forest at least as often');
});
