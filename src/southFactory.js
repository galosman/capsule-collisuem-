// "S Class" (Justin 2026-12-30): right after Sera meets Therma the story goes straight to the South. Therma gives out an S class
// mission, Kwame leads, Sera and Lucy come along, and somewhere in an old factory sits a man who smuggles for the Black Market.
// Data only: every word, the five places, the people, the fights and their numbers. The drawing is factoryLook.js, after Justin's
// five layout pictures (/mnt/project-files/south-factory/refs/).
//
// Justin's: the S class talk (Therma "I can't think of a better supporting cast for Kwame than you and Lucy", Lucy "Me?", Therma
// "I'd go myself if I wasn't sooo mayor.", Sora "She's a busy gal."), Kwame leading the way, a pretty hard boss BEFORE the search
// for London Beak, then London Beak, then the ceremony. THE SMUGGLER HIMSELF IS JUSTIN'S, he is still working on him: in here
// nobody knows his name, his face or what he can do (tested). His fight in the foundry is a ROUGH VERSION: smugglerBoss.js has his
// numbers and says what is Justin's; he is a black shape without a name and doesn't say a word. After it comes the chapter southCheer
// (the town celebrates outside, then the mother with her child).
// Claude's picks, not confirmed: every other line, what he smuggles, the way through the factory, all three fights.
import { SOUTH } from './southZone.js';
import { ROAD_WARROOM } from './rafiRoad.js';
import { CLEANSE } from './seraRoad.js';

const FACE = 'assets/sprites/', PI = Math.PI, SERA = 'cmd:seraphina';
const YARD_WON = 'won:facyard', ROOF_WON = 'won:facroofs', HALL_WON = 'won:fachall';
const bare = { caches: [], trader: null, exits: [], signs: [], labels: [], doors: [], spots: [], encounters: [], npcs: [], scenes: {}, scatter: 0, walker: SERA, arena: 'ashford' };

/* ------------------------------ the places ------------------------------ */
// Glyphs (drawn by PROP / ground in factoryLook.js). Walkable: '.' floor  'P' loading platform  'r' rails  'S' grating  '=' footbridge
//   'D' hatch in the floor. Solid: '#' the big wall  'W' low wall  '~' canal / drop / molten iron  'x' crates  'b' barrels  'L' lamp
//   'p' brick pillar  'q' coal heap  'w' rail wagon (3 wide)  'o' barge (3 wide, on '~')  'T' bench full of watches (2 wide)
//   'c' chimney  'v' vent  't' water tower (2x2)  's' skylight  'h' boiler (2x2)  'k' engine (2 wide)  'g' gear  'a' crucible
// `walls` = how many rows / columns the north / west wall covers.
export const JOB_WARROOM = { ...ROAD_WARROOM, id: 'jobwar', party: ['roadLucien'], npcs: ROAD_WARROOM.npcs.map((n) => ({ ...n, id: n.id.replace('w-', 'j-'), ...JOB_LINES(n.id) })) };
function JOB_LINES(id) { const l = { 'w-therma': ['Go. Before somebody hands me another ribbon to cut.'], 'w-rafi': ['Do they feel heard down there? Ask them that.'], 'w-kwame': ['Train leaves in ten.'], 'w-sora': ['Bandages, left pocket. More bandages, right pocket.'], 'w-nadia': ['The map was already torn.'] }[id]; return l ? { lines: l } : {}; }

const by = (id, more) => ({ ...SOUTH.npcs.find((n) => n.id === id), hours: undefined, ...more });
export const JOB_SOUTH = {
  ...SOUTH, id: 'southJob', tester: false, walker: SERA, travel: undefined, trader: null, exits: [], caches: [], scenes: {}, labels: [], watcher: undefined, encounters: [], spots: [],
  npcs: [
    by('s-constable', { lines: ['The old ironworks? Closed. Been closed for years.', 'No, I haven’t looked. That’s why I’m still a constable.'] }),
    by('s-washer', { lines: ['Three carts last night. Four the night before.', 'I count them. It’s that or sleep.'] }),
    by('s-boss', { lines: ['That chimney’s none of my business. I made very sure of it.'] }),
    by('s-coalman', { x: 14, z: 15, lines: ['Follow the canal. When it stops smelling like coal, turn around, you’ve gone too far.'] }),
    by('s-cart', {}), by('s-sweep', { lines: ['Forty chimneys in this town. I do thirty-nine.', 'Nobody lets me near that one.'] })
  ]
};

