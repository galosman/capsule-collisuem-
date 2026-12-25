// CLEO'S PROLOGUE, "Never Here" (v2.148): every word of it. Justin (2026-12-25), after playing the carpet version: Cleo was too
// jokey, "coming in cold with a hoodie might be the wave", and "the black market is more private, people minding their business and
// tryna hide and stay lowkey themselves". So: she walks in on her own feet, white hood up. Nobody stares, nobody asks, everybody
// down here has something to hide. PLACEHOLDER WRITING by Claude, except Justin's scene at the table. (The carpet: wagonStory.js.)
//
// How to edit: change only the text between the quote marks. An apostrophe inside a text is written \' .
//   who    who speaks: cleoC (Cleo), bro (her brother, no name yet), gate, dealer, noble, lookout, teller, narrator (no picture)
//   focus  where the camera looks: a cell of the map, or null = the player
// WHISPERS = quiet words over their heads while you walk past a place. ['cleo' or 'bro', 'text'].
//
// The tone: Cleo says little, never jokes, never explains herself, never raises her voice. What is funny comes from him being
// nervous. Never told in here (Justin): how the bond ends, what happened to their uncle, what the teller has against the family.
import { MARKET } from './blackMarket.js';

export const COLD_SPEAKERS = {
  cleoC: { name: 'Cleo', color: '#ffcf6b', img: 'assets/portraits/cleoHood.jpg' },
  bro: { name: 'Brother', color: '#a8c0d8', img: 'assets/portraits/cleoBrother.jpg' },
  gate: { name: 'Red Cloak Guard', color: '#ff9a8a', img: 'assets/sprites/mkRedCloak.png' },
  dealer: { name: 'Watch Dealer', color: '#d8c8a0', img: 'assets/sprites/mkDealer.png' },
  noble: { name: 'Man at the Bar', color: '#c8b0e8', img: 'assets/sprites/mkNoble.png' },
  lookout: { name: 'Lookout', color: '#b8c8a0', img: 'assets/sprites/mkLookout.png' },
  teller: { name: 'The Teller', color: '#d8c8a0', img: 'assets/sprites/grandmother.png' }
};

