// Rafi on the road (v2.183, Justin 2026-12-27: "maybe we setup a fight where sera helps rafi on the way to the northeast").
// The morning after the night camp (seraRoad.js). Data only: every word, the place, the people and the fight are in this file.
//
// Justin's facts: Kwame, Sora, Rafi and Nadia are Therma's four main assistants, "very serious strong people but clumsy at the
// same time", with funny banter between each other. When Sera meets her, Therma says she "heard a lot about you before you helped
// our innocent fellow rafi": the name Art Cleanser came first, this fight only adds to it.
// Claude's picks, not confirmed: bandits on a forest road, everything in the fight, every other line, the meeting in the war room.
//
// The joke is also the rule: whoever Rafi talks to really calms down, everybody who has to listen gets angrier (SOOTHE).
import { ROOMS } from './storyRooms.js';
import { CLEANSE } from './seraRoad.js';

// cost / range of his talk, anger = extra damage per talk for every other enemy, cap = how often that adds up.
export const SOOTHE = { cost: 2, range: 3, anger: 0.1, cap: 4 };

const FACE = 'assets/sprites/', WON = 'won:rafi';
/* ------------------------------ the forest road ------------------------------ */
// Glyphs: 'Y' pine  'o' boulder  'q' Rafi's tipped-over handcart  's' signpost  'l' fallen trunk  'r' the road
export const PINE_ROAD = {
  id: 'pineroad', name: 'The Forest Road', short: 'THE FOREST ROAD', theme: 'pineroad', arena: 'ashford', w: 30, h: 17,
  scatter: 'the pines', walker: 'seraphinaYoung', spawn: { x: 3.5, z: 9.5, face: Math.PI / 2 },
  rects: [
    [0, 0, 29, 2, 'Y'], [0, 16, 29, 16, 'W'], [0, 3, 0, 7, 'Y'], [0, 11, 0, 15, 'Y'], [29, 0, 29, 6, 'Y'], [29, 10, 29, 15, 'Y'],
    [0, 8, 12, 10, 'r'], [12, 7, 29, 9, 'r'], [22, 3, 26, 3, 'Y'], [2, 3, 6, 3, 'Y'], [10, 3, 12, 4, 'Y'],
    [8, 13, 10, 13, 'l'], [20, 11, 21, 11, 'q']
  ],
  cells: [[0, 8, 'W'], [0, 9, 'W'], [0, 10, 'W'], [29, 7, 'W'], [29, 8, 'W'], [29, 9, 'W'], [5, 6, 'Y'], [3, 13, 'Y'], [13, 12, 'Y'], [15, 14, 'Y'], [25, 13, 'Y'], [27, 11, 'Y'], [17, 4, 'o'], [24, 5, 'o'], [9, 6, 'o'], [18, 13, 'o'], [6, 12, 'o'], [14, 5, 's']],
  encounters: [{ id: 'rafi', type: 'pineChief', x: 19.5, z: 6, name: 'Bandits', human: true, team: [], gold: 0, blurb: 'They have been listened to enough.', when: 'seen:pr-ring', until: WON }],
  caches: [], trader: null, exits: [], signs: [], labels: [], spots: [], doors: [],
  npcs: [
    { id: 'r-rafi', art: 'roadRafi', scale: 0.95, x: 19, z: 8, face: -Math.PI / 2, lines: ['Therma City is right up this road.', 'I made a lot of progress with them. Really.'] },
    { id: 'r-chief', art: 'pineChief', scale: 0.98, x: 17, z: 7, face: Math.PI / 2, lines: ['Keep walking.'], until: ['seen:pr-ring'] },
    { id: 'r-brute', art: 'pineBrute', scale: 0.95, x: 21, z: 7, face: -Math.PI / 2, lines: ['He asked me about my mother.'], until: [WON] },
    { id: 'r-slinga', art: 'pineSlinger', scale: 0.92, x: 18, z: 10, face: 0, lines: ['Make him stop.'], until: [WON] },
    { id: 'r-slingb', art: 'pineSlinger', scale: 0.92, x: 20, z: 6, face: 0, lines: ['An hour. A whole hour.'], until: [WON] }
  ],
  scenes: {}
};
// The meeting: Therma's war room as it is (storyRooms.js), with only the people of this scene awake enough to talk.
export const ROAD_WARROOM = {
  ...ROOMS.warroom, id: 'roadwar', tester: false, room: false, exits: [], alone: false, banter: null, walker: 'seraphinaYoung', spawn: { x: 16.5, z: 4.5, face: -Math.PI / 2 }, spots: [], doors: [],
  npcs: [
    { id: 'w-therma', art: 'cmd:therma', x: 9, z: 10, face: 0, lines: ['Take your time. The city isn’t going anywhere.'] },
    { id: 'w-rafi', art: 'roadRafi', scale: 0.95, x: 15, z: 6, lines: ['I told them all about you. Twice.'] },
    { id: 'w-kwame', art: 'roadKwame', scale: 0.98, x: 5, z: 9, lines: ['Is this thing on? It’s on, isn’t it.'] },
    { id: 'w-sora', art: 'roadSora', scale: 0.95, x: 5, z: 4, lines: ['I’m the medic. It’s a small cut. It’s mine.'] },
    { id: 'w-nadia', art: 'roadNadia', scale: 0.95, x: 14, z: 10, lines: ['That shelf was like that.'] }
  ]
};

