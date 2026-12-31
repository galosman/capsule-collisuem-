// "Level 5" (Justin, 2026-12-23): the orphan squad celebrates in the northeast, and Kael walks in. Data only: the place,
// the scenes, the fight. The rules of the fight are holdGoal.js, the drawing is levelFiveLook.js, the boots walking up are
// footsteps.js, the last blow is played by main.js (section "Level 5").
//
// Justin's words: "Who told you to go back there" and "Level 5 threat. Formation. Now. On me." The other lines are
// placeholders by Claude: rewrite the text freely. The phone call (CALL) is Justin's writing: only spelling and punctuation
// were cleaned up, so change it only when Justin does.
// The squad found Orin's watch in Aethel, and the Vice President of the Enforcer Corporation sends Kael after it.
// v2.144 (Justin): nobody is forced through it. You walk around the party as Orphan Man, look down the lane when you are ready,
// then you are Kael and walk up to the party yourself (LANE_ZONE). Phattra's and Seraphina's sides are only watched and wait for art.
// Not decided by Justin, so never said here: the VP's name and face, who comes with Kael, why Aethel is guarded.
//
// The boy Orphan Man saves is Jude (Justin): the tech kid, calling for backup on Therma's radio.
export const SAVED = 'jude';
// Why the boy mattered to the find (Justin: the smart one, a big reason they found anything in Aethel; "work on smoothing
// that out"). For now: Jude caught the watch's signal on Therma's radio. These two lines are all that says so.
const CREDIT = 'Jude caught its signal on the radio, all the way from here. We only dug where he pointed.';
const SMART = 'The boy is still holding Therma\'s radio. He found the watch with it. He called for help with it. The smart one.';
// Justin's footsteps video (Gemini; the people in the street were edited out, the untouched original is in the project
// files under kael-vs-orphan-man/). `cut` = the second the laughing stops: the party music stops there too. To swap it, save
// an H.264 720p file under a NEW name plus a still .jpg. With src null the in-game version plays (footsteps.js).
export const FOOTSTEPS = { src: 'assets/cutscenes/kael_footsteps.mp4', poster: 'assets/cutscenes/kael_footsteps.jpg', cut: 4.8 };

// The opening (v2.91): how Kael finds out. Played by phoneCall.js. view = who you see (vp / kael), mute = that person only
// thinks it, auto = goes on by itself after that many ms, cut = the line goes dead, alone = the VP talks to himself (feet on
// the desk), photo = a picture from the files instead of a face (view 'photo'), fade = slow fade to black during the line.
export const CALL = [
  { who: 'vp', view: 'vp', text: 'I got a new mission for you.' },
  { who: 'vp', view: 'vp', text: 'These kids and their overripe, middle-aged caveman are making real momentum, with the reports I\'m getting.' },
  { who: 'vp', view: 'vp', text: 'And that blue hair girl? She\'s dangerous. Took out Seaperiar. She joined the same time around me…', auto: 500 },
  { who: 'kael', view: 'kael', text: 'Get to it.' },
  { who: 'kael', view: 'photo', photo: 'assets/cutscenes/seaperiar_human.webp', mute: true, text: 'Seaperiar guards Aethel. A place Enforcers have been trying to guard for years. For some reason.' },
  { who: 'vp', view: 'kael', text: 'They found Orin\'s watch.' },
  { who: 'vp', view: 'vp', text: 'It was built to withstand anything, with all that pent-up Quota energy in it. We couldn\'t find it for years…' },
  { who: 'vp', view: 'vp', text: 'Must\'ve had something to do with 4-eyes Therma.' },
  { who: 'vp', view: 'vp', text: 'Detain them. We need them alive.' },
  { who: 'vp', view: 'vp', text: 'We can\'t bring a big team. Only 3 people. Therma and Orphan Man\'s surveillance team will be all over us.' },
  { who: 'vp', view: 'vp', text: 'We tracked their movements when they left Aethel.' },
  { who: 'vp', view: 'kael', text: 'Aye, Kael, I know this can be emotion…', auto: 120 },
  { cut: true, view: 'kael', text: 'TRANSMISSION ENDED', auto: 1900 },
  { who: 'vp', view: 'vp', alone: true, text: 'But we need them alive. Especially that blue hair prodigy. She can\'t be over 17…' },
  { who: 'vp', view: 'vp', alone: true, text: 'Maybe I can recruit her. Money, riches… hmm… head of the West Land Enforcer Corp…' },
  { who: 'vp', view: 'vp', alone: true, text: 'Ohhh, who am I kidding.' },
  { who: 'vp', view: 'vp', alone: true, text: 'Maybe I call the boss for a raise. Or take a 4 day… no, 3 day vacation.' },
  { who: 'vp', view: 'vp', alone: true, fade: true, text: 'What would these boys do without me?', auto: 2600 }
];
export const CALLERS = { vp: { name: 'THE VICE PRESIDENT', sub: 'ENFORCER CORP', color: '#ff8f86' }, kael: { name: 'KAEL', sub: 'ENFORCER', color: '#9fd4e8', img: 'assets/avatars/kael.webp' } };

