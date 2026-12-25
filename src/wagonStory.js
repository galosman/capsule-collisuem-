// CLEO'S PROLOGUE, "One Carpet, No Questions" (v2.146): every word of it. Justin's idea (2026-12-25): her brother secretly
// carries her into the Quota Black Market rolled up in a carpet, on a wagon, super nervous and trying to hide it, all the
// way to the Bond Table, the booth that is locked in the walkable market. PLACEHOLDER WRITING by Claude, made to be replaced.
//
// How to edit: change only the text between the quote marks. An apostrophe inside a text is written \' .
//   who    who speaks: bro (her brother, no name yet), carpet (Cleo while she is rolled up), cleoH (Cleo in the white hood),
//          host, gate, buyer, noble, lookout, teller (an old woman), narrator (no picture)
//   act    'unroll' = the carpet leaves his shoulder, rolls over the floor and she stands up out of it
//   focus  where the camera looks: a cell of the map, or null = the player
//   bumps  instead of text: [no bump, exactly one, more], {n} = how often you ran her into things on the way
// Words over their heads while you walk: BANTER (when you pass a place), BUMPS (when the wagon hits something), IDLE (when
// you stand still), DASH (while you run). ['bro' or 'carpet', 'text'].
// Never told in here (Justin): how the bond ends. The scene at the table may only make you a little uneasy.
//
// Art still missing, all of it stands in for Justin's: assets/sprites/cleoBrother.png (a recoloured errand boy), cleoHood
// (manifest: borrows Cleo's own drawing), the wagon and the carpet (boxes and rolls in wagonPlay.js). Same file name = in the game.
import { MARKET } from './blackMarket.js';

export const WAGON_SPEAKERS = {
  bro: { name: 'Brother', color: '#a8c0d8', img: 'assets/portraits/cleoBrother.jpg' },
  carpet: { name: 'The Carpet', color: '#ffcf6b', img: 'assets/portraits/carpet.svg' },
  cleoH: { name: 'Cleo', color: '#ffcf6b', img: 'assets/portraits/cleoHood.jpg' },
  host: { name: 'The Host', color: '#8fe3ea', img: 'assets/portraits/marketHost.jpg' },
  gate: { name: 'Red Cloak Guard', color: '#ff9a8a', img: 'assets/sprites/mkRedCloak.png' },
  buyer: { name: 'Watch Dealer', color: '#d8c8a0', img: 'assets/sprites/mkDealer.png' },
  noble: { name: 'Council Noble', color: '#c8b0e8', img: 'assets/sprites/mkNoble.png' },
  lookout: { name: 'Lookout', color: '#b8c8a0', img: 'assets/sprites/mkLookout.png' },
  teller: { name: 'The Teller', color: '#d8c8a0', img: 'assets/sprites/grandmother.png' }
};