/* ------------------------------ the words ------------------------------ */
export const RAFI_SPEAKERS = {
  roadVoice: { name: 'A calm voice', color: '#ff9aa8' },
  roadRafi: { name: 'Rafi', color: '#ff9aa8', img: FACE + 'tcRafi.png' },
  roadChief: { name: 'Bandit Chief', color: '#ff8a6a', img: FACE + 'mkRedCloak.png' },
  roadSlinger: { name: 'Bandit', color: '#c8b0d8', img: FACE + 'mkLookout.png' },
  roadKwame: { name: 'Kwame', color: '#ffc46a', img: FACE + 'tcKwame.png' },
  roadSora: { name: 'Sora', color: '#9fe8d8', img: FACE + 'tcSora.png' },
  roadNadia: { name: 'Nadia', color: '#b8a8ff', img: FACE + 'tcNadia.png' },
  roadTherma: { name: 'Therma', color: '#6ec8ff', img: 'assets/avatars/therma.webp' }
};
const line = (who) => (text, more) => ({ who, text, ...more });
const S = line('roadSera'), L = line('lucien'), N = line('narrator'), R = line('roadRafi'), C = line('roadChief'), D = line('roadSlinger'), K = line('roadKwame'), T = line('roadTherma'), NA = line('roadNadia'), SO = line('roadSora');
const RING = { x: 19, z: 8 }, TABLE = { x: 11, z: 8 };
export const RAFI_SCENES = {
  'pr-arrive': [
    N('Morning. The road leaves the deep woods and starts to climb.', { focus: { x: 6, z: 9 } }),
    L('I slept on a root. I think I’m part of it now.'),
    S('You snored through a thunderstorm.'),
    { who: 'roadVoice', text: 'I hear that you’re angry. And I want you to know that your anger is welcome here.' },
    C('STOP SAYING THAT!'),
    L('…That came from up the road, didn’t it.')
  ],
  'pr-ring': [
    N('Four bandits, one tipped-over handcart, and in the middle of it a man in a red tunic, holding up a small device.', { focus: RING, zoom: 1.3 }),
    R('Let’s all take one breath together. In through the nose…'),
    C('Take the cart. Take the bag. And somebody take that thing out of his hand!'),
    D('He’s been doing this for an hour, boss. An HOUR.'),
    R('An hour of real progress. I’m so proud of this group.'),
    L('Sera. Is he… winning?', { focus: null }),
    S('He’s about to get hit with a rock.', {
      choice: [
        { label: 'STEP IN', sub: 'Before the rock', set: 'stepin' },
        { label: 'LET HIM TRY ONCE MORE', sub: 'How bad can it get', set: 'oncemore' }
      ]
    }),
    R('Who here feels heard? Show of hands.', { when: 'oncemore', focus: RING }),
    N('Nobody raises a hand. All four of them pick up rocks.', { when: 'oncemore' }),
    S('Right. That’s enough breathing.', { when: 'oncemore', focus: null }),
    S('Morning! He’s with us.', { when: 'stepin' }),
    R('I am? Everyone, these are my friends!', { focus: RING }),
    C('Great. Rob them too.'),
    R('I can keep talking to them. It always works on one of them.'),
    S('And the others?'),
    R('The others get passionate.')
  ],
  'pr-after': [
    N('The last of them is gone between the pines. The road is quiet, except for one man explaining what went well.', { focus: RING }),
    R('Did you see that? One of them thanked you. I’ve been doing this for nine years and nobody ever thanked me.', { when: 'freed' }),
    R('They needed space. I respect that.', { until: 'freed' }),
    L('They needed a door to run out of.'),
    R('Rafi. Conflict is my job. I work for the mayor of Therma City.'),
    S('It shows. The first part.'),
    { who: 'roadKwame', text: 'Rafi. Did you tell them to breathe again?', focus: null },
    R('…No.'),
    K('Your radio’s been on the whole time. The entire war room was breathing.'),
    R('That’s Kwame. He worries. He would never say it.'),
    K('Still on, Rafi.'),
    R('Wait. The paint on your gloves. You’re the Art Cleanser! She talks about you all the time. You have to meet her.'),
    L('She? Who’s she? Is she angry? Do people breathe there?')
  ],
  'pr-war': [
    N('Therma City. The top floor of the Command HQ, with the whole northeast glowing on one long table.', { focus: TABLE }),
    NA('Nobody move. That lamp was already broken.'),
    SO('It’s in my hand, Nadia. Half of it is in my hand.'),
    K('She’s here. Stand straight. Look like professionals.'),
    N('Sora salutes with the lamp.'),
    T('So you’re Seraphina. I’d heard a lot about you before you helped our innocent fellow Rafi here.', { focus: { x: 10, z: 10 }, zoom: 1.25 }),   // Justin's line
    R('I had it under control.'),
    T('You did not.'),
    S('Good things, I hope.'),
    T('That you can take a Quota off a person. I calm people down for a living. The next morning the watch is still on their wrist.'),
    S('Only the small ones. The strong ones hold on.'),
    T('Then we’re each missing the half the other one has. Stay for a while. Both of you.'),
    L('Both of us. She said both.', { focus: null }),
    K('Welcome to the team. Don’t touch the shelf.'),
    N('Behind him, very slowly, the shelf falls over.'),
    NA('It was like that.')
  ]
};