const NAME = { kira: 'Kira', talia: 'Talia', bram: 'Bram', ezra: 'Ezra', jude: 'Jude' };
const SQUAD = ['kira', 'talia', 'bram', 'ezra', 'jude'];

// '.' wet paving  '#' brick house (tall, N/W only)  'T' the dead tram  'W' low wall  'k' table  'b' oil drum with a fire
// 'L' lamp  'x' crate  'r' tram rails (walkable)
export const LEVEL5_ZONE = {
  id: 'tramyard', name: 'The Old Tram Stop', short: 'THE TRAM STOP', theme: 'tramyard', w: 18, h: 15, spawn: { x: 9, z: 12.4, face: Math.PI },
  walker: 'cmd:orphan', walkerUntil: 'won:level5',   // you are Orphan Man until the fight
  rects: [[0, 0, 17, 1, '#'], [0, 0, 1, 14, '#'], [8, 0, 9, 1, '.'], [2, 14, 17, 14, 'W'], [17, 2, 17, 14, 'W'], [2, 4, 6, 5, 'T'], [7, 4, 16, 5, 'r']],
  cells: [[12, 8, 'k'], [13, 8, 'k'], [6, 9, 'b'], [15, 11, 'b'], [3, 7, 'L'], [11, 3, 'L'], [15, 6, 'L'], [4, 12, 'L'], [14, 13, 'x'], [15, 13, 'x'], [2, 13, 'x'], [16, 3, 'x'], [3, 10, 'x']],
  encounters: [{ id: 'level5', type: 'kaelArbiter', x: 9, z: 3.2, name: 'Kael', human: true, team: [], gold: 0, blurb: 'Formation. On me.', when: 'seen:lv-kael' }],
  caches: [], trader: null, exits: [], labels: [],
  // `look` = a scene you may play or walk past
  spots: [
    { id: 'watch', x: 13, z: 8.5, r: 1.9, act: '👁 LOOK', sub: 'The thing in the coat', look: 'lv-watch', until: ['seen:lv-watch', 'seen:lv-lane'] },
    { id: 'pot', x: 3.5, z: 10.5, r: 1.7, act: '♪ BANG THE POT', sub: 'Nobody would expect it', look: 'lv-pot', until: ['seen:lv-pot', 'seen:lv-lane'] },
    { id: 'lane', x: 9, z: 3.3, r: 1.5, act: '👁 LOOK', sub: 'Down the lane', when: 'seen:lv-proud', until: 'seen:lv-lane' }
  ],
  signs: [{ text: 'OLD TRAM STOP · NORTHEAST', x: 4.5, z: 3.4, y: 3.3 }],
  npcs: [
    { id: 'friend', art: 'cmd:hero', x: 12, z: 11, lines: ['I have never seen you smile before.', 'Go on. I\'ll watch the fire.'], until: 'won:level5' },
    { id: 'kira', art: 'kira', x: 10, z: 7, lines: ['I keep waiting for somebody to say I got it wrong.'], until: 'won:level5' },
    { id: 'talia', art: 'talia', x: 6, z: 10, lines: ['She said jump, I jumped. Easy.'], until: 'won:level5' },
    { id: 'bram', art: 'bram', x: 13, z: 10, lines: ['I\'m not putting it down again until somebody tells me where it goes.'], until: 'won:level5' },
    { id: 'ezra', art: 'ezra', x: 5, z: 7, lines: ['Good sight lines here. One way in.'], until: 'won:level5' },
    { id: 'jude', art: 'jude', x: 8, z: 11, lines: ['Music would be nice. Give me ten minutes and that radio.'], until: 'won:level5' },
    { id: 'kaelStands', art: 'cmd:kael', x: 8, z: 2, lines: ['...'], when: 'seen:lv-steps', until: 'seen:lv-kael' },
    // the two who came with him: they watch the way out, and they run in the fight (holdPlay.js)
    { id: 'man1', art: 'enforcerRecruit', x: 5, z: 2, lines: ['...'], when: 'seen:lv-steps', until: 'seen:lv-kael' },
    { id: 'man2', art: 'enforcerRecruit', x: 13, z: 2, lines: ['...'], when: 'seen:lv-steps', until: 'seen:lv-kael' },
    // after the fight
    { id: 'down', art: 'cmd:orphan', pose: 'ko', x: 9, z: 7, lines: ['...'], when: 'won:level5' },
    { id: 'a-saved', art: SAVED, x: 10, z: 8, lines: ['He wasn\'t even next to me.'], when: 'won:level5' },
    ...SQUAD.filter((k) => k !== SAVED).map((k, i) => ({ id: 'a-' + k, art: k, x: [8, 11, 7, 12][i], z: [8, 6, 6, 9][i], lines: ['...'], when: 'won:level5' })),
    { id: 'a-kael', art: 'cmd:kael', frame: 'broken', x: 9, z: 4, lines: ['...'], when: 'won:level5', until: 'seen:lv-break' },
    { id: 'a-therma', art: 'cmd:therma', x: 8, z: 4, lines: ['...'], when: 'seen:lv-end' },
    { id: 'a-sera', art: 'cmd:seraphina', x: 10, z: 3, lines: ['...'], when: 'seen:lv-end' }
  ],
  cheer: true,   // everybody bounces while the party lasts
  hush: 'seen:lv-steps',   // from the first footstep on: no music, no party lights
  scenes: {}
};

