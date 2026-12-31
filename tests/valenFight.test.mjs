// v2.208 Therma vs. Valen: three phases that no amount of damage can skip, forms the story locks, the two who re-rise, the words.
import test from 'node:test'; import assert from 'node:assert/strict';
import { abilityTargets, attackTargets, hardBoss, medicSeen, wakeBones, createState, endTurn, performAttack, performAbility, phaseShift, phaseNow, phaseWaits, moodHeld, shieldBlocked, abilityBlocked, mulberry32, CONFIG, kingOf, kingNeeds, performRecall, performBones, bonesBlocked, fallenOf, callable, isBones, stunned, movableTiles, monstersLeft, previewDamage } from '../src/rules.js';
import { storyBattle, STORY_BATTLES } from '../src/storyBattles.js';
import { VALEN_BATTLE, VALEN_SCENES, VALEN_SPEAKERS, VALEN_ZONE, VALEN_MISSION } from '../src/valenFight.js';
import { grownFor } from '../src/storyPassive.js';
import { RECALL, BONES, worthCalling } from '../src/deadCall.js';
import { boneStep, planAction, winningBlow } from '../src/ai.js';
import { assertInvariants, applyAction } from './helpers.mjs';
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
  assert.equal(h.type, 'thermaIce'); assert.ok(h.formLeft >= LOCKED - 5); assert.ok(moodHeld(s, h)); assert.equal(phaseNow(s).music, 'warField'); assert.ok(e);
  for (let i = 0; i < 2 && s.goal.phase === 1; i++) { next(s); assert.notEqual(h.type, 'thermaMoods'); } assert.ok(shieldBlocked(s, h, 'small'));
  const before = s.units.filter((u) => u.team === 'player' && u.type.startsWith('war')).map((u) => { u.hp = u.maxHp; return u; });
  let f = null; for (let i = 0; i < 4 && !f; i++) { smash(s); f = phaseShift(s); if (!f && s.goal.phase < 2) { next(s); for (const u of before) u.hp = u.maxHp; } if (s.goal.phase === 2) break; }
  assert.equal(h.type, 'thermaFire'); assert.equal(phaseNow(s).music, 'warFlame');
  if (f) { assert.equal(f.hits.length, 2, 'two teammates'); for (const q of f.hits) { const u = s.units.find((o) => o.id === q.unitId); assert.ok(u.alive && u.hp >= 1); assert.notEqual(u, h); } }
});

// the fight at the start of phase 2, on Valen's turn, your people out of the way
function dark(more) {
  const s = start(more); smash(s); if (!phaseShift(s)) next(s); assert.equal(s.goal.phase, 1); for (const [i, u] of s.units.filter((q) => q.team === 'player').entries()) { u.x = i; u.z = 9; u.hp = u.maxHp = 9999; }
  const b = boss(s); b.x = 4; b.z = 3; s.turn = 'enemy'; s.ap = 9; return { s, b };
}

test('the two undead stand up with phase 2; his ULT brings back whoever fell within two turns, next to him, at half health', () => {
  const { s, b } = dark(), dead = s.units.filter((u) => u.type.startsWith('undead')); assert.equal(dead.length, 2); assert.ok(dead.every((u) => u.alive)); assert.ok(b.callAt > s.turnNumber, 'their rising was his ULT');
  const bones = performBones(s, b); assert.ok(bones); const sk = s.units.find((u) => u.id === bones.ids[0]);
  for (const u of [...dead, sk]) { u.x = 9; u.z = [0, 1, 2][[...dead, sk].indexOf(u)]; } const n = s.units.find((q) => q.type === 'warNadia'); s.turn = 'player'; CONFIG.monsters.warNadia.atk = 999; for (const u of [...dead, sk]) { n.x = 8; n.z = u.z; n.acted = null; n.attackedAt = null; s.ap = 9; s.board[u.z][8] = 'Plains'; assert.ok(performAttack(s, n, u, () => 0.99)); assert.ok(!u.alive); } CONFIG.monsters.warNadia.atk = 29; n.x = 9; n.z = 9; endTurn(s);   // they fell in your turn
  assert.ok([...dead, sk].every((u) => u.fell === RECALL.turns)); assert.equal(performRecall(s, b), null, 'his ULT still rests'); b.callAt = 0;
  assert.deepEqual(fallenOf(s, 'enemy').map(isBones), [false, false, true], 'people first'); const e = performRecall(s, b); assert.equal(e.ids.length, 3, 'skeletons too');
  for (const u of dead) { assert.equal(u.hp, Math.ceil(u.maxHp * RECALL.health)); assert.ok(Math.max(Math.abs(u.x - b.x), Math.abs(u.z - b.z)) <= RECALL.reach); assert.ok(stunned(s, u), 'acts from the next turn on'); } assert.equal(sk.hp, sk.maxHp); assertInvariants(s);
  dead[0].hp = 0; dead[0].alive = false; dead[0].downed = true; dead[0].fell = RECALL.turns; b.callAt = 0; assert.ok(callable(s, dead[0])); endTurn(s); endTurn(s); assert.equal(dead[0].fell, 1, 'the last chance'); assert.ok(callable(s, dead[0]));
  endTurn(s); assert.ok(!dead[0].fell && !callable(s, dead[0]), 'gone for good'); s.turn = 'enemy'; assert.equal(performRecall(s, b), null); assert.ok(worthCalling([{ type: 'undeadMaiden', fell: 1 }], isBones) && !worthCalling([{ type: 'undeadMaiden', fell: 2 }], isBones));
});

