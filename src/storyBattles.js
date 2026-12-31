// Story mission fights (v2.65). Pure data, no DOM. Each fight brings its own map, squads and goal, so it never touches
// skirmish, the ladder or the walkable-city fights. `storyBattle(id, squad, opts)` turns one into createState options.
// Map glyphs are the arena ones (arenas.js). `theme` = the look (arenaLook.js / arenaTex.js / inkWorld.js).
//
// slots: team slots for the player (Orphan Man takes 2, young Kael 1). lead: the field character who is always there.
// lend: people who fight in this mission even if you haven't unlocked them. fit: roster pieces that may come along once
// you own them. places: spawn tiles, Symbol first, then the squad in order. coach: this fight can show the first-timer hints.
import { CONFIG, squadCost } from './rules.js';
import { SEARCH_PARTY } from './searchParty.js';
import { LEVEL5_BATTLE } from './levelFive.js';
import { SQUARE_BATTLE, DAD_BATTLE } from './squareStory.js';
import { WAGON_BATTLE } from './wagonStory.js';
import { COLD_BATTLE } from './coldStory.js';
import { HUNT_BATTLE } from './beakHunt.js';
import { TOLL_BATTLE } from './seraRoad.js';
import { PET_BATTLE } from './quotaBeast.js';
import { RAFI_BATTLE } from './rafiRoad.js';
import { JOB_BATTLES } from './southFactory.js';
import { SMUGGLER_BATTLE } from './smugglerBoss.js';
import { RESCUE_BATTLE } from './thermaRescue.js';
import { VALEN_BATTLE } from './valenFight.js';
import { SERPENT } from './serpentTuning.js';