const LIFT = { x: 7.5, z: 21.5 }, GATE = { x: 5, z: 16.5 }, STALL = { x: 11.5, z: 5.5 }, BAR = { x: 28.5, z: 5 }, BRIDGE = { x: 24.8, z: 7 }, OFFICE = { x: 28.5, z: 21 }, TABLE = { x: 29.5, z: 21.8 };
export const WAGON_SCENES = {
  // 1. Off the cage lift.
  'wag-lift': [
    { who: 'narrator', text: 'The Quota Black Market, under the Middle City. The cage lift stops. One delivery, one squeaky wagon.', focus: LIFT },
    { who: 'host', text: 'Everyone comes down here in the end. Buying or selling tonight?', focus: LIFT },
    { who: 'bro', text: 'Carpets! Delivering. Carpets. That\'s all it is. It\'s carpets.' },
    { who: 'host', text: '…I asked if you were buying.' },
    { who: 'bro', text: 'Ha! No. Good one. I\'m relaxed. This is a relaxed evening for me.' },
    { who: 'carpet', text: 'Stop talking.' },
    { who: 'bro', text: '*cough* That\'s the wheel.' },
    { who: 'host', text: 'Your wheel has a lovely voice.' },
    { who: 'bro', text: 'You said you\'d be quiet in there!', focus: null },
    { who: 'carpet', text: 'I said I would be royal. If they see who is coming, the price triples before I sit down. So tonight I am a rug.' },
    { who: 'carpet', text: 'The Bond Table. Far end of the market. Pull. Not too fast. A carpet has dignity.' }
  ],
  // 2. The guard on the west walkway.
  'wag-guard': [
    { who: 'gate', text: 'Hold it. What\'s in the carpet?', focus: GATE },
    { who: 'bro', text: '…Carpet.' },
    { who: 'gate', text: 'IN the carpet.' },
    { who: 'bro', text: 'More carpet. It\'s rolled up. That\'s how they, uh. That\'s how carpets work.' },
    { who: 'gate', text: 'You\'re sweating.' },
    { who: 'bro', text: 'It\'s a wool thing.' },
    { who: 'carpet', text: 'LUXURY carpet.' },
    { who: 'gate', text: 'Did that carpet just say luxury?' },
    { who: 'bro', text: 'I did. That was me. High voice. I do that when I\'m proud. Of a carpet.' },
    { who: 'gate', text: 'The Council closed the short way tonight. Go round, past the watch dealers. And stop doing the voice.' },
    { who: 'bro', text: 'Yes, sir. Stopping the voice, sir.' },
    { who: 'carpet', text: 'You were magnificent.', focus: null },
    { who: 'bro', text: 'Really?' },
    { who: 'carpet', text: 'No.' }
  ],
  // 3. Somebody wants to buy the carpet she is in.
  'wag-buyer': [
    { who: 'buyer', text: 'Oh, that\'s a nice weave. How much for the big one?', focus: STALL },
    { who: 'bro', text: 'Not for sale. It\'s sold. It\'s a gift. It was my grandmother\'s.' },
    { who: 'buyer', text: 'Six hours. Clean ones, blue face.' },
    { who: 'carpet', text: 'SIX?' },
    { who: 'buyer', text: '…Nine?' },
    { who: 'carpet', text: 'NINE?' },
    { who: 'bro', text: 'It\'s voice activated. Very new. From the West.' },
    { who: 'buyer', text: 'Twelve hours. And my good watch.' },
    { who: 'bro', text: 'Huh. Twelve is actually…' },
    { who: 'carpet', text: 'Brother.' },
    { who: 'bro', text: 'NOT FOR SALE. Lovely stall. Good night.' },
    { who: 'carpet', text: 'You were thinking about it.', focus: null },
    { who: 'bro', text: 'I was being polite!' }
  ],
  // 4. The man from the Council needs a seat.
  'wag-noble': [
    { who: 'noble', text: 'At last. Somewhere to sit.', focus: BAR },
    { who: 'narrator', text: 'The gentleman from the Council sits down. On the carpet.' },
    { who: 'bro', text: 'Sir! Sir. Please don\'t. It\'s wet.' },
    { who: 'noble', text: 'Wet?' },
    { who: 'bro', text: 'Haunted. It\'s wet and haunted.' },
    { who: 'noble', text: 'Firm, though. And warm. The West can still make a rug. Pity about everything else over there.' },
    { who: 'narrator', text: 'The carpet goes very quiet. That is worse than when it talks.' },
    { who: 'noble', text: 'Kings of sand. Somebody should tell them nobody is listening. Well. Off you go, delivery boy.' },
    { who: 'bro', text: '…He\'s gone. Are you okay in there?', focus: null },
    { who: 'carpet', text: 'Describe his boots.' },
    { who: 'bro', text: 'Why?' },
    { who: 'carpet', text: 'So I know them again. One day he will stand up when I walk in. Now pull.' }
  ],
  // 5. The wheel.
  'wag-wheel': [
    { who: 'narrator', text: 'The wheel has squeaked since the lift. Now it stops squeaking. It comes off.', focus: BRIDGE },
    { who: 'carpet', text: 'OW!' },
    { who: 'lookout', text: 'Who said ow?', focus: { x: 26, z: 5.5 } },
    { who: 'bro', text: 'Me. Ow. My foot. Classic foot.', focus: BRIDGE },
    { who: 'lookout', text: 'That came out of the carpet.' },
    { who: 'bro', text: 'It\'s a very old carpet. It has joints.' },
    { who: 'lookout', text: 'Unroll it.' },
    { who: 'carpet', text: 'Brother. Pick me up.' },
    { who: 'bro', text: 'And then?' },
    { who: 'carpet', text: 'RUN!' }
  ],
  // 6. The bond office, out of breath, the carpet on his shoulder.
  'wag-office': [
    { who: 'bro', text: 'We made it. Nobody saw us. I was so calm.', focus: OFFICE },
    { who: 'teller', text: 'Delivery\'s round the back, boy. What is that?', focus: TABLE },
    { who: 'bro', text: '…Carpet.' },
    { who: 'narrator', text: 'The carpet rolls off his shoulder, across the floor, and stops at the teller\'s feet. Then it unrolls itself.', act: 'unroll' }
  ],
  // 7. JUSTIN'S SCENE (2026-12-25): Justin's words, only the spelling is cleaned up. Lines marked PLACEHOLDER are Claude's: the
  // deal still has no words from Justin. What the teller has against Cleo's family is not explained yet, so never explain it.
  'wag-out': [
    { who: 'teller', text: 'CLEO. I ought to have you…', focus: TABLE },
    { who: 'cleoH', text: 'Shut it. This isn\'t about my family\'s past with you, scum.' },
    { who: 'teller', text: 'Royal slop, ending up here. How prestigious.' },
    { who: 'cleoH', text: 'You\'re going to make a deal with me. You won\'t resist.' },
    // The deal, PLACEHOLDER lines around Justin's facts: the life orb sits in her staff, it is family tradition, she had it before she
    // came here. It carries the power of every generation and grows with each one, and she will do anything to speed that up.
    { who: 'cleoH', text: 'The life orb in this staff. Every generation of my family left its power in it. Every bloodline makes it stronger.', show: 'orb' },
    { who: 'teller', text: 'I know what it is, girl. So wait your turn, like all of them did.', show: 'orb' },
    { who: 'cleoH', text: 'I don\'t wait. One Quota, two names on it, mine and my brother\'s. Two lives feeding it at once.', show: 'orb' },
    { who: 'teller', text: 'A split bond. So what one of you takes, the other one pays for.' },   // PLACEHOLDER
    { who: 'teller', text: 'It\'ll cost you more than what you think.' },
    { who: 'cleoH', text: 'I know what it takes, hag. My brother will lay his life for Khemet, and so will I.' },
    { who: 'narrator', text: 'Her brother looks on. Nobody asked him.' },   // PLACEHOLDER (Justin: "brother looks on nervously")
    { who: 'bro', text: '(whispering) Cleo, this is safe, right?' }
  ],
  // 8. She never answers him: the guards are here. (Claude's idea, so the fight has a place.)
  'wag-guards': [
    { who: 'gate', text: 'THERE! That\'s the carpet!', focus: OFFICE },
    { who: 'bro', text: 'You were supposed to stay IN the carpet!' },
    { who: 'cleoH', text: 'I came out exactly when I meant to. This was the plan.' },
    { who: 'bro', text: 'Was it?' },
    { who: 'cleoH', text: 'It is now.' }
  ],
  // 9. Signing. Here it stops being funny. All PLACEHOLDER.
  'wag-bond': [
    { who: 'teller', text: 'You broke my guards.', focus: TABLE },
    { who: 'cleoH', text: 'Take it out of the price. Where do we sign?' },
    { who: 'narrator', text: 'He signs first. His hand shakes, so he holds it still with the other one. She signs without reading the page.' },
    { who: 'narrator', text: 'Two watches on one cord wake up. One red. One blue.' },
    { who: 'cleoH', text: 'Oh. …Oh, that\'s warm. One minute. I only want to see what it does.' },
    { who: 'narrator', text: 'Her numbers climb. Just a little.' },
    { who: 'bro', text: 'Ha. Bit dizzy. It\'s the running. I\'m fine.' },
    { who: 'cleoH', text: 'See? He\'s fine.' },
    { who: 'bro', text: 'Can we walk home? Next to each other, I mean. No carpet.' },
    { who: 'cleoH', bumps: ['No carpet. Not one bump, by the way. I didn\'t know you had that in you.', 'No carpet. One bump. I counted.', 'No carpet. {n} bumps. I counted every one of them with my head.'] },
    { who: 'bro', text: 'I was terrified.' },
    { who: 'cleoH', text: 'I know. I could feel the wagon shaking.' }
  ]
};

