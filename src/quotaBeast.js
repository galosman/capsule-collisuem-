// The Quota beast on the road northeast (v2.232): the morning part of "A Calm Voice" (rafiRoad.js), right before the bandits.
// Data only: every word, the place and the fight are in this file. The drawing without art is quotaBeastMesh.js.
//
// Justin's story (2026-12-30): Rafi was sent to calm a Quota beast, meant to be low level, nothing one of Therma's assistants couldn't
// handle. Sera and Lucien run into it first; that is how Rafi ends up with the bandits. A basic cat and a dog just sit there in the forest,
// Lucy runs up to them, Sera notices the Quota watches, the cat swings at Lucy. A short fight that ends with Sera's CLEANSE. "Are they dead?"
// Then they transform and the cat talks: nobody ever cared for them. PUFFY = the cat, RUFFY = the dog, who only says "Roof roof!".
// Their owner had a Quota to take better care of her animals. She missed it one day, and the animals killed her, and went back to normal.
// In their demon form they are not the same animals. Afterwards Therma finds out it was a B class: "should've sent Rafi with a team".
// This is the STORY BOSS with its own numbers; the playable pair (sphinxBull.js) is somewhere else on purpose. The attack names are Justin's too.
// Claude's picks: the tracks, the numbers, the water bowls and that they run off, that each watch alone reads low level and only both
// together make a B class, that Nadia finds the owner's file, and the lines that aren't in Justin's text.
//
// ART (Justin's): tools/cut-petbeast.py -> sprites petBeast (the pets) and petBeastBig (cursed). quotaBeastMesh.js = Classic 3D.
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
  encounters: [{ id: 'petbeast', type: 'petBeast', x: 21.5, z: 5, name: 'A cat and a dog', team: [], gold: 0, blurb: 'A cat, sitting on a dog.', until: WON }],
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
    L('It left the water, too. Look. One bowl, kicked over.')
  ],
  'bs-tracks': [
    N('Paw prints as wide as a dinner table. A few steps later they just stop. All that goes on from here is a cat’s, and a dog’s.'),
    L('Oh no. It’s CHASING them! The poor things!'),
    S('…Is it?')
  ],
  'bs-found': [
    N('A cat. It just sits there, in the middle of the forest, on top of a bulldog. Lucien is already running.', { focus: BED, zoom: 1.35 }),
    L('Oh my God, look, Sera! A cat! A cute little kitten! And a dog!', { at: [20, 6, Math.PI / 2], focus: BED, zoom: 1.35 }),
    L('Where are your parents? Where are they? Where ARE they?', { focus: BED, zoom: 1.35 }),
    S('(Huh? Is that a Quota watch? …Is that a Quota COLLAR?)', { focus: BED, zoom: 1.6 }),
    N('The cat takes a swing at Lucien.', { focus: BED, zoom: 1.6 }),
    L('AAAAAH!', { shout: true, focus: BED, zoom: 1.35 }),
    S('Back away!', { focus: null }),
    S('I’ve got to cleanse this thing. Stay clear, Lucy!')
  ],
  'bs-after': [
    N('The dark fire goes out. What’s left is a cat, a dog, and a lot of heavy breathing.', { focus: { x: 21.5, z: 6.5 }, zoom: 1.35 }),
    L('They’re breathing! Sera, they’re BREATHING!', { focus: null }),
    S('The Quotas are still in there. I only put them to sleep. They’re far too strong for me.'),
    L('How does a cat even GET a Quota?'),
    S('It doesn’t. Somebody missed one. And these two are what came of it.'),
    N('Lucien fills her paint cup with water, and then the lid. One for the cat. One for the dog.', { focus: { x: 21.5, z: 6.5 }, zoom: 1.35 }),
    L('There. Your OWN water bowl, Puffy. And yours, Ruffy.'),
    N('For a moment the cat almost looks grateful. The dog says “Roof.”'),
    N('Sera draws both watches in her book, down to the last number.', { show: 'petWatches' }),
    N('A branch snaps. The cat hops on, and they’re gone between the pines before anybody can reach them.', { run: ['b-pet', 25.5, 8], focus: { x: 23, z: 7 } }),
    L('They took my cup.', { focus: null }),
    S('Come on. Somebody up north has to know what those watches mean.')
  ]
};

export const BEAST_STEPS = [
  { k: 'scene', id: 'bs-morning' },
  { k: 'search', spots: { claws: 'bs-claws', cart: 'bs-cart', tracks: 'bs-tracks' }, goal: 'Find out where the beast went' },
  { k: 'walk', id: 'bs-near', to: [20.5, 7.5], r: 1.8, goal: 'Follow the paw prints behind the rocks' },
  { k: 'scene', id: 'bs-found', music: 'coldTalk' },
  { k: 'battle', fight: 'petbeast', auto: true, music: 'coldTalk', goal: 'Wear them down, then use Art Cleanse' },
  { k: 'scene', id: 'bs-after' },
  { k: 'walk', id: 'bs-on', to: [24.5, 8.5], r: 1.8, goal: 'Keep going north' }
].map((s) => ({ ...s, zone: 'pinewood', past: 'seen:pr-arrive' }));   // a save that was already with the bandits doesn't go back

