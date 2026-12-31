// Capsule Coliseum — pure game rules.
import { modFor, isEmptyMod } from './cards.js';
import { NEW_MONSTERS, NEW_MONSTERS_CONFIG, NEW_SPECIAL_KINDS, RARE_MONSTERS } from './newMonstersData.js';
import { ENFORCER, slamTargetTiles, resolveLockdownSlam, setGridSize as setGiantGrid } from './giantMonstersData.js';
import { setGridSize as setNewGrid } from './newMonstersData.js';
import { ARENAS } from './arenas.js';
import { COMMANDERS, CMD, ULT_GAIN } from './commanders.js';
import { isDrop, dropUlt } from './ultDrops.js';
import { HUMANS_CONFIG, NEUTRAL, DEVOTEES, ORPHANS } from './humansData.js';
import { WALL_CONFIG, wallLine, cageRing } from './wallMonsterData.js';
import { MONSTER_ULTS, ULT_RULE, monsterUltOf, ultById } from './monsterUlts.js';
import { FIELD, FIELD_UNITS, ADVISORS, fieldUlt } from './fieldCommanders.js';
import { pickCracks, landFrom } from './crumble.js';
import { VENTS, ventState } from './vents.js';
import { diveIn, diveSpot, archerSpot, pickArcherSpot } from './serpentTricks.js';
import { SERPENT, ARCHERS } from './serpentTuning.js';
import { nextTell, follows, followTell } from './bossTells.js';
import { isDodge, dodgeReady, dodger } from './dodgeGoal.js';
import { STORY_UNITS } from './storyUnits.js';
import { SOOTHE } from './rafiRoad.js';
import { FIRE } from './fireTherma.js';
import { mendArea } from './artNurse.js';
import { rains, rainArea } from './arrowReign.js';
import { ICE } from './iceTherma.js';
import { MOOD, LOCKED, SHIELD, shieldSize, shieldTiles } from './thermaMoods.js';
import { GLASSES, GLASSES_FREE, hushOf, fireOf, stillOf, glassesMult } from './glasses.js';
import { PAIR } from './sphinxBull.js';
import { RIO } from './rio.js';
import { HITS, HIT_WORD, hitsOf, hitText, shareOf, STREAK } from './multiHit.js';
import { setupWin, objectiveTurn, winModeOf } from './objectives.js';
import { SAFE, subBlocked } from './safeZone.js';
import { DOME, DOMES_CONFIG, DOME_KINDS, isDome, domesOf, domeIn, domeAt, domeBetween, sealed, underDome, domeSpot, domeTiles, stackBonus, addStack } from './domes.js';
import { RECALL, BONES } from './deadCall.js';
import { HERO_ULTS2, HALT, crossDamage, personOf } from './heroes.js';
import { STRING, stringsOf, stringsBy, tiedPair, endOf, spotOf } from './stringLoop.js';
import { noteCamp, watchCamps } from './campWatch.js';
import { CUT, cutsWith, LAST_CALL_AGAIN, RAGE, ARC, arcLanes } from './rage.js';
export { MONSTER_ULTS, ULT_RULE, monsterUltOf, ultById };
// No DOM and no Three.js in here, so everything can be unit-tested in Node.
// Stats, formulas and costs are carried over unchanged from the original game.

const DIAG2 = [[2,2],[2,-2],[-2,2],[-2,-2]];

export const CONFIG = {
  boardSize: 8,
  startingAP: 6,
  attackCost: 2,
  moveApCap: 2,
  hoverTurns: 2,          // v2.203: a flyer still over water at the end of its team's 2nd turn in a row has to land and is Tired (no walking on its next turn)
  flyOverCost: 2,         // flyers pay this (Move used) to pass over water / crates / gaps, like a walker in forest. Trees cost them 1.          // v2.12: one move never costs more than 2 AP, so a high Move stat is worth having
  lavaDamage: 5,
  critMultiplier: 1.55,
  turnLimit: 60,
  terrain: {
    Plains: { move: 1, color: 0x6f936e },
    Forest: { move: 2, color: 0x285d48 },
    Lava: { move: 1, color: 0x9d4930 },
    Water: { move: 1, color: 0x285f91, impassableTo: ['Fire', 'Light', 'Dark', 'Wood', 'Neutral'] },
    // v2.11 arena terrain. Obstacles can't be entered; tall ones also block line of sight and can't be hopped.
    Pillar: { move: Infinity, color: 0x5a4a3a, obstacle: true, tall: true },
    Crate: { move: Infinity, color: 0x6f936e, obstacle: true, short: true },
    Void: { move: Infinity, color: 0x000000, gap: true },
    Ice: { move: 1, color: 0x9cc8e6, ice: true },
    Steam: { move: Infinity, color: 0x6f936e, obstacle: true, tall: true }   // a vent that is blowing (vents.js): Plains again a round later
  },
  elements: {
    Fire: { strong: ['Wood'], weak: ['Water'], color: 0xff633d },
    Wood: { strong: ['Water'], weak: ['Fire'], pierce: ['Water'], color: 0x72c77c },   // Root Breaker: ignores half a Water target's DEF
    Water: { strong: ['Fire'], weak: ['Wood'], color: 0x55b9f2 },
    Light: { strong: ['Dark'], weak: ['Dark'], color: 0xffdf8a },
    Dark: { strong: ['Light'], weak: ['Light'], color: 0xa98aff },
    // v2.19 Quota humans: gear and tech, no element edge either way (shown with a cog, not an element icon).
    Neutral: { strong: [], weak: [], color: 0xb8c2cc, gear: true }
  },
  monsters: {
    // Abilities (`ability`) are not movement: self buffs, support, debuffs, heavy attacks. Some monsters have none
    // and simply carry better stats. Only the two assassins keep a movement `special`.
    flameDragon: { flying: true, name: 'Flame Dragon', element: 'Fire', hp: 90, atk: 26, def: 13, move: 3, range: 2, crit: 0.08, model: 'dragon', role: 'Ranged striker', trait: 'No ability — top-tier ATK, hits from 2 tiles away. Flies over water, trees and low walls, and can stop over water for 1 turn. +20% ATK on lava, immune to lava.' },
    ironKnight: { movement: 'march', oneMove: true, oneAttack: true, name: 'Iron Knight', element: 'Light', hp: 112, atk: 22, def: 25, move: 2, range: 1, crit: 0.04, counter: 0.8, model: 'knight', role: 'Bulwark', trait: 'The only monster that counterattacks (80% damage). Heavy armor: moves once and attacks once per turn.', ability: { id: 'fortify', name: 'Fortify', kind: 'self', cost: 2, defMult: 1.6, desc: '+60% DEF until your next turn, but it cannot move. Counters still hit.' } },
    seaSerpent: { movement: 'stride', name: 'Sea Serpent', element: 'Water', hp: 102, atk: 24, def: 19, move: 3, range: 1, crit: 0.07, model: 'serpent', waterWalk: true, role: 'Skirmisher', trait: 'No ability — solid all-round stats, crosses water, +20% DEF in water.' },
    shadowFiend: { movement: 'stride', name: 'Shadow Fiend', element: 'Dark', hp: 70, atk: 26, def: 9, move: 4, range: 1, crit: 0.28, model: 'fiend', role: 'Assassin', trait: 'Fast, fragile, 28% critical chance.', special: { name: 'Shadow Step', kind: 'leap', offsets: DIAG2, cost: 2, desc: 'Skips diagonally over a block, landing 2 tiles away.' } },
    forestGolem: { movement: 'hop', name: 'Forest Golem', element: 'Wood', hp: 125, atk: 19, def: 24, move: 2, range: 1, crit: 0.03, model: 'golem', forestHeal: 10, role: 'Healer Tank', trait: '+20% DEF in forest and heals 10 HP when entering one. Root Breaker: ignores half the DEF of Water monsters.', ability: { id: 'regrowth', name: 'Regrowth', kind: 'self', cost: 2, heal: 15, desc: 'Heals every adjacent ally (Symbol too) for 15 HP.' } },
    symbol: { name: 'Symbol', element: 'Light', hp: 125, atk: 0, def: 20, move: 1, range: 0, crit: 0, model: 'symbol', isSymbol: true, role: 'King piece', trait: 'Destroy the enemy Symbol, or all of their monsters, to win. It cannot attack.' }
  }
};

// The 5 newer capsules (Valkyrie, Wraith, Pyroclast, Tidewarden, Briarbow) live in newMonstersData.js.
Object.assign(CONFIG.monsters, NEW_MONSTERS_CONFIG);
// Colossus units (giantMonstersData.js): cover several tiles and take several Edit Team slots.
CONFIG.monsters.enforcer = {
  name: ENFORCER.name, element: ENFORCER.element, hp: ENFORCER.hp, atk: ENFORCER.atk, def: ENFORCER.def,
  move: ENFORCER.move, range: ENFORCER.range, crit: ENFORCER.crit, model: 'enforcer', role: 'Colossus',
  footprint: { ...ENFORCER.footprint }, squadCost: ENFORCER.squadCost,
  trait: 'Covers 2 tiles and takes 2 team slots. Hits anything touching either half.',
  ability: { id: 'slam', name: 'Lockdown Slam', kind: 'slam', cost: ENFORCER.ability.cost, power: ENFORCER.ability.power, crashBonus: ENFORCER.ability.crashBonus,
    desc: 'Slams the 2 tiles on one side: heavy damage and knocks enemies back 1 tile. +2 damage if they crash into an edge, water or a unit.' }
};
// v2.19 Quota humans (humansData.js) + the Scrapper's barricade prop.
Object.assign(CONFIG.monsters, HUMANS_CONFIG);
// v2.31 Rimeback, the wall builder, + its Glacier Wall blocks (wallMonsterData.js).
Object.assign(CONFIG.monsters, WALL_CONFIG);
// v2.33 Cleo's West Side devotees (humansData.js DEVOTEES): Neutral humans from Khemet.
Object.assign(CONFIG.monsters, DEVOTEES);
// v2.41 Orphan Man's cellar squad (humansData.js ORPHANS).
Object.assign(CONFIG.monsters, ORPHANS);
// The commander's domes: props of 3x3 tiles that people stand under (domes.js).
Object.assign(CONFIG.monsters, DOMES_CONFIG);
// v2.9 classes. Skill lives on the monster, not in a setting: Golem guards on its own, Tidewarden and the
// Enforcer parry on a tap (enemy turn), Rangers time a green bar (player turn). Melee attacks stay instant.
export const CLASS_INFO = {
  defender: { label: 'DEFENDER', icon: '🛡', color: '#7fb8ff' },
  ranger: { label: 'RANGER', icon: '🏹', color: '#8df0a7' },
  melee: { label: 'MELEE', icon: '⚔', color: '#ffb36b' }
};
export const PARRY = { autoGuard: 0.2, perfect: 0.4 };          // damage cut: auto guard 20%, perfect parry 40%
export const AIM_BONUS = { miss: 0, green: 2, gold: 3 };          // default ranger profile (v2.9 numbers)
// v2.10 ranger profiles. acc (0-1): wider green zone, nearer the centre. miss: damage multiplier on a missed
// shot (1 = a miss doesn't matter). green/gold: flat bonus. Briarbow has great range + hop, so it is punished for
// missing and only lightly rewarded; Pyroclast/Solarion don't care about misses.
const AIM = {
  briarbow: { acc: 0.75, miss: 0.8, green: 1, gold: 2 },
  valkyrie: { acc: 0.65, miss: 0.9, green: 2, gold: 3 },
  pyroclast: { acc: 0.4, miss: 1, green: 2, gold: 3 },
  solarion: { acc: 0.5, miss: 1, green: 1, gold: 2 },
  bountyHunter: { acc: 0.6, miss: 0.85, green: 2, gold: 3 },
  veiledSpy: { acc: 0.6, miss: 0.85, green: 1, gold: 2 },
  ezra: { acc: 0.7, miss: 0.85, green: 2, gold: 3 }
};
const CLASSES = {
  forestGolem: { unitClass: 'defender', parryType: 'auto', skillTag: 'AUTO GUARD' },
  tidewarden: { unitClass: 'defender', parryType: 'timed', skillTag: 'TIMED PARRY', counterStrike: 2, parries: 2 },
  enforcer: { unitClass: 'defender', parryType: 'timed', skillTag: 'TIMED PARRY', counterStrike: 3, guardFallback: 0.15, parries: 1 },
  briarbow: { unitClass: 'ranger', skillTag: 'TIMING SHOT', aim: AIM.briarbow },
  pyroclast: { unitClass: 'ranger', skillTag: 'TIMING SHOT', aim: AIM.pyroclast },
  valkyrie: { unitClass: 'ranger', skillTag: 'DUCK SHOOT', aim: AIM.valkyrie, shot: 'duck' },
  solarion: { unitClass: 'ranger', skillTag: 'TIMING SHOT', aim: AIM.solarion },
  bountyHunter: { unitClass: 'ranger', skillTag: 'DUCK SHOOT', aim: AIM.bountyHunter, shot: 'duck' },
  veiledSpy: { unitClass: 'ranger', skillTag: 'WEAK SPOT', aim: AIM.veiledSpy, shot: 'reticle' },
  ezra: { unitClass: 'ranger', skillTag: 'LOCK-ON', aim: AIM.ezra, shot: 'ring' }
};
// Shot minigames live in shots.js (pure): styles, plans, judges. Re-exported here for older imports.
export { aimZone, SHOT_STYLES, shotStyle, shotPlan, duckPlan, duckResult } from './shots.js';
// Parries left this enemy turn for a timed-parry defender (0 for everyone else).
export function parriesLeft(u) {
  const c = CONFIG.monsters[u.type];
  if (!c || c.parryType !== 'timed') return 0;
  return Math.max(0, (c.parries || 1) - (u.parryUsed || 0));
}
for (const [t, c] of Object.entries(CONFIG.monsters)) {
  if (c.isSymbol || c.isProp) continue;
  Object.assign(c, { unitClass: 'melee', parryType: null, skillTag: 'STANDARD' }, CLASSES[t] || {});
}
// The computer parries by chance (Justin 2026-12-24: "they should go off stat percentage / difficulty"): the defender's DEF
// against the attacker's ATK, scaled by the difficulty. `state.cpu` = {enemy: 'hard'}: the sides that parry this way.
export const CPU_PARRY = { easy: 0.5, normal: 1, hard: 1.4, max: 0.85 };
export function parryChance(state, a, d) {
  const k = state.cpu && CPU_PARRY[state.cpu[d.team]]; if (!k || d.frozen || parriesLeft(d) <= 0) return 0;
  const atk = cfgOf(a).atk, def = cfgOf(d).def; return Math.min(CPU_PARRY.max, k * def / (def + atk));
}
// Fraction of damage that gets through on a defender's main hit. parry: 'perfect' | 'miss' (default = no tap).
export function guardFactor(defType, parry = 'miss') {
  const c = CONFIG.monsters[defType];
  if (!c || c.unitClass !== 'defender') return 1;
  if (c.parryType === 'auto') return 1 - PARRY.autoGuard;
  if (parry === 'perfect') return 1 - PARRY.perfect;
  return 1 - (c.guardFallback || 0);
}
export const guarded = (dmg, f) => (f >= 1 ? dmg : Math.max(1, Math.floor(dmg * f)));
export const ORIGINAL_TEAM = ['flameDragon', 'ironKnight', 'seaSerpent', 'shadowFiend', 'forestGolem'];
// Every playable monster (all but the Symbol), originals first.
export const ROSTER = Object.keys(CONFIG.monsters).filter((t) => !CONFIG.monsters[t].isSymbol && !CONFIG.monsters[t].isProp);
// v2.41 field commanders (fieldCommanders.js): unit types that only appear when a commander takes the field (not in ROSTER).
Object.assign(CONFIG.monsters, FIELD_UNITS);
// v2.64 story mission units (storyUnits.js): outside the ROSTER unless `roster: true`.
Object.assign(CONFIG.monsters, STORY_UNITS);
for (const [t, n] of Object.entries(HITS)) { const c = CONFIG.monsters[t]; c.trait += ' ' + hitText(t); if (!c.skillTag || c.skillTag === 'STANDARD') c.skillTag = HIT_WORD[n]; }   // v2.205
ROSTER.push(...Object.keys(STORY_UNITS).filter((t) => STORY_UNITS[t].roster && !STORY_UNITS[t].tester));   // young Kael is also a normal capsule
// Unreleased capsules (`tester: true`): main.js opens them for testers.
export function openTesterUnits() { for (const t of Object.keys(STORY_UNITS)) if (STORY_UNITS[t].tester && !ROSTER.includes(t)) ROSTER.push(t); }
// A field commander's team: the commander (2 slots) + the first 3 slots' worth of the saved team (not the advisor).
export function fieldTeam(cmd, types, adv = null, size = TEAM_SIZE) {
  const f = FIELD[cmd]; if (!f) return null;
  const out = []; let n = squadCost(f.type);
  for (const t of (isValidTeam(types, size) ? types : defaultTeam(size))) if (t !== adv && !(ADVISORS[adv] && ADVISORS[adv].unit === t) && n + squadCost(t) <= size) { out.push(t); n += squadCost(t); }
  if (!out.length) return null;   // a field commander needs at least one other piece (2v2 and smaller keep them home)
  out.push(f.type);   // he spawns last, a row up, with room to move
  return n === size ? out : null;
}
const validField = (cmd, f) => !!(f && FIELD[cmd] && FIELD[cmd].advisors.includes(f.advisor));
export const isPropType = (type) => !!(CONFIG.monsters[type] && CONFIG.monsters[type].isProp);
export const isProp = (u) => !!u && isPropType(u.type);
export { NEUTRAL };
export const TEAM_SIZE = 5;   // team SLOTS: a Colossus takes 2
// v2.47 any-size squads (Skirmish SQUAD SIZE): 1v1 up to 8v8. AP per turn scales so each piece acts about as
// often as in 5v5 (tuned with tools/squad-sim.mjs). The Symbol / Commander never takes a slot.
export const SQUAD_MIN = 1, SQUAD_MAX = 8;
// Two actions (Justin 2026-12-24, every mode): a character gets two actions per turn, and an attack or a skill is one of
// them, in any order. After the second one it is stuck where it stands and done, unless its own text says otherwise:
//   ability `quick`  the skill doesn't use up an action (Contraband Stim)
//   ability `once`   only once per turn (all others may be used twice; which ones and why: tools/once-sim.mjs)
//   cfg `actions`    its own number of actions (Infinity = only the AP counts: the harbor serpent, alone against four)
// What a skill or a ULT hands out for free still works (Hit & Run's walk, Last Call after a KO, Masterstroke).
// createState `actions: 0` switches the rule off (only to compare in simulations).
export const ACTIONS = 2;
// Big turns: more AP for both sides. ap = times the normal AP, calm = round 1 still has the normal AP (`state.calm`),
// first = a shield for whoever goes first.
// createState `bigTurns` (true or an object) sets `state.big`; the Normal and Hard computer then think a whole turn ahead (foresight.js).
export const BIG_TURNS = { ap: 2, calm: false };
// What the circle mode plays with: double AP, 1.5x from 7v7 on (too many people fell before their first turn), a normal first round.
export const bigTurnsFor = (size) => ({ ap: size >= 7 ? 1.5 : 2, calm: true });
export const SQUAD_AP = { 1: 3, 2: 4, 3: 4, 4: 5, 5: 6, 6: 7, 7: 8, 8: 9 };
export const squadOk = (n) => Number.isInteger(n) && n >= SQUAD_MIN && n <= SQUAD_MAX;
export const squadCost = (type) => (CONFIG.monsters[type] && CONFIG.monsters[type].squadCost) || 1;
export const teamSlots = (types) => (types || []).reduce((n, t) => n + squadCost(t), 0);
export const isGiantType = (type) => !!(CONFIG.monsters[type] && CONFIG.monsters[type].footprint);
export const RARE = RARE_MONSTERS.slice(); // unlocked by clearing the ladder

// Live board size (8 to 12). Every state carries its own board; useBoard(state) re-syncs SIZE (and the
// helper modules' grid size) whenever a state of another size comes in. ES live bindings keep importers current.
export let SIZE = CONFIG.boardSize;
export function setBoardSize(n) { if (n === SIZE) return; SIZE = n; setGiantGrid(n); setNewGrid(n); }
export const useBoard = (s) => { if (s && s.board && s.board.length !== SIZE) setBoardSize(s.board.length); };
export const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const DIAGS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

/* ------------------------------ board ------------------------------ */

// board[z][x]. . plains  F forest  L lava  ~ water. 180-degree symmetric, spawn zones are plains.
export const CLASSIC_MAP = [
  '.F.~....',
  '..F.L...',
  '~....F..',
  '.L.F.~..',
  '..~.F.L.',
  '..F....~',
  '...L.F..',
  '....~.F.'
];
const GLYPH = { '.': 'Plains', F: 'Forest', L: 'Lava', '~': 'Water', P: 'Pillar', C: 'Crate', _: 'Void', I: 'Ice' };
export const parseMap = (rows) => rows.map((r) => [...r].map((c) => GLYPH[c]));

// Spawn tiles for an N x N board: player in the bottom-left corner, enemy mirrored in the top-right.
// inset = how many tiles the home corner is moved in from the edge (arena.inset: big maps, so nobody walks for ages);
// [across, up] when they differ (a board that is longer than wide leaves gaps at its sides).
const insets = (d) => (Array.isArray(d) ? d : [d, d]);
export function spawnTable(n = 8, inset = 0) {
  const [ix, iz] = insets(inset);
  const p = [['symbol', 0, n - 1], ['flameDragon', 1, n - 1], ['ironKnight', 0, n - 2], ['seaSerpent', 2, n - 1], ['shadowFiend', 1, n - 2], ['forestGolem', 2, n - 2]].map(([t, x, z]) => [t, x + ix, z - iz]);
  return { player: p, enemy: p.map(([t, x, z]) => [t, n - 1 - x, n - 1 - z]) };
}
export const SPAWNS = spawnTable(8);

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const inHomeZone = (x, z) => (z >= 6 && x <= 2) || (z <= 1 && x >= 5);

// Can a ground unit that cannot swim (e.g. Fire) walk from the player Symbol to the enemy Symbol,
// and from there to every spawn tile?
export function isBoardFair(board, { maxWater = 10, maxLava = 8 } = {}) {
  const n = board.length;
  const seen = new Set(['0,' + (n - 1)]);
  const queue = [[0, n - 1]];
  while (queue.length) {
    const [x, z] = queue.shift();
    for (const [dx, dz] of DIRS) {
      const nx = x + dx, nz = z + dz, k = nx + ',' + nz;
      if (nx < 0 || nz < 0 || nx >= n || nz >= n || seen.has(k) || board[nz][nx] === 'Water' || !Number.isFinite(CONFIG.terrain[board[nz][nx]].move)) continue;
      seen.add(k); queue.push([nx, nz]);
    }
  }
  for (const side of Object.values(spawnTable(n))) for (const [, x, z] of side) if (!seen.has(x + ',' + z)) return false;
  let water = 0, lava = 0;
  for (const row of board) for (const t of row) { if (t === 'Water') water++; if (t === 'Lava') lava++; }
  return water <= maxWater && lava <= maxLava;
}

// Random battlefield, mirrored by 180 degrees so neither side gets an edge.
export function generateBoard(seed) {
  const SIZE = 8;   // random battlefields are always 8x8
  for (let attempt = 0; attempt < 300; attempt++) {
    const rng = mulberry32((seed * 7919 + attempt * 104729 + 17) | 0);
    const board = Array.from({ length: SIZE }, () => Array(SIZE).fill('Plains'));
    for (let z = 0; z < SIZE / 2; z++) {
      for (let x = 0; x < SIZE; x++) {
        if (inHomeZone(x, z)) continue;
        const r = rng();
        const t = r < 0.17 ? 'Forest' : r < 0.27 ? 'Lava' : r < 0.39 ? 'Water' : 'Plains';
        board[z][x] = t; board[SIZE - 1 - z][SIZE - 1 - x] = t;
      }
    }
    if (isBoardFair(board)) return board;
  }
  return parseMap(CLASSIC_MAP);
}

/* ------------------------------ state ------------------------------ */

