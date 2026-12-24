// Story bosses, "Elden Ring hard" (Justin, 2026-12-24, after the harbor serpent: "the serpent is hell, very fun fight"): big
// attacks shown a whole turn ahead, always in the same order, so you lose because you misread them. EVERY difficulty number of
// these bosses is here; the serpent has its own file (serpentTuning.js) and stays as it is.
//   ap        AP per turn for the boss's side      symbolHp  the boss's health (x the normal commander health; wins over the encounter's own symbolHp)
//   tell      first / every = rounds it winds up in; `attacks` = the fixed order, one per wind-up (shapes: bossTells.js)
// To add a boss: one entry with the encounter's id. Check it: node tools/boss-sim.mjs 100 <id>
export const BOSSES = {
  'khe-boss': { ap: 6, symbolHp: 0.7, tell: { first: 3, every: 2, attacks: [
    { kind: 'cross', name: 'Sand Grave', dmg: 28, hint: 'One row and one column cave in. Step off the purple lines', chip: 'SAND GRAVE · OFF THE LINES' },
    { kind: 'ring', reach: 3, name: 'Seal Burst', dmg: 40, hint: 'Everything around Ankhara burns. Back away', chip: 'SEAL BURST · BACK AWAY' }
  ] } },
  'the-mayor': { ap: 6, symbolHp: 1.1, tell: { first: 3, every: 2, attacks: [
    { kind: 'marks', n: 2, name: 'Spotlights', dmg: 34, hint: 'The police lights are on you. Spread out and step out of them', chip: 'SPOTLIGHTS · STEP OUT' },
    { kind: 'band', width: 3, name: 'Crowd Surge', dmg: 40, hint: 'The crowd runs right through. Leave the purple street', chip: 'CROWD SURGE · CLEAR THE STREET' }
  ] } },
  'mar-boss': { ap: 6, symbolHp: 0.7, tell: { first: 3, every: 2, attacks: [
    { kind: 'marks', n: 1, name: 'Going Once', dmg: 30, hint: 'The hammer picks a spot. Step out of the purple', chip: 'GOING ONCE · STEP OUT' },
    { kind: 'marks', n: 2, name: 'Going Twice', dmg: 36, hint: 'Two spots now. Step out of the purple', chip: 'GOING TWICE · STEP OUT' },
    { kind: 'marks', n: 3, name: 'Sold!', dmg: 44, hint: 'Three spots, and this one really hurts. Step out of the purple', chip: 'SOLD! · STEP OUT' }
  ] } }
};
// Help for whoever is stuck: only for these bosses + the serpent, always the player's choice (⚙ Easier bosses, or the button on
// the result screen after `after` losses to the same boss).
export const HELP = { after: 2, hp: 1.25, ap: 1, tell: 0.6 };
export const HELP_TEXT = 'You get +' + HELP.ap + ' AP a turn, your commander +' + Math.round((HELP.hp - 1) * 100) + '% health, and the big attacks hit 40% softer.';
export const HELP_FIGHTS = [...Object.keys(BOSSES), 'serpent'];

// createState options for a story boss fight.
export function bossOptions(id, symbolHp = 1) {
  const b = BOSSES[id]; if (!b) return { symbolHpMult: { enemy: symbolHp } };
  return { apBy: { enemy: b.ap }, symbolHpMult: { enemy: b.symbolHp }, boss: { tell: b.tell } };
}
const softer = (t) => t && { ...t, ...(t.wave ? { wave: Math.round(t.wave * HELP.tell) } : {}), ...(t.coil ? { coil: Math.round(t.coil * HELP.tell) } : {}), ...(t.attacks ? { attacks: t.attacks.map((a) => ({ ...a, dmg: Math.round(a.dmg * HELP.tell) })) } : {}) };
// The same options with the help switched on. `ap0` = the player's AP when the options don't say.
export function withHelp(o, ap0 = 6) {
  const out = { ...o, apBy: { ...o.apBy, player: ((o.apBy && o.apBy.player) || ap0) + HELP.ap }, symbolHpMult: { ...o.symbolHpMult, player: HELP.hp } };
  if (o.boss) out.boss = { ...o.boss, tell: softer(o.boss.tell) };
  if (o.story && o.story.goal && o.story.goal.tell) out.story = { ...o.story, goal: { ...o.story.goal, tell: softer(o.story.goal.tell) } };
  return out;
}
