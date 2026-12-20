// Monster ULTs (v2.30, Justin: "not all of them have one, but it's an option instead of your commander ult;
// more interactive, lasting 2-3 turns, where positioning, health and movement matter").
// Pure data only; the mechanics live in rules.js (performMonsterUlt, ticks in endTurn, damage hooks).
//
// How it works: in the Commander screen you pick ULT SOURCE = MONSTERS. Your commander keeps its passive,
// but the ULT button now fills a team meter (same gain as commander ULTs, MONSTER_ULT_CHARGE) and, when full,
// lets one of your ULT monsters unleash its own ultimate (0 AP). Each monster can ULT once per match; the meter
// starts again from 0 after each one.
//
// Adding one: a new entry keyed by monster type with { id, name, kind, turns, desc, ...numbers }, then
//   - rules.js performMonsterUlt (what happens on cast) and mUltTick (what happens at the start of the owner's turns),
//   - ai.js mUltScore (when the AI uses it), main.js playMonsterUlt / zone or aura visuals.
// kind: 'self' (the monster itself, no target) | 'tile' (a tile within `range`; `radius` zone around it).
// Zones are squares of (2·radius+1)² tiles. `turns` = how many of the owner's turns it stays active, counting the
// turn it is cast (it ticks on cast and at the start of each later owner turn, then fades).

export const MONSTER_ULT_CHARGE = 70;

export const MONSTER_ULTS = {
  flameDragon: {
    id: 'infernoAura', name: 'Inferno Aura', kind: 'self', turns: 3, dmg: 11, color: 0xff6a1a,
    desc: 'The Dragon bursts into flame for 3 turns: every enemy next to it takes 11 fire damage now and again at the start of each of your next 2 turns. Dive into their line — and make them run.'
  },
  forestGolem: {
    id: 'sanctuary', name: 'Sanctuary Grove', kind: 'self', turns: 3, radius: 1, heal: 10, cut: 0.3, color: 0x5fe08a,
    desc: 'Roots a 3×3 grove around the Golem for 3 turns. Your monsters standing in it take 30% less damage and heal 10 now and at the start of each of your next 2 turns. The grove stays put — hold the ground.'
  },
  shadowFiend: {
    id: 'bloodFrenzy', name: 'Blood Frenzy', kind: 'self', turns: 3, dmgMult: 1.35, steal: 0.5, drain: 8, color: 0xe0304a,
    desc: 'For 3 turns the Fiend deals +35% damage and heals half of the damage its attacks deal, but loses 8 HP at the start of each of your turns (it can\'t drop below 1). Keep hitting to stay alive.'
  },
  seaSerpent: {
    id: 'maelstrom', name: 'Maelstrom', kind: 'tile', range: 3, radius: 1, turns: 2, dmg: 9, color: 0x38b6ff,
    desc: 'Opens a 3×3 whirlpool on a tile within 3 for 2 turns. Enemies caught in it take 9 damage now and at the start of your next turn, and every move that starts inside costs double AP.'
  }
};

export const monsterUltOf = (type) => MONSTER_ULTS[type] || null;
export const MONSTER_ULT_TYPES = Object.keys(MONSTER_ULTS);