// v2.64 story spawns: [type, x, z] for the Symbol + story.teams[team]. `story.places[team]` = tiles in that order
// (Symbol first); without it the usual corner slots.
function storySpawns(team, story, n, board) {
  const types = (story.teams[team] || []).filter((t) => CONFIG.monsters[t]), at = story.places && story.places[team];
  if (!at) return spawnsFor(team, types, n, board);
  return [...(story.noSymbol && story.noSymbol.includes(team) ? [] : ['symbol']), ...types].slice(0, at.length).map((t, i) => [t, at[i][0], at[i][1]]);
}
// v2.64 mission goals (state.goal, set by story fights only; every other fight has none and plays as before):
//   { kind: 'survive', turns: 5 }                          still standing after round 5 = you win
//   { kind: 'reach', who: 'fieldOrphan', tiles: [[x, z]] } that piece reaches a tile = you win; it falls = you lose
//   { kind: 'beat', who: 'keyWarden' }                      that enemy falls = you win (its Symbol still counts too)
//   { kind: 'hold', ... }                                    holdGoal.js: nobody can win or fall, a scripted blow ends it
//   { kind: 'escape', turns: 5 }                            escapeGoal.js: nobody can fall, at round 5 the story takes over
//   { kind: 'dodge', who, swings: 2 }                       dodgeGoal.js: get out of the way, then one ability ends it
//   { kind: 'guard', keep, prey }                           keep that piece of yours standing (`keep` works with any goal); prey = the computer goes for it
//   { kind: 'rescue', keep, trapped: [{ x, z, art, from }], turns }  v2.192 whoever has one of yours next to them when your turn begins gets out; all of them before round `turns` is over (`saved` = who is out)
//   (a side listed in story.noSymbol has no Symbol at all: only its pieces count)
// Extras for any goal: `dive` + `archers` (serpentTricks.js), `crumble` (crumble.js: tiles crack, then fall into the water), `rage` { below, ap } (the `who` of a
// 'beat' goal gets more AP once it is hurt), `waves` [{ turn, types, at: [[x, z], ...] }] arrive at the start of that round of yours, and
// `spread` [{ turn, tiles: [[x, z], ...] }] turn into Lava then (they burn from the next turn on).
export const wavesLeft = (s) => ((s.goal && s.goal.waves) || []).some((w) => w.turn > s.turnNumber);
const goalWon = (s) => { s.winner = 'player'; s.winReason = 'goal'; };
function checkReach(s, u) {
  const g = s.goal;
  if (!g || g.kind !== 'reach' || s.winner || u.type !== g.who || u.team !== 'player') return;
  if (g.tiles.some(([x, z]) => u.x === x && u.z === z)) goalWon(s);
}
// v2.192 people who are stuck: digging takes a round, so they get out at the start of your turn if one of yours stands next to them.
export const stuckLeft = (s) => (s.goal && s.goal.trapped ? s.goal.trapped.map((t, i) => ({ ...t, i })).filter((t) => !(s.goal.saved || []).includes(t.i)) : []);
export const heard = (s) => stuckLeft(s).filter((t) => (t.from || 0) <= s.turnNumber);   // `from` = nobody knows about them before that round
export const diggers = (s, t) => livingUnits(s, 'player').filter((u) => !isProp(u) && Math.max(Math.abs(t.x - u.x), Math.abs(t.z - u.z)) <= 1);
function digOut(s) {
  const out = heard(s).filter((t) => (t.from || 0) < s.turnNumber).map((t) => ({ i: t.i, by: diggers(s, t)[0] })).filter((t) => t.by); if (!out.length) return null;
  s.goal.saved = [...(s.goal.saved || []), ...out.map((t) => t.i)]; if (!stuckLeft(s).length) goalWon(s);
  return { type: 'saved', out: out.map((t) => ({ i: t.i, by: t.by.id })) };
}
function freeNear(s, x, z) {
  let best = null, bd = 99;
  for (let j = 0; j < s.board.length; j++) for (let i = 0; i < s.board.length; i++) {
    const d = Math.max(Math.abs(i - x), Math.abs(j - z));
    if (d < bd && SPAWN_OK.has(s.board[j][i]) && !unitAt(s, i, j) && !domeAt(s, i, j)) { best = [i, j]; bd = d; }
  }
  return best;
}
// v2.85 the ground under the fight: what cracked last time falls, then the next tiles crack (s.doomed).
function crumbleTurn(s, rule) {
  const out = [], hero = symbolOf(s, 'player'); if (!hero) return out;
  if (s.doomed && s.doomed.length) {
    const tiles = s.doomed, washed = []; s.doomed = [];
    for (const t of tiles) s.board[t.z][t.x] = 'Water';
    for (const t of tiles) {
      const u = unitAt(s, t.x, t.z); if (!u || Number.isFinite(enterCost(u, 'Water'))) continue;
      if (isProp(u)) { u.hp = 0; u.alive = false; continue; }
      const at = freeNear(s, t.x, t.z); if (!at) continue;
      const damage = Math.max(0, Math.min(rule.dmg, u.hp - 1)); u.hp -= damage; u.x = at[0]; u.z = at[1];
      washed.push({ unitId: u.id, from: t, to: { x: at[0], z: at[1] }, damage, hpAfter: u.hp });
    }
    out.push({ type: 'crumble', tiles, washed });
  }
  if (s.turnNumber >= rule.first && (s.turnNumber - rule.first) % rule.every === 0) {
    const foe = s.units.find((u) => u.alive && u.team === 'enemy' && !isProp(u)) || hero;
    s.doomed = pickCracks(s.board, rule, hero, foe, s.turnNumber);
    if (s.doomed.length) out.push({ type: 'cracks', tiles: s.doomed.slice() });
  }
  return out;
}
// Steam vents, once a round (vents.js). The old wall clears, what glowed blows, the next group starts to glow.
function ventTurn(s) {
  const v = s.vents, ev = { type: 'vents', down: v.up || [], up: [], warn: [], moved: [], broken: [] };
  for (const t of ev.down) s.board[t.z][t.x] = 'Plains';
  v.up = null;
  if (v.next) {
    ev.up = v.next.filter((t) => s.board[t.z][t.x] === 'Plains' && !domeAt(s, t.x, t.z)); v.next = null;
    for (const t of ev.up) s.board[t.z][t.x] = 'Steam';
    for (const u of s.units.filter((q) => q.alive && !isDome(q) && tilesOf(q).some((p) => terrainAt(s, p.x, p.z) === 'Steam'))) {
      if (isProp(u)) { u.hp = 0; u.alive = false; ev.broken.push(u.id); continue; }
      const from = { x: u.x, z: u.z }, to = blownTo(s, u);
      if (!to) { for (const p of tilesOf(u)) if (terrainAt(s, p.x, p.z) === 'Steam') { s.board[p.z][p.x] = 'Plains'; ev.up = ev.up.filter((t) => t.x !== p.x || t.z !== p.z); } continue; }   // walled in: no steam under them
      const mz = medicOf(s, u); u.x = to.x; u.z = to.z; if (mz) { mz.x = to.x; mz.z = to.z; }
      const damage = cfgOf(u).isSymbol ? 0 : Math.max(0, Math.min(VENTS.dmg, u.hp - 1)); u.hp -= damage;
      if (cfgOf(u).isSymbol) syncPost(s, u);
      ev.moved.push({ unitId: u.id, from, to, damage, hpAfter: u.hp });
    }
    v.up = ev.up; syncStrings(s);
  } else if (s.turnNumber < VENTS.first) return null;
  if (!ev.up.length) ev.warn = (v.next = v.sets[v.n++ % v.sets.length]).slice();
  return ev;
}
// The nearest tile where all of somebody fits; of several the one closest to their own base, so neither side gains ground.
function blownTo(s, u) {
  const home = u.team === 'player' ? { x: 0, z: SIZE - 1 } : { x: SIZE - 1, z: 0 }; let best = null, bd = Infinity;
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
    if (!tilesOf(u, x, z).every((p) => inBounds(p.x, p.z) && SPAWN_OK.has(terrainAt(s, p.x, p.z)) && !unitAt(s, p.x, p.z, u) && !domeAt(s, p.x, p.z))) continue;
    const d = Math.max(Math.abs(x - u.x), Math.abs(z - u.z)) * 1000 + Math.hypot(x - u.x, z - u.z) * 10 + Math.hypot(x - home.x, z - home.z) * 0.1;
    if (d < bd) { bd = d; best = { x, z }; }
  }
  return best;
}
// v2.89 the attack a boss showed at the start of your turn (bossTells.js) lands as you end it.
// Story mode's leveled passive (storyPassive.js): your side deals and takes this much more or less.
const grownMult = (s, by, d) => (!s.grown || by === d.team ? 1 : by === 'player' ? s.grown.deal : s.grown.take);
const grow = (s, by, d, dmg) => (s.grown || (s.zones && s.zones.length) || wrapOf(s, d) ? Math.max(1, Math.round(dmg * grownMult(s, by, d) * shell(s, d) * (by === d.team ? 1 : treeCut(s, d)))) : dmg);   // flat hits: ULTs, Nova, a boss's big attacks
function strikeTell(s) {
  const t = s.tell; delete s.tell; const by = t && s.units.find((u) => u.id === t.by && u.alive); if (!by) return [];
  const on = (u) => tilesOf(u).some((q) => { const [x, z] = q.join ? q : [q.x, q.z]; return t.tiles.some((k) => k.x === x && k.z === z); }), hits = [];
  for (const u of livingUnits(s, 'player').filter((q) => on(q) && !shut(s, by, q))) { hits.push(hit(s, by, u, grow(s, 'enemy', u, t.dmg))); if (s.winner) break; }
  if (isDodge(s) && !hits.length) s.goal.dodged = (s.goal.dodged || 0) + 1;
  const ev = { type: 'strike', kind: t.kind, name: t.name, unitId: by.id, tiles: t.tiles, hits };
  if (t.at && !s.winner) {   // v2.147 London Beak lands where his prey stood (or right next to it), and in any trap laid there
    const from = { x: by.x, z: by.z }, to = freeNear(s, t.at.x, t.at.z);
    if (to && Math.max(Math.abs(to[0] - t.at.x), Math.abs(to[1] - t.at.z)) <= 1) { [by.x, by.z] = to; ev.leap = { from, to: { x: by.x, z: by.z } }; }
    if (ev.leap) ev.snare = springSnare(s, by, t.tiles);
  }
  return [ev];
}
// v2.147 traps on the board (goal.snares = tiles, goal.snare = { dmg }): only yours, the enemy doesn't see them. One snaps
// when an enemy ends a move on it, or when a leaping boss comes down with it under the attack. It hurts, and his turn is over.
function springSnare(s, u, tiles) {
  const g = s.goal, far = ([x, z]) => Math.max(Math.abs(x - u.x), Math.abs(z - u.z)); if (!g || !g.snares || !u.alive) return undefined;
  const at = g.snares.filter(([x, z]) => tiles.some((t) => t.x === x && t.z === z)).sort((a, b) => far(a) - far(b))[0]; if (!at) return undefined;
  g.snares = g.snares.filter((q) => q !== at);
  const h = hit(s, livingUnits(s, opposing(u.team))[0], u, grow(s, opposing(u.team), u, g.snare.dmg));
  if (u.alive) { setStatus(u, 'stun', turnStamp(s)); u.stunTurn = s.turnNumber; } else syncDeaths(s);
  return { ...h, tile: { x: at[0], z: at[1] } };
}
// v2.259 Arrow Reign (arrowReign.js): what `team` marked last turn comes down. Flat damage: nothing makes it stronger, a dome over somebody stops it.
function rainFalls(s, team) {
  const out = [], due = rains(s).filter((r) => r.team === team); s.rain = s.rain.filter((r) => r.team !== team); if (!s.rain.length) delete s.rain;
  for (const r of due) {
    const by = s.units.find((u) => u.id === r.by), hits = [];
    for (const f of livingUnits(s, opposing(team)).filter((q) => !isDome(q) && !(q.down > 0) && !fogged(s, q) && !beyond(by, q) && !roofed(s, q) && tilesOf(q).some((p) => r.tiles.some((t) => t.x === p.x && t.z === p.z)))) {
      if (s.winner) break; hits.push(hit(s, by, f, f.status && f.status.aegis ? Math.round(r.dmg / 2) : r.dmg));
    }
    out.push({ type: 'rain', unitId: r.by, team, tiles: r.tiles, at: { x: r.x, z: r.z }, hits });
  }
  return out;
}
// A boss winds up at the start of your turn: s.tell = what lands when you end it.
function tellTurn(s, rule, teller) {
  if (!teller || s.winner) return [];
  const t = nextTell(s.board, tilesOf(teller).map((q) => (q.join ? { x: q[0], z: q[1] } : q)), livingUnits(s, 'player').filter((u) => !isProp(u)), isDodge(s) ? dodger(s) : symbolOf(s, 'player'), rule, s.turnNumber, (x, z) => !!unitAt(s, x, z));
  if (!t || !t.tiles.length) return [];
  s.tell = { ...t, by: teller.id }; return [{ type: 'tell', kind: t.kind, name: t.name, hint: t.hint, unitId: teller.id, tiles: t.tiles.slice() }];
}
// v2.172 Seaperiar's tricks (serpentTricks.js). Only `onlyBy` can hurt a piece that has it, whatever the attack is.
export const beyond = (u, f) => { const by = CONFIG.monsters[f.type].onlyBy; return !!by && by !== (u && u.type); };
const theBoss = (s) => s.goal && s.units.find((u) => u.alive && u.type === s.goal.who && u.team === 'enemy');
// Which version of the archers she calls (ARCHERS in serpentTuning.js); only the sims switch between them.
export function setArchers(id) { const v = ARCHERS[id] || ARCHERS[SERPENT.archers.version], { hp, atk, def } = v; Object.assign(CONFIG.monsters.waterArcher, { hp, atk, def }); return v; }
const archersUp = (s) => s.units.filter((u) => u.alive && CONFIG.monsters[u.type].turret);
export const canDive = (s) => { const b = s.goal && s.goal.dive && !s.winner && theBoss(s); return !!(b && !b.frozen && !diveIn(s)); };
function dive(s, why, avoid) {
  const b = canDive(s) && theBoss(s); if (!b) return null;
  const to = diveSpot(s, tilesOf(b), livingUnits(s, 'player').filter((u) => !isProp(u)), symbolOf(s, 'player'),
    (x, z) => tilesOf(b, x, z).every((t) => inBounds(t.x, t.z) && !unitAt(s, t.x, t.z, b) && !domeAt(s, t.x, t.z) && Number.isFinite(enterCost(b, terrainAt(s, t.x, t.z)))), avoid);
  if (!to) return null;
  const from = { x: b.x, z: b.z }; b.x = to.x; b.z = to.z; s.goal.diveAt = s.turnNumber + s.goal.dive.rest;
  return { type: 'dive', why, unitId: b.id, from, to, ready: s.goal.diveAt };
}
// Ask after every action of yours: did that hurt her enough to go under? Returns the event or null.
export function diveIfHurt(s) {
  const b = s.turn === 'player' && canDive(s) && theBoss(s); if (!b) return null;
  useBoard(s); const had = s.goal.hpAt === undefined ? b.maxHp : s.goal.hpAt;
  return had - b.hp >= s.goal.dive.hurt ? dive(s, 'hurt') : null;
}
// The tiles a ULT of the player's side is about to hit (null = it aims at nothing).
function ultTiles(s, team, t) {
  const ult = ultDef(s, team); if (ult.id === 'quotaDome') return null;
  if (ult.kind === 'row') return rowsOf(s, t.z, ult.rows).flatMap((z) => s.board.map((_, x) => ({ x, z })));
  return ult.kind === 'area' && Number.isInteger(t.x) && Number.isInteger(t.z) ? ultAreaTiles(ult, { ...t, size: t.size || ult.size }) : null;
}
// Would she get out of this ULT?
export function ultDodged(s, team, t = {}) {
  const b = team === 'player' && canDive(s) && theBoss(s), tiles = b && ultTiles(s, team, t);
  return !!tiles && tilesOf(b).some((q) => tiles.some((a) => a.x === q.x && a.z === q.z));
}
function sinkArchers(s) {
  const up = archersUp(s); for (const u of up) { u.hp = 0; u.alive = false; u.downed = true; }
  return up.length ? [{ type: 'archers', phase: 'gone', ids: up.map((u) => u.id) }] : [];
}
// Every tile Kira could stand on after up to `moves` moves this turn.
function kiraReach(s, kira, moves) {
  const all = new Set([key(kira.x, kira.z)]); let edge = [...all];
  for (let i = 0; i < moves; i++) {
    const next = [];
    for (const k of edge) { const [x, z] = k.split(',').map(Number); for (const q of reachable(s, { ...kira, x, z }).dist.keys()) if (!all.has(q)) { all.add(q); next.push(q); } }
    edge = next;
  }
  return all;
}
function archerTurn(s, rule) {
  const kira = s.units.find((u) => u.alive && u.team === 'player' && u.type === rule.who); if (!kira) return sinkArchers(s);
  // v2.175.1 (Justin: "teleport into range if they're out"): from where Kira stands, one move has to be enough to shoot it, from
  // ground that doesn't fall next. Only if there is no such spot: two moves, then cracked ground,
  // then water right next to the quay (still only Kira can hit it). They never just vanish while she stands.
  const out = [], see = (a, b) => clearLine(s, a, b), one = kiraReach(s, kira, 1), two = kiraReach(s, kira, 2), doom = new Set((s.doomed || []).map((t) => key(t.x, t.z)));
  const firm = (set) => (x, z) => set.has(key(x, z)) && !doom.has(key(x, z)), any = (set) => (x, z) => set.has(key(x, z)), steps = [firm(one), firm(two), any(two)];
  const spot = (u) => { for (const near of [false, true]) for (const from of steps) { const at = pickArcherSpot(s, archersUp(s).filter((a) => a !== u), kira, from, see, (x, z) => !!unitAt(s, x, z) || !!domeAt(s, x, z), near); if (at) return at; } return null; };
  const moved = [];
  for (const u of archersUp(s)) {
    if (archerSpot(s, u.x, u.z, steps[0], see) || domeAt(s, kira.x, kira.z)) continue;   // Kira under a dome: they wait
    const to = spot(u), from = { x: u.x, z: u.z };
    if (to) { u.x = to.x; u.z = to.z; moved.push({ unitId: u.id, from, to }); } else { u.hp = 0; u.alive = false; u.downed = true; out.push({ type: 'archers', phase: 'gone', ids: [u.id] }); }
  }
  if (moved.length) out.push({ type: 'archers', phase: 'drift', moved });
  if (s.turnNumber < rule.first || (s.turnNumber - rule.first) % rule.every) return out;
  const ids = [], c = CONFIG.monsters.waterArcher;
  while (archersUp(s).length < rule.n) {
    const at = spot(null); if (!at) break;
    const u = { id: 'enemy-wa' + s.turnNumber + '-' + ids.length, type: 'waterArcher', team: 'enemy', x: at.x, z: at.z, hp: c.hp, maxHp: c.hp, alive: true };
    s.units.push(u); ids.push(u.id);
  }
  if (ids.length) out.push({ type: 'archers', phase: 'rise', ids });
  return out;
}
// Who an archer would shoot right now: the nearest of yours it can see (a tie: the weakest), never the commander.
export function archerAim(s, a) {
  const r = s.goal && s.goal.archers ? s.goal.archers.reach : 0;
  return livingUnits(s, 'player').filter((u) => !isProp(u) && !cfgOf(u).isSymbol && chebyshev(u, a) <= r && canSee(s, a, u, r)).sort((p, q) => chebyshev(p, a) - chebyshev(q, a) || p.hp - q.hp)[0] || null;
}
function volley(s) {
  const shots = [];
  for (const a of archersUp(s)) {
    const u = !s.winner && archerAim(s, a); if (!u) continue;
    shots.push({ by: a.id, ...hit(s, a, u, previewDamage(s, a, u, { ability: true }).normal) });
  }
  return shots.length ? [{ type: 'archers', phase: 'shoot', shots }] : [];
}
// A boss fight in phases (v2.208, Therma vs. Valen, valenFight.js): goal.phases = [{}, { below, turn, .. }, ..], goal.phase = where it
// stands. The next one starts once the boss is down to `below` of his health (or, if `turn` is set, at the start of that round),
// but every phase lasts at least into the next round. Until then his health can't go under that line, WHATEVER hits him: no burst,
// level 30 included, can skip a phase or end the fight early. What a phase can bring: `form` 'hot' / 'cold' = Therma (goal.keep) is
// locked in that form, `strike` { n, part } = the boss cuts down n teammates to what is left (never the last point), `heal` = she has at
// least this share of her health, `fresh` = full AP and her actions back, `ult` = her form's ULT is ready, `ap` = the boss's AP,
// `tell` = his new big attacks (the first one in the next round), `adds` { types, at } = who stands up as it begins, `dead` = from here on he calls the fallen back and raises skeletons (a phase with
// `dead` and no `adds` begins with his ULT), `clear` = all others go, `become` = the boss turns into this unit type, with all of its own health (goal.who follows), `by: 'cleanse'` = it only begins once
// goal.hero has used Art Cleanse on the worn down boss (or she has fallen), then at once.
// goal.hero = who the scenes mean by 'her' when nobody has to be kept standing.
const gateOf = (s) => (s.goal && s.goal.phases && s.goal.phases[(s.goal.phase || 0) + 1]) || null;
export const phaseNow = (s) => (s && s.goal && s.goal.phases ? s.goal.phases[s.goal.phase || 0] : null);
export function phaseFloor(s, d) {
  if (!s.goal || !s.goal.phases || d.team !== 'enemy' || d.type !== s.goal.who) return 0;
  const n = gateOf(s); return n ? Math.ceil(d.maxHp * n.below) : s.turnNumber <= s.goal.since ? 1 : 0;   // the last one: he can't fall in the very round it began
}
export const moodHeld = (s) => !!(s.goal && s.goal.phases);
// He is at the line, but this phase has only just begun: nothing hurts him until the next round.
const byHand = (s, n) => n.by === 'cleanse' && livingUnits(s, 'player').some((u) => u.type === s.goal.hero);
export const wantsCleanse = (s) => { const n = s && s.goal && gateOf(s), b = n && byHand(s, n) && !s.goal.washed && theBoss(s); return !!(b && b.hp <= phaseFloor(s, b)); };   // now it is her turn
export const phaseWaits = (s) => { if ((gateOf(s) || {}).by) return false; const b = moodHeld(s) && theBoss(s); return !!(b && b.hp <= phaseFloor(s, b) && s.turnNumber <= (s.goal.since || 1)); };
export function phaseShift(s) {
  const n = gateOf(s), b = n && !s.winner && s.turn === 'player' && theBoss(s); if (!b) return null;
  if (byHand(s, n)) { if (!s.goal.washed) return null; }
  else if (s.turnNumber <= (s.goal.since || 1) || !(b.hp <= phaseFloor(s, b) || (n.turn && s.turnNumber >= n.turn))) return null;
  useBoard(s); const g = s.goal, ev = { type: 'phase', boss: b.id, hits: [], cleared: [] };
  g.phase = ev.phase = (g.phase || 0) + 1; g.since = s.turnNumber; delete s.tell;
  if (n.tell) g.tell = { ...n.tell, first: s.turnNumber + 1 }; if (n.ap) s.apBy.enemy = n.ap;
  if (n.become) { ev.became = { from: b.type, to: n.become }; b.type = g.who = n.become; b.hp = b.maxHp = CONFIG.monsters[n.become].hp; for (const k of ['status', 'burn', 'frozen', 'cut']) delete b[k]; }   // v2.232 the Quota beast
  if (n.clear) for (const u of livingUnits(s, 'enemy')) if (u !== b) { u.hp = 0; u.alive = false; u.downed = true; ev.cleared.push(u.id); }
  const her = livingUnits(s, 'player').find((u) => (u.base || u.type) === g.keep);
  if (n.strike) for (const u of livingUnits(s, 'player').filter((q) => q !== her && !isProp(q) && !q.cmd && !cfgOf(q).isSymbol).sort((p, q) => q.hp - p.hp).slice(0, n.strike.n)) {
    const damage = Math.max(0, Math.min(u.hp - 1, Math.round(u.maxHp * n.strike.part))); u.hp -= damage; ev.hits.push({ unitId: u.id, damage, hpAfter: u.hp });
  }
  if (her && n.form) {
    const base = her.base || her.type, to = CONFIG.monsters[base].forms[n.form]; Object.assign(ev, { unitId: her.id, from: her.type, to });
    her.base = base; her.type = to; her.mood = 0; her.formLeft = LOCKED; delete her.frozen; delete her.burn; delete her.status;
    if (n.heal) her.hp = Math.max(her.hp, Math.round(her.maxHp * n.heal)); ev.hpAfter = her.hp;
    if (n.ult && s.ult) { const q = s.ult.player; q.from = q.from || {}; q.from[barKey(her)] = ultMeter(s, 'player') - monsterUltOf(to).charge; }
    if (n.fresh) { delete her.acted; her.abilityUsed = null; }
  }
  if (n.fresh) s.ap = ev.ap = apMaxOf(s, 'player');
  if (n.adds) { ev.raised = raiseAdds(s, n.adds); b.callAt = s.turnNumber + RECALL.rest; }
  if (n.dead && !n.adds) { const c = recall(s, b, true); ev.raised = c ? c.ids : []; }
  return ev;
}
/* ------------------------------ the dead (v2.217, Valen: deadCall.js) ------------------------------ */
// `u.fell` = how many more turns of its own side a fallen piece can still be called back. Only set while somebody on that side can call.
const deadPhase = (s) => !(s.goal && s.goal.phases) || !!phaseNow(s).dead;   // a boss in phases: from the phase that says so
export const callerOf = (s, team) => s.units.find((u) => u.alive && u.team === team && CONFIG.monsters[u.type].recall) || null;
const byUlt = (u) => CONFIG.monsters[u.type].recall === 'ult';   // the playable Valen: a charged ULT instead of a clock
export const isBones = (u) => !!CONFIG.monsters[u.type].auto;
export const fallenOf = (s, team) => s.units.filter((u) => !u.alive && u.team === team && u.fell > 0).sort((a, b) => isBones(a) - isBones(b) || b.maxHp - a.maxHp);
// Can this one still come back? Not if his ULT rests longer than it has left.
export function callable(s, u) {
  const c = !u.alive && u.fell > 0 && callerOf(s, u.team); if (!c) return false;
  if (byUlt(c)) return !!monsterUltOf(c.type) && !!commanderOfTeam(s, c.team) && !mUltSpent(s, c) && (!isBones(u) || mUltPct(s, c) >= 60);   // v2.230 teammates wait for his ULT (fallenWait)
  return deadPhase(s) && (c.callAt || 0) <= s.turnNumber + u.fell - (s.turn === 'enemy' && u.team === 'player' ? 0 : 1);
}
// v2.230 (Justin: "the res only brought back skeletons, couldn't get my teammates back"): his ULT needs most of a fight to fill, so whoever fell early was
// always too late. Now the two turns of a TEAMMATE only start to run once his ULT is full. Skeletons keep their two turns and never cost him the ULT alone.
export const fallenWait = (s, u) => { const c = !u.alive && u.fell > 0 && !isBones(u) && callerOf(s, u.team); return !!c && byUlt(c) && callable(s, u) && !mUltCharged(s, c); };
// Who stands up if he calls now, teammates first ({id, x, z}; the rest finds no free tile near him).
export const risingNow = (s, c) => { const t = cloneState(s), r = recall(t, unitById(t, c.id)); useBoard(s); return r ? r.ids.map((id) => { const u = unitById(t, id); return { id, x: u.x, z: u.z }; }) : []; };
const canCall = (s, u) => !!u && u.alive && !s.winner && s.turn === u.team && !u.frozen && !stunned(s, u) && deadPhase(s);
export const recallReady = (s, u) => canCall(s, u) && CONFIG.monsters[u.type].recall === true && s.turnNumber >= (u.callAt || 0) && fallenOf(s, u.team).length > 0;
function besideHim(s, u, c, reach) {
  let best = null, bd = 99;
  for (let z = c.z - reach; z <= c.z + reach; z++) for (let x = c.x - reach; x <= c.x + reach; x++) {
    const r = Math.hypot(x - c.x, z - c.z), d = r === 1 ? 2.1 : r; if (d >= bd) continue;   // corners first: they must not wall him in
    if (tilesOf(u, x, z).every((t) => inBounds(t.x, t.z) && !unitAt(s, t.x, t.z, u) && !domeAt(s, t.x, t.z) && standsOn(u, terrainAt(s, t.x, t.z)))) { best = { x, z }; bd = d; }
  }
  return best;
}
const RISEN_CLEAR = ['status', 'burn', 'frozen', 'free', 'elx', 'wings', 'hype', 'stealth', 'quiet', 'loud', 'abilityUsed', 'abilityUsed2', 'bitAt', 'acted', 'fury', 'zerk', 'encore', 'drug', 'chain', 'cut', 'downed', 'fell', 'served', 'hover', 'fume', 'contract', 'slipAt'];
function recall(s, c, scene) {
  useBoard(s); const ids = [];
  for (const u of fallenOf(s, c.team)) {
    const at = besideHim(s, u, c, RECALL.reach); if (!at) continue;
    for (const k of RISEN_CLEAR) delete u[k];
    u.alive = true; u.hp = isBones(u) ? u.maxHp : Math.ceil(u.maxHp * RECALL.health); u.x = at.x; u.z = at.z; if (!scene) u.cameIn = turnStamp(s); ids.push(u.id);
  }
  if (!ids.length) return null;
  c.callAt = s.turnNumber + RECALL.rest; return { type: 'recall', unitId: c.id, team: c.team, ids };
}
export const performRecall = (s, c) => (recallReady(s, c) ? recall(s, c) : null);
const bonesUp = (s, team) => livingUnits(s, team).filter(isBones).length;
export function bonesBlocked(s, u) {
  const b = u && CONFIG.monsters[u.type].bones; if (!b || !canCall(s, u)) return 'turn';
  if (s.ap < b.cost) return 'ap'; if (bonesUp(s, u.team) >= b.max) return 'max';
  return u.bonesAt !== undefined && s.turnNumber - u.bonesAt < b.every ? 'rest' : null;
}
export function performBones(s, u) {
  if (bonesBlocked(s, u)) return null; useBoard(s); const b = CONFIG.monsters[u.type].bones, at = besideHim(s, { type: b.type }, u, b.reach); if (!at) return null;
  const n = newBones(s, u, at); s.ap -= b.cost; u.bonesAt = s.turnNumber; countAction(s, u); return { type: 'bones', unitId: u.id, team: u.team, ids: [n.id] };
}
// Turns until the playable Valen can raise the next one (0 = now).
export const raiseRest = (s, u) => (u.bonesAt === undefined ? 0 : Math.max(0, u.bonesAt + ((cfgOf(u).ability || {}).every || 1) - s.turnNumber));
// Turns until he can call the arrows again (0 = now).
export const reignRest = (s, u) => (u.reignAt === undefined ? 0 : Math.max(0, u.reignAt + ((cfgOf(u).ability || {}).every || 1) - s.turnNumber));
function newBones(s, u, at) {
  const type = BONES.type, c = CONFIG.monsters[type];
  const n = { id: u.team + '-b' + s.units.length, type, team: u.team, x: at.x, z: at.z, hp: c.hp, maxHp: c.hp, alive: true };
  if (u.team === 'enemy') n.free = { move: true, attack: true };   // v2.219 it goes right away (yours as you end this turn): waiting a turn, 9 of 10 were smashed before they ever moved
  if (s.cmd && s.cmd[u.team]) n.lead = s.cmd[u.team];
  s.units.push(n); return n;
}
// Their own turn: every skeleton gets one free walk and one free hit. The enemy's wake up as its turn starts, yours when you end your turn.
export function wakeBones(s, team) { let n = 0; for (const u of livingUnits(s, team)) if (isBones(u) && !stunned(s, u) && !u.frozen) { u.free = { move: true, attack: true }; n++; } return n; }
function raiseAdds(s, a) {
  const ids = [];
  a.types.forEach((type, i) => {   // whoever isn't standing comes back
    if (livingUnits(s, 'enemy').some((u) => u.type === type)) return;
    const c = CONFIG.monsters[type], at = freeNear(s, a.at[i % a.at.length][0], a.at[i % a.at.length][1]); if (!at) return;
    const u = { id: 'enemy-p' + s.units.length, type, team: 'enemy', x: at[0], z: at[1], hp: c.hp, maxHp: c.hp, alive: true };
    if (s.cmd && s.cmd.enemy) u.lead = s.cmd.enemy; s.units.push(u); ids.push(u.id);
  });
  return ids;
}
const FOR_GOOD = 99;   // berserk turns of a boss whose hat never goes back on
// Start of a round of yours: spread and waves first, then the countdown. Returns the events to play.
function goalTurn(s) {
  const g = s.goal, out = [];
  if (!g || s.winner) return out;
  if (g.kind === 'survive' && s.turnNumber > g.turns) { goalWon(s); return out; }
  if (g.kind === 'escape' && s.turnNumber >= g.turns) { goalWon(s); s.winReason = 'story'; return out; }
  if (g.kind === 'rescue') { const ev = digOut(s); if (ev) out.push(ev); if (s.winner) return out; const more = heard(s).filter((t) => t.from === s.turnNumber); if (more.length) out.push({ type: 'heard', out: more.map((t) => t.i) }); }
  if (g.kind === 'rescue' && s.turnNumber > g.turns) { s.winner = 'enemy'; s.winReason = 'escort'; return out; }
  if (g.phases) { const ev = phaseShift(s); if (ev) out.push(ev); }
  if (g.crumble) out.push(...crumbleTurn(s, g.crumble));
  if (g.tell && !(g.bound > 0) && !(isDodge(s) && dodgeReady(s))) out.push(...tellTurn(s, g.tell, s.units.find((u) => u.type === g.who && u.team === 'enemy' && u.alive)));
  const b = g.rage && !g.raged && theBoss(s);
  if (b && b.hp < b.maxHp * g.rage.below) { g.raged = true; s.apBy.enemy += g.rage.ap; out.push({ type: 'enrage', unitId: b.id, ap: g.rage.ap }); if (g.rage.zerk && hasRage(b)) out.push({ ...snap(s, b), turns: b.zerk = FOR_GOOD }); }
  if (g.archers) out.push(...archerTurn(s, g.archers));
  if (g.dive && theBoss(s)) g.hpAt = theBoss(s).hp;
  const sp = (g.spread || []).find((e) => e.turn === s.turnNumber);
  if (sp) {
    const tiles = sp.tiles.filter(([x, z]) => SPAWN_OK.has(s.board[z][x]));
    for (const [x, z] of tiles) s.board[z][x] = 'Lava';
    if (tiles.length) out.push({ type: 'spread', tiles: tiles.map(([x, z]) => ({ x, z })) });
  }
  (g.waves || []).forEach((w, wi) => {
    if (w.turn !== s.turnNumber) return;
    const ids = [];
    w.types.forEach((type, i) => {
      const c = CONFIG.monsters[type], want = w.at[i % w.at.length], at = c && freeNear(s, want[0], want[1]); if (!at) return;
      const u = { id: 'enemy-w' + wi + '-' + type + '-' + i, type, team: 'enemy', x: at[0], z: at[1], hp: c.hp, maxHp: c.hp, alive: true };
      if (s.cmd && s.cmd.enemy) u.lead = s.cmd.enemy;
      s.units.push(u); ids.push(u.id);
    });
    if (ids.length) out.push({ type: 'wave', ids });
  });
  return out;
}

// Spawn tiles for the Symbol + 5 monsters, filled in team order (slot i gets team[i]).
// A Colossus takes the two front-row spawn tiles side by side; everyone else fills the rest in order.
const giantAnchor = (team, n, d = 0) => { const [ix, iz] = insets(d); return team === 'player' ? [1 + ix, n - 2 - iz] : [n - 3 - ix, 1 + iz]; };
// Spawn tiles for a squad of any size (player side, bottom-left): the 5 classic slots first, then the nearest
// standable tiles of the corner (ring by ring), so 6-8 pieces fit. The enemy side is the 180-degree mirror.
const SPAWN_OK = new Set(['Plains', 'Forest', 'Ice']);
export function squadSlots(n, board, count, inset = 0) {
  const [ix, iz] = insets(inset);
  const base = spawnTable(n, inset).player.slice(1).map(([, x, z]) => [x, z]);
  if (count <= base.length) return base.slice(0, count);
  const out = base.slice(), seen = new Set(out.map(([x, z]) => x + ',' + z).concat([ix + ',' + (n - 1 - iz)]));
  const cand = [];
  const m = n - iz;
  for (let x = ix; x < Math.min(n, ix + 6); x++) for (let z = m - 1; z >= Math.max(0, m - 6); z--) cand.push([x, z]);
  cand.sort((a, b) => Math.max(a[0] - ix, m - 1 - a[1]) - Math.max(b[0] - ix, m - 1 - b[1]) || (a[0] + m - 1 - a[1]) - (b[0] + m - 1 - b[1]) || a[0] - b[0]);
  for (const [x, z] of cand) {
    if (out.length >= count) break;
    if (seen.has(x + ',' + z) || (board && !SPAWN_OK.has(board[z][x]))) continue;
    seen.add(x + ',' + z); out.push([x, z]);
  }
  return out;
}
const spawnsFor = (team, types, n = 8, board = null, inset = 0) => {
  const table = spawnTable(n, inset)[team];
  if (!types) return table;
  const mir = ([x, z]) => (team === 'player' ? [x, z] : [n - 1 - x, n - 1 - z]);
  const slots = squadSlots(n, board, Math.max(5, types.length + 1), inset).map(mir);
  const out = [table[0]];
  const giant = types.find(isGiantType);
  let free = slots;
  if (giant) {
    const [ax, az] = giantAnchor(team, n, inset), fp = CONFIG.monsters[giant].footprint;
    const covered = (x, z) => x >= ax && x < ax + fp.cols && z >= az && z < az + fp.rows;
    out.push([giant, ax, az]);
    free = slots.filter(([x, z]) => !covered(x, z));
  }
  types.filter((t) => t !== giant).forEach((t, i) => { if (free[i]) out.push([t, free[i][0], free[i][1]]); });
  return out;
};
export const isValidTeam = (types, size = TEAM_SIZE) => Array.isArray(types) && teamSlots(types) === size && new Set(types).size === types.length &&
  types.every((t) => ROSTER.includes(t)) && types.filter(isGiantType).length <= 1;
// A full team of `size` slots: the original 5 first, then the other common monsters (no rares, no Colossus).
export function defaultTeam(size = TEAM_SIZE) {
  const pool = [...ORIGINAL_TEAM, ...ROSTER.filter((t) => !ORIGINAL_TEAM.includes(t) && !RARE.includes(t) && squadCost(t) === 1)];
  return pool.slice(0, size);
}
// A random valid team of `size` slots for the skirmish foe (common monsters and humans; at most one 2-slot piece).
export function randomTeam(size, rng = Math.random, from = null) {
  const pool = from || ROSTER.filter((t) => !RARE.includes(t) && (!STORY_UNITS[t] || STORY_UNITS[t].foe));   // story characters only if they say so (`foe`)
  for (let tries = 0; tries < 50; tries++) {
    const out = [], bag = pool.slice();
    while (teamSlots(out) < size && bag.length) {
      const t = bag.splice(Math.floor(rng() * bag.length), 1)[0];
      if (teamSlots(out) + squadCost(t) > size || (squadCost(t) > 1 && out.some((x) => squadCost(x) > 1))) continue;
      out.push(t);
    }
    if (isValidTeam(out, size)) return out;
  }
  return defaultTeam(size);
}

// v2.228 (Justin: "obviously if there commanders can't be on the field vice versa"): whoever leads can't also stand on the squad. Somebody
// ordinary takes the free places, in the same spot of the list.
export function withoutLeader(types, cmd, size = null) {
  const self = (t) => personOf(t) === cmd; if (!Array.isArray(types) || !cmd || !types.some(self)) return types;
  const n = size || teamSlots(types), rest = types.filter((t) => !self(t)), need = n - teamSlots(rest);
  const subs = defaultTeam(ROSTER.length).filter((t) => !rest.includes(t)).slice(0, Math.max(0, need));
  return types.flatMap((t) => (self(t) ? subs : [t]));
}

