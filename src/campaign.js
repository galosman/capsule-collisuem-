// Story campaign (v2.65): the six origins and their prologue missions. Pure logic + data, no DOM.
// A mission is a list of steps. The current step is the first one whose flag isn't in the save yet, so a mission can be
// left and picked up again anywhere, and adding a beat = adding a line here (+ its scene in campaignScenes.js).
//
// Step kinds: scene { id }                      plays by itself          talk { npc, scene }        walk up and talk
//             gather { npcs: { id: scene } }    talk to all, any order   spot { spot, scene }       use a thing in the room
//             code { spot, code, hint }         number lock puzzle       battle { fight }           a fight from storyBattles.js
//             steps { id, src, poster }         Kael's boots walk up: the video once it exists, else footsteps.js
//             call { id, lines, callers }       a phone call on its own screen (phoneCall.js)
//             stills { id, shots }              full-screen pictures with a few words (storyStills.js)
//             walk { id, to: [x, z] }           get as far as that line (z), or within `r` of it
//             dash { id, from, to, r, hunters }  carry her and don't get caught (wagonPlay.js)
//             traps { id, n, spots: [ids] }     lay n traps on those spots; they can be moved until the mission's fight is won
//             gallery { id, spot, beat }        beat the high score in the shooting gallery (gallery.js)
//             search { spots: { id: scene } }   look at all, any order  flee { id, shouts }        run while the ground falls (collapse.js)
// `zone` on a step = the story moves to that place from there on (campaignZones.js).
// `stand` on such a step = where you are when it starts: [x, z, face].
// `goal` = the objective line. `off: true` = written but not played (flip it to add the beat).
import { CAMPAIGN_ZONES, zoneView } from './campaignZones.js';
import { ORIGIN_IDS } from './campaignSave.js';
import { SEARCH_PARTY } from './searchParty.js';
import { LEVEL5_MISSION, KAEL_WALK_MISSION } from './levelFive.js';
import { SQUARE_MISSION } from './squareStory.js';
import { WAGON_MISSION } from './wagonStory.js';
import { COLD_MISSION } from './coldStory.js';
import { HUNT_MISSION } from './beakHunt.js';
import { VALEN_MISSION } from './valenFight.js';
import { PRESS_MISSION } from './pressStory.js';
import { ROAD_MISSION } from './seraRoad.js';
import { RAFI_MISSION } from './rafiRoad.js';
import { JOB_MISSION } from './southFactory.js';
import { CHEER_MISSION } from './southCheer.js';
import { HIGH_SCORE_MISSION } from './offHours.js';
import { THERMA_MISSION } from './thermaStory.js';

