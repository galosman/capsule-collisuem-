// Story campaign dialogue (v2.65). PLACEHOLDER WRITING by Claude: Justin rewrites it; only the text needs to change.
// Same format as story.js (which merges these in): { who, text, focus }. `play: [npc id, 'attack']` = that person plays
// a drawn move while the line shows (manifest play-once sequence). `unit` on a speaker = their picture follows that
// unit's outfit. {name} = the player's own character.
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
  pip: { name: 'Pip', color: '#ffe0b0', img: 'assets/sprites/errandBoy.png' },
  patrol: { name: 'Arbiter Enforcer', color: '#ff8a7a', img: 'assets/portraits/enforcerRecruit.jpg' }
};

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
  ]
};
