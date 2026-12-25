// Seraphina hunts London Beak (v2.147): her story chapter with her hardest fight. Data only: every word, the place, the
// squad, the fight and ALL its difficulty numbers are in this file.
//
// Justin's design: search for clues, lay traps until you find him, then the boss fight, "Elden Ring hard", no help. He is
// "literally just a maniac by night, maybe a normal dude in the day". That is all there is about him, so nothing here gives
// him a real name, a reason or a past.
// Claude's picks, not confirmed: it plays in the South, well-placed traps work in the fight too, who fights beside Sera, he
// is caught alive, every line of dialogue.
//
// How a trap spot works: the three clues each name one place he walks (GOOD_TRAPS). A trap laid there is a snare on the
// board; one laid anywhere else catches nothing. Traps can be moved until he is beaten.
import { SOUTH } from './southZone.js';
import { LAST_CALL, RED_ARC, RAGE } from './rage.js';

// "Maybe a normal dude in the day": false takes the polite man in the market, and every line about him, out of the story.
export const DAY = { on: true };

// Every difficulty number of the fight. To ease it: less `hp`, then less `ap`, then a weaker `tell`.
// Check with: node tools/story-sim.mjs 300 beak   (the computer plays your side; TRAPS=0 = no trap was laid well)
export const BEAK = {
  hp: 430, atk: 30, def: 15, move: 4, crit: 0.1,
  ap: 7, playerAp: 7,
  rage: { below: 0.5, ap: 2, zerk: true },        // under half health the hat comes off for good
  tell: { first: 2, every: 2, dmg: 58 },           // "Just Perfect": rounds 2, 4, 6...
  snare: { dmg: 40 }                               // and his turn is over
};

export const GOOD_TRAPS = { 't-arch': [2, 4], 't-bridge': [8, 5], 't-yard': [5, 5] };   // spot in the town -> tile on the board
const TRAPS = [
  ['t-arch', 5, 6.6, 'UNDER THE ARCH'], ['t-bridge', 20, 13, 'NORTH BRIDGE'], ['t-yard', 24.5, 12, 'COAL YARD GATE'],
  ['t-market', 13.5, 10.4, 'MARKET, UNDER THE LAMP'], ['t-station', 20, 22, 'STATION BRIDGE'], ['t-platform', 30, 22, 'RAILWAY PLATFORM']
];
export const TRAP_SPOTS = TRAPS.map(([id]) => id);

const NIGHT = 'seen:bh-dusk', WON = 'won:beak', by = (id, more) => ({ ...SOUTH.npcs.find((n) => n.id === id), ...more });
export const HUNT_ZONE = {
  ...SOUTH, id: 'southHunt', tester: false, name: 'The South', dusk: NIGHT, walker: 'cmd:seraphina',
  travel: undefined, trader: null, exits: [], caches: [], scenes: {}, labels: [],
  // At night he is out there: always near one of the three places the clues name.
  watcher: { ...SOUTH.watcher, spots: [[5, 6.1], [23, 12.5], [16.6, 12.6]], when: NIGHT, until: 'seen:bh-bait' },
  encounters: [{ id: 'beak', type: 'beakBoss', x: 5, z: 7.6, name: 'London Beak', human: true, team: [], gold: 0, blurb: 'He thinks you are alone.', when: 'seen:bh-bait', until: WON }],
  spots: [
    { id: 'clue-lamp', x: 7.5, z: 9.5, r: 1.6, act: 'SEARCH', sub: 'THE BROKEN LAMP', glint: true, until: 'seen:bh-lamp' },
    { id: 'clue-prints', x: 17.5, z: 11.6, r: 1.5, act: 'SEARCH', sub: 'BY THE CANAL', glint: true, until: 'seen:bh-prints' },
    { id: 'clue-coal', x: 29, z: 13, r: 1.5, act: 'SEARCH', sub: 'IN THE COAL', glint: true, until: 'seen:bh-coal' },
    ...TRAPS.flatMap(([id, x, z, sub]) => [
      { id, x, z, r: 1.6, act: 'LAY TRAP', sub, glint: true, when: NIGHT, until: ['trap:' + id, WON] },
      { id: id + '-up', x, z, r: 1.6, act: 'PICK UP TRAP', sub, snare: true, when: 'trap:' + id, until: WON }
    ]),
    { id: 'lamp', x: 10.5, z: 19.5, r: 1.7, act: 'PUT OUT THE LAMP', sub: 'AND WAIT', glint: true, when: NIGHT, until: 'seen:bh-bait' }
  ],
  npcs: [
    by('s-washer', { until: NIGHT }), by('s-coalman', { until: NIGHT }), by('s-constable', { until: NIGHT }),
    by('s-cart', { until: NIGHT, lines: ['Coal for the mill, sacks for the market.', 'The horse won’t go down that alley. Smart horse.'] }),
    by('s-boss', { until: NIGHT }),
    by('s-matchgirl', { until: NIGHT, lines: ['Matches, a penny a box!', 'I’m going straight home after this. Promise.'] }),
    ...(DAY.on ? [{ id: 'gent', x: 15, z: 13, coat: 0x3a4038, hat: 0x5a5046, until: NIGHT, lines: ['Good morning, miss. Mind the step there.', 'Terrible smoke today. You get used to it.', 'I never stay out late. You shouldn’t either.'] }] : []),
    { id: 'n-coalman', art: 'ldnCoalman', scale: 0.92, x: 9, z: 20, when: NIGHT, lines: ['I’ll be in the doorway. Shout and I’m there.', 'Fourteen hours of coal. I can hold one man.'] },
    { id: 'n-constable', art: 'ldnConstable', scale: 0.92, x: 12, z: 20, when: NIGHT, lines: ['Three traps. Put them where he walks, not where it’s handy.', 'Whistle’s ready.'] }
  ]
};

