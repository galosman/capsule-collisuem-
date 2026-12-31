// Kael, Seraphina, Orphan Man, Cleo and Phattra (v2.231) as characters you pick for your squad (v2.228, Justin 2026-12-30: "they should just have 2 ap
// characters who are on the field honestly"). ALL their numbers and words. Two squad slots each, their own skill and their own ULT.
// Justin: somebody who is the commander can't also stand on the field, and the other way round (withoutLeader in rules.js, per side).
// This replaces the "fights from the field with an advisor" switch in the free modes; the field versions in fieldCommanders.js stay for Story mode.
// The ids are the commanders' ids on purpose: drawings, ink colours, aura, voice lines, finish art and the demo's list count for both.
// Free modes only, not part of Story mode (HUMAN_UNLOCK in humansData.js). Skills, ULTs and numbers are Claude's picks.
// v2.243 Seraphina's jump slam (Justin 2026-12-30: "a jump physical aoe splash move that straight stops quotas for a turn so no abilities and
// slightly lower attack and defense for the enemy"). Whoever it hits is HALTED (status.halt) until the end of their own next turn: no skills, no
// ULTs, `cut` less ATK and DEF; walking and normal attacks still work. The same for the commander at the back (commanders.js, SLAM_HOME), who
// jumps in from the base and back again. All numbers are Claude's picks.
export const HALT = { cut: 0.2 };
const pct = Math.round(HALT.cut * 100);
export const SLAM_HOME = { size: 3, dmg: 18 };
export const HERO_ULTS2 = {
  kael: {
    id: 'waveField', play: 'wave', name: 'Crimson Wave', kind: 'tile', slots: 2, charge: 80, uses: 1, range: 3, radius: 2, shape: 'cross', dmg: 14, dmgMax: 26, color: 0xe0304a,
    short: 'A red cross of damage within 3 tiles',
    desc: 'Drives the baton down on a tile within 3: everybody of theirs in a cross that reaches 2 tiles in each direction takes 14 damage, up to 26 the more health he has lost.'
  },
  seraphina: {
    id: 'masterpiece', play: 'slam', name: 'Masterpiece', kind: 'tile', slots: 2, charge: 75, uses: 1, range: 3, radius: 1, dmg: 20, color: 0x58bfff,
    short: 'Jumps in, stops every Quota it hits',
    desc: `Leaps to a free tile within 3, over anybody and anything, and lands with her fist: every enemy next to it takes 20 damage and their Quota stops until their next turn is over. No skills, no ULTs, ${pct}% less attack and defense. They can still walk and hit. She stays where she lands.`
  },
  orphan: {
    id: 'wardField', play: 'ward', name: 'Architect\'s Ward', kind: 'self', slots: 2, charge: 80, uses: 1, ward: 25, turns: 2, color: 0x9fd8ff,
    short: 'A shield on everybody of yours',
    desc: 'Everybody of yours on the board, himself included, gets a shield that takes the next 25 damage. It holds until the end of your next turn. The commander at the back gets none.'
  },
  cleo: {
    id: 'rewriteField', play: 'rewrite', name: 'Rewrite the Quota', kind: 'tile', slots: 2, charge: 70, uses: 1, range: 4, radius: 1, turns: 2, color: 0xffc12e,
    short: 'A 3×3: yours stronger, theirs jammed',
    desc: 'Rewrites a 3×3 within 4 tiles. Your people in it deal +25% damage and get +1 move, this turn and the next. Enemies in it can\'t use skills and have 1 less move through their next turn.'
  },
  phattra: {
    id: 'lifeBreakField', play: 'break', name: 'Life-Break', kind: 'tile', slots: 2, charge: 80, uses: 1, range: 3, radius: 1, shape: 'cross', color: 0x46e0a0,
    short: 'Freezes a small cross of enemies',
    desc: 'Freezes everybody of theirs in a small cross within 3 tiles until your next turn: no walking, no attacks, no skills, no guard. Never a commander or a boss, and nobody who was frozen in their last turn.'
  }
};
const base = { element: 'Neutral', human: true, roster: true, foe: true, hero: true, squadCost: 2, movement: 'stride', unitClass: 'melee' };
export const HEROES = {
  kael: {
    ...base, name: 'Kael', hp: 120, atk: 25, def: 19, move: 4, range: 1, crit: 0.1, model: 'symbol', cmdBody: 'kael',
    role: 'Enforcer', trait: 'Human (Neutral). Takes 2 squad slots. Fast, tough and in the front line, with the baton that drops people to their knees. Can\'t be on the squad while he is your commander.',
    ability: { id: 'baton', name: 'Baton Break', kind: 'enemy', cost: 4, range: 1, mult: 1.25, once: true, desc: 'A perfect baton strike on an adjacent enemy (no counter) that drops it to its knees: it skips its next turn. Once per turn.' }
  },
  seraphina: {
    ...base, name: 'Seraphina', hp: 112, atk: 25, def: 16, move: 4, range: 1, crit: 0.08, model: 'symbol', cmdBody: 'seraphina', quotaEnergy: true,
    role: 'The Art Cleanser', trait: 'Human (Neutral). Takes 2 squad slots. Quota Energy: her first attack each turn deals +10% and can\'t be guarded or parried. She wipes shields off enemies and trouble off friends. Can\'t be on the squad while she is your commander.',
    ability: { id: 'cleanSlate', name: 'Clean Slate', kind: 'brush', cost: 2, range: 2, mult: 1, heal: 12, once: true, desc: 'One stroke, two uses, within 2 tiles. On an enemy: wipes off every shield and boost, then hits like a normal attack (no counter). On a friend: wipes off everything that holds or weakens them and heals 12. Once per turn.' }
  },
  orphan: {
    ...base, name: 'Orphan Man', hp: 140, atk: 20, def: 27, move: 4, range: 1, crit: 0, model: 'symbol', cmdBody: 'orphan', stepsIn: { reach: 2, share: 0.35, times: 1 },
    role: 'The Nameless Architect', trait: 'Human (Neutral). Takes 2 squad slots. Light hits, strong protection. Remote Interception: once per enemy turn a hit on one of yours within 2 tiles does nothing to them and he takes 35% of it, unless that would leave him under a quarter of his health. In squads of up to 3 he stops only half of the hit. Whoever attacks and then walks on isn\'t covered until your next turn. Can\'t be on the squad while he is your commander.',
    ability: { id: 'aegis', name: 'Shield Projection', kind: 'ally', cost: 2, range: 3, desc: 'Projects a barrier onto a friend within 3 tiles: the next hit on them does half damage (lasts until your next turn).' }
  },
  cleo: {
    ...base, name: 'Cleo', hp: 114, atk: 23, def: 17, move: 4, range: 2, crit: 0.05, model: 'symbol', cmdBody: 'cleo',
    role: 'The Ambitious Queen', trait: 'Human (Neutral). Takes 2 squad slots. Strikes with the Life Staff from 2 tiles away and makes the people around her stronger. Can\'t be on the squad while she is your commander.',
    ability: { id: 'decree', name: 'Royal Decree', kind: 'ally', cost: 2, range: 3, desc: 'Points the Life Staff at a friend within 3 tiles: they deal +25% damage and get +1 move for the rest of this turn.' }
  },
  phattra: {
    ...base, name: 'Phattra', hp: 112, atk: 24, def: 16, move: 4, range: 1, crit: 0.08, model: 'symbol', cmdBody: 'phattra', vessel: true,
    role: 'Cleo\'s Protégé', trait: 'Human (Neutral). Takes 2 squad slots. No One\'s Vessel: her attacks deal +35% damage after she moved 2 or more tiles that turn. She takes skills away from people and freezes them. Can\'t be on the squad while she is your commander.',
    ability: { id: 'jam', name: 'Life-Bind', kind: 'enemy', cost: 2, range: 3, turns: 2, desc: 'Binds an enemy within 3 tiles (no line of sight needed): no skills and 1 less move until the end of its next turn. Not the Commander.' }
  }
};
export const HERO_IDS = Object.keys(HEROES);
export const isHero = (type) => !!HEROES[type];
// Which commander a squad character really is, or null: one person never leads and stands on the squad at once.
const ALSO = { thermaMoods: 'therma' };
export const personOf = (type) => (HEROES[type] ? type : ALSO[type] || null);
// Crimson Wave hits harder the more health he has lost.
export const crossDamage = (u, m = HERO_ULTS2.kael) => Math.round(m.dmg + (m.dmgMax - m.dmg) * Math.max(0, 1 - u.hp / u.maxHp));
