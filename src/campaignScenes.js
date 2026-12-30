// Story campaign dialogue (v2.65). PLACEHOLDER WRITING by Claude: Justin rewrites it; only the text needs to change.
// Same format as story.js (which merges these in): { who, text, focus }. `play: [npc id, 'attack']` = that person plays
// a drawn move while the line shows (manifest play-once sequence). `unit` on a speaker = their picture follows that
// unit's outfit. {name} = the player's own character.
import { SEARCH_PARTY } from './searchParty.js';
import { LEVEL5_SCENES, LEVEL5_SPEAKERS } from './levelFive.js';
import { SQUARE_SCENES, SQUARE_SPEAKERS } from './squareStory.js';
import { WAGON_SCENES, WAGON_SPEAKERS } from './wagonStory.js';
import { COLD_SCENES, COLD_SPEAKERS } from './coldStory.js';
import { BAR_SCENES, BAR_SPEAKERS } from './offHours.js';
import { PRESS_SCENES, PRESS_SPEAKERS } from './pressStory.js';
import { HUNT_SCENES, HUNT_SPEAKERS } from './beakHunt.js';
import { ROAD_SCENES, ROAD_SPEAKERS } from './seraRoad.js';
import { THERMA_SPEAKERS } from './thermaStory.js';
import { RESCUE_SCENES, RESCUE_SPEAKERS } from './thermaRescue.js';
import { VALEN_SCENES, VALEN_SPEAKERS } from './valenFight.js';
import { BEAST_SCENES } from './quotaBeast.js';
import { RAFI_SCENES, RAFI_SPEAKERS } from './rafiRoad.js';
import { JOB_SCENES, JOB_SPEAKERS } from './southFactory.js';
import { CHEER_SCENES, CHEER_SPEAKERS } from './southCheer.js';

export const CAMPAIGN_SPEAKERS = {
  hero: { name: '{name}', color: '#9fd8ff', img: 'assets/sprites/hero.png' },
  kael: { name: 'Kael', color: '#8fe3ea', img: 'assets/sprites/kaelYoung.png', unit: 'kaelYoung' },
  orin: { name: 'Orin', color: '#ffd9a0', img: 'assets/sprites/orin.png' },
  clerk: { name: 'Quota Clerk', color: '#d8c8a0', img: 'assets/sprites/clerk.png' },
  stoker: { name: 'Stoker', color: '#ffb080', img: 'assets/sprites/stoker.png' },
  watchman: { name: 'Watchman', color: '#c8d4e8', img: 'assets/sprites/watchman.png' },
  collector: { name: 'Collector', color: '#ff9a8a', img: 'assets/sprites/dockworker.png' },
  kira: { name: 'Kira', color: '#ff9a9a', img: 'assets/portraits/kira.jpg' },
  talia: { name: 'Talia', color: '#8fd8d0', img: 'assets/portraits/talia.jpg' },
  bram: { name: 'Bram', color: '#c8d0a0', img: 'assets/portraits/bram.jpg' },
  ezra: { name: 'Ezra', color: '#a0b8ff', img: 'assets/portraits/ezra.jpg' },
  jude: { name: 'Jude', color: '#ffb878', img: 'assets/portraits/jude.jpg' },
  orphanMan: { name: 'Orphan Man', color: '#d8f0ff', img: 'assets/avatars/orphan.webp' },
  radio: { name: 'Jude, on the radio', color: '#b8ffb0', img: 'assets/portraits/jude.jpg' },   // the orphans who stayed back (v2.89)
  pip: { name: 'Pip', color: '#ffe0b0', img: 'assets/sprites/errandBoy.png' },
  patrol: { name: 'Arbiter Enforcer', color: '#ff8a7a', img: 'assets/portraits/enforcerRecruit.jpg' }
};

// Return to Aethel speaks through roles, so the search party can be swapped in one place (searchParty.js).
Object.assign(CAMPAIGN_SPEAKERS, LEVEL5_SPEAKERS, SQUARE_SPEAKERS, WAGON_SPEAKERS, COLD_SPEAKERS, HUNT_SPEAKERS, PRESS_SPEAKERS, ROAD_SPEAKERS, RESCUE_SPEAKERS, VALEN_SPEAKERS, RAFI_SPEAKERS, JOB_SPEAKERS, CHEER_SPEAKERS, BAR_SPEAKERS, THERMA_SPEAKERS);
for (const [role, id] of Object.entries(SEARCH_PARTY.voices)) CAMPAIGN_SPEAKERS[role] = CAMPAIGN_SPEAKERS[id];