const FACE = 'assets/sprites/';
export const HUNT_SPEAKERS = {
  huntSera: { name: 'Seraphina', color: '#ffb0a0', img: 'assets/avatars/seraphina.webp' },
  huntWasher: { name: 'Washerwoman', color: '#d8d0c0', img: FACE + 'ldnWasher.png' },
  huntCoalman: { name: 'Coalman', color: '#d8b890', img: FACE + 'ldnCoalman.png' },
  huntConstable: { name: 'Constable', color: '#a8c0e8', img: FACE + 'ldnConstable.png' },
  huntBeak: { name: 'London Beak', color: '#ff6a5a', img: FACE + 'londonBeak.png' }
};

const ARCH = { x: 5, z: 7 }, BRIDGE = { x: 20, z: 13 }, YARD = { x: 25, z: 12 }, LAMP = { x: 10.5, z: 19 };
const S = (text, more) => ({ who: 'huntSera', text, ...more }), L = (text, more) => ({ who: 'lucien', text, ...more }), N = (text, more) => ({ who: 'narrator', text, ...more });
const snap = (id, name, focus) => [N('CLICK. ' + name + '.', { focus, when: 'trap:' + id }), N(name + ': only his footsteps. No trap there.', { focus, until: 'trap:' + id })];
export const HUNT_SCENES = {
  'bh-arrive': [
    N('The South. Seraphina steps off the morning train with a sword, a case full of Therma’s gadgets, and one nervous nurse.', { focus: null }),
    L('Four people this month. All of them on their way home, alone. Nobody even wrote it down.'),
    S('Then we write it down. And then we stop him.'),
    L('You say that like it’s a shopping list.'),
    S('Ask around first. Somebody always saw something.', { focus: { x: 12, z: 13 } })
  ],
  'bh-washer': [
    { who: 'huntWasher', text: 'Tall hat. A mask like a crow. He stands so still you take him for a post.' },
    { who: 'huntWasher', text: 'He never touched me. I had my sister with me. It’s always the ones on their own.' },
    S('He waits until nobody would come.')
  ],
  'bh-coalman': [
    { who: 'huntCoalman', text: 'My mate Tom cut through the dark way to save five minutes. That was a Tuesday.' },
    { who: 'huntCoalman', text: 'If you’re going after that thing, I’m coming. I can’t fight. But I can stand in front of somebody.' },
    L('That is most of fighting, honestly.')
  ],
  'bh-constable': [
    { who: 'huntConstable', text: 'My captain says there’s no case. No families complaining, no case.' },
    S('Nobody complained because nobody asked them.'),
    { who: 'huntConstable', text: '…I’m off duty at six. I’ll bring the whistle.' }
  ],
  'bh-lamp': [
    N('The lamp by the arch is broken. The glass lies on the inside: somebody reached up and pushed it in.', { focus: ARCH }),
    S('Every lamp on this street works except this one. He made himself a dark spot under the arch.'),
    L('So he waits under the arch. Lovely. I hate it.')
  ],
  'bh-prints': [
    N('Muddy boot prints, long steps, always the same way: over the north bridge.', { focus: BRIDGE }),
    S('There are two bridges. He only ever takes this one.'),
    L('The other one has the constable’s lamp on it. He doesn’t like being looked at.')
  ],
  'bh-coal': [
    N('A clean square on the coal heap, where somebody sat for a long time. The prints lead out through the yard gate.', { focus: YARD }),
    S('Coal dust under the lamp, coal dust on the bridge. He starts here, and he goes out by the gate.'),
    L('Gate, north bridge, arch. That’s his walk. Every night the same one.')
  ],
  'bh-dusk': [
    N('Six o’clock. The mill whistle blows, and one door after another is bolted.', { focus: { x: 12, z: 14 } }),
    ...(DAY.on ? [N('The polite man from the market tips his hat to Lucien and hurries home before dark.', { focus: { x: 15, z: 13 } })] : []),
    S('Therma gave us three snares. Step on one and it holds you for a few seconds. That’s all we need.'),
    L('Three traps, and he has a whole town to walk around in.'),
    S('He has one walk, Lucy. You said it yourself.')
  ],
  'bh-bait': [
    N('The lamp goes out. Seraphina stands in the dark by herself and hums, a little too loud.', { focus: LAMP }),
    ...snap('t-yard', 'The coal yard gate', YARD), ...snap('t-bridge', 'The north bridge', BRIDGE), ...snap('t-arch', 'The arch', ARCH),
    { who: 'huntBeak', text: 'All alone.', focus: ARCH, quake: 0.3 },
    { who: 'huntBeak', text: 'You’re perfect… just perfect.' },
    S('Look again.', { focus: ARCH }),
    L('Sera! He goes for whoever stands alone! Stay close together, or make him jump where WE want him!')
  ],
  'bh-dawn': [
    N('It takes all of them to hold him down. Then, all at once, he stops.', { focus: ARCH }),
    S('Take the mask off.'),
    ...(DAY.on ? [
      N('Under the beak is an ordinary face. The polite man from the market.'),
      { who: 'huntWasher', text: 'He says good morning to me. Every single day.' },
      L('He told me to mind the step.')
    ] : [N('Under the beak is an ordinary face. Nobody here has ever looked at it twice.'), L('I thought he would look like… something.')]),
    { who: 'huntConstable', text: 'I’m writing it down. All four of them. By name.' },
    N('The sun comes up behind the smoke. One by one, the doors open.', { focus: { x: 12, z: 14 } }),
    S('Breakfast, Lucy?'),
    L('Breakfast. And then I’m sleeping for a week.')
  ]
};

