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
  'kael-arrive': [
    { who: 'narrator', text: 'Aethel. A harbor town of brick, rope and rain. The morning boat ties up.', focus: { x: 7.5, z: 21 } },
    { who: 'kael', text: 'You\'re the one the Arbiters sent to look at our numbers? {name}, right? Kael.', focus: null },
    { who: 'kael', text: 'My brother Orin is on day forty of his Quota. Ring the wheel bell before sundown, forty days in a row. One left.' },
    { who: 'hero', text: 'And if he misses one?' },
    { who: 'kael', text: 'He won\'t.' }
  ],
  'kael-orin': [
    { who: 'orin', text: 'Kael! Watch! This is the finishing move.', focus: { x: 13.5, z: 11.5 } },
    { who: 'narrator', text: 'He swings his stick at a crate. The crate wins.' },
    { who: 'kael', text: 'Good grip. Bad crate. Did you sign in with the clerk yet?' },
    { who: 'orin', text: 'I told him this morning! He said my page looks funny.' },
    { who: 'kael', text: 'Funny how?', focus: null },
    { who: 'orin', text: 'Dunno. I\'ll get the bell. You two do the boring part!' }
  ],
  'kael-clerk': [
    { who: 'clerk', text: 'Orin of Aethel… no. Thirty-nine days of nothing. The page is blank.', focus: { x: 8.5, z: 14.5 } },
    { who: 'kael', text: 'The whole harbor hears that bell every night.' },
    { who: 'clerk', text: 'The ledger hears what it is told to hear. The collectors have already been called.' },
    { who: 'collector', text: 'Blank page, blank kid. Move aside, big man.', focus: { x: 14.5, z: 13.5 } },
    { who: 'kael', text: '{name}. You call it, I\'ll hit it.', focus: null }
  ],
  'kael-bell': [
    { who: 'narrator', text: 'The collectors run. The sun touches the water.', focus: { x: 14, z: 13 } },
    { who: 'kael', text: 'He should have rung it by now.', focus: null },
    { who: 'narrator', text: 'No bell.', focus: { x: 28.5, z: 7.5 } },
    { who: 'narrator', text: 'Under the wheel, something red opens like an eye.' },
    { who: 'watchman', text: 'The canal! The light\'s coming up through the canal!', focus: { x: 21, z: 10 } },
    { who: 'kael', text: 'ORIN!', focus: null }
  ],
  'kael-stick': [
    { who: 'narrator', text: 'On the bridge, a stick with a taped grip.', focus: { x: 21, z: 10 } },
    { who: 'kael', text: '…He never drops this.', focus: null }
  ],
  'kael-stoker': [
    { who: 'stoker', text: 'Bell rope\'s been cut! The boy climbed up to ring it by hand!', focus: { x: 25.5, z: 9.5 } },
    { who: 'kael', text: 'Then we give him the time to do it.' },
    { who: 'stoker', text: 'Those things don\'t stop coming, lad.' },
    { who: 'kael', text: 'Neither do I.', focus: { x: 28.5, z: 9 } }
  ],
  'kael-end': [
    { who: 'narrator', text: 'The bell rings. Once.', focus: { x: 28.5, z: 7.5 } },
    { who: 'orin', text: 'Kael! I did it! Did you hea—' },
    { who: 'narrator', text: 'The page was still blank.' },
    { who: 'narrator', text: 'The crimson wave takes the wheel, the harbor, the town. Kael is still running when it reaches him.', focus: null },
    { who: 'narrator', text: 'Years later, an Enforcer reads the old Aethel ledger by lamplight. His baton is shaped like a boy\'s stick.' },
    { who: 'kael', text: 'Somebody blanked that page. I\'m going to find out who.' }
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
