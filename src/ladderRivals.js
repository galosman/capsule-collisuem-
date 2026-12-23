// Coliseum Ladder rivals (v2.19, Justin: the ladder opponents are no longer the commanders).
// Five original fighters, one per stage, each drawn as a pixel-art sprite that fits the stage's theme.
// Pure data (no DOM): rivalSprites.js turns `sprite` into canvases / images for the UI and the board.
//
// A rival leads the enemy team in place of a Commander. Under the hood it borrows one commander kit
// (`kit`: passive + ULT mechanics from commanders.js / rules.js) so the ladder keeps its tuned difficulty,
// but everything the player sees (name, passive, ULT, colours, effects) is the rival's own.

import { AUCTIONEER, AUCTIONEER_SPRITE } from './blackMarket.js';

export const RIVALS = [
  {
    id: 'gatekeeper', name: 'Brakka', title: 'Gatekeeper of the Coliseum', kit: 'mist',
    colors: { primary: '#D0302C', accent: '#C08A3A' }, glow: 0xffb050, bg: ['#5a3a1a', '#1a1208'],
    passive: { name: 'Drill March', desc: 'Stride monsters get +1 move.' },
    ult: { name: 'Shield Wall', desc: 'Locked shields cover the whole team: their units cannot be targeted or damaged during the next turn.' },
    fx: { fog: 0xffd9a0 },
    introDialogue: ['Nobody walks into the Coliseum without going through me.', 'Shields up. Show me what you brought.'],
    victoryLine: 'The gate holds. Come back stronger.',
    defeatLine: 'Ha! The gate is open. Go on, then.'
  },
  {
    id: 'tidecaller', name: 'Nerissa', title: 'The Tidecaller', kit: 'solar', passiveElement: 'Water', passivePct: 0.15,
    colors: { primary: '#2FB8A8', accent: '#FF6F80' }, glow: 0x4aa6e6, bg: ['#14506e', '#06182a'],
    passive: { name: 'Rising Tide', desc: 'Water monsters deal +15% ATK.' },
    ult: { name: 'Riptide', desc: 'A tidal wave crashes down one row: every foe in it (Commander included) takes 24 damage and is drenched for 12 at the start of each of their next 2 turns.' },
    fx: { row: [0x2a8fe0, 0x9fe4ff], burn: 0x4ab0ff, rowText: 'A riptide crashes down row', caught: 'dragged under', burnWord: 'drenched' },
    introDialogue: ['The basin floods when I sing.', 'Your monsters will learn to swim, or sink.'],
    victoryLine: 'The tide always comes back in.',
    defeatLine: 'You kept your head above water. Impressive.'
  },
  {
    id: 'ashborn', name: 'Sekhar', title: 'The Ashborn, Flame Priest of Khemet', kit: 'uplink',
    colors: { primary: '#FF7A1A', accent: '#E2B444' }, glow: 0xff7a1a, bg: ['#6a2410', '#1a0806'],
    passive: { name: 'Stoke the Pyre', desc: '+1 AP on every 3rd turn of theirs.' },
    ult: { name: 'Firestorm', desc: 'Double AP: a full extra set of AP this turn.' },
    fx: {},
    introDialogue: ['The citadel burned once. I was born in its ashes.', 'Step onto the rifts, if you dare.'],
    victoryLine: 'Ash to ash. You were kindling.',
    defeatLine: 'The fire dims... but it never dies.'
  },
  {
    id: 'ironwood', name: 'Old Thorne', title: 'Warden of Ironwood', kit: 'grace',
    colors: { primary: '#5A8A3A', accent: '#9AD84E' }, glow: 0x9ad84e, bg: ['#24401a', '#0a1408'],
    passive: { name: 'Sap Bloom', desc: 'At the start of their turn, every monster of theirs heals 12 HP.' },
    ult: { name: 'Regrowth', desc: 'Revive one fallen monster at 50% HP next to the leader, shielded (its next hit is halved). It can act this turn.' },
    fx: { revive: 0x9ad84e },
    introDialogue: ['These woods were old before your Coliseum was a pile of stones.', 'Cut them down. They grow back.'],
    victoryLine: 'Roots run deeper than blades.',
    defeatLine: 'Hm. Even old oaks fall. Go on, sapling.'
  },
  {
    id: 'champion', name: 'Valen Skyreign', title: 'The Undefeated Champion', kit: 'march',
    colors: { primary: '#3A74E0', accent: '#F2D464' }, glow: 0xbfe0ff, bg: ['#2a4a8a', '#0a1430'],
    passive: { name: 'Unbowed', desc: 'Each time one of their monsters falls, the rest gain +2 ATK (up to +4).' },
    ult: { name: 'Final Bout', desc: 'Every monster of theirs gets one free move and one free attack this turn.' },
    fx: {},
    introDialogue: ['Above the clouds, nobody has ever beaten me.', 'Mind the gaps. The fall is a long one.'],
    victoryLine: 'Undefeated. Still.',
    defeatLine: 'So this is what losing feels like. Wear the crown well.'
  }
];
export const RIVAL_IDS = RIVALS.map((r) => r.id);
export const rivalForStage = (i) => RIVALS[i] || null;

