// The Quota beast on the road northeast (v2.232): the morning part of "A Calm Voice" (rafiRoad.js), right before the bandits.
// Data only: every word, the place and the fight are in this file. The drawing without art is quotaBeastMesh.js.
//
// Justin's facts (2026-12-30): Rafi was sent to calm a Quota beast, meant to be low level, nothing one of Therma's assistants couldn't
// handle. It is not a simple beast, and Sera and Lucien run into it first; that is how Rafi ends up with the bandits. Really it is a
// HOUSE PET whose owner transferred a deadly Quota onto it. Therma finds out it was a B class: "should've sent Rafi with a team".
// Open, never answer it here: who the owner is, whose Quota it was, what kind of pet (the drawings will show it), where it runs to.
// Claude's picks: the tracks, the fight, its attacks, that it lives and runs off without its collar, every other line.
//
// ART: Justin draws it. Sprite ids `petBeast` (small), `petBeastBig` (B class), `petNap` (asleep): in the manifest they replace the
// stand-in by themselves. Loops that are used if they exist: idle, walk, attack, hit, ko, and per big attack prey, ring, band.
const WON = 'won:petbeast', FOUND = ['seen:bs-claws', 'seen:bs-cart', 'seen:bs-tracks'];

/* ------------------------------ the woods in the morning ------------------------------ */
// Same glyphs as PINE_ROAD: 'Y' pine  'o' boulder  'q' somebody's smashed cart  's' signpost  'l' fallen trunk  'r' the road
export const PINE_WOOD = {
  id: 'pinewood', name: 'The Deep Woods', short: 'THE DEEP WOODS', theme: 'pineroad', arena: 'ashford', w: 27, h: 17,
  scatter: 'the pines', walker: 'cmd:seraphina', spawn: { x: 3.5, z: 9.5, face: Math.PI / 2 },
  rects: [
    [0, 0, 26, 2, 'Y'], [0, 16, 26, 16, 'W'], [0, 3, 0, 7, 'Y'], [0, 11, 0, 15, 'Y'], [26, 0, 26, 6, 'Y'], [26, 10, 26, 15, 'Y'],
    [0, 8, 12, 10, 'r'], [12, 7, 26, 9, 'r'], [2, 3, 5, 4, 'Y'], [17, 3, 19, 3, 'Y'], [24, 3, 25, 4, 'Y'],
    [5, 13, 7, 13, 'l'], [13, 11, 14, 11, 'q']
  ],
  cells: [[0, 8, 'W'], [0, 9, 'W'], [0, 10, 'W'], [26, 7, 'W'], [26, 8, 'W'], [26, 9, 'W'], [9, 6, 'Y'], [10, 13, 'Y'], [3, 12, 'Y'], [17, 13, 'Y'], [24, 13, 'Y'], [12, 4, 'Y'], [19, 5, 'o'], [24, 6, 'o'], [15, 5, 'o'], [20, 12, 'o'], [5, 6, 's']],
  encounters: [{ id: 'petbeast', type: 'petNap', x: 21.5, z: 5, name: 'A small Quota beast', team: [], gold: 0, blurb: 'It is asleep. It is snoring.', until: WON }],
  caches: [], trader: null, exits: [], signs: [], labels: [], doors: [],
  spots: [
    { id: 'claws', x: 9.5, z: 7.6, r: 1.6, act: 'LOOK', sub: 'CLAW MARKS', glint: true, until: FOUND[0] },
    { id: 'cart', x: 14, z: 10.5, r: 1.6, act: 'LOOK', sub: 'A SMASHED CART', glint: true, until: FOUND[1] },
    { id: 'tracks', x: 17.5, z: 6.5, r: 1.6, act: 'LOOK', sub: 'TRACKS', glint: true, until: FOUND[2] }
  ],
  npcs: [{ id: 'b-pet', art: 'petBeast', scale: 0.85, x: 21, z: 6, face: -Math.PI / 2, lines: ['…'], when: WON, until: ['seen:bs-after'] }],
  scenes: {}
};