export const STORY_BATTLES = {
  // Aethel 1: the Quota collectors corner Kael on the quay.
  quay: {
    id: 'quay', name: 'Collectors on the Quay', theme: 'aethel', arenaName: 'Aethel Quay', cmd: 'hero', slots: 4, ap: { player: 6, enemy: 5 }, lead: 'kaelYoung', coach: true,
    lend: ['dockworker', 'stoker', 'watchman', 'fishSeller'], fit: [], pick: ['dockworker', 'fishSeller', 'watchman'],
    enemy: ['dutyHauler', 'dutyClerk', 'dutyWatch', 'dutyHauler'], symbol: "Collectors' Strongbox", symbolHp: 0.7,
    goalText: 'Beat every collector, or smash their strongbox.', chip: 'BEAT THE COLLECTORS',
    rows: [
      '.C....P..',
      '......C..',
      'P........',
      '...C....C',
      '~~.....~~',
      'C....C...',
      '........P',
      '..C......',
      '......C..'
    ],
    places: { player: [[0, 8], [1, 6], [0, 7], [2, 8], [1, 8], [0, 6]], enemy: [[8, 0], [6, 2], [7, 2], [5, 1], [7, 0]] }
  },
  // Aethel 2: the penalty comes in. Hold the wheel court while the crimson eats the floor.
  wheel: {
    id: 'wheel', name: 'Forty Days Gone', theme: 'aethel', crimson: true, arenaName: 'The Water Wheel', music: 'stage5', cmd: 'hero', slots: 4, ap: { player: 6, enemy: 8 }, lead: 'kaelYoung', outfits: ['kaelYoung'],   // torn clothes from this fight on (skins.js)
    lend: ['dockworker', 'stoker', 'watchman', 'fishSeller'], fit: [], pick: ['dockworker', 'stoker', 'fishSeller'],
    enemy: ['crimsonShade', 'crimsonShade', 'crimsonWraith'], symbol: 'Crimson Core', symbolHp: 1.8,
    goalText: 'Hold out for 5 rounds. The crimson spreads every round.',
    goal: {
      kind: 'survive', turns: 5,
      waves: [
        { turn: 2, types: ['crimsonShade', 'crimsonShade'], at: [[2, 1], [7, 1]] },
        { turn: 3, types: ['crimsonShade', 'crimsonWraith'], at: [[7, 1], [2, 1]] },
        { turn: 4, types: ['crimsonWraith', 'crimsonShade'], at: [[5, 2], [2, 2]] },
        { turn: 5, types: ['crimsonShade', 'crimsonShade'], at: [[2, 2], [7, 2]] }
      ],
      spread: [
        { turn: 2, tiles: [[3, 2], [4, 2], [5, 2], [6, 2]] },
        { turn: 3, tiles: [[1, 3], [2, 3], [7, 3], [8, 3]] },
        { turn: 4, tiles: [[0, 4], [1, 4], [8, 4], [9, 4], [3, 3], [6, 3]] },
        { turn: 5, tiles: [[1, 5], [3, 5], [6, 5], [8, 5]] }
      ]
    },
    rows: [
      '~~P....P~~',
      '~........~',
      'P.......CP',
      '..........',
      '....PP....',
      '..C....C..',
      '..........',
      'P..C..C..P',
      '~........~',
      '~~......~~'
    ],
    places: { player: [[4, 9], [4, 6], [5, 7], [2, 7], [7, 7], [5, 8]], enemy: [[5, 0], [3, 1], [6, 1], [4, 1]] }
  },
  // Everybody here is a stranger to the others. Orphan Man takes the hits, the older kids do what they can (storyUnits.js).
  breakout: {
    id: 'breakout', name: 'The Only Door', theme: 'cellar', arenaName: 'The Cellar', cmd: 'orphan', slots: 5, ap: { player: 6, enemy: 6 }, lead: 'fieldOrphan', field: true, coach: true,
    lend: ['youngBram', 'youngKira', 'youngTalia', 'youngEzra', 'youngJude'], fit: [], pick: ['youngBram', 'youngKira', 'youngEzra'],
    enemy: ['keyWarden', 'enforcerRecruit', 'enforcerRecruit'], symbol: 'The Cellar Lock', symbolHp: 1.6,
    goalText: 'Knock out the Enforcer with the key, or break the lock.', chip: 'GET THE KEY', win: 'The key is yours. The door is open.',
    goal: { kind: 'beat', who: 'keyWarden', waves: [{ turn: 4, types: ['enforcerRecruit'], at: [[2, 1]] }] },
    rows: [
      'PP...PP',
      'P.....P',
      '..C.C..',
      '.......',
      'P..C..P',
      '.......',
      '.......'
    ],
    places: { player: [[3, 6], [3, 5], [2, 5], [4, 5], [1, 5], [5, 5]], enemy: [[3, 0], [3, 1], [2, 1], [4, 1]] }
  },
  // Return to Aethel (v2.85): one serpent, no Symbol on its side, and a quay that keeps breaking off (crumble.js). Who
  // fights = searchParty.js, how hard it is = serpentTuning.js.
  serpent: {
    id: 'serpent', name: 'Her or You', theme: 'aethelRuins', arenaName: 'What Is Left of the Quay', cmd: 'hero', slots: 4, ap: { player: SERPENT.playerAp, enemy: SERPENT.ap }, lead: SEARCH_PARTY.lead,
    lend: SEARCH_PARTY.lend, fit: [], pick: SEARCH_PARTY.pick, music: 'serpentFight',
    enemy: ['aethelSerpent'], noSymbol: ['enemy'],
    goalText: 'Beat her. Watch the ground.', chip: 'BEAT THE SERPENT', win: 'The water closes over her.',
    archerTalk: [[['talia', 'bram'], 'Kira, she spawned archers!'], [['kira'], 'Annoying witch.']],   // Justin's lines, the first time only; whoever of the list still stands says it
    goal: { kind: 'beat', who: 'aethelSerpent', key: false, crumble: SERPENT.crumble, rage: SERPENT.rage, tell: SERPENT.tell, dive: SERPENT.dive, archers: SERPENT.archers },
    rows: [
      '~~~~~~~~~~',
      '~~~~~~~~~~',
      '~~......~~',
      '~...C....~',
      '~.P....C..',
      '..........',
      '..C...P...',
      '~........~',
      '~..C..C..~',
      '~~......~~'
    ],
    places: { player: [[4, 9], [4, 6], [3, 7], [6, 7], [5, 8], [2, 7]], enemy: [[4, 0]] }
  },
  dad: DAD_BATTLE,   // v2.139 the bathroom, end of the same prologue
  rescue: RESCUE_BATTLE,   // v2.192 Therma, Kwame and Sora under the dome (thermaRescue.js)
  valen: VALEN_BATTLE,   // v2.208 three phases (valenFight.js)
  petbeast: PET_BATTLE,   // v2.232 the Quota beast that was meant to be low level (quotaBeast.js)
  ...JOB_BATTLES,   // v2.238 the ironworks: yard, roofs, machine hall (southFactory.js)
  facboss: SMUGGLER_BATTLE,   // v2.240 the smuggler, tied up first (smugglerBoss.js)
  rafi: RAFI_BATTLE,   // v2.183 keep Rafi standing (rafiRoad.js)
  toll: TOLL_BATTLE,   // v2.177 the toll bridge (seraRoad.js)
  beak: HUNT_BATTLE,   // v2.147 Seraphina and London Beak (beakHunt.js)
  square: SQUARE_BATTLE,   // v2.136 the first fight of a new game (squareStory.js)
  bondtable: COLD_BATTLE,   // v2.148 Cleo's prologue (coldStory.js)
  bondguards: WAGON_BATTLE,   // v2.146 Cleo and her brother at the bond office (wagonStory.js)
  level5: LEVEL5_BATTLE   // v2.88 Kael and Orphan Man (levelFive.js, holdGoal.js)
};
export const isStoryBattle = (id) => !!STORY_BATTLES[id];

