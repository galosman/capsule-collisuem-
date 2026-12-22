// Story campaign dialogue (v2.65). PLACEHOLDER WRITING by Claude: Justin rewrites it; only the text needs to change.
// Same format as story.js (which merges these in): { who, text, focus }. {name} = the player's own character.
export const CAMPAIGN_SPEAKERS = {
  hero: { name: '{name}', color: '#9fd8ff', img: 'assets/sprites/hero.png' },
  kael: { name: 'Kael', color: '#8fe3ea', img: 'assets/sprites/kaelYoung.png' },
  orin: { name: 'Orin', color: '#ffd9a0', img: 'assets/sprites/orin.png' },
  clerk: { name: 'Quota Clerk', color: '#d8c8a0', img: 'assets/sprites/clerk.png' },
  stoker: { name: 'Stoker', color: '#ffb080', img: 'assets/sprites/stoker.png' },
  watchman: { name: 'Watchman', color: '#c8d4e8', img: 'assets/sprites/watchman.png' },
  collector: { name: 'Collector', color: '#ff9a8a', img: 'assets/portraits/thug.jpg' },
  kira: { name: 'Kira', color: '#ff9a9a', img: 'assets/portraits/kira.jpg' },
  talia: { name: 'Talia', color: '#8fd8d0', img: 'assets/portraits/talia.jpg' },
  bram: { name: 'Bram', color: '#c8d0a0', img: 'assets/portraits/bram.jpg' },
  ezra: { name: 'Ezra', color: '#a0b8ff', img: 'assets/portraits/ezra.jpg' },
  jude: { name: 'Jude', color: '#ffb878', img: 'assets/portraits/jude.jpg' },
  orphanMan: { name: 'Orphan Man', color: '#d8f0ff', img: 'assets/avatars/orphan.webp' },
  patrol: { name: 'Arbiter Patrol', color: '#ff8a7a', img: 'assets/portraits/enforcerRecruit.jpg' }
};