const AT = { party: { x: 10.5, z: 9 }, table: { x: 13, z: 8.6 }, lane: { x: 9, z: 3 }, om: { x: 11.5, z: 9.5 }, down: { x: 9.5, z: 7.6 } };
// The lane to the tram stop, walked as Kael (z runs toward the party). '#' brick house (W only)  '.' wet paving  'W' low wall
// 'L' lamp  'x' crate  'b' oil drum with a fire.
// `trail` = words that come up as he passes a line (z), without stopping him. `hear` = the party gets louder between the two.
export const LANE_ZONE = {
  id: 'tramlane', name: 'The Lane', short: 'THE LANE', theme: 'tramlane', w: 11, h: 31, spawn: { x: 5.5, z: 3, face: 0 },
  walker: 'cmd:kael',   // stand-in: Justin is still working on grown Kael's look, new art in assets/sprites/kael* shows up here by itself
  pace: 0.42, stomp: 0.62, zoom: 1.5,   // Justin: slow, loud steps that shake the picture, black edges. stomp = seconds per step
  party: ['enforcerRecruit', 'enforcerRecruit'], hear: [3, 21], cheer: true, hush: 'seen:lv-walk',   // the party goes quiet when he is there
 
  rects: [[0, 0, 2, 30, '#'], [3, 0, 10, 1, '#'], [7, 2, 7, 22, 'W'], [8, 2, 10, 21, '#'], [8, 22, 10, 22, 'W'], [10, 23, 10, 30, 'W'], [3, 30, 10, 30, 'W']],
  cells: [[3, 6, 'L'], [6, 14, 'x'], [3, 18, 'x'], [3, 22, 'L'], [8, 28, 'b']],
  encounters: [], caches: [], trader: null, exits: [], labels: [], signs: [],
  spots: [{ id: 'stick', x: 6.4, z: 11.5, r: 1.4, act: '👁 LOOK', sub: 'Something on the ground', look: 'lv-stick', until: 'seen:lv-stick' }],
  trail: [
    { z: 7, who: 'Kael', text: 'Laughing.' },
    { z: 10, who: 'Enforcer', text: 'They\'re only kids, sir.' },
    { z: 13.4, who: 'Kael', text: 'I know what they are.' },
    { z: 16, who: 'From the yard', text: 'KI-RA! KI-RA! KI-RA!' },
    { z: 18.6, who: 'Kael', text: 'Watch the exits. I\'ll do the talking.' }
  ],
  // small figures at the end of the lane, dancing; they don't notice him
  npcs: [['kira', 6, 26], ['bram', 4, 27], ['talia', 8, 26], ['jude', 6, 28], ['cmd:orphan', 9, 25]].map(([art, x, z]) => ({ id: 'far-' + art, art, x, z, far: true, face: 0.8, lines: ['...'] })),
  scenes: {}
};