export const YARD_ZONE = {
  ...bare, id: 'facyard', name: 'The Old Ironworks', short: 'THE OLD IRONWORKS', theme: 'facYard', w: 26, h: 18, walls: [2, 1], spawn: { x: 4.5, z: 15.5, face: PI },
  rects: [
    [0, 0, 25, 1, '#'], [0, 0, 0, 17, '#'], [0, 17, 25, 17, 'W'], [25, 2, 25, 17, 'W'], [9, 2, 19, 3, 'P'], [1, 6, 24, 6, 'r'],
    [1, 11, 24, 12, '~'], [6, 11, 7, 12, '='], [18, 11, 19, 12, '='], [14, 6, 16, 6, 'w'], [10, 11, 12, 11, 'o']
  ],
  cells: [[2, 3, 'x'], [3, 3, 'x'], [2, 4, 'b'], [6, 3, 'q'], [7, 3, 'q'], [10, 2, 'x'], [11, 2, 'x'], [18, 2, 'b'], [23, 3, 'x'], [24, 3, 'x'], [24, 4, 'x'], [22, 3, 'b'], [3, 9, 'x'], [2, 9, 'b'], [11, 9, 'x'], [22, 9, 'q'], [23, 9, 'q'],
    [5, 8, 'L'], [13, 9, 'L'], [21, 5, 'L'], [9, 14, 'L'], [21, 14, 'L'], [2, 14, 'x'], [12, 15, 'x'], [13, 15, 'x'], [13, 14, 'b'], [23, 15, 'x'], [24, 15, 'b'], [21, 8, 'D']],
  encounters: [{ id: 'facyard', type: 'smForeman', x: 12.5, z: 7.8, name: 'The Night Shift', human: true, team: [], gold: 0, blurb: 'The works have been closed for years. The shift hasn’t.', when: 'seen:sj-yard', until: YARD_WON }],
  npcs: [
    { id: 'y-guarda', art: 'smGuard', scale: 0.95, x: 9, z: 7, face: 0, until: YARD_WON, lines: ['Works are closed.'] },
    { id: 'y-guardb', art: 'smRunner', scale: 0.92, x: 16, z: 8, face: 0, until: YARD_WON, lines: ['Closed, he said.'] },
    { id: 'y-look', art: 'smLookout', scale: 0.92, x: 12, z: 3, face: 0, until: YARD_WON, lines: ['I can see you from up here.'] }
  ]
};
export const DOCK_ZONE = {
  ...bare, id: 'facdock', name: 'Under the Ironworks', short: 'UNDER THE IRONWORKS', theme: 'facDock', w: 22, h: 15, walls: [2, 1], spawn: { x: 3.5, z: 12.5, face: PI },
  rects: [
    [0, 0, 21, 1, '#'], [0, 0, 0, 14, '#'], [0, 14, 21, 14, 'W'], [21, 2, 21, 14, 'W'], [1, 7, 20, 8, '~'], [10, 9, 11, 14, '~'], [4, 7, 5, 8, '='], [16, 7, 17, 8, '='], [10, 11, 11, 11, '='],
    [7, 7, 9, 7, 'o'], [12, 8, 14, 8, 'o'], [3, 3, 4, 3, 'T'], [19, 2, 20, 3, 'S']
  ],
  cells: [[7, 5, 'p'], [14, 5, 'p'], [7, 10, 'p'], [14, 10, 'p'], [1, 2, 'x'], [2, 2, 'x'], [1, 3, 'b'], [9, 2, 'x'], [10, 2, 'x'], [10, 3, 'x'], [11, 2, 'b'], [16, 2, 'x'], [17, 2, 'x'], [2, 5, 'L'], [18, 5, 'L'], [2, 10, 'L'], [19, 10, 'L'], [18, 12, 'x'], [19, 12, 'x'], [19, 13, 'b'], [8, 13, 'x'], [1, 12, 'b'], [13, 13, 'x']],
  spots: [
    { id: 'd-bench', x: 4, z: 4.6, r: 1.6, act: 'LOOK', sub: 'THE WORKBENCH', glint: true, until: 'seen:sj-bench' },
    { id: 'd-crate', x: 12.4, z: 3.4, r: 1.6, act: 'OPEN', sub: 'A MARKED CRATE', glint: true, until: 'seen:sj-crate' },
    { id: 'd-book', x: 17.5, z: 12.5, r: 1.6, act: 'READ', sub: 'THE DELIVERY BOOK', glint: true, until: 'seen:sj-book' }
  ]
};
export const ROOFS_ZONE = {
  ...bare, id: 'facroofs', name: 'Over the Ironworks', short: 'OVER THE IRONWORKS', theme: 'facRoofs', w: 25, h: 17, walls: [0, 0], spawn: { x: 3.5, z: 14, face: PI },
  rects: [
    [0, 0, 24, 16, '~'], [1, 10, 7, 15, '.'], [1, 2, 7, 7, '.'], [10, 1, 16, 6, '.'], [10, 9, 16, 15, '.'], [19, 1, 23, 7, '.'], [19, 10, 23, 15, '.'],
    [4, 8, 4, 9, '='], [8, 4, 9, 4, '='], [8, 12, 9, 12, '='], [13, 7, 13, 8, '='], [17, 3, 18, 3, '='], [17, 13, 18, 13, '='], [21, 8, 21, 9, '='],
    [2, 3, 3, 4, 't'], [14, 13, 15, 14, 't'], [11, 2, 12, 3, 's'], [20, 12, 21, 13, 's'], [12, 11, 13, 11, 's']
  ],
  cells: [[1, 10, 'c'], [6, 14, 'v'], [2, 12, 'v'], [7, 2, 'c'], [5, 6, 'v'], [6, 6, 'L'], [16, 1, 'c'], [15, 5, 'v'], [10, 6, 'L'], [16, 9, 'c'], [10, 15, 'v'], [10, 9, 'L'], [23, 1, 'c'], [22, 2, 'v'], [23, 7, 'L'], [23, 15, 'c'], [19, 15, 'v'], [7, 10, 'L'], [21, 4, 'D']],
  encounters: [{ id: 'facroofs', type: 'smLookout', x: 13.5, z: 5, name: 'The Rooftop Crew', human: true, team: [], gold: 0, blurb: 'Somebody up here can see the whole yard.', when: 'seen:sj-roofs', until: ROOF_WON }],
  npcs: [
    { id: 'r-looka', art: 'smLookout', scale: 0.92, x: 14, z: 3, face: -PI / 2, until: ROOF_WON, lines: ['Wrong roof.'] },
    { id: 'r-lookb', art: 'smRunner', scale: 0.92, x: 20, z: 6, face: -PI / 2, until: ROOF_WON, lines: ['Hey. HEY!'] }
  ]
};
export const HALL_ZONE = {
  ...bare, id: 'fachall', name: 'The Machine Hall', short: 'THE MACHINE HALL', theme: 'facHall', w: 20, h: 15, walls: [2, 1], spawn: { x: 3.5, z: 12.5, face: PI },
  rects: [
    [0, 0, 19, 1, '#'], [0, 0, 0, 14, '#'], [0, 14, 19, 14, 'W'], [19, 2, 19, 14, 'W'], [1, 2, 18, 2, 'S'], [4, 5, 5, 6, 'h'], [14, 5, 15, 6, 'h'], [4, 9, 5, 9, 'k'], [9, 11, 10, 11, 'k'], [14, 9, 15, 9, 'k'], [6, 7, 13, 7, 'S'], [9, 3, 9, 13, 'S']
  ],
  cells: [[7, 5, 'g'], [12, 5, 'g'], [7, 9, 'g'], [12, 9, 'g'], [2, 4, 'x'], [2, 5, 'b'], [17, 4, 'x'], [17, 5, 'x'], [2, 9, 'b'], [7, 12, 'x'], [12, 12, 'b'], [13, 12, 'x'], [17, 12, 'x'], [18, 12, 'b'], [16, 12, 'q']],
  encounters: [{ id: 'fachall', type: 'smOperator', x: 9.5, z: 5.4, name: 'The Machine Hall', human: true, team: [], gold: 0, blurb: 'Eleven levers, and one man who knows what nine of them do.', when: 'seen:sj-hall', until: HALL_WON }],
  npcs: [
    { id: 'h-guard', art: 'smGuard', scale: 0.95, x: 7, z: 4, face: 0, until: HALL_WON, lines: ['WHAT? CAN’T HEAR YOU!'] },
    { id: 'h-runner', art: 'smRunner', scale: 0.92, x: 12, z: 4, face: 0, until: HALL_WON, lines: ['MIND THE HAMMERS!'] }
  ]
};
export const FOUNDRY_ZONE = {
  ...bare, id: 'facfoundry', name: 'The Foundry', short: 'THE FOUNDRY', theme: 'facFoundry', w: 17, h: 15, walls: [2, 1], spawn: { x: 8.5, z: 13.4, face: PI },
  rects: [[0, 0, 16, 1, '#'], [0, 0, 0, 14, '#'], [0, 14, 16, 14, 'W'], [16, 2, 16, 14, 'W'], [3, 4, 13, 12, '~'], [6, 6, 10, 10, '.'], [8, 4, 8, 5, '='], [8, 11, 8, 12, '='], [3, 8, 5, 8, '='], [11, 8, 13, 8, '=']],
  cells: [[8, 8, 'D'], [1, 2, 'q'], [2, 2, 'q'], [15, 2, 'x'], [14, 2, 'x'], [15, 3, 'b'], [6, 6, 'a'], [10, 10, 'a'], [1, 13, 'x'], [15, 13, 'x']],
  spots: [{ id: 'f-vault', x: 8.5, z: 3, r: 1.7, act: 'GO CLOSER', sub: 'THE VAULT DOOR', glint: true, until: 'seen:sj-vault' }],
  encounters: [{ id: 'facboss', type: 'smBoss', x: 8.5, z: 2.6, name: 'Behind the Door', human: true, team: [], gold: 0, blurb: 'The door is open.', when: 'seen:sj-vault', until: 'won:facboss' }]
};
export const JOB_ZONES = { jobwar: JOB_WARROOM, southJob: JOB_SOUTH, facyard: YARD_ZONE, facdock: DOCK_ZONE, facroofs: ROOFS_ZONE, fachall: HALL_ZONE, facfoundry: FOUNDRY_ZONE };