// teams: optional { player: [5 types], enemy: [5 types] }; a missing or invalid side uses the original 5.
// map: 'classic' | 'random' | an arena id from arenas.js. arena: look + twist for a custom mapRows (ladder).
export function createState({ map = 'classic', seed = 1, cards = {}, mapRows = null, apBy = null, symbolHpMult = null, teams = null, arena = null, commanders = null, rival = null, field = null, squad = null, story = null, win = null, winOpts = null, bigTurns = false, actions = ACTIONS, boss = null, grown = null, cpu = null, subs = null, ults = null, domes = null, breakCamps = false } = {}) {
  const ar = ARENAS[arena || map] && ARENAS[arena || map].rows ? ARENAS[arena || map] : null;
  setBoardSize(mapRows ? mapRows.length : ar ? ar.rows.length : 8);
  const board = mapRows ? parseMap(mapRows) : ar ? parseMap(ar.rows) : map === 'random' ? generateBoard(seed) : parseMap(CLASSIC_MAP);
  const n = board.length;
  const size = squadOk(squad) ? squad : TEAM_SIZE;
  const ap0 = size === TEAM_SIZE ? CONFIG.startingAP : SQUAD_AP[size];
  const ap = { player: ap0, enemy: ap0, ...(apBy || {}) };
  const big = bigTurns ? { ...BIG_TURNS, ...(bigTurns === true ? {} : bigTurns) } : null;
  const normalAp = { ...ap };
  if (big) for (const t of ['player', 'enemy']) ap[t] = Math.round(ap[t] * big.ap);
  if (grown) ap.player += grown.ap;   // v2.114 the leveled passive of Story mode (storyPassive.js)
  const units = [], fielded = {}, home = {}, bench = {};
  for (const team of ['player', 'enemy']) {
    const cmd0 = commanders && COMMANDERS[commanders[team]] ? commanders[team] : null;
    if (cmd0 && !story && teams && teams[team] && !(rival && rival.team === team)) teams = { ...teams, [team]: withoutLeader(teams[team], cmd0, size) };
    const fTeam = story ? (field && field[team] && FIELD[cmd0] && ADVISORS[field[team].advisor] ? story.teams[team] : null)
      : field && validField(cmd0, field[team]) ? fieldTeam(cmd0, teams && teams[team], field[team].advisor, size) : null;
    const fld = fTeam ? field[team] : null;
    if (fld) fielded[team] = true;
    const picked = fld ? fTeam : teams && isValidTeam(teams[team], size) ? teams[team] : size === TEAM_SIZE ? null : defaultTeam(size);
    // v2.64 story fights bring their own squads (any size, repeats allowed) and spawn tiles.
    const spawns = story ? storySpawns(team, story, n, board) : spawnsFor(team, picked, n, board, (!mapRows && ar && ar.inset) || 0), dup = {};
    const waiting = subs ? ((subs.bench && subs.bench[team]) || []).filter((t, i, l) => squadCost(t) === 1 && t !== cmd0 && ROSTER.includes(t) && l.indexOf(t) === i && !spawns.some(([q]) => q === t) && !(fld && fld.advisor === t)) : [];
    for (const [type, x, z, sits] of [...spawns, ...waiting.map((t) => [t, -9, -9, true])]) {
      const c = CONFIG.monsters[type];
      const m = cards[team] && cards[team].length ? modFor(cards[team], type) : null;
      const mod = m && !isEmptyMod(m) ? m : null;
      let hp = mod ? Math.round(c.hp * (1 + mod.hpPct)) : c.hp;
      // v2.132 every commander has their own health (`hp` in commanders.js). Rivals and bosses keep their own numbers, an advisor holding the back line too.
      if (c.isSymbol && cmd0 && COMMANDERS[cmd0].hp && !fld && !(rival && rival.team === team)) hp = Math.round(hp * COMMANDERS[cmd0].hp / c.hp);
      if (c.isSymbol && symbolHpMult && symbolHpMult[team]) hp = Math.round(hp * symbolHpMult[team]);
      if (c.isSymbol && fld) hp = Math.round(hp * (ADVISORS[fld.advisor].hpMult || 1));
      dup[type] = (dup[type] || 0) + 1;
      const unit = { id: team + '-' + type + (dup[type] > 1 ? '-' + dup[type] : ''), type, team, x, z, hp, maxHp: hp, alive: true };
      if (c.isSymbol && story && story.symbol && story.symbol[team]) unit.alias = story.symbol[team];
      if (mod) unit.mod = mod;
      // Commanders (v2.12): every unit of the team carries its leader (`lead`); the Symbol becomes the Commander.
      const cmd = commanders && COMMANDERS[commanders[team]] ? commanders[team] : null;
      if (cmd) { unit.lead = cmd; if (fld ? c.fieldCmd === cmd : c.isSymbol) unit.cmd = cmd; }
      if (unit.cmd && c.isSymbol) unit.home = { x, z };   // v2.44 commanders may walk; Orphan Man's passive needs his post
      if (fld && c.isSymbol) { unit.adv = fld.advisor; unit.alias = ADVISORS[fld.advisor].name; }   // the advisor holds the back line
      if (cmd === 'cleo' && !c.isSymbol) unit.rush = true;   // Sun-Called: +1 move on the first turn   // Sun-Called: +1 move on the first turn
      // Ladder rival (v2.19): leads with a commander kit under its own name; `element` retargets a +ATK% passive.
      if (cmd && rival && rival.team === team) {
        if (c.isSymbol) { unit.alias = rival.name; unit.rival = rival.id; }
        if (rival.element) unit.leadEl = rival.element;
        if (rival.pct) unit.leadPct = rival.pct;
      }
      if (c.isSymbol) home[team] = { x, z };
      if (sits) { delete unit.rush; (bench[team] = bench[team] || []).push(unit); } else units.push(unit);
    }
  }
  const st = { board, units, turn: 'player', ap: ap.player, apBy: ap, turnNumber: 1, winner: null, winReason: null, map: mapRows ? 'custom' : map, seed,
    arena: ar ? (arena || map) : (map === 'random' ? 'random' : 'classic'), fall: !!(ar && ar.fall) };
  const cm = {};
  for (const t of ['player', 'enemy']) if (commanders && COMMANDERS[commanders[t]]) cm[t] = commanders[t];
  if (Object.keys(cm).length) {
    // One meter per team for everybody's ULT: the commander's and the monsters' (spent = who has used theirs).
    // A cooldown active (Phattra's Life-Break) has its own clock `cd`, starts ready and never touches the meter.
    st.cmd = cm; st.ult = { player: { meter: 0, used: 0, spent: {}, from: {} }, enemy: { meter: 0, used: 0, spent: {}, from: {} } }; st.fog = {}; st.zones = [];
    if (ults) for (const t of ['player', 'enemy']) if (cm[t] && isDrop(ults[t])) (st.swap = st.swap || {})[t] = ults[t];   // v2.174 a found ULT instead of the commander's own (ultDrops.js)
    for (const t of ['player', 'enemy']) if (cm[t] && ultDef(st, t).cooldown) st.ult[t].cd = 0;
  }
  if (size !== TEAM_SIZE) st.squad = size;
  if (ar && ar.vents && !mapRows && !story) st.vents = ventState(ar.vents);   // a map that shifts (vents.js)
  if (actions) st.actions = actions;
  if (big) { st.big = true; if (big.calm) { st.calm = { player: ap.player - normalAp.player, enemy: ap.enemy - normalAp.enemy }; st.ap = apMaxOf(st, 'player'); } }
  // The side that walks up first gets hit first: `first` = {hp, turns}, a shield (like Orphan Man's ward) on its fighters (ranked 3v3).
  if (big && big.first) for (const u of units) if (u.team === 'player' && !cfgOf(u).isSymbol && !isProp(u)) u.status = { ...u.status, ward: { ...big.first } };
  if (grown) st.grown = { ...grown };
  if (boss) st.boss = JSON.parse(JSON.stringify(boss));   // v2.112 a story boss that shows its big attacks (bossTuning.js)
  if (story) { st.story = true; if (story.goal) st.goal = JSON.parse(JSON.stringify(story.goal)); }
  if (isDodge(st)) tellTurn(st, st.goal.tell, units.find((u) => u.type === st.goal.who));   // he swings from the very first round
  for (const t of ['player', 'enemy']) if (fielded[t]) (st.field = st.field || {})[t] = { cmd: cm[t], advisor: field[t].advisor };
  if (st.field) { st.ap = apMaxOf(st, 'player'); }
  if (rival && cm[rival.team]) st.rival = { team: rival.team, id: rival.id, name: rival.name };
  if (win && !story) setupWin(st, win, { flip: seed % 2 ? 1 : -1, ...winOpts });   // another way to win (objectives.js)
  if (subs) { st.home = home; st.bench = bench; st.subs = { cost: subs.cost === undefined ? SAFE.cost : subs.cost, at: {}, ...(subs.walk ? { walk: subs.walk } : {}) }; }   // safe zones, placement and the bench (safeZone.js)
  if (breakCamps) watchCamps(st, breakCamps);   // v2.258 the computer adapts to a team that camps (campWatch.js)
  if (cpu) st.cpu = { ...cpu };   // sides that parry by chance
  if (domes) { st.domes = {}; for (const t of ['player', 'enemy']) if (domes[t] && cm[t]) st.domes[t] = { cd: 0, n: 0 }; }   // the commander's domes (domes.js)
  if (st.swap && Object.values(st.swap).includes('quotaDome')) st.domes = st.domes || {};   // found as an ULT: no Wood / Steel / Ice Dome needed
  return st;
}

// AP a team receives at the start of each of its turns (7 for the ladder boss, otherwise 6).
export const apMaxOf = (s, team) => ((s.apBy && s.apBy[team]) || CONFIG.startingAP) - (s.calm && s.turnNumber === 1 ? s.calm[team] : 0) + (fieldLeader(s, team) ? FIELD[s.field[team].cmd].bonusAp : 0);
// v2.41 the team's living field commander (null when its commander stays home or has fallen).
export const fieldLeader = (s, team) => (s.field && s.field[team] ? s.units.find((u) => u.alive && u.team === team && u.cmd && !CONFIG.monsters[u.type].isSymbol) || null : null);
// Advisor team-up boost of `kind` ('dmg' | 'guard') for unit u standing at pos: the fraction, or 0.
// v2.56 a field commander's area ULT can be smaller (Cleo's Rewrite: 2x2 on the field).
export const ultMaxSize = (s, team) => (s.field && s.field[team] && FIELD[s.field[team].cmd].ultMaxSize) || (s.cmd && s.cmd[team] && ultDef(s, team).maxSize) || 3;
export function teamUp(s, u, kind, pos = u) {
  const f = s.field && s.field[u.team]; if (!f || u.cmd || u.isProp || CONFIG.monsters[u.type].isSymbol || CONFIG.monsters[u.type].isProp) return 0;
  const b = ADVISORS[f.advisor].boost; if (b.kind !== kind) return 0;
  const c = fieldLeader(s, u.team);
  return c && !c.frozen && chebyshev(c, { type: u.type, x: pos.x, z: pos.z }) <= b.reach ? b.pct : 0;
}
export const cloneState = (s) => JSON.parse(JSON.stringify(s));
export const key = (x, z) => x + ',' + z;
export const inBounds = (x, z) => x >= 0 && z >= 0 && x < SIZE && z < SIZE;
export const terrainAt = (s, x, z) => s.board[z][x];
// Effective stats of a unit: base config plus any card modifiers (u.mod). Cached per type+mod.
const cfgCache = new Map(), wingCache = new WeakMap();
// Rewrite the Quota can give anyone wings for a while (u.wings): same stats, flying movement.
const zerkCache = new WeakMap();
const encoreCache = new WeakMap(), drugCache = new WeakMap();
export function cfgOf(u) {
  let c = leadCfg(u);
  if (u.encore && !u.zerk && c.ability && c.ability.id === 'lastCall') {   // his last Last Call was a KO: the next one is free
    let ec = encoreCache.get(c);
    if (!ec) { ec = { ...c, ability: LAST_CALL_AGAIN }; encoreCache.set(c, ec); }
    c = ec;
  }
  if (u.drug && c.ability && c.ability.id === 'glasses') {   // v2.194 Human Drug: her free, stronger ones
    let dc = drugCache.get(c);
    if (!dc) { dc = { ...c, ability: GLASSES_FREE }; drugCache.set(c, dc); }
    c = dc;
  }
  if (u.zerk && c.zerkAbility) {   // v2.71 London Beak without the hat: his other ability
    let zc = zerkCache.get(c);
    if (!zc) { zc = { ...c, ability: c.zerkAbility }; zerkCache.set(c, zc); }
    c = zc;
  }
  if (u.sk2 && c.ability2) c = second2(c);   // v2.233 asked about their other skill (`second`)
  if (u.status && u.status.leash) {   // v2.233 Two-Legs' Leash
    let lc = leashCache.get(c);
    if (!lc) { lc = { ...c, move: Math.max(1, c.move - 1) }; leashCache.set(c, lc); }
    c = lc;
  }
  if (u.free && u.free.move && u.free.steps) {   // v2.240 Rio's free walk after a shot at his contract is a short one
    const k = 'S' + u.free.steps; let sc = stepCache.get(c);
    if (!sc) stepCache.set(c, sc = {});
    c = sc[k] || (sc[k] = { ...c, move: Math.min(c.move, u.free.steps) });
  }
  if (halted(u)) {   // v2.243 Seraphina's slam: their Quota stands still
    let ac = haltCache.get(c);
    if (!ac) { ac = { ...c, atk: Math.round(c.atk * (1 - HALT.cut)), def: Math.round(c.def * (1 - HALT.cut)) }; haltCache.set(c, ac); }
    c = ac;
  }
  if (held(u) || tired(u)) {   // v2.199 feet frozen to the floor, v2.203 worn out from flying
    let hc = heldCache.get(c);
    if (!hc) { hc = { ...c, move: 0 }; heldCache.set(c, hc); }
    c = hc;
  }
  if (!u.wings || c.flying || c.isSymbol) return c;
  let w = wingCache.get(c);
  if (!w) { w = { ...c, flying: true }; wingCache.set(c, w); }
  return w;
}
// Quota stopped: no skills, no ULTs, weaker, until their next turn is over. They still walk and hit.
export const halted = (u) => !!(u && u.status && u.status.halt);
const haltCache = new WeakMap();
const stepCache = new Map(), aliasCache = new Map(), heldCache = new Map(), leashCache = new Map(), secondCache = new Map();
const second2 = (c) => { let k = secondCache.get(c); if (!k) { k = { ...c, ability: c.ability2 }; secondCache.set(c, k); } return k; };
// v2.233 Two skills on one character (`ability2`, so far only Puffy & Ruffy). Everything about a skill asks cfgOf(u).ability; while `u.sk2` is
// set that is the second one. second(u, fn) = fn with the second skill in hand; performAbility and the AI's actions name it with how: 's2'.
export function second(u, fn) { const was = u.sk2; u.sk2 = 1; try { return fn(); } finally { if (was) u.sk2 = was; else delete u.sk2; } }
// What a normal attack costs this one (Nip & Scratch: 1 AP).
export const hitCost = (u) => CONFIG.monsters[u.type].attackCost || CONFIG.attackCost;
function leadCfg(u) {
  if (!u.lead && u.alias) {   // v2.64 story: the enemy Symbol under its own name; v2.81 enemies dressed as locals
    const b = jammed(u) ? jamCfg(modCfg(u)) : modCfg(u); let a = aliasCache.get(u.alias);
    if (!a || a.from !== b) { a = { from: b, cfg: { ...b, name: u.alias } }; aliasCache.set(u.alias, a); }
    return a.cfg;
  }
  if (!u.lead) return jammed(u) ? jamCfg(modCfg(u)) : modCfg(u);
  // Commander passives on top of the card modifiers (Cleo: Fire +10% ATK, Therma: Stride +1 move,
  // Orphan Man: +ATK per fallen ally kept in u.rage). The Commander itself takes the Symbol's stats.
  const k = 'L|' + u.type + '|' + u.lead + '|' + (u.cmd || '') + '|' + (u.alias || '') + '|' + (u.leadEl || '') + '|' + (u.leadPct || '') + '|' + (u.rage || 0) + '|' + (u.rush ? 1 : 0) + '|' + (u.hype ? 1 : 0) + '|' + (jammed(u) ? 1 : 0) + '|' + (u.solo ? u.solo.atk + ',' + u.solo.def : '') + '|' + (u.leadAway ? 1 : 0) + '|' + (u.mod ? JSON.stringify(u.mod) : '');
  let c = cfgCache.get(k);
  if (c) return c;
  const b = modCfg(u);
  c = { ...b };
  if (u.solo) { c.atk = b.atk + u.solo.atk; c.def = Math.max(0, b.def + u.solo.def); c.range = Math.max(1, b.range); c.move = Math.max(2, b.move); }   // Fire Aura
  if (u.cmd) { c.name = u.alias || COMMANDERS[u.cmd].name; c.commander = u.cmd; if (u.rival) c.rival = u.rival; }
  else if (u.adv) { c.name = u.alias; c.advisor = u.adv; }
  else {
    if (u.lead === 'solar' && b.element === (u.leadEl || 'Fire') && b.atk > 0) c.atk = Math.round(b.atk * (1 + (u.leadPct || CMD.cleoFireAtk)));
    if (u.lead === 'cleo' && u.rush) c.move = b.move + CMD.cleoRushMove;   // Sun-Called (first turn)
    if (u.lead === 'mist' && (b.movement || 'walk') === 'stride') c.move = b.move + CMD.thermaStrideMove;
    if (u.lead === 'orphan' && !b.isSymbol && b.def > 0 && !u.leadAway) c.def = b.def + CMD.orphanDef;   // off while he's left his post   // v2.39 Remote Interception: fortified
    if (u.hype && !b.isSymbol) c.move = c.move + CMD.hypeMove;                    // v2.39 Glasses Off: HYPE
    if (u.rage && b.atk > 0) c.atk = c.atk + u.rage;
    if (jammed(u)) c.move = Math.max(1, c.move - 1);                              // v2.41 Watch Jammer
  }
  cfgCache.set(k, c);
  return c;
}
// v2.41 orphans: Watch Jammer (-1 move, no skills), Hold the Line, Cellar Squad, Natural Leader, close-range shots.
export const jammed = (u) => !!(u.status && u.status.jam);
const jamCache = new WeakMap();
function jamCfg(c) { let j = jamCache.get(c); if (!j) { j = { ...c, move: Math.max(1, c.move - 1) }; jamCache.set(c, j); } return j; }
export const ORPHAN = { squadDef: 2, leadDmg: 0.1, leadReach: 2 };
const isOrphan = (u) => !!(CONFIG.monsters[u.type] && CONFIG.monsters[u.type].orphan);
// +2 DEF while another living orphan of the same team stands next to it (at pos, default its own tile).
export function squadDef(state, d, pos = d) {
  if (!isOrphan(d)) return 0;
  return state.units.some((o) => o !== d && o.alive && o.team === d.team && isOrphan(o) && chebyshev(o, pos) === 1) ? ORPHAN.squadDef : 0;
}
// Kira's Natural Leader: +10% damage for orphans within 2 tiles of her (not Kira herself).
export function ledBy(state, a, pos = a) {
  if (!isOrphan(a) || CONFIG.monsters[a.type].leader) return false;
  return state.units.some((k) => k.alive && k.team === a.team && CONFIG.monsters[k.type].leader && chebyshev(k, pos) <= ORPHAN.leadReach);
}
// Bram's Hold the Line: an ally next to a planted Bram takes 30% less (Bram himself too: he's the wall).
export function lineCut(state, d, pos = d) {
  for (const b of state.units) {
    if (!b.alive || b.team !== d.team || !(b.status && b.status.line)) continue;
    if (b === d || chebyshev(b, pos) === 1) return 1 - CONFIG.monsters[b.type].ability.cut;
  }
  return 1;
}
function modCfg(u) {
  const base = CONFIG.monsters[u.type];
  if (!u.mod) return base;
  const k = u.type + '|' + JSON.stringify(u.mod);
  let c = cfgCache.get(k);
  if (!c) {
    const m = u.mod;
    c = { ...base };
    if (base.atk > 0) c.atk = base.atk + (m.atk || 0);
    c.def = base.def + (m.def || 0);
    c.crit = Math.min(0.9, base.crit + (m.crit || 0));
    if (base.counter) c.counter = base.counter + (m.counter || 0);
    if (base.forestHeal) c.forestHeal = base.forestHeal + (m.forestHeal || 0);
    if (!base.isSymbol) c.move = base.move + (m.move || 0);
    if (base.special && m.specialCost != null) c.special = { ...base.special, cost: m.specialCost };
    // Windrunner: abilities cost 1 AP less (min 1). The Nova Cannon always needs the full 6.
    if (base.ability && m.specialCost != null && base.ability.id !== 'nova') c.ability = { ...base.ability, cost: Math.max(1, base.ability.cost - 1) };
    cfgCache.set(k, c);
  }
  return c;
}
export const unitById = (s, id) => s.units.find((u) => u.id === id) || null;
// Multi-tile units: (x, z) is the anchor (top-left tile); footprint { rows, cols } from the config.
export const footprintOf = (u) => (u && u.type && CONFIG.monsters[u.type] && CONFIG.monsters[u.type].footprint) || null;
export const isGiant = (u) => !!footprintOf(u);
export function tilesOf(u, x = u.x, z = u.z) {
  const fp = footprintOf(u);
  if (!fp) return [{ x, z }];
  const out = [];
  for (let dz = 0; dz < fp.rows; dz++) for (let dx = 0; dx < fp.cols; dx++) out.push({ x: x + dx, z: z + dz });
  return out;
}
export const covers = (u, x, z) => (isGiant(u) ? tilesOf(u).some((t) => t.x === x && t.z === z) : u.x === x && u.z === z);
// A dome stands over its tiles, it doesn't take them: unitAt finds whoever is under it.
export const unitAt = (s, x, z, except = null) => s.units.find((u) => u.alive && u !== except && !isDome(u) && covers(u, x, z)) || null;
// Distance between the nearest tiles of two units (plain {x, z} positions count as 1 tile).
export const chebyshev = (a, b) => {
  if (!isGiant(a) && !isGiant(b)) return Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z));
  let d = Infinity;
  for (const p of tilesOf(a)) for (const q of tilesOf(b)) d = Math.min(d, Math.max(Math.abs(p.x - q.x), Math.abs(p.z - q.z)));
  return d;
};
// Is any tile of the unit on this terrain?
export const onTerrain = (s, u, terrain) => tilesOf(u).some((t) => terrainAt(s, t.x, t.z) === terrain);
export const opposing = (team) => (team === 'player' ? 'enemy' : 'player');
export const livingUnits = (s, team = null) => s.units.filter((u) => u.alive && (!team || u.team === team));
export const symbolOf = (s, team) => s.units.find((u) => u.team === team && cfgOf(u).isSymbol) || null;

