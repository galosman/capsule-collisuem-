// Capsule Coliseum — the 5-stage Coliseum Ladder. Pure data + helpers (no DOM).
// v2.60: tuned for cards OFF (see CARDS_ON in cards.js). With cards on it was: S1/S2 symbolHp 1, S5 enemyAP 7 + symbolHp 2.
// `cards` and `reward` below are only used while cards are on.
import { CLASSIC_MAP } from './rules.js';
import { ARENAS } from './arenas.js';

// Rows are z = 0..7, columns x = 0..7. Only the top half is written; the rest is the 180-degree mirror.
const mirror = (top) => [...top, ...[...top].reverse().map((r) => [...r].reverse().join(''))];

export const STAGES = [
  {
    id: 1, name: 'The Gatekeeper', short: 'Gatekeeper', theme: 'Balanced',
    blurb: 'The classic arena and a well-rounded opponent. Learn the ropes.',
    rules: 'Classic map · standard AI',
    map: CLASSIC_MAP, ai: 'normal', style: null, enemyAP: 6, symbolHp: 0.85,
    cards: [{ id: 'sharpened', level: 1 }],
    reward: { boost: { uncommon: 1, rare: 1 }, bonusLevelChance: 0, guaranteeUncommon: false }
  },
  {
    id: 2, name: 'Tidecaller', short: 'Tidecaller', theme: 'Heavy water',
    blurb: 'Flooded ground. Only her Sea Serpent can swim, and it hunts from the water.',
    rules: 'Heavy water map · Serpent-focused AI',
    map: mirror(['..~~....', '.~~~~...', '~~~..F.~', '~..F..~.']), ai: 'normal',
    style: { seaSerpent: { atk: 1.4, aggression: 1.5, water: 3, danger: 0.5 } },
    enemyAP: 6, symbolHp: 0.85,
    cards: [{ id: 'tidalVeil', level: 1 }, { id: 'vitality', level: 2 }, { id: 'sharpened', level: 1 }],
    reward: { boost: { uncommon: 1.3, rare: 1.5 }, bonusLevelChance: 0.15, guaranteeUncommon: true }
  },
  {
    id: 3, name: 'Ashborn', short: 'Ashborn', theme: 'Khemet Citadel',
    blurb: "Cleo's scorched citadel. Cursed rifts burn everyone but Fire, and her Fire units strike first.",
    rules: 'Khemet Citadel 10×10 · cursed rifts · aggressive Fire AI',
    map: ARENAS.khemet.rows, arena: 'khemet', ai: 'hard',
    style: { flameDragon: { atk: 1.3, aggression: 1.5, lava: 3, danger: 0.4 }, shadowFiend: { aggression: 1.1 }, ironKnight: { aggression: 1.05 }, seaSerpent: { aggression: 1.05 }, forestGolem: { aggression: 1.05 } },
    enemyAP: 6, symbolHp: 1,
    cards: [{ id: 'emberCore', level: 2 }, { id: 'sharpened', level: 1 }, { id: 'keenEye', level: 1 }, { id: 'vitality', level: 2 }],
    reward: { boost: { uncommon: 1.6, rare: 2.2 }, bonusLevelChance: 0.3, guaranteeUncommon: true }
  },
  {
    id: 4, name: 'Ironwood', short: 'Ironwood', theme: 'Dense forest',
    blurb: 'A thick wood. Her Golems dig in, stall, and heal faster than you can hurt them.',
    rules: 'Dense forest · 7 AP per turn · stalling, healing Golem AI',
    map: mirror(['..F.F...', '.FF.F...', 'FF.FF.F.', '.FFF.FF.']), ai: 'hard',
    style: { forestGolem: { aggression: 0.35, forest: 5, healForest: 14, danger: 0.6, atk: 1.2 }, flameDragon: { aggression: 1.15 }, shadowFiend: { aggression: 1.15 }, seaSerpent: { aggression: 1.1 } },
    enemyAP: 7, symbolHp: 0.88,
    cards: [{ id: 'thornBark', level: 2 }, { id: 'bulwark', level: 2 }, { id: 'vitality', level: 2 }, { id: 'sharpened', level: 2 }],
    reward: { boost: { uncommon: 2, rare: 3 }, bonusLevelChance: 0.45, guaranteeUncommon: true }
  },
  {
    id: 5, name: 'Coliseum Champion', short: 'Champion', theme: 'Boss · Azurea Sky-Grid',
    blurb: 'The undefeated champion, on the rooftops above the clouds. Ruthless, patient and hard to reach. Gaps are deadly.',
    rules: 'Azurea Sky-Grid 12×12 · smartest AI · deadly gaps',
    map: ARENAS.azurea.rows, arena: 'azurea', ai: 'hard',
    style: { flameDragon: { aggression: 1.15 }, shadowFiend: { aggression: 1.15 }, ironKnight: { aggression: 1.1 }, seaSerpent: { aggression: 1.1 }, forestGolem: { aggression: 1.0 } },
    enemyAP: 6, symbolHp: 1.2,
    cards: [{ id: 'vitality', level: 2 }, { id: 'sharpened', level: 2 }, { id: 'bulwark', level: 2 }, { id: 'keenEye', level: 2 }, { id: 'windrunner', level: 1 }],
    reward: { boost: { uncommon: 2.5, rare: 4 }, bonusLevelChance: 0.6, guaranteeUncommon: true }
  }
];

export const symbolHpMult = (stage) => ({ enemy: stage.symbolHp || 1 });
export const apFor = (stage) => ({ player: 6, enemy: stage.enemyAP || 6 });

// Stage i (0-based) is playable once the previous one is cleared. `cleared` = number of stages beaten in a row.
export const isUnlocked = (cleared, i) => i >= 0 && i < STAGES.length && i <= cleared;
export const nextStage = (i) => (i + 1 < STAGES.length ? i + 1 : null);
