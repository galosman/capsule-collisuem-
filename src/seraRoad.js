// Seraphina's road to the northeast (v2.177, Justin, 2026-12-26): the TOLL BRIDGE out of Ashford and a NIGHT CAMP. Data only:
// every word, both places, the people, the fight, how cleansing works and what Lucien's paintings do are in this file.
//
// Justin's facts: Sera is ALREADY known as the Art Cleanser, for things that happened before (nothing on this road earns her the
// name). Her ability literally cleanses Quotas, with a limit: "someone like London beak at full power no way". The Quota goons
// and their toll are ONE thing that happens at the bridge. Justin will put more here, so the map has room: the east bank, the
// closed inn and the ferry landing are empty on purpose (people = TOLL.npcs, fights = TOLL.encounters, doors = TOLL.exits).
// Claude's picks, not confirmed: every line, the sixty gold, how weak a Quota has to be, what the paintings do.
//
// TOLL = the bridge you can walk to at any time (a hub zone). TOLL_STORY = the same place while the chapter plays.
import { PLACE_NAMES } from './placeNames.js';

export const TOLL_PRICE = 60;   // gold, for everybody in the queue

// How cleansing works. `weakQuota` on a character = the share of health at which their Quota is weak enough for her.
// Whoever doesn't have the field can't be cleansed at all: bosses, London Beak, anybody strong, anything that isn't human.
export const CLEANSE = { cost: 3, range: 2, goon: 0.5, captain: 0.25 };

// What Lucien paints at the camp = a small boost for the next Story fight, kept until you win one (exploreSave.js `charm`).
// deal / take = damage dealt / taken, ult = how fast your ULTs charge.
export const PAINTINGS = {
  lantern: { name: 'The Lantern', color: '#ffd27a', text: '10% less damage taken', take: 0.9 },
  bridge: { name: 'The Bridge', color: '#ff9a6a', text: '10% more damage', deal: 1.1 },
  stars: { name: 'The Stars', color: '#9fb8ff', text: 'your ULTs charge 20% faster', ult: 1.2 }
};
// The leveled passive of a fight (storyPassive.js, or null) with a painting on top.
export function withPainting(grown, id) {
  const p = PAINTINGS[id]; if (!p) return grown; const g = grown || { deal: 1, take: 1, ult: 1, ap: 0 };
  return { deal: g.deal * (p.deal || 1), take: g.take * (p.take || 1), ult: g.ult * (p.ult || 1), ap: g.ap };
}

