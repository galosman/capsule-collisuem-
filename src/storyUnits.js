// Story campaign units (v2.65): pieces that only exist inside story missions. They are merged into CONFIG.monsters by
// rules.js but never into the ROSTER (except `roster: true`), so Edit Team, skirmish and the ladder don't see them.
// `coat` / `hat` = the plain townsperson drawn when there is no sprite (Classic 3D style).
// Pure data. Art: assets/sprites/<id>.png + a "lazy" manifest entry (loaded when a mission opens). `look` = the 3D
// person drawn when there is no sprite (Classic 3D style); `modelAs` = borrow another unit's art, `skin` = recoloured.
//
// Aethel's people come from Justin's lineup picture. kaelYoung is a placeholder pose until the animated art arrives:
// replace assets/sprites/kaelYoung.png and list its frames / loops in the manifest, nothing else changes.
import { RAGE, LAST_CALL, RED_ARC } from './rage.js';
import { LEVEL5_UNIT } from './levelFive.js';
import { COLD_UNITS } from './coldStory.js';
import { HUNT_UNITS } from './beakHunt.js';
import { ROAD_UNITS } from './seraRoad.js';
import { RESCUE_UNITS } from './thermaRescue.js';
import { BONE_UNITS } from './deadCall.js';
import { VALEN_UNITS } from './valenFight.js';
import { DEAD_KINGS } from './deadKing.js';
import { HEROES } from './heroes.js';
import { CITY_TEAM } from './cityTeam.js';
import { PET_UNITS } from './quotaBeast.js';
import { RAFI_UNITS } from './rafiRoad.js';
import { JOB_UNITS } from './southFactory.js';
import { SMUGGLER_UNITS } from './smugglerBoss.js';
import { THERMA_FIRE } from './fireTherma.js';
import { THERMA_MOODS } from './thermaMoods.js';
import { THERMA_ICE } from './iceTherma.js';

import { SPHINX_BULL } from './sphinxBull.js';
import { RIO_UNITS } from './rio.js';
import { ART_NURSE } from './artNurse.js';
import { SERPENT, ARCHERS } from './serpentTuning.js';
const { hp, atk, def } = ARCHERS[SERPENT.archers.version], archerStats = { hp, atk, def };