/* ------------------------------ commanders (v2.12) ------------------------------ */
// The ULT meter fills when a team's monsters deal or take damage (ULT_GAIN per HP) and when one of
// them is KO'd. One meter for the whole team (v2.130, Justin: no switch, everybody's ULT is there and you pick the
// best one). v2.133 (Justin: "some ults build up slower some faster so when it's ready only theirs lights up", and some can go
// off more than once): every ULT charges by itself. The points above feed all of a team's ULTs at the same time, each one
// needs its own amount (`charge`) and can go off `uses` times per fight, 0 AP, one ULT per team and turn (`g.at`).
// g.meter = all points of this fight, g.from[key] = its value when that ULT last went off (key 'cmd' or the unit id),
// g.used / g.spent[unit id] = how often the commander's / that monster's has gone off.
export const commanderOfTeam = (s, team) => (s.cmd && s.cmd[team]) || null;
// The ULT this team's commander really has in this fight: a found one (s.swap, ultDrops.js) or their own. Always ask this,
// never COMMANDERS[..].ult: both sides can be led by the same commander.
export const swapped = (s, team) => (s.swap && s.swap[team]) || null;
export const ultDef = (s, team) => dropUlt(swapped(s, team)) || (s.field && s.field[team] && fieldUlt(s.field[team].cmd)) || (COMMANDERS[commanderOfTeam(s, team)] || {}).ult || null;
const chargeOf = (s, team) => ultDef(s, team).charge || 100, usesOf = (s, team) => ultDef(s, team).uses || 1, cooldownOf = (s, team) => (ultDef(s, team) || {}).cooldown || 0;
export const ultMeter = (s, team) => (s.ult && s.ult[team] && commanderOfTeam(s, team) ? s.ult[team].meter : 0);
export const ultPoints = (s, team, key = 'cmd') => ultMeter(s, team) - ((s.ult && s.ult[team] && s.ult[team].from && s.ult[team].from[key]) || 0);
const pctOf = (have, need) => Math.max(0, Math.min(100, Math.floor(100 * have / need)));
export const ultPct = (s, team) => (commanderOfTeam(s, team) ? pctOf(ultPoints(s, team), chargeOf(s, team)) : 0);
export const ultThisTurn = (s, team) => !!(s.ult && s.ult[team] && s.ult[team].at === turnStamp(s));
function spendUlt(s, team, key) { const g = s.ult[team]; g.at = turnStamp(s); g.from = { ...g.from, [key]: g.meter }; }
export const ultLeft = (s, team) => (s.ult && s.ult[team] && commanderOfTeam(s, team) ? Math.max(0, usesOf(s, team) - Number(s.ult[team].used || 0)) : 0);
export const ultUsed = (s, team) => !!commanderOfTeam(s, team) && !ultLeft(s, team);
export const ultReady = (s, team) => !!commanderOfTeam(s, team) && !ultUsed(s, team) && !ultThisTurn(s, team) && (cooldownOf(s, team) ? !ultCd(s, team) : ultPoints(s, team) >= chargeOf(s, team)) && !cmdFrozen(s, team) && !cmdHalted(s, team);
// Life-Break (Phattra): a frozen unit can't move, attack, use abilities, parry or counter until the freezer's
// next turn starts. A frozen Commander can't use its ULT. ultCd = turns until a cooldown active is ready again.
export const isFrozen = (u) => !!(u && u.frozen);
const cmdFrozen = (s, team) => { const c = s.units.find((u) => u.team === team && u.cmd); return !!(c && (c.frozen || !c.alive)); };   // a fallen field commander can't ULT
export const cmdHalted = (s, team) => s.units.some((u) => u.team === team && u.cmd && u.alive && halted(u));
export const ultCd = (s, team) => (s.ult && s.ult[team] && s.ult[team].cd) || 0;
// Phattra's passive: this unit moved 2+ tiles this turn, so its attacks deal +15%.
export const vesselBonus = (s, u) => ((u.lead === 'phattra' && !u.cmd) || !!CONFIG.monsters[u.type].vessel) && !!u.trek && u.trek.at === turnStamp(s) && u.trek.n >= CMD.phattraDashTiles;
// Fogfall: units of a fogged team can't be targeted or damaged by the other side.
export const fogged = (s, u) => !!(s.fog && s.fog[u.team]) || hiddenNow(s, u);
export const teamFogged = (s, u) => !!(s.fog && s.fog[u.team]);
// v2.49 Stealth (Justin's idea for assassins/scouts): after STEALTH.turns own turns in a row without attacking or
// being hit, the unit slips into stealth at the start of its turn: it heals STEALTH.heal HP every own turn start and
// can't be seen or targeted while no enemy stands within STEALTH.reveal tiles. Being hit or attacking ends it.
export const STEALTH = { units: ['shadowFiend', 'wraith', 'talia', 'compassScout', 'londonBeak'], turns: 2, heal: 6, reveal: 2 };
export const stealthy = (u) => !!u && STEALTH.units.includes(u.type) && !u.cmd && !u.adv && !u.zerk;
export const inStealth = (u) => !!(u && u.alive && u.stealth);
export const hiddenNow = (s, u) => inStealth(u) && !s.units.some((e) => e.alive && e.team !== u.team && !isProp(e) && chebyshev(e, u) <= STEALTH.reveal);
const STEALTH_TEXT = ` Stealth: ${STEALTH.turns} turns without attacking or being hit = hidden (unseen unless an enemy is within ${STEALTH.reveal} tiles) and +${STEALTH.heal} HP every turn until hit. Attacking ends it.`;
for (const t of STEALTH.units) if (CONFIG.monsters[t]) CONFIG.monsters[t].trait = (CONFIG.monsters[t].trait || '') + STEALTH_TEXT;
function breakStealth(u) { if (!u || !stealthy(u)) return; u.loud = true; u.quiet = 0; u.stealth = false; }
function gain(s, team, amount) {
  if (!team || !amount || !s.ult || !s.ult[team]) return;
  if (s.grown && team === 'player') amount *= s.grown.ult;
  if (!commanderOfTeam(s, team)) return;
  s.ult[team].meter += amount;
}
// Damage of `damage` HP dealt by `byTeam` (null = terrain/burn) to unit d.
function charge(s, byTeam, d, damage) {
  if (!s.ult || damage <= 0) return;
  if (byTeam && byTeam !== d.team) gain(s, byTeam, damage * ULT_GAIN.dealt);
  gain(s, d.team, damage * ULT_GAIN.taken);
}
// v2.69 practice mode (practice.js): with "No KOs" on, a hit stops at 1 HP.
const noKo = (s) => !!((s.practice && s.practice.noKo) || (s.goal && s.goal.noKo));
// How low a hit can bring this piece: 1 where nobody can fall, a boss's phase gate (goal.phases below), else 0.
const lowest = (s, d) => (isProp(d) ? 0 : Math.max(noKo(s) ? 1 : 0, phaseFloor(s, d)));
export const penalty = (s, team) => (s.ult && s.ult[team] && s.ult[team].pen) || 0;
export const waveDamage = (s, team) => Math.max(CMD.waveMin, Math.min((s.field && s.field[team] && FIELD[s.field[team].cmd].waveMax) || CMD.waveMax, Math.round(penalty(s, team))));
// v2.71 London Beak's rage (numbers + the whole idea in rage.js). u.fury = { n: pips, left: turns until he snaps (only
// when full), saw: somebody was knocked out since his last turn }, u.zerk = berserk turns left.
export const hasRage = (u) => !!u && !!CONFIG.monsters[u.type].rage;
export const furyOf = (u) => u.fury || (u.fury = { n: 0, left: 0, saw: false });
export const rageFull = (u) => hasRage(u) && !u.zerk && !!u.fury && u.fury.n >= RAGE.full;
export const canSnap = (s, u) => rageFull(u) && u.alive && !s.winner && s.turn === u.team && !u.frozen && !stunned(s, u);
// The health cut (CUT in rage.js): u.cut = { by: team, hp: the line } until the turn ends.
const cutLine = (u) => Math.floor(u.maxHp * CUT.line);
const canCut = (a, d) => a.team !== d.team && !isProp(d) && !cfgOf(d).isSymbol && !(d.status && d.status.aegis);
// How much damage from a's team it takes to knock d out right now. abilityId = the ability about to
// be used, when that one makes the cut itself.
export function lifeLeft(a, d, abilityId = null) {
  const line = d.cut ? d.cut.hp : a && cutsWith(abilityId) && canCut(a, d) ? cutLine(d) : 0;
  return Math.max(1, d.hp - line);
}
// After a hit: at or under the line = dead on the spot. Marks the event for the animation.
function cutDeath(s, team, d, ev) {
  if (!d.cut || d.cut.by !== team || d.hp <= 0 || d.hp > d.cut.hp || lowest(s, d)) return;
  d.hp = 0; ev.cutKill = true;
}
function snap(s, u) {
  u.zerk = RAGE.turns; u.fury = { n: 0, left: 0, saw: false };
  u.stealth = false; u.quiet = 0; u.abilityUsed = null; delete u.encore;
  return { type: 'rage', phase: 'snap', unitId: u.id, team: u.team, turns: u.zerk };
}
// Test tools (?dev, practice): the meter is full right now, for a whole side.
export function fillRage(s, team) { for (const u of livingUnits(s, team)) if (hasRage(u) && !u.zerk && !rageFull(u)) Object.assign(furyOf(u), { n: RAGE.full, left: RAGE.warn }); }
// His player lets him go early (free, any time during the warning turns). Returns the event or null.
export function performSnap(s, u) { return u && canSnap(s, u) ? snap(s, u) : null; }
function calmRage(s) {
  for (const u of s.units) {
    if (!u.alive || !hasRage(u) || u.zerk || rageFull(u)) continue;
    const f = furyOf(u); f.n = Math.max(0, f.n - RAGE.calm); f.saw = true;
  }
}
// Start of a team's turn: the meter climbs, the warning runs down, he snaps.
function rageTurn(s, team) {
  const out = [];
  for (const u of livingUnits(s, team)) {
    if (!hasRage(u) || u.zerk) continue;
    const f = furyOf(u);
    if (f.n >= RAGE.full) {
      f.left--;
      out.push(f.left <= 0 ? snap(s, u) : { type: 'rage', phase: 'count', unitId: u.id, team, left: f.left });
    } else if (f.saw) f.saw = false;
    else {
      f.n++;
      if (f.n >= RAGE.full) f.left = RAGE.warn;
      out.push({ type: 'rage', phase: f.left ? 'full' : 'up', unitId: u.id, team, n: f.n, left: f.left });
    }
  }
  return out;
}
// Last Call: does it finish f outright? (weak, or caught alone; shields and back-line Commanders say no)
export const caughtAlone = (s, f) => !livingUnits(s, f.team).some((a) => a !== f && !isProp(a) && chebyshev(a, f) <= RAGE.aloneReach);
export function lastCallKills(s, f) {
  if (cfgOf(f).isSymbol || isProp(f) || (f.status && f.status.aegis)) return false;
  return f.hp <= f.maxHp * (caughtAlone(s, f) ? RAGE.alone : RAGE.weak);
}
// Red Arc: the landings that touch at least one foe. The swing stops at tall obstacles and the board's edge.
export function arcOptions(s, u) {
  const out = [];
  for (const l of arcLanes(u.x, u.z, ARC.shape)) {
    const lane = l.tiles.filter((t) => inBounds(t.x, t.z) && !CONFIG.terrain[terrainAt(s, t.x, t.z)].tall && (chebyshev(t, u) <= 1 || clearLine(s, u, t)));
    const hits = [...new Set(foesOn(s, u, lane))].filter((f) => !fogged(s, f));
    if (hits.length) out.push({ dir: l.dir, lane, foes: hits });
  }
  return out.sort((a, b) => b.foes.filter((f) => !isProp(f)).length - a.foes.filter((f) => !isProp(f)).length);
}
// Deaths since the last check: KO meter for the fallen side and Orphan Man's rage for the survivors.
function syncDeaths(s) {
  const fell = []; syncStrings(s);
  for (const u of s.units) {
    if (u.alive) { if (u.downed) delete u.downed; continue; }
    if (u.downed || u.hp > 0) continue;   // only real KOs (HP hit 0), not units removed by setup
    u.downed = true; if (downs(s, u)) u.down = s.turn === 'player' ? 2 : 1; if (callerOf(s, u.team) && !cfgOf(u).isSymbol && !isProp(u) && !u.freed) u.fell = RECALL.turns + (s.turn === u.team ? 1 : 0); if (hasRage(u)) { delete u.zerk; delete u.fury; }
    if (s.goal && s.goal.kind === 'reach' && u.type === s.goal.who && u.team === 'player' && !s.winner) { s.winner = 'enemy'; s.winReason = 'escort'; }
    if (s.goal && s.goal.keep === (u.base || u.type) && u.team === 'player' && !s.winner) { s.winner = 'enemy'; s.winReason = 'escort'; }   // v2.169 this one has to stay standing
    if (s.goal && s.goal.kind === 'beat' && u.type === s.goal.who && u.team === 'enemy' && !s.winner) goalWon(s);
    if (isDome(u)) domeBroke(s, u);
    if (s.zones) s.zones = s.zones.filter((zn) => zn.id !== SHIELD.id || zn.by !== u.id);   // Therma's dome falls with her
    if (cfgOf(u).isSymbol || isProp(u) || isBones(u)) continue;
    fell.push(u); calmRage(s);
    if (!s.ult) continue;
    gain(s, u.team, ULT_GAIN.ko);
    if (s.cmd && s.cmd[u.team] === 'march') for (const a of livingUnits(s, u.team)) if (!cfgOf(a).isSymbol && !isProp(a)) a.rage = Math.min(CMD.orphanRageMax, (a.rage || 0) + CMD.orphanRage);
  }
  const wm = fell.length ? winModeOf(s) : null; if (wm && wm.deaths) wm.deaths(s, fell);   // a mode that counts KOs (quickQuota.js)
}
// Sands of the Dead: living, unfogged enemies (Commander included) with a tile on row z.
export const rowsOf = (s, z, rows = 1) => [...Array(rows || 1).keys()].map((i) => z - ((rows || 1) >> 1) + i).filter((k) => k >= 0 && k < s.board.length);
export function sandsVictims(s, team, z, rows = (ultDef(s, team) || {}).rows) {
  const zs = rowsOf(s, z, rows); return livingUnits(s, opposing(team)).filter((f) => !fogged(s, f) && !beyond(null, f) && !roofed(s, f) && tilesOf(f).some((t) => zs.includes(t.z)));
}
// Resurrection: a free tile within 2 of the Commander that the unit could stand on (nearest first).
export function reviveSpot(s, u) {
  const sym = symbolOf(s, u.team); if (!sym || !sym.alive) return null;
  let best = null;
  for (let r = 1; r <= 2 && !best; r++) for (let z = sym.z - r; z <= sym.z + r; z++) for (let x = sym.x - r; x <= sym.x + r; x++) {
    if (best || Math.max(Math.abs(x - sym.x), Math.abs(z - sym.z)) !== r) continue;
    const tiles = tilesOf(u, x, z);
    if (tiles.every((t) => inBounds(t.x, t.z) && !unitAt(s, t.x, t.z, u) && standsOn(u, terrainAt(s, t.x, t.z)))) best = { x, z };
  }
  return best;
}
// The boss of a story chapter (Seaperiar, London Beak): found ULTs can hurt it, but never freeze, calm or fell it outright.
export const isBoss = (s, u) => !!(s.goal && s.goal.who === u.type && u.team === 'enemy') || !!CONFIG.monsters[u.type].caught;
// Targets for the ULT: rows ({z}) for Sands, fallen monsters ({unitId}) for Resurrection, [] = no target needed.
export function ultTargets(s, team) {
  const id = commanderOfTeam(s, team); if (!id) return [];
  const kind = ultDef(s, team).kind;
  if (kind === 'row') return s.board.map((_, z) => ({ z }));
  if (kind === 'fallen') return s.units.filter((u) => u.team === team && !u.alive && !cfgOf(u).isSymbol && !isProp(u) && reviveSpot(s, u)).map((u) => ({ unitId: u.id }));
  if (kind === 'enemy') return livingUnits(s, opposing(team)).filter((f) => !fogged(s, f) && !f.frozen && !isProp(f) && !f.cmd && !roofed(s, f) && !isBoss(s, f)).map((f) => ({ unitId: f.id, x: f.x, z: f.z }));
  if (kind === 'ally') return livingUnits(s, team).filter((u) => !isProp(u) && !cfgOf(u).isSymbol && !justIn(s, u)).map((u) => ({ unitId: u.id, x: u.x, z: u.z }));
  if (kind === 'area') return s.board.flatMap((row, z) => row.map((_, x) => ({ x, z })));
  return [];
}
// v2.33 Rewrite the Quota: the square of `size` tiles at (x, z) (odd sizes centred, 2x2 = x..x+1, z..z+1),
// clipped to the board, and the units it catches (monsters + humans of both teams; no Symbols/Commanders, no props,
// no fogged foes).
export function rewriteArea(x, z, size, most = 3) {
  const n = Math.max(1, Math.min(most, size | 0)), x0 = x - Math.floor((n - 1) / 2), z0 = z - Math.floor((n - 1) / 2), out = [];
  for (let dz = 0; dz < n; dz++) for (let dx = 0; dx < n; dx++) if (inBounds(x0 + dx, z0 + dz)) out.push({ x: x0 + dx, z: z0 + dz });
  return out;
}
export function rewriteVictims(s, team, x, z, size) {
  const area = rewriteArea(x, z, size);
  return s.units.filter((u) => u.alive && !isProp(u) && !cfgOf(u).isSymbol && !(u.team !== team && (fogged(s, u) || beyond(null, u) || roofed(s, u))) &&
    tilesOf(u).some((t) => area.some((a) => a.x === t.x && a.z === t.z)));
}
// v2.39: the tiles and victims of an 'area' ULT for commander `id` (Cleo: square, Therma: 3x3 by mode,
// Kael: + cross of reach 2). t = {x, z, size, effect}.
export function ultAreaTiles(id, t) {   // id = a commander, or the ULT itself (ultDef)
  const u = typeof id === 'string' ? COMMANDERS[id] && COMMANDERS[id].ult : id;
  if (u && u.shape === 'cross') {
    const out = [{ x: t.x, z: t.z }], r = CMD.waveReach;
    for (let i = 1; i <= r; i++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inBounds(t.x + dx * i, t.z + dz * i)) out.push({ x: t.x + dx * i, z: t.z + dz * i });
    return out;
  }
  return rewriteArea(t.x, t.z, u && u.size ? u.size : t.size, u && u.size ? 5 : 3);
}
export function ultAreaVictims(s, team, t) {
  const def = ultDef(s, team);
  if (!def || def.id === 'rewrite') return rewriteVictims(s, team, t.x, t.z, t.size);
  const area = ultAreaTiles(def, t), inA = (u) => tilesOf(u).some((q) => area.some((a) => a.x === q.x && a.z === q.z));
  const mine = t.effect === 'hype', firm = swapped(s, team) && def.effect === 'calm';
  const breaks = def.id === 'crimsonWave' ? s.units.filter((u) => u.alive && isDome(u) && u.team !== team && inA(u)) : [];   // the wave hits a dome in its way instead of who is under it
  return s.units.filter((u) => u.alive && !isProp(u) && !(firm && isBoss(s, u)) && !cfgOf(u).isSymbol && (mine ? u.team === team : u.team !== team && !fogged(s, u) && !beyond(null, u) && !roofed(s, u)) && inA(u)).concat(breaks);
}
// v2.39 statuses from the reworked ULTs.
export const calmed = (s, u) => !!(u.status && u.status.calm) && u.status.calm === turnStamp(s);
export const hyped = (u) => !!u.hype;
function cleanse(u) {
  const had = hasAilment(u);
  delete u.frozen; delete u.burn;
  if (u.status) { delete u.status.stun; delete u.status.mark; delete u.status.spot; delete u.status.calm; delete u.status.hush; delete u.status.jam; delete u.status.chill; delete u.status.rime; delete u.status.roped; delete u.status.iced; delete u.status.leash; delete u.status.halt; }
  if (u.elx && u.elx.by !== u.team) delete u.elx;
  return had;
}
// Clean Slate: every shield and boost comes off (a charged Nova, an ULT still running and what somebody is by nature stay).
const BOOSTS = ['watch', 'ward', 'aegis', 'fortify', 'line', 'stim', 'still', 'fired', 'masterstroke'];
export const hasBoost = (o) => !!(o.hype || o.fume || (o.elx && o.elx.by === o.team) || (o.status && BOOSTS.some((k) => o.status[k])));
function wipeBoosts(o) { const had = hasBoost(o); delete o.hype; delete o.fume; if (o.elx && o.elx.by === o.team) delete o.elx; if (o.status) for (const k of BOOSTS) delete o.status[k]; return had; }
// v2.39 damage hooks for commander passives, run before a hit lands on d. Returns the damage d still takes and
// fills `ev` with what happened: ward (Orphan Man's shields), icpt (Remote Interception), contract (Cleo).
// v2.44 (Justin): commanders can walk (never attack). Orphan Man's Remote Interception and the DEF bonus only work
// while he stands on his starting tile; a field Orphan Man (no `home`) keeps them wherever he is.
export const atPost = (c) => !c.home || (c.x === c.home.x && c.z === c.home.z);
// How his barrier works at this squad size (v2.257): {blocks per enemy turn, reach, stops = share of the blow}.
export const orphanRule = (s) => ((s.squad || TEAM_SIZE) <= CMD.orphanSmall.upTo ? { reach: CMD.orphanReach, ...CMD.orphanSmall } : { blocks: CMD.orphanBlocks, reach: CMD.orphanReach, stops: 1 });
// v2.257 (Justin 2026-12-31: a camp of hit and run people around him felt unbeatable): whoever attacks and then walks on has left his
// barrier until their own next turn (`u.ran`, set in performMove). Walk first, then hit, and he covers you.
const struckNow = (s, u) => u.attackedAt === turnStamp(s) || (u.abilityUsed === turnStamp(s) && isStrike(abilityOf(u)));
// Would walking to x, z cost this piece his cover? (path preview, the sign on screen)
export function leavesCover(s, u, x, z) {
  if (!CMD.orphanRan || u.ran || cfgOf(u).isSymbol || u.cmd || isProp(u) || !struckNow(s, u)) return null;
  const at = { x, z };
  return livingUnits(s, u.team).find((c) => c !== u && !c.frozen && (c.cmd === 'orphan' ? s.cmd && s.cmd[u.team] === 'orphan' && atPost(c) && chebyshev(c, at) <= CMD.orphanReach : CONFIG.monsters[c.type].stepsIn && chebyshev(c, at) <= CONFIG.monsters[c.type].stepsIn.reach)) || null;
}
function syncPost(s, c) {
  if (c.cmd !== 'orphan' || !c.home) return null;
  const away = !atPost(c);
  for (const u of s.units) if (u.team === c.team) { if (away) u.leadAway = true; else delete u.leadAway; }
  return away;
}
// The string (v2.223, stringLoop.js). Two of one side share a blow before anything else; then the usual hooks; then whatever really
// landed runs along the string to the other end. It never runs further than that one end.
function redirect(s, d, damage, byTeam, ev) {
  if (!s.strings || !byTeam || byTeam === d.team || damage <= 0 || isProp(d) || cfgOf(d).solid) return hooks(s, d, damage, byTeam, ev);
  const ties = [], feel = (m, n, kind) => {
    const dmg = Math.min(n, m.hp - lowest(s, m)); if (dmg <= 0) return 0;
    m.hp -= dmg; breakStealth(m); if (m.team !== byTeam || kind === 'carry') charge(s, opposing(m.team), m, dmg);
    const killed = m.hp <= 0; if (killed) { m.alive = false; checkWipeout(s); }
    ties.push({ unitId: m.id, damage: dmg, hpAfter: m.hp, killed, kind }); return dmg;
  };
  for (const t of stringsOf(s)) { const m = mateOf(s, t, d); if (m && m.team === d.team && t.team === d.team && damage > 1) damage -= feel(m, Math.min(m.hp - 1, Math.floor(damage * STRING.split)), 'share'); }
  damage = hooks(s, d, damage, byTeam, ev);
  const felt = Math.min(d.hp, damage);
  if (felt > 0) for (const t of stringsOf(s)) { const m = mateOf(s, t, d); if (m && m.team !== t.team) feel(m, Math.max(1, Math.round(felt * STRING.carry * shell(s, m))), 'carry'); }
  if (ties.length) ev.ties = ties;
  return damage;
}
function hooks(s, d, damage, byTeam, ev) {
  if (cfgOf(d).solid) return 0;   // Quota Dome
  if (lowest(s, d)) damage = Math.min(damage, Math.max(0, d.hp - lowest(s, d)));   // v2.69 practice, phase gates
  if (damage <= 0 || !s.cmd || !byTeam || byTeam === d.team || isProp(d)) return damage;
  const st = d.status && d.status.ward;
  if (st && st.hp > 0) { const w = Math.min(st.hp, damage); st.hp -= w; damage -= w; ev.ward = w; if (st.hp <= 0) delete d.status.ward; }
  const lead = s.cmd[d.team], g0 = s.ult && s.ult[d.team];
  if (lead === 'kael' && damage > 1 && !cfgOf(d).isSymbol && g0) {   // Penalty Absorption
    const cut = Math.max(1, Math.round(damage * CMD.kaelAbsorb));
    damage -= cut; ev.absorbed = cut; g0.pen = (g0.pen || 0) + cut * CMD.kaelStore;
  }
  if (lead === 'therma' && damage > 1 && !d.cmd && !cfgOf(d).isSymbol) { const cut = Math.max(1, Math.round(damage * CMD.thermaCalm)); damage -= cut; ev.calmCut = cut; }   // Clear Head
  if (lead === 'orphan' && damage > 0 && !(d.ran && CMD.orphanRan) && !d.cmd && !cfgOf(d).isSymbol) {
    const c = s.units.find((u) => u.alive && u.team === d.team && u.cmd);
    const g = s.ult && s.ult[d.team], stamp = turnStamp(s), rule = orphanRule(s), n = g && g.icpt && g.icpt.at === stamp ? g.icpt.n : 0;
    const stop = Math.ceil(damage * rule.stops), take = c ? Math.min(c.hp, Math.max(1, Math.round(stop * CMD.orphanShare))) : 0;
    if (c && g && !c.frozen && atPost(c) && n < rule.blocks && chebyshev(c, d) <= rule.reach && c.hp - take >= c.maxHp * 0.25) {
      g.icpt = { at: stamp, n: n + 1 };
      c.hp -= take; charge(s, byTeam, c, take);
      ev.icpt = { unitId: c.id, damage: take, hpAfter: c.hp, killed: c.hp <= 0, saved: stop };
      if (c.hp <= 0) { c.alive = false; if (cfgOf(c).isSymbol) { s.winner = byTeam; s.winReason = 'symbol'; } }
      damage -= stop;
    }
  }
  if (damage > 0 && !(d.ran && CMD.orphanRan) && !d.cmd && !cfgOf(d).isSymbol) for (const c of livingUnits(s, d.team)) {   // v2.228 Orphan Man on the squad steps in, wherever he stands
    const st = CONFIG.monsters[c.type].stepsIn; if (!st || c === d || c.frozen) continue;
    const at = turnStamp(s), n = c.steps && c.steps.at === at ? c.steps.n : 0, stop = Math.ceil(damage * orphanRule(s).stops), take = Math.min(c.hp, Math.max(1, Math.round(stop * st.share)));
    if (n >= st.times || chebyshev(c, d) > st.reach || sealed(s, c, d) || c.hp - take < c.maxHp * 0.25) continue;
    c.steps = { at, n: n + 1 }; c.hp -= take; charge(s, byTeam, c, take);
    ev.icpt = { unitId: c.id, damage: take, hpAfter: c.hp, killed: false, saved: stop };
    damage -= stop; break;
  }
  if (lead === 'cleo' && damage > 1 && d.cmd === 'cleo' && g0 && g0.contract !== turnStamp(s)) {   // once per enemy turn
    g0.contract = turnStamp(s);
    let bro = null;
    for (const u of livingUnits(s, d.team)) if (!u.cmd && !isProp(u) && !cfgOf(u).isSymbol && chebyshev(u, d) <= CMD.cleoContractReach && (!bro || u.hp > bro.hp)) bro = u;
    if (bro) {
      const share = Math.min(bro.hp, Math.floor(damage * CMD.cleoContract));
      if (share > 0) {
        bro.hp -= share; damage -= share; charge(s, byTeam, bro, share);
        ev.contract = { unitId: bro.id, damage: share, hpAfter: bro.hp, killed: bro.hp <= 0 };
        if (bro.hp <= 0) { bro.alive = false; checkWipeout(s); }
      }
    }
  }
  return damage;
}

// The other end of a string, if `u` is one of its ends and the other one is a living person.
export const mateOf = (s, t, u) => { if (!t.b || (t.a !== u.id && t.b !== u.id)) return null; const m = unitById(s, t.a === u.id ? t.b : t.a); return m && m.alive ? m : null; };
// What a blow of `dmg` on `d` would do to the other end (the AI and the preview ask): [{unit, damage, kind}]
export const stringFelt = (s, d, dmg) => stringsOf(s).map((t) => { const m = mateOf(s, t, d); if (!m) return null; return m.team !== t.team ? { unit: m, damage: Math.min(m.hp - lowest(s, m), Math.max(1, Math.round(Math.min(d.hp, dmg) * STRING.carry * shell(s, m)))), kind: 'carry' } : { unit: m, damage: Math.min(m.hp - 1, Math.floor(dmg * STRING.split)), kind: 'share' }; }).filter((o) => o && o.damage > 0);
// How far this piece may be from the other end: [{unit, len}]. A boss pulls free instead, and two friends aren't on a leash.
const leashes = (s, u) => (isBoss(s, u) ? [] : stringsOf(s).filter((t) => t.leash).map((t) => ({ m: mateOf(s, t, u), len: t.leash })).filter((o) => o.m));
export const onLeash = (s, u) => leashes(s, u).length > 0;
// Strings that no longer hold: an end or the one who holds it is gone, the object broke, or the two are too far apart.
export function syncStrings(s) {
  if (!s.strings) return;
  s.strings = s.strings.filter((t) => {
    if (t.knot) { const up = (id) => { const u = unitById(s, id); return !!u && u.alive; }; return (s.goal && s.goal.bound > 0) || (up(t.by) && up(t.a) && (t.b ? up(t.b) : ropeSpot(s, t.at.x, t.at.z))); }   // around the boss (wrapBoss.js)
    const by = unitById(s, t.by), a = unitById(s, t.a), b = t.b && unitById(s, t.b);
    const ok = by && by.alive && a && a.alive && (t.b ? b && b.alive && !sealed(s, a, b) && (!t.leash || chebyshev(a, b) <= t.leash) : roped(a) && ropeSpot(s, t.at.x, t.at.z));
    if (!ok && !t.b && a && a.status) delete a.status.roped;
    return ok;
  });
  if (!s.strings.length) delete s.strings;
}
// Something a string can be tied to: a tall or low obstacle, or a wall somebody built. Not the rubble somebody lies under.
export const ropeSpot = (s, x, z) => { const v = unitAt(s, x, z); return v ? isProp(v) && !isDome(v) : ['Pillar', 'Crate'].includes(terrainAt(s, x, z)) && !stuckLeft(s).some((t) => t.x === x && t.z === z); };
// Who can be an end: anybody of his side but the commander at the back; of the others nobody who is out of his reach.
const canTie = (s, u, o, ab) => o.alive && !bound(s, o) && !isProp(o) && !cfgOf(o).isSymbol && !cfgOf(o).solid && !shut(s, u, o) && chebyshev(o, u) <= ab.range && (o.team === u.team || (!o.cmd && !fogged(s, o) && !beyond(u, o)));
// Every pair he can tie, both ways round, his own hand first: {x, z, unitId, how, to}
function stringTargets(s, u, ab) {
  const ends = [u, ...livingUnits(s).filter((o) => o !== u && canTie(s, u, o, ab))], out = [];
  for (const a of ends) {
    const list = ends.filter((b) => b !== a && chebyshev(a, b) <= STRING.len && !sealed(s, a, b));
    if (a === u) list.sort((p, q) => (p.team === u.team) - (q.team === u.team) || chebyshev(p, u) - chebyshev(q, u));
    for (const b of list) if (!tiedPair(s, a, endOf(b))) out.push({ x: a.x, z: a.z, unitId: a.id, how: endOf(b), to: { x: b.x, z: b.z, unitId: b.id } });
    const far = wrapOf(s, a) ? STRING.len : 1;   // the boss you have to tie up: any object the string reaches
    if (a.team !== u.team && (canHold(s, a) || wrapOf(s, a))) {
      const near = new Map(); for (const t of tilesOf(a)) for (let z = t.z - far; z <= t.z + far; z++) for (let x = t.x - far; x <= t.x + far; x++) if (inBounds(x, z) && ropeSpot(s, x, z) && Math.max(Math.abs(x - u.x), Math.abs(z - u.z)) <= ab.range) near.set(key(x, z), { x, z });
      for (const t of near.values()) if (!tiedPair(s, a, endOf(t))) out.push({ x: a.x, z: a.z, unitId: a.id, how: endOf(t), to: t });
    }
  }
  return out;
}
export function tieString(s, u, t) {
  const spot = spotOf(t.how), a = unitById(s, t.unitId), b = spot ? null : unitById(s, t.to.unitId);
  const boss = [a, b].find((o) => o && wrapOf(s, o)), mine = stringsBy(s, u); if (!boss && mine.length >= STRING.max) untie(s, (q) => q === mine[0]);
  if (spot && !boss) setStatus(a, 'roped', nextStamp(s, a.team));
  const tie = { by: u.id, team: u.team, a: a.id, b: b ? b.id : null };
  if (boss) tie.knot = true;
  if (spot) tie.at = spot; else if (boss) { /* no leash: he drags them along */ } else if (a.team !== u.team || b.team !== u.team) tie.leash = Math.max(1, chebyshev(a, b));
  s.strings = [...stringsOf(s), tie]; if (boss && knots(s) >= s.goal.wrap.need) { s.goal.bound = s.goal.wrap.turns; delete s.goal.washed; delete s.tell; tie.bound = true; } return tie;
}
/* ------------------------------ tie him up; down, not out (wrapBoss.js) ------------------------------ */
export const wrapOf = (s, u) => (s.goal && s.goal.wrap && u.team === 'enemy' && u.type === s.goal.who ? s.goal.wrap : null);
export const knots = (s) => stringsOf(s).filter((t) => t.knot).length;
export const bound = (s, u) => !!wrapOf(s, u) && s.goal.bound > 0;
const shell = (s, u) => { const w = wrapOf(s, u); return w && !(s.goal.bound > 0) ? w.shell : 1; };
export const washable = (s, f) => bound(s, f) && !s.goal.washed;   // Art Cleanse, once per window
// His turn begins: the window is over (he breaks out), or he is only partly tied up (nothing yet, he tears at them as his turn ends).
function breakLoose(s) {
  const b = theBoss(s), w = s.goal.wrap; delete s.goal.bound; delete s.goal.washed; untie(s, (q) => q.knot);
  const ev = { type: 'loose', unitId: b.id, hits: [] };
  for (const u of livingUnits(s, 'player')) if (!isProp(u) && !cfgOf(u).isSymbol && chebyshev(u, b) <= 1 && !s.winner) ev.hits.push(hit(s, b, u, grow(s, 'enemy', u, w.loose)));
  return ev;
}
function tearOff(s) {
  const list = stringsOf(s).filter((t) => t.knot).slice(0, s.goal.wrap.tear); if (!list.length) return null;
  untie(s, (q) => list.includes(q)); return { type: 'tear', unitId: theBoss(s).id, n: list.length, left: knots(s) };
}
// `u.down` = how many more ends of your own turn somebody lies there and can still be healed back up.
const downs = (s, u) => !!(s.goal && s.goal.downs) && u.team === 'player' && !cfgOf(u).isSymbol && !isProp(u) && !isBones(u) && !u.freed;
export const downedOf = (s, team) => (s.goal && s.goal.downs ? s.units.filter((u) => !u.alive && u.team === team && u.down > 0) : []);
const downSpot = (s, u) => besideHim(s, u, u, 2);   // their own tile, or the nearest free one
function gone(s) {   // your turn is over: whoever still lies there is out for good
  const ids = []; for (const u of downedOf(s, 'player')) if (--u.down <= 0) { delete u.down; ids.push(u.id); if ((s.goal.needs || []).includes(u.type)) { s.winner = 'enemy'; s.winReason = 'escort'; } }
  return ids.length ? { type: 'gone', ids } : null;
}
// Every healing skill goes through here: health for the living, back on their feet for the downed.
function healUp(s, ev, a, amount) {
  let up; if (!a.alive) { const at = downSpot(s, a); if (!at) return 0; for (const k of [...RISEN_CLEAR, 'down']) delete a[k]; a.alive = true; a.hp = 0; a.x = at.x; a.z = at.z; up = true; }
  const heal = Math.min(amount, a.maxHp - a.hp); a.hp += heal; ev.heals.push({ unitId: a.id, heal, hpAfter: a.hp, at: { x: a.x, z: a.z }, up }); return heal;
}
function untie(s, which) { if (!s.strings) return; for (const q of s.strings) if (which(q) && !q.b) { const a = unitById(s, q.a); if (a && a.status) delete a.status.roped; } s.strings = s.strings.filter((q) => !which(q)); if (!s.strings.length) delete s.strings; }

// Fire Aura: extra health goes first when it ends.
function endSolo(s, u) { u.maxHp -= u.solo.hp; u.hp = Math.min(u.hp, u.maxHp); delete u.solo; if (s.alone) delete s.alone[u.team]; }
// Closing Time: who falls at once.
export const doomedBy = (s, team, f, under) => f.alive && f.team !== team && f.hp <= f.maxHp * under && !isProp(f) && !f.cmd && !cfgOf(f).isSymbol && !isBoss(s, f) && !fogged(s, f) && !beyond(null, f);
// White Aura, the field medic (Justin 2026-12-26: "everyone in your circle heals", "your commander gets two movements"): the commander's own
// piece, on the field or on the back line, carries the circle (zone 'whiteAura' follows them) and walks two tiles per AP.
export const medicPiece = (s, team) => fieldLeader(s, team) || symbolOf(s, team);
const AURAS = new Set(['whiteAura', 'treeAura']);
// The circle on the ground is a real circle: a tile is in it when its centre is (radius r + half a tile).
export const inRing = (zn, x, z) => (x - zn.x) ** 2 + (z - zn.z) ** 2 <= (zn.r + 0.5) ** 2;
export const inAura = (zn, u) => tilesOf(u).some((t) => inRing(zn, t.x, t.z));
// Tree Aura: what still gets through to somebody in the circle; the one who carries it can't move.
export const treeCut = (s, u) => zonesOf(s).reduce((m, zn) => (zn.cut && zn.team === u.team && inAura(zn, u) ? 1 - zn.cut : m), 1);
export const treeRooted = (s, u) => zonesOf(s).some((zn) => zn.cut && zn.by === u.id);
export const medicOf = (s, u) => zonesOf(s).find((zn) => zn.id === 'whiteAura' && zn.by === u.id) || null;

// Fires the team's ULT. Returns an event or null (not ready, not its turn, bad target).
export function performUlt(s, team, target = {}) {
  useBoard(s);
  if (s.winner || s.turn !== team || !ultReady(s, team)) return null;
  const id = s.cmd[team], ult = ultDef(s, team);
  const ev = { type: 'ult', team, id: ult.id, cmd: id, name: ult.name, hits: [] };
  if (ultDodged(s, team, target || {})) ev.dive = dive(s, 'ult', ultTiles(s, team, target));   // v2.172 she is gone before it lands
  if (ult.kind === 'row') {
    const z = target && Number.isInteger(target.z) ? target.z : -1;
    if (z < 0 || z >= s.board.length) return null;
    ev.z = z;
    for (const f of sandsVictims(s, team, z)) {
      const r = hit(s, { team }, f, grow(s, team, f, ult.dmg || CMD.sandsHit)); if (!r) continue;
      ev.hits.push(r);
      if (f.alive && ult.id === 'sands') f.burn = { turns: CMD.sandsTurns, dmg: CMD.sandsBurn, by: team };
      if (s.winner) break;
    }
  } else if (ult.kind === 'fallen') {
    const u = target && unitById(s, target.unitId);
    if (!u || u.team !== team || u.alive || cfgOf(u).isSymbol || isProp(u)) return null;
    const spot = reviveSpot(s, u); if (!spot) return null;
    u.alive = true; u.hp = Math.ceil(u.maxHp * CMD.resurrectFrac); u.x = spot.x; u.z = spot.z;
    u.status = { aegis: true }; delete u.burn; delete u.free; delete u.downed;
    ev.unitId = u.id; ev.at = spot; ev.hpAfter = u.hp;
  } else if (ult.kind === 'enemy') {
    const f = target && unitById(s, target.unitId);
    if (!f || !ultTargets(s, team).some((t) => t.unitId === f.id)) return null;
    f.frozen = { by: team };
    ev.unitId = f.id; ev.at = { x: f.x, z: f.z };
  } else if (ult.kind === 'ally') {   // v2.39 Masterstroke
    const u = target && unitById(s, target.unitId);
    if (!u || !ultTargets(s, team).some((t) => t.unitId === u.id)) return null;
    ev.cleansed = cleanse(u);
    u.free = { move: true, attack: true };
    setStatus(u, 'masterstroke', true);
    ev.unitId = u.id; ev.at = { x: u.x, z: u.z };
  } else if (ult.id === 'quotaDome') {
    const put = placeDome(s, team, 'quotaDome', target.x, target.z); if (!put) return null;
    Object.assign(ev, put, { type: 'ult', id: 'quotaDome', area: put.tiles, units: put.inside });
  } else if (ult.kind === 'area' && ult.id !== 'rewrite') {   // v2.39 Glasses Off / Crimson Wave
    const t = target || {};
    if (!Number.isInteger(t.x) || !Number.isInteger(t.z) || !inBounds(t.x, t.z)) return null;
    if (ult.modes && !ult.modes.includes(t.effect)) return null;
    const tt = { x: t.x, z: t.z, size: ult.size || 1, effect: ult.modes ? t.effect : ult.effect || 'wave' };
    ev.x = t.x; ev.z = t.z; ev.effect = tt.effect; ev.area = ultAreaTiles(ult, tt); ev.units = [];
    const victims = ultAreaVictims(s, team, tt);
    if (ult.id === 'crimsonWave') {
      ev.damage = waveDamage(s, team); s.ult[team].pen = 0;
      for (const f of victims) { const r = hit(s, { team }, f, grow(s, team, f, ev.damage)); if (r) ev.hits.push(r); if (s.winner) break; }
    } else if (ult.id === 'slam') {   // v2.243 Seraphina jumps in from the base
      for (const f of victims) { const r = hit(s, { team }, f, grow(s, team, f, ult.dmg)); if (r) ev.hits.push(r); if (halt(s, f)) ev.units.push(f.id); if (s.winner) break; }
    } else if (ult.id === 'inkStorm') {
      for (const f of victims) {
        const r = hit(s, { team }, f, grow(s, team, f, ult.dmg)); if (r) ev.hits.push(r); if (s.winner) break;
        if (f.alive) { setStatus(f, 'mark', { by: team, turns: 2 }); ev.units.push(f.id); }
      }
    } else if (ult.id === 'maelstrom') {   // v2.64 the player's character opens the Serpent's whirlpool anywhere
      const sym = symbolOf(s, team), zn = { id: 'maelstrom', team, by: sym && sym.id, x: t.x, z: t.z, r: 1, turns: MONSTER_ULTS.seaSerpent.turns };
      s.zones = zonesOf(s).concat([zn]); ev.zone = zn; ev.heals = [];
      mUltPulse(s, 'maelstrom', team, zn, ev); ev.hits = ev.hits.filter(Boolean);
    } else if (tt.effect === 'calm') {
      for (const f of victims) { setStatus(f, 'calm', (s.turnNumber + (f.team === 'player' ? 1 : 0)) + ':' + f.team); ev.units.push(f.id); }
    } else {
      for (const u of victims) { u.hype = { by: team, turns: CMD.hypeTurns }; ev.units.push(u.id); }
    }
  } else if (ult.id === 'ward') {   // v2.39 Architect's Ward
    ev.units = [];
    for (const u of livingUnits(s, team)) if (!cfgOf(u).isSymbol && !isProp(u)) { setStatus(u, 'ward', { hp: s.field && s.field[team] ? FIELD[s.field[team].cmd].wardHp : CMD.wardHp, turns: CMD.wardTurns }); ev.units.push(u.id); }
  } else if (ult.kind === 'area') {
    const t = target || {}, size = t.size | 0, eff = t.effect === 'wings' ? 'wings' : 'element';
    if (!Number.isInteger(t.x) || !Number.isInteger(t.z) || !inBounds(t.x, t.z) || size < 1 || size > ultMaxSize(s, team)) return null;
    if (eff === 'element' && !CMD.rewriteEls.includes(t.el)) return null;
    ev.x = t.x; ev.z = t.z; ev.size = size; ev.effect = eff; ev.el = eff === 'element' ? t.el : null;
    ev.area = rewriteArea(t.x, t.z, size); ev.units = [];
    for (const u of rewriteVictims(s, team, t.x, t.z, size)) {
      if (eff === 'element') u.elx = { el: t.el, by: team, turns: CMD.rewriteTurns };
      else u.wings = { by: team, turns: CMD.rewriteTurns };
      ev.units.push(u.id);
    }
  } else if (ult.id === 'humanDrug') { const f = fieldLeader(s, team); if (!f) return null; f.drug = GLASSES.ult.times; ev.unitId = f.id; ev.times = f.drug; }
  else if (ult.id === 'overclock') { s.ap += apMaxOf(s, team); ev.ap = s.ap; }
  else if (ult.id === 'lastMarch') { for (const u of livingUnits(s, team)) if (!cfgOf(u).isSymbol && !isProp(u)) u.free = { move: true, attack: true }; }
  else if (ult.id === 'fogfall' || ult.id === 'steamCurtain') { s.fog[team] = true; }
  else if (ult.id === 'fireAura') {
    const m = medicPiece(s, team); m.solo = { atk: ult.atk, def: ult.def, hp: ult.hp, turns: ult.turns }; m.hp += ult.hp; m.maxHp += ult.hp;
    (s.alone = s.alone || {})[team] = ult.weak; ev.unitId = m.id; ev.hpAfter = m.hp;
  } else if (ult.id === 'rally') {
    ev.units = []; for (const u of livingUnits(s, team)) if (!cfgOf(u).isSymbol && !isProp(u)) { u.hype = { by: team, turns: CMD.hypeTurns }; ev.units.push(u.id); }
  } else if (ult.id === 'closingTime') {
    for (const f of livingUnits(s, opposing(team))) if (doomedBy(s, team, f, ult.under)) { const r = hit(s, { team }, f, 999); if (r) ev.hits.push(r); if (s.winner) break; }
  } else if (ult.id === 'stolenMinute') { (s.late = s.late || {})[opposing(team)] = ult.ap; ev.ap = ult.ap; }
  else if (AURAS.has(ult.id)) {   // White Aura / Tree Aura: a circle around the commander
    const m = medicPiece(s, team), zn = { id: ult.id, team, by: m.id, x: m.x, z: m.z, r: ult.r, turns: ult.turns, heal: ult.heal, cut: ult.cut };
    s.zones = zonesOf(s).concat([zn]); ev.zone = zn; ev.heals = []; if (zn.heal) mUltPulse(s, zn.id, team, zn, ev);
  }
  if (cooldownOf(s, team)) s.ult[team].cd = Math.max(2, Math.round(cooldownOf(s, team) / (s.grown && team === 'player' ? s.grown.ult : 1))) + ((s.field && s.field[team] && FIELD[s.field[team].cmd].ultCdPlus) || 0);   // v2.56 field: slower Life-Break
  else s.ult[team].used = Number(s.ult[team].used || 0) + 1;
  spendUlt(s, team, 'cmd');
  syncDeaths(s);
  return ev;
}

