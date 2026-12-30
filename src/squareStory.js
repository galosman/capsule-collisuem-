// THE SQUARE: every word people say there. PLACEHOLDER WRITING, made to be replaced (Justin writes the story beats).
//
// How to edit: change only the text between the quote marks. An apostrophe inside a text is written \' .
//   who    who speaks: hero (the player), seraphina, lucien, dad, news, toll, basket, cloth, mason, collector, narrator (no picture)
//   focus  where the camera looks: a cell of the map, or null = the player
//   {name} the player's own name
// More lines = more rows. The order the scenes play in: SQUARE_MISSION at the bottom.
// Portraits: assets/portraits/seraphinaYoung.jpg and assets/portraits/lucien.jpg (512 x 512). Save a new picture under the
// same name and it is in the game. The figures on the map are assets/sprites/seraphinaYoung.png and lucien.png.

export const SQUARE_SPEAKERS = {
  seraphina: { name: 'Seraphina', color: '#ffb0a0', img: 'assets/portraits/seraphinaYoung.jpg' },
  lucien: { name: 'Lucien', color: '#cfe0ff', img: 'assets/portraits/lucien.jpg' },
  news: { name: 'Newspaper Man', color: '#d8c8a0', img: 'assets/sprites/clerk.png' },
  basket: { name: 'Orange Seller', color: '#ffc080', img: 'assets/sprites/orangeSeller.png' },
  cloth: { name: 'Cloth Seller', color: '#c8b0e8', img: 'assets/sprites/clothSeller.png' },
  mason: { name: 'Mason', color: '#d0dce8', img: 'assets/sprites/stonemason.png' },
  collector: { name: 'Art Collector', color: '#e0a8b0', img: 'assets/sprites/artCollector.png' },
  toll: { name: 'Toll Boss', color: '#ff9a8a', img: 'assets/sprites/ldnBoss.png' },
  dad: { name: 'Dad', color: '#e8a08a', img: 'assets/portraits/seraDad.jpg' },
  seraGrown: { name: 'Seraphina', color: '#ffb0a0', img: 'assets/avatars/seraphina.webp' }
};