/* ------------------------------ the words ------------------------------ */
export const JOB_SPEAKERS = {
  jobForeman: { name: 'The Foreman', color: '#ff8a6a', img: FACE + 'ldnDocker.png' },
  jobGuard: { name: 'Smuggler', color: '#d8b890', img: FACE + 'mkBrute.png' },
  jobLookout: { name: 'Lookout', color: '#c8b0d8', img: FACE + 'mkLookout.png' },
  jobOperator: { name: 'The Machine Operator', color: '#ffb06a', img: FACE + 'stoker.png' },
  jobCoalman: { name: 'Coalman', color: '#d8b890', img: FACE + 'ldnCoalman.png' }
};
const line = (who) => (text, more) => ({ who, text, ...more });
const S = line('roadSera'), L = line('roadLucien'), N = line('narrator'), K = line('roadKwame'), T = line('roadTherma'), NA = line('roadNadia'), SO = line('roadSora'), R = line('roadRafi');
const F = line('jobForeman'), G = line('jobGuard'), O = line('jobLookout'), M = line('jobOperator'), CM = line('jobCoalman');
const TABLE = { x: 11, z: 8 }, HEAD = { x: 10, z: 10 };
export const JOB_SCENES = {
  'sj-brief': [
    N('The shelf has been put back up. It holds for almost a minute.', { focus: TABLE }),
    T('Good. You’re all still here. Because this one can’t wait.', { focus: HEAD, zoom: 1.25 }),
    NA('The South. There’s an old ironworks on the canal, closed for years. Somebody’s been running it at night.'),
    K('Black Market goods. Heavy ones. They go in by the canal and come out all over the city.'),
    T('Somebody is hiding down there and moving all of it. I want you to go in, find him, and end it.'),
    NA('We graded it. It’s an S class mission.'),
    L('What’s after S?', { focus: null }),
    NA('Nothing. It’s the last letter.'),
    L('It’s really not.'),
    T('Kwame leads.', { focus: HEAD, zoom: 1.25 }),
    K('I lead.'),
    T('And I can’t think of a better supporting cast for Kwame than you and Lucy.'),   // Justin's line
    L('Me?', { focus: null }),                                                        // Justin's
    S('You.'),
    T('I’d go myself if I wasn’t sooo mayor.', { focus: HEAD, zoom: 1.25 }),           // Justin's
    SO('She’s a busy gal.'),                                                          // Justin's
    T('I’m cutting a ribbon at four. It’s for a different ribbon shop.'),
    R('Tell them I said it’s okay to be a smuggler. As a feeling.'),
    T('What do we call him, Nadia?'),
    NA('We don’t. Every name in the file has been crossed out. By different people.'),
    K('Quiet in, quiet out. Follow me.', { focus: null }),
    N('He picks up his coat, turns around, and takes the lamp with him.')
  ],
  'sj-south': [
    N('The South. The train lets them out into the smoke and leaves in a hurry.', { focus: { x: 27, z: 20 } }),
    K('Stay behind me. We look like normal people on a normal walk.', { focus: null }),
    L('Kwame. You’re two meters tall and you’re walking sideways along a wall.'),
    K('That’s how I walk.'),
    S('See that chimney past the canal? The mills are all shut for the night. That one’s still smoking.'),
    K('Then somebody’s home. We need a way in that isn’t the front gate. Ask around. Politely.')
  ],
  'sj-coalman': [
    CM('You’re not from here. You look people in the eye.'),
    K('Good evening. We’re interested in architecture. Old ironworks. That sort of thing.'),
    CM('…Right. Well, “architecture” has got men on the gate every night.'),
    S('Every night? For a closed factory?'),
    CM('Carts go in light and come out heavy. I haul coal, miss. I know what a heavy cart sounds like.'),
    CM('Follow the canal, down past the last bridge. The wall’s come down there. The boys use it in summer, to swim.'),
    L('That’s really kind of you.'),
    CM('It isn’t. You never saw me.')
  ],
  'sj-yard': [
    N('The old ironworks. Every furnace is lit, and nobody has bought a thing from here in years.', { focus: { x: 13, z: 4 } }),
    K('Wall. Shadow. Canal. We go along the water, one at a time, no sound.', { focus: null }),
    N('He steps on a bucket.'),
    K('…That was the bucket.'),
    F('OI! WHO’S THAT?', { focus: { x: 12.5, z: 8 } }),
    L('Architecture!', { focus: null }),
    F('Works are closed! They’ve BEEN closed! Whole shift, get over here!', { focus: { x: 12.5, z: 8 } }),
    S('He’s got a whistle. If he keeps blowing it, they’ll keep coming.', { focus: null }),
    K('Then he goes first.')
  ],
  'sj-hatch': [
    N('The whistle rolls across the cobbles and falls into the canal. For now, nobody comes.', { focus: { x: 12.5, z: 9 } }),
    F('You don’t get it. He counts us. Every morning, he counts us.', { focus: null, until: 'freed' }),
    F('It’s gone. The weight. It’s just… you don’t know what you did. Go under. The hatch. Go!', { focus: null, when: 'freed' }),
    S('Who counts you?'),
    F('I never saw his face. You think I looked?'),
    K('A hatch, over by the rails. Warm air’s coming out of it.', { focus: { x: 21.5, z: 8.5 } }),
    L('Is it a nice warm or a bad warm?', { focus: null }),
    K('It’s a factory, Lucien.')
  ],
  'sj-dock': [
    N('Under the yard is a second one, twice as old. Two barges sit low in the water.', { focus: { x: 10, z: 7 } }),
    K('Nobody down here. They’re all upstairs looking for us.', { focus: null }),
    S('Then we’ve got a minute. I want to know what we’re stopping.'),
    L('I’ll look at the bench. It has a lamp. I like the bench.')
  ],
  'sj-bench': [
    N('Watches. Dozens of them, sorted by size, with the backs open. Every single one is still ticking.', { focus: { x: 4, z: 3.6 }, zoom: 1.3 }),
    L('These are Quota watches. Sera, these came off PEOPLE.'),
    S('They don’t come off, Lucy.'),
    L('…Then how did he get them off?'),
    N('Nobody answers that one.', { focus: null })
  ],
  'sj-crate': [
    K('Marked “machine parts”. Straw on top. Under the straw: another layer of straw.'),
    S('And under that?'),
    K('Watches with new names on them. Somebody buys himself a cleaner number. Somebody else gets the old one.'),
    S('And never finds out why his Quota doubled overnight.')
  ],
  'sj-book': [
    N('A delivery book. Dates, weights, streets. Half the city is in it.', { focus: { x: 17.5, z: 12.5 }, zoom: 1.3 }),
    S('Every delivery is signed. Loader, driver, guard. And on top, where the owner signs…'),
    L('It’s empty.'),
    S('It’s empty on every page. Nobody writes the boss’s name. They just leave a blank line.'),
    K('We take the book.', { focus: null }),
    N('He puts it inside his coat, next to the lamp.')
  ],
  'sj-up': [
    N('Boots on the stairs. A lot of boots.', { focus: { x: 19.5, z: 3 } }),
    K('They found the hatch. There’s a ladder behind that grating. We go up.', { focus: null }),
    L('How far up?'),
    K('Up.')
  ],
  'sj-roofs': [
    N('All the way up. Below the walkways there is nothing but fog, and a bell somewhere in it.', { focus: { x: 12, z: 8 } }),
    L('I’m not looking down. What’s down there?', { focus: null }),
    S('Fog.'),
    L('And under the fog?'),
    S('More fog, Lucy.'),
    K('That hatch on the far roof goes straight into the machine hall. It’s bolted. I can open it.', { focus: { x: 21.5, z: 4.5 } }),
    O('There! On the east stairs! Somebody ring the bell!', { focus: { x: 14, z: 3.5 } }),
    K('Get me across. And don’t stop for them, more are coming up behind us.', { focus: null })
  ],
  'sj-down': [
    N('One pull. The bolt comes off, and so does most of the hatch.', { focus: { x: 21.5, z: 4.5 } }),
    K('It’s open.', { focus: null }),
    L('It’s a hole now, Kwame.'),
    K('An open hole.')
  ],
  'sj-hall': [
    N('The machine hall. Everything in it is moving, and nobody is making anything.', { focus: { x: 9.5, z: 5 } }),
    S('Listen. The hammers. There’s a rhythm to them.', { focus: null }),
    L('That’s so loud it’s in my TEETH.'),
    M('NO VISITORS ON THE FLOOR! THERE’S A SIGN!', { focus: { x: 9.5, z: 5 } }),
    K('Where’s the sign?', { focus: null }),
    M('UNDER THE HAMMER!', { focus: { x: 9.5, z: 5 } }),
    S('He runs the whole floor from those levers. The steam goes where he’s looking. When it glows, don’t be there.', { focus: null })
  ],
  'sj-quiet': [
    N('The last lever drops. One after another, the machines sigh and stand still.', { focus: { x: 9.5, z: 5 } }),
    M('You switched it off. You SWITCHED it OFF. He’ll hear that. He hears when it stops.', { focus: null }),
    S('Where is he?'),
    M('Where it’s hot.'),
    K('Lucien. How are we doing?'),
    L('You’ve got a burn, Sera’s got two, and I’ve got a headache. Sit. Both of you. Two minutes.')
  ],
  'sj-foundry': [
    N('Where it’s hot. The iron is running, and there is not one worker in the room.', { focus: { x: 8.5, z: 7 } }),
    L('Who’s pouring it?', { focus: null }),
    K('Nobody.'),
    S('That door. All of this was built around that door.', { focus: { x: 8.5, z: 3 } })
  ],
  // The spot for Justin's villain: nothing about him is said, seen or heard in here.
  'sj-vault': [
    N('Steel, as thick as Kwame is wide. No lock on this side. No name on it either, only an empty brass plate.', { at: [8.5, 3.6, PI], focus: { x: 8.5, z: 2 }, zoom: 1.35 }),
    K('Blank. Like the book.'),
    S('Lucy. Stay behind us.'),
    L('I was already behind you. I’m behind you right now.'),
    N('On the other side, somebody pulls the first bolt.')
  ],
  // After his fight. Plain on purpose: he and what becomes of him are Justin's.
  'sj-after': [
    N('Quiet. Only the iron is still running.', { focus: { x: 8.5, z: 6 } }),
    K('Those knots hold.', { focus: null }),
    S('Lucy?'),
    L('Everybody’s standing. Don’t ask me how.'),
    K('Then let’s go outside.')
  ]
};