/* ------------------------------ the commander's domes (domes.js) ------------------------------ */
export { DOME, DOMES_CONFIG, DOME_KINDS, isDome, domesOf, domeAt, sealed, underDome, domeSpot, domeTiles, stackBonus };
// Can't get from a to unit u because of a dome. A dome itself is only out of reach from under another dome.
const shut = (s, a, u) => { if (!s.domes) return false; if (!isDome(u)) return sealed(s, a, u); const r = domeAt(s, a.x, a.z); return !!r && r !== u; };
const roofed = (s, u) => !isDome(u) && !!domeAt(s, u.x, u.z);   // whatever comes from above (ULTs) stops at the dome
// Everybody of the other team that a blow by u over these tiles hits: people on u's side of the walls, and a dome in the way (once).
export function foesOn(s, u, tiles) {
  const out = [];
  for (const t of tiles) {
    const wall = domeBetween(s, u, t), f = wall ? (cfgOf(wall).solid ? null : wall) : unitAt(s, t.x, t.z);
    if (f && f.team !== u.team && !(wall && out.includes(f))) out.push(f);
  }
  return out;
}
// Too strong to lock up: commanders, the boss of a fight, anything 2 tiles deep, the serpent's archers.
export const undomeable = (s, u) => { const c = CONFIG.monsters[u.type]; return !!(c.isSymbol || u.cmd || c.turret || (c.footprint && c.footprint.rows > 1) || (s.goal && s.goal.who === u.type)); };
// Why this dome can't be used now, or (with a tile) not there. null = go ahead.
export function domeBlocked(s, team, kind, x = null, z = null, asUlt = false) {
  const g = s.domes && s.domes[team], c = DOMES_CONFIG[kind];
  if (!c || (!g && !asUlt)) return 'off';
  if (s.winner || s.turn !== team) return 'turn';
  if (cmdFrozen(s, team)) return 'down';
  if (!asUlt && g.cd > 0) return 'cd';
  if (!asUlt && s.ap < c.cost) return 'ap';
  if (x === null) return null;
  if (!inBounds(x, z)) return 'out';
  const at = domeSpot(s.board.length, x, z), area = domeTiles(at), inA = (t) => area.some((a) => a.x === t.x && a.z === t.z);
  if (domesOf(s).some((d) => area.some((t) => domeIn([d], t.x, t.z)))) return 'overlap';
  for (const u of s.units) {
    if (!u.alive || isDome(u)) continue;
    const n = tilesOf(u).filter(inA).length; if (!n) continue;
    if (u.team !== team && undomeable(s, u)) return 'strong';
    if (n < tilesOf(u).length) return 'half';
    if (u.team !== team && u.domed !== undefined && s.turnNumber - u.domed <= DOME.rest) return 'again';
  }
  return null;
}
function placeDome(s, team, kind, x, z) {
  if (!Number.isInteger(x) || !Number.isInteger(z) || domeBlocked(s, team, kind, x, z, true)) return null;
  s.domes = s.domes || {}; s.propSeq = (s.propSeq || 0) + 1;
  const c = DOMES_CONFIG[kind], at = domeSpot(s.board.length, x, z);
  const d = { id: team + '-dome-' + s.propSeq, type: kind, team, x: at.x, z: at.z, hp: c.hp, maxHp: c.hp, alive: true, life: c.life || DOME.life };
  s.units.push(d);
  return { type: 'dome', phase: 'cast', kind, name: c.name, unitId: d.id, team, at, tiles: domeTiles(at), inside: underDome(s, d).map((u) => u.id) };
}
// Wood, Steel or Ice Dome around (x, z). Returns the event or null.
export function performDome(s, team, kind, x, z) {
  useBoard(s);
  if (!DOME_KINDS.includes(kind) || domeBlocked(s, team, kind, x, z)) return null;
  const ev = placeDome(s, team, kind, x, z); if (!ev) return null;
  s.ap -= DOMES_CONFIG[kind].cost; s.domes[team].cd = DOME.cooldown; s.domes[team].n++; ev.cost = DOMES_CONFIG[kind].cost;
  return ev;
}
// The dome is gone: from now on the stacks of the people who were inside run out.
function dropStacks(s, d) { for (const u of underDome(s, d)) if (u.stack && u.team === d.team) u.stack.turns = DOME.keep + (s.turn === d.team ? 0 : 1); }
function domeBroke(s, d) {
  dropStacks(s, d);
  if (d.type !== 'iceDome') return;
  for (const u of livingUnits(s, opposing(d.team))) if (!isProp(u) && !undomeable(s, u) && chebyshev(u, d) <= 1) setStatus(u, 'chill', { turns: s.turn === u.team ? 2 : 1 });
}
// Start of `team`'s turn: stacks run out or grow, Quota Dome drains, old domes vanish, the clock ticks.
function domeTurn(s, team) {
  const out = [], g = s.domes[team], mine = domesOf(s).filter((d) => d.team === team);
  if (g && g.cd > 0) g.cd--;
  for (const u of livingUnits(s, team)) if (u.stack && u.stack.turns > 0 && --u.stack.turns <= 0) delete u.stack;
  for (const d of mine) {
    const c = DOMES_CONFIG[d.type], ev = { type: 'dome', phase: 'tick', kind: d.type, name: c.name, unitId: d.id, team, stacked: [], hits: [] };
    for (const u of underDome(s, d)) {
      if (isProp(u)) continue;
      if (u.team === team && DOME.stacks) { addStack(u, c.stack); ev.stacked.push({ unitId: u.id, atk: u.stack.atk, def: u.stack.def }); }
      if (d.type !== 'quotaDome' || s.winner) continue;
      if (u.team !== team) { ev.hits.push(hit(s, { team }, u, grow(s, team, u, DOME.drain))); continue; }
      const n = Math.min(DOME.drain, u.hp - 1); u.hp -= n;
      if (n > 0) ev.hits.push({ unitId: u.id, damage: n, killed: false, hpAfter: u.hp, at: { x: u.x, z: u.z } });
    }
    if (ev.stacked.length || ev.hits.length) out.push(ev);
    if (--d.life <= 0) { dropStacks(s, d); d.alive = false; d.hp = 0; d.downed = true; out.push({ type: 'dome', phase: 'gone', kind: d.type, name: c.name, unitId: d.id, team }); }
  }
  return out;
}

/* ------------------------------ monster ULTs (v2.30) ------------------------------ */
// Charged like the commander's: own speed, own number of uses (0 AP). A monster whose ULT is
// still running has to wait until it is over. Effects last a few of the owner's turns: auras/frenzy live in u.status,
// zones (Sanctuary Grove, Maelstrom) in s.zones {id, team, by, x, z, r, turns}.
// Somebody who changed form has another ULT with its own number of uses (ultKey), but only ONE bar for all forms (barKey, v2.211,
// Justin: "one shared ULT bar that resets to 0 whenever an ULT is used in any form"): before, the other form's was always full already.
export const barKey = (u) => (ULT_RULE.shared ? u.id : ultKey(u));
export const ultKey = (u) => (u.base && u.base !== u.type ? u.id + ':' + u.type : u.id);
export const mUltLeft = (s, u) => Math.max(0, monsterUltOf(u.type).uses - Number((s.ult && s.ult[u.team] && s.ult[u.team].spent && s.ult[u.team].spent[ultKey(u)]) || 0));
export const mUltSpent = (s, u) => !mUltLeft(s, u);
export const mUltPct = (s, u) => pctOf(ultPoints(s, u.team, barKey(u)), monsterUltOf(u.type).charge);
export const mUltCharged = (s, u) => ultPoints(s, u.team, barKey(u)) >= monsterUltOf(u.type).charge;
export const mUltRunning = (s, u) => { const id = monsterUltOf(u.type).id; return !!(u.status && u.status[id]) || zonesOf(s).some((zn) => zn.id === id && zn.by === u.id); };
export const mUltReady = (s, team) => !ultThisTurn(s, team) && mUltUnits(s, team).some((u) => mUltCharged(s, u) && !mUltBlocked(s, u));
// Living monsters of the team that still have an unused ULT (frozen/stunned ones included; see mUltBlocked).
export const mUltUnits = (s, team) => (commanderOfTeam(s, team) ? livingUnits(s, team).filter((u) => monsterUltOf(u.type) && !isProp(u) && !cfgOf(u).isSymbol && !mUltSpent(s, u)) : []);
const halt = (s, f) => f.alive && !isProp(f) && !cfgOf(f).solid && (setStatus(f, 'halt', nextStamp(s, f.team)), true);
export function mUltBlocked(s, u) {
  if (u.frozen) return 'frozen';
  if (stunned(s, u)) return 'stunned';
  if (halted(u)) return 'halted';
  if (mUltRunning(s, u)) return 'active';
  if (monsterUltOf(u.type).id === 'reSummon' && !fallenOf(s, u.team).some((f) => !isBones(f))) return 'nobody down';   // skeletons alone never use it up
  return null;
}
export const inZone = (zn, u) => tilesOf(u).some((t) => zn.tiles ? zn.tiles.some((q) => q.x === t.x && q.z === t.z) : Math.abs(t.x - zn.x) <= zn.r && Math.abs(t.z - zn.z) <= zn.r);
export const zonesOf = (s) => s.zones || [];
// Sanctuary Grove: share of damage that still gets through for a unit standing in its own team's grove.
// Therma's dome (v2.200, zone 'moodDome'): her team's people under it take less, never the commander. One dome counts, not two.
const domed = (s, at) => !at.cmd && at.type !== 'symbol' && !isProp(at) && zonesOf(s).some((zn) => zn.id === SHIELD.id && zn.team === at.team && inZone(zn, at));
export const underMoodDome = (s, u) => u.alive && domed(s, u);
// Her meter moves one step; past the end she changes form. Returns {from, to, form?}.
function shiftMood(s, u, by) {
  if (moodHeld(s)) return { from: 0, to: 0, held: true };   // the story decides when she changes
  const from = u.mood || 0; u.mood = from + by; const out = { from, to: u.mood };
  if (Math.abs(u.mood) >= MOOD.steps) { const c = CONFIG.monsters[u.type]; u.base = u.type; out.form = c.forms[by > 0 ? 'hot' : 'cold']; u.type = out.form; u.mood = 0; u.formLeft = MOOD.turns; u.abilityUsed = null; }
  return out;
}
export const shieldOf = (s, team) => zonesOf(s).find((zn) => zn.id === SHIELD.id && zn.team === team) || null;
// Why she can't put up a dome (of this size) now, or null
export function shieldBlocked(s, u, id = null) {
  if (!u || !cfgOf(u).shield || !s.ult) return 'none';
  const why = abilityBlocked(s, u); if (why && why !== 'ap') return why;
  if (doneFor(s, u)) return 'done';
  return s.ap < (id ? shieldSize(id).cost : Math.min(...SHIELD.sizes.map((z) => z.cost))) ? 'ap' : null;
}
// One of her two actions. The coin decides which way her meter goes. Returns the event or null.
export function performShield(s, u, id, x, z, rng = Math.random) {
  useBoard(s);
  const size = shieldSize(id); if (!size || !inBounds(x, z) || shieldBlocked(s, u, id)) return null;
  const tiles = shieldTiles(s.board.length, size.n, x, z);
  s.ap -= size.cost; countAction(s, u);
  const zn = { id: SHIELD.id, team: u.team, by: u.id, x: tiles[0].x, z: tiles[0].z, n: Math.min(size.n, s.board.length), turns: SHIELD.turns, tiles };
  s.zones = zonesOf(s).filter((q) => q.id !== SHIELD.id || q.team !== u.team).concat([zn]);
  const inside = livingUnits(s, u.team).filter((o) => domed(s, o)).map((o) => o.id), hot = rng() < 0.5;
  return { type: 'shield', unitId: u.id, team: u.team, size: id, cost: size.cost, zone: zn, inside, hot, mood: shiftMood(s, u, hot ? size.push : -size.push) };
}
function calmBack(u) { const from = u.type; u.type = u.base; delete u.formLeft; u.mood = 0; return { type: 'mood', unitId: u.id, team: u.team, from, to: u.type }; }
const sanctuaryCut = (s, u) => (zonesOf(s).some((zn) => zn.id === 'sanctuary' && zn.team === u.team && inZone(zn, u)) ? 1 - MONSTER_ULTS.forestGolem.cut : 1);
// Maelstrom: an enemy whirlpool under the unit doubles the AP cost of its moves.
export const inMaelstrom = (s, u) => zonesOf(s).some((zn) => zn.id === 'maelstrom' && zn.team !== u.team && inZone(zn, u) && !shut(s, zn, u));
// A flamethrower's stream (fire Therma's Meltdown): the tile in front of her, then 3 wide up to `reach`. Tall obstacles, walls and domes stop it.
export const JET_DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function jetTiles(s, from, [dx, dz], reach) {
  const out = [];
  for (let i = 1; i <= reach; i++) for (const o of i === 1 ? [0] : [0, -1, 1]) {
    const t = { x: from.x + dx * i - dz * o, z: from.z + dz * i + dx * o };
    if (inBounds(t.x, t.z) && !CONFIG.terrain[terrainAt(s, t.x, t.z)].tall && clearLine(s, from, t) && !sealed(s, from, t)) out.push(t);
  }
  return out;
}
// The stream that covers the tapped tile (the four never overlap).
export const jetAt = (s, from, reach, x, z) => JET_DIRS.map((d) => jetTiles(s, from, d, reach)).find((l) => l.some((t) => t.x === x && t.z === z)) || null;
// Where Seraphina can land: free ground within reach, over anybody and anything, but not into or out of a dome. Held or on a string she can only
// come down where she stands.
export function slamSpots(s, u, m = monsterUltOf(u.type)) {
  const out = [{ x: u.x, z: u.z }]; if (held(u) || onLeash(s, u) || treeRooted(s, u)) return out;
  for (let z = Math.max(0, u.z - m.range); z <= Math.min(SIZE - 1, u.z + m.range); z++) for (let x = Math.max(0, u.x - m.range); x <= Math.min(SIZE - 1, u.x + m.range); x++) if ((x !== u.x || z !== u.z) && standsOn(u, terrainAt(s, x, z)) && !unitAt(s, x, z) && !sealed(s, u, { x, z })) out.push({ x, z });
  return out;
}
export function mUltTargets(s, u) {
  const m = monsterUltOf(u.type); if (!m) return [];
  if (m.kind !== 'tile') return [{ x: u.x, z: u.z }];
  if (m.reach) return JET_DIRS.flatMap((d) => jetTiles(s, u, d, m.reach));
  if (m.play === 'slam') return slamSpots(s, u, m);
  const out = [];
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) if (chebyshev(u, { x, z }) <= m.range && !sealed(s, u, { x, z })) out.push({ x, z });
  return out;
}
// One pulse of a lasting effect (on cast and at the start of each later owner turn). Adds hits/heals to ev.
function mUltPulse(s, id, team, src, ev) {
  const m = ultById(id, src.type);
  if (id === 'infernoAura' || id === 'maelstrom') {
    const zn = id === 'maelstrom' ? src : { x: src.x, z: src.z, r: 1 };
    const caster = id === 'maelstrom' ? unitById(s, src.by) : src;
    const type = caster && caster.type !== 'symbol' ? caster.type : (id === 'maelstrom' ? 'seaSerpent' : 'flameDragon');
    const foes = livingUnits(s, opposing(team)).filter((f) => !beyond(null, f) && !shut(s, zn, f) && (id === 'infernoAura' ? chebyshev(f, src) <= 1 : inZone(zn, f)));
    for (const f of foes) {
      if (s.winner) break;
      const dmg = Math.max(1, Math.round(m.dmg * elementalMultiplier(type, f.type)));
      ev.hits.push(hit(s, { team }, f, grow(s, team, f, dmg)));
    }
  } else if (id === 'meltdown') {   // the stream itself, later the burning ground
    for (const f of livingUnits(s, opposing(team)).filter((o) => !beyond(null, o) && inZone(src, o) && !shut(s, src, o))) {
      if (s.winner) break;
      ev.hits.push(hit(s, { team }, f, grow(s, team, f, Math.max(1, Math.round((ev.type === 'mult' ? m.dmg : m.ground) * elementalMultiplier('thermaFire', f.type))))));
    }
  } else if (id === 'sanctuary') {
    for (const a of livingUnits(s, team)) {
      if (isProp(a) || cfgOf(a).isSymbol || !inZone(src, a) || a.hp >= a.maxHp) continue;
      const h = Math.min(m.heal, a.maxHp - a.hp); a.hp += h; ev.heals.push({ unitId: a.id, heal: h, hpAfter: a.hp, at: { x: a.x, z: a.z } });
    }
  } else if (id === 'whiteAura') {
    for (const a of [...livingUnits(s, team), ...downedOf(s, team)]) if (!isProp(a) && inAura(src, a) && a.hp < a.maxHp) healUp(s, ev, a, src.heal);
  } else if (id === 'bloodFrenzy') {
    const d = Math.min(m.drain, src.hp - 1);
    if (d > 0) { src.hp -= d; ev.drains = (ev.drains || []).concat([{ unitId: src.id, damage: d, hpAfter: src.hp }]); }
  }
}
// Every tile an ULT cast on (x, z) covers: a cross, a stream or a square (screen, faces and the AI ask).
export function mUltArea(s, u, x, z, m = monsterUltOf(u.type)) {
  if (m.reach) return jetAt(s, u, m.reach, x, z) || [];
  const at = m.kind === 'tile' ? { x, z } : { x: u.x, z: u.z }, r = m.radius || 0, out = [];
  for (let b = at.z - r; b <= at.z + r; b++) for (let a = at.x - r; a <= at.x + r; a++) if (inBounds(a, b) && (m.shape !== 'cross' || a === at.x || b === at.z) && !sealed(s, at, { x: a, z: b })) out.push({ x: a, z: b });
  return out;
}
const onTiles = (tiles, o) => tilesOf(o).some((q) => tiles.some((t) => t.x === q.x && t.z === q.z));
// Who the ULTs of Kael, Seraphina, Orphan Man, Cleo and Phattra catch (heroes.js), on both sides. The commander at the back never counts among one's own.
export const atOnce = (type) => !!HERO_ULTS2[type] || ['quake', 'slam', 'deadeye'].includes((monsterUltOf(type) || {}).play);
export function heroCaught(s, u, x = u.x, z = u.z) {
  if (monsterUltOf(u.type).play === 'deadeye') return deadEye(s, u);
  const m = monsterUltOf(u.type), tiles = mUltArea(s, u, x, z, m), own = livingUnits(s, u.team).filter((o) => !isProp(o) && !cfgOf(o).isSymbol);
  const inA = (o) => onTiles(tiles, o), foes = m.play === 'ward' ? [] : livingUnits(s, opposing(u.team)).filter((o) => !beyond(null, o) && !fogged(s, o) && inA(o));
  return { own: m.play === 'ward' ? own : m.play === 'wave' || m.play === 'quake' || m.play === 'slam' || m.play === 'break' ? [] : own.filter(inA), foes: m.play === 'break' ? foes.filter((o) => breakable(s, o)) : m.play === 'rewrite' ? foes.filter((o) => !isProp(o) && !cfgOf(o).isSymbol && !isBoss(s, o)) : foes, tiles };
}
// v2.240 Rio (rio.js). Who Dead-Eye hits: everybody he sees within its radius, and his contract wherever they are. `tiles` = what he sees.
function deadEye(s, u) {
  const m = monsterUltOf(u.type), tiles = [];
  for (let z = Math.max(0, u.z - m.radius); z <= Math.min(SIZE - 1, u.z + m.radius); z++) for (let x = Math.max(0, u.x - m.radius); x <= Math.min(SIZE - 1, u.x + m.radius); x++) if (!CONFIG.terrain[terrainAt(s, x, z)].tall && clearLine(s, u, { x, z }) && !sealed(s, u, { x, z })) tiles.push({ x, z });
  const foes = livingUnits(s, opposing(u.team)).filter((f) => !isProp(f) && !beyond(u, f) && !fogged(s, f) && !shut(s, u, f) && (f.id === u.contract || (chebyshev(f, u) <= m.radius && canSee(s, u, f, m.radius))));
  return { own: [], foes, tiles };
}
export const deadEyeDmg = (u, f, m = monsterUltOf(u.type)) => (f.id === u.contract ? m.marked : m.dmg);
// Who holds a contract on `f` (Rio alive), and the lines Quick-Draw covers right now.
export const hunterOf = (s, f) => s.units.find((r) => r.alive && r.contract === f.id && r.team !== f.team) || null;
export const watchLane = (s, r) => (r.alive && r.status && r.status.watch && r.status.watch.shots > 0 && !halted(r) && !r.frozen && !stunned(s, r) ? laneTiles(r, r.status.watch.dir, r.status.watch.len, s.board, s) : []);
// The first Quick-Draw line of theirs somebody would walk onto on this path: {by, i (step), at} or null.
export function laneShot(s, u, path) {
  const lanes = []; for (const r of livingUnits(s, opposing(u.team))) { const lane = watchLane(s, r); if (lane.length && !shut(s, r, u)) lanes.push([r, lane]); }
  if (!lanes.length || isProp(u)) return null;
  for (let i = 0; i < path.length; i++) for (const [r, lane] of lanes) if (onTiles(lane, { ...u, x: path[i].x, z: path[i].z })) return { by: r, i, at: { x: path[i].x, z: path[i].z } };
  return null;
}
export const watchDamage = (s, r, f) => previewDamage(s, r, f, { scale: RIO.watchDmg, ability: true }).normal;
const breakable = (s, o) => !isProp(o) && !cfgOf(o).isSymbol && !o.cmd && !isBoss(s, o) && !o.frozen && !thawed(s, o);
// v2.233 Somebody is hit and thrown one tile back. Blocked = a bit more damage; over an edge or a gap (Azurea) = they fall. Never pushed:
// commanders, bosses, two-tile giants, walls, whoever stands in a Tree Aura.
function knock(s, u, f, dmg, [dx, dz], ev) {
  const x = f.x + dx, z = f.z + dz, firm = isProp(f) || cfgOf(f).isSymbol || f.cmd || isGiant(f) || isBoss(s, f) || treeCut(s, f) < 1 || !(dx || dz);
  const land = inBounds(x, z), free = land && !unitAt(s, x, z) && standsOn(f, terrainAt(s, x, z)) && !sealed(s, f, { x, z }), crash = !firm && !free, fell = crash && s.fall && !lowest(s, f) && (!land || terrainAt(s, x, z) === 'Void');
  const r = hit(s, u, f, dmg + (crash && !fell ? PAIR.crash : 0)); ev.hits.push(r); if (crash && !fell) { r.crashed = true; r.crash = PAIR.crash; }
  if (!f.alive || firm || r.fogged) return;
  const from = { x: f.x, z: f.z }, mz = medicOf(s, f);
  if (free) { f.x = x; f.z = z; if (mz) { mz.x = x; mz.z = z; } ev.pushes.push({ unitId: f.id, from, to: { x, z } }); }
  else if (fell) { ev.pushes.push({ unitId: f.id, from, to: { x, z }, fell: true }); r.fell = true; r.damage += f.hp; f.hp = 0; f.alive = false; r.killed = true; r.hpAfter = 0; checkWipeout(s); }
}
// v2.254 A crit streak (STREAK in multiHit.js): one tile straight back, no damage and no fall. Returns {unitId, from, to} or null.
function shove(s, a, f) {
  const far = chebyshev(a, f) || 1, step = (d) => Math.sign(d) * Math.round(Math.abs(d) / far), dx = step(f.x - a.x), dz = step(f.z - a.z), x = f.x + dx, z = f.z + dz;
  if (isProp(f) || cfgOf(f).isSymbol || f.cmd || isGiant(f) || isBoss(s, f) || treeCut(s, f) < 1 || onLeash(s, f) || roped(f) || !(dx || dz)) return null;
  if (!inBounds(x, z) || unitAt(s, x, z) || !standsOn(f, terrainAt(s, x, z)) || sealed(s, f, { x, z })) return null;
  const from = { x: f.x, z: f.z }, mz = medicOf(s, f); f.x = x; f.z = z; if (mz) { mz.x = x; mz.z = z; }
  return { unitId: f.id, from, to: { x, z } };
}
// They turn into the beast for the rest of the fight: 0 AP, no action, the same share of health.
export const canTurn = (s, u) => !!CONFIG.monsters[u.type].turnsInto && u.alive && !s.winner && s.turn === u.team && !u.frozen && !stunned(s, u) && !halted(u);
export function performTurn(s, u) {
  if (!u || !canTurn(s, u)) return null;
  const from = u.type, to = CONFIG.monsters[from].turnsInto, share = u.hp / u.maxHp;
  u.maxHp = Math.round(u.maxHp * CONFIG.monsters[to].hp / CONFIG.monsters[from].hp); u.hp = Math.max(1, Math.round(u.maxHp * share)); u.base = u.base || from; u.type = to; if (u.cut) u.cut.hp = cutLine(u);
  return { type: 'turn', unitId: u.id, team: u.team, from, to, hp: u.hp, maxHp: u.maxHp };
}
function heroUlt(s, u, m, x, z, ev) {
  const { own, foes, tiles } = heroCaught(s, u, x, z); ev.area = tiles; ev.play = m.play; ev.units = [];
  const strike = (dmg) => { ev.damage = dmg; for (const f of foes) { if (s.winner) break; ev.hits.push(hit(s, { team: u.team }, f, grow(s, u.team, f, dmg))); } };
  if (m.play === 'deadeye') { for (const f of foes.slice().sort((a, b) => (b.id === u.contract) - (a.id === u.contract))) { if (s.winner) break; const big = f.id === u.contract; ev.hits.push({ ...hit(s, u, f, grow(s, u.team, f, deadEyeDmg(u, f, m))), big }); } }
  else if (m.play === 'quake') {   // Overdrive: whoever stands farthest away goes first, so nobody is pushed into a tile that is about to be free
    ev.damage = m.dmg; ev.pushes = [];
    for (const f of foes.slice().sort((a, b) => chebyshev(b, u) - chebyshev(a, u))) {
      if (s.winner) break; knock(s, { team: u.team }, f, grow(s, u.team, f, m.dmg), [Math.sign(f.x - u.x), Math.sign(f.z - u.z)], ev);
      if (f.alive && !isProp(f) && !cfgOf(f).isSymbol && !f.cmd) f.burn = { dmg: PAIR.burn, turns: PAIR.burnTurns, by: u.team };
    }
  } else if (m.play === 'slam') {   // she is there before it hits
    ev.from = { x: u.x, z: u.z }; u.x = x; u.z = z; ev.halted = []; ev.damage = m.dmg;
    for (const f of foes) { if (s.winner) break; const r = hit(s, { team: u.team }, f, grow(s, u.team, f, m.dmg)); if (!r) continue; ev.hits.push(r); if (!r.fogged && halt(s, f)) ev.halted.push(f.id); }
    if (!s.winner) checkReach(s, u);
  } else if (m.play === 'wave') strike(crossDamage(u, m));
  else if (m.play === 'burst') { ev.freed = own.filter((o) => cleanse(o)).map((o) => o.id); strike(m.dmg); }
  else if (m.play === 'ward') for (const o of own) { setStatus(o, 'ward', { hp: m.ward, turns: m.turns }); ev.units.push(o.id); }
  else if (m.play === 'break') for (const o of foes) { o.frozen = { by: u.team }; ev.units.push(o.id); }
  else { for (const o of own) { o.hype = { by: u.team, turns: m.turns }; ev.units.push(o.id); } ev.jammed = foes.map((o) => { setStatus(o, 'jam', { by: u.team, turns: 2 }); return o.id; }); }
}
export function performMonsterUlt(s, u, x = u.x, z = u.z) {
  useBoard(s);
  const m = u && monsterUltOf(u.type);
  if (!m || s.winner || s.turn !== u.team || !u.alive || !commanderOfTeam(s, u.team) || ultThisTurn(s, u.team) || !mUltCharged(s, u) || mUltSpent(s, u) || mUltBlocked(s, u)) return null;
  const at = m.kind === 'tile' ? { x, z } : { x: u.x, z: u.z };
  if (m.kind === 'tile' && !mUltTargets(s, u).some((p) => p.x === x && p.z === z)) return null;
  const g = s.ult[u.team]; spendUlt(s, u.team, barKey(u)); g.spent[ultKey(u)] = Number(g.spent[ultKey(u)] || 0) + 1;
  const ev = { type: 'mult', id: m.id, name: m.name, unitId: u.id, team: u.team, at, turns: m.turns, hits: [], heals: [] };
  if (atOnce(u.type)) heroUlt(s, u, m, x, z, ev);
  else if (m.id === 'reSummon') { const r = recall(s, u); ev.ids = r ? r.ids : []; }
  else if (m.id === 'humanDrug') { u.drug = GLASSES.ult.times; ev.times = u.drug; }
  else if (m.id === 'panic') {
    for (const f of panicFoes(s, u)) { if (s.winner) break; ev.hits.push(hit(s, { team: u.team }, f, grow(s, u.team, f, Math.max(1, Math.round(m.dmg * elementalMultiplier('thermaIce', f.type)))))); }
    ev.iced = panicList(s, u).map((o) => { const at = nextStamp(s, o.team); setStatus(o, 'stun', at); setStatus(o, 'iced', at); o.stunTurn = s.turnNumber; return o.id; });
  }
  else if (m.id === 'infernoAura' || m.id === 'bloodFrenzy') { setStatus(u, m.id, { turns: m.turns }); if (m.id === 'infernoAura') mUltPulse(s, m.id, u.team, u, ev); }
  else { const zn = m.reach ? { id: m.id, team: u.team, by: u.id, x: u.x, z: u.z, r: m.reach, turns: m.turns, tiles: jetAt(s, u, m.reach, x, z) } : { id: m.id, team: u.team, by: u.id, x: at.x, z: at.z, r: m.radius, turns: m.turns }; s.zones = zonesOf(s).concat([zn]); mUltPulse(s, m.id, u.team, zn, ev); ev.zone = zn; }
  syncDeaths(s);
  return ev;
}
// Start of `team`'s turn: every lasting monster-ULT effect of that team counts down, then pulses if still active.
function mUltTurnStart(s, team) {
  const events = [];
  const tick = (id, src, unitId) => {
    const ev = { type: 'mtick', id, team, unitId, hits: [], heals: [] };
    mUltPulse(s, id, team, src, ev);
    if (ev.hits.length || ev.heals.length || ev.drains) events.push(ev);
  };
  for (const u of livingUnits(s, team)) for (const id of ['infernoAura', 'bloodFrenzy']) {
    const st = u.status && u.status[id]; if (!st || s.winner) continue;
    if (--st.turns <= 0) { delete u.status[id]; events.push({ type: 'mtick', id, team, unitId: u.id, ended: true, hits: [], heals: [] }); } else tick(id, u, u.id);
  }
  for (const zn of zonesOf(s).slice()) {
    if (zn.team !== team || s.winner) continue;
    if (AURAS.has(zn.id) && !(unitById(s, zn.by) || {}).alive) { s.zones = s.zones.filter((q) => q !== zn); continue; }
    if (--zn.turns <= 0) { s.zones = s.zones.filter((q) => q !== zn); events.push({ type: 'mtick', id: zn.id, team, unitId: zn.by, ended: true, zone: zn, hits: [], heals: [] }); }
    else tick(zn.id, zn, zn.by);
  }
  return events;
}

/* ---------------------------- movement ---------------------------- */

