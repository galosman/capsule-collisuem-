// Rafi on the road (v2.183, Justin 2026-12-27: "maybe we setup a fight where sera helps rafi on the way to the northeast").
// The morning after the night camp (seraRoad.js). Data only: every word, the place, the people and the fight are in this file.
//
// Justin's facts: Kwame, Sora, Rafi and Nadia are Therma's four main assistants, "very serious strong people but clumsy at the
// same time", with funny banter between each other. When Sera meets her, Therma says she "heard a lot about you before you helped
// our innocent fellow rafi": the name Art Cleanser came first, this fight only adds to it.
// After the fight (Justin, 2026-12-27): his radio goes, "oh god I'm late", he sprints off, Sera and Lucien are starving, "think they
// have sushi?", and Claude was told to continue from there: the sushi place, Kwame at the door, then the meeting.
// Claude's picks, not confirmed: bandits on a forest road, everything in the fight, every other line, the meeting in the war room.
//
// The joke is also the rule: whoever Rafi talks to really calms down, everybody who has to listen gets angrier (SOOTHE).
import { ROOMS } from './storyRooms.js';
import { CLEANSE } from './seraRoad.js';
import { BEAST_STEPS } from './quotaBeast.js';

// cost / range of his talk, anger = extra damage per talk for every other enemy, cap = how often that adds up.
export const SOOTHE = { cost: 2, range: 3, anger: 0.1, cap: 4 };