/* ------------------------------ on the way ------------------------------ */
// `at` = the cell that sets it off, `r` = how close. Each plays once per visit, line by line.
export const BANTER = [
  { at: [5, 13], r: 1.6, lines: [['bro', '♪ hm hm hmmm ♪'], ['carpet', 'Are you WHISTLING?'], ['bro', 'Casual people whistle.'], ['carpet', 'Nobody has ever been less casual.']] },
  { at: [4, 8.5], r: 1.6, lines: [['carpet', 'What do you see?'], ['bro', 'People selling their weekends.'], ['carpet', 'How many?'], ['bro', 'All of them, I think.']] },
  { at: [16, 5.5], r: 1.6, lines: [['carpet', 'Is anybody following us?'], ['bro', 'No. Maybe. Don\'t look!'], ['carpet', 'I am in a CARPET.']] },
  { at: [21.5, 5.5], r: 1.4, lines: [['carpet', 'It smells of fish.'], ['bro', 'That\'s me. I\'m nervous.'], ['bro', 'I\'m not nervous.']] }
];
// By how often it has happened; after the last one they start over from the third. The brother answers every other time.
export const BUMPS = ['Ow!', 'Two. I\'m counting.', 'Three! Are you AIMING?', 'Four. Was that a person?', 'This head is for a crown!', 'I am writing a law about this.', 'You did that one on purpose.'];
export const SORRY = ['Sorry!', 'Sorry sorry sorry.', 'The floor did it.', 'It\'s the wheel!'];
export const IDLE = [['carpet', 'Why did we stop?'], ['bro', '(Stand normally. How do people stand?)'], ['carpet', 'Are you lost? Say no.'], ['bro', 'No.'], ['carpet', 'I can HEAR you sweating.'], ['bro', '(Nobody is looking. Everybody is looking.)']];
export const DASH = [['carpet', 'LEFT!'], ['bro', 'You can\'t see anything!'], ['carpet', 'I can HEAR left!'], ['bro', 'Carpet! Coming through! Normal carpet!'], ['carpet', 'Faster!'], ['bro', 'What do you EAT?'], ['carpet', 'I will remember that.']];

