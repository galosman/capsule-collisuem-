// v2.208 Therma vs. Valen: three phases that no amount of damage can skip, forms the story locks, the two who re-rise, the words.
import test from 'node:test'; import assert from 'node:assert/strict';
import { createState, endTurn, performAttack, performAbility, phaseShift, phaseNow, phaseWaits, moodHeld, shieldBlocked, abilityBlocked, mulberry32, CONFIG, kingOf, kingNeeds } from '../src/rules.js';
import { storyBattle } from '../src/storyBattles.js';
import { VALEN_BATTLE, VALEN_SCENES, VALEN_SPEAKERS, VALEN_ZONE, VALEN_MISSION } from '../src/valenFight.js';
import { grownFor } from '../src/storyPassive.js';
import { LOCKED } from '../src/thermaMoods.js';
import { buildGrid, floodFrom } from '../src/hubZones.js';
import { CHAPTERS } from '../src/campaign.js';

const G = VALEN_BATTLE.goal, start = (more = {}) => createState({ seed: 3, ...storyBattle('valen'), ...more });
const boss = (s) => s.units.find((u) => u.type === 'valenBoss'), her = (s) => s.units.find((u) => (u.base || u.type) === 'thermaMoods' && u.team === 'player');
// one giant blow by Nadia, standing right next to him
function smash(s, atk = 9999) { const n = s.units.find((u) => u.type === 'warNadia'), b = boss(s), was = CONFIG.monsters.warNadia.atk; for (const u of s.units) if (u !== n && u.x === b.x && u.z === b.z + 1) { u.x = 0; u.z = 5; } n.x = b.x; n.z = b.z + 1; s.board[n.z][n.x] = 'Plains'; n.acted = null; n.attackedAt = null; s.ap = 20; CONFIG.monsters.warNadia.atk = atk; const e = performAttack(s, n, b, () => 0.99); CONFIG.monsters.warNadia.atk = was; return e; }
const next = (s) => { endTurn(s); endTurn(s); };

test('no burst skips a phase, not even at level 30: his health stops at the end of each phase', () => {
  const s = start({ grown: grownFor({ protector: 10, striker: 10, tactician: 10 }, 'valen') }), b = boss(s), began = [1];
  for (let round = 1; round < 12 && !s.winner; round++) {
    for (const u of s.units) if (u.team === 'player' && !u.isSymbol) u.hp = Math.max(u.hp, u.maxHp);
    for (let k = 0; k < 6 && !s.winner; k++) {   // six giant blows a round, the phase check after every one, as the game does
      const p = s.goal.phase || 0; smash(s); const gate = G.phases[p + 1];
      if (gate) { assert.ok(b.alive && b.hp >= Math.ceil(b.maxHp * gate.below), 'phase ' + (p + 1) + ' holds'); assert.equal(s.goal.phase || 0, p, 'a blow alone never moves it on'); }
      const e = phaseShift(s); if (e) { assert.equal(e.phase, p + 1, 'one at a time'); began.push(s.turnNumber); }
    }
    if (!s.winner) next(s); if ((s.goal.phase || 0) + 1 > began.length) began.push(s.turnNumber);
  }
  assert.equal(s.winner, 'player'); assert.equal(s.winReason, 'goal'); assert.equal(began.length, 3);
  assert.ok(began[1] > began[0] && began[2] > began[1], 'every phase lasts into the next round: ' + began); assert.ok(s.turnNumber > began[2], 'the last one too');
});

test('phase 2: ice for good, her meter and dome are off, Glasses Off is gone; phase 3: flame with everything ready', () => {
  const s = start(), h = her(s); assert.equal(h.type, 'thermaMoods'); smash(s); const e = phaseShift(s) || (next(s), { to: her(s).type });
  assert.equal(h.type, 'thermaIce'); assert.ok(h.formLeft >= LOCKED - 5); assert.ok(moodHeld(s, h)); assert.equal(phaseNow(s).music, 'warIce'); assert.ok(e);
  for (let i = 0; i < 2 && s.goal.phase === 1; i++) { next(s); assert.notEqual(h.type, 'thermaMoods'); } assert.ok(shieldBlocked(s, h, 'small'));
  const before = s.units.filter((u) => u.team === 'player' && u.type.startsWith('war')).map((u) => { u.hp = u.maxHp; return u; });
  let f = null; for (let i = 0; i < 4 && !f; i++) { smash(s); f = phaseShift(s); if (!f && s.goal.phase < 2) { next(s); for (const u of before) u.hp = u.maxHp; } if (s.goal.phase === 2) break; }
  assert.equal(h.type, 'thermaFire'); assert.equal(phaseNow(s).music, 'warFlame');
  if (f) { assert.equal(f.hits.length, 2, 'two teammates'); for (const q of f.hits) { const u = s.units.find((o) => o.id === q.unitId); assert.ok(u.alive && u.hp >= 1); assert.notEqual(u, h); } }
});

