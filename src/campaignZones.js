// Story mission places (v2.65). Pure data + helpers, no DOM. Same shape as hubZones.js zones (explore.js draws both), plus:
//   npcs[].art     draw this piece / sprite instead of a townsperson      npcs[].when / until   only there while a flag is set / not yet set
//   spots[]        things to look at or open { id, x, z, r, act, sub, label }   crimson: '<flag>'  the penalty look once that flag is set
//   doors[]        { when, cells: [[x, z, glyph]] }  map changes once a flag is set
// zoneView(zone, has) returns the zone as it stands for this save (has = (flag) => bool).
//
// Aethel's glyphs: '.' wet cobbles  'P' pier timber  'S' stone island  '=' bridge (walkable)   '#' brick warehouse  '~' harbor
//   'F' iron railing  'A' market stall  'L' gaslamp  'x' crate  'b' barrel  'k' clerk's desk  'm' mooring post  'B' the wheel bell  'j' pump house (solid)
// The Cellar: '.' flagstones  '#' stone wall  'F' cage bars  'S' stairs (walkable)  'b' barrel  'L' candle  'e' cot  'x' crate  'k' work table (solid)
export const CAMPAIGN_ZONES = {
  aethel: {
    id: 'aethel', name: 'Aethel Harbor', short: 'AETHEL', theme: 'aethel', w: 34, h: 26, spawn: { x: 7.5, z: 22.6, face: Math.PI },
    rects: [
      [0, 0, 33, 1, '#'], [0, 0, 1, 17, '#'],
      [0, 18, 33, 25, '~'], [2, 18, 19, 18, 'F'],
      [6, 18, 8, 23, 'P'], [15, 18, 17, 22, 'P'],
      [20, 2, 22, 25, '~'], [20, 9, 22, 11, '='],
      [23, 2, 33, 16, 'S'], [23, 17, 33, 17, 'F'], [33, 2, 33, 17, 'F'],
      [27, 2, 32, 4, '~'], [24, 2, 26, 4, 'j'],
      [5, 4, 7, 4, 'A'], [10, 4, 12, 4, 'A'], [4, 8, 5, 8, 'A'], [12, 8, 14, 8, 'A']
    ],
    cells: [
      [3, 3, 'x'], [2, 3, 'x'], [2, 4, 'b'], [16, 3, 'x'], [17, 3, 'b'], [18, 3, 'b'], [2, 14, 'b'], [2, 15, 'x'], [3, 15, 'x'],
      [12, 16, 'x'], [13, 16, 'x'], [13, 17, 'b'], [18, 14, 'x'], [19, 16, 'b'], [6, 20, 'm'], [8, 23, 'm'], [15, 22, 'm'], [17, 19, 'm'],
      [4, 11, 'L'], [9, 11, 'L'], [15, 11, 'L'], [18, 7, 'L'], [5, 17, 'L'], [10, 17, 'L'], [18, 17, 'L'], [24, 7, 'L'], [31, 7, 'L'], [24, 15, 'L'], [31, 15, 'L'],
      [28, 7, 'B'], [9, 14, 'k'], [25, 16, 'x'], [32, 12, 'b']
    ],
    encounters: [
      { id: 'quay', type: 'thug', x: 14.5, z: 13.5, name: 'Quota Collectors', human: true, team: [], gold: 0, blurb: 'Beat the collectors before the bell.', when: 'seen:kael-clerk' },
      { id: 'wheel', type: 'crimsonShade', x: 28.5, z: 10.5, name: 'The Penalty', human: true, team: [], gold: 0, blurb: 'Hold the wheel court.', when: 'seen:kael-stoker' }
    ],
    caches: [], trader: null, exits: [], signs: [{ text: 'AETHEL HARBOR', x: 9, z: 2.1, y: 2.6 }], labels: [], spots: [],
    npcs: [
      { id: 'orin', art: 'orin', x: 13, z: 11, lines: ['Watch this. One hit, any crab.', 'Watch? What watch? It\'s just a watch.'], until: 'seen:kael-bell' },
      { id: 'orinWheel', art: 'orin', x: 27, z: 8, lines: ['Hurry, Kael!'], when: 'seen:kael-chase', until: 'seen:kael-wheel' },
      { id: 'clerk', art: 'clerk', x: 8, z: 14, lines: ['Every name. Every day. The ledger doesn\'t forget.'], until: 'seen:kael-bell' },
      { id: 'fishSeller', art: 'fishSeller', x: 9, z: 6, lines: ['Fresh off the boat this morning.', 'Orin was meant to help with the nets. Again.'], until: 'seen:kael-bell' },
      { id: 'watchman', art: 'watchman', x: 17, z: 16, lines: ['Tide\'s wrong today. Too quiet.', 'The bell rings at sundown. Always has.'] },
      { id: 'dockworker', art: 'dockworker', x: 11, z: 15, lines: ['Need something heavy moved? Ask Kael. Kid\'s built like a crane.'], until: 'seen:kael-bell' },
      { id: 'errandBoy', art: 'errandBoy', x: 4, z: 10, lines: ['Can\'t stop! Late, late, late!'], until: 'seen:kael-bell' },
      { id: 'stoker', art: 'stoker', x: 25, z: 9, lines: ['Wheel feeds the pumps, pumps keep the harbor out. Simple.', 'Orin rings the evening bell. When he turns up.'] }
    ],
    dusk: 'seen:kael-bell', crimson: 'seen:kael-wheel', scenes: {}
  },
  cellar: {
    id: 'cellar', name: 'The Cellar', short: 'THE CELLAR', theme: 'cellar', w: 20, h: 16, spawn: { x: 4.5, z: 12.5, face: Math.PI },
    rects: [[0, 0, 19, 0, '#'], [0, 0, 0, 15, '#'], [0, 15, 19, 15, 'W'], [19, 0, 19, 15, 'W'], [13, 1, 13, 5, 'F'], [13, 5, 18, 5, 'F'], [8, 1, 10, 2, 'S']],
    cells: [[2, 2, 'e'], [2, 4, 'e'], [2, 6, 'e'], [17, 8, 'k'], [16, 8, 'k'], [4, 14, 'x'], [17, 13, 'x'],
      [1, 9, 'b'], [1, 10, 'b'], [2, 10, 'b'], [12, 13, 'b'], [13, 13, 'b'], [17, 14, 'b'], [6, 1, 'L'], [12, 7, 'L'], [18, 10, 'L']],
    encounters: [{ id: 'breakout', type: 'enforcerRecruit', x: 9.5, z: 3.6, name: 'Arbiter Patrol', human: true, team: [], gold: 0, blurb: 'Get Orphan Man up the stairs.', when: 'seen:cell-free' }],
    caches: [], trader: null, exits: [], signs: [], labels: [],
    spots: [
      { id: 'lockbox', x: 16.5, z: 9.3, r: 1.6, act: '🔒 OPEN', sub: 'IRON LOCKBOX', until: 'code:lockbox' },
      { id: 'cage', x: 13, z: 6.2, r: 1.7, act: '🗝 UNLOCK', sub: 'THE CAGE', when: 'code:lockbox', until: 'seen:cell-free' }
    ],
    doors: [{ when: 'seen:cell-free', cells: [[14, 5, '.'], [15, 5, '.']] }],
    npcs: [
      { id: 'kira', art: 'kira', scale: 0.78, x: 7, z: 10, lines: ['Keep your voice down. They listen at the stairs.', 'He won\'t tell us his name. Says it\'s safer.'] },
      { id: 'talia', art: 'talia', scale: 0.72, x: 4, z: 6, lines: ['I\'ve timed the guards. Nine steps down, one breath, nine steps up.'] },
      { id: 'bram', art: 'bram', scale: 0.8, x: 4, z: 9, lines: ['I count barrels when I can\'t sleep.'] },
      { id: 'ezra', art: 'ezra', scale: 0.74, x: 11, z: 9, lines: ['Candles are the only way to tell the days apart.'] },
      { id: 'jude', art: 'jude', scale: 0.7, x: 15, z: 10, lines: ['The box takes three numbers. I heard it click three times.'] },
      { id: 'orphanMan', art: 'cmd:orphan', x: 16, z: 3, lines: ['Don\'t waste the key on me. Take the kids.'], until: 'seen:cell-free' },
      { id: 'orphanFree', art: 'cmd:orphan', x: 12, z: 6, lines: ['Stay behind me. All of you.'], when: 'seen:cell-free' }
    ],
    scenes: {}
  }
};

const there = (e, has) => (!e.when || has(e.when)) && !(e.until && has(e.until));
export function zoneView(zone, has) {
  const cells = zone.cells.concat(...(zone.doors || []).filter((d) => has(d.when)).map((d) => d.cells));
  return {
    ...zone, cells, crimson: !!(zone.crimson && has(zone.crimson)), dark: !!(zone.dusk && has(zone.dusk)),
    npcs: zone.npcs.filter((n) => there(n, has)), encounters: zone.encounters.filter((e) => there(e, has)),
    spots: (zone.spots || []).filter((s) => there(s, has)), labels: (zone.labels || []).filter((l) => there(l, has))
  };
}