export function enterCost(unit, terrain) {
  const c = cfgOf(unit);
  if (!Number.isFinite(CONFIG.terrain[terrain].move)) return Infinity;   // obstacles and gaps, even for the Symbol
  if (c.isSymbol) return 1;
  if (terrain === 'Water' && CONFIG.terrain.Water.impassableTo.includes(c.element) && !c.waterWalk) return c.flying && !c.footprint ? CONFIG.flyOverCost : Infinity;
  return CONFIG.terrain[terrain].move;
}
// v2.203 flyers over water (Justin: "hover over water tiles ... only for 1 turn ... forced to land ... Tired"). They may end a move
// over water. `u.hover` = how many of its own turns in a row ended there; at CONFIG.hoverTurns it drops onto the nearest free land.
export const hoversAt = (u, terrain) => { if (terrain !== 'Water') return false; const c = cfgOf(u); return !!c.flying && !c.footprint && !c.isSymbol && !c.waterWalk && CONFIG.terrain.Water.impassableTo.includes(c.element); };
export const overWater = (s, u) => u.alive && hoversAt(u, terrainAt(s, u.x, u.z));
export const mustLand = (s, u) => (u.hover || 0) >= CONFIG.hoverTurns - 1 && overWater(s, u);   // this turn is its last one up there
export const tired = (u) => !!(u.status && u.status.tired);
// Standing on it for good, not just flying over it (where somebody may be put down: start tiles, the bench, a revival).
export const standsOn = (u, terrain) => !hoversAt(u, terrain) && Number.isFinite(enterCost(u, terrain));
export function landSpot(s, u) {
  const domes = domesOf(s), roof = domeIn(domes, u.x, u.z), home = symbolOf(s, u.team), far = (x, z, o) => Math.hypot(x - o.x, z - o.z);
  let best = null;
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
    const t = terrainAt(s, x, z), c = cfgOf(u); if (!standsOn(u, t) || unitAt(s, x, z, u) || domeIn(domes, x, z) !== roof) continue;
    const bad = (t === 'Lava' && c.element !== 'Fire' && !c.lavaImmune) || (s.doomed || []).some((q) => q.x === x && q.z === z);
    const v = [chebyshev({ x, z }, u), bad ? 1 : 0, far(x, z, u), home ? far(x, z, home) : 0];   // nearest first; equally near: solid ground, then toward its own base
    const i = best ? v.findIndex((n, k) => Math.abs(n - best.v[k]) > 1e-9) : 0;
    if (!best || (i >= 0 && v[i] < best.v[i])) best = { x, z, v };
  }
  return best && { x: best.x, z: best.z };
}
function forceLand(s, u, why) {
  const to = landSpot(s, u); if (!to) return null;   // no free land anywhere: it stays up
  const from = { x: u.x, z: u.z }, mz = medicOf(s, u);
  u.x = to.x; u.z = to.z; if (mz) { mz.x = to.x; mz.z = to.z; }
  delete u.hover; setStatus(u, 'tired', nextStamp(s, u.team));
  return { type: 'land', why, unitId: u.id, team: u.team, from, to };
}
// The end of a team's turn: whoever is still over water. Also anybody whose borrowed wings just ran out up there.
function hoverTurn(s, lostWings) {
  const out = [];
  for (const u of s.units) {
    if (!u.alive) continue;
    if (lostWings.includes(u)) { if (!cfgOf(u).isSymbol && !Number.isFinite(enterCost(u, terrainAt(s, u.x, u.z)))) { const ev = forceLand(s, u, 'wings'); if (ev) out.push(ev); } continue; }
    if (u.team !== s.turn) continue;
    if (!overWater(s, u)) { delete u.hover; continue; }
    u.hover = (u.hover || 0) + 1;
    if (u.hover >= CONFIG.hoverTurns) { const ev = forceLand(s, u, 'hover'); if (ev) out.push(ev); }
  }
  return out;
}

// Natural movement styles (cfg.movement):
//   walk   (default) 1 tile per step, AP = terrain cost (forest 2).
//   stride may cover 2 tiles in a straight line for one step: AP = ceil((cost1 + cost2) / 2), so plains = 1 AP for 2 tiles.
//          Both tiles must be clear. Single steps are allowed too.
//   hop    only jumps: skips over 1 tile (anything: units, water) and lands 2 away. 2 AP per hop.
//   march  (Iron Knight, v2.12) 1 tile per step in any of 8 directions, diagonals included.
// `maxTiles` (the Move stat) caps the terrain-weighted distance of one move; AP is charged per step, but one
// move never costs more than CONFIG.moveApCap (2) AP, so a fast monster's full move is worth it (v2.12).
// Flying (cfg.flying, v2.12: Flame Dragon, Valkyrie): forest costs 1; water, low obstacles (crates) and gaps
// cost CONFIG.flyOverCost (2) to pass over. It may stop over water (v2.203, see hoverTurn), never over a crate or a gap. Never over units or tall obstacles. Flyers don't slide on ice.
// A charging Nova Cannon doubles the AP cost of every step (and the cap).
export const movementOf = (u) => cfgOf(u).movement || 'walk';
export function reachable(state, unit, maxTiles = cfgOf(unit).move) {
  useBoard(state);
  const medic = medicOf(state, unit); if (medic && cfgOf(unit).isSymbol) maxTiles = 2;   // White Aura: two tiles for 1 AP
  const mode = cfgOf(unit).isSymbol ? 'walk' : movementOf(unit);
  const apMult = (unit.status && (unit.status.charge || unit.status.chill)) || inMaelstrom(state, unit) ? 2 : 1;
  const domes = domesOf(state), roof = domeIn(domes, unit.x, unit.z), side = (x, z) => domeIn(domes, x, z) === roof;   // nobody walks through a dome
  const start = key(unit.x, unit.z);
  const dist = new Map([[start, 0]]), prev = new Map(), paths = new Map([[start, []]]), used = new Map([[start, 0]]);
  const giant = isGiant(unit);
  // A Colossus moves its whole body: every tile must be clear, and a step costs the dearest tile it newly enters.
  const free = giant ? (x, z) => tilesOf(unit, x, z).every((t) => inBounds(t.x, t.z) && side(t.x, t.z) && !unitAt(state, t.x, t.z, unit))
    : (x, z) => inBounds(x, z) && side(x, z) && !unitAt(state, x, z, unit);
  const flying = !!cfgOf(unit).flying && !giant;
  // Flyers: water/forest/crates/gaps cost 1 to pass over; `land` says where the move may end.
  const overCost = (x, z) => {
    const t = CONFIG.terrain[terrainAt(state, x, z)];
    return t.tall ? Infinity : terrainAt(state, x, z) === 'Forest' ? 1 : CONFIG.flyOverCost;
  };
  const costAt = flying ? (x, z) => Math.min(enterCost(unit, terrainAt(state, x, z)), overCost(x, z))
    : (x, z) => enterCost(unit, terrainAt(state, x, z));
  const land = flying ? (x, z) => Number.isFinite(enterCost(unit, terrainAt(state, x, z))) : () => true;
  const stepCost = giant ? (fx, fz, x, z) => {
    const had = new Set(tilesOf(unit, fx, fz).map((t) => key(t.x, t.z)));
    let c = 1;
    for (const t of tilesOf(unit, x, z)) if (!had.has(key(t.x, t.z))) c = Math.max(c, costAt(t.x, t.z));
    return c;
  } : (fx, fz, x, z) => costAt(x, z);
  // Nodes are (tile, tiles used) so a cheaper-in-AP but longer route never hides a shorter one.
  const seen = new Map([[start + ',0', 0]]);
  const open = [{ x: unit.x, z: unit.z, used: 0, ap: 0, path: [] }];
  while (open.length) {
    open.sort((a, b) => a.ap - b.ap || a.used - b.used);
    const cur = open.shift();
    if (seen.get(key(cur.x, cur.z) + ',' + cur.used) !== cur.ap) continue;
    const steps = [];
    for (const [dx, dz] of (mode === 'march' ? DIRS.concat(DIAGS) : DIRS)) {
      const x1 = cur.x + dx, z1 = cur.z + dz, x2 = cur.x + 2 * dx, z2 = cur.z + 2 * dz;
      // March: no squeezing diagonally between two blocked tiles.
      if (dx && dz && !(inBounds(cur.x + dx, cur.z) && Number.isFinite(costAt(cur.x + dx, cur.z))) && !(inBounds(cur.x, cur.z + dz) && Number.isFinite(costAt(cur.x, cur.z + dz)))) continue;
      if (mode !== 'hop' && free(x1, z1)) {
        const c1 = stepCost(cur.x, cur.z, x1, z1);
        if (Number.isFinite(c1)) {
          steps.push({ x: x1, z: z1, tiles: c1, ap: c1, path: [{ x: x1, z: z1 }] });
          if (mode === 'stride' && free(x2, z2)) {
            const c2 = stepCost(x1, z1, x2, z2);
            if (Number.isFinite(c2)) steps.push({ x: x2, z: z2, tiles: c1 + c2, ap: Math.ceil((c1 + c2) / 2), path: [{ x: x1, z: z1, stride: true }, { x: x2, z: z2, stride: true }] });
          }
        }
      }
      // Hop jumps anything short (units, water, crates, a 1-tile gap) but not a tall obstacle.
      if (mode === 'hop' && free(x2, z2) && Number.isFinite(costAt(x2, z2)) && !(inBounds(x1, z1) && CONFIG.terrain[terrainAt(state, x1, z1)].tall)) steps.push({ x: x2, z: z2, tiles: 2, ap: 2, path: [{ x: x2, z: z2, hop: true }] });
    }
    for (const st of steps) {
      const u2 = cur.used + st.tiles;
      if (u2 > maxTiles) continue;
      const ap = cur.ap + st.ap * apMult, nk = key(st.x, st.z) + ',' + u2;
      if (seen.has(nk) && seen.get(nk) <= ap) continue;
      seen.set(nk, ap);
      const path = cur.path.concat(st.path);
      open.push({ x: st.x, z: st.z, used: u2, ap, path });
      const k = key(st.x, st.z);
      if (!land(st.x, st.z)) continue;   // a flyer passing over water / trees-free / crates / a gap
      const cost = Math.min(medic ? Math.ceil(ap / 2) : ap, CONFIG.moveApCap * apMult);
      if (!dist.has(k) || cost < dist.get(k) || (cost === dist.get(k) && u2 < used.get(k))) {
        dist.set(k, cost); used.set(k, u2); paths.set(k, flying ? path.map((p) => ({ ...p, fly: true })) : path);
        prev.set(k, path.length > 1 ? key(path[path.length - 2].x, path[path.length - 2].z) : start);
      }
    }
  }
  if (!giant && !flying) iceSlide(state, unit, free, costAt, dist, prev, paths, used, start);
  // Special moves (slides / leaps) for a flat AP cost, on top of walking.
  const special = new Map();
  const origin = key(unit.x, unit.z);
  for (const sp of specialMoves(state, unit)) {
    sp.cost *= apMult;
    const k = key(sp.x, sp.z);
    if (!dist.has(k) || sp.cost <= dist.get(k)) { dist.set(k, sp.cost); prev.set(k, origin); special.set(k, sp); }
  }
  if (state.strings) for (const o of leashes(state, unit)) for (const k of [...dist.keys()]) if (k !== start) {   // Kwame's string
    const [x, z] = k.split(',').map(Number); if (chebyshev({ ...unit, x, z }, o.m) > o.len) { dist.delete(k); special.delete(k); }
  }
  return { dist, prev, special, paths };
}

// Ice (v2.11): a move that ends on ice slides 1 more tile in the direction of its last step, if that tile is
// free and enterable. So an ice tile is only a final destination when the slide is blocked.
function iceSlide(state, unit, free, costAt, dist, prev, paths, used, start) {
  const ice = (x, z) => CONFIG.terrain[terrainAt(state, x, z)].ice;
  const moved = [];
  for (const [k, path] of paths) {
    if (k === start || !path.length) continue;
    const last = path[path.length - 1];
    if (!ice(last.x, last.z)) continue;
    const before = path.length > 1 ? path[path.length - 2] : { x: unit.x, z: unit.z };
    const dx = Math.sign(last.x - before.x), dz = Math.sign(last.z - before.z);
    const nx = last.x + dx, nz = last.z + dz;
    if (free(nx, nz) && Number.isFinite(costAt(nx, nz))) moved.push({ k, to: key(nx, nz), path: path.concat([{ x: nx, z: nz, slide: true }]), ap: dist.get(k), u: used.get(k) });
  }
  for (const m of moved) { dist.delete(m.k); paths.delete(m.k); prev.delete(m.k); used.delete(m.k); }
  for (const m of moved) {
    if (m.to === start) continue;
    if (!dist.has(m.to) || m.ap < dist.get(m.to)) {
      dist.set(m.to, m.ap); paths.set(m.to, m.path); used.set(m.to, m.u);
      const pl = m.path[m.path.length - 2]; prev.set(m.to, key(pl.x, pl.z));
    }
  }
}

const NEW_MOVE_STYLE = { radiantDive: 'fly', phaseThrough: 'leap', magmaSurge: 'slide', undertow: 'slide', canopyVault: 'leap' };

// Landing tiles of the unit's signature movement (empty, enterable terrain).
export function specialMoves(state, unit) {
  useBoard(state);
  const sp = cfgOf(unit).special;
  if (!sp) return [];
  const out = [];
  const domes = domesOf(state), roof = domeIn(domes, unit.x, unit.z), side = (x, z) => domeIn(domes, x, z) === roof;
  const land = (x, z) => inBounds(x, z) && side(x, z) && !unitAt(state, x, z, unit) && Number.isFinite(enterCost(unit, terrainAt(state, x, z)));
  if (sp.kind === 'leap') {
    for (const [dx, dz] of sp.offsets) {
      const x = unit.x + dx, z = unit.z + dz;
      if (land(x, z)) out.push({ x, z, cost: sp.cost, style: 'leap', name: sp.name, path: [{ x, z }] });
    }
  } else if (NEW_SPECIAL_KINDS.includes(sp.kind)) {
    const style = NEW_MOVE_STYLE[sp.kind];
    for (const t of NEW_MONSTERS[unit.type].purpleMoveTiles(unit, { board: state.board, units: state.units })) {
      if (!land(t.x, t.z) || (t.path || []).some((q) => !side(q.x, q.z))) continue;
      out.push({ x: t.x, z: t.z, cost: sp.cost, style, name: sp.name, path: t.path });
    }
  } else if (sp.kind === 'slide') {
    for (const [dx, dz] of (sp.dirs === 'diag' ? DIAGS : DIRS)) {
      const path = [];
      for (let i = 1; i <= sp.max; i++) {
        const x = unit.x + dx * i, z = unit.z + dz * i;
        if (!inBounds(x, z) || !side(x, z)) break;
        const blocked = unitAt(state, x, z, unit) || !Number.isFinite(enterCost(unit, terrainAt(state, x, z)));
        if (blocked && !sp.fly) break;
        path.push({ x, z });
        if (i >= (sp.min || 1) && land(x, z)) out.push({ x, z, cost: sp.cost, style: sp.fly ? 'fly' : 'slide', name: sp.name, path: path.slice() });
      }
    }
  }
  return out;
}

export function pathTo(prev, from, x, z) {
  const path = [];
  let k = key(x, z);
  const start = key(from.x, from.z);
  let guard = 0;
  while (k !== start && k !== undefined && guard++ < 64) {
    const [px, pz] = k.split(',').map(Number);
    path.unshift({ x: px, z: pz });
    k = prev.get(k);
  }
  return path;
}

// Tiles the unit may move to right now (respects the AP pool).
export const isRooted = (u) => !!(u.status && (u.status.fortify || u.status.line || u.status.rime || u.status.roped || u.status.tired));   // a charging Solarion may still move (double AP)
// v2.18 action limits (Justin: "like the OG one, one movement one attack"): cfg.oneMove / cfg.oneAttack
// = that monster may move / attack only once per turn (a Last March free action still works).
export const movedOut = (s, u) => ((!!cfgOf(u).oneMove && u.movedAt === turnStamp(s)) || isBones(u) || doneFor(s, u)) && !(u.free && u.free.move);
export const attackedOut = (s, u) => (isBones(u) || swingsLeft(s, u) <= 0) && !(u.free && u.free.attack);
// Two actions per turn, attacks and skills alike (ACTIONS above).
const actionsUsed = (s, u) => (u.acted && u.acted.at === turnStamp(s) ? u.acted.n : 0);
export const actionsLeft = (s, u) => (s.actions ? Math.max(0, (cfgOf(u).actions || s.actions) - actionsUsed(s, u)) : Infinity);
// How many of them can still be attacks (the Iron Knight only ever has one attack).
export const swingsLeft = (s, u) => (cfgOf(u).oneAttack ? (u.attackedAt === turnStamp(s) ? 0 : Math.min(1, actionsLeft(s, u))) : actionsLeft(s, u));
export const doneFor = (s, u) => actionsLeft(s, u) <= 0;
const countAction = (s, u) => { if (s.actions) u.acted = { at: turnStamp(s), n: actionsUsed(s, u) + 1 }; };
const giveBack = (s, u) => { if (actionsUsed(s, u)) u.acted = { at: turnStamp(s), n: actionsUsed(s, u) - 1 }; };
export const isStrike = (ab) => !!ab && (ab.mult > 0 || ab.power > 0);
// v2.19 Shock Baton: a stunned unit skips its team's next turn (status.stun = that turn's stamp).
// Somebody who has just come in from the bench (safeZone.js) can't act this turn either.
export const justIn = (s, u) => !!u.cameIn && u.cameIn === turnStamp(s);
export const stunned = (s, u) => bound(s, u) || (!!(u.status && u.status.stun) && u.status.stun === turnStamp(s)) || justIn(s, u);
// Hit by the baton this round or the last one (the AI then looks for another target or another plan).
// v2.199 ice Therma. `rime` = feet frozen: no walking on that turn, everything else works. `iced` = frozen solid (a stun with its own look).
export const roped = (u) => !!(u.status && u.status.roped);   // tied to an object: the same as frozen feet, another look
export const held = (u) => !!(u.status && (u.status.rime || u.status.roped));
// Nobody is frozen two of their turns in a row, whether it was only the feet or all of them.
export const thawed = (s, f) => f.rimed !== undefined && f.rimed >= s.turnNumber - (f.team === 'enemy' ? 1 : 0);
export const canHold = (s, f) => !isProp(f) && !f.cmd && !cfgOf(f).isSymbol && !cfgOf(f).solid && !isBoss(s, f) && !fogged(s, f) && !held(f) && !thawed(s, f);
// Who Stay Back holds: the target and the enemies right next to them
export const holdList = (s, u, f) => livingUnits(s, f.team).filter((o) => chebyshev(o, f) <= ICE.spread && canHold(s, o) && !beyond(u, o) && !shut(s, u, o));
export const panicList = (s, u) => livingUnits(s).filter((o) => o !== u && !isProp(o) && !o.cmd && !cfgOf(o).isSymbol && !thawed(s, o) && !isBoss(s, o) && chebyshev(o, u) <= monsterUltOf(u.type).radius && !shut(s, u, o) && (o.team === u.team || (!fogged(s, o) && !beyond(null, o))));
// Every enemy the cold of Panic reaches: also commanders, strong bosses and whoever can't be frozen again yet.
export const panicFoes = (s, u) => livingUnits(s, opposing(u.team)).filter((o) => !isProp(o) && chebyshev(o, u) <= monsterUltOf(u.type).radius && !shut(s, u, o) && !fogged(s, o) && !beyond(null, o));
const nextStamp = (s, team) => (s.turnNumber + (team === s.turn || team === 'player' ? 1 : 0)) + ':' + team;   // that team's next turn
export const stunnedLately = (s, u) => u.stunTurn !== undefined && s.turnNumber - u.stunTurn <= 1;
export function movableTiles(state, unit) {
  if (state.winner || state.turn !== unit.team || !unit.alive || isRooted(unit) || unit.frozen || treeRooted(state, unit) || movedOut(state, unit) || stunned(state, unit) || isProp(unit)) return [];
  const r = reachable(state, unit);
  const out = [];
  const budget = unit.free && unit.free.move ? Infinity : state.ap;   // Last March: one free move
  for (const [k, cost] of r.dist) {
    if (cost <= 0 || cost > budget) continue;
    const [x, z] = k.split(',').map(Number);
    out.push({ x, z, cost });
  }
  return out;
}

/* ------------------------------ combat ------------------------------ */

// `from` lets the AI ask "what could I hit if I stood over there?"
export function attackTargets(state, unit, from = unit) {
  const c = cfgOf(unit);
  if (isDodge(state) && unit.team === 'player') return [];   // she won't hit him
  if ((c.isSymbol && !unit.solo) || c.turret || c.atk === 0 || (unit.status && unit.status.charge) || unit.frozen || attackedOut(state, unit) || stunned(state, unit) || calmed(state, unit)) return [];
  const at = from === unit ? unit : { type: unit.type, x: from.x, z: from.z };
  return state.units.filter((v) => v.alive && v.team !== unit.team && !fogged(state, v) && !beyond(unit, v) && chebyshev(v, at) <= c.range && canSee(state, at, v, c.range));
}

// Line of sight (v2.11): a shot from tile a to tile b is blocked if the straight line between the tile centres
// passes through the inside of a tall obstacle. Adjacent tiles always see each other.
// `skip` = the dome being shot at, it doesn't hide itself.
export function clearLine(state, a, b, skip = null) {
  const dx = b.x - a.x, dz = b.z - a.z, steps = Math.max(Math.abs(dx), Math.abs(dz)) * 6;
  if (steps <= 6) return true;
  const domes = domesOf(state).filter((d) => d !== skip), roof = domeIn(domes, a.x, a.z);
  for (let i = 1; i < steps; i++) {
    const px = a.x + dx * i / steps, pz = a.z + dz * i / steps;
    const tx = Math.round(px), tz = Math.round(pz);
    if ((tx === a.x && tz === a.z) || (tx === b.x && tz === b.z)) continue;
    if (Math.abs(px - tx) > 0.42 || Math.abs(pz - tz) > 0.42) continue;   // only the tile's inside, not its corners
    if (inBounds(tx, tz) && CONFIG.terrain[terrainAt(state, tx, tz)].tall) return false;
    if (domes.length && domeIn(domes, tx, tz) !== roof) return false;
    if (state.units && state.units.some((u) => u.alive && u.x === tx && u.z === tz && isProp(u) && !isDome(u))) return false;   // barricades soak shots
  }
  return true;
}
// Can unit/position A hit B within `range`? Multi-tile units use any pair of tiles in range with a clear line.
export function canSee(state, A, B, range) {
  const dome = isDome(B) ? B : null;
  if (dome ? cfgOf(dome).solid : sealed(state, A, B)) return false;
  if (dome) { const roof = domeAt(state, A.x, A.z); if (roof) return roof === dome; }   // from the inside: always in reach
  for (const p of tilesOf(A)) for (const q of tilesOf(B)) {
    const d = Math.max(Math.abs(p.x - q.x), Math.abs(p.z - q.z));
    if (d <= range && (d <= 1 || clearLine(state, p, q, dome))) return true;
  }
  return false;
}

// v2.33 (Justin: positioning and team comp should decide fights, not the element chart): the edge is small now.
export const ELEMENT_EDGE = { strong: 1.12, weak: 0.9 };
// Element a unit fights with: Cleo's Rewrite the Quota can shift it for a while (u.elx {el, by, turns}).
// Only the matchup changes; terrain perks (lava, forest, water) stay with the species.
export const matchEl = (u) => (u.elx && u.elx.el) || cfgOf(u).element;
const elOf = (x) => (typeof x === 'string' ? CONFIG.monsters[x].element : matchEl(x));
// Accepts unit types (base elements) or units (shifted elements count).
export function elementalMultiplier(a0, d0) {
  const a = elOf(a0), d = elOf(d0);
  if (CONFIG.elements[a].strong.includes(d)) return ELEMENT_EDGE.strong;
  if (CONFIG.elements[a].weak.includes(d)) return ELEMENT_EDGE.weak;
  return 1;
}
export function defenseMultiplier(type, terrain) {
  const c = CONFIG.monsters[type];
  if (terrain === 'Forest') return c.element === 'Wood' ? 1.2 : 0.9;
  if (terrain === 'Water' && c.element === 'Water') return 1.2;
  return 1;
}
export const attackMultiplier = (type, terrain) => (terrain === 'Lava' && CONFIG.monsters[type].element === 'Fire' ? 1.2 : 1);

// Damage forecast. attackerAt / defenderAt let callers evaluate hypothetical positions.
// Root Breaker: Wood attacks (basic + abilities) only count this share of a Water target's DEF.
export const ELEMENT_PIERCE = 0.75;   // v2.33: was 0.5 (half DEF) before elements were toned down
export const MARK_MULT = 1.25;
// v2.33 Spotted (Veiled Spy): the next hit the spotter's team lands deals x2. Pile-On: when a unit attacks, every
// OTHER foe standing next to it takes a free swing at PILE_ON of a normal hit (their ATK vs its DEF).
export const SPOT_MULT = 2;
export const PILE_ON = 0.35;
export const spotted = (u, team) => !!(u && u.status && u.status.spot && u.status.spot.by === team);
const daggerReady = (c, u) => !!c.hiddenDagger && !u.daggerUsed;
// Shifted or winged by its own side's Rewrite the Quota ("something they never thought they could be").
export const rewritten = (u) => !!((u.elx && u.elx.by === u.team) || (u.wings && u.wings.by === u.team));

export function previewDamage(state, attacker, defender, o = {}) {
  const ac = cfgOf(attacker), dc = cfgOf(defender);
  const aPos = o.attackerAt || attacker, dPos = o.defenderAt || defender;
  const aT = terrainAt(state, aPos.x, aPos.z), dT = terrainAt(state, dPos.x, dPos.z);
  let atk = ac.atk;
  if (attacker.status && attacker.status.stim) atk = Math.round(atk * ac.ability.atkMult);   // Contraband Stim
  if (o.counter && ac.counter) atk = Math.round(atk * ac.counter);
  const fort = defender.status && defender.status.fortify ? dc.ability.defMult : 1;
  const aEl = matchEl(attacker), dEl = matchEl(defender);
  const pierce = (CONFIG.elements[aEl].pierce || []).includes(dEl) ? ELEMENT_PIERCE : 1;  // Wood vs Water
  const msk = !o.counter && !o.ability && !!((o.part && o.part.i && o.part.msk) || (attacker.status && attacker.status.masterstroke));   // v2.39 Masterstroke
  let defCut = msk ? 0 : o.defPierce ? 1 - o.defPierce : 1;                               // Horus Strike
  if (state.field && !o.counter) defCut *= 1 - teamUp(state, attacker, 'pierce', aPos);        // v2.56 advisor: Falcon's Eye
  const sqd = squadDef(state, defender, dPos);                                              // v2.41 Cellar Squad
  let raw = Math.max(3, atk * attackMultiplier(attacker.type, aT) - (dc.def + sqd) * fort * defenseMultiplier(defender.type, dT) * pierce * defCut * 0.42);
  if (ac.lavaAttackBonus && aT === 'Lava') raw += ac.lavaAttackBonus; // Pyroclast: Magma Surge bonus
  const mult = elementalMultiplier(attacker, defender);
  raw *= mult;
  if (dc.meltBy && aEl === dc.meltBy) raw *= dc.meltMult;      // Fire melts Glacier Walls
  if (defender.status && defender.status.mark) raw *= MARK_MULT;   // Mark Target: +25% from all sources
  if (o.scale) raw *= o.scale;                                        // ability multipliers (Eruption etc.)
  const basic = !o.counter && !o.ability, hits = basic ? hitsOf(attacker.type) : 1, part = basic ? o.part : null, later = !!(part && part.i);   // v2.205 double / triple hits (multiHit.js)
  const spot = !o.counter && !later && spotted(defender, attacker.team);
  if (spot) raw *= SPOT_MULT;                                         // Spotted: x2, used up by this hit
  if (!o.counter && attacker.zerk) raw *= 1 + RAGE.dmg;               // London Beak, berserk
  if (defender.zerk) raw *= 1 + RAGE.hurt;
  if (!o.counter && rewritten(attacker)) raw *= 1 + CMD.rewriteAtk;
  if (!o.counter && attacker.lead === 'cleo' && !attacker.cmd) raw *= 1 + (ac.human ? CMD.cleoHumanDmg : CMD.cleoDmg);   // Sun-Called   // Rewrite the Quota: Cleo's own people
  if (!o.counter && attacker.lead === 'hero' && !attacker.cmd) raw *= 1 + CMD.heroDmg;        // v2.64 the player's own character: Field Orders
  if (ac.grit && attacker.hp < attacker.maxHp / 2) raw *= 1 + ac.grit;                       // young Kael: Stand Your Ground
  const dagger = !o.counter && !o.ability && daggerReady(ac, attacker);
  if (dagger) raw *= ac.hiddenDagger;                                 // Tray Servant's first attack
  const vessel = !o.counter && (o.vessel != null ? o.vessel : vesselBonus(state, attacker));   // Phattra: moved 2+ tiles
  if (vessel) raw *= 1 + CMD.phattraDash;
  if (state.alone && state.alone[attacker.team] && !attacker.solo) raw *= 1 - state.alone[attacker.team];   // Fire Aura: everybody else steps back
  if (!o.counter && attacker.fume) raw *= 1 + SOOTHE.anger * attacker.fume;                  // v2.183 had to listen to Rafi
  if (!o.counter && attacker.hype) raw *= 1 + CMD.hypeDmg;                                   // v2.39 Glasses Off: HYPE
  if (attacker.status) raw *= glassesMult(attacker);                                         // v2.194 Therma: calmed / fired up
  const first = later ? !!part.first : basic && ((attacker.lead === 'seraphina' && !attacker.cmd) || ac.quotaEnergy) && attacker.struckAt !== turnStamp(state);
  if (first) raw *= 1 + CMD.seraFirst;                                                       // v2.39 Quota Energy
  if (!o.counter && attacker.status && attacker.status.bloodFrenzy) raw *= MONSTER_ULTS.shadowFiend.dmgMult;   // Blood Frenzy
  const led = !o.counter && ledBy(state, attacker, aPos);
  if (led) raw *= 1 + ORPHAN.leadDmg;                                                       // v2.41 Natural Leader
  const close = !o.counter && !o.ability && ac.closeShot && chebyshev(aPos, dPos) <= 1;
  if (close) raw *= ac.closeShot;                                                            // Ezra point-blank
  const line = lineCut(state, defender, dPos);
  raw *= line;                                                                               // Hold the Line
  if (state.field) { raw *= (1 + (o.counter ? 0 : teamUp(state, attacker, 'dmg', aPos))) * (1 - teamUp(state, defender, 'guard', dPos)); }   // v2.41 advisor team-up
  if (state.domes) raw *= (1 + (o.counter ? 0 : stackBonus(attacker).atk)) * (1 - stackBonus(defender).def);   // stacks from a dome
  raw *= grownMult(state, attacker.team, defender) * shell(state, defender);
  if (defender.status && defender.status.still) raw *= 1 - GLASSES.still[stillOf(defender)];   // v2.205 Therma calmed herself
  if (domed(state, o.defenderAt ? { ...defender, x: dPos.x, z: dPos.z } : defender)) raw *= 1 - SHIELD.cut;
  if (state.zones) { const at = o.defenderAt ? { ...defender, x: dPos.x, z: dPos.z } : defender; raw *= sanctuaryCut(state, at) * treeCut(state, at); }   // Sanctuary Grove
  const shield = defender.status && defender.status.aegis && !o.ignoreShield && !later ? 0.5 : 1;  // Valkyrie's Aegis
  // Basic attacks only (not counters, not abilities): ranger aim bonus, then the defender's guard/parry.
  const prof = ac.unitClass === 'ranger' ? (ac.aim || { miss: 1, ...AIM_BONUS }) : null;
  const bonus = basic && prof && (o.aim === 'green' || o.aim === 'gold') ? prof[o.aim] : 0;
  const missMult = basic && prof && o.aim === 'miss' ? prof.miss : 1;      // only a real missed tap; no tap = base
  const gf = basic && !defender.frozen && !first ? guardFactor(defender.type, later && o.parry === 'perfect' ? 'miss' : o.parry) : 1;   // a frozen defender can't guard; Quota Energy can't be guarded
  const fin = (v) => guarded(Math.max(1, Math.round(v * shield * missMult)) + bonus, gf);
  let normal = fin(raw), crit = fin(raw * CONFIG.critMultiplier);
  if (part) { normal = shareOf(normal, hits, part.i); crit = Math.max(normal, shareOf(crit, hits, part.i)); }
  else if (hits > 1 && (spot || shield < 1 || o.parry === 'perfect')) {   // these only meet the first hit: add the hits up one by one
    normal = crit = 0;
    for (let i = 0; i < hits; i++) { const p = previewDamage(state, attacker, defender, { ...o, part: { i, first, msk } }); normal += p.normal; crit += p.crit; }
  }
  return {
    normal, crit, hits,
    guard: gf, bonus, missMult,
    mult, moodDome: domed(state, defender), pierce: pierce < 1, vessel: !!vessel, spot, dagger, masterstroke: msk, first, tree: !!(state.zones && defender.team !== attacker.team && treeCut(state, defender) < 1), weak: !!(state.alone && state.alone[attacker.team] && !attacker.solo), led, close, line: line < 1, squad: sqd > 0,
    critChance: ac.crit + (state.field && !o.counter ? teamUp(state, attacker, 'crit', aPos) : 0)
  };
}

export function canAttack(state, attacker, defender) {
  return !state.winner && attacker.alive && defender.alive && state.turn === attacker.team && attacker.team !== defender.team &&
    (state.ap >= hitCost(attacker) || !!(attacker.free && attacker.free.attack)) && attackTargets(state, attacker).includes(defender);
}

