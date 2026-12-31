// Therma vs. Valen (v2.208, FIRST PLAYABLE PROTOTYPE, testers only): one long boss fight in three phases. Data only: every word, the
// place, the people, the numbers and the three scenes in between are in this file.
//
// Justin's design (2026-12-29): phase 1 normal for a couple of turns. Then Therma goes into Valen's mind to calm him; the shockwave of his
// 500 year war hits back, her limiter glasses don't work here, and she is locked into her ICE form ("Therma, are you okay?"). Then Valen
// brutally hits two teammates, she snaps ("That doesn't give you permission to act the way you've been acting") and is locked into FLAME
// mode. The music shifts with every phase. The ending (cutscene 3) is STILL OPEN: what is in `last` is a placeholder.
// LOCKED CANON (Justin 2026-12-29, don't add to it): the place is CRIMSONBURG, an abandoned medieval city and castle in the 500 year war
// wasteland, sealed in a Quota simulation. All tech dies inside, her glasses too. Valen is the undefeated king: his Quota makes him keep
// fighting, he has never lost, he lost his mind and is depressed, confused and lonely under it. He hoards a Quota artifact; Therma's new
// tech found it. His ULT re-summons the dead: two undead royal allies, FORMER KING CASSIUS and FIRST MAIDEN. Their kits and lines are
// open, so they never speak. Art: Justin's sheets (tools/cut-royals.py). First Maiden = Justin 2026-12-29: "a buff character for Valen
// supporting whatever her king needs"; how exactly (ability `attend`, kingNeeds in rules.js) and all numbers are Claude's picks. The Enforcers (Kael) arrive at the same time, held off by Kwame
// and Sora: a developing beat, left out of this version.
// Claude's picks, not confirmed: Kwame, Sora and Nadia as the squad, all other words, his other attacks, every number.
//
// How the phases work = goal.phases in rules.js (his health stops at `below` until the phase is over, so no burst can skip one).
// How the scenes in between are played = phasePlay.js, its header lists what a scene can do.
import { STRING_ABILITY } from './stringLoop.js';
import { BONES } from './deadCall.js';
import { RED_ARC } from './rage.js';
import { ARROW_REIGN } from './arrowReign.js';

const FACE = 'assets/sprites/', WON = 'won:valen';

/* ------------------------------ how hard it is ------------------------------ */
// Easier: lower `hp` first, then `ap`, then the `dmg` of the big attacks. Check with: node tools/valen-sim.mjs 80 (HP=, ATK=.. try other numbers)
export const VALEN = {
  hp: 300, atk: 29, def: 20, playerAp: 8, ap: 5,
  ice: { below: 0.72, turn: 3, ap: 5 },        // phase 2 at 72% health, or in round 3. How he calls the dead: deadCall.js
  fire: { below: 0.55, ap: 7, strike: { n: 2, part: 0.45 }, heal: 0.7 },   // phase 3 at 55%: two teammates lose 45% (never the last point)
  reign: { cost: 0, range: 5 }   // Cassius' Arrow Reign here: free like the First Maiden's skill, or Valen would never leave him the AP for it
};
const HINT = 'Get off the purple';
const FIELD_TELL = { first: 2, every: 2, attacks: [
  { kind: 'band', width: 2, name: 'Crimson Charge', dmg: 26, hint: HINT, chip: 'CHARGE · OFF THE PURPLE' },
  { kind: 'cross', name: 'Crimson Cross', dmg: 28, hint: HINT, chip: 'CRIMSON CROSS · OFF THE PURPLE' }
] };
const ICE_TELL = { every: 2, attacks: [
  { kind: 'marks', n: 3, name: 'Falling Swords', dmg: 24, hint: HINT, chip: 'SWORDS · SPREAD OUT' },
  { kind: 'band', width: 2, name: 'Crimson Charge', dmg: 26, hint: HINT, chip: 'CHARGE · OFF THE PURPLE' }
] };
const FIRE_TELL = { every: 2, attacks: [
  { kind: 'ring', reach: 2, name: 'Five Hundred Years', dmg: 34, hint: 'Get well away from him', chip: 'STEP BACK FROM HIM' },
  { kind: 'cross', name: 'Crimson Cross', dmg: 32, hint: HINT, chip: 'CRIMSON CROSS · OFF THE PURPLE' }
] };