const FACE = 'assets/sprites/', WON = 'won:rafi';
/* ------------------------------ the forest road ------------------------------ */
// Glyphs: 'Y' pine  'o' boulder  'q' Rafi's tipped-over handcart  's' signpost  'l' fallen trunk  'r' the road
export const PINE_ROAD = {
  id: 'pineroad', name: 'The Forest Road', short: 'THE FOREST ROAD', theme: 'pineroad', arena: 'ashford', w: 30, h: 17,
  scatter: 'the pines', walker: 'cmd:seraphina', spawn: { x: 3.5, z: 9.5, face: Math.PI / 2 },
  rects: [
    [0, 0, 29, 2, 'Y'], [0, 16, 29, 16, 'W'], [0, 3, 0, 7, 'Y'], [0, 11, 0, 15, 'Y'], [29, 0, 29, 6, 'Y'], [29, 10, 29, 15, 'Y'],
    [0, 8, 12, 10, 'r'], [12, 7, 29, 9, 'r'], [22, 3, 26, 3, 'Y'], [2, 3, 6, 3, 'Y'], [10, 3, 12, 4, 'Y'],
    [8, 13, 10, 13, 'l'], [20, 11, 21, 11, 'q']
  ],
  cells: [[0, 8, 'W'], [0, 9, 'W'], [0, 10, 'W'], [29, 7, 'W'], [29, 8, 'W'], [29, 9, 'W'], [5, 6, 'Y'], [3, 13, 'Y'], [13, 12, 'Y'], [15, 14, 'Y'], [25, 13, 'Y'], [27, 11, 'Y'], [17, 4, 'o'], [24, 5, 'o'], [9, 6, 'o'], [18, 13, 'o'], [6, 12, 'o'], [14, 5, 's']],
  encounters: [{ id: 'rafi', type: 'pineChief', x: 19.5, z: 6, name: 'Bandits', human: true, team: [], gold: 0, blurb: 'They have been listened to enough.', when: 'seen:pr-ring', until: WON }],
  caches: [], trader: null, exits: [], signs: [], labels: [], spots: [], doors: [],
  npcs: [
    { id: 'r-rafi', art: 'roadRafi', scale: 0.95, x: 19, z: 8, face: -Math.PI / 2, lines: ['Therma City is right up this road.', 'I made a lot of progress with them. Really.'], until: ['seen:pr-late'] },
    { id: 'r-chief', art: 'pineChief', scale: 0.98, x: 17, z: 7, face: Math.PI / 2, lines: ['Keep walking.'], until: ['seen:pr-ring'] },
    { id: 'r-brute', art: 'pineBrute', scale: 0.95, x: 21, z: 7, face: -Math.PI / 2, lines: ['He asked me about my mother.'], until: [WON] },
    { id: 'r-slinga', art: 'pineSlinger', scale: 0.92, x: 18, z: 10, face: 0, lines: ['Make him stop.'], until: [WON] },
    { id: 'r-slingb', art: 'pineSlinger', scale: 0.92, x: 21, z: 5, face: 0, lines: ['An hour. A whole hour.'], until: [WON] }
  ],
  scenes: {}
};
// v2.185 the sushi place just outside the south gate (Justin: "Think they have sushi?"). Drawn by sushiRoom in offHoursLook.js.
// '#' wall  'W' low wall  'G' door  's' shelves  'k' counter  'c' stool  't' table
export const SUSHI_ZONE = {
  id: 'sushibar', name: 'The Sushi Place', short: 'THE SUSHI PLACE', theme: 'sushi', arena: 'ashford', w: 13, h: 9, scatter: 0, walker: 'cmd:seraphina', spawn: { x: 10.5, z: 2.6, face: 0 },
  rects: [[0, 0, 12, 0, '#'], [0, 0, 0, 8, '#'], [0, 8, 12, 8, 'W'], [12, 0, 12, 8, 'W'], [2, 1, 8, 1, 's'], [2, 3, 8, 3, 'k']],
  cells: [[10, 0, 'G'], [2, 4, 'c'], [4, 4, 'c'], [8, 4, 'c'], [3, 6, 't'], [2, 6, 'c'], [4, 6, 'c'], [8, 6, 't'], [7, 6, 'c'], [9, 6, 'c']],
  encounters: [], caches: [], trader: null, exits: [], signs: [], labels: [], spots: [], doors: [],
  npcs: [
    { id: 's-cook', art: 'roadCook', scale: 0.92, x: 5, z: 2, r: 2.9, face: 0, lines: ['Sit, sit.'] },
    { id: 's-guest', art: 'roadGuest', scale: 0.92, x: 7, z: 4, face: Math.PI, lines: ['Get the one with the egg.'] },
    { id: 's-kwame', art: 'roadKwame', scale: 0.98, x: 10, z: 1, face: 0, lines: ['I was never here.'], when: 'seen:pr-order' }
  ],
  scenes: {}
};
// The meeting: Therma's war room as it is (storyRooms.js), with only the people of this scene awake enough to talk.
export const ROAD_WARROOM = {
  ...ROOMS.warroom, id: 'roadwar', tester: false, room: false, exits: [], alone: false, banter: null, walker: 'cmd:seraphina', spawn: { x: 16.5, z: 4.5, face: -Math.PI / 2 }, spots: [], doors: [],
  npcs: [
    { id: 'w-therma', art: 'cmd:therma', x: 9, z: 10, face: 0, lines: ['Take your time. The city isn’t going anywhere.'] },
    { id: 'w-rafi', art: 'roadRafi', scale: 0.95, x: 15, z: 6, lines: ['I told them all about you. I just didn’t know it was you.'] },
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
  roadKwame: { name: 'Kwame', color: '#ffc46a', img: FACE + 'kwame/face.png' },
  roadSora: { name: 'Sora', color: '#9fe8d8', img: FACE + 'sora/face.png' },
  roadNadia: { name: 'Nadia', color: '#b8a8ff', img: FACE + 'tcNadia.png' },
  roadCook: { name: 'The Sushi Cook', color: '#ffb890', img: FACE + 'baker.png' },
  roadGuest: { name: 'Somebody two stools down', color: '#d8ccb0', img: FACE + 'orangeSeller.png' },
  roadTherma: { name: 'Therma', color: '#6ec8ff', img: 'assets/avatars/therma.webp' }
};
const line = (who) => (text, more) => ({ who, text, ...more });
const S = line('roadSera'), L = line('roadLucien'), N = line('narrator'), R = line('roadRafi'), C = line('roadChief'), D = line('roadSlinger'), K = line('roadKwame'), T = line('roadTherma'), NA = line('roadNadia'), SO = line('roadSora'), CO = line('roadCook'), G = line('roadGuest');
// v2.251 (Justin: "as soon as I talk she walks to a nearby chair"): both of them sit down at the counter, an empty stool between them.
const PLACES = { at: [4.74, 4.74, Math.PI], pose: 'perch', up: 0.12, mates: { roadLucien: [2.74, 4.74, Math.PI, 'perch', 0.12] } };
const RING = { x: 19, z: 8 }, TABLE = { x: 11, z: 8 }, DOOR = { x: 10.5, z: 2.5 };
export const RAFI_SCENES = {
  'pr-arrive': [
    N('The road leaves the deep woods and starts to climb.', { focus: { x: 6, z: 9 } }),
    L('That notice said “stay calm”. I’d like to talk to whoever wrote that notice.'),
    S('It said they sent a specialist. Rafi. Maybe we’ll run into him.'),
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
    R('And while we’re all sharing: I’m really out here for a Quota beast. Therma said low level. Has anyone seen it?'),
    L('…Define low level.', { focus: null }),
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
  // Rafi's radio, his sprint and the next four lines are Justin's (2026-12-27), word for word.
  'pr-late': [
    N('The last of them is gone between the pines. The road is quiet, except for one man explaining what went well.', { focus: RING }),
    R('Did you see that? One of them thanked you. I’ve been doing this for nine years and nobody ever thanked me.', { when: 'freed' }),
    R('They needed space. I respect that.', { until: 'freed' }),
    L('They needed a door to run out of.'),
    R('Rafi. Conflict is my job. I work for the mayor of Therma City.'),
    S('It shows. The first part.'),
    { who: 'roadKwame', text: 'Rafi. Your radio’s been on the whole time. The entire war room was breathing.', show: 'radio' },
    K('Also, the briefing started twenty minutes ago.', { show: 'radio' }),
    R('Oh god. I’m late!'),
    N('And he goes sprinting up the road. No goodbye, no thank you, no handcart.', { run: ['r-rafi', 28.5, 8], focus: { x: 23, z: 8 } }),
    L('So much for being a good guy.', { focus: null }),
    S('A good girl.'),
    L('Oh shut it. I’m STARVINGGG.'),
    S('Me too! Think they have sushi?'),
    N('Something is blinking in the dirt. He dropped his radio.', { show: 'radio' }),
    L('We’ll give it back. After we eat.')
  ],
  'pr-sushi': [
    N('The Outskirts, right outside Therma City’s south gate. Six stools, one cook, and a neon sign with two dead letters. It says SUS.', { focus: { x: 6.5, z: 4 } }),
    L('Is that a warning?', { focus: null }),
    S('Two letters are out. It says sushi.'),
    L('…Sera. They HAVE it.'),
    S('Don’t run. Walk in like normal people.'),
    L('I haven’t felt my legs since the bandits and I’m still going to beat you to that counter.')
  ],
  'pr-order': [
    CO('Two? Sit. What’ll it be?', PLACES),
    S('Hm.', {
      choice: [
        { label: 'ONE OF EVERYTHING', sub: 'It was a long road', set: 'everything' },
        { label: 'YOU PICK', sub: 'Trust the cook', set: 'youpick' }
      ]
    }),
    CO('That’s forty pieces.', { when: 'everything' }),
    S('Right. Lucy, what are you having?', { when: 'everything' }),
    CO('Brave. Nobody says that twice.', { when: 'youpick' }),
    L('Sera. Mine just waved at me.', { when: 'youpick' }),
    N('For eleven minutes nobody says a word.'),
    G('Sorry. The paint on your gloves. Is it true? You wash Quotas off people?'),
    S('Only the small ones.'),
    G('My daughter says you’re three meters tall.'),
    L('She is before breakfast.'),
    K('Rafi. You’re late. You’re also muddy.', { show: 'radio' }),
    N('The radio on the counter. It’s the briefing.', { show: 'radio' }),
    R('I was robbed! It went really well.', { show: 'radio' }),
    T('First item. The Art Cleanser. We’ve been looking for her for weeks and nobody has even seen her.', { show: 'radio' }),
    R('That’s hard. I hear that. Oh, I met the nicest lady today! Paint all over her gloves. She washed a Quota right off a guy.', { show: 'radio' }),
    N('It stays quiet for a very long time.', { show: 'radio' }),
    K('…Rafi.', { show: 'radio' }),
    R('What?', { show: 'radio' }),
    T('Where is she now, Rafi?', { show: 'radio' }),
    R('…Oh no.', { show: 'radio' }),
    L('Hi! We’re at the sushi place.', { show: 'radio' })
  ],
  'pr-fetch': [
    N('Four minutes later the door opens. The man in it is built like the door.', { focus: DOOR, zoom: 1.25, ...PLACES }),
    K('Seraphina. Lucien. My name is Kwame. The mayor of Therma City requests your—'),
    N('He walks straight into the lantern.'),
    K('…presence.'),
    L('Are you okay?', { focus: null }),
    K('I’m a professional. Is that the spicy one?'),
    S('Sit down, Kwame.'),
    N('The mayor waits another twenty minutes.'),
    CO('And who’s paying for all this?'),
    K('The city.'),
    L('I LOVE this city.')
  ],
  'pr-meet': [
    N('Therma City. The top floor of the Command HQ, with the whole northeast glowing on one long table.', { focus: TABLE }),
    NA('Nobody move. That lamp was already broken.'),
    SO('It’s in my hand, Nadia. Half of it is in my hand.'),
    K('She’s here. Stand straight. Look like professionals.'),
    SO('Kwame. You have rice on your coat.'),
    N('Sora salutes with the lamp.'),
    T('So you’re Seraphina. I’d heard a lot about you before you helped our innocent fellow Rafi here.', { focus: { x: 10, z: 10 }, zoom: 1.25 }),   // Justin's line
    R('I had it under control. And I knew it was her. I had a feeling.'),
    T('You did not. And you did not.'),
    S('Good things, I hope.'),
    T('That you can take a Quota off a person. I calm people down for a living. The next morning the watch is still on their wrist.'),
    S('Only the small ones. The strong ones hold on. Like the one on that beast in your woods.'),
    N('Sera opens her book on the table. Two watches, both at minus one minute fourteen.', { show: 'petWatches' }),
    NA('The cat’s watch: low level. The dog’s watch: low level. That’s what we measured.', { show: 'petWatches' }),
    S('They were never apart. The cat stands ON the dog.'),
    NA('Then you’d have to add them up. That makes… oh. That’s a B class.', { focus: { x: 10, z: 10 }, zoom: 1.25 }),
    T('I sent Rafi out there for a low level. That was really a B class Quota beast.'),   // Justin's beat (2026-12-30)
    NA('There’s a file. Their owner had a Quota: take better care of her animals. One day she missed it.'),   // Justin's backstory
    L('And what happened to her?', { focus: null }),
    NA('…They did.'),
    N('For once, nobody in the room drops anything.'),
    S('And then they turned back into a cat and a dog, and sat down in the woods.'),
    T('I should’ve sent Rafi with a team.'),
    R('I was robbed on the way there. So in a way, I was lucky.'),
    T('Nadia. Send a team out there. With two water bowls.'),
    T('As for the two of us: we’re each missing the half the other one has. Stay for a while. Both of you.'),
    L('Both of us. She said both.', { focus: null }),
    K('Welcome to the team. Don’t touch the shelf.'),
    N('Behind him, very slowly, the shelf falls over.'),
    NA('It was like that.')
  ]
};

export const RAFI_MISSION = {
  id: 'rafiRoad', zone: 'pinewood', name: 'A Calm Voice', base: 'seraphina', party: ['roadLucien'], chapter: true,
  art: ['petBeast', 'petBeastBig', 'roadSera', 'roadLucien', 'roadRafi', 'roadKwame', 'roadSora', 'roadNadia', 'roadCook', 'roadGuest', 'baker', 'orangeSeller', 'pineChief', 'pineBrute', 'pineSlinger', 'pineRunner', 'mkRedCloak', 'mkLookout', 'tcRafi', 'tcKwame', 'sora', 'tcNadia'],
  coda: 'Therma has four assistants. All four are very good at their job. None of them can carry a lamp.',
  steps: [
    ...BEAST_STEPS,   // v2.232 the Quota beast first (quotaBeast.js)
    { k: 'scene', id: 'pr-arrive', zone: 'pineroad', stand: [3.5, 9.5, Math.PI / 2] },
    { k: 'walk', id: 'pr-walk', to: [14, 8.5], r: 1.8, goal: 'See who is talking up the road' },
    { k: 'scene', id: 'pr-ring' },
    { k: 'battle', fight: 'rafi', auto: true, goal: 'Get Rafi out of there' },
    { k: 'scene', id: 'pr-late' },
    { k: 'walk', id: 'pr-hungry', to: [27, 8.5], r: 1.8, goal: 'Find something to eat' },
    { k: 'scene', id: 'pr-sushi', zone: 'sushibar', stand: [10.5, 2.6, 0] },
    { k: 'talk', npc: 's-cook', scene: 'pr-order', goal: 'Order at the counter' },
    { k: 'scene', id: 'pr-fetch' },
    { k: 'scene', id: 'pr-meet', zone: 'roadwar', stand: [12.5, 10.9, -Math.PI / 2] }
  ]
};

/* ------------------------------ the fight ------------------------------ */
// Rafi stands in the middle of them and has to stay standing (goal.keep). Check with: node tools/story-sim.mjs 300 rafi
export const RAFI_BATTLE = {
  id: 'rafi', name: 'A Calm Voice', theme: 'pineroad', arenaName: 'The Forest Road', cmd: 'hero', slots: 4, ap: { player: 7, enemy: 6 }, lead: 'roadSera',
  lend: ['roadLucien', 'roadRafi'], fit: [], pick: ['roadLucien', 'roadRafi'], music: 'banditFight',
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
    name: 'Bandit Chief', element: 'Neutral', human: true, hp: 146, atk: 25, def: 12, move: 2, range: 1, crit: 0.05, model: 'pineChief', coat: 0x5a2430, hat: 0x2a1a1c, unitClass: 'melee', weakQuota: CLEANSE.captain,
    role: 'Bruiser', trait: 'Human (Neutral). Came for a handcart, got a conversation. ' + weak(CLEANSE.captain)
  },
  pineBrute: {
    name: 'Bandit Brute', element: 'Neutral', human: true, hp: 112, atk: 25, def: 12, move: 2, range: 1, crit: 0.05, model: 'pineBrute', coat: 0x4a3a2c, hat: 0x2a2018, unitClass: 'melee', weakQuota: CLEANSE.goon,
    role: 'Bruiser', trait: 'Human (Neutral). Has been thinking about his mother for an hour. ' + weak(CLEANSE.goon)
  },
  pineSlinger: {
    name: 'Rock Thrower', element: 'Neutral', human: true, hp: 72, atk: 21, def: 8, move: 3, range: 2, crit: 0.05, model: 'pineSlinger', coat: 0x3c4a3a, hat: 0x202820, unitClass: 'melee', weakQuota: CLEANSE.goon,
    role: 'Thrower', trait: 'Human (Neutral). The rock was not the first plan. ' + weak(CLEANSE.goon)
  },
  pineRunner: {
    name: 'Lookout', element: 'Neutral', human: true, hp: 62, atk: 20, def: 8, move: 4, range: 1, crit: 0.08, model: 'pineRunner', coat: 0x4a4030, hat: 0x201c18, unitClass: 'melee', weakQuota: CLEANSE.goon,
    role: 'Runner', trait: 'Human (Neutral). Heard the shouting from the ridge. ' + weak(CLEANSE.goon)
  }
};
