// Field commanders (v2.41, Justin's idea): a commander can leave the back line and fight on the board as a
// 2-slot movable leader. Whoever fields one must pick one of their 2 advisors as the champion: the advisor
// takes the Symbol's place (lose them = lose the match) and gives a team-up boost while the commander stands
// near your units. Field commanders are faster but frailer, and their ULT is weaker.
// Pure data; the rules live in rules.js (createState `field`, apMaxOf, teamUp*, performUlt).
//
// The advisor stands in the Symbol spot as their own unit piece when they have one (models.js), and can't also
// be fielded as a unit in the same fight (rules.js fieldTeam skips them).
// Adding one: a FIELD entry (unit type, advisors, tunables), a unit config in FIELD_UNITS, 2 ADVISORS.

import { GLASSES_ABILITY, HUMAN_DRUG } from './glasses.js';

export const FIELD_UNITS = {
  // v2.63 (Justin): commanders on the field are players and attack like any capsule. Orphan Man's curse (no solo
  // offense) makes his hit very weak; his protection is very high. `support` keeps the AI from leading with him.
  fieldOrphan: {
    name: 'Orphan Man', element: 'Neutral', hp: 120, atk: 12, def: 30, move: 4, range: 1, crit: 0, movement: 'stride',
    model: 'symbol', squadCost: 2, fieldCmd: 'orphan', human: true, support: true,
    role: 'Field Commander', trait: 'Takes 2 team slots. A very weak hit (his curse), very high protection. Remote Interception works from wherever he stands. +2 AP to your team each turn while he stands. If he falls, your ULT is gone for the fight.',
    ability: { id: 'aegis', name: 'Shield Projection', kind: 'ally', cost: 2, range: 3, desc: 'Projects a barrier onto an ally within 3 tiles: the next hit on it does half damage (lasts until your next turn).' }
  },
  // v2.56 Cleo leads from the front with the Life Staff: she commands, her people strike.
  fieldCleo: {
    name: 'Cleo', element: 'Neutral', hp: 125, atk: 22, def: 21, move: 4, range: 2, crit: 0.05, movement: 'stride',
    model: 'symbol', squadCost: 2, fieldCmd: 'cleo', human: true,
    role: 'Field Commander', trait: 'Takes 2 team slots. Strikes with the Life Staff from 2 tiles. Dual Contract works wherever she stands. +2 AP to your team each turn while she stands. Rewrite the Quota tops out at 2×2 on the field. If she falls, your ULT is gone for the fight.',
    ability: { id: 'decree', name: 'Royal Decree', kind: 'ally', cost: 2, range: 3, desc: 'Points the Life Staff at an ally within 3 tiles: it deals +25% damage and gets +1 move for the rest of this turn.' }
  },
  // v2.56 Phattra: the disruptor, binding enemies with what Cleo taught her.
  fieldPhattra: {
    name: 'Phattra', element: 'Neutral', hp: 120, atk: 25, def: 18, move: 4, range: 1, crit: 0.05, movement: 'stride',
    model: 'symbol', squadCost: 2, fieldCmd: 'phattra', human: true,
    role: 'Field Commander', trait: 'Takes 2 team slots. Fights up close. +2 AP to your team each turn while she stands. Life-Break takes a turn longer to come back on the field. If she falls, your ULT is gone for the fight.',
    ability: { id: 'jam', name: 'Life-Bind', kind: 'enemy', cost: 2, range: 3, turns: 2, desc: 'Binds an enemy within 3 tiles (no line of sight needed): no skills and 1 less move until the end of its next turn.' }
  },
  // v2.64 Kael the Enforcer: the hardest hitter of the field commanders, straight into the middle of it. Justin's lore:
  // a physical specimen, famous in the Quota world for his baton work; the baton is modelled on Orin's play stick.
  fieldKael: {
    name: 'Kael', element: 'Neutral', hp: 135, atk: 28, def: 21, move: 4, range: 1, crit: 0.1, movement: 'stride',
    model: 'symbol', squadCost: 2, fieldCmd: 'kael', human: true,
    role: 'Field Commander', trait: 'Takes 2 team slots. A master of the Enforcer baton who fights in the front line. Penalty Absorption covers his squad wherever he stands. +2 AP to your team each turn while he stands. Crimson Wave tops out at 20 damage on the field. If he falls, your ULT is gone for the fight.',
    ability: { id: 'baton', name: 'Baton Break', kind: 'enemy', cost: 4, range: 1, mult: 1.25, once: true, desc: 'A perfect baton strike on an adjacent enemy (no counter) that drops it to its knees: it skips its next turn. Once per turn.' }
  },
  // v2.194 Therma (Justin: "I want her to be a real field support"): two talks a turn, two people each. Numbers: glasses.js.
  // Range 3, but a weak hit, weak defense and slow on foot (Justin): "a support enabler field scout", keep her behind the others.
  fieldTherma: {
    name: 'Therma', element: 'Neutral', hp: 115, atk: 14, def: 10, move: 2, range: 3, crit: 0,
    model: 'symbol', squadCost: 2, fieldCmd: 'therma', human: true, support: true,
    role: 'Field Commander', trait: 'Takes 2 team slots. A support: she reaches far and talks to two people at once, but she hits weakly, takes hits badly and walks slowly. Clear Head works wherever she stands. +2 AP to your team each turn while she stands. On the field her ULT is Human Drug. If she falls, your ULT is gone for the fight.',
    ability: GLASSES_ABILITY
  }
};