export const LEVEL5_SPEAKERS = {
  laneMan: { name: 'Enforcer', color: '#b8c4d8', img: 'assets/portraits/enforcerRecruit.jpg' },
  lvTherma: { name: 'Therma', color: '#6ec8ff', img: 'assets/avatars/therma.webp' }, lvSera: { name: 'Seraphina', color: '#ffe08a', img: 'assets/avatars/seraphina.webp' },
  arbiter: { name: 'Kael', color: '#ff9a9a', img: 'assets/avatars/kael.webp' } };
export const LEVEL5_SCENES = {
  'lv-arrive': [
    { who: 'narrator', text: 'The northeast. An old tram stop nobody uses any more. Kira, Talia and Bram are back. Ezra and Jude kept watch here, with the Quota radio Therma gave them.', focus: AT.party },
    { who: 'talia', text: 'You should have SEEN her! “Left. Left. Now jump.” And she was right! Every single time!' },
    { who: 'bram', text: 'And we came back with that.', focus: AT.table },
    { who: 'narrator', text: 'On the table, wrapped in a coat, lies the watch they found. Everybody keeps looking at it.', show: 'watch' },
    { who: 'kira', text: CREDIT, focus: { x: 8.5, z: 11.5 } },
    { who: 'talia', text: 'Come on, old man! Tonight you\'re allowed to enjoy it!', focus: AT.party }
  ],
  'lv-bram': [
    { who: 'bram', text: 'I carried it the whole way. Didn\'t even put it down to eat.', focus: { x: 13.5, z: 10.5 } },
    { who: 'orphanMan', text: 'You could have asked for help.' },
    { who: 'bram', text: 'Kira asked me twice. I said no both times. Then she just walked slower.' }
  ],
  'lv-ezra': [
    { who: 'ezra', text: 'I watched that road the whole time you were gone. Nobody followed you.', focus: { x: 5.5, z: 7.5 } },
    { who: 'orphanMan', text: 'Then sit down, Ezra. One night.' },
    { who: 'ezra', text: '…I\'m pretty sure nobody followed you.' }
  ],
  'lv-jude': [
    { who: 'jude', text: 'Therma\'s radio picks up every Quota for a mile. It went quiet a minute ago. I\'ll fix it after the party.', focus: { x: 8.5, z: 11.5 } },
    { who: 'jude', text: 'I told everybody your threat levels. One is a stray dog. Two is a patrol. Three is a patrol with a dog. Four is Talia\'s cooking.', focus: { x: 8.5, z: 11.5 } },
    { who: 'jude', text: 'You never say what five is.' },
    { who: 'orphanMan', text: 'If you ever hear me say it, you get behind me. You don\'t ask.' },
    { who: 'jude', text: '…So not Talia\'s cooking.' }
  ],
  'lv-proud': [
    { who: 'orphanMan', text: 'You took them out there. You found it. And you brought them both back.', focus: { x: 10.5, z: 7.8 } },
    { who: 'kira', text: 'I just kept talking. If I stopped, they\'d have noticed I was scared.' },
    { who: 'orphanMan', text: 'That\'s the whole job. It took me years to learn it.' },
    { who: 'kira', text: 'So… I did okay?' },
    { who: 'orphanMan', text: 'You did better than I would have.' },
    { who: 'narrator', text: 'The yard goes up. Bram lifts Jude onto his shoulders. Talia beats a pot with a wrench. Somebody starts singing, badly.', focus: AT.party },
    { who: 'bram', text: 'KI-RA! KI-RA! KI-RA!' }
  ],
  // Two small things to do at the party, if you like.
  'lv-watch': [
    { who: 'narrator', text: 'It stopped at midnight. The glass is still warm.', show: 'watch' },
    { who: 'orphanMan', text: 'It\'s small. It was made for a small wrist.', show: 'watch' },
    { who: 'narrator', text: 'He folds the coat back over it.' }
  ],
  'lv-pot': [
    { who: 'narrator', text: 'Clang. Everybody turns around.', focus: AT.party },
    { who: 'orphanMan', text: '…What? I can have fun.' },
    { who: 'talia', text: 'HE DID A JOKE! Did everybody hear that? He did a JOKE!' }
  ],
  // The player ends the party, not the game.
  'lv-lane': [
    { who: 'narrator', text: 'The lane is dark. Water drips off the wires.', focus: { x: 9, z: 1.5 } },
    { who: 'orphanMan', text: 'Jude\'s radio went quiet. I don\'t like quiet.' },
    { who: 'talia', text: 'Old man! Come back! You\'re missing the good part!', focus: AT.party },
    { who: 'orphanMan', text: '…Coming.' }
  ],
  // The other end of the lane: from here on you are Kael.
  'lv-other': [
    { who: 'narrator', text: 'The northeast, after the rain. Somebody down the lane is singing.', focus: { x: 5, z: 4.5 } },
    { who: 'laneMan', text: 'That\'s them, sir. You can hear them from here.' },
    { who: 'arbiter', text: 'I hear them.' }
  ],
  'lv-line': [
    { who: 'narrator', text: 'The singing stops. Nobody moves.', focus: { x: 5.5, z: 25.5 } },
    { who: 'arbiter', text: 'Who told you to go back there?', focus: { x: 5.5, z: 22 } }
  ],
  'lv-stick': [
    { who: 'narrator', text: 'A stick. Some kid was playing here and forgot it.' },
    { who: 'narrator', text: 'Kael looks at it longer than he wants to.' },
    { who: 'laneMan', text: 'Sir?' },
    { who: 'arbiter', text: 'Nothing. Walk.' }
  ],
  // Right after the footsteps.
  'lv-kael': [
    { who: 'arbiter', text: 'Who told you to go back there?', focus: AT.lane },
    { who: 'narrator', text: 'The wrench stops. Nobody answers.', focus: AT.party },
    { who: 'narrator', text: 'Orphan Man looks up. Past the boots. Past the baton. He sees the face.', focus: AT.om },
    { who: 'orphanMan', text: 'Level 5 threat. Formation. Now. On me.' },
    { who: 'jude', text: 'Therma\'s radio… I can turn it into an emergency signal. I just need time.', focus: { x: 8.5, z: 11.5 } },
    { who: 'kira', text: 'Then we keep him busy. Work, Jude.', focus: AT.party }
  ],
  // Kael sees what he did, and runs (Justin): his men are gone, the baton with Orin's stick in it is broken, and the boy he
  // swung at turns into Orin for a second. Nobody in the squad knows any of that.
  'lv-break': [
    { who: 'narrator', text: 'The baton is in two pieces. Kael\'s hand won\'t close any more.', focus: { x: 9.5, z: 4.6 } },
    { who: 'narrator', text: 'He looks around. Everybody is screaming a name. The man on the ground doesn\'t get up.', focus: AT.down },
    { who: 'narrator', text: 'The two who came with him are gone.', focus: { x: 9.5, z: 3.4 } },
    { who: 'narrator', text: SMART, focus: { x: 10.5, z: 8.4 } },
    { who: 'narrator', text: 'And for one second, it isn\'t this boy at all.', mem: ['assets/portraits/' + SAVED + '.jpg', 'assets/sprites/orin.png'] },
    { who: 'arbiter', text: '…', focus: { x: 9.5, z: 4.6 } },
    { who: 'narrator', text: 'Kael runs.', run: ['a-kael', 9, -3] }
  ],
  // After the last blow. He is hurt for good, NOT dead (Justin). Kira's takeover starts here.
  'lv-end': [
    { who: SAVED, text: 'He pushed me. He wasn\'t even next to me. He wasn\'t even NEXT to me!', focus: AT.down },
    { who: 'kira', text: 'Don\'t move him! Nobody move him!' },
    { who: 'orphanMan', text: 'Count them, Kira.' },
    { who: 'kira', text: 'What?' },
    { who: 'orphanMan', text: 'Count them.' },
    { who: 'kira', text: 'Talia. Bram. Ezra. Jude. …All here. Everybody\'s here.' },
    { who: 'orphanMan', text: 'Good. That\'s good.' },
    { who: 'narrator', text: 'He tries to get up. His legs don\'t answer.' },
    { who: 'narrator', text: 'One by one, the others stop looking at Orphan Man. They look at Kira.' },
    { who: 'kira', text: '…Bram, get the door off that tram. We\'re carrying him. Ezra, you\'re behind us. Nobody runs.' },
    { who: 'narrator', text: 'Nobody asks who put her in charge.' },
    { who: 'narrator', text: 'On the way out, something rolls against her boot.', focus: { x: 9.5, z: 5.4 } },
    { who: 'kira', text: 'A piece of his baton.', show: 'baton' },
    { who: 'kira', text: 'There\'s wood in here. Under the metal. It\'s old. Like somebody carried it around for years.', show: 'baton' },
    { who: 'kira', text: 'Why would anybody build a weapon around a stick?', show: 'baton' },
    { who: 'narrator', text: 'Nobody has an answer. She puts it in her pocket, next to the watch.' }
  ],
  // The signal got through, a minute too late (Justin). Therma comes with Seraphina.
  'lv-therma': [
    { who: 'narrator', text: 'Footsteps in the lane again. Fast ones, this time.', focus: { x: 9.5, z: 3.6 } },
    { who: 'jude', text: 'The signal! It got through! It got THROUGH!', focus: { x: 10.5, z: 8.4 } },
    { who: 'lvTherma', text: 'Where is he? Where\'s Kael?', focus: { x: 9.5, z: 4 } },
    { who: 'kira', text: 'Gone.', focus: AT.down },
    { who: 'narrator', text: 'Then Therma sees who is lying there. She stops walking.' },
    { who: 'lvSera', text: 'A minute. We were one minute away.', focus: { x: 10.5, z: 4 } },
    { who: 'lvTherma', text: 'Is he breathing?', focus: AT.down },
    { who: 'kira', text: 'He\'s breathing.' },
    { who: 'lvTherma', text: 'Good. Then tell me what you need.' },
    { who: 'narrator', text: 'She isn\'t asking Orphan Man. She\'s asking Kira.' }
  ]
};

