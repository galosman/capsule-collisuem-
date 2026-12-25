// THE SQUARE: every word people say there. PLACEHOLDER WRITING, made to be replaced (Justin writes the story beats).
//
// How to edit: change only the text between the quote marks. An apostrophe inside a text is written \' .
//   who    who speaks: hero (the player), seraphina, lucien, dad, news, toll, narrator (no picture)
//   focus  where the camera looks: a cell of the map, or null = the player
//   {name} the player's own name
// More lines = more rows. The order the scenes play in: SQUARE_MISSION at the bottom.
// Portraits: assets/portraits/seraphinaYoung.jpg and assets/portraits/lucien.jpg (512 x 512). Save a new picture under the
// same name and it is in the game. The figures on the map are assets/sprites/seraphinaYoung.png and lucien.png.

export const SQUARE_SPEAKERS = {
  seraphina: { name: 'Seraphina', color: '#ffb0a0', img: 'assets/portraits/seraphinaYoung.jpg' },
  lucien: { name: 'Lucien', color: '#cfe0ff', img: 'assets/portraits/lucien.jpg' },
  news: { name: 'Newspaper Man', color: '#d8c8a0', img: 'assets/sprites/clerk.png' },
  toll: { name: 'Toll Boss', color: '#ff9a8a', img: 'assets/sprites/ldnBoss.png' },
  dad: { name: 'Dad', color: '#e8a08a', img: 'assets/portraits/seraDad.jpg' },
  seraGrown: { name: 'Seraphina', color: '#ffb0a0', img: 'assets/avatars/seraphina.webp' }
};

const HOMES = { x: 7, z: 6 }, MARKET = { x: 27, z: 8.5 }, NEWS = { x: 14.5, z: 10.5 }, FIGHT = { x: 20.5, z: 16 }, ARCH = { x: 3, z: 21 };
export const SQUARE_SCENES = {
  // 1. The game opens: outside the two homes.
  'sera-arrive': [
    { who: 'narrator', text: 'The Square. Ashford\'s old art quarter, late in the afternoon.', focus: { x: 17, z: 13 } },
    { who: 'seraphina', text: '{name}! Over here! You found us.', focus: HOMES },
    { who: 'lucien', text: 'Hi. Sorry. She has been shouting at everybody who looks lost.', focus: HOMES }
  ],
  // 2. You talk to Lucien at her door.
  'sera-lucien': [
    { who: 'lucien', text: 'That\'s her door, this one is mine. We share a wall. She knocks on it when she has an idea.', focus: HOMES },
    { who: 'seraphina', text: 'I sold another set today. Painted every cup by hand.', focus: HOMES },
    { who: 'lucien', text: 'From crafting hand paint to Seraphina the great… wow.', focus: HOMES },   // Justin's line, word for word
    { who: 'seraphina', text: 'Say that again, louder. Come on, let\'s show {name} the Square.', focus: HOMES },
    { who: 'lucien', text: 'Okay. I\'m coming too. I\'m fine. Stay close to me?', focus: HOMES }
  ],
  // 3. The man with the newspaper by the fountain.
  'sera-news': [
    { who: 'news', text: 'Read it for yourself. Front page. BREAKING: QUOTA OUTBREAK.', focus: NEWS },
    { who: 'lucien', text: 'Outbreak? Here? No, it doesn\'t say here. It doesn\'t say here, right?', focus: NEWS },
    { who: 'seraphina', text: 'Hey. Look at me. We\'re all right.', focus: NEWS },
    { who: 'toll', text: 'Toll day! Every stall pays, or every stall gets tipped over.', focus: FIGHT },
    { who: 'seraphina', text: 'Not in my Square.', focus: FIGHT },
    { who: 'lucien', text: 'My hands are shaking. That\'s okay. I can still help. Tell us what to do, {name}.', focus: FIGHT }
  ],
  // 4. They ran all the way home. It is getting dark. (What they say IN the fight: `last` in SQUARE_BATTLE below.)
  'sera-bye': [
    { who: 'lucien', text: 'Are they behind us? Tell me they\'re not behind us.', focus: HOMES },
    { who: 'seraphina', text: 'They\'re still scrubbing. Breathe, Lucy.', focus: HOMES },
    { who: 'lucien', text: 'That was crazy. That was actually crazy.', focus: HOMES },
    { who: 'seraphina', text: 'That was crazy. Okay, go. See you tomorrow.', focus: HOMES },
    { who: 'lucien', text: 'See you tomorrow. Knock on the wall if you need me? Night, {name}.', focus: HOMES }
  ],
  // 5. Her own front door. From here on you walk as Sera.
  'home-enter': [
    { who: 'narrator', text: 'Seraphina\'s home. The lamp is on. Nobody answers the door.', focus: { x: 5, z: 4 } },
    { who: 'seraphina', text: 'Dad! Dad, you here?', focus: null }   // Justin's line
  ],
  'home-bottles': [
    { who: 'seraphina', text: 'He said he was done with these.', focus: { x: 4, z: 4.5 } },
    { who: 'seraphina', text: 'Dinner\'s still on the plate. Cold.', focus: { x: 4, z: 4.5 } }
  ],
  'home-easel': [
    { who: 'seraphina', text: 'I left this one drying for him. He hasn\'t looked at it.', focus: { x: 1.8, z: 6.2 } }
  ],
  'home-noise': [
    { who: 'narrator', text: 'Something falls over in the bathroom. The door is open a crack.', focus: { x: 8.5, z: 5 } }
  ],
  'home-door': [
    { who: 'seraphina', text: 'Dad….', focus: { x: 8.5, z: 4.8 } }   // Justin's line
  ]
};