function resolveHit(state, a, d, counter, rng, t = {}, part = null) {
  const p = previewDamage(state, a, d, { counter, aim: t.aim, parry: t.parry, part });
  const crit = rng() < cfgOf(a).crit + (state.field ? teamUp(state, a, 'crit') : 0);   // v2.56 advisor: Whispered Weakness
  const damage = crit ? p.crit : p.normal;
  const shielded = consumeAegis(d);
  const rd = {}, taken = redirect(state, d, damage, a.team, rd);
  if (!counter) { a.struckAt = turnStamp(state); if (p.masterstroke && a.status) delete a.status.masterstroke; }
  if (part && !part.i) Object.assign(part, { first: p.first, msk: p.masterstroke });   // counts for the whole attack
  const before = d.hp;
  breakStealth(a); breakStealth(d);
  d.hp = Math.max(0, d.hp - taken);
  charge(state, a.team, d, before - d.hp);
  if (p.spot) delete d.status.spot;
  if (p.dagger) a.daggerUsed = true;
  let leech = 0;   // Blood Frenzy: the Fiend heals part of what its own attacks deal
  if (!counter && a.alive && a.status && a.status.bloodFrenzy) { leech = Math.min(a.maxHp - a.hp, Math.round((before - d.hp) * MONSTER_ULTS.shadowFiend.steal)); a.hp += leech; }
  cutDeath(state, a.team, d, rd);
  const killed = d.hp <= 0;
  if (killed) {
    d.alive = false;
    if (cfgOf(d).isSymbol) { state.winner = a.team; state.winReason = 'symbol'; }
    else checkWipeout(state);
  }
  return {
    ...rd, type: 'attack', leech, attackerHp: a.hp, shielded, spot: p.spot || undefined, dagger: p.dagger || undefined, attackerId: a.id, defenderId: d.id, damage: taken, crit, counter, killed, mult: p.mult,
    ...(part ? { part: part.i, of: p.hits } : {}),
    guard: counter ? null : guardLabel(d, part && part.i && t.parry === 'perfect' ? 'miss' : t.parry), aim: !counter && !(part && part.i) && (p.bonus || p.missMult < 1) ? t.aim : null, bonus: counter ? 0 : p.bonus,
    ranged: cfgOf(a).range > 1 && !counter, hpAfter: d.hp, from: { x: a.x, z: a.z }, to: { x: d.x, z: d.z }
  };
}

function guardLabel(d, parry) {
  const c = cfgOf(d);
  if (c.unitClass !== 'defender') return null;
  if (c.parryType === 'auto') return 'guard';
  if (parry === 'perfect') return 'parry';
  return c.guardFallback ? 'fallback' : 'missed';
}

// Returns the list of events (hit, Counter-Strike after a perfect parry, then optional counterattack) or null.
// timing: { aim: 'miss'|'green'|'gold' (ranger attacker), parry: 'perfect'|'miss' (timed-parry defender) }.
// Missing timing = no tap (AI turns, sims): rangers get no bonus, timed defenders take the miss result.
export function performAttack(state, attacker, defender, rng = Math.random, timing = {}) {
  useBoard(state);
  if (!canAttack(state, attacker, defender)) return null;
  attacker.attackedAt = turnStamp(state);
  if (attacker.free && attacker.free.attack) attacker.free.attack = false;   // Last March
  else { state.ap -= hitCost(attacker); countAction(state, attacker); }
  const dc0 = cfgOf(defender);
  // A timed parry spends one of the defender's parries this turn (tap or not); out of parries = no parry.
  if (defender.frozen && timing.parry) timing = { ...timing, parry: undefined };   // frozen: no parry
  if (dc0.parryType === 'timed' && !timing.parry && state.cpu && state.cpu[defender.team] && parriesLeft(defender) > 0) timing = { ...timing, parry: rng() < parryChance(state, attacker, defender) ? 'perfect' : 'miss' };
  if (dc0.parryType === 'timed' && timing.parry) {
    if (parriesLeft(defender) > 0) defender.parryUsed = (defender.parryUsed || 0) + 1;
    else timing = { ...timing, parry: 'miss' };
  }
  const hits = hitsOf(attacker.type), part = hits > 1 ? { i: 0 } : null, events = [];
  do { events.push(resolveHit(state, attacker, defender, false, rng, timing, part)); } while (part && ++part.i < hits && !state.winner && defender.alive && attacker.alive);
  if (part) {   // v2.254 crit streaks: a bit of ULT charge per crit, two of them throw the victim one tile back
    let n = 0; for (const e of events) if (e.crit) { e.streak = ++n; if (state.ult && state.ult[attacker.team] && commanderOfTeam(state, attacker.team)) { gain(state, attacker.team, STREAK.pip); e.pip = STREAK.pip; } }
    if (n >= STREAK.shove && defender.alive && !state.winner) { const p = shove(state, attacker, defender); if (p) events[events.length - 1].push = p; }
  }
  if (part) Object.assign(events[events.length - 1], { last: true, total: events.reduce((n, e) => n + e.damage, 0), combo: events.map((e) => ({ damage: e.damage, crit: e.crit, pip: e.pip, spot: e.spot, guard: e.guard, aim: e.aim, bonus: e.bonus })) });
  if (!state.winner && defender.alive && attacker.alive && timing.parry === 'perfect' && dc0.parryType === 'timed' &&
      dc0.counterStrike && chebyshev(defender, attacker) <= dc0.range) {
    const damage = Math.min(attacker.hp, dc0.counterStrike);
    attacker.hp -= damage; breakStealth(attacker);
    charge(state, defender.team, attacker, damage);
    const killed = attacker.hp <= 0;
    if (killed) { attacker.alive = false; if (cfgOf(attacker).isSymbol) { state.winner = defender.team; state.winReason = 'symbol'; } else checkWipeout(state); }
    events.push({ type: 'attack', strike: true, attackerId: defender.id, defenderId: attacker.id, damage, crit: false, counter: true, killed, mult: 1,
      ranged: false, hpAfter: attacker.hp, from: { x: defender.x, z: defender.z }, to: { x: attacker.x, z: attacker.z } });
  }
  if (!state.winner && defender.alive && attacker.alive) {
    const dc = cfgOf(defender);
    // v2.10: only monsters with a `counter` multiplier (the Iron Knight) counterattack.
    if (dc.counter && !dc.isSymbol && dc.atk > 0 && !defender.frozen && chebyshev(defender, attacker) <= dc.range) events.push(resolveHit(state, defender, attacker, true, rng));
  }
  // v2.233 Respect Us!: the first one each turn who hits the beast from the next tile pays for it.
  if (!state.winner && cfgOf(defender).respect && defender.alive && attacker.alive && !defender.frozen && defender.bitAt !== turnStamp(state) && chebyshev(defender, attacker) === 1 && !sealed(state, defender, attacker)) {
    defender.bitAt = turnStamp(state); const r = hit(state, defender, attacker, PAIR.bite);
    events.push({ ...r, type: 'attack', strike: true, respect: true, attackerId: defender.id, defenderId: attacker.id, damage: r.damage, crit: false, counter: true, killed: r.killed, mult: 1,
      ranged: false, hpAfter: attacker.hp, from: { x: defender.x, z: defender.z }, to: { x: attacker.x, z: attacker.z } });
  }
  if (cfgOf(attacker).slips && attacker.alive && !state.winner && attacker.contract === defender.id && attacker.slipAt !== turnStamp(state)) {   // v2.240 Rio hit his contract
    attacker.slipAt = turnStamp(state); attacker.free = { ...(attacker.free || {}), move: true, steps: RIO.slip }; events[events.length - 1].slip = true;
  }
  // v2.33 Pile-On: every other foe next to the attacker gets a free swing at it.
  for (const n of pileOnFoes(state, attacker, defender)) {
    if (state.winner || !attacker.alive) break;
    events.push(pileHit(state, n, attacker));
  }
  syncDeaths(state);
  return events;
}

// Foes that would swing at `attacker` (standing at `at`) for attacking `defender`: adjacent, able to fight,
// not the target itself. Frozen, stunned, charging or fogged-out units, Symbols and props never swing.
export function pileOnFoes(state, attacker, defender, at = attacker) {
  if (attacker.zerk) return [];   // nobody wants to be near him
  const pos = at === attacker ? attacker : { type: attacker.type, x: at.x, z: at.z };
  return state.units.filter((n) => n.alive && n.team !== attacker.team && n !== defender && !isProp(n) && !n.frozen &&
    !(n.status && (n.status.stun || n.status.charge)) && !cfgOf(n).isSymbol && cfgOf(n).atk > 0 && chebyshev(n, pos) === 1 && !sealed(state, n, pos));
}
// Damage of one Pile-On swing (no crit, no guard, no counter).
export const pileDamage = (state, n, attacker, at = null) =>
  Math.max(1, previewDamage(state, n, attacker, { ability: true, scale: PILE_ON, ...(at ? { defenderAt: at } : {}) }).normal);
function pileHit(state, n, a) {
  const p = previewDamage(state, n, a, { ability: true, scale: PILE_ON });
  const shielded = consumeAegis(a);
  const rd = {}, damage = Math.min(a.hp, redirect(state, a, Math.max(1, p.normal), n.team, rd));
  a.hp -= damage; breakStealth(a); breakStealth(n);
  charge(state, n.team, a, damage);
  if (p.spot) delete a.status.spot;
  const killed = a.hp <= 0;
  if (killed) { a.alive = false; if (cfgOf(a).isSymbol) { state.winner = n.team; state.winReason = 'symbol'; } else checkWipeout(state); }
  return { ...rd, type: 'attack', pile: true, counter: true, shielded, attackerId: n.id, defenderId: a.id, damage, crit: false, killed, mult: p.mult,
    ranged: false, hpAfter: a.hp, from: { x: n.x, z: n.z }, to: { x: a.x, z: a.z } };
}

export function performMove(state, unit, x, z) {
  useBoard(state);
  if (state.winner || state.turn !== unit.team || !unit.alive || !inBounds(x, z) || isRooted(unit) || unit.frozen || treeRooted(state, unit) || movedOut(state, unit) || stunned(state, unit) || isProp(unit)) return null;
  const r = reachable(state, unit);
  const cost = r.dist.get(key(x, z));
  const freeMove = !!(unit.free && unit.free.move);
  if (cost === undefined || cost <= 0 || (!freeMove && cost > state.ap)) return null;
  const sp = r.special.get(key(x, z));
  const path = sp ? sp.path : r.paths.get(key(x, z));
  const from = { x: unit.x, z: unit.z };
  if (freeMove) unit.free.move = false; else state.ap -= cost;
  const bare = leavesCover(state, unit, x, z) ? true : undefined;
  if (struckNow(state, unit)) unit.ran = true;   // hit and walked off: Orphan Man can't cover them (hooks)
  unit.x = x; unit.z = z; unit.movedAt = turnStamp(state);
  const mz = medicOf(state, unit); if (mz) { mz.x = x; mz.z = z; }
  // Tiles travelled this turn (Phattra's No One's Vessel counts them).
  let n = 0, px = from.x, pz = from.z;
  for (const st of path || []) { n += Math.max(Math.abs(st.x - px), Math.abs(st.z - pz)); px = st.x; pz = st.z; }
  if (!path) n = Math.max(Math.abs(x - from.x), Math.abs(z - from.z));
  const stamp = turnStamp(state);
  const tied = stringsOf(state).length; syncStrings(state); const snap = stringsOf(state).length < tied || undefined;
  unit.trek = { at: stamp, n: (unit.trek && unit.trek.at === stamp ? unit.trek.n : 0) + n };
  // v2.240 Rio's Quick-Draw: shot on the first tile of his line, and whoever falls stays there. The walk goes on for everybody else.
  let react; const line = laneShot(state, unit, path || [{ x, z }]);
  if (line && !fogged(state, unit)) {
    const r = line.by, end = { x: unit.x, z: unit.z }; unit.x = line.at.x; unit.z = line.at.z; if (--r.status.watch.shots <= 0) delete r.status.watch;
    react = { by: r.id, i: line.i, at: line.at, hit: hit(state, r, unit, watchDamage(state, r, unit)) }; syncDeaths(state);
    if (!unit.alive) return { type: 'move', unitId: unit.id, from, to: line.at, path: path && path.slice(0, line.i + 1), cost, heal: 0, style: sp ? sp.style : 'walk', skill: sp ? sp.name : null, snap, react };
    unit.x = end.x; unit.z = end.z;
  }
  let heal = 0;
  const c = cfgOf(unit);
  if (onTerrain(state, unit, 'Forest') && c.forestHeal) { heal = Math.min(c.forestHeal, unit.maxHp - unit.hp); unit.hp += heal; }
  const wasAway = !!unit.home && !(from.x === unit.home.x && from.z === unit.home.z);
  const away = syncPost(state, unit);
  checkReach(state, unit);
  const snare = unit.team === 'enemy' && state.goal && state.goal.snares ? springSnare(state, unit, tilesOf(unit)) : undefined;
  let follow;   // v2.169 a weak escape from a boss that hunts one person: he turns after them (bossTells.js)
  if (unit.team === 'player' && !c.isSymbol && !state.winner && follows(state.tell, from, x, z)) {
    state.tell = followTell(state.tell, state.board, unit, symbolOf(state, 'player'), (i, j) => !!unitAt(state, i, j));
    follow = { by: state.tell.by, tiles: state.tell.tiles.slice() };
  }
  const post = away == null || away === wasAway ? undefined : away ? 'left' : 'back';   // Orphan Man left / returned to his post
  return { type: 'move', unitId: unit.id, from, to: { x, z }, path, cost, heal, style: sp ? sp.style : 'walk', skill: sp ? sp.name : null, post, snare, follow, snap, react, bare };
}

// Switches the active team, refills AP, applies start-of-turn lava damage.
export function endTurn(state) {
  useBoard(state);
  if (state.winner) return [];
  // v2.19: what ends with this turn: the Thug's stim, a stun that was served, and one turn of every mark this team placed.
  const ending = turnStamp(state);
  for (const u of state.units) {
    if (u.frozen && u.team === state.turn) u.rimed = state.turnNumber;   // v2.231 that was a turn spent frozen (thawed)
    const st = u.status; if (!st) continue;
    if (st.stim && u.team === state.turn) delete st.stim;
    if (st.stun && st.stun === ending) delete st.stun;
    if (st.iced && st.iced === ending) { delete st.iced; u.rimed = state.turnNumber; }
    if (st.leash && u.team === state.turn) delete st.leash;
    if (st.tired && st.tired === ending) delete st.tired;
    if (st.rime && st.rime === ending) { delete st.rime; u.rimed = state.turnNumber; }
    if (st.roped && st.roped === ending) { delete st.roped; u.rimed = state.turnNumber; }
    if (st.mark && st.mark.by === state.turn && --st.mark.turns <= 0) delete st.mark;
    if (st.spot && st.spot.by === state.turn && --st.spot.turns <= 0) delete st.spot;
    if (st.jam && st.jam.by === state.turn && --st.jam.turns <= 0) delete st.jam;
    if (st.calm && st.calm === ending) delete st.calm;
    if (st.hush && st.hush.until === ending) delete st.hush;
    if (st.halt && st.halt === ending) delete st.halt;
    if (st.fired && u.team === state.turn) delete st.fired;
    if (st.still && u.team !== state.turn) delete st.still;
    if (st.masterstroke && u.team === state.turn) delete st.masterstroke;
    if (st.chill && u.team === state.turn && --st.chill.turns <= 0) delete st.chill;
    if (st.ward && u.team === state.turn && --st.ward.turns <= 0) delete st.ward;
  }
  noteCamp(state, state.turn, SIZE);   // v2.258 does this side sit around its base? (campBreaker.js)
  const lostWings = [];
  // v2.33 Rewrite the Quota: element shifts and wings count down on the caster's turns; Cleo's opening rush ends.
  for (const u of state.units) {
    if (u.elx && u.elx.by === state.turn && --u.elx.turns <= 0) delete u.elx;
    if (u.wings && u.wings.by === state.turn && --u.wings.turns <= 0) { delete u.wings; lostWings.push(u); }
    if (u.rush && u.team === state.turn) delete u.rush;
    if (u.hype && u.hype.by === state.turn && --u.hype.turns <= 0) delete u.hype;
  }
  for (const u of state.units) if (u.alive && u.team === state.turn && stealthy(u)) { if (!u.loud) u.quiet = (u.quiet || 0) + 1; u.loud = false; }
  const calmed0 = [];   // v2.71 berserk counts down on his own turns
  for (const u of state.units) if (u.alive && u.zerk && u.team === state.turn && --u.zerk <= 0) { delete u.zerk; calmed0.push({ type: 'rage', phase: 'end', unitId: u.id, team: u.team }); }
  if (state.domes) for (const d of domesOf(state)) if (d.team !== state.turn) for (const u of underDome(state, d)) if (u.team === state.turn) u.domed = state.turnNumber;   // spent this turn locked in
  for (const u of state.units) if (u.solo && u.alive && u.team === state.turn && --u.solo.turns <= 0) { endSolo(state, u); calmed0.push({ type: 'mtick', id: 'fireAura', team: u.team, unitId: u.id, ended: true, hits: [], heals: [] }); }
  for (const u of state.units) if (u.alive && u.formLeft && u.formLeft < LOCKED && u.team === state.turn && --u.formLeft <= 0) calmed0.push(calmBack(u));   // v2.199 Therma is steady again
  calmed0.push(...hoverTurn(state, lostWings));
  for (const u of state.units) if (!u.alive && u.fell && u.team === state.turn && !fallenWait(state, u) && --u.fell <= 0) delete u.fell;   // too late to call them back
  const out = state.turn === 'player' && state.goal && state.goal.downs ? gone(state) : null; if (out) calmed0.push(out); if (state.winner) return calmed0;
  if (state.goal && state.goal.wrap && theBoss(state)) { if (state.turn === 'enemy' && !state.goal.bound) { const ev = tearOff(state); if (ev) calmed0.push(ev); } else if (state.turn === 'player' && state.goal.bound) state.goal.bound--; }
  const next = opposing(state.turn);
  state.turn = next;
  if (next === 'player') state.turnNumber++;
  state.ap = apMaxOf(state, next);
  if (state.late && state.late[next]) { state.ap = Math.max(1, state.ap - state.late[next]); delete state.late[next]; }   // Stolen Minute
  const events = [...calmed0, { type: 'turn', team: next, turnNumber: state.turnNumber }];
  // Commanders: Last March ends with the turn; the team's own Fogfall lifts when its turn comes round.
  for (const u of state.units) { if (u.team === next) delete u.ran; delete u.free; delete u.encore; delete u.drug; delete u.chain; delete u.cut; }
  // Glacier Walls melt when their builder's turn comes round for the last time.
  const melted = [];
  for (const w of state.units) if (w.alive && w.life && w.team === next && !isDome(w) && --w.life <= 0) { w.alive = false; w.hp = 0; w.downed = true; melted.push(w.id); }
  if (melted.length) events.push({ type: 'melt', team: next, ids: melted });
  if (state.domes) { events.push(...domeTurn(state, next)); if (state.winner) { syncDeaths(state); return events; } }
  if (state.fog) delete state.fog[next];
  // Life-Break thaws when the freezer's turn comes round; a cooldown active ticks down.
  for (const u of state.units) if (u.frozen && u.frozen.by === next) delete u.frozen;
  const cdLead = commanderOfTeam(state, next), cdMax = cdLead ? cooldownOf(state, next) : 0;
  if (cdMax && state.ult[next].cd > 0) {
    const g = state.ult[next]; g.cd--;
    if (!g.cd) events.push({ type: 'passive', id: 'lifeBreakReady', team: next });
  }
  const lead = commanderOfTeam(state, next);
  if (lead === 'therma') {   // v2.39 Clear Head
    const ids = [];
    for (const u of livingUnits(state, next)) if (!isProp(u) && (hasAilment(u) || (u.status && u.status.calm)) && cleanse(u)) ids.push(u.id);
    if (ids.length) events.push({ type: 'passive', id: 'clearHead', team: next, ids });
  }
  if (lead === 'uplink' && state.turnNumber % CMD.kaelEvery === 0) { state.ap += CMD.kaelBonusAp; events.push({ type: 'passive', id: 'uplink', team: next, ap: CMD.kaelBonusAp }); }
  if (state.field && state.field[next]) {   // v2.56 advisor: Field Rations (heal near the field commander)
    const heals = [];
    for (const u of livingUnits(state, next)) {
      const h = Math.min(teamUp(state, u, 'heal'), u.maxHp - u.hp); if (h <= 0 || isProp(u)) continue;
      u.hp += h; heals.push({ unitId: u.id, heal: h, hpAfter: u.hp });
    }
    if (heals.length) events.push({ type: 'passive', id: 'grace', team: next, heals, name: ADVISORS[state.field[next].advisor].boost.name });
  }
  if (lead === 'grace') {
    const heals = [];
    for (const u of livingUnits(state, next)) {
      if (cfgOf(u).isSymbol || isProp(u) || u.hp >= u.maxHp) continue;
      const h = Math.min(CMD.seraphinaHeal, u.maxHp - u.hp); u.hp += h; heals.push({ unitId: u.id, heal: h, hpAfter: u.hp });
    }
    if (heals.length) events.push({ type: 'passive', id: 'grace', team: next, heals });
  }
  {   // Stealth: quiet units slip away; units in stealth heal.
    const hid = [], heals = [];
    for (const u of livingUnits(state, next)) {
      if (!stealthy(u)) continue;
      if (!u.stealth && (u.quiet || 0) >= STEALTH.turns) { u.stealth = true; hid.push(u.id); }
      if (u.stealth && u.hp < u.maxHp) { const h = Math.min(STEALTH.heal, u.maxHp - u.hp); u.hp += h; heals.push({ unitId: u.id, heal: h, hpAfter: u.hp }); }
    }
    if (hid.length || heals.length) events.push({ type: 'stealth', team: next, hid, heals });
  }
  events.push(...rageTurn(state, next));
  // Sands of the Dead: burning units take damage at the start of their team's turn.
  for (const u of livingUnits(state, next)) {
    if (!u.burn) continue;
    const dmg = Math.max(0, Math.min(u.hp - lowest(state, u), u.burn.dmg)); u.hp -= dmg; charge(state, u.burn.by, u, dmg);
    const killed = u.hp <= 0;
    if (killed) { u.alive = false; if (cfgOf(u).isSymbol) { state.winner = opposing(next); state.winReason = 'symbol'; } else checkWipeout(state); }
    events.push({ type: 'burn', unitId: u.id, damage: dmg, killed, hpAfter: u.hp });
    if (--u.burn.turns <= 0 || killed) delete u.burn;
    if (state.winner) { syncDeaths(state); return events; }
  }
  // Monster ULTs (v2.30): auras, frenzy and zones of this team count down and pulse.
  if (state.ult) {
    events.push(...mUltTurnStart(state, next));
    if (state.winner) { syncDeaths(state); return events; }
  }
  // Buffs last "until your next turn"; a charging Nova Cannon counts down and fires.
  // Parries refill when the defender's foe starts a turn (one or two parries per enemy turn).
  untie(state, (q) => q.team === next && !q.knot);
  for (const u of livingUnits(state, opposing(next))) u.parryUsed = 0;
  for (const u of livingUnits(state, next)) {
    if (!u.status) continue;
    delete u.status.fortify; delete u.status.aegis; delete u.status.line; delete u.status.watch;
    if (u.status.charge && !u.frozen) {   // a frozen Solarion's Nova waits
      u.status.charge.turns--;
      if (u.status.charge.turns <= 0) { events.push(fireNova(state, u)); if (state.winner) { syncDeaths(state); return events; } }
    }
  }
  for (const u of livingUnits(state, next)) {
    const c = cfgOf(u);
    if (onTerrain(state, u, 'Lava') && c.element !== 'Fire' && !c.lavaImmune) {
      const lb = u.hp;
      u.hp = Math.max(Math.min(u.hp, lowest(state, u)), u.hp - CONFIG.lavaDamage);
      charge(state, null, u, lb - u.hp);
      const killed = u.hp <= 0;
      if (killed) { u.alive = false; if (c.isSymbol) { state.winner = opposing(next); state.winReason = 'symbol'; } else checkWipeout(state); }
      events.push({ type: 'lava', unitId: u.id, damage: CONFIG.lavaDamage, killed, hpAfter: u.hp });
      if (state.winner) break;
    }
  }
  if (state.rain && !state.winner) events.push(...rainFalls(state, next));
  if (state.win && !state.winner) events.push(...objectiveTurn(state, opposing(next)));
  if (!state.winner && next === 'player' && !state.practice && state.turnNumber > ((winModeOf(state) || {}).rounds || CONFIG.turnLimit)) decideByHealth(state);
  if (next === 'player' && state.vents && !state.winner) { const ev = ventTurn(state); if (ev) events.push(ev); }
  if (next === 'enemy' && state.goal && state.goal.wrap && state.goal.bound === 0 && theBoss(state)) events.push(breakLoose(state));
  if (next === 'enemy' && state.tell && !state.winner) events.push(...strikeTell(state));
  if (next === 'enemy' && state.goal && state.goal.archers && !state.winner) events.push(...volley(state));
  if (next === 'player' && state.goal) events.push(...goalTurn(state));
  if (next === 'player' && state.boss && state.boss.tell) events.push(...tellTurn(state, state.boss.tell, symbolOf(state, 'enemy')));
  syncDeaths(state);
  if (next === 'enemy' && !state.winner) wakeBones(state, next);
  return events;
}

// Monsters (everything but the Symbol) still alive for a team.
export const monstersLeft = (state, team) => livingUnits(state, team).filter((u) => !cfgOf(u).isSymbol && !isProp(u) && !isBones(u)).length;   // v2.63: field commanders fight, so they count

// A team that loses all of its monsters loses the match, even if its Symbol still stands.
export function checkWipeout(state) {
  if (state.winner || state.practice) return;
  for (const t of ['player', 'enemy']) if (monstersLeft(state, t) === 0 && !(t === 'enemy' && (wavesLeft(state) || stuckLeft(state).length))) { const g = state.goal; state.winner = opposing(t); state.winReason = t === 'enemy' && g && g.kind === 'beat' && g.phases ? 'goal' : 'wipeout'; return; }
}

// Turn limit reached: higher Symbol health fraction wins, then total army health, else a draw.
export function decideByHealth(state) {
  const wm = winModeOf(state); if (wm && wm.limit) { state.winner = wm.limit(state); state.winReason = 'limit'; return; }
  const frac = (t) => { const s = symbolOf(state, t); return s && s.alive ? s.hp / s.maxHp : 0; };
  const total = (t) => livingUnits(state, t).filter((u) => !isProp(u)).reduce((n, u) => n + u.hp, 0);
  const a = frac('player'), b = frac('enemy');
  let w = 'draw';
  if (Math.abs(a - b) > 1e-9) w = a > b ? 'player' : 'enemy';
  else if (total('player') !== total('enemy')) w = total('player') > total('enemy') ? 'player' : 'enemy';
  state.winner = w; state.winReason = 'limit';
}

// Any action left for the active team? (Used to hint that the turn can be ended.)
export function hasUsefulAction(state, team = state.turn) {
  if (state.winner || state.turn !== team) return false;
  if (ultReady(state, team) && !cooldownOf(state, team)) return true;
  if (mUltReady(state, team) && mUltUnits(state, team).some((u) => !mUltBlocked(state, u))) return true;   // a ready monster ULT (0 AP)   // an unused, charged ULT is always an option (0 AP)
  if (state.domes && state.domes[team] && DOME_KINDS.some((k) => !domeBlocked(state, team, k))) return true;
  return livingUnits(state, team).some((u) => canStillAct(state, u));
}
// Anything left for this one piece: a hit, a step, a skill, a swap (v2.158: NEXT skips everybody else)
export const canStillAct = (state, u) => ((state.ap >= hitCost(u) || !!(u.free && u.free.attack)) && attackTargets(state, u).length > 0) ||
  movableTiles(state, u).length > 0 || abilityTargets(state, u).some((t) => !t.idle) || (!!CONFIG.monsters[u.type].ability2 && second(u, () => abilityTargets(state, u).length > 0)) || !shieldBlocked(state, u) || !!(state.subs && !subBlocked(state, u));

/* ------------------------------ abilities ------------------------------ */
// ability.kind: 'self' (tap the unit), 'ally' (tap an ally), 'enemy' (tap an enemy), 'line' (tap any tile of a lane).
// A skill is one of the two actions of a turn (ACTIONS). Damage abilities never trigger counterattacks and never crit.

export const abilityOf = (u) => cfgOf(u).ability || null;
export const turnStamp = (state) => state.turnNumber + ':' + state.turn;
const consumeAegis = (u) => { if (u.status && u.status.aegis) { delete u.status.aegis; return true; } return false; };
const setStatus = (u, k, v) => { u.status = u.status || {}; u.status[k] = v; };
// Contraband Stim costs 10% of the Thug's max HP (never his last point).
export const stimCost = (u) => Math.max(1, Math.round(u.maxHp * ((cfgOf(u).ability && cfgOf(u).ability.hpCost) || 0.1)));

// Tiles of a straight lane from the unit (exclusive) in direction d, up to `len` tiles (or the board edge).
// Tiles in a straight line from `from`. With a board, the line stops at a tall obstacle (it soaks the shot).
// With the fight's state it also ends on the first tile behind a dome's wall (that is where it hits the dome).
export function laneTiles(from, d, len = SIZE, board = null, state = null) {
  const out = [];
  for (let i = 1; i <= len; i++) {
    const x = from.x + d[0] * i, z = from.z + d[1] * i;
    if (!inBounds(x, z)) break;
    if (board && CONFIG.terrain[board[z][x]].tall) break;
    out.push({ x, z });
    if (state && sealed(state, from, { x, z })) break;
  }
  return out;
}

// Why the ability can't be used right now, or null if it can.
// v2.177 Seraphina takes a Quota off somebody (seraRoad.js): only people with a `weakQuota`, and only once they are worn down.
export const canCleanse = (f) => { const w = cfgOf(f).weakQuota; return !!w && f.hp <= f.maxHp * w; };
export function abilityBlocked(state, u) {
  const ab = abilityOf(u);
  if (!ab) return 'none';
  if (state.winner || state.turn !== u.team || !u.alive) return 'turn';
  if (u.status && u.status.charge) return 'charging';
  if (u.frozen) return 'frozen';
  if (justIn(state, u)) return 'fresh';
  if (stunned(state, u)) return 'stunned';
  if (calmed(state, u)) return 'calm';
  if (jammed(u)) return 'jammed';
  if (halted(u)) return 'halted';
  if (isDodge(state) && u.team === 'player' && !dodgeReady(state)) return 'notyet';
  if (ab.id === 'longShot' && livingUnits(state, opposing(u.team)).some((f) => !isProp(f) && chebyshev(f, u) === 1)) return 'close';
  if (ab.id === 'raise' && bonesUp(state, u.team) >= ab.max) return 'max';
  if (ab.id === 'raise' && raiseRest(state, u) > 0) return 'rest';
  if (ab.kind === 'rain' && reignRest(state, u) > 0) return 'rest';
  if (ab.id === 'stim' && u.hp <= stimCost(u)) return 'hp';
  if (u.status && ((ab.id === 'stim' && u.status.stim) || (ab.id === 'holdLine' && u.status.line) || (ab.id === 'fortify' && u.status.fortify))) return 'on';
  if (doneFor(state, u) && !ab.again) return 'done';
  if (ab.once && (u.sk2 ? u.abilityUsed2 : u.abilityUsed) === turnStamp(state)) return 'used';
  if (state.ap < ab.cost) return 'ap';
  return null;
}