/* ------------------------------ the place ------------------------------ */
// The same market after hours. The short way south is closed, so you pull her past the dealers, the bar and the ring.

export const WAGON_ZONE = {
  ...MARKET, id: 'marketWagon', tester: undefined, travel: undefined, trader: null, encounters: [{ id: 'bondguards', type: 'bondCaptain', x: 28.5, z: 23.4, name: 'Bond Office Guards', human: true, team: [], gold: 0, blurb: 'They want to see the carpet.', when: 'seen:wag-out', looks: { bondCaptain: { art: 'mkRedCloak', name: 'Guard Captain' } } }],
  caches: [], preview: undefined, scenes: undefined, spots: [], exits: [], menuSub: 'STORY · CLEO\'S PROLOGUE', walker: 'cleoBrother',
  spawn: { x: 7.5, z: 22.7, face: Math.PI },
  cells: [...MARKET.cells,
    [3, 16, 'x'], [4, 16, 'x'], [6, 16, 'x'], // the guard's barrier, `doors` moves it aside
    [13, 20, 'x'], [13, 21, 'x'], [13, 22, 'x'], [29, 14, 'x'], [30, 14, 'x']  // the short way and the lookout's stairs are shut
  ],
  doors: [{ when: 'seen:wag-guard', cells: [[4, 16, '.'], [6, 16, '.']] }],
  // what wagonPlay.js needs; zoneView() switches it on and off by these flags
  wagon: { until: 'seen:wag-wheel', pace: 0.78, jolts: [[5, 11.5], [9.5, 6.5], [19.2, 5], [26.5, 5.5]] },
  carry: { when: 'seen:wag-wheel', until: 'seen:wag-office', wreck: [25.3, 6.9] },
  rug: { when: 'seen:wag-office', at: [28.5, 20.6] },   // where it ends up, unrolled
  npcs: [
    { id: 'host', x: 7, z: 18, coat: 0x1a1c24, lines: ['Mind the gap between the decks. It\'s a long one.', 'Your wheel needs oil. Or a throat sweet.'] },
    { id: 'gate', art: 'mkRedCloak', x: 5, z: 16, coat: 0x6a2430, hat: 0x4a1820, lines: ['Nobody rolls past me without a look.'], until: 'seen:wag-guard' },
    { id: 'gate2', art: 'mkRedCloak', x: 3, z: 17, coat: 0x6a2430, hat: 0x4a1820, lines: ['Move along. No voices.'], when: 'seen:wag-guard' },
    { id: 'shut', art: 'mkBrute', x: 12, z: 21, coat: 0x4a3a30, lines: ['Closed tonight. Council guests. Go round.', 'Round. As in, not here.'] },
    { id: 'buyer', art: 'mkDealer', x: 11, z: 5, coat: 0x4a3a2c, hat: 0x1c1814, lines: ['Twelve hours is a good price. Think about it.'] },
    { id: 'vial', art: 'mkVial', x: 2, z: 12, coat: 0x4a3a4c, lines: ['Bottled hours. Yesterday\'s are cheaper.'] },
    { id: 'pleader', art: 'mkPleader', x: 2, z: 17, coat: 0x5a5046, lines: ['I only sold a Tuesday. Then I sold the rest.'] },
    { id: 'noble', art: 'mkNoble', x: 28, z: 5, coat: 0x2a2438, hat: 0x1c1828, lines: ['Not a word to the Council.', 'I am never here.'] },
    { id: 'barkeep', x: 25, z: 2, coat: 0x5a3a2a, lines: ['We don\'t serve carpets.'] },
    { id: 'lookout', art: 'mkLookout', x: 26, z: 4, coat: 0x3a3a30, lines: ['I hear everything from here.', 'Funny squeak, that.'], until: 'seen:wag-wheel' },
    { id: 'teller', art: 'bondTeller', x: 28, z: 22, coat: 0x4a4038, hat: 0x2a2420, lines: ['Sign or leave.'] },
    { id: 'cleoIn', art: 'cleoHood', x: 28, z: 20, coat: 0xf0ece0, hat: 0xf0ece0, lines: ['Next to me.'], when: 'seen:wag-office' }
  ],
  labels: [{ text: 'BOND TABLE', x: 29.5, z: 22, y: 2.6, until: 'seen:wag-dash' }]
};

