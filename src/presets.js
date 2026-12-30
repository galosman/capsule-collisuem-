// Capsule Coliseum: ready-made teams for new players (v2.215, Justin: "5 should do", beginner friendly, each with a 3 tip guide). Pure data + helpers, no DOM.
//
// Everything about one team sits in its own entry, so a name, a tip or somebody in the squad is changed in one place, and whatever may
// come with a team later (an outfit for it, say) is one more field here.
//  - cmd: who leads (from the back line).   word: the plan in one line.   tips: exactly 3, one short sentence each.
//  - squad: everybody in it, most important first. A fight with n slots takes them from the front until it is full, so one list covers
//    1v1 to 8v8. `only` = another list for one size, where the first ones wouldn't do.
//  - demo: true = one of the two teams in the demo (Justin); everybody in it has to be on demo.js's list (tested).
// Check a change with: node tools/preset-sim.mjs 200
import { squadCost, teamSlots, TEAM_SIZE } from './rules.js';

export const PRESETS = {
  rush: {
    name: 'Fast Hands', demo: true, cmd: 'kael', word: 'Run in together and hit first.',
    squad: ['kaelYoung', 'flameDragon', 'seaSerpent', 'shadowFiend', 'ironKnight', 'forestGolem', 'bram'],
    only: { 8: ['kaelYoung', 'flameDragon', 'seaSerpent', 'shadowFiend', 'ironKnight', 'forestGolem', 'kira'] },
    tips: [
      'Pick one enemy and hit them with everybody. One knocked out is better than three hurt.',
      'Let Flame Dragon hit first: it flies over water and strikes from 2 tiles away.',
      'Kael stores part of the damage your people take. Pay it back with his ULT where enemies stand close together.'
    ]
  },
  wall: {
    name: 'Stand Together', demo: true, cmd: 'orphan', word: 'Stay close and let them come to you.',
    squad: ['bram', 'kira', 'forestGolem', 'ironKnight', 'flameDragon', 'kaelYoung', 'seaSerpent'],
    tips: [
      "Use Bram's Hold the Line at the end of your turn: friends right next to him take 30% less damage.",
      "Orphan Man catches hits for friends within 3 tiles of him. Don't walk him off his starting tile, or it stops.",
      'Let enemies come to you, then hit whoever arrives first. Kira reaches 2 tiles, so she can stay behind Bram.'
    ]
  },
  shooters: {
    name: 'Sharpshooters', cmd: 'seraphina', word: 'The tough one in front, the shooters behind.',
    squad: ['tidewarden', 'ezra', 'valkyrie', 'pyroclast', 'briarbow', 'rimeback', 'bountyHunter', 'forestGolem'],
    tips: [
      'Tidewarden goes in front. Your shooters stay 2 tiles behind it and shoot past.',
      'Ezra shoots from 4 tiles away, but weakly when an enemy stands next to him. Step back first, then shoot.',
      "Your taps make shots stronger. If that's too fast for you, set Timing to Relaxed behind the ⚙."
    ]
  },
  healers: {
    name: 'Never Down', cmd: 'therma', word: 'Take a hit, step back, heal up.',
    squad: ['lucienHealer', 'thug', 'horusBlade', 'tidewarden', 'forestGolem', 'pyroclast', 'trayServant', 'bram'],
    tips: [
      'Lucien heals everybody in a 3×3 spot at once, so keep your people close together.',
      'She is fragile. She can heal a spot 3 tiles away, so let the others stand in front of her.',
      "Save Therma's ULT until several enemies are close, then pick CALM: they can't attack on their next turn."
    ]
  },
  combo: {
    name: 'One Big Hit', cmd: 'cleo', word: 'Point somebody out, then hit them twice as hard.',
    squad: ['veiledSpy', 'horusBlade', 'flameDragon', 'thug', 'wraith', 'trayServant', 'compassScout', 'bram'],
    tips: [
      "Veiled Spy's Spotted makes your next hit on that enemy do double damage. Follow it with your hardest hitter.",
      "Horus Blade ignores half of an enemy's defense with Horus Strike. Use it on the tough ones.",
      'The Spy points people out from 5 tiles away and falls quickly, so keep her far behind the others.'
    ]
  }
};
export const PRESET_IDS = Object.keys(PRESETS);

// The squad of a team for a fight with `size` slots.
export function presetTeam(id, size = TEAM_SIZE) {
  const p = PRESETS[id], out = [];
  for (const t of (p.only && p.only[size]) || p.squad) if (teamSlots(out) + squadCost(t) <= size) out.push(t);
  return out;
}
export const sameTeam = (a, b) => a.length === b.length && a.every((t) => b.includes(t));
// Which ready-made team this squad is (whatever the order), or null.
export const presetOf = (list, size) => PRESET_IDS.find((id) => sameTeam(list, presetTeam(id, size))) || null;

// Teams a player saves (profile.js `myTeams`): { id, name, cmd, adv: the advisor when the leader fights on the field, squad }.
export const MINE_MAX = 12, MINE_NAME = 18;