export const JOB_MISSION = {
  id: 'southJob', zone: 'jobwar', name: 'S Class', base: 'seraphina', party: ['huntGuard', 'roadLucien'], chapter: true,
  art: ['roadSera', 'roadLucien', 'huntGuard', 'roadRafi', 'roadKwame', 'roadSora', 'roadNadia', 'smGuard', 'smRunner', 'smLookout', 'smForeman', 'smOperator', 'smBoss', 'mkBrute', 'mkLookout', 'ldnThief', 'ldnDocker', 'ldnCoalman', 'ldnWasher', 'ldnConstable', 'ldnBoss', 'ldnSweep', 'southCart', 'stoker', 'kwame', 'sora', 'tcRafi', 'tcNadia'],
  coda: 'Nobody writes the boss’s name. They just leave a blank line.',
  steps: [
    { k: 'scene', id: 'sj-brief', zone: 'jobwar', stand: [12.5, 10.9, -PI / 2] },
    { k: 'scene', id: 'sj-south', zone: 'southJob', stand: [30.5, 21.4, -PI / 2] },
    { k: 'talk', npc: 's-coalman', scene: 'sj-coalman', goal: 'Cross the canal and ask around about the ironworks' },
    { k: 'walk', id: 'sj-canal', to: [16.5, 23.6], r: 1.7, goal: 'Follow the canal, down past the last bridge' },
    { k: 'scene', id: 'sj-yard', zone: 'facyard', stand: [4.5, 15.5, PI] },
    { k: 'battle', zone: 'facyard', fight: 'facyard', auto: true, goal: 'Take the foreman’s whistle away' },
    { k: 'scene', id: 'sj-hatch', zone: 'facyard' },
    { k: 'walk', zone: 'facyard', id: 'sj-hatchway', to: [21.5, 8.5], r: 1.3, goal: 'Climb down the hatch by the rails' },
    { k: 'scene', id: 'sj-dock', zone: 'facdock', stand: [3.5, 12.5, PI] },
    { k: 'search', zone: 'facdock', spots: { 'd-bench': 'sj-bench', 'd-crate': 'sj-crate', 'd-book': 'sj-book' }, goal: 'Find out what he is smuggling' },
    { k: 'scene', id: 'sj-up', zone: 'facdock' },
    { k: 'walk', zone: 'facdock', id: 'sj-ladder', to: [19.5, 3], r: 1.4, goal: 'Up the ladder, onto the roofs' },
    { k: 'scene', id: 'sj-roofs', zone: 'facroofs', stand: [3.5, 14, PI] },
    { k: 'battle', zone: 'facroofs', fight: 'facroofs', auto: true, goal: 'Get Kwame across the roofs' },
    { k: 'scene', id: 'sj-down', zone: 'facroofs', stand: [20.5, 5.6, PI] },
    { k: 'walk', zone: 'facroofs', id: 'sj-drop', to: [21.5, 4.5], r: 1.2, goal: 'Down into the machine hall' },
    { k: 'scene', id: 'sj-hall', zone: 'fachall', stand: [3.5, 12.5, PI] },
    { k: 'battle', zone: 'fachall', fight: 'fachall', auto: true, goal: 'Stop the machines' },
    { k: 'scene', id: 'sj-quiet', zone: 'fachall' },
    { k: 'walk', zone: 'fachall', id: 'sj-heat', to: [17.5, 2.8], r: 1.5, goal: 'Go where it’s hot' },
    { k: 'scene', id: 'sj-foundry', zone: 'facfoundry', stand: [8.5, 13.4, PI] },
    { k: 'spot', zone: 'facfoundry', spot: 'f-vault', scene: 'sj-vault', goal: 'Cross the iron to the vault door' },
    { k: 'battle', zone: 'facfoundry', fight: 'facboss', auto: true, goal: 'Stop the man behind the door' },
    { k: 'scene', id: 'sj-after', zone: 'facfoundry' }
  ]
};

