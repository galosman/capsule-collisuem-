import { PLACE_NAMES } from './placeNames.js';
// The Quota Black Market (v2.77, Justin's brief + five pictures, saved in /mnt/project-files/black-market/): where Quotas are
// bought and sold, in the main city's southwest, near its western entrance (Therma City is northeast; Justin's map: /mnt/project-files/world-map/), on iron decks hung under the Middle City, above the fog and chimneys of the slums. Pure data, no DOM.
// The walkable look and the battle look are in blackMarketLook.js; hubZones.js adds the zone to ZONES.
//
// `tester: true` = only browsers that have used ?dev see it (and the ways in, `KHEMET_VIADUCT` and `THERMA_SUBWAY`) until Justin opens it:
// then delete that flag and `preview` handling falls away by itself (withPreview in hubZones.js).
//
// The BOND TABLE (south-east booth) is the place kept for Cleo's split-bond scene with her brother. It waits for Justin's
// art. Nothing here names them, shows a look for him, or tells how it ends.
//
// Cells: '.' iron deck  '=' grating  'H' planks  'S' auction stage  'P' lift platform                      (walkable)
//        '~' open air over the slums  '#' iron wall  'K' riveted column  'T' trader  'w' watch counter  'q' quota cart
//        'C' lift cage  'k' bar  'j' table  'M' quota engine  'e' bond table  'U' stairs up  'p' buyer  'L' lamp  'x' crate  'b' barrel  's' sacks
export const MARKET = {
  id: 'market', name: 'Quota Black Market', short: PLACE_NAMES.market.toUpperCase(), theme: 'market', tester: true,
  arena: 'azurea', arenaTheme: 'market',   // fights: the gap map (a shove off the deck is a long way down) in the market's own look
  w: 34, h: 26, scatter: 'the crowd', menuSub: 'STORY MODE · UNDER THE MIDDLE CITY',
  spawn: { x: 7, z: 20.5, face: Math.PI }, travel: { x: 5.5, z: 17.5 },
  rects: [
    [0, 0, 33, 25, '~'], [0, 0, 33, 1, '#'], [0, 0, 1, 25, '#'],
    [2, 2, 18, 6, '.'], [7, 5, 16, 5, '='],                       // the watch dealers' row
    [4, 2, 6, 3, 'T'], [8, 2, 10, 2, 'w'], [12, 2, 14, 2, 'w'],
    [2, 7, 6, 17, '.'], [5, 8, 5, 16, '='],                       // west walkway
    [2, 9, 2, 11, 'w'], [2, 14, 2, 16, 'w'],
    [2, 18, 12, 24, 'P'], [6, 21, 8, 23, '='],                    // cage lift platform
    [3, 21, 4, 22, 'C'], [10, 21, 11, 22, 'C'],
    [7, 9, 13, 11, '.'], [7, 10, 13, 10, '='],                    // walkway to the auction
    [14, 8, 26, 18, '='], [16, 10, 24, 16, '~'],                  // the ring round the stage
    [18, 11, 22, 15, 'S'], [19, 16, 21, 16, 'S'],                 // the stage and its steps
    [19, 4, 20, 5, '='], [21, 2, 32, 6, 'H'], [24, 7, 25, 7, 'H'],// bridge, then the bar
    [23, 3, 28, 3, 'k'],
    [27, 10, 32, 13, '.'], [29, 14, 30, 18, '='],                 // lookout deck, bridge south
    [26, 19, 32, 24, 'H'], [13, 20, 25, 22, '.'], [13, 21, 25, 21, '='], [19, 19, 21, 19, '.'],   // bond office, south walkway
    [29, 21, 30, 22, 'e']
  ],
  cells: [
    [14, 8, '~'], [26, 8, '~'], [14, 18, '~'], [26, 18, '~'], [18, 11, '~'], [22, 11, '~'], [18, 15, '~'], [22, 15, '~'],
    [18, 2, 'K'], [7, 12, 'K'], [2, 18, 'K'], [12, 18, 'K'], [32, 2, 'K'], [32, 19, 'K'], [26, 24, 'K'],
    [21, 12, 'M'], [21, 13, 'M'], [3, 13, 'q'], [2, 13, 'b'], [22, 5, 'j'], [27, 5, 'j'], [31, 4, 'j'],
    [16, 2, 'x'], [17, 2, 'x'], [2, 4, 'b'], [2, 2, 'x'], [3, 2, 'b'], [2, 24, 'x'], [3, 24, 'x'], [2, 23, 's'], [12, 24, 'x'], [12, 23, 's'], [6, 24, 's'],
    [31, 2, 'U'], [32, 10, 'x'], [32, 13, 'x'], [31, 10, 'b'], [21, 2, 'b'], [32, 6, 'b'], [32, 24, 'x'],
    [17, 8, 'p'], [23, 8, 'p'], [14, 14, 'p'], [14, 16, 'p'], [26, 10, 'p'], [26, 15, 'p'], [16, 18, 'p'], [24, 18, 'p'],
    [9, 3, 'p'], [13, 3, 'p'], [30, 5, 'p'], [27, 13, 'p'], [16, 22, 'p'],
    [7, 6, 'L'], [15, 6, 'L'], [6, 7, 'L'], [6, 14, 'L'], [10, 9, 'L'], [13, 11, 'L'], [20, 9, 'L'], [15, 12, 'L'], [25, 13, 'L'], [9, 18, 'L'], [12, 20, 'L'], [17, 20, 'L'], [23, 20, 'L'], [28, 10, 'L'], [27, 24, 'L'], [31, 19, 'L'], [28, 6, 'L']
  ],
  encounters: [
    { id: 'mar-guards', type: 'enforcerRecruit', x: 9.5, z: 20.3, name: 'Lift Guards', gold: 130, human: true,
      team: ['enforcerRecruit', 'bountyHunter', 'thug', 'scrapper', 'ironKnight'], symbolHp: 1.15, blurb: 'Hired guns on the cage lifts. Nobody rides without paying them.',
      looks: { enforcerRecruit: { art: 'mkRedCloak', name: 'Red Cloak Guard' }, bountyHunter: { art: 'mkLookout', name: 'Lift Lookout' }, thug: { art: 'mkBrute', name: 'Lift Brute' }, scrapper: { art: 'mkDealer', name: 'Crooked Dealer' } } },
    { id: 'mar-debt', type: 'thug', x: 20.5, z: 21, name: 'Debt Collectors', gold: 140, human: true,
      team: ['thug', 'scrapper', 'veiledSpy', 'bountyHunter', 'forestGolem'], blurb: 'They collect hours from people who have none left.',
      looks: { thug: { art: 'mkBrute', name: 'Debt Breaker' }, scrapper: { art: 'mkDealer', name: 'Crooked Dealer' }, bountyHunter: { art: 'mkLookout', name: 'Debt Tracker' } } },
    { id: 'mar-cargo', type: 'wraith', x: 30.5, z: 11.7, name: 'Stolen Shipment', gold: 140,
      team: ['wraith', 'shadowFiend', 'flameDragon', 'briarbow', 'tidewarden'], blurb: 'Someone left the crates open. The capsules got out.' },
    { id: 'mar-boss', boss: true, rival: 'auctioneer', ward: 0xff4a5a, type: 'symbol', x: 20, z: 12.6, name: 'The Auctioneer', gold: 400,
      requires: ['mar-guards', 'mar-debt', 'mar-cargo'], locked: 'The bidding is closed to strangers. Settle the lifts, the collectors and the loose shipment first.',
      team: ['bountyHunter', 'thug', 'wraith', 'valkyrie', 'enforcerRecruit'], symbolHp: 0.92, blurb: 'The hammer comes down.', winText: 'The hall goes quiet. The Auctioneer owes you a favour.',
      looks: { bountyHunter: { art: 'mkLookout', name: 'Hall Lookout' }, thug: { art: 'mkBrute', name: 'Hall Brute' }, enforcerRecruit: { art: 'mkRedCloak', name: 'Red Cloak Guard' } } }
  ],
  caches: [
    { id: 'mar-c1', x: 17, z: 3, reward: { gold: 120 } },
    { id: 'mar-c2', x: 29, z: 2, reward: { card: true } },
    { id: 'mar-c3', x: 31, z: 13, reward: { gold: 150 } },
    { id: 'mar-c4', x: 4, z: 24, reward: { gold: 110 } }
  ],
  trader: { x: 5.5, z: 3, face: 0, name: 'Second-Hand Hours', line: 'Hours, days, a whole week. Don’t ask whose.' },
  // `art` = Justin's drawn market people (assets/sprites/mk*.png, loaded when you walk in); the rest are plain townspeople.
  // Every walk of life ends up here (Justin): the rich, the desperate, the ambitious, and the ones who live off them.
  npcs: [
    { id: 'host', x: 7, z: 19, coat: 0x1a1c24, lines: ['Everyone comes down here in the end.', 'Rich politicians. People with nothing left. Ambitious queens.', 'Blue numbers buy. Red numbers beg.'] },
    { id: 'noble', art: 'mkNoble', x: 18, z: 18, coat: 0x2a2438, hat: 0x1c1828, lines: ['Upstairs I vote to close this place. Down here I hold a paddle.', 'The mask? Everyone on the Council owns one.'] },
    { id: 'redcloak', art: 'mkRedCloak', x: 22, z: 18, coat: 0x6a2430, hat: 0x4a1820, lines: ['A throne costs years. I would rather they were someone else’s.', 'Bid against me and I’ll remember your face.'] },
    { id: 'dealer', art: 'mkDealer', x: 11, z: 6, coat: 0x4a3a2c, hat: 0x1c1814, lines: ['Red face, the Quota’s overdue.', 'Blue face, there’s time left on it. Blue costs more.'] },
    { id: 'caseman', art: 'mkCase', x: 5, z: 7, coat: 0x7a6a4c, hat: 0x5a4a34, lines: ['Minutes, hours, a nice clean weekend. Have a look.', 'No refunds. The last owner can’t take it back.'] },
    { id: 'vial', art: 'mkVial', x: 2, z: 12, coat: 0x4a4440, hat: 0x2a2420, lines: ['It’s a good month. My last one. Make me an offer.', 'I sold a year to get up here. Up here isn’t much.'] },
    { id: 'pleader', art: 'mkPleader', x: 2, z: 17, coat: 0x5a4c40, hat: 0x3a3230, lines: ['Please. One day is all he needs.', 'My street’s down there, under the smoke.'] },
    { id: 'lookout', art: 'mkLookout', x: 8, z: 11, coat: 0x3c4a3a, hat: 0x22281e, lines: ['See the iron up there? That’s the Middle City’s floor.', 'They walk on it all day and never look down.'] },
    { id: 'brute', art: 'mkBrute', x: 26, z: 20, coat: 0x2a2220, hat: 0x3a2a20, lines: ['Bond office. Look, don’t lean.', 'Somebody paid well to keep that table empty.'] },
    { id: 'clerk', x: 28, z: 20, coat: 0x2c3038, hat: 0x14161a, lines: ['A split bond is one Quota with two names on it.', 'Share it evenly. Take too much, and the other name pays.'] },
    { id: 'barkeep', x: 25, z: 3, coat: 0xb8ab94, hat: 0x3a2a20, lines: ['Rates go up on the board at dawn.', 'Drinks are cheap. It’s the hours that ruin you.'] }
  ],
  exits: [
    { id: 'khemet', x: 4.5, z: 20.6, label: 'LIFT TO THE WEST ROAD', to: 'khemet', arrive: { x: 29.5, z: 16.5, face: -Math.PI / 2 }, msg: 'Back to Khemet.' },
    { id: 'therma', x: 31.4, z: 2.8, label: 'STAIRS TO THERMA CITY', to: 'therma', arrive: { x: 5.5, z: 20.3, face: 0 }, requires: ['khe-boss'], msg: 'Up through the main city to Therma City. The way is shut until the Seal of Khemet is broken.' },
    { id: 'slums', x: 11, z: 20.6, label: 'LIFT TO THE STREETS BELOW', msg: 'Down to the main city’s back streets. This lift isn’t running yet. Coming soon.' },   // the slums under the market belong to the main city, not to the South (Justin)
    { id: 'bond', x: 30, z: 23.4, label: 'THE BOND TABLE', msg: 'The Bond Table is reserved tonight. One Quota, two names. Coming soon.' }
  ],
  signs: [{ text: 'QUOTA AUCTION', x: 20.5, z: 9.6, y: 4.1 }],
  labels: [{ text: 'WATCH DEALERS', kind: 'trader', x: 11, z: 2.6, y: 3.3 }, { text: 'SECOND-HAND HOURS', kind: 'trader', x: 5.5, z: 3.6, y: 2.9 }, { text: 'THE BAR', kind: 'trader', x: 27, z: 3.6, y: 3.6 }],
  scenes: { enter: 'market-arrive', cleared: 'market-open', bossBefore: 'market-boss', bossWon: 'market-won' }
};