const LIFT = { x: 7.5, z: 21.5 }, GATE = { x: 5, z: 16.5 }, STALL = { x: 11.5, z: 5.5 }, BAR = { x: 28.5, z: 5 }, BRIDGE = { x: 24.8, z: 7.5 }, OFFICE = { x: 28.5, z: 21 }, TABLE = { x: 29.5, z: 21.8 };
export const COLD_SCENES = {
  // 1. Off the cage lift.
  'cold-lift': [
    { who: 'narrator', text: 'The Quota Black Market, under the Middle City. The cage lift stops. Nobody looks up to see who gets off.', focus: LIFT },
    { who: 'bro', text: 'You said we were going home.' },
    { who: 'cleoC', text: 'We are. After.' },
    { who: 'bro', text: 'After what?' },
    { who: 'cleoC', text: 'Hands out of your pockets. Don\'t say my name.' },
    { who: 'bro', text: 'What if somebody asks who we are?' },
    { who: 'cleoC', text: 'Look at them. Everybody down here is hiding from somebody. Nobody asks.', focus: { x: 7, z: 16 } },
    { who: 'bro', text: 'Right. Okay. I can do that. I can hide.', focus: null },
    { who: 'cleoC', text: 'Then stop talking.' }
  ],
  // 2. The guard on the west walkway.
  'cold-guard': [
    { who: 'gate', text: 'Hood off.', focus: GATE },
    { who: 'cleoC', text: 'How many faces have you seen tonight?' },
    { who: 'gate', text: '…What\'s in the wrap?' },
    { who: 'cleoC', text: 'You have a daughter on the east stairs. Go home to her.' },
    { who: 'narrator', text: 'He doesn\'t ask how she knows. He looks at the floor, like everybody else, and steps aside.' },
    { who: 'gate', text: 'Short way\'s shut. Go round, past the dealers. I never saw you.' },
    { who: 'bro', text: 'Thank you. Sorry. Good night.', focus: null },
    { who: 'cleoC', text: 'Don\'t thank people.' }
  ],
  // 3. The dealer who doesn't look up.
  'cold-dealer': [
    { who: 'dealer', text: 'I don\'t know you. Keep it that way.', focus: STALL },
    { who: 'cleoC', text: 'Who sits at the Bond Table tonight?' },
    { who: 'dealer', text: 'The old woman. Same as every night.' },
    { who: 'cleoC', text: 'Alone?' },
    { who: 'dealer', text: 'Three on the door. They get paid by whoever pays last.' },
    { who: 'narrator', text: 'She puts a watch on his counter. Blue face. A full day on it. He covers it with his sleeve without looking.' },
    { who: 'dealer', text: 'You were never here.' },
    { who: 'cleoC', text: 'Neither were you.' }
  ],
  // 4. The man who knows her.
  'cold-noble': [
    { who: 'narrator', text: 'A man at the bar turns his glass so it covers his face. Then he sees the hem of her cloak.', focus: BAR },
    { who: 'noble', text: 'That\'s Khemet gold. You\'re the…' },
    { who: 'cleoC', text: 'And you sit on the Council. Buying hours in the dark, next to thieves.' },
    { who: 'noble', text: '…' },
    { who: 'cleoC', text: 'Which one of us wants to finish that sentence?' },
    { who: 'narrator', text: 'He goes back to his drink. The glass rattles when he puts it down.' },
    { who: 'cleoC', text: 'One day you\'ll stand up when I walk in. Tonight you never saw me.' },
    { who: 'bro', text: 'He knew who you were.', focus: null },
    { who: 'cleoC', text: 'He knows what he would lose. That\'s better.' }
  ],
  // 5. On the bridge, nobody near.
  'cold-bridge': [
    { who: 'bro', text: 'Can I ask you something?', focus: BRIDGE },
    { who: 'cleoC', text: 'One thing.' },
    { who: 'bro', text: 'What are we really buying?' },
    { who: 'cleoC', text: 'Up there they laugh at the West. Sand and old kings. My whole life.' },
    { who: 'cleoC', text: 'I\'m buying the day they stop.' },
    { who: 'bro', text: 'I just want home to be strong.' },
    { who: 'cleoC', text: 'Then stand next to me, and look like you mean it.' },
    { who: 'narrator', text: 'He stands up straight. It almost works.' }
  ],
  // 6. The table.
  'cold-office': [
    { who: 'teller', text: 'No names at this table. Sit, or go.', focus: TABLE },
    { who: 'narrator', text: 'The old woman doesn\'t look up from her book. Nobody sits down here to be looked at.' },
    { who: 'narrator', text: 'Cleo sits. She unwraps the staff and lays it across the table. Then she takes her hood down.' },
    { who: 'narrator', text: 'The pen stops.' }
  ],
  // 7. JUSTIN'S SCENE (2026-12-25): Justin's words, only the spelling is cleaned up. Lines marked PLACEHOLDER are Claude's: the
  // deal still has no words from Justin. What the teller has against Cleo's family is not explained yet, so never explain it.
  'cold-table': [
    { who: 'teller', text: 'CLEO. I ought to have you…', focus: TABLE },
    { who: 'cleoC', text: 'Shut it. This isn\'t about my family\'s past with you, scum.' },
    { who: 'teller', text: 'Royal slop, ending up here. How prestigious.' },
    { who: 'cleoC', text: 'You\'re going to make a deal with me. You won\'t resist.' },
    // The deal, PLACEHOLDER lines around Justin's facts: the life orb sits in her staff, it is family tradition, she had it before she
    // came here. It carries the power of every generation and grows with each one, and she will do anything to speed that up.
    { who: 'cleoC', text: 'The life orb in this staff. Every generation of my family left its power in it. Every bloodline makes it stronger.', show: 'orb' },
    { who: 'teller', text: 'I know what it is, girl. So wait your turn, like all of them did.', show: 'orb' },
    { who: 'cleoC', text: 'I don\'t wait. One Quota, two names on it, mine and my brother\'s. Two lives feeding it at once.', show: 'orb' },
    { who: 'teller', text: 'A split bond. So what one of you takes, the other one pays for.' },   // PLACEHOLDER
    { who: 'teller', text: 'It\'ll cost you more than what you think.' },
    { who: 'cleoC', text: 'I know what it takes, hag. My brother will lay his life for Khemet, and so will I.' },
    { who: 'narrator', text: 'Her brother looks on. Nobody asked him.' },   // PLACEHOLDER (Justin: "brother looks on nervously")
    { who: 'bro', text: '(whispering) Cleo, this is safe, right?' }
  ],
  // 8. She never answers him: the three on the door heard the name. (Claude's idea, so the fight has a place.)
  'cold-guards': [
    { who: 'lookout', text: 'The old woman said a name.', focus: OFFICE },
    { who: 'gate', text: 'A name like that is worth more than this whole deck. Stand up. Slowly.' },
    { who: 'cleoC', text: 'I\'m in the middle of something.', focus: TABLE },
    { who: 'bro', text: 'Cleo…' },
    { who: 'cleoC', text: 'I heard them.' },
    { who: 'narrator', text: 'A hand closes on her brother\'s collar.', focus: OFFICE },
    { who: 'narrator', text: 'Now she stands up.', focus: TABLE }
  ],
  // 9. Signing. All PLACEHOLDER.
  'cold-bond': [
    { who: 'teller', text: 'You broke my guards.', focus: TABLE },
    { who: 'cleoC', text: 'They touched him. Where do we sign?' },
    { who: 'narrator', text: 'He signs first. His hand shakes, so he holds it still with the other one. She signs without reading the page.' },
    { who: 'narrator', text: 'Two watches on one cord wake up. One red. One blue.' },
    { who: 'cleoC', text: '…It\'s warm.' },
    { who: 'narrator', text: 'Her numbers climb. Just a little.' },
    { who: 'bro', text: 'I\'m fine. Bit dizzy. It\'s the air down here.' },
    { who: 'narrator', text: 'She looks at him a moment longer than she needs to. Then she puts her hood back up.' },
    { who: 'bro', text: 'What do we tell them at home?', focus: null },
    { who: 'cleoC', text: 'Nothing. We were never here.' }
  ]
};