export const LEVEL5_MISSION = {
  id: 'level5', zone: 'tramyard', name: 'Level 5', base: 'orphan', party: [], chapter: true, coda: 'Kira carries the front of the door herself.',
  steps: [
    { k: 'call', id: 'lv-call', lines: CALL, callers: CALLERS },
    { k: 'scene', id: 'lv-arrive' },
    { k: 'gather', npcs: { bram: 'lv-bram', ezra: 'lv-ezra', jude: 'lv-jude' }, goal: 'Celebrate with the squad' },
    { k: 'talk', npc: 'kira', scene: 'lv-proud', goal: 'Tell Kira what you think' },
    { k: 'spot', spot: 'lane', scene: 'lv-lane', goal: 'Enjoy the party. When you are ready, look down the lane', past: 'seen:lv-steps' },
    { k: 'steps', id: 'lv-steps', ...FOOTSTEPS },
    { k: 'scene', id: 'lv-kael', stand: [10.9, 9.5, Math.PI] },
    { k: 'battle', fight: 'level5', auto: true, goal: 'Get behind Orphan Man' },
    { k: 'scene', id: 'lv-break' },
    { k: 'scene', id: 'lv-end' },
    { k: 'scene', id: 'lv-therma' }
  ]
};

// The same night on KAEL's side (v2.145, Justin: in Orphan Man's story you get the footsteps cutscene, in Kael's story you do
// the walk). Its own chapter: the call, the lane, and the line. The fight itself belongs to Orphan Man's story.
export const KAEL_WALK_MISSION = {
  id: 'kaelWalk', zone: 'tramlane', name: 'Kael\'s Walk', base: 'kael', party: [], chapter: true, quiet: true, coda: 'They will remember the boots before they remember his face.',
  steps: [
    { k: 'call', id: 'lv-call', lines: CALL, callers: CALLERS },
    { k: 'scene', id: 'lv-other' },
    { k: 'walk', id: 'lv-walk', to: [5.5, 21], goal: 'Walk up to the party' },
    { k: 'scene', id: 'lv-line' }
  ]
};