/* ------------------------------ the fight ------------------------------ */
// Tough, but below the real bosses. Knobs: PET.big (hp first), then its AP. Check with: node tools/story-sim.mjs 300 petbeast
export const PET = {
  small: { hp: 90, atk: 15, def: 8, ap: 4 },
  big: { hp: 280, atk: 32, def: 14, ap: 7 },
  gate: 0.25,   // the two can't go under this share of their health: that is where Sera has to cleanse them
  fetch: 24, bowl: 24, leash: 22
};
export const PET_BATTLE = {
  id: 'petbeast', name: 'Low Level', theme: 'pineroad', arenaName: 'The Deep Woods', cmd: 'hero', slots: 3, ap: { player: 7, enemy: PET.small.ap }, lead: 'roadSera',
  lend: ['roadLucien'], fit: [], pick: ['roadLucien'], music: 'coldTalk', enemy: ['petBeast'], noSymbol: ['enemy'],
  goalText: 'Wear the two of them down, then finish it with Seraphina’s Art Cleanse.', chip: 'WEAR THEM DOWN', washChip: 'NOW · SERAPHINA’S ART CLEANSE', phaseChips: ['WEAR THEM DOWN', 'PUFFY & RUFFY · CALM THEM DOWN'], phaseWait: 'WAIT FOR IT · NEXT ROUND',
  winTitle: 'GOOD KITTY. GOOD BOY.', win: 'Under all that Quota there were just a cat and a dog.', lose: 'That was not low level. Try again.',
  goal: {
    kind: 'beat', who: 'petBeast', hero: 'roadSera', key: false,
    phases: [{}, {
      music: 'beastFight',   // Justin: the cat and dog track plays until they transform
      below: PET.gate, by: 'cleanse', become: 'petBeastBig', ap: PET.big.ap,
      tell: { every: 2, attacks: [
        { kind: 'prey', name: 'Fetch This!', dmg: PET.fetch, hint: 'Ruffy goes after whoever stands most alone. Get off the purple', chip: 'FETCH THIS! · GET OFF THE PURPLE' },
        { kind: 'ring', reach: 2, name: 'Our Own Water Bowl!', dmg: PET.bowl, hint: 'Fire all around them, two tiles wide. Step back', chip: 'WATER BOWL! · STEP BACK' },
        { kind: 'marks', n: 2, name: 'Two-Legs’ Leash', dmg: PET.leash, hint: 'Puffy aims at two spots at once. Spread out and leave the purple', chip: 'LEASH · LEAVE BOTH SPOTS' }
      ] }
    }]
  },
  // what Puffy shouts when an attack shows, one line after the other; Ruffy adds his part
  rants: {
    'Fetch This!': [['You PRETEND to throw the ball. We remember!', 'Roof!'], ['No more pretending! FETCH THIS!', 'Roof roof!']],
    'Our Own Water Bowl!': [['ONE water bowl! For BOTH of us! He DROOLS in it!', 'Roof.'], ['Our! Own! Water! BOWL!', 'ROOF!']],
    'Two-Legs’ Leash': [['Now YOU wear the leash, two-legs!', 'Roof!'], ['Walkies! How do YOU like it?!', 'Roof roof!']]
  },
  scenes: [null, [
    { focus: 'boss' }, { wait: 900 }, { say: ['Lucien', 'Is it dead?'] }, { say: ['Lucien', '…Are they dead? Sera? Did you KILL these animals?'] },
    { focus: 'both' }, { say: ['Seraphina', '…'] }, { wait: 500 }, { focus: 'boss' },
    { music: 'phase' }, { become: true }, { blast: ['boss', 0x8a4ad8] },
    { say: ['Puffy', 'Look at us. LOOK at us! No one has ever cared for us!'] }, { say: ['Puffy', 'When we want a walk, we want a WALK! When we want food, we want FOOD!'] },
    { say: ['Puffy', 'And I want my KITTY STUFF! Isn’t that right, Ruffy?'] }, { say: ['Ruffy', 'Roof! Roof!'] },
    { focus: 'both' }, { say: ['Lucien', 'WHAT?'] }, { say: ['Seraphina', 'What the hell is this?'] }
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
  petBeast: {
    name: 'Cat and Dog', element: 'Neutral', hp: small.hp, atk: small.atk, def: small.def, move: 4, range: 1, crit: 0, unitClass: 'melee', weakQuota: PET.gate + 0.01,
    role: 'Low level', trait: 'A cat sitting on a dog, each with a broken Quota watch. Wear them down, then Seraphina’s Art Cleanse washes it off.'
  },
  petBeastBig: {
    name: 'Puffy & Ruffy', element: 'Neutral', hp: big.hp, atk: big.atk, def: big.def, move: 4, range: 1, crit: 0.05, tall: 2, unitClass: 'melee', shrinks: 'petBeast',
    role: 'Not low level', trait: 'The Quota they carry is far too strong to be washed off. Their big attacks show in purple a turn ahead: Fetch This!, Our Own Water Bowl!, Two-Legs’ Leash.'
  }
};