// How the other places reach the market (Justin's world map: it is the first way into the main city from the West, and
// Therma City is the northeast of that same city). Added to those zones for testers only (`preview` in hubZones.js).
export const KHEMET_VIADUCT = {   // the road from Khemet's east wall; opens with the Seal, like the train to Therma City
  rects: [[31, 15, 31, 16, 'V']],
  exits: [{ id: 'market', x: 30.9, z: 16, label: 'VIADUCT TO THE MAIN CITY', to: 'market', arrive: { x: 5.5, z: 20.2, face: Math.PI / 2 },
    requires: ['khe-boss'], msg: 'The viaduct to the main city is shut. Break the Seal of Khemet first.' }]
};
export const THERMA_SUBWAY = {   // the subway stairs that were already there
  rects: [], exits: [{ id: 'market', x: 5, z: 19, label: 'SUBWAY TO THE BLACK MARKET', to: 'market', arrive: { x: 30.5, z: 3.6, face: 0 }, msg: 'Down to the Black Market.' }]
};

// The market's boss, after the man on the stage in Justin's auction picture (same shape as ladderRivals.js HUB_BOSSES).
export const AUCTIONEER = {
  id: 'auctioneer', name: 'The Auctioneer', title: 'Hammer of the Black Market', kit: 'mist',
  face: 'assets/avatars/auctioneer.webp', full: 'assets/avatars/auctioneer_full.webp',   // Justin's drawing (2026-12-24)
  colors: { primary: '#C8323C', accent: '#C89A4A' }, glow: 0xffb050, bg: ['#4a3426', '#100c0a'],
  passive: { name: 'Quick Hands', desc: 'Stride monsters get +1 move.' },
  ult: { name: 'Steam Curtain', desc: 'The quota engine floods the stage with steam: their units cannot be targeted or damaged during the next turn.' },
  fx: { fog: 0xffc8a0 },
  introDialogue: ['Lot nineteen: one scrap-runner, slightly used.', 'Do I hear a bid?'],
  victoryLine: 'Sold! Better luck at the next auction.',
  defeatLine: 'Going... going... all right. You win the lot.'
};
export const AUCTIONEER_SPRITE = {
  pal: { k: '#14100f', h: '#2a2426', H: '#4a4044', r: '#a82a34', s: '#e0b088', S: '#a87450', e: '#14100f', m: '#4a2e20', c: '#3a3032', C: '#5a4a4a', v: '#7a5a34', w: '#e8e0d0', g: '#c89a4a', G: '#7a5a28', d: '#ff4a5a', D: '#ffc0c4', p: '#282226', b: '#1a1516' },
  layers: [[
    '......kkkkkk........',
    '.....kHhhhhhk.......',
    '.....kHhhhhhk...kk..',
    '.....kHhhhhhk..kggk.',
    '.....kHhhhhhk.kgddgk',
    '.....krrrrrrk.kgdDgk',
    '...kkkhhhhhhkkkgddgk',
    '...khHhhhhhhhk.kggk.',
    '....kkkkkkkkk..kGGk.',
    '.....ksssssSk..kssk.',
    '.....ksesesSk..kssk.',
    '.....ksssssSk..kcCk.',
    '.....kmmmmmmk.kcCk..',
    '......ksssSk..kcCk..',
    '....kkkwwwwkkkcCk...',
    '...kcCcwrrwccCcCk...',
    '..kcCccvwwvcccck....',
    '..kcCckvggvkcck.....',
    '..kcck.vggv.kck.....',
    '..kcck.vvvv.kck.....',
    '..kssk.ccGG.kck.....',
    '...kkkcCccccck......',
    '....kcCcccccck......',
    '....kcCckkcCck......',
    '....kcck.kccck......',
    '.....kppkkppk.......',
    '.....kppkkppk.......',
    '....kbbbkkbbbk......'
  ]]
};
