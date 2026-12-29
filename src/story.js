// Capsule Coliseum — story cut scenes for the exploration hub (v2.22). Pure data, no DOM.
// A scene is a list of shots: who speaks (`who`: 'you' = whoever you walk as in the cities | 'warden' | 'enforcer' | 'narrator'), the line, and where the
// camera looks (`focus`, zone cell coordinates; omitted = keep the last focus, null focus = the player).
// Scenes play once each (exploreSave `seen`); the zone says when (hubZones.js `scenes`).

import { SOUTH_SCENES } from './southZone.js';
import { OUTSKIRTS_SPEAKERS, OUTSKIRTS_SCENES } from './outskirtsZone.js';
import { CAMPAIGN_SPEAKERS, CAMPAIGN_SCENES } from './campaignScenes.js';

export const SPEAKERS = {
  ...OUTSKIRTS_SPEAKERS,
  ...CAMPAIGN_SPEAKERS,   // v2.64 story campaign
  you: { name: 'You', color: '#d8f0ff' },   // the leader of your Story team; explore.js puts in their name and picture
  orphan: { name: 'Orphan Man', color: '#d8f0ff' },
  warden: { name: 'Ankhara', color: '#e2b444' },
  enforcer: { name: 'Gate Enforcer', color: '#ff8a7a' },
  therma: { name: 'Mayor Therma', color: '#6ec8ff', img: 'assets/avatars/therma.webp' },
  auctioneer: { name: 'The Auctioneer', color: '#ffb050' },
  host: { name: 'The Host', color: '#8fdcff' },   // the lady who explains the market in Justin's episode video (no picture of her yet)
  clerk: { name: 'Bond Clerk', color: '#9fb4c8' },
  narrator: { name: '', color: '#e9c37a' }
};

export const SCENES = {
  ...CAMPAIGN_SCENES,
  ...SOUTH_SCENES,
  ...OUTSKIRTS_SCENES,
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
    { who: 'you', text: 'Three packs. Then you.', focus: null }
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
    { who: 'you', text: 'Then I break the seal.', focus: null },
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
    { who: 'you', text: 'Three messes. Then we talk.', focus: null }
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
    { who: 'you', text: 'I hold my squad together. That is enough.', focus: null },
    { who: 'therma', text: 'We will see. Crowd! Hype them up for me. Freedom at all costs!', focus: { x: 8.5, z: 8.6 } }
  ],
  // Back in Therma City after beating the Mayor.
  'therma-won': [
    { who: 'therma', text: '…Fine. You fight like this city: messy, loud, and still standing.', focus: { x: 8.5, z: 8.6 } },
    { who: 'therma', text: 'The Azurea line stays shut until the storm passes. When it opens, you ride first.' },
    { who: 'narrator', text: 'Mayor Therma backs you. The train to Azurea is next… (coming soon)', focus: null }
  ],
  // The Quota Black Market (v2.77). Placeholder lines for Justin to rewrite. The Bond Table is kept for Cleo's split-bond
  // scene (waiting for the art): these scenes only say that it is reserved.
  'market-arrive': [
    { who: 'narrator', text: 'Where the road from Khemet meets the main city. Under the iron, over the slums. No map shows this place.', focus: null },
    { who: 'host', text: 'Welcome to the Quota Black Market. Everyone comes down here in the end.', focus: { x: 7.5, z: 18.6 } },
    { who: 'host', text: 'Rich politicians, buying years they never earned. Poor souls, selling the last one they have.', focus: { x: 20, z: 17.6 } },
    { who: 'host', text: 'And now and then an ambitious queen, who wants more than any one life can hold.', focus: { x: 29.5, z: 21 } },
    { who: 'auctioneer', text: 'Forty days, barely touched! Who will start me at two hundred?', focus: { x: 20, z: 13 } },
    { who: 'you', text: 'I’m only looking.', focus: null },
    { who: 'auctioneer', text: 'Looking costs extra. My guards, my collectors and a crate of loose capsules will take your payment.', focus: { x: 20, z: 13 } }
  ],
  'market-open': [
    { who: 'narrator', text: 'The lifts run. The collectors have gone home. The shipment is quiet.', focus: { x: 20, z: 17 } },
    { who: 'auctioneer', text: 'You have cost me a fortune tonight. Come up on the stage, and we will settle the bill.', focus: { x: 20, z: 13 } }
  ],
  'market-boss': [
    { who: 'auctioneer', text: 'Ladies and gentlemen, lot nineteen: one scrap-runner, slightly used.', focus: { x: 20, z: 12.6 } },
    { who: 'you', text: 'Not for sale.', focus: null },
    { who: 'auctioneer', text: 'Everything is for sale. Do I hear a bid?', focus: { x: 20, z: 12.6 } }
  ],
  'market-won': [
    { who: 'auctioneer', text: 'Going... going... all right. You win the lot.', focus: { x: 20, z: 12.6 } },
    { who: 'auctioneer', text: 'Walk where you like. Only leave the Bond Table alone. It is reserved.' },
    { who: 'clerk', text: 'One Quota. Two names. They sign tonight.', focus: { x: 29.5, z: 21 } },
    { who: 'narrator', text: 'The Bond Table waits… (coming soon)' }
  ]
};