export const LEVEL5_BATTLE = {
  id: 'level5', name: 'Level 5', theme: 'tramyard', arenaName: 'The Old Tram Stop', cmd: 'orphan', slots: 8, ap: { player: 9, enemy: 9 }, lead: 'fieldOrphan', field: true,
  fixed: true,   // the whole squad is here: no picker
  lend: SQUAD, fit: [], pick: SQUAD, enemy: ['kaelArbiter'], noSymbol: ['enemy'],   // he comes alone
  goalText: 'Get everybody within 2 tiles of Orphan Man. Keep Kael busy while Jude calls for help.', chip: 'HOLD', music: 'exploreCrimson', quiet: true,   // quiet: no small talk over the pieces' heads
 
  goal: { kind: 'hold', who: 'kaelArbiter', guard: 'fieldOrphan', save: SAVED, turns: 6, noKo: true },
  rows: [
    '...P..P.',
    '........',
    'C......C',
    '........',
    '........',
    'C......C',
    '........',
    'P..CC..P'
  ],
  places: { player: [[2, 7], [3, 5], [6, 3], [7, 6], [0, 3], [6, 7], [3, 2]], enemy: [[4, 0]] },
  // One exchange per round, before his blow. [who, line]
  talk: [
    [['Kael', 'I\'m not going to ask twice.'], ['Orphan Man', 'Nobody breaks the line.']],
    [['Kael', 'You trained them well. That\'s the sad part.'], ['Orphan Man', 'Eyes on me. Not on him.']],
    [['Kael', 'Move.'], ['Orphan Man', 'No.']],
    [['Orphan Man', 'Kira. If I go down, you don\'t stop.'], ['Kira', 'You\'re not going down.']],
    [['Kael', 'You can\'t hold this forever.'], ['Orphan Man', 'Don\'t need forever.']],
    [['Kael', 'Enough.']]
  ],
  // The last blow: shown one at a time over the board, then black.
  // First his Quota shakes the yard and the two at the exits run (`men` = where they stand, in tiles; `run` = what they say).
  men: { type: 'enforcerRecruit', at: [[1.2, -0.95], [6.4, -0.95]], run: ['Sir? …Sir!', 'It\'s his Quota! Run! RUN!'] },
  // `notice` = why he goes for Jude (Justin): the kid is about to call Therma with her own tech.
  last: { notice: [['Jude', 'Almost… come on, come on…'], ['Kael', 'That\'s Therma\'s tech.']], swing: 'Kael swings at ' + NAME[SAVED] + '.', order: 'You didn\'t give that order.', moved: 'He just moved.', broke: 'The baton breaks on what is left of the shield.' },
  end: { kicker: 'MISSION COMPLETE', title: 'LEVEL 5', held: (n) => 'You held Kael for ' + n + (n === 1 ? ' round.' : ' rounds.'), note: 'Nobody beats a Level 5. This was always how it ended.' }
};
export const LEVEL5_UNIT = {
  name: 'Kael', element: 'Neutral', human: true, hp: 1500, atk: 60, def: 24, move: 4, range: 1, crit: 0, movement: 'stride', model: 'kaelArbiter', cmdBody: 'kael', unitClass: 'melee',
  role: 'Level 5', trait: 'The Enforcer, and he isn\'t holding back. He can\'t be beaten here. One blow a turn, each one heavier than the last. Hitting him, jamming him and staying close to Orphan Man all make it lighter.'
};