export const CAMPAIGN_SCENES = {
  /* ---------------- Kael: Aethel Harbor ---------------- */
  // Justin (2026-12-22): Orin keeps his Quota SECRET and acts normal; Kael only nags him about his duties, like a big
  // brother. He finds out during the chase. Left open on purpose (undecided): how Orin got it, what causes the curse, why
  // people are really punished. Only hint that there may be a reason bigger than good and evil.
  'kael-arrive': [
    { who: 'narrator', text: 'Aethel. A harbor town of brick, rope and rain. The morning boat ties up.', focus: { x: 7.5, z: 21 } },
    { who: 'kael', text: 'You\'re the one they sent to look at the harbor? {name}, right? Kael.', focus: null },
    { who: 'kael', text: 'Everybody here has a duty. Nets, pumps, crates, the evening bell. Miss yours and somebody else carries it.' },
    { who: 'hero', text: 'And who misses theirs?' },
    { who: 'kael', text: 'My little brother. Come on. I need to go yell at him.' }
  ],
  'kael-orin': [
    { who: 'orin', text: 'Kael! Watch! This is the finishing move.', focus: { x: 13.5, z: 11.5 } },
    { who: 'narrator', text: 'He swings his stick at a crate. The crate wins.' },
    { who: 'kael', text: 'The nets, Orin. This morning. And the bell, twice this week.' },
    { who: 'orin', text: 'I was busy! I\'ll do the bell tonight. Promise.' },
    { who: 'kael', text: 'You promised yesterday. I can\'t keep covering for you.', focus: null },
    { who: 'narrator', text: 'Orin tugs his sleeve down over his watch, and smiles.' },
    { who: 'orin', text: 'You worry too much. Go be boring with your friend!' }
  ],
  'kael-clerk': [
    { who: 'clerk', text: 'Duties, late marks, debts. It all goes in the book. Somebody in Aethel is out of chances.', focus: { x: 8.5, z: 14.5 } },
    { who: 'kael', text: 'Out of chances with who?' },
    { who: 'clerk', text: 'It doesn\'t give me a name. It only says tonight. So they sent collectors.' },
    { who: 'collector', text: 'Nobody leaves the quay until we find out whose it is. Move aside, big man.', focus: { x: 14.5, z: 13.5 } },
    { who: 'kael', text: '{name}. You call it, I\'ll hit it.', focus: null }
  ],
  'kael-bell': [
    { who: 'narrator', text: 'The collectors run. The sun touches the water.', focus: { x: 14, z: 13 } },
    { who: 'orin', text: 'Is it… is it sundown already?' },
    { who: 'narrator', text: 'Red light leaks out from under his sleeve. Along the quay, the daylight goes out.' },
    { who: 'kael', text: 'Orin. What\'s that on your wrist?', focus: null },
    { who: 'orin', text: 'It\'s nothing! I can still make it!', focus: { x: 14, z: 10.5 } },
    { who: 'kael', text: 'Make what? Where are you going? ORIN!', focus: null }
  ],
  'kael-wheel': [
    { who: 'kael', text: 'Orin! Stop! Show me.', focus: { x: 27.5, z: 9 } },
    { who: 'orin', text: 'It\'s a Quota. I got it for skipping my duties. This is the last time I\'m allowed to be late.' },
    { who: 'kael', text: 'How long have you had that?' },
    { who: 'orin', text: 'You\'d have been mad.' },
    { who: 'kael', text: '…I was mad. I was mad about nets.', focus: null },
    { who: 'orin', text: 'It\'s weird, Kael. It isn\'t mean. It warned me every single day. Like it needed me to do it.', focus: { x: 27.5, z: 9 } },
    { who: 'narrator', text: 'The sun goes under. Beneath the wheel, something red opens like an eye.', focus: { x: 28.5, z: 5.5 } },
    { who: 'orin', text: 'The bell! I can still ring the bell!' }
  ],
  'kael-stick': [
    { who: 'narrator', text: 'On the stones, a stick with a taped grip.', focus: { x: 27, z: 9 } },
    { who: 'kael', text: '…He never drops this.', focus: null }
  ],
  'kael-stoker': [
    { who: 'stoker', text: 'The bell rope\'s burned through! The boy\'s climbing up to ring it by hand!', focus: { x: 25.5, z: 9.5 } },
    { who: 'kael', text: 'Then we give him the time to do it.' },
    { who: 'stoker', text: 'Those things don\'t stop coming, lad.' },
    { who: 'kael', text: 'Neither do I.', focus: { x: 28.5, z: 9 } }
  ],
  'kael-end': [
    { who: 'narrator', text: 'The bell rings. Once.', focus: { x: 28.5, z: 7.5 } },
    { who: 'orin', text: 'Kael! I did it! Did you hea—' },
    { who: 'narrator', text: 'It was already past sundown.' }
  ],
  /* ---------------- Orphan Man: the Cellar ---------------- */
  'cell-arrive': [
    { who: 'narrator', text: 'A trapdoor, a shove, and a long way down.', focus: { x: 9, z: 3 } },
    { who: 'kira', text: 'New one\'s awake. Can you stand?', focus: { x: 7.5, z: 10.5 } },
    { who: 'hero', text: 'Where am I?', focus: null },
    { who: 'kira', text: 'Under the orphanage. The staff ran when the village lost its mind. The Arbiters just locked the door behind them.', focus: { x: 7.5, z: 10.5 } }
  ],
  'cell-kira': [
    { who: 'kira', text: 'I\'m Kira. That\'s Bram, Talia, Ezra, Jude. The man in the cage looks after us.', focus: { x: 16, z: 3.5 } },
    { who: 'orphanMan', text: 'Leave the cage. Get the kids out.' },
    { who: 'kira', text: 'He says that every day. The key\'s in the iron lockbox. Three numbers.', focus: { x: 16.5, z: 8.5 } },
    { who: 'kira', text: 'The guard who set it only ever counted what was in this room. Ask the others what they\'ve seen.', focus: { x: 7.5, z: 10.5 } }
  ],
  'cell-bram': [{ who: 'bram', text: 'First number\'s the barrels. He kicked every one of them on his way past. Go look, they\'re all around the walls.', focus: { x: 4.5, z: 9.5 } }],
  'cell-ezra': [{ who: 'ezra', text: 'Second is the candles. He\'s scared of the dark, so he always checks how many are lit.', focus: { x: 11.5, z: 9.5 } }],
  'cell-jude': [{ who: 'jude', text: 'Third one\'s us. The kids. He counted heads and laughed. You don\'t count, sorry. Neither does he.', focus: { x: 15.5, z: 10.5 } }],
  'cell-free': [
    { who: 'narrator', text: 'The lock gives. The door hasn\'t moved in years.', focus: { x: 14.5, z: 4.5 } },
    { who: 'orphanMan', text: 'I can\'t win a fight. My curse took that. But nothing gets past me to them.' },
    { who: 'kira', text: 'Boots. On the stairs.', focus: { x: 9.5, z: 3 } },
    { who: 'patrol', text: 'Cage is open! Lock the cellar down!' },
    { who: 'orphanMan', text: '{name}, was it? Call the steps. I\'ll take the hits.', focus: null }
  ],
  'cell-end': [
    { who: 'narrator', text: 'Cold air. Rain. The kids have never been so quiet.', focus: { x: 9.5, z: 2.5 } },
    { who: 'kira', text: 'You never told us your name.', focus: null },
    { who: 'orphanMan', text: 'If you don\'t know it, you can\'t come looking for me.' },
    { who: 'kira', text: 'Then we\'ll just have to stay.' },
    { who: 'narrator', text: 'His watch flickers: a number, another number, another. Nobody has ever been able to read it.' }
  ]
};
