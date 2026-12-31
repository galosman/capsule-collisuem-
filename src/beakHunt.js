// Seraphina hunts London Beak (v2.147): her story chapter with her hardest fight. Data only: every word, the place, the
// squad, the fight and ALL its difficulty numbers are in this file.
//
// Justin's design: search for clues, lay traps until you find him, then the boss fight, "Elden Ring hard", no help. He is
// "literally just a maniac by night". By day he blends in (Justin, 2026-12-26): he is the vegetable seller, one of the people
// you have to ask, and NOTHING may give him away before he is caught (no hint in his lines, his name or a comment on screen).
// You never fight him by day. Sera doesn't kill: she ends the fight with her art ULT (caughtPlay.js) and he is caught alive. Then
// a cutscene tells his past (Justin makes it, see BACKSTORY). Until then nothing here gives him a name, a reason or a past.
// Beside Sera: KWAME, one of Therma's four main assistants (Justin, 2026-12-27; unit id `huntGuard`), and the brother of a woman he killed, who has been doing the job of the lousy police
// here since before Sera came. Justin introduces the brother himself: no name for him or his sister in here.
// Claude's picks, not confirmed: it plays in the South, well-placed traps work in the fight too, Lucien is in the squad,
// how the brother and Kwame fight, every line of dialogue.
//
// How a trap spot works: the three clues each name one place he walks (GOOD_TRAPS). A trap laid there is a snare on the
// board; one laid anywhere else catches nothing. Traps can be moved until he is beaten.
import { STRING_ABILITY } from './stringLoop.js';
import { SOUTH } from './southZone.js';
import { PRESS_STEPS, PRESS_ART, PRESS_CODA } from './pressStory.js';
import { LAST_CALL, RED_ARC, RAGE } from './rage.js';

// The cutscene of his past, right after he is caught. When Justin's movie is there: put the two files in place and set `ready`.
export const BACKSTORY = { ready: false, src: 'assets/cutscenes/beak_past.mp4', poster: 'assets/cutscenes/beak_past.jpg' };

// v2.190 Justin's clip: the first time he goes berserk in this fight, once per fight (a new try shows it again), SKIP. It has
// its own scream, so the card and the roar of the other fights stay out of it. Cut by tools/beak-sounds.sh.
export const CRASH_OUT = { src: 'assets/cutscenes/londonBeak_crashout.mp4', poster: 'assets/cutscenes/londonBeak_crashout.jpg', fill: true };

// Every difficulty number of the fight. To ease it: less `hp`, then less `ap`, then a weaker `tell`.
// Check with: node tools/story-sim.mjs 300 beak   (the computer plays your side; TRAPS=0 = no trap was laid well)
export const BEAK = {
  hp: 430, atk: 30, def: 15, move: 4, crit: 0.1,
  ap: 7, playerAp: 7,
  rage: { below: 0.5, ap: 2, zerk: true },        // under half health the hat comes off for good
  tell: { first: 2, every: 2, dmg: 58, follow: 1 },   // follow = how often he turns after a weak escape (bossTells.js); "Just Perfect": rounds 2, 4, 6...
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
  ...SOUTH, id: 'southHunt', tester: false, name: 'The South', dusk: NIGHT, walker: 'cmd:seraphina',   // the grown Sera (assets/sprites/seraphina, also huntSeraphina in the manifest)
 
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
    by('s-washer', { until: NIGHT }), by('s-coalman', { until: NIGHT }), by('s-constable', { until: NIGHT, lines: ['Move along, please. There’s no case.', 'People go missing. It’s a big town.', 'We lock up at six. You should too.'] }),
    by('s-cart', { until: NIGHT, lines: ['Coal for the mill, sacks for the market.', 'The horse won’t go down that alley. Smart horse.'] }),
    by('s-boss', { until: NIGHT }),
    by('s-matchgirl', { until: NIGHT, lines: ['Matches, a penny a box!', 'I’m going straight home after this. Promise.'] }),
    // Him, by day (his look = Justin's clips, cut by the scripts in /mnt/project-files/london-beak/seller/). Gone once it gets dark.
    { id: 's-seller', art: 'vegSeller', scale: 0.92, coat: 0x4a3a2a, hat: 0x5a4a38, x: 5, z: 13, until: NIGHT, lines: ['Carrots, onions, all fresh this morning!', 'Take an onion. Go on, it’s on the house.', 'I pack up before dark. Everybody does.'] },
    { id: 's-brother', art: 'slumLamplighter', scale: 0.92, x: 15, z: 13, until: NIGHT, lines: ['I walk this street every night. Somebody has to.', 'Don’t bother with the police. I did.'] },
    { id: 'n-guard', art: 'huntGuard', scale: 0.92, x: 9, z: 20, when: NIGHT, lines: ['Therma said: bring them all home. So I’m bringing you all home.', 'I’ll be in the doorway. Shout and I’m there.'] },
    { id: 'n-brother', art: 'huntBrother', scale: 0.92, x: 12, z: 20, when: NIGHT, lines: ['Three traps. Put them where he walks, not where it’s handy.', 'She had this lantern with her. I keep it lit.'] }
  ]
};