/* ------------------------------ the way in ------------------------------ */
// '#' castle wall  'W' low wall  'x' a heap of swords  'L' dead torch  'r' the old road
export const VALEN_ZONE = {
  id: 'warfield', name: 'Crimsonburg', short: 'CRIMSONBURG', theme: 'warfield', w: 26, h: 14, scatter: 0, alone: true, walker: 'cmd:therma', spawn: { x: 3.4, z: 7.4, face: Math.PI / 2 },
  rects: [[0, 0, 25, 1, '#'], [0, 2, 1, 5, '#'], [0, 9, 1, 13, '#'], [2, 13, 25, 13, 'W'], [25, 2, 25, 12, 'W'], [0, 6, 24, 8, 'r']],
  cells: [[5, 3, 'x'], [8, 11, 'x'], [11, 3, 'x'], [13, 11, 'x'], [16, 3, 'x'], [22, 4, 'x'], [22, 11, 'x'], [18, 11, 'x'], [7, 4, 'L'], [15, 10, 'L'], [3, 10, 'x']],
  encounters: [{ id: 'valen', type: 'valenBoss', x: 21, z: 7, name: 'Valen', human: true, team: [], gold: 0, blurb: 'Undefeated for five hundred years.', when: 'seen:vl-gate', until: WON }],
  caches: [], trader: null, exits: [], signs: [], labels: [], spots: [], doors: [], life: { crows: 6, sit: 5 },
  npcs: [
    { id: 'v-kwame', art: 'warKwame', scale: 0.98, x: 6, z: 6, face: Math.PI / 2, lines: ['My radio is off. For once I didn’t do that.'] },
    { id: 'v-sora', art: 'warSora', scale: 0.95, x: 5, z: 8, face: Math.PI / 2, lines: ['My scanner died. I still have bandages.'] },
    { id: 'v-nadia', art: 'warNadia', scale: 0.98, x: 7, z: 8, face: Math.PI / 2, lines: ['The baton is just a stick now. Fine. I like sticks.'] },
    { id: 'v-end', art: 'valenBoss', scale: 0.95, x: 20, z: 7, face: -Math.PI / 2, lines: ['...'], when: WON }
  ],
  scenes: {}
};