/* ------------------------------ the words ------------------------------ */
const line = (who) => (text, more) => ({ who, text, ...more });
const S = line('roadSera'), L = line('roadLucien'), N = line('narrator');
const BED = { x: 21.5, z: 5.5 };
export const BEAST_SCENES = {
  'bs-morning': [
    N('Morning in the deep woods. Somebody nailed a notice to the signpost.', { focus: { x: 5.5, z: 7 } }),
    L('I slept on a root. I think I’m part of it now.', { focus: null }),
    S('You snored through a thunderstorm.'),
    L('That wasn’t thunder. And that wasn’t me.'),
    N('“SMALL QUOTA BEAST. LOW LEVEL. Our specialist Rafi is on his way. Please stay calm. The City of Therma.”', { focus: { x: 5.5, z: 7 } }),
    L('Low level. See? We can walk right past it.', { focus: null }),
    S('Or we find it before it finds somebody else.'),
    L('…I knew you’d say that. I had it ready and everything.')
  ],
  'bs-claws': [
    N('Four deep cuts in the bark. They start well above Sera’s head.'),
    L('How small is small?'),
    S('Maybe it climbs.')
  ],
  'bs-cart': [
    N('A trader’s cart, bitten in half. The food is all gone. The gold is still here.'),
    S('It wasn’t robbing anybody. It was hungry.'),
    L('It ate the turnips. NOBODY eats the turnips.')
  ],
  'bs-tracks': [
    N('Paw prints as wide as a dinner table. Then, three steps later, tiny ones.'),
    L('So there’s two of them. A mother and a baby.'),
    S('Same foot, Lucy. Look. It’s missing the same claw.'),
    L('I liked it better when it was two.')
  ],
  'bs-found': [
    N('Behind the rocks, on a bed of pine needles, lies the Quota beast. It is about as big as a pillow. It’s snoring.', { focus: BED, zoom: 1.35 }),
    L('Oh no. It’s CUTE.'),
    S('Look at its back. That’s a Quota, and it’s leaking.', { focus: BED }),
    L('Who gives a Quota to something that small?', { focus: null }),
    S('Let’s ask later. I tire it out, I wash it off, and it goes home.'),
    N('One eye opens.', { focus: BED, zoom: 1.35 })
  ],
  'bs-after': [
    N('All that dark ink runs off into the ground. What’s left is very small, very tired, and looks at Sera.', { focus: { x: 21.5, z: 6.5 }, zoom: 1.35 }),
    L('Sera. That’s somebody’s pet.', { focus: null }),
    S('The Quota is still in there. I only knocked it out. It’s far too strong for me.'),
    L('How does a pet even GET a Quota?'),
    S('It doesn’t. Somebody had one they couldn’t pay. And they put it on the one thing that wouldn’t say no.'),
    N('A branch snaps. It’s up, and gone between the pines before anybody can reach it.', { run: ['b-pet', 25.5, 8], focus: { x: 23, z: 7 } }),
    L('Wait! Come back! We have… we don’t have any food.', { focus: null }),
    N('Its collar is still lying in the pine needles. The name on the tag has been scratched out.', { show: 'collar' }),
    S('Take it with us. Somebody is going to explain this to me.', { show: 'collar' })
  ]
};

export const BEAST_STEPS = [
  { k: 'scene', id: 'bs-morning' },
  { k: 'search', spots: { claws: 'bs-claws', cart: 'bs-cart', tracks: 'bs-tracks' }, goal: 'Find out where the beast went' },
  { k: 'walk', id: 'bs-near', to: [20.5, 7.5], r: 1.8, goal: 'Follow the tracks behind the rocks' },
  { k: 'scene', id: 'bs-found' },
  { k: 'battle', fight: 'petbeast', auto: true, goal: 'Wear the little beast down' },
  { k: 'scene', id: 'bs-after' },
  { k: 'walk', id: 'bs-on', to: [24.5, 8.5], r: 1.8, goal: 'Keep going north' }
].map((s) => ({ ...s, zone: 'pinewood', past: 'seen:pr-arrive' }));   // a save that was already with the bandits doesn't go back