// What people say in a bubble when you stand next to them, one line per tap.
export const SQUARE_LINES = {
  seraphina: ['Lucien paints better than she says.', 'One day this whole wall is mine. I already know the colours.'],
  lucien: ['I left the window open so the paint can dry.', 'I\'m not scared. I\'m just… looking around a lot.'],
  basket: ['Everything smells of oil paint and oranges.', 'Lovely evening. Bit hazy.'],
  errand: ['Can\'t stop! Three frames to deliver!', 'I know every short cut here.'],
  lamp: ['I light them earlier every week.', 'It\'s the smoke from below. Takes the sun away.'],
  mason: ['The statue needs a new nose.', 'My grandfather cut these columns.'],
  cloth: ['Feel that. Real linen.', 'Canvas for painters, half price before dark.'],
  fruit: ['Oranges! Figs! The good ones!', 'The painters buy them and never eat them.'],
  news: ['Evening paper! Read all about it!', 'Nobody buys good news.'],
  trader: 'Pigments, brushes, and people who need work.'
};

// The tutorial fight on the plaza (storyBattles.js explains the fields). Three against three, no squad to pick.
// Justin 2026-12-24: it can't be won. Nobody falls before then, and when your turn `goal.turns` comes the two of them give
// up, blind the toll men with paint and run (`last`: talk, then the throw, then `run`). `at` = where they stop in the city.
export const SQUARE_BATTLE = {
  id: 'square', name: 'Toll Day', theme: 'square', arenaName: 'The Square', cmd: 'hero', slots: 3, ap: { player: 6, enemy: 4 }, lead: 'seraphinaYoung', coach: true,
  lend: ['lucien', 'squareMason'], fit: [], pick: ['lucien', 'squareMason'],
  enemy: ['tollBoss', 'tollMan', 'tollThief'], symbol: 'Toll Cart', symbolHp: 1.2,
  goalText: 'Stand up to the toll men.', chip: 'STAND YOUR GROUND',
  goal: { kind: 'escape', turns: 5, noKo: true },
  last: {
    thrower: 'seraphinaYoung', friend: 'lucien', at: [7, 7.6, Math.PI],
    talk: [['Seraphina', 'Lucy babes, I think we\'re out of our tax bracket here.'], ['Lucien', 'Yeaaa.']],   // Justin's lines
    run: ['Seraphina', 'Lucy, RUNN!'],
    blind: '<b>Seraphina</b> throws paint right in their eyes.', log: 'Everybody runs for it.'
  },
  rows: [
    '.C....C..',
    '.........',
    '..P...P..',
    '.........',
    'C...P...C',
    '.........',
    '..P...P..',
    '.........',
    '..C....C.'
  ],
  places: { player: [[0, 8], [2, 7], [1, 7], [1, 6]], enemy: [[8, 0], [6, 1], [7, 1], [7, 2]] }
};

// The bathroom (Justin 2026-12-24): she can't fight him, she only gets out of the way. After `swings` dodges the game tells
// you to use her ability, and that knocks him out cold. The rules are dodgeGoal.js, the ending on screen knockPlay.js.
// Nothing in here says what is wrong with his arm, and he is knocked out, not dead.
export const DAD_BATTLE = {
  id: 'dad', name: 'Dad', theme: 'bathroom', arenaName: 'The Bathroom', music: 'exploreCrimson', cmd: null, slots: 1, ap: { player: 6, enemy: 2 }, lead: 'seraphinaYoung', quiet: true, fixed: true,
  lend: [], fit: [], pick: [], enemy: ['seraDad'], noSymbol: ['player', 'enemy'],
  goalText: 'Don\'t fight him. Get out of the way.', chip: 'DODGE HIM',
  goal: {
    kind: 'dodge', who: 'seraDad', swings: 2, cap: 5, noKo: true,
    tell: { first: 1, every: 1, attacks: [
      { kind: 'marks', n: 1, name: 'Wild Swing', dmg: 16, hint: 'Get off the purple tiles', chip: 'HE SWINGS · GET OFF THE PURPLE' },
      { kind: 'ring', reach: 2, name: 'Lashing Out', dmg: 16, hint: 'Step back, out of the purple', chip: 'HE LASHES OUT · STEP BACK' }
    ] }
  },
  // The tips of this fight. `ready` comes up once she has dodged enough.
  tips: {
    pick: 'He doesn\'t see it\'s you. Tap <b>Seraphina</b>.', dodge: 'He hits the <b>purple</b> tiles when your turn ends. Walk off them.', safe: 'Good, he\'ll miss. Press <b>END TURN</b>.',
    ready: 'Now! Use <b>{ability}</b> on him.', aim: 'Tap <b>Dad</b>, then tap again to throw.'
  },
  readyChip: 'USE {ability}',
  // Every swing comes with this yell over his head (Justin). The voice is Justin's own, with
  // effects from tools/square-art/dad-yell.sh: one recording per swing, in turn; `at` = milliseconds after he starts to sway,
  // so the loud part meets the blow. `hurt` = the paint hits him.
  yell: { text: 'AHHHHH!', sounds: [['assets/audio/dad_yell_1.mp3', 200], ['assets/audio/dad_yell_2.mp3', 0], ['assets/audio/dad_yell_3.mp3', 650]], hurt: 'assets/audio/dad_yell_3.mp3', vol: 0.4 },
  // What she says after his swings, one per swing; the last one comes when her ability opens.
  warn: [['Seraphina', 'Dad, stop! It\'s me!'], ['Seraphina', 'Stop. I\'m warning you!']],
  // after = what she says while she stands there, sigh = sitting next to him, before she lets herself drop (knockPlay.js)
  last: { after: [['Seraphina', '…Dad?']], sigh: ['Seraphina', '*sigh*'], go: 'Walk over to Dad', sit: 'SIT', lie: 'LIE DOWN', log: '<b>Seraphina</b> throws the whole pot. He goes down and stays down.' },
  rows: [
    'CC....',
    'C.....',
    '......',
    '.....C',
    '......',
    'C.....'
  ],
  places: { player: [[2, 4]], enemy: [[3, 1]] }
};