/* ------------------------------ the words ------------------------------ */
export const VALEN_SPEAKERS = {
  warTherma: { name: 'Therma', color: '#6ec8ff', img: 'assets/avatars/therma.webp' },
  warKwame: { name: 'Kwame', color: '#ffc46a', img: FACE + 'kwame/face.png' },
  warSora: { name: 'Sora', color: '#9fe8d8', img: FACE + 'sora/face.png' },
  warNadia: { name: 'Nadia', color: '#b8a8ff', img: FACE + 'tcNadia.png' },
  warValen: { name: 'Valen', color: '#ff7a7a', img: FACE + 'valen.png' }
};
const line = (who) => (text, more) => ({ who, text, ...more });
const N = line('narrator'), T = line('warTherma'), K = line('warKwame'), S = line('warSora'), D = line('warNadia'), V = line('warValen');
export const VALEN_SCENES = {
  'vl-gate': [
    N('Crimsonburg. One step through the gate, and every light goes out.', { focus: { x: 5, z: 7 }, zoom: 1.2 }),
    K('Radio’s dead. For once it wasn’t me.'),
    S('Detector too. But this is where it pointed. The artifact is in here.'),
    N('Therma taps her glasses. The little blue light doesn’t come back.', { focus: null }),
    T('My limiter is off as well. Stay close to me, and keep it calm.'),
    N('Swords and arrows, thousands of them, all the way to the castle.', { focus: { x: 14, z: 6 }, zoom: 0.9 })
  ],
  'vl-meet': [
    N('Somebody stands between the swords.', { focus: { x: 21, z: 7 }, zoom: 1.35 }),
    T('Valen? My name is Therma. I’m not here to fight you.'),
    V('Everyone who comes here comes to fight.'),
    T('How long have you been out here by yourself?'),
    V('…By myself?'),
    N('For a moment he looks around, as if he had lost something.'),
    V('No. The war isn’t over. It isn’t over!'),
    D('Mayor. He’s lifting the sword.')
  ],
  'vl-after': [
    N('Five hundred years, and nobody ever brought him to his knees.', { focus: { x: 20, z: 7 }, zoom: 1.3 }),
    S('Therma? …Is that still you?'),
    T('Ask me again when my hands stop shaking.', { focus: null }),
    N('To be continued.')
  ]
};
export const VALEN_MISSION = {
  id: 'valenWar', zone: 'warfield', name: 'Crimsonburg', base: 'therma', party: [], chapter: true,
  art: ['valen', 'valenBoss', 'warKwame', 'warSora', 'warNadia', 'sora', 'tcNadia', 'thermaMoods', 'thermaIce', 'thermaFire', 'undeadCassius', 'undeadMaiden', 'boneSoldier', 'cassius', 'firstMaiden'],
  coda: 'Prototype: how this ends isn’t written yet.',
  steps: [
    { k: 'scene', id: 'vl-gate', music: 'coldTalk' },
    { k: 'walk', id: 'vl-field', music: 'coldTalk', to: [17, 7], r: 1.8, goal: 'Walk toward the castle' },
    { k: 'scene', id: 'vl-meet', music: 'coldTalk' },
    { k: 'battle', fight: 'valen', auto: true, music: 'coldTalk', goal: 'Get through to Valen' },
    { k: 'scene', id: 'vl-after' }
  ]
};

/* ------------------------------ the scenes between the phases (phasePlay.js) ------------------------------ */
export const MIND_MOVIE = { src: 'assets/cutscenes/valen_mind.mp4', poster: 'assets/cutscenes/valen_mind.jpg', band: true };   // cut from Justin's Valen movie
const INTO_ICE = [
  { music: null }, { focus: 'both' }, { say: ['Therma', 'Swords won’t reach him. I have to go in there myself.'] },
  { turn: ['her', 'boss'] }, { pose: ['her', 'skill'] }, { ring: ['boss', 0x7cc0ff, 3] }, { say: ['Therma', 'Valen. Show me what you see.'] },
  { fade: 'white' }, { movie: MIND_MOVIE }, { fade: 'clear' },
  { focus: 'both' }, { pose: ['boss', 'hit'] }, { wait: 500 }, { blast: ['boss', 0xff2a3a] }, { say: ['Valen', 'GET OUT OF MY HEAD!'] },
  { form: true }, { music: 'phase' }, { focus: 'her' },
  { say: ['Kwame', 'Therma, are you okay?'] },   // Justin's line
  { say: ['Therma', 'So many of them… s-stay back. Please. Everybody stay back.'] },
  { say: ['Nadia', 'Her glasses can’t pull her out of it. We hold until she can.'] },
  { card: ['ICE COLD', 'THERMA IS LOCKED IN HER ICE FORM', '#9fe0ff'] }, { raise: true }   // his ULT: the dead stand up
];
const INTO_FIRE = [
  { music: null }, { focus: 'boss' }, { say: ['Valen', 'The war isn’t over!'] },
  { strike: true }, { wait: 500 },
  { focus: 'her' }, { say: ['Sora', 'Therma… we’re okay… don’t…'] }, { wait: 350 },
  { say: ['Therma', 'I was in your head. I know how lonely it is in there.'] },
  { say: ['Therma', 'That doesn’t give you permission to act the way you’ve been acting.'] },   // Justin's line
  { form: true }, { music: 'phase' }, { blast: ['her', 0xff6a1e] },
  { say: ['Kwame', 'Everybody get behind something. NOW.'] },
  { card: ['CRASH OUT', 'THERMA IS LOCKED IN FLAME MODE · FULL AP · MELTDOWN READY', '#ff8a3a'] }, { raise: true }
];
// PLACEHOLDER ending: Justin hasn't decided how it ends (cutscene 3).
const ENDING = [
  { music: null }, { focus: 'both' }, { gone: true }, { pose: ['boss', 'ko'] }, { wait: 1500 },
  { say: ['Valen', '…I don’t lose.'] }, { say: ['Therma', 'I know. You can stop now.'] }
];