const FACE = 'assets/sprites/';
export const HUNT_SPEAKERS = {
  huntSera: { name: 'Seraphina', color: '#ffb0a0', img: 'assets/avatars/seraphina.webp' },
  huntWasher: { name: 'Washerwoman', color: '#d8d0c0', img: FACE + 'ldnWasher.png' },
  huntSeller: { name: 'Vegetable Seller', color: '#b8d890', img: FACE + 'vegSeller.png' },
  huntCoalman: { name: 'Coalman', color: '#d8b890', img: FACE + 'ldnCoalman.png' },
  huntConstable: { name: 'Constable', color: '#a8c0e8', img: FACE + 'ldnConstable.png' },
  huntBrother: { name: 'The Brother', color: '#ffd890', img: FACE + 'slumLamplighter.png' },
  huntGuard: { name: 'Kwame', color: '#b8c890', img: FACE + 'kwame/face.png' },
  huntBeak: { name: 'London Beak', color: '#ff6a5a', img: FACE + 'londonBeak.png' }
};

const ARCH = { x: 5, z: 7 }, BRIDGE = { x: 20, z: 13 }, YARD = { x: 25, z: 12 }, LAMP = { x: 10.5, z: 19 };
const S = (text, more) => ({ who: 'huntSera', text, ...more }), L = (text, more) => ({ who: 'roadLucien', text, ...more }), N = (text, more) => ({ who: 'narrator', text, ...more });
const snap = (id, name, focus) => [N('CLICK. ' + name + '.', { focus, when: 'trap:' + id }), N(name + ': only his footsteps. No trap there.', { focus, until: 'trap:' + id })];
export const HUNT_SCENES = {
  'bh-arrive': [
    // Right after the party outside the ironworks (storyRun.js) they are here already. Claude's placeholder lines.
    N('The next morning. The party is over. A case full of Therma’s gadgets came down on the early train, and nobody in the South is dancing any more.', { when: 'run', focus: null }),
    L('That woman with the little one wasn’t running from the ironworks, Sera.', { when: 'run' }),
    N('The South. Seraphina steps off the morning train with a sword, a case full of Therma’s gadgets, Kwame from Therma’s office, and one nervous nurse.', { until: 'run', focus: null }),
    L('Four people this month. All of them on their way home, alone. Nobody even wrote it down.'),
    { who: 'huntConstable', text: 'No bodies, no case, miss. We’re very busy.', focus: { x: 26, z: 21 } },
    { who: 'huntGuard', text: 'Busy. He’s eating a pie.' },
    S('Then we do it. We find him, and we stop him.', { focus: null }),
    L('You say that like it’s a shopping list.'),
    S('Ask around first. Somebody always saw something.', { focus: { x: 12, z: 13 } })
  ],
  'bh-washer': [
    { who: 'huntWasher', text: 'Tall hat. A mask like a crow. He stands so still you take him for a post.' },
    { who: 'huntWasher', text: 'He never touched me. I had company. It’s always the ones on their own.' },
    S('He waits until nobody would come.')
  ],
  'bh-coalman': [
    { who: 'huntCoalman', text: 'My mate Tom cut through the dark way to save five minutes. That was a Tuesday.' },
    { who: 'huntCoalman', text: 'Told the police on the Wednesday. They asked me if Tom drank.' },
    S('Thank you for telling us. We’re listening.')
  ],
  'bh-seller': [
    { who: 'huntSeller', text: 'Carrots, onions, all fresh this morning. You’re not from here, are you, miss?', focus: { x: 5, z: 13.6 }, zoom: 1.8, at: [4.3, 14.9, 2.2] },
    S('I’m looking for somebody. Tall hat. Comes out at night.'),
    { who: 'huntSeller', text: 'Oh, him. I’ve got a wall and a bolt on my door, me. I’m packed up before dark.' },
    { who: 'huntSeller', text: 'But people say it’s down that alley, past the arch. If I was looking, that’s where I’d look.', point: ['s-seller', ARCH.x, ARCH.z] },
    { who: 'huntSeller', text: 'You’re not going on your own, are you?' },
    S('No. I brought friends.'),
    { who: 'huntSeller', text: 'Good. That’s good. Here, take an onion.' },
    L('Finally, somebody nice.')
  ],
  'bh-brother': [
    { who: 'huntBrother', text: 'You’re asking about him. Nobody asks about him.' },
    { who: 'huntBrother', text: 'He killed my sister. The police gave me a form to fill in.' },
    { who: 'huntBrother', text: 'So I do their job. Every night, her lantern and me. Weeks now, and I’ve only ever seen his back.' },
    S('I’m sorry. I mean it.'),
    { who: 'huntBrother', text: 'Don’t be sorry. Be good at this.' },
    S('I am. Come with us tonight. You know his streets better than anyone.')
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
    S('Therma gave us three snares. Step on one and it holds you for a few seconds. That’s all we need.'),
    { who: 'huntBrother', text: 'And when he’s down? What then?' },
    S('Then he’s caught. I don’t kill people.'),
    { who: 'huntBrother', text: '…We’ll see.' },
    L('Three traps, and he has a whole town to walk around in.'),
    S('He has one walk, Lucy. You said it yourself.')
  ],
  'bh-bait': [
    N('The lamp goes out. Seraphina stands in the dark by herself and hums, a little too loud.', { focus: LAMP }),
    ...snap('t-yard', 'The coal yard gate', YARD), ...snap('t-bridge', 'The north bridge', BRIDGE), ...snap('t-arch', 'The arch', ARCH),
    { who: 'huntBeak', text: 'All alone.', focus: ARCH, quake: 0.3 },
    { who: 'huntBeak', text: 'You’re perfect… just perfect.' },
    S('Look again.', { focus: ARCH }),
    L('Sera! He goes for whoever stands alone! Stay close together, or make him jump where WE want him!'),
    { who: 'huntBrother', text: 'And you stay on your feet, Seraphina. If you go down, he’s gone, and we never see him again.' }
  ],
  'bh-dawn': [
    N('Morning. The sun comes up behind the smoke, and one by one the doors open.', { focus: { x: 12, z: 14 } }),
    N('On the market corner stands a crate of vegetables. Nobody has come to sell them.', { focus: { x: 5.5, z: 13.5 } }),
    { who: 'huntConstable', text: 'Right. Well. We’ll take it from here.', focus: ARCH },
    { who: 'huntBrother', text: 'No. We walk him there together. And this time you write it down.' },
    { who: 'huntGuard', text: 'You heard him. Get your pencil.' },
    { who: 'huntBrother', text: 'I thought it would feel louder.' },
    S('It doesn’t. But tonight somebody gets home.', { focus: null }),
    L('Breakfast? And then I’m sleeping for a week.'),
    N('That evening the lamps in the South are lit early. For once nobody walks home alone.', { focus: { x: 12, z: 14 } })
  ]
};