/* ------------------------------ the fight ------------------------------ */
// Tough, but below the real bosses. Knobs: PET.big (hp first), then its AP. Check with: node tools/story-sim.mjs 300 petbeast
export const PET = {
  small: { hp: 90, atk: 15, def: 8, ap: 4 },
  big: { hp: 280, atk: 32, def: 14, ap: 7 },   // about 60% for the computer; 260 / 30 / 6 = 77%, 320 / 32 / 6 = 37%
  gate: 0.25,   // the little one can't go under this share of its health: that is where Sera tries to wash it
  pounce: 24, shake: 22, zoomies: 26
};
export const PET_BATTLE = {
  id: 'petbeast', name: 'Low Level', theme: 'pineroad', arenaName: 'The Deep Woods', cmd: 'hero', slots: 3, ap: { player: 7, enemy: PET.small.ap }, lead: 'roadSera',
  lend: ['roadLucien'], fit: [], pick: ['roadLucien'], music: 'stage4', enemy: ['petBeast'], noSymbol: ['enemy'],
  goalText: 'Wear the little beast down, then Sera washes its Quota off.', chip: 'WEAR IT DOWN', phaseChips: ['WEAR IT DOWN', 'B CLASS? · BRING IT DOWN'], phaseWait: 'IT’S SHAKING IT OFF · NEXT ROUND',
  winTitle: 'IT’S SMALL AGAIN', win: 'Under all that Quota there was only a house pet.', lose: 'That was not low level. Try again.',
  goal: {
    kind: 'beat', who: 'petBeast', hero: 'roadSera', key: false,
    phases: [{}, {
      below: PET.gate, become: 'petBeastBig', ap: PET.big.ap,
      tell: { every: 2, attacks: [
        { kind: 'prey', name: 'Pounce', dmg: PET.pounce, hint: 'It jumps on whoever stands most alone. Get off the purple.', chip: 'POUNCE · GET OFF THE PURPLE' },
        { kind: 'ring', reach: 2, name: 'Shake It Off', dmg: PET.shake, hint: 'It shakes the ink out of its coat. Step back.', chip: 'SHAKE IT OFF · STEP BACK' },
        { kind: 'band', width: 2, name: 'Zoomies', dmg: PET.zoomies, hint: 'It runs from one end to the other, two tiles wide.', chip: 'ZOOMIES · CLEAR THE LANE' }
      ] }
    }]
  },
  scenes: [null, [
    { focus: 'both' }, { turn: ['her', 'boss'] }, { say: ['Seraphina', 'Shh. Hold still. This won’t hurt.'] }, { pose: ['her', 'skill'] }, { ring: ['boss', 0x7fdcff, 1.8] }, { wait: 500 },
    { say: ['Lucien', 'Aww. It likes you.'] }, { music: null }, { wait: 600 },
    { say: ['Seraphina', '…It’s not coming off.'] }, { say: ['Lucien', 'What do you mean it’s not coming off?'] },
    { focus: 'boss' }, { become: true }, { blast: ['boss', 0x8a4ad8] }, { music: 'phase' },
    { say: ['Lucien', 'Sera. SERA. That is NOT low level!'] }, { focus: 'both' }, { say: ['Seraphina', 'It leans in before it jumps. Watch the ground!'] }
  ]],
  rows: [
    'P...F...P',
    '.........',
    '..F....C.',
    '.C.......',
    '.........',
    '.......F.',
    '..C......',
    '.....F...',
    'P.......P'
  ],
  places: { player: [[4, 8], [4, 6], [3, 7]], enemy: [[4, 2]] }
};
const { small, big } = PET;
export const PET_UNITS = {
  petNap: { name: 'Small Quota Beast', element: 'Neutral', hp: 1, atk: 0, def: 0, move: 1, range: 1, crit: 0, unitClass: 'melee', role: 'Asleep', trait: 'Snoring.' },
  petBeast: {
    name: 'Small Quota Beast', element: 'Neutral', hp: small.hp, atk: small.atk, def: small.def, move: 4, range: 1, crit: 0, unitClass: 'melee',
    role: 'Low level', trait: 'About as big as a pillow, with a Quota leaking down its back. Wear it down and Sera washes it off. It is wearing a collar.'
  },
  petBeastBig: {
    name: 'The Quota Beast', element: 'Neutral', hp: big.hp, atk: big.atk, def: big.def, move: 4, range: 1, crit: 0.05, tall: 2, unitClass: 'melee', shrinks: 'petBeast',
    role: 'Not low level', trait: 'The Quota it carries is far too strong to be washed off. Its big attacks show in purple a turn ahead: Pounce, Shake It Off, Zoomies. The collar still fits, barely.'
  }
};
