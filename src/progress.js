// Commander levels (v2.62, Justin's design): every finished fight gives XP to the commander who led it, 10 levels each,
// and some levels unlock something. Only looks and options: nothing here makes a fight easier. Pure data, no DOM.
//
// Level 5 should take about as many fights as it takes to learn a character (≈9 at a 50% win rate), level 10 ≈34.
// Levels without a reward (4, 6, 8, 9, and 5 for everybody but Therma) are open: Justin decides those later. Adding one = a
// line in REWARDS; `cmd` + `skin` make it a reward for one commander only.
import { skinOf, skinUnit } from './skins.js';
import { canField } from './fieldCommanders.js';

export const XP = { win: 100, loss: 60, draw: 60 };
// Total XP needed to reach level 1, 2, ... 10.
export const LEVEL_XP = [0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700];
export const MAX_LEVEL = LEVEL_XP.length;
export const FIELD_LEVEL = 5;
// v2.86 (Justin: everything available from the start in the free modes): field versions are open from the first fight, so
// levels give only looks. false = the old level 5 reward again.
export const FIELD_FROM_START = true;

// The capsule tied to each commander (gets its own recolour). null = Justin hasn't picked one yet.
// Orphan Man → Kira is Justin's; Cleo / Phattra (West Side devotees) and Kael (a fellow Enforcer) are Claude's picks.
export const RELATED = { orphan: 'kira', cleo: 'horusBlade', phattra: 'veiledSpy', kael: 'enforcerRecruit', therma: null, seraphina: null };

// kind: avatar (profile picture) | skin (commander recolour) | field (field version) | capsule (related capsule's
// recolour) | accessory (for the story's main character, who doesn't exist yet: always "coming soon").
export const REWARDS = [
  { level: 2, kind: 'avatar' },
  { level: 3, kind: 'skin' },
  { level: FIELD_LEVEL, kind: 'field' },
  { level: 5, kind: 'skin', cmd: 'therma', skin: 'therma:blue' },   // v2.102 her brown hair + blue suit (Justin: keep it, could be a reward)
  { level: 7, kind: 'capsule' },
  { level: 10, kind: 'accessory' }
].filter((r) => r.kind !== 'field' || !FIELD_FROM_START);

// v2.70 profile pictures from the story ('npc:<id>'): open once you earned the capsule that prologue gives you.
export const STORY_AVATARS = { orin: { name: 'Orin', src: 'assets/avatars/orin.webp', needs: 'kaelYoung' } };

export const levelFor = (xp) => { let l = 1; while (l < MAX_LEVEL && xp >= LEVEL_XP[l]) l++; return l; };
// { level, into, need, frac }: progress inside the current level (need 0 = max level).
export function levelInfo(xp) {
  const level = levelFor(xp), from = LEVEL_XP[level - 1], to = LEVEL_XP[level];
  if (to == null) return { level, into: 0, need: 0, frac: 1 };
  return { level, into: xp - from, need: to - from, frac: (xp - from) / (to - from) };
}
export const rewardsFor = (cmd) => REWARDS.filter((r) => !r.cmd || r.cmd === cmd);
// The recolour (skins.js id) a reward gives, or null; rewardUnit = the unit it repaints.
export const rewardSkin = (cmd, r) => (r.skin ? r.skin : r.kind === 'skin' ? cmd : r.kind === 'capsule' ? RELATED[cmd] || null : null);
export const rewardUnit = (cmd, r) => { const s = rewardSkin(cmd, r); return s && skinUnit(s); };
// False = announced as "coming soon": the content isn't in the game yet.
export function rewardReady(cmd, r) {
  if (r.kind === 'avatar') return true;
  if (r.kind === 'field') return canField(cmd);
  if (r.kind === 'skin' || r.kind === 'capsule') return !!skinOf(rewardSkin(cmd, r));
  return false;
}
// Who earns the recolour of a unit: { cmd, level }, or null when nobody does.
export function skinSource(id) {
  for (const cmd of Object.keys(RELATED)) for (const r of rewardsFor(cmd)) if (rewardSkin(cmd, r) === id && rewardReady(cmd, r)) return { cmd, level: r.level };
  return null;
}
// Short text for a reward. `nameOf(unitType)` gives a unit's display name.
export function rewardLabel(cmd, cmdName, r, nameOf) {
  const u = rewardUnit(cmd, r), sk = u && skinOf(rewardSkin(cmd, r));
  if (r.kind === 'avatar') return cmdName + ' profile picture';
  if (r.kind === 'skin') return sk ? cmdName + ' recolor: ' + sk.name : cmdName + ' recolor';
  if (r.kind === 'field') return cmdName + ' on the field';
  if (r.kind === 'capsule') return sk ? nameOf(u) + ' recolor: ' + sk.name : 'Recolor for a related capsule';
  return 'Accessory for the story\'s main character';
}