/* ------------------------------ on the way ------------------------------ */
// `at` = the cell that sets it off, `r` = how close. Each plays once per visit, line by line.
export const WHISPERS = [
  { at: [5, 13.5], r: 1.6, lines: [['bro', 'Why is nobody looking at us?'], ['cleo', 'Then they\'d be seen looking.']] },
  { at: [5, 9.5], r: 1.8, lines: [['bro', 'I\'m acting normal.'], ['cleo', 'Stop acting.']] },
  { at: [16, 5.5], r: 1.6, lines: [['bro', 'That man is selling his Tuesday.'], ['cleo', 'Somebody made him need to.']] },
  { at: [22, 4.8], r: 1.5, lines: [['bro', 'Everyone\'s wearing a hood.'], ['cleo', 'Everyone is somebody upstairs.']] },
  { at: [24, 14], r: 2.2, lines: [['bro', 'You\'ve been here before.'], ['cleo', 'Keep walking.']] },
  { at: [22, 21], r: 2.2, lines: [['bro', 'We could still go home.'], ['cleo', 'You could.'], ['bro', '…I\'m right behind you.']] }
];

/* ------------------------------ the place ------------------------------ */
// The market late at night. The short way south is closed, so you go round: the dealers, the bar, the bridge, the ring.
export const COLD_ZONE = {
  ...MARKET, id: 'marketCold', tester: undefined, travel: undefined, trader: null, caches: [], preview: undefined, scenes: undefined, spots: [], exits: [], menuSub: 'STORY · CLEO\'S PROLOGUE', walker: 'cleoHood', pace: 0.86,
  encounters: [{ id: 'bondtable', type: 'bondCaptain', x: 28.5, z: 23.4, name: 'Bond Office Guards', human: true, team: [], gold: 0, blurb: 'They heard the name.', when: 'seen:cold-guards', looks: { bondCaptain: { art: 'mkRedCloak', name: 'Guard Captain' } } }],
  spawn: { x: 7.5, z: 22.7, face: Math.PI }, whispers: WHISPERS,
  cells: [...MARKET.cells,
    [3, 16, 'x'], [4, 16, 'x'], [6, 16, 'x'], // the guard's barrier, `doors` moves it aside
    [13, 20, 'x'], [13, 21, 'x'], [13, 22, 'x'], [29, 14, 'x'], [30, 14, 'x']  // the short way and the lookout's stairs are shut
  ],
  doors: [{ when: 'seen:cold-guard', cells: [[4, 16, '.'], [6, 16, '.']] }],
  // `shy` = turns away when you come close. Nobody down here wants to be recognised either.
  npcs: [
    { id: 'host', shy: true, x: 9, z: 20, coat: 0x1a1c24, lines: ['No names. No questions. Mind the gap.'] },
    { id: 'gate', art: 'mkRedCloak', x: 5, z: 16, coat: 0x6a2430, hat: 0x4a1820, lines: ['One at a time.'], until: 'seen:cold-guard' },
    { id: 'gate2', shy: true, art: 'mkRedCloak', x: 3, z: 17, coat: 0x6a2430, hat: 0x4a1820, lines: ['…Didn\'t see a thing.'], when: 'seen:cold-guard' },
    { id: 'shut', art: 'mkBrute', x: 12, z: 21, coat: 0x4a3a30, lines: ['Private party. Go round.', 'I said round.'] },
    { id: 'dealer', shy: true, art: 'mkDealer', x: 11, z: 5, coat: 0x4a3a2c, hat: 0x1c1814, lines: ['We never spoke.'] },
    { id: 'vial', shy: true, art: 'mkVial', x: 2, z: 12, coat: 0x4a3a4c, lines: ['Not me. Somebody else.', 'Keep walking.'] },
    { id: 'pleader', shy: true, art: 'mkPleader', x: 8, z: 10, coat: 0x5a5046, lines: ['Please. Don\'t say you saw me.'], walk: [[8, 10], [14, 11]] },
    { id: 'caseman', shy: true, art: 'mkCase', x: 16, z: 4, coat: 0x7a6a4c, hat: 0x5a4a34, lines: ['It\'s my cousin\'s case.', 'Closed. I mean it.'] },
    { id: 'noble', shy: true, art: 'mkNoble', x: 28, z: 5, coat: 0x2a2438, hat: 0x1c1828, lines: ['I am not here.'] },
    { id: 'barkeep', x: 25, z: 2, coat: 0x5a3a2a, lines: ['I pour. I don\'t listen.'] },
    { id: 'hood1', shy: true, art: 'mkRedCloak', x: 23, z: 4, coat: 0x3a3a30, lines: ['Seat\'s taken.'] },
    { id: 'hood2', shy: true, art: 'mkVial', x: 18, z: 22, coat: 0x3a3a30, lines: ['Wrong person.'], walk: [[18, 22], [24, 22]] },
    { id: 'lookout', art: 'mkLookout', x: 27, z: 22, coat: 0x3a3a30, lines: ['Table\'s free. Don\'t take long.'], until: 'seen:cold-guards' },
    { id: 'teller', art: 'bondTeller', x: 28, z: 22, coat: 0x4a4038, hat: 0x2a2420, lines: ['Sign or leave.'] }
  ],
  labels: [{ text: 'BOND TABLE', x: 29.5, z: 22, y: 2.6, until: 'seen:cold-walk' }]
};

