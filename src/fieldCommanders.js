// Field commanders (v2.41, Justin's idea): a commander can leave the back line and fight on the board as a
// 2-slot movable leader. Whoever fields one must pick one of their 2 advisors as the champion: the advisor
// takes the Symbol's place (lose them = lose the match) and gives a team-up boost while the commander stands
// near your units. Field commanders are faster but frailer, and their ULT is weaker.
// Pure data; the rules live in rules.js (createState `field`, apMaxOf, teamUp*, performUlt).
//
// The advisor stands in the Symbol spot as their own unit piece when they have one (models.js), and can't also
// be fielded as a unit in the same fight (rules.js fieldTeam skips them).
// Adding one: a FIELD entry (unit type, advisors, tunables), a unit config in FIELD_UNITS, 2 ADVISORS.

export const FIELD_UNITS = {
  // Orphan Man's curse: no solo offense. He can't attack; he protects (Shield Projection = Aegis at range 3).
  fieldOrphan: {
    name: 'Orphan Man', element: 'Neutral', hp: 90, atk: 0, def: 22, move: 4, range: 0, crit: 0, movement: 'stride',
    model: 'symbol', squadCost: 2, fieldCmd: 'orphan', human: true, noAttack: true,
    role: 'Field Commander', trait: 'Takes 2 team slots. Can\'t attack (his curse). Remote Interception works from wherever he stands. +2 AP to your team each turn while he stands.',
    ability: { id: 'aegis', name: 'Shield Projection', kind: 'ally', cost: 2, range: 3, desc: 'Projects a barrier onto an ally within 3 tiles: the next hit on it does half damage (lasts until your next turn).' }
  }
};

export const FIELD = {
  orphan: { type: 'fieldOrphan', advisors: ['kira', 'bram'], bonusAp: 2, wardHp: 25 }
};

// Team-up boosts apply to your monsters within `reach` tiles of the living field commander.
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
  }
};

export const FIELD_IDS = Object.keys(FIELD);
export const canField = (cmd) => !!FIELD[cmd];
export const fieldOf = (cmd) => FIELD[cmd] || null;
export const advisorOf = (id) => ADVISORS[id] || null;
export const advisorsFor = (cmd) => (FIELD[cmd] ? FIELD[cmd].advisors.map((a) => ADVISORS[a]) : []);
export const isFieldType = (type) => !!FIELD_UNITS[type];