/* ------------------------------ the fight ------------------------------ */
export const VALEN_BATTLE = {
  id: 'valen', name: 'The Undefeated King', theme: 'warfield', arenaName: 'Crimsonburg', cmd: 'hero', slots: 5, ap: { player: VALEN.playerAp, enemy: VALEN.ap }, lead: 'thermaMoods',
  lend: ['warKwame', 'warSora', 'warNadia'], fit: [], pick: ['warKwame', 'warSora', 'warNadia'], fixed: true, music: 'warField',
  enemy: ['valenBoss'], noSymbol: ['enemy'], ownHp: 1.25,   // your commander's health
  goalText: 'Get through to Valen. Therma has to stay standing.', chip: 'VALEN · KEEP THERMA STANDING', lose: 'Therma is down. He still has never lost. Try again.', winTitle: 'HE KNEELS', win: 'Nobody ever got this far.',
  arrive: 'Valen re-summons the dead', caller: 'valenBoss',
  phaseChips: ['PHASE 1 · KEEP THERMA STANDING', 'PHASE 2 · THERMA IS ICE', 'PHASE 3 · FLAME MODE'],
  phaseWait: 'HE STILL STANDS · END YOUR TURN',
  scenes: [null, INTO_ICE, INTO_FIRE],
  last: { kind: 'phases', steps: ENDING, log: 'Valen is on his knees. For the first time in five hundred years.' },
  goal: {
    kind: 'beat', who: 'valenBoss', keep: 'thermaMoods', fatal: true, key: false, tell: FIELD_TELL,
    phases: [
      { music: 'warField' },
      { ...VALEN.ice, form: 'cold', music: 'warField', tell: ICE_TELL, dead: true, adds: { types: ['undeadCassius', 'undeadMaiden'], at: [[2, 2], [7, 2]] } },
      { ...VALEN.fire, form: 'hot', music: 'warFlame', tell: FIRE_TELL, fresh: true, ult: true, dead: true }
    ]
  },
  rows: [
    'P...PP...P',
    '..........',
    '.C......C.',
    '....C.....',
    'P........P',
    '...C......',
    '......C...',
    '.C......C.',
    '..........',
    'P...CC...P'
  ],
  places: { player: [[2, 9], [4, 7], [3, 6], [6, 8], [5, 6]], enemy: [[5, 2]] }
};