export const CAMPAIGN_SCENES = {
  /* ---------------- Kael: Aethel Harbor ---------------- */
  // Justin (2026-12-22): Orin keeps his Quota SECRET and acts normal; Kael only nags him about his duties, like a big
  // brother. He finds out during the chase. Left open on purpose (undecided): how Orin got it, what causes the curse, why
  // people are really punished. Only hint that there may be a reason bigger than good and evil.
  'kael-arrive': [
    { who: 'narrator', text: 'Aethel. A harbor town of brick, rope and rain. The morning boat ties up.', focus: { x: 7.5, z: 21 } },
    { who: 'kael', text: 'You\'re the one they sent to look at the harbor? {name}, right? Kael.', focus: null },
    { who: 'kael', text: 'Everybody here has a duty. Nets, pumps, crates, the evening bell. Miss yours and somebody else carries it.' },
    { who: 'hero', text: 'And who misses theirs?' },
    { who: 'kael', text: 'My little brother. Come on. I need to go yell at him.' }
  ],
  'kael-orin': [
    { who: 'orin', text: 'Kael! You have to see this. Best stick in Aethel.', focus: { x: 13.5, z: 11.5 } },
    { who: 'orin', text: 'And this is the finishing move!', play: ['orin', 'attack'] },
    { who: 'narrator', text: 'The stick whistles past a crate. The crate wins anyway.' },
    { who: 'kael', text: '…Your elbow\'s too high. It\'s a good stick, though.' },
    { who: 'kael', text: 'But the nets, Orin. This morning. And the bell, twice this week.' },
    { who: 'orin', text: 'I was busy! I\'ll do the bell tonight. Promise.' },
    { who: 'kael', text: 'You promised yesterday. I can\'t keep covering for you.', focus: null },
    { who: 'narrator', text: 'Orin tugs his sleeve down over his watch, and smiles.' },
    { who: 'orin', text: 'You worry too much. Go be boring with your friend!' }
  ],
  'kael-clerk': [
    { who: 'clerk', text: 'Duties, late marks, debts. It all goes in the book. Somebody in Aethel is out of chances.', focus: { x: 8.5, z: 14.5 } },
    { who: 'kael', text: 'Out of chances with who?' },
    { who: 'clerk', text: 'It doesn\'t give me a name. It only says tonight. So the collectors are out.' },
    { who: 'kael', text: 'That\'s Marrow from the crane. They\'re our neighbours.', focus: { x: 14.5, z: 13.5 } },
    { who: 'collector', text: 'And we\'ve got late marks of our own to work off. Nobody leaves the quay until we know whose it is. Sorry, Kael.' },
    { who: 'kael', text: '{name}. You call it, I\'ll hit it.', focus: null }
  ],
  'kael-bell': [
    { who: 'narrator', text: 'The collectors run. The sun touches the water.', focus: { x: 14, z: 13 } },
    { who: 'orin', text: 'Is it… is it sundown already?' },
    { who: 'narrator', text: 'Red light leaks out from under his sleeve. Along the quay, the daylight goes out.' },
    { who: 'kael', text: 'Orin. What\'s that on your wrist?', focus: null },
    { who: 'orin', text: 'It\'s nothing! I can still make it!', focus: { x: 14, z: 10.5 } },
    { who: 'kael', text: 'Make what? Where are you going? ORIN!', focus: null }
  ],
  'kael-wheel': [
    { who: 'kael', text: 'Orin! Stop! Show me.', focus: { x: 27.5, z: 9 } },
    { who: 'orin', text: 'It\'s a Quota. I got it for skipping my duties. This is the last time I\'m allowed to be late.' },
    { who: 'kael', text: 'How long have you had that?' },
    { who: 'orin', text: 'You\'d have been mad.' },
    { who: 'kael', text: '…I was mad. I was mad about nets.', focus: null },
    { who: 'orin', text: 'It\'s weird, Kael. It isn\'t mean. It warned me every single day. Like it needed me to do it.', focus: { x: 27.5, z: 9 } },
    { who: 'narrator', text: 'The sun goes under. Beneath the wheel, something red opens like an eye.', focus: { x: 28.5, z: 5.5 } },
    { who: 'orin', text: 'The bell! I can still ring the bell!' }
  ],
  'kael-stick': [
    { who: 'narrator', text: 'On the stones, a stick with a taped grip.', focus: { x: 27, z: 9 } },
    { who: 'kael', text: '…He never drops this.', focus: null }
  ],
  'kael-stoker': [
    { who: 'stoker', text: 'The bell rope\'s burned through! The boy\'s climbing up to ring it by hand!', focus: { x: 25.5, z: 9.5 } },
    { who: 'kael', text: 'Then we give him the time to do it.' },
    { who: 'stoker', text: 'Those things don\'t stop coming, lad.' },
    { who: 'kael', text: 'Neither do I.', focus: { x: 28.5, z: 9 } }
  ],
  'kael-end': [
    { who: 'narrator', text: 'The bell rings. Once.', focus: { x: 28.5, z: 7.5 } },
    { who: 'orin', text: 'Kael! I did it! Did you hea—' },
    { who: 'narrator', text: 'It was already past sundown.' }
  ],
  /* ---------------- Orphan Man: the Cellar ---------------- */
  // Justin (2026-12-22): everyone in here is a STRANGER, thrown together by force. Nobody leads, Kira neither: they are
  // scared kids. Orphan Man is the only adult; being selfish is how he got his Quota. The Enforcers at the door hold the
  // key. He has to pick himself or the kids, picks the kids, and that is the first crack in his Quota. He keeps his name
  // to himself so nobody looks for him later. Four more kids don't make it out: their fate stays open, nothing is shown.
  'cell-arrive': [
    { who: 'narrator', text: 'A hood. A cart. Stairs going down. Then the hood comes off.', focus: { x: 6.5, z: 3 } },
    { who: 'patrol', text: 'One more. In with the rest.', focus: { x: 6.5, z: 3.6 } },
    { who: 'narrator', text: 'A locked room. Nine kids and one man. Nobody is standing next to anybody.', focus: { x: 5, z: 7 } },
    { who: 'hero', text: 'Does anyone know why we\'re here?', focus: null },
    { who: 'narrator', text: 'Nobody answers. Somebody small is trying not to cry.', focus: { x: 4.5, z: 7.5 } }
  ],
  'cell-kira': [
    { who: 'kira', text: 'Don\'t come any closer. Please.', focus: { x: 5.5, z: 6.5 } },
    { who: 'hero', text: 'I\'m {name}. I\'m locked in too.', focus: null },
    { who: 'kira', text: '... Kira. I don\'t know any of them. This little one just grabbed my sleeve and won\'t let go.' },
    { who: 'pip', text: 'Are you two in charge?', focus: { x: 4.5, z: 7.5 } },
    { who: 'kira', text: 'No. Nobody is. I don\'t know what to do either, okay?', focus: { x: 5.5, z: 6.5 } }
  ],
  'cell-bram': [
    { who: 'bram', text: 'I tried the door when they threw me in. Couldn\'t move it. I can always move it.', focus: { x: 3.5, z: 4.5 } },
    { who: 'bram', text: 'I\'m Bram. If anybody\'s cold, that\'s my coat on the cot. Tell them they can have it.' }
  ],
  'cell-talia': [
    { who: 'talia', text: 'I almost got past them. Almost. I\'m quick.', focus: { x: 9.5, z: 9.5 } },
    { who: 'talia', text: 'Talia. Don\'t bother remembering it. We\'re not staying.' }
  ],
  'cell-ezra': [
    { who: 'ezra', text: 'The key\'s on the big one\'s belt. Left side. He checks it every time the pipes knock.', focus: { x: 8.5, z: 6.5 } },
    { who: 'hero', text: 'You can see that from here?', focus: null },
    { who: 'ezra', text: 'I look at things. It\'s easier than talking to people. I\'m Ezra.', focus: { x: 8.5, z: 6.5 } }
  ],
  'cell-jude': [
    { who: 'jude', text: 'Their armor runs on the same stuff as the watches. I could make it stutter. Maybe. With this spoon.', focus: { x: 6.5, z: 9.5 } },
    { who: 'jude', text: 'I\'m Jude. Ask the man in the corner. He\'s the only grown-up here, and he hasn\'t said one word to us.', focus: { x: 9.5, z: 5.5 } }
  ],
  'cell-choice': [
    { who: 'orphanMan', text: 'Whatever you\'re planning, leave me out of it.', focus: { x: 9.5, z: 5.5 } },
    { who: 'hero', text: 'They\'re kids. You\'re the only adult in this room.', focus: null },
    { who: 'orphanMan', text: 'You want to know how I got this watch? I looked after myself. Every time. Every person I ever stepped over is counted on it.' },
    { who: 'orphanMan', text: 'And I can\'t throw a punch any more. It took that too. All I\'m good for is standing in the way.' },
    { who: 'patrol', text: 'You, in the corner. The order says kids. A grown man can walk, right now. The rest stay.', focus: { x: 6.5, z: 3.6 } },
    { who: 'narrator', text: 'The lock turns. The door opens just wide enough for one.', focus: { x: 6.5, z: 2.5 } },
    { who: 'orphanMan', text: '... So that\'s how I get out of this.', focus: { x: 9.5, z: 5.5 } },
    { who: 'pip', text: 'Mister? It\'s okay. You can go.', focus: { x: 4.5, z: 7.5 } },
    { who: 'narrator', text: 'He stands up. He walks to the door. Then he turns around and puts his back to it.', focus: { x: 6.5, z: 4.5 } },
    { who: 'orphanMan', text: 'Get behind me. All of you.' },
    { who: 'kira', text: 'Bram, the big one. Ezra, tell us when he reaches for the key. I don\'t know, just... somebody do something!', focus: { x: 5.5, z: 6.5 } }
  ],
  'cell-end': [
    { who: 'narrator', text: 'The key turns. Cold air. Rain. Stairs, going up.', focus: { x: 6.5, z: 2.5 } },
    { who: 'orphanMan', text: 'Go! Don\'t look back, just go!' },
    { who: 'narrator', text: 'Five of them are through when the doorway gives. Stone, dust, and then a wall where the door was.' },
    { who: 'kira', text: 'Pip! He was holding my sleeve! He was right behind me!', focus: { x: 4.5, z: 7.5 } },
    { who: 'narrator', text: 'They dig until their hands won\'t close. Nobody on the other side answers.', focus: { x: 6.5, z: 2.5 } },
    { who: 'orphanMan', text: 'More of them are coming. We have to move. I\'m sorry. We have to move.' },
    { who: 'narrator', text: 'Later, under a bridge. Six strangers and a man, out of breath.' },
    { who: 'kira', text: 'You could have walked out of there. Who are you?' },
    { who: 'orphanMan', text: 'Nobody. When this thing comes off my wrist I\'m gone, and I don\'t want anyone looking for me.' },
    { who: 'narrator', text: 'On his watch the numbers have always run. For one second, they stop.' },
    { who: 'narrator', text: 'He pulls his sleeve down before anyone can see. Then he gives Kira his coat.' }
    ],
  /* ---------------- Return to Aethel (v2.85) ---------------- */
  // Keep it like this until Justin decides: the lines fit anybody (roles lead / second / third), a clue is only "a clue",
  // and nobody says why the serpent is here. `quake` = the ground shakes during that line, `rise` = that fight comes up.
  'ret-arrive': [
    { who: 'narrator', text: 'Aethel, years later. Nobody ever rebuilt it.', focus: { x: 7.5, z: 19 } },
    { who: 'second', text: 'So this is it. Where is everybody?', focus: null },
    { who: 'lead', text: 'There is no everybody. Not any more.' },
    { who: 'third', text: 'Radio check. The others are staying back to scout the area with that signal device Therma gave them.' },
    { who: 'radio', text: 'Jude here. I hear one signal in that whole town. Tiny. Search around for me, every spot you stand on makes it sharper.' },
    { who: 'lead', text: 'You heard him. He listens, we look.' },
    { who: 'hero', text: 'Spread out. If something here doesn\'t belong, I want to see it.' },
    { who: 'third', text: 'And if we find something?' },
    { who: 'hero', text: 'We take it, and we leave.' }
  ],
  // Three traces of someone who searched here before, then the find itself (Justin, 2026-12-23): Orin's watch, built to
  // withstand all that Quota energy. Jude is the smart one who finds it (Justin): he stayed outside with Therma's signal
  // device and guides them by radio. The three clue scenes can be found in any order.
  // The squad doesn't know whose it is, and nothing here says who was digging or what the serpent really is: the phone
  // call after this mission tells that. The serpent gets away alive (Justin).
  'ret-clue1': [
    { who: 'narrator', text: 'A shovel, half buried in the ash. The handle isn\'t burnt.', focus: { x: 4.5, z: 6.5 } },
    { who: 'lead', text: 'So it got here after the fire. Somebody was digging.' },
    { who: 'hero', text: 'Digging for what?', focus: null },
    { who: 'radio', text: 'Maybe for the thing I\'m hearing. Keep going, it\'s getting clearer.' }
  ],
  'ret-clue2': [
    { who: 'narrator', text: 'Under the fallen beams, holes in the ground. Row after row, all the same size.', focus: { x: 17.5, z: 5.5 } },
    { who: 'third', text: 'Some of these are years old. Some aren\'t.' },
    { who: 'lead', text: 'Then they never found it. You don\'t keep digging for something you already have.', focus: null },
    { who: 'radio', text: 'It\'s not under those beams either. The signal\'s higher up, past the bridge.' }
  ],
  'ret-clue3': [
    { who: 'narrator', text: 'The holes run all the way down to the water, and stop.', focus: { x: 16.5, z: 16.5 } },
    { who: 'second', text: 'Does the water look wrong to anyone else?' },
    { who: 'radio', text: 'The water\'s nothing but noise. Stay back from it. The small signal is over by that big wheel.', focus: null },
    { who: 'lead', text: 'They dug where it was easy. Nobody ever moved the wheel.' }
  ],
  'ret-last': [
    { who: 'radio', text: 'Stop. You\'re standing right on top of it.', focus: { x: 29.5, z: 7.5 } },
    { who: 'narrator', text: 'Bram gets his shoulder under the broken wheel. Kira reaches into the dark.', focus: { x: 29.5, z: 7.5 } },
    { who: 'narrator', text: 'A watch. The strap would only fit a child.', show: 'watch' },
    { who: 'third', text: 'Everything here burned. There isn\'t a scratch on it.', show: 'watch' },
    { who: 'lead', text: 'It\'s warm. All that Quota energy went off right here, and this thing just... held it.', show: 'watch' },
    { who: 'second', text: 'Whose was it?', focus: null },
    { who: 'lead', text: 'I don\'t know. But this is what they were digging for.' },
    { who: 'radio', text: 'All those holes, and nobody thought to just listen.' },
    { who: 'narrator', text: 'Dust jumps off the stones. Then the stones jump.', quake: 0.5 },
    { who: 'second', text: 'Tell me that was you.', quake: 0.7 },
    { who: 'hero', text: 'Back to the boat. RUN!', focus: null, quake: 1 }
  ],
  'ret-serpent': [
    { who: 'narrator', text: 'The pier holds. Behind you there is no harbor left.', focus: { x: 7.5, z: 17 } },
    { who: 'third', text: 'Where\'s the boat?', focus: null },
    { who: 'third', text: 'Wait. The radio.' },
    { who: 'radio', text: '...ksshh... Kira? KIRA! The signal is going crazy!' },
    { who: 'radio', text: 'It\'s right under you! Get out of th... kssshhh', quake: 0.5 },
    { who: 'narrator', text: 'The water in front of you stands up.', focus: { x: 7.5, z: 24.6 }, rise: 'serpent', quake: 1 },
    { who: 'lead', text: 'It\'s between us and the way out.' },
    { who: 'hero', text: 'Then it\'s her or us.', focus: null }
  ],
  'ret-end': [
    { who: 'narrator', text: 'The serpent lets go of the quay and sinks out of sight. Slowly, the water goes still.', focus: { x: 7.5, z: 24.6 }, quake: 0.4 },
    { who: 'second', text: 'Is she dead?', focus: null },
    { who: 'third', text: 'She\'s gone. I\'m not waiting around to ask.' },
    { who: 'lead', text: 'Still warm. Still not a scratch.', show: 'watch' },
    { who: 'third', text: 'Years of digging, and you got it in one afternoon.' },
    { who: 'lead', text: 'Jude heard it. We just had to get it out.', focus: null },
    { who: 'radio', text: 'You\'re alive! You\'re all alive! ...I mean. Good. Come home.' }
  ],
  ...RESCUE_SCENES,   // v2.192
  ...VALEN_SCENES,   // v2.208 Therma vs. Valen (valenFight.js)
  ...BEAST_SCENES,   // v2.232 the Quota beast (quotaBeast.js)
  ...CHEER_SCENES,   // v2.239 the town celebrates (southCheer.js)
  ...JOB_SCENES,   // v2.238 Therma's S class mission, the ironworks in the South (southFactory.js)
  ...RAFI_SCENES,   // v2.183 Rafi on the road, meeting Therma (rafiRoad.js)
  ...ROAD_SCENES,   // v2.177 the road northeast (seraRoad.js)
  ...BAR_SCENES,   // v2.179 Off Hours
  ...PRESS_SCENES,   // v2.184 how it ends: the press conference (pressStory.js)
  ...HUNT_SCENES,   // v2.147 Seraphina hunts London Beak (beakHunt.js)
  ...SQUARE_SCENES,   // v2.136 The Square, Seraphina's prologue (squareStory.js)
  ...COLD_SCENES,   // v2.148 Cleo's prologue (coldStory.js)
  ...WAGON_SCENES,   // v2.146 Cleo's prologue (wagonStory.js)
  ...LEVEL5_SCENES   // v2.88 Kael and Orphan Man
};