const HOMES = { x: 7, z: 6 }, MARKET = { x: 27, z: 8.5 }, NEWS = { x: 14.5, z: 10.5 }, GALLERY = { x: 18, z: 6 }, FIGHT = { x: 20.5, z: 16 }, ARCH = { x: 3, z: 21 };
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
    { who: 'seraphina', text: 'Say that again, louder. Now show {name} what YOU are working on.', focus: HOMES },
    { who: 'lucien', text: 'It\'s a street. It\'s not done. I\'m out of orange. And blue. And white.', focus: HOMES },
    { who: 'seraphina', text: 'Then we go and get some. Nobody in the Square ever says no to us.', focus: HOMES },
    { who: 'lucien', text: 'Okay. I\'m coming too. I\'m fine. Stay close to me?', focus: HOMES }
  ],
  // 2b. (v2.143) Three colours for Lucien's painting, in any order.
  'sera-orange': [
    { who: 'basket', text: 'Orange? Take the peels, they stain everything anyway. And take an orange. You two never eat.', focus: { x: 12.5, z: 9.5 } },
    { who: 'lucien', text: 'Thank you. I\'ll paint your stall in. Small. In the corner.', focus: { x: 12.5, z: 9.5 } }
  ],
  'sera-blue': [
    { who: 'cloth', text: 'Blue from my dye pot. The real one, not the one I sell to tourists.', focus: MARKET },
    { who: 'seraphina', text: 'You are the best person on this whole market.', focus: MARKET },
    { who: 'cloth', text: 'You said that to the baker this morning.', focus: MARKET }
  ],
  'sera-white': [
    { who: 'mason', text: 'Marble dust. Whitest white there is. My grandfather\'s columns are in that jar.', focus: { x: 24.5, z: 8.5 } },
    { who: 'lucien', text: 'Then I have to do it right. No pressure. Some pressure.', focus: { x: 24.5, z: 8.5 } },
    { who: 'mason', text: 'If anybody bothers you two, shout. I\'m around.', focus: { x: 24.5, z: 8.5 } }
  ],
  // 2c. In front of Lucien's door. Justin's studio clip comes right after it (STUDIO below).
  'sera-studio': [
    { who: 'lucien', text: 'Come in. Don\'t touch anything. Sera, that means you.', focus: HOMES },
    { who: 'seraphina', text: 'I\'m only going to watch.', focus: HOMES }
  ],
  // 2d. The painting is done, they carry it over to the gallery.
  'sera-gallery': [
    { who: 'collector', text: 'Careful on the steps. What is that you\'re carrying?', focus: GALLERY },
    { who: 'lucien', text: 'Nothing. A street. It\'s still a bit wet. We can go.', focus: GALLERY },
    { who: 'seraphina', text: 'She painted it. All of it. Look at the light on the tower.', focus: GALLERY },
    { who: 'collector', text: '…Bring it back tomorrow, when it\'s dry. I have a free spot on the wall, right by the door.', focus: GALLERY },
    { who: 'lucien', text: 'Tomorrow. He said tomorrow. Sera, he said by the DOOR.', focus: GALLERY }
  ],
  // 3. The man with the newspaper by the fountain. (Justin's market clip, WALK below, plays just before.)
  'sera-news': [
    { who: 'news', text: 'Read it for yourself. Front page. BREAKING: QUOTA OUTBREAK.', focus: NEWS },
    { who: 'lucien', text: 'Outbreak? Here? No, it doesn\'t say here. It doesn\'t say here, right?', focus: NEWS },
    { who: 'seraphina', text: 'Hey. Look at me. We\'re all right. We have a wall to fill tomorrow.', focus: NEWS },
    { who: 'toll', text: 'Toll day! Every stall pays, or every stall gets tipped over.', focus: FIGHT },
    { who: 'seraphina', text: 'Not in my Square.', focus: FIGHT },
    { who: 'lucien', text: 'My hands are shaking. That\'s okay. I can still help. Tell us what to do, {name}.', focus: FIGHT }
  ],
  // 4. They ran all the way home. It is getting dark. (What they say IN the fight: `last` in SQUARE_BATTLE below.)
  'sera-bye': [
    { who: 'lucien', text: 'Are they behind us? Tell me they\'re not behind us.', focus: HOMES },
    { who: 'seraphina', text: 'They\'re still scrubbing. Breathe, Lucy.', focus: HOMES },
    { who: 'lucien', text: 'That was crazy. That was actually crazy.', focus: HOMES },
    { who: 'seraphina', text: 'That was crazy. And you still have the painting. Tomorrow, by the door. Okay, go. See you tomorrow.', focus: HOMES },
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
  'home-wall': [
    { who: 'narrator', text: 'Lucien\'s side of the wall. She knocks twice. Two small knocks come back.', focus: { x: 9.8, z: 6.8 } },
    { who: 'seraphina', text: 'Night, Lucy.', focus: { x: 9.8, z: 6.8 } }
  ],
  'home-noise': [
    { who: 'narrator', text: 'Something falls over in the bathroom. The door is open a crack.', focus: { x: 8.5, z: 5 } }
  ],
  'home-door': [
    { who: 'seraphina', text: 'Dad….', focus: { x: 8.5, z: 4.8 } }   // Justin's line
  ]
};

// What people say in a bubble when you TALK to them, one line per tap (nobody talks by themselves).
export const SQUARE_LINES = {
  seraphina: ['Lucien paints better than she says.', 'One day this whole wall is mine. I already know the colours.'],
  lucien: ['I left the window open so the paint can dry.', 'I\'m not scared. I\'m just… looking around a lot.'],
  basket: ['Oranges! The painters buy them and never eat them.', 'Lovely evening. Bit hazy.'],
  errand: ['Can\'t stop! Three frames to deliver!', 'I know every short cut here.'],
  lamp: ['I light them earlier every week.', 'It\'s the smoke from below. Takes the sun away.'],
  mason: ['The statue needs a new nose.', 'My grandfather cut these columns.'],
  cloth: ['Feel that. Real linen.', 'Canvas for painters, half price before dark.'],
  bread: ['Fresh bread! Still warm!', 'The painters pay me in paintings. My kitchen is full of them.'],
  painter: ['Forty years I have painted this fountain. It still won\'t hold still.', 'Those two girls by the arcade? Watch them. That\'s what I say.'],
  grandma: ['Sit down a moment. The Square isn\'t going anywhere.', 'It used to be brighter here. Or I used to be younger.'],
  lute: ['Any wishes? I know four songs. Two of them well.', 'If you hear a wrong note, that was the fountain.'],
  collector: ['I don\'t buy names. I buy light.', 'The spot by the door. That\'s where everybody looks first.'],
  news: ['Evening paper! Read all about it!', 'Nobody buys good news.'],
  trader: 'Pigments, brushes, and people who need work.'
};