test('it works for either side: a whole team that fell stands up again next to him', () => {
  const s = createState({ seed: 1, map: 'classic', teams: { player: ['ironKnight', 'flameDragon', 'forestGolem', 'seaSerpent', 'shadowFiend'] } }), v = s.units.find((u) => u.team === 'player' && u.type === 'ironKnight');
  v.type = 'valenBoss'; v.x = 3; v.z = 4; s.turn = 'enemy'; const team = s.units.filter((u) => u.team === 'player' && u !== v && !u.isSymbol && u.type !== 'symbol'); assert.equal(team.length, 4);
  for (const u of team) { u.hp = 0; u.alive = false; u.burn = { turns: 2, dmg: 5 }; } endTurn(s); assert.equal(s.turn, 'player'); const e = performRecall(s, v); assert.ok(e); assert.equal(e.ids.length, 4); assert.ok(team.every((u) => u.alive && !u.burn && !u.fell)); assertInvariants(s);
  const enemy = s.units.find((u) => u.team === 'enemy' && u.type !== 'symbol'); enemy.hp = 0; enemy.alive = false; endTurn(s); assert.equal(enemy.fell, undefined, 'the other side has nobody who calls');
});

test('skeletons: two at most, move and hit by themselves for no AP, break in one hit, and are nobody left standing', () => {
  const { s, b } = dark(); assert.ok(performBones(s, b)); assert.equal(s.ap, 9 - BONES.cost); assert.equal(bonesBlocked(s, b), 'rest'); s.turnNumber += BONES.every; assert.ok(performBones(s, b)); s.turnNumber += BONES.every; assert.equal(bonesBlocked(s, b), 'max');
  const sk = s.units.filter(isBones), k = sk[0]; assert.ok(sk.every((u) => u.free.move && u.free.attack), 'they go right away'); for (const u of sk) delete u.free; assert.equal(movableTiles(s, k).length, 0, 'nobody steers them'); const foe = s.units.find((u) => u.type === 'warNadia'); s.turn = 'player'; endTurn(s); assert.ok(k.free);
  foe.x = k.x; foe.z = k.z + 3; for (const u of s.units) if (u !== foe && u.x === foe.x && u.z === foe.z) { u.x = 9; u.z = 5; } for (let z = k.z; z <= foe.z; z++) s.board[z][k.x] = 'Plains'; s.ap = 0; const hp = s.units.filter((u) => u.team === 'player').reduce((n, u) => n + u.hp, 0);
  let a, n = 0; while ((a = boneStep(s, 'enemy')) && n++ < 12) applyAction(s, a, () => 0.99); assert.ok(n > 1 && n < 9, n + ' steps'); assert.equal(s.ap, 0); assert.ok(s.units.filter((u) => u.team === 'player').reduce((m, u) => m + u.hp, 0) < hp, 'somebody got hit');
  assert.equal(monstersLeft(s, 'enemy'), 3, 'Valen and the two royals'); const weak = Math.min(...['warSora', 'warKwame', 'warNadia', 'thermaIce'].map((t) => previewDamage(s, s.units.find((u) => u.type === t) || foe, k).normal)); assert.ok(weak >= k.maxHp, 'one hit: ' + weak);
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

test('skeletons walk and hit for no AP, summoning one is 1 AP, in the boss fight and with the playable Valen: whole fights, every step checked', () => {
  let steps = 0;
  for (let i = 0; i < 24; i++) {
    const rng = mulberry32(300 + i), s = i % 2 ? createState({ seed: i, ...storyBattle('valen') }) : createState({ seed: i, squad: 5, teams: { player: ['valen', 'firstMaiden', 'cassius', 'ironKnight'], enemy: ['valen', 'flameDragon', 'ironKnight', 'forestGolem'] }, commanders: { player: 'kael', enemy: 'cleo' }, map: ['classic', 'khemet', 'ashford', 'azurea'][(i / 2) % 4] });
    const isB = (id) => { const u = s.units.find((q) => q.id === id); return !!u && u.type === 'boneSoldier'; };
    for (let t = 0; t < 60 && !s.winner; t++) {
      const who = s.turn, did = {};
      const go = (a) => {
        const id = a.attackerId || a.unitId, ap = s.ap, raise = a.type === 'bones' || (a.type === 'ability' && s.units.find((q) => q.id === id).type === 'valen');
        if (isB(id)) { did[id + a.type] = (did[id + a.type] || 0) + 1; assert.ok(did[id + a.type] === 1, 'one walk and one hit a turn'); steps++; }
        const done = applyAction(s, a, rng); if ((isB(id) || raise) && !s.winner) assert.equal(s.ap, ap - (raise ? 1 : 0), a.type); return done;
      };
      for (let g = 0; g < 70 && !s.winner && s.turn === who; g++) if (!go(planAction(s, who, 'normal', rng))) break;
      if (!s.winner && who === 'player' && wakeBones(s, 'player')) for (let a, n = 0; !s.winner && n++ < 24 && (a = boneStep(s, 'player'));) go(a);
      assertInvariants(s); if (!s.winner) endTurn(s);
    }
  }
  assert.ok(steps > 100, steps + ' steps');
});
test('a hard boss notices who heals; other fights never do', () => {
  const s = createState({ seed: 3, ...storyBattle('valen') }), by = (t) => s.units.find((u) => u.type === t), sora = by('warSora'), kwame = by('warKwame');
  assert.ok(hardBoss(s)); assert.equal(medicSeen(s), null); s.ap = 9; Object.assign(sora, { x: 4, z: 7 }); Object.assign(kwame, { x: 5, z: 7 }); for (const u of s.units) if (u !== sora && u !== kwame && u.x > 3 && u.x < 6 && u.z === 7) u.x = 1;
  kwame.hp -= 60; const [a] = performAbility(s, sora, 5, 7); assert.equal(a.noticed, undefined, 'once is not enough'); const [b] = performAbility(s, sora, 5, 7); assert.equal(b.noticed, sora.id); assert.equal(medicSeen(s), sora);
  sora.alive = false; assert.equal(medicSeen(s), null);
  const o = createState({ seed: 1, teams: { player: ['trayServant', 'ironKnight', 'flameDragon', 'seaSerpent', 'shadowFiend'] } }); o.units.find((u) => u.type === 'trayServant').mended = 200; assert.ok(!hardBoss(o)); assert.equal(medicSeen(o), null);
  assert.deepEqual(Object.keys(STORY_BATTLES).filter((id) => hardBoss(createState({ seed: 1, ...storyBattle(id) }))).sort(), ['beak', 'facboss', 'serpent', 'valen']);
});

test('two blows that together win the fight are never split: Therma or the commander, whoever can fall this turn (v2.220)', () => {
  for (const who of ['therma', 'symbol']) {
    const s = createState({ seed: 3, ...storyBattle('valen') }), b = boss(s), t = who === 'therma' ? her(s) : s.units.find((u) => u.team === 'player' && u.type === 'symbol'), sora = s.units.find((u) => u.type === 'warSora');
    s.board = s.board.map((r) => r.map(() => 'Plains')); let i = 0; for (const u of s.units) { u.x = i++ % 10; u.z = 9; }
    Object.assign(b, { x: 4, z: 3 }); Object.assign(t, { x: 5, z: 6 }); Object.assign(sora, { x: 3, z: 3, hp: 1, mended: 99 });   // the hurt healer right next to him is the bait
    s.turn = 'enemy'; s.ap = 6; const hit = previewDamage(s, b, t).normal; t.hp = Math.ceil(hit * 1.5);
    for (let n = 0; n < 8 && !s.winner; n++) if (!applyAction(s, planAction(s, 'enemy', 'normal', () => 0.5), () => 0.5)) break;
    assert.equal(s.winner, 'enemy', who);
    t.alive = true; s.winner = null; t.hp = t.maxHp; b.acted = b.attackedAt = null; s.ap = 6; assert.equal(winningBlow(s, 'enemy'), null, 'no win in it, no chasing');
  }
});

test('Sora can heal herself, here and in Therma\'s prologue; the other healers with that skill can\'t (v2.221)', () => {
  const s = createState({ seed: 3, ...storyBattle('valen') }), a = s.units.find((u) => u.type === 'warSora'); s.ap = 8; a.hp = 50;
  assert.ok(abilityTargets(s, a).some((t) => t.unitId === a.id)); assert.ok(performAbility(s, a, a.x, a.z)); assert.equal(a.hp, 70); assert.equal(s.ap, 7); assert.ok(!a.mended, 'healing herself is not what the boss hunts');
  assert.ok(CONFIG.monsters.rescueSora.ability.self); assert.ok(!CONFIG.monsters.trayServant.ability.self);
});

test('Sora hits from two tiles away, her heal still needs her next to them (v2.222)', () => {
  const s = createState({ seed: 3, ...storyBattle('valen') }), a = s.units.find((u) => u.type === 'warSora'), b = boss(s), k = s.units.find((u) => u.type === 'warKwame');
  for (const t of ['warSora', 'rescueSora']) { assert.equal(CONFIG.monsters[t].range, 2); assert.equal(CONFIG.monsters[t].ability.range, 1); }
  for (const u of s.units) if (![a, b, k].includes(u) && u.type !== 'symbol') u.alive = false;
  s.board = s.board.map((r) => r.map(() => 'Plains')); a.x = 4; a.z = 4; b.x = 6; b.z = 4; k.x = 2; k.z = 4; k.hp = 40; a.hp = a.maxHp;
  assert.ok(attackTargets(s, a).some((f) => f.id === b.id)); assert.ok(!abilityTargets(s, a).some((t) => t.unitId === k.id));
});

test('the Cassius of this fight has Arrow Reign, for free, with lower numbers of his own; if it takes Therma down the fight is lost (v2.260)', () => {
  const c = CONFIG.monsters.undeadCassius; assert.equal(c.ability.id, 'arrowReign'); assert.equal(c.ability.cost, 0); assert.ok(c.ability.dmg === 24 && c.ability.every === 3);
  assert.ok(c.hp < 58 && c.atk < 17 && c.def < 13);
  const s = start(); let guard = 0; while ((s.goal.phase || 0) < 1 && guard++ < 8) { for (const u of s.units) if (u.team === 'player') u.hp = u.maxHp; next(s); phaseShift(s); }
  const k = s.units.find((u) => u.type === 'undeadCassius'), t = her(s), sora = s.units.find((u) => u.type === 'warSora'); s.board = s.board.map((r) => r.map(() => 'Plains'));
  let i = 0; for (const u of s.units) { u.x = i++ % 10; u.z = 9; } Object.assign(k, { x: 2, z: 2 }); Object.assign(t, { x: 5, z: 5 }); Object.assign(sora, { x: 6, z: 5 }); delete s.rain; delete k.reignAt; delete k.abilityUsed;
  s.turn = 'enemy'; s.ap = 5; for (let n = 0; n < 30 && !s.rain; n++) { const a = planAction(s, 'enemy', 'normal', () => 0.5); if (!applyAction(s, a, () => 0.5) || s.turn !== 'enemy') break; }
  assert.ok(s.rain && s.rain.length === 1, 'the computer uses it although Valen eats the AP'); assert.ok(s.rain[0].tiles.length === 9);
  s.turn = 'player'; Object.assign(t, { x: s.rain[0].x, z: s.rain[0].z, hp: 5 }); const ev = [].concat(endTurn(s)); assert.ok(ev.some((e) => e && e.type === 'rain')); assert.equal(s.winner, 'enemy'); assert.equal(s.winReason, 'escort');
});