export const HUNT_MISSION = {
  id: 'beakHunt', zone: 'southHunt', name: 'The Night Walk', base: 'seraphina', party: ['huntLucien'], chapter: true,
  art: ['londonBeak', 'beakBoss', 'huntSeraphina', 'huntLucien', 'huntGuard', 'huntBrother', 'slumLamplighter', 'vegSeller', 'ldnCoalman', 'ldnConstable', 'ldnWasher', 'ldnBoss', 'ldnMatchgirl', 'southCart', 'southHat', ...PRESS_ART],
  coda: PRESS_CODA,
  steps: [
    { k: 'scene', id: 'bh-arrive' },
    { k: 'gather', npcs: { 's-washer': 'bh-washer', 's-coalman': 'bh-coalman', 's-seller': 'bh-seller', 's-brother': 'bh-brother' }, goal: 'Ask who has seen him' },
    { k: 'search', spots: { 'clue-lamp': 'bh-lamp', 'clue-prints': 'bh-prints', 'clue-coal': 'bh-coal' }, goal: 'Find out where he walks' },
    { k: 'scene', id: 'bh-dusk', music: 'coldTalk' },
    { k: 'traps', id: 'bh-traps', music: 'coldTalk', n: 3, spots: TRAP_SPOTS, goal: 'Lay traps where he walks' },
    { k: 'spot', spot: 'lamp', scene: 'bh-bait', music: 'coldTalk', goal: 'Put out the lamp and wait for him' },
    { k: 'battle', fight: 'beak', auto: true, music: 'coldTalk', goal: 'Face London Beak' },
    { k: 'video', id: 'beak-past', src: BACKSTORY.src, poster: BACKSTORY.poster, off: !BACKSTORY.ready },
    { k: 'scene', id: 'bh-dawn' },
    ...PRESS_STEPS   // v2.184 Therma's press conference (pressStory.js)
  ]
};