export const ORIGINS = {
  kael: { id: 'kael', name: 'Kael', place: 'Aethel Harbor', form: 'kael_pre_enforcer', img: 'assets/sprites/kaelYoung.png', sprite: true, line: 'His little brother keeps skipping his duties. Something is wrong.', ready: true },
  orphan: { id: 'orphan', name: 'Orphan Man', place: 'The Cellar', form: 'orphan', img: 'assets/avatars/orphan.webp', line: 'Ten strangers, one locked door, and a man who only looks after himself.', ready: true, preview: true },
  cleo: { id: 'cleo', name: 'Cleo', place: 'The Quota Black Market', form: 'cleo', img: 'assets/portraits/cleoHood.jpg', line: 'White hood up, one nervous brother, and a market where nobody asks who you are.', ready: true, preview: true },
  therma: { id: 'therma', name: 'Therma', place: 'Eight years prior', form: 'therma', img: 'assets/avatars/therma.webp', line: 'A young therapist, and a city that won\'t calm down.', ready: true, preview: true },
  seraphina: { id: 'seraphina', name: 'Seraphina', place: 'The Square, Ashford', form: 'seraphina_artist', img: 'assets/portraits/seraphinaYoung.jpg', line: 'Two friends, one shared wall, and paint on everything. This is where the story begins.', ready: true, first: true },
  phattra: { id: 'phattra', name: 'Phattra', place: 'The West Side', form: 'phattra_protege', img: 'assets/avatars/phattra.webp', line: 'Cleo sends her protégée into a tomb a rival city left behind. Something still guards it.',
    recommendedLevel: 3, syncCap: 3, difficultyWarning: 'intermediate_hard' }
};
// Level sync (levelSync.js), optional on any card: `syncCap` = the highest Story level that counts in there (none given = 3,
// null = no cap), `recommendedLevel` = what its fights are built for (words only), `difficultyWarning`.
export const WARNINGS = { intermediate_hard: { tag: 'HARD START', text: 'Hard start. Easier after another origin, but you can walk in now and leave whenever you like.' } };
// Later missions of the main story (v2.85). Same shape as an origin, but they open no commander and are never your origin.
// Return to Aethel: `preview` = testers only until Justin has played it and opens it.
export const CHAPTERS = {
  aethelReturn: { id: 'aethelReturn', name: 'Return to Aethel', place: 'Aethel, years later', img: 'assets/sprites/' + SEARCH_PARTY.lead + '.png', sprite: true, line: 'Nobody ever rebuilt it. Somebody should look at what is left.', ready: true, preview: true, chapter: true },
  level5: { id: 'level5', name: 'Level 5', place: 'The Old Tram Stop, Northeast', img: 'assets/avatars/orphan.webp', line: 'They all made it back. Tonight they celebrate.', ready: true, preview: true, chapter: true },   // v2.88 Kael and Orphan Man (levelFive.js)
  kaelWalk: { id: 'kaelWalk', name: 'Kael\'s Walk', place: 'The Lane, Northeast', img: 'assets/avatars/kael.webp', line: 'One call. One lane. Somebody is singing at the end of it.', ready: true, preview: true, chapter: true },   // v2.145 the same night, his side
  seraRoad: { id: 'seraRoad', name: 'The Road Northeast', place: 'The toll bridge, then the woods', img: 'assets/avatars/seraphina.webp', line: 'Seraphina and Lucien leave Ashford. Somebody put a gate on the bridge.', ready: true, preview: true, chapter: true },   // v2.177 (seraRoad.js)
  rafiRoad: { id: 'rafiRoad', name: 'A Calm Voice', place: 'The forest road, near Therma City', img: 'assets/avatars/seraphina.webp', line: 'Somebody up the road is telling four bandits to breathe. It is not going well.', ready: true, preview: true, chapter: true },   // v2.183 (rafiRoad.js)
  southJob: { id: 'southJob', name: 'S Class', place: 'The old ironworks, the South', img: 'assets/avatars/seraphina.webp', line: 'Therma can’t think of a better supporting cast for Kwame than Sera and Lucy. Lucy: “Me?”', ready: true, preview: true, chapter: true },   // v2.238 (southFactory.js)
  southCheer: { id: 'southCheer', name: 'The Whole Town Is Out', place: 'Outside the ironworks, the South', img: 'assets/avatars/seraphina.webp', line: 'Right after S Class: the town has heard, and it is waiting at the door to celebrate.', ready: true, preview: true, chapter: true },   // v2.239 (southCheer.js)
  beakHunt: { id: 'beakHunt', name: 'The Night Walk', place: 'The South, after dark', img: 'assets/avatars/seraphina.webp', line: 'Seraphina hunts London Beak. By day nobody knows where he goes.', ready: true, preview: true, chapter: true },   // v2.147 (beakHunt.js)
  pressDay: { id: 'pressDay', name: 'Seraphina the Great', place: 'Civic Hall, Therma City', img: 'assets/avatars/seraphina.webp', line: 'Only the ending of The Night Walk: Therma holds a press conference, and Lucien takes the mic.', ready: true, preview: true, chapter: true },   // v2.183 the same scenes as the end of beakHunt (pressStory.js)
  valenWar: { id: 'valenWar', name: 'Therma vs. Valen', place: 'Crimsonburg', img: 'assets/avatars/therma.webp', line: 'A city where no tech works, and a king who has been fighting for five hundred years and never lost.', ready: true, preview: true, chapter: true },   // v2.208 prototype (valenFight.js)
  cleoCarpet: { id: 'cleoCarpet', name: 'The Carpet', place: 'The Quota Black Market', img: 'assets/portraits/cleoHood.jpg', line: 'One wagon, a stack of carpets, one nervous brother. One of the carpets has complaints.', ready: true, preview: true, chapter: true },   // v2.148 kept aside
  highScore: { id: 'highScore', name: 'The High Score', place: 'Off Hours, the Outskirts', img: 'assets/avatars/phattra.webp', line: 'Phattra, a quiet bar, and a score nobody has touched in a year.', ready: true, preview: true, chapter: true }   // v2.179 (offHours.js)
};
export const storyCard = (id) => ORIGINS[id] || CHAPTERS[id] || null;
// `ready` = built, `preview` = built but only testers may play it until Justin opens it (v2.72: Kael's harbor is public).
export const originOpen = (id, tester = false) => { const o = storyCard(id); return !!(o && o.ready && (tester || !o.preview)); };
export const originList = () => ORIGIN_IDS.map((id) => ORIGINS[id]).sort((a, b) => !!b.first - !!a.first);   // `first` = where a new game starts