// Story-mode bosses (v2.22): same shape as a rival, fought in the exploration hub, not on the ladder.
export const HUB_BOSSES = [
  {
    id: 'warden', name: 'Ankhara', title: 'Warden of the Seal', kit: 'solar', passiveElement: 'Fire', passivePct: 0.15,
    colors: { primary: '#E2B444', accent: '#1F8A86' }, glow: 0xffc860, bg: ['#7a4a14', '#1a0e06'],
    passive: { name: 'Sunken Sun', desc: 'Fire monsters deal +15% ATK.' },
    ult: { name: 'Seal of Sands', desc: 'The seal cracks open on one row: every foe in it (Commander included) takes heavy damage and is cursed for a few turns.' },
    fx: { row: [0xe2b444, 0xfff0b0], burn: 0xff9a2a, rowText: 'The seal cracks open on row', caught: 'buried in sand', burnWord: 'cursed' },
    introDialogue: ['No one crosses the border while I keep the seal.', 'Ashford sends a scrap-runner? Then let the sands judge you.'],
    victoryLine: 'The seal holds. Crawl back to your snow.',
    defeatLine: 'The seal... is broken. Go, then. Khemet is open to you.'
  },
  // v2.39 Therma City: the Mayor herself, on her own commander kit and 3D model (`photo` = no pixel sprite).
  {
    id: 'mayor', name: 'Mayor Therma', title: 'Voice of the Northeast', kit: 'therma', photo: 'assets/avatars/therma.webp',
    colors: { primary: '#5FA8E8', accent: '#141A2A' }, glow: 0x6ec8ff, bg: ['#2a4a72', '#0a1020'],
    // v2.40: her commander kit was reworked to Justin's Quota notes (Clear Head + Glasses Off).
    passive: { name: 'Clear Head', desc: 'Her monsters take 10% less damage and shake off stun, freeze, burn, Mark, Spotted and Calm at the start of her turns.' },
    ult: { name: 'Glasses Off', desc: 'She takes her glasses off: a 3×3 of your units is CALMED (no attacks or abilities next turn), or a 3×3 of hers is HYPED (+25% damage, +1 move).' },
    fx: {},
    introDialogue: ['You want the Azurea line? Then show me you can hold a city together.', 'Crowd! Hype them up for me. Freedom at all costs!'],
    victoryLine: 'Calm down, scrap-runner. My city, my rules.',
    defeatLine: 'Fine. You fight like this city: messy, loud, and still standing.'
  },
  AUCTIONEER   // v2.77 the Quota Black Market (blackMarket.js)
];
export const rivalById = (id) => RIVALS.find((r) => r.id === id) || HUB_BOSSES.find((r) => r.id === id) || null;
// createState options for a hub boss fight (like rivalSetup for the ladder).
export function bossSetup(id) {
  const r = HUB_BOSSES.find((b) => b.id === id); if (!r) return null;
  return { kit: r.kit, rival: { team: 'enemy', id: r.id, name: r.name, element: r.passiveElement || null, pct: r.passivePct || null } };
}