/* ------------------------------ the bridge ------------------------------ */
// Glyphs of its own (all solid): 'Y' pine  'q' cart in the queue  't' toll booth  'p' gate post  'h' the closed inn
//                                'B' the barrier (only while the chapter plays)  'g' hay
export const TOLL = {
  id: 'tollbridge', tester: true, name: PLACE_NAMES.tollbridge, short: PLACE_NAMES.tollbridge.toUpperCase(), theme: 'tollbridge', arena: 'ashford', arenaTheme: 'tollbridge', w: 36, h: 24,
  scatter: 'the river fog', menuSub: 'STORY MODE · THE TOLL BRIDGE',
  spawn: { x: 4.5, z: 12, face: Math.PI / 2 }, travel: { x: 5.5, z: 16.5 },
  rects: [
    [0, 23, 35, 23, 'W'], [35, 0, 35, 23, 'W'],
    [0, 0, 11, 2, '#'], [0, 3, 1, 10, '#'], [0, 13, 1, 22, '#'],       // the last warehouses of Ashford
    [0, 11, 12, 12, 'r'],                                              // the road out of town
    [13, 0, 20, 23, '~'], [13, 10, 20, 13, '='],                       // the river and the old stone bridge
    [19, 10, 20, 10, 't'], [13, 19, 15, 20, '='],                      // the toll booth, the ferry landing
    [21, 11, 28, 12, 'r'], [26, 0, 28, 10, 'r'],                       // the road goes on, then north
    [21, 0, 25, 1, 'Y'], [29, 0, 34, 1, 'Y'], [30, 4, 33, 7, 'h'],
    [7, 19, 9, 20, 'T']
  ],
  cells: [
    [18, 10, 'p'], [18, 13, 'p'],
    [6, 10, 'q'], [7, 10, 'q'], [9, 13, 'q'], [10, 13, 'q'], [3, 13, 'q'],
    [2, 4, 'x'], [2, 5, 'x'], [3, 4, 'b'], [9, 3, 'x'], [10, 3, 'x'], [10, 4, 'b'], [2, 20, 'b'], [2, 19, 'x'], [11, 21, 'x'], [12, 18, 'b'], [5, 22, 'x'],
    [22, 4, 'Y'], [24, 6, 'Y'], [22, 8, 'Y'], [34, 9, 'Y'], [32, 12, 'Y'], [34, 13, 'Y'], [33, 16, 'Y'], [34, 20, 'Y'], [22, 21, 'Y'], [25, 22, 'Y'], [31, 21, 'Y'], [29, 22, 'Y'], [23, 15, 'g'], [24, 15, 'g'], [23, 16, 'g'],
    [4, 9, 'L'], [12, 9, 'L'], [12, 14, 'L'], [21, 9, 'L'], [21, 14, 'L'], [25, 9, 'L'], [29, 8, 'L'], [12, 20, 'L'], [29, 13, 'L']
  ],
  encounters: [
    { id: 'tol-crew', type: 'thug', x: 16.5, z: 12, name: 'Toll Crew', gold: 90, human: true, team: ['thug', 'bountyHunter', 'scrapper', 'shadowFiend', 'wraith'], cards: [],
      blurb: 'Quota goons. The bridge costs whatever you have on you.',
      looks: { thug: { art: 'ldnDocker', name: 'Toll Man' }, bountyHunter: { art: 'ldnThief', name: 'Toll Runner' }, scrapper: { art: 'ldnBoss', name: 'Toll Clerk' } } },
    { id: 'tol-robbers', type: 'scrapper', x: 28.5, z: 18.5, name: 'Road Robbers', gold: 80, human: true, team: ['scrapper', 'bountyHunter', 'shadowFiend', 'thug', 'wraith'], cards: [],
      blurb: 'Once you have paid the toll, they want the rest.',
      looks: { scrapper: { art: 'ldnThief', name: 'Road Robber' }, bountyHunter: { art: 'slumScrapper', name: 'Lookout' } } }
  ],
  caches: [{ id: 'tol-c1', x: 2, z: 22, reward: { gold: 60 } }, { id: 'tol-c2', x: 34, z: 3, reward: { gold: 80 } }, { id: 'tol-c3', x: 21, z: 17, reward: { gold: 60 } }],
  trader: { x: 8.5, z: 20, face: 0, name: 'Last Stall Before the Bridge', line: 'Rope, bread, blankets. Buy it here, there’s nothing for two days.' },
  npcs: [
    { id: 'tb-carter', art: 'slumCoalman', scale: 0.92, x: 8, z: 14, lines: ['Two days to the northeast with a loaded cart.', 'The road’s fine. It’s the bridge that costs you.'] },
    { id: 'tb-farmer', art: 'orangeSeller', scale: 0.92, x: 5, z: 9, lines: ['Half my oranges go into that booth.', 'They don’t even like oranges.'] },
    { id: 'tb-old', art: 'slumOldMan', scale: 0.92, x: 11, z: 17, lines: ['There used to be a ferry. The ferryman never charged a soul.', 'I still come and look for the light.'] },
    { id: 'tb-traveller', art: 'grandmother', scale: 0.92, x: 24, z: 13, lines: ['North is that way. Follow the pines until you see lights.', 'Don’t sleep right by the road.'] }
  ],
  exits: [
    { id: 'ashford', x: 2.4, z: 12, label: 'ROAD TO ASHFORD', to: 'ashford', arrive: { x: 24.5, z: 22.4, face: Math.PI }, msg: 'Back to Ashford.' },
    { id: 'toll-north', x: 27.5, z: 1.8, label: 'THE ROAD NORTHEAST', to: 'outskirts', arrive: { x: 16.5, z: 22.5, face: Math.PI }, msg: 'Two days on foot, up to the south gate.' },
    { id: 'toll-inn', x: 31.5, z: 8.6, label: 'THE HALFWAY INN', msg: 'The shutters are closed. A note on the door says: back soon.' },
    { id: 'toll-ferry', x: 15, z: 20, label: 'FERRY LANDING', msg: 'A bell, a rope, and no boat.' }
  ],
  signs: [{ text: 'TOLL', x: 20, z: 11.1, y: 2.5 }],
  labels: [{ text: 'LAST STALL', kind: 'trader', x: 8.5, z: 20.6, y: 3.0 }],
  scenes: {}
};
// Ashford's side of the road (hubZones.js puts it into ASHFORD.preview: testers only, like the place itself).
export const ASHFORD_TOLL_ROAD = { id: 'tollbridge', x: 24.5, z: 24, label: 'ROAD TO THE TOLL BRIDGE', to: 'tollbridge', arrive: { x: 4.5, z: 12, face: Math.PI / 2 }, msg: 'The old road out of town.' };