/* ------------------------------ the fights ------------------------------ */
// Each has its own rule: the whistle (yard), across the gaps (roofs), the hammers (hall). Check: node tools/story-sim.mjs 200 facyard
const SQUAD = { cmd: 'hero', slots: 4, lead: 'roadSera', lend: ['roadLucien', 'huntGuard'], fit: [], pick: ['huntGuard', 'roadLucien'], noSymbol: ['enemy'] };
// (the dock and the foundry have battle maps too: arenas.js)
export const FACTORY_MAPS = {
  facYard: ['..C....P..', '.....C....', '.~....C...', '.~~..P....', '..~~......', '......~~..', '....P..~~.', '...C....~.', '....C.....', '..P....C..'],
  facRoofs: ['..._..._...', '..._.P._.C.', '.C.........', '..._..._.P.', '..._C.._...', '..___.___..', '..._..C_...', '.P._..._...', '.........C.', '.C._.P._...', '..._..._...'],
  facHall: ['...P..P...', '..........', 'P..C..C..P', '....PP....', '.C......C.', '.C......C.', '....PP....', 'P..C..C..P', '..........', '...P..P...']
};
export const JOB_BATTLES = {
  facyard: {
    ...SQUAD, id: 'facyard', name: 'The Night Shift', theme: 'facYard', arenaName: 'The Old Ironworks', ap: { player: 7, enemy: 6 }, music: 'stage3',
    enemy: ['smForeman', 'smGuard', 'smRunner', 'smLookout'],
    goalText: 'Beat the foreman. His whistle calls two more men in round 3 and again in round 5.', chip: 'BEAT THE FOREMAN', winTitle: 'NO MORE WHISTLE', win: 'The rest of the shift looks at the water, and goes home.', lose: 'The whole shift is in the yard. Try again.',
    goal: { kind: 'beat', who: 'smForeman', key: false, waves: [3, 5].map((turn, i) => ({ turn, types: i % 2 ? ['smLookout', 'smRunner'] : ['smRunner', 'smGuard'], at: [[9, 0], [0, 0]] })) },
    rows: FACTORY_MAPS.facYard, places: { player: [[1, 9], [3, 8], [1, 7], [2, 8]], enemy: [[7, 1], [6, 3], [4, 2], [8, 1]] }
  },
  facroofs: {
    ...SQUAD, id: 'facroofs', name: 'Across the Roofs', theme: 'facRoofs', arenaName: 'Over the Ironworks', ap: { player: 7, enemy: 6 }, music: 'stage4',
    enemy: ['smLookout', 'smRunner', 'smGuard', 'smRunner'],
    goalText: 'Get Kwame to the hatch in the far corner. More of them keep coming up behind you.', chip: 'GET KWAME TO THE HATCH', winTitle: 'ACROSS', win: 'He only looked down once.', lose: 'Kwame is down, and nobody else can open that hatch. Try again.',
    goal: { kind: 'reach', who: 'huntGuard', tiles: [[10, 0], [9, 0], [10, 1]], waves: [2, 3, 4, 5, 6].map((turn, i) => ({ turn, types: i % 2 ? ['smRunner', 'smLookout'] : ['smRunner'], at: i % 2 ? [[4, 10], [0, 6]] : [[4, 10]] })) },
    rows: FACTORY_MAPS.facRoofs, places: { player: [[0, 10], [2, 8], [1, 8], [0, 8]], enemy: [[9, 2], [6, 2], [8, 4], [5, 8]] }
  },
  fachall: {
    ...SQUAD, id: 'fachall', name: 'The Machine Hall', theme: 'facHall', arenaName: 'The Machine Hall', ap: { player: 7, enemy: 6 }, music: 'stage5',
    enemy: ['smOperator', 'smGuard', 'smRunner', 'smLookout'],
    goalText: 'Beat the machine operator. What glows gets hit when you end your turn, so be somewhere else.', chip: 'BEAT THE OPERATOR', winTitle: 'IT’S QUIET', win: 'You can hear the whole town breathe.', lose: 'The machines keep running. Try again.',
    goal: {
      kind: 'beat', who: 'smOperator', key: false, minor: true,   // minor: not a hard boss, nobody hunts the healer
      tell: { first: 2, every: 2, attacks: [
        { kind: 'band', width: 2, name: 'Drop Hammers', dmg: 26, hint: 'Two rows of hammers come down. Step out of the way.', chip: 'HAMMERS' },
        { kind: 'marks', n: 2, name: 'Steam Valves', dmg: 20, hint: 'Steam bursts out of the floor where it glows.', chip: 'STEAM' }
      ] }
    },
    rows: FACTORY_MAPS.facHall, places: { player: [[0, 9], [2, 8], [1, 8], [2, 9]], enemy: [[8, 1], [5, 2], [7, 3], [9, 0]] }
  }
};