// The tutorial fight on the plaza (storyBattles.js explains the fields). Three against three, no squad to pick.
// Justin 2026-12-24: it can't be won. Nobody falls before then, and when your turn `goal.turns` comes the two of them give
// up, blind the toll men with paint and run (`last`: talk, then the throw, then `run`). `at` = where they stop in the city.
export const SQUARE_BATTLE = {
  id: 'square', name: 'Toll Day', theme: 'square', arenaName: 'The Square', music: 'tollFight', cmd: 'hero', slots: 3, ap: { player: 6, enemy: 4 }, lead: 'seraphinaYoung', coach: true,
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
// v2.143 two more of Justin's clips, for the longer day in the Square. No sound of their own: the music of the Square plays on.
// `pan` = an upright phone only shows the middle of a wide clip, so the view moves over it: from, to (0 = left, 100 = right), ms.
const STUDIO = [
  { ...film('sera_studio'), sound: null, hold: 1500, after: 1300, lines: [['seraphina', 'The tower\'s crooked. No, left. MY left. And more orange.'], ['lucien', 'Who is holding the brush?'], ['seraphina', 'You are. Beautifully. Little higher.'], ['lucien', 'OUT. Out of my studio.']] }
];
const WALK = [
  { ...film('sera_walk'), sound: null, pan: [28, 96, 6300], hold: 1600, after: 1100, lines: [['seraphina', 'By the door, Lucy! Everybody has to walk past you!'], ['lucien', 'Please don\'t say it like that… wait. What does that paper say?']] }
];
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
  art: ['seraphinaYoung', 'lucien', 'orangeSeller', 'stonemason', 'clothSeller', 'oldPainter', 'grandmother', 'lutePlayer', 'baker', 'artCollector', 'clerk', 'errandBoy', 'watchman', 'ldnDocker', 'ldnThief', 'ldnBoss', 'seraHappy', 'seraDad', 'dadSink', 'bathSink', 'hero'],   // the only drawings this one needs
  coda: 'Years later. Two friends, one long road, and a sky worth one more minute.',
  steps: [
    { k: 'scene', id: 'sera-arrive' },
    { k: 'talk', npc: 'lucien', scene: 'sera-lucien', goal: 'Talk to Lucien at her door' },
    // v2.143 (Justin: the prologue needs to be longer). `past` = a save that is already further on skips the step.
    { k: 'gather', npcs: { sqBasket: 'sera-orange', sqCloth: 'sera-blue', sqMason: 'sera-white' }, goal: 'Find three colors for Lucien\'s painting', past: 'seen:sera-news' },
    { k: 'spot', spot: 'studio', scene: 'sera-studio', goal: 'Bring the colors to Lucien\'s studio', past: 'seen:sera-news' },
    { k: 'stills', id: 'sera-studio-film', shots: STUDIO, past: 'seen:sera-news' },
    { k: 'talk', npc: 'sqCollector', scene: 'sera-gallery', goal: 'Show the painting at the Old Gallery', past: 'seen:sera-news' },
    { k: 'stills', id: 'sera-walk-film', shots: WALK, past: 'seen:sera-news' },
    { k: 'talk', npc: 'sqNews', scene: 'sera-news', goal: 'See what the newspaper man by the fountain is shouting about' },
    { k: 'battle', fight: 'square', goal: 'Stand up to the toll men on the plaza' },
    { k: 'scene', id: 'sera-bye' },
    { k: 'scene', id: 'home-enter', zone: 'seraHome' },
    { k: 'search', spots: { bottles: 'home-bottles', easel: 'home-easel', wall: 'home-wall' }, goal: 'Look for Dad', past: 'seen:home-noise' },
    { k: 'scene', id: 'home-noise' },
    { k: 'spot', spot: 'bathDoor', scene: 'home-door', goal: 'The bathroom door is open a crack' },
    { k: 'stills', id: 'sera-dad', shots: DOORWAY },
    { k: 'battle', fight: 'dad', auto: true, goal: 'Dad' },
    { k: 'stills', id: 'sera-lying', shots: LYING_DOWN }
  ]
};