/* ------------------------------ the chapter ------------------------------ */
const PAID = 'paid', WON = 'won:toll', OPEN = 'seen:tr-after';
const FACE = 'assets/sprites/', LANE = [[18, 11, '='], [18, 12, '=']];
export const TOLL_STORY = {
  ...TOLL, id: 'tollStory', tester: false, walker: 'cmd:seraphina',   // the grown Sera (assets/sprites/seraphina, also roadSera in the manifest)
  travel: undefined, trader: null, exits: [], caches: [], labels: [],
  cells: [...TOLL.cells, [18, 11, 'B'], [18, 12, 'B']],
  doors: [{ when: OPEN, cells: LANE }],
  encounters: [{ id: 'toll', type: 'bridgeCaptain', x: 16.8, z: 12, name: 'Toll Captain', human: true, team: [], gold: 0, blurb: 'Nobody crosses for free.', when: 'seen:tr-boss', until: [PAID, WON] }],
  spots: [],
  npcs: [
    { id: 'q-gran', art: 'grandmother', scale: 0.92, x: 11, z: 10, lines: ['Seventeen steps to the other side. I’ve counted them all week.'] },
    { id: 'q-carter', art: 'slumCoalman', scale: 0.92, x: 8, z: 13, lines: ['Say the word. I’ve carried heavier than them.'], until: OPEN },
    { id: 'q-lute', art: 'lutePlayer', scale: 0.92, x: 5, z: 10, lines: ['I wrote a song about this queue. It’s very long.'] },
    { id: 'q-farmer', art: 'orangeSeller', scale: 0.92, x: 4, z: 14, lines: ['Orange? They’ll only take them off me up there.'] },
    { id: 'q-boss', art: 'bridgeCaptain', scale: 0.98, x: 16, z: 11, face: -Math.PI / 2, lines: ['Next!'], until: ['seen:tr-boss'] },
    { id: 'q-boss2', art: 'bridgeCaptain', scale: 0.98, x: 17, z: 10, face: 0, lines: ['Pleasure doing business.', 'Tell your friends. Tell them to bring gold.'], when: PAID },
    { id: 'q-man', art: 'bridgeHauler', scale: 0.92, x: 17, z: 13, face: -Math.PI / 2, lines: ['Back of the queue.'], until: ['seen:tr-boss'] },
    { id: 'q-runner', art: 'bridgeRunner', scale: 0.92, x: 15, z: 10, face: -Math.PI / 2, lines: ['Sixty. Exact change.'], until: ['seen:tr-boss'] },
    { id: 'q-free', art: 'bridgeRunner', scale: 0.92, x: 14, z: 10, lines: ['It stopped. The ticking. It really stopped.', 'I’m going home. I’ve got a home.'], when: 'freed' }
  ],
  scenes: {}
};