const weak = (n) => 'A Quota this small can be cleansed: at ' + Math.round(100 * n) + '% health or less, Sera can wash it off.';
const man = (name, model, hp, atk, def, move, more) => ({ name, element: 'Neutral', human: true, hp, atk, def, move, range: 1, crit: 0.05, model, unitClass: 'melee', weakQuota: CLEANSE.goon, ...more });
export const JOB_UNITS = {
  smGuard: man('Smuggler', 'smGuard', 100, 24, 13, 2, { coat: 0x4a3a2c, hat: 0x2a2018, role: 'Bruiser', trait: 'Human (Neutral). Carries crates by day and people by night. ' + weak(CLEANSE.goon) }),
  smRunner: man('Tunnel Runner', 'smRunner', 66, 21, 8, 4, { coat: 0x3a3238, hat: 0x201c20, crit: 0.08, role: 'Runner', trait: 'Human (Neutral). Knows every hole in the wall. ' + weak(CLEANSE.goon) }),
  smLookout: man('Lookout', 'smLookout', 66, 20, 8, 3, { range: 3, coat: 0x3c4a4a, hat: 0x202828, role: 'Thrower', trait: 'Human (Neutral). Throws hot rivets from the roof. ' + weak(CLEANSE.goon) }),
  smForeman: man('The Foreman', 'smForeman', 150, 27, 15, 2, { coat: 0x5a3428, hat: 0x2a1c16, weakQuota: CLEANSE.captain, role: 'Boss of the shift', trait: 'Human (Neutral). His whistle calls two more men, twice. ' + weak(CLEANSE.captain) }),
  smOperator: man('The Operator', 'smOperator', 150, 25, 15, 2, { range: 2, coat: 0x5c4a30, hat: 0x2c2418, weakQuota: CLEANSE.captain, role: 'Runs the machines', trait: 'Human (Neutral). The hammers and the steam go where he looks, one turn after you see them glow. ' + weak(CLEANSE.captain) })
};