/* ------------------------------ the order ------------------------------ */
export const COLD_MISSION = {
  id: 'cleo', zone: 'marketCold', name: 'Never Here', base: 'cleo', party: ['cleoBrother'], then: 'market', thenAt: [27.5, 22.8, Math.PI], thenNote: '<b>THE QUOTA BLACK MARKET</b><br>Nobody remembers seeing you.',
  art: ['cleoBrother', 'cleoHood', 'bondTeller', 'mkRedCloak', 'mkBrute', 'mkDealer', 'mkVial', 'mkPleader', 'mkNoble', 'mkLookout', 'mkCase', 'bondCaptain', 'bondBrute', 'bondLookout'],
  coda: 'Nobody in the market saw them that night. Nobody in the market ever sees anything.',
  steps: [
    { k: 'scene', id: 'cold-lift' },
    { k: 'talk', npc: 'gate', scene: 'cold-guard', goal: 'Get past the guard' },
    { k: 'talk', npc: 'dealer', scene: 'cold-dealer', goal: 'Ask the watch dealer who holds the Bond Table' },
    { k: 'talk', npc: 'noble', scene: 'cold-noble', goal: 'Cross the bar. Somebody there knows you.' },
    { k: 'walk', id: 'cold-out', to: [24.8, 6.9], r: 1, goal: 'Out over the bridge behind the bar' },
    { k: 'scene', id: 'cold-bridge' },
    { k: 'walk', id: 'cold-walk', to: [28.4, 20.6], r: 1.3, goal: 'Go to the Bond Table' },
    { k: 'scene', id: 'cold-office' },
    { k: 'scene', id: 'cold-table' },
    { k: 'scene', id: 'cold-guards' },
    { k: 'battle', fight: 'bondtable', auto: true, goal: 'They put a hand on her brother' },
    { k: 'scene', id: 'cold-bond' }
  ]
};