export const RAFI_MISSION = {
  id: 'rafiRoad', zone: 'pineroad', name: 'A Calm Voice', base: 'seraphina', party: ['lucien'], chapter: true,
  art: ['seraphinaYoung', 'lucien', 'roadSera', 'roadLucien', 'roadRafi', 'roadKwame', 'roadSora', 'roadNadia', 'pineChief', 'pineBrute', 'pineSlinger', 'pineRunner', 'mkRedCloak', 'mkLookout', 'tcRafi', 'tcKwame', 'tcSora', 'tcNadia'],
  coda: 'Therma has four assistants. All four are very good at their job. None of them can carry a lamp.',
  steps: [
    { k: 'scene', id: 'pr-arrive' },
    { k: 'walk', id: 'pr-walk', to: [14, 8.5], r: 1.8, goal: 'See who is talking up the road' },
    { k: 'scene', id: 'pr-ring' },
    { k: 'battle', fight: 'rafi', auto: true, goal: 'Get Rafi out of there' },
    { k: 'scene', id: 'pr-after' },
    { k: 'scene', id: 'pr-war', zone: 'roadwar', stand: [12.5, 10.9, -Math.PI / 2] }
  ]
};

/* ------------------------------ the fight ------------------------------ */
// Rafi stands in the middle of them and has to stay standing (goal.keep). Check with: node tools/story-sim.mjs 300 rafi
export const RAFI_BATTLE = {
  id: 'rafi', name: 'A Calm Voice', theme: 'pineroad', arenaName: 'The Forest Road', cmd: 'hero', slots: 4, ap: { player: 7, enemy: 6 }, lead: 'roadSera',
  lend: ['roadLucien', 'roadRafi'], fit: [], pick: ['roadLucien', 'roadRafi'], music: 'stage4',
  enemy: ['pineChief', 'pineBrute', 'pineSlinger', 'pineSlinger'], noSymbol: ['enemy'],
  goalText: 'Beat the bandits and keep Rafi standing. If he goes down, the fight is lost.', chip: 'KEEP RAFI STANDING', winTitle: 'RAFI IS SAFE', win: 'He would like to talk about how that felt.', lose: 'Rafi is down, and the bandits take the cart. Try again.',
  goal: { kind: 'guard', keep: 'roadRafi', prey: true, waves: [{ turn: 3, types: ['pineRunner', 'pineRunner'], at: [[1, 1], [7, 1]] }] },
  // What he says and what comes back, one pair per talk, then from the start again. `him` = the one he talks to.
  talk: [
    ['I’m hearing a lot of anger.', 'I’M GONNA KILL HIM!'],
    ['And that’s valid.', 'STOP VALIDATING ME!'],
    ['Let’s name that feeling.', 'It’s called ANGRY!'],
    ['And breathe out. There we go.', 'I’ll breathe YOU out!'],
    ['You’re not a bandit. You’re a person who bandits.', 'What does that even MEAN?'],
    ['I’m going to hold some space for that.', 'Hold THIS!'],
    ['This is a circle of trust.', 'It’s an ambush!']
  ],
  rows: [
    'P.......P',
    '..C...F..',
    '.........',
    'F..C.....',
    '.........',
    '.....C..F',
    '.........',
    '..F...C..',
    'P.......P'
  ],
  places: { player: [[4, 8], [4, 6], [3, 7], [4, 4]], enemy: [[4, 2], [2, 3], [6, 2], [6, 4]] }
};