// Buildable tiles of a wall on side d: in bounds, empty, not an obstacle or gap. Ice walls may freeze water.
// The builder's own old ice shatters first, so it is no obstacle: that is how a broken cage gets repaired.
const canFreeze = (state, u, t) => {
  if (!inBounds(t.x, t.z)) return false;
  if (sealed(state, u, t)) return false;
  const o = unitAt(state, t.x, t.z);
  return (!o || (isProp(o) && o.owner === u.id)) && Number.isFinite(CONFIG.terrain[terrainAt(state, t.x, t.z)].move);
};
export const wallTiles = (state, u, d, ab = abilityOf(u)) => wallLine(u.x, u.z, d, ab.length || 3).filter((t) => canFreeze(state, u, t));
// Ice Cage: the free tiles around `v`. Somebody already standing next to them stays inside with them.
export const cageTiles = (state, u, v) => cageRing(tilesOf(v)).filter((t) => canFreeze(state, u, t));
const SLAM_DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
// v2.205 Therma with nobody of hers left to talk to (the commander at the back doesn't count).
export const onHerOwn = (state, u) => !livingUnits(state, u.team).some((o) => o !== u && !isProp(o) && !cfgOf(o).isSymbol && cfgOf(o).atk > 0);
// Valid targets: [{x, z, dir?, lane?, unitId?, how?}] (`how` = two choices on one tile, performAbility takes it as its last argument) (a 'line' ability lists every tile of every useful lane).
export function abilityTargets(state, u) {
  useBoard(state);
  if (abilityBlocked(state, u)) return [];
  const ab = abilityOf(u), out = [];
  const allies = livingUnits(state, u.team).filter((a) => !shut(state, u, a)), foes = livingUnits(state, opposing(u.team)).filter((f) => !fogged(state, f) && !beyond(u, f) && !shut(state, u, f));
  const lying = downedOf(state, u.team).filter((a) => !shut(state, u, a));   // they come first: somebody may be standing on them
  if (ab.id === 'fortify') out.push({ x: u.x, z: u.z, unitId: u.id });
  else if (ab.id === 'regrowth') {
    if (allies.some((a) => a !== u && !isProp(a) && chebyshev(a, u) === 1 && a.hp < a.maxHp)) out.push({ x: u.x, z: u.z, unitId: u.id });
  } else if (ab.id === 'raise') {   // v2.218 Valen: any free tile next to him a skeleton can stand on
    for (let z = u.z - 1; z <= u.z + 1; z++) for (let x = u.x - 1; x <= u.x + 1; x++) if (inBounds(x, z) && !unitAt(state, x, z) && !sealed(state, u, { x, z }) && standsOn({ type: BONES.type }, terrainAt(state, x, z))) out.push({ x, z });
  } else if (ab.id === 'barricade') {
    // Any empty neighbouring tile a person could stand on (no water, obstacle or gap).
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const x = u.x + dx, z = u.z + dz;
      if ((!dx && !dz) || !inBounds(x, z) || unitAt(state, x, z) || sealed(state, u, { x, z })) continue;
      const t = terrainAt(state, x, z);
      if (t === 'Water' || !Number.isFinite(CONFIG.terrain[t].move)) continue;
      out.push({ x, z });
    }
  } else if (ab.kind === 'wall') {
    // Glacier Wall: one 3-tile line per side; blocked tiles are skipped, at least minTiles must be buildable.
    for (const d of DIRS) {
      const lane = wallTiles(state, u, d, ab);
      if (lane.length < (ab.minTiles || 1)) continue;
      for (const t of lane) out.push({ x: t.x, z: t.z, dir: d, lane });
    }
    // Or a cage around a person: anyone but itself and the enemy Commander (ice around that one would only protect it).
    if (ab.cage) for (const v of allies.concat(foes)) {
      if (v === u || isProp(v) || (v.team !== u.team && cfgOf(v).isSymbol) || chebyshev(v, u) > ab.cage) continue;
      const lane = cageTiles(state, u, v);
      if (lane.length >= (ab.minTiles || 1)) for (const t of tilesOf(v)) out.push({ x: t.x, z: t.z, unitId: v.id, cage: v.id, lane });
    }
  } else if (ab.kind === 'rain') {   // v2.259 Arrow Reign: any 3x3 in reach, over walls. idle = nobody stands there right now
    for (const t of rainArea(u.x, u.z, SIZE, ab.range)) if (!sealed(state, u, t)) {
      const area = rainArea(t.x, t.z, SIZE, ab.radius), on = foes.some((f) => !isProp(f) && tilesOf(f).some((p) => area.some((q) => q.x === p.x && q.z === p.z)));
      out.push({ x: t.x, z: t.z, area, ...(on ? {} : { idle: true }) });
    }
  } else if (ab.id === 'stringLoop') out.push(...stringTargets(state, u, ab));
  else if (ab.id === 'stim' || ab.id === 'holdLine') out.push({ x: u.x, z: u.z, unitId: u.id });
  else if (ab.id === 'formation') {
    if (formationAllies(state, u).length) out.push({ x: u.x, z: u.z, unitId: u.id });
  } else if (ab.id === 'decree') {   // v2.56 field Cleo: an ally that can still fight
    for (const a of allies) if (a !== u && !isProp(a) && !cfgOf(a).isSymbol && cfgOf(a).atk > 0 && !a.hype && chebyshev(a, u) <= ab.range) out.push({ x: a.x, z: a.z, unitId: a.id });
  } else if (ab.id === 'attend') {   // v2.212 First Maiden: only her king
    const k = kingOf(state, u), list = cfgOf(u).anyKing && !(k && k.type === cfgOf(u).serves) ? allies.filter((a) => a !== u && !isProp(a) && !isBones(a) && !cfgOf(a).isSymbol) : k ? [k] : [];
    for (const a of list) if (chebyshev(a, u) <= ab.range) out.push({ x: a.x, z: a.z, unitId: a.id });
  } else if (ab.id === 'jam') {
    for (const f of foes) if (!isProp(f) && !cfgOf(f).isSymbol && !jammed(f) && chebyshev(f, u) <= ab.range) out.push({ x: f.x, z: f.z, unitId: f.id });
  } else if (ab.id === 'waypoint') {
    for (const a of allies) if (canSwap(state, u, a, ab.range)) out.push({ x: a.x, z: a.z, unitId: a.id });
  } else if (ab.id === 'offering') {
    for (const a of [...lying, ...allies]) if ((a !== u || ab.self) && !isProp(a) && chebyshev(a, u) <= ab.range && (a.hp < a.maxHp || hasAilment(a))) out.push({ x: a.x, z: a.z, unitId: a.id });
  } else if (ab.id === 'cleanSlate') {   // v2.228 Seraphina: an enemy to wipe and hit, or a friend to free
    for (const f of foes) if (chebyshev(f, u) <= ab.range && !isDome(f) && canSee(state, u, f, ab.range)) out.push({ x: f.x, z: f.z, unitId: f.id });
    for (const a of [...lying, ...allies]) if (a !== u && !isProp(a) && chebyshev(a, u) <= ab.range && (a.hp < a.maxHp || hasAilment(a))) out.push({ x: a.x, z: a.z, unitId: a.id });
  } else if (ab.id === 'mend') {   // v2.204 Lucien: every tile whose 3x3 holds somebody hurt (`area`; a tap on another tile moves the drawing)
    for (const t of mendArea(u.x, u.z, SIZE, ab.range)) if (!sealed(state, u, t) && mendees(state, u, t.x, t.z).length) out.push({ x: t.x, z: t.z, area: mendArea(t.x, t.z, SIZE, ab.radius) });
  } else if (ab.id === 'spot') {
    for (const f of foes) if (!isProp(f) && !cfgOf(f).isSymbol && !spotted(f, u.team) && chebyshev(f, u) <= ab.range && canSee(state, u, f, ab.range)) out.push({ x: f.x, z: f.z, unitId: f.id });
  } else if (ab.id === 'mark') {
    for (const f of foes) if (!isProp(f) && !cfgOf(f).isSymbol && chebyshev(f, u) <= ab.range && canSee(state, u, f, ab.range)) out.push({ x: f.x, z: f.z, unitId: f.id });
  } else if (ab.kind === 'ally') {
    for (const a of allies) if (a !== u && !isProp(a) && chebyshev(a, u) <= ab.range && !(a.status && a.status.aegis)) out.push({ x: a.x, z: a.z, unitId: a.id });
  } else if (ab.id === 'soothe') {   // v2.183 Rafi: they only have to hear him
    for (const f of foes) if (!isProp(f) && !cfgOf(f).isSymbol && !(f.status && f.status.calm) && chebyshev(f, u) <= ab.range) out.push({ x: f.x, z: f.z, unitId: f.id });
  } else if (ab.id === 'glasses') {   // v2.194 Therma: two people at once, both teams (`pair` = who hears it)
    const hears = (o) => o !== u && !isProp(o) && !cfgOf(o).isSymbol && cfgOf(o).atk > 0 && chebyshev(o, u) <= ab.range;
    for (const [side, n] of [[foes, hushOf], [allies, fireOf]]) {
      const can = side.filter((o) => hears(o) && n(o) < GLASSES.calm.length - 1);
      for (const o of can) out.push({ x: o.x, z: o.z, unitId: o.id, pair: [o, ...can.filter((p) => p !== o).sort((a, b) => chebyshev(a, o) - chebyshev(b, o) || cfgOf(b).atk - cfgOf(a).atk)].slice(0, GLASSES.people).map((p) => p.id) });
    }
    if (onHerOwn(state, u)) for (const [how, n] of [['fire', fireOf], ['calm', stillOf]]) if (n(u) < GLASSES.calm.length - 1) out.push({ x: u.x, z: u.z, unitId: u.id, pair: [u.id], how });
  } else if (ab.id === 'cleanse') {
    for (const f of foes) if ((canCleanse(f) || washable(state, f)) && chebyshev(f, u) <= ab.range && canSee(state, u, f, ab.range)) out.push({ x: f.x, z: f.z, unitId: f.id });
  } else if (ab.id === 'bounty') {   // v2.240 a poster, not a shot: no line of sight needed
    for (const f of foes) if (!isProp(f) && f.id !== u.contract && chebyshev(f, u) <= ab.range) out.push({ x: f.x, z: f.z, unitId: f.id });
  } else if (ab.kind === 'enemy') {
    for (const f of foes) if (chebyshev(f, u) <= ab.range && canSee(state, u, f, ab.range)) out.push({ ...(isDome(f) ? domeTiles(f).find((t) => !unitAt(state, t.x, t.z)) || domeTiles(f)[4] : { x: f.x, z: f.z }), unitId: f.id });
  } else if (ab.kind === 'slam') {
    for (const [name, d] of Object.entries(SLAM_DIRS)) {
      const tiles = slamTargetTiles(u, name).map(([r, c]) => ({ x: c, z: r }));
      if (!foesOn(state, u, tiles).some((f) => !fogged(state, f) && !beyond(u, f))) continue;
      for (const t of tiles) out.push({ x: t.x, z: t.z, dir: d, dirName: name, lane: tiles });
    }
  } else if (ab.kind === 'arc') {
    // Every tile once, with the landing that catches the most foes through it.
    for (const o of arcOptions(state, u)) for (const t of o.lane) if (!out.some((p) => p.x === t.x && p.z === t.z)) out.push({ x: t.x, z: t.z, dir: o.dir, lane: o.lane });
  } else if (ab.kind === 'line') {
    for (const d of DIRS) {
      const lane = laneTiles(u, d, ab.length || SIZE, state.board, state);
      if (!lane.length) continue;
      if (ab.id === 'volley' && !foesOn(state, u, lane).some((f) => !fogged(state, f) && !beyond(u, f))) continue;
      for (const t of lane) out.push({ x: t.x, z: t.z, dir: d, lane });
    }
  }
  return out;
}

// Who a Shared Canvas on (x, z) would heal: the hurt ones of her side, everybody once, the Commander and herself too.
export const mendees = (state, u, x, z) => [...livingUnits(state, u.team), ...downedOf(state, u.team)].filter((a) => !isProp(a) && a.hp < a.maxHp && !shut(state, u, a) && tilesOf(a).some((t) => Math.max(Math.abs(t.x - x), Math.abs(t.z - z)) <= abilityOf(u).radius));

// Damage an ability hit would do (no crit, no counter). Exported for the forecast and the AI.
export function abilityDamage(state, attacker, defender, scale = 1) {
  const ab = abilityOf(attacker);
  return previewDamage(state, attacker, defender, { scale, ability: true, defPierce: ab && ab.pierce ? ab.pierce : 0 }).normal;
}
// v2.33 Waypoint (Compass Scout): swap with an ally in range. Both must be able to stand on the other's tile.
// Formation Call: orphans within 2 of Kira who already used their skill this turn get that action back.
export function formationAllies(state, k) {
  const stamp = turnStamp(state);
  return livingUnits(state, k.team).filter((a) => a !== k && isOrphan(a) && a.abilityUsed === stamp && chebyshev(a, k) <= abilityOf(k).range && !CONFIG.monsters[a.type].leader);
}
export function canSwap(state, u, a, range) {
  if (a === u || !a.alive || a.team !== u.team || isProp(a) || cfgOf(a).isSymbol || isGiant(a) || a.frozen || isRooted(a) || (a.status && a.status.charge)) return false;
  if (chebyshev(a, u) > range || sealed(state, u, a)) return false;
  return Number.isFinite(enterCost(u, terrainAt(state, a.x, a.z))) && Number.isFinite(enterCost(a, terrainAt(state, u.x, u.z)));
}
// Offering (Tray Servant) clears these: stun, freeze, burn, Mark, Spotted and an enemy's element shift.
// v2.212 First Maiden stands by her king (`serves` on the unit = who that is; anywhere else, e.g. Practice, whoever hits hardest).
export function kingOf(s, u) {
  const list = livingUnits(s, u.team).filter((a) => a !== u && !isProp(a) && !isBones(a) && !cfgOf(a).isSymbol), who = cfgOf(u).serves;
  return list.find((a) => a.type === who) || list.sort((a, b) => cfgOf(b).atk - cfgOf(a).atk)[0] || null;
}
// What the king needs most right now: free of whatever holds him, a shield against a crowd, health, else strength.
// Never the same twice in a row (except freeing him, and strength if nothing else is needed).
export function kingNeeds(s, u, k) {
  if (hasAilment(k)) return 'free';
  const near = livingUnits(s, opposing(k.team)).filter((f) => !isProp(f) && chebyshev(f, k) === 1).length;
  if (near >= 2 && u.served !== 'shield' && !(k.status && k.status.ward)) return 'shield';
  if (k.hp < k.maxHp * 0.8 && u.served !== 'heal' && !phaseWaits(s)) return 'heal';   // while he only waits for his next phase, a heal would hold it up
  return 'power';
}
export const hasAilment = (a) => !!(a.frozen || a.burn || (a.status && (a.status.stun || a.status.mark || a.status.spot || a.status.calm || a.status.hush || a.status.jam || a.status.chill || a.status.rime || a.status.roped || a.status.leash || a.status.halt)) || (a.elx && a.elx.by !== a.team));

function hit(state, source, d, damage, abilityId = null) {
  if (fogged(state, d) && source.team !== d.team) return { unitId: d.id, damage: 0, killed: false, shielded: false, fogged: true, hpAfter: d.hp, at: { x: d.x, z: d.z } };
  if (cfgOf(d).solid) damage = 0;   // Quota Dome
  const cuts = cutsWith(abilityId) && !d.cut && canCut(source, d);   // before the shield is used up
  const shielded = consumeAegis(d);
  const rd = {}, dealt = redirect(state, d, damage, source.team, rd);
  if (source.team !== d.team) { breakStealth(d); breakStealth(source); }
  const before = d.hp;
  d.hp = Math.max(0, d.hp - dealt);
  charge(state, source.team, d, before - d.hp);
  if (cuts && dealt > 0 && d.hp > 0) { d.cut = { by: source.team, hp: cutLine(d) }; rd.cut = d.cut.hp; }
  cutDeath(state, source.team, d, rd);
  const spot = damage > 0 && spotted(d, source.team);
  if (spot) delete d.status.spot;
  const killed = d.hp <= 0;
  if (killed) {
    d.alive = false;
    if (cfgOf(d).isSymbol) { state.winner = opposing(d.team); state.winReason = 'symbol'; }
    else checkWipeout(state);
  }
  return { ...rd, unitId: d.id, damage: dealt, killed, shielded, spot: spot || undefined, hpAfter: d.hp, at: { x: d.x, z: d.z } };
}

// Nova Cannon damage: a flat blast reduced by DEF, then elements and shields.
export function novaDamage(source, target) {
  const ab = CONFIG.monsters[source.type].ability, c = cfgOf(target);
  const shield = target.status && target.status.aegis ? 0.5 : 1;
  const mark = (target.status && target.status.mark ? MARK_MULT : 1) * (spotted(target, source.team) ? SPOT_MULT : 1);
  return Math.max(1, Math.round(Math.max(12, ab.power - c.def * 0.5) * elementalMultiplier(source, target) * shield * mark));
}

function fireNova(state, u) {
  const { dir } = u.status.charge;
  delete u.status.charge;
  const lane = laneTiles(u, dir, SIZE, state.board, state);
  const hits = [];
  for (const t of lane) {
    const wall = domeBetween(state, u, t), v = wall || unitAt(state, t.x, t.z);   // a dome stops the beam, whoever's it is
    if (!v) continue;
    hits.push(hit(state, u, v, grow(state, u.team, v, novaDamage(u, v))));
    if (state.winner) break;
  }
  return { type: 'ability', id: 'nova', phase: 'fire', unitId: u.id, dir, lane, hits };
}

// Uses the unit's ability on tile (x, z). Returns [event] or null if illegal.
// Who keeps the player's team standing? Only asked in the hard boss fights (a boss that shows its big attacks): health given to others is
// counted in `u.mended`, and from MEDIC_FROM points on the boss's side knows. The one who healed most, still standing and in sight.
export const MEDIC_FROM = 35, MEDIC_DEF = 20;   // a healer in heavy armor (the Forest Golem) is left alone: hunting him made Ankhara easier (stand-in 39 -> 48%)
export const hardBoss = (s) => !!((s.boss && s.boss.tell) || (s.goal && s.goal.kind === 'beat' && s.goal.tell && !s.goal.minor));
export function medicSeen(s) {
  if (!hardBoss(s)) return null;
  let best = null; for (const u of livingUnits(s, 'player')) if ((u.mended || 0) >= MEDIC_FROM && !cfgOf(u).isSymbol && cfgOf(u).def < MEDIC_DEF && !fogged(s, u) && (!best || u.mended > best.mended)) best = u;
  return best;
}
export function performAbility(state, u, x, z, how = null) {
  const evs = abilityGoes(state, u, x, z, how), given = evs && evs[0] ? (evs[0].heals || []).reduce((n, h) => n + (h.unitId === u.id ? 0 : h.heal), 0) : 0;
  if (given && u.team === 'player' && hardBoss(state)) { const m = medicSeen(state); u.mended = (u.mended || 0) + given; if (medicSeen(state) !== m) evs[0].noticed = u.id; }
  return evs;
}
function abilityGoes(state, u, x, z, how) {
  if (how === 's2') return second(u, () => abilityGoes(state, u, x, z, null));
  useBoard(state);
  const t = abilityTargets(state, u).find((p) => p.x === x && p.z === z && (!how || p.how === how));
  if (!t) return null;
  const ab = abilityOf(u);
  state.ap -= ab.cost; delete u.encore;
  if (!ab.again && !ab.quick) countAction(state, u);   // his free Last Call is no action
  if (u.sk2) u.abilityUsed2 = turnStamp(state); else u.abilityUsed = turnStamp(state);
  const ev = { type: 'ability', id: ab.id, name: ab.name, unitId: u.id, cost: ab.cost, at: { x, z }, hits: [], heals: [] };
  if (ab.id === 'stringLoop') { ev.tie = tieString(state, u, t); ev.to = t.to; ev.targetId = t.unitId; }
  else if (ab.kind === 'rain') { ev.area = t.area; u.reignAt = state.turnNumber; (state.rain = state.rain || []).push({ by: u.id, team: u.team, x, z, tiles: t.area, dmg: ab.dmg }); breakStealth(u); }
  else if (ab.id === 'fortify') setStatus(u, 'fortify', true);
  else if (ab.id === 'regrowth') {
    for (const a of [...livingUnits(state, u.team), ...downedOf(state, u.team)]) if (a !== u && !isProp(a) && chebyshev(a, u) === 1 && a.hp < a.maxHp) healUp(state, ev, a, ab.heal);
  } else if (ab.id === 'mend') {
    ev.area = t.area;
    for (const a of mendees(state, u, x, z)) healUp(state, ev, a, ab.heal);
  } else if (ab.id === 'aegis') {
    const a = unitById(state, t.unitId); setStatus(a, 'aegis', true); ev.targetId = a.id;
  } else if (ab.id === 'eruption') {
    const target = unitById(state, t.unitId), main = abilityDamage(state, u, target, ab.mult);
    const near = livingUnits(state, opposing(u.team)).filter((f) => f !== target && chebyshev(f, target) === 1 && !shut(state, u, f) && !cfgOf(f).solid);
    const splash = near.map((f) => [f, Math.max(1, Math.round(abilityDamage(state, u, f, ab.mult) * ab.splash))]);
    ev.hits.push(hit(state, u, target, main));
    for (const [f, dmg] of splash) { if (state.winner) break; ev.hits.push(hit(state, u, f, dmg)); }
  } else if (ab.id === 'stayBack') {
    const f = unitById(state, t.unitId), near = holdList(state, u, f); ev.targetId = f.id;
    ev.hits.push(hit(state, u, f, abilityDamage(state, u, f, ab.mult)));
    ev.held = near.filter((o) => o.alive).map((o) => { setStatus(o, 'rime', nextStamp(state, o.team)); return o.id; });
  } else if (ab.id === 'volley') {
    ev.dir = t.dir; ev.lane = t.lane;
    for (const f of foesOn(state, u, t.lane)) {
      ev.hits.push(hit(state, u, f, abilityDamage(state, u, f, ab.mult)));
      if (state.winner) break;
    }
  } else if (ab.id === 'slam') {
    // Knockback geometry from giantMonstersData (farthest target first); damage uses the normal formula.
    ev.dir = t.dir; ev.lane = t.lane; ev.pushes = [];
    // Tiles on the other side of a dome's wall count as rock: nobody there is hit, nobody is pushed through.
    const view = { board: state.board.map((row, z) => row.map((q, x) => (sealed(state, u, { x, z }) ? 'Pillar' : q))), units: state.units.filter((v) => !isDome(v) && !sealed(state, u, v)).map((v) => ({ ...v, element: cfgOf(v).element, waterWalk: cfgOf(v).waterWalk || hoversAt(v, 'Water'), hp: Infinity, alive: v.alive })) };
    const plan = resolveLockdownSlam(view, view.units.find((v) => v.id === u.id), t.dirName, { ability: { ...ENFORCER.ability, power: ab.power, crashBonus: ab.crashBonus } });
    for (const h of plan.hits) {
      const f = unitById(state, h.unitId), firm = treeCut(state, f) < 1;   // Tree Aura: nobody in the circle can be pushed
      if (firm) { h.crashed = false; h.crashDamage = 0; h.to = null; }
      const r = hit(state, u, f, abilityDamage(state, u, f, ab.power) + h.crashDamage);
      r.crashed = h.crashed; r.crash = h.crashDamage;
      ev.hits.push(r);
      if (f.alive && h.to && !h.crashed) { ev.pushes.push({ unitId: f.id, from: { x: f.x, z: f.z }, to: { x: h.to[1], z: h.to[0] } }); f.x = h.to[1]; f.z = h.to[0]; }
      // Azurea (v2.11): knocked into a gap or off the edge = falls and is out. The Symbol and Colossi never fall.
      if (state.fall && !lowest(state, f) && f.alive && h.crashed && (h.crashReason === 'edge' || h.crashReason === 'terrain') && !cfgOf(f).isSymbol && !isGiant(f)) {
        const tx = f.x + t.dir[0], tz = f.z + t.dir[1];
        if (!inBounds(tx, tz) || terrainAt(state, tx, tz) === 'Void') {
          ev.pushes.push({ unitId: f.id, from: { x: f.x, z: f.z }, to: { x: tx, z: tz }, fell: true });
          r.fell = true; r.damage += f.hp; f.hp = 0; f.alive = false; r.killed = true; r.hpAfter = 0; checkWipeout(state);
        }
      }
      if (state.winner) break;
    }
    for (const d of foesOn(state, u, t.lane).filter(isDome)) if (!state.winner) ev.hits.push(hit(state, u, d, abilityDamage(state, u, d, ab.power)));
  } else if (ab.id === 'raise') { ev.ids = [newBones(state, u, { x, z }).id]; u.bonesAt = state.turnNumber; }
  else if (ab.id === 'barricade') {
    // Max 1 per Scrapper: an older barricade of his crumbles when he builds a new one.
    const old = state.units.find((w) => w.alive && isProp(w) && w.owner === u.id);
    if (old) { old.alive = false; old.hp = 0; old.downed = true; ev.removed = old.id; }
    state.propSeq = (state.propSeq || 0) + 1;
    const b = CONFIG.monsters.barricade;
    const w = { id: u.team + '-barricade-' + state.propSeq, type: 'barricade', team: u.team, x, z, hp: b.hp, maxHp: b.hp, alive: true, owner: u.id };
    state.units.push(w); ev.spawned = w.id;
  } else if (ab.kind === 'wall') {
    // Only one wall per builder: the old one shatters. Blocks melt after `life` of the builder's own turns.
    ev.removed = [];
    for (const w of state.units) if (w.alive && isProp(w) && w.owner === u.id) { w.alive = false; w.hp = 0; w.downed = true; ev.removed.push(w.id); }
    const inside = t.cage && unitById(state, t.cage), hp = inside ? ab.cageHp : CONFIG.monsters.iceWall.hp;
    ev.spawnedAll = []; ev.dir = t.dir; ev.lane = t.lane; if (inside) ev.caged = inside.id;
    for (const p of t.lane) {
      state.propSeq = (state.propSeq || 0) + 1;
      const w = { id: u.team + '-ice-' + state.propSeq, type: 'iceWall', team: u.team, x: p.x, z: p.z, hp, maxHp: hp, alive: true, owner: u.id, life: ab.life, face: inside ? Math.atan2(p.x - inside.x, p.z - inside.z) : Math.atan2(t.dir[0], t.dir[1]) };
      if (inside) w.cage = inside.id;
      state.units.push(w); ev.spawnedAll.push(w.id);
    }
  } else if (ab.id === 'stim') {
    const cost = stimCost(u);
    u.hp -= cost; setStatus(u, 'stim', true);
    ev.hpCost = cost; ev.hpAfter = u.hp;
  } else if (ab.id === 'mark') {
    const f = unitById(state, t.unitId);
    setStatus(f, 'mark', { by: u.team, turns: ab.turns }); ev.targetId = f.id;
  } else if (ab.id === 'spot') {
    const f = unitById(state, t.unitId);
    setStatus(f, 'spot', { by: u.team, turns: ab.turns }); ev.targetId = f.id;
  } else if (ab.id === 'waypoint') {
    const a = unitById(state, t.unitId), from = { x: u.x, z: u.z }, to = { x: a.x, z: a.z };
    u.x = to.x; u.z = to.z; a.x = from.x; a.z = from.z;
    ev.targetId = a.id; ev.swap = [{ unitId: u.id, from, to }, { unitId: a.id, from: to, to: from }];
  } else if (ab.id === 'offering') {
    const a = unitById(state, t.unitId); healUp(state, ev, a, ab.heal);
    const cleansed = hasAilment(a);
    delete a.frozen; delete a.burn;
    if (a.status) { delete a.status.stun; delete a.status.mark; delete a.status.spot; delete a.status.hush; delete a.status.jam; delete a.status.chill; delete a.status.rime; delete a.status.iced; delete a.status.leash; delete a.status.halt; }
    if (a.elx && a.elx.by !== a.team) delete a.elx;
    ev.targetId = a.id; ev.cleansed = cleansed;
  } else if (ab.id === 'cleanSlate') {
    const o = unitById(state, t.unitId); ev.targetId = o.id;
    if (o.team === u.team) { healUp(state, ev, o, ab.heal); ev.cleansed = cleanse(o); }
    else { ev.wiped = wipeBoosts(o); ev.hits.push(hit(state, u, o, abilityDamage(state, u, o, ab.mult))); }
  } else if (ab.id === 'soothe') {   // one of them calms down, all the others get angrier (`fume`)
    const f = unitById(state, t.unitId); setStatus(f, 'calm', (state.turnNumber + (f.team === 'player' ? 1 : 0)) + ':' + f.team); delete f.fume; ev.targetId = f.id; ev.angry = [];
    for (const o of livingUnits(state, f.team)) if (o !== f && !isProp(o) && !cfgOf(o).isSymbol && (o.fume || 0) < SOOTHE.cap) { o.fume = (o.fume || 0) + 1; ev.angry.push(o.id); }
  } else if (ab.id === 'glasses') {
    const top = GLASSES.calm.length - 1, step = (n) => (ab.again ? top : n + 1);
    if (ab.again) { u.drug -= 1; ev.left = u.drug; if (!u.drug) delete u.drug; }
    ev.pair = t.pair; ev.targetId = t.unitId; ev.calm = t.how ? t.how === 'calm' : unitById(state, t.unitId).team !== u.team; if (t.how) ev.self = t.how;
    for (const o of t.pair.map((id) => unitById(state, id))) {
      if (t.how === 'calm') { const n = step(stillOf(u)); cleanse(u); setStatus(u, 'still', { n }); }
      else if (ev.calm) { setStatus(o, 'hush', { n: step(hushOf(o)), until: (state.turnNumber + (o.team === 'player' ? 1 : 0)) + ':' + o.team }); delete o.fume; } else setStatus(o, 'fired', step(fireOf(o)));
    }
    if (!ab.again && CONFIG.monsters[u.type].forms) ev.mood = shiftMood(state, u, ev.calm ? -1 : 1);
  } else if (ab.id === 'cleanse') {   // the Quota comes off: out of the fight, unhurt (`freed`)
    const f = unitById(state, t.unitId); ev.targetId = f.id;
    if (state.goal && f.type === state.goal.who && (gateOf(state) || {}).by === 'cleanse') { state.goal.washed = true; ev.held = true; }   // v2.232 it holds on: phaseShift goes on from here
    else if (wrapOf(state, f)) { state.goal.washed = true; ev.hits.push(hit(state, u, f, Math.round(f.maxHp * wrapOf(state, f).wash))); }
    else { f.hp = 0; f.alive = false; f.freed = true; checkWipeout(state); }
  } else if (ab.id === 'holdLine') setStatus(u, 'line', true);
  else if (ab.id === 'formation') {
    ev.refreshed = formationAllies(state, u).map((a) => { a.abilityUsed = null; if (!abilityOf(a).quick) giveBack(state, a); return a.id; });
  } else if (ab.id === 'decree') {
    const a = unitById(state, t.unitId); a.hype = { by: u.team, turns: 1 }; ev.targetId = a.id;   // ends with this turn
  } else if (ab.id === 'attend') {
    const k = unitById(state, t.unitId), need = kingNeeds(state, u, k); ev.targetId = k.id; ev.need = need;
    if (need === 'free') cleanse(k);
    else if (need === 'shield') setStatus(k, 'ward', { hp: ab.ward, turns: 2 });   // through your next turn
    else if (need === 'heal') { const heal = Math.min(ab.heal, k.maxHp - k.hp); k.hp += heal; ev.heals.push({ unitId: k.id, heal, hpAfter: k.hp, at: { x: k.x, z: k.z } }); }
    else k.hype = { by: u.team, turns: 1 };
    u.served = need;
  } else if (ab.id === 'jam') {
    const f = unitById(state, t.unitId);
    setStatus(f, 'jam', { by: u.team, turns: ab.turns }); ev.targetId = f.id;
  } else if (ab.id === 'bounty') { u.contract = t.unitId; ev.targetId = t.unitId; }
  else if (ab.id === 'quickDraw') { setStatus(u, 'watch', { dir: t.dir, shots: 1, len: ab.length }); ev.dir = t.dir; ev.lane = t.lane; }
  else if (ab.id === 'hitRun' || ab.id === 'longShot') {
    const f = unitById(state, t.unitId);
    ev.hits.push(hit(state, u, f, abilityDamage(state, u, f, ab.mult))); ev.targetId = f.id;
    if (ab.id === 'hitRun' && u.alive) { u.free = { ...(u.free || {}), move: true }; ev.freeMove = true; }
  } else if (ab.id === 'lastCall') {
    const f = unitById(state, t.unitId), fin = lastCallKills(state, f), alone = fin && f.hp > f.maxHp * RAGE.weak;
    ev.hits.push(hit(state, u, f, fin ? f.hp : abilityDamage(state, u, f, ab.mult), ab.id)); ev.targetId = f.id; ev.finish = fin; ev.alone = alone;
    // A knockout: he may do it again for free this turn (still one enemy each, same rules).
    if (!f.alive && !isProp(f) && u.alive && !state.winner && (u.chain || 0) < RAGE.chain) { u.chain = (u.chain || 0) + 1; u.encore = true; u.abilityUsed = null; ev.again = true; }
  } else if (ab.kind === 'arc' && ab.id !== 'fetch') {   // Red Arc, Flame Burst
    ev.dir = t.dir; ev.lane = t.lane;
    if (ab.id === 'flameBurst') { ev.heat = Math.min(FIRE.heat, u.hp - 1); u.hp -= ev.heat; ev.hpAfter = u.hp; }
    for (const f of new Set(foesOn(state, u, t.lane))) {
      ev.hits.push(hit(state, u, f, abilityDamage(state, u, f, ab.mult), ab.id));
      if (ab.id === 'flameBurst' && f.alive && !isProp(f) && !cfgOf(f).isSymbol) f.burn = { ...FIRE.burn, by: u.team };
      if (state.winner) break;
    }
  } else if (ab.id === 'fetch') {   // v2.233 Puffy & Ruffy: the three tiles in front, everybody one tile back
    ev.dir = t.dir; ev.lane = t.lane; ev.pushes = [];
    for (const f of [...new Set(foesOn(state, u, t.lane))]) { if (state.winner) break; knock(state, u, f, abilityDamage(state, u, f, ab.mult), t.dir, ev); }
  } else if (ab.id === 'leash') {
    const f = unitById(state, t.unitId); ev.targetId = f.id;
    ev.hits.push(hit(state, u, f, abilityDamage(state, u, f, ab.mult)));
    if (f.alive && !isProp(f) && !cfgOf(f).isSymbol && !cfgOf(f).solid) { setStatus(f, 'leash', 1); ev.leashed = true; }
  } else if (ab.id === 'horusStrike') {
    const f = unitById(state, t.unitId);
    ev.hits.push(hit(state, u, f, abilityDamage(state, u, f, ab.mult))); ev.targetId = f.id;
  } else if (ab.id === 'baton') {
    const f = unitById(state, t.unitId);
    const r = hit(state, u, f, abilityDamage(state, u, f, ab.mult));
    ev.hits.push(r); ev.targetId = f.id;
    // Stunned for the target team's next turn (the player's next turn number is one higher).
    if (f.alive && !r.fogged && !cfgOf(f).isSymbol) { setStatus(f, 'stun', (state.turnNumber + (f.team === 'player' && state.turn === 'enemy' ? 1 : 0)) + ':' + f.team); f.stunTurn = state.turnNumber; r.stunned = true; }
  } else if (ab.id === 'nova') {
    setStatus(u, 'charge', { dir: t.dir, turns: ab.charge });
    ev.phase = 'charge'; ev.dir = t.dir; ev.lane = laneTiles(u, t.dir, SIZE, state.board, state);
  }
  syncDeaths(state);
  return [ev];
}