test('the two undead stand up with phase 2, and again after they fell', () => {
  const s = start(); assert.equal(s.units.filter((u) => u.type.startsWith('undead')).length, 0); smash(s); if (!phaseShift(s)) next(s);
  const dead = () => s.units.filter((u) => u.type.startsWith('undead') && u.alive); assert.equal(dead().length, 2);
  for (const u of dead()) { u.hp = 0; u.alive = false; } for (const u of s.units) if (u.team === 'player') u.hp = u.maxHp = 9999;
  for (let i = 0; i < G.phases[1].adds.every + 1 && !dead().length; i++) next(s); assert.equal(dead().length, 2, 'he calls them back');
});

test('First Maiden gives her king what he needs, never the same shield or heal twice in a row, and never holds up a phase', () => {
  const s = start(), b = boss(s); smash(s); if (!phaseShift(s)) next(s); const m = s.units.find((u) => u.type === 'undeadMaiden' && u.alive), ab = CONFIG.monsters.undeadMaiden.ability;
  s.turn = 'enemy'; s.turnNumber = s.goal.since + 1; m.x = 1; m.z = 1; b.x = 4; b.z = 2; delete b.status; for (const [i, u] of s.units.filter((q) => q.team === 'player').entries()) { u.x = i; u.z = 9; }
  const serve = () => { m.abilityUsed = null; delete m.acted; const e = performAbility(s, m, b.x, b.z); assert.ok(e, abilityBlocked(s, m)); return e[0]; };
  assert.equal(kingOf(s, m), b); b.hp = b.maxHp; const ap = s.ap; assert.equal(serve().need, 'power'); assert.ok(b.hype); assert.equal(s.ap, ap, 'free'); assert.ok(abilityBlocked(s, m), 'once per turn');
  b.hp = 100; const e = serve(); assert.equal(e.need, 'heal'); assert.equal(b.hp, 100 + ab.heal); assert.equal(kingNeeds(s, m, b), 'power', 'no second heal in a row');
  const p = s.units.filter((u) => u.team === 'player' && !u.isSymbol && u.alive); p[0].x = 4; p[0].z = 3; p[1].x = 5; p[1].z = 3; assert.equal(serve().need, 'shield'); assert.equal(b.status.ward.hp, ab.ward);
  b.status.stun = 'x'; assert.equal(serve().need, 'free'); assert.ok(!(b.status && b.status.stun));
  m.served = 'power'; delete b.status; b.hp = 1; s.goal.since = s.turnNumber; for (const u of p) { u.z = 9; } assert.equal(kingNeeds(s, m, b), 'power', 'he waits at the line: a heal would hold up the next phase');
});

test('without any damage phase 2 comes by itself, and losing Therma in any form is losing', () => {
  const s = start(); for (const u of s.units) if (u.team === 'player') u.hp = u.maxHp = 9999; for (let i = 0; i < 4 && !s.goal.phase; i++) next(s); assert.equal(s.goal.phase, 1);
  const h = her(s), b = boss(s); h.hp = 1; h.x = b.x; h.z = b.z + 1; for (const u of s.units) if (u !== h && u.x === h.x && u.z === h.z) { u.x = 9; u.z = 5; } s.turn = 'enemy'; s.ap = 9; performAttack(s, b, h, () => 0.99); assert.equal(s.winner, 'enemy'); assert.equal(s.winReason, 'escort');
});

test('Justin\'s two lines are in word for word; every speaker, scene and person exists; testers only', () => {
  const said = VALEN_BATTLE.scenes.flat().filter((q) => q && q.say).map((q) => q.say);
  assert.ok(said.some(([, t]) => t === 'Therma, are you okay?')); assert.ok(said.some(([w, t]) => w === 'Therma' && t === 'That doesn’t give you permission to act the way you’ve been acting.'));
  assert.ok(![...said, ...VALEN_BATTLE.last.steps.filter((q) => q.say).map((q) => q.say)].some(([w]) => /Cassius|Maiden/.test(w)), 'the undead royals have no lines yet');
  for (const sc of Object.values(VALEN_SCENES)) for (const l of sc) assert.ok(l.who === 'narrator' || VALEN_SPEAKERS[l.who], l.who);
  for (const st of VALEN_MISSION.steps) if (st.k === 'scene') assert.ok(VALEN_SCENES[st.id], st.id);
  assert.equal(CHAPTERS.valenWar.preview, true);
  const g = buildGrid(VALEN_ZONE), f = floodFrom(g, Math.floor(VALEN_ZONE.spawn.x), Math.floor(VALEN_ZONE.spawn.z)); assert.ok(f.has('17,7'));
});

test('played by the computer it ends one way or the other, always through all phases before a win', async () => {
  const { playAiTurn, heroUlt, stepOut } = await import('./helpers.mjs');
  for (let i = 0; i < 6; i++) { const rng = mulberry32(i), s = start({ seed: i }); for (let n = 0; !s.winner && n < 80; n++) { const t = s.turn; stepOut(s); heroUlt(s); playAiTurn(s, t, 'normal', rng); if (!s.winner) endTurn(s); } assert.ok(s.winner); if (s.winner === 'player') assert.equal(s.goal.phase, 2); }
});