// The camp: a clearing off the road. 'Y' pine  'f' the fire  'l' log  't' the tent  'e' Lucien's easel  'o' stone
export const CAMP_ZONE = {
  id: 'nightcamp', name: 'Night Camp', short: 'NIGHT CAMP', theme: 'nightcamp', arena: 'ashford', w: 20, h: 17,
  scatter: 'the trees', walker: 'cmd:seraphina', alone: true, spawn: { x: 13.5, z: 13.5, face: Math.PI },
  rects: [
    [0, 0, 19, 1, 'Y'], [0, 0, 1, 16, 'Y'], [18, 0, 19, 16, 'Y'], [0, 16, 19, 16, 'Y'], [12, 14, 14, 16, 'r'], [2, 2, 3, 3, 'Y'], [15, 2, 17, 2, 'Y'], [2, 14, 4, 15, 'Y'],
    [5, 5, 6, 6, 't'], [8, 6, 10, 6, 'l'], [16, 14, 17, 15, 'Y']
  ],
  cells: [[9, 8, 'f'], [12, 6, 'e'], [13, 3, 'o'], [4, 11, 'o'], [16, 9, 'o'], [7, 13, 'Y'], [17, 6, 'Y'], [2, 9, 'Y'], [12, 16, 'W'], [13, 16, 'W'], [14, 16, 'W']],
  encounters: [], caches: [], trader: null, exits: [], signs: [], labels: [],
  spots: [
    { id: 'wood-a', x: 4.5, z: 9.5, r: 1.6, act: 'PICK UP', sub: 'DRY BRANCHES', glint: true, until: 'seen:cp-wood-a' },
    { id: 'wood-b', x: 14.5, z: 4.5, r: 1.6, act: 'PICK UP', sub: 'A FALLEN PINE', glint: true, until: 'seen:cp-wood-b' },
    { id: 'wood-c', x: 15.5, z: 11.5, r: 1.6, act: 'PICK UP', sub: 'SOMETHING BY THE STONE', glint: true, until: 'seen:cp-wood-c' },
    { id: 'fire', x: 9.5, z: 8.5, r: 2.1, act: 'SIT DOWN', sub: 'BY THE FIRE', glint: true, when: ['seen:cp-wood-a', 'seen:cp-wood-b', 'seen:cp-wood-c'], until: 'seen:cp-fire' }
  ],
  doors: [],
  npcs: [{ id: 'n-lucy', art: 'roadLucien', scale: 0.95, x: 11, z: 8, lines: ['I can do this. It’s only fire.', 'It was easier when somebody else lit things.', 'Something moved. Did something move?'] }],
  scenes: {}
};

