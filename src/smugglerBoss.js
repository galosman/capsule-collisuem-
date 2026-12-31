// The smuggler behind the vault door, ROUGH VERSION (2026-12-30). Data only: his numbers, his fight and the few lines around it.
// Justin's so far: "probably gonna be a really deformed mob boss mixed with a clown because of his constant interactions with the market his quota
// is all fucked up"; Kwame ties him up two or three times, then a window of one to two turns for Seraphina's cleanse; people go down instead of out.
// NOT Justin's yet, so plain on purpose: his name, his drawing (a black shape), the names of his attacks and every line. Don't make any up (tested).
// How the ropes, the window and the downed work: wrapBoss.js. Which numbers do what: SMUGGLER, `atk` first, then `ap`; `hp` hardly matters (the cleanse takes a share).
// Check: node tools/story-sim.mjs 200 facboss (NEED=2 = two strings instead of three)
import { WRAP } from './wrapBoss.js';

export const SMUGGLER = { hp: 400, atk: 36, def: 16, move: 3, ap: 7, wrap: { ...WRAP }, sweep: 24, spots: 22, slam: 24 };
export const SMUGGLER_UNITS = {
  smBoss: {
    name: 'The Smuggler', element: 'Neutral', human: true, hp: SMUGGLER.hp, atk: SMUGGLER.atk, def: SMUGGLER.def, move: SMUGGLER.move, range: 1, crit: 0.05, model: 'smBoss', coat: 0x17141c, hat: 0x0c0a10, tall: 2, unitClass: 'melee',
    role: 'Boss', trait: `Loose, only ${Math.round(100 * SMUGGLER.wrap.shell)}% of every hit gets through. With ${SMUGGLER.wrap.need} of Kwame's strings on him at once he can't move for ${SMUGGLER.wrap.turns} turns and takes full damage, and Seraphina's Art Cleanse takes ${Math.round(100 * SMUGGLER.wrap.wash)}% of his health, once each time. Then he breaks out and it starts over. He tears off a string every turn.`
  }
};
export const SMUGGLER_BATTLE = {
  id: 'facboss', name: 'Behind the Door', theme: 'facFoundry', arenaName: 'The Foundry', cmd: 'hero', slots: 4, ap: { player: 8, enemy: SMUGGLER.ap }, music: 'stage5',
  lead: 'roadSera', lend: ['roadLucien', 'huntGuard'], fit: [], pick: ['huntGuard', 'roadLucien'], noSymbol: ['enemy'], enemy: ['smBoss', 'smGuard', 'smRunner'],
  goalText: `Get ${SMUGGLER.wrap.need} of Kwame's strings on him at once. Then you have ${SMUGGLER.wrap.turns} turns: Art Cleanse and everything else you have. Whoever falls can be healed back up for one turn.`,
  chip: 'TIE HIM UP', winTitle: 'HE STAYS DOWN', win: 'Behind the door it is quiet.', lose: 'Without Seraphina and Kwame nobody can finish this. Try again.',
  goal: {
    kind: 'beat', who: 'smBoss', hero: 'roadSera', key: false, wrap: SMUGGLER.wrap, downs: true, needs: ['roadSera', 'huntGuard'],
    tell: { first: 2, every: 2, attacks: [
      { kind: 'ring', reach: 1, name: 'Big Swing', dmg: SMUGGLER.sweep, hint: 'He swings at everything next to him. Step back, or tie him up first', chip: 'BIG SWING · STEP BACK' },
      { kind: 'marks', n: 2, name: 'Hot Iron', dmg: SMUGGLER.spots, hint: 'Iron comes down on two spots. Spread out and leave the purple', chip: 'HOT IRON · LEAVE THE PURPLE' },
      { kind: 'cross', name: 'Ground Slam', dmg: SMUGGLER.slam, hint: 'One whole row and one whole column shake. Stand off the lines', chip: 'GROUND SLAM · OFF THE LINES' }
    ] },
    waves: [4, 7, 10, 13].map((turn, i) => ({ turn, types: [i % 2 ? 'smLookout' : 'smRunner'], at: i % 2 ? [[9, 0]] : [[0, 0]] }))
  },
  rows: ['P.........', '.LLL..L...', '.LL....L..', '.L.C..P.L.', '..........', '..........', '.L.P..C.L.', '..L....LL.', '...L..LLL.', '.........P'],
  places: { player: [[4, 9], [5, 7], [4, 7], [5, 8]], enemy: [[5, 2], [4, 3], [5, 1]] }
};
