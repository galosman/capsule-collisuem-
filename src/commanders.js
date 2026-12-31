// Commanders (from Justin's anime "Quota"): leaders that replace a team's Symbol on the board.
// Pure data only; the mechanics live in rules.js (passives, ULT meter, ultimates).
// They are not playable units: same rules as the Symbol, destroying one wins the match.
// `hp` (v2.132) = their own health in a duel, 125 is the middle (no `hp` = 125). Tougher ones have the milder passive and the
// other way round, so nobody is simply better: check a change with tools/commander-health-sim.mjs.

// Meter gain: per HP of damage your monsters deal / take, and per monster of yours KO'd.
import { HALT, SLAM_HOME } from './heroes.js';

export const ULT_GAIN = { dealt: 0.3, taken: 0.22, ko: 16 };

export const COMMANDERS = {
  // v2.39 rework to Justin's Quota character notes (titles, quotabilities, bios).
  cleo: {
    id: 'cleo', name: 'Cleo', hp: 115, district: 'Right Border', title: 'Ambitious Queen', colors: { primary: '#E08A2E', accent: '#2A2018', glow: 0xff8a2a },
    unlockAt: 0,
    passive: { name: 'Dual Contract', desc: 'Once per enemy turn, 15% of a hit on Cleo is passed to her healthiest monster standing next to her (the other side of the contract takes the fall). Her monsters deal +10% damage, her humans +15%, and everyone gets +1 move on her first turn.' },
    ult: { id: 'rewrite', name: 'Rewrite the Quota', kind: 'area', charge: 60, uses: 2, maxSize: 3, short: 'Change elements, or give wings', desc: 'Life Staff: pick a square (1×1, 2×2 or 3×3) anywhere on the board and one effect. Every monster and human inside, friend or foe, becomes the element you choose, or grows wings and flies. Your own units caught in it also hit +10% harder. Her Quota watch stretches it: it lasts until the end of your third turn after casting.' },
    bio: 'She grew up with nothing on the Right Border beside her brother and swore no one would ever laugh at it again. She stole the royal family\'s Life Staff as a child, signed a dual Quota contract that left her brother carrying the consequences, and let him take the fall. Now a queen who had her own father cuffed, she can bend her Quota watch from forty days down to minutes.'
  },
  // The old Cleo kit (Fire +10%, Sands of the Dead), kept for the ladder rival and the Khemet boss that borrow it.
  // Not in COMMANDER_IDS, so it can't be picked.
  solar: {
    id: 'solar', name: 'Solar Dynasty', district: 'Khemet', colors: { primary: '#E08A2E', accent: '#2A2018', glow: 0xff8a2a },
    unlockAt: 99, hidden: true,
    passive: { name: 'Solar Dynasty', desc: 'Fire monsters deal +10% ATK.' },
    ult: { id: 'sands', name: 'Sands of the Dead', kind: 'row', charge: 70, desc: 'A molten rift splits a row you choose: every enemy in it (Commander included) takes 24 damage now and burns for 12 at the start of each of their next 2 turns.' }
  },
  therma: {
    id: 'therma', name: 'Therma', hp: 120, district: 'Therma City', title: 'Therapist · World Freer', colors: { primary: '#5FA8E8', accent: '#141A2A', glow: 0x6ec8ff },
    unlockAt: 0,
    passive: { name: 'Clear Head', desc: 'Her scanner glasses keep everyone level: your monsters take 10% less damage, and at the start of each of your turns your units shake off stun, freeze, burn, Mark, Spotted, Calm and enemy element shifts.' },
    ult: { id: 'glassesOff', name: 'Glasses Off', kind: 'area', modes: ['calm', 'hype'], size: 3, charge: 50, uses: 2, short: 'Calm enemies or hype your own, 3×3', desc: 'Human Drug: she takes her glasses off and rewrites how people feel in a 3×3 square. CALM: enemies inside can\'t attack or use abilities on their next turn. HYPE: your units inside deal +20% damage and get +1 move this turn and next.' },
    bio: 'A 37-year-old therapist and mayor of Therma City, the craziest city there is. Her high-tech glasses scan energy, heat and emotion, and they are a limiter for everyone else\'s safety: with them off she can change what people feel, calm a whole city or hype it up. Off duty she collects Go-Go Mon cards.'
  },
  kael: {
    id: 'kael', name: 'Kael', hp: 140, district: 'Arbiter Enforcers', title: 'Survivor of Aethel', colors: { primary: '#38E6F0', accent: '#E040C8', glow: 0xe0304a },
    unlockAt: 3,
    passive: { name: 'Penalty Absorption', desc: 'Your monsters take 10% less damage. What they absorb is stored, doubled, as penalty for Crimson Wave.' },
    ult: { id: 'crimsonWave', name: 'Crimson Wave', kind: 'area', shape: 'cross', charge: 100, uses: 1, short: 'Hits every enemy in a + cross', desc: 'He releases every penalty he has absorbed, like the wave that took Aethel: pick a tile, and every enemy monster in a + cross through it (2 tiles each way) takes the stored damage (12 to 24).' },
    bio: 'He was sprinting home when his little brother Orin missed his Quota and the crimson penalty wave erased Aethel. Kael joined the Arbiter Enforcers after the fall and became cold and lethal on the surface, trapped in the ranks like Seraphina by someone he could not save, and digging for the truth behind Aethel.'
  },
  seraphina: {
    id: 'seraphina', name: 'Seraphina', hp: 130, district: 'Azurea', title: 'The Great · Sentinel of Azurea', colors: { primary: '#F4E2A8', accent: '#FFFFFF', glow: 0xfff0b0 },
    unlockAt: 4,
    passive: { name: 'Quota Energy', desc: 'Precise, artistic combat: each of your monsters\' first basic attack of a turn hits +10% and cannot be guarded or parried.' },
    ult: { id: 'slam', name: 'Masterpiece', kind: 'area', fixed: true, size: SLAM_HOME.size, dmg: SLAM_HOME.dmg, effect: 'slam', charge: 75, uses: 2, short: 'A jump slam that stops their Quotas', desc: `She leaps from the base into any 3×3 and back: every enemy there takes ${SLAM_HOME.dmg} damage and their Quota stops until their next turn is over. No skills, no ULTs, ${Math.round(HALT.cut * 100)}% less attack and defense. Not the enemy commander.` },
    bio: 'An art student who took a deadly contract to escape her father\'s impossible inherited Quota. The system passed her failure to her best friend Lucien, so she serves the Arbiters as an Enforcer to keep her alive. Cold on the surface, she is quietly hunting a way to dismantle the Quota system, and she may be the one who can re-weave the curses for good.'
  },
  orphan: {
    id: 'orphan', name: 'Orphan Man', hp: 150, district: 'The Cellar', title: 'The Nameless Architect', colors: { primary: '#8C8C96', accent: '#1A1A1F', glow: 0x9fd8ff },
    unlockAt: 5,
    passive: { name: 'Remote Interception', desc: 'He fortifies his squad: your monsters get +1 DEF. Twice per enemy turn, when a monster of yours within 3 tiles of him is hit, he throws up a barrier: it takes nothing and he takes 35% of the blow himself. In squads of up to 3 he does it once per turn and stops only half of the blow. Whoever attacks and then walks on isn\'t covered until your next turn. He stops intercepting below a quarter of his HP. It all works only from his post: if he walks off his starting tile, the passive switches off until he goes back.' },
    ult: { id: 'ward', name: 'Architect\'s Ward', kind: 'self', charge: 95, uses: 2, short: 'A shield on your whole team', desc: 'Every monster of yours gets a shield that soaks the next 45 damage, until the end of your next turn.' },
    bio: 'A former architect who woke in a dark orphanage cellar after a failed Quota drove a village mad and the staff fled. His curse strips away solo offense: he can only equip, fortify and protect. So he trained the five orphans with him into one interlocking unit, and his battered watch shows only raw, shifting numbers. He hides his real name so the kids never come looking for him once their curses are broken.'
  },
  // Pre-v2.39 kits, kept for the ladder rivals that borrow them (Brakka, Sekhar, Old Thorne, Valen). Not pickable.
  mist: {
    id: 'mist', name: 'Mistwalker', district: 'Azurea', colors: { primary: '#5FA8E8', accent: '#141A2A', glow: 0x6ec8ff }, unlockAt: 99, hidden: true,
    passive: { name: 'Mistwalker', desc: 'Stride monsters get +1 move.' },
    ult: { id: 'fogfall', name: 'Fogfall', kind: 'self', charge: 185, desc: 'Fog hides your whole team: enemies cannot target or damage your units during their next turn.' }
  },
  uplink: {
    id: 'uplink', name: 'Uplink', district: 'Cyber District', colors: { primary: '#38E6F0', accent: '#E040C8', glow: 0x38e6f0 }, unlockAt: 99, hidden: true,
    passive: { name: 'Uplink', desc: '+1 AP on every 3rd turn of yours.' },
    ult: { id: 'overclock', name: 'Overclock', kind: 'self', charge: 90, desc: 'Double AP: gain a full extra set of AP this turn.' }
  },
  grace: {
    id: 'grace', name: 'Grace', district: 'The Sanctum', colors: { primary: '#F4E2A8', accent: '#FFFFFF', glow: 0xfff0b0 }, unlockAt: 99, hidden: true,
    passive: { name: 'Grace', desc: 'At the start of your turn, every monster of yours heals 12 HP.' },
    ult: { id: 'resurrection', name: 'Resurrection', kind: 'fallen', charge: 60, desc: 'Revive one fallen monster at 50% HP next to your Commander, shielded (its next hit is halved). It can act this turn.' }
  },
  march: {
    id: 'march', name: 'Last March', district: 'The Outskirts', colors: { primary: '#8C8C96', accent: '#1A1A1F', glow: 0xd8f0ff }, unlockAt: 99, hidden: true,
    passive: { name: 'Nothing Left to Lose', desc: 'Each time one of your monsters falls, the rest gain +2 ATK (up to +4).' },
    ult: { id: 'lastMarch', name: 'Last March', kind: 'self', charge: 130, desc: 'Every monster of yours gets one free move and one free attack this turn.' }
  },
  // v2.64 the player's own character, who leads the story missions. Hidden from Choose Commander; its ULT is a slot
  // filled from HERO_ULTS (setHeroUlt), so new or secret ULTs are one entry there.
  hero: {
    id: 'hero', name: 'You', district: 'Unknown', title: 'The Commander', colors: { primary: '#4E8FD0', accent: '#101A2C', glow: 0x6fc4ff }, unlockAt: 99, hidden: true,
    passive: { name: 'Field Orders', desc: 'Your squad deals +5% damage.' },
    ult: null,
    bio: 'Nobody in the city knows where you came from. They follow your orders anyway.'
  },
  // Phattra (v2.19, Justin's design): a cooldown active instead of a once-per-match meter ULT.
  phattra: {
    id: 'phattra', name: 'Phattra', hp: 110, district: 'West Side', title: 'Cleo\'s Protégé · Disruptor', colors: { primary: '#E2B84A', accent: '#1E8C62', glow: 0x46e0a0 },
    unlockAt: 0,
    passive: { name: 'No One\'s Vessel', desc: 'Your monsters deal +35% damage when they attack after moving 2+ tiles that turn.' },
    ult: { id: 'lifeBreak', name: 'Life-Break', kind: 'enemy', cooldown: 4, short: 'Freeze one enemy. Own clock, no meter', desc: 'Freeze one enemy monster until your next turn: it cannot move, attack, use abilities, parry or counter. Ready again 4 turns later.' },
    bio: 'A refugee girl with no name, birth date or age until Cleo found her on the streets, saw herself in her, named her Phattra and dressed her in fine clothes with the stolen Life Staff. She carries the same conniving energy as her mentor, and fights with the cunning Cleo taught her, freezing anyone who tries to cage her with Life-Break.'
  }
};
export const COMMANDER_IDS = ['cleo', 'therma', 'phattra', 'kael', 'seraphina', 'orphan'];
// ULTs the player's character can carry. `from` = where it was seen first. (Later: rare and secret ones from XP and drops.)
export const HERO_ULTS = {
  maelstrom: { from: 'Sea Serpent', ult: { id: 'maelstrom', name: 'Maelstrom', kind: 'area', size: 3, fixed: true, charge: 60, short: 'A 3×3 whirlpool anywhere, 2 turns', desc: 'Opens a 3×3 whirlpool anywhere for 2 turns. Enemies in it take 9 damage now and again at the start of your next turn, and moving out of it costs them double AP.' } },
  overclock: { from: 'Uplink', ult: { id: 'overclock', name: 'Overclock', kind: 'self', charge: 70, short: 'A full extra set of AP', desc: 'A second wind: gain a full extra set of AP this turn.' } },
  sands: { from: 'Khemet', ult: { id: 'sands', name: 'Sands of the Dead', kind: 'row', charge: 75, short: 'Burns every enemy in a row', desc: 'A molten rift splits a row you choose: every enemy in it takes 24 damage now and burns for 12 at the start of each of their next 2 turns.' } }
};
export const HERO_ULT_IDS = Object.keys(HERO_ULTS);
export function setHeroUlt(id) { COMMANDERS.hero.ult = (HERO_ULTS[id] || HERO_ULTS.maelstrom).ult; return COMMANDERS.hero.ult; }
export function setHeroName(name) { COMMANDERS.hero.name = name || 'You'; }
setHeroUlt('maelstrom');
// unlockAt = ladder stages cleared (Therma + Cleo are the starters). Since v2.14 the ladder opponents are
// their own rivals (ladderRivals.js), which borrow these kits under their own names.
// Later: Silas, Kai, Jacob. (Phattra joined in v2.21 as a starter.)
export const STARTER_COMMANDERS = COMMANDER_IDS.filter((id) => COMMANDERS[id].unlockAt === 0);
export const commanderOf = (id) => COMMANDERS[id] || null;
// Points this commander's ULT needs (smaller = builds up faster), and how often it can go off in one fight.
export const ultCharge = (id) => (COMMANDERS[id] && COMMANDERS[id].ult.charge) || 100;
export const ultUses = (id) => (COMMANDERS[id] && COMMANDERS[id].ult.uses) || 1;
export const ultSpeed = (charge) => (charge <= 60 ? 'charges fast' : charge <= 80 ? 'charges at a normal pace' : 'charges slowly');
export const usesText = (n) => (n > 1 ? 'up to ' + n + ' times per fight' : 'once per fight');
// Turns between uses for a cooldown active (Phattra's Life-Break); 0 = a normal once-per-match ULT.
export const ultCooldown = (id) => (COMMANDERS[id] && COMMANDERS[id].ult.cooldown) || 0;