export const ROAD_SPEAKERS = {
  roadSera: { name: 'Seraphina', color: '#ffb0a0', img: 'assets/avatars/seraphina.webp' },
  roadLucien: { name: 'Lucien', color: '#cfe0ff', img: 'assets/portraits/lucienHealer.jpg' },   // grown Lucien; the prologue's `lucien` keeps the white tee
  roadGran: { name: 'Old Woman', color: '#e8d0b0', img: FACE + 'grandmother.png' },
  roadCarter: { name: 'Coal Carter', color: '#d8b890', img: FACE + 'slumCoalman.png' },
  roadLute: { name: 'Lute Player', color: '#b8d890', img: FACE + 'lutePlayer.png' },
  roadBoss: { name: 'Toll Captain', color: '#ff8a6a', img: FACE + 'ldnBoss.png' },
  roadRunner: { name: 'Toll Runner', color: '#c8b0d8', img: FACE + 'ldnThief.png' }
};
const S = (text, more) => ({ who: 'roadSera', text, ...more }), L = (text, more) => ({ who: 'roadLucien', text, ...more }), N = (text, more) => ({ who: 'narrator', text, ...more }), B = (text, more) => ({ who: 'roadBoss', text, ...more });
const GATE = { x: 17, z: 12 }, FIRE = { x: 9.5, z: 8.5 };
// A line with `choice` shows buttons once it is written out: {label, sub, set: flag, cost: gold, charm: painting}. SKIP stops there.
export const ROAD_SCENES = {
  'tr-arrive': [
    N('The old stone bridge is the only way out of Ashford to the northeast. This morning nothing on it moves.', { focus: { x: 9, z: 12 } }),
    L('That’s a queue. Why is there a queue on a bridge?'),
    S('Because somebody put a gate on it.', { focus: GATE }),
    L('We could wait. Queues are safe. Nobody ever got hurt in a queue.', { focus: null }),
    S('Come on, Lucy. Let’s ask the people in it.')
  ],
  'tr-gran': [
    { who: 'roadGran', text: 'My daughter lives over there. I paid on Monday, and by the time I came back it had gone up.' },
    { who: 'roadGran', text: 'They say it’s for the Quota. Whose Quota, I said. They didn’t like that.' },
    S('It’s for theirs. Look at their wrists: all three are nearly out of time.')
  ],
  'tr-carter': [
    { who: 'roadCarter', text: 'Two days’ wages to cross. Two more to come home. I’d be better off not working.' },
    { who: 'roadCarter', text: 'Hang on. Paint on the gloves. You’re her, aren’t you? The Art Cleanser.' },
    S('Some people call me that.'),
    L('Everybody calls her that. There’s a song.'),
    { who: 'roadCarter', text: 'If you’re going up there, I’m coming along.' }
  ],
  'tr-lute': [
    { who: 'roadLute', text: 'They charged me sixty for myself, and sixty for the lute.' },
    L('For the lute?'),
    { who: 'roadLute', text: '“It’s got a neck, it’s a passenger.” That’s what he said. I had to sit down.' }
  ],
  'tr-boss': [
    B('Next! Sixty gold. Bridges don’t hold themselves up.', { focus: GATE, at: [14.6, 12, Math.PI / 2] }),
    S('This one has, for three hundred years. What did you do to it?'),
    B('I stood on it. That’s sixty.'),
    { who: 'roadRunner', text: 'Boss. Boss, that’s the Art Cleanser. She did the thing. With the whole street.' },
    S('How long have you got left on that watch? Four hours? Five?'),
    B('…Long enough, if you people keep paying.'),
    L('Sera. We do have sixty gold. I’m only saying.'),
    S('Sixty for all of us, the whole queue. Or we do this the other way.', {
      choice: [
        { label: 'FIGHT THEM', sub: 'Open the bridge for good', set: 'fight' },
        { label: 'PAY THE TOLL', sub: 'Everybody crosses today', set: PAID, cost: TOLL_PRICE }
      ]
    }),
    B('The whole queue for sixty. You’re killing me. Fine. Lift it!', { when: PAID }),
    B('The other way it is. Lads!', { when: 'fight' }),
    { who: 'roadCarter', text: 'Finally.', when: 'fight' },
    S('Wear them down, then leave the last bit to me. When a Quota is weak enough, I can wash it right off.', { when: 'fight' })
  ],
  'tr-after': [
    N('The barrier goes up. One cart after another rolls over the river, and nobody stops to count anything.', { focus: GATE }),
    { who: 'roadRunner', text: 'It’s not ticking. Miss, it’s not ticking! Am I dead?', when: 'freed' },
    S('No. You’re just late for nothing. Go home.', { when: 'freed' }),
    L('They’re running. We won? We won! I helped!', { when: WON, until: 'freed' }),
    S('They’ll be somebody else’s problem now. I’d rather have washed those watches clean.', { when: WON, until: 'freed' }),
    { who: 'roadGran', text: 'No toll tomorrow either? Then I’ll bring soup back. You look thin, dear.', when: WON },
    B('See you on the way back! It’ll be seventy!', { when: PAID }),
    S('I hate that that worked.', { when: PAID }),
    L('I love that that worked. Nobody hit me.', { when: PAID }),
    S('The northeast isn’t going to wait. Let’s find a place to sleep before dark.', { focus: null })
  ],
  'cp-arrive': [
    N('The road climbs into the pines. When the light goes, they stop in a clearing.', { focus: { x: 9, z: 8 } }),
    L('I’ve got the tent up. I think it’s up. Don’t lean on it.'),
    S('And the fire?'),
    L('The fire and I are having a disagreement.', { focus: FIRE }),
    S('It wants dry wood, Lucy. I’ll go. You stay by the easel and look brave.', { focus: null })
  ],
  'cp-wood-a': [N('Dry branches, a whole armful. Good for the first five minutes.')],
  'cp-wood-b': [N('A pine came down here last winter. One arm of it is enough for the whole night.')],
  'cp-wood-c': [
    N('Behind the stone somebody has stacked firewood, neat and dry. A note says: take some, leave some.'),
    S('There you go. That’s the whole job, really. Somebody just has to start.')
  ],
  'cp-fire': [
    N('The fire catches. For a while neither of them says anything.', { focus: FIRE, zoom: 1.7, at: [7.7, 8.7, Math.PI / 2], pose: 'sit' }),
    L('Can I ask you something, and you don’t do the voice?'),
    S('What voice?'),
    L('The “it’s fine, Lucy” voice.'),
    S('…Ask.'),
    L('That man on the bridge. You washed his Quota off like it was mud. Could you do that to anybody?', { when: 'freed' }),
    L('Today, on the bridge. People said you can wash a Quota right off. Anybody’s?', { until: 'freed' }),
    S('No. The small ones, yes. When somebody’s tired of carrying it, it comes off. I’m only helping it along.'),
    S('But the strong ones hold on. I put my hands on one once, a really strong one, and it looked at me like I was the paint.'),
    L('What did you do?'),
    S('I ran. Don’t put that in the song.'),
    L('I’m definitely putting that in the song.'),
    N('Lucien laughs, pulls the easel closer to the light, and picks up a brush.', { focus: { x: 9.8, z: 8.2 }, zoom: 1.35 }),
    L('Hold still. No, not you, the night. What should I paint? You pick, and it comes with us.', {
      choice: [
        { label: 'THE LANTERN', sub: PAINTINGS.lantern.text, set: 'paint:lantern', charm: 'lantern' },
        { label: 'THE BRIDGE', sub: PAINTINGS.bridge.text, set: 'paint:bridge', charm: 'bridge' },
        { label: 'THE STARS', sub: PAINTINGS.stars.text, set: 'paint:stars', charm: 'stars' }
      ]
    }),
    L('The lantern. So whoever’s out there late can see where home is.', { when: 'paint:lantern' }),
    L('The bridge, with nobody in the queue. That’s how I want to remember it.', { when: 'paint:bridge' }),
    L('The stars. All of them. This may take until breakfast.', { when: 'paint:stars' }),
    S('It’s good, Lucy.'),
    L('You haven’t looked yet.'),
    S('I don’t need to.', { focus: FIRE }),
    N('Far off between the trees, right where the road goes, a few small lights come on.', { focus: null })
  ]
};

