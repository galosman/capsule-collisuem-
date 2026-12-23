// Who goes back to Aethel (v2.85). STAND-INS: Justin hasn't decided yet. It may be Therma and her assistants, Seraphina, or
// 3-4 of Orphan Man's squad. To swap them, change this one object: nothing else in the mission names anybody.
//   lead      the piece who is always in the fight (keep it a 2-slot piece, or lower `slots` in storyBattles.js `serpent`)
//   walk      who follows you through the ruins (unit ids, or 'cmd:<commander>')
//   lend      who can fight here even if the player hasn't unlocked them     pick = the usual choice
//   voices    who speaks as `lead`, `second`, `third` in campaignScenes.js (ids of CAMPAIGN_SPEAKERS)
//   xp        the commander who earns the XP for this mission
export const SEARCH_PARTY = {
  lead: 'kira',
  walk: ['kira', 'bram', 'talia'],
  lend: ['bram', 'talia', 'ezra', 'jude'],
  pick: ['bram', 'talia', 'ezra'],
  voices: { lead: 'kira', second: 'bram', third: 'talia' },
  xp: 'orphan'
};
