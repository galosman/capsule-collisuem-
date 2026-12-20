// Capsule Coliseum — story cut scenes for the exploration hub (v2.22). Pure data, no DOM.
// A scene is a list of shots: who speaks (`who`: 'orphan' | 'warden' | 'enforcer' | 'narrator'), the line, and where the
// camera looks (`focus`, zone cell coordinates; omitted = keep the last focus, null focus = the player).
// Scenes play once each (exploreSave `seen`); the zone says when (hubZones.js `scenes`).

export const SPEAKERS = {
  orphan: { name: 'Orphan Man', color: '#d8f0ff' },
  warden: { name: 'Ankhara', color: '#e2b444' },
  enforcer: { name: 'Gate Enforcer', color: '#ff8a7a' },
  narrator: { name: '', color: '#e9c37a' }
};

export const SCENES = {
  // Ashford, once the three wild packs in the yard are cleared.
  'ashford-gate': [
    { who: 'narrator', text: 'The wild yard falls quiet.', focus: { x: 27, z: 6 } },
    { who: 'enforcer', text: 'You cleared the yard? …Fine. Orders were to hold the gate until the strays were gone.', focus: { x: 5.5, z: 3 } },
    { who: 'enforcer', text: 'The Khemet border is open. Whatever waits on the other side is your problem now.' },
    { who: 'narrator', text: 'The Khemet Border Gate is open. Walk up to it to travel.' }
  ],
  // First steps into Khemet.
  'khemet-arrive': [
    { who: 'narrator', text: 'Khemet – the Border Necropolis. Sand, ruins, and a rift that never stops burning.', focus: null },
    { who: 'warden', text: 'Another trespasser from the snow.', focus: { x: 15.5, z: 7 } },
    { who: 'warden', text: 'Three packs roam my ruins. Survive them, and I will break my own ward to face you.' },
    { who: 'orphan', text: 'Three packs. Then you.', focus: null }
  ],
  // All three Khemet packs cleared: the boss's ward falls.
  'khemet-ward': [
    { who: 'warden', text: 'So my packs have fallen.', focus: { x: 15.5, z: 7 } },
    { who: 'warden', text: 'The ward is down. Come to the Temple of the Seal.' },
    { who: 'narrator', text: 'Face Ankhara on the temple plaza.' }
  ],
  // Right before the boss fight (first time only).
  'khemet-boss': [
    { who: 'warden', text: 'No one crosses the border while I keep the seal.', focus: { x: 15.5, z: 7.3 } },
    { who: 'orphan', text: 'Then I break the seal.', focus: null },
    { who: 'warden', text: 'Ashford sends a scrap-runner? Then let the sands judge you.', focus: { x: 15.5, z: 7.3 } }
  ],
  // Back in Khemet after beating the boss.
  'khemet-won': [
    { who: 'warden', text: 'The seal… is broken. Go, then. Khemet is open to you.', focus: { x: 15.5, z: 7 } },
    { who: 'narrator', text: 'The Seal of Khemet is broken.' },
    { who: 'narrator', text: 'Far to the north, a train whistle cuts through the cold. Azurea is next… (coming soon)', focus: null }
  ]
};