// v2.189 Justin's intro of Seaperiar: she slams down on the boardwalk, right before her fight. `fill` = a tall 9:16 movie.
export const SEA_INTRO = { k: 'video', id: 'sea-intro', src: 'assets/cutscenes/seaperiar_intro.mp4', poster: 'assets/cutscenes/seaperiar_intro.jpg', fill: true, past: 'won:serpent' };

export const MISSIONS = {
  seraphina: SQUARE_MISSION,   // v2.136 The Square: every word of it is in squareStory.js
  kael: {
    id: 'kael', zone: 'aethel', name: 'Aethel Harbor', base: 'kael', party: ['kaelYoung'], recruit: 'kaelYoung',   // joins your capsules once this is finished
    coda: 'Years later, an Enforcer carries a baton shaped like a boy\'s stick. “It warned him every day,” he says. “Nobody ever asks why.”',
    // Justin's painting of the burning harbor, full screen. The blast itself is in the closing video, so it comes right after that.
    after: { src: 'assets/ink/aethel-falls.webp', text: 'The night Aethel fell' },
    steps: [
      { k: 'scene', id: 'kael-arrive' },
      { k: 'talk', npc: 'orin', scene: 'kael-orin', goal: 'Find Orin near the bridge' },
      { k: 'talk', npc: 'clerk', scene: 'kael-clerk', goal: 'Ask the Quota clerk who the collectors are here for' },
      { k: 'battle', fight: 'quay', goal: 'Stop the collectors on the quay' },
      { k: 'scene', id: 'kael-bell' },
      // Justin's beat: the town goes dark, Orin runs for the wheelhouse, you run after him. `route` = cells he runs through,
      // `shouts` = [route index, who, line]. Out of `time` (seconds) = you lost him, the chase starts over.
      { k: 'chase', id: 'kael-chase', runner: 'orin', scale: 0.95, time: 55, goal: 'Catch up with Orin!', start: [14, 13],
        route: [[14, 10], [8, 12], [3, 12], [3, 7], [8, 6], [16, 6], [18, 10], [14, 15], [18, 12], [21, 10], [25, 11], [29, 14], [31, 11], [27, 9]],
        shouts: [[1, 'KAEL', 'Orin! Where are you going?'], [3, 'ORIN', 'I can still make it!'], [5, 'KAEL', 'Make WHAT? Talk to me!'], [7, 'ORIN', 'I was going to tell you!'], [9, 'KAEL', 'The wheelhouse? Orin, wait!'], [11, 'ORIN', 'The bell! I just have to ring the bell!']] },
      { k: 'scene', id: 'kael-wheel' },
      // Justin's lore: the Enforcer baton is modelled on the stick Orin always played with. Kael finds it in the ruins in
      // the closing video now (Justin, 2026-12-22), so this earlier version stays off.
      { k: 'scene', id: 'kael-stick', off: true },
      { k: 'talk', npc: 'stoker', scene: 'kael-stoker', goal: 'Get help from the stoker' },
      { k: 'battle', fight: 'wheel', goal: 'Hold the wheel court' },
      { k: 'scene', id: 'kael-end' },
      // Justin's closing movie (43 s, v2.119). To swap: save it as H.264 720p under a NEW file name (phones cache the old
      // one), add a still .jpg, change these two paths. Any length works, SKIP is always there. The still shows while the
      // movie loads, so keep it the first picture: anything later gives the ending away.
      { k: 'video', id: 'kael-video', src: 'assets/cutscenes/kael_prologue_end4.mp4', poster: 'assets/cutscenes/kael_prologue_end4.jpg' }
    ]
  },
  orphan: {
    id: 'orphan', zone: 'cellar', name: 'The Cellar', base: 'orphan', party: [],
    coda: '“When this comes off my wrist, I\'m gone,” he tells them. The next morning he is still there.',
    steps: [
      { k: 'scene', id: 'cell-arrive' },
      { k: 'talk', npc: 'kira', scene: 'cell-kira', goal: 'Talk to the girl by the cots' },
      { k: 'gather', npcs: { bram: 'cell-bram', talia: 'cell-talia', ezra: 'cell-ezra', jude: 'cell-jude' }, goal: 'Find out who else is locked in here' },
      { k: 'talk', npc: 'orphanMan', scene: 'cell-choice', goal: 'Talk to the man in the corner' },
      { k: 'battle', fight: 'breakout', goal: 'Take the key from the Enforcers at the door' },
      { k: 'scene', id: 'cell-end' }
    ]
  },
  // Justin (2026-12-23): back to Aethel for clues; the ground shakes and falls away under you; you run; then the serpent
  // comes up "and it's either you or him". Who goes = searchParty.js. What the clues mean and why the serpent is there stay
  // out of the text on purpose.
  aethelReturn: {
    id: 'aethelReturn', zone: 'aethelRuins', name: 'Return to Aethel', base: SEARCH_PARTY.xp, party: SEARCH_PARTY.walk, chapter: true,
    coda: 'A child\'s watch that nothing could break. Somebody wanted it badly. Now somebody knows it\'s gone.',
    steps: [
      { k: 'scene', id: 'ret-arrive' },
      { k: 'search', spots: { clue1: 'ret-clue1', clue2: 'ret-clue2', clue3: 'ret-clue3' }, goal: 'Search the ruins for clues' },
      { k: 'spot', spot: 'clue4', scene: 'ret-last', goal: 'Look under the broken wheel' },
      { k: 'flee', id: 'ret-run', goal: 'RUN! Back to the boat!', shouts: [[36, 'lead', 'Don\'t stop! Don\'t look back!'], [29, 'second', 'The bridge is going!'], [19, 'third', 'Around the crack! Left side!'], [9, 'lead', 'The pier! Get on the pier!']] },
      { k: 'scene', id: 'ret-serpent', card: { src: 'assets/ink/card-serpent.webp', text: 'The Harbor Serpent' } },
      SEA_INTRO,
      { k: 'battle', fight: 'serpent', auto: true, goal: 'Face the serpent' },
      { k: 'scene', id: 'ret-end' }
    ]
  },
  cleo: COLD_MISSION,   // v2.148 Cleo walks into the Black Market with her hood up (coldStory.js)
  cleoCarpet: WAGON_MISSION,   // v2.146 the first version, rolled up in a carpet: kept aside (wagonStory.js)
  therma: THERMA_MISSION,   // v2.191 only the opening so far (thermaStory.js)
  level5: LEVEL5_MISSION,
  kaelWalk: KAEL_WALK_MISSION,
  beakHunt: HUNT_MISSION,
  valenWar: VALEN_MISSION,   // v2.208
  pressDay: PRESS_MISSION,
  seraRoad: ROAD_MISSION,
  rafiRoad: RAFI_MISSION,
  southJob: JOB_MISSION,
  southCheer: CHEER_MISSION,
  highScore: HIGH_SCORE_MISSION
};
const laid = (s, has) => s.spots.filter((t) => has('trap:' + t));