export const STORY_UNITS = {
  ...VALEN_UNITS, ...BONE_UNITS,   // v2.208 Therma vs. Valen (valenFight.js)
  ...RESCUE_UNITS,   // v2.192 Therma's first rescue (thermaRescue.js)
  ...PET_UNITS,   // v2.232 the Quota beast (quotaBeast.js)
  ...JOB_UNITS,   // v2.238 the smuggler's people (southFactory.js)
  ...SMUGGLER_UNITS,   // v2.240 the smuggler himself, rough version (smugglerBoss.js)
  ...RAFI_UNITS,   // v2.183 Rafi and the bandits (rafiRoad.js)
  ...ROAD_UNITS,   // v2.177 the toll bridge (seraRoad.js)
  ...HUNT_UNITS,   // v2.147 Seraphina hunts London Beak (beakHunt.js)
  // Kael before the Enforcers (form kael_pre_enforcer): leads the harbor fights, no ULT. One slot, and (Justin) the one
  // story piece that is also a normal capsule: `roster: true` puts him in the ROSTER, finishing the harbor unlocks him.
  kaelYoung: {
    name: 'Young Kael', element: 'Neutral', human: true, roster: true, hp: 104, atk: 26, def: 15, move: 3, range: 1, crit: 0.1, movement: 'stride',
    model: 'kaelYoung', coat: 0x3a4a5e, hat: 0x1c1a1e, unitClass: 'melee', grit: 0.25, form: 'kael_pre_enforcer',
    role: 'Fighter', trait: 'Human (Neutral). A gifted fighter long before the baton. Stand Your Ground: below half HP he hits 25% harder.'
  },
  // London Beak (v2.71, placeholder name: change `name` here, it shows up everywhere). Two playstyles, see rage.js.
  londonBeak: {
    name: 'London Beak', element: 'Neutral', human: true, roster: true, hp: 82, atk: 26, def: 11, move: 3, range: 1, crit: 0.12, movement: 'stride',
    model: 'londonBeak', coat: 0x2c2a26, hat: 0x141210, unitClass: 'melee', rage: true,
    role: 'Assassin / Brawler',
    trait: `Human (Neutral). Patient, until he isn't. Rage: +1 each of his turns when nobody was knocked out, any knockout calms him by ${RAGE.calm}. Full (${RAGE.full}) = he snaps within ${RAGE.warn} turns, no way back. Berserk ${RAGE.turns} turns: Red Arc, +${RAGE.dmg * 100}% damage, no Pile-On, but he takes +${RAGE.hurt * 100}%.`,
    ability: LAST_CALL, zerkAbility: RED_ARC
  },
  ...DEAD_KINGS,   // v2.218 Valen, First Maiden, Cassius for everybody (deadKing.js)
  ...HEROES,   // v2.228 Kael, Seraphina, Orphan Man, Cleo as two-slot characters (heroes.js)
  ...SPHINX_BULL,   // v2.233 Puffy & Ruffy, two forms (sphinxBull.js)
  ...RIO_UNITS,   // v2.240 Rio, the bounty hunter (rio.js)
  ...CITY_TEAM,   // v2.229 Kwame and Sora for everybody (cityTeam.js)
  lucienHealer: ART_NURSE,   // v2.204 Lucien the art nurse (artNurse.js), a normal capsule for everybody
  thermaMoods: THERMA_MOODS, thermaFire: THERMA_FIRE, thermaIce: THERMA_ICE,   // v2.199 one Therma and her two forms (thermaMoods.js)
  dockworker: {
    name: 'Dockworker', element: 'Neutral', human: true, hp: 136, atk: 22, def: 22, move: 2, range: 1, crit: 0.05, model: 'dockworker', coat: 0xb8a888, hat: 0x3a3a3a, unitClass: 'defender',
    role: 'Tank', trait: 'Human (Neutral). Slow, and very hard to move.',
    ability: { id: 'holdLine', name: 'Hold the Line', kind: 'self', cost: 2, cut: 0.3, desc: 'Plants his feet until your next turn: he can\'t move, and allies next to him take 30% less damage.' }
  },
  stoker: {
    name: 'Pump-house Stoker', element: 'Neutral', human: true, hp: 110, atk: 23, def: 18, move: 2, range: 1, crit: 0.05, model: 'stoker', coat: 0x3a322c, hat: 0x2a2624, unitClass: 'melee',
    role: 'Bruiser', trait: 'Human (Neutral). Twenty years of shovelling coal.',
    ability: { id: 'baton', name: 'Shovel Slam', kind: 'enemy', cost: 4, range: 1, mult: 1.3, once: true, desc: 'Heavy hit on an adjacent enemy (no counter) that stuns it: it skips its next turn. Once per turn.' }
  },
  watchman: {
    name: 'Harbor Watchman', element: 'Neutral', human: true, hp: 98, atk: 21, def: 16, move: 3, range: 1, crit: 0.06, model: 'watchman', coat: 0x26304e, hat: 0x1a2038, unitClass: 'melee',
    role: 'Spotter', trait: 'Human (Neutral). He has walked these piers every night for thirty years.',
    ability: { id: 'mark', name: 'Lantern Mark', kind: 'enemy', cost: 2, range: 4, dmgMult: 1.25, turns: 2, desc: 'Holds his lantern on an enemy in range: it takes +25% damage from every attack and ability for 2 turns.' }
  },
  fishSeller: {
    name: 'Fish Seller', element: 'Neutral', human: true, hp: 88, atk: 17, def: 13, move: 3, range: 1, crit: 0.05, model: 'fishSeller', coat: 0xb0a488, hat: 0xcabfa0, unitClass: 'melee',
    role: 'Healer', trait: 'Human (Neutral). Feeds half the harbor and patches up the rest.',
    ability: { id: 'offering', name: 'Patch Up', kind: 'ally', cost: 1, range: 1, heal: 18, desc: 'Heals an adjacent ally 18 HP and clears stun, freeze, burn, Mark and Spotted.' }
  },
  // The Cellar: the kids before anybody trained them (their grown squad versions are humansData.js ORPHANS). One slot
  // each, weak hits, small tricks: Orphan Man is the one who takes the damage.
  youngKira: {
    name: 'Kira', element: 'Neutral', human: true, hp: 92, atk: 19, def: 13, move: 3, range: 1, crit: 0.06, model: 'kira', modelAs: 'kira', unitClass: 'melee',
    role: 'Scared, still here', trait: 'Human (Neutral). Nobody\'s leader. She just notices who is hurt first.',
    ability: { id: 'offering', name: 'Look at Me', kind: 'ally', cost: 1, range: 1, heal: 16, desc: 'Calms an adjacent ally: heals 16 HP and clears stun, freeze, burn, Mark and Spotted.' }
  },
  youngBram: {
    name: 'Bram', element: 'Neutral', human: true, hp: 122, atk: 20, def: 20, move: 2, range: 1, crit: 0.04, model: 'bram', modelAs: 'bram', unitClass: 'defender',
    role: 'Big for his age', trait: 'Human (Neutral). Stronger than he likes to be. Slow.',
    ability: { id: 'holdLine', name: 'Stand Here', kind: 'self', cost: 2, cut: 0.3, desc: 'Plants his feet until your next turn: he can\'t move, and allies next to him take 30% less damage.' }
  },
  youngTalia: {
    name: 'Talia', element: 'Neutral', human: true, hp: 74, atk: 21, def: 9, move: 4, range: 1, crit: 0.1, movement: 'stride', model: 'talia', modelAs: 'talia', unitClass: 'melee',
    role: 'Runner', trait: 'Human (Neutral). Fast and fragile, strides 2 tiles at a time.',
    ability: { id: 'hitRun', name: 'Kick & Run', kind: 'enemy', cost: 3, range: 1, mult: 1.0, desc: 'Kicks an adjacent enemy (no counter, no Pile-On), then her next move this turn is free.' }
  },
  youngEzra: {
    name: 'Ezra', element: 'Neutral', human: true, hp: 62, atk: 19, def: 8, move: 2, range: 3, crit: 0.08, model: 'ezra', modelAs: 'ezra', closeShot: 0.6, unitClass: 'melee',
    role: 'Good aim', trait: 'Human (Neutral). Throws loose bricks from 3 tiles away; up close they deal only 60%.'
  },
  youngJude: {
    name: 'Jude', element: 'Neutral', human: true, hp: 76, atk: 17, def: 11, move: 3, range: 2, crit: 0.05, model: 'jude', modelAs: 'jude', unitClass: 'melee',
    role: 'Tinkerer', trait: 'Human (Neutral). Has a spoon and an idea.',
    ability: { id: 'jam', name: 'Spoon Trick', kind: 'enemy', cost: 2, range: 3, turns: 2, desc: 'Makes an enemy\'s armor stutter within 3 tiles: no skills and 1 less move until the end of its next turn.' }
  },
  keyWarden: {
    name: 'Key Enforcer', element: 'Neutral', human: true, hp: 104, atk: 23, def: 17, move: 2, range: 1, crit: 0.05, model: 'enforcerRecruit', modelAs: 'enforcerRecruit', unitClass: 'melee',
    role: 'Has the key', trait: 'Human (Neutral). The key to the only door hangs on the left side of his belt.',
    ability: { id: 'baton', name: 'Shock Baton', kind: 'enemy', cost: 4, range: 1, mult: 1.3, once: true, desc: 'Heavy hit on an adjacent enemy (no counter) that stuns it: it skips its next turn. Once per turn.' }
  },
  // The quay's Quota collectors: people of Aethel too, working off their own late marks (Justin: only townspeople in the
  // harbor, no slum or black market characters). They borrow the townspeople's drawings in the Quota's dark red.
  dutyHauler: {
    name: 'Duty Hauler', element: 'Neutral', human: true, hp: 104, atk: 24, def: 13, move: 2, range: 1, crit: 0.05, model: 'dutyHauler', skin: 'dutyHauler', coat: 0x7a2c2c, hat: 0x3a3a3a, unitClass: 'melee',
    role: 'Collector', trait: 'Human (Neutral). Carries crates by day. Collects by night, until his own marks are paid off.'
  },
  dutyWatch: {
    name: 'Duty Watch', element: 'Neutral', human: true, hp: 98, atk: 20, def: 18, move: 3, range: 1, crit: 0.05, model: 'dutyWatch', skin: 'dutyWatch', coat: 0x6a2428, hat: 0x2a1418, unitClass: 'melee',
    role: 'Collector', trait: 'Human (Neutral). Traded the harbor\'s blue coat for the Quota\'s red one.',
    ability: { id: 'mark', name: 'Name on the List', kind: 'enemy', cost: 2, range: 4, dmgMult: 1.25, turns: 2, desc: 'Points out an enemy in range: it takes +25% damage from every attack and ability for 2 turns.' }
  },
  dutyClerk: {
    name: 'Duty Clerk', element: 'Neutral', human: true, hp: 78, atk: 19, def: 12, move: 3, range: 2, crit: 0.05, model: 'dutyClerk', skin: 'dutyClerk', coat: 0x5a2a2c, hat: 0x2a2020, unitClass: 'melee',
    role: 'Collector', trait: 'Human (Neutral). Reads out what everybody owes, starting with himself.'
  },
  // The harbor serpent (v2.85, Return to Aethel): one boss, 2x2 tiles, at home on the quay and in the water. The text never
  // says why it is there (Justin is holding that back).
  aethelSerpent: {
    name: 'Harbor Serpent', element: 'Water', hp: SERPENT.hp, atk: SERPENT.atk, def: SERPENT.def, move: SERPENT.move, range: 1, crit: SERPENT.crit, model: 'aethelSerpent', actions: Infinity, escapes: true, waterWalk: true, footprint: { rows: 2, cols: 2 }, unitClass: 'melee', tall: 3.1,
    role: 'Boss', trait: 'Fills four tiles and moves through water and over the broken quay alike. Her big attacks light up the ground a whole turn before they land: a wave that tall things stop, then a whip around herself. Below half HP she gets faster. She dives away from a ULT, and when she is hurt badly in one turn; then she needs a few turns before she can do it again. Her water archers can only be hit by Kira.',
    ability: { id: 'eruption', name: 'Brine Burst', kind: 'enemy', ...SERPENT.burst, color: 0x5fd0e8, desc: 'Spits seawater at someone up to 4 tiles away for 0.9× damage and splashes 50% onto everyone next to them. Spread out. No counter.' }
  },
  // Her archers (v2.172, serpentTricks.js): water in the shape of a person. `onlyBy` = nobody else's hits, ULTs or skills touch
  // them, `turret` = they never act on their own, they shoot as you end your turn.
  waterArcher: {
    name: 'Water Archer', element: 'Water', ...archerStats, move: 0, range: 2, crit: 0, model: 'waterArcher', onlyBy: 'kira', turret: true, waterWalk: true, coat: 0x3f9fc4, hat: 0x2a6f94, unitClass: 'ranger',
    role: 'Summoned', trait: 'Made of water, out where only Kira can reach. As you end your turn it shoots whoever is nearest, up to 5 tiles away. Tall things stop the arrow. If Kira falls, the archers sink.'
  },
  // The Square (v2.136, Seraphina's prologue): the two friends before anything went wrong, and a stonemason who has had enough.
  seraphinaYoung: {
    name: 'Seraphina', element: 'Neutral', human: true, hp: 104, atk: 25, def: 15, move: 3, range: 1, crit: 0.1, movement: 'stride', model: 'seraphinaYoung', coat: 0xb4483c, hat: 0xe8c04a, unitClass: 'melee', form: 'seraphina_artist',
    role: 'Fighter', trait: 'Human (Neutral). Paints cups by day. Never once backed down from anybody.',
    ability: { id: 'mark', name: 'Paint Splash', kind: 'enemy', cost: 2, range: 4, dmgMult: 1.25, turns: 2, desc: 'Throws a pot of paint at an enemy in range: easy to spot, it takes +25% damage from every attack and ability for 2 turns.' }
  },
  lucien: {
    name: 'Lucien', element: 'Neutral', human: true, hp: 86, atk: 17, def: 13, move: 3, range: 1, crit: 0.05, model: 'lucien', coat: 0xf0ece0, hat: 0x17171c, unitClass: 'melee',
    role: 'Healer', trait: 'Human (Neutral). Scared, and here anyway. No powers, just a smack and a kind word.',
    ability: { id: 'offering', name: 'Steady Hands', kind: 'ally', cost: 1, range: 1, heal: 18, desc: 'Heals an adjacent ally 18 HP and clears stun, freeze, burn, Mark and Spotted.' }
  },
  squareMason: {
    name: 'Stonemason', element: 'Neutral', human: true, hp: 132, atk: 21, def: 21, move: 2, range: 1, crit: 0.05, model: 'squareMason', coat: 0x5a7ba0, hat: 0x3a3a3a, unitClass: 'defender',
    role: 'Tank', trait: 'Human (Neutral). His family cut every column on this plaza. Slow, and very hard to move.',
    ability: { id: 'holdLine', name: 'Hold the Line', kind: 'self', cost: 2, cut: 0.3, desc: 'Plants his feet until your next turn: he can\'t move, and allies next to him take 30% less damage.' }
  },
  tollBoss: {
    name: 'Toll Boss', element: 'Neutral', human: true, hp: 138, atk: 22, def: 15, move: 2, range: 1, crit: 0.05, model: 'tollBoss', coat: 0x5a2c30, hat: 0x2a1c1c, unitClass: 'melee',
    role: 'Bully', trait: 'Human (Neutral). Made up a toll last week. Collects it today.'
  },
  tollMan: {
    name: 'Toll Man', element: 'Neutral', human: true, hp: 123, atk: 21, def: 13, move: 2, range: 1, crit: 0.05, model: 'tollMan', coat: 0x6a3a30, hat: 0x2a2020, unitClass: 'melee',
    role: 'Bully', trait: 'Human (Neutral). Tips over stalls for money.'
  },
  tollThief: {
    name: 'Toll Runner', element: 'Neutral', human: true, hp: 96, atk: 19, def: 11, move: 3, range: 2, crit: 0.05, model: 'tollThief', coat: 0x4a3040, hat: 0x201820, unitClass: 'melee',
    role: 'Bully', trait: 'Human (Neutral). Throws stones from 2 tiles away and runs first when it goes wrong.'
  },
  // v2.139 Sera's father, drunk, one arm dark red. Only in the bathroom (squareStory.js DAD_BATTLE); why his arm looks like
  // that is never said here.
  seraDad: {
    name: 'Dad', element: 'Neutral', human: true, hp: 150, atk: 16, def: 10, move: 2, range: 1, crit: 0, model: 'seraDad', coat: 0xd8d0be, hat: 0x1c1a1c, unitClass: 'melee',
    role: 'Father', trait: 'Human (Neutral). He has been drinking. He doesn\'t see who is standing in front of him.'
  },
  // What a missed Quota sends: red shadows of the people it took.
  crimsonShade: {
    name: 'Crimson Shade', element: 'Neutral', hp: 58, atk: 21, def: 9, move: 3, range: 1, crit: 0.05, movement: 'stride', model: 'shadowFiend', modelAs: 'shadowFiend', skin: 'crimsonShade', unitClass: 'melee',
    role: 'Penalty', trait: 'A shadow the penalty left behind. Fast, and it falls apart quickly.'
  },
  crimsonWraith: {
    name: 'Crimson Wraith', element: 'Neutral', hp: 72, atk: 24, def: 12, move: 3, range: 1, crit: 0.05, movement: 'stride', model: 'wraith', modelAs: 'wraith', skin: 'crimsonShade', unitClass: 'melee',
    role: 'Penalty', trait: 'An older, heavier shadow of the penalty.'
  },
  ...COLD_UNITS,   // v2.146 Cleo in the white hood, her brother, the bond office guards (coldStory.js)
  kaelArbiter: LEVEL5_UNIT   // v2.88 Kael with nothing held back: only in "Level 5"
};
export const isStoryUnit = (id) => !!STORY_UNITS[id];

// Forms: the same person at different points of the story. Everything that remembers a character (XP, unlocks) uses `base`.
export const FORMS = {
  kael_pre_enforcer: { base: 'kael', unit: 'kaelYoung', name: 'Kael', note: 'Aethel, before the Enforcers' },
  kael_enforcer: { base: 'kael', unit: 'fieldKael', name: 'Kael', note: 'Arbiter Enforcer' },
  seraphina_artist: { base: 'seraphina', unit: 'seraphinaYoung', name: 'Seraphina', note: 'The Square, before the Enforcers' },
  phattra_protege: { base: 'phattra', unit: 'fieldPhattra', name: 'Phattra', note: 'Cleo\'s protégé (the version used outside the story)' },
  phattra_rogue: { base: 'phattra', unit: null, name: 'Phattra', note: 'Coming later' }
};
export const baseOf = (form) => (FORMS[form] ? FORMS[form].base : form);
