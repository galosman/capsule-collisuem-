// THE SQUARE: every word people say there. PLACEHOLDER WRITING, made to be replaced (Justin writes the story beats).
//
// How to edit: change only the text between the quote marks. An apostrophe inside a text is written \' .
//   who    who speaks: hero (the player), seraphina, lucien, news, toll, narrator (no picture)
//   focus  where the camera looks: a cell of the map, or null = the player
//   {name} the player's own name
// More lines = more rows. The order the scenes play in: SQUARE_MISSION at the bottom.
// Portraits: assets/portraits/seraphinaYoung.jpg and assets/portraits/lucien.jpg (512 x 512). Save a new picture under the
// same name and it is in the game. The figures on the map are assets/sprites/seraphinaYoung.png and lucien.png.

export const SQUARE_SPEAKERS = {
  seraphina: { name: 'Seraphina', color: '#ffb0a0', img: 'assets/portraits/seraphinaYoung.jpg' },
  lucien: { name: 'Lucien', color: '#cfe0ff', img: 'assets/portraits/lucien.jpg' },
  news: { name: 'Newspaper Man', color: '#d8c8a0', img: 'assets/sprites/clerk.png' },
  toll: { name: 'Toll Boss', color: '#ff9a8a', img: 'assets/sprites/ldnBoss.png' }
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
  // 4. They ran from the fight and stop at the archway. (What they say IN the fight: `last` in SQUARE_BATTLE below.)
  'sera-end': [
    { who: 'seraphina', text: 'Did you see their faces? They\'ll be scrubbing that off for a week.', focus: ARCH },
    { who: 'lucien', text: 'I was scared the whole time. I stayed, though. Right until you said run.', focus: ARCH },
    { who: 'seraphina', text: 'Best running I\'ve ever seen. They\'ll be looking for all three of us up here. {name}, take the arch, down to Slum Sector 3.', focus: ARCH },
    { who: 'lucien', text: 'The smoke is coming up from there again. Be careful, {name}. And come back. Please.', focus: ARCH }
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
    thrower: 'seraphinaYoung', friend: 'lucien', at: [5.8, 21.4, -Math.PI / 2],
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

export const SQUARE_MISSION = {
  id: 'seraphina', zone: 'square', name: 'The Square', base: 'seraphina', then: 'square',   // `then` = the city you walk on in afterwards
  party: ['seraphinaYoung', 'lucien'], partyFrom: 'seen:sera-lucien',
  art: ['seraphinaYoung', 'lucien', 'dockworker', 'clerk', 'errandBoy', 'fishSeller', 'watchman', 'ldnWasher', 'ldnDocker', 'ldnThief', 'ldnBoss', 'hero'],   // the only drawings this one needs
  coda: 'The lamps come on early in the Square tonight.',
  steps: [
    { k: 'scene', id: 'sera-arrive' },
    { k: 'talk', npc: 'lucien', scene: 'sera-lucien', goal: 'Talk to Lucien at her door' },
    { k: 'talk', npc: 'sqNews', scene: 'sera-news', goal: 'See what the newspaper man by the fountain is shouting about' },
    { k: 'battle', fight: 'square', goal: 'Stand up to the toll men on the plaza' },
    { k: 'scene', id: 'sera-end' }
  ]
};