export const HUNT_BATTLE = {
  id: 'beak', name: 'Just Perfect', theme: 'south', arenaName: 'Under the Arch', night: true, cmd: 'hero', slots: 5, ap: { player: BEAK.playerAp, enemy: BEAK.ap }, lead: 'huntSeraphina',
  lend: ['huntLucien', 'huntGuard', 'huntBrother'], fit: [], pick: ['huntLucien', 'huntGuard', 'huntBrother'], music: 'beakFight',
  enemy: ['beakBoss'], noSymbol: ['enemy'],
  goalText: 'Beat him. If Seraphina falls, the fight is lost.', chip: 'BEAT HIM · KEEP SERA STANDING', lose: 'Seraphina is down, and he is gone in the smoke. Try again.', winTitle: 'CAUGHT', win: 'He is breathing, and he won’t hurt anybody else.',
  crashOut: CRASH_OUT,
  // The last blow never kills him: Sera ends it with her art (caughtPlay.js). Each line is [name, text].
  last: {
    kind: 'caught', who: 'beakBoss', hero: 'huntSeraphina', ult: 'Masterstroke', face: 'assets/avatars/seraphina.webp',
    before: [['London Beak', 'Perfect… one more… just one more…'], ['Seraphina', 'No. No more.']],
    after: [['The Brother', 'Finish it.'], ['Seraphina', 'It is finished. He lives, and he answers for every one of them.'], ['Seraphina', 'Take the mask off.']],
    log: 'Seraphina paints <b>London Beak</b> to the ground. He is caught, alive.'
  },
  // She falls (fallPlay.js). Justin's words, as Justin wrote them; each piece is added to the one before.
  fall: { hero: 'huntSeraphina', name: 'Seraphina', words: ['luc…', 'mayor…', 'dad….', ' Im sorr..'], log: '<b>Seraphina</b> goes down. The fight is lost.' },
  goal: {
    kind: 'beat', who: 'beakBoss', keep: 'huntSeraphina', key: false, rage: BEAK.rage, snare: BEAK.snare, snares: Object.values(GOOD_TRAPS),
    tell: { first: BEAK.tell.first, every: BEAK.tell.every, attacks: [{ kind: 'prey', name: 'Just Perfect', dmg: BEAK.tell.dmg, follow: BEAK.tell.follow, hint: 'He jumps on whoever stands most alone. Get well clear of the purple: right beside it he turns after you, once. Or lead him into a trap', chip: 'JUST PERFECT · OFF THE PURPLE' }] }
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
    coat: 0x2c2a26, hat: 0x141210, unitClass: 'melee', rage: true, actions: Infinity, caught: true, role: 'Boss',
    trait: `Human (Neutral). Every second round he picks whoever stands most alone and jumps on them: the ground lights up a whole turn before. Whoever steps off it but stops right beside it, he turns after once. He fights alone, so only his AP limits how often he strikes in a turn, not the usual two actions. He doesn't see your traps. Rage: full after ${RAGE.full} rounds without a knockout, then he snaps. Below half HP the hat comes off for good.`,
    ability: LAST_CALL, zerkAbility: RED_ARC
  },
  // Grown Seraphina as a piece on the board. Stand-in art: her commander picture.
  huntSeraphina: {
    name: 'Seraphina', element: 'Neutral', human: true, squadCost: 2, hp: 128, atk: 30, def: 18, move: 4, range: 1, crit: 0.14, movement: 'stride', model: 'huntSeraphina', cmdBody: 'seraphina', coat: 0xe8e0d0, hat: 0xe8c04a, unitClass: 'melee',
    role: 'Assassin', trait: 'Human (Neutral). A world freer now, with Therma\'s gadgets in her case. In and out before he turns around. If she falls, the fight is lost.',
    ability: { id: 'hitRun', name: 'One Clean Stroke', kind: 'enemy', cost: 3, range: 1, mult: 1.15, desc: 'Cuts an adjacent enemy for 1.15× damage (no counter, no Pile-On), then her next move this turn is free.' }
  },
  huntLucien: {
    name: 'Lucien', element: 'Neutral', human: true, hp: 94, atk: 18, def: 14, move: 3, range: 1, crit: 0.05, model: 'huntLucien', coat: 0x6a625c, hat: 0x17171c, unitClass: 'melee',
    role: 'Healer', trait: 'Human (Neutral). Half painter, half nurse. Still scared, still here.',
    ability: { id: 'offering', name: 'Steady Hands', kind: 'ally', cost: 1, range: 1, heal: 22, desc: 'Heals an adjacent ally 22 HP and clears stun, freeze, burn, Mark and Spotted.' }
  },
  // Kwame is Justin's drawing; the brother still has stand-in art (Ashford's lamplighter).
  huntGuard: {
    name: 'Kwame', element: 'Neutral', human: true, hp: 148, atk: 22, def: 22, move: 2, range: 1, crit: 0.05, model: 'huntGuard', coat: 0x2e2c2a, hat: 0x1e1814, unitClass: 'defender',
    role: 'Tank', trait: 'Human (Neutral). One of Therma\'s people, sent to bring everybody home. Slow.',
    ability: STRING_ABILITY   // String Loop (stringLoop.js), the same for every Kwame
  },
  huntBrother: {
    name: 'The Brother', element: 'Neutral', human: true, hp: 104, atk: 23, def: 17, move: 3, range: 1, crit: 0.06, model: 'huntBrother', coat: 0x33302a, hat: 0x26231f, unitClass: 'melee',
    role: 'Spotter', trait: 'Human (Neutral). London Beak killed his sister, and the police did nothing. He took over their job long before Seraphina came.',
    ability: { id: 'mark', name: 'Her Lantern', kind: 'enemy', cost: 2, range: 4, dmgMult: 1.25, turns: 2, desc: 'Holds her lantern on an enemy in range: it takes +25% damage from every attack and ability for 2 turns.' }
  }
};