export const FIELD = {
  orphan: { type: 'fieldOrphan', advisors: ['kira', 'bram'], bonusAp: 2, wardHp: 25 },
  cleo: { type: 'fieldCleo', advisors: ['phattra', 'horusBlade', 'compassScout', 'veiledSpy', 'trayServant'], bonusAp: 2, ultMaxSize: 2, she: true },
  phattra: { type: 'fieldPhattra', advisors: ['cleo'], bonusAp: 2, ultCdPlus: 1, she: true },   // a second advisor comes with Justin's next character
  kael: { type: 'fieldKael', advisors: ['enforcerRecruit', 'bountyHunter'], bonusAp: 2, waveMax: 20 },
  therma: { type: 'fieldTherma', advisors: ['rescueKwame', 'rescueSora'], bonusAp: 2, ult: HUMAN_DRUG, she: true }   // `ult` = another ULT than from the back line
};

// Team-up boosts apply to your monsters within `reach` tiles of the living field commander. Kinds: dmg (+pct damage),
// guard (-pct damage taken), pierce (ignore pct of DEF), crit (+pct crit chance), heal (pct = HP healed at your turn start).
// `asCmd`: the advisor is a commander and stands in their own commander piece.
export const ADVISORS = {
  kira: {
    id: 'kira', cmd: 'orphan', name: 'Kira', title: 'Squad Leader', img: 'assets/portraits/kira.jpg', hpMult: 0.9,
    boost: { kind: 'dmg', pct: 0.10, reach: 2, name: 'Tactical Link' },
    desc: 'Tactical Link: your monsters within 2 tiles of Orphan Man deal +10% damage.',
    bio: 'Sixteen, the sharpest mind in the cellar and an expert in every skill the squad has. She calls the formation so he can hold it.'
  },
  bram: {
    id: 'bram', cmd: 'orphan', name: 'Bram', title: 'Vanguard', img: 'assets/portraits/bram.jpg', hpMult: 0.9,
    boost: { kind: 'guard', pct: 0.12, reach: 2, name: 'Shield Wall' },
    desc: 'Shield Wall: your monsters within 2 tiles of Orphan Man take 12% less damage.',
    bio: 'Sixteen and built like a wall. He lifts rubble off the others and stands in front so they never have to.'
  },
  // v2.56 Cleo's advisors: her protégé, or one of her West Side devotees (they keep their own pieces).
  phattra: {
    id: 'phattra', cmd: 'cleo', asCmd: 'phattra', name: 'Phattra', title: 'Cleo\'s Protégé', img: 'assets/avatars/phattra.webp', hpMult: 0.9,
    boost: { kind: 'dmg', pct: 0.15, reach: 2, name: 'Protégé\'s Edge' },
    desc: 'Protégé\'s Edge: your monsters within 2 tiles of Cleo deal +15% damage.',
    bio: 'The nameless refugee Cleo named and dressed in the Life Staff\'s colours. She holds the back line the way Cleo taught her: patient, and watching for the opening.'
  },
  horusBlade: {
    id: 'horusBlade', cmd: 'cleo', name: 'Horus Blade', title: 'West Side Devotee', img: 'assets/portraits/horusBlade.jpg', hpMult: 0.9,
    boost: { kind: 'pierce', pct: 0.3, reach: 2, name: 'Falcon\'s Eye' },
    desc: 'Falcon\'s Eye: attacks from your monsters within 2 tiles of Cleo ignore 30% of the target\'s DEF.',
    bio: 'Cleo\'s blade on the West Side. From the back line he reads the armour on every foe and calls out where it is thin.'
  },
  compassScout: {
    id: 'compassScout', cmd: 'cleo', name: 'Compass Scout', title: 'West Side Devotee', img: 'assets/portraits/compassScout.jpg', hpMult: 0.9,
    boost: { kind: 'guard', pct: 0.15, reach: 2, name: 'Safe Route' },
    desc: 'Safe Route: your monsters within 2 tiles of Cleo take 15% less damage.',
    bio: 'She knows every alley of the West Side and steers Cleo\'s people around the worst of every fight.'
  },
  veiledSpy: {
    id: 'veiledSpy', cmd: 'cleo', name: 'Veiled Spy', title: 'West Side Devotee', img: 'assets/portraits/veiledSpy.jpg', hpMult: 0.9,
    boost: { kind: 'crit', pct: 0.12, reach: 2, name: 'Whispered Weakness' },
    desc: 'Whispered Weakness: your monsters within 2 tiles of Cleo get +12% critical chance.',
    bio: 'One of Cleo\'s spies. She has watched every enemy long before the fight and whispers where to strike.'
  },
  trayServant: {
    id: 'trayServant', cmd: 'cleo', name: 'Tray Servant', title: 'West Side Devotee', img: 'assets/portraits/trayServant.jpg', hpMult: 0.9,
    boost: { kind: 'heal', pct: 8, reach: 2, name: 'Field Rations' },
    desc: 'Field Rations: at the start of your turn, your monsters within 2 tiles of Cleo heal 8 HP.',
    bio: 'Serves the queen\'s table and keeps a dagger under the tray. From the back line she keeps Cleo\'s people fed and standing.'
  },
  // v2.56 Phattra's advisor: Cleo herself. (Her second advisor waits for Justin's script.)
  cleo: {
    id: 'cleo', cmd: 'phattra', asCmd: 'cleo', name: 'Cleo', title: 'Ambitious Queen', img: 'assets/avatars/cleo.webp', hpMult: 0.9,
    boost: { kind: 'dmg', pct: 0.15, reach: 2, name: 'Queen\'s Favour' },
    desc: 'Queen\'s Favour: your monsters within 2 tiles of Phattra deal +15% damage.',
    bio: 'The queen who named her. Cleo stays at the back for once and lets her protégé lead, and anyone near Phattra fights to impress them both.'
  },
  // v2.64 Kael's advisors (Claude's pick: the two humans who work the Arbiters' side of the street).
  enforcerRecruit: {
    id: 'enforcerRecruit', cmd: 'kael', name: 'Enforcer Recruit', title: 'Arbiter Enforcers', img: 'assets/portraits/enforcerRecruit.jpg', hpMult: 0.9,
    boost: { kind: 'guard', pct: 0.12, reach: 2, name: 'By the Book' },
    desc: 'By the Book: your monsters within 2 tiles of Kael take 12% less damage.',
    bio: 'First year in the uniform. The recruit copies everything Kael does, and Kael pretends not to notice.'
  },
  bountyHunter: {
    id: 'bountyHunter', cmd: 'kael', name: 'Quota Bounty Hunter', title: 'Freelance', img: 'assets/portraits/bountyHunter.jpg', hpMult: 0.9,
    boost: { kind: 'dmg', pct: 0.10, reach: 2, name: 'Open Warrant' },
    desc: 'Open Warrant: your monsters within 2 tiles of Kael deal +10% damage.',
    bio: 'Sells names to the Arbiters and never asks what happens next. From the back line the hunter tells Kael who to hit first.'
  },
  // v2.194 Therma's advisors: two of her four assistants (Justin's), with their pieces from her first rescue.
  rescueKwame: {
    id: 'rescueKwame', unit: 'kwame', cmd: 'therma', name: 'Kwame', title: 'Therma\'s Assistant', img: 'assets/portraits/kwame.jpg', hpMult: 0.9,
    boost: { kind: 'guard', pct: 0.12, reach: 2, name: 'Stay Behind Me' },
    desc: 'Stay Behind Me: your people within 2 tiles of Therma take 12% less damage.',
    bio: 'He was there the night the tower came down and never went back to the garage. His radio is always on.'
  },
  rescueSora: {
    id: 'rescueSora', unit: 'sora', cmd: 'therma', name: 'Sora', title: 'Therma\'s Assistant', img: 'assets/portraits/sora.jpg', hpMult: 0.9,
    boost: { kind: 'heal', pct: 8, reach: 2, name: 'House Call' },
    desc: 'House Call: at the start of your turn, your people within 2 tiles of Therma heal 8 HP.',
    bio: 'The medic who asked if Therma was hiring. She patches up everybody except herself.'
  },
  // v2.64 story only: the player's own character holds the back line for whoever takes the field.
  hero: {
    id: 'hero', cmd: 'orphan', asCmd: 'hero', name: 'You', title: 'The Commander', img: 'assets/sprites/hero.png', hpMult: 1,
    boost: { kind: 'dmg', pct: 0.10, reach: 2, name: 'Field Orders' },
    desc: 'Field Orders: your squad within 2 tiles of the field commander deals +10% damage.',
    bio: 'Your own character.'
  }
};

// The ULT a commander has on the field, if it is another one than from the back line.
export const fieldUlt = (cmd) => (FIELD[cmd] && FIELD[cmd].ult) || null;
export const FIELD_IDS = Object.keys(FIELD);
export const canField = (cmd) => !!FIELD[cmd];
export const fieldOf = (cmd) => FIELD[cmd] || null;
export const advisorOf = (id) => ADVISORS[id] || null;
export const advisorsFor = (cmd) => (FIELD[cmd] ? FIELD[cmd].advisors.map((a) => ADVISORS[a]) : []);
export const isFieldType = (type) => !!FIELD_UNITS[type];