// Who may join: the lent people first, then fitting roster pieces the player owns.
export function squadPool(b, owns = () => false) {
  return [...b.lend, ...(b.fit || []).filter((t) => !b.lend.includes(t) && owns(t))];
}
export const freeSlots = (b) => b.slots - squadCost(b.lead);
// Everybody who can come has a place: nothing to choose, the squad picker is skipped.
export const fixedSquad = (b, owns) => squadPool(b, owns).reduce((n, t) => n + squadCost(t), 0) <= freeSlots(b);
// A legal pick list: from the pool, no repeats, no more than the free slots; short lists are topped up.
export function fixSquad(b, picks, owns) {
  const pool = squadPool(b, owns), out = [], room = freeSlots(b), used = () => out.reduce((n, t) => n + squadCost(t), 0);
  for (const t of [...(picks || []), ...b.pick, ...pool]) if (pool.includes(t) && !out.includes(t) && used() + squadCost(t) <= room) out.push(t);
  return out;
}
// Prologues and chapters were tuned with 180 for a commander and keep it, whatever duels, ladder and cities use (v2.131: 125).
const HEALTH = 180 / CONFIG.monsters.symbol.hp;
export function storyBattle(id, picks, owns) {
  const b = STORY_BATTLES[id]; if (!b) return null;
  return {
    mapRows: b.rows, apBy: { ...b.ap }, commanders: b.cmd ? { player: b.cmd } : null, field: b.field ? { player: { advisor: 'hero' } } : null,
    symbolHpMult: { player: (b.ownHp || 1) * HEALTH, enemy: (b.symbolHp || 1) * HEALTH },
    story: { teams: { player: [b.lead, ...fixSquad(b, picks, owns)], enemy: b.enemy.slice() }, places: b.places, symbol: { enemy: b.symbol }, noSymbol: b.noSymbol, goal: b.goal || null }
  };
}
export const unitName = (t) => (CONFIG.monsters[t] ? CONFIG.monsters[t].name : t);