/* ------------------------------ the people ------------------------------ */
export const VALEN_UNITS = {
  // Not the ladder's champion: this is the story's Valen. Art: Justin's seven sheets (tools/cut-valen.py), manifest id `valen`.
  valenBoss: {
    name: 'Valen', element: 'Neutral', human: true, hp: VALEN.hp, atk: VALEN.atk, def: VALEN.def, move: 3, range: 1, crit: 0.05, model: 'valenBoss', coat: 0x7a1420, hat: 0x3a3c44, unitClass: 'melee', actions: Infinity, caught: true, recall: true, bones: BONES,
    role: 'The Crimson King', trait: 'Human (Neutral). Five hundred years of war, never beaten. He re-summons the dead: whoever fell on his side within the last two turns stands up next to him again. Look for the mark where they fell. He also raises skeletons that move and attack on their own, two at a time. And he notices who keeps healing the others. Every second round he shows a big attack in purple, and it lands as you end your turn. He fights alone, so only his AP limits how often he strikes. The fight has three phases: his health can’t fall past the end of one before it is over.',
    ability: { ...RED_ARC, name: 'Wide Swing' }
  },
  // Cassius is still a PLACEHOLDER fighter: Justin decides his kit. Neither of them has words yet.
  undeadCassius: {
    name: 'Former King Cassius', element: 'Neutral', human: true, hp: 48, atk: 13, def: 10, move: 2, range: 1, crit: 0, model: 'undeadCassius', coat: 0x6a8a8a, hat: 0x3a4a4c, unitClass: 'melee',
    role: 'Undead Royal Ally', trait: 'Undead. Valen can call him back for two turns after he falls. When his arm goes up, look at the red tiles: arrows land there as you end your turn.',
    ability: { ...ARROW_REIGN, ...VALEN.reign }
  },
  undeadMaiden: {
    name: 'First Maiden', element: 'Neutral', human: true, hp: 42, atk: 15, def: 8, move: 3, range: 1, crit: 0, movement: 'stride', model: 'undeadMaiden', coat: 0x6a8a8a, hat: 0x3a4a4c, unitClass: 'melee',
    role: 'Undead Royal · Support', trait: 'Undead. Valen can call her back for two turns after she falls. She gives her king whatever he needs most: frees him, shields him from a crowd, heals him or makes him stronger.',
    support: true, serves: 'valenBoss',
    ability: { id: 'attend', name: 'For My King', kind: 'ally', cost: 0, range: 5, once: true, heal: 14, ward: 20, desc: 'Lifts her lantern for her king within 5 tiles and gives him what he needs most: takes off whatever holds him, else a shield (20 damage) if two or more stand next to him, else 14 health if he is hurt, else +25% damage and +1 move this turn. Never the same shield or heal twice in a row. Free, once per turn.' }
  },
  warKwame: {
    name: 'Kwame', element: 'Neutral', human: true, hp: 148, atk: 24, def: 22, move: 3, range: 1, crit: 0.05, model: 'warKwame', coat: 0x2e2c2a, hat: 0x1e1814, unitClass: 'defender',
    role: 'Tank', trait: 'Human (Neutral). Eight years with Therma. His radio is quiet for the first time.',
    ability: STRING_ABILITY   // String Loop (stringLoop.js), the same for every Kwame
  },
  warSora: {
    name: 'Sora', element: 'Neutral', human: true, hp: 104, atk: 21, def: 15, move: 4, range: 2, crit: 0.05, model: 'warSora', coat: 0xd86a2a, hat: 0x15161c, unitClass: 'melee',
    role: 'Medic', trait: 'Human (Neutral). Everything in her bag that needed a battery is dead. The bandages aren\'t.',
    ability: { id: 'offering', name: 'Hold Still', kind: 'ally', cost: 1, range: 1, heal: 20, self: true, desc: 'Heals herself or an adjacent ally 20 HP and clears stun, freeze, burn, Mark and Spotted.' }
  },
  warNadia: {
    name: 'Nadia', element: 'Neutral', human: true, hp: 122, atk: 29, def: 17, move: 3, range: 1, crit: 0.1, model: 'warNadia', coat: 0x34302c, hat: 0x1e1814, unitClass: 'melee',
    role: 'Security', trait: 'Human (Neutral). Hits the hardest of the four, and never admits what she knocked over on the way.',
    ability: { id: 'mark', name: 'He\'s Open', kind: 'enemy', cost: 2, range: 4, dmgMult: 1.25, turns: 2, desc: 'Calls out where an enemy is open: it takes +25% damage from every attack and ability for 2 turns.' }
  }
};