/* ------------------------------ the fight ------------------------------ */
export const COLD_BATTLE = {
  id: 'bondtable', name: 'The Bond Table', theme: 'market', arenaName: 'The Bond Office', cmd: null, slots: 2, ap: { player: 5, enemy: 4 }, lead: 'cleoHood', quiet: true, fixed: true, coach: true, music: 'stage3',
  lend: ['cleoBrother'], fit: [], pick: ['cleoBrother'], enemy: ['bondCaptain', 'bondBrute', 'bondLookout'], noSymbol: ['player', 'enemy'],
  goalText: 'Beat the three guards. Nobody touches him.', chip: 'NOBODY TOUCHES HIM',
  rows: [
    'P..C...P',
    '........',
    '..C...C.',
    '........',
    '.C....C.',
    '....C...',
    '........',
    'P...C..P'
  ],
  places: { player: [[3, 6], [2, 7]], enemy: [[4, 1], [2, 1], [6, 1]] }
};
export const COLD_UNITS = {
  cleoHood: {
    name: 'Cleo', element: 'Neutral', human: true, hp: 118, atk: 27, def: 17, move: 3, range: 2, crit: 0.1, movement: 'stride', model: 'cleoHood', coat: 0xf0ece0, hat: 0xf0ece0, unitClass: 'melee', form: 'cleo',
    role: 'Heir of the West', trait: 'Human (Neutral). White hood, gold staff, few words. Strikes from 2 tiles away.',
    ability: { id: 'decree', name: 'Do As I Say', kind: 'ally', cost: 2, range: 3, desc: 'One word to her brother: he deals +25% damage and gets +1 move for the rest of this turn.' }
  },
  cleoBrother: {
    name: 'Brother', element: 'Neutral', human: true, hp: 124, atk: 22, def: 17, move: 3, range: 1, crit: 0.05, model: 'cleoBrother', coat: 0x2a2e36, hat: 0x1c1a1c, unitClass: 'melee',
    role: 'Her Brother', trait: 'Human (Neutral). Completely calm. Not sweating at all.',
    ability: { id: 'baton', name: 'Foot Sweep', kind: 'enemy', cost: 3, range: 1, mult: 1.0, once: true, desc: 'Kicks the legs out from under an adjacent enemy (no counter): it lands flat and skips its next turn. Once per turn.' }
  },
  bondCaptain: {
    name: 'Guard Captain', element: 'Neutral', human: true, hp: 92, atk: 25, def: 15, move: 2, range: 1, crit: 0.05, model: 'bondCaptain', coat: 0x6a2430, hat: 0x4a1820, unitClass: 'melee',
    role: 'Guard', trait: 'Human (Neutral). Works for whoever paid last.'
  },
  bondBrute: {
    name: 'Office Brute', element: 'Neutral', human: true, hp: 96, atk: 26, def: 12, move: 2, range: 1, crit: 0.05, model: 'bondBrute', coat: 0x4a3a30, hat: 0x2a2020, unitClass: 'melee',
    role: 'Guard', trait: 'Human (Neutral). Big hands, small job.'
  },
  bondLookout: {
    name: 'Office Lookout', element: 'Neutral', human: true, hp: 64, atk: 21, def: 10, move: 3, range: 2, crit: 0.05, model: 'bondLookout', coat: 0x3a3a30, hat: 0x20201a, unitClass: 'melee',
    role: 'Guard', trait: 'Human (Neutral). Sells every name he hears. Throws things from 2 tiles away.'
  }
};