// Pixel sprites: 20 x 28, layers drawn in order ('.' = transparent), `pal` maps a letter to a colour.
export const SPRITE_W = 20, SPRITE_H = 28;
export const SPRITES = {
  auctioneer: AUCTIONEER_SPRITE,
  gatekeeper: {
    pal: {k: '#1b1420', b: '#c08a3a', B: '#7a5420', h: '#f4cf78', r: '#d0302c', R: '#7a1418', s: '#e2a878', S: '#a86c48', e: '#1b1420', m: '#8a4a34', t: '#b02a2e', l: '#6a4424', g: '#c8d0d8', w: '#8a6034'},
    layers: [
      [
        '........rr..........',
        '.......rrRr.........',
        '......krRrrk........',
        '.....kbhbbbbk.......',
        '....kbhbbbbbbk......',
        '....kbbbbbbbBk......',
        '....kBBBBBBBBk......',
        '....kBsessesBk......',
        '....kBssssssBk......',
        '....kBssmmssBk......',
        '.....kBssssBk.......',
        '......kkkkkk........',
        '....kkbhhhhbkk......',
        '..kBkbbhhhhbbkBk....',
        '..ksbbbbhhbbbbsk....',
        '..ksbBbbbbbbBbsk....',
        '..ksbbBbbbbBbbsk....',
        '..kskbbbbbbbbksk....',
        '..kSkllllllllkSk....',
        '...ktRtRtRtRtRk.....',
        '...ktRtRtRtRtRk.....',
        '....kRtRtRtRtk......',
        '....ksSk..ksSk......',
        '....klSk..klSk......',
        '....ksSk..ksSk......',
        '....klSk..klSk......',
        '...kllllk.kllllk....',
        '...kkkkkk.kkkkkk....'
      ],
      [
        '................g...',
        '...............ggg..',
        '...............ggg..',
        '................h...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '...............kSk..',
        '...............kSk..',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '................w...',
        '....................'
      ],
      [
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '.kkkkk..............',
        'kbbbbbk.............',
        'kbrrrbk.............',
        'kbrhrbk.............',
        'kbrrrbk.............',
        'kbRrRbk.............',
        'kbbbbbk.............',
        '.kkkkk..............',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................'
      ]
    ]
  },
  tidecaller: {
    pal: {k: '#142030', s: '#f0cdb0', S: '#c0907a', e: '#0f3a5c', m: '#c06070', a: '#2fb8a8', A: '#17746c', c: '#ff6f80', p: '#f4f4ff', d: '#2f73b8', D: '#1c4478', g: '#e6c454', G: '#9a7e2a', f: '#c8f0ff', F: '#4aa6e6'},
    layers: [
      [
        '......c.c.c.........',
        '.....kcpcpck........',
        '....kaaaaaaak.......',
        '...kaaAaaaaaak......',
        '...kaAssssssAak.....',
        '...kasesssesaak.....',
        '...kassssssssak.....',
        '...kAsssmmsssAk.....',
        '..kaAkssssssAaak....',
        '..kaAAkkkkkkAAak....',
        '..kaAkdppppdkAak....',
        '..kAksdddddDskAk....',
        '..kaksdDdddDskak....',
        '..kAksddDdDddska....',
        '..kakSdddddddSka....',
        '...kkkdDdddDdkk.....',
        '....kdddDDdddk......',
        '....kddDddDddk......',
        '...kdDdddddDddk.....',
        '...kddDdDdDdddk.....',
        '..kdddddDdddDddk....',
        '..kdDddDdddDdddk....',
        '.kddddDdddDddddDk...',
        '.kdDddddDdddDdddk...',
        'kFdddDdddDdddDddFk..',
        'kfFFFFFFFFFFFFFFFfk.',
        '.kfFfFfFfFfFfFfFfk..',
        '..kkkkkkkkkkkkkkk...'
      ],
      [
        '...............g.g.g',
        '...............g.g.g',
        '...............ggggg',
        '.................g..',
        '.................G..',
        '.................G..',
        '.................G..',
        '.................G..',
        '.................G..',
        '.................G..',
        '.................G..',
        '................kSk.',
        '................kSk.',
        '.................G..',
        '.................G..',
        '.................G..',
        '.................G..',
        '.................G..',
        '.................G..',
        '.................G..',
        '.................G..',
        '.................G..',
        '.................G..',
        '.................G..',
        '....................',
        '....................',
        '....................',
        '....................'
      ]
    ]
  },
  ashborn: {
    pal: {k: '#140e12', n: '#e2b444', N: '#8a6420', o: '#2e2630', s: '#9a6040', S: '#6a3e28', e: '#ffb030', m: '#4a2418', r: '#3a2a32', R: '#ff5a20', t: '#2fb5a8', f: '#ff7a1a', F: '#ffd860', w: '#6a4a2a'},
    layers: [
      [
        '.......kkkkkk.......',
        '......knononok......',
        '.....knonononok.....',
        '....knonononononk...',
        '....knkkkkkkkkok....',
        '...knokssssssknok...',
        '...knoksessesknok...',
        '...knoksssssskonk...',
        '...knokssmmssknok...',
        '...kNokkssssktkNk...',
        '...kNk.kkkkkk.kNk...',
        '....kntnntnnntnk....',
        '...kssntnnnntnssk...',
        '...ksSknnnnnnkSsk...',
        '...ksSkrrRrrrkSsk...',
        '...ksSkrrRrrrkSsk...',
        '...kSkrrrRrrrrkSk...',
        '....kkrrrRrrrrkk....',
        '....knnnnRnnnnnk....',
        '....krrrrRrrrrrk....',
        '....krrrrRrrrrrk....',
        '...krrrrrRrrrrrrk...',
        '...krrrrrRrrrrrrk...',
        '...kRrrrrRrrrrrRk...',
        '...kRRRRRRRRRRRRk...',
        '....kkSSkkkkSSkk....',
        '....kssSk..kSssk....',
        '....kkkkk..kkkkk....'
      ],
      [
        '..F.................',
        '.FfF................',
        '.fRf................',
        '..f.................',
        '.nkn................',
        'n...n...............',
        'n...n...............',
        '.nnn................',
        '..n.................',
        '..w.................',
        '..w.................',
        '..w.................',
        '..w.................',
        '..w.................',
        '.kSk................',
        '.kSk................',
        '..w.................',
        '..w.................',
        '..w.................',
        '..w.................',
        '..w.................',
        '..w.................',
        '..w.................',
        '..w.................',
        '..w.................',
        '..w.................',
        '..w.................',
        '....................'
      ]
    ]
  },
  ironwood: {
    pal: {k: '#12180e', w: '#7a5230', W: '#4a3018', m: '#5a8a3a', M: '#36561f', l: '#9ad84e', s: '#d8a880', S: '#a07658', e: '#c8ff70', b: '#ecece4', B: '#b4b4aa', o: '#8a6a40'},
    layers: [
      [
        '..W...........W.....',
        '..WW.........WW.....',
        '...Ww.......wW......',
        '..W.Ww.....wW.W.....',
        '....kWwkkkkwWk......',
        '....kmmMmmmmmk......',
        '...kmMmmmmmmMmk.....',
        '...kMkkkkkkkkMk.....',
        '...kmkSeSSeSkmk.....',
        '...kmkssssssskmk....',
        '...kMkbsssssbkMk....',
        '...kmkbbbbbbbkmk....',
        '..kmMkBbbbbbBkMmk...',
        '..kmMwkbbbbbkwMmk...',
        '..kmkwwkbBbkwwkmk...',
        '..kMksowwbwwoskMk...',
        '..kmkSwowwwowSkmk...',
        '..kMMkwwWwwWwkMMk...',
        '...kmkwwwWwwwkmk....',
        '...kmMwWwwwWwMmk....',
        '...kmmMwwwwwMmmk....',
        '..kmmMmmmmmmmMmmk...',
        '..kMmmMmMmMmMmmMk...',
        '..kmMmmmMmmmMmmmk...',
        '..kMmMmMmMmMmMmMk...',
        '...kkkWWkkkWWkkk....',
        '....kWWWk.kWWWk.....',
        '....kkkkk.kkkkk.....'
      ],
      [
        '................l.l.',
        '...............lMlll',
        '................lWl.',
        '.................W..',
        '.................W..',
        '.................W..',
        '.................W..',
        '.................w..',
        '.................w..',
        '.................w..',
        '.................w..',
        '.................w..',
        '.................w..',
        '.................w..',
        '.................w..',
        '................kSk.',
        '................kSk.',
        '.................w..',
        '.................w..',
        '.................w..',
        '.................w..',
        '.................w..',
        '.................w..',
        '.................w..',
        '.................w..',
        '.................w..',
        '.................w..',
        '....................'
      ]
    ]
  },
  champion: {
    pal: {k: '#141828', y: '#f2d464', Y: '#c09a30', l: '#7ed060', s: '#f0c8a0', S: '#c0906c', e: '#1e3a78', m: '#b06a5a', a: '#e8eef8', A: '#9eb0cc', c: '#3a74e0', C: '#1f4296', g: '#e4f0ff', G: '#8aa0c4', h: '#d4a032'},
    layers: [
      [
        '....................',
        '.....lkl.lkl........',
        '....kylyklykyk......',
        '...kyyYyyyyYyyk.....',
        '...kyYyyyyyyYyk.....',
        '...kyysssssyyyk.....',
        '...kYsesssessYk.....',
        '...kysssssssyyk.....',
        '...kyssssmsssyk.....',
        '....kkssssssskk.....',
        '.....kkkkkkkk.......',
        '...kkaaaaaaaakk.....',
        '..kcAaaagaaaaAck....',
        '..kcaAaaggaaAack....',
        '..kCsaAaagaaAask....',
        '..kCsAaaaaaaaAsk....',
        '..kcSkaaaaaaakSk....',
        '..kCckhhhhhhhkck....',
        '..kcCkaAaaaAakCk....',
        '..kCckaaAAAaakck....',
        '..kccCkaaaaakCck....',
        '..kCcckaAkAakcck....',
        '..kcCckaAkAakcCk....',
        '...kCckaAkAakcck....',
        '....kkkaAkAakkk.....',
        '.....kaAk.kAak......',
        '.....kaAk.kAak......',
        '.....kkkk.kkkk......'
      ],
      [
        '....................',
        '................g...',
        '...............ggg..',
        '...............gGg..',
        '...............gGg..',
        '...............gGg..',
        '...............gGg..',
        '...............gGg..',
        '...............gGg..',
        '...............gGg..',
        '...............gGg..',
        '..............hhhhh.',
        '................h...',
        '...............kSk..',
        '...............kSk..',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................',
        '....................'
      ]
    ]
  },
  warden: {
    pal: {k: '#120c10', d: '#24202c', t: '#3ef0e0', y: '#e2b444', Y: '#9a6a1a', w: '#e8dcc0', r: '#1f8a86', g: '#8a5a1a', o: '#ff9a2a'},
    layers: [
      [
        '....kk........kk....',
        '....kdk......kdk....',
        '....kddk....kddk....',
        '....kddkkkkkkddk....',
        '....kddddddddddk....',
        '....kdtddddddtdk....',
        '....kddddddddddk....',
        '.....kddddddddk.....',
        '......kddddddk......',
        '.......kddddk.......',
        '........kkkk........',
        '...yyYyyYyyYyyYyy...',
        '..yyYyyYyyyyYyyYyy..',
        '..kdwwwwwwwwwwwwdk..',
        '..kdwwwwywwywwwwdk..',
        '..kdwwwwwwwwwwwwdk..',
        '..kdwwwwwwwwwwwwdk..',
        '..kdwwwwyyyywwwwdk..',
        '..kdkyyyyyyyyyykdk..',
        '...kwwwwrwwrwwwwk...',
        '...kwwwrwwwwrwwwk...',
        '...kwwrwwwwwwrwwk...',
        '....kwwwwwwwwwwk....',
        '....kddk....kddk....',
        '....kddk....kddk....',
        '....kddk....kddk....',
        '...kyyyk....kyyyk...',
        '...kkkkk....kkkkk...'
      ],
      [
        '.................ooo',
        '.................oYo',
        '.................ooo',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '.................dd.',
        '.................dd.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '..................g.',
        '....................'
      ]
    ]
  },
};
// The merged sprite as rows of palette letters.
export function spriteRows(id) {
  const s = SPRITES[id]; if (!s) return null;
  const rows = [];
  for (let y = 0; y < SPRITE_H; y++) {
    let r = '';
    for (let x = 0; x < SPRITE_W; x++) {
      let c = '.';
      for (const L of s.layers) { const ch = (L[y] || '')[x]; if (ch && ch !== '.') c = ch; }
      r += c;
    }
    rows.push(r);
  }
  return rows;
}
// createState options for a ladder fight at stage i: the enemy leads with the rival's kit under its name.
export function rivalSetup(i) {
  const r = RIVALS[i]; if (!r) return null;
  return { kit: r.kit, rival: { team: 'enemy', id: r.id, name: r.name, element: r.passiveElement || null, pct: r.passivePct || null } };
}