const stepDone = (s, has) => (s.past && has(s.past)) || (s.k === 'scene' || s.k === 'stills' || s.k === 'video' || s.k === 'chase' || s.k === 'flee' || s.k === 'steps' || s.k === 'call' || s.k === 'walk' || s.k === 'dash' || s.k === 'gallery' ? has('seen:' + s.id) : s.k === 'talk' || s.k === 'spot' ? has('seen:' + s.scene) : s.k === 'gather' || s.k === 'search' ? Object.values(s.npcs || s.spots).every((q) => has('seen:' + q))
  : s.k === 'traps' ? laid(s, has).length >= s.n : s.k === 'code' ? has('code:' + s.spot) : s.k === 'battle' ? has('won:' + s.fight) : true);

// One running prologue. `save` = createCampaignSave.
export function createMission(id, save) {
  const def = MISSIONS[id]; if (!def) return null;
  const has = (f) => save.has(id, f), steps = def.steps.filter((s) => !s.off);
  // Where the story stands: the last place a step up to the current one has moved it to.
  const place = () => { let z = def.zone; for (const s of steps) { if (s.zone) z = s.zone; if (!stepDone(s, has)) break; } return CAMPAIGN_ZONES[z]; };
  const m = {
    id, def, name: def.name, base: def.base, get party() { return place().alone ? [] : place().party || (!def.partyFrom || has(def.partyFrom) ? def.party : []); }, save: save.adapter(id, () => place().id), has,
    zone: () => zoneView(place(), has),
    sig: () => id + ':' + ((save.data.prologues[id] || { flags: [] }).flags.length),
    step: () => steps.find((s) => !stepDone(s, has)) || null,
    // Films of the next few steps, to load them before they are needed.
    ahead: () => { const i = steps.indexOf(m.step()); return i < 0 ? [] : steps.slice(i, i + 4).filter((s) => s.k === 'stills').flatMap((s) => s.shots); },
    get finished() { return !m.step(); },
    set: (flag) => save.set(id, flag),
    // Objective line + where it points (cell centre), or null while a scene is about to play.
    goal() {
      const s = m.step(); if (!s || !s.goal) return null;
      const z = m.zone(), base = place(), at = (e, half) => (e ? { x: e.x + (half ? 0.5 : 0), z: e.z + (half ? 0.5 : 0) } : null);
      let where = null, text = s.goal;
      if (s.k === 'talk') where = [at(z.npcs.find((n) => n.id === s.npc), true)];
      if (s.k === 'gather') { const left = Object.keys(s.npcs).filter((n) => !has('seen:' + s.npcs[n])), all = Object.keys(s.npcs).length; where = left.map((n) => at(z.npcs.find((q) => q.id === n), true)); text += ' ' + (all - left.length) + '/' + all; }
      if (s.k === 'search') { const all = Object.keys(s.spots), left = all.filter((n) => !has('seen:' + s.spots[n])); where = left.map((n) => at(z.spots.find((q) => q.id === n))); text += ' ' + (all.length - left.length) + '/' + all.length; }
      if (s.k === 'traps') { where = s.spots.filter((t) => !has('trap:' + t)).map((t) => at(z.spots.find((q) => q.id === t))); text += ' ' + laid(s, has).length + '/' + s.n; }
      if (s.k === 'flee' && base.sink) where = [{ x: base.sink.to[0] + 0.5, z: base.sink.to[1] + 0.5 }];
      if (s.k === 'walk' || s.k === 'dash') where = [{ x: s.to[0], z: s.to[1] }];
      if (s.k === 'spot' || s.k === 'code' || s.k === 'gallery') where = [at(z.spots.find((q) => q.id === s.spot))];
      if (s.k === 'battle') where = [at(z.encounters.find((e) => e.id === s.fight))];
      return { text, at: (where || []).filter(Boolean) };
    },
    // Scene to play when you talk to this person now, or null (they just chat).
    talk(npc) {
      const s = m.step(); if (!s) return null;
      if (s.k === 'talk' && s.npc === npc) return s.scene;
      if (s.k === 'gather' && s.npcs[npc] && !has('seen:' + s.npcs[npc])) return s.npcs[npc];
      return null;
    },
    // What using this spot does now: { scene } | { code, hint } | { trap, lay, left } | { gallery } | null.
    use(spot) {
      const tr = steps.find((q) => q.k === 'traps'), id = spot.replace(/-up$/, '');
      if (tr && tr.spots.includes(id) && steps.slice(0, steps.indexOf(tr)).every((q) => stepDone(q, has))) { const lay = spot === id; return { trap: id, lay, left: tr.n - laid(tr, has).length + (lay ? -1 : 1) }; }   // left < 0 = none left to lay
      const s = m.step(); if (s && s.k === 'search' && s.spots[spot] && !has('seen:' + s.spots[spot])) return { scene: s.spots[spot] };
      if (!s || s.spot !== spot) return null;
      if (s.k === 'gallery') return { gallery: s.id };
      return s.k === 'spot' ? { scene: s.scene } : { code: s.code, hint: s.hint };
    },
    trap(spot, lay) { return lay ? m.set('trap:' + spot) : save.unset(id, 'trap:' + spot); },
    solve(spot) { return m.set('code:' + spot); }
  };
  return m;
}