const weak = (n) => 'A Quota this small can be cleansed: at ' + Math.round(100 * n) + '% health or less, Sera can wash it off.';
export const RAFI_UNITS = {
  roadRafi: {
    name: 'Rafi', element: 'Neutral', human: true, hp: 150, atk: 0, def: 18, move: 3, range: 1, crit: 0, model: 'roadRafi', coat: 0x9a2434, hat: 0x2a201c, unitClass: 'defender',
    role: 'Mediator', trait: 'Human (Neutral). Therma’s crisis mediator. He doesn’t hit anybody, ever. If he goes down, the fight is lost.',
    ability: { id: 'soothe', name: 'Calming Voice', kind: 'enemy', cost: SOOTHE.cost, range: SOOTHE.range, once: true, desc: 'Talks an enemy within ' + SOOTHE.range + ' tiles down: they can\'t attack or use skills on their next turn, and their own anger is gone. Everybody else who has to listen gets angrier: +' + Math.round(100 * SOOTHE.anger) + '% damage for the rest of the fight, up to ' + SOOTHE.cap + ' times. Once per turn.' }
  },
  pineChief: {
    name: 'Bandit Chief', element: 'Neutral', human: true, hp: 124, atk: 25, def: 12, move: 2, range: 1, crit: 0.05, model: 'pineChief', coat: 0x5a2430, hat: 0x2a1a1c, unitClass: 'melee', weakQuota: CLEANSE.captain,
    role: 'Bruiser', trait: 'Human (Neutral). Came for a handcart, got a conversation. ' + weak(CLEANSE.captain)
  },
  pineBrute: {
    name: 'Bandit Brute', element: 'Neutral', human: true, hp: 96, atk: 23, def: 12, move: 2, range: 1, crit: 0.05, model: 'pineBrute', coat: 0x4a3a2c, hat: 0x2a2018, unitClass: 'melee', weakQuota: CLEANSE.goon,
    role: 'Bruiser', trait: 'Human (Neutral). Has been thinking about his mother for an hour. ' + weak(CLEANSE.goon)
  },
  pineSlinger: {
    name: 'Rock Thrower', element: 'Neutral', human: true, hp: 68, atk: 20, def: 8, move: 3, range: 2, crit: 0.05, model: 'pineSlinger', coat: 0x3c4a3a, hat: 0x202820, unitClass: 'melee', weakQuota: CLEANSE.goon,
    role: 'Thrower', trait: 'Human (Neutral). The rock was not the first plan. ' + weak(CLEANSE.goon)
  },
  pineRunner: {
    name: 'Lookout', element: 'Neutral', human: true, hp: 62, atk: 20, def: 8, move: 4, range: 1, crit: 0.08, model: 'pineRunner', coat: 0x4a4030, hat: 0x201c18, unitClass: 'melee', weakQuota: CLEANSE.goon,
    role: 'Runner', trait: 'Human (Neutral). Heard the shouting from the ridge. ' + weak(CLEANSE.goon)
  }
};
