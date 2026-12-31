// Monster ULTs (v2.30, Justin: "not all of them have one, but it's an option instead of your commander ult;
// more interactive, lasting 2-3 turns, where positioning, health and movement matter").
// Pure data only; the mechanics live in rules.js (performMonsterUlt, ticks in endTurn, damage hooks).
//
// How it works (v2.130, Justin: no switch, "when you click the button, everybody's ultimates there who's on your team"):
// the ULT button lists the commander's ULT and those of all your ULT monsters. v2.133: each one builds up by itself from
// what the whole team does; `charge` = points it needs (small = fast), `uses` = how often per fight. One ULT per turn,
// 0 AP. Numbers for all of them were set with tools/ult-sim.mjs, run it again after changing one.
//
// v2.211 (Justin: "teams stacked with multiple ULT-capable capsules can overwhelm teams that only have one"): besides the commander only
// characters who take ULT_RULE.slots squad slots have their ULT in a fight. The one-slot ULTs below stay in the file, switched off:
// ULT_RULE.slots = 1 brings all of them back. Always ask monsterUltOf(type), it knows the rule.
//
// Adding one: a new entry keyed by monster type with { id, name, kind, turns, desc, slots (squad slots its owner takes, 1 if not set), ...numbers }, then
//   - rules.js performMonsterUlt (what happens on cast) and mUltTick (what happens at the start of the owner's turns),
//   - `play` = how the computer uses it (ultSense.js; an old kind of ULT on a new character needs nothing more), main.js playMonsterUlt / zone or aura visuals.
// kind: 'self' (the monster itself, no target) | 'tile' (a tile within `range`; `radius` zone around it; with `reach` instead:
// the tapped tile only gives the direction of a stream).
// Zones are squares of (2·radius+1)² tiles. `turns` = how many of the owner's turns it stays active, counting the
// turn it is cast (it ticks on cast and at the start of each later owner turn, then fades).

import { MELTDOWN } from './fireTherma.js';
import { MOODS_ULT } from './thermaMoods.js';
import { PANIC } from './iceTherma.js';
import { DEAD_KING_ULT } from './deadKing.js';
import { HERO_ULTS2 } from './heroes.js';
import { OVERDRIVE } from './sphinxBull.js';
import { DEAD_EYE } from './rio.js';

export const ULT_RULE = { slots: 2, shared: true };   // shared = one ULT bar for somebody with several forms (barKey in rules.js)
export const MONSTER_ULTS = {
  flameDragon: {
    id: 'infernoAura', play: 'flames', name: 'Inferno Aura', kind: 'self', charge: 85, uses: 1, turns: 3, dmg: 11, color: 0xff6a1a,
    short: 'Burns enemies next to it, 3 turns',
    desc: 'The Dragon bursts into flame for 3 turns: every enemy next to it takes 11 fire damage now and again at the start of each of your next 2 turns. Dive into their line — and make them run.'
  },
  forestGolem: {
    id: 'sanctuary', play: 'grove', name: 'Sanctuary Grove', kind: 'self', charge: 60, uses: 2, turns: 3, radius: 1, heal: 10, cut: 0.3, color: 0x5fe08a,
    short: 'Heals and protects allies around it, 3 turns',
    desc: 'Roots a 3×3 grove around the Golem for 3 turns. Your monsters standing in it take 30% less damage and heal 10 now and at the start of each of your next 2 turns. The grove stays put — hold the ground.'
  },
  shadowFiend: {
    id: 'bloodFrenzy', play: 'frenzy', name: 'Blood Frenzy', kind: 'self', charge: 55, uses: 2, turns: 3, dmgMult: 1.35, steal: 0.5, drain: 8, color: 0xe0304a,
    short: 'Hits harder and heals from hits, 3 turns',
    desc: 'For 3 turns the Fiend deals +35% damage and heals half of the damage its attacks deal, but loses 8 HP at the start of each of your turns (it can\'t drop below 1). Keep hitting to stay alive.'
  },
  seaSerpent: {
    id: 'maelstrom', play: 'pool', name: 'Maelstrom', kind: 'tile', charge: 45, uses: 2, range: 3, radius: 1, turns: 2, dmg: 9, color: 0x38b6ff,
    short: 'A 3×3 whirlpool within 3 tiles, 2 turns',
    desc: 'Opens a 3×3 whirlpool on a tile within 3 for 2 turns. Enemies caught in it take 9 damage now and at the start of your next turn, and every move that starts inside costs double AP.'
  },
  thermaMoods: MOODS_ULT,   // steady: six free Glasses Off
  thermaFire: MELTDOWN,   // a stream in one of four directions (jetTiles in rules.js), the tiles go on burning
  valen: DEAD_KING_ULT,   // over at once: brings fallen teammates back
  thermaIce: PANIC,   // over at once: it has no `turns`, whoever is close misses a turn
  rio: DEAD_EYE,   // v2.240: everybody in sight, over at once
  sphinxBullBig: OVERDRIVE,   // v2.233 Puffy & Ruffy, once they have turned
  ...HERO_ULTS2   // v2.228 Kael, Seraphina, Orphan Man, Cleo on the squad, all four over at once
};

// Story versions with the same ULT as the playable one: grown Sera in her story fights. huntSeraphina (London Beak) has none on purpose.
const SAME = { roadSera: 'seraphina' };
export const monsterUltOf = (type) => { const m = MONSTER_ULTS[SAME[type] || type]; return m && (m.slots || 1) >= ULT_RULE.slots ? m : null; };
// An ULT by its id. Several characters can share one kind, so the caster decides whose name and numbers count.
export const ultById = (id, type = null) => (type && MONSTER_ULTS[type] && MONSTER_ULTS[type].id === id ? MONSTER_ULTS[type] : Object.values(MONSTER_ULTS).find((m) => m.id === id) || null);
export const MONSTER_ULT_TYPES = Object.keys(MONSTER_ULTS);