export const ROAD_MISSION = {
  id: 'seraRoad', zone: 'tollStory', name: 'The Road Northeast', base: 'seraphina', party: ['roadLucien'], chapter: true,
  art: ['roadSera', 'roadLucien', 'roadCarter', 'bridgeCaptain', 'bridgeHauler', 'bridgeRunner', 'grandmother', 'slumCoalman', 'lutePlayer', 'orangeSeller', 'ldnBoss', 'ldnDocker', 'ldnThief'],
  coda: 'Lucien’s painting comes along: it helps in every Story fight until you win one.',
  steps: [
    { k: 'scene', id: 'tr-arrive' },
    { k: 'gather', npcs: { 'q-gran': 'tr-gran', 'q-carter': 'tr-carter', 'q-lute': 'tr-lute' }, goal: 'Ask the people in the queue' },
    { k: 'talk', npc: 'q-boss', scene: 'tr-boss', goal: 'Talk to the man at the gate' },
    { k: 'battle', fight: 'toll', auto: true, past: PAID, goal: 'Open the bridge' },
    { k: 'scene', id: 'tr-after' },
    { k: 'walk', id: 'tr-north', to: [27.5, 3.5], r: 1.6, goal: 'Cross the bridge and take the road north' },
    { k: 'scene', id: 'cp-arrive', zone: 'nightcamp', stand: [12.5, 11.5, Math.PI] },
    { k: 'search', zone: 'nightcamp', spots: { 'wood-a': 'cp-wood-a', 'wood-b': 'cp-wood-b', 'wood-c': 'cp-wood-c' }, goal: 'Find dry wood' },
    { k: 'spot', zone: 'nightcamp', spot: 'fire', scene: 'cp-fire', goal: 'Sit down by the fire' }
  ]
};

/* ------------------------------ the fight on the bridge ------------------------------ */
// Check with: node tools/story-sim.mjs 300 toll
export const TOLL_BATTLE = {
  id: 'toll', name: 'The Toll', theme: 'tollbridge', arenaName: 'The Old Bridge', cmd: 'hero', slots: 4, ap: { player: 7, enemy: 6 }, lead: 'roadSera',
  lend: ['roadLucien', 'roadCarter'], fit: [], pick: ['roadLucien', 'roadCarter'], music: 'stage3',
  enemy: ['bridgeCaptain', 'bridgeHauler', 'bridgeRunner', 'bridgeRunner'], noSymbol: ['enemy'],
  goalText: 'Get all four off the bridge. Sera can cleanse whoever is worn down.', chip: 'CLEAR THE BRIDGE', winTitle: 'THE BRIDGE IS OPEN', win: 'Nobody pays today.', lose: 'They throw you back to the end of the queue. Try again.',
  goal: null,
  rows: [
    '~~P...P~~',
    '~~.....~~',
    '~~..C..~~',
    '~P.....P~',
    '~~.C...~~',
    '~~...C.~~',
    '~P.....P~',
    '~~.....~~',
    '~~P...P~~'
  ],
  places: { player: [[4, 8], [4, 6], [3, 7], [5, 7]], enemy: [[4, 1], [3, 2], [2, 1], [6, 2]] }
};