/* ------------------------------ the order ------------------------------ */
export const WAGON_MISSION = {
  rug: WAGON_ZONE.rug.at,
  id: 'cleo', zone: 'marketWagon', name: 'One Carpet, No Questions', base: 'cleo', party: [], then: 'market', thenAt: [27.5, 22.8, Math.PI], thenNote: '<b>THE QUOTA BLACK MARKET</b><br>The guards on the lifts will not forget the carpet.',
  art: ['cleoBrother', 'bondTeller', 'mkRedCloak', 'mkBrute', 'mkDealer', 'mkVial', 'mkPleader', 'mkNoble', 'mkLookout', 'bondCaptain', 'bondBrute', 'bondLookout'],
  coda: 'She kept the carpet. He kept the broken wheel. “Best night we ever had,” he used to say.',
  steps: [
    { k: 'scene', id: 'wag-lift' },
    { k: 'talk', npc: 'gate', scene: 'wag-guard', goal: 'Pull the wagon to the guard. Act normal.' },
    { k: 'talk', npc: 'buyer', scene: 'wag-buyer', goal: 'Go round, past the watch dealers' },
    { k: 'talk', npc: 'noble', scene: 'wag-noble', goal: 'Cross the bar. Don\'t talk to anybody. Oh no.' },
    { k: 'walk', id: 'wag-bridge', to: [24.8, 6.6], r: 1, goal: 'Over the bridge behind the bar' },
    { k: 'scene', id: 'wag-wheel' },
    // The run. from = where a caught pair starts again, to + r = there, hunters = [drawing, x, z, seconds before they start].
    { k: 'dash', id: 'wag-dash', from: [24.8, 8.6], to: [27.2, 21.2], r: 1.3, goal: 'RUN! To the bond office!', pace: 1.02, hunt: 1.02,
      hunters: [['mkLookout', 24.5, 5.6, 0.3], ['mkRedCloak', 26.5, 5.6, 0.6], ['mkBrute', 15.5, 11.5, 0.5]] },
    { k: 'scene', id: 'wag-office' },
    { k: 'scene', id: 'wag-out' },
    { k: 'scene', id: 'wag-guards' },
    { k: 'battle', fight: 'bondguards', auto: true, goal: 'Show them what was in the carpet' },
    { k: 'scene', id: 'wag-bond' }
  ]
};

