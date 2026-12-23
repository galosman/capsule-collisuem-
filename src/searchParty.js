// Who goes back to Aethel. Justin (2026-12-23): ONLY Kira, Bram and Talia, no choice. The rest stayed back to scout the area
// with a Quota radio signal device that Therma gave them. To swap people, change this object: the rest of the mission only
// names them through roles.
//   lead      the piece who leads the fight
//   walk      who follows you through the ruins (unit ids, or 'cmd:<commander>')
//   lend      who else is in the fight (as many as `slots` in storyBattles.js `serpent` has room for = no squad picker)
//   voices    who speaks as `lead`, `second`, `third` in campaignScenes.js (ids of CAMPAIGN_SPEAKERS)
//   xp        the commander who earns the XP for this mission
export const SEARCH_PARTY = {
  lead: 'kira',
  walk: ['kira', 'bram', 'talia'],
  lend: ['bram', 'talia'],
  pick: ['bram', 'talia'],
  voices: { lead: 'kira', second: 'bram', third: 'talia' },
  xp: 'orphan'
};