const weak = (n) => 'A Quota this small can be cleansed: at ' + Math.round(100 * n) + '% health or less, Sera can wash it off.';
export const ROAD_UNITS = {
  roadSera: {
    name: 'Seraphina', element: 'Neutral', human: true, squadCost: 2, hp: 128, atk: 28, def: 17, move: 4, range: 1, crit: 0.12, movement: 'stride', model: 'roadSera', cmdBody: 'seraphina', coat: 0xe8e0d0, hat: 0xe8c04a, unitClass: 'melee',
    role: 'The Art Cleanser', trait: 'Human (Neutral). Her art takes a Quota right off somebody, if it is weak enough. Strong Quotas hold on: bosses and people like that she has to beat the hard way.',
    ability: { id: 'cleanse', name: 'Art Cleanse', kind: 'enemy', cost: CLEANSE.cost, range: CLEANSE.range, desc: 'Washes the Quota off a worn down enemy within ' + CLEANSE.range + ' tiles: they are free and leave the fight unhurt. Works on weak Quotas only (goons at half health or less, their captain at a quarter). Never on strong ones.' }
  },
  roadLucien: {
    name: 'Lucien', element: 'Neutral', human: true, hp: 94, atk: 23, def: 14, move: 3, range: 1, crit: 0.05, model: 'roadLucien', coat: 0x6a625c, hat: 0x17171c, unitClass: 'melee',
    role: 'Healer', trait: 'Human (Neutral). Paints better than she fights. Comes along anyway.',
    ability: { id: 'offering', name: 'Steady Hands', kind: 'ally', cost: 1, range: 1, heal: 20, desc: 'Heals an adjacent ally 20 HP and clears stun, freeze, burn, Mark and Spotted.' }
  },
  roadCarter: {
    name: 'Coal Carter', element: 'Neutral', human: true, hp: 132, atk: 27, def: 19, move: 2, range: 1, crit: 0.05, model: 'roadCarter', coat: 0x2e2c2a, hat: 0x1c1a18, unitClass: 'defender',
    role: 'Tank', trait: 'Human (Neutral). Two days’ wages for a bridge. No more.',
    ability: { id: 'holdLine', name: 'Shoulder to It', kind: 'self', cost: 2, cut: 0.3, desc: 'Plants his feet until your next turn: he can\'t move, and allies next to him take 30% less damage.' }
  },
  bridgeCaptain: {
    name: 'Toll Captain', element: 'Neutral', human: true, hp: 136, atk: 28, def: 13, move: 2, range: 1, crit: 0.05, model: 'bridgeCaptain', coat: 0x5a2c30, hat: 0x2a1c1c, unitClass: 'melee', weakQuota: CLEANSE.captain,
    role: 'Bruiser', trait: 'Human (Neutral). Pays his own Quota with everybody else\'s money. ' + weak(CLEANSE.captain)
  },
  bridgeHauler: {
    name: 'Toll Man', element: 'Neutral', human: true, hp: 110, atk: 26, def: 11, move: 2, range: 1, crit: 0.05, model: 'bridgeHauler', coat: 0x6a3a30, hat: 0x2a2020, unitClass: 'melee', weakQuota: CLEANSE.goon,
    role: 'Bruiser', trait: 'Human (Neutral). Lifts the barrier, mostly doesn\'t. ' + weak(CLEANSE.goon)
  },
  bridgeRunner: {
    name: 'Toll Runner', element: 'Neutral', human: true, hp: 82, atk: 24, def: 8, move: 3, range: 2, crit: 0.05, model: 'bridgeRunner', coat: 0x4a3040, hat: 0x201820, unitClass: 'melee', weakQuota: CLEANSE.goon,
    role: 'Thrower', trait: 'Human (Neutral). Counts the coins twice and keeps one. ' + weak(CLEANSE.goon)
  }
};