// Full-screen pictures (storyStills.js). PLACEHOLDERS until Justin's own are here: save the new one (16:9, the people in the
// middle half) under a NEW file name in assets/cutscenes and change the path.
//   hold   how long a picture stands before the first line, in milliseconds     after   how long after the last line
// Justin's clips (v2.140): NAME.mp4 without sound, its sound NAME.mp3, its first picture NAME.jpg. New version = `tools/square-art/clip.sh`.
const film = (n) => ({ src: 'assets/cutscenes/' + n + '.jpg', video: 'assets/cutscenes/' + n + '.mp4', sound: 'assets/cutscenes/' + n + '.mp3' });
const DOORWAY = [
  { ...film('sera_dad'), hold: 4300, music: null, lines: [['seraphina', 'Dad, your arm…'], ['dad', 'Ahhh, leave me alone!']] }   // Dad's line is Justin's
];
// Straight from the one to the other, no fade: same position, years apart.
// One piano piece runs through both (tools/square-art/piano.py): it opens with the sound of the floor clip and never stops.
const LYING_DOWN = [
  { ...film('sera_floor'), sound: null, score: { src: 'assets/cutscenes/sera_piano.mp3', loop: [11.333, 64.667] }, hold: 2400, after: 900, playOut: true, music: null, lines: [['seraphina', 'I\'m sorry, Dad.']] },
  { ...film('sera_tree'), sound: null, hold: 4600, after: 2600, music: null, lines: [['lucien', 'Sera, come on, north east isn\'t gonna wait.'], ['seraGrown', 'Right.']] }
];

// `zone` on a step = where the story goes on from there, until another step says otherwise.
export const SQUARE_MISSION = {
  id: 'seraphina', zone: 'square', name: 'The Square', base: 'seraphina', then: 'square',   // `then` = the city you walk on in afterwards
  party: ['seraphinaYoung', 'lucien'], partyFrom: 'seen:sera-lucien',
  art: ['seraphinaYoung', 'lucien', 'dockworker', 'clerk', 'errandBoy', 'fishSeller', 'watchman', 'ldnWasher', 'ldnDocker', 'ldnThief', 'ldnBoss', 'seraHappy', 'seraDad', 'dadSink', 'bathSink', 'hero'],   // the only drawings this one needs
  coda: 'Years later. Two friends, one long road, and a sky worth one more minute.',
  steps: [
    { k: 'scene', id: 'sera-arrive' },
    { k: 'talk', npc: 'lucien', scene: 'sera-lucien', goal: 'Talk to Lucien at her door' },
    { k: 'talk', npc: 'sqNews', scene: 'sera-news', goal: 'See what the newspaper man by the fountain is shouting about' },
    { k: 'battle', fight: 'square', goal: 'Stand up to the toll men on the plaza' },
    { k: 'scene', id: 'sera-bye' },
    { k: 'scene', id: 'home-enter', zone: 'seraHome' },
    { k: 'search', spots: { bottles: 'home-bottles', easel: 'home-easel' }, goal: 'Look for Dad' },
    { k: 'scene', id: 'home-noise' },
    { k: 'spot', spot: 'bathDoor', scene: 'home-door', goal: 'The bathroom door is open a crack' },
    { k: 'stills', id: 'sera-dad', shots: DOORWAY },
    { k: 'battle', fight: 'dad', auto: true, goal: 'Dad' },
    { k: 'stills', id: 'sera-lying', shots: LYING_DOWN }
  ]
};