// Tunables for passives and ultimates (balance lives here).
export const CMD = {
  cleoFireAtk: 0.10,
  cleoRushMove: 1,
  cleoDmg: 0.10, cleoHumanDmg: 0.15,   // Sun-Called damage
  rewriteTurns: 4,           // shifts / wings count down on the caster's turns: this one and her next three (v2.39 Quota watch)
  rewriteAtk: 0.10,          // your own units caught in Rewrite the Quota hit +15% harder while shifted / winged
  rewriteEls: ['Fire', 'Water', 'Wood', 'Light', 'Dark', 'Neutral'],
  thermaStrideMove: 1,
  kaelEvery: 3, kaelBonusAp: 1,
  seraphinaHeal: 12,
  orphanRage: 2, orphanRageMax: 4,
  sandsHit: 24, sandsBurn: 12, sandsTurns: 2,
  resurrectFrac: 0.5,
  heroDmg: 0.05,   // Field Orders
  phattraMove: 1, phattraDash: 0.35, phattraDashTiles: 2,
  // v2.39 rework
  cleoContract: 0.15, cleoContractReach: 1,                         // Dual Contract: share of Cleo's damage passed to her nearest monster
  thermaCalm: 0.10, calmTurns: 1, hypeTurns: 2, hypeDmg: 0.25, hypeMove: 1, glassesHeal: 0,
  kaelStore: 2, kaelAbsorb: 0.1, waveMin: 12, waveMax: 24, waveReach: 2,
  seraMove: 0, seraFirst: 0.10,
  orphanDef: 1, orphanReach: 3, orphanBlocks: 2, orphanShare: 0.35, orphanRan: true,
  orphanSmall: { upTo: 3, blocks: 1, stops: 0.5 },   // squads of up to 3
  wardHp: 45, wardTurns: 2
};
