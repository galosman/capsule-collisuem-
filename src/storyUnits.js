// Story campaign units (v2.65): pieces that only exist inside story missions. They are merged into CONFIG.monsters by
// rules.js but never into the ROSTER, so Edit Team, skirmish and the ladder don't see them.
// Pure data. Art: assets/sprites/<id>.png + a "lazy" manifest entry (loaded when a mission opens). `look` = the 3D
// person drawn when there is no sprite (Classic 3D style); `modelAs` = borrow another unit's art, `skin` = recoloured.
//
// Aethel's people come from Justin's lineup picture. kaelYoung is a placeholder pose until the animated art arrives:
// replace assets/sprites/kaelYoung.png and list its frames / loops in the manifest, nothing else changes.
export const STORY_UNITS = {
  // Kael before the Enforcers (form kael_pre_enforcer): a field character with one passive and no ULT.
  kaelYoung: {
    name: 'Kael', element: 'Neutral', human: true, hp: 150, atk: 28, def: 18, move: 4, range: 1, crit: 0.12, movement: 'stride', squadCost: 2,
    model: 'kaelYoung', look: 'scrapper', unitClass: 'melee', grit: 0.25, form: 'kael_pre_enforcer',
    role: 'Field character', trait: 'Takes 2 team slots. A gifted fighter long before the baton. Stand Your Ground: below half HP he hits 25% harder. No ULT yet.'
  },
  dockworker: {
    name: 'Dockworker', element: 'Neutral', human: true, hp: 136, atk: 22, def: 22, move: 2, range: 1, crit: 0.05, model: 'dockworker', look: 'thug', unitClass: 'defender',
    role: 'Tank', trait: 'Human (Neutral). Slow, and very hard to move.',
    ability: { id: 'holdLine', name: 'Hold the Line', kind: 'self', cost: 2, cut: 0.3, desc: 'Plants his feet until your next turn: he can\'t move, and allies next to him take 30% less damage.' }
  },
  stoker: {
    name: 'Pump-house Stoker', element: 'Neutral', human: true, hp: 110, atk: 23, def: 18, move: 2, range: 1, crit: 0.05, model: 'stoker', look: 'enforcerRecruit', unitClass: 'melee',
    role: 'Bruiser', trait: 'Human (Neutral). Twenty years of shovelling coal.',
    ability: { id: 'baton', name: 'Shovel Slam', kind: 'enemy', cost: 4, range: 1, mult: 1.3, desc: 'Heavy hit on an adjacent enemy (no counter) that stuns it: it skips its next turn.' }
  },
  watchman: {
    name: 'Harbor Watchman', element: 'Neutral', human: true, hp: 98, atk: 21, def: 16, move: 3, range: 1, crit: 0.06, model: 'watchman', look: 'enforcerRecruit', unitClass: 'melee',
    role: 'Spotter', trait: 'Human (Neutral). He has walked these piers every night for thirty years.',
    ability: { id: 'mark', name: 'Lantern Mark', kind: 'enemy', cost: 2, range: 4, dmgMult: 1.25, turns: 2, desc: 'Holds his lantern on an enemy in range: it takes +25% damage from every attack and ability for 2 turns.' }
  },
  fishSeller: {
    name: 'Fish Seller', element: 'Neutral', human: true, hp: 88, atk: 17, def: 13, move: 3, range: 1, crit: 0.05, model: 'fishSeller', look: 'trayServant', unitClass: 'melee',
    role: 'Healer', trait: 'Human (Neutral). Feeds half the harbor and patches up the rest.',
    ability: { id: 'offering', name: 'Patch Up', kind: 'ally', cost: 1, range: 1, heal: 18, desc: 'Heals an adjacent ally 18 HP and clears stun, freeze, burn, Mark and Spotted.' }
  },
  // What a missed Quota sends: red shadows of the people it took.
  crimsonShade: {
    name: 'Crimson Shade', element: 'Neutral', hp: 58, atk: 21, def: 9, move: 3, range: 1, crit: 0.05, movement: 'stride', model: 'shadowFiend', modelAs: 'shadowFiend', skin: 'crimsonShade', unitClass: 'melee',
    role: 'Penalty', trait: 'A shadow the penalty left behind. Fast, and it falls apart quickly.'
  },
  crimsonWraith: {
    name: 'Crimson Wraith', element: 'Neutral', hp: 72, atk: 24, def: 12, move: 3, range: 1, crit: 0.05, movement: 'stride', model: 'wraith', modelAs: 'wraith', skin: 'crimsonShade', unitClass: 'melee',
    role: 'Penalty', trait: 'An older, heavier shadow of the penalty.'
  }
};
export const isStoryUnit = (id) => !!STORY_UNITS[id];

// Forms: the same person at different points of the story. Everything that remembers a character (XP, unlocks) uses `base`.
export const FORMS = {
  kael_pre_enforcer: { base: 'kael', unit: 'kaelYoung', name: 'Kael', note: 'Aethel, before the Enforcers' },
  kael_enforcer: { base: 'kael', unit: 'fieldKael', name: 'Kael', note: 'Arbiter Enforcer' },
  phattra_protege: { base: 'phattra', unit: 'fieldPhattra', name: 'Phattra', note: 'Cleo\'s protégé (the version used outside the story)' },
  phattra_rogue: { base: 'phattra', unit: null, name: 'Phattra', note: 'Coming later' }
};
export const baseOf = (form) => (FORMS[form] ? FORMS[form].base : form);