/* ------------------------------ the fight ------------------------------ */
export const WAGON_BATTLE = {
  id: 'bondguards', name: 'What Was in the Carpet', theme: 'market', arenaName: 'The Bond Office', cmd: null, slots: 2, ap: { player: 5, enemy: 4 }, lead: 'cleoHood', quiet: true, fixed: true, coach: true, music: 'stage3',
  lend: ['cleoBrother'], fit: [], pick: ['cleoBrother'], enemy: ['bondCaptain', 'bondBrute', 'bondLookout'], noSymbol: ['player', 'enemy'],
  goalText: 'Beat the three guards. Like that was the plan.', chip: 'THIS WAS THE PLAN',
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
export const WAGON_UNITS = {
  cleoHood: {
    name: 'Cleo', element: 'Neutral', human: true, hp: 118, atk: 27, def: 17, move: 3, range: 2, crit: 0.1, movement: 'stride', model: 'cleoHood', coat: 0xf0ece0, hat: 0xf0ece0, unitClass: 'melee', form: 'cleo',
    role: 'Heir of the West', trait: 'Human (Neutral). Spent the evening in a carpet and would like to talk about it. Strikes from 2 tiles away.',
    ability: { id: 'decree', name: 'Do As I Say', kind: 'ally', cost: 2, range: 3, desc: 'Points at her brother: he deals +25% damage and gets +1 move for the rest of this turn. He was going to anyway.' }
  },
  cleoBrother: {
    name: 'Brother', element: 'Neutral', human: true, hp: 124, atk: 22, def: 17, move: 3, range: 1, crit: 0.05, model: 'cleoBrother', coat: 0x2a2e36, hat: 0x1c1a1c, unitClass: 'melee',
    role: 'Delivery', trait: 'Human (Neutral). Completely calm. Not sweating at all.',
    ability: { id: 'baton', name: 'Rug Pull', kind: 'enemy', cost: 3, range: 1, mult: 1.0, once: true, desc: 'Pulls the carpet out from under an adjacent enemy (no counter): it lands flat and skips its next turn. Once per turn.' }
  },
  bondCaptain: {
    name: 'Guard Captain', element: 'Neutral', human: true, hp: 92, atk: 25, def: 15, move: 2, range: 1, crit: 0.05, model: 'bondCaptain', coat: 0x6a2430, hat: 0x4a1820, unitClass: 'melee',
    role: 'Guard', trait: 'Human (Neutral). Has been told to look inside everything.'
  },
  bondBrute: {
    name: 'Office Brute', element: 'Neutral', human: true, hp: 96, atk: 26, def: 12, move: 2, range: 1, crit: 0.05, model: 'bondBrute', coat: 0x4a3a30, hat: 0x2a2020, unitClass: 'melee',
    role: 'Guard', trait: 'Human (Neutral). Big hands, small job.'
  },
  bondLookout: {
    name: 'Office Lookout', element: 'Neutral', human: true, hp: 64, atk: 21, def: 10, move: 3, range: 2, crit: 0.05, model: 'bondLookout', coat: 0x3a3a30, hat: 0x20201a, unitClass: 'melee',
    role: 'Guard', trait: 'Human (Neutral). Heard the ow first. Throws things from 2 tiles away.'
  }
};