export const HUNT_MISSION = {
  id: 'beakHunt', zone: 'southHunt', name: 'The Night Walk', base: 'seraphina', party: ['lucien'], chapter: true,
  art: ['lucien', 'londonBeak', 'beakBoss', 'huntSeraphina', 'huntLucien', 'huntCoalman', 'huntConstable', 'ldnCoalman', 'ldnConstable', 'ldnWasher', 'ldnBoss', 'ldnMatchgirl', 'southCart', 'southHat'],
  coda: 'That evening the lamps in the South are lit early. For once nobody walks home alone.',
  steps: [
    { k: 'scene', id: 'bh-arrive' },
    { k: 'gather', npcs: { 's-washer': 'bh-washer', 's-coalman': 'bh-coalman', 's-constable': 'bh-constable' }, goal: 'Ask who has seen him' },
    { k: 'search', spots: { 'clue-lamp': 'bh-lamp', 'clue-prints': 'bh-prints', 'clue-coal': 'bh-coal' }, goal: 'Find out where he walks' },
    { k: 'scene', id: 'bh-dusk' },
    { k: 'traps', id: 'bh-traps', n: 3, spots: TRAP_SPOTS, goal: 'Lay traps where he walks' },
    { k: 'spot', spot: 'lamp', scene: 'bh-bait', goal: 'Put out the lamp and wait for him' },
    { k: 'battle', fight: 'beak', auto: true, goal: 'Face London Beak' },
    { k: 'scene', id: 'bh-dawn' }
  ]
};

export const HUNT_BATTLE = {
  id: 'beak', name: 'Just Perfect', theme: 'south', arenaName: 'Under the Arch', night: true, cmd: 'hero', slots: 5, ap: { player: BEAK.playerAp, enemy: BEAK.ap }, lead: 'huntSeraphina',
  lend: ['huntLucien', 'huntCoalman', 'huntConstable'], fit: [], pick: ['huntLucien', 'huntCoalman', 'huntConstable'], music: 'stage5',
  enemy: ['beakBoss'], noSymbol: ['enemy'],
  goalText: 'Beat him. He jumps on whoever stands alone.', chip: 'BEAT LONDON BEAK', win: 'He is down, and he is breathing. The rest is up to the morning.',
  goal: {
    kind: 'beat', who: 'beakBoss', key: false, rage: BEAK.rage, snare: BEAK.snare, snares: Object.values(GOOD_TRAPS),
    tell: { first: BEAK.tell.first, every: BEAK.tell.every, attacks: [{ kind: 'prey', name: 'Just Perfect', dmg: BEAK.tell.dmg, hint: 'He jumps on whoever stands most alone. Step off the purple, and leave him a trap', chip: 'JUST PERFECT · OFF THE PURPLE' }] }
  },
  rows: [
    'P..C..C..P',
    '..........',
    '..P....C..',
    'C.....P...',
    '....C.....',
    '..C....P..',
    '.P....C...',
    '..........',
    'C..C...P..',
    '.....C....'
  ],
  places: { player: [[4, 8], [4, 6], [5, 8], [3, 7], [5, 7]], enemy: [[5, 1]] }
};
// The traps you laid well are on the board. `has` = this mission's flags. so = what storyBattle returns.
export function layTraps(so, has) {
  so.story.goal = { ...so.story.goal, snares: Object.entries(GOOD_TRAPS).filter(([id]) => has('trap:' + id)).map(([, t]) => t) };
  return so;
}

