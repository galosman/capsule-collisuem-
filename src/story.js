// Capsule Coliseum — story cut scenes for the exploration hub (v2.22). Pure data, no DOM.
// A scene is a list of shots: who speaks (`who`: 'orphan' | 'warden' | 'enforcer' | 'narrator'), the line, and where the
// camera looks (`focus`, zone cell coordinates; omitted = keep the last focus, null focus = the player).
// Scenes play once each (exploreSave `seen`); the zone says when (hubZones.js `scenes`).

import { CAMPAIGN_SPEAKERS, CAMPAIGN_SCENES } from './campaignScenes.js';

export const SPEAKERS = {
  ...CAMPAIGN_SPEAKERS,   // v2.64 story campaign
  orphan: { name: 'Orphan Man', color: '#d8f0ff' },
  warden: { name: 'Ankhara', color: '#e2b444' },
  enforcer: { name: 'Gate Enforcer', color: '#ff8a7a' },
  therma: { name: 'Mayor Therma', color: '#6ec8ff', img: 'assets/avatars/therma.webp' },
  narrator: { name: '', color: '#e9c37a' }
};

export const SCENES = {
  ...CAMPAIGN_SCENES,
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
    { who: 'narrator', text: 'Far to the northeast, a train whistle cuts through the cold. The line to Therma City is open: take the train from Ashford.', focus: null }
  ],
  // Therma City (v2.39): first steps off the Ashford train. Therma rules the crowds: she can calm them or hype them up.
  'therma-arrive': [
    { who: 'narrator', text: 'Therma City – the Northeast Territory. Rain, riots, and the craziest streets in the land.', focus: null },
    { who: 'therma', text: 'Citizens! Breathe. Feel that? Calm. …Now feel THIS. World freedom at all costs!', focus: { x: 8.5, z: 8 } },
    { who: 'narrator', text: 'The crowd goes quiet on her first word, and roars on her second.' },
    { who: 'therma', text: 'And who stepped off the Ashford train? A scrap-runner, carrying capsules into MY city.' },
    { who: 'therma', text: 'A riot at the bridge. Wild capsules on the rails. Something loose in my war room. Fix those, and I will hear you out.' },
    { who: 'orphan', text: 'Three messes. Then we talk.', focus: null }
  ],
  // All three trouble spots settled: the police cordon around the Mayor comes down.
  'therma-cordon': [
    { who: 'therma', text: 'The bridge is quiet. The rails are clear. My war room is mine again.', focus: { x: 8.5, z: 8.6 } },
    { who: 'therma', text: 'Not bad for a scrap-runner. Lower the cordon. Come to the Hall steps.' },
    { who: 'narrator', text: 'Face Mayor Therma at the Civic Hall.' }
  ],
  // Right before the boss fight (first time only).
  'therma-boss': [
    { who: 'therma', text: 'You want the Azurea line? Then show me you can hold a city together.', focus: { x: 8.5, z: 8.6 } },
    { who: 'orphan', text: 'I hold my squad together. That is enough.', focus: null },
    { who: 'therma', text: 'We will see. Crowd! Hype them up for me. Freedom at all costs!', focus: { x: 8.5, z: 8.6 } }
  ],
  // Back in Therma City after beating the Mayor.
  'therma-won': [
    { who: 'therma', text: '…Fine. You fight like this city: messy, loud, and still standing.', focus: { x: 8.5, z: 8.6 } },
    { who: 'therma', text: 'The Azurea line stays shut until the storm passes. When it opens, you ride first.' },
    { who: 'narrator', text: 'Mayor Therma backs you. The train to Azurea is next… (coming soon)', focus: null }
  ]
};