export const HUNT_UNITS = {
  // The boss version of London Beak: the same rules (rage.js), more of everything.
  beakBoss: {
    name: 'London Beak', element: 'Neutral', human: true, hp: BEAK.hp, atk: BEAK.atk, def: BEAK.def, move: BEAK.move, range: 1, crit: BEAK.crit, movement: 'stride', model: 'londonBeak', modelAs: 'londonBeak',
    coat: 0x2c2a26, hat: 0x141210, unitClass: 'melee', rage: true, actions: Infinity, role: 'Boss',
    trait: `Human (Neutral). Every second round he picks whoever stands most alone and jumps on them: the ground lights up a whole turn before. He doesn't see your traps. Rage: full after ${RAGE.full} rounds without a knockout, then he snaps. Below half HP the hat comes off for good.`,
    ability: LAST_CALL, zerkAbility: RED_ARC
  },
  // Grown Seraphina as a piece on the board. Stand-in art: her commander picture.
  huntSeraphina: {
    name: 'Seraphina', element: 'Neutral', human: true, squadCost: 2, hp: 128, atk: 30, def: 18, move: 4, range: 1, crit: 0.14, movement: 'stride', model: 'huntSeraphina', cmdBody: 'seraphina', coat: 0xe8e0d0, hat: 0xe8c04a, unitClass: 'melee',
    role: 'Assassin', trait: 'Human (Neutral). A world freer now, with Therma\'s gadgets in her case. In and out before he turns around.',
    ability: { id: 'hitRun', name: 'One Clean Stroke', kind: 'enemy', cost: 3, range: 1, mult: 1.15, desc: 'Cuts an adjacent enemy for 1.15× damage (no counter, no Pile-On), then her next move this turn is free.' }
  },
  huntLucien: {
    name: 'Lucien', element: 'Neutral', human: true, hp: 94, atk: 18, def: 14, move: 3, range: 1, crit: 0.05, model: 'lucien', modelAs: 'lucien', coat: 0xf0ece0, hat: 0x17171c, unitClass: 'melee',
    role: 'Healer', trait: 'Human (Neutral). Half painter, half nurse. Still scared, still here.',
    ability: { id: 'offering', name: 'Steady Hands', kind: 'ally', cost: 1, range: 1, heal: 22, desc: 'Heals an adjacent ally 22 HP and clears stun, freeze, burn, Mark and Spotted.' }
  },
  huntCoalman: {
    name: 'Coalman', element: 'Neutral', human: true, hp: 148, atk: 22, def: 22, move: 2, range: 1, crit: 0.05, model: 'ldnCoalman', coat: 0x4a4036, hat: 0x2a2622, unitClass: 'defender',
    role: 'Tank', trait: 'Human (Neutral). Can\'t fight. Can stand in front of somebody. Slow.',
    ability: { id: 'holdLine', name: 'Stand in Front', kind: 'self', cost: 2, cut: 0.3, desc: 'Plants his feet until your next turn: he can\'t move, and allies next to him take 30% less damage.' }
  },
  huntConstable: {
    name: 'Constable', element: 'Neutral', human: true, hp: 104, atk: 23, def: 17, move: 3, range: 1, crit: 0.06, model: 'ldnConstable', coat: 0x26304e, hat: 0x1a2038, unitClass: 'melee',
    role: 'Spotter', trait: 'Human (Neutral). Off duty since six. The one constable the goons couldn\'t buy.',
    ability: { id: 'mark', name: 'Lantern Mark', kind: 'enemy', cost: 2, range: 4, dmgMult: 1.25, turns: 2, desc: 'Holds a lantern on an enemy in range: it takes +25% damage from every attack and ability for 2 turns.' }
  }
};
