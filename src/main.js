// Capsule Coliseum — game controller: scene, input, UI, animation sequencing.
import { ADVISORS } from './fieldCommanders.js';
import { terrainHeight, THREE, initSkins, wornSkin, setFoeLooks, foeLook, paintModel, createModel, createModel3D, makeHpBar, buildBoard, buildArena, world, TS, softTexture } from './models.js';
import { ARENAS, ARENA_ORDER, arenaOf } from './arenas.js';
import { lookOf, buildSurroundings } from './arenaLook.js';
import { contactShadowTexture } from './arenaTex.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { createSky } from './skyView.js';
import { distForTile, closeTilePx, framePoints } from './closeCam.js';
import { chooseTap, landing } from './tapPick.js';
import { useBoard, canStillAct, stuckLeft, heard } from './rules.js';
import {
  CONFIG, SIZE, apMaxOf, key, createState, cloneState, unitById, cfgOf, terrainAt, chebyshev, livingUnits,
  performRecall, performBones, raiseRest, reignRest, callable, callerOf, fallenOf, fallenWait, risingNow, wakeBones, isBones, CLASS_INFO, shotStyle, shotPlan, SHOT_STYLES, parriesLeft, parryChance, movedOut, attackedOut, doneFor, actionsLeft, BIG_TURNS, bigTurnsFor, movableTiles, attackTargets, reachable, previewDamage, performMove, performAttack, diveIfHurt, phaseShift, phaseWaits, wantsCleanse, moodHeld, canDive, ultDodged, endTurn, hasUsefulAction, canAttack,
  ROSTER, openTesterUnits, ORIGINAL_TEAM, TEAM_SIZE, abilityOf, abilityTargets, kingNeeds, abilityBlocked, performAbility, abilityDamage, novaDamage, laneTiles, unitAt, tilesOf, covers, isGiant, footprintOf, teamSlots, squadCost, isValidTeam, randomTeam, squadOk, SQUAD_AP,
  ultDef, swapped, rowsOf, doomedBy, inRing, medicPiece, medicOf, treeCut, symbolOf, ultReady, ultUsed, ultTargets, performUlt, sandsVictims, fogged, teamFogged, hiddenNow, inStealth, STEALTH, commanderOfTeam, isFrozen, ultCd, stunned, isProp, stimCost, MARK_MULT, formationAllies,
  wrapOf, knots, bound, downedOf, MONSTER_ULTS, ULT_RULE, mUltArea, heroCaught, hasBoost, monsterUltOf, ultById, mUltReady, mUltUnits, ultPct, mUltPct, mUltLeft, mUltCharged, ultLeft, ultThisTurn, mUltSpent, mUltBlocked, mUltTargets, jetAt, performMonsterUlt, zonesOf, performSnap, fillRage, canSnap, rageFull, furyOf, hasRage, lastCallKills, holdList, panicList, panicFoes, lifeLeft, caughtAlone, arcOptions,
  rewritten, pileOnFoes, pileDamage, matchEl, rewriteArea, rewriteVictims, spotted, ultAreaTiles, ultAreaVictims, waveDamage, penalty, ultMaxSize,
  fieldLeader, inBounds, justIn, overWater, mustLand, tired, hoversAt,
} from './rules.js';
import { performDome, domeBlocked, undomeable } from './rules.js';
import { isHero, personOf, crossDamage } from './heroes.js';
import { createPairPlay } from './pairPlay.js';
import { createRioPlay, paintPoster } from './rioPlay.js';
import { RIO } from './rio.js';
import { mendees, hunterOf, watchLane, laneShot, leavesCover, watchDamage, deadEyeDmg } from './rules.js';
import { DOME, DOMES_CONFIG, DOME_KINDS, isDome, domeAt, domeSpot, domeTiles } from './domes.js';
import { createDomePlay, domeHint, stackText } from './domePlay.js';
import { SAFE, autoPlace, atHome, benchOf, benchSize, benchable, canPlace, inStartZone, inZoneTile, zoneAt, performSub, place, placeTiles, randomBench, subBlocked, subHp, subOptions } from './safeZone.js';
import { createSubsUI } from './subsUI.js';
import { WIN_MODES, readyModes, winModeOf, heldBy } from './objectives.js';
import './quotaMode.js';
import { createQuotaUI } from './quotaUI.js';
import { QUOTA } from './quotaMode.js';
import { createVentLook } from './ventLook.js';
import { createReignLook } from './reignLook.js';
import { rains, rainOn } from './arrowReign.js';
import { VENTS, ventChip, ventAt } from './vents.js';
import { DROPS, DROP_IDS, cityOfFight, cityDrop, owedDrops, rollDrops } from './ultDrops.js';
import { createAuraRing } from './auraRing.js';
import { COMMANDERS, COMMANDER_IDS, ultCooldown, ultUses, CMD, setHeroUlt, setHeroName } from './commanders.js';
import { rivalById, rivalSetup, bossSetup } from './ladderRivals.js';
import { RAGE, ARC, ARC_SHAPES, setArcShape } from './rage.js';
import { createSnapScene, beakSound } from './snapScene.js';
import { createGlassesShot } from './glassesShot.js';
import { HUMANS, HUMAN_UNLOCK, GEAR_ICON, ORPHAN_IDS } from './humansData.js';
import { isDrawn, portraitURL as rivalPortraitURL, fullCanvas as rivalFullCanvas } from './rivalSprites.js';
import { art } from './artStyle.js';
import { initInkSprites, inkThumb, smearGhost, hasSpriteArt, loadSpriteManifest, loadLazySprites, loadLazyArt, spriteLoadsLeft } from './inkSprites.js';
import { applyInkLooks, inkifyTree } from './inkWorld.js';
import { arenaScenery, ARENA_INK } from './inkScenery.js';
import { inkTilesReady } from './inkTiles.js';
import { arenaLife } from './inkLife.js';
import { initInkHud } from './inkHud.js';
import { initCommanderUI } from './commanderUI.js';
import { planAction, boneStep } from './ai.js';
import { autoAction, tilesFor } from './autoPlay.js';
import { createForesight, thinksAhead } from './foresight.js';
import { camping, camped } from './campWatch.js';
import { Fx, tween, sleep, ease } from './fx.js';
import { setPace, pace, gameNow, after, steady } from './pace.js';
import { InkFx, inkOf, splashTier, HEAVY, SHADOWY } from './inkFx.js';
import { QuotaAura, powerOf, auraColor } from './aura.js';
import { sfx, unlock, setLevels, videoSound, voiceSample, audioState, playClip, loadClip, cine as cineSfx, preloadCine, rainChannel } from './audio.js';
import { initUltFinish, FINISH_QUOTES, DEFAULT_QUOTE } from './ultFinish.js';
import { initPolish } from './polish.js';
import { DARK_MAPS, MODES as SKY_MODES } from './dayNight.js';
import { skyPaint } from './inkScenery.js';
import { initMenuPages } from './menuPages.js';
import { readMix, levels, flip, initSoundRows } from './soundMix.js';
import { createTuner, ratioFor, LEVELS, LOWEST, QUALITY_MODES } from './quality.js';
import { initPcControls } from './pcControls.js';
import { initChatter } from './chatter.js';
import { createBarks, pickLine, HARD_HIT } from './barks.js';
import { diveIn } from './serpentTricks.js';
import { createBattleLog } from './battleLog.js';
import { createGamepad, pickDir, DIRV } from './gamepad.js';
import { initWideLayout, isWide, safePx, WIDE_MQ } from './wideLayout.js';
import { portraitEntry, COMMANDER_PORTRAITS } from './commanderPortraits.js';
import { createRain } from './rain.js';
import { playTheme, readyTheme, setMusicNear, musicNear, setMusicEnabled, setMusicVolume, musicEnabled, currentTheme, trackInfo } from './music.js';
import { CARDS_ON, CARDS, RARITY, rewardChoices, randomDeck, grantLevels } from './cards.js';
import { DEMO, DEMO_LOCK, demoOrder } from './demo.js';
import { STAGES, apFor, symbolHpMult, isUnlocked, nextStage } from './ladder.js';
import { createProfile } from './profile.js';
import { initProfiles } from './profiles.js';
import { portraitOf } from './portraits.js';
import { playGallery, galleryOpen, leaveGallery, galleryState } from './galleryUI.js';
import { BEAT, PRIZE } from './gallery.js';
import { SHOTS, parryPrompt, setTiming, setCueSound, forced as forcedTiming, clock as timingClock } from './timing.js';
import { initExplore } from './explore.js';
import { createCampaignSave } from './campaignSave.js';
import { layTraps } from './beakHunt.js';
import { PAINTINGS, withPainting } from './seraRoad.js';
import { SOOTHE } from './rafiRoad.js';
import { FIRE } from './fireTherma.js';
import { MEND } from './artNurse.js';
import { GLASSES, hushOf, fireOf, stillOf } from './glasses.js';
import { HITS, HIT_WORD, shareOf, critKill } from './multiHit.js';
import { createCritShow, stepOf } from './critShow.js';
import { MOOD, LOCKED, SHIELD, shieldSize, shieldTiles, shieldOdds, formOf, moodOf } from './thermaMoods.js';
import { shieldBlocked, performShield, shieldOf } from './rules.js';
import { atOnce, canTurn, performTurn, second, hitCost, halted, cmdHalted } from './rules.js';   // v2.233 Puffy & Ruffy, v2.243 a stopped Quota
import { HALT } from './heroes.js';
import { PAIR } from './sphinxBull.js';
import { STRING, spotOf, stringsOf, endOf } from './stringLoop.js';
import { stringFelt, isBoss, onLeash } from './rules.js';
import { buildString } from './stringLook.js';
import { buildMoodDome, moodTexture, iceOn, iceSpike } from './moodLook.js';
import { createStoryRun } from './storyRun.js';
import { SEA_INTRO, createMission, MISSIONS, ORIGINS, CHAPTERS, originOpen, storyCard } from './campaign.js';
import { initCampaignUI } from './campaignUI.js';
import { PLACE_NAMES } from './placeNames.js';
import { STORY_BATTLES, storyBattle, fixSquad } from './storyBattles.js';
import { isHold, blowCost, holdShield, holdSignal, holdGuard, holdKids, holdFoe, inFormation, HOLD } from './holdGoal.js';
import { createHoldPlay, stageEl } from './holdPlay.js';
import { isEscape } from './escapeGoal.js';
import { createEscapePlay, NAME_COL } from './escapePlay.js';
import { isDodge, dodgeReady, dodgeFoe, stumble } from './dodgeGoal.js';
import { createKnockPlay } from './knockPlay.js';
import { createPhasePlay, callTheDead } from './phasePlay.js';
import { createCaughtPlay } from './caughtPlay.js';
import { createFallPlay } from './fallPlay.js';
import { BATH_DARK } from './homeLook.js';
import { CAMPAIGN_SPEAKERS } from './campaignScenes.js';
import { playStills, stillsOpen, stillsTap, stillsSkip, stillsState, loadShots } from './storyStills.js';
import { SCENE_MUSIC } from './sceneMusic.js';
import { playPhoneCall, callOpen, callNext, skipCall, callState } from './phoneCall.js';
import { playFootsteps, stepsOpen, skipSteps } from './footsteps.js';
import { TELL_NAMES, follows } from './bossTells.js';
import { bossOptions } from './bossTuning.js';
import { FIGHTS, fightLevel } from './storyPassive.js';
import { PROLOGUE_XP, fightSync } from './levelSync.js';
import { forecastAttack, forecastAbility } from './forecast.js';
import { strikeReach, afterWalk, bestSpot } from './moveStrike.js';
import { createBattleSave, dropCost } from './battleSave.js';
import { dayNumber, dailyFight, dailySetup, dailyDice, dailyResult, createDailySave, BOARDS, GAVE_UP } from './daily.js';
import { initDailyUI } from './dailyUI.js';
import { goalText, goalMet, QUICK_GOALS } from './goals.js';
import { bestPlay, noteKo } from './bestPlay.js';
import { initSkillText, moreHTML, shortSkill } from './skillText.js';
import { PRESETS, PRESET_IDS, presetTeam, sameTeam } from './presets.js';
import { initPresetsUI } from './presetsUI.js';
import { initResultExtras } from './resultExtras.js';
import { STREAK_TITLES } from './streak.js';
import { QUICK, isQuickPack, packFight, firstSlots } from './quickQuota.js';
import { VARIANTS, VARIANT_IDS, MODES as STREAK_MODES, rollVariants, inkImage } from './inkTouched.js';
import { dressVariant, tickInk, inkRing, allyRing } from './inkGlow.js';
import { initColiseumUI } from './coliseumUI.js';
import { createPassiveUI } from './passiveUI.js';
import { skinOf, isOutfit } from './skins.js';
import { createCoach } from './coach.js';
import { playStoryVideo, videoOpen, skipVideo } from './storyVideo.js';
import { SPOTS, createTravelMap } from './travelMap.js';
import { showYouAreHere, preloadMap, mapOpen, mapTap } from './worldMap.js';
import { ZONES, placeAt, zoneOf, exitOpen } from './hubZones.js';
import { ROOMS, ROOM_IDS } from './storyRooms.js';
import { readDevMode, setDevMode } from './devMode.js';
import * as PR from './practice.js';
import { initPracticeUI } from './practiceUI.js';
import { FIELD_UNITS } from './fieldCommanders.js';
import { STORY_UNITS } from './storyUnits.js';
import { initMenuLive } from './menuLive.js';
import { createSeeThrough, matsOn, matsOff, setAlpha } from './seeThrough.js';
import { foeFor, fieldOf, KINDS, kindFor, REROLL, canReroll, atGate, rankName, hidesSquad, subsOf, rankIndex, RANKS, LEGEND, DIVS } from './ranked.js';
import { initPrefight } from './prefightUI.js';
import { playstyle, STYLES } from './playstyle.js';
import { rankCardHTML, rankResultHTML, injectRankStyles } from './rankedUI.js';
import { rivalOf, portraitHTML, rivalCardHTML, rivalQuoteHTML, preloadRivals, injectRivalStyles } from './rivals.js';

const VERSION = '2.260.0';
const $ = (id) => document.getElementById(id);
injectRivalStyles(); preloadRivals(); injectRankStyles();
// Dev mode (open the game with ?dev in the URL): every ladder stage is open, and progress,
// cards and settings are saved separately ("dev." keys) so the real save is never touched.
// v2.69 (Justin: "take off the dev mode" without losing the prologues): the switch in ⚙ and the menu turns the cheats
// off or on (devMode.js). TESTER = this browser has used ?dev; testers keep the switch and the unreleased prologues.
let rawStore = null; try { rawStore = localStorage; } catch (e) { /* private mode */ }
// DEMO_ON (v2.86, demo.js) = the demo, or a tester's preview of it: only the demo's characters, its own save, and none of
// the testers' unreleased things. DEV_TOOLS = may use the switch between the three.
const { tester: DEV_TOOLS, dev: DEV, demo: DEMO_ON } = readDevMode(location.search, rawStore, DEMO.on);
const TESTER = DEV_TOOLS && !DEMO_ON;
if (TESTER) openTesterUnits();   // before the profile is read, or it would drop them from a saved team
let ex = null; // exploration hub (explore.js), set up after the renderer exists
const HUB_THEME = { warfield: 'exploreCrimson', blast: 'exploreCrimson', square: 'exploreSquare', khemet: 'exploreKhemet', therma: 'exploreTherma', aethel: 'exploreAethel', cellar: 'exploreCrimson', aethelRuins: 'exploreCrimson', tollbridge: 'exploreRoad', tollStory: 'exploreRoad', pineroad: 'exploreRoad', nightcamp: 'exploreCamp', tramyard: 'exploreParty', tramlane: 'exploreParty', seraHome: 'exploreCrimson', market: 'exploreMarket', marketWagon: 'exploreMarket', marketCold: 'exploreMarket', south: 'exploreSouth', techroom: 'exploreTherma', hideout: 'exploreCrimson', palace: 'exploreKhemet', warroom: 'exploreTherma', roadwar: 'exploreTherma', southHunt: 'exploreSouth', southJob: 'exploreSouth', jobwar: 'exploreTherma', facYard: 'exploreSouth', facDawn: 'exploreParty', southCheer: 'exploreParty', facDock: 'exploreCrimson', facRoofs: 'exploreSouth', facHall: 'exploreCrimson', facFoundry: 'exploreCrimson', pressDay: 'exploreTherma', outskirts: 'exploreOutskirts', bar: 'exploreBar', sushibar: 'exploreBar', sushi: 'exploreBar', barNight: 'exploreBar' };
let callNow = false;   // v2.91 the phone call before Level 5: the low theme instead of the city's music
let stillsTheme;   // v2.139 the music a still picture asks for (null = silence)
const BONE_SOUND = 'assets/audio/skeleton.mp3';
let songPhase = 0;       // the phase of a boss fight whose music is on: the rules are already one further while the scene in between plays
let quietNow = false;   // v2.88 no music at all (Kael's footsteps, the last blow)
const hubTheme = () => (ex.zone.hushed ? null : ex.zone.crimson || ex.zone.dark ? 'exploreCrimson' : HUB_THEME[ex.zone.id] || 'explore');   // hub music per zone (Ashford = 'explore')
let mission = null, missionSquad = null, cg = null;   // v2.64 the story mission being played (campaign.js), its picked squad, its screens
let wildEnc = null; // the wild encounter being fought (exploration mode), else null
let pf = null; // profiles UI (rival/player/monster cards), set up after the menu exists
const stageOpen = (cleared, i) => DEV ? i >= 0 && i < STAGES.length : isUnlocked(cleared, i);

/* ----------------------------- settings ----------------------------- */
const SKEY = 'capsule.settings.v2' + (DEV ? '.dev' : DEMO_ON ? '.demo' : '');
const settings = { difficulty: 'normal', map: 'classic', mode: 'skirmish', stage: 0, cam: 'close', field: {}, squad: 5, win: 'quota', danger: false, pathPreview: true, juice: true, art: 'ink', focusFade: 0.6, fadeFoes: true, chatter: true, voices: true, quality: 'auto', timing: 'standard' };
try { Object.assign(settings, JSON.parse(localStorage.getItem(SKEY) || '{}')); } catch (e) { /* private mode */ }
// v2.70.2 (Justin): Focus fade starts on Medium. Saves still on the old Light default (never moved the slider) move up;
// anyone who moved it keeps their pick (the slider stamps focusSet).
if (!settings.focusSet && settings.focusFade === 0.35) settings.focusFade = 0.6;
// v2.39 art style: 'ink' (Sumi-e HD-2D billboards) or 'classic' (3D models). Fixed for the page load; ?art=classic|ink overrides.
{ const q = new URLSearchParams(location.search).get('art'); if (q === 'ink' || q === 'classic') settings.art = q; }
art.ink = settings.art !== 'classic';
if (art.ink) { applyInkLooks(); document.documentElement.classList.add('ink'); initInkHud(); await loadSpriteManifest(); }   // v2.45: hand-drawn sprites listed in assets/sprites/manifest.json (v2.56: waits only for each main picture; poses stream in)
const oneTapMove = !!window.__e2eOneTapMove;   // older browser tests tap once to move (see tools/lib.mjs)
const saveSettings = () => { try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch (e) { /* ignore */ } };
readMix(settings);
// Every loudness setting to where it is heard. Music nobody can hear is off, so its song isn't loaded either.
let movieOn = false;   // a movie is running, it brings its own music
function applySound() { const l = levels(settings); setLevels(l); setMusicEnabled(!movieOn && l.all > 0 && l.music > 0); setMusicVolume(settings.musicVol); }
// v2.193 it rains where you are: the walkable place, or the board of the fight. Not under movies, stills or the phone call.
const rain = createRain(rainChannel);
function updateRain() { rain.set(movieOn || callNow || stillsTheme !== undefined ? null : ex && ex.active ? ex.zone.theme : started && state ? themeOf(state) : null); }
document.addEventListener('visibilitychange', () => rain.hide(document.hidden));
applySound();
// Menu, every fight outside Story mode ('arena'), or what a city, mission or story fight brings.
function updateMusic() { pickMusic(); updateRain(); }
function pickMusic() {
  if (stillsTheme !== undefined) { playTheme(stillsTheme); return; }
  if (quietNow) { playTheme(null); return; }
  if (callNow) { playTheme('darkTalk'); return; }
  if (ex && ex.active) { const st = mission && mission.step(); playTheme(SCENE_MUSIC[ex.scene] || (st && st.music) || hubTheme()); return; }
  if (!started) { playTheme('menu'); return; }
  const story = match && match.mode === 'mission' && STORY_BATTLES[match.fight], phase = state && state.goal && state.goal.phases && state.goal.phases[Math.min(songPhase, state.goal.phase || 0)];   // v2.208 every phase of a boss fight has its own music
  if (state && state.winner && !(story && story.music && story.goal && story.goal.kind === 'escape')) { playTheme('menu', 3.5); return; }   // a fight you run from keeps its song until you are away
  playTheme(match && match.mode === 'wild' ? (wildEnc && wildEnc.boss ? 'stage5' : 'stage3') : match && match.mode === 'mission' ? ((phase && phase.music) || (story && story.music) || 'stage3') : 'arena');
}
// Browsers only allow sound after a tap, so start music on the first touch anywhere.
document.addEventListener('pointerdown', () => { unlock(); updateMusic(); }, { capture: true });
let store = null; try { store = localStorage; } catch (e) { /* private mode */ }
if ((DEV || DEMO_ON) && store) { const ls = store, pre = DEV ? 'dev.' : 'demo.'; store = { getItem: (k) => ls.getItem(pre + k), setItem: (k, v) => ls.setItem(pre + k, v) }; }
// v2.86: in Story mode (picked in the menu, walking a city, a wild fight, a prologue) you play with who you have earned;
// everywhere else everybody is open. profile.js answers for the mode you are in.
const inStory = () => !(started && (match.mode === 'practice' || match.mode === 'daily')) && (settings.mode === 'story' || !!(ex && ex.active) || !!wildEnc || !!mission);
let runPaid = false, inkGot = [], col = null;   // runPaid: this fight has been counted; inkGot: looks caught in it
let shuffled = Math.floor(Math.random() * 9);   // a mode with little boards deals another one every fight
const daily = createDailySave(store);   // the results of the Daily Fights
let dailyUI = null, pre = null;
const profile = createProfile(store, { unlockAll: DEV, demo: DEMO_ON ? DEMO : null, story: inStory });
const NEW_UNITS = () => [...Object.keys(HUMANS), ...ORPHAN_IDS, ...ROSTER.filter((t) => CONFIG.monsters[t].roster && HUMAN_UNLOCK[t] && HUMAN_UNLOCK[t].stage)];   // announced on the result screen when they can join your Story team
const campaign = createCampaignSave(store);   // v2.64 story campaign: own key, never touches the profile or the city saves
for (const m of Object.values(MISSIONS)) if (m.recruit && campaign.done(m.id)) profile.recruit(m.recruit);   // finished before the capsule existed
const storyRun = createStoryRun(campaign, (id) => !!MISSIONS[id] && originOpen(id, TESTER));
const coach = createCoach({ on: () => campaign.hintsOn, done: (id) => campaign.hintDone(id), finish: (id) => campaign.finishHint(id) });
// What your units wear: their recolour or outfit from the profile. In a story mission the outfits follow the story instead
// (young Kael's clothes are torn from the wheel fight on).
initSkins((id) => {
  if (!mission || !isOutfit(id)) return profile.skinOn(id);
  return Object.values(STORY_BATTLES).some((b) => b.outfits && b.outfits.includes(id) && (mission.has('won:' + b.id) || (match && match.mode === 'mission' && match.fight === b.id)));
});
// Art that only loads when it's needed: big capsules in one of your teams (`more` = someone just picked), outfits you wear.
const withForms = (l) => l.flatMap((t) => [t, ...Object.values((CONFIG.monsters[t] && CONFIG.monsters[t].forms) || {}), ...((CONFIG.monsters[t] && CONFIG.monsters[t].brings) || [])]);   // v2.199 somebody who changes form needs all of their drawings
const myLazyArt = (more = []) => (art.ink ? loadLazyArt([...withForms([...profile.fielded, ...more]), ...(window.__e2eField ? ['kwame', 'sora'] : []), ...profile.skins.filter(isOutfit).map((id) => skinOf(id).art)]) : Promise.resolve());
await myLazyArt();
// v2.62: field versions became a level 5 reward. Whoever was already fielding a commander keeps that one.
if (settings.field) { delete settings.field; saveSettings(); }   // v2.228 the switch THE BACK LINE / THE FIELD is gone

/* ------------------------------ renderer ------------------------------ */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  const el = $('loadErr'); el.style.display = 'flex';
  el.textContent = 'Your browser could not start 3D graphics (WebGL). Try updating Safari/Chrome or turning off Low Power Mode.';
  throw e;
}
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));   // the quality level lowers it, see applyQuality
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
initInkSprites({ renderer, createModel3D, rivalFullCanvas });
$('scene').appendChild(renderer.domElement);
// v2.33 iPhone Safari stability: switching apps / locking the phone can take the WebGL context away.
// three.js stops drawing while it is lost and re-uploads geometry/textures once it is restored; we rebuild
// the one GPU-only resource (the units' PMREM environment map) and, if the context never comes back, offer a reload.
let glLost = false, glLostTimer = null, ui2 = null, uf = null;
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault(); glLost = true;
  if (ui2) ui2.glNote('restoring');
  clearTimeout(glLostTimer);
  glLostTimer = setTimeout(() => { if (glLost && document.visibilityState === 'visible' && ui2) ui2.glNote('stuck'); }, 4000);
}, false);
renderer.domElement.addEventListener('webglcontextrestored', () => {
  glLost = false; clearTimeout(glLostTimer);
  try { makeUnitEnv(curLook); for (const v of views.values()) polishUnit(v.root); } catch (err) { /* keep playing without reflections */ }
  if (ui2) ui2.glNote(null);
}, false);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !glLost) return;
  clearTimeout(glLostTimer);
  glLostTimer = setTimeout(() => { if (glLost && ui2) ui2.glNote('stuck'); }, 4000);
});

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.5, 300);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
controls.minPolarAngle = 0.35; controls.maxPolarAngle = Math.PI / 2.15; controls.rotateSpeed = 0.7;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
let userMoved = false;
controls.addEventListener('start', () => { userMoved = true; });

const hemi = new THREE.HemisphereLight(0xa9cfff, 0x25301f, 2.0); scene.add(hemi);
const key1 = new THREE.DirectionalLight(0xffe5c2, 3.0);
key1.position.set(-7, 13, 8); key1.castShadow = true;
const lowPower = Math.min(innerWidth, innerHeight) < 520;
key1.shadow.mapSize.set(1024, 1024);   // v2.23: capped at 1024 for iPhone; units also get contact shadows
Object.assign(key1.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); key1.shadow.bias = -0.0004;
scene.add(key1);
const fill = new THREE.PointLight(0x398cff, 30, 24); fill.position.set(4, 5, -5); scene.add(fill);
// v2.23: a shadowless back/rim light per arena (cyan neon in Azurea, ember in Khemet) so pieces separate from the board.
const rim = new THREE.DirectionalLight(0x8fb0ff, 0.6); rim.position.set(8, 6, -9); scene.add(rim);
// Small per-arena environment map, used only by unit materials (metal/gloss highlights). Board materials stay unlit by it.
const pmrem = new THREE.PMREMGenerator(renderer);
let unitEnv = null, curLook = null;
function makeUnitEnv(look) {
  curLook = look;
  const sc = new THREE.Scene(), geo = new THREE.SphereGeometry(10, 16, 8), cols = [];
  const top = new THREE.Color(look.hemi[0]), bot = new THREE.Color(look.hemi[1]), mid = new THREE.Color(look.key[0]);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 10, c = y > 0 ? mid.clone().lerp(top, y) : mid.clone().lerp(bot, Math.min(1, -y * 2)); cols.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  sc.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const panel = (color, x, y, z, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
  panel(new THREE.Color(look.key[0]).multiplyScalar(3), -5, 7, 5, 5);          // the sun/moon
  if (look.rim) panel(new THREE.Color(look.rim[0]).multiplyScalar(2), 6, 3, -6, 4);
  const rt = pmrem.fromScene(sc, 0, 0.1, 30);
  sc.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  if (unitEnv) unitEnv.dispose();
  unitEnv = rt;
}

const seeThru = createSeeThrough();   // v2.47: buildings / obstacles between the camera and a piece fade out
let arena = buildArena(); scene.add(arena.group); seeThru.track(arena.group);
makeUnitEnv(lookOf('coliseum'));
// v2.11: sky, lights, fog and surroundings follow the arena theme and board size. Rebuilt only when they change.
let arenaKey = art.ink ? '' : 'coliseum|8';   // ink: the first applyArena rebuilds with the paper look
const themeOf = (s) => (s && s.theme) || arenaOf(s && s.arena).theme || 'coliseum';
// v2.93 painted sumi-e scenery around the board (inkScenery.js) in place of the plain distant blocks.
function dressArena(theme, size) {
  const s = arenaScenery(theme, size * TS / 2); if (!s) return;
  for (const o of arena.group.children.filter((o) => o.userData.plain)) { arena.group.remove(o); disposeTree(o); }
  const floor = arena.group.children.find((o) => o.isMesh && o.geometry.type === 'CircleGeometry'), D = ARENA_INK[theme];
  if (floor) { floor.renderOrder = -4; if (D.floor !== undefined) floor.material.color.setHex(D.floor); }   // ground first, then the painting, then everything else
  arena.group.add(s); const l = arenaLife(theme, size * TS / 2); if (l) arena.group.add(l);
}
// v2.95 (Justin): the crows around the board take off when somebody uses an ULT.
const scareCrows = () => { const l = arena.group.getObjectByName('inkLife'); if (l && l.userData.scatter) l.userData.scatter(camera); };
function applyArena(theme, size) {
  const k = theme + '|' + size; skyPaint.value.setRGB(1, 1, 1);
  const look = lookOf(theme);
  document.documentElement.style.background = look.bg; document.body.style.background = look.bg;
  if (k === arenaKey) return;
  arenaKey = k;
  scene.remove(arena.group);
  seeThru.clear(arena.group);
  disposeTree(arena.group);
  arena = theme === 'coliseum' ? buildArena(size) : buildSurroundings(theme, size, TS);
  if (art.ink) inkifyTree(arena.group, { convert: false });   // v2.45: outlines only, the arena keeps its colours
  scene.add(arena.group); if (art.ink) dressArena(theme, size);
  seeThru.track(arena.group);
  hemi.color.setHex(look.hemi[0]); hemi.groundColor.setHex(look.hemi[1]); hemi.intensity = look.hemi[2];
  key1.color.setHex(look.key[0]); key1.intensity = look.key[1];
  fill.color.setHex(look.fill[0]); fill.intensity = look.fill[1];
  scene.fog = look.fogExp ? new THREE.FogExp2(look.fogExp[0], look.fogExp[1] * Math.min(1, 12 / size) * ((art.ink && ARENA_INK[theme] && ARENA_INK[theme].thin) || 1)) : look.fog ? new THREE.Fog(look.fog[0], look.fog[1] + size, look.fog[2] + size * 2) : null;
  rim.color.setHex(look.rim ? look.rim[0] : 0x8fb0ff); rim.intensity = look.rim ? look.rim[1] : 0.6;
  fill.position.set(look.fillY !== undefined ? 0 : 4, look.fillY !== undefined ? look.fillY : 5, look.fillY !== undefined ? 0 : -5); fill.distance = size * TS * 1.3 + 8;
  makeUnitEnv(look);
  const ext = size * TS / 2 + 1.2;
  Object.assign(key1.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, far: 80 }); key1.shadow.camera.updateProjectionMatrix();
  const kk = Math.max(1, size / 8); key1.position.set(-7 * kk, 13 * kk, 8 * kk);
}
// v2.147 the same place after dark (a story fight with `night: true`): cold moonlight, the lamps stay warm.
function nightfall() {
  hemi.color.setHex(0x8ea2d0); hemi.intensity *= 0.62; key1.color.setHex(0xa8bcf0); key1.intensity *= 0.62; rim.color.setHex(0x7fa0ff); rim.intensity = 1;
  if (scene.fog) scene.fog.color.setHex(0x161b28);
  document.documentElement.style.background = document.body.style.background = 'linear-gradient(180deg,#0a0d15 0%,#1e2536 46%,#12151d 100%)';
  skyPaint.value.setRGB(0.5, 0.56, 0.84);
  arenaKey = '';   // the next board puts its own light back
}
const boardHolder = new THREE.Group(); scene.add(boardHolder);
const overlayGroup = new THREE.Group(); scene.add(overlayGroup);
const zoneGroup = new THREE.Group(); scene.add(zoneGroup);   // monster-ULT zones (Sanctuary Grove, Maelstrom)
const unitGroup = new THREE.Group(); scene.add(unitGroup);
const fx = new Fx(scene); fx.ink = false;   // v2.45: glowing effects on the dark twilight scene
// v2.93 sumi-e splashes on top (Justin): ink style only, off with Impact effects. The drawings load after the menu is up.
if (art.ink) { fx.brush = new InkFx(scene); fx.brush.on = settings.juice !== false; setTimeout(() => fx.brush.load(), 600); }
// v2.96 the Quota aura (aura.js): the resting glow is set every frame by syncAuras, power-ups go through powerUp / powerRelease
const aura = art.ink ? new QuotaAura(scene, { calm: fx.reduced }) : null;
if (aura) { aura.on = settings.juice !== false; setTimeout(() => aura.load(), 900); }
// a piece's own ink (its commander, its type, else its element)
const inkFor = (u) => inkOf(u.cmd || u.type, elemColor(u.type));
const wets = (u) => CONFIG.monsters[u.type].element === 'Water';

const mkRing = (inner, outer, color) => {
  const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 5; scene.add(m); return m;
};
const selRing = mkRing(0.5, 0.6, 0xffe08a);
const tgtRing = mkRing(0.52, 0.64, 0xff4d6a);
if (art.ink) {
  // ink: the selection ring is a normal-blended wash (additive light vanishes on paper); the target gets a vermilion reticle
  selRing.material.blending = THREE.NormalBlending; selRing.material.opacity = 0.85;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 44, 0.25, Math.PI * 2 - 0.1); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 24, 0, 7); g.stroke(); g.lineWidth = 7;
  for (const [a, b, cc, d] of [[64, 4, 64, 30], [64, 98, 64, 124], [4, 64, 30, 64], [98, 64, 124, 64]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(cc, d); g.stroke(); }
  tgtRing.geometry.dispose(); tgtRing.geometry = new THREE.PlaneGeometry(1.45, 1.45);
  tgtRing.material.map = new THREE.CanvasTexture(c); tgtRing.material.color.setHex(0xe8361a); tgtRing.material.blending = THREE.NormalBlending; tgtRing.material.toneMapped = false;
}
// v2.33: a red "KO" tag floats over a target the picked attack will defeat.
let koTarget = null;
const koMark = (() => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#e8213f'; g.shadowColor = '#ff2a4a'; g.shadowBlur = 12; g.beginPath(); g.roundRect ? g.roundRect(14, 10, 100, 44, 12) : g.rect(14, 10, 100, 44); g.fill();
  g.shadowBlur = 0; g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
  g.fillStyle = '#fff'; g.font = '900 32px system-ui,-apple-system,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KO', 64, 33);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false }));
  sp.scale.set(0.9, 0.45, 1); sp.renderOrder = 21; sp.visible = false; scene.add(sp); return sp;
})();
// soft additive glow disc under the active unit (follows the selection ring)
const selGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), new THREE.MeshBasicMaterial({ map: softTexture(), color: 0xffe08a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
selGlow.rotation.x = -Math.PI / 2; selGlow.visible = false; selGlow.renderOrder = 4; scene.add(selGlow);

/* ------------------------------ game state ------------------------------ */
let state = createState({ map: 'classic', seed: 1 });
let titleLive = false, idleKey = '';   // v2.34: title menu with the live arena behind it
const hero = { top: 0, end: 0 };   // portrait title: the clear gap under the logo where the arena shows
function paintHero() {   // also after every menu change: the gap (.mGap) takes whatever the open menu page leaves free
  const m = document.getElementById('menu'), sh = m && m.querySelector('.sheet'), gap = m && m.querySelector('.mpg:not(.hidden) .mGap');
  if (!sh || !gap || !gap.offsetHeight) return;
  const r = sh.getBoundingClientRect(), g = gap.getBoundingClientRect(), top = g.top - r.top + sh.scrollTop;
  sh.style.setProperty('--heroEnd', Math.round(top + g.height - 8) + 'px');
  hero.top = Math.max(0, r.top + top - 30); hero.end = r.top + top + g.height;
}
const pages = initMenuPages({ sfx, onPage: () => menuFramed() });
// The menu's page or content changed: the arena behind it moves into the new gap.
let heroKey = '';
function menuFramed() {
  if (!titleLive) return;
  paintHero(); const k = Math.round(hero.top / 6) + '|' + Math.round(hero.end / 6); if (k === heroKey) return;
  heroKey = k; applyViewOffset(); if (!userMoved) fitCamera(true);
}
let started = false, menuOpen = true, busy = false, runToken = 0;
let sel = null, insp = null, target = null, ringId = null, ringColor = 0xffe08a;
let cu = null, ultMode = null, ultAnnounced = {};   // commander UI, 'row' while picking a Sands row, ULT-ready log once per team
let aim = null, aimPick = null, aimTwo = false;   // ability targeting: unit id, and the tile picked (tap again to confirm)
let undoStack = [], autoEnd = null, confirmEnd = null, confirmQuit = null;
const views = new Map(), hitboxes = [];
let board = null, overlays = new Map(), moveMap = new Map();
const focusGoal = new THREE.Vector3();
const U = (id) => (id ? unitById(state, id) : null);
const elemColor = (type) => CONFIG.elements[CONFIG.monsters[type].element].color;
const isGear = (type) => !!CONFIG.elements[CONFIG.monsters[type].element].gear;   // Neutral humans: cog, not an element
const elemLabel = (el) => (CONFIG.elements[el] && CONFIG.elements[el].gear ? GEAR_ICON + ' ' : '') + el;
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

/* ------------------------------ overlays ------------------------------ */
function tileTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  if (art.ink) return inkTileTexture(c);
  const g = c.getContext('2d');
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  g.fillStyle = 'rgba(255,255,255,.34)'; rr(8, 8, 112, 112, 16); g.fill();
  g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 7; rr(8, 8, 112, 112, 16); g.stroke();
  return new THREE.CanvasTexture(c);
}
// v2.46 ink overlays (Justin's paint-style spec): a translucent wash inside a dry-brush frame, tinted by OV_INK
// (indigo move, vermilion attack / danger), bright enough to read on the warm charcoal night scene.
function inkTileTexture(c) {
  const g = c.getContext('2d'); let sd = 5; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  const jit = (pts, j) => pts.map(([x, y]) => [x + (rnd() - 0.5) * j, y + (rnd() - 0.5) * j]);
  const poly = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  g.fillStyle = 'rgba(255,255,255,.5)'; poly(jit([[12, 12], [64, 9], [116, 12], [119, 64], [116, 116], [64, 119], [12, 116], [9, 64]], 6)); g.fill();
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let pass = 0; pass < 3; pass++) {   // three loose brush passes = uneven ink density along the frame
    g.strokeStyle = 'rgba(255,255,255,' + [1, 0.65, 0.5][pass] + ')'; g.lineWidth = [8, 4.5, 2.5][pass];
    const o = 13 + pass * 1.5; poly(jit([[o, o], [128 - o, o], [128 - o, 128 - o], [o, 128 - o]], 5)); g.stroke();
  }
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(8 + rnd() * 112, rnd() < 0.5 ? 7 + rnd() * 6 : 115 + rnd() * 6, 1 + rnd() * 2, 0, 7); g.fill(); }
  return new THREE.CanvasTexture(c);
}
const OV_INK = { danger: 0xff3a1c, movePick: 0x9fb4ff, move: 0x4a68ff, attack: 0xff4a1e, strike: 0xff4a1e, threat: 0xff8a2a, threatMove: 0xe8661a, special: 0xb45cff, ability: 0xffc23a, abilityPick: 0xfff0b0, charge: 0xff2a10, watch: 0xffa01e };
const OV_COLOR = { danger: 0xff2a3a, movePick: 0x8ff4ff, move: 0x2d9bff, attack: 0xff3355, strike: 0xff3355, threat: 0xffa21f, threatMove: 0xff7a1a, special: 0xe33dff, ability: 0xffc23a, abilityPick: 0xfff3b0, charge: 0xff2a1a, watch: 0xffb03a };
let tileTex = null;
function buildOverlays() {
  overlayGroup.clear(); overlays = new Map();
  tileTex = tileTex || tileTexture();
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(TS - 0.1, TS - 0.1), new THREE.MeshBasicMaterial({ map: tileTex, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
    const p = world(x, z); m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y + 0.07, p.z); m.visible = false; m.renderOrder = 3;
    m.userData = { mode: null }; overlayGroup.add(m); overlays.set(key(x, z), m);
  }
}
function setOverlays(map) {
  for (const [k, m] of overlays) {
    const mode = map.get(k);
    m.visible = !!mode; m.userData.mode = mode || null;
    if (mode) { m.material.color.setHex(art.ink && mode === 'move' && arenaKey.startsWith('azurea') ? 0x9fe8ff : (art.ink ? OV_INK : OV_COLOR)[mode]);   // blue on blue roofs doesn't read, so pale there
    m.material.opacity = mode === 'special' || mode === 'abilityPick' ? 0.95 : mode === 'strike' ? 0.34 : 0.6; }
  }
  if (art.ink) inkArrows(map);
}

// Ink move arrows: brushed indigo arrows on the move tiles right next to the selected piece, pointing away from it.
const arrowGroup = new THREE.Group(); scene.add(arrowGroup);
let arrowTex = null;
function inkArrowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(10, 33); g.quadraticCurveTo(30, 30, 44, 32); g.stroke();
  g.beginPath(); g.moveTo(56, 32); g.lineTo(38, 18); g.lineTo(41, 32); g.lineTo(38, 46); g.closePath(); g.fill();
  return new THREE.CanvasTexture(c);
}
function inkArrows(map) {
  for (const a of arrowGroup.children) a.visible = false;
  const u = sel && U(sel); if (!u || isGiant(u)) return;
  let i = 0;
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dz) continue;
    const x = u.x + dx, z = u.z + dz, md = map.get(key(x, z)); if (md !== 'move' && md !== 'movePick') continue;
    let m = arrowGroup.children[i];
    if (!m) {
      arrowTex = arrowTex || inkArrowTexture();
      m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: arrowTex, color: 0x1f35a8, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
      m.renderOrder = 4; arrowGroup.add(m);
    }
    const p = world(x, z); m.position.set(p.x, p.y + 0.09, p.z);
    m.rotation.set(-Math.PI / 2, 0, Math.atan2(-dz, dx)); m.visible = true; i++;
  }
}

/* ------------------------------ status visuals ------------------------------ */
// Shared bubble meshes: Fortify (steel blue), Aegis (gold), Nova charge (pulsing orange ring).
const bubbleGeo = new THREE.SphereGeometry(0.62, 16, 12), chargeGeo = new THREE.TorusGeometry(0.55, 0.05, 6, 28);
const glowMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
const STATUS_MAT = { fortify: glowMat(0x8fb8ff, 0.22), aegis: glowMat(0xffd36b, 0.26), charge: glowMat(0xff8a2a, 0.9), stim: glowMat(0x4fe8ff, 0.2),
  // v2.39 commander statuses (simple bubbles): Architect's Ward, Glasses Off CALM / HYPE, Masterstroke.
  ward: glowMat(0x9fd8ff, 0.24), calm: glowMat(0xb8a8ff, 0.24), hype: glowMat(0xff6aa8, 0.22), masterstroke: glowMat(0xfff4d0, 0.3),
  // v2.41 orphans: Bram's Hold the Line, Jude's Watch Jammer.
  line: glowMat(0xc8a06a, 0.26), jam: glowMat(0xff8a3a, 0.24), leash: glowMat(0x9a5aff, 0.26),
  hush: glowMat(0xb8a8ff, 0.24), fired: glowMat(0xff6aa8, 0.22), still: glowMat(0x8fe6d8, 0.26) };   // v2.194 Therma on the board: calmed / fired up
// v2.19 sprites: Mark Target = red reticle over the target, Shock Baton stun = blue sparks around the head.
const statusTex = {};
function statusSprite(kind) {
  if (!statusTex[kind]) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); g.lineCap = 'round';
    if (kind === 'bounty') paintPoster(g);   // v2.240 Rio's contract
    else if (kind === 'mark') {
      g.strokeStyle = '#ff2a3a'; g.shadowColor = '#ff2a3a'; g.shadowBlur = 10; g.lineWidth = 7;
      g.beginPath(); g.arc(64, 64, 40, 0, 7); g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 17, 0, 7); g.stroke();
      g.lineWidth = 7; for (const [a, b, cc, d] of [[64, 6, 64, 34], [64, 94, 64, 122], [6, 64, 34, 64], [94, 64, 122, 64]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(cc, d); g.stroke(); }
      g.fillStyle = '#ff2a3a'; g.beginPath(); g.arc(64, 64, 5, 0, 7); g.fill();
    } else if (kind === 'halt') {   // v2.243 Seraphina's slam: a watch that has stopped
      g.shadowColor = '#0a1a2a'; g.shadowBlur = 8; g.fillStyle = '#e9f6ff'; g.strokeStyle = '#1f6fae'; g.lineWidth = 9; g.beginPath(); g.arc(64, 70, 44, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#1f6fae'; g.fillRect(55, 6, 18, 16); g.shadowBlur = 0; g.fillStyle = '#d02a3a'; g.fillRect(46, 48, 13, 44); g.fillRect(69, 48, 13, 44);
    } else if (kind === 'spot') {   // v2.33 Spotted: a gold eye
      g.strokeStyle = '#ffd24a'; g.shadowColor = '#ffb21a'; g.shadowBlur = 12; g.lineWidth = 7;
      g.beginPath(); g.moveTo(10, 64); g.quadraticCurveTo(64, 14, 118, 64); g.quadraticCurveTo(64, 114, 10, 64); g.stroke();
      g.fillStyle = '#ffd24a'; g.beginPath(); g.arc(64, 64, 16, 0, 7); g.fill();
      g.fillStyle = '#3a2200'; g.beginPath(); g.arc(64, 64, 6, 0, 7); g.fill();
    } else if (kind === 'wings') {  // Rewrite the Quota: wings
      g.fillStyle = '#f4f8ff'; g.shadowColor = '#bfe6ff'; g.shadowBlur = 12;
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(64, 70); g.quadraticCurveTo(64 + s * 30, 18, 64 + s * 60, 30); g.quadraticCurveTo(64 + s * 44, 52, 64 + s * 52, 64); g.quadraticCurveTo(64 + s * 30, 66, 64, 82); g.fill(); }
    } else if (kind === 'tired') {   // v2.203 worn out from flying: it can't walk this turn
      g.fillStyle = '#cfe0ff'; g.strokeStyle = '#1a2440'; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const [x, y, n] of [[34, 92, 46], [66, 62, 58], [100, 28, 40]]) { g.font = '900 ' + n + 'px sans-serif'; g.lineWidth = 10; g.strokeText('Z', x, y); g.fillText('Z', x, y); }
    } else if (kind === 'land') {   // its last turn over water: an arrow down to a wave
      g.lineJoin = 'round';
      for (const [col, w] of [['#2a1600', 18], ['#ffb43a', 10]]) {
        g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(64, 12); g.lineTo(64, 72); g.moveTo(40, 50); g.lineTo(64, 76); g.lineTo(88, 50); g.stroke();
        g.beginPath(); g.moveTo(14, 104); for (let i = 0; i < 4; i++) g.quadraticCurveTo(26 + i * 25, i % 2 ? 120 : 88, 39 + i * 25, 104); g.stroke();
      }
    } else if (kind.startsWith('el-')) {   // Rewrite the Quota: element shift ring in the new element's colour
      const el = kind.slice(3), col = '#' + CONFIG.elements[el].color.toString(16).padStart(6, '0');
      g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 14; g.lineWidth = 9;
      g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke();
      g.fillStyle = col; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(el === 'Neutral' ? '⚙' : el[0], 64, 66);
    } else {
      g.strokeStyle = '#8fe2ff'; g.shadowColor = '#3fb8ff'; g.shadowBlur = 12; g.lineWidth = 6;
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 2 / 5, x = 64 + Math.cos(a) * 42, y = 64 + Math.sin(a) * 30;
        g.beginPath(); g.moveTo(x - 9, y - 12); g.lineTo(x + 3, y - 1); g.lineTo(x - 4, y + 2); g.lineTo(x + 9, y + 13); g.stroke();
      }
    }
    statusTex[kind] = new THREE.CanvasTexture(c);
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: statusTex[kind], transparent: true, depthTest: false, depthWrite: false }));
  sp.renderOrder = 9;
  if (kind === 'mark') { sp.scale.set(0.95, 0.95, 1); sp.position.y = 0.75; }
  else if (kind === 'spot') { sp.scale.set(0.62, 0.62, 1); sp.position.y = 1.55; }
  else if (kind === 'wings') { sp.scale.set(1.25, 1.25, 1); sp.position.y = 0.72; sp.renderOrder = 3; sp.material.depthTest = true; }
  else if (kind === 'bounty') { sp.material.userData.ghost = true;   /* stays solid while its owner is faded */ sp.scale.set(0.56, 0.56, 1); sp.center.set(1.35, 0.5); sp.position.y = 1.5; }
  else if (kind === 'halt') { sp.scale.set(0.56, 0.56, 1); }
  else if (kind === 'tired') { sp.scale.set(0.6, 0.6, 1); }
  else if (kind === 'land') { sp.scale.set(0.6, 0.6, 1); }
  else if (kind.startsWith('el-')) { sp.scale.set(0.42, 0.42, 1); sp.position.set(0.42, 1.25, 0); }
  else { sp.scale.set(0.95, 0.75, 1); sp.position.y = 1.32; }
  return sp;
}
function syncStatus() {
  for (const u of state.units) {
    const v = views.get(u.id); if (!v) continue;
    v.status = v.status || {};
    // v2.33: Spotted eye, Rewrite the Quota wings + element ring (one key per element so a new shift swaps the ring).
    const extra = u.alive && u.elx ? ['el-' + u.elx.el] : [];
    for (const k of Object.keys(v.status)) if (k.startsWith('el-') && !extra.includes(k) && v.status[k]) { v.root.remove(v.status[k]); v.status[k].material.dispose(); v.status[k] = null; }
    for (const k of ['fortify', 'aegis', 'charge', 'stim', 'mark', 'stun', 'spot', 'wings', 'ward', 'calm', 'hype', 'masterstroke', 'line', 'jam', 'leash', 'hush', 'fired', 'still', 'rime', 'iced', 'tired', 'land', 'bounty', 'halt', ...extra]) {
      const on = u.alive && (k === 'wings' ? !!u.wings : k === 'bounty' ? !!hunterOf(state, u) : k === 'land' ? mustLand(state, u) : k === 'hype' ? !!u.hype : k.startsWith('el-') ? true : !!(u.status && u.status[k]) && !(u.status.iced && (k === 'stun' || k === 'rime')));
      if (on && !v.status[k] && (k === 'mark' || k === 'stun' || k === 'spot' || k === 'wings' || k === 'tired' || k === 'land' || k === 'bounty' || k === 'halt' || k.startsWith('el-'))) { const m = statusSprite(k); m.userData.kind = k; if (k === 'tired' || k === 'land' || k === 'halt') m.position.set(0, (v.ink ? v.ink.h : 1.35) + 0.5, 0); v.root.add(m); v.status[k] = m; continue; }
      if (on && !v.status[k] && (k === 'rime' || k === 'iced')) { const m = iceOn(k, v.ink ? v.ink.h : v.giant ? 2 : 1.5, v.giant ? 1.8 : 1); m.userData.kind = k; v.root.add(m); v.status[k] = m; continue; }
      if (on && !v.status[k]) {
        const m = new THREE.Mesh(k === 'charge' ? chargeGeo : bubbleGeo, STATUS_MAT[k]);
        m.position.y = k === 'charge' ? 0.15 : 0.65; if (k === 'charge') m.rotation.x = Math.PI / 2; if (k === 'aegis') m.scale.setScalar(1.08);
        if (k === 'ward') m.scale.setScalar(1.16); else if (k === 'hype' || k === 'masterstroke') m.scale.setScalar(0.92);
        m.userData.kind = k; v.root.add(m); v.status[k] = m;
      } else if (!on && v.status[k]) { v.root.remove(v.status[k]); if (v.status[k].isSprite) v.status[k].material.dispose(); v.status[k] = null; }
    }
  }
}
// Lanes of charging Nova Cannons, shown to both players.
function chargeLanes() {
  const out = [];
  for (const u of state.units) if (u.alive && u.status && u.status.charge) out.push({ u, lane: laneTiles(u, u.status.charge.dir, SIZE, state.board, state), turns: u.status.charge.turns });
  return out;
}

/* ------------------------------ unit views ------------------------------ */
// World position of a unit standing with its anchor on (x, z): a Colossus is centred on its whole footprint.
function posAt(type, x, z) {
  const p = world(x, z), fp = CONFIG.monsters[type] && CONFIG.monsters[type].footprint;
  if (fp) { p.x += ((fp.cols - 1) / 2) * TS; p.z += ((fp.rows - 1) / 2) * TS; }
  return p;
}
const uPos = (u) => posAt(u.type, u.x, u.z);
// v2.49 / v2.126: is this enemy invisible on screen right now? The rules (hiddenNow) already have a walking piece on its last
// tile, so while pieces walk (view.walk) this measures from where they are DRAWN: a scout that ends its walk next to
// you only appears for the last steps. Anything that shows a piece or an effect at its spot asks this.
const shownAt = (u) => { const v = views.get(u.id); if (!v || !v.walk) return u; const p = v.root.position, q = uPos(u); return { type: u.type, x: u.x + Math.round((p.x - q.x) / TS), z: u.z + Math.round((p.z - q.z) / TS) }; };
function unseen(u) {
  if (placing && u && u.team === 'enemy' && !cfgOf(u).isSymbol) return true;   // you see their line-up when the fight starts
  if (!u || u.team !== 'enemy' || !started || !inStealth(u)) return false;
  const at = shownAt(u);
  return !state.units.some((e) => e.alive && e.team === 'player' && !isProp(e) && chebyshev(shownAt(e), at) <= STEALTH.reveal);
}
const hiddenAt = (u, p) => u.team === 'enemy' && hiddenNow(state, { ...u, x: p.x, z: p.z });   // would this enemy be invisible on that tile?
const fxAll = fx;
const seenAt = (x, z) => { const o = unitAt(state, x, z); return o && unseen(o) ? null : o; };
// Effects or sounds of these pieces: nothing happens while one of them is an enemy you can't see.
const onlySeen = (kit, ...us) => new Proxy(kit, { get: (o, k) => (typeof o[k] !== 'function' ? o[k] : (...a) => (us.some(unseen) ? undefined : o[k](...a))) });
// v2.23: one shared soft contact shadow quad under every piece (grounds them even where the shadow map is soft),
// and the arena's small environment map on unit materials for glossy/metal highlights.
const contactGeo = new THREE.PlaneGeometry(1, 1); contactGeo.rotateX(-Math.PI / 2); contactGeo.userData.shared = true;
const contactMat = new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, opacity: 0.62, depthWrite: false, color: 0x000000 });
contactMat.userData.shared = true;
function polishUnit(root) {
  root.traverse((o) => {
    const m = o.material;
    if (!m || !m.isMeshStandardMaterial || !unitEnv) return;
    if (m.envMap !== unitEnv.texture) { m.envMap = unitEnv.texture; m.envMapIntensity = 0.75; m.needsUpdate = true; }
  });
}
// The Ink-Touched look a piece has on the board: an enemy's own (rolled in newGame), or the one you chose for yours. Never in prologues + chapters.
const variantLook = (u) => (!u || u.cmd || u.adv || match.mode === 'mission' ? '' : u.team === 'enemy' ? u.variant || '' : profile.variantOf(u.base || u.type));
function createView(u) {
  const root = createModel(u.type, u.team, u.cmd || null, u.rival || null, u.adv || null);
  polishUnit(root);
  const fpC = CONFIG.monsters[u.type] && CONFIG.monsters[u.type].footprint;
  if (!root.userData.ink && !isDome(u)) { const cs = new THREE.Mesh(contactGeo, contactMat); cs.scale.set(fpC ? fpC.cols * TS * 0.95 : 1.25, 1, fpC ? fpC.rows * TS * 0.8 : 1.25); cs.position.y = 0.045; cs.renderOrder = 1; root.add(cs); }
  const hp = makeHpBar(u.team, elemColor(u.type), isGear(u.type));
  root.add(hp.sprite);
  const v = { id: u.id, type: u.type, root, body: root.userData.body, spin: root.userData.spin, hp, phase: Math.random() * 6, frac: 1, shown: 1, ghost: 1, dirty: true, facing: 0, giant: isGiant(u) };
  if (u.cmd) { v.cmd = u.cmd; v.glow = leaderOf(u.team).glow; v.cmdAnim = root.userData.cmdAnim; v.aura = root.userData.aura; v.flash = root.userData.flash; v.flashT = 0; hp.sprite.position.y = root.userData.rival && !(rivalById(root.userData.rival) || {}).photo ? (root.userData.ink && isDrawn(rivalById(root.userData.rival)) ? 2.75 : 3.2) : 2.05; }   // a rival billboard looks taller from above
  if (v.giant) { v.turns = fpC.cols === fpC.rows; hp.sprite.position.y = (root.userData.ink ? root.userData.ink.h : CONFIG.monsters[u.type].tall || 2.03) + 0.32; hp.sprite.scale.set(1.5, 0.26, 1); }
  if (root.userData.ink) { v.ink = root.userData.ink; v.sign = 1; hp.sprite.position.y = v.ink.h + (v.ink.entry.y0 || 0) + 0.42; }
  if (root.userData.hit) { root.userData.hit.userData.unitId = u.id; hitboxes.push(root.userData.hit); }
  if (isDome(u)) hp.sprite.visible = !DOMES_CONFIG[u.type].solid;
  unitGroup.add(root); views.set(u.id, v);
  if (variantLook(u)) v.inked = dressVariant(root, variantLook(u), { label: u.team === 'enemy', y: hp.sprite.position.y, scale: v.giant ? 1.7 : 1 });
  if (u.team === 'player' && profile.ringOn && !isProp(u) && match.mode !== 'mission') root.add(allyRing(fpC));
  if (u.face != null) { v.facing = u.face; root.rotation.y = u.face; }   // Glacier Wall blocks face along their wall
  return v;
}
function initialFacing(u) { if (isGiant(u)) return u.team === 'player' ? Math.PI : 0; return u.team === 'player' ? Math.atan2(1, -1) : Math.atan2(-1, 1); }
// v2.199 this piece became somebody else (Therma changes form): the same spot, another model.
function swapView(u) {
  const old = views.get(u.id), f = old ? old.facing : initialFacing(u); dropView(u.id); const v = createView(u);
  v.facing = f; v.root.rotation.y = f; v.root.position.copy(uPos(u)); v.frac = v.shown = v.ghost = u.hp / u.maxHp; v.dirty = true; return v;
}
function syncViews() {
  for (const u of state.units) { const v = views.get(u.id); if (v && u.alive && v.type !== u.type) swapView(u); }   // also after an undo
  if (state.bench || state.domes) for (const id of [...views.keys()]) if (!U(id)) dropView(id);   // gone to the bench, or a dome that was undone
  for (const u of state.units) {
    let v = views.get(u.id); if (!v && u.alive) { v = createView(u); if (state.bench && u.face == null && !isDome(u)) { v.facing = initialFacing(u); v.root.rotation.y = v.facing; } } if (!v) continue;
    if (v.dying && !u.alive && !u.down) continue;   // still falling (a tail): leave them to it
    hush(v); const p = uPos(u);
    v.walk = false; v.root.position.copy(p); v.root.visible = u.alive || u.down > 0; v.root.scale.setScalar(1); v.body.scale.set(1, 1, 1); v.body.position.set(0, 0, 0);
    v.frac = v.shown = v.ghost = u.hp / u.maxHp; v.hp.sprite.visible = !(isDome(u) && DOMES_CONFIG[u.type].solid); v.dirty = true; if (u.down > 0) lieDown(v); else if (v.lying) getUp(v);
  }
}
// Frees the old board's GPU buffers on rebuild (cached obstacle parts are marked shared and kept).
function disposeTree(root) {
  root.traverse((o) => {
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) if (!m.userData.shared) m.dispose();
  });
}
function buildWorld() {
  if (started && settings.juice && state.cmd) for (const t of ['player', 'enemy']) if (state.cmd[t] === 'therma') { const w = wornSkin(leaderOf(t).rival ? leaderOf(t).rival.id : 'therma', t); setTimeout(() => glassesShot.prefetch(w), 2500); }
  // ^ v2.100 Therma's close-up, ready before the first ULT
  if (fx.brush) fx.brush.clear(); if (aura) aura.clear();
  if (state.units.some((u) => isBones(u) || CONFIG.monsters[u.type].recall)) loadClip(BONE_SOUND, 'fx');
  seeThru.clear(boardHolder); if (chat) chat.reset(); voices.reset(); picked.clear(); pair.reset();
  disposeTree(boardHolder); boardHolder.clear(); disposeTree(unitGroup); unitGroup.clear(); views.clear(); hitboxes.length = 0; aim = aimPick = null;
  applyArena(themeOf(state), state.board.length);
  if (state.night) nightfall();   // v2.180 a city fight after dark
  board = buildBoard(state.board, themeOf(state)); boardHolder.add(board.group);
  if (art.ink) inkifyTree(board.group, { convert: false });
  seeThru.track(board.group);
  buildOverlays(); syncZones(true); drawHomes();
  for (const u of state.units) { const v = createView(u); v.facing = initialFacing(u); v.root.rotation.y = v.facing; }
  syncViews(); foeArt();
}
// v2.218 a random foe whose drawings only load when somebody fields them (`foe` in deadKing.js): fetch them, then swap the stand-in piece.
let artDue = null;
function foeArt() {
  const types = new Set([...state.units, ...benchOf(state, 'player'), ...benchOf(state, 'enemy')].filter((u) => CONFIG.monsters[u.type].foe).map((u) => u.type)), here = state; if (!art.ink || !types.size) return;
  loadLazyArt(withForms([...types])).then(() => { if (state && here.units.length && state.units.some((u) => types.has(u.type))) artDue = types; });
}
function lateArt() { if (busy || !artDue) return; for (const u of state.units) { const v = u.alive && artDue.has(u.type) && views.get(u.id); if (v && !v.ink && hasSpriteArt(u.type)) swapView(u); } artDue = null; }
function faceTo(v, from, to, ms = 130) {
  const a0 = v.root.rotation.y; let a1 = Math.atan2(to.x - from.x, to.z - from.z);
  // A Colossus never turns sideways (its body would no longer match its tiles): it faces only forward or back.
  if (v.giant && !v.turns) { const dz = to.z - from.z; a1 = Math.abs(dz) < 0.05 ? v.facing : dz > 0 ? 0 : Math.PI; }
  while (a1 - a0 > Math.PI) a1 -= Math.PI * 2; while (a1 - a0 < -Math.PI) a1 += Math.PI * 2;
  v.facing = a1;
  return tween(ms, (k) => { v.root.rotation.y = a0 + (a1 - a0) * ease.out(k); });
}

/* ------------------------------ camera ------------------------------ */
// Screen space taken by HUD panels, so the board is framed in the free area between them.
function reserves() {
  const r = baseReserves();
  if (birdEye) {   // bird's-eye aiming: frame the board above the ULT panel (and below the top bar), never under it
    const p = $('ultPanel'), b = p && !p.classList.contains('hidden') && p.getBoundingClientRect();
    if (b && b.height && document.body.classList.contains('ultAim') && !isWide() && innerWidth > innerHeight && b.left > innerWidth * 0.4) return { L: 10, R: innerWidth - b.left + 8, T: 62, B: 12 };   // a phone held sideways: the bar is on the right, the board gets the rest
    if (b && b.height && b.top > innerHeight * 0.3 && b.left < innerWidth / 2) r.B = document.body.classList.contains('ultAim') && !isWide() ? innerHeight - b.top + 8 : Math.max(r.B, innerHeight - b.top + 8);
  }
  if (placing) {   // the board moves into what the placement sheet leaves free
    const b = $('plSheet').getBoundingClientRect();
    if (b.width && b.width > innerWidth * 0.7) r.B = innerHeight - b.top + 8; else if (b.width) { r.R = innerWidth - b.left + 8; r.L = Math.min(r.L, 20); }
  }
  if (document.body.classList.contains('prOpen')) {   // v2.69 the practice panel: the board moves into what is left of the screen
    const b = $('prPanel').getBoundingClientRect();
    if (b.width > innerWidth * 0.7) r.B = Math.max(r.B, innerHeight - b.top + 8); else r.R = Math.max(r.R, innerWidth - b.left + 8);
  }
  return r;
}
function baseReserves() {
  const W = innerWidth, H = innerHeight, dockH = $('dock').offsetHeight + 8;
  // v2.33 live title screen: portrait shows the arena in the gap under the logo, landscape left of the menu sheet
  if (titleLive) return W > H || W >= 900 ? { L: 0, R: Math.min(460, W * 0.55), T: 0, B: 0 } : { L: 0, R: 0, T: hero.top, B: Math.max(0, H - hero.end) };
  // v2.35 widescreen/TV: top bar + safe zone on top, a little room at the bottom so the near corner clears the hint
  if (isWide() && closeOn()) { const m = safePx(); return { L: m + 40, R: m + 40, T: m + 66, B: m + 120 }; }   // v2.61 close view: pieces stay clear of the unit card and the dock
  if (isWide()) { const m = safePx(); return { L: 0, R: 0, T: m + 58, B: m + 30 }; }
  if (W > H) return { L: 250, R: Math.min(W * 0.34, 280) + 14, T: 52, B: 10 };
  return { L: 0, R: 0, T: 72, B: dockH + 120 };
}
function applyViewOffset() {
  const r = reserves(), W = innerWidth, H = innerHeight;
  const x = Math.round((r.R - r.L) / 2), y = Math.round((r.B - r.T) / 2);
  viewOff.gx = x; viewOff.gy = y;
  if (viewOff.soft) return;   // into and out of the sky view the picture slides over (slideView), it doesn't jump
  viewOff.x = x; viewOff.y = y; setOffset();
}
const viewOff = { x: 0, y: 0, gx: 0, gy: 0, soft: false };
function setOffset() { const W = innerWidth, H = innerHeight; if (!viewOff.x && !viewOff.y) camera.clearViewOffset(); else camera.setViewOffset(W, H, viewOff.x, viewOff.y, W, H); }
function slideView(dt) {
  if (!viewOff.soft) return;
  const k = 1 - Math.exp(-dt * 7), o = viewOff; o.x += (o.gx - o.x) * k; o.y += (o.gy - o.y) * k;
  if (Math.abs(o.gx - o.x) + Math.abs(o.gy - o.y) < 0.6) { o.x = o.gx; o.y = o.gy; if (camLast !== 'top') o.soft = false; }
  setOffset();
}
// Swing from the current view to another one on a curve around the point looked at (straight lines twisted near the top).
function glideTo(p1, t1, ms) {
  const t0 = controls.target.clone(), a = new THREE.Spherical().setFromVector3(tmpV.copy(camera.position).sub(t0)), b = new THREE.Spherical().setFromVector3(tmpV.copy(p1).sub(t1)), my = ++camTween, off = new THREE.Vector3();
  const turn = Math.atan2(Math.sin(b.theta - a.theta), Math.cos(b.theta - a.theta));
  tween(ms, (k) => {
    if (camEff() !== 'tac' || my !== camTween) return;
    const e = ease.inOut(k); controls.target.lerpVectors(t0, t1, e);
    off.setFromSphericalCoords(a.radius + (b.radius - a.radius) * e, a.phi + (b.phi - a.phi) * e, a.theta + turn * e);
    camera.position.copy(controls.target).add(off);
  });
}
/* --------------------------- close battle camera (v2.61) --------------------------- */
// Justin's mock-up: the board close up with big sprites. The default tactical view shows a bit over 4 tiles across on
// every board size and glides to whatever matters: the piece you pick (widening until its moves and targets fit),
// each enemy action, your squad when your turn starts. It stays put when all of that is already on screen, so
// tiles don't slide away under a finger. One finger / left drag slides the map, two fingers zoom and turn it.
let camGo = null, camPts = null, camZoom = 0, camTween = 0, camKey = '', camGest = null, fitDist = 30;
const closeOn = () => started && camMode === 'close';
const camFree = () => { const r = reserves(); return { l: r.L + 8, t: r.T + 8, w: Math.max(160, innerWidth - r.L - r.R - 16), h: Math.max(140, innerHeight - r.T - r.B - 16) }; };
const closeBase = (free) => Math.min(fitDist, camZoom || distForTile(closeTilePx(free) * (isQuick() ? 0.72 : 1), TS, TAN_TAC, innerHeight));   // a Quick Quota board fits on the screen in one piece
const TAN_TAC = Math.tan(THREE.MathUtils.degToRad(19));
// Tiles ({x, z}) and units (their whole footprint and height) as world points. Hidden enemies never give themselves away.
function camPoints(list) {
  const out = [], h = TS / 2;
  for (const o of list) {
    if (!o || (o.team === 'enemy' && o.stealth && hiddenNow(state, o))) continue;
    for (const t of o.type ? tilesOf(o) : [o]) {
      const p = world(t.x, t.z);
      for (const [a, b] of [[-h, -h], [h, -h], [-h, h], [h, h]]) out.push({ x: p.x + a, y: 0, z: p.z + b });
      if (o.type) { const v = !CONFIG.monsters[o.type] || !CONFIG.monsters[o.type].tall ? null : views.get(o.id); out.push({ x: p.x, y: v && v.ink ? v.ink.h : 2.1, z: p.z }); }   // a towering boss: her head too
    }
  }
  return out;
}
// Glide to show these units / tiles. Returns the ms worth waiting before the action starts (0 = already in view).
function camLook(list, { zoom = true, cap = 1, bias = 0 } = {}) {
  const pts = camPoints(list); if (!pts.length) return 0;
  if (zoom) camPts = { list: list.map((o) => (o.type ? { id: o.id } : { x: o.x, z: o.z })), cap, bias };
  if (!closeOn() || camEff() !== 'tac' || camLast !== 'tac') return 0;
  const off = tmpV.copy(camera.position).sub(controls.target), d = off.length(), sph = new THREE.Spherical().setFromVector3(off), free = camFree();
  const base = zoom ? closeBase(free) : d;
  const g = framePoints(pts, { theta: sph.theta, phi: sph.phi, tanH: TAN_TAC, H: innerHeight, free, base, bias, max: zoom ? Math.max(base, fitDist * cap) : d });
  const seen = pts.every((p) => { tmpV.set(p.x, p.y, p.z).project(camera); const x = (tmpV.x * 0.5 + 0.5) * innerWidth, y = (-tmpV.y * 0.5 + 0.5) * innerHeight; return x >= free.l - 4 && x <= free.l + free.w + 4 && y >= free.t - 4 && y <= free.t + free.h + 4; });
  camTween++;
  if (seen && d <= g.d * 1.3) { camGo = null; return 0; }
  camGo = g; return seen ? 0 : 420;
}
const camSquad = () => isDodge(state) || isQuick() ? camLook(state.units, { cap: 1 }) : isHold(state) ? camLook([...livingUnits(state, 'player'), holdFoe(state)], { cap: 1 }) : camLook(livingUnits(state, 'player').filter((u) => !isProp(u)), { cap: 0.75, bias: 0.9 });
// Turn on the close view (fight start, CAM button, back from the shoulder or bird's-eye view, phone rotated).
function fitClose(animated, az) {
  const free = camFree(), base = closeBase(free), phi = (innerWidth < innerHeight ? 40 : 45) * Math.PI / 180;
  controls.minDistance = Math.min(base, fitDist) * 0.6; controls.maxDistance = Math.max(fitDist * 1.15, base);
  let list = camPts ? camPts.list.map((o) => (o.id ? U(o.id) : o)).filter((o) => o && (!o.type || o.alive)) : [], cap = camPts ? camPts.cap : 1, bias = camPts ? camPts.bias : 0;
  if (!camPoints(list).length) { list = livingUnits(state, 'player'); cap = 0.75; bias = 0.9; }
  if (isQuick()) { list = livingUnits(state); cap = 1; bias = 0; }
  if (isHold(state) && !camPts) { list = [...list, holdFoe(state)]; cap = 1; bias = 0; }   // Level 5: he is always in the picture
  if (!list.length) list = [{ x: (SIZE - 1) / 2, z: (SIZE - 1) / 2 }];
  const g = framePoints(camPoints(list), { theta: az, phi, tanH: TAN_TAC, H: innerHeight, free, base, bias, max: Math.max(base, fitDist * cap) });
  const t1 = new THREE.Vector3(g.x, 0, g.z), p1 = new THREE.Vector3().setFromSpherical(new THREE.Spherical(g.d, phi, az)).add(t1); camTween++;
  camGo = null; focusGoal.set(0, 0, 0);
  if (camEff() !== 'tac') return;
  if (!animated) { camera.position.copy(p1); controls.target.copy(t1); controls.update(); return; }
  glideTo(p1, t1, 850);
}
function closeStep(dt) {
  const T0 = controls.target, off = tmpV.copy(camera.position).sub(T0);
  if (camGo) {
    const k = 1 - Math.exp(-dt * 6), d = off.length(), dx = camGo.x - T0.x, dz = camGo.z - T0.z;
    T0.x += dx * k; T0.z += dz * k; T0.y += -T0.y * k; off.setLength(d + (camGo.d - d) * k);
    if (Math.hypot(dx, dz) < 0.02 && Math.abs(camGo.d - d) < 0.03) camGo = null;
  }
  const h = SIZE * TS / 2; T0.x = THREE.MathUtils.clamp(T0.x, -h, h); T0.z = THREE.MathUtils.clamp(T0.z, -h, h);   // the map can't be dragged off screen
  camera.position.copy(T0).add(off);
}
function camGestures() {
  const on = closeOn() && !menuOpen; if (on === camGest) return; camGest = on;
  controls.enablePan = on; controls.screenSpacePanning = false;
  controls.touches = on ? { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE } : { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  controls.mouseButtons = on ? { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE } : { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
}
// The player moved the map themselves: stop gliding; a zoom becomes the new resting distance until CAM / a new fight.
function camUser(zoomed) {
  if (!closeOn() || camLast !== 'tac') return;
  camGo = null; camTween++;
  if (zoomed) camZoom = camera.position.distanceTo(controls.target);
}
// Called from refreshUI: when the picked piece (or its place, or what it is aiming) changes, show it and its options.
function camFollow(map, act) {
  if (!act) return;
  const s = sel && U(sel), k = s ? [sel, s.x, s.z, aim, state.turnNumber].join() : '';
  if (k === camKey) return;
  camKey = k; if (!s) return;
  const list = isDodge(state) ? [...state.units] : [s];
  for (const [q, m] of map) if (m !== 'danger' && m !== 'charge' && m !== 'watch') { const [x, z] = q.split(',').map(Number); list.push(unitAt(state, x, z) || { x, z }); }
  camLook(list, { bias: 0.6 });
}
// One focus call for every camera: the whole-board view keeps its small nudge (w), the close view frames the units / tiles.
function focusOn(list, w = 0.3) {   // v2.174.1 without a default the MAP camera went to NaN: nothing but fog
  list = list.filter((o) => !(o.type && o.team === 'enemy' && hiddenNow(state, o)));
  if (!list.length) return 0;
  let x = 0, z = 0; for (const o of list) { const p = world(o.x, o.z); x += p.x; z += p.z; }
  focusGoal.set(x / list.length * w, 0, z / list.length * w);
  return camLook(list);
}
function fitCamera(animated) {
  const aspect = innerWidth / innerHeight, portrait = aspect < 1, r = reserves();
  applyViewOffset();
  const az = started && camTheta !== null ? camTheta : (portrait ? 16 : 30) * Math.PI / 180, el = (portrait ? 56 : 50) * Math.PI / 180;
  const half = SIZE * TS / 2 + 0.9, span = 2 * half * (Math.abs(Math.cos(az)) + Math.abs(Math.sin(az)));
  // v2.35: frame for the tactical fov (38), not the fov of the moment: coming back from the shoulder view the fov is
  // still easing down from 54, which used to leave the board framed too close
  const tanH = Math.tan(THREE.MathUtils.degToRad((camEff() === 'tac' ? 38 : camera.fov) / 2));
  const freeW = Math.max(160, innerWidth - r.L - r.R), freeH = Math.max(140, innerHeight - r.T - r.B);
  const needW = span, needH = span * Math.sin(el) + 2.0 * Math.cos(el) + 0.6;
  const d = (titleLive ? 0.86 : isWide() ? 0.92 : 1.02) * Math.max(needW * innerHeight / (2 * tanH * freeW), needH * innerHeight / (2 * tanH * freeH));
  controls.minDistance = d * 0.5; controls.maxDistance = d * 1.25; fitDist = d;
  if (closeOn()) { fitClose(animated, az); return; }
  const goal = new THREE.Vector3(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d);
  focusGoal.set(0, 0, 0);
  if (camEff() !== 'tac') return;   // first-person / top-down place the camera themselves
  if (!animated) { camera.position.copy(goal); controls.target.set(0, 0, 0); controls.update(); return; }
  glideTo(goal, new THREE.Vector3(), 700);
}
/* --------------------------- graphics quality (v2.125, quality.js) --------------------------- */
let tuner = createTuner(), qLevel = -1;
const qualityMode = () => (QUALITY_MODES.includes(settings.quality) ? settings.quality : 'auto');
function applyQuality(force = false) {
  const l = qualityMode() === 'high' ? 0 : qualityMode() === 'low' ? LOWEST : tuner.level;
  if (l === qLevel && !force) return;
  const was = qLevel; qLevel = l;
  const pr = ratioFor(l, devicePixelRatio); if (Math.abs(renderer.getPixelRatio() - pr) > 0.001) renderer.setPixelRatio(pr);
  if (l === was) return;
  key1.castShadow = LEVELS[l].shadow; document.documentElement.classList.toggle('lite', LEVELS[l].lite); paintQuality();
}
// Every picture: AUTO listens to how long the last one took. Not while the computer is thinking or something covers the game.
function stepQuality(raw) {
  if (qualityMode() !== 'auto' || document.hidden || raw > 1 || stillsOpen() || (started && state.turn === 'enemy' && !(ex && ex.active)) || videoOpen() || callOpen() || travel.isOpen()) return;
  tuner.push(raw * 1000, performance.now()); applyQuality();
}
function setQuality(v) { settings.quality = v; saveSettings(); sfx.select(); if (v === 'auto') tuner = createTuner(); applyQuality(); paintQuality(); }
function paintQuality() {
  const m = qualityMode(), a = $('setQual'), seg = $('segQual');
  if (a) { a.textContent = m.toUpperCase(); $('setQualS').textContent = m === 'auto' ? 'Lowers itself when the game runs slow. Now: ' + LEVELS[Math.max(0, qLevel)].name.toLowerCase() : m === 'high' ? 'Always the full picture' : 'Fewer pixels, no shadows. For older computers'; }
  if (seg) for (const b of seg.children) b.classList.toggle('on', b.dataset.v === m);
}
let wasPortrait = innerWidth < innerHeight;
function onResize() {
  applyQuality(true);   // the window may have moved to a screen with another sharpness
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  const portrait = innerWidth < innerHeight;
  applyViewOffset();
  if (closeOn() && portrait === wasPortrait) { const p = camera.position.clone(), t = controls.target.clone(), go = camGo; fitCamera(false); camera.position.copy(p); controls.target.copy(t); camGo = go; }   // e.g. the browser bar sliding away: stay where we are
  else if (!userMoved || portrait !== wasPortrait) fitCamera(false);
  wasPortrait = portrait; layout();
  if (titleLive) { paintHero(); applyViewOffset(); fitCamera(false); }
}
/* --------------------------- camera modes (CAM button) --------------------------- */
// close = near tactical view that follows the action (default, v2.61); tac = the whole board. Not in the cycle: top = the sky view while aiming;
// pov = the view behind one piece. v2.209 (Justin: too clunky for real combat) that one is only for looking around: LOOK AROUND on any piece's card
// (startLook), nothing can be done in it, a tap goes back. The cities keep their own BEHIND camera (settings.hubCam).
const CAM_MODES = ['close', 'tac'], CAM_LABEL = { close: 'CLOSE', tac: 'WHOLE MAP', pov: 'SHOULDER', top: 'TOP-DOWN' };
// v2.61: saves from before the close view had 'tac' as the default, so move them over once
if (settings.hubCam === undefined) settings.hubCam = settings.cam === 'pov' ? 'pov' : 'iso';
if (settings.cam === 'pov') settings.cam = 'close';
if (!settings.camV) { if (settings.cam !== 'pov') settings.cam = 'close'; settings.camV = 2; }
// v2.120: Skirmish opens with Make Your Quota (Justin: "6 v 6 circle mode should be the default"). Older saves move over once, DUEL stays one tap away.
if (!settings.winV) { settings.win = window.__e2eDuel ? '' : 'quota'; settings.winV = 1; }
let camMode = CAM_MODES.includes(settings.cam) ? settings.cam : 'close';
if (window.__e2eCam && camMode === 'close') camMode = window.__e2eCam;   // older browser tests tap tiles all over the board
let birdEye = false;   // set by refreshUI while a ULT / multi-target ability is being aimed (Justin: too cluttered, impossible in first person)
let gaze = null, gazeZ = 1;   // looking around: the unit id the camera stands behind, and how close
const camEff = () => (started && !menuOpen && !(state && state.winner) ? (placing ? 'tac' : gaze ? 'pov' : birdEye ? 'top' : 'tac') : 'tac');
let camLast = 'tac', camLast2 = 'tac', povId = null, povYaw = null, lookYaw = 0, lookPitch = 0, looking = false;
const camDir = new THREE.Vector3(0, -0.6, -0.8).normalize(), camGoal = new THREE.Vector3(), dirGoal = new THREE.Vector3(), povPivot = new THREE.Vector3(), povPrev = new THREE.Vector3();
const POV_PITCH = -0.6;
function cycleCam() {
  camMode = CAM_MODES[(CAM_MODES.indexOf(camMode) + 1) % CAM_MODES.length];
  settings.cam = camMode; saveSettings(); sfx.select();
  userMoved = false;
  camZoom = 0; camTheta = null; if (camLast === 'tac' && camEff() === 'tac') fitCamera(true);
  lookYaw = lookPitch = 0; paintCam();
}
function paintCam() { const b = $('btnView'); if (b) { b.querySelector('small').textContent = { close: 'CLOSE', tac: 'MAP' }[camMode]; b.setAttribute('aria-label', 'Camera: ' + CAM_LABEL[camMode]); } }
const aliveId = (id) => { const u = U(id); return u && u.alive && views.has(id) && !unseen(u) ? u : null; };
const povUnit = () => aliveId(gaze);
const canLook = (u) => !!u && playerCanAct() && !autoOn && views.has(u.id) && u.alive && !unseen(u) && !isProp(u);
function startLook(u) {
  if (!canLook(u)) return;
  if (cu) cu.close(); aim = aimPick = ultMode = target = pendMove = null; if (jumpOpen) setJump(false); refreshUI();
  gaze = u.id; gazeZ = 1; povId = null; let p = $('lookPill');
  if (!p) { p = document.createElement('button'); p.id = 'lookPill'; document.body.appendChild(p); p.addEventListener('click', endLook); }
  p.innerHTML = '<b>' + nm(u) + '</b>' + (gp.on ? 'Right stick looks around · Ⓑ back' : pc.words('Drag to look around · tap to go back')); document.body.classList.add('looking');
}
function endLook() { if (!gaze) return; gaze = null; sfx.deselect(); document.body.classList.remove('looking'); refreshUI(); }
// Hold CAM: the map turns by a quarter and stays that way until CAM is tapped or a new fight starts.
let camTheta = null;
function turnCam(dir = 1) {
  if (!started || menuOpen || camEff() !== 'tac' || camLast !== 'tac') return;
  const home = (innerWidth < innerHeight ? 16 : 30) * Math.PI / 180, q = Math.PI / 2, now = Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
  camTheta = home + (Math.round((now - home) / q) + dir) * q; sfx.select(); fitCamera(true);
}
// The sky view (skyView.js): straight down on the whole board while a ULT is aimed (close view + ability: on the gold tiles).
const sky = createSky(); let skyGoal = null, skyLim = null, skyAt = 0;
function frameSky() {
  applyViewOffset();
  const r = reserves(), W = innerWidth, H = innerHeight, half = SIZE * TS / 2 + 0.7;
  const fitH = Math.max(0.2, (H - r.T - r.B) / H), fitW = Math.max(0.2, (W - r.L - r.R) / W) * (W / H);
  const full = 1.06 * half / (TAN_TAC * Math.min(fitH, fitW)) + 1.5, near = Math.min(full, distForTile(closeTilePx(camFree()), TS, TAN_TAC, H));
  skyLim = { full, near, half: SIZE * TS / 2 }; skyGoal = { x: 0, z: 0, d: full };
  if (ultMode && skyFocus && SIZE > 10) {   // big maps: come closer to whoever was picked
    const d = Math.min(full, full * 8.5 / SIZE), room = skyLim.half * (1 - d / full), p = world(skyFocus.x, skyFocus.z), c = (v) => Math.max(-room, Math.min(room, v));
    skyGoal = { x: c(p.x), z: c(p.z), d };
  }
  if (camMode === 'close' && aim && !ultMode) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const add = (x, z) => { const p = world(x, z); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); };
    for (const [k, m] of overlays) if (m.visible && (m.userData.mode === 'ability' || m.userData.mode === 'abilityPick')) add(...k.split(',').map(Number));
    if (U(aim)) add(U(aim).x, U(aim).z);
    if (x1 >= x0) { const hw = Math.max(2 * TS, (x1 - x0) / 2) + TS, hh = Math.max(2 * TS, (z1 - z0) / 2) + TS; skyGoal = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, d: Math.min(full, 1.06 * Math.max(hw / fitW, hh / fitH) / TAN_TAC + 1.5) }; }
  }
}
function stepSky(dt) {
  if (!sky.on) {   // start from exactly what the camera shows now
    const down = camDir.y < -0.05 ? Math.min(40, -camera.position.y / camDir.y) : 8, at = camLast2 === 'tac' ? controls.target.clone() : camera.position.clone().addScaledVector(camDir, down);
    const sp = new THREE.Spherical().setFromVector3(tmpV.copy(camera.position).sub(at));
    sky.start({ x: at.x, y: at.y, z: at.z, d: sp.radius, th: sp.theta, ph: sp.phi }); viewOff.soft = true; skyAt = 0;
  }
  if (performance.now() - skyAt > 120) { skyAt = performance.now(); frameSky(); }   // measuring the panels every frame costs time
  const p = sky.step(dt, skyGoal, skyLim);
  camDir.setFromSphericalCoords(1, p.ph, p.th); camera.position.set(p.x, p.y, p.z).addScaledVector(camDir, p.d); camDir.negate();
  camera.lookAt(p.x, p.y, p.z);
}
const skyWpp = (d) => 2 * d * TAN_TAC / innerHeight;   // world units per pixel, looking down from d
const skyOn = () => camLast === 'top' && sky.on;
// a finger / the mouse at these pixels, measured from the middle of the free part of the screen
const skyMid = (x, y) => [x - innerWidth / 2 + viewOff.x, y - innerHeight / 2 + viewOff.y];
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function povGoal(dt) {
  const u = povUnit(); if (!u) return false;
  const v = views.get(u.id), p = v.root.position;
  if (u.id !== povId) {   // new subject: forget the old look offsets, measure its eye height once
    povId = u.id; lookYaw = lookPitch = 0; povPrev.copy(p); povYaw = null; povPivot.copy(p);
    if (v.eyeH == null) { const b = new THREE.Box3().setFromObject(v.body); v.eyeH = THREE.MathUtils.clamp((b.max.y - p.y) * 0.85, 0.7, 2.6); }
  }
  // v2.21: face the nearest living foe; while the unit walks the heading holds still (grid turns made it swing),
  // and the followed point glides after the unit so the camera never cuts corners
  const vx = p.x - povPrev.x, vz = p.z - povPrev.z; povPrev.copy(p);
  const walking = Math.hypot(vx, vz) > dt * 0.3;
  povPivot.lerp(p, 1 - Math.exp(-dt * 7));
  let base = null, best = Infinity;
  for (const e of state.units) if (e.alive && e.team !== u.team && !unseen(e)) { const w = views.get(e.id); if (!w) continue; const d = w.root.position.distanceToSquared(p); if (d < best) { best = d; base = Math.atan2(w.root.position.x - p.x, w.root.position.z - p.z); } }
  if (base === null) base = u.team === 'player' ? Math.PI : 0;
  if (povYaw === null) povYaw = base; else if (!walking) povYaw += wrapA(base - povYaw) * (1 - Math.exp(-dt * 2.2));
  const yaw = povYaw + lookYaw, pitch = THREE.MathUtils.clamp(POV_PITCH + lookPitch, -1.25, 0.6);
  dirGoal.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  // high over the unit's shoulder, pulled back: the unit sits low in the frame, the field ahead stays open
  const wide = Math.min(1, camera.aspect * 1.4), back = ((v.giant ? 8.6 : 7.4) + (1 - wide) * 1.4) * gazeZ, side = (v.giant ? 0.6 : 0.4) * wide * wide, ph = v.eyeH * 0.6, ahead = 1.3;
  camGoal.set(povPivot.x + Math.sin(povYaw) * ahead, povPivot.y + ph, povPivot.z + Math.cos(povYaw) * ahead).addScaledVector(dirGoal, -back);
  camGoal.x += -Math.cos(yaw) * side; camGoal.z += Math.sin(yaw) * side;
  if (camGoal.y < p.y + 0.8) camGoal.y = p.y + 0.8;
  return true;
}
// Runs every frame instead of the orbit controls when the view is first person or top-down.
function updateCam(dt) {
  if (gaze && (!aliveId(gaze) || !playerCanAct())) endLook();
  const eff = camEff();
  slideView(dt);
  if (eff !== camLast) {
    camLast2 = camLast; sky.stop();
    if (eff === 'tac') {   // hand back to the orbit controls from wherever we are looking
      const t = camDir.y < -0.05 ? -camera.position.y / camDir.y : 8;
      controls.target.copy(camera.position).addScaledVector(camDir, Math.min(t, 40));
      controls.enabled = true; camera.near = 0.5; camera.updateProjectionMatrix(); camLast = eff; fitCamera(true);
    } else {
      if (camLast === 'tac') { camDir.copy(controls.target).sub(camera.position).normalize(); if (userMoved && closeOn()) camTheta = Math.atan2(-camDir.x, -camDir.z); }   // a map turned by hand stays turned after a ULT
      controls.enabled = false; camera.near = eff === 'pov' ? 0.3 : 0.5; camera.updateProjectionMatrix();
      povId = null; camLast = eff; applyViewOffset();
    }
  }
  const fovGoal = eff === 'pov' ? 54 : 38;
  if (Math.abs(camera.fov - fovGoal) > 0.05) { camera.fov += (fovGoal - camera.fov) * (1 - Math.exp(-dt * 6)); camera.updateProjectionMatrix(); }
  if (eff === 'tac') return false;
  if (eff === 'top' || !povGoal(dt)) { stepSky(dt); return true; }
  camera.position.lerp(camGoal, 1 - Math.exp(-dt * 9));
  camDir.lerp(dirGoal, 1 - Math.exp(-dt * (looking ? 30 : 6))).normalize();
  camera.lookAt(tmpV.copy(camera.position).add(camDir));
  return true;
}
addEventListener('resize', onResize);
addEventListener('orientationchange', () => setTimeout(onResize, 250));
function layout() {
  const dock = $('dock');
  document.documentElement.style.setProperty('--dockH', (dock.offsetHeight + 8) + 'px');
}

/* ------------------------------ HUD ------------------------------ */
const logHist = [];
// v2.58 battle log: every line of the fight (battleLog.js). logLine = ticker + log (`full` = a longer wording for the
// log); logNote = log only, for things too small for the ticker.
const blog = createBattleLog({ sfx });
const sideOf = (u) => (u && u.team === 'player' ? 'p' : 'e');
const logNote = (html, cls = '', kind = 'minor') => blog.add(html, cls, kind);
function logLine(html, cls = '', full = html) {
  blog.add(full, cls);
  logHist.push(html.replace(/<[^>]+>/g, '')); if (logHist.length > 40) logHist.shift();
  const t = $('ticker'), d = document.createElement('div');
  d.className = 'tick ' + cls; d.innerHTML = html; t.appendChild(d);
  while (t.children.length > 3) t.firstChild.remove();
  setTimeout(() => d.classList.add('old'), 5200); setTimeout(() => d.remove(), 5900);
}
const nm = (u) => cfgOf(u).name;
let bannerTimer = null;
/* 1x / 2x (v2.154): settings.battleSpeed, played by pace.js. The last blow of a fight and scripted story fights stay at 1x. */
const fastOk = () => started && !menuOpen && state && !state.winner && !(ex && ex.active) && !isHold(state) && !isDodge(state) && !isEscape(state);
setPace(() => (!fastOk() ? 1 : rush && state.turn === 'enemy' ? RUSH : settings.battleSpeed === 2 ? 2 : 1));
// v2.159 hold the screen (or RT / Space) during the enemy turn: 4x until you let go. It drops by itself before a parry prompt,
// and ULTs, finishes and scripted fights keep their own time (pace.js `steady`).
const RUSH = 4, canRush = () => !!fastOk() && state.turn === 'enemy';
let rush = null, rushT = null;
function rushOn(src) { if (rush || !canRush()) return; gameNow(); rush = src; document.body.classList.add('rush'); paintSpeed(); }
function rushOff(src) { if (rushT && (!src || src === 'touch')) { clearTimeout(rushT); rushT = null; } if (!rush || (src && rush !== src)) return; gameNow(); rush = null; document.body.classList.remove('rush'); paintSpeed(); }
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => rushOff('touch'), true);
addEventListener('blur', () => rushOff()); document.addEventListener('visibilitychange', () => rushOff());
function paintSpeed() {
  const b = $('btnSpeed'), two = settings.battleSpeed === 2;
  b.textContent = rush ? '4×' : two ? '2×' : '1×'; b.classList.toggle('on', two); b.setAttribute('aria-pressed', String(two)); b.setAttribute('aria-label', 'Battle speed: ' + (two ? 'double' : 'normal'));
}
function toggleSpeed() { unlock(); gameNow(); settings.battleSpeed = settings.battleSpeed === 2 ? 1 : 2; saveSettings(); sfx.select(); paintSpeed(); if (gp.on) gp.toast('Battle speed ' + settings.battleSpeed + 'x'); }
$('btnSpeed').addEventListener('click', toggleSpeed); paintSpeed();
async function banner(text, cls, sub = '', pre = '') {
  const b = $('banner'); b.className = ''; void b.offsetWidth;
  b.innerHTML = pre + text + (sub ? '<small>' + sub + '</small>' : ''); b.style.animationDuration = 1.35 / pace() + 's'; b.className = 'show ' + cls;
  await sleep(900);
}
// The ENEMY TURN banner: a tap anywhere sends it away at once.
async function bannerTap(...a) {
  let off; const tap = new Promise((go) => { off = () => { $('banner').className = ''; go(); }; document.addEventListener('pointerdown', off, true); });
  await Promise.race([banner(...a), tap]); document.removeEventListener('pointerdown', off, true);
}
function terrainNote(u) {
  const t = terrainAt(state, u.x, u.z), c = cfgOf(u);
  let note = 'None';
  if (t === 'Forest') note = c.element === 'Wood' ? '+20% DEF, heals on entry' : '−10% DEF, costs 2 AP to enter';
  else if (t === 'Lava') note = c.element === 'Fire' ? '+20% ATK, immune to burns' : 'Burns 5 HP at turn start';
  else if (t === 'Water') note = c.element === 'Water' ? '+20% DEF' : hoversAt(u, t) ? (mustLand(state, u) ? 'last turn up there, then it drops and is Tired' : 'flying over it, 1 turn only') : 'Water';
  else if (t === 'Ice') note = 'Ice — stop here and you slide 1 tile';
  else note = 'Open ground';
  return (t === 'Lava' && themeOf(state) === 'khemet' ? 'Cursed rift' : t) + ' · ' + note;
}
// Class badge: icon + class + skill tag (v2.9).
function classBadge(c) {
  const k = CLASS_INFO[c.unitClass]; if (!k) return '';
  return '<span class="clsb" style="--cc:' + k.color + '">' + k.icon + ' ' + k.label + '<i>' + (c.skillTag || 'STANDARD') + '</i></span>';
}
(function injectClassCss() {
  const st = document.createElement('style');
  st.textContent = '.clsb{display:inline-flex;align-items:center;gap:5px;font:800 10px system-ui,-apple-system,sans-serif;letter-spacing:.06em;color:var(--cc);border:1px solid var(--cc);border-radius:9px;padding:1px 7px;line-height:16px;white-space:nowrap;background:#0b122099}' +
    '.clsb i{font-style:normal;color:#e8eef8;opacity:.85}#cClass{margin-top:4px}#cClass:empty{display:none}.mtile .clsrow{margin:2px 0 3px}';
  document.head.appendChild(st);
})();
function updateCard() {
  const u = U(insp), card = $('card');
  if (!u || !u.alive) { card.classList.add('hidden'); document.documentElement.style.setProperty('--cardH', '0px'); return; }
  const c = cfgOf(u);
  $('cName').textContent = c.name;
  const el = matchEl(u), e = $('cElem'); e.textContent = elemLabel(el) + (u.elx ? ' ✦' : '') + (u.wings ? ' · WINGS' : ''); e.className = 'chip ' + el;
  let cc = $('cClass');
  if (!cc) { cc = document.createElement('div'); cc.id = 'cClass'; $('card').querySelector('.c-top').after(cc); }
  cc.innerHTML = classBadge(c);
  const tm = $('cTeam'); tm.textContent = u.team === 'player' ? 'Yours' : 'Enemy'; tm.className = 'chip ' + (u.team === 'player' ? 'p' : 'e');
  { let cv = $('cVar'); if (!cv) { cv = document.createElement('span'); cv.id = 'cVar'; cv.className = 'chip'; tm.after(cv); } const V = VARIANTS[variantLook(u)]; cv.style.display = V ? '' : 'none'; if (V) { cv.textContent = '★ ' + V.name; cv.style.setProperty('--v', V.color); } }
  $('cBar').style.width = (u.hp / u.maxHp * 100) + '%'; $('cHp').textContent = u.hp + ' / ' + u.maxHp;
  $('cBar').parentNode.style.setProperty('--cut', u.cut ? (u.cut.hp / u.maxHp * 100) + '%' : '0%');
  $('cAtk').textContent = c.atk || '—'; $('cDef').textContent = c.def; $('cMove').textContent = c.move; $('cRange').textContent = c.range || '—';
  $('cTerrain').textContent = terrainNote(u); $('cTrait').textContent = c.role + ' — ' + c.trait + ' ➜ ' + moveLabel(c) + (u.status && u.status.charge ? ' (double AP while charging)' : '') + '.';
  const st = u.status || {}, tags = [hunterOf(state, u) && '☠ Contract: ' + nm(hunterOf(state, u)) + ' is after them', st.watch && '◎ Quick-Draw: watching a line', u.stack && stackText(u) + (u.stack.turns ? ' for ' + u.stack.turns + ' more turn' + (u.stack.turns > 1 ? 's' : '') : ' and growing'), st.chill && '❄ Chilled: walking costs double', st.fortify && '🛡 Fortified', st.aegis && '✦ Shielded', st.charge && '☀ Charging Nova: fires in ' + st.charge.turns + ' turn' + (st.charge.turns > 1 ? 's' : ''), isFrozen(u) && '❄ Frozen', st.stim && '💉 Stimmed (+40% ATK)', st.mark && '◎ Marked (+25% damage taken)', st.stun && '⚡ Stunned (skips its next turn)', st.leash && '➰ Leashed (−1 move)', u.solo && '◉ Fire Aura (' + u.solo.turns + ' turn' + (u.solo.turns > 1 ? 's' : '') + ')', medicOf(state, u) && '◉ White Aura', treeCut(state, u) < 1 && '◉ In the Tree Aura (takes less, can\'t be pushed)'].filter(Boolean);
  if (tags.length) $('cTerrain').textContent = tags.join(' · ') + ' · ' + $('cTerrain').textContent;
  const lines = [];
  if (c.special) lines.push('◆ ' + c.special.name + ' (' + c.special.cost + ' AP): ' + c.special.desc);
  if (c.turnsInto) lines.push('✦ Transform (free): the beast for the rest of the fight.');
  if (c.ability2) lines.push('✦ ' + c.ability2.name + ' (' + c.ability2.cost + ' AP): ' + c.ability2.desc);
  if (c.ability) lines.push('✦ ' + c.ability.name + ' (' + c.ability.cost + ' AP): ' + c.ability.desc);
  if (!c.special && !c.ability && !c.turnsInto && !c.isSymbol && !c.isProp) lines.push('No ability — relies on raw stats.');
  const sk = $('cSkill'); sk.textContent = lines.join('\n'); sk.style.display = lines.length ? '' : 'none'; sk.style.whiteSpace = 'pre-line';
  if (pf) pf.syncCardPic(u);
  card.classList.remove('hidden'); paintQuick(card);
  document.documentElement.style.setProperty('--cardH', (card.offsetHeight + 10) + 'px');
}
let placing = null;   // before the fight: { move, pick: unit id | null, from: {id: {x, z}}, note, go() } (see "placement + subs")
function playerCanAct() { return started && !menuOpen && !busy && !placing && !state.winner && state.turn === 'player'; }

// What this blow will do, as numbers and tags. `state` can be the board after a walk (Move & Strike).
function strikePreview(state, s, t) {
  const p = previewDamage(state, s, t), tc = cfgOf(t);
  const steadyAim = cfgOf(s).aim && settings.timing === 'auto';
  const fore = forecastAttack(state, s, t, steadyAim ? 'green' : null);
  const life = lifeLeft(s, t), hit = fore && fore.list.find((c) => c.id === t.id), ko = !!(hit && hit.ko);
  const share = hit && !ko ? (hit.from - hit.to) / Math.max(1, p.normal) : 1, real = (n) => Math.round(n * share);   // shields and passives of the other side are in it
  const head = (ko ? '<span class="kob' + (hit.sure ? '' : ' maybe') + '">KO</span> ' + (hit.sure ? '' : 'IF IT LANDS · ') : p.crit >= life ? '<span class="kob maybe">' + (p.hits > 1 && critKill(p, life).crits > 1 ? 'KO ON ' + critKill(p, life).crits + ' CRITS' : 'KO ON CRIT') + '</span> ' : '') +
    '<b>' + real(p.normal) + '–' + real(p.crit) + '</b> damage' + (ko ? '' : ' · ' + t.hp + ' → <b>' + (hit ? hit.to : t.hp) + '</b> HP') + apLeft(fore);
  let txt = '';
  koTarget = ko && hit.sure ? t.id : null;
  if (p.hits > 1) txt += ' · <span class="adv">' + HIT_WORD[p.hits] + ' ' + Array.from({ length: p.hits }, (_, i) => shareOf(real(p.normal), p.hits, i)).join(' + ') + '</span>';
  if (life < t.hp) txt += ' · <span class="adv">HEALTH CUT: dies at ' + (t.hp - life) + ' HP</span>';
  if (p.mult > 1) txt += ' · <span class="adv">▲ SUPER EFFECTIVE ×' + p.mult + '</span>'; else if (p.mult < 1) txt += ' · <span class="res">▼ RESISTED ×' + p.mult + '</span>';
  if (p.tree) txt += ' · <span class="dis">TREE AURA −' + Math.round(100 * (1 - treeCut(state, t))) + '%</span>';
  if (p.weak) txt += ' · <span class="dis">FIRE AURA: SQUAD WEAKER</span>';
  if (p.pierce) txt += ' · <span class="adv">ROOT BREAKER ½ DEF</span>';
  if (p.vessel) txt += ' · <span class="adv">NO ONE\'S VESSEL +15%</span>';
  if (isFrozen(t)) txt += ' · <span class="adv">FROZEN: no guard, no counter</span>';
  if (halted(t)) txt += ' · <span class="adv">QUOTA STOPPED: −' + Math.round(100 * HALT.cut) + '% DEF</span>';
  if (halted(s)) txt += ' · <span class="res">QUOTA STOPPED: −' + Math.round(100 * HALT.cut) + '% ATK</span>';
  if (t.status && t.status.mark) txt += ' · <span class="adv">MARKED +25%</span>';
  if (p.spot) txt += ' · <span class="adv">SPOTTED ×2</span>';
  if (p.dagger) txt += ' · <span class="adv">HIDDEN DAGGER ×2</span>';
  if (rewritten(s)) txt += ' · <span class="adv">REWRITTEN +' + Math.round(CMD.rewriteAtk * 100) + '%</span>';
  if (p.masterstroke) txt += ' · <span class="adv">MASTERSTROKE: IGNORES DEF</span>';
  if (p.first) txt += ' · <span class="adv">QUOTA ENERGY +' + Math.round(CMD.seraFirst * 100) + '%, NO GUARD</span>';
  if (p.led) txt += ' · <span class="adv">KIRA +10%</span>';
  if (p.close) txt += ' · <span class="res">POINT-BLANK −40%</span>';
  for (const o of stringFelt(state, t, p.normal)) if (!unseen(o.unit)) txt += ' · <span class="' + (o.unit.team === 'enemy' ? 'adv' : 'res') + '">STRING ' + nm(o.unit) + ' −' + o.damage + '</span>';
  if (p.squad) txt += ' · <span class="res">SQUAD +2 DEF</span>';
  if (wrapOf(state, t) && !bound(state, t)) txt += ' · <span class="res">NOT TIED UP −' + Math.round(100 - 100 * state.goal.wrap.shell) + '%</span>';
  if (p.line) txt += ' · <span class="res">HOLD THE LINE −30%</span>';
  if (s.hype) txt += ' · <span class="adv">HYPED +' + Math.round(CMD.hypeDmg * 100) + '%</span>';
  if (p.moodDome) txt += ' · <span class="res">THERMA\'S DOME −' + Math.round(100 * SHIELD.cut) + '%</span>';
  if (hushOf(s)) txt += ' · <span class="res">CALMED −' + Math.round(100 * GLASSES.calm[hushOf(s)]) + '%</span>';
  if (fireOf(s)) txt += ' · <span class="adv">FIRED UP +' + Math.round(100 * GLASSES.fire[fireOf(s)]) + '%</span>';
  if (stillOf(t)) txt += ' · <span class="res">STEADY −' + Math.round(100 * GLASSES.still[stillOf(t)]) + '%</span>';
  if (t.status && t.status.ward) txt += ' · <span class="res">WARD ' + t.status.ward.hp + '</span>';
  { const pile = pileOnFoes(state, s, t); if (pile.length) txt += ' · <span class="res">PILE-ON ≈' + pile.reduce((n, f) => n + pileDamage(state, f, s), 0) + ' from ' + pile.length + '</span>'; }
  if (s.status && s.status.stim) txt += ' · <span class="adv">STIM +40% ATK</span>';
  const am = cfgOf(s).aim; if (am) txt += steadyAim ? ' · <span class="adv">auto aim +' + am.green + '</span>' : ' · <span class="adv">timed shot +' + am.green + '/+' + am.gold + '</span>' + (am.miss < 1 ? ' · miss −' + Math.round((1 - am.miss) * 100) + '%' : '');
  if (tc.parryType === 'auto' && !isFrozen(t)) txt += ' · guard −20%';
  { const c = parryChance(state, s, t); if (c > 0) txt += ' · <span class="res">MAY PARRY ' + (p.hits > 1 ? 'THE FIRST HIT ' : '') + Math.round(c * 100) + '%</span>'; }
  if (p.normal < life && tc.counter && !tc.isSymbol && tc.atk > 0 && !isFrozen(t) && chebyshev(t, s) <= tc.range) txt += ' · counter ≈' + previewDamage(state, t, s, { counter: true }).normal;
  return { fore, hits: p.hits, html: '<div class="pvK">' + head + '</div>' + (txt ? '<div class="pvT">' + txt.replace(/^ · /, '') + '</div>' : '') };
}
function refreshUI() {
  devUltFill(); pracFill(); keepSoon();
  if (!aim) aimTwo = false; for (const u of state.units) if (u.sk2 && !(aimTwo && aim === u.id)) delete u.sk2;   // v2.233 which of two skills is being aimed
  syncDpad();
  const act = playerCanAct(), s = U(sel);
  const map = new Map(); moveMap = new Map(); strikes = new Map();
  for (const u of state.units) if (!unseen(u)) for (const t of watchLane(state, u)) map.set(key(t.x, t.z), 'watch');   // v2.240 Rio's line, for both sides
  for (const ch of chargeLanes()) for (const t of ch.lane) map.set(key(t.x, t.z), 'charge');
  if (aim && (!act || !s || s.id !== aim || abilityBlocked(state, s))) { aim = aimPick = null; if (s) delete s.sk2; }
  if (pracTool && !(prac() && act)) pracTool = null;
  if (ultMode === 'shield' ? !act || !!shieldBlocked(state, U(cu.shieldUnit())) : ultMode === 'dome' ? !act || !domesNow().ready : ultMode && (!act || !(ultMode[0] === 'm' ? mUltReady(state, 'player') : ultReady(state, 'player')))) ultMode = null;
  const domeNow = act && cu ? (ultMode === 'dome' ? cu.dome() : ultMode === 'area' && ultDef(state, 'player').id === 'quotaDome' ? 'quotaDome' : null) : null, asUlt = domeNow === 'quotaDome';
  if (domeNow) {   // the commander's dome: its nine tiles, people under it marked
    const a = cu.area(), k = domeNow;
    if (a && a.x != null) for (const t of domeTiles(domeSpot(SIZE, a.x, a.z))) { const o = seenAt(t.x, t.z); map.set(key(t.x, t.z), domeBlocked(state, 'player', k, a.x, a.z, asUlt) || (o && o.team === 'enemy') ? 'attack' : o && !isProp(o) ? 'abilityPick' : 'ability'); }
  } else if (act && ultMode === 'shield') {   // Therma's dome: its tiles, your people under it marked
    const a = cu.area(); if (a && a.x != null) for (const t of shieldTiles(SIZE, shieldSize(cu.shield()).n, a.x, a.z)) { const o = seenAt(t.x, t.z); map.set(key(t.x, t.z), o && o.team === 'player' && !isProp(o) && !cfgOf(o).isSymbol && !o.cmd ? 'abilityPick' : 'ability'); }
  } else if (act && ultMode === 'mtile') {
    // An ULT with a spot: gold tiles in range; the picked one shows everything it covers, enemies in it red.
    const pu = cu && U(cu.unit()), pt = cu ? cu.tile() : null;
    if (pu) for (const t of mUltTargets(state, pu)) map.set(key(t.x, t.z), 'ability');
    if (pu && pt) for (const t of mUltArea(state, pu, pt.x, pt.z)) { const o = seenAt(t.x, t.z); map.set(key(t.x, t.z), o && o.team === 'enemy' ? 'attack' : 'abilityPick'); }
  } else if (act && ultMode === 'mself') {
    const pu = cu && U(cu.unit()), m = pu && monsterUltOf(pu.type);
    if (pu && atOnce(pu.type)) {   // everybody it reaches: enemies red, yours gold
      const c = heroCaught(state, pu); if (m.radius) for (const t of c.tiles) map.set(key(t.x, t.z), 'ability');
      for (const o of [...c.own, ...c.foes]) if (!unseen(o)) for (const q of tilesOf(o)) map.set(key(q.x, q.z), o.team === 'enemy' ? 'attack' : 'abilityPick');
    } else if (deadUlt()) { for (const r of risingNow(state, pu)) for (const q of tilesOf(U(r.id), r.x, r.z)) map.set(key(q.x, q.z), 'abilityPick');   // where they will stand
    } else if (pu && m) { const r = m.radius || 1; for (let z = pu.z - r; z <= pu.z + r; z++) for (let x = pu.x - r; x <= pu.x + r; x++) if (x >= 0 && z >= 0 && x < SIZE && z < SIZE) map.set(key(x, z), x === pu.x && z === pu.z ? 'abilityPick' : 'ability'); }
  } else if (act && ultMode === 'row') {
    // Sands of the Dead: the picked row glows; enemies caught in it are marked red.
    const z = cu ? cu.row() : null;
    if (z != null) { for (const k of rowsOf(state, z, ultDef(state, 'player').rows)) for (let x = 0; x < SIZE; x++) map.set(key(x, k), 'abilityPick'); for (const f of sandsVictims(state, 'player', z)) for (const q of tilesOf(f)) map.set(key(q.x, q.z), 'attack'); }
  } else if (act && ultMode === 'aura') {   // White / Fire / Tree Aura: the circle it will draw
    const m = medicPiece(state, 'player'), zn = { x: m.x, z: m.z, r: ultDef(state, 'player').r || 1 };
    for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) if (inRing(zn, x, z)) map.set(key(x, z), x === m.x && z === m.z ? 'abilityPick' : 'ability');
  } else if (act && ultMode === 'area') {
    // Rewrite the Quota: the square glows; caught enemies red, caught allies gold.
    const a = cu ? cu.area() : null;
    if (a && a.x != null) {
      const at = { x: a.x, z: a.z, size: a.size, effect: a.effect };
      for (const t of ultAreaTiles(ultDef(state, 'player'), at)) map.set(key(t.x, t.z), 'ability');
      for (const u of ultAreaVictims(state, 'player', at)) for (const q of tilesOf(u)) map.set(key(q.x, q.z), u.team === 'enemy' ? 'attack' : 'abilityPick');
    }
  } else if (act && ultMode === 'unit') {
    // Life-Break: every enemy that can be frozen glows gold; the picked one is marked.
    const pu = cu ? cu.unit() : null;
    for (const t of ultTargets(state, 'player')) { const f = U(t.unitId); for (const q of tilesOf(f)) map.set(key(q.x, q.z), f.id === pu ? 'abilityPick' : 'ability'); }
  } else if (act && pracTool) {   // v2.69 practice: every tile the piece in hand can be put on
    const pu = pracTool.id ? U(pracTool.id) : PR.makePiece(state, pracTool.type, pracTool.team);
    if (pu) for (const t of PR.standTiles(state, pu)) for (const q of tilesOf(pu, t.x, t.z)) map.set(key(q.x, q.z), 'ability');
    if (pu && pracTool.id) for (const q of tilesOf(pu)) map.set(key(q.x, q.z), 'abilityPick');
  } else if (act && aim) {
    const tg = abilityTargets(state, s), pick = aimPick && tg.find((t) => t.x === aimPick.x && t.z === aimPick.z && (!t.to || t.how === aimPick.how)), body = (t) => (t.unitId ? tilesOf(U(t.unitId)) : [t]);
    if (tg[0] && tg[0].to) for (const t of tg) { for (const q of body(t)) map.set(key(q.x, q.z), 'ability'); if (pick && t.unitId === pick.unitId) for (const q of body(t.to)) map.set(key(q.x, q.z), 'ability'); }
    else for (const t of tg) map.set(key(t.x, t.z), 'ability');
    if (pick && pick.to) { for (const t of [...body(pick), ...body(pick.to)]) map.set(key(t.x, t.z), 'abilityPick'); } else
    if (pick) for (const t of (pick.lane || pick.area || (pick.pair ? pick.pair.map((id) => U(id)) : [pick]))) map.set(key(t.x, t.z), 'abilityPick');
    if (abilityOf(s).id === 'regrowth') for (const a of livingUnits(state, s.team)) if (a !== s && chebyshev(a, s) === 1) map.set(key(a.x, a.z), 'abilityPick');
  } else if (act && s && s.alive) {
    const sp = reachable(state, s).special;
    for (const m of movableTiles(state, s)) {
      for (const t of tilesOf(s, m.x, m.z)) if (!covers(s, t.x, t.z)) map.set(key(t.x, t.z), sp.has(key(m.x, m.z)) ? 'special' : 'move');
      moveMap.set(key(m.x, m.z), m);
    }
    if (state.ap >= hitCost(s) || (s.free && s.free.attack)) for (const t of attackTargets(state, s)) for (const q of tilesOf(t)) map.set(key(q.x, q.z), 'attack');
    if (moveStrike()) { strikes = strikeReach(state, s); for (const id of strikes.keys()) for (const q of tilesOf(U(id))) if (map.get(key(q.x, q.z)) !== 'attack') map.set(key(q.x, q.z), 'strike'); }   // v2.255 walk up and hit
  } else if (act && U(insp) && U(insp).team === 'enemy' && U(insp).alive) {
    const e = U(insp), c = cfgOf(e);
    const r = reachable(state, e);
    for (const k of r.dist.keys()) {
      const [x, z] = k.split(',').map(Number);
      if (r.dist.get(k) > 0) map.set(k, 'threatMove');
      for (let ax = Math.max(0, x - c.range); ax <= Math.min(SIZE - 1, x + c.range); ax++) for (let az = Math.max(0, z - c.range); az <= Math.min(SIZE - 1, z + c.range); az++) {
        const kk = key(ax, az); if (!map.has(kk) && c.atk > 0) map.set(kk, 'threat');
      }
    }
  }
  // v2.33 move path preview: the picked tile glows and a dotted route is drawn; tap it again to go.
  if (pendMove && !(act && s && s.alive && s.id === pendMove.id && moveMap.has(key(pendMove.x, pendMove.z)) && !aim && !ultMode)) pendMove = null;
  if (pendMove) for (const t of tilesOf(s, pendMove.x, pendMove.z)) map.set(key(t.x, t.z), 'movePick');
  // v2.255 Move & Strike: the board as it will be after the walk, for the preview. A plan that no longer works is dropped.
  const sim = pendMove && pendMove.hit ? (target === pendMove.hit && afterWalk(state, s, pendMove.hit, pendMove.x, pendMove.z)) : null;
  if (pendMove && pendMove.hit && !sim) { for (const t of tilesOf(s, pendMove.x, pendMove.z)) map.set(key(t.x, t.z), 'move'); if (target === pendMove.hit) target = null; pendMove = null; }
  drawPath(pendMove && s);
  // v2.33 danger zone (settings): every tile an enemy can hit next turn, faint red under everything else.
  if (placing) placeOverlays(map);
  if (settings.danger && !placing && started && !state.winner && state.turn === 'player') for (const k of dangerTiles()) if (!map.has(k)) map.set(k, 'danger');
  // AP spend tone (only real spending on your own turn, not undo)
  if (started && state.turn === 'player' && apSeen.t === state.turnNumber && apSeen.turn === 'player' && state.ap < apSeen.n) sfx.ap(apSeen.n - state.ap);
  apSeen = { t: state.turnNumber, turn: state.turn, n: state.ap };
  // v2.39 bird's-eye: picking a ULT target, or an ability with more than one spot, switches to the top-down view
  document.body.classList.toggle('ultAim', !!(act && ultMode && cu && cu.isOpen()));
  birdEye = act && (!!ultMode || (!!aim && [...map.values()].filter((v) => v === 'ability' || v === 'abilityPick').length > 1));
  setOverlays(map); camFollow(map, act);
  updateCard();
  if (cu) cu.sync();
  // Once every time somebody's ULT is charged up (Phattra's Life-Break has its own clock: only at the start).
  if (state.cmd && started) for (const t of ['player', 'enemy']) {
    if (!state.cmd[t] || ultAnnounced[t] === true) continue;
    const said = ultAnnounced[t] = ultAnnounced[t] || {}, cool = ultDef(state, t).cooldown || 0;
    const tell = (key, ready, who, what) => {
      if (!ready) { if (!(key === 'cmd' && cool)) said[key] = false; return; }
      if (said[key]) return; said[key] = true;
      logLine(t === 'player' ? '★ ' + who + ': ' + what + ' is ready!' : '⚠ Enemy ' + who + '\'s ULT is ready!', t === 'player' ? 'p' : 'e');
    };
    if (!ultThisTurn(state, t)) tell('cmd', ultReady(state, t), leaderOf(t).name, leaderOf(t).ult);
    for (const u of mUltUnits(state, t)) if (t === 'player' || !unseen(u)) tell(u.id, mUltCharged(state, u), nm(u), monsterUltOf(u.type).name);
  }
  if (pf) pf.syncChip(started && !menuOpen && match && match.mode === 'ladder' && !state.winner ? match.stage : -1);

  // action bar
  const t = U(target); let fore = null;
  const btnA = $('btnAttack'), prev = $('preview');
  if (act && s && t && t.alive && (sim || canAttack(state, s, t))) {
    const w = sim ? strikePreview(sim.state, sim.s, sim.t) : strikePreview(state, s, t); fore = w.fore;
    prev.innerHTML = w.html; prev.classList.remove('hidden');
    btnA.textContent = (sim ? 'MOVE + ' : '') + 'ATTACK' + (w.hits > 1 ? ' ×' + w.hits : '') + ' · ' + (sim && fore ? state.ap - fore.ap : hitCost(s)) + ' AP'; btnA.classList.remove('hidden');
  } else if (act && aim && s) {
    fore = aimPick ? forecastAbility(state, s, aimPick.x, aimPick.z, aimPick.how) : null;
    prev.innerHTML = foreLine(fore) + (fore ? '<div class="pvT">' + abilityPreview(s, fore) + '</div>' : abilityPreview(s)); prev.classList.toggle('hidden', isDodge(state) && !aimPick); btnA.classList.add('hidden'); target = null;
  } else { prev.classList.add('hidden'); btnA.classList.add('hidden'); target = null; }
  if (!target) koTarget = null;
  showFore(fore);
  const btnX = $('btnAbility'), ab = act && s && s.alive && s.team === 'player' ? abilityOf(s) : null;
  if (ab) {
    const why = abilityBlocked(state, s), none = !why && !abilityTargets(state, s).length;
    btnX.classList.remove('hidden'); btnX.disabled = !!why || none; btnX.classList.toggle('on', !!aim || !!(ab.again && !why && !none));
    btnX.style.fontSize = /\w{10,}/.test(aimName(s)) && innerWidth < 900 ? '10px' : '';   // a long word has to fit in one line
    btnX.textContent = aim ? (aimPick ? 'CONFIRM ' + aimName(s).toUpperCase() : 'PICK A TARGET') : '✦ ' + ab.name.toUpperCase() + (s.drug ? ' · FREE ×' + s.drug : ab.again ? ' AGAIN · FREE' : ab.cost ? ' · ' + ab.cost + ' AP' : ' · FREE') + (why === 'used' ? ' (USED)' : why === 'charging' ? ' (CHARGING)' : why === 'ap' ? ' (NEED ' + ab.cost + ')' : why === 'stunned' ? ' (STUNNED)' : why === 'fresh' ? ' (NEXT TURN)' : why === 'calm' ? ' (CALMED)' : why === 'jammed' ? ' (JAMMED)' : why === 'halted' ? ' (STOPPED)' : why === 'notyet' ? '' : why === 'on' ? ' (ACTIVE)' : why === 'done' ? ' (DONE)' : why === 'max' ? ' (' + ab.max + ' ARE UP)' : why === 'rest' ? ' (IN ' + restOf(s) + (restOf(s) > 1 ? ' TURNS)' : ' TURN)') : why === 'close' ? ' (TOO CLOSE)' : why === 'hp' ? ' (LOW HP)' : none ? ' (' + noTargetText(ab, true) + ')' : '');
    btnA.classList.toggle('hidden', btnA.classList.contains('hidden') || !!aim);
  } else if (act && s && s.alive && s.id === (domer() || {}).id && !ultMode) {   // your commander's own button: the domes
    const d = domesNow(); btnX.classList.remove('hidden', 'on'); btnX.disabled = !d.ready; btnX.textContent = '✦ DOMES' + (d.why ? ' · ' + d.why : '');
  } else btnX.classList.add('hidden');
  syncSub(act ? s : null); syncHomes();
  $('btnSnap').classList.toggle('hidden', !(act && s && !aim && canSnap(state, s)));   // v2.71 London Beak, meter full
  { const b = $('btnShield'), w = act && s && s.alive && s.team === 'player' && cfgOf(s).shield && !aim ? shieldBlocked(state, s) : 'none'; b.classList.toggle('hidden', w === 'none'); b.disabled = !!w; b.classList.toggle('on', ultMode === 'shield'); b.textContent = '✦ DOME' + (w === 'done' ? ' (DONE)' : w === 'ap' ? ' (NO AP)' : ' · 1–3 AP'); }
  paintTwo(act ? s : null); syncStatus(); domeFx.tags();
  { const a = domeNow && cu.area(), k = a && a.x != null ? domeNow : null, at = k && domeSpot(SIZE, a.x, a.z); domeFx.ghost(k, k && posAt(k, at.x, at.z), k && domeBlocked(state, 'player', k, a.x, a.z, asUlt)); }

  // top bar
  const mine = state.turn === 'player';
  $('turnBadge').textContent = mine ? 'YOUR TURN' : 'ENEMY TURN'; $('turnBadge').className = mine ? '' : 'enemy';
  if (col) col.paintHud(state.turnNumber, started && match.mode !== 'mission'); if (started && inkGot && state.units.some((u) => u.variant && !u.alive)) catchInk(false);
  $('turnNo').textContent = 'TURN ' + state.turnNumber; $('apNum').textContent = state.ap + ' AP';
  const dots = $('apDots'); dots.innerHTML = ''; dots.classList.toggle('many', apMaxOf(state, state.turn) > 6); dots.classList.toggle('lots', apMaxOf(state, state.turn) > 10);   // big squads: 7-9 AP
  for (let i = 0, n = apMaxOf(state, state.turn); i < n; i++) { const d = document.createElement('i'); d.className = 'apdot' + (i < state.ap ? ' on' : ''); dots.appendChild(d); }
  const stuck = act && !hasUsefulAction(state);
  $('btnEnd').disabled = !act; $('btnEnd').classList.toggle('glow', act && (stuck || state.ap === 0));
  if (!confirmEnd) $('btnEnd').textContent = prac() && !pracOpts().foe ? 'SKIP TURN' : 'END TURN';
  if (prac() && mine && pracOpts().free) { $('turnBadge').textContent = 'FREE ROAM'; $('apNum').textContent = '∞ AP'; dots.innerHTML = ''; }
  { const b = $('btnUndo'), c = !!(act && aim); $('dock').classList.toggle('aiming', c); b.disabled = !c && (!act || !undoStack.length);   // while aiming a skill UNDO is CANCEL
    if (b.dataset.cancel !== String(c)) { b.dataset.cancel = c; b.innerHTML = c ? '✕ CANCEL' : '↶<small>UNDO</small>'; b.setAttribute('aria-label', c ? 'Cancel the skill' : 'Undo'); } }
  $('btnMusic').classList.toggle('off', !musicEnabled()); $('btnMusic').setAttribute('aria-pressed', String(musicEnabled()));
  updateMusic();

  // hint
  let h;
  if (!started) h = 'Choose a difficulty and start the duel';
  else if (state.winner) h = 'Match over';
  else if (pracTool) h = pracTool.id ? 'Tap a gold tile to put ' + nm(U(pracTool.id)) + ' there, or tap another piece' : 'Tap a gold tile to add ' + CONFIG.monsters[pracTool.type].name + ' · DONE when finished';
  else if (autoOn && state.turn === 'player') h = 'Auto play: STOP to take over'; else if (canRush()) h = gp.on ? 'Enemy turn · hold RT for 4x' : pc.mouse ? 'Enemy turn · hold Space for 4x' : 'Enemy turn · hold the screen for 4x'; else if (state.turn === 'enemy') h = 'Enemy turn…'; else if (busy) h = 'Tap who goes next';
  else if (stuck) h = 'No actions left — end your turn';
  else if (sim) h = (rainAt(s, pendMove) ? 'Arrows land there (' + rainAt(s, pendMove) + ' damage) · ' : steamAt(s, pendMove) ? 'Steam comes up there next round · ' : tooClose(s, pendMove) ? 'Too close: he turns after you · ' : inLine(s, pendMove) ? inLine(s, pendMove) + ' · ' : overStop(s, pendMove) ? overStop(s, pendMove) + ' · ' : '') + 'Tap the enemy again to walk up and hit';
  else if (t && !btnA.classList.contains('hidden')) h = 'Tap the enemy again or press Attack to confirm';
  else if (ultMode === 'mtile') { const um = monsterUltOf((U(cu && cu.unit()) || {}).type) || {}, set = cu && cu.tile(); h = set ? 'Press USE for ' + um.name + ', or tap ' + (um.reach ? 'another side' : 'another gold tile') : um.reach ? 'Tap the side she should set on fire' : um.play === 'slam' ? 'Tap a gold tile: she jumps there' : 'Tap a gold tile: ' + um.name + ' goes there'; }
  else if (ultMode === 'shield') h = cu && cu.area() && cu.area().x != null ? 'Tap another tile to move the dome, or put it up' : 'Tap the map where the dome should go';
  else if (ultMode === 'dome') h = cu && cu.area() && cu.area().x != null ? 'Tap another tile to move the dome, or put it up' : 'Tap the board to place the dome';
  else if (ultMode === 'mself' || ultMode === 'aura') h = 'Press USE in the ULT panel to unleash it';
  else if (rainAt(s, pendMove)) h = 'Arrows land there (' + rainAt(s, pendMove) + ' damage) · tap again to move · ' + pendMove.cost + ' AP';
  else if (steamAt(s, pendMove)) h = 'Steam comes up there next round · tap again to move · ' + pendMove.cost + ' AP';
  else if (tooClose(s, pendMove)) h = 'Too close: he turns after you · tap again to move · ' + pendMove.cost + ' AP';
  else if (inLine(s, pendMove)) h = inLine(s, pendMove) + ' · tap again to move · ' + pendMove.cost + ' AP';
  else if (outOfCover(s, pendMove)) h = outOfCover(s, pendMove) + ' · tap again · ' + pendMove.cost + ' AP';
  else if (s && overStop(s, pendMove)) h = overStop(s, pendMove) + ' · tap again to move · ' + pendMove.cost + ' AP';
  else if (pendMove) h = 'Tap the glowing tile again to move here · ' + pendMove.cost + ' AP';
  else if (ultMode === 'row') h = 'Tap any tile to choose ' + (ultDef(state, 'player').rows ? 'the middle row' : 'a row') + ' for ' + ultDef(state, 'player').name;
  else if (ultMode === 'area') h = cu && cu.area() && cu.area().x != null ? 'Tap another tile to move the square, or press USE' : 'Tap the board to place the square';
  else if (ultMode === 'unit') { const un = ultDef(state, 'player'); h = cu && cu.unit() ? 'Press USE ' + un.name.toUpperCase() + (un.kind === 'ally' ? ' on ' : ' to freeze ') + nm(U(cu.unit())) : un.kind === 'ally' ? 'Tap one of your gold monsters for ' + un.name : 'Tap a gold enemy to freeze it with ' + un.name; }
  else if (s && s.alive && isFrozen(s)) h = cfgOf(s).name + ' is frozen by Life-Break — it can\'t act this turn';
  else if (aim && s && abilityOf(s).id === 'stringLoop') h = aimPick ? 'Tap another end, or Confirm' : 'Tap who to tie, then the other end';
  else if (aim && s && aimPick && aimPick.how) h = 'Pick fire up or calm down, then Confirm' + (s.drug ? ' · ' + s.drug + ' free' : '');
  else if (aim && s && s.drug) h = (aimPick ? 'Tap again or press Confirm' : 'Enemies calm down, yours fire up') + ' · ' + s.drug + ' free';
  else if (aim && s && aimPick && covers(s, aimPick.x, aimPick.z)) h = gp.on ? 'Press Confirm to use ' + aimName(s) : 'Confirm, or tap ' + nm(s) + ' to go back';
  else if (aim && s) h = aimPick ? 'Tap again or press Confirm to use ' + aimName(s) : abilityOf(s).cage ? 'Tap a gold tile for a wall, or a person to lock them in ice' : abilityOf(s).kind === 'rain' ? 'Tap where the arrows should land next turn' : 'Gold tiles: pick a target for ' + abilityOf(s).name;
  else if (s && s.alive && justIn(state, s)) h = cfgOf(s).name + ' just came in and can act from your next turn on';
  else if (s && s.alive && stunned(state, s)) h = cfgOf(s).name + (s.status && s.status.iced ? ' is frozen solid and misses this turn' : ' is stunned — it skips this turn');
  else if (s && s.alive && isProp(s)) h = s.life ? 'Your ice blocks movement and ranged shots · melts ' + (s.life > 1 ? 'after the next 2 enemy turns' : 'at the start of your next turn') : 'Your barricade blocks movement and ranged shots until it is destroyed';
  else if (s && s.alive && s.status && s.status.charge) h = 'Charging Nova — moving costs double AP, the red lane moves with it';
  else if (act && confirmEnd && dropping()) h = nm(dropping()) + ' is still over water: it will drop and be Tired';
  else if (s && s.alive && mustLand(state, s)) h = movableTiles(state, s).length ? 'Fly back to land this turn, or it drops and is Tired' : 'It drops onto the nearest land when you end your turn, then it is Tired';
  else if (s && s.alive && tired(s)) h = cfgOf(s).name + ' is Tired: it can\'t move this turn, but it can still fight';
  else if (s && s.alive && s.team === 'player' && rainAt(s, s) && movableTiles(state, s).length) h = 'Arrows land on ' + nm(s) + ' when you end your turn · walk off the red tiles';
  else if (s && s.alive && doneFor(state, s) && !s.encore && !s.drug && movedOut(state, s)) h = cfgOf(s).name + ' has used both actions and is stuck here until next turn';
  else if (s && s.alive && (movedOut(state, s) || attackedOut(state, s))) h = cfgOf(s).name + ' already ' + (movedOut(state, s) && attackedOut(state, s) ? 'moved and attacked' : movedOut(state, s) ? 'moved — it can still attack' : 'attacked — it can still move') + ' this turn';
  else if (s && s.alive && s.encore && !abilityBlocked(state, s) && abilityTargets(state, s).length) h = 'KO! Last Call is ready again, FREE this turn';
  else if (s && s.alive && s.team === 'player' && onLeash(state, s)) h = nm(s) + ' is on the string: can\'t walk farther from the other end until it falls';
  else if (s && s.alive) h = canTurn(state, s) ? 'Tap TRANSFORM to become the beast for the rest of the fight, it\'s free' : state.ap < hitCost(s) ? 'Only ' + state.ap + ' AP left — attacks cost ' + hitCost(s) : 'Blue walk · Red attack' + (cfgOf(s).special ? ' · Purple dash' : '') + (cfgOf(s).ability2 ? ' · Two skills' : abilityOf(s) ? ' · Gold button: ' + abilityOf(s).name + abilityIdle(s) : '') + actionsHint(s) + rageHint(s);
  else if (insp && isDome(U(insp))) h = domeHint(U(insp));
  else if (insp && U(insp) && U(insp).team === 'enemy') h = 'Orange tiles show where this enemy can reach and hit';
  else if (act && state.rain && livingUnits(state, 'player').some((u) => !isProp(u) && rainAt(u, u))) h = 'Arrows land on the red tiles when you end your turn';
  else if (act && deadReady()) h = deadReady() + ' · tap ULT';
  else h = 'Tap a blue capsule to select · hold any piece for full info';
  const tip = coachTip(), nx = act && !stuck && !tip ? nextReady(s) : null;
  $('hint').classList.toggle('next', !!nx);
  $('hint').classList.toggle('coach', !!tip);
  if (ultMode && birdEye && !(cu && cu.area && cu.area() && cu.area().x != null)) h += matchMedia('(pointer: coarse)').matches ? ' · pinch to zoom' : ' · scroll to zoom';
  if (tip) $('hint').innerHTML = '<i>TIP</i> ' + pc.words(tip);
  else if (nx) $('hint').innerHTML = '<small>' + (tired(s) || isFrozen(s) || stunned(state, s) || justIn(state, s) ? h : cfgOf(s).name + (doneFor(state, s) || attackedOut(state, s) ? ' is done' : ' has nothing to do right now')) + '</small><b data-gp="RB">NEXT: ' + nm(nx).toUpperCase() + ' ▶</b>';
  else $('hint').textContent = gp.on ? gpHint(h) : pc.words(h);
  paintGoalChip(); paintWinBtn(); paintAuto(); if (prUI) prUI.sync();
  layout();
}

/* ------------------------------ v2.33 danger zone + move path ------------------------------ */
// v2.255 pendMove.hit = the enemy to strike after the walk (Move & Strike); `strikes` = who can be reached that way, from which tiles.
let strikes = new Map(); const moveStrike = () => !oneTapMove;
function planStrike(s, u) {
  const list = strikes.get(u.id); if (!list) return false;
  const mine = pendMove && pendMove.id === s.id && !pendMove.hit && list.find((m) => m.x === pendMove.x && m.z === pendMove.z), m = mine || (canAttack(state, s, u) ? null : bestSpot(state, s, u.id, list)); if (!m) return false;   // the tile you picked first counts
  pendMove = { id: s.id, x: m.x, z: m.z, cost: s.free && s.free.move ? 0 : m.cost, hit: u.id }; target = insp = u.id; return true;
}
async function doStrike() {
  const p = pendMove, s = U(sel), tk = runToken; pendMove = target = null; await playerMove(s, p.x, p.z);
  const t = U(p.hit); if (tk !== runToken || state.winner || !playerCanAct() || !s.alive || !t || !canAttack(state, s, t)) return;
  cancelAuto(); target = p.hit; await playerAttack(s.id, p.hit);
}
let pendMove = null, apSeen = { t: -1, turn: '', n: 0 }, dangerCache = { sig: '', set: new Set() };
function dangerTiles() {
  const sig = state.turnNumber + '|' + SIZE + '|' + state.units.map((u) => (u.alive ? u.id + ':' + u.x + ',' + u.z + (u.status && u.status.stun ? 's' : '') + (u.frozen ? 'f' : '') + (u.stealth ? 'h' : '') : '')).join(';');
  if (sig === dangerCache.sig) return dangerCache.set;
  const set = new Set(), all = apMaxOf(state, 'enemy');
  for (const e of livingUnits(state, 'enemy')) {
    const c = cfgOf(e);
    if (isProp(e) || !(c.atk > 0) || isFrozen(e) || (e.status && e.status.stun) || hiddenNow(state, e)) continue;
    const r = reachable(state, e), budget = all - hitCost(e);
    for (const [k, cost] of r.dist) {
      if (cost > budget && cost > 0) continue;
      const [x, z] = k.split(',').map(Number);
      for (const t of tilesOf(e, x, z)) for (let ax = Math.max(0, t.x - c.range); ax <= Math.min(SIZE - 1, t.x + c.range); ax++) for (let az = Math.max(0, t.z - c.range); az <= Math.min(SIZE - 1, t.z + c.range); az++) set.add(key(ax, az));
    }
  }
  dangerCache = { sig, set };
  return set;
}
const pathGroup = new THREE.Group(); scene.add(pathGroup);
const pathDotGeo = new THREE.CircleGeometry(0.1, 12); pathDotGeo.rotateX(-Math.PI / 2);
const pathMat = new THREE.MeshBasicMaterial({ color: 0x29e8ff, transparent: true, opacity: 0.95, depthWrite: false });
const pathDots = [];
function drawPath(s) {
  let n = 0;
  if (pendMove && s) {
    const r = reachable(state, s), path = r.paths.get(key(pendMove.x, pendMove.z)) || [];
    let prev = posAt(s.type, s.x, s.z);
    for (const st of path) {
      const to = posAt(s.type, st.x, st.z), len = prev.distanceTo(to), k = Math.max(1, Math.round(len / 0.3)), arc = st.hop ? 0.8 : st.fly ? 0.35 : 0;
      for (let i = 1; i <= k; i++) {
        const f = i / k;
        let d = pathDots[n]; if (!d) { d = new THREE.Mesh(pathDotGeo, pathMat); d.renderOrder = 6; pathGroup.add(d); pathDots.push(d); }
        d.position.lerpVectors(prev, to, f); d.position.y += 0.13 + Math.sin(f * Math.PI) * arc; d.visible = true; d.userData.i = n;
        d.scale.setScalar(i === k && st === path[path.length - 1] ? 2.2 : 1); n++;
      }
      prev = to;
    }
  }
  for (let i = n; i < pathDots.length; i++) pathDots[i].visible = false;
  pathGroup.userData.n = n;
}

/* ------------------------------ selection ------------------------------ */
let lockId = null;   // a piece the d-pad locked the camera on (enemies: no selection, the camera still follows it)
function select(id) { coach.note('select'); pendMove = null; lockId = null; sel = id; insp = id; target = null; aim = aimPick = null; ringId = id; ringColor = 0xffe08a; sfx.select(); refreshUI(); barkPick(id); }
function inspectEnemy(id) { lockId = null; sel = null; target = null; insp = id; ringId = null; sfx.select(); refreshUI(); }
function deselect() { pendMove = null; lockId = null; if (sel || insp) sfx.deselect(); sel = insp = target = null; aim = aimPick = null; ringId = null; refreshUI(); }

/* ------------------------------ abilities (player side) ------------------------------ */
// What the picked target will do, for the preview pill above the dock.
// v2.156 what the picked action will do: a line with the numbers, and the same thing on the health bars (hatched part = goes, green = comes, skull = sure KO)
const apLeft = (f) => (f && f.ap < state.ap ? ' · ' + f.ap + ' AP left' : '');
function foreLine(f) {
  if (!f) return '';
  const l = f.list.filter((c) => !unseen(U(c.id))), row = l.slice(0, 3).map((c) => nm(U(c.id)) + ' ' + c.from + ' → ' + (c.ko ? '<span class="kob">KO</span>' : '<b>' + c.to + '</b>')).join(' · ') + (l.length > 3 ? ' · +' + (l.length - 3) + ' more' : '');
  const ap = apLeft(f); return row || ap ? '<div class="pvK">' + (row + ap).replace(/^ · /, '') + '</div>' : '';
}
// Where a pushed enemy ends up (v2.196): dots to an orange spot, red when it goes over the edge.
const pushGroup = new THREE.Group(); scene.add(pushGroup);
const pushGeo = new THREE.RingGeometry(0.3, 0.46, 28).rotateX(-Math.PI / 2), pushMats = [0xff9a2e, 0xff4b5c].map((color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide }));
function drawPushes(list) {
  pushGroup.clear();
  for (const p of list) {
    const u = U(p.unitId); if (!u || unseen(u)) continue;
    const m = pushMats[p.fell ? 1 : 0], a = posAt(u.type, p.from.x, p.from.z), b = posAt(u.type, p.to.x, p.to.z);
    const put = (geo, at, y, s) => { const o = new THREE.Mesh(geo, m); o.position.copy(at); o.position.y += y; o.scale.setScalar(s); o.renderOrder = 7; pushGroup.add(o); };
    for (const k of [0.45, 0.6, 0.75]) put(pathDotGeo, a.clone().lerp(b, k), 0.14, 1);
    put(pushGeo, b, 0.14, 1.15); put(pathDotGeo, b, 0.14, 1.6);
  }
  pushGroup.userData.at = list.map((p) => ({ x: p.to.x, z: p.to.z, fell: !!p.fell }));
}
function showFore(f) {
  drawPushes((f && f.pushes) || []);
  const by = new Map((f ? f.list : []).map((c) => [c.id, c]));
  for (const v of views.values()) {
    const c = by.get(v.id), k = c ? c.to + (c.ko && c.sure ? '!' : '') : ''; if (k === (v.foreKey || '')) continue;
    v.foreKey = k; v.fore = c ? { to: c.to / c.max, ko: c.ko && c.sure } : null; v.dirty = true;
    const sp = v.hp.sprite, k0 = v.hpScale || (v.hpScale = sp.scale.clone()); sp.scale.copy(k0).multiplyScalar(c ? 1.55 : 1); sp.renderOrder = c ? 20 : 10;
  }
  const u = by.size && !$('card').classList.contains('hidden') && by.get(insp), el = $('cBar').parentNode;   // the info card's own bar
  el.style.setProperty('--fa', u ? Math.min(u.from, u.to) / u.max * 100 + '%' : '0%'); el.style.setProperty('--fw', u ? Math.abs(u.from - u.to) / u.max * 100 + '%' : '0%'); el.classList.toggle('heal', !!u && u.to > u.from);
}
// String Loop in one line: what this pair does until his next turn.
function stringPreview(s, ab, pick) {
  const head = '<b>' + ab.name + '</b> · ' + ab.cost + ' AP'; if (!pick) return head + ' — tap who to tie';
  const a = U(pick.unitId), b = pick.to.unitId ? U(pick.to.unitId) : null, foe = (o) => o.team !== s.team, n = (o) => '<b>' + nm(o) + '</b>', pc = Math.round(100 * STRING.carry) + '%', R = '<b style="color:#d8452e">';
  const boss = [a, b].find((o) => o && wrapOf(state, o)), left = boss ? state.goal.wrap.need - knots(state) - 1 : 0, knot = boss && n(boss) + ' ⟷ ' + (b ? n(boss === a ? b : a) : ropeName(pick.to)) + ': ' + (left > 0 ? 'string ' + (knots(state) + 1) + ' of ' + state.goal.wrap.need : R + 'TIED UP</b> for ' + state.goal.wrap.turns + ' turns');
  if (!b) return boss ? knot : n(a) + ' ⟷ ' + ropeName(pick.to) + ': ' + R + 'can\'t walk</b> next turn';
  if (boss) return knot; const both = n(a) + ' ⟷ ' + n(b) + ': '; if (foe(a) && foe(b)) return both + R + pc + '</b> of each hit spreads';
  if (!foe(a) && !foe(b)) return both + 'they <b style="color:#1f9a86">split every hit</b>';
  const [f, o] = foe(a) ? [a, b] : [b, a]; return both + nm(f) + ' feels ' + R + pc + '</b> of every hit on ' + nm(o) + (isBoss(state, f) ? ' · walks free if it leaves' : '');
}
const restOf = (s) => (abilityOf(s).kind === 'rain' ? reignRest : raiseRest)(state, s);
const inArea = (s, area) => livingUnits(state, s.team === 'player' ? 'enemy' : 'player').filter((f) => !isDome(f) && !unseen(f) && tilesOf(f).some((p) => area.some((t) => t.x === p.x && t.z === p.z)));
function abilityPreview(s, fore = null) {
  const ab = abilityOf(s), tg = abilityTargets(state, s);
  const pick = aimPick && tg.find((t) => t.x === aimPick.x && t.z === aimPick.z && (!t.how || t.how === aimPick.how));
  if (ab.id === 'stringLoop') return stringPreview(s, ab, pick);
  if (!pick && ab.cage) return '<b>' + ab.name + '</b> · ' + ab.cost + ' AP — empty tile = wall · person = lock them in ice';
  if (!pick) return '<b>' + ab.name + '</b> · ' + (ab.again || !ab.cost ? 'FREE' : ab.cost + ' AP') + ' — pick a gold tile';
  const dmgList = (list) => list.map((w) => nm(w) + ' <b>' + w.d + '</b>' + (w.d >= lifeLeft(s, w, ab.id) ? ' <span style="color:#ff6b81">KO</span>' : '')).join(' · ');
  if (ab.id === 'fortify') return '<b>Fortify</b>: +60% DEF until your next turn · cannot move';
  if (ab.id === 'regrowth') { const n = [...livingUnits(state, s.team), ...downedOf(state, s.team)].filter((a) => a !== s && chebyshev(a, s) === 1 && a.hp < a.maxHp).length; return '<b>Regrowth</b>: heals ' + n + ' adjacent all' + (n === 1 ? 'y' : 'ies') + ' +' + ab.heal; }
  if (ab.kind === 'rain') { const l = inArea(s, pick.area); return '<b>' + ab.name + '</b>: <b>' + ab.dmg + '</b> damage at the start of your next turn to every enemy still there' + (l.length ? ' · now in it: ' + l.map(nm).join(', ') : ''); }
  if (ab.id === 'mend') return '<b>' + ab.name + '</b>: everybody of yours in the marked 3x3 · once per turn';
  if (ab.id === 'decree') return '<b>' + ab.name + '</b> on ' + nm(U(pick.unitId)) + ': +' + Math.round(CMD.hypeDmg * 100) + '% damage and +1 move this turn';
  if (ab.id === 'attend') { const t = U(pick.unitId); return '<b>' + ab.name + '</b> for ' + nm(t) + ': ' + { free: 'frees them from whatever holds them', shield: 'a shield that takes ' + ab.ward + ' damage', heal: '+' + Math.min(ab.heal, t.maxHp - t.hp) + ' HP', power: '+' + Math.round(CMD.hypeDmg * 100) + '% damage and +1 move this turn' }[kingNeeds(state, s, t)] + ' · once per turn'; }
  if (ab.id === 'aegis') return '<b>' + ab.name + '</b> on ' + nm(U(pick.unitId)) + ': next hit does half damage';
  if (ab.id === 'cleanSlate') {   // v2.228 Seraphina
    const t = U(pick.unitId), c = fore && fore.list.find((q) => q.id === t.id), d = c ? c.from - c.to : 0;
    if (t.team === s.team) return '<b>' + ab.name + '</b> on ' + nm(t) + ': +' + Math.min(ab.heal, t.maxHp - t.hp) + ' HP · frees them from whatever holds or weakens them · once per turn';
    return '<b>' + ab.name + '</b>: ' + nm(t) + (d ? ' <b>' + d + '</b>' + (c.ko ? ' <span style="color:#ff6b81">KO</span>' : '') : '') + (hasBoost(t) ? ' · <b style="color:#2f86cc">wipes off their shields and boosts</b>' : '') + ' · no counter · once per turn';
  }
  if (ab.id === 'raise') return '<b>' + ab.name + '</b> here: a skeleton that walks and hits by itself every time you end your turn, this one included';
  if (ab.id === 'barricade') return '<b>Scrap Barricade</b> here: blocks movement and ranged shots · ' + CONFIG.monsters.barricade.hp + ' HP' + (state.units.some((w) => w.alive && w.owner === s.id) ? ' · your old one crumbles' : '');
  if (pick.cage) {
    const v = U(pick.cage), mine = v.team === s.team, company = livingUnits(state).filter((o) => o !== v && !isProp(o) && !unseen(o) && chebyshev(o, v) === 1);
    return '<b>Ice Cage</b> around ' + nm(v) + ': ' + pick.lane.length + ' thin blocks · ' + ab.cageHp + ' HP each · ' + (mine ? 'nobody gets in and ' + nm(v) + ' can\'t walk out' : 'locked in until a block breaks') + ' · melts after 2 enemy turns' +
      (company.length ? ' · <b>' + company.map(nm).join(', ') + '</b> next to ' + nm(v) + ' stay' + (company.length > 1 ? '' : 's') + ' in reach' : '') + (state.units.some((w) => w.alive && w.owner === s.id) ? ' · your old ice shatters' : '');
  }
  if (ab.kind === 'wall') return '<b>Glacier Wall</b>: ' + pick.lane.length + ' ice block' + (pick.lane.length > 1 ? 's' : '') + ' · ' + CONFIG.monsters.iceWall.hp + ' HP each · blocks moves + shots · melts after 2 enemy turns' + (state.units.some((w) => w.alive && w.owner === s.id) ? ' · your old wall shatters' : '');
  if (ab.id === 'stim') return '<b>Contraband Stim</b>: +40% ATK this turn · costs ' + stimCost(s) + ' HP';
  if (ab.id === 'mark') return '<b>Mark Target</b> on ' + nm(U(pick.unitId)) + ': takes +25% damage from everything for 2 turns';
  if (ab.id === 'spot') return '<b>Spotted</b> on ' + nm(U(pick.unitId)) + ': your next hit on it deals <b>DOUBLE</b> · fades after your next turn';
  if (ab.id === 'waypoint') return '<b>Waypoint</b>: swap places with ' + nm(U(pick.unitId));
  if (ab.id === 'offering') { const t = U(pick.unitId); return '<b>' + ab.name + '</b> on ' + (t === s ? 'herself' : nm(t)) + ': +' + Math.min(ab.heal, t.maxHp - t.hp) + ' HP' + (t.down ? ' · <b style="color:#1f9a86">back on their feet</b>' : ' · clears stun, freeze, burn, Mark, Spotted'); }
  if (ab.id === 'soothe') { const f = U(pick.unitId), n = livingUnits(state, f.team).filter((o) => o !== f && !isProp(o) && !cfgOf(o).isSymbol && (o.fume || 0) < SOOTHE.cap).length; return '<b>' + ab.name + '</b>: ' + nm(f) + ' <span style="color:#7a5fe0">CALMED</span>, no attack next turn' + (n ? ' · <span style="color:#d8452e">' + n + ' other' + (n > 1 ? 's' : '') + ' +' + Math.round(100 * SOOTHE.anger) + '% damage</span>' : ''); }
  if (pick.how) {   // v2.205 nobody left to talk to: herself
    const calm = pick.how === 'calm', list = calm ? GLASSES.still : GLASSES.fire, n = Math.round(100 * list[ab.again ? list.length - 1 : (calm ? stillOf(s) : fireOf(s)) + 1]);
    return '<div class="pvHow">' + tg.filter((t) => t.how).map((t) => '<button type="button" data-how="' + t.how + '" class="' + (t.how === pick.how ? 'on' : '') + '">' + (t.how === 'calm' ? 'CALM DOWN' : 'FIRE UP') + '</button>').join('') + '</div>Alone, she talks to herself: ' + (calm ? '<b style="color:#1f9a86">−' + n + '%</b> damage taken until her next turn' : '<b style="color:#d8458a">+' + n + '%</b> damage this turn') + moodPreview(s, ab, calm);
  }
  if (ab.id === 'glasses') {
    const who = pick.pair.map((id) => U(id)), calm = who[0].team !== s.team, to = (o) => { const list = calm ? GLASSES.calm : GLASSES.fire; return Math.round(100 * list[ab.again ? list.length - 1 : (calm ? hushOf(o) : fireOf(o)) + 1]); };
    return '<b>' + ab.name + '</b>: ' + who.map((o) => nm(o) + ' <b style="color:' + (calm ? '#7a5fe0' : '#d8458a') + '">' + (calm ? '−' : '+') + to(o) + '%</b>').join(' · ') + (calm ? ' damage through their next turn' : ' damage this turn') + moodPreview(s, ab, calm);
  }
  if (ab.id === 'stayBack') { const t = U(pick.unitId), d = abilityDamage(state, s, t, ab.mult), who = holdList(state, s, t); return '<b>' + ab.name + '</b>: ' + nm(t) + ' <b>' + d + '</b>' + (d >= lifeLeft(s, t) ? ' <span style="color:#ff6b81">KO</span>' : '') + (who.length ? ' · can\'t walk next turn: <b style="color:#2f86cc">' + who.map(nm).join(', ') + '</b>' : ' · can\'t be held right now') + ' · no counter'; }
  if (ab.id === 'cleanse' && wrapOf(state, U(pick.unitId))) return '<b>' + ab.name + '</b>: ' + nm(U(pick.unitId)) + ' <b>−' + Math.round(U(pick.unitId).maxHp * state.goal.wrap.wash) + '</b> · whatever armor he has · once while he is tied up';
  if (ab.id === 'cleanse') return '<b>' + ab.name + '</b>: ' + nm(U(pick.unitId)) + ' <span style="color:#8df0a7">SET FREE</span> · the Quota comes off, out of the fight unhurt';
  if (ab.id === 'horusStrike') { const t = U(pick.unitId), d = abilityDamage(state, s, t, ab.mult); return '<b>Horus Strike</b>: ' + nm(t) + ' <b>' + d + '</b>' + (d >= lifeLeft(s, t) ? ' <span style="color:#ff6b81">KO</span>' : '') + ' · ignores half DEF · no counter, no Pile-On'; }
  if (ab.id === 'holdLine') return '<b>Hold the Line</b>: allies next to ' + nm(s) + ' take 30% less until your next turn · he can\'t move';
  if (ab.id === 'formation') { const n = formationAllies(state, s).length; return '<b>Formation Call</b>: ' + n + ' orphan' + (n === 1 ? '' : 's') + ' can use their skill again this turn'; }
  if (ab.id === 'jam') return '<b>' + ab.name + '</b> on ' + nm(U(pick.unitId)) + ': no skills and −1 move until the end of its next turn';
  if (ab.id === 'lastCall') {
    const t = U(pick.unitId), fin = lastCallKills(state, t), d = fin ? t.hp : abilityDamage(state, s, t, ab.mult), life = lifeLeft(s, t, ab.id), R0 = '<span style="color:#ff6b81">';
    return '<b>Last Call</b>: ' + nm(t) + (fin ? ' ' + R0 + '<b>FINISHED</b></span>' + (t.hp > t.maxHp * RAGE.weak ? ' · caught alone' : '') : ' <b>' + d + '</b>' + (d >= life ? ' ' + R0 + 'KO</span>' : cfgOf(t).isSymbol || life < t.hp ? '' : ' · finishes at ' + Math.floor(t.maxHp * (caughtAlone(state, t) ? RAGE.alone : RAGE.weak)) + ' HP') + (life < t.hp && d < life ? ' · <b>CUTS HEALTH</b>: dies at ' + (t.hp - life) + ' HP this turn' : '')) + (d >= life && !cfgOf(t).isSymbol ? ' · then again for FREE' : ' · no counter');
  }
  if (ab.id === 'fetch') {
    const f = [...new Set(pick.lane.map((p) => unitAt(state, p.x, p.z)).filter((w) => w && w.team !== s.team && !unseen(w)))];
    return '<b>' + ab.name + '</b>: ' + dmgList(f.map((w) => ({ ...w, d: abilityDamage(state, s, w, ab.mult) }))) + (fore ? f.map((w) => { const p = fore.pushes.find((q) => q.unitId === w.id); return p ? ' · ' + nm(w) + (p.fell ? ' <span class="kob">FALLS</span>' : ' lands on orange') : fore.crashed.includes(w.id) ? ' · ' + nm(w) + ' <span class="adv">CRASHES +' + PAIR.crash + '</span>' : ''; }).join('') : '') + ' · no counter';
  }
  if (ab.id === 'bounty') return '<b>' + ab.name + '</b> on ' + nm(U(pick.unitId)) + ': hit them this turn and walk ' + RIO.slip + ' tiles for free' + (s.contract && U(s.contract) && U(s.contract).alive ? ' · lets go of ' + nm(U(s.contract)) : '') + ' · no action used';
  if (ab.id === 'quickDraw') return '<b>' + ab.name + '</b> · ' + pick.lane.length + ' tile' + (pick.lane.length > 1 ? 's' : '') + ' until your next turn: the first enemy who walks onto it is shot for <b>' + Math.round(100 * RIO.watchDmg) + '%</b>';
  if (ab.id === 'leash') { const t = U(pick.unitId); return '<b>' + ab.name + '</b>: ' + nm(t) + ' <b>' + abilityDamage(state, s, t, ab.mult) + '</b>' + (cfgOf(t).isSymbol || isProp(t) ? '' : ' · −1 move next turn') + ' · no counter'; }
  if (ab.kind === 'arc') {
    const f = [...new Set(pick.lane.map((p) => unitAt(state, p.x, p.z)).filter((w) => w && w.team !== s.team))];
    return '<b>' + ab.name + '</b> ' + ARC_SHAPES[ARC.shape] + ': ' + dmgList(f.map((w) => ({ ...w, d: abilityDamage(state, s, w, ab.mult) }))) + (ab.id === 'flameBurst' ? ' · keeps burning · costs her ' + Math.min(FIRE.heat, s.hp - 1) + ' health' : '') + ' · no counter';
  }
  if (ab.id === 'hitRun' || ab.id === 'longShot') { const t = U(pick.unitId), d = abilityDamage(state, s, t, ab.mult); return '<b>' + ab.name + '</b>: ' + nm(t) + ' <b>' + d + '</b>' + (d >= lifeLeft(s, t) ? ' <span style="color:#ff6b81">KO</span>' : '') + (ab.id === 'hitRun' ? ' · then a FREE move' : ' · 6-tile reach') + ' · no counter'; }
  if (ab.id === 'baton') { const t = U(pick.unitId), d = abilityDamage(state, s, t, ab.mult); return '<b>' + ab.name + '</b>: ' + nm(t) + ' <b>' + d + '</b>' + (d >= lifeLeft(s, t) ? ' <span style="color:#ff6b81">KO</span>' : cfgOf(t).isSymbol ? '' : ' + <b style="color:#8fe2ff">STUN</b> (skips its next turn)') + ' · no counter'; }
  if (ab.id === 'eruption') {
    const t = U(pick.unitId), list = [{ ...t, d: abilityDamage(state, s, t, ab.mult), name: nm(t) }];
    for (const f of livingUnits(state, opposing(s.team))) if (f !== t && chebyshev(f, t) === 1) list.push({ ...f, d: Math.max(1, Math.round(abilityDamage(state, s, f, ab.mult) * ab.splash)) });
    return '<b>' + ab.name + '</b>: ' + dmgList(list.map((w) => ({ ...w, type: w.type }))) + ' · no counter';
  }
  const lane = pick.lane, hit = lane.map((p) => unitAt(state, p.x, p.z)).filter(Boolean);
  if (ab.id === 'slam') { const f = [...new Set(hit.filter((w) => w.team !== s.team))]; return '<b>Slam</b>: ' + dmgList(f.map((w) => ({ ...w, d: abilityDamage(state, s, w, ab.power) }))) + (fore ? f.filter((w) => !unseen(w)).map((w) => { const p = fore.pushes.find((q) => q.unitId === w.id); return p ? ' · ' + nm(w) + (p.fell ? ' <span class="kob">FALLS</span>' : ' lands on orange') : fore.crashed.includes(w.id) ? ' · ' + nm(w) + ' <span class="adv">CRASHES +' + ab.crashBonus + '</span>' : ''; }).join('') : ''); }
  if (ab.id === 'volley') { const f = hit.filter((w) => w.team !== s.team); return '<b>Volley</b>: ' + (f.length ? dmgList(f.map((w) => ({ ...w, d: abilityDamage(state, s, w, ab.mult) }))) : 'nobody') + ' · no counter'; }
  const ff = hit.filter((w) => w.team === s.team).length;
  return '<b>Nova Cannon</b>: fires in 2 turns down this lane' + (hit.length ? ' · now in it: ' + hit.length + (ff ? ' <span style="color:#ff6b81">(' + ff + ' yours!)</span>' : '') : '') + ' · uses all AP';
}
const opposing = (t) => (t === 'player' ? 'enemy' : 'player');
// Rimeback's skill is two things in one: what the picked tile would make of it.
function aimName(s) { const ab = abilityOf(s); if (ab.id === 'stringLoop') return ab.name; if (aimPick && aimPick.how) return aimPick.how === 'fire' ? 'Fire up' : 'Calm down'; return ab.cage && aimPick && abilityTargets(state, s).some((t) => t.cage && t.x === aimPick.x && t.z === aimPick.z) ? 'Ice Cage' : ab.name; }
// v2.248 Out of an ability before it is used, whatever is picked. The character stays selected. CANCEL (the UNDO button while aiming),
// a tap that can't be a target, B, Esc and right click all end up here.
function cancelAim() { aim = aimPick = null; sfx.deselect(); refreshUI(); }
// v2.248 The quick-tap box: while a skill is aimed, the info card's place shows everybody it can go on as a face (tap = aim there,
// the same face again = go). Skills that need a direction or a free tile get an arrow instead. Built from abilityTargets, so a new
// skill has it by itself. -> [{id, u?, at: {x, z, how?}, n, on}]
let quickAt = null;   // the box that was tapped last
function quickPlan() {
  const s = aim && playerCanAct() && U(aim); if (!s || s.id !== sel || !abilityOf(s)) return [];
  const ab = abilityOf(s), tg = abilityTargets(state, s); if (ab.kind === 'self' || tg.every((t) => t.how && !t.to)) return [];
  const same = (t) => aimPick && t.x === aimPick.x && t.z === aimPick.z && (!t.to || t.how === aimPick.how), now = tg.find(same), show = (l) => [...new Set(l)].filter((u) => u && !unseen(u));
  const got = (t) => show(t.to ? [t.unitId, t.to.unitId].map(U) : t.cage ? [U(t.cage)] : t.area ? ab.kind === 'rain' ? inArea(s, t.area) : mendees(state, s, t.x, t.z) : t.pair ? t.pair.map(U) : t.unitId ? [U(t.unitId)] : ab.kind === 'wall' || !t.lane ? [] : t.lane.map((p) => seenAt(p.x, p.z)).filter((u) => u && u !== s && !isProp(u) && (ab.id === 'nova' || u.team !== s.team)));
  const lit = now ? got(now) : [], by = new Map(), arrows = new Map(), far = (t, u) => Math.hypot(t.x - u.x, t.z - u.z);
  for (const t of tg) {
    const c = got(t);
    for (const u of c) { const b = by.get(u.id), first = !t.pair || t.unitId === u.id; if (first && (!b || (t.area && (c.length > b.n || (c.length === b.n && far(t, u) < far(b.at, u)))))) by.set(u.id, { id: u.id, u, at: t, n: t.area || t.lane && !t.cage ? c.length : 1, on: lit.includes(u) }); }
    if (!t.idle && !c.length || ab.id === 'quickDraw') {   // no face to show: which way
      const d = t.dir || [Math.sign(t.x - s.x), Math.sign(t.z - s.z)], id = t.dir ? 'd' + t.dir : 'c' + t.x + ',' + t.z;
      if (!arrows.has(id)) arrows.set(id, { id, d, at: t, len: t.lane ? t.lane.length : 1, on: !!now && (t.dir ? String(now.dir) === String(t.dir) : same(t)) });
    }
  }
  if (ab.id === 'quickDraw') return [...arrows.values()];
  return [...by.values()].sort((a, b) => b.n - a.n || (a.u.team === 'player') - (b.u.team === 'player') || a.u.hp / a.u.maxHp - b.u.hp / b.u.maxHp).concat([...arrows.values()]);
}
function quickTap(id) {
  const p = quickPlan().find((q) => q.id === id), s = U(aim); if (!p) return false;
  const again = quickAt === id && aimPick && aimPick.x === p.at.x && aimPick.z === p.at.z; quickAt = id; gpCur.x = p.at.x; gpCur.z = p.at.z;
  if (p.at.to) return stringTap(s, abilityTargets(state, s), p.u, p.u.x, p.u.z);
  if (again) playerAbility(s.id, p.at.x, p.at.z); else { aimPick = { x: p.at.x, z: p.at.z }; sfx.select(); refreshUI(); }
  return true;
}
function quickStep(step) { const l = quickPlan(); if (!l.length || l[0].at.to) return false; const i = l.findIndex((p) => p.id === quickAt); quickTap(l[i < 0 ? (step > 0 ? 0 : l.length - 1) : (i + step + l.length) % l.length].id); return true; }
function paintQuick(card) {
  let box = $('quickBox'); if (!aim) quickAt = null; const list = quickPlan();
  if (!box) { box = document.createElement('div'); box.id = 'quickBox'; card.appendChild(box); box.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('[data-q]'); if (b) quickTap(b.dataset.q); }); }
  card.classList.toggle('quick', !!list.length); if (!list.length) { box.innerHTML = ''; return; }
  const row = box.firstChild, x = row ? row.scrollLeft : 0, me = U(aim), a = scrOf(world(me.x, me.z));
  const turn = (d) => { const b = scrOf(world(me.x + d[0], me.z + d[1])); return Math.round(Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI); };
  box.innerHTML = '<div class="aimPics">' + list.map((p) => p.u ? '<button data-q="' + p.id + '" class="' + (p.u.team === 'enemy' ? 'e' : 'm') + (p.on ? ' on' : '') + '" aria-label="' + nm(p.u) + '"><img alt="" src="' + unitThumb(p.u, 96) + '"><b>' + nm(p.u) + '</b><s><i style="width:' + Math.max(4, Math.round(100 * p.u.hp / p.u.maxHp)) + '%"></i></s>' + (p.n > 1 ? '<em>×' + p.n + '</em>' : '') + '</button>'
    : '<button data-q="' + p.id + '" class="way' + (p.on ? ' on' : '') + '" aria-label="Direction"><span style="transform:rotate(' + turn(p.d) + 'deg)">➜</span><b>' + p.len + ' tile' + (p.len > 1 ? 's' : '') + '</b></button>').join('') + '</div>';
  box.firstChild.scrollLeft = x;
}
function startAim(two = false) {
  const s = U(sel); if (!playerCanAct() || !s) return;
  if (!aim && two === true && cfgOf(s).ability2) { aimTwo = true; s.sk2 = 1; } else if (!aim) aimTwo = false;
  if (!abilityOf(s) && s.id === (domer() || {}).id) { if (!cu.openDomes()) sfx.error(); return; }
  if (aim) { if (aimPick) playerAbility(s.id, aimPick.x, aimPick.z, aimPick.how); else cancelAim(); return; }
  const why = abilityBlocked(state, s), tg = abilityTargets(state, s);
  if (why || !tg.length) { delete s.sk2; sfx.error(); return; }
  aim = s.id; target = null;
  aimPick = abilityOf(s).kind === 'self' || tg.every((t) => t.how && !t.to) ? { x: tg[0].x, z: tg[0].z, how: tg[0].how } : null;   // alone with nobody in reach: only she herself is left
  sfx.select(); refreshUI();
}
// Two choices on one tile (Therma alone: fire herself up or calm down): the buttons in the preview switch between them (on a pad A does).
function setHow(s, x, z, how) {
  const list = abilityTargets(state, s).filter((t) => t.how && t.x === x && t.z === z).map((t) => t.how); if (!list.length) return;
  aimPick = { x, z, how: list.includes(how) ? how : list[0] }; sfx.select(); refreshUI();
}
$('preview').addEventListener('click', (e) => { const b = e.target.closest('[data-how]'), s = U(aim); if (b && s && aimPick) setHow(s, aimPick.x, aimPick.z, b.dataset.how); });
// String Loop: the first tap is one end (his own hand holds the other), the next taps move the other end, the same end again = go.
function stringTap(s, tg, u, x, z) {
  u = u || seenAt(x, z); const from = aimPick && tg.filter((t) => t.x === aimPick.x && t.z === aimPick.z), on = (t) => (t.unitId ? !!u && u.id === t.unitId : t.x === x && t.z === z);
  const now = from && from.find((t) => t.how === aimPick.how), next = from && from.find((t) => on(t.to));
  if (now && (on(now.to) || on(now))) { playerAbility(s.id, now.x, now.z, now.how); return true; }
  const mine = tg.filter(on), t = next || mine.find((q) => q.to.unitId === s.id) || mine[0]; if (!t) return false;
  aimPick = { x: t.x, z: t.z, how: t.how }; sfx.select(); refreshUI(); return true;
}
function aimTap(hit) {
  const s = U(aim), tg = abilityTargets(state, s);
  let x, z; if (hit.unitId) { const u = U(hit.unitId); const on = tg.find((p) => covers(u, p.x, p.z)); x = on ? on.x : u.x; z = on ? on.z : u.z; } else { x = hit.x; z = hit.z; }
  // v2.249.1 (Justin) with something picked, a tap on the character themselves is always the way out: it never uses the skill, not even one that
  // can land on them (CONFIRM or their face in the quick-tap box does that). A pad has B for it, its A keeps confirming.
  if (aimPick && !gp.on && (hit.unitId ? hit.unitId === s.id : covers(s, x, z))) { cancelAim(); return true; }
  if (abilityOf(s).id === 'stringLoop') return stringTap(s, tg, hit.unitId && U(hit.unitId), x, z);
  const t = tg.find((p) => p.x === x && p.z === z);
  if (!t) return false;
  if (t.how) { setHow(s, x, z, aimPick && aimPick.x === x && aimPick.z === z && aimPick.how === 'fire' ? 'calm' : 'fire'); return true; }
  if (aimPick && (aimPick.x === x && aimPick.z === z || (t.lane && !t.cage && t.lane.some((p) => p.x === aimPick.x && p.z === aimPick.z)))) { playerAbility(s.id, aimPick.x, aimPick.z); return true; }
  aimPick = { x, z }; sfx.select(); refreshUI(); return true;
}
// v2.248 UNDO also takes back a skill, as long as it hurt nobody and put nothing on the board or took it off (a heal, a mark, a watched line).
function canTakeBack(snap, evs) {
  return evs.every((e) => !(e.hits || []).length) && snap.units.length === state.units.length && !state.winner &&
    snap.units.every((b) => { const a = U(b.id); return a && a.alive === b.alive && a.down === b.down && a.hp >= b.hp; });
}
async function playerAbility(unitId, x, z, how) {
  const u = U(unitId), tk = runToken, snap = cloneState(state);
  const evs = performAbility(state, u, x, z, how); coach.note('ability');
  if (!evs) { sfx.error(); return; }
  if (isDodge(state)) { const d = dodgeFoe(state); if (d.status) delete d.status.mark; if (storyEnding(tk)) return; }   // v2.139 the one move that ends it
  if (canTakeBack(snap, evs)) { undoStack.push(snap); undoMarks.set(snap, blog.mark()); } else undoStack = [];
  aim = aimPick = null; target = null; busy = true; refreshUI();
  for (const ev of evs) { await playAbility(ev); if (tk !== runToken) return; }
  await playDive(diveIfHurt(state)); if (tk !== runToken) return;
  if (!await playPhase(phaseShift(state))) return;
  focusGoal.set(0, 0, 0);
  if (state.winner) { finishGame(); return; }
  busy = false;
  if (!U(sel) || !U(sel).alive) { sel = null; ringId = null; }
  if (insp && U(insp) && !U(insp).alive) insp = sel;
  if (keepTalking(u)) return;
  refreshUI(); checkAutoEnd();
}
// v2.194 Human Drug: while Therma has free uses left you go straight on to the next person (CANCEL stops that, the uses stay).
// v2.199 what this use does to her: one step on the meter, or she loses control
function moodPreview(s, ab, calm) {
  if (!CONFIG.monsters[s.type].forms || ab.again || moodHeld(state)) return '';
  const to = moodOf(s) + (calm ? -1 : 1), side = to > 0 ? 'FIRE' : 'ICE', col = to > 0 ? '#e0561c' : '#2f86cc';
  return Math.abs(to) >= MOOD.steps ? ' · <b style="color:' + col + '">SHE LOSES CONTROL: ' + side + ' for ' + MOOD.turns + ' turns</b>' : ' · her meter: ' + (to ? '<b style="color:' + col + '">' + side + ' ' + Math.abs(to) + ' of ' + MOOD.steps + '</b>' : 'steady again');
}
function keepTalking(u) {
  if (!u || !u.drug || !u.alive || abilityBlocked(state, u) || !abilityTargets(state, u).length) return false;
  sel = ringId = insp = aim = u.id; aimPick = target = null; refreshUI(); return true;
}

/* ------------------------------ commander ULTs ------------------------------ */
async function playerUlt(target) {
  if (!playerCanAct()) return;
  const tk = runToken;
  const ev = performUlt(state, 'player', target); coach.note('ult');
  if (!ev) { sfx.error(); return; }
  undoStack = []; aim = aimPick = null; ultMode = null; target = null; busy = true; refreshUI();
  await settle(); if (tk !== runToken) return;
  await playUlt(ev);
  if (tk !== runToken) return;
  await playDive(diveIfHurt(state)); if (tk !== runToken) return;
  if (!await playPhase(phaseShift(state))) return;
  focusGoal.set(0, 0, 0);
  if (state.winner) { finishGame(); return; }
  busy = false; if (ev.id === 'humanDrug' && keepTalking(U(ev.unitId))) return;
  refreshUI(); checkAutoEnd();
}
/* ------------------------------ the commander's domes (domes.js, domePlay.js, domePlan.js) ------------------------------ */
// A test: whoever leads your side in Story fights and in Practice, testers only. createState's `domes` switches them on.
const domesFor = () => (TESTER && !window.__e2eNoDomes ? { player: true } : null);
const domeFx = createDomePlay({
  state: () => state, views, unit: U, isProp, name: nm, at: (u) => (u.type ? uPos(u) : world(u.x, u.z)), scene, TS, fx, sfx, tween, ease, wait: sleep, camWait, sync: syncViews,
  log: (t, side) => logLine(t, side), hurt: (h) => abilityHitFx(h, 0xffc23a)
});
const domer = () => (state.domes && state.domes.player ? fieldLeader(state, 'player') || symbolOf(state, 'player') : null);   // who puts them up
const sealedOff = (a, b) => { if (!state.domes) return false; const p = domeAt(state, a.x, a.z), q = domeAt(state, b.x, b.z); return (p || q) && p !== q; };
const DOME_WHY = { overlap: 'Two domes can\'t overlap.', half: 'Somebody would stand half inside.', out: 'Not on the board.' };
// For the ULT panel: the three domes, what they cost, why one can't be used. null = no domes in this fight.
function domesNow() {
  const g = state.domes && state.domes.player; if (!g) return null;
  const list = DOME_KINDS.map((kind) => { const c = DOMES_CONFIG[kind]; return { kind, name: c.name.replace(' Dome', ''), cost: c.cost, color: c.color, why: domeBlocked(state, 'player', kind) }; }), ready = list.some((d) => !d.why), w = list[0].why;
  return { list, ready, every: DOME.cooldown, why: ready ? null : w === 'cd' ? 'BACK IN ' + g.cd : w === 'ap' ? 'NO AP LEFT' : 'NOT NOW' };
}
function domeInfo(kind, x, z) {
  const why = domeBlocked(state, 'player', kind, x, z, kind === 'quotaDome'), at = domeTiles(domeSpot(SIZE, x, z)), in3 = livingUnits(state).filter((u) => !isProp(u) && !unseen(u) && tilesOf(u).some((t) => at.some((a) => a.x === t.x && a.z === t.z))), of = (t) => in3.filter((u) => u.team === t).map(nm).join(', ');
  const no = why === 'strong' ? nm(in3.find((u) => u.team === 'enemy' && undomeable(state, u)) || in3[0]) + ' is too strong to lock in.' : why === 'again' ? 'Whoever sat in a dome last round can\'t be locked in again yet.' : why ? DOME_WHY[why] || 'Not there.' : '';
  return { why, text: no ? '<b style="color:#ff9a8a">' + no + '</b>' : [of('player') && 'Safe inside: <b>' + of('player') + '</b>.', of('enemy') && 'Locked in: <b>' + of('enemy') + '</b>.'].filter(Boolean).join(' ') || 'Nobody inside, it only blocks the way.' };
}
async function playerDome(kind, x, z) {
  if (!playerCanAct()) return;
  const snap = cloneState(state), tk = runToken, ev = performDome(state, 'player', kind, x, z); if (!ev) { sfx.error(); return; }
  undoStack.push(snap); undoMarks.set(snap, blog.mark()); aim = aimPick = null; ultMode = null; sel = insp = target = ringId = null; busy = true; refreshUI();
  await settle(); if (tk !== runToken) return;
  await domeFx.play(ev); if (tk !== runToken) return;
  busy = false; refreshUI(); checkAutoEnd();
}
/* ------------------------------ monster ULTs (v2.30) ------------------------------ */
async function playerMUlt(unitId, t) {
  if (!playerCanAct()) return;
  const u = U(unitId); if (!u) return;
  const tk = runToken;
  const ev = performMonsterUlt(state, u, t ? t.x : u.x, t ? t.z : u.z);
  if (!ev) { sfx.error(); return; }
  undoStack = []; aim = aimPick = null; ultMode = null; target = null; busy = true; refreshUI();
  await settle(); if (tk !== runToken) return;
  await playMonsterUlt(ev);
  if (tk !== runToken) return;
  if (!await playPhase(phaseShift(state))) return;
  if (state.winner) { finishGame(); return; }
  busy = false; if (ev.id === 'humanDrug' && keepTalking(U(ev.unitId))) return;
  refreshUI(); checkAutoEnd();
}
const playMonsterUlt = (ev) => showMonsterUlt(ev, onlySeen(fx, U(ev.unitId)));
const showMonsterUlt = steady(monsterUltScene);   // ULTs, finishes and scripted scenes keep their speed at 2x (pace.js)
async function monsterUltScene(ev, fx) {
  armFinish(ev.team, { kind: 'mult', unitId: ev.unitId });
  const u = U(ev.unitId), v = views.get(ev.unitId), m = monsterUltOf(u.type), col = m.color, mine = ev.team === 'player';
  const p = ev.from ? world(ev.from.x, ev.from.z) : uPos(u), at = world(ev.at.x, ev.at.z);   // Seraphina already stands where she lands
  ringId = u.id; ringColor = 0xffc23a; if (ev.from) focusOn([ev.from, ev.at], 0.5); else focusOn(ev.at.x === u.x && ev.at.z === u.z ? [u] : [u, ev.at], 0.5);
  logLine('<b>' + nm(u) + '</b> unleashes <b>' + m.name + '</b>!', mine ? 'p' : 'e');
  if (v) v.flashT = 0.5;
  const dead = ev.id === 'reSummon'; if (dead) for (const id of ev.ids) { const o = views.get(id); if (o) o.root.visible = false; }   // his drawings and his aura come after the cut-in (playDead)
  const ultPose = !dead && m.play !== 'quake' && v && v.ink && v.ink.has('ult'); if (ultPose) { if (v.ink.seq && v.ink.seq('ult')) v.ink.play('ult'); else v.ink.setFrame('ult'); }   // v2.50.1 ULT pose while casting
  if (!dead) { await powerUp(v, { monster: true }); powerRelease(v); }
  fx.splashCast(p, inkFor(u));
  sfx.crit(); fx.flash(up(p, 1.0), col, { size: 3.6 }); if (!fx.inked) fx.ring(p, col, { max: 3.2, life: 0.8 }); fx.burst(up(p, 0.8), col, { count: 46, speed: 3.2, size: 0.26 }); fx.kick(0.25);
  await tween(240, (k) => { if (v) v.body.scale.setScalar(1 + 0.25 * Math.sin(k * Math.PI)); });
  if (v) v.body.scale.set(1, 1, 1);
  if (settings.juice && ui2 && !fx.reduced) {   // v2.33: same cut-in as commander ULTs, with the monster's portrait
    sfx.ultDrop();
    await ui2.cutIn({ side: ev.team, color: '#' + (col >>> 0).toString(16).padStart(6, '0'), src: (!foeLook(u.type, u.team) && portraitOf(u.type)) || monsterThumb(u.type, u.team, 128), pixel: false, name: nm(u) + (m.turns ? ' · ' + m.turns + ' turns' : ''), ult: m.name, kind: CONFIG.monsters[u.type].human ? 'ULT' : 'MONSTER ULT' }); scareCrows();
  } else {
    banner(m.name.toUpperCase(), mine ? 'p' : 'e', nm(u).toUpperCase() + (CONFIG.monsters[u.type].human ? ' · ULT · ' : ' · MONSTER ULT · ') + (m.turns ? m.turns + ' TURNS' : ''));
    await sleep(600);
  }
  if (dead) { await playDead({ ...ev, type: 'recall' }, runToken); return; }
  if (ev.id === 'meltdown') await playJet(ev, u, v, m, fx);
  else if (ev.id === 'panic') await playPanic(ev, u, v, fx);
  else if (ev.play) await playHeroUlt(ev, u, m, fx);
  else if (ev.id === 'humanDrug') {
    for (const c of [0xb8a8ff, 0xff6aa8]) { fx.ring(p, c, { max: 4.5, life: 0.9 }); await sleep(140); }
    fx.text('GLASSES OFF ×' + ev.times, up(p, 1.4), { color: '#d9c8ff', size: 1, life: 1.4 });
  }
  else if (ev.zone) {
    syncZones(); if (wets(u)) fx.wave(at, inkFor(u), { size: 4.2 });
    for (let i = 0; i < 3; i++) { fx.ring(at, col, { max: 2.2 + i, life: 0.6 }); await sleep(90); }
    fx.burst(up(at, 0.3), col, { count: 40, speed: 2.4, size: 0.3, life: 1 });
  }
  if (ev.id !== 'meltdown' && ev.play !== 'quake' && ev.play !== 'deadeye' && ev.play !== 'slam') await playMultHits(ev, col);
  logLine(ev.id === 'panic' ? (ev.iced.length ? 'Frozen solid until their next turn is over: ' + ev.iced.map((id) => nm(U(id))).join(', ') + '.' : 'Nobody was close enough to freeze.') : ev.id === 'humanDrug' ? ev.times + ' free, stronger uses of Glasses Off this turn.' : ev.play ? heroUltLog(ev, m) : ev.id === 'meltdown' ? 'The ground burns for ' + (m.turns - 1) + ' more turns.' : m.name + ' lasts ' + m.turns + ' turns.', mine ? 'p' : 'e');
  await sleep(250);
  if (ultPose && v.ink.state === 'ult') v.ink.setFrame(restFrame(v));
}
// v2.228 Kael, Seraphina, Orphan Man and Cleo as characters (heroes.js): the same look as their ULT from the back line, hits come after it.
async function playHeroUlt(ev, u, m, fx) {
  const col = m.color, hex = '#' + col.toString(16).padStart(6, '0'), p = uPos(u);
  if (ev.play === 'slam') { await playSlam(views.get(u.id), p0(ev.from), p, ev, col, fx); return; }
  if (ev.play === 'quake') { await pair.quake(ev, u, views.get(u.id), fx); return; }
  if (ev.play === 'deadeye') { await rio.deadEye(ev, u, fx); return; }
  if (ev.play === 'ward') sfx.block(); else for (const t of ev.area) { const q = world(t.x, t.z); if (fx.inked) fx.dab(q, col); else fx.ring(q, col, { max: 1.15, life: 0.58 }); fx.burst(up(q, 0.15), col, { count: 8, speed: 1.4, size: 0.2, life: 0.6 }); if (ev.play === 'wave') await sleep(30); }
  if (ev.play === 'wave') sfx.lava(); else if (ev.play === 'burst') { sfx.lava(); fx.flash(up(p, 0.9), col, { size: 4 }); } else if (ev.play === 'rewrite') sfx.bright(); else if (ev.play === 'break') sfx.parry();
  const mark = async (ids, word, c) => { for (const id of ids || []) { const o = U(id), q = uPos(o), w = views.get(id); if (unseen(o)) continue; fx.ring(q, col, { max: 1.4, life: 0.6 }); if (w) w.flashT = 0.3; fx.text(word, up(q, 1.2), { color: c, size: 0.72, life: 1.2 }); await sleep(60); } };
  if (ev.play === 'ward') await mark(ev.units, 'SHIELD ' + m.ward, hex); else if (ev.play === 'burst') await mark(ev.freed, 'FREED', '#dff4ff'); else if (ev.play === 'rewrite') { await mark(ev.units, 'STRONGER', '#ffcf6b'); await mark(ev.jammed, 'JAMMED', '#c9a6ff'); } else if (ev.play === 'break') await mark(ev.units, 'FROZEN', '#9ff5d0');
  syncStatus(); await sleep(160);
}
// v2.243 Seraphina jumps, comes down with her fist of fire, and every Quota around her stops. `back` = the commander, who returns to the base.
// Drawings = Justin's jump slam sheet (v2.244.2): coil, leap, fist (up in the air), strike (coming down), land, rise.
const p0 = (t) => world(t.x, t.z);
async function playSlam(v, from, to, ev, col, fx, back = false) {
  const I = v && v.ink, pose = (k) => { if (I && I.has(k)) { v.castUntil = gameNow() + 9000; I.setFrame(k); } }, tk = runToken;
  const jump = async (a, b, high, fight) => {
    if (!v) return; const far = a.distanceTo(b); if (far > 0.05) await faceTo(v, a, b, 90);
    pose('coil'); sfx.windup(); await tween(fight ? 260 : 120, (k) => v.body.scale.set(1 + 0.05 * k, 1 - 0.08 * k, 1 + 0.05 * k));
    sfx.swoosh(); fx.ring(a, col, { max: 1.5, life: 0.4 }); fx.burst(up(a, 0.1), col, { count: 16, speed: 1.8, size: 0.2, life: 0.5 }); pose('leap');
    await tween((fight ? 330 : 240) + far * 35, (k) => { const e = ease.out(k); v.root.position.lerpVectors(a, b, e * 0.72); v.root.position.y = a.y + e * high; v.body.scale.set(1 - 0.03 * e, 1 + 0.05 * e, 1 - 0.03 * e); });
    const top = v.root.position.clone(); if (fight) { pose('fist'); await tween(230, (k) => { v.root.position.y = top.y + Math.sin(k * Math.PI) * 0.12; }); pose('strike'); }
    await tween(fight ? 190 : 180, (k) => v.root.position.lerpVectors(top, b, k * k)); v.root.position.copy(b); v.body.scale.set(1, 1, 1);
  };
  await jump(from, to, 2.6, true); if (tk !== runToken) return;
  pose('land'); sfx.stomp(1.2); sfx.crit(); fx.kick(0.6); fx.flash(up(to, 0.5), 0xe4f6ff, { size: 4.4 }); fx.crack(to, col, { size: 5, hold: 2.2 });
  for (const t of ev.area) { const w = world(t.x, t.z), d = w.clone().sub(to).setY(0); fx.burst(up(w, 0.2), col, { count: 14, speed: 2.8, size: 0.28, life: 0.7 }); if (d.lengthSq() > 0.01) fx.burst(up(w, 0.1), 0xff4a5a, { count: 5, speed: 2, size: 0.18, life: 0.6 }); }
  for (let i = 0; i < 2; i++) { fx.ring(to, i ? 0xffffff : col, { max: 2.4 + i, life: 0.65 }); }
  if (v) await tween(170, (k) => v.body.scale.set(1 + 0.08 * (1 - k), 1 - 0.12 * (1 - k), 1 + 0.08 * (1 - k)));
  const hits = (ev.hits || []).filter((h) => !h.fogged); await Promise.all(hits.map(async (h, i) => { await sleep(i * 55); await abilityHitFx(h, col, true); }));
  syncStatus();
  for (const id of ev.halted || ev.units || []) { const o = U(id), w = views.get(id); if (!o || !o.alive || unseen(o)) continue; const q = uPos(o); fx.ring(q, 0x8fd4ff, { max: 1.3, life: 0.6 }); if (w) w.dirty = true; fx.text('STOPPED', up(q, 1.25), { color: '#bfe6ff', size: 0.72, life: 1.5 }); await sleep(70); }
  await finishHits(hits, col); if (tk !== runToken) return; if (!back) pose('rise'); await sleep(260);
  if (back) { await jump(to, from, 1.8, false); if (tk !== runToken) return; pose('rise'); await sleep(160); if (v && v.facing !== undefined) { v.facing = initialFacing(U(v.id)); v.root.rotation.y = v.facing; } }
  if (v) { v.castUntil = 0; if (I) I.setFrame(restFrame(v)); }
}
const stopText = (hits, on, mine) => { const n = on.length; return (hits.length ? hits.filter((h) => !h.fogged).map((h) => nm(U(h.unitId)) + ' −' + h.damage).join(', ') : 'nobody was there') + (n ? '. ' + n + (n === 1 ? ' Quota' : ' Quotas') + ' stopped until ' + (mine ? 'their' : 'your') + ' next turn is over: no skills, no ULTs, ' + Math.round(100 * HALT.cut) + '% weaker.' : '.'); };
function heroUltLog(ev, m) {
  if (ev.play === 'slam') return m.name + ': ' + stopText(ev.hits, ev.halted, ev.team === 'player');
  const n = (l, one, more) => l.length + ' ' + (l.length === 1 ? one : more), foes = (l) => n(l, ev.team === 'player' ? 'enemy' : 'of yours', ev.team === 'player' ? 'enemies' : 'of yours');
  if (ev.play === 'quake') return m.name + ': ' + (ev.hits.length ? pair.list(ev.hits.filter((h) => !h.fogged)) + '. Whoever still stands burns for 2 turns.' : 'nobody was there.');
  if (ev.play === 'deadeye') return m.name + ': ' + (rio.list(ev.hits.filter((h) => !h.fogged)) || 'nobody in sight') + '.';
  if (ev.play === 'wave') return m.name + ': ' + ev.damage + ' damage to ' + foes(ev.hits) + '.';
  if (ev.play === 'burst') return m.name + ': ' + foes(ev.hits) + ' burned' + (ev.freed.length ? ', ' + ev.freed.length + ' freed' : '') + '.';
  if (ev.play === 'ward') return m.name + ': ' + n(ev.units, 'person', 'people') + ' shielded, ' + m.ward + ' damage each.';
  if (ev.play === 'break') return m.name + ': ' + (ev.units.length ? ev.units.map((id) => nm(U(id))).join(', ') + ' frozen until ' + (ev.team === 'player' ? 'your' : 'their') + ' next turn.' : 'nobody was there to freeze.');
  return m.name + ': ' + ev.units.length + ' stronger, ' + ev.jammed.length + ' without skills and slower.';
}
// v2.198 fire Therma's flamethrower: the stream opens straight ahead, swings from one side to the other and back, and everybody it
// passes is hit at that moment. What it has touched stays on fire (syncZones takes the burning ground over).
async function playJet(ev, u, v, m, fx) {
  const zn = ev.zone, far = zn.tiles.map((t) => ({ t, w: world(t.x, t.z) })), p = uPos(u), end = far.reduce((a, b) => (b.w.distanceTo(p) > a.w.distanceTo(p) ? b : a), far[0]);
  const head = far[0].w.clone().sub(p).setY(0).normalize(), side = new THREE.Vector3(-head.z, 0, head.x), long = Math.max(TS, Math.max(...far.map((f) => f.w.clone().sub(p).dot(head)))), wide = Math.max(0, ...far.map((f) => Math.abs(f.w.clone().sub(p).dot(side))));
  if (v) await faceTo(v, p, p.clone().add(head), 90);
  const ink = v && v.ink, drawn = ink && ink.has('flame'), hands = new THREE.Vector3();
  if (drawn) { if (ink.seq('raise')) await sleep(ink.play('raise')); ink.setFrame('flame'); } else if (ink) ink.setFrame('attack');
  const from = () => {   // her hands: in the drawing, else in front of the 3D piece
    if (drawn) { const g = ink.plane.geometry; g.computeBoundingBox(); const b = g.boundingBox; ink.plane.updateWorldMatrix(true, false); return ink.plane.localToWorld(hands.set(b.min.x + (b.max.x - b.min.x) * 0.8, b.min.y + (b.max.y - b.min.y) * 0.755, 0.02)); }
    return hands.copy(p).addScaledVector(head, 0.4).setY(p.y + 1.05);
  };
  const jet = fx.flames({ from, power: 1.5 }), ms = 2100, sway = (k) => Math.sin(k * Math.PI * 2) * Math.min(1, k * 5), done = new Set(), lit = new Set(), hits = (ev.hits || []).filter((h) => !h.fogged && U(h.unitId)), landed = [];
  if (!fx.reduced) fx.kick(0.4); sfx.flamethrower(ms / 1000 + 0.35); fx.flash(from().clone(), 0xffd27a, { size: 2.6 });
  const pass = (h) => { done.add(h); const w = views.get(h.unitId), q = posAt(U(h.unitId).type, h.at.x, h.at.z); landed.push(abilityHitFx(h, m.color)); if (jet) jet.lick(q, 1.1); if (w) w.dirty = true; };
  await tween(ms, (k) => {
    const s = sway(k), aim = p.clone().addScaledVector(head, long * Math.min(1, 0.45 + k * 4)).addScaledVector(side, s * wide); aim.y = end.w.y + 0.45;
    if (jet) jet.aim.copy(aim);
    if (v) v.body.position.set((Math.random() - 0.5) * 0.03 - head.x * 0.07, 0, (Math.random() - 0.5) * 0.03 - head.z * 0.07);
    if (k < 0.1) return; if (!fx.reduced) fx.kick(0.07);
    const near = (w) => { const d = w.clone().sub(p), l = d.dot(head); return l < long * Math.min(1, 0.45 + k * 4) + 0.6 && Math.abs(d.dot(side) - s * wide * Math.min(1, l / long)) < TS * 0.55; };
    for (const f of far) if (!lit.has(f) && (near(f.w) || k > 0.85)) { lit.add(f); if (jet) jet.lick(f.w, 2.4 - k * 1.2); }
    for (const h of hits) if (!done.has(h) && (near(world(h.at.x, h.at.z)) || k > 0.8)) pass(h);
  });
  if (jet) jet.stop(); syncZones(); for (const h of hits) if (!done.has(h)) pass(h);
  if (v) v.body.position.set(0, 0, 0); if (drawn && ink.seq('cool')) { if (ink.seq('letgo')) await sleep(ink.play('letgo')); coolDown(v); } else if (ink) ink.setFrame(restFrame(v));
  const bits = hits.map((h) => nm(U(h.unitId)) + ' −' + h.damage); if (bits.length) logNote(m.name + ': ' + bits.join(', ') + '.', ev.team === 'player' ? 'p' : 'e');
  await Promise.all(landed); await finishHits(hits, m.color);
}
/* ---- v2.199 Therma's moods: the ice, and how she changes ---- */
// Spikes shoot up at these spots one after the other ([position, delay, size]), stand for a moment and sink back.
function iceRun(list, hold = 520) {
  return Promise.all(list.map(async ([at, wait, size]) => {
    await sleep(wait); const m = iceSpike(size); m.position.copy(at); scene.add(m); const lap = (k) => m.scale.set(size * Math.min(1, k * 1.4), Math.max(0.01, size * k), size * Math.min(1, k * 1.4));
    await tween(110, (k) => lap(ease.back ? ease.back(k) : k)); await sleep(hold); await tween(260, (k) => lap(1 - k)); scene.remove(m);
  }));
}
// Panic: she shrinks into herself, then it bursts out of her in every direction. Everybody close stands in ice, her own people too.
async function playPanic(ev, u, v, fx) {
  const p = uPos(u), m = monsterUltOf(u.type), R = (m.radius + 0.35) * TS, ink = v && v.ink, list = [];
  if (ink && ink.seq('burst')) ink.play('burst');
  for (let a = 0; a < 14; a++) for (let d = 1; d <= 4; d++) { const t = (a + (d % 2) * 0.5) / 14 * Math.PI * 2, q = p.clone(); q.x += Math.cos(t) * R * d / 4; q.z += Math.sin(t) * R * d / 4; if (d > 1 || a % 2) list.push([q, d * 75, 0.55 + 0.16 * d]); }
  sfx.freeze(1.3); fx.kick(0.4); fx.flash(up(p, 1), 0xd8f4ff, { size: 4 }); const done = iceRun(list, 700);
  for (let i = 0; i < 3; i++) { fx.ring(p, 0x7fd8ff, { max: R * (0.6 + 0.25 * i), life: 0.7 }); await sleep(110); }
  syncStatus();
  for (const id of ev.iced) { const o = U(id); if (unseen(o)) continue; const q = uPos(o); fx.burst(up(q, 0.8), 0xc8f0ff, { count: 18, speed: 1.6 }); fx.text('FROZEN SOLID', up(q, 0.9), { color: '#bfeaff', size: 0.62, life: 1.4 }); }
  await done; if (ink) { if (ink.seq('letgo')) { const ms = ink.play('letgo'); after(ms + 100, () => { if (ink.state === 'letgo') ink.setFrame(restFrame(v)); }); } else ink.setFrame(restFrame(v)); }
}
// She changes form (or is steady again): her power gathers, a flash, and somebody else stands there. from / to = unit types.
async function playMood(u, from, to) {
  const form = formOf(to), css = form === 'fire' ? '#ff8a3a' : form === 'ice' ? '#9fe0ff' : '#cfe0ff', col = form === 'fire' ? 0xff6a1e : form === 'ice' ? 0x7fd8ff : 0x6fb0ff, side = u.team === 'player' ? 'p' : 'e', tk = runToken;
  logLine('<b>' + CONFIG.monsters[u.base].name + '</b> ' + (form ? 'loses control: ' + (form === 'fire' ? 'she is <b>on fire</b>' : 'everything around her turns to <b>ice</b>') + ' for ' + (u.formLeft >= LOCKED ? 'good' : MOOD.turns + ' turns') + '.' : 'is steady again.'), side);
  const p = uPos(u), v0 = views.get(u.id); if (!v0) return; if (unseen(u)) { swapView(u); return; }
  await camWait([u], 200); if (tk !== runToken) return;
  if (form) { await powerUp(v0, { monster: true }); if (tk !== runToken) return; } else { fx.ring(p, col, { max: 1.6, life: 0.5 }); await sleep(220); if (tk !== runToken) return; }
  fx.flash(up(p, 0.9), form === 'fire' ? 0xffd08a : 0xe8f6ff, { size: form ? 4.6 : 3 }); const v = swapView(u); syncStatus(); powerRelease(v);
  if (form === 'fire') { sfx.lava(); sfx.ultDrop(); fx.kick(0.4); fx.burst(up(p, 0.8), 0xff7a2a, { count: 50, speed: 3.4, size: 0.32 }); fx.burst(up(p, 1.2), 0xffd06a, { count: 26, speed: 2.4, size: 0.22 }); }
  else if (form === 'ice') { sfx.freeze(1); fx.kick(0.25); fx.burst(up(p, 0.9), 0xd8f4ff, { count: 40, speed: 2.4, size: 0.24 }); iceRun(Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2, q = p.clone(); q.x += Math.cos(a) * 0.75; q.z += Math.sin(a) * 0.75; return [q, i * 18, 0.7]; }), 420); }
  else { sfx.heal(); fx.burst(up(p, 0.8), 0xa8ccff, { count: 26, speed: 1.6 }); }
  for (let i = 0; i < 2; i++) { fx.ring(p, col, { max: 2.4 + i, life: 0.7 }); await sleep(120); }
  fx.text(form === 'fire' ? 'ON FIRE' : form === 'ice' ? 'ICE COLD' : 'STEADY AGAIN', up(p, 1.3), { color: css, size: 1, life: 1.6 });
  await sleep(form ? 620 : 300);
}
// v2.232 a boss turns into something bigger between two phases (goal.phases `become`)
async function playGrow(u) {
  const tk = runToken, p = uPos(u), v0 = views.get(u.id); if (!v0) return; await powerUp(v0, { monster: true }); if (tk !== runToken) return;
  sfx.ultDrop(); sfx.rumble(); fx.kick(0.5); fx.flash(up(p, 0.9), 0xd8b0ff, { size: 5 }); const v = swapView(u); syncStatus(); powerRelease(v);
  fx.burst(up(p, 0.9), 0x5a2a90, { count: 60, speed: 3.4, size: 0.34 }); for (let i = 0; i < 3; i++) { fx.ring(p, 0x8a4ad8, { max: 2 + i, life: 0.8 }); await sleep(130); }
  logLine('The watches snap. That is not a small beast any more: <b>' + nm(u) + '</b>.', 'e'); await sleep(420);
}
// Therma's dome: pick a size, tap the map. The coin only falls once it is up, so this can't be undone.
function openShield() {
  if (ultMode === 'shield') { $('ultCancel').click(); return; }
  const s = sel && U(sel); if (!s || !playerCanAct()) return;
  if (aim) aim = aimPick = null; target = null; pendMove = null; if (!cu.openShield(s.id)) sfx.error(); else sfx.select();
}
const shieldSizes = (id) => { const u = U(id); return SHIELD.sizes.map((z) => ({ ...z, why: shieldBlocked(state, u, z.id) })); };
// The words in the panel: who is under it, and both ways the coin can fall
function shieldInfo(id, size, x, z) {
  const u = U(id), z0 = shieldSize(size), [hot, cold] = shieldOdds(moodOf(u), z0.push), say = (o, css, word) => '<b style="color:' + css + '">' + (o.form ? 'LOSES CONTROL: ' + word : o.to ? (o.to > 0 ? 'FIRE ' : 'ICE ') + Math.abs(o.to) + ' of ' + MOOD.steps : 'steady') + '</b>';
  const tiles = x == null ? null : shieldTiles(SIZE, z0.n, x, z), who = tiles && livingUnits(state, u.team).filter((o) => !isProp(o) && !o.cmd && !cfgOf(o).isSymbol && tilesOf(o).some((t) => tiles.some((q) => q.x === t.x && q.z === t.z)));
  return (!who ? 'Tap the map to place it.' : who.length ? '<b>−' + Math.round(100 * SHIELD.cut) + '%</b> damage for ' + who.map((o) => (o === u ? 'Therma' : nm(o))).join(', ') + '.' : 'None of your people are under it yet.') + (who && shieldOf(state, u.team) ? ' The old dome goes down.' : '') + (moodHeld(state) ? '' : '<br>Coin flip: ' + say(hot, '#ff8a4a', 'FIRE') + ' or ' + say(cold, '#6fc4ff', 'ICE'));
}
async function playerShield(id, size, x, z) {
  if (!playerCanAct()) return;
  const tk = runToken, ev = performShield(state, U(id), size, x, z, dice()); if (!ev) { sfx.error(); return; }
  undoStack = []; aim = aimPick = null; ultMode = null; target = null; busy = true; refreshUI();
  await settle(); if (tk !== runToken) return;
  await playShield(ev, tk); if (tk !== runToken) return;
  focusGoal.set(0, 0, 0); busy = false; sel = insp = ringId = id; refreshUI(); checkAutoEnd();
}
async function playShield(ev, tk) {
  const u = U(ev.unitId), v = views.get(u.id), side = u.team === 'player' ? 'p' : 'e', zn = ev.zone, z = shieldSize(ev.size), mid = domeAtWorld(zn), name = CONFIG.monsters[u.base || u.type].name, hid = unseen(u), css = ev.hot ? '#ff9a5a' : '#9fe0ff';
  shieldHold = zn; await camWait(zn.tiles); if (tk !== runToken) return;
  if (v && v.ink && !hid) { v.ink.setFrame(v.ink.has('skill') ? 'skill' : v.ink.has('attack') ? 'attack' : 'idle'); v.castUntil = gameNow() + 900; }
  if (!hid) { sfx.select(); fx.ring(uPos(u), 0x7cc0ff, { max: 1.6, life: 0.6 }); await sleep(240); if (tk !== runToken) return; }
  shieldHold = null; sfx.heal(); fx.ring(mid, u.team === 'player' ? 0x7cc0ff : 0xc88aff, { max: zn.n * 0.75 * TS, life: 0.8 });
  logLine('<b>' + name + '</b> puts up a ' + z.name.toLowerCase() + ' dome' + (ev.inside.length ? ' over ' + ev.inside.map((i) => (i === u.id ? 'herself' : nm(U(i)))).join(', ') + ': −' + Math.round(100 * SHIELD.cut) + '% damage.' : '.'), side);
  await sleep(620); if (tk !== runToken) return;
  if (ev.mood.held) { if (v && v.ink) { v.castUntil = 0; v.ink.setFrame(restFrame(v)); } return; }   // a story fight: her meter doesn't move
  if (!hid) {   // the coin
    fx.text('FIRE?', up(uPos(u), 1.2), { color: '#ff9a5a', size: 0.6, life: 0.5 }); await sleep(230); fx.text('ICE?', up(uPos(u), 1.2), { color: '#9fe0ff', size: 0.6, life: 0.5 }); await sleep(300); if (tk !== runToken) return;
    (ev.hot ? sfx.bright : sfx.block)(); fx.text((ev.hot ? 'FIRE +' : 'ICE +') + z.push, up(uPos(u), 1.2), { color: css, size: 0.85, life: 1.4 });
  }
  logLine('Holding it up pushes her ' + z.push + ' steps toward <b>' + (ev.hot ? 'fire' : 'ice') + '</b>.', side); if (v && v.ink) { v.castUntil = 0; if (!ev.mood.form) v.ink.setFrame(restFrame(v)); }
  if (ev.mood.form) await playMood(u, u.base, ev.mood.form); else await sleep(420);
}
// The domes that stand: built when their zone turns up, faded out when it is gone.
const shieldViews = new Map(); let shieldHold = null;
const domeAtWorld = (zn) => world(zn.x + (zn.n - 1) / 2, zn.z + (zn.n - 1) / 2);
function syncShields(T, dt) {
  const want = new Map(); if (started && !titleLive) for (const zn of zonesOf(state)) if (zn.id === SHIELD.id && zn !== shieldHold) want.set([zn.team, zn.x, zn.z, zn.n].join(), zn);
  for (const [k, zn] of want) if (!shieldViews.has(k)) { const g = buildMoodDome(zn.n, zn.team === 'enemy'), p = domeAtWorld(zn); g.position.set(p.x, p.y, p.z); scene.add(g); shieldViews.set(k, { g, grow: 0 }); }
  for (const [k, w] of shieldViews) {
    w.grow = Math.max(0, Math.min(1, w.grow + (want.has(k) ? dt * 3 : -dt * 3)));
    if (!want.has(k) && !w.grow) { scene.remove(w.g); w.g.userData.drop(); shieldViews.delete(k); } else w.g.userData.tick(T, w.grow);
  }
}
// Her meter: only while she is picked or looked at, right after it moved, or while a form lasts.
function syncMoodFx(v, T) {
  const u = U(v.id); if (!u || !CONFIG.monsters[u.base || u.type].forms) return;
  const live = u.alive && started && !titleLive && !unseen(u);
  if (!v.moodFx) { v.moodFx = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); v.moodFx.renderOrder = 11; v.root.add(v.moodFx); }
  const m = moodOf(u); if (v.moodAt !== m) { if (v.moodAt !== undefined) v.moodShow = T + 2.2; v.moodAt = m; }
  v.moodFx.visible = live && v.type === u.type && (sel === u.id || insp === u.id || !!u.formLeft || T < (v.moodShow || 0)); if (!v.moodFx.visible) return;
  const map = moodTexture(u.type, m, u.formLeft || 0); if (v.moodFx.material.map !== map) { v.moodFx.material.map = map; v.moodFx.material.needsUpdate = true; }
  const k = Math.abs(m) === MOOD.steps - 1 ? 1 + 0.07 * Math.abs(Math.sin(T * 5)) : 1; v.moodFx.scale.set(1.76 * k, 0.44 * k, 1); v.moodFx.position.y = v.hp.sprite.position.y + 0.27;
}
async function playMultHits(ev, col) {
  {
    const m = ultById(ev.id, (U(ev.unitId) || {}).type), part = (l, f) => (l || []).filter((h) => !h.fogged && U(h.unitId)).map(f);
    const bits = [...part(ev.hits, (h) => nm(U(h.unitId)) + ' −' + h.damage), ...part(ev.drains, (d) => nm(U(d.unitId)) + ' −' + d.damage), ...part(ev.heals, (h) => nm(U(h.unitId)) + ' +' + h.heal)];
    if (m && bits.length) logNote(m.name + ': ' + bits.join(', ') + '.', ev.team === 'player' ? 'p' : 'e');
  }
  (ev.heals || []).forEach(helpedUp); for (const h of ev.heals || []) { const a = U(h.unitId), av = views.get(h.unitId); if (!a || !av || unseen(a)) continue; const q = uPos(a); fx.text('+' + h.heal, q, { color: '#7fe0a2' }); fx.ring(q, 0x7fe0a2, { max: 1.1, life: 0.5 }); setFrac(av, h.hpAfter / a.maxHp); av.dirty = true; }
  if ((ev.heals || []).length) sfx.select();
  for (const d of ev.drains || []) { const a = U(d.unitId), av = views.get(d.unitId); if (!a || !av) continue; fx.text('-' + d.damage + ' FRENZY', uPos(a), { color: '#ff6a80', size: 0.8 }); setFrac(av, d.hpAfter / a.maxHp); av.dirty = true; }
  const hits = (ev.hits || []).filter((h) => !h.fogged);
  for (const h of hits) { await abilityHitFx(h, col); await sleep(70); }
  if (hits.length) await finishHits(hits, col);
}
async function playMTick(ev) {
  const m = ev.id === SHIELD.id ? { name: 'Therma\'s dome', color: 0x7cc0ff } : ultById(ev.id, (U(ev.unitId) || {}).type) || { name: DROPS[ev.id].ult.name, color: DROPS[ev.id].color }, u = U(ev.unitId), mine = ev.team === 'player';
  if (ev.ended && ev.id === 'fireAura' && u) { const v = views.get(u.id); if (v) { setFrac(v, u.hp / u.maxHp); v.dirty = true; } }
  if (ev.ended) { syncZones(); if (u && u.alive) logLine(m.name + ' fades.', mine ? 'p' : 'e'); return; }
  if (u) { const p = uPos(u); if (ev.id === 'infernoAura') { sfx.lava(); fx.ring(p, m.color, { max: 2.6, life: 0.6 }); fx.burst(up(p, 0.4), m.color, { count: 30, speed: 2.6, size: 0.26 }); } }
  await playMultHits(ev, m.color);
  await sleep(260);
}
// Zone decals: one glowing square per tile of each active zone.
const zoneTex = (() => { let t = null; return () => {
  if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 6, 32, 32, 44); gr.addColorStop(0, 'rgba(255,255,255,0.25)'); gr.addColorStop(1, 'rgba(255,255,255,0.7)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(3, 3, 58, 58);
  t = new THREE.CanvasTexture(c); return t;
}; })();
// Boss attacks that land next turn: purple, with their own sign (a struck-out shield = nothing parries this), not only a colour
const tellTex = (() => { let t = null; return () => {
  if (t) return t;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 12, 64, 64, 88); gr.addColorStop(0, 'rgba(208,76,255,0.3)'); gr.addColorStop(1, 'rgba(208,76,255,0.75)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#d04cff'; g.lineWidth = 8; g.strokeRect(6, 6, 116, 116);
  g.fillStyle = '#2a0638'; g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(64, 30); g.lineTo(90, 40); g.quadraticCurveTo(92, 78, 64, 98); g.quadraticCurveTo(36, 78, 38, 40); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = '#2a0638'; g.lineWidth = 17; g.beginPath(); g.moveTo(34, 96); g.lineTo(94, 32); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 8; g.stroke();
  t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}; })();
let zoneSig = '', groundFire = null;
function syncZones(force = false) {
  const zs = state && state.zones ? state.zones : [];
  const sig = zs.map((z) => z.id + z.x + ',' + z.z + z.team + (z.tiles ? z.tiles[0].x + '.' + z.tiles[0].z : '')).join('|');
  if (!force && sig === zoneSig) return;
  zoneSig = sig;
  for (const c of zoneGroup.children) { c.geometry.dispose(); c.material.dispose(); }
  zoneGroup.clear();
  const fire = zs.filter((z) => z.id === 'meltdown').flatMap((z) => z.tiles.map((t) => world(t.x, t.z)));   // v2.198 burning ground: flames until it goes out
  if (fire.length || groundFire) { if (!groundFire || !fx.items.includes(groundFire)) groundFire = fx.flames({}); groundFire.burn(fire); if (!fire.length) groundFire = null; }
  for (const zn of zs) {
    const m = Object.values(MONSTER_ULTS).find((x) => x.id === zn.id); if (!m) continue;   // the commander's auras have their own circle (syncRings)
    const mat = new THREE.MeshBasicMaterial({ map: zoneTex(), color: m.color, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending });
    const geo = new THREE.PlaneGeometry(TS - 0.04, TS - 0.04);
    for (let z = zn.z - zn.r; z <= zn.z + zn.r; z++) for (let x = zn.x - zn.r; x <= zn.x + zn.r; x++) {
      if (x < 0 || z < 0 || x >= SIZE || z >= SIZE || terrainAt(state, x, z) === 'Void' || (zn.tiles && !zn.tiles.some((t) => t.x === x && t.z === z))) continue;
      const q = new THREE.Mesh(x === zn.x - zn.r && z === zn.z - zn.r ? geo : geo.clone(), mat.clone()), p = world(x, z);
      q.rotation.x = -Math.PI / 2; q.position.set(p.x, p.y + 0.06, p.z); q.renderOrder = 2; q.userData.zone = zn.id; zoneGroup.add(q);
    }
    geo.dispose(); mat.dispose();
  }
}
// White / Tree / Fire Aura: a glowing circle on the ground around whoever carries it, walking along with the piece (auraRing.js).
const rings = new Map();
function syncRings(T, dt) {
  const want = new Map();
  if (state && started) {
    for (const zn of state.zones || []) if (DROPS[zn.id] && (U(zn.by) || {}).alive) want.set(zn.by + zn.id, [zn.id, zn.by, zn.r]);
    for (const u of state.units) if (u.solo && u.alive) want.set(u.id + 'fireAura', ['fireAura', u.id, 1]);
  }
  for (const [k, [id, by, r]] of want) if (!rings.has(k)) { const ring = createAuraRing(DROPS[id].color, (r + 0.5) * TS); scene.add(ring.group); rings.set(k, { ring, by, k: 0 }); }
  for (const [k, o] of rings) {
    o.k = Math.max(0, Math.min(1, o.k + dt * (want.has(k) ? 2.5 : -2.5))); const v = views.get(o.by);
    if ((!want.has(k) && o.k <= 0) || !v) { o.ring.dispose(); rings.delete(k); continue; }
    o.ring.group.position.set(v.root.position.x, uPos(U(o.by) || v).y + 0.09, v.root.position.z); o.ring.tick(T, o.k);
  }
}
// Inferno Aura / Blood Frenzy: a glow on the unit while it lasts.
function syncMultFx(v, T) {
  const u = U(v.id), aura = !!(u && u.alive && ((u.status && u.status.infernoAura) || (u.type === 'thermaFire' && !auraOn()))), fr = !!(u && u.alive && u.status && u.status.bloodFrenzy);
  if (aura && !v.infFx) { v.infFx = fxSprite(MONSTER_ULTS.flameDragon.color, 2.6, 2.6, 0.5); v.root.add(v.infFx); }
  if (v.infFx) { v.infFx.visible = aura; if (aura) { const k = 0.5 + 0.5 * Math.sin(T * 7 + v.phase); v.infFx.material.opacity = 0.65 + 0.3 * k; v.infFx.scale.set(2.4 + 0.3 * k, 2.2 + 0.4 * k, 1); } }
  if (fr && !v.frzFx) { v.frzFx = fxSprite(MONSTER_ULTS.shadowFiend.color, 1.5, 1.8, 0.75); v.root.add(v.frzFx); }
  if (v.frzFx) { v.frzFx.visible = fr; if (fr) v.frzFx.material.opacity = 0.4 + 0.25 * Math.abs(Math.sin(T * 4.5 + v.phase)); }
}
function leaderPortrait(L, team) {
  if (L.rival) return { src: rivalPortraitURL(L.rival.id), pixel: !isDrawn(L.rival) };
  const e = portraitEntry(L.cmd); if (e) return e;
  return { src: monsterThumb('symbol', team, 128, L.cmd), pixel: false };
}
// commander ULT cast pose on a sprite: a drawn 'ult' sequence plays through (held on its last frame), else the
// ult / attack pose is held (v2.50.3)
function castUlt(sv, extra = 0, from = 0) {   // from = the drawing a sequence starts on
  const castPose = sv && sv.ink && sv.ink.has && (sv.ink.has('ult') ? 'ult' : sv.ink.has('attack') ? 'attack' : null);
  if (!castPose) return;
  const seqMs = castPose === 'ult' && sv.ink.seq && sv.ink.seq('ult') ? sv.ink.play('ult', from) : (sv.ink.setFrame(castPose), 0);
  const hold = Math.max(1850, seqMs + 350) + extra;
  sv.castUntil = gameNow() + hold; after(hold + 50, () => { if (sv.ink.state === castPose) sv.ink.setFrame(restFrame(sv)); });
}
// v2.186 art that only winds up in its ULT drawings (Cleo's raised staff) lets go with a 'release' sequence
function letGo(sv) {
  if (!(sv && sv.ink && sv.ink.seq && sv.ink.seq('release'))) return;
  sv.castUntil = 0; const ms = sv.ink.play('release'); after(ms + 60, () => { if (sv.ink.state === 'release') sv.ink.setFrame(restFrame(sv)); });
}
const playUlt = steady(ultScene);
// What the found ULTs look like. Returns false for the ones that look like the ULT they come from.
async function dropScene(ev, name, sp, mine) {
  const d = swapped(state, ev.team) && DROPS[swapped(state, ev.team)]; if (!d) return false;
  const c = d.color, hex = '#' + c.toString(16).padStart(6, '0'), side = mine ? 'p' : 'e', id = ev.id, some = (n) => n + ' enem' + (n === 1 ? 'y' : 'ies');
  const say = up(sp.clone().lerp(world((SIZE - 1) / 2, (SIZE - 1) / 2), 0.3), 1.7);   // words about the commander lean toward the middle, or a corner cuts them off
  const over = async (ids, text, size = 0.6) => { for (const q of ids) { const u = U(q), v = views.get(q); if (!u || unseen(u)) continue; const p = uPos(u); fx.ring(p, c, { max: 1.4, life: 0.6 }); fx.burst(up(p, 0.7), c, { count: 14, speed: 1.4, size: 0.2, life: 0.6 }); if (v) v.flashT = 0.3; fx.text(text, up(p, 1.2), { color: hex, size, life: 1.3 }); await sleep(60); } syncStatus(); };
  const tiles = (list) => { for (const t of list) { const p = world(t.x, t.z); if (fx.inked) fx.dab(p, c); else fx.ring(p, c, { max: 1.15, life: 0.58 }); fx.burst(up(p, 0.15), c, { count: 8, speed: 1.4, size: 0.2, life: 0.6 }); } };
  const land = async (hits) => { for (const h of hits) if (!h.fogged) { await abilityHitFx(h, c, true); await sleep(80); } await finishHits(hits.filter((h) => !h.fogged), c); };
  if (id === 'quotaDome') { await domeFx.play(ev); return true; }
  if (id === 'curfew') { tiles(ev.area); sfx.bright(); await sleep(200); await over(ev.units, 'CURFEW', 0.75); logLine(name + ': ' + some(ev.units.length) + ' can\'t attack or use abilities next turn.', side); return true; }
  if (id === 'inkStorm') { tiles(ev.area); sfx.lava(); await sleep(220); await land(ev.hits); await over(ev.units, 'MARKED'); logLine(name + ': ' + some(ev.hits.length) + ' hit and marked (+25% from your next hits).', side); return true; }
  if (id === 'tidalWave') {
    const rows = rowsOf(state, ev.z, d.ult.rows); sfx.lava();
    for (const z of rows) { fx.wave(world(Math.floor(SIZE / 2), z), c, { size: 4.6 }); for (let x = 0; x < SIZE; x++) { fx.burst(up(world(x, z), 0.2), x % 2 ? c : 0xe8fbff, { count: 7, speed: 2.2, size: 0.22, life: 0.7 }); if (x % 4 === 3) await sleep(30); } }
    await land(ev.hits); logLine(name + ' rolls over ' + rows.length + ' rows: ' + some(ev.hits.length) + ' hit.', side); return true;
  }
  if (id === 'closingTime') { sfx.crit(); await land(ev.hits); logLine(name + ': ' + some(ev.hits.length) + ' fall' + (ev.hits.length === 1 ? 's' : '') + '.', side); return true; }
  if (id === 'rally') { sfx.bright(); await over(ev.units, 'RALLIED'); logLine(name + ': +' + Math.round(CMD.hypeDmg * 100) + '% damage and +1 move for your whole squad, this turn and the next.', side); return true; }
  if (id === 'tombSeal') { const u = U(ev.unitId), p = uPos(u); for (let i = 1; i <= 8; i++) { fx.burst(up(sp.clone().lerp(p, i / 8), 0.9), i % 2 ? c : 0xe2b84a, { count: 6, speed: 0.8, size: 0.2, life: 0.5 }); await sleep(25); } sfx.parry(); await over([u.id], 'SEALED', 0.9); logLine(name + ' freezes <b>' + nm(u) + '</b> until your next turn.', side); return true; }
  if (id === 'stolenMinute') { const s2 = symbolOf(state, mine ? 'enemy' : 'player') || livingUnits(state, mine ? 'enemy' : 'player')[0]; sfx.tick(); if (s2) await over([s2.id], '−' + ev.ap + ' AP', 1.1); logLine(name + ': they start their next turn with ' + ev.ap + ' AP less.', side); return true; }
  if (id === 'steamCurtain') { for (const u of livingUnits(state, ev.team)) { fx.burst(up(uPos(u), 0.5), c, { count: 20, speed: 1.4, size: 0.4, life: 1.2 }); } logLine(name + ': nobody of yours can be targeted until your next turn.', side); return true; }
  if (id === 'whiteAura') { fx.text(d.ult.shout, say, { color: '#ffffff', size: 1.1, life: 1.6 }); sfx.bright(); await playMultHits(ev, c); logLine(name + ': 2 tiles for 1 AP, and everybody in the circle heals ' + d.ult.heal + ' a turn.', side); return true; }
  if (id === 'treeAura') { fx.text('ROOTED', say, { color: hex, size: 0.9, life: 1.5 }); sfx.block(); logLine(name + ': everybody in the circle takes ' + Math.round(d.ult.cut * 100) + '% less. The commander stands still for ' + d.ult.turns + ' turns.', side); return true; }
  if (id === 'fireAura') { const v = views.get(ev.unitId), u = U(ev.unitId); if (v) { setFrac(v, u.hp / u.maxHp); v.dirty = true; } fx.text('+' + d.ult.atk + ' ATK', say, { color: hex, size: 1.1, life: 1.5 }); sfx.lava(); logLine(name + ': <b>' + nm(u) + '</b> fights in person for ' + d.ult.turns + ' turns. The squad deals ' + Math.round(d.ult.weak * 100) + '% less.', side); return true; }
  return false;
}
async function ultScene(ev) {
  armFinish(ev.team, { kind: 'cmd' });
  const L = leaderOf(ev.team), col = L.glow, F = L.fx, sym = symbolOf(state, ev.team), sv = sym && views.get(sym.id);
  const fl = fieldLeader(state, ev.team), cv = (fl && views.get(fl.id)) || sv, who = cv && cv !== sv ? fl : sym;   // whoever casts: the camera and the glow go there (v2.186)
  const sp = who ? uPos(who) : world(0, 0), mine = ev.team === 'player', ultName = L.ult;
  logLine('<b>' + L.name + '</b> unleashes <b>' + ultName + '</b>!', mine ? 'p' : 'e');
  if (cv) { cv.flashT = 0.5; focusOn([who], 0.5); }
  // v2.50.3: a commander sprite with pose art strikes its ULT (else attack) pose while casting
  // v2.55 a fielded commander (Orphan Man on the field) casts it himself, not the advisor standing at the back
  const calm = !!(ultDef(state, ev.team) || {}).aura;   // White / Fire / Tree Aura: a glowing circle, never the flame (Justin)
  const cut = settings.juice && ui2 && !fx.reduced, close = cut && (ev.id === 'glassesOff' || ev.id === 'humanDrug') && (!L.rival || L.rival.id === 'mayor');
  if (!close) castUlt(cv, !calm && auraOn() && cv ? powerOf(auraId(U(cv.id))).ms : 0);   // the pose holds while the power gathers
  if (!calm) await powerUp(cv); if (!cut) scareCrows();
  if (cut) {   // v2.33: anime cut-in first, then the board effect
    sfx.ultDrop();
    const pic = leaderPortrait(L, ev.team);
    // v2.100 Therma: the close-up of her taking her glasses off; the piece on the board carries on from there (glasses in hand)
    const shown = close && await glassesShot.play({ color: '#' + (ev.effect === 'hype' ? 'ff6aa8' : '8fb4ff'), name: L.name, ult: ultName, skin: wornSkin(L.rival ? L.rival.id : 'therma', ev.team) });
    if (close) castUlt(cv, 0, 2);
    if (!shown) await ui2.cutIn({ side: ev.team, color: '#' + (col >>> 0).toString(16).padStart(6, '0'), src: pic.src, pixel: pic.pixel, name: L.name, ult: ultName }); scareCrows();
  }
  if (!calm) powerRelease(cv); letGo(cv); fx.splashCast(sp, col);
  sfx.crit(); fx.flash(up(sp, 1.1), col, { size: 4.2 }); if (!fx.inked) fx.ring(sp, col, { max: 3.6, life: 0.8 }); fx.burst(up(sp, 0.9), col, { count: 50, speed: 3.4, size: 0.26 }); fx.kick(0.3);
  if (!cut) banner(ultName.toUpperCase(), mine ? 'p' : 'e', L.name.toUpperCase() + ' · ULTIMATE');
  await sleep(cut ? 380 : 700);
  if (ev.dive) await playDive(ev.dive);
  { const tg = [...(ev.area || []), ...(ev.units || []).map(U), ...(ev.hits || []).filter((h) => !h.fogged).map((h) => U(h.unitId)), ev.unitId && U(ev.unitId)].filter(Boolean); if (tg.length) await camWait(tg); }   // close view: from the caster to whoever it lands on
  if (await dropScene(ev, ultName, sp, mine)) { /* a found ULT (ultDrops.js) */ } else if (ev.id === 'sands') {
    const [c1, c2] = F.row || [0xff7a1a, 0xffc04a];
    for (let x = 0; x < SIZE; x++) { const p = world(x, ev.z); fx.burst(up(p, 0.2), x % 2 ? c1 : c2, { count: 14, speed: 2.4, size: 0.24, life: 0.8 }); fx.ring(p, c1, { max: 1.1, life: 0.5 }); if (x % 3 === 2) await sleep(40); }
    if (F.row) sfx.hit(); else sfx.lava();
    for (const h of ev.hits) { if (h.fogged) continue; await abilityHitFx(h, c1, true); await sleep(90); }
    await finishHits(ev.hits.filter((h) => !h.fogged), c1);
    logLine((F.rowText || 'A molten rift splits row') + ' ' + (ev.z + 1) + (ev.hits.length ? ' — ' + ev.hits.length + ' ' + (F.caught || 'caught burning') + '.' : '.'), mine ? 'p' : 'e');
  } else if (ev.id === 'rewrite') {
    // v2.33 Cleo's staff: a gold square, then every caught piece flashes into its new element (or sprouts wings).
    const elCol = ev.el ? CONFIG.elements[ev.el].color : 0xf4f8ff;
    for (const t of ev.area) { const p = world(t.x, t.z); if (fx.inked) fx.dab(p, 0xffd24a); else fx.ring(p, 0xffd24a, { max: 1.15, life: 0.58 }); fx.burst(up(p, 0.15), 0xffd24a, { count: 8, speed: 1.2, size: 0.18, life: 0.6 }); }
    sfx.bright(); await sleep(260);
    for (const id of ev.units) {
      const u = U(id), p = uPos(u), v = views.get(id); if (unseen(u)) continue;
      fx.flash(up(p, 0.8), elCol, { size: 2.4 }); fx.burst(up(p, 0.8), elCol, { count: 26, speed: 2, size: 0.24 }); if (v) v.flashT = 0.35;
      fx.text(ev.effect === 'wings' ? 'WINGS' : (ev.el === 'Neutral' ? '⚙ NEUTRAL' : ev.el.toUpperCase()), up(p, 1.2), { color: '#' + elCol.toString(16).padStart(6, '0'), size: 0.75, life: 1.2 });
      await sleep(90);
    }
    syncStatus();
    const nf = ev.units.filter((id) => U(id).team !== ev.team).length, nm2 = ev.units.length - nf;
    logLine(ultName + ': ' + (ev.effect === 'wings' ? 'wings for ' : 'turns into ' + ev.el + ': ') + (ev.units.length ? nm2 + ' of ' + (mine ? 'yours' : 'theirs') + ', ' + nf + ' of ' + (mine ? 'theirs' : 'yours') : 'nobody') + ' (until the end of ' + (mine ? 'your' : 'their') + ' second turn from now).', mine ? 'p' : 'e');
  } else if (ev.id === 'resurrection') {
    const u = U(ev.unitId), v = views.get(u.id), p = uPos(u);
    v.root.position.copy(p); v.root.visible = true; v.hp.sprite.visible = true; v.frac = v.shown = v.ghost = 0; v.dirty = true;
    const rc = F.revive || 0xfff0b0;
    fx.burst(up(p, 0.6), rc, { count: 50, speed: 3, size: 0.28 }); fx.ring(p, rc, { max: 2.4 }); sfx.select();
    await tween(520, (k) => { v.root.scale.setScalar(Math.max(0.001, ease.out(k))); v.root.position.y = p.y + (1 - k) * 0.8; });
    v.root.scale.setScalar(1); v.root.position.copy(p); setFrac(v, u.hp / u.maxHp); syncStatus();
    fx.text('REVIVED', up(p, 0.2), { color: '#fff0b0', size: 0.9, life: 1.2 });
    logLine('<b>' + nm(u) + '</b> rises again at ' + u.hp + ' HP, shielded.', mine ? 'p' : 'e');
  } else if (ev.id === 'humanDrug') {   // v2.194 Therma on the field: free, stronger Glasses Off for this turn
    for (const c of [0xb8a8ff, 0xff6aa8]) { fx.ring(sp, c, { max: 4.5, life: 0.9 }); await sleep(140); }
    fx.text('GLASSES OFF ×' + ev.times, up(sp, 1.4), { color: '#d9c8ff', size: 1, life: 1.4 });
    logLine(ultName + ': ' + ev.times + ' free, stronger uses of Glasses Off this turn.', mine ? 'p' : 'e');
  } else if (ev.id === 'overclock') {
    fx.text('×2 AP', up(sp, 1.4), { color: '#38e6f0', size: 1.3, life: 1.3 });
    for (const u of livingUnits(state, ev.team)) { if (unseen(u)) continue; const p = uPos(u); fx.ring(p, 0x38e6f0, { max: 1.2, life: 0.5 }); }
    logLine(ultName + ': ' + state.ap + ' AP this turn.', mine ? 'p' : 'e');
  } else if (ev.id === 'lastMarch') {
    for (const u of livingUnits(state, ev.team)) if (u.free && !unseen(u)) { const p = uPos(u); fx.ring(p, 0xd8f0ff, { max: 1.6, life: 0.6 }); fx.text('FREE MOVE + ATTACK', up(p, 1.1), { color: '#d8f0ff', size: 0.5, life: 1.3 }); await sleep(60); }
    logLine(ultName + ': every monster gets one free move and one free attack.', mine ? 'p' : 'e');
  } else if (ev.id === 'lifeBreak') {
    const u = U(ev.unitId), p = uPos(u), v = views.get(u.id);
    // An emerald-gold beam from Phattra to the target, then the freeze.
    for (let i = 1; i <= 8; i++) { const q = sp.clone().lerp(p, i / 8); fx.burst(up(q, 0.9), i % 2 ? 0x46e0a0 : 0xe2b84a, { count: 6, speed: 0.8, size: 0.2, life: 0.5 }); await sleep(25); }
    sfx.parry(); fx.flash(up(p, 0.8), 0x9ff5d0, { size: 2.6 }); fx.ring(p, 0x46e0a0, { max: 1.8, life: 0.6 }); fx.burst(up(p, 0.7), 0xbff8ff, { count: 36, speed: 2.4, size: 0.24, life: 0.8 });
    if (v) v.flashT = 0.4;
    fx.text('FROZEN', up(p, 1.2), { color: '#9ff5d0', size: 0.9, life: 1.3 });
    logLine('<b>Life-Break</b> freezes ' + (mine ? 'enemy ' : 'your ') + '<b>' + nm(u) + '</b> until ' + (mine ? 'your' : 'their') + ' next turn.', mine ? 'p' : 'e');
  } else if (ev.id === 'maelstrom') {   // v2.64 the story commander's borrowed Maelstrom
    syncZones(); sfx.lava(); if (ev.area.length) fx.wave(world(ev.area[Math.floor(ev.area.length / 2)].x, ev.area[Math.floor(ev.area.length / 2)].z), 0x3fb8ff, { size: 4.2 });
    for (const t of ev.area) { const p = world(t.x, t.z); if (fx.inked) fx.dab(p, 0x3fb8ff); else fx.ring(p, 0x3fb8ff, { max: 1.15, life: 0.58 }); fx.burst(up(p, 0.15), 0x3fb8ff, { count: 9, speed: 1.6, size: 0.2, life: 0.6 }); }
    await sleep(200);
    logLine(ultName + ': ' + ev.hits.length + ' caught in the current.', mine ? 'p' : 'e');
    await playMultHits(ev, 0x3fb8ff);
  } else if (ev.id === 'glassesOff' || ev.id === 'crimsonWave') {
    // v2.39 Therma takes her glasses off (CALM lilac / HYPE pink) or Kael's crimson cross.
    const c1 = ev.id === 'crimsonWave' ? 0xe0304a : ev.effect === 'hype' ? 0xff6aa8 : 0xb8a8ff;
    for (const t of ev.area) { const p = world(t.x, t.z); if (fx.inked) fx.dab(p, c1); else fx.ring(p, c1, { max: 1.15, life: 0.58 }); fx.burst(up(p, 0.15), c1, { count: 8, speed: 1.4, size: 0.2, life: 0.6 }); if (ev.id === 'crimsonWave') await sleep(30); }
    if (ev.id === 'crimsonWave') {
      sfx.lava();
      for (const h of ev.hits) { await abilityHitFx(h, c1, true); await sleep(80); }
      await finishHits(ev.hits, c1);
      logLine(ultName + ': ' + ev.damage + ' penalty damage to ' + ev.hits.length + ' enem' + (ev.hits.length === 1 ? 'y' : 'ies') + '.', mine ? 'p' : 'e');
    } else {
      sfx.bright(); await sleep(200);
      for (const id of ev.units) { const u = U(id), p = uPos(u), v = views.get(id); if (unseen(u)) continue; fx.flash(up(p, 0.8), c1, { size: 2.2 }); if (v) v.flashT = 0.3; fx.text(ev.effect === 'hype' ? 'HYPED' : 'CALM', up(p, 1.2), { color: '#' + c1.toString(16).padStart(6, '0'), size: 0.75, life: 1.2 }); await sleep(80); }
      syncStatus();
      logLine(ultName + ': ' + ev.units.length + (ev.effect === 'hype' ? ' of ' + (mine ? 'yours' : 'theirs') + ' hyped (+' + Math.round(CMD.hypeDmg * 100) + '% damage, +1 move).' : ' enem' + (ev.units.length === 1 ? 'y' : 'ies') + ' calmed: no attacks or abilities next turn.'), mine ? 'p' : 'e');
    }
  } else if (ev.id === 'slam') {   // v2.243 Seraphina jumps in from the base and back
    await playSlam(cv, sp, world(ev.x, ev.z), ev, 0x58bfff, fx, true);
    logLine(ultName + ': ' + stopText(ev.hits, ev.units, mine), mine ? 'p' : 'e');
  } else if (ev.id === 'masterstroke') {
    const u = U(ev.unitId), p = uPos(u), v = views.get(u.id), fx = onlySeen(fxAll, u);
    for (let i = 1; i <= 8; i++) { const q = sp.clone().lerp(p, i / 8); fx.burst(up(q, 0.9), i % 2 ? 0xfff0b0 : 0xffffff, { count: 6, speed: 0.8, size: 0.2, life: 0.5 }); await sleep(25); }
    sfx.bright(); fx.flash(up(p, 0.8), 0xfff4d0, { size: 2.6 }); fx.ring(p, 0xfff0b0, { max: 1.8, life: 0.6 }); if (v) v.flashT = 0.4;
    fx.text('MASTERSTROKE', up(p, 1.2), { color: '#fff4d0', size: 0.8, life: 1.3 }); syncStatus();
    logLine('<b>' + nm(u) + '</b>' + (ev.cleansed ? ' is cleansed and' : '') + ' gets a free move + attack; its next hit ignores DEF.', mine ? 'p' : 'e');
  } else if (ev.id === 'ward') {
    for (const id of ev.units) { const u = U(id), p = uPos(u); if (unseen(u)) continue; fx.ring(p, 0x9fd8ff, { max: 1.4, life: 0.6 }); fx.burst(up(p, 0.7), 0x9fd8ff, { count: 14, speed: 1.2, size: 0.2, life: 0.6 }); await sleep(50); }
    syncStatus(); sfx.block();
    logLine(ultName + ': every monster of ' + (mine ? 'yours' : 'theirs') + ' shielded for ' + CMD.wardHp + ' damage.', mine ? 'p' : 'e');
  } else if (ev.id === 'fogfall') {
    for (const u of livingUnits(state, ev.team)) { const p = uPos(u); fx.burst(up(p, 0.5), F.fog || 0xbfdcff, { count: 20, speed: 1.4, size: 0.4, life: 1.2 }); }
    logLine(ultName + ': ' + (mine ? 'your units are' : 'the enemy is') + ' hidden until ' + (mine ? 'your' : 'their') + ' next turn.', mine ? 'p' : 'e');
  }
  if (cv) sayFor('ult', cv.id);
  await sleep(300);
}
async function playCmdEvent(ev) {
  if (ev.type === 'burn') {
    const v = views.get(ev.unitId); if (!v) return;
    const p = uPos(U(ev.unitId));
    await camWait([U(ev.unitId)]);
    const bc = burnColor(ev.unitId);
    logNote('<b>' + nm(U(ev.unitId)) + '</b> burns for ' + ev.damage + '.', sideOf(U(ev.unitId)));
    sfx.lava(); fx.text('-' + ev.damage, p, { color: '#' + bc.toString(16).padStart(6, '0') }); fx.burst(up(p, 0.4), bc, { count: 18, speed: 2.2 });
    setFrac(v, ev.hpAfter / U(ev.unitId).maxHp); v.dirty = true;
    await sleep(340);
    if (ev.killed) await deathAnim(v, 0xff6a20);
  } else if (ev.type === 'passive' && ev.id === 'grace') {
    for (const h of ev.heals) { const u = U(h.unitId), v = views.get(h.unitId); if (!u || !v || unseen(u)) continue; const p = uPos(u); fx.text('+' + h.heal, p, { color: '#7fe0a2' }); fx.ring(p, 0xfff0b0, { max: 1.1, life: 0.5 }); setFrac(v, h.hpAfter / u.maxHp); v.dirty = true; }
    if (ev.heals.length) { sfx.select(); const L = leaderOf(ev.team); logLine((ev.name || L.name + '\'s ' + L.passive) + ' heals ' + ev.heals.length + ' monster' + (ev.heals.length > 1 ? 's' : '') + '.', ev.team === 'player' ? 'p' : 'e'); await sleep(420); }
  } else if (ev.type === 'passive' && ev.id === 'clearHead') {
    for (const id of ev.ids) { const u = U(id); if (!u || unseen(u)) continue; const p = uPos(u); fx.ring(p, 0x6ec8ff, { max: 1.2, life: 0.5 }); fx.text('CLEAR HEAD', up(p, 1.1), { color: '#9fe0ff', size: 0.55, life: 1.1 }); }
    syncStatus(); const L = leaderOf(ev.team); logLine(L.name + '\'s ' + L.passive + ' clears ' + ev.ids.length + ' unit' + (ev.ids.length > 1 ? 's' : '') + '.', ev.team === 'player' ? 'p' : 'e'); await sleep(300);
  } else if (ev.type === 'passive' && ev.id === 'lifeBreakReady') {
    logLine((ev.team === 'player' ? '★ Life-Break is ready again — tap the gold ULT button.' : '⚠ Enemy Phattra\'s Life-Break is ready again.'), ev.team === 'player' ? 'p' : 'e');
  } else if (ev.type === 'passive' && ev.id === 'uplink') {
    const sym = symbolOf(state, ev.team); if (sym) fx.text('+1 AP', up(uPos(sym), 1.4), { color: '#38e6f0', size: 1.0 });
    const L = leaderOf(ev.team); logLine(L.name + '\'s ' + L.passive + ': +1 AP this turn.', ev.team === 'player' ? 'p' : 'e'); await sleep(300);
  }
}

/* ------------------------------ character dialog (v2.57) ------------------------------ */
// Short lines between your commander and capsules. Words: dialogLines.js. When / how: chatter.js. Never awaited.
let chat = null;
const whoIs = (u) => u.adv || u.cmd || u.type;   // an advisor holding the back line speaks as themselves
const talker = (u) => ({ id: u.id, who: whoIs(u), name: nm(u), leader: !u.adv && !!u.cmd });
// `forId`: only that piece may react (the one who was shielded or healed)
function sayFor(kind, id = null, forId = null) {
  if (kind === 'start') readyVoices();
  if (!chat || !started || state.winner || (match.mode === 'mission' && (STORY_BATTLES[match.fight] || {}).quiet)) return;
  const u = id && U(id); if (kind !== 'start' && (!u || u.team !== 'player' || isProp(u))) return;
  const side = state.units.filter((o) => o.team === 'player' && o.alive && !isProp(o) && (!forId || o.id === forId || o === u));
  return chat.note(kind, u ? talker(u) : null, side.map(talker));
}
function sayDeath(v, by) {
  const u = v && U(v.id); if (!u || isProp(u)) return;
  bark(u.id, 'ahhh');
  const said = u.team === 'player' ? sayFor('fall', u.id) : sayFor('ko', by), k = by && U(by), tk = runToken;
  if (!said && k && k.team !== u.team) setTimeout(() => { if (tk === runToken) bark(by, 'ko'); }, 900);   // after the scream; not when the bubble already has a line for it
}
function sayFace(u) {
  const id = whoIs(u), e = portraitEntry(id);
  return e ? e.src : portraitOf(id) || (u.adv || u.cmd ? leaderPortrait(leaderOf(u.team), u.team).src : monsterThumb(u.type, u.team, 96));
}
const sayV = new THREE.Vector3();
chat = initChatter({
  reduced: matchMedia('(prefers-reduced-motion:reduce)').matches,
  enabled: () => settings.chatter !== false,
  onLine: (id, text) => { const t = text[0] === '*' ? '<i>' + text.slice(1).trim() + '</i>' : '“' + text + '”'; logNote('<b>' + nm(U(id)) + '</b>: ' + t, sideOf(U(id)), 'say'); },
  blocked: () => !started || menuOpen || !!state.winner || !!cine || !!aim || !!ultMode || !!target || document.body.classList.contains('tmOn') || $('cutIn').classList.contains('show') || (uf && uf.info.active) || glassesShot.info.active,
  speaker(id) {
    const u = U(id), v = u && views.get(id); if (!v || !u.alive || !v.root.visible) return null;
    sayV.copy(v.root.position); sayV.y += v.hp.sprite.position.y + 0.15; sayV.project(camera);
    const seen = sayV.z < 1 && Math.abs(sayV.x) < 1 && Math.abs(sayV.y) < 1, k = sayV.z < 1 ? 1 : -1;
    return { name: nm(u), img: sayFace(u), seen, x: (sayV.x * k * 0.5 + 0.5) * innerWidth, y: (-sayV.y * k * 0.5 + 0.5) * innerHeight };
  }
});

/* ------------------------------ voice lines (v2.253) ------------------------------ */
// "Hi!", "Ahhh!", "Dangerous!": which lines, who sounds like whom and how to add recordings = barks.js. Silent without recordings.
const picked = new Map();   // who was picked how often (pickLine)
const voices = createBarks({ now: () => performance.now(), play: (url, rate) => playClip(url, 0.9, { rate }), load: (url) => loadClip(url) });
fetch('assets/audio/voices/voices.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {})).then((h) => { voices.setHave(h); document.body.classList.toggle('hasVoices', voices.any); }).catch(() => {});
const voiceId = (u) => (cfgOf(u).isSymbol && state.rival && state.rival.team === u.team ? state.rival.id : whoIs(u));
// The one call for a character's voice, from anywhere: bark(unitId, line, n). n = how many crits in this attack so far.
// Never awaited, never pauses anything. true = somebody is heard.
function bark(id, line, n = 1) {
  const u = id && U(id); if (!voices.any || settings.voices === false || !u || !started || menuOpen || isProp(u) || unseen(u)) return false;
  if (cine || (uf && uf.info.active) || glassesShot.info.active || (match.mode === 'mission' && (STORY_BATTLES[match.fight] || {}).quiet)) return false;
  if (rush && (line === 'ow' || line === 'seriously')) return false;   // fast forward: only what matters
  return voices.say(u.id, voiceId(u), line, { sure: line === 'crit' && n > 1 });
}
function barkPick(id) {
  const u = U(id); if (!voices.any || !u || !started) return;
  const p = pickLine(picked, id, performance.now(), playerCanAct() && !canStillAct(state, u));
  if (settings.voices !== false && !menuOpen && !(chat && chat.talking)) voices.say(id, voiceId(u), p.line, { sure: p.sure });
}
const readyVoices = () => { if (voices.any && settings.voices !== false) voices.ready(state.units.filter((u) => !isProp(u)).map(voiceId)); };

/* ------------------------------ Ultimate Finish (v2.35) ------------------------------ */
// A ULT "arms" a finish window for the rest of that turn (Justin: two tiers, scored with points). Every KO the ULT's
// side lands in it scores the turn so far (FINISH_PTS): KOs, damage dealt, and the monster-count lead it leaves.
//   FULL finish (video or 3D cinematic + full splash card): the match-winning blow, or the score reaching FULL_AT
//     (2-3 KOs, a KO with massive damage, or a KO that leaves a big lead). Once per window, then it disarms.
//   LIGHT finish (~2.5 s: quick slow-mo punch-in on the target + a banner over the board): any other KO, once per window.
// Commander ULTs don't deal damage themselves, so the KOs come from the turn the ULT powers up; monster ULTs that KO on
// cast count too. Purely visual: the rules have already resolved everything, and a skip just ends the show early.
const FINISH_PTS = { ko: 3, dmgPer: 15, lead2: 2, lead3: 3 };
const FULL_AT = 9;
const finishArm = { player: null, enemy: null };
const turnKey = () => state && state.turnNumber + ':' + state.turn;
const foeHp = (team) => state.units.filter((u) => u.team !== team && !isProp(u)).reduce((a, u) => a + Math.max(0, u.alive ? u.hp : 0), 0);
const monCount = (team) => livingUnits(state, team).filter((u) => !isProp(u) && !cfgOf(u).isSymbol).length;
function finishScore(team, a) {
  const foe = team === 'player' ? 'enemy' : 'player';
  const kos = Math.max(0, a.foes - monCount(foe)), dmg = Math.max(0, a.hp - foeHp(team)), lead = monCount(team) - monCount(foe);
  const pts = kos * FINISH_PTS.ko + Math.floor(dmg / FINISH_PTS.dmgPer) + (lead >= 3 ? FINISH_PTS.lead3 : lead >= 2 ? FINISH_PTS.lead2 : 0);
  return { kos, dmg, lead, pts };
}
// Scores count from the start of the turn (the ULT itself has already resolved when its animation starts).
let turnBase = null;
function noteTurn() {
  if (!state || !state.units || (turnBase && turnBase.st === state && turnBase.key === turnKey())) return;
  turnBase = { st: state, key: turnKey(), hp: { player: foeHp('player'), enemy: foeHp('enemy') }, mons: { player: monCount('player'), enemy: monCount('enemy') } };
}
function armFinish(team, src) {
  const foe = team === 'player' ? 'enemy' : 'player', b = turnBase && turnBase.st === state && turnBase.key === turnKey() ? turnBase : null;
  preloadCine();
  finishArm[team] = { st: state, key: turnKey(), hp: b ? b.hp[team] : foeHp(team), foes: b ? b.mons[foe] : monCount(foe), light: false, ...src };
  if (uf) { const L = leaderOf(team), mu = src.unitId && U(src.unitId); uf.prefetch([mu ? mu.type : L && (L.rival ? L.rival.id : L.cmd)]); }
}
async function maybeFinish(v) {
  const u = U(v.id); if (!u || isProp(u) || !uf) return;
  const team = u.team === 'player' ? 'enemy' : 'player', a = finishArm[team];
  if (!a || a.st !== state || a.key !== turnKey()) return;
  const sc = finishScore(team, a), tier = state.winner === team || sc.pts >= FULL_AT ? 'full' : 'light';
  lastFinish = { team, tier, ...sc };
  if (tier === 'light' && a.light) return;
  if (tier === 'full') finishArm[team] = null; else a.light = true;
  if (!settings.juice || fx.reduced) return;
  await playFinish(team, a, v, tier);
}
const playFinish = steady(finishScene);
async function finishScene(team, a, v, tier) {
  let id, name, quote, kind, color, portrait, from;
  const mu = a.kind === 'mult' && U(a.unitId);
  if (mu) {
    const m = monsterUltOf(mu.type) || { name: 'Berserk', color: 0xff2a34 }; id = mu.type; name = nm(mu); kind = m.name; color = m.color;
    quote = FINISH_QUOTES[id] || DEFAULT_QUOTE; portrait = { src: portraitOf(mu.type) || monsterThumb(mu.type, mu.team, 128), pixel: false }; from = uPos(mu);
  } else {
    const L = leaderOf(team); if (!L) return;
    const sym = symbolOf(state, team);
    id = L.rival ? L.rival.id : L.cmd; name = L.name; kind = L.ult; color = L.glow;
    quote = FINISH_QUOTES[id] || DEFAULT_QUOTE; portrait = leaderPortrait(L, team); from = sym ? uPos(sym) : world(0, 0);
  }
  const hex = '#' + (color >>> 0).toString(16).padStart(6, '0');
  if (tier === 'full') logLine('<b>ULTIMATE FINISH</b> — ' + name + ': “' + quote + '”', team === 'player' ? 'p' : 'e');
  await uf.play({ id, name, kind, tier, color: hex, quote, portrait, cinematic: () => cinematic(from, v.root.position.clone(), color, v, tier === 'light'), stopCinematic: stopCine });
}
// The 3D fallback: ~2.7 s scripted camera. Low swoop around the caster, cut to the target, slow motion while the
// element erupts on its tile, heavy shake on impact. The camera is saved and put back exactly where it was.
let cine = null, lastFinish = null;
function cinematic(cp, tp, color, tv, light = false) {
  stopCine();
  return new Promise((res) => {
    cine = { t: light ? 1.1 : 0, dur: light ? 2.35 : 2.7, light, cp: cp.clone(), tp: tp.clone(), color, tv, res, scale: 1, hits: 0,
      saved: { pos: camera.position.clone(), quat: camera.quaternion.clone(), fov: camera.fov, target: controls.target.clone() } };
    const d = new THREE.Vector3(tp.x - cp.x, 0, tp.z - cp.z); if (d.lengthSq() < 1e-4) d.set(0, 0, 1); d.normalize();
    cine.dir = d; cine.base = Math.atan2(d.x, d.z);
    if (light) cine.hits = 1;   // the light tier starts straight on the target shot
    if (light) cineSfx.whoosh(0, 0.35); else { cineSfx.whoosh(0, 0.6); cineSfx.riser(1.3); }
    const me = cine; setTimeout(() => { if (cine === me) stopCine(); }, (me.dur - me.t) * 1000 + 1500);   // never hangs (e.g. WebGL context lost)
  });
}
function stopCine() {
  if (!cine) return;
  const c = cine; cine = null;
  camera.position.copy(c.saved.pos); camera.quaternion.copy(c.saved.quat); camera.fov = c.saved.fov; camera.updateProjectionMatrix();
  controls.target.copy(c.saved.target); fx.shake = Math.min(fx.shake, 0.05);
  c.res();
}
function updateCine(rdt) {
  const c = cine; c.t += rdt;
  const t = c.t, cp = c.cp, tp = c.tp, col = c.color;
  // v2.37.3 (Justin: the first version looked bad): medium, slightly high framing instead of a lens-on-the-floor
  // close-up (the toy-like pieces fall apart up close), a light-pillar strike that reads at a glance, and a
  // camera that never dips below the board.
  if (t < 1.1) {   // shot 1: slow orbit around the caster, pushing in as power gathers
    const k = ease.inOut(t / 1.1), ang = c.base + 0.95 - 1.35 * k, R = 6.6 - 2.0 * k;
    camera.position.set(cp.x + Math.sin(ang) * R, cp.y + 2.5 - 0.9 * k, cp.z + Math.cos(ang) * R);
    camera.lookAt(cp.x, cp.y + 1.15, cp.z); camera.fov = 48 - 8 * k; camera.updateProjectionMatrix();
    c.scale = 1;
    if (c.hits === 0) { c.hits = 0.5; fx.ring(cp, col, { max: 2.2, life: 1.0 }); fx.burst(up(cp, 0.3), col, { count: 26, speed: 1.2, size: 0.22, life: 1.2 }); }
    if (c.hits === 0.5 && t > 0.7) { c.hits = 1; sfx.windup(); fx.flash(up(cp, 1.3), col, { size: 3 }); fx.burst(up(cp, 1.2), col, { count: 46, speed: 3.6, size: 0.26 }); fx.ring(cp, col, { max: 3.2, life: 0.6 }); }
  } else {         // shot 2: cut to a raised 3/4 view of the target, slow motion, the strike lands
    const k = Math.min(1, (t - 1.1) / (c.dur - 1.1)), e = ease.out(k), side = new THREE.Vector3(c.dir.z, 0, -c.dir.x);
    const back = 7.2 - 2.0 * e;
    camera.position.set(tp.x + c.dir.x * back + side.x * 2.2, tp.y + 4.6 - 1.2 * e, tp.z + c.dir.z * back + side.z * 2.2);
    camera.lookAt(tp.x, tp.y + 0.6, tp.z); camera.fov = 44 - 6 * e; camera.updateProjectionMatrix();
    c.scale = t > 1.3 && t < 2.25 ? 0.3 : 1;   // time dilation around the impact
    if (c.hits === 1 && t > 1.22) {            // the pillar comes down from the sky
      c.hits = 1.5; beam(up(tp, 11), up(tp, 0.1), col, c.light ? 0.26 : 0.38);
    }
    if (c.hits === 1.5 && t > 1.32) {
      c.hits = c.light ? 3 : 2;
      cineSfx.impact(); if (!c.light) cineSfx.braam(0.02);
      fx.flash(up(tp, 0.7), col, { size: c.light ? 2.2 : 3 });
      fx.splashKo(tp, col, { big: !c.light });
      fx.burst(up(tp, 0.4), col, { count: c.light ? 50 : 80, speed: 4.2, size: 0.3, life: 1.1 });
      for (let i = 0; i < (c.light ? 2 : 5); i++) fx.burst(up(tp, 0.3 + i * 0.8), i % 2 ? 0xfff4d0 : col, { count: 14, speed: 1.3, size: 0.28, life: 1.0 });
      if (!fx.inked) { fx.ring(tp, col, { max: 3.0, life: 0.8 }); fx.ring(tp, 0xfff4d0, { max: 1.8, life: 0.5 }); }
      fx.kick(c.light ? 0.45 : 0.75); if (c.tv) flashUnit(c.tv);
    }
    if (c.hits === 2 && t > 1.7) { c.hits = 3; fx.ring(tp, col, { max: 4.6, life: 0.9 }); fx.burst(up(tp, 0.2), col, { count: 44, speed: 3.0, size: 0.28, life: 1.0 }); fx.kick(0.5); }
  }
  // never below the board surface
  const floor = (board ? world(0, 0).y : 0) + 1.0; if (camera.position.y < floor) camera.position.y = floor;
  if (t >= c.dur) stopCine();
}

/* ------------------------------ animation of events ------------------------------ */
const up = (v, y) => { const c = v.clone(); c.y += y; return c; };

async function animateMove(ev) {
  const v = views.get(ev.unitId); if (!v) return;
  if (ev.snap) { const u = U(ev.unitId); if (!unseen(u)) fx.text('STRING SNAPS', up(v.root.position, 0.2), { color: '#ffd98a', size: 0.7, life: 1.1 }); logNote('Kwame\'s string snaps.', sideOf(u), 'minor'); }
  if (isBones(U(ev.unitId)) && !unseen(U(ev.unitId))) rattle(0.16);
  v.walk = true; await walkPath(ev, v, onlySeen(fx, U(ev.unitId)), onlySeen(sfx, U(ev.unitId))); v.walk = false;
  if (ev.follow) await playFollow(ev);
}
// v2.240 Rio's Quick-Draw catches a walker on this step (no step = the whole leap). True = they fell there.
async function shotOnTheWay(ev, step) {
  const r = ev.react; if (!r || (step && ev.path[r.i] !== step)) return false;
  const v = views.get(ev.unitId), on = v.walk; if (v.ink) v.ink.lean = 0;
  await rio.reaction(ev, fx); v.walk = on; if (!r.hit.killed && v.ink && step && v.ink.has('walk')) v.ink.setFrame('walk');
  return !!r.hit.killed;
}
// v2.252 (Justin: "speed up grid movement with a sharp ease-out slide"): the whole way is one move that starts at full speed and
// brakes on the last tile, instead of a fresh step per tile. A long way takes barely longer than a short one.
const DASH = { start: 80, walk: 55, stride: 42, fly: 60 }, dashMs = (kinds) => kinds.reduce((n, k) => n + DASH[k], DASH.start);
async function dash(v, from, run, color, fx, sfx) {
  const kinds = run.map(({ q }) => (q.fly ? 'fly' : q.stride ? 'stride' : 'walk')), pts = [from, ...run.map((r) => r.p)], len = pts.slice(1).map((p, i) => p.distanceTo(pts[i]) || 1e-4), all = len.reduce((a, b) => a + b, 0);
  const team = (U(v.id) || {}).team, last = run.length - 1; let at = -1, smears = 0;
  await tween(dashMs(kinds), (k) => {
    let d = all * (1 - Math.pow(1 - k, 2.4)), i = 0; while (i < last && d > len[i]) d -= len[i++];
    if (i !== at) {   // onto the next tile: turn, a step, a little dust
      const a = pts[i], b = pts[i + 1]; if (at >= 0 && at !== i) fx.burst(up(a, 0.08), kinds[i] === 'walk' ? 0xcfe3ff : color, { count: 4, speed: 0.7, size: 0.14, life: 0.35, gravity: 0.4 });
      at = i; faceTo(v, a, b, 50); sfx[kinds[i] === 'walk' ? 'step' : 'swoosh'](); if (v.ink) v.ink.lean = -screenSide(b.clone().sub(a), v.sign || 1) * 0.17;
    }
    const f = Math.min(1, d / len[i]); v.root.position.lerpVectors(pts[i], pts[i + 1], f);
    if (kinds[i] === 'fly') v.root.position.y += (i ? 0.6 : 0.6 * f) * (i === last ? 1 - f : 1) + Math.sin(f * Math.PI) * 0.12; else v.root.position.y += Math.sin(f * Math.PI) * 0.09;
    if (v.ink && !unseen(U(v.id)) && smears < Math.min(3, run.length) && k > smears * 0.18 + 0.06) { smears++; inkSmear(v, team); }
  });
  const end = pts[pts.length - 1]; v.root.position.copy(end);
  fx.burst(up(end, 0.08), kinds[last] === 'walk' ? 0xcfe3ff : color, { count: 7, speed: 1.1, size: 0.15, life: 0.4, gravity: 0.5 });
}
async function walkPath(ev, v, fx, sfx) {
  hush(v); const mt = U(ev.unitId).type, world = (x, z) => posAt(mt, x, z);
  const dest = world(ev.to.x, ev.to.z);
  let prev = world(ev.from.x, ev.from.z);
  const color = elemColor(U(ev.unitId).type);
  if (v.ink && v.ink.has('walk')) v.ink.setFrame('walk');   // v2.50.1 pose frames: walk while moving
  if (ev.style === 'leap' || ev.style === 'fly') {
    const from = prev.clone(), high = ev.style === 'fly' ? 1.5 : 1.15;
    await faceTo(v, from, dest, 60);
    sfx.windup(); if (SHADOWY.has(U(v.id).type)) fx.smoke(from, inkFor(U(v.id)), { size: 1.8 }); fx.ring(from, color, { max: 1.4, life: 0.4 });
    await tween(70, (k) => v.body.scale.set(1 + 0.12 * k, 1 - 0.22 * k, 1 + 0.12 * k));
    fx.burst(up(from, 0.1), color, { count: 14, speed: 1.6, size: 0.18, life: 0.5 });
    const dur = 220 + from.distanceTo(dest) * 45;
    await tween(dur, (k) => {
      v.root.position.lerpVectors(from, dest, ease.out(k) * 0.6 + k * 0.4);
      v.root.position.y += Math.sin(k * Math.PI) * high;
      const s = 1 - 0.22 * Math.min(k * 6, 1) * (1 - k); v.body.scale.set(1 - 0.12 * (1 - s), 1 + 0.1 * Math.sin(k * Math.PI), 1 - 0.12 * (1 - s));
    });
    v.root.position.copy(dest); sfx.hit();
    fx.ring(dest, color, { max: 1.9, life: 0.5 }); fx.burst(up(dest, 0.1), color, { count: 22, speed: 2.2, size: 0.2, life: 0.55 }); fx.kick(0.1);
    await tween(90, (k) => v.body.scale.set(1 + 0.15 * (1 - k), 1 - 0.2 * (1 - k), 1 + 0.15 * (1 - k)));
    v.body.scale.set(1, 1, 1);
    prev = dest; if (await shotOnTheWay(ev)) return;
  } else if (ev.style === 'slide') {
    sfx.move();
    for (const step of ev.path) {
      const to = world(step.x, step.z), from = prev.clone();
      faceTo(v, from, to, 60);
      await tween(70, (k) => { v.root.position.lerpVectors(from, to, k); });
      fx.burst(up(to, 0.08), color, { count: 6, speed: 0.9, size: 0.16, life: 0.45, gravity: 0.2 }); prev = to;
      if (await shotOnTheWay(ev, step)) return;
    }
    fx.ring(dest, color, { max: 1.3, life: 0.4 });
  } else {
    for (let i = 0; i < ev.path.length; i++) {
      const step = ev.path[i], to = world(step.x, step.z), from = prev.clone();
      if (step.hop) {   // Hop: a high arc over the skipped tile
        await faceTo(v, from, to, 60); sfx.windup();
        await tween(60, (k) => v.body.scale.set(1 + 0.1 * k, 1 - 0.18 * k, 1 + 0.1 * k));
        await tween(220, (k) => { v.root.position.lerpVectors(from, to, 1 - (1 - k) * (1 - k)); v.root.position.y += Math.sin(k * Math.PI) * 0.95; v.body.scale.set(1, 1 + 0.08 * Math.sin(k * Math.PI), 1); });
        v.body.scale.set(1, 1, 1); sfx.step(); fx.ring(to, color, { max: 1.3, life: 0.35 }); fx.burst(up(to, 0.08), 0xcfe3ff, { count: 8, speed: 1, size: 0.15, life: 0.4, gravity: 0.5 });
        prev = to;
      } else if (step.slide) {   // Ice: a frictionless glide
        sfx.swoosh();
        await tween(130, (k) => { v.root.position.lerpVectors(from, to, k); });
        fx.burst(up(to, 0.06), 0xdff4ff, { count: 10, speed: 1.2, size: 0.14, life: 0.45, gravity: 0.3 });
        fx.text('SLIDE', up(to, 0.2), { color: '#bfe8ff', size: 0.5, life: 0.6 });
        prev = to;
      } else {   // walk, stride, fly: one sharp dash over all these steps, up to where a shot stops it
        const run = [step]; while (i + 1 < ev.path.length && !(ev.react && ev.path[ev.react.i] === ev.path[i])) { const n = ev.path[i + 1]; if (n.hop || n.slide) break; run.push(n); i++; }
        await dash(v, from, run.map((q) => ({ q, p: world(q.x, q.z) })), color, fx, sfx); prev = v.root.position.clone();
      }
      if (await shotOnTheWay(ev, ev.path[i])) return;
    }
  }
  v.root.position.copy(prev); if (v.ink) { leanTo(v, 0, 140); if (v.ink.state === 'walk') v.ink.setFrame(restFrame(v)); }
  if (ev.skill) fx.text(ev.skill.toUpperCase(), up(prev, 0.35), { color: '#d9b8ff', size: 0.6, life: 1.0 });
  if (ev.heal) { sfx.heal(); fx.text('+' + ev.heal, prev, { color: '#8df0a7' }); fx.burst(up(prev, 0.5), 0x8df0a7, { count: 14, speed: 1.4 }); }
  if (ev.bare) fx.text('OUT OF COVER', up(prev, 0.4), { color: '#ff9a7a', size: 0.6, life: 1.3 });   // v2.257 hit and walked off: Orphan Man can't step in
  if (ev.post) {   // v2.44 Orphan Man left / returned to his post: Remote Interception off / on
    const side = U(ev.unitId).team === 'player' ? 'p' : 'e', back = ev.post === 'back';
    fx.text(back ? 'INTERCEPTION ON' : 'INTERCEPTION OFF', up(prev, 0.4), { color: back ? '#9fd8ff' : '#ff9a7a', size: 0.6, life: 1.3 });
    logLine('<b>' + nm(U(ev.unitId)) + '</b> ' + (back ? 'is back at his post: Remote Interception and +1 DEF are on again.' : 'leaves his post: Remote Interception and +1 DEF are off until he returns.'), side);
  }
}

// v2.255 (Justin: "let players select their next unit the split-second an attack connects"): everything AFTER the blow has landed is a
// tail. The recoil, the spring home, a drawn swing that finishes, the fall of whoever is out: they run on by themselves, nobody waits
// for them. A piece has one tail at a time; whoever moves it next calls hush(), which puts it exactly where it belongs and stops it.
// Things that need a quiet board (ULTs, the end of a turn, a boss's next phase) wait with settle().
const tails = new Set();
function addTail(p) { tails.add(p); const off = () => tails.delete(p); p.then(off, off); return p; }
async function settle() { while (tails.size) await Promise.allSettled([...tails]); }
function tail(v, ms, home, fn) {
  const me = {}; hush(v); v.tail = me; v.home = home.clone();
  return addTail(tween(ms, (k) => { if (v.tail === me) fn(k); }).then(() => { if (v.tail === me) hush(v); }));
}
function hush(v) { if (!v || !v.tail) return; v.tail = null; v.root.position.copy(v.home); v.body.scale.set(1, 1, 1); if (v.ink) v.ink.lean = 0; }
const hushAll = () => { for (const v of views.values()) hush(v); };
// Somebody falls and nothing else hangs on it: no last KO, no finish, no story figure who only sinks or shrinks. Those are waited for.
function plainFall(v) {
  const u = v && U(v.id), c = u && CONFIG.monsters[u.type]; if (!u || state.winner || isDome(u) || u.down > 0 || c.caught || c.shrinks || c.escapes || cfgOf(u).isSymbol) return false;
  const T = fallOf(), a = finishArm[u.team === 'player' ? 'enemy' : 'player']; return !(T && T.hero === u.type) && !(a && a.st === state && a.key === turnKey());
}

// v2.33 hit feel: the struck piece flashes pure white for a few frames (its meshes swap to one shared
// unlit white material, so units that share materials don't all flash), and crits/KOs get a short hit-stop.
const FLASH_MAT = new THREE.MeshBasicMaterial({ color: 0xffffff });
// v2.53.1 why an ability has nothing to aim at (it used to say NO ROOM for every ability; Justin: "why does Kira's ability say no room?")
function noTargetText(ab, short) {
  if (ab.id === 'glasses' || ab.id === 'stringLoop') return short ? 'NOBODY' : 'NOBODY IN REACH';
  if (ab.id === 'cleanse') return short ? 'TOO STRONG' : 'NO WEAK QUOTA IN REACH';
  if (ab.id === 'formation') return short ? 'NOT YET' : 'NO ORPHAN TO REFRESH';
  if (ab.id === 'mend') return short ? 'ALL HEALTHY' : 'NOBODY HURT IN REACH';
  if (ab.id === 'regrowth' || ab.id === 'offering') return 'NO ALLY NEARBY';
  if (ab.kind === 'enemy' || ab.kind === 'arc' || ab.kind === 'line' || ab.kind === 'slam') return 'NO TARGET';
  if (ab.kind === 'brush') return short ? 'NOBODY' : 'NOBODY IN REACH';
  if (ab.kind === 'ally') return 'NO ALLY IN RANGE';
  return 'NO ROOM';
}
// hint line: when the ability has nothing to aim at, say why (Formation Call needs an orphan within 2 who already used their skill)
function abilityIdle(s) {
  if (s.team !== 'player' || abilityBlocked(state, s) || abilityTargets(state, s).length) return '';
  const ab = abilityOf(s);
  return ab.id === 'formation' ? ' (use it after an orphan within 2 tiles has used their skill this turn)' : ' (' + noTargetText(ab).toLowerCase() + ')';
}
// Two actions a turn: how many are left, and that the second one roots the character to the spot.
function actionsHint(s) {
  const n = actionsLeft(state, s); if (!Number.isFinite(n)) return '';
  return ' · ' + (n === 1 ? '1 action left, then stuck here' : n + ' actions left');
}
// v2.71 London Beak: what his meter says, for the hint line.
function rageHint(u) {
  if (!hasRage(u)) return '';
  if (u.zerk) return ' · Berserk, ' + (u.zerk > 9 ? 'for good' : u.zerk + ' turn' + (u.zerk > 1 ? 's' : '') + ' left');
  const f = furyOf(u);
  return rageFull(u) ? ' · Rage full: he snaps in ' + f.left + ' turn' + (f.left > 1 ? 's' : '') : ' · Rage ' + f.n + ' / ' + RAGE.full;
}
function flashUnit(v, ms = 90) {
  if (!v || !v.body) return;
  if (v.body.userData.dome) { domeFx.hit(v); return; }
  if (v.ink) {   // STATE_03 hit flash: the sprite goes pure white (shader uniform) and shows its hit frame
    const f = v.ink.mat.userData.flash; f.value = 1; v.flashing = true;
    const seqMs = v.ink.seq && v.ink.seq('hit') ? v.ink.play('hit') : (v.ink.setFrame('hit'), 0), fl = Math.max(ms, 130);   // v2.53 drawn hit-and-recover sequence
    clearTimeout(v.flashTimer); v.flashTimer = after(fl, () => {
      f.value = 0; v.flashing = null;
      if (seqMs > fl) v.flashTimer = after(seqMs - fl, () => { if (v.ink.state === 'hit') v.ink.setFrame(restFrame(v)); });
      else v.ink.setFrame(restFrame(v));
    });
    return;
  }
  if (!v.flashing) {
    v.flashing = [];
    v.body.traverse((o) => { const m = o.material; if (o.isMesh && m && !Array.isArray(m) && !m.transparent && m.colorWrite !== false) { v.flashing.push([o, m]); o.material = FLASH_MAT; } });
  }
  clearTimeout(v.flashTimer);
  v.flashTimer = after(ms, () => { for (const [o, m] of v.flashing || []) o.material = m; v.flashing = null; });
}
let freezeUntil = 0;
// v2.252 (Justin: "a tiny 3-4 frame freeze-frame on impact"): every hit freezes the picture. All lengths in ms, one frame = 17.
const HIT_STOP = { hit: 52, crit: 70, ko: 84 }, stopFor = (h) => Math.max(h.killed ? HIT_STOP.ko : h.crit || h.aim === 'gold' ? HIT_STOP.crit : HIT_STOP.hit, h.crit ? stepOf(h).stop : 0);   // crit streaks hold longer (critShow.js)
async function hitStop(ms = HIT_STOP.hit) { if (!settings.juice || fx.reduced) return; const t = Math.max(34, ms / pace()); freezeUntil = performance.now() + t; await new Promise((r) => setTimeout(r, t)); }   // never under two frames, or 2x would lose it
const dmgColor = (ev) => (ev.crit ? '#ffd75a' : ev.mult > 1 ? '#ffb347' : ev.mult < 1 ? '#a9c4e6' : '#ffffff');
// London Beak's health cut: the bottom of the bar goes black, and whoever reaches the line dies on the spot.
function cutFx(v, ev, p) {
  if (ev.cut) { v.cut = ev.cut / U(v.id).maxHp; v.dirty = true; sfx.swoosh(); fx.text('HEALTH CUT', up(p, -0.55), { color: '#ff4a55', size: 0.7, life: 1.2 }); }
  if (ev.cutKill) { sfx.crit(); fx.slash(up(p, 0.8), 0xff2a34, { size: 2.6 }); fx.text('PREY', up(p, 0.9), { color: '#ff2a34', size: 1.1, life: 1.3 }); }
}
function setFrac(v, frac) { if (frac > 0 && frac < 0.3 && v.frac >= 0.3) { sayFor('hurt', v.id); bark(v.id, 'dangerous'); } else if (frac > 0 && v.frac - frac >= HARD_HIT) bark(v.id, 'ow'); if (v.flash && frac < v.frac - 1e-6) v.flashT = 0.32; v.frac = Math.max(0, frac); }   // commanders flash white when hit

let koHow = '';   // 'strike' while a Counter-Strike lands (bestPlay.js)
// v2.177 cleansed: they drop their weapon and are gone, no fall. The piece can come back (undo), so everything is put back at the end.
async function setFree(v, q) {
  const m = v.ink && v.ink.mat, y = v.root.position.y; if (m) { m.transparent = true; m.alphaTest = 0.02; m.depthWrite = false; m.needsUpdate = true; }
  await tween(620, (k) => { if (m) m.opacity = 1 - k * k; else v.body.scale.setScalar(1 - k); v.root.position.y = y + 0.35 * k; });
  v.root.visible = false; v.root.position.y = y; if (m) { m.opacity = 1; m.transparent = false; m.alphaTest = 0.5; m.depthWrite = true; m.needsUpdate = true; } else v.body.scale.setScalar(1);
}
// Down, not out (wrapBoss.js): they stay on the ground where they fell, and stand up again when somebody heals them.
function lieDown(v, play = false) {
  v.lying = true; v.hp.sprite.visible = false; clearTimeout(v.flashTimer); v.flashing = null;
  if (!v.ink) { v.body.rotation.x = -1.35; return 0; }
  v.ink.mat.userData.flash.value = 0; v.ink.lean = 0; const q = v.ink.seq && v.ink.seq('ko');
  if (q) return v.ink.play('ko', play ? 0 : q.tex.length - 1); if (v.ink.has('ko')) v.ink.setFrame('ko'); else v.ink.lean = 1.35; return 0;
}
function getUp(v) { v.lying = false; if (v.ink) { v.ink.lean = 0; v.ink.setFrame('idle'); } else v.body.rotation.x = 0; }
function helpedUp(h) {
  const u = U(h.unitId), v = views.get(h.unitId); if (!h.up || !u || !v) return;
  const p = uPos(u); v.root.position.copy(p); v.root.visible = true; getUp(v); v.frac = v.shown = v.ghost = 0; setFrac(v, h.hpAfter / u.maxHp); v.hp.sprite.visible = true; v.dirty = true;
  fx.text('BACK UP', up(p, 1), { color: '#8df0a7', size: 0.9, life: 1.5 }); fx.ring(p, 0x8df0a7, { max: 1.8, life: 0.6 }); logLine('<b>' + nm(u) + '</b> is back on their feet.', sideOf(u));
}
async function playGone(ev) {
  for (const id of ev.ids) {
    const u = U(id), v = views.get(id); if (!u || !v) continue; await camWait([u], 120); const p = uPos(u);
    sfx.death(); fx.text('OUT', up(p, 0.5), { color: '#ff8a7a', size: 0.9, life: 1.4 }); fx.burst(up(p, 0.3), 0x9a8f86, { count: 24, speed: 1.6 }); logLine('Nobody got to <b>' + nm(u) + '</b> in time.', sideOf(u), 'ko');
    await sleep(500); v.root.visible = false; getUp(v);
  }
}
// The boss tears a rope off, or the window is over and he breaks out of all of them.
async function playRopes(ev) {
  const u = U(ev.unitId), v = views.get(ev.unitId); if (!u || !v) return; await camWait([u], 150); const p = uPos(u), loose = ev.type === 'loose';
  if (loose) sfx.windup(); await tween(loose ? 420 : 240, (k) => { if (v.ink) v.ink.lean = 0.12 * Math.sin(k * 22) * (1 - k * 0.4); }); if (v.ink) v.ink.lean = 0;
  sfx.block(); fx.kick(loose ? 0.5 : 0.2); fx.burst(up(p, 0.9), 0xffd98a, { count: loose ? 46 : 18, speed: loose ? 4 : 2.4, size: 0.2 });
  if (loose) { sfx.rumble(); fx.ring(p, 0xff8a5a, { max: 3.2, life: 0.7 }); }
  fx.text(loose ? 'BREAKS LOOSE' : 'TEARS ONE OFF', up(p, 1.2), { color: '#ff9a7a', size: loose ? 1.1 : 0.8, life: 1.5 }); paintGoalChip();
  if (loose) { for (const h of ev.hits) await abilityHitFx(h, 0xff8a5a); await finishHits(ev.hits, 0xff8a5a); }
  logLine('<b>' + nm(u) + '</b> ' + (loose ? 'breaks out of every string.' + (ev.hits.length ? ' ' + ev.hits.map((h) => nm(U(h.unitId)) + ' −' + h.damage).join(', ') + '.' : '') : 'tears a string off. ' + ev.left + ' left.'), 'e'); await sleep(280);
}
async function deathAnim(v, color) { if (v) { hush(v); v.dying = true; } try { await fallAnim(v, color); } finally { if (v) v.dying = false; } }
async function fallAnim(v, color) {
  if (v && isDome(U(v.id))) { await domeFx.shatter(v); return; }
  const by = ringId;
  const fallen = v && views.get(v.id) === v && U(v.id);
  if (fallen && CONFIG.monsters[fallen.type].caught) { v.hp.sprite.visible = false; if (v.ink && v.ink.has('hit')) v.ink.setFrame('hit'); fx.kick(0.3); sfx.crit(); await sleep(500); return; }   // v2.149 beaten, not dead: caughtPlay.js goes on from here
  if (fallen && !isProp(fallen)) blog.defer('✖ ' + (fallen.team === 'player' ? 'Your ' : 'Enemy ') + '<b>' + nm(fallen) + '</b> ' + (CONFIG.monsters[fallen.type].shrinks ? 'shrinks back down.' : CONFIG.monsters[fallen.type].escapes ? 'sinks out of sight.' : fallen.down > 0 ? 'goes down.' : 'is knocked out.'), sideOf(fallen), 'ko');
  if (fallen && started) noteKo(match.tale || (match.tale = []), state, fallen.id, by, koHow);
  { const T = fallen && fallOf(); if (T && T.hero === fallen.type) { v.hp.sprite.visible = false; if (v.ink && v.ink.has('hit')) v.ink.setFrame('hit'); fx.kick(0.3); sfx.crit(); await sleep(400); return; } }   // she doesn't fade away: fallPlay.js goes on from here
  if (v) await maybeFinish(v);
  sayDeath(v, by);
  if (fallen && callable(state, fallen) && !isBones(fallen)) { const c = callerOf(state, fallen.team); logLine('<b>' + nm(c) + '</b> can bring <b>' + nm(fallen) + '</b> back ' + (fallenWait(state, fallen) ? 'once his ULT is full (' + mUltPct(state, c) + '%).' : c.team === 'player' ? 'with his ULT: the number where they fell shows the turns left.' : 'soon: watch the number where they fell.'), sideOf(fallen)); }
  v.hp.sprite.visible = false; sfx.death();
  const p = v.root.position.clone();
  if (fallen && fallen.down > 0) { fx.kick(0.3); await sleep(lieDown(v, true) + 200); fx.text('DOWN', up(p, 0.5), { color: '#ffb0a0', size: 1, life: 1.6 }); logLine('<b>' + nm(fallen) + '</b> is down. Any heal gets them back up, until the end of your next turn.', 'p'); await sleep(260); return; }
  if (fallen && CONFIG.monsters[fallen.type].shrinks) {   // v2.232 beaten, not dead: the ink runs off and the little one sits there
    if (v.ink && v.ink.seq && v.ink.seq('ko')) await sleep(v.ink.play('ko') + 250);
    fx.kick(0.3); fx.burst(up(p, 0.8), 0x4a2478, { count: 60, speed: 3, size: 0.32, life: 1 }); fx.ring(p, 0x8a4ad8, { max: 3, life: 0.9 });
    await tween(700, (k) => v.body.scale.setScalar(1 - 0.55 * ease.out(k))); v.body.visible = false; const o = createModel(CONFIG.monsters[fallen.type].shrinks, 'enemy'); if (o.userData.base) o.userData.base.visible = false; o.userData.hit && (o.userData.hit.visible = false); v.root.add(o); fx.burst(up(p, 0.4), 0xd8c0ff, { count: 18, speed: 1.4 });
    await sleep(1100); return;
  }
  if (fallen && CONFIG.monsters[fallen.type].escapes) {   // beaten, not dead: it goes back under (v2.90.1 the harbor serpent)
    fx.ring(p, 0x8fd8e8, { max: 3.6, life: 0.9 }); fx.burst(up(p, 0.3), 0xbfeaf4, { count: 40, speed: 3, size: 0.24, life: 1 }); fx.kick(0.3); sfx.rumble();
    if (v.ink && v.ink.seq && v.ink.seq('ko')) { clearTimeout(v.flashTimer); v.flashing = null; v.ink.mat.userData.flash.value = 0; v.ink.lean = 0; await sleep(v.ink.play('ko') + 450); fx.ring(p, 0x8fd8e8, { max: 3.6, life: 0.9 }); }   // v2.174 she sinks down onto her own coils first
    const low = state.units.filter((u) => u.alive && CONFIG.monsters[u.type].turret).map((u) => views.get(u.id)).filter(Boolean), y = low.map((o) => o.root.position.y); for (const o of low) o.hp.sprite.visible = false;   // her archers go with her
    await tween(1300, (k) => { v.root.position.y = p.y - 4.2 * k * k; v.root.rotation.z = 0.22 * k; low.forEach((o, i) => { o.root.position.y = y[i] - 2.4 * k * k; }); }); for (const o of low) o.root.visible = false;
    v.root.visible = false; v.root.position.copy(p); v.root.rotation.z = 0; return;
  }
  if (v.ink) {   // the ink drawing flashes white, slumps and bleeds away into the page
    if (v.cmd) { fx.flash(up(p, 1.0), 0xffffff, { size: 4.5 }); fx.kick(0.45); sfx.crit(); if (v.aura) v.aura.visible = false; }
    const cc = v.cmd ? (v.glow || commanderGlow(v.cmd)) : color;
    let koSeq = 0;
    if (v.ink.has('ko')) {   // v2.50.1 KO pose, then fade; v2.53 a drawn KO sequence plays through and holds its last frame
      clearTimeout(v.flashTimer); v.ink.mat.userData.flash.value = 0; v.ink.lean = 0;
      koSeq = v.ink.seq && v.ink.seq('ko') ? v.ink.play('ko') : 0;
      if (!koSeq) v.ink.setFrame('ko');
      await sleep(koSeq ? koSeq + 350 : 420);
    }
    fx.splashKo(p, cc, { big: !!v.cmd });
    fx.burst(up(p, 0.7), cc, { count: v.cmd ? 60 : 36, speed: 3.4, size: 0.26, life: 0.95 }); if (!fx.inked) fx.ring(p, cc, { max: 2.6, life: 0.6 }); if (!v.cmd) fx.kick(0.22);
    const m = v.ink.mat; m.transparent = true; m.alphaTest = 0.02; m.depthWrite = false; m.needsUpdate = true;
    await tween(v.cmd ? 900 : 620, (k) => { m.userData.flash.value = Math.max(0, 1 - k * 3); m.opacity = 1 - ease.out(k); if (!koSeq) v.body.scale.set(1 + 0.22 * k, 1 - 0.3 * k, 1); v.root.position.y = p.y - k * 0.12; });
    v.root.visible = false; v.root.position.copy(p); v.body.scale.set(1, 1, 1);
    m.opacity = 1; m.transparent = false; m.alphaTest = 0.5; m.depthWrite = true; m.userData.flash.value = 0; m.needsUpdate = true; v.ink.setFrame('idle');
    return;
  }
  if (v.cmd) {
    // A commander falls: white flash, topples backwards and sinks into a burst of its own colour.
    const cc = v.glow || commanderGlow(v.cmd);
    v.flashT = 0.6; fx.flash(up(p, 1.0), 0xffffff, { size: 4.5 }); fx.kick(0.45); sfx.crit();
    if (v.aura) v.aura.visible = false;
    await tween(700, (k) => { v.body.rotation.x = -ease.out(k) * 1.35; v.root.position.y = p.y - k * 0.35; });
    fx.splashKo(p, cc, { big: true });
    fx.burst(up(p, 0.6), cc, { count: 70, speed: 4.2, size: 0.3, life: 1.2 }); if (!fx.inked) fx.ring(p, cc, { max: 3.4, life: 0.8 });
    await tween(420, (k) => { v.root.scale.setScalar(Math.max(0.001, 1 - ease.out(k))); });
    v.root.visible = false; v.root.position.copy(p); v.body.rotation.x = 0; return;
  }
  fx.splashKo(p, color);
  fx.burst(up(p, 0.7), color, { count: 44, speed: 3.6, size: 0.26, life: 0.95 }); if (!fx.inked) fx.ring(p, color, { max: 2.6, life: 0.6 }); fx.kick(0.22);
  const s0 = v.root.rotation.y;
  await tween(560, (k) => { v.root.scale.setScalar(Math.max(0.001, 1 - ease.out(k))); v.root.rotation.y = s0 + k * 6; v.root.position.y = p.y + k * 0.9; });
  v.root.visible = false; v.root.position.copy(p);
}

function aimSub(c) {
  const a = c.aim; if (!a) return '';
  return 'ACC ' + Math.round(a.acc * 100) + ' · +' + a.green + ' / +' + a.gold + (a.miss < 1 ? ' · miss −' + Math.round((1 - a.miss) * 100) + '%' : ' · a miss still hits');
}
function attackLine(ev) {
  const a = '<b>' + nm(U(ev.attackerId)) + '</b> ', d = nm(U(ev.defenderId));
  if (ev.respect) return a + 'bites back: ' + d + ' loses ' + ev.damage + '. Respect Us!';
  if (ev.strike) return a + 'parries and Counter-Strikes ' + d + ' for ' + ev.damage + '.';
  if (ev.pile) return a + 'piles on ' + d + ' for ' + ev.damage + '.';
  if (ev.combo) {   // v2.205 a double / triple hit is one line
    const c = ev.combo, one = c[0], notes = [one.spot && 'SPOTTED ×2 on the first', one.aim === 'gold' && 'BULLSEYE +' + one.bonus, one.aim === 'green' && 'CRITICAL +' + one.bonus, one.aim === 'miss' && 'missed shot', one.guard === 'parry' && 'first hit PARRIED', one.guard === 'guard' && 'guarded', one.guard === 'fallback' && 'braced', c.some((h) => h.pip) && 'ULT +' + c.reduce((n, h) => n + (h.pip || 0), 0), ev.push && 'knocked back'].filter(Boolean);
    return a + 'hits ' + d + (c.length > 1 ? ' ' + c.length + ' times' : '') + ' for ' + ev.total + [...(c.length > 1 ? [c.map((h) => h.damage + (h.crit ? ' crit!' : '')).join(' + ')] : one.crit ? ['crit!'] : []), ...notes].join(', ').replace(/^.+$/, ' ($&)') + '.';
  }
  const tag = [ev.spot && 'SPOTTED ×2', ev.dagger && 'HIDDEN DAGGER ×2', ev.crit && 'crit!', ev.aim === 'gold' && 'BULLSEYE +' + ev.bonus, ev.aim === 'green' && 'CRITICAL +' + ev.bonus, ev.aim === 'miss' && 'missed shot', ev.guard === 'guard' && 'guarded', ev.guard === 'parry' && 'PARRIED', ev.guard === 'fallback' && 'braced'].filter(Boolean);
  return a + (ev.counter ? 'counters' : 'hits') + ' ' + d + ' for ' + ev.damage + (tag.length ? ' (' + tag.join(', ') + ')' : '') + '.';
}
// v2.254 crits (critShow.js): camera punch-in, longer freeze, louder numbers.
const crits = createCritShow({ calm: () => !settings.juice || fx.reduced });
function ultPip(ev, A, pa) {   // what the crits of this attack added to the ULTs
  const n = ev.combo.reduce((k, h) => k + (h.pip || 0), 0); if (!n) return;
  fx.text('ULT +' + n, up(pa, 0.1), { color: '#ffd23a', size: 0.8, life: 1.2, vivid: true }); fx.ring(pa, 0xffd24a, { max: 1.3, life: 0.4 });
  const b = $('ultBtn'); if (U(ev.attackerId).team === 'player' && settings.juice && b && b.animate) b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: 0.3 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
}
// Two crits in one attack: straight from the blow they fly to the tile the state has them on.
async function shoved(D, ev, at, lean = 0) {
  sfx.swoosh(); fx.text('KNOCKED BACK', up(at, -0.75), { color: '#ffb066', size: 0.8, life: 1.1, vivid: true });
  if (D.ink) tween(420, (k) => { D.ink.lean = lean * 0.5 * (1 - k) * Math.cos(k * 9); }).then(() => { D.ink.lean = 0; });
  await pair.pushed([ev.push], fx); D.body.scale.set(1, 1, 1); fx.kick(0.18); syncStatus();
}
// Resolves the moment the last blow has landed (and the picture has frozen for it); what comes after is a tail.
async function playAttack(ev) {
  const A = views.get(ev.attackerId), D = views.get(ev.defenderId); if (!A || !D) return;
  hush(A); hush(D);
  const a = U(ev.attackerId), color = elemColor(a.type);
  const pa = posAt(a.type, ev.from.x, ev.from.z), pd = posAt(U(ev.defenderId).type, ev.to.x, ev.to.z), roof = isDome(U(ev.defenderId));
  if (roof) { const c = pd.clone(), d = pa.clone().sub(c).setY(0); if (d.lengthSq() < 0.01) d.set(0, 0, 1); const m = Math.max(Math.abs(d.x), Math.abs(d.z)); pd.copy(c).addScaledVector(d, TS * 1.4 / m); }   // the blow lands on the shell, from inside or outside
  ringId = ev.attackerId; ringColor = ev.counter ? 0xffb347 : (a.team === 'player' ? 0xffe08a : 0xff5a72);
  if (ev.respect) { fx.text('RESPECT US!', pd, { color: '#d0a0ff', size: 0.85, life: 0.9 }); await sleep(200); }
  else if (ev.strike) { fx.text('COUNTER-STRIKE', pd, { color: '#7fd4ff', size: 0.85, life: 0.9 }); await sleep(220); }
  else if (ev.pile) { fx.text('PILE-ON', pd, { color: '#ff9b6b', size: 0.8, life: 0.8 }); await sleep(160); }
  else if (ev.counter) { fx.text('COUNTER', pd, { color: '#ffb347', size: 0.8, life: 0.8 }); await sleep(220); }
  // v2.205 double / triple hits: the first blow winds up, the next ones follow fast from where the attacker stands, the last one brings it home
  const next = ev.part > 0, more = !!ev.of && !ev.last, lift = 0.32 * (ev.part || 0);
  if (!next) { await faceTo(A, pa, pd, 140); sfx.windup(); }
  // ink sprites: STATE_02 attack lunge starts with an anticipation pull-back away from the target, leaning back
  const lungeDir = pd.clone().sub(pa).setY(0).normalize(), from = next && !ev.ranged ? pa.clone().lerp(pd, 0.55) : pa, back = next && !ev.ranged ? from.clone().addScaledVector(lungeDir, -0.38) : A.ink && !ev.ranged ? pa.clone().addScaledVector(lungeDir, -0.3) : pa;
  const sx = screenSide(lungeDir, A.sign || 1);   // +1 target is screen-right of the attacker
  // v2.51 drawn attack sequences: a 'tap' frame (Kira taps her tablet) plays first, then the wind-up even when ranged
  if (!next && A.ink && A.ink.has('tap')) { A.ink.setFrame('tap'); await sleep(120); }
  const atkSeq = !!(A.ink && A.ink.seq && A.ink.seq('attack'));   // v2.63 drawn attack sequence (field Orphan Man's punch) plays through the swing
  const atkEnd = atkSeq && !next ? gameNow() + A.ink.play('attack') : 0;
  const land = atkSeq ? A.ink.seq('attack') : null;   // v2.137 a sequence with a `hit` drawing winds up first, so the blow lands on that drawing
  if (!next && land && land.hit) await sleep(Math.max(0, 1000 * land.hit / land.fps - 300));
  if (A.ink && !atkSeq) A.ink.setFrame(A.ink.has('windup') && (!ev.ranged || A.ink.has('tap')) ? 'windup' : 'attack');   // v2.50.1 wind-up pose, attack pose on the lunge
  await tween(next ? 95 : A.ink ? 190 : 130, (k) => {
    const e = ease.out(k); A.body.scale.set(1 + 0.1 * e, 1 - 0.15 * e, 1 + 0.1 * e);
    if (back !== pa) A.root.position.lerpVectors(from, back, e);
    if (A.ink) A.ink.lean = sx * 0.2 * e;
  });
  const impact = () => {
    const cs = stepOf(ev); if (cs) { sfx.crit(ev.streak || 1); crits.hit(ev, pd); bark(ev.attackerId, 'crit', ev.streak || 1); } else sfx.hit();
    if ((ev.aim === 'miss' || ev.guard === 'parry') && !ev.killed && !ev.crit) bark(ev.attackerId, 'seriously');
    if (ev.aim === 'gold' || ev.aim === 'green') sfx.bright();
    else if (ev.aim === 'miss') fx.text('MISSED SHOT', up(pd, 0.5), { color: '#c9d6ea', size: 0.7, life: 0.8 });
    if (ev.guard === 'parry') { sfx.parry(); fx.text('PARRY!', up(pd, 0.5), { color: '#7fd4ff', size: 0.9, life: 0.9 }); fx.ring(pd, 0x7fd4ff, { max: 2.2, life: 0.45 }); }
    else if (ev.guard === 'guard' || ev.guard === 'fallback') { sfx.block(); fx.text('GUARD', up(pd, 0.5), { color: '#a9c8ff', size: ev.guard === 'guard' ? 0.75 : 0.6, life: 0.8 }); }
    if (ev.spot) { fx.text('SPOTTED ×2', up(pd, 0.5), { color: '#ffd24a', size: 0.85, life: 1.0 }); syncStatus(); }
    if (ev.dagger) fx.text('HIDDEN DAGGER!', up(pd, 0.5), { color: '#f4e2a8', size: 0.85, life: 1.0 });
    if (ev.aim === 'gold') fx.text('BULLSEYE!', up(pd, 0.5), { color: '#ffd75a', size: 0.9, life: 1.0 });
    else if (ev.aim === 'green') fx.text('CRITICAL!', up(pd, 0.5), { color: '#5df0a0', size: 0.85, life: 1.0 });
    const mid = up(pd, 0.8);
    fx.burst(mid, color, { count: cs ? cs.bits : 24, speed: ev.crit ? 3.8 : 2.7, size: ev.crit ? 0.3 : 0.22 });
    fx.burst(mid, 0xffffff, { count: 8, speed: 1.8, size: 0.14, life: 0.4 });
    if (!fx.inked) fx.ring(pd, color, { max: ev.crit ? 2.7 : 1.9 }); fx.flash(mid, 0xffffff, { size: ev.crit ? 3.2 : 2.1 });
    fx.kick(cs ? cs.kick : 0.12); flashUnit(D);
    fx.splash(pd, inkFor(a), { dir: lungeDir, tier: Math.min(ev.killed ? 2 : 3, splashTier(ev.damage, ev)), heavy: !ev.ranged && HEAVY.has(a.type), wave: wets(a), smoke: SHADOWY.has(a.type) && !ev.ranged ? pa : null, side: sx });
    if (!ev.ranged && !(fx.inked && wets(a))) fx.slash(mid, fx.inked ? inkFor(a) : color, { size: ev.crit ? 2.2 : 1.7, side: sx });
    if (next && ev.last) fx.text(HIT_WORD[ev.of] + ' ' + ev.total, up(pd, 0.55 + lift), { color: '#ffe9a8', size: 0.8, life: 1.2 });
    fx.text((cs ? cs.word + '  ' : '') + '-' + ev.damage, lift ? up(pd, lift) : pd, { vivid: !!cs, only: cs ? 'crit' : null, color: cs ? cs.color : dmgColor(ev), size: cs ? cs.size : ev.killed ? 1.35 : ev.mult > 1 ? 1.15 : 1.0 });
    if (ev.last) ultPip(ev, A, pa);
    if (next) ; else if (ev.mult > 1) fx.text('SUPER EFFECTIVE', up(pd, -0.55), { color: '#ffb347', size: 0.62, life: 1.1 });
    else if (ev.mult < 1) fx.text('RESISTED', up(pd, -0.55), { color: '#9db8d8', size: 0.62, life: 1.1 });
    setFrac(D, ev.hpAfter / U(ev.defenderId).maxHp); D.dirty = true; cutFx(D, ev, pd);
    redirectFx(ev, pd);
    if (ev.leech > 0) { fx.text('+' + ev.leech, up(pa, 0.2), { color: '#ff8fa0', size: 0.85 }); setFrac(A, ev.attackerHp / a.maxHp); A.dirty = true; }
  };
  if (ev.ranged) {
    if (A.ink && !atkSeq) A.ink.setFrame('attack');
    sfx.shoot(); fx.flash(up(pa, 0.9), color, { size: 1.6 });
    const kick = pa.clone().addScaledVector(lungeDir, -0.12);
    await tween(90, (k) => {
      A.body.scale.set(1.1 - 0.1 * k, 0.85 + 0.15 * k, 1.1 - 0.1 * k);
      if (A.ink) { A.root.position.lerpVectors(pa, kick, Math.sin(k * Math.PI)); A.ink.lean = sx * 0.2 * (1 - k) - sx * 0.12 * Math.sin(k * Math.PI); }
    });
    if (A.ink) { const l = A.ink.lean || 0; tail(A, 220, pa, (k) => { A.ink.lean = l * (1 - ease.out(k)); }); }
    await fx.projectile(up(pa, 0.9), up(pd, 0.85), fx.inked ? inkFor(a) : color, next ? 220 : 330);
    impact();
    await hitStop(stopFor(ev));
  } else {
    const end = pa.clone().lerp(pd, 0.55);
    if (A.ink && !atkSeq) A.ink.setFrame('attack');
    let trails = 0;
    await tween(next ? 80 : A.ink ? 115 : 120, (k) => {
      // v2.46 the lunge accelerates into the hit (ease-in), hops a little and leans hard forward
      const e = A.ink ? k * k : ease.out(k);
      A.root.position.lerpVectors(back, end, e); A.body.scale.set(1.1 - 0.1 * k, 0.85 + 0.15 * k, 1.1 - 0.1 * k);
      if (A.ink) { A.root.position.y += Math.sin(k * Math.PI) * 0.16; A.ink.lean = sx * 0.2 * (1 - k) - sx * 0.32 * k; if (k > trails * 0.3 && trails < 3) { trails++; inkSmear(A, a.team); } }
      else if (k > trails * 0.3 && trails < 4) { trails++; fx.streak(up(A.root.position, 0.6), color, { size: 0.7 }); }
    });
    impact();
    await hitStop(stopFor(ev));
    // follow-through: hold the pose for a beat, then spring home with a small overshoot
    if (!more) tail(A, A.ink ? 280 : 170, pa, (k) => {
      if (!A.ink) { A.root.position.lerpVectors(end, pa, ease.out(k)); return; }
      const h = Math.max(0, (k - 0.18) / 0.82), e = ease.back(h);
      A.root.position.lerpVectors(end, pa, e); A.ink.lean = -sx * 0.32 * (1 - ease.out(h));
    });
  }
  A.body.scale.set(1, 1, 1);
  if (A.ink && !more) {   // the drawn swing finishes behind the scenes: follow-through frame, or the rest of the sequence, then back to rest
    const swing = A.swing = {}; let ms = atkEnd > gameNow() ? Math.min(200, atkEnd - gameNow()) : 0; if (A.ink.has('follow')) { A.ink.setFrame('follow'); ms = Math.max(ms, 170); }
    const was = A.ink.state; addTail(sleep(ms).then(() => { if (A.swing === swing && A.ink.state === was) A.ink.setFrame(restFrame(A)); }));
  }
  const done = recoil(D, ev, { pd, sx, lungeDir, more, roof, color });
  if (done) await done;
}
// The struck piece jolts back and settles, or goes down. Returns a promise only when the fight has to wait for it.
function recoil(D, ev, { pd, sx, lungeDir, more, roof, color }) {
  const base = pd.clone(), kb = lungeDir.clone().multiplyScalar(ev.crit || ev.killed ? 0.38 : 0.24), quiet = !ev.killed || plainFall(D);
  const jolt = (k) => {
    const sq = Math.sin(k * Math.PI);
    if (D.ink) {   // STATE_03 recoil: a crisp jolt away from the hit, a rocking tilt, then a damped settle
      const j = k < 0.16 ? ease.out(k / 0.16) : 1 - ease.inOut((k - 0.16) / 0.84);
      D.root.position.copy(base).addScaledVector(kb, j);
      D.ink.lean = -sx * (ev.crit || ev.killed ? 0.42 : 0.3) * Math.exp(-k * 5) * Math.cos(k * 13);
    } else { const s = Math.sin(k * 30) * 0.07 * (1 - k); D.root.position.set(base.x + s, base.y, base.z + s * 0.6); }
    D.body.scale.set(1 + 0.12 * sq, 1 - 0.2 * sq, 1 + 0.12 * sq);
  };
  const fall = () => { koHow = ev.strike ? 'strike' : ''; const p = deathAnim(D, color); koHow = ''; return p; };
  if (ev.push) return shoved(D, ev, pd, -sx).then(() => (ev.killed ? fall() : null));   // two crits: they fly back instead, and land on the state's tile
  const shake = roof ? sleep(200) : tail(D, more ? 110 : ev.killed ? 200 : D.ink ? 380 : 260, base, jolt);
  if (more) return shake;
  if (!ev.killed) return null;
  if (!quiet) return shake.then(fall);
  // Out, and nothing hangs on it: log and score at once, they are knocked back and go down while the next one is picked.
  const p = fall(); if (!roof && D.ink) { D.dying = true; tween(220, (k) => { const j = Math.sin(k * Math.PI) * 0.8; D.root.position.x = base.x + kb.x * j; D.root.position.z = base.z + kb.z * j; }); } addTail(p); return null;
}

// v2.39 commander damage hooks on a hit: Ward soaked, Orphan Man intercepted, Cleo's contract, Kael/Therma cuts.
async function redirectFx(h, at) {
  {
    const t = U(h.unitId || h.defenderId), sd = sideOf(t), n = t ? '<b>' + nm(t) + '</b>' : '';
    if (t && h.ward) blog.defer(n + '\'s ward soaks ' + h.ward + '.', sd, 'minor');
    if (t && h.absorbed) blog.defer(n + ' absorbs ' + h.absorbed + '.', sd, 'minor');
    if (t && h.icpt && U(h.icpt.unitId)) blog.defer('<b>' + nm(U(h.icpt.unitId)) + '</b> intercepts ' + (h.damage > 0 ? 'half of ' : '') + 'the hit on ' + nm(t) + ' and takes ' + h.icpt.damage + '.', sd, 'minor');
    for (const q of h.ties || []) if (t && U(q.unitId)) blog.defer('<b>' + nm(U(q.unitId)) + '</b> feels ' + q.damage + ' of it through the string' + (q.killed ? ' and falls' : '') + '.', sideOf(U(q.unitId)), 'minor');
    if (t && h.contract && U(h.contract.unitId)) blog.defer('<b>' + nm(U(h.contract.unitId)) + '</b> takes ' + h.contract.damage + ' for ' + nm(t) + ' (Dual Contract).', sd, 'minor');
  }
  if (h.ward) { fx.text('WARD -' + h.ward, up(at, 0.9), { color: '#9fd8ff', size: 0.62, life: 1.0 }); syncStatus(); }
  if (h.icpt && !h.icpt.killed) sayFor('help', h.icpt.unitId, h.defenderId || h.unitId);
  if (h.absorbed) fx.text('ABSORBED ' + h.absorbed, up(at, -0.55), { color: '#ff7088', size: 0.55, life: 1.0 });
  if (h.calmCut) fx.text('CLEAR HEAD', up(at, -0.55), { color: '#9fe0ff', size: 0.5, life: 0.9 });
  for (const [r, word, col] of [[h.icpt, h.damage > 0 ? 'HALF BLOCKED' : 'INTERCEPTED', 0x9fd8ff], [h.contract, 'CONTRACT', 0xffb347], ...(h.ties || []).map((q) => [q, q.kind === 'share' ? 'SPLIT' : 'STRING', 0xffd98a])]) {
    if (!r) continue;
    const u = U(r.unitId), v = views.get(r.unitId); if (!u || !v) continue;
    const p = uPos(u);
    for (let i = 1; i <= 6; i++) fx.burst(up(at.clone().lerp(p, i / 6), 0.9), col, { count: 4, speed: 0.6, size: 0.18, life: 0.45 });
    fx.text(word, up(at, 1.2), { color: '#' + col.toString(16).padStart(6, '0'), size: 0.7, life: 1.1 });
    fx.text('-' + r.damage, p, { color: '#' + col.toString(16).padStart(6, '0'), size: 0.95 }); flashUnit(v);
    setFrac(v, r.hpAfter / u.maxHp); v.dirty = true;
    if (r.killed) await deathAnim(v, col);
  }
}
// Damage / heal numbers and HP bars for one ability hit.
async function abilityHitFx(h, color, big = false) {
  const v = views.get(h.unitId); if (!v) return;
  const p = posAt(U(h.unitId).type, h.at.x, h.at.z), mid = up(p, 0.8);
  sfx[big ? 'crit' : 'hit']();
  fx.burst(mid, color, { count: big ? 40 : 24, speed: big ? 3.6 : 2.6, size: big ? 0.3 : 0.22 }); if (!fx.inked) fx.ring(p, color, { max: big ? 2.6 : 1.9 });
  if (fx.inked) {
    const by = views.get(ringId), au = by && by !== v ? U(by.id) : null, d = au ? p.clone().sub(by.root.position).setY(0) : null, far = d && d.lengthSq() > 0.01;
    if (far) d.normalize();
    fx.splash(p, au ? inkOf(au.cmd || au.type, color) : color, { dir: far ? d : null, tier: h.killed ? 2 : Math.max(big ? 2 : 0, splashTier(h.damage, h)), heavy: !!au && HEAVY.has(au.type), wave: !!au && wets(au), side: far ? screenSide(d, 1) : 1 });
  }
  fx.flash(mid, 0xffffff, { size: big ? 3 : 2 }); fx.kick(big ? 0.3 : 0.14); flashUnit(v);
  fx.text('-' + h.damage, p, { color: big ? '#ffd75a' : '#ffffff', size: big || h.killed ? 1.3 : 1.0 });
  if (h.shielded) fx.text('SHIELDED', up(p, -0.55), { color: '#ffd36b', size: 0.62, life: 1.1 });
  if (h.spot) { fx.text('SPOTTED ×2', up(p, -0.55), { color: '#ffd24a', size: 0.66, life: 1.1 }); syncStatus(); }
  setFrac(v, h.hpAfter / U(h.unitId).maxHp); v.dirty = true; cutFx(v, h, p);
  redirectFx(h, p);
  if (h.killed || performance.now() > freezeUntil + 160) await hitStop(stopFor(h));   // a skill that catches five people freezes once, not five times
}
async function finishHits(hits, color) {
  await sleep(hits.some((h) => h.killed && !plainFall(views.get(h.unitId))) ? 260 : 120);
  for (const h of hits) if (h.killed) { const v = views.get(h.unitId); if (plainFall(v)) { addTail(deathAnim(v, color)); await sleep(80); } else await deathAnim(v, color); }   // several at once fall together, nobody waits
}
function beam(from, to, color, width = 0.32) {
  const len = from.distanceTo(to), m = new THREE.Mesh(new THREE.CylinderGeometry(width, width, len, 10, 1, true), glowMat(color, 0.9));
  m.position.copy(from).lerp(to, 0.5); m.lookAt(to); m.rotateX(Math.PI / 2); scene.add(m);
  const core = new THREE.Mesh(m.geometry, glowMat(0xffffff, 0.9)); core.scale.set(0.4, 1, 0.4); m.add(core);
  return tween(650, (k) => { const w = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85; m.scale.set(Math.max(0.01, w), 1, Math.max(0.01, w)); }).then(() => { scene.remove(m); m.geometry.dispose(); });
}
const playAbility = async (ev) => {
  hushAll(); const us = [U(ev.unitId), U(ev.targetId)].filter(Boolean); await showAbility(ev, onlySeen(fx, ...us), onlySeen(sfx, ...us));
  const m = ev.noticed && U(ev.noticed); if (m) { fx.text('THEY NOTICED', up(uPos(m), 1.5), { color: '#ff6b81', size: 0.6, life: 1.6 }); logLine('They noticed who keeps you standing: they are coming for <b>' + nm(m) + '</b>.', 'e'); }   // v2.219
};
async function showAbility(ev, fx, sfx) {
  const u = U(ev.unitId), v = views.get(ev.unitId); if (!u || !v) return;
  const color = elemColor(u.type), p = uPos(u), side = u.team === 'player' ? 'p' : 'e';
  ringId = u.id; ringColor = 0xffc23a;
  fx.text(ev.id === 'nova' && ev.phase === 'fire' ? 'NOVA CANNON!' : (ev.name || 'Nova Cannon').toUpperCase(), up(p, 0.45), { color: '#ffd36b', size: 0.72, life: 1.1 });
  if (ev.id === 'stringLoop') throwing = { by: u.id, until: gameNow() + 2500 };   // v2.224 the rope shows once it has left his hand
  if (v.ink && v.ink.seq && v.ink.seq('skill')) {   // v2.55 drawn ability gesture (Orphan Man's Shield Projection), then the effect
    const hitAt = ev.id === 'lastCall' ? 0.74 : ev.id === 'eruption' ? 0.3 : 0.55;   // the thrust is late in his swing; the burst still winds up below
    if (ev.id === 'eruption') await faceTo(v, p, world(ev.at.x, ev.at.z), 140);
    if (ev.targetId && ev.id === 'stringLoop') { const a = U(ev.targetId), b = ev.to.unitId ? U(ev.to.unitId) : null; await faceTo(v, p, uPos([a, b].find((o) => o && o !== u) || a), 120); }
    if (ev.targetId && ev.id === 'lastCall') await faceTo(v, p, uPos(U(ev.targetId)), 120);
    const ms = v.ink.play('skill'); await sleep(ms * hitAt);
    after(ms * (1 - hitAt) + 200, () => { if (v.ink.state === 'skill') v.ink.setFrame(restFrame(v)); });
  }
  if (ev.id === 'fortify') {
    sfx.windup(); fx.ring(p, 0x8fb8ff, { max: 2.2, life: 0.6 }); fx.burst(up(p, 0.7), 0x8fb8ff, { count: 20, speed: 1.6 });
    syncStatus(); await tween(220, (k) => v.body.scale.set(1 + 0.12 * Math.sin(k * Math.PI), 1 - 0.1 * Math.sin(k * Math.PI), 1 + 0.12 * Math.sin(k * Math.PI)));
    logLine('<b>' + nm(u) + '</b> fortifies (+60% DEF).', side);
  } else if (ev.id === 'regrowth') {
    sfx.heal(); ev.heals.forEach(helpedUp); fx.ring(p, 0x8df0a7, { max: 3.0, life: 0.8 });
    for (const h of ev.heals) { if (unseen(U(h.unitId))) continue; const q = world(h.at.x, h.at.z); fx.text('+' + h.heal, q, { color: '#8df0a7' }); fx.burst(up(q, 0.5), 0x8df0a7, { count: 14, speed: 1.4 }); const w = views.get(h.unitId); if (w) { setFrac(w, h.hpAfter / U(h.unitId).maxHp); w.dirty = true; } }
    await sleep(450);
    logLine('<b>' + nm(u) + '</b> casts Regrowth: ' + ev.heals.map((h) => nm(U(h.unitId)) + ' +' + h.heal).join(', ') + '.', side);
  } else if (ev.id === 'mend') {   // v2.204 Lucien: the drawing leaves the book and opens over the whole spot
    const at = world(ev.at.x, ev.at.z), R = MEND.radius + 0.5, blue = 0x5cc8f0, green = 0x8df0a7;
    if (ev.at.x !== u.x || ev.at.z !== u.z) { sfx.shoot(); await fx.projectile(up(p, 1.0), up(at, 0.4), blue, 240); }
    sfx.heal(); fx.ring(at, blue, { max: R * 1.5, life: 0.8 }); after(130, () => fx.ring(at, green, { max: R * 1.15, life: 0.7 })); fx.burst(up(at, 0.4), blue, { count: 26, speed: 2.4, size: 0.2 });
    ev.heals.forEach(helpedUp); for (const h of ev.heals) { const o = U(h.unitId), w = views.get(h.unitId); if (w) { setFrac(w, h.hpAfter / o.maxHp); w.dirty = true; } if (unseen(o)) continue; const q = uPos(o); fx.text('+' + h.heal, q, { color: '#8df0a7' }); fx.burst(up(q, 0.6), green, { count: 14, speed: 1.4 }); await sleep(70); }
    await sleep(380);
    logLine('<b>' + nm(u) + '</b> shares a drawing: ' + ev.heals.map((h) => nm(U(h.unitId)) + ' +' + h.heal).join(', ') + '.', side);
    const f = ev.heals.map((h) => U(h.unitId)).find((o) => o !== u); if (f) sayFor('help', u.id, f.id);
  } else if (ev.id === 'decree') {   // v2.56 field Cleo points the Life Staff
    const t = U(ev.targetId), q = uPos(t);
    await faceTo(v, p, q, 140); sfx.shoot(); await fx.projectile(up(p, 1.0), up(q, 0.9), 0xffb84a, 260);
    sfx.heal(); fx.ring(q, 0xffb84a, { max: 1.8, life: 0.6 }); fx.text('DECREE', up(q, 1.1), { color: '#ffcf6b', size: 0.6, life: 1.1 }); syncStatus(); await sleep(220);
    logLine('<b>' + nm(u) + '</b> issues a Royal Decree: ' + nm(t) + ' hits harder and moves further this turn.', side);
  } else if (ev.id === 'attend') {   // v2.212 First Maiden lifts the lantern for her king
    const t = U(ev.targetId), q = uPos(t), w = views.get(t.id), cold = 0x9fe0ff;
    const [word, col, says] = { free: ['FREED', '#dff4ff', 'frees ' + nm(t) + ' from whatever held him'], shield: ['SHIELDED', '#9fd8ff', 'shields ' + nm(t) + ' (' + abilityOf(u).ward + ' damage)'], heal: ['+' + ((ev.heals[0] || {}).heal || 0), '#8df0a7', 'heals ' + nm(t) + ': +' + ((ev.heals[0] || {}).heal || 0) + ' HP'], power: ['STRONGER', '#ff9a8a', 'gives ' + nm(t) + ' strength: +' + Math.round(CMD.hypeDmg * 100) + '% damage and +1 move this turn'] }[ev.need];
    fx.flash(up(p, 1.5), cold, { size: 1.6 }); sfx.shoot(); await fx.projectile(up(p, 1.5), up(q, 1.0), cold, 300);
    sfx.heal(); fx.ring(q, cold, { max: 2, life: 0.7 }); fx.burst(up(q, 0.6), cold, { count: 22, speed: 1.6 }); fx.text(word, up(q, 1.3), { color: col, size: 0.75, life: 1.3 });
    for (const h of ev.heals) if (w) { setFrac(w, h.hpAfter / t.maxHp); w.dirty = true; } syncStatus(); await sleep(420);
    logLine('<b>' + nm(u) + '</b> ' + says + '.', side);
  } else if (ev.id === 'aegis') {
    const t = U(ev.targetId), q = uPos(t);
    sfx.shoot(); await fx.projectile(up(p, 0.9), up(q, 0.8), 0xffd36b, 300);
    sfx.heal(); fx.ring(q, 0xffd36b, { max: 2, life: 0.6 }); syncStatus(); await sleep(250);
    logLine('<b>' + nm(u) + '</b> shields ' + nm(t) + ' with ' + (ev.name || 'Aegis') + '.', side); sayFor('help', u.id, t.id);
  } else if (ev.id === 'arrowReign') {   // v2.259 Cassius' arm is up: the ground is marked, both sides see it
    await camWait([u, ev.at], 150); reignLook.sync(rains(state)); sfx.windup();
    for (const t of ev.area) fx.ring(world(t.x, t.z), side === 'p' ? 0x6fb4ff : 0xff4a5a, { max: 0.7, life: 0.45 });
    fx.text('ARROWS NEXT TURN', up(world(ev.at.x, ev.at.z), 0.9), { color: side === 'p' ? '#a8d4ff' : '#ff9a9a', size: 0.85, life: 1.6 });
    logLine('<b>' + nm(u) + '</b> calls the arrows: ' + (side === 'p' ? 'they come down on the blue tiles <b>at the start of your next turn</b>.' : 'they come down on the red tiles <b>as you end your turn</b>. Walk out, or knock ' + nm(u) + ' out first.'), side); await sleep(520);
  } else if (ev.id === 'raise') await playDead({ type: 'bones', unitId: u.id, team: u.team, ids: ev.ids }, runToken);
  else if (ev.id === 'barricade') {
    if (ev.removed) { const w = views.get(ev.removed); if (w) deathAnim(w, 0x8a6a4a); }
    const b = U(ev.spawned), q = uPos(b);
    let w = views.get(b.id);
    if (!w) { w = createView(b); w.facing = v.facing; w.root.rotation.y = v.facing; }
    w.root.position.copy(q); w.root.visible = true; w.frac = w.shown = w.ghost = 1; w.dirty = true;
    await faceTo(v, p, q, 140); sfx.windup();
    fx.burst(up(q, 0.4), 0xb08a5a, { count: 22, speed: 2.2, gravity: 1.2 });
    await tween(320, (k) => { w.root.scale.set(1, Math.max(0.05, ease.out(k)), 1); });
    w.root.scale.setScalar(1); sfx.block(); fx.ring(q, 0xc8a070, { max: 1.6, life: 0.5 }); fx.kick(0.12);
    logLine('<b>' + nm(u) + '</b> throws up a Scrap Barricade.', side);
  } else if (ev.id === 'glacierWall') {
    for (const id of ev.removed || []) { const w = views.get(id); if (w) deathAnim(w, 0x9fe4ff); }
    const ws = ev.spawnedAll.map((id) => U(id)).filter(Boolean);
    const mid = ws.reduce((a, w) => a.add(uPos(w)), new THREE.Vector3()).multiplyScalar(1 / Math.max(1, ws.length));
    await faceTo(v, p, mid, 140); sfx.windup();
    fx.burst(up(p, 0.7), 0x9fe4ff, { count: 18, speed: 1.6 });
    const wv = ws.map((b) => {
      let w = views.get(b.id);
      if (!w) w = createView(b);
      w.root.position.copy(uPos(b)); w.root.visible = true; w.root.scale.set(1, 0.05, 1); w.frac = w.shown = w.ghost = 1; w.dirty = true;
      fx.burst(up(uPos(b), 0.3), 0xcff6ff, { count: 14, speed: 2, gravity: 1.2 });
      return w;
    });
    await tween(340, (k) => { for (const w of wv) w.root.scale.set(1, Math.max(0.05, ease.out(k)), 1); });
    for (const w of wv) { w.root.scale.setScalar(1); fx.ring(w.root.position, 0x9fe4ff, { max: 1.4, life: 0.5 }); }
    sfx.block(); fx.kick(0.14);
    if (ev.caged) { fx.text('LOCKED IN ICE', up(uPos(U(ev.caged)), 0.5), { color: '#cff6ff', size: 0.7, life: 1.1 }); logLine('<b>' + nm(u) + '</b> locks ' + nm(U(ev.caged)) + ' in an Ice Cage (' + ws.length + ' blocks).', side); }
    else logLine('<b>' + nm(u) + '</b> raises a Glacier Wall (' + ws.length + ' blocks).', side);
  } else if (ev.id === 'stim') {
    sfx.heal(); fx.text('-' + ev.hpCost + ' HP', up(p, -0.2), { color: '#ff8a9a', size: 0.7 });
    fx.burst(up(p, 0.8), 0x4fe8ff, { count: 24, speed: 1.8 }); fx.ring(p, 0x4fe8ff, { max: 2, life: 0.5 });
    setFrac(v, ev.hpAfter / u.maxHp); v.dirty = true; syncStatus();
    await tween(240, (k) => v.body.scale.set(1 + 0.15 * Math.sin(k * Math.PI), 1 + 0.08 * Math.sin(k * Math.PI), 1 + 0.15 * Math.sin(k * Math.PI)));
    logLine('<b>' + nm(u) + '</b> slams a Contraband Stim: +40% ATK this turn (−' + ev.hpCost + ' HP).', side);
  } else if (ev.id === 'mark') {
    const t = U(ev.targetId), q = uPos(t);
    await faceTo(v, p, q, 140); sfx.shoot();
    await fx.projectile(up(p, 1.0), up(q, 0.8), 0xff2a3a, 260);
    fx.ring(q, 0xff2a3a, { max: 1.6, life: 0.6 }); syncStatus(); sfx.select(); await sleep(260);
    logLine('<b>' + nm(u) + '</b> marks ' + nm(t) + ': +25% damage taken for 2 turns.', side);
  } else if (ev.id === 'spot') {   // v2.33 Veiled Spy: spyglass glint, gold eye on the target
    const t = U(ev.targetId), q = uPos(t);
    await faceTo(v, p, q, 140); sfx.select();
    fx.flash(up(p, 1.0), 0x7fe8ff, { size: 1.4 });
    await fx.projectile(up(p, 1.0), up(q, 1.2), 0xffd24a, 220);
    fx.ring(q, 0xffd24a, { max: 1.7, life: 0.6 }); fx.text('SPOTTED', up(q, -0.5), { color: '#ffd24a', size: 0.75, life: 1.2 }); syncStatus(); await sleep(260);
    logLine('<b>' + nm(u) + '</b> spots ' + nm(t) + ': your next hit on it deals DOUBLE damage.', side);
  } else if (ev.id === 'soothe') {   // v2.183 Rafi talks: one of them sits down inside, the others lose it
    const t = U(ev.targetId), q = uPos(t), say = (STORY_BATTLES[match.fight] || {}).talk, turn = say && say[(state.goal.talks = (state.goal.talks || 0) + 1, (state.goal.talks - 1) % say.length)], mad = ev.angry.map((id) => U(id)).filter((o) => o && o.alive);
    await faceTo(v, p, q, 140); sfx.select(); if (turn) { chat.stop(); chat.tell([{ id: u.id, text: turn[0] }, ...(mad.length ? [{ id: mad[0].id, text: turn[1] }] : [])]); logNote('<b>' + nm(u) + '</b>: “' + turn[0] + '”', side, 'say'); }
    for (let i = 0; i < 3; i++) { fx.ring(p, 0xb8a8ff, { max: 2.4 + i, life: 0.8 }); await sleep(130); }
    sfx.heal(); fx.text('CALM', up(q, 0.9), { color: '#c9bcff', size: 0.8, life: 1.3 }); syncStatus(); await sleep(380);
    if (mad.length) { sfx.error(); for (const o of mad) { const w = uPos(o); fx.text('+' + Math.round(100 * SOOTHE.anger * o.fume) + '%', up(w, 0.9), { color: '#ff6a5a', size: 0.75, life: 1.4 }); fx.burst(up(w, 1.1), 0xff5a3a, { count: 9, speed: 1.6, size: 0.18, life: 0.6 }); } fx.kick(0.1); await sleep(420); }
    paintGoalChip();
    logLine('<b>' + nm(u) + '</b> talks to ' + nm(t) + ', who calms down.' + (mad.length ? ' Everybody else gets angrier: +' + Math.round(100 * SOOTHE.anger) + '% damage.' : ''), side);
  } else if (ev.id === 'glasses') {   // v2.194 Therma talks to two people at once
    const who = ev.pair.map((id) => U(id)), q = uPos(who[0]), c = ev.calm ? 0xb8a8ff : 0xff6aa8, css = ev.calm ? '#c9bcff' : '#ff9ac4', b = STORY_BATTLES[match.fight] || {}, say = ev.calm ? b.talk : b.cheer, quick = ev.left !== undefined;
    const pct = (o) => (ev.self === 'calm' ? '−' + Math.round(100 * GLASSES.still[stillOf(o)]) : ev.calm ? '−' + Math.round(100 * GLASSES.calm[hushOf(o)]) : '+' + Math.round(100 * GLASSES.fire[fireOf(o)])) + '%';
    if (!ev.self) await faceTo(v, p, q, quick ? 80 : 140); sfx.select();
    if (say && !ev.self) { const g = state.goal, line = say[(g.talks || 0) % say.length][0]; g.talks = (g.talks || 0) + 1; chat.stop(); chat.tell([{ id: u.id, text: line }]); logNote('<b>' + nm(u) + '</b>: “' + line + '”', side, 'say'); }
    for (let i = 0; i < (quick ? 1 : 2); i++) { fx.ring(p, c, { max: 2.4 + i, life: 0.8 }); await sleep(120); }
    if (ev.calm) sfx.heal(); else sfx.bright();
    for (const o of who) { const w = uPos(o); fx.ring(w, c, { max: 1.6, life: 0.6 }); fx.text((ev.self === 'calm' ? 'STEADY ' : ev.calm ? 'CALM ' : 'FIRED UP ') + pct(o), up(w, 0.9), { color: css, size: 0.7, life: 1.4 }); }
    syncStatus(); await sleep(quick ? 200 : 380);
    logLine('<b>' + (ev.mood && ev.mood.form ? CONFIG.monsters[u.base].name : nm(u)) + '</b> ' + (ev.self ? 'talks to herself: ' + pct(u) + (ev.calm ? ' damage taken until her next turn.' : ' damage this turn.') : 'takes her glasses off: ' + who.map((o) => nm(o) + ' ' + pct(o)).join(', ') + (ev.calm ? ' damage through their next turn.' : ' damage this turn.')), side);
    if (ev.mood && ev.mood.form) await playMood(u, u.base, ev.mood.form);
  } else if (ev.id === 'stayBack') {   // v2.199 ice Therma: it slips out of her hands and runs along the ground
    const t = U(ev.targetId), q = uPos(t), far = p.distanceTo(q), n = Math.max(3, Math.round(far / 0.42)), run = [], drawn = v.ink && v.ink.seq && v.ink.seq('attack');
    await faceTo(v, p, q, 120); if (!drawn) sfx.windup();
    for (let i = 1; i <= n; i++) { const w = p.clone().lerp(q, i / n); w.x += (Math.random() - 0.5) * 0.22; w.z += (Math.random() - 0.5) * 0.22; run.push([w, i * 34, 0.45 + 0.45 * i / n]); }
    sfx.freeze(0.9); fx.flash(up(p, 1), 0xd8f4ff, { size: 1.8 }); iceRun(run, 460); await sleep(n * 34 + 60);
    for (const h of ev.hits) await abilityHitFx(h, 0x7fd8ff);
    syncStatus(); for (const id of ev.held) { const o = U(id); if (unseen(o)) continue; const w = uPos(o); fx.ring(w, 0x9fe4ff, { max: 1.3, life: 0.5 }); fx.text('FEET FROZEN', up(w, 0.55), { color: '#bfeaff', size: 0.6, life: 1.3 }); }
    await finishHits(ev.hits, 0x7fd8ff); await sleep(160);
    logLine('<b>' + nm(u) + '</b> wants them to stay back: ' + ev.hits.map((h) => nm(U(h.unitId)) + ' ' + h.damage + (h.killed ? ' (KO)' : '')).join('') + (ev.held.length ? '. Can\'t walk next turn: ' + ev.held.map((id) => nm(U(id))).join(', ') : '') + '.', side);
  } else if (ev.id === 'cleanse') {   // v2.177 paint washes the Quota off: it breaks, and they walk out of the fight
    const t = U(ev.targetId), w = views.get(t.id), q = uPos(t), paints = [0xff8a6a, 0xffd24a, 0x5fd0c8, 0x8fa8ff, 0xf6a8d0];
    await faceTo(v, p, q, 140); sfx.windup(); if (v.ink && v.ink.seq && v.ink.seq('attack')) v.ink.play('attack');
    for (const c of paints) { fx.projectile(up(p, 1.0), up(q, 0.5 + Math.random() * 0.8), c, 260); await sleep(55); }
    await sleep(220); sfx.heal(); const big = ev.hits && ev.hits.length; if (w && !big) w.hp.sprite.visible = false;
    paints.forEach((c, i) => { fx.ring(q, c, { max: 1.2 + i * 0.35, life: 0.6 + i * 0.08 }); fx.burst(up(q, 0.7), c, { count: 12, speed: 2.2, size: 0.2, life: 0.9 }); });
    if (big) { await sleep(200); for (const h of ev.hits) await abilityHitFx(h, 0x8df0a7, true); await finishHits(ev.hits, 0x8df0a7); logLine('<b>' + nm(u) + '</b> washes part of the Quota off ' + nm(t) + ': ' + ev.hits.map((h) => h.damage + (h.killed ? ' (KO)' : '')).join('') + '.', side); paintGoalChip(); return; }
    await sleep(260); sfx.bright(); fx.flash(up(q, 1.1), 0xffffff, { size: 2.6 }); fx.text('CLEANSED', up(q, 0.9), { color: '#8df0a7', size: 0.8, life: 1.5 });
    if (ev.held) { if (w && w.ink) await tween(420, (k) => { w.ink.lean = 1.3 * ease.out(k); }); logLine('<b>' + nm(u) + '</b> washes the Quota off ' + nm(t) + '. They fall over and lie still.', side); await sleep(300); return; }   // v2.232 what happens now is the next phase's scene
    if (w) await setFree(w, q);
    logLine('<b>' + nm(u) + '</b> washes the Quota off ' + nm(t) + '. Free, and out of the fight.', side);
  } else if (ev.id === 'waypoint') {  // Compass Scout: both pieces blink to each other's tile
    const t = U(ev.targetId), w = views.get(ev.targetId);
    sfx.windup(); fx.ring(p, 0x3fe08a, { max: 1.8, life: 0.5 });
    const legs = ev.swap.map((m) => ({ vv: views.get(m.unitId), a: posAt(U(m.unitId).type, m.from.x, m.from.z), b: posAt(U(m.unitId).type, m.to.x, m.to.z) })).filter((l) => l.vv);
    for (const l of legs) fx.burst(up(l.a, 0.6), 0x3fe08a, { count: 18, speed: 1.6 });
    await tween(320, (k) => { for (const l of legs) { l.vv.root.position.lerpVectors(l.a, l.b, ease.inOut(k)); l.vv.root.position.y = l.a.y + Math.sin(k * Math.PI) * 0.9; } });
    for (const l of legs) { l.vv.root.position.copy(l.b); fx.ring(l.b, 0x3fe08a, { max: 1.5, life: 0.45 }); }
    sfx.select(); if (w) w.dirty = true; v.dirty = true;
    logLine('<b>' + nm(u) + '</b> follows the compass and swaps places with ' + nm(t) + '.', side);
  } else if (ev.id === 'offering') {  // Tray Servant: heal + cleanse
    sfx.heal(); ev.heals.forEach(helpedUp); fx.ring(p, 0xf4e2a8, { max: 1.6, life: 0.5 });
    for (const h of ev.heals) { if (unseen(U(h.unitId))) continue; const q = world(h.at.x, h.at.z); fx.text('+' + h.heal, q, { color: '#8df0a7' }); fx.burst(up(q, 0.6), 0xf4e2a8, { count: 18, speed: 1.4 }); const w = views.get(h.unitId); if (w) { setFrac(w, h.hpAfter / U(h.unitId).maxHp); w.dirty = true; } }
    if (ev.cleansed) fx.text('CLEANSED', up(uPos(U(ev.targetId)), -0.5), { color: '#f4e2a8', size: 0.7, life: 1.1 });
    syncStatus(); await sleep(260);
    logLine('<b>' + nm(u) + '</b> ' + (ev.targetId === u.id ? 'patches herself up' : u.type === 'trayServant' ? 'serves an Offering to ' + nm(U(ev.targetId)) : 'uses ' + abilityOf(u).name + ' on ' + nm(U(ev.targetId))) + ': +' + ev.heals[0].heal + ' HP' + (ev.cleansed ? ', cleansed' : '') + '.', side); if (ev.targetId !== u.id) sayFor('help', u.id, ev.targetId);
  } else if (ev.id === 'lastCall') {   // v2.71 London Beak, hat on: one clean thrust
    const t = U(ev.targetId), q = uPos(t), red = 0xff2a34;
    if (!(v.ink && v.ink.seq && v.ink.seq('skill'))) { await faceTo(v, p, q, 120); sfx.windup(); await sleep(140); }
    const dx = (q.x - p.x) * 0.38, dz = (q.z - p.z) * 0.38;
    await tween(80, (k) => v.body.position.set(dx * k, 0, dz * k));
    sfx.crit(); fx.slash(up(q, 0.8), red, { size: ev.finish ? 2.6 : 1.8 }); fx.flash(up(q, 0.8), ev.finish ? 0xffffff : red, { size: ev.finish ? 3 : 2 });
    if (ev.finish) fx.text(ev.alone ? 'CAUGHT ALONE' : 'LAST CALL', up(q, 1.2), { color: '#ff5a5a', size: 0.85, life: 1.2 });
    for (const h of ev.hits) await abilityHitFx(h, red, true);
    await tween(150, (k) => v.body.position.set(dx * (1 - k), 0, dz * (1 - k)));
    await finishHits(ev.hits, red);
    if (ev.again) { fx.text('AGAIN', up(uPos(u), 1.6), { color: '#ffc247', size: 0.8, life: 1.1 }); sfx.bright(); }
    logLine('<b>' + nm(u) + '</b> ' + (ev.finish ? 'finishes ' + nm(t) + (ev.alone ? ', caught alone' : '') + (ev.again ? ' and is ready again, free.' : '.') : 'hits ' + nm(t) + ' for ' + ev.hits.map((h) => h.damage + (h.killed ? ' (KO)' : '')).join('') + '.'), side);
  } else if (ev.id === 'flameBurst') {   // v2.195 fire Therma: flames out of both hands, over the three tiles in front of her
    const c = ev.lane.reduce((a, t) => { const w = world(t.x, t.z); a.x += w.x / ev.lane.length; a.z += w.z / ev.lane.length; return a; }, new THREE.Vector3(0, p.y, 0)), fire = 0xff6a1e;
    await faceTo(v, p, c, 110); sfx.windup(); const seq = v.ink && v.ink.seq && v.ink.seq('attack');
    if (v.ink && v.ink.seq && v.ink.seq('charge')) await sleep(v.ink.play('charge'));   // v2.197 she gathers the fireball first
    if (seq) v.ink.play('attack'); else if (v.ink) v.ink.setFrame('attack');
    fx.burst(up(p, 0.9), 0xffc04a, { count: 18, speed: 1.2, size: 0.2 }); await sleep(seq ? 330 : 160);
    sfx.lava(); fx.kick(0.35); fx.flash(up(p, 1), fire, { size: 2.6 });
    for (let k = 1; k <= 3; k++) { for (const t of ev.lane) { const w = world(t.x, t.z); fx.burst(up(p.clone().lerp(w, k / 3), 0.7), k % 2 ? fire : 0xffc04a, { count: 12, speed: 1.8, size: 0.32, life: 0.6 }); } await sleep(55); }
    for (const t of ev.lane) { const w = world(t.x, t.z); fx.ring(w, fire, { max: 1.2, life: 0.5 }); fx.burst(up(w, 0.3), fire, { count: 20, speed: 2.4, size: 0.3 }); }
    for (const h of ev.hits) await abilityHitFx(h, fire, true);
    if (ev.heat) { fx.text('-' + ev.heat, up(p, 0.2), { color: '#ff9a5a', size: 0.7 }); setFrac(v, ev.hpAfter / u.maxHp); v.dirty = true; }
    await finishHits(ev.hits, fire); syncStatus();
    if (v.ink) v.ink.setFrame(restFrame(v));
    logLine('<b>' + nm(u) + '</b> bursts into flames: ' + ev.hits.map((h) => nm(U(h.unitId)) + ' ' + h.damage + (h.killed ? ' (KO)' : '')).join(', ') + (ev.heat ? '. It costs her ' + ev.heat + '.' : '.'), side);
  } else if (ev.id === 'fetch') await pair.fetch(ev, u, v, fx);
  else if (ev.id === 'leash') await pair.leash(ev, u, v, fx);
  else if (ev.id === 'bounty') await rio.bounty(ev, u, v, fx); else if (ev.id === 'quickDraw') await rio.quickDraw(ev, u, v, fx);
  else if (ev.id === 'redArc') {   // v2.71 berserk: one wide swing over the whole area
    const c = ev.lane.reduce((a, t) => { const w = world(t.x, t.z); a.x += w.x / ev.lane.length; a.z += w.z / ev.lane.length; return a; }, new THREE.Vector3(0, p.y, 0)), red = 0xff2a34;
    await faceTo(v, p, c, 110); sfx.windup(); if (!unseen(u)) beakSound('swing');
    const dx = (c.x - p.x) * 0.45, dz = (c.z - p.z) * 0.45, sx = screenSide({ x: dx, z: dz }, v.sign || 1);
    if (v.ink) v.ink.setFrame('windup');   // drawn charge-up, then the slash plays through the swing
    if (v.ink && v.ink.seq && v.ink.seq('windup')) await sleep(170);
    await tween(200, (k) => { v.body.position.set(-dx * 0.4 * k, 0, -dz * 0.4 * k); if (v.ink) v.ink.lean = sx * 0.25 * k; });
    const cut = v.ink && v.ink.seq && v.ink.seq('attack') ? gameNow() + v.ink.play('attack') : 0; if (v.ink && !cut) v.ink.setFrame('attack');
    await tween(cut ? 170 : 110, (k) => { v.body.position.set(dx * (1.4 * k - 0.4), 0, dz * (1.4 * k - 0.4)); if (v.ink) v.ink.lean = sx * (0.25 - 0.6 * k); });
    sfx.crit(); fx.kick(0.4); fx.slash(up(c, 0.7), red, { size: 3.6 });
    for (const t of ev.lane) { const w = world(t.x, t.z); fx.ring(w, red, { max: 1.2, life: 0.45 }); fx.burst(up(w, 0.4), red, { count: 16, speed: 2.6, size: 0.24 }); }
    for (const h of ev.hits) await abilityHitFx(h, red, true);
    if (cut > gameNow()) await sleep(Math.min(200, cut - gameNow()));
    await tween(200, (k) => { v.body.position.set(dx * (1 - k), 0, dz * (1 - k)); if (v.ink) v.ink.lean = -sx * 0.35 * (1 - k); });
    if (v.ink) { v.ink.lean = 0; v.ink.setFrame(restFrame(v)); }
    await finishHits(ev.hits, red);
    logLine('<b>' + nm(u) + '</b> uses ' + (abilityOf(u) || { name: 'Red Arc' }).name + ': ' + ev.hits.map((h) => nm(U(h.unitId)) + ' ' + h.damage + (h.killed ? ' (KO)' : '')).join(', ') + '.', side);
  } else if (ev.id === 'horusStrike') {  // Horus Blade: emerald slash through the armour
    const t = U(ev.targetId), q = uPos(t);
    await faceTo(v, p, q, 120); sfx.windup();
    await tween(130, (k) => v.body.position.lerpVectors(new THREE.Vector3(), new THREE.Vector3((q.x - p.x) * 0.35, 0, (q.z - p.z) * 0.35), k));
    sfx.crit(); fx.flash(up(q, 0.8), 0x3fe08a, { size: 2.4 }); fx.burst(up(q, 0.8), 0xffd24a, { count: 30, speed: 3.2, size: 0.2 });
    for (const h of ev.hits) await abilityHitFx(h, 0x3fe08a, true);
    await tween(140, (k) => v.body.position.set((q.x - p.x) * 0.35 * (1 - k), 0, (q.z - p.z) * 0.35 * (1 - k)));
    await finishHits(ev.hits, 0x3fe08a);
    logLine('<b>' + nm(u) + '</b> lands a Horus Strike on ' + nm(t) + ' (ignores half DEF): ' + ev.hits.map((h) => h.damage + (h.killed ? ' (KO)' : '')).join('') + '.', side);
  } else if (ev.id === 'stringLoop') {   // v2.223 Kwame throws a loop (the rope itself: syncStrings)
    throwing = null;
    const a = U(ev.targetId), b = ev.to.unitId ? U(ev.to.unitId) : null, far = [a, b].find((o) => o && o !== u) || a, q = uPos(far), end = b ? uPos(b) : world(ev.to.x, ev.to.z);
    await faceTo(v, p, q, 140); sfx.swoosh(); await tween(260, (k) => { if (v.ink) v.ink.lean = -0.16 * Math.sin(k * Math.PI) * screenSide(q.clone().sub(p).setY(0), 1); });
    if (v.ink) v.ink.lean = 0; sfx.block(); for (const at of [uPos(a), end]) fx.ring(at, 0xffd98a, { max: 1.3, life: 0.45 });
    const boss = ev.tie && ev.tie.knot && [a, b].find((o) => o && wrapOf(state, o)), full = ev.tie && ev.tie.bound;
    fx.text(boss ? (full ? 'TIED UP!' : knots(state) + ' / ' + state.goal.wrap.need) : b ? 'TIED' : 'HELD', up(uPos(boss || a), boss ? 1.1 : -0.4), { color: '#ffd98a', size: full ? 1.3 : boss ? 1 : 0.75, life: full ? 1.9 : 1.1 });
    if (full) { fx.kick(0.4); sfx.crit(); fx.ring(uPos(boss), 0xffd98a, { max: 3, life: 0.8 }); syncGoal(); paintGoalChip(); await sleep(400); } await sleep(260);
    logLine('<b>' + nm(u) + '</b> ties ' + nm(a) + ' to ' + (b === u ? 'himself' : b ? nm(b) : 'the ' + ropeName(ev.to)) + '.', side); if (full) logLine('<b>' + nm(boss) + '</b> can\'t move for ' + state.goal.bound + ' turns. Now hit him with everything, Art Cleanse first.', side);
  } else if (ev.id === 'holdLine') {   // v2.41 Bram plants his feet
    sfx.block(); fx.kick(0.12); fx.ring(p, 0xc8a06a, { max: 2.6, life: 0.6 }); fx.burst(up(p, 0.2), 0xb89a7a, { count: 26, speed: 2.2 });
    await tween(220, (k) => v.body.scale.set(1 + 0.12 * Math.sin(k * Math.PI), 1 - 0.1 * Math.sin(k * Math.PI), 1 + 0.12 * Math.sin(k * Math.PI)));
    fx.text('HOLD THE LINE', up(p, -0.4), { color: '#e8c48a', size: 0.7, life: 1.2 }); syncStatus();
    logLine('<b>' + nm(u) + '</b> holds the line: allies next to him take 30% less.', side);
  } else if (ev.id === 'formation') {  // v2.41 Kira calls the formation
    // v2.52 Justin's ULT animation (gathers the orphans, then points forward) plays first; the call lands on the point
    const seqMs = v.ink && v.ink.play ? v.ink.play('ult') : 0;
    if (seqMs) { sfx.windup(); await sleep(seqMs * 0.62); }
    sfx.select(); fx.ring(p, 0xff5a5a, { max: 3.2, life: 0.7 });
    for (const id of ev.refreshed) { const w = views.get(id); if (w) { fx.ring(w.root.position, 0xffd24a, { max: 1.4, life: 0.5 }); fx.text('READY', up(w.root.position, -0.4), { color: '#ffd24a', size: 0.6, life: 1 }); } }
    await sleep(seqMs ? Math.max(300, seqMs * 0.38 + 250) : 300);
    if (v.ink && v.ink.state === 'ult') v.ink.setFrame(restFrame(v));
    logLine('<b>' + nm(u) + '</b> calls the formation: ' + ev.refreshed.length + ' orphan' + (ev.refreshed.length === 1 ? '' : 's') + ' ready again.', side);
  } else if (ev.id === 'jam') {   // v2.41 Jude jams a Quota watch
    const t = U(ev.targetId), q = uPos(t);
    await faceTo(v, p, q, 140); sfx.shoot();
    const bind = u.type === 'phattra' || cfgOf(u).fieldCmd === 'phattra';   // Life-Bind
    await fx.projectile(up(p, 0.9), up(q, 0.9), bind ? 0x46e0a0 : 0x5ff2ff, 240);
    fx.burst(up(q, 0.9), bind ? 0xe2b84a : 0xff8a3a, { count: 24, speed: 2 }); fx.text(bind ? 'BOUND' : 'JAMMED', up(q, -0.5), { color: '#ff9a4a', size: 0.75, life: 1.2 }); syncStatus(); await sleep(240);
    logLine('<b>' + nm(u) + '</b> ' + (bind ? 'binds ' + nm(t) : 'jams ' + nm(t) + '\'s watch') + ': no skills and −1 move.', side);
  } else if (ev.id === 'hitRun' || ev.id === 'longShot') {   // v2.41 Talia's knives / Ezra's long shot
    const t = U(ev.targetId), q = uPos(t), col = ev.id === 'hitRun' ? 0xff4a4a : 0x7fd8ff;
    await faceTo(v, p, q, 120); sfx.windup();
    if (ev.id === 'hitRun') await tween(120, (k) => v.body.position.lerpVectors(new THREE.Vector3(), new THREE.Vector3((q.x - p.x) * 0.35, 0, (q.z - p.z) * 0.35), k));
    else { sfx.shoot(); fx.flash(up(p, 1.0), col, { size: 1.6 }); await fx.projectile(up(p, 1.0), up(q, 0.8), col, 200); }
    sfx.crit(); fx.flash(up(q, 0.8), col, { size: 2.2 });
    for (const h of ev.hits) await abilityHitFx(h, col, true);
    if (ev.id === 'hitRun') await tween(140, (k) => v.body.position.set((q.x - p.x) * 0.35 * (1 - k), 0, (q.z - p.z) * 0.35 * (1 - k)));
    if (ev.freeMove) fx.text('FREE MOVE', up(p, -0.4), { color: '#8df0a7', size: 0.65, life: 1.1 });
    await finishHits(ev.hits, col);
    logLine('<b>' + nm(u) + '</b> uses ' + ev.name + ' on ' + nm(t) + ': ' + ev.hits.map((h) => h.damage + (h.killed ? ' (KO)' : '')).join('') + (ev.freeMove ? ', then slips away' : '') + '.', side);
  } else if (ev.id === 'cleanSlate') {   // v2.228 Seraphina's one stroke: blue fire on an enemy, light on a friend
    const t = U(ev.targetId), q = uPos(t), blue = 0x58bfff, foe = t.team !== u.team;
    if (t !== u) { await faceTo(v, p, q, 120); sfx.shoot(); await fx.projectile(up(p, 1.0), up(q, 0.8), blue, 200); }
    if (foe) {
      sfx.crit(); fx.slash(up(q, 0.8), blue, { size: 2 }); if (ev.wiped) fx.text('WIPED CLEAN', up(q, 1.25), { color: '#bfe8ff', size: 0.75, life: 1.3 }); syncStatus();
      for (const h of ev.hits) await abilityHitFx(h, blue, true); await finishHits(ev.hits, blue);
    } else {
      sfx.heal(); ev.heals.forEach(helpedUp); fx.ring(q, blue, { max: 1.8, life: 0.6 }); fx.burst(up(q, 0.6), 0xbfe8ff, { count: 20, speed: 1.5 });
      for (const h of ev.heals) { const w = views.get(h.unitId); if (h.heal) fx.text('+' + h.heal, q, { color: '#8df0a7' }); if (w) { setFrac(w, h.hpAfter / U(h.unitId).maxHp); w.dirty = true; } }
      if (ev.cleansed) fx.text('FREED', up(q, 1.2), { color: '#dff4ff', size: 0.7, life: 1.2 }); syncStatus(); await sleep(300);
    }
    logLine('<b>' + nm(u) + '</b> ' + (foe ? 'wipes the slate on ' + nm(t) + ': ' + ev.hits.map((h) => h.damage + (h.killed ? ' (KO)' : '')).join('') + (ev.wiped ? ', every shield and boost gone' : '') : 'wipes the slate for ' + nm(t) + ': +' + ev.heals[0].heal + ' HP' + (ev.cleansed ? ', freed' : '')) + '.', side); if (!foe && t !== u) sayFor('help', u.id, t.id);
  } else if (ev.id === 'baton') {
    const t = U(ev.targetId), q = uPos(t);
    await faceTo(v, p, q, 120); sfx.windup();
    await tween(140, (k) => v.body.position.lerpVectors(new THREE.Vector3(), new THREE.Vector3((q.x - p.x) * 0.3, 0, (q.z - p.z) * 0.3), k));
    sfx.crit(); fx.flash(up(q, 0.8), 0x8fe2ff, { size: 2.6 }); fx.burst(up(q, 0.8), 0x5fd0ff, { count: 36, speed: 3.4, size: 0.2 });
    for (const h of ev.hits) await abilityHitFx(h, 0x5fd0ff, true);
    if (ev.hits[0] && ev.hits[0].stunned) { fx.text('STUNNED', up(q, -0.5), { color: '#8fe2ff', size: 0.8, life: 1.2 }); syncStatus(); }
    await tween(140, (k) => v.body.position.set((q.x - p.x) * 0.3 * (1 - k), 0, (q.z - p.z) * 0.3 * (1 - k)));
    await finishHits(ev.hits, 0x5fd0ff);
    logLine('<b>' + nm(u) + '</b> uses ' + (ev.name || 'Shock Baton') + ' on ' + nm(t) + ': ' + ev.hits.map((h) => h.damage + (h.killed ? ' (KO)' : h.stunned ? ', stunned' : '')).join('') + '.', side);
  } else if (ev.id === 'eruption') {
    const q = world(ev.at.x, ev.at.z), eC = (abilityOf(u) || {}).color || 0xff6a20, wet = eC !== 0xff6a20, h0 = v.turns ? 2 : 1;
    await faceTo(v, p, q, 140); sfx.windup();
    await tween(160, (k) => v.body.scale.set(1 + 0.15 * k, 1 - 0.2 * k, 1 + 0.15 * k));
    sfx.shoot(); fx.flash(up(p, h0), wet ? eC : 0xff7a1a, { size: 2.2 }); v.body.scale.set(1, 1, 1);
    await fx.projectile(up(p, h0 + 0.1), up(q, 0.7), eC, 420);
    fx.ring(q, eC, { max: 3.4, life: 0.7 }); fx.burst(up(q, 0.4), wet ? 0xdff6ff : 0xffb347, { count: 50, speed: 4, size: 0.3 });
    for (const [i, h] of ev.hits.entries()) await abilityHitFx(h, eC, i === 0);
    await finishHits(ev.hits, eC);
    logLine('<b>' + nm(u) + '</b> ' + (wet ? 'uses ' + ev.name : 'erupts') + ': ' + ev.hits.map((h) => nm(U(h.unitId)) + ' ' + h.damage).join(', ') + '.', side);
  } else if (ev.id === 'volley') {
    const end = world(ev.lane[ev.lane.length - 1].x, ev.lane[ev.lane.length - 1].z);
    await faceTo(v, p, end, 140);
    for (let i = 0; i < 3; i++) { sfx.shoot(); fx.projectile(up(p, 0.9), up(end, 0.7), color, 300 + i * 60); await sleep(70); }
    await sleep(240);
    for (const h of ev.hits) await abilityHitFx(h, color);
    await finishHits(ev.hits, color);
    logLine('<b>' + nm(u) + '</b> fires a Piercing Volley' + (ev.hits.length ? ': ' + ev.hits.map((h) => nm(U(h.unitId)) + ' ' + h.damage).join(', ') : '') + '.', side);
  } else if (ev.id === 'slam') {
    const mid = ev.lane.reduce((a, t) => a.add(world(t.x, t.z)), new THREE.Vector3()).multiplyScalar(1 / ev.lane.length);
    await faceTo(v, p, mid, 140); sfx.windup();
    await tween(220, (k) => { v.body.scale.set(1 + 0.08 * k, 1 - 0.14 * k, 1 + 0.08 * k); v.body.position.y = 0.35 * k; });
    await tween(110, (k) => { v.body.position.y = 0.35 * (1 - k); v.body.scale.set(1 + 0.08 * (1 - k), 1 - 0.14 * (1 - k) + 0.1 * k, 1); });
    v.body.scale.set(1, 1, 1); v.body.position.y = 0;
    sfx.crit(); fx.kick(0.4); { const c = ev.lane.reduce((s0, t) => s0.add(world(t.x, t.z)), new THREE.Vector3()).multiplyScalar(1 / ev.lane.length); fx.crack(c, inkFor(u), { size: 4.4, hold: 2.2 }); }
    for (const t of ev.lane) { const q = world(t.x, t.z); fx.ring(q, 0xffdf8a, { max: 1.6, life: 0.5 }); fx.burst(up(q, 0.15), 0xffe7a8, { count: 18, speed: 2.4, life: 0.5, gravity: 0.6 }); }
    for (const h of ev.hits) { await abilityHitFx(h, 0xffdf8a, true); if (h.crashed) fx.text('CRASH +' + h.crash, up(posAt(U(h.unitId).type, h.at.x, h.at.z), -0.5), { color: '#ff9b6b', size: 0.62, life: 1.1 }); }
    await pair.pushed(ev.pushes, fx);
    await finishHits(ev.hits, 0xffdf8a);
    logLine('<b>' + nm(u) + '</b> uses Lockdown Slam' + (ev.hits.length ? ': ' + ev.hits.map((h) => nm(U(h.unitId)) + ' ' + h.damage + (h.crashed ? ' (crash)' : '') + (h.killed ? ' (KO)' : '')).join(', ') : '') + '.', side);
  } else if (ev.id === 'nova' && ev.phase === 'charge') {
    const end = world(ev.lane[ev.lane.length - 1].x, ev.lane[ev.lane.length - 1].z);
    await faceTo(v, p, end, 200); sfx.windup();
    fx.ring(p, 0xffb347, { max: 2.6, life: 0.9 }); fx.burst(up(p, 0.9), 0xffd36b, { count: 30, speed: 1.2, gravity: -0.6 });
    syncStatus(); refreshUI(); await sleep(500);
    logLine('<b>' + nm(u) + '</b> starts charging the <b>Nova Cannon</b>! It fires in 2 turns — get out of the red lane.', side);
  } else if (ev.id === 'nova') {
    const end = world(ev.lane[ev.lane.length - 1].x, ev.lane[ev.lane.length - 1].z);
    await camWait([u, ev.lane[ev.lane.length - 1]]);
    await faceTo(v, p, end, 200); sfx.windup();
    await tween(500, (k) => v.body.scale.setScalar(1 + 0.25 * k));
    syncStatus(); refreshUI();
    sfx.crit(); fx.flash(up(p, 0.9), 0xffffff, { size: 4 }); fx.kick(0.5);
    const b = beam(up(p, 0.9), up(end, 0.6), 0xffb347, 0.38);
    v.body.scale.set(1, 1, 1);
    for (const t of ev.lane) fx.burst(up(world(t.x, t.z), 0.3), 0xffc23a, { count: 10, speed: 2, life: 0.5 });
    for (const h of ev.hits) await abilityHitFx(h, 0xffb347, true);
    await b; await finishHits(ev.hits, 0xffb347);
    logLine('<b>' + nm(u) + '</b> fires the NOVA CANNON' + (ev.hits.length ? ': ' + ev.hits.map((h) => nm(U(h.unitId)) + ' ' + h.damage + (h.killed ? ' (KO)' : '')).join(', ') : ' — nobody was in the lane') + '.', side);
  }
  await sleep(120);
}

async function playLava(ev) {
  const v = views.get(ev.unitId); if (!v) return;
  const p = uPos(U(ev.unitId));
  await camWait([U(ev.unitId)]);
  logNote('<b>' + nm(U(ev.unitId)) + '</b> takes ' + ev.damage + ' from the ' + (themeOf(state) === 'khemet' ? 'cursed rift' : 'lava') + '.', sideOf(U(ev.unitId)));
  sfx.lava(); fx.text('-' + ev.damage, p, { color: '#ff8a4a' }); fx.burst(up(p, 0.3), 0xff6a20, { count: 18, speed: 2 });
  setFrac(v, ev.hpAfter / U(ev.unitId).maxHp); v.dirty = true;
  await sleep(380);
  if (ev.killed) await deathAnim(v, 0xff6a20);
}

// Glacier Walls melting at the start of their builder's turn: sink + mist.
// v2.64 story goals: crimson eats floor tiles, and reinforcements arrive.
function redrawBoard() {
  seeThru.clear(boardHolder); disposeTree(boardHolder); boardHolder.clear();
  board = buildBoard(state.board, themeOf(state)); boardHolder.add(board.group);
  if (art.ink) inkifyTree(board.group, { convert: false });
  seeThru.track(board.group); syncGoal();
}
// v2.85 the quay breaks up (crumble.js): cracks first, a round later those tiles go under.
async function playCracks(ev) {
  await camWait(ev.tiles, 150); sfx.rumble(); fx.kick(0.25); syncGoal();
  for (const t of ev.tiles) fx.burst(up(world(t.x, t.z), 0.1), 0xb8a890, { count: 6, speed: 1, size: 0.18 });
  logLine('The ground cracks! <b>' + ev.tiles.length + ' tiles</b> fall at the start of your next turn.', 'e');
  fx.text('CRACKING', up(world(ev.tiles[0].x, ev.tiles[0].z), 0.6), { color: '#ff8a7a', size: 0.9, life: 1.4 }); await sleep(620);
}
async function playCrumble(ev) {
  await camWait(ev.tiles, 150); sfx.rumble(); sfx.crit(); fx.kick(0.5);
  for (const t of ev.tiles) { const p = world(t.x, t.z); fx.burst(up(p, 0.1), 0xcfe6ee, { count: 14, speed: 2.4, size: 0.26 }); fx.ring(p, 0x9fd4e4, { max: 1.4, life: 0.7 }); }
  redrawBoard();
  logLine(ev.tiles.length + ' tiles of the quay fall into the water.', 'e');
  await Promise.all(ev.washed.map((w) => {
    const v = views.get(w.unitId), u = U(w.unitId); if (!v || !u) return null;
    const a = v.root.position.clone(), b = uPos(u); logNote('<b>' + nm(u) + '</b> is washed ashore and takes ' + w.damage + '.', sideOf(u));
    fx.text('-' + w.damage, up(a, 0.6), { color: '#8fdcff' }); setFrac(v, w.hpAfter / u.maxHp);
    return tween(520, (k) => { v.root.position.lerpVectors(a, b, ease.out(k)); v.root.position.y = b.y - Math.sin(k * Math.PI) * 0.5; }).then(() => { v.root.position.copy(b); });
  }));
  await sleep(300);
}
// v2.256 maps that shift (vents.js): the old steam clears, the glowing vents blow, the next ones start to glow.
const ventLook = createVentLook(scene), steamAt = (u, p) => !!(u && p && state.vents && tilesOf(u, p.x, p.z).some((t) => ventAt(state, t.x, t.z)));
async function playVents(ev) {
  if (ev.up.length) {
    await camWait(ev.up, 150); ventLook.sync(state); paintGoalChip(); sfx.hiss(); fx.kick(0.3);
    for (const t of ev.up) fx.burst(up(world(t.x, t.z), 0.2), 0xf4efe6, { count: 5, speed: 2, size: 0.3 });
    logLine('The vents blow: <b>nobody walks or shoots through the steam</b> until the start of your next turn.', 'e');
    for (const id of ev.broken) { const v = views.get(id); if (v) await deathAnim(v); }
    await Promise.all(ev.moved.map((w) => {
      const v = views.get(w.unitId), u = U(w.unitId); if (!v || !u) return null;
      const a = v.root.position.clone(), b = uPos(u), see = !unseen(u); logNote('The steam throws <b>' + (see ? nm(u) : 'somebody') + '</b> off the vent' + (w.damage && see ? ' for ' + w.damage : '') + '.', sideOf(u));
      if (w.damage) { if (see) fx.text('-' + w.damage, up(a, 0.6), { color: '#ffb48a' }); setFrac(v, w.hpAfter / u.maxHp); }
      return tween(420, (k) => { v.root.position.lerpVectors(a, b, ease.out(k)); v.root.position.y = b.y + Math.sin(k * Math.PI) * 0.7; }).then(() => { v.root.position.copy(b); });
    }));
    syncViews(); await sleep(300);
  } else {
    ventLook.sync(state); paintGoalChip(); sfx.windup();
    if (ev.warn.length) logLine((ev.down.length ? 'The steam clears. ' : '') + 'Vents glow: <b>steam comes up there at the start of your next turn</b>.', 'e');
    if (state.turnNumber <= VENTS.first) { await camWait(ev.warn, 150); fx.text('STEAM NEXT TURN', up(midOf(ev.warn), 0.9), { color: '#ffb04a', size: 0.9, life: 1.5 }); await sleep(620); }
  }
}
// v2.259 Arrow Reign (arrowReign.js): his arm comes down and the volley with it.
const reignLook = createReignLook(scene), rainAt = (u, p) => (u && p && state.rain ? rainOn(state, u.team, tilesOf(u, p.x, p.z)) : 0);
async function playRain(ev) {
  const u = U(ev.unitId), v = views.get(ev.unitId), tk = runToken; if (!u || !v) return;
  await camWait([u, ev.at], 150); if (tk !== runToken) return;
  await faceTo(v, uPos(u), world(ev.at.x, ev.at.z), 120); if (tk !== runToken) return;
  if (v.ink && v.ink.seq && v.ink.seq('fire')) { const ms = v.ink.play('fire'); after(ms + 350, () => { if (tk === runToken && views.get(v.id) === v && v.ink.state === 'fire') v.ink.setFrame(restFrame(v)); }); await sleep(ms * 0.3); }
  else await tween(200, (k) => v.body.scale.set(1 + 0.08 * Math.sin(k * Math.PI), 1 - 0.1 * Math.sin(k * Math.PI), 1));
  if (tk !== runToken) return; sfx.arrows(); fx.add(reignLook.volley(ev.tiles)); await sleep(430); if (tk !== runToken) return;
  reignLook.sync(rains(state)); fx.kick(0.35); for (const t of ev.tiles) fx.burst(up(world(t.x, t.z), 0.12), 0xc8b8a0, { count: 4, speed: 1.5, size: 0.2 });
  if (!ev.hits.length) { logLine('<b>Arrow Reign</b> hits nobody.', ev.team === 'player' ? 'p' : 'e'); fx.text(ev.team === 'player' ? 'MISSED' : 'DODGED', up(world(ev.at.x, ev.at.z), 0.9), { color: ev.team === 'player' ? '#d8d8d8' : '#9dffb0', size: 0.9, life: 1.3 }); await sleep(420); return; }
  sfx.crit(); logLine('<b>Arrow Reign</b>: ' + ev.hits.map((h) => nm(U(h.unitId)) + ' ' + h.damage).join(', ') + '.', ev.team === 'player' ? 'p' : 'e');
  await Promise.all(ev.hits.map(async (h) => { const q = views.get(h.unitId), w = U(h.unitId); if (!q || !w) return; redirectFx(h, uPos(w)); fx.text('-' + h.damage, up(uPos(w), 0.8), { color: '#ffc0a8', size: 1 }); flashUnit(q); setFrac(q, h.hpAfter / w.maxHp); await sleep(320); if (h.killed) await deathAnim(q); }));
}
// v2.89 a boss shows its next big attack, then it lands as you end your turn (bossTells.js).
// v2.174 a big attack with drawings of its own: a play-once sequence named after its kind (Seaperiar's 'wave' and 'coil').
const ownBlow = (v, ev) => (ev.tiles && ev.tiles.length && v.ink && v.ink.seq ? v.ink.seq(ev.kind) : null);
const midOf = (tiles) => tiles.reduce((p, t) => p.add(world(t.x, t.z)), new THREE.Vector3()).divideScalar(tiles.length);
const tellName = (ev) => ev.name || TELL_NAMES[ev.kind];
async function playTell(ev) {
  const u = U(ev.unitId), v = views.get(ev.unitId); if (!u || !v) return;
  await camWait([u], 150);
  if (ownBlow(v, ev) && ev.kind !== 'coil') await faceTo(v, uPos(u), midOf(ev.tiles), 160);
  if (v.ink && v.ink.has('flare')) v.ink.setFrame(tellPose(ev)); sfx.windup(); fx.flash(up(uPos(u), 2), 0xd04cff, { size: 3 }); syncGoal(); paintGoalChip();
  fx.text(tellName(ev).toUpperCase(), up(uPos(u), 2.6), { color: '#ecb0ff', size: 1.1, life: 1.8 });
  logLine('<b>' + nm(u) + '</b> gets ready: <b>' + tellName(ev) + '</b>' + (/!$/.test(tellName(ev)) ? ' ' : '. ') + (ev.hint || (ev.kind === 'coil' ? 'Get out of the purple ring' : 'Leave the purple tiles or get behind something tall')) + ' before you end your turn. Nobody can parry it.', 'e');
  const R = match.mode === 'mission' && (STORY_BATTLES[match.fight] || {}).rants, say = R && R[ev.name];   // v2.232 the battle's `rants`: what the boss shouts as it shows this attack
  if (say) { const g = state.goal, n = g.ranted = g.ranted || {}, i = n[ev.name] = (n[ev.name] || 0) + 1, q = say[(i - 1) % say.length]; chat.stop(); chat.tell(q.map((text) => ({ id: u.id, text }))); logNote('<b>' + nm(u) + '</b>: “' + q.join(' ') + '”', 'e', 'say'); }
  { const t = new Set((ev.tiles || []).map((q) => q.x + ',' + q.z)), near = livingUnits(state, 'player').find((o) => !isProp(o) && tilesOf(o).some((q) => t.has(q.x + ',' + q.z))); if (near && !say) bark(near.id, 'dangerous'); }
  await sleep(800);
}
// v2.169 somebody only just got off the purple: he turns, and it moves onto them. Still your turn, so they can go on.
async function playFollow(ev) {
  const b = U(ev.follow.by), v = b && views.get(b.id), u = U(ev.unitId), tk = runToken; if (!v || !b.alive) return;
  await camWait([b, u], 120); if (tk !== runToken) return;
  await faceTo(v, uPos(b), uPos(u), 160); if (tk !== runToken) return;
  sfx.windup(); fx.flash(up(uPos(b), 2), 0xd04cff, { size: 2.4 }); fx.text('NOT FAR ENOUGH', up(uPos(b), 2.6), { color: '#ecb0ff', size: 0.95, life: 1.7 });
  syncGoal(); paintGoalChip(); for (const t of ev.follow.tiles) fx.ring(world(t.x, t.z), 0xd04cff, { max: 0.7, life: 0.45 });
  logLine('<b>' + nm(b) + '</b> turns after <b>' + nm(u) + '</b>: the purple moves with them. He does that only once per jump.', 'e'); await sleep(450);
}
// v2.240 does this path cross an enemy Rio's line?
function inLine(s, p) {
  if (!s || !p || !state.units.some((u) => u.alive && u.status && u.status.watch && u.team !== s.team)) return '';
  const r = reachable(state, s), k = key(p.x, p.z), w = laneShot(state, s, r.paths.get(k) || (r.special.get(k) || {}).path || [p]);
  return w ? nm(w.by) + ' has that line: he shoots for ' + watchDamage(state, w.by, s) : '';
}
// v2.257 hit, then walk on: Orphan Man can't cover them any more
function outOfCover(s, p) { const c = s && p && leavesCover(state, s, p.x, p.z); return c ? 'Hit and walk: ' + nm(c) + ' can\'t cover them' : ''; }
const tooClose = (s, p) => !!(s && p && follows(state.tell, s, p.x, p.z));
async function playStrike(ev) {
  const u = U(ev.unitId), v = views.get(ev.unitId); if (!u || !v) return;
  if (ev.leap) {   // v2.147 gone in the smoke, and out of it again on top of his prey
    const tk0 = runToken, a = v.root.position.clone(), b = uPos(u), col = inkFor(u); await camWait([ev.leap.from], 150); if (tk0 !== runToken) return;
    if (v.ink && v.ink.has('tap')) v.ink.setFrame('tap'); sfx.windup(); fx.smoke(a, col, { size: 2 }); fx.burst(up(a, 0.8), 0x2a2a30, { count: 16, speed: 1.6, size: 0.4 }); await sleep(260); v.root.visible = false;
    await camWait([ev.leap.to], 200); if (tk0 !== runToken) return;
    v.root.position.copy(b); v.root.visible = true; fx.smoke(b, col, { size: 2.2 }); if (v.ink) v.ink.setFrame('attack'); sfx.swoosh(); setTimeout(() => { if (tk0 === runToken && v.ink && u.alive && v.ink.state === 'attack') v.ink.setFrame(restFrame(v)); }, 700);
  }
  await camWait(ev.hits.length ? ev.hits.map((h) => h.at) : [u], 150); syncGoal(); paintGoalChip();
  const own = ownBlow(v, ev), drawn = !own && v.ink && v.ink.has('flare') && ev.tiles.length;   // v2.141 he really swings: the drawn blow, a lurch forward and back
  const B = match.mode === 'mission' && STORY_BATTLES[match.fight] || {}, slow = !!B.yell, tk = runToken;
  if (slow) { fx.text(B.yell.text, up(uPos(u).lerp(ev.tiles.length ? world(ev.tiles[0].x, ev.tiles[0].z) : uPos(u), 0.45), 0.1), { color: '#ff8a6a', size: 1.5, life: 1.7 }); const S = B.yell.sounds; if (S) { const [src, at] = S[(state.swung || 0) % S.length]; setTimeout(() => { if (tk === runToken) playClip(src, B.yell.vol); }, at); } else sfx.lurch(); state.swung = (state.swung || 0) + 1; }
  if (own) {
    if (ev.kind !== 'coil') await faceTo(v, uPos(u), midOf(ev.tiles), 120); if (tk !== runToken) return;
    const ms = v.ink.play(ev.kind); sfx.swoosh(); after(ms + 550, () => { if (tk === runToken && views.get(v.id) === v && v.ink.state === ev.kind) v.ink.setFrame(restFrame(v)); });
    await tween(170, (k) => { v.body.scale.set(1 + 0.08 * Math.sin(k * Math.PI), 1 - 0.06 * Math.sin(k * Math.PI), 1); }); v.body.scale.set(1, 1, 1); if (tk !== runToken) return;
  } else if (drawn) {
    const a = v.root.position.clone(), to = ev.tiles.reduce((p, t) => p.add(world(t.x, t.z)), new THREE.Vector3()).divideScalar(ev.tiles.length).setY(a.y), dir = to.clone().sub(a).setY(0), ring = ev.kind === 'ring' || dir.length() < 0.4;
    if (!ring) { dir.normalize(); await faceTo(v, a, to, 120); } else dir.set(0, 0, 0);
    // slow and sloppy (Justin): he sways back too far, throws himself into it, and has to catch himself afterwards
    const s = ring ? 1 : screenSide(dir), lean = (r) => { v.ink.lean = r; }, back = (k) => a.clone().addScaledVector(dir, k);
    await tween(620, (k) => { v.root.position.copy(back(-0.16 * k)); lean(s * (0.2 * k + 0.05 * Math.sin(k * 11))); }); if (tk !== runToken) return;
    v.ink.setFrame(ring ? 'flare' : 'attack'); sfx.swoosh();
    await tween(380, (k) => { v.root.position.copy(back(-0.16 + 0.78 * k * k)); lean(s * (0.2 - 0.46 * k)); }); if (tk !== runToken) return;
    tween(1150, (k) => { v.root.position.copy(back(0.62 * (1 - k) + 0.1 * Math.sin(k * 8) * (1 - k))); lean(s * (-0.26 * (1 - k) + 0.12 * Math.sin(k * 10) * (1 - k))); }).then(() => { if (tk !== runToken) return; v.root.position.copy(a); lean(0); if (views.get(v.id) === v && (v.ink.state === 'attack' || v.ink.state === 'flare')) v.ink.setFrame(restFrame(v)); });
  } else if (slow) await sleep(700);
  sfx.rumble(); fx.kick(0.6);
  const o = uPos(u), far = (t) => Math.hypot(world(t.x, t.z).x - o.x, world(t.x, t.z).z - o.z), rows = ev.tiles.slice().sort((a, b) => far(a) - far(b)), step = Math.max(3, Math.ceil(rows.length / 6));
  for (let i = 0; i < rows.length; i += step) { for (const t of rows.slice(i, i + step)) fx.burst(up(world(t.x, t.z), 0.2), ev.name ? 0xffc27a : 0xbfe8f4, { count: 7, speed: 2.4, size: 0.3 }); await sleep(70); }
  if (!ev.hits.length) { logLine(tellName(ev) + ' hits nobody.', 'p'); fx.text('DODGED', up(o, 2.6), { color: '#9dffb0', size: 1.1, life: 1.4 }); await sleep(slow ? 900 : 420); await warnHim(B, tk); return; }
  sfx.crit(); logLine('<b>' + tellName(ev) + '</b>: ' + ev.hits.map((h) => nm(U(h.unitId)) + ' ' + h.damage).join(', ') + '.', 'e');
  await Promise.all(ev.hits.map(async (h) => { const q = views.get(h.unitId), w = U(h.unitId); if (!q || !w) return; fx.text('-' + h.damage, up(uPos(w), 0.8), { color: '#ff9adf', size: 1.1 }); flashUnit(q); setFrac(q, h.hpAfter / w.maxHp); await sleep(420); if (h.killed) await deathAnim(q, 0x5fd0e8); }));
  await warnHim(B, tk);
}
// v2.141 Sera tells him to stop (Justin), in the talk box: a line after each swing, the last one once her ability is open.
async function warnHim(B, tk) {
  if (!B.warn || !isDodge(state)) return; const open = dodgeReady(state), n = B.warn.length - 1, i = open ? n : Math.min(state.warned || 0, n - 1);
  if (!open && (state.warned || 0) >= n) return; state.warned = (state.warned || 0) + 1;
  const [who, text] = B.warn[i], box = stageEl('hpSay'), b = document.createElement('b'); b.textContent = who.toUpperCase(); box.style.setProperty('--c', NAME_COL[who] || '#ffd0a0'); box.replaceChildren(b, '“' + text + '”');
  const line = box.lastChild; logNote('<b>' + who + '</b>: “' + text + '”', 'p', 'say'); requestAnimationFrame(() => { if (tk === runToken) box.classList.add('on'); });
  await sleep(open ? 2100 : 1700); if (box.lastChild === line) box.classList.remove('on');
}
// v2.147 one of your traps snaps shut on an enemy: damage, and the rest of the turn is gone.
async function playSnare(ev) {
  const u = U(ev.unitId), v = views.get(ev.unitId), h = ev.snare; if (!u || !v) return;
  await camWait([u], 100); syncGoal(); paintGoalChip(); const p = world(h.tile.x, h.tile.z);
  sfx.block(); sfx.crit(); fx.kick(0.4); fx.ring(p, 0x4ff0e0, { max: 1.8, life: 0.7 }); fx.ring(uPos(u), 0x4ff0e0, { max: 1.2, life: 0.9 }); fx.burst(up(uPos(u), 0.5), 0x9ffff2, { count: 18, speed: 2.2, size: 0.22 });
  fx.text('TRAPPED!', up(uPos(u), 2.4), { color: '#7ffff0', size: 1.2, life: 1.6 }); fx.text('-' + h.damage, up(uPos(u), 1), { color: '#c8fff8', size: 1.1 }); flashUnit(v); setFrac(v, h.hpAfter / u.maxHp);
  logLine('The trap snaps shut on <b>' + nm(u) + '</b>: ' + h.damage + ' damage' + (h.killed ? '.' : ', and his turn is over.'), 'p'); await sleep(900); if (h.killed) await deathAnim(v, 0x4ff0e0);
}
// v2.172 Seaperiar goes under and comes up somewhere else (serpentTricks.js), and her water archers.
async function playDive(ev) {
  const u = ev && U(ev.unitId), v = u && views.get(ev.unitId); if (!v) return;
  const tk = runToken, a = posAt(u.type, ev.from.x, ev.from.z), b = uPos(u), sink = 4.2, splash = (p) => { fx.ring(p, 0x8fd8e8, { max: 3.4, life: 0.8 }); fx.burst(up(p, 0.3), 0xbfeaf4, { count: 34, speed: 3, size: 0.24, life: 0.9 }); };
  busy = true; hush(v); v.root.position.copy(a); await camWait([ev.from], 120); if (tk !== runToken) return;
  fx.text(ev.why === 'ult' ? 'SHE SENSES IT' : 'SHE DIVES', up(a, 2.6), { color: '#8fe8ff', size: 1.1, life: 1.6 }); v.hp.sprite.visible = false;
  if (v.ink && v.ink.seq && v.ink.seq('dive')) {   // v2.174 drawn: she looks up, coils, leaps, and only her tail is left
    const ms = v.ink.seq('dive').fps; clearTimeout(v.flashTimer); v.flashing = null; v.ink.mat.userData.flash.value = 0; v.ink.lean = 0;
    await faceTo(v, a, b, 100); if (tk !== runToken) return;
    v.ink.play('dive'); sfx.windup(); await sleep(2000 / ms); if (tk !== runToken) return;
    const dir = b.clone().sub(a).setY(0); if (dir.length() > 0.1) dir.normalize(); sfx.swoosh(); splash(a);
    await tween(1000 / ms, (k) => { v.root.position.copy(a).addScaledVector(dir, 0.5 * k).setY(a.y + 0.55 * Math.sin(k * Math.PI)); }); if (tk !== runToken) return;
    const c = v.root.position.clone().setY(a.y); sfx.rumble(); fx.kick(0.3); splash(c);
    await tween(620, (k) => { v.root.position.copy(c).setY(a.y - 2.9 * k * k); }); if (tk !== runToken) return;
  } else {
    sfx.rumble(); fx.kick(0.3); splash(a); await tween(520, (k) => { v.root.position.y = a.y - sink * k * k; }); if (tk !== runToken) return;
  }
  v.root.visible = false; await camWait([u], 200); if (tk !== runToken) return;
  v.root.position.set(b.x, b.y - sink, b.z); if (v.ink) v.ink.setFrame(restFrame(v)); v.root.visible = true; sfx.rumble(); splash(b);
  await tween(560, (k) => { v.root.position.y = b.y - sink * (1 - ease.out(k)); }); if (tk !== runToken) return;
  v.root.position.copy(b); v.hp.sprite.visible = true; syncGoal(); paintGoalChip();
  logLine('<b>' + nm(u) + '</b> dives ' + (ev.why === 'ult' ? 'before it lands' : 'out of trouble') + ' and comes up somewhere else. She can\'t do that again until round ' + ev.ready + '.', 'e'); await sleep(260);
}
async function playArchers(ev, tk) {
  const col = 0x7fdcf2, wet = (p) => { fx.ring(p, col, { max: 1.5, life: 0.6 }); fx.burst(up(p, 0.3), 0xcdf6ff, { count: 16, speed: 2, size: 0.2 }); };
  if (ev.phase === 'rise') {
    await camWait(ev.ids.map(U), 150); if (tk !== runToken) return; syncViews(); sfx.windup();
    const vs = ev.ids.map((id) => views.get(id)), y = vs.map((v) => v.root.position.y); for (const v of vs) { v.facing = initialFacing(U(v.id)); v.root.rotation.y = v.facing; wet(v.root.position); }
    await tween(620, (k) => vs.forEach((v, i) => { v.root.position.y = y[i] - 2.2 * (1 - ease.out(k)); })); if (tk !== runToken) return;
    logLine('<b>' + ev.ids.length + ' Water Archer' + (ev.ids.length > 1 ? 's' : '') + '</b> rise from the harbor. Only Kira can hit them.', 'e');
    const talk = (STORY_BATTLES[match.fight] || {}).archerTalk;
    if (talk && !state.goal.told) { state.goal.told = true; chat.tell(talk.map(([who, text]) => ({ u: who.map((t) => state.units.find((u) => u.alive && u.team === 'player' && u.type === t)).find(Boolean), text })).filter((l) => l.u).map((l) => ({ id: l.u.id, text: l.text }))); }
    await sleep(500); return;
  }
  if (ev.phase === 'drift') {
    await camWait(ev.moved.map((m) => m.to), 100); if (tk !== runToken) return;
    for (const m of ev.moved) { const v = views.get(m.unitId); if (v) { wet(v.root.position.clone()); v.root.position.copy(uPos(U(m.unitId))); wet(v.root.position); } }
    logLine('The <b>Water Archer' + (ev.moved.length > 1 ? 's</b> move' : '</b> moves') + ' back into Kira\u2019s reach.', 'e'); await sleep(350); return;
  }
  if (ev.phase === 'gone') {
    const vs = ev.ids.map((id) => views.get(id)).filter(Boolean); if (!vs.length) return;
    await camWait(ev.ids.map(U), 100); if (tk !== runToken) return; const y = vs.map((v) => v.root.position.y); for (const v of vs) { v.hp.sprite.visible = false; wet(v.root.position); }
    await tween(700, (k) => vs.forEach((v, i) => { v.root.position.y = y[i] - 2.4 * k * k; })); for (const v of vs) v.root.visible = false;
    if (!state.units.some((u) => u.alive && u.team === 'player' && u.type === state.goal.archers.who)) logLine('Kira is down, and the <b>Water Archers</b> sink back into the harbor.', 'p'); return;
  }
  for (const h of ev.shots) {
    const a = U(h.by), u = U(h.unitId), v = views.get(h.by), w = views.get(h.unitId); if (!v || !w) continue;
    await camWait([a, u], 80); if (tk !== runToken) return; await faceTo(v, uPos(a), uPos(u), 120);
    if (v.ink && v.ink.has('windup')) { v.ink.setFrame('windup'); sfx.windup(); await sleep(340); if (tk !== runToken) return; v.ink.setFrame('attack'); after(520, () => { if (v.ink.state === 'attack') v.ink.setFrame(restFrame(v)); }); }   // v2.174 draws the bow, lets go
    sfx.shoot(); fx.projectile(up(uPos(a), 1), up(uPos(u), 0.8), col, 300); await sleep(310); if (tk !== runToken) return;
    sfx.hit(); wet(uPos(u)); fx.text('-' + h.damage, up(uPos(u), 0.8), { color: '#8fe8ff' }); flashUnit(w); setFrac(w, h.hpAfter / u.maxHp); w.dirty = true;
    logLine('<b>' + nm(a) + '</b> shoots <b>' + nm(u) + '</b>: ' + h.damage + '.', 'e'); await sleep(260); if (h.killed) await deathAnim(w, col); if (tk !== runToken) return;
  }
}
async function playEnrage(ev) {
  const u = U(ev.unitId), v = views.get(ev.unitId); if (!u || !v) return;
  await camWait([u], 150); sfx.rumble(); fx.kick(0.4); const p = up(uPos(u), 1.2);
  fx.flash(p, 0xff4a3a, { size: 4 }); fx.ring(uPos(u), 0xff4a3a, { max: 3.6, life: 0.9 }); fx.text('+' + ev.ap + ' AP', up(p, 1.6), { color: '#ff8a7a', size: 1.1, life: 1.5 });
  logLine('<b>' + nm(u) + '</b> is hurt and furious: +' + ev.ap + ' AP every turn.', 'e'); await sleep(700);
}
async function playSpread(ev) {
  await camWait(ev.tiles, 150);
  sfx.lava(); fx.kick(0.2);
  for (const t of ev.tiles) { const p = world(t.x, t.z); const c = state.theme === 'blast' ? 0xff8a2a : 0xff2a3a; fx.ring(p, c, { max: 1.3, life: 0.6 }); fx.burst(up(p, 0.1), c, { count: 14, speed: 1.8, size: 0.24 }); }
  redrawBoard();
  logLine(((STORY_BATTLES[match.fight] || {}).spread || 'The crimson spreads') + ': ' + ev.tiles.length + ' more tiles burn.', 'e');
  await sleep(420);
}
// v2.217 Valen's ULT (Justin: "we just put insane aura around it") and his skeletons (the same drawings, short and plain). Rules: deadCall.js
const deadPlay = { fx, sfx, juice: () => settings.juice !== false, power: (v) => powerUp(v, { monster: true }), release: (v) => powerRelease(v) };
async function playDead(ev, tk) {
  const c = U(ev.unitId), v = views.get(c.id), ok = () => tk === runToken, who = '<b>' + nm(c) + '</b>'; if (!v) return;
  for (const id of ev.ids) { const o = views.get(id); if (o) o.root.visible = false; }   // not there yet: they stand up when he points
  await camWait([c], 80); if (!ok()) return;
  if (ev.type === 'recall') {
    v.castUntil = gameNow() + 2300; fx.text('RISE!', up(v.root.position, 2.6), { color: '#8ff5ea', size: 0.8, life: 1.8 });
    await callTheDead(deadPlay, v, sleep, ok); if (!ok()) return;
  } else {
    let ms = 0; if (v.ink && v.ink.seq && v.ink.seq('call')) { ms = v.ink.play('call'); v.castUntil = gameNow() + ms; }
    sfx.windup(); await sleep(ms ? ms * 0.38 : 260); if (!ok()) return; fx.ring(v.root.position, 0x66f0e6, { max: 1.8, life: 0.6 });
  }
  await playWave({ ids: ev.ids, called: true, log: who + (ev.type === 'recall' ? ' calls the fallen back: ' + ev.ids.map((id) => '<b>' + nm(U(id)) + '</b>').join(', ') + '.' : ' raises a <b>Skeleton</b>.'), team: ev.team });
}
// His ULT is full and a teammate is down: one line in the hint.
function deadReady() {
  const v = state.units.find((u) => u.alive && u.team === 'player' && (monsterUltOf(u.type) || {}).play === 'dead'); if (!v || !state.cmd || !state.cmd.player || ultThisTurn(state, 'player') || mUltSpent(state, v) || !mUltCharged(state, v) || mUltBlocked(state, v)) return '';
  const l = fallenOf(state, 'player').filter((f) => !isBones(f)); return nm(v) + ' can bring back ' + (l.length > 1 ? l.length + ' teammates' : nm(l[0])) + (l.some((f) => f.fell <= 1) ? ' · LAST TURN' : '');
}
// Where somebody fell who can still be called back: a skull in cold fire and the number of turns that are left ('…' = waits until his ULT is full).
const fallenGroup = new THREE.Group(), fallenTex = new Map(); scene.add(fallenGroup);
function fallenTexture(n) {
  if (fallenTex.has(n)) return fallenTex.get(n);
  const c = document.createElement('canvas'); c.width = 160; c.height = 96; const g = c.getContext('2d'); g.lineJoin = 'round';
  if (n === '♥') {   // down, not out: heal them this turn
    g.fillStyle = '#0c2414ee'; g.strokeStyle = '#8df0a7'; g.lineWidth = 6; g.beginPath(); g.roundRect ? g.roundRect(8, 8, 144, 80, 26) : g.rect(8, 8, 144, 80); g.fill(); g.stroke();
    g.fillStyle = '#ff8a7a'; g.beginPath(); g.moveTo(50, 72); g.bezierCurveTo(10, 44, 26, 18, 50, 34); g.bezierCurveTo(74, 18, 90, 44, 50, 72); g.fill(); g.fillStyle = '#fff'; g.fillRect(96, 42, 36, 12); g.fillRect(108, 30, 12, 36);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; fallenTex.set(n, t); return t;
  }
  g.fillStyle = '#04201eee'; g.strokeStyle = '#66f0e6'; g.lineWidth = 6; g.beginPath(); g.roundRect ? g.roundRect(8, 8, 144, 80, 26) : g.rect(8, 8, 144, 80); g.fill(); g.stroke();
  g.fillStyle = '#c8fff8'; g.beginPath(); g.arc(50, 42, 22, 0, 7); g.fill(); g.fillRect(38, 54, 24, 20); g.fillStyle = '#04201e'; g.beginPath(); g.arc(42, 43, 6, 0, 7); g.arc(58, 43, 6, 0, 7); g.fill(); g.fillRect(44, 64, 3, 10); g.fillRect(53, 64, 3, 10);
  g.fillStyle = '#fff'; g.font = '900 54px system-ui,-apple-system,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 112, 51);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; fallenTex.set(n, t); return t;
}
function syncFallen(T) {
  const at = new Map(); if (started && !titleLive) for (const u of downedOf(state, 'player')) at.set('down' + u.id, u); if (started && !titleLive) for (const u of state.units) if (u.fell && callable(state, u) && !(isBones(u) && monsterUltOf(callerOf(state, u.team).type))) { const k = key(u.x, u.z), o = at.get(k); if (!o || o.fell < u.fell) at.set(k, u); }
  let i = 0; for (const u of at.values()) {
    let s = fallenGroup.children[i]; if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, toneMapped: false })); s.renderOrder = 10; fallenGroup.add(s); }
    i++; const w = !u.down && fallenWait(state, u), m = u.down ? fallenTexture('♥') : fallenTexture(w ? '…' : u.fell > 2 ? 2 : u.fell); if (s.material.map !== m) { s.material.map = m; s.material.needsUpdate = true; }
    const p = uPos(u), k = !w && (u.down || u.fell) <= 1 ? 1 + 0.08 * Math.abs(Math.sin(T * 5)) : 1; s.position.set(p.x, p.y + (u.down ? 1.25 : 0.42) + Math.sin(T * 2 + i) * 0.04, p.z); s.scale.set(1.05 * k, 0.63 * k, 1); s.visible = true;
  }
  for (; i < fallenGroup.children.length; i++) fallenGroup.children[i].visible = false;
}
// Kwame's strings, and the one you are about to throw. A string that goes before its time says so.
let throwing = null; const stringViews = new Map(), ropeName = (t) => { const w = seenAt(t.x, t.z); return w ? nm(w).toLowerCase() : terrainAt(state, t.x, t.z) === 'Crate' ? 'crate' : 'pillar'; };
function ropeEnd(id, at) {
  if (!id) return { p: up(world(at.x, at.z), 0.42), r: 0.6 };
  const u = U(id), v = views.get(id); return u && v && u.alive && !unseen(u) ? { p: up(v.root.position, 0.42), r: v.giant ? 1 : 0.4 } : null;
}
function syncStrings(T, dt) {
  const want = new Map(); if (started && !titleLive) {
    for (const t of stringsOf(state)) if (!(throwing && throwing.by === t.by && gameNow() < throwing.until && t === stringsOf(state).filter((q) => q.by === t.by).pop())) want.set([t.by, t.a, t.b, t.at && t.at.x, t.at && t.at.z].join(), { a: t.a, b: t.b, at: t.at, foe: t.team === 'enemy' });
    const s = aim && aimPick && U(aim); if (s && !busy && abilityOf(s) && abilityOf(s).id === 'stringLoop') { const a = seenAt(aimPick.x, aimPick.z), at = spotOf(aimPick.how); if (a) want.set('aim' + a.id + aimPick.how, { a: a.id, b: at ? null : aimPick.how.slice(2), at, ghost: true }); }
  }
  for (const [k, o] of want) if (!stringViews.has(k)) { const g = buildString(o.foe, o.ghost); scene.add(g); stringViews.set(k, { g, grow: 0, ...o }); }
  for (const [k, w] of stringViews) {
    const a = ropeEnd(w.a, null), b = ropeEnd(w.b, w.at);
    if (!want.has(k)) { scene.remove(w.g); w.g.userData.drop(); stringViews.delete(k); continue; }
    w.grow = Math.min(1, w.grow + dt * (w.ghost ? 8 : 4)); w.g.visible = !!(a && b); if (w.g.visible) w.g.userData.set(a.p, b.p, T, w.grow, a.r, b.r);
  }
}
// Your own skeletons (Practice for now) act by themselves as you end your turn.
async function bonesTurn(tk) {
  if (!wakeBones(state, 'player')) return; let a;
  for (let n = 0; n < 24 && !state.winner && (a = boneStep(state, 'player')); n++) { if (!await playAiAction(a, 'player', tk)) return; await sleep(160); if (tk !== runToken) return; }
}
// Justin's skeleton sound: loud as one climbs out of the ground, quiet when it walks. A little higher or lower each time, so a row of them isn't one noise.
const rattle = (vol) => playClip(BONE_SOUND, vol, { to: 'fx', rate: 0.9 + Math.random() * 0.25 });
async function playWave(ev) {
  const us = ev.ids.map(U).filter(Boolean); if (!us.length) return;
  const king = ev.called ? null : state.units.find((u) => u.alive && u.type === (STORY_BATTLES[match.fight] || {}).caller), kv = king && views.get(king.id);
  if (kv) { const tk = runToken; await camWait([king], 80); kv.castUntil = gameNow() + 2300; await callTheDead(deadPlay, kv, sleep, () => tk === runToken); if (tk !== runToken) return; }
  await camWait(us, 150); syncViews();
  for (const u of us) { const v = views.get(u.id), p = uPos(u); if (v) { v.facing = initialFacing(u); v.root.rotation.y = v.facing; } const cold = !!(STORY_BATTLES[match.fight] || {}).caller || ev.called, col = cold ? 0x66f0e6 : 0xff3a4a; if (v && v.ink && v.ink.has('rise')) { v.ink.setFrame('rise'); v.castUntil = gameNow() + 620; after(620, () => { if (U(u.id) && U(u.id).alive) v.ink.setFrame(restFrame(v)); }); } if (isBones(u)) rattle(0.4); else sfx.windup(); fx.flash(up(p, 0.8), col, { size: 2.4 }); fx.burst(up(p, 0.4), col, { count: 22, speed: 2.2, size: 0.24 }); await sleep(120); }
  if (ev.log) logLine(ev.log, ev.team === 'player' ? 'p' : 'e'); else logLine(((STORY_BATTLES[match.fight] || {}).arrive || 'Reinforcements') + ': ' + us.map((u) => '<b>' + nm(u) + '</b>').join(', ') + '.', 'e');
  await sleep(300);
}
// Gold tiles to reach + the objective chip under the turn counter (story fights only).
let _keyTex = null;
function keyTex() {
  if (_keyTex) return _keyTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.translate(32, 32); x.rotate(-Math.PI / 4); x.lineCap = 'round';
  for (const [w, col] of [[13, '#1a1208'], [6, '#ffc83a']]) { x.lineWidth = w; x.strokeStyle = col; x.beginPath(); x.arc(-13, 0, 8, 0, 7); x.moveTo(-5, 0); x.lineTo(22, 0); x.moveTo(13, 0); x.lineTo(13, 8); x.moveTo(21, 0); x.lineTo(21, 9); x.stroke(); }
  _keyTex = new THREE.CanvasTexture(c); _keyTex.colorSpace = THREE.SRGBColorSpace; return _keyTex;
}
// v2.85 cracks across a tile, red light coming up through them.
let _crackTex = null;
function crackTex() {
  if (_crackTex) return _crackTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  x.fillStyle = 'rgba(150,20,24,.34)'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#ff5a4a'; x.lineWidth = 5; x.strokeRect(4, 4, 120, 120); x.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * 6.283 + rnd() * 0.5, pts = [[60, 66]]; for (let k = 1; k < 5; k++) pts.push([60 + Math.cos(a) * k * 17 + (rnd() - 0.5) * 16, 66 + Math.sin(a) * k * 17 + (rnd() - 0.5) * 16]);
    for (const [w, col] of [[9, '#120606'], [3, '#ff7a5a']]) { x.lineWidth = w; x.strokeStyle = col; x.beginPath(); pts.forEach((p, k) => (k ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); }
  }
  _crackTex = new THREE.CanvasTexture(c); _crackTex.colorSpace = THREE.SRGBColorSpace; return _crackTex;
}
// v2.88 Orphan Man's shield, seen only when something hits it: a dome over the formation that fades out.
function shieldDome(p, left, life) {
  const g = new THREE.SphereGeometry((HOLD.reach + 0.5) * TS, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), m = new THREE.MeshBasicMaterial({ color: left > 40 ? 0x7fd4ff : left > 0 ? 0xffb070 : 0xff6a5a, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), o = new THREE.Mesh(g, m); o.position.copy(p); o.scale.y = 0.75; scene.add(o);
  let age = 0; fx.add({ update: (dt) => { age += dt; const k = age / life; m.opacity = 0.4 * Math.max(0, 1 - k); if (!left) o.scale.set(1 + k * 0.5, 0.75 + k * 0.4, 1 + k * 0.5); return age < life; }, dispose: () => { scene.remove(o); g.dispose(); m.dispose(); } });
}
const hold = createHoldPlay({
  state: () => state, unit: (id) => U(id), view: (id) => views.get(id), battle: () => STORY_BATTLES[match.fight], alive: (tk) => tk === runToken, name: (u) => nm(u), juice: () => settings.juice && !fx.reduced,
  sfx, cine: cineSfx, fx, tween, sleep, up: (v, y) => up(v, y), posOf: (u) => uPos(u), faceTo, camWait: (l, n) => camWait(l, n), focus: (l) => focusOn(l), animateMove: (e) => animateMove(e), setFrac, flash: flashUnit, dome: shieldDome,
  smear: (v) => inkSmear(v, U(v.id).team), screenSide: (a, b) => screenSide(a, b), logLine, logNote, refresh: () => refreshUI(),
  quiet: (on) => { quietNow = on; updateMusic(); },
  men: () => holdMen.children, menRun: () => {   // off through the dark, away from him
    const from = holdMen.children.map((o) => o.position.clone());
    return tween(1500, (k) => holdMen.children.forEach((o, i) => { const s = i ? 1 : -1; o.rotation.y = s * 1.57; o.position.set(from[i].x + s * 7 * k * k, from[i].y + Math.abs(Math.sin(k * 20)) * 0.12, from[i].z); })).then(() => { holdMen.visible = false; });
  },
  power: (v) => powerUp(v), burst: (v) => powerRelease(v, { stay: true }), powerOff: (v) => { if (aura) aura.calmDown(v.id); unpress(); }, aura: () => auraOn(),
  shards: (p, dir) => {   // two halves of the baton: metal tube, wood core
    const g = new THREE.Group(), geo = new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8), core = new THREE.CylinderGeometry(0.028, 0.02, 0.56, 6), steel = new THREE.MeshStandardMaterial({ color: 0x8a929a, roughness: 0.35, metalness: 0.6 }), wood = new THREE.MeshStandardMaterial({ color: 0x9a6c42, roughness: 0.9 });
    const bits = [[-1, 1.5], [0.7, 1.05]].map(([s, h]) => { const o = new THREE.Group(); o.add(new THREE.Mesh(geo, steel), new THREE.Mesh(core, wood)); o.userData = { s, h }; g.add(o); return o; }); scene.add(g);
    return { at: (k) => bits.forEach((o) => { const { s, h } = o.userData; o.position.set(p.x - dir.x * k * 0.7 + dir.z * s * k * 1.5, Math.max(0.14, p.y + h * 3 * k - 5.4 * k * k), p.z - dir.z * k * 0.7 - dir.x * s * k * 1.5); if (o.position.y > 0.15) o.rotation.set(k * 11 * s, k * 3, k * 9); }), done: () => { scene.remove(g); geo.dispose(); core.dispose(); steel.dispose(); wood.dispose(); } };
  },
  finished: (n) => { mission.set('held:' + n); mission.set('won:' + match.fight); if (!xpGiven) profile.addXp(mission.base, 'win'); xpGiven = true; backToMission(); }
});
// v2.138 a fight you run from (The Square's first fight): the same helpers, its own ending.
const storyPlay = {
  state: () => state, view: (id) => views.get(id), battle: () => STORY_BATTLES[match.fight], alive: (tk) => tk === runToken, juice: () => settings.juice && !fx.reduced, scene, tile: TS,
  sfx, fx, tween, sleep, up: (v, y) => up(v, y), posOf: (u) => uPos(u), world: (x, z) => { const c = Math.max(0, Math.min(SIZE - 1, x)), r = Math.max(0, Math.min(SIZE - 1, z)), p = world(c, r); p.x += (x - c) * TS; p.z += (z - r) * TS; return p; },
  faceTo, camWait: (l, n) => camWait(l, n), focus: (l) => focusOn(l), flash: flashUnit, logLine, logNote,
  finished: () => {
    const b = STORY_BATTLES[match.fight]; mission.set('won:' + b.id); payPrologue(b.id); if (!xpGiven) profile.addXp(mission.base, 'win'); xpGiven = true;
    if (b.last.at) mission.save.setPos(mission.zone().id, ...b.last.at);   // where they stop running
    backToMission();
  },
  // v2.141 a slow push-in on one spot (the end of the bathroom fight); only from the normal cameras
  push: (p, k, ms) => {
    if (camEff() !== 'tac') return; camGo = null; camTween++; const t0 = controls.target.clone(), off = camera.position.clone().sub(t0), d0 = off.length(), d1 = d0 * k, tk = runToken; controls.minDistance = Math.min(controls.minDistance, d1);
    tween(ms, (q) => { if (tk !== runToken) return; const e = q * q * (3 - 2 * q); controls.target.lerpVectors(t0, p, e); camera.position.copy(controls.target).addScaledVector(off, (d0 + (d1 - d0) * e) / d0); });
  },
  auto: () => autoOn, tileAt: (x, y) => { const h = pick(x, y); if (!h) return null; const u = h.unitId && U(h.unitId); return u ? { x: u.x, z: u.z } : h; }, voice: (src, vol) => { if (src) playClip(src, vol); }, toCam: (p) => camera.position.clone().sub(p).setY(0).normalize(), side: (dir) => screenSide(dir), hush: () => { quietNow = true; updateMusic(); }
};
const escape = createEscapePlay(storyPlay);
// v2.139 the fight with Sera's dad: her one move ends it, then the still pictures come up (squareStory.js).
// The bathroom's lamp bursts: `k` 0 = as it was, 1 = only the moon is left. Everything goes from one look to the other in place.
function lampTo(k) {
  const a = lookOf('bathroom'), b = BATH_DARK, c = new THREE.Color(), mix = (l, i) => { l.color.setHex(a[i][0]).lerp(c.setHex(b[i][0]), k); }, bulb = arena.group.userData.lamp;
  arenaKey = '';   // the next fight in here gets the lamp back
  mix(hemi, 'hemi'); hemi.groundColor.setHex(a.hemi[1]).lerp(c.setHex(b.hemi[1]), k); hemi.intensity = a.hemi[2] + (b.hemi[2] - a.hemi[2]) * k;
  for (const [l, i] of [[key1, 'key'], [fill, 'fill'], [rim, 'rim']]) { mix(l, i); l.intensity = a[i][1] + (b[i][1] - a[i][1]) * k; }
  if (scene.fog) scene.fog.color.setHex(a.fogExp[0]).lerp(c.setHex(b.fog), k);
  if (bulb) bulb.visible = k < 0.5;
  document.documentElement.style.background = document.body.style.background = k < 0.5 ? a.bg : b.bg;
  for (const v of views.values()) if (v.ink) v.body.traverse((o) => { if (o.material && o.material.userData.flash) o.material.color.setHex(0xffffff).lerp(c.setHex(b.people), k); });
}
const lampAt = () => { const l = arena.group.userData.lamp; return l ? l.getWorldPosition(new THREE.Vector3()) : null; };
const knock = createKnockPlay({ ...storyPlay, lampTo, lampAt, finished: () => { mission.set('won:' + match.fight); payPrologue(match.fight); xpGiven = true; quietNow = false; backToMission(); } });
// v2.149 caught alive: Seraphina ends the fight with her art ULT (caughtPlay.js), then the result screen comes up as usual.
const caught = createCaughtPlay({
  ...storyPlay, power: (v) => powerUp(v), burst: (v) => powerRelease(v), calm: (v) => { if (aura) aura.calmDown(v.id); unpress(); },
  cutIn: async (ult, v) => { const u = U(v.id), id = CONFIG.monsters[u.type].cmdBody || u.type, src = COMMANDER_PORTRAITS[id]; await ui2.cutIn({ side: u.team, color: '#2fd0e0', src: STORY_BATTLES[match.fight].last.face || (typeof src === 'string' ? src : monsterThumb(u.type, u.team, 128)), pixel: false, name: nm(u), ult }); scareCrows(); },
  finished: () => finishGame()
});
function caughtEnding(tk) {
  const b = match.mode === 'mission' && mission && STORY_BATTLES[match.fight]; if (!b || !b.last || b.last.kind !== 'caught' || state.winner !== 'player' || state.caught) return false;
  state.caught = true; busy = true; cancelAuto(); sel = insp = target = ringId = null; aim = aimPick = null; state.tell = null; refreshUI(); syncGoal(); caught.play(tk); return true;
}
// v2.208 a boss fight in phases: the scenes in between, and how it ends (phasePlay.js; the words are the battle's `scenes` and `last`).
const phasePlay = createPhasePlay({
  ...storyPlay, power: deadPlay.power, release: deadPlay.release, setFrac, name: (u) => nm(u), after, wave: (ev) => playWave(ev), movie: (m) => storyMovie(m), mood: (u, a, b) => playMood(u, a, b), swap: (u) => { swapView(u); syncStatus(); }, grow: (u) => playGrow(u),
  quiet: (on) => { quietNow = on; if (!on) songPhase = state.goal.phase || 0; updateMusic(); }, rest: (v) => { if (v.ink) v.ink.setFrame(restFrame(v)); }
});
const phaseScene = steady((steps, ev, tk) => phasePlay.play(steps, ev, tk));
// After every action of yours and at the start of your turn. True = go on.
async function playPhase(ev) {
  const tk = runToken; if (!ev) return true;
  const was = busy; busy = true; await settle(); if (tk !== runToken) return false; const steps = ((STORY_BATTLES[match.fight] || {}).scenes || [])[ev.phase] || [];
  busy = true; sel = insp = target = ringId = null; aim = aimPick = null; ultMode = null; undoStack = []; if (cu) cu.close(); syncGoal(); paintGoalChip(); blog.flush();
  await phaseScene(steps, ev, tk); if (tk !== runToken) return false;
  songPhase = ev.phase; busy = was; syncViews(); syncStatus(); syncGoal(); paintGoalChip(); keepFight(); updateMusic(); return true;
}
function phaseEnding(tk) {
  const b = match.mode === 'mission' && mission && STORY_BATTLES[match.fight]; if (!b || !b.last || b.last.kind !== 'phases' || state.winner !== 'player' || state.caught) return false;
  state.caught = true; busy = true; cancelAuto(); sel = insp = target = ringId = null; aim = aimPick = null; state.tell = null; refreshUI(); syncGoal(); logLine(b.last.log, 'p');
  phaseScene(b.last.steps, {}, tk).then(() => { if (tk === runToken) finishGame(); }); return true;
}
// v2.169 the one you had to keep standing is down: last words, then the result screen (fallPlay.js).
const fall = createFallPlay({ ...storyPlay, finished: () => { quietNow = false; finishGame(); } });
const fallOf = () => (match.mode === 'mission' && mission && state.goal && state.goal.keep ? (STORY_BATTLES[match.fight] || {}).fall : null);
function fallEnding(tk) {
  const T = fallOf(); if (!T || state.winner !== 'enemy' || state.fallen || !state.units.some((u) => u.type === T.hero && u.hp <= 0)) return false;
  state.fallen = true; busy = true; cancelAuto(); sel = insp = target = ringId = null; aim = aimPick = null; state.tell = null; refreshUI(); syncGoal(); fall.play(tk); return true;
}
// Story fights with their own way out: no result screen, whoever asks for the end (the rules, a test, the dev button).
function storyEnding(tk) {
  if (match.mode !== 'mission' || !mission) return false;
  const p = isEscape(state) ? escape : isDodge(state) ? knock : null; if (!p) return false;
  busy = true; cancelAuto(); sel = insp = target = ringId = null; aim = aimPick = null; state.winner = 'player'; state.tell = null; refreshUI(); syncGoal(); p.play(tk); return true;
}
// v2.91 the two Enforcers who came with Kael: they stand at the exits, off the board, and never take part.
const holdMen = new THREE.Group(); scene.add(holdMen);
function syncMen() {
  const M = started && isHold(state) && match.mode === 'mission' && STORY_BATTLES[match.fight] && STORY_BATTLES[match.fight].men, on = M ? match.fight + ':' + state.seed : '';
  if (holdMen.userData.on === on) return; holdMen.userData.on = on; disposeTree(holdMen); holdMen.clear(); holdMen.visible = !!on;
  if (on) M.at.forEach(([x, z], i) => { const o = createModel(M.type, 'enemy'), p = world(x, z); o.position.set(p.x, -0.5, p.z); o.rotation.y = i ? -0.3 : 0.3; holdMen.add(o); });
}
const goalGroup = new THREE.Group(); scene.add(goalGroup);
const SPOT_COLOR = { none: 0xffc83a, both: 0xffffff, player: 0x3aa0ff, enemy: 0xff4a3a };
const spotKey = () => (state.win ? state.win.spots.map((sp) => sp.round ? ['round', state.board.length, started, sp.cx, state.win.next && state.win.next.cx, state.win.clock && state.win.clock.over && state.win.clock.left].join() : heldBy(state, sp) + sp.tiles.map((t) => t.x + '.' + t.z).join()).join('|') : '');
function syncGoal() {
  goalGroup.userData.spots = spotKey();
  syncMen();
  for (const q of goalGroup.children) { q.geometry.dispose(); q.material.dispose(); } goalGroup.clear();
  const g = started && state.story ? state.goal : null;
  if (started && state.win) for (const sp of state.win.spots) {   // the objective: its colour says who holds it
    if (sp.round) { quotaUI.build(goalGroup); continue; }
    const col = SPOT_COLOR[heldBy(state, sp) || 'none'];
    for (const t of sp.tiles) {
      const p = world(t.x, t.z), q = new THREE.Mesh(new THREE.PlaneGeometry(TS - 0.08, TS - 0.08), new THREE.MeshBasicMaterial({ map: zoneTex(), color: col, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
      q.rotation.x = -Math.PI / 2; q.position.set(p.x, p.y + 0.07, p.z); q.renderOrder = 2; goalGroup.add(q);
    }
  }
  if (g && g.kind === 'beat' && g.key !== false) {   // a gold key over whoever carries it
    const u = state.units.find((q) => q.type === g.who && q.team === 'enemy' && q.alive), v = u && views.get(u.id);
    if (v && !v.root.getObjectByName('goalKey')) { const k = new THREE.Sprite(new THREE.SpriteMaterial({ map: keyTex(), transparent: true, depthWrite: false })); k.name = 'goalKey'; k.scale.set(0.62, 0.62, 1); k.position.y = 2.95; v.root.add(k); }
  }
  for (const t of (g && state.doomed) || []) {   // cracked ground: it falls at the start of your next round
    const p = world(t.x, t.z), q = new THREE.Mesh(new THREE.PlaneGeometry(TS - 0.04, TS - 0.04), new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, opacity: 0.9, depthWrite: false }));
    q.rotation.set(-Math.PI / 2, 0, (t.x * 3 + t.z) % 4 * Math.PI / 2); q.position.set(p.x, p.y + 0.065, p.z); q.renderOrder = 2; q.userData.crack = t.x + t.z; goalGroup.add(q);
  }
  for (const [x, z] of (g && !state.winner && g.snares) || []) {   // v2.147 your traps: he doesn't see them
    const p = world(x, z), q = new THREE.Mesh(new THREE.PlaneGeometry(TS - 0.3, TS - 0.3), new THREE.MeshBasicMaterial({ map: zoneTex(), color: 0x4ff0e0, transparent: true, opacity: 0.9, depthWrite: false }));
    q.rotation.set(-Math.PI / 2, 0, Math.PI / 4); q.position.set(p.x, p.y + 0.085, p.z); q.renderOrder = 3; goalGroup.add(q);
  }
  const gd = g && isHold(state) && !state.winner ? holdGuard(state) : null;
  if (gd) for (let x = gd.x - HOLD.reach; x <= gd.x + HOLD.reach; x++) for (let z = gd.z - HOLD.reach; z <= gd.z + HOLD.reach; z++) {   // the formation: everybody on gold is behind his shield
    if (!inBounds(x, z)) continue;
    const p = world(x, z), q = new THREE.Mesh(new THREE.PlaneGeometry(TS - 0.1, TS - 0.1), new THREE.MeshBasicMaterial({ map: zoneTex(), color: 0xffc83a, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending }));
    q.rotation.x = -Math.PI / 2; q.position.set(p.x, p.y + 0.055, p.z); q.renderOrder = 2; goalGroup.add(q);
  }
  for (const t of (started && state.tell && state.units.some((u) => u.id === state.tell.by && u.alive) && state.tell.tiles) || []) {   // v2.89 a boss attack that lands when you end your turn
    const p = world(t.x, t.z), q = new THREE.Mesh(new THREE.PlaneGeometry(TS - 0.06, TS - 0.06), new THREE.MeshBasicMaterial({ map: tellTex(), transparent: true, opacity: 0.95, depthWrite: false }));
    q.rotation.x = -Math.PI / 2; q.position.set(p.x, p.y + 0.075, p.z); q.renderOrder = 2; goalGroup.add(q);
  }
  goalGroup.userData.stuck = stuckKey();
  for (const t of g ? heard(state) : []) {   // v2.192 people under the rubble: standing in it up to the waist, a cold light around them
    const p = world(t.x, t.z), who = stuckSprite(t); who.position.set(p.x, p.y - 0.76, p.z - 0.05); goalGroup.add(who);
    const q = new THREE.Mesh(new THREE.PlaneGeometry(TS * 3 - 0.1, TS * 3 - 0.1), new THREE.MeshBasicMaterial({ map: zoneTex(), color: 0x58c8ff, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
    q.rotation.x = -Math.PI / 2; q.position.set(p.x, p.y + 0.06, p.z); q.renderOrder = 2; goalGroup.add(q);
  }
  if (g && g.tiles) for (const [x, z] of g.tiles) {
    const p = world(x, z), q = new THREE.Mesh(new THREE.PlaneGeometry(TS - 0.08, TS - 0.08), new THREE.MeshBasicMaterial({ map: zoneTex(), color: 0xffc83a, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
    q.rotation.x = -Math.PI / 2; q.position.set(p.x, p.y + 0.07, p.z); q.renderOrder = 2; goalGroup.add(q);
  }
}
const stuckKey = () => (state.goal && state.goal.trapped ? heard(state).map((t) => t.i).join() : '');
const stuckTex = new Map();
function stuckSprite(t) {
  let q = stuckTex.get(t.art); if (!q) { q = new THREE.TextureLoader().load('assets/sprites/' + t.art + '.png', (x) => { const s = x.image.width / x.image.height; for (const o of goalGroup.children) if (o.userData.art === t.art) o.scale.x = o.scale.y * s; }); q.colorSpace = THREE.SRGBColorSpace; stuckTex.set(t.art, q); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: q, transparent: true, alphaTest: 0.4, toneMapped: false })), k = q.image ? q.image.width / q.image.height : 0.42;
  s.center.set(0.5, 0); s.scale.set(2.2 * k, 2.2, 1); s.userData.art = t.art; return s;
}
// They climb out, say something and run for it (off the near edge of the board).
async function playHeard(ev) {
  const who = ev.out.map((i) => state.goal.trapped[i]); await camWait(who, 150); syncGoal(); sfx.windup();
  for (const t of who) { const p = world(t.x, t.z); fx.ring(p, 0x58c8ff, { max: 2.4, life: 0.8 }); fx.text(t.call || 'Help!', up(p, 2.1), { color: '#d8f2ff', size: 0.7, life: 1.7 }); }
  logLine('Somebody is calling from under the rubble: ' + who.map((t) => t.name).join(' and ') + '.', 'p'); await sleep(900);
}
async function playSaved(ev) {
  const who = ev.out.map((o) => ({ ...state.goal.trapped[o.i], by: U(o.by) })), left = stuckLeft(state).length;
  await camWait(who, 150);
  for (const t of who) logLine('<b>' + nm(t.by) + '</b> gets ' + t.name + ' out: “' + t.say + '”' + (left ? ' ' + left + ' to go.' : ''), 'p');
  syncGoal(); paintGoalChip(); sfx.heal();
  const runs = who.map((t) => { const p = world(t.x, t.z), s = stuckSprite(t); s.position.set(p.x, p.y - 0.76, p.z); scene.add(s); fx.ring(p, 0x58c8ff, { max: 2.2, life: 0.7 }); fx.burst(up(p, 0.4), 0xb8b0b8, { count: 14, speed: 1.6, size: 0.2 }); fx.text(t.say, up(p, 2.1), { color: '#d8f2ff', size: 0.62, life: 1.7 }); return { s, p, side: t.x < SIZE / 2 ? -1 : 1 }; });
  await tween(320, (k) => { for (const r of runs) { r.s.position.y = r.p.y - 0.76 + 0.75 * k; r.s.position.z = r.p.z + 0.5 * k; } });
  const gone = tween(1500, (k) => { for (const r of runs) { r.s.position.set(r.p.x + r.side * k * TS * 5, r.p.y + 0.1 + Math.abs(Math.sin(k * 22)) * 0.12, r.p.z + 0.5 + k * TS * 3.5); r.s.material.opacity = Math.min(1, (1 - k) * 3); } }).then(() => { for (const r of runs) { scene.remove(r.s); r.s.material.dispose(); } });
  await (left ? sleep(520) : gone);
}
function paintGoalChip() {
  paintGoalText(); const y = match.sync, el = $('goalChip'); if (!el || !y || !y.isClamped || state.winner || el.classList.contains('hidden')) return;
  const s = document.createElement('span'); s.className = 'sync'; s.textContent = 'LV ' + y.effectiveLevel + ' SYNC'; el.appendChild(s);
}
function paintGoalText() {
  let el = $('goalChip');
  if (state.win && goalGroup.userData.spots !== spotKey()) syncGoal();
  const wm = started && !state.winner ? winModeOf(state) : null;
  const boss = started && !state.winner && match.mode === 'wild' && wildEnc && state.boss ? wildEnc : null;   // v2.112 what the boss is winding up
  const b = wm || boss || (started && state.story && !state.winner && match.mode === 'mission' ? STORY_BATTLES[match.fight] : null);
  const vent = started && !state.winner && state.vents ? ventChip(state) : '';   // v2.256
  if (!el) { if (!b && !vent) return; el = document.createElement('div'); el.id = 'goalChip'; $('hud').appendChild(el); }
  el.classList.toggle('hidden', !b && !vent); document.body.classList.toggle('goalOn', !!b || !!vent); el.classList.toggle('hot', !!vent && !!state.vents.next);
  document.body.classList.toggle('ventOn', !!vent && !!b);
  if (!b) { el.classList.remove('quota'); if (vent) el.textContent = vent; return; }
  const quota = !!wm && state.win.mode === 'quota'; el.classList.toggle('quota', quota);
  if (wm) { if (quota) quotaUI.paint(el); else { el.textContent = wm.chip(state); if (vent) { const q = document.createElement('div'); q.className = 'vent'; q.textContent = vent; el.appendChild(q); } } return; }
  if (boss) { el.textContent = state.tell ? state.tell.chip : 'BEAT ' + boss.name.split(',')[0].toUpperCase(); return; }
  const g = state.goal;
  if (g && g.kind === 'rescue') { if (goalGroup.userData.stuck !== stuckKey()) syncGoal(); el.textContent = 'GET THEM OUT ' + (g.saved || []).length + ' / ' + g.trapped.length + ' · ROUND ' + Math.min(state.turnNumber, g.turns) + ' / ' + g.turns; return; }
  if (isHold(state)) {
    const kids = holdKids(state), n = kids.filter((u) => inFormation(state, u)).length, at = holdGuard(state), key = at.x + ',' + at.z;
    if (goalGroup.userData.key !== key || !goalGroup.children.length) { goalGroup.userData.key = key; syncGoal(); }
    el.textContent = state.turnNumber === 1 && n < kids.length ? 'GET BEHIND ORPHAN MAN · ' + n + ' / ' + kids.length : 'SHIELD ' + holdShield(state) + '% · NEXT −' + blowCost(state).cost + ' · ' + n + '/' + kids.length + ' IN';
    if (state.goal.save && b.last && b.last.notice) { const q = document.createElement('div'), v = holdSignal(state); q.className = 'sig'; q.textContent = 'JUDE\'S SIGNAL ' + v + '%'; q.style.setProperty('--v', v + '%'); el.appendChild(q); } return;
  }
  if (g && g.wrap) { const n = g.bound; el.textContent = n > 0 ? 'TIED UP · ' + n + ' TURN' + (n > 1 ? 'S' : '') + ' · ' + (g.washed ? 'HIT HIM' : 'ART CLEANSE NOW') : (state.tell ? state.tell.chip + ' · ' : 'TIE HIM UP · ') + knots(state) + ' / ' + g.wrap.need; return; }
  if (g && g.phases && b.washChip && wantsCleanse(state)) { el.textContent = b.washChip; return; }
  if (g && g.phases && b.phaseChips && (phaseWaits(state) || !state.tell)) { el.textContent = phaseWaits(state) ? b.phaseWait : b.phaseChips[g.phase || 0]; return; }
  if (isDodge(state)) { el.textContent = state.tell ? state.tell.chip : dodgeReady(state) ? b.readyChip.replace('{ability}', cfgOf(state.units[0]).ability.name.toUpperCase()) : b.chip; return; }
  el.textContent = g && g.kind === 'survive' ? 'HOLD OUT · ROUND ' + Math.min(state.turnNumber, g.turns) + ' / ' + g.turns : g && g.kind === 'reach' ? 'GET ' + CONFIG.monsters[g.who].name.toUpperCase() + ' TO THE EXIT' : state.tell ? state.tell.chip || (state.tell.kind === 'coil' ? 'COIL WHIP · STEP BACK' : 'WAVE · TAKE COVER') : state.doomed && state.doomed.length ? 'GET OFF THE CRACKS' : (b.chip || 'WIN THE FIGHT') + (g && g.snares && g.snares.length ? ' · ' + g.snares.length + ' TRAP' + (g.snares.length > 1 ? 'S' : '') : '');
  if (g && g.kind === 'guard') { const n = Math.max(0, ...livingUnits(state, 'enemy').map((u) => u.fume || 0)); if (n) el.textContent += ' · ANGER +' + Math.round(100 * SOOTHE.anger * n) + '%'; }
  if (g && g.dive) el.textContent += canDive(state) ? ' · DIVE READY' : ' · NO DIVE FOR ' + diveIn(state);   // always there: it decides when to use the ULT
}
// v2.203 a flyer picks a tile over water: what that means for it (empty = it isn't one)
const overStop = (s, p) => (!s || !p || !hoversAt(s, terrainAt(state, p.x, p.z)) ? '' : s.hover ? 'Still over water: it will drop and be Tired' : 'Over water for 1 turn only, land by next turn');
const dropping = () => (prac() ? null : livingUnits(state, 'player').find((u) => mustLand(state, u)));   // who falls if you end your turn now
// It stayed over water too long: a flapping dive onto the nearest land.
async function playLand(ev) {
  const u = U(ev.unitId), v = views.get(ev.unitId); if (!u || !v) return;
  const b = uPos(u); if (unseen(u)) { v.root.position.copy(b); return; }
  await camWait([u, ev.from], 120);
  const a = v.root.position.clone(); await faceTo(v, a, b, 90); sfx.swoosh(); if (v.ink) v.ink.lean = -screenSide(b.clone().sub(a), v.sign || 1) * 0.2;
  await tween(420, (k) => { v.root.position.lerpVectors(a, b, ease.inOut(k)); v.root.position.y += Math.sin(k * Math.PI) * 0.35 + Math.sin(k * 22) * 0.05 * (1 - k); });
  v.root.position.copy(b); if (v.ink) leanTo(v, 0, 200);
  sfx.step(); fx.ring(b, 0xcfe0ff, { max: 1.1, life: 0.4 }); fx.burst(up(b, 0.08), 0xcfe0ff, { count: 12, speed: 1.3, size: 0.18, life: 0.5, gravity: 0.5 });
  fx.text('TIRED', up(b, 0.9), { color: '#cfe0ff', size: 0.75, life: 1.4 }); syncStatus();
  logLine('<b>' + nm(u) + '</b> ' + (ev.why === 'wings' ? 'loses its wings over the water and' : 'was over water too long,') + ' drops onto the nearest land and is Tired: no moving next turn.', sideOf(u));
  await sleep(420);
}
async function playMelt(ev) {
  const ws = ev.ids.map((id) => views.get(id)).filter(Boolean);
  if (!ws.length) return;
  for (const w of ws) { w.hp.sprite.visible = false; fx.burst(up(w.root.position, 0.4), 0xcff6ff, { count: 12, speed: 1.2, life: 0.6 }); }
  await tween(420, (k) => { for (const w of ws) w.root.scale.set(1, Math.max(0.02, 1 - k), 1); });
  for (const w of ws) { w.root.visible = false; w.root.scale.setScalar(1); }
  logLine(ev.ids.some((id) => U(id) && U(id).cage) ? 'An Ice Cage melts away.' : 'A Glacier Wall melts away.', ev.team === 'player' ? 'p' : 'e');
}

// Something happened with the objective (points, a spot changed hands): one line in the log and a short flash on the spot.
async function playObjective(ev) {
  paintGoalChip(); logLine(ev.text, ev.team === 'player' ? 'p' : ev.team === 'enemy' ? 'e' : '');
  if (!ev.tiles || !ev.tiles.length) return;
  await camWait(ev.tiles, 120); for (const t of ev.tiles) fx.ring(world(t.x, t.z), SPOT_COLOR[ev.team] || SPOT_COLOR.none);
  (ev.team === 'enemy' ? sfx.error : sfx.select)();
}

const quotaUI = createQuotaUI({
  TS, camera, sfx, banner, tween, picking: () => !!sel, rebuild: () => { syncGoal(); paintGoalChip(); }, log: logLine, state: () => state, started: () => started, kick: (n) => fx.kick(n), text: (s, p, o) => fx.text(s, p, o),
  heightAt: (x, z) => { const h = (SIZE - 1) / 2; return terrainHeight(Math.round(x / TS + h), Math.round(z / TS + h)); },
  hurt: (id, dmg, hp) => { const u = U(id), v = views.get(id); if (!u || !v) return; fx.text('-' + dmg, up(uPos(u), 0.8), { color: '#ff9a8a', size: 1.1 }); flashUnit(v); setFrac(v, hp / u.maxHp); },
  wait: (tiles) => camWait(tiles, 150), free: camFree, look: (tiles) => { for (let i = 0; i < 3 && camMode !== 'close'; i++) cycleCam(); camUser(false); camLook(tiles); }
});

/* ------------------------------ turn flow ------------------------------ */
function cancelAuto() { if (autoEnd) { clearTimeout(autoEnd); autoEnd = null; } }
function checkAutoEnd() {
  cancelAuto();
  if (prac() || !playerCanAct() || hasUsefulAction(state) || livingUnits(state, 'player').some((u) => canTurn(state, u))) return;   // practice: your turn never ends by itself
  const tk = runToken;
  autoEnd = setTimeout(() => {
    autoEnd = null;
    if (tk !== runToken || !playerCanAct() || hasUsefulAction(state)) return;
    logLine('No actions left — ending turn.');
    endPlayerTurn();
  }, 900);
}

// The log's wording for a move: how far, or which dash. Hidden foes don't give away more than the ticker does.
function moveLine(ev) {
  const u = U(ev.unitId); let n = 0, x = ev.from.x, z = ev.from.z;
  for (const st of ev.path || [ev.to]) { n += Math.max(Math.abs(st.x - x), Math.abs(st.z - z)); x = st.x; z = st.z; }
  return '<b>' + nm(u) + '</b> ' + (ev.skill ? 'uses ' + ev.skill : 'moves') + ' ' + n + ' tile' + (n === 1 ? '' : 's') + (ev.heal ? ' and heals ' + ev.heal + ' in the forest' : '') + '.';
}
async function beginTurn(events, tk) {
  quotaUI.begin(events);
  keepFight();
  if (tk === runToken) blog.turn(state.turnNumber, state.turn);
  for (const ev of events) {
    if (tk !== runToken) return;
    if (ev.type === 'lava') await playLava(ev);
    else if (ev.type === 'dome') await domeFx.play(ev);
    else if (ev.type === 'ability') await playAbility(ev);
    else if (ev.type === 'burn' || ev.type === 'passive') await playCmdEvent(ev);
    else if (ev.type === 'melt') await playMelt(ev);
    else if (ev.type === 'land') await playLand(ev);
    else if (ev.type === 'loose' || ev.type === 'tear') await playRopes(ev);
    else if (ev.type === 'gone') await playGone(ev);
    else if (ev.type === 'mtick') await playMTick(ev);
    else if (ev.type === 'mood') await playMood(U(ev.unitId), ev.from, ev.to);
    else if (ev.type === 'stealth') await playStealth(ev);
    else if (ev.type === 'rage') await (ev.phase === 'snap' ? playSnap : playRage)(ev, tk);
    else if (ev.type === 'saved') await playSaved(ev);
    else if (ev.type === 'heard') await playHeard(ev);
    else if (ev.type === 'spread') await playSpread(ev);
    else if (ev.type === 'wave') await playWave(ev);
    else if (ev.type === 'phase') await playPhase(ev);
    else if (ev.type === 'objective') await playObjective(ev);
    else if (ev.type === 'fill') { paintGoalChip(); await quotaUI.play(ev); }
    else if (ev.type === 'clock') { paintGoalChip(); await quotaUI.playClock(ev); }
    else if (ev.type === 'cracks') await playCracks(ev);
    else if (ev.type === 'crumble') await playCrumble(ev);
    else if (ev.type === 'vents') await playVents(ev);
    else if (ev.type === 'rain') await playRain(ev);
    else if (ev.type === 'enrage') await playEnrage(ev);
    else if (ev.type === 'tell') await playTell(ev);
    else if (ev.type === 'archers') await playArchers(ev, tk);
    else if (ev.type === 'strike') { await playStrike(ev); if (ev.snare && tk === runToken) await playSnare(ev); }
    if (tk === runToken) blog.flush();
  }
  if (tk !== runToken) return;
  if (state.winner) { finishGame(); return; }
  focusGoal.set(0, 0, 0);
  if (prac() && state.turn === 'enemy' && !pracOpts().foe) { refreshUI(); await beginTurn(endTurn(state), tk); return; }   // practice: the enemy just stands there
  if (prac() && state.turn === 'player') { sfx.turn(); busy = false; ringId = null; refreshUI(); return; }
  if (state.turn === 'enemy') {
    sfx.enemyTurn(); refreshUI(); await bannerTap(isHold(state) ? 'KAEL' : isDodge(state) ? 'DAD' : 'ENEMY TURN', 'e', isHold(state) ? 'BRACE' : isDodge(state) ? 'HE STUMBLES' : 'THEY ARE PLANNING');
    await runEnemyTurn(tk);
  } else {
    sfx.turn(); busy = false; ringId = null; camKey = ''; camSquad(); refreshUI();
    await banner('YOUR TURN', 'p', 'TURN ' + state.turnNumber + ' · ' + apMaxOf(state, 'player') + ' AP');
    refreshUI(); checkAutoEnd();
  }
}

async function endPlayerTurn() {
  if (!playerCanAct()) return;
  cancelAuto(); confirmEnd = null; undoStack = []; busy = true; sel = insp = target = null; ringId = null;
  const tk = runToken;
  refreshUI();
  coach.note('end');
  await settle(); if (tk !== runToken) return;
  await bonesTurn(tk); if (tk !== runToken) return; if (state.winner) { finishGame(); return; }
  await beginTurn(endTurn(state), tk);
}

// Look at these units / tiles; in the close view wait for the camera to get there so nothing happens off screen.
async function camWait(list, extra = 0) { const ms = focusOn(list, 0.148); if (ms) await sleep(ms + extra); }
const mind = createForesight();   // double AP: the computer thinks a whole turn ahead (foresight.js), a little between two pictures
const nextPicture = (tk) => new Promise((go) => { let on = true; const done = () => { if (on) { on = false; go(tk === runToken); } }; requestAnimationFrame(() => setTimeout(done, 0)); setTimeout(done, 60); });
// v2.258: said once per fight, when it starts to play against a camp.
function sayCamp() {
  if (match.campSaid || !camping(state, 'player') || !thinksAhead(state, match.ai, match.think)) return;
  match.campSaid = 1; const s = symbolOf(state, 'enemy');
  if (s) fx.text('THEY ADAPT', up(uPos(s), 1.9), { color: '#ff6b81', size: 0.6, life: 1.6 });
  logLine(state.turnNumber === 1 ? (settings.camper ? 'You camped in your last fight. <b>They came prepared.</b>' : 'Shooters with cover: <b>they expect a camp</b> and keep out of your reach.') : 'They see you are camping around your base. <b>They stop running into it.</b>', 'e');
}
async function runEnemyTurn(tk) {
  busy = true; let guard = 0; mind.forget(); sayCamp();
  if (isHold(state)) {   // v2.88 Level 5: he doesn't plan, he walks up and hits (holdPlay.js)
    if (await hold.turn(tk) === 'go' && tk === runToken) { ringId = null; await beginTurn(endTurn(state), tk); }
    return;
  }
  if (isDodge(state)) {   // he only stumbles closer
    await sleep(320); if (tk !== runToken) return;
    const a = stumble(state, tilesFor(state, dodgeFoe(state))); if (a) await playAiAction(a, 'enemy', tk); if (tk !== runToken) return;
    ringId = null; await beginTurn(endTurn(state), tk); return;
  }
  while (tk === runToken && !state.winner && state.turn === 'enemy' && guard++ < 40) {
    keepFight();
    await sleep(320);
    if (tk !== runToken) return;
    const a = thinksAhead(state, match.ai, match.think) ? await mind.nextSoon(state, 'enemy', match.ai, dice(), match.style, () => nextPicture(tk), match.think) : planAction(state, 'enemy', match.ai, dice(), match.style);
    if (tk !== runToken || !await playAiAction(a, 'enemy', tk)) break;
  }
  if (tk !== runToken) return;
  ringId = null; rushOff();
  if (state.winner) { finishGame(); return; }
  await beginTurn(endTurn(state), tk);
}

// One planned action on screen, for the enemy or for your side (auto play). False = this side is done, or the fight is gone.
async function playAiAction(a, team, tk) {
  const mine = team === 'player', col = mine ? 0xffe08a : 0xff5a72;
  if (a.type === 'end') return false;
  if (a.type === 'mult') {
    const ev = performMonsterUlt(state, U(a.unitId), a.x, a.z);
    if (!ev) return false;
    refreshUI(); await playMonsterUlt(ev); if (tk !== runToken) return false;
  } else if (a.type === 'ult') {
    const ev = performUlt(state, team, a.target || {});
    if (!ev) return false;
    refreshUI(); await playUlt(ev); if (tk !== runToken) return false;
  } else if (a.type === 'dome') {
    const ev = performDome(state, team, a.kind, a.x, a.z); if (!ev) return false;
    ringId = null; refreshUI(); await domeFx.play(ev); if (tk !== runToken) return false;
  } else if (a.type === 'shield') {
    const ev = performShield(state, U(a.unitId), a.size, a.x, a.z, dice()); if (!ev) return false;
    refreshUI(); await playShield(ev, tk); if (tk !== runToken) return false;
  } else if (a.type === 'recall' || a.type === 'bones') {
    const ev = (a.type === 'recall' ? performRecall : performBones)(state, U(a.unitId)); if (!ev) return false;
    ringId = null; refreshUI(); await playDead(ev, tk); if (tk !== runToken) return false;
  } else if (a.type === 'turn') {
    const ev = performTurn(state, U(a.unitId)); if (!ev) return false;
    ringId = a.unitId; await playTurn(ev); if (tk !== runToken) return false;
  } else if (a.type === 'snap') {
    const ev = performSnap(state, U(a.unitId)); if (!ev) return false;
    await playSnap(ev, tk); if (tk !== runToken) return false;
  } else if (a.type === 'sub') {
    const ev = performSub(state, U(a.unitId), a.inId); if (!ev) return false;
    ringId = null; refreshUI(); await camWait([U(ev.unitId)]); if (tk !== runToken) return false;
    await playSub(ev); if (tk !== runToken) return false;
  } else if (a.type === 'move') {
    const u = U(a.unitId), from = { x: u.x, z: u.z }, ev = performMove(state, u, a.x, a.z);
    if (!ev) return false;
    ringId = u.id; ringColor = col; { const v = views.get(u.id); if (v) v.walk = true; }
    const sly = hiddenAt(u, from) || hiddenAt(u, u);
    refreshUI(); await camWait([from, u].filter((p) => !hiddenAt(u, p))); if (tk !== runToken) return false; await animateMove(ev);
    if (tk !== runToken) return false;
    if (ev.snare) await playSnare(ev);
    if (tk !== runToken) return false;
    const adv = '<b>' + nm(u) + '</b> advances.'; if (u.alive || !ev.react) logLine(adv, mine ? 'p' : 'e', sly ? adv : moveLine(ev));
  } else if (a.type === 'ability') {
    const u = U(a.unitId), evs = performAbility(state, u, a.x, a.z, a.how);
    if (!evs) return false;
    const gone = evs.flatMap((ev) => ev.swap || []).map((m) => views.get(m.unitId)).filter(Boolean); for (const v of gone) v.walk = true;   // Waypoint: drawn on the old tiles until they blink over
    refreshUI(); await camWait(hiddenNow(state, u) && !mine ? [] : [u, { x: a.x, z: a.z }]); if (tk !== runToken) return false;
    for (const ev of evs) { await playAbility(ev); if (tk !== runToken) return false; }
    for (const v of gone) v.walk = false;
  } else if (a.type === 'attack') {
    const at = U(a.attackerId), df = U(a.defenderId);
    let timing = {};
    if (df && df.team === 'player' && !autoOn && parriesLeft(df) > 0 && canAttack(state, at, df)) {
      if (settings.timing !== 'auto') rushOff();
      ringId = at.id; ringColor = col;
      refreshUI(); await camWait([at, df], 300); await sleep(260); if (tk !== runToken) return false;
      const v = views.get(df.id); tmpV.copy(v.root.position); tmpV.y += 0.6; tmpV.project(camera);
      const r = renderer.domElement.getBoundingClientRect();
      if (settings.timing === 'auto' && !timingForced()) timing = { parry: 'perfect' };
      else timing = { parry: await parryPrompt((tmpV.x * 0.5 + 0.5) * r.width + r.left, (-tmpV.y * 0.5 + 0.5) * r.height + r.top) };
      if (timing.parry === 'miss') tooFast();
      if (tk !== runToken) return false;
    }
    const evs = performAttack(state, at, df, dice(), timing);
    if (!evs) return false;
    ringId = at.id; ringColor = col;
    refreshUI(); await camWait([at, df]); if (tk !== runToken) return false;
    for (const ev of evs) {
      await playAttack(ev);
      if (tk !== runToken) return false;
      if (!ev.of || ev.last) logLine(attackLine(ev), U(ev.attackerId).team === 'enemy' ? 'e' : 'p');
      if (ev.slip) rio.slip(ev, fx);
    }
  }
  await playDive(diveIfHurt(state)); if (tk !== runToken) return false;   // auto play
  if (!await playPhase(phaseShift(state))) return false;
  refreshUI();
  return true;
}

/* ------------------------------ auto play (dev mode) ------------------------------ */
// v2.113 (Justin: "auto play mode for dev modes", "hop in or out at any moment"): with cheats on, AUTO above the TEAM button
// (also in ⚙, key P) lets the computer play your side in any fight. frame() starts it as soon as it is your turn, on or off
// counts at once: whatever is on screen finishes, then the turn is yours (or the computer's) with the AP that is left.
let autoOn = false, autoRun = -1, autoUlt = '';   // autoRun = the runToken being played; autoUlt = the turn a ULT was used in (DEV ULT refills only once)
const autoOk = () => DEV && started && !state.winner && !prac();
function setAuto(on) {
  if (on && !autoOk()) return;
  autoOn = on; (on ? sfx.select : sfx.deselect)();
  if (on && placing) placeStart();
  logLine(on ? 'AUTO PLAY: the computer plays your side.' : 'AUTO PLAY off: you play.', 'p'); refreshUI();
}
async function runAuto() {
  const tk = runToken; let guard = 0; autoRun = tk; autoUlt = '';
  cancelAuto(); if (confirmEnd) { clearTimeout(confirmEnd); confirmEnd = null; }
  busy = true; undoStack = []; sel = insp = target = ringId = null; aim = aimPick = ultMode = pendMove = null; if (cu) cu.close(); refreshUI();
  let more = true;
  while (more && guard++ < 60) {
    await sleep(320); while (menuOpen && tk === runToken) await sleep(150);   // the pause menu pauses it
    if (tk !== runToken) return;
    if (!autoOn || state.winner) break;
    const a = autoAction(state, 'player', match.ai); if (a.type === 'ult' || a.type === 'mult' || a.type === 'snap') autoUlt = turnKey();
    more = await playAiAction(a, 'player', tk);
    if (tk !== runToken) return;
  }
  ringId = null; autoRun = -1; focusGoal.set(0, 0, 0);
  if (state.winner) { finishGame(); return; }
  if (!autoOn) { busy = false; refreshUI(); checkAutoEnd(); return; }
  await settle(); if (tk !== runToken) return;
  await bonesTurn(tk); if (tk !== runToken) return; if (state.winner) { finishGame(); return; }
  await beginTurn(endTurn(state), tk);
}
function stepAuto() { if (autoOn && autoRun !== runToken && autoOk() && playerCanAct()) runAuto(); }
function paintAuto() {
  const b = $('btnAuto'); if (!b) return;
  b.classList.toggle('hidden', !autoOk() || menuOpen); b.classList.toggle('on', autoOn); b.setAttribute('aria-pressed', String(autoOn));
  b.innerHTML = autoOn ? '<i>❚❚</i>STOP' : '<i>▶</i>AUTO'; if (ui2 && ui2.paintAuto) ui2.paintAuto();
}

let rewardGiven = false;
let match = { mode: 'skirmish', stage: null, ai: 'normal', style: null };
function cardTile(id, level, o = {}) {
  const c = CARDS[id], r = RARITY[c.rarity], el = document.createElement(o.tag || 'button');
  el.className = 'ctile' + (o.pick ? ' pick' : '') + (o.on ? ' on' : '') + (o.isNew ? ' new' : '');
  el.style.setProperty('--rc', r.color);
  let pips = ''; for (let i = 1; i <= c.max; i++) pips += '<b class="' + (i <= level ? 'on' : '') + '"></b>';
  el.innerHTML = '<span class="ico">' + c.icon + '</span><span class="tx"><span class="nm">' + c.name + '<i>' + c.rarity.toUpperCase() + '</i></span><span class="ds" style="display:block">' + c.text(level) + '</span></span>' + (c.max > 1 ? '<span class="lv">' + pips + '</span>' : '');
  return el;
}
// What your characters did in this fight, by type: knock-outs (match.tale) and Quotas made with them in the circle (quotaMode.js).
function deeds() {
  const kos = {}, circles = {}, add = (to, id, n) => { const u = id && U(id); const t = u && (u.base || u.type); if (u && u.team === 'player') to[t] = (to[t] || 0) + n; };
  for (const k of match.tale || []) { const w = U(k.who); if (w && w.team === 'enemy') add(kos, k.by, 1); }
  for (const [id, n] of Object.entries((state.win && state.win.makers) || {})) add(circles, id, n);
  return { kos, circles };
}
// v2.196 the last taps of a fight must not press a button that just came up (in Ranked that would start the next fight).
const RESULT_HOLD = window.__e2eNoHold ? 0 : 500; let resultFrom = 0;
$('result').addEventListener('click', (e) => { if (performance.now() < resultFrom) { e.stopPropagation(); e.preventDefault(); } }, true);
function holdResult() {
  $('resultBody').scrollTop = 0; resultFrom = performance.now() + RESULT_HOLD; if (!RESULT_HOLD) return;
  $('result').classList.add('hold'); setTimeout(() => $('result').classList.remove('hold'), RESULT_HOLD);
}
let xpGiven = false;   // this fight's commander XP has been paid
function showReward(w) {
  const box = $('reward'), list = $('rewardList'), btns = $('resultBtns');
  list.innerHTML = ''; $('rewardNote').textContent = '';
  if (w === 'draw' || rewardGiven) { box.classList.add('hidden'); btns.classList.remove('hidden'); return false; }
  rewardGiven = true;
  const ladder = match.mode === 'ladder' ? STAGES[match.stage] : null;
  const won = w === 'player';
  const firstClear = ladder && won ? profile.clearStage(match.stage) : false;
  const { slotUnlocked } = profile.recordResult(won, match.mode === 'daily' ? [] : state.units.filter((u) => u.team === 'player' && !CONFIG.monsters[u.type].isSymbol).map((u) => u.type), deeds());
  if (!CARDS_ON) { box.classList.add('hidden'); btns.classList.remove('hidden'); return firstClear; }   // v2.60: no post-fight rewards
  const rw = ladder && won ? ladder.reward : null;
  const picks = rewardChoices(won ? 3 : 2, Math.random, profile.collection, rw ? { boost: rw.boost, guaranteeUncommon: rw.guaranteeUncommon } : {});
  const offers = picks.map((id) => ({ id, levels: rw ? grantLevels(Math.random, rw.bonusLevelChance) : 1 }));
  $('rewardTitle').textContent = ladder && won ? 'STAGE REWARD — CHOOSE 1' : won ? 'VICTORY REWARD — CHOOSE 1' : 'CONSOLATION CARD — CHOOSE 1';
  if (!offers.length) { box.classList.add('hidden'); btns.classList.remove('hidden'); $('rewardNote').textContent = ''; return firstClear; }
  box.classList.remove('hidden'); btns.classList.add('hidden');
  for (const { id, levels } of offers) {
    const have = profile.level(id), after = Math.min(CARDS[id].max, have + levels), gain = after - have;
    const t = cardTile(id, after, { pick: true });
    const tag = have ? ' · LEVEL UP' + (gain > 1 ? ' +' + gain : '') : (after > 1 ? ' · NEW AT LV ' + after : '');
    if (tag) t.querySelector('.nm').insertAdjacentHTML('beforeend', '<i style="color:#7be0a2">' + tag + '</i>');
    t.addEventListener('click', () => {
      sfx.select(); const res = profile.addCard(id, levels);
      list.innerHTML = ''; list.appendChild(cardTile(id, res.level, { tag: 'div', isNew: true, on: true }));
      $('rewardTitle').textContent = res.isNew ? 'NEW CARD!' : 'CARD LEVELED UP!';
      $('rewardNote').textContent = (res.equipped ? 'Equipped in your deck.' : 'Added to your collection — your deck is full, swap it in from the Deck screen.') + (slotUnlocked ? ' New deck slot unlocked!' : '');
      btns.classList.remove('hidden');
    });
    list.appendChild(t);
  }
  return firstClear;
}
// v2.112 FIGHT AGAIN on the result screen: after losing to a pack or a boss, and after beating a pack (they can be fought again for XP).
const beatable = () => (match.mode === 'wild' && wildEnc) || null;
function paintRetry(w) {
  const e = beatable(), lost = !!e && w !== 'player';
  $('btnRetry').classList.toggle('hidden', !e || (!lost && !!e.boss)); $('btnRetry').classList.toggle('primary', lost); $('btnAgain').classList.toggle('primary', !lost);
}
$('btnRetry').addEventListener('click', () => { unlock(); $('result').classList.add('hidden'); newGame(); updateMusic(); });
// v2.114 the leveled passive (storyPassive.js): XP for a story win. Losing pays nothing, but says what to do about it.
// v2.177 Lucien's painting comes on top (seraRoad.js), in every fight that has a level.
// v2.207 which level counts is levelSync.js's business: prologues are capped, the main story isn't unless you switch Level Sync on.
// The fight gets finished numbers, so leveling up in the middle of one changes nothing until the next.
const syncOf = (id, origin = null) => fightSync(ex.save.level, ex.save.points, { fightId: id, origin, full: !!origin && campaign.fullLevel(origin.id), storySync: ex.save.storySync });
const grownNow = (id, y = syncOf(id)) => (FIGHTS[id] ? withPainting(y.grown, ex.save.charm) : y.grown);
const saySync = (y) => { if (y && y.isClamped) logLine('Level sync: you fight at <b>level ' + y.effectiveLevel + '</b> here. Your level ' + y.trueLevel + ' is safe and counts again afterwards.', 'p'); };
// A prologue fight pays Story XP too, the first time you win it. Quiet: only a new level gets a box.
const payPrologue = (id) => (PROLOGUE_XP[id] && mission && ORIGINS[mission.id] && !match.solo && ex.save.see('xp-' + id) ? ex.save.addXp(PROLOGUE_XP[id]) : null);
// Lost while synced: say it, and offer the switch right there.
function syncHelp() {
  const y = match.sync; if (!y || !y.isClamped) return null; const o = match.mode === 'mission' && mission ? ORIGINS[mission.id] : null;
  return { text: 'Level sync was on: you fought at level ' + y.effectiveLevel + ' of your ' + y.trueLevel + '. Both ways are fine, nothing is locked behind it.', label: 'USE FULL LEVEL ' + y.trueLevel, done: 'FULL LEVEL ON · TRY AGAIN', run: () => { if (o) campaign.setFullLevel(o.id, true); else ex.save.setStorySync(false); sfx.select(); } };
}
const sayPainting = (id) => { const p = FIGHTS[id] && PAINTINGS[ex.save.charm]; if (p) logLine('🎨 Lucien’s painting, <b>' + p.name + '</b>: ' + p.text + '.', 'p'); };
// v2.174 the found ULTs (ultDrops.js). TESTERS ONLY until Justin has played it: set ULT_DROPS to true to open it to everybody.
const ULT_DROPS = TESTER;
// The one you carry, for a fight that has a level (never prologues, Level 5 or free modes).
const foundUlt = (id) => (ULT_DROPS && FIGHTS[id] && ex.save.ult ? { player: ex.save.ult } : null);
const beaten = (id) => ex.save.cleared(id) || ex.save.seen('xp-' + id);
function grantOwed() { return ULT_DROPS && ex ? owedDrops(ex.save.ults, beaten, ex.save.level).filter((id) => ex.save.addUlt(id)) : []; }
function paintDrops(w, id) {
  if (!ULT_DROPS || !FIGHTS[id] || match.solo || w !== 'player') { passiveUI.drops(null); return; }
  const city = cityOfFight(id), own = ex.save.ults, r = rollDrops({ fight: id, rounds: state.turnNumber, ink: inkGot.length > 0 }, own, ex.save.dryOf(city));
  if (r.dry !== null) ex.save.setDry(city, r.dry);
  const got = [...r.got.filter((q) => ex.save.addUlt(q)), ...grantOwed()], c = cityDrop(id);
  for (const q of got) logLine('★ New ULT: <b>' + DROPS[q].ult.name + '</b>.', 'p');
  passiveUI.drops(got, !got.includes(c) && c && !ex.save.ults.includes(c) ? c : null);
}
function paintPassive(w, id, first) {
  const f = FIGHTS[id], help = w === 'player' ? null : syncHelp();
  if (!f) { const r = w === 'player' ? payPrologue(id) : null; passiveUI.result(r && r.after > r.before ? r : null, '', help); return; }
  if (w === 'player') { ex.save.setCharm(null); passiveUI.result(!f.once || first ? ex.save.addXp(f.xp) : null); return; }
  passiveUI.result(null, f.once ? 'This is a level ' + f.lv + ' fight' + (ex.save.level > f.lv ? '. ' : ' and you are level ' + ex.save.level + '. ') + (ex.save.levelInfo.need ? 'Beat story packs, new or old, to level up and come back stronger.' : 'That is the top level: a different squad or ULT can turn it.') : '', help);
}

function finishGame() {
  if (prac()) { pracStandUp(); return; }   // v2.69 practice never ends, pays nothing and saves nothing
  if (storyEnding(runToken) || caughtEnding(runToken) || phaseEnding(runToken) || fallEnding(runToken)) return;
  busy = true; cancelAuto(); sel = insp = target = null; ringId = null; refreshUI();
  if (state.breakCamps && !!settings.camper !== camped(state, 'player')) { settings.camper = camped(state, 'player'); saveSettings(); }
  const w = state.winner, tk = runToken; catchInk(w === 'player'); const run = endRun(w === 'player' ? 'win' : w === 'enemy' ? 'loss' : 'draw'); shuffled += 1 + Math.floor(Math.random() * 2);
  keepFight();
  setTimeout(() => {
    if (tk !== runToken) return;
    forgetFight();   // from here on it is paid and recorded, so it can't be finished twice
    const res = $('result'); res.classList.remove('hidden', 'win', 'lose');
    const mine = livingUnits(state, 'player').length, all = state.units.filter((u) => u.team === 'player' && !isProp(u)).length;
    col.result(run, inkGot); res.classList.toggle('quick', isQuick());
    const stage = match.mode === 'ladder' ? STAGES[match.stage] : null;
    const cmdBefore = COMMANDER_IDS.filter((id) => profile.isCommanderEarned(id));
    const humansBefore = NEW_UNITS().filter((id) => profile.earned(id));
    // v2.62: the commander who led earns XP, once per fight
    const xpGain = !xpGiven && state.cmd && state.cmd.player ? profile.addXp(match.mode === 'mission' && mission ? mission.base : state.cmd.player, w === 'player' ? 'win' : w === 'enemy' ? 'loss' : 'draw') : null;
    xpGiven = true; cu.paintResult($('resultXp'), xpGain);
    const firstClear = showReward(w);
    const newCmds = COMMANDER_IDS.filter((id) => profile.isCommanderEarned(id) && !cmdBefore.includes(id));
    let rvBox = $('resultRival');
    if (!rvBox) { rvBox = document.createElement('div'); rvBox.id = 'resultRival'; $('resultTitle').after(rvBox); }
    const ranked = match.mode === 'ranked' ? match.foe : null; paintRankResult(ranked ? settleRanked(w === 'player' ? 'win' : w === 'enemy' ? 'loss' : 'draw') : null);
    const rv = stage ? rivalOf(match.stage) : ranked && ranked.rival >= 0 ? rivalOf(ranked.rival) : null;
    const bv = match.mode === 'wild' && wildEnc && wildEnc.boss ? bossView(wildEnc.rival) : null;
    const qv = rv || bv;
    rvBox.innerHTML = qv && w === 'player' ? rivalQuoteHTML(qv, qv.defeatLine) : qv && w === 'enemy' ? rivalQuoteHTML(qv, qv.victoryLine) : '';
    { const d = match.mode === 'daily' ? match.day : null, met = !!d && goalMet(d.goal, state), r = d && dailyResult(state, met); dailyUI.result(d && { n: d.n, r, first: settleDaily(r) }); paintBonus(d ? d.goal : match.goal, !match.free); }
    const nxt = stage && w === 'player' ? nextStage(match.stage) : null;
    const wild = match.mode === 'wild' ? wildEnc : null, story = match.mode === 'mission' && mission ? STORY_BATTLES[match.fight] : null;
    if (!wild && !story) { passiveUI.result(null); passiveUI.drops(null); }
    if (story) {
      paintPassive(w, story.id, w === 'player' && !match.solo && !!FIGHTS[story.id] && ex.save.see('xp-' + story.id)); paintDrops(w, story.id);
      if (w === 'player') { if (!match.solo) { mission.set('won:' + story.id); if (state.units.some((u) => u.freed)) mission.set('freed'); } res.classList.add('win'); sfx.win(); $('resultTitle').textContent = story.winTitle || 'STILL STANDING'; $('resultText').textContent = state.goal && (state.winReason === 'goal' || state.goal.kind === 'beat' || state.goal.kind === 'guard') || !state.goal ? story.win || 'You did it.' : 'Nobody is left to stop you.'; }
      else { res.classList.add('lose'); sfx.lose(); $('resultTitle').textContent = 'NOT LIKE THIS'; $('resultText').textContent = state.winReason === 'escort' && story.lose ? story.lose : state.winReason === 'escort' ? CONFIG.monsters[state.goal.who].name + ' didn\'t make it. Try again.' : 'The story doesn\'t end here. Try again, maybe with another squad.'; }
    } else if (wild) {
      const r = ex.battleResult(wild, w === 'player'); paintPassive(w, wild.id, r.first); paintDrops(w, wild.id);
      const into = ex.zone.scatter || (ex.zone.id === 'khemet' ? 'the sand' : 'the snow'), who = wild.boss ? wild.name.split(',')[0] : 'The ' + wild.name;
      if (w === 'player') { res.classList.add('win'); sfx.win(); $('resultTitle').textContent = wild.boss ? 'BOSS DEFEATED' : 'ENCOUNTER CLEARED'; $('resultText').textContent = (wild.boss ? (wild.winText || who + ' falls. The Seal of Khemet is broken.') : who + ' scatters into ' + into + '.') + (r.gold ? ' +' + r.gold + ' GOLD.' : '') + (r.recruit ? ' ⚙ RECRUITED: ' + CONFIG.monsters[r.recruit].name + ' joins your roster — add them to your Story team in Edit Team!' : ''); }
      else { res.classList.add('lose'); sfx.lose(); $('resultTitle').textContent = 'DRIVEN BACK'; $('resultText').textContent = who + (wild.boss ? (wild.cmd ? ' still runs this city.' : ' still holds the seal.') : ' is still out there.') + ' Regroup and try again.'; }
    } else if (w === 'player') {
      res.classList.add('win'); sfx.win();
      if (stage) {
        const last = nxt === null;
        $('resultTitle').textContent = last ? 'LADDER CHAMPION' : 'STAGE CLEARED';
        $('resultText').textContent = (state.winReason === 'wipeout' ? 'Every enemy monster has fallen. ' : '') + (last ? 'The Coliseum Champion has fallen. You rule the ladder — replay any stage you like.' + (firstClear ? profile.demoLocked('solarion') ? '' : ' ☀ Solarion can now join your Story team.' : '') : stage.name + ' falls.' + (firstClear ? ' Stage ' + (match.stage + 2) + ' unlocked: ' + STAGES[nxt].name + '.' : ''));
      } else {
        $('resultTitle').textContent = 'VICTORY';
        $('resultText').textContent = state.winReason === 'objective' ? winModeOf(state).wonText : state.winReason === 'limit' ? 'Turn limit reached — you held the stronger position.' : state.winReason === 'wipeout' ? 'Every enemy monster has fallen. The coliseum is yours.' : 'The enemy Symbol has been destroyed. The coliseum is yours.';
      }
    } else if (w === 'enemy') {
      res.classList.add('lose'); sfx.lose();
      $('resultTitle').textContent = 'DEFEAT';
      $('resultText').textContent = state.winReason === 'objective' ? winModeOf(state).lostText : state.winReason === 'limit' ? 'Turn limit reached — the enemy held the stronger position.' : state.winReason === 'wipeout' ? 'All of your monsters have fallen. Regroup and try again.' : stage ? stage.name + ' holds the coliseum. Adjust your team and try again.' : 'Your Symbol has fallen. Regroup and challenge the coliseum again.';
    } else { $('resultTitle').textContent = 'DRAW'; $('resultText').textContent = 'Neither side could break through.'; }
    blog.add($('resultTitle').textContent + '. ' + $('resultText').textContent, w === 'player' ? 'p' : w === 'enemy' ? 'e' : '', 'ko');
    if (xpGain && xpGain.gain) blog.add('<b>' + COMMANDERS[xpGain.id].name + '</b> earns ' + xpGain.gain + ' XP' + (xpGain.after > xpGain.before ? ' and reaches level ' + xpGain.after : '') + '.', 'p');
    const newHumans = wild || story ? [] : NEW_UNITS().filter((id) => profile.earned(id) && !humansBefore.includes(id));
    // v2.86: a ladder stage's prize is its rival's picture; it also brings people into Story mode (everyone is open elsewhere).
    if (firstClear && rv) $('resultText').textContent += ' 🖼 NEW PICTURE: ' + rv.name + ' — wear it in PROFILE.';
    const joins = [...newCmds.map((id) => COMMANDERS[id].name), ...newHumans.map((id) => CONFIG.monsters[id].name)];
    if (joins.length) $('resultText').textContent += ' ★ JOINS YOU IN STORY MODE: ' + joins.join(', ') + '.';
    $('btnNext').classList.toggle('hidden', nxt === null); paintRetry(w);
    $('btnAgain').textContent = story ? (w !== 'player' ? 'TRY AGAIN' : match.solo ? 'FIGHT AGAIN' : 'CONTINUE') : wild ? 'BACK TO ' + ex.zone.short : stage ? 'REPLAY STAGE ' + (match.stage + 1) : ranked ? 'NEXT FIGHT · ' + (atGate(profile.rank) ? 'RANK-UP' : KINDS[kindFor(profile.rank)].size + 'v' + KINDS[kindFor(profile.rank)].size) : match.mode === 'daily' ? 'PLAY IT AGAIN' : 'PLAY AGAIN';
    $('resultStats').textContent = story ? story.arenaName + ' · Turn ' + state.turnNumber : wild ? (wild.boss ? 'Boss fight · ' : 'Wild encounter · ') + ex.zone.name + ' · Turn ' + state.turnNumber + ' · ' + mine + ' of ' + all + ' units standing' : stage
      ? 'Stage ' + stage.id + ' · ' + stage.name + ' · Turn ' + state.turnNumber + ' · ' + mine + ' of ' + all + ' units standing'
      : 'Turn ' + state.turnNumber + ' · ' + mine + ' of ' + all + ' units standing · ' + (ranked ? 'RANKED' : settings.difficulty.toUpperCase()) + ' · ' + arenaOf(state.arena).name.toUpperCase();
    if (isQuick()) { $('resultStats').textContent = 'KOs ' + state.win.score.player + ' : ' + state.win.score.enemy + ' · Turn ' + state.turnNumber + (wild ? ' · ' + ex.zone.short : ''); if (!wild && w === 'player') $('resultTitle').textContent = 'QUOTA MADE'; }
    holdResult();
  }, isQuick() ? 650 : 1100);
}

/* ------------------------------ player actions ------------------------------ */
const undoMarks = new WeakMap();   // where the battle log stood before each undoable move
async function playerMove(unit, x, z) {
  const snap = cloneState(state), tk = runToken;
  const ev = performMove(state, unit, x, z);
  if (!ev) { sfx.error(); return; }
  undoStack.push(snap); undoMarks.set(snap, blog.mark()); logNote(moveLine(ev), 'p'); busy = true; { const v = views.get(unit.id); if (v) v.walk = true; } refreshUI();
  coach.note('move');
  if (ev.react) undoStack = [];   // v2.240 a shot was fired: no way back
  await animateMove(ev);
  if (tk !== runToken) return;
  if (ev.react && !unit.alive) { if (sel === unit.id) sel = ringId = null; if (insp === unit.id) insp = null; }
  if (state.winner) { finishGame(); return; }   // v2.64 a mission goal can be reached by walking
  busy = false; refreshUI(); checkAutoEnd();
}

// v2.157 ⚙ Timing (timing.js). Whoever keeps missing on Standard hears about the setting once (new players after the first miss).
const timingForced = () => !!(forcedTiming.aim || forcedTiming.parry);
setTiming(settings.timing); setCueSound(() => sfx.tick());
let missed = 0;
function tooFast() {
  if (settings.timing !== 'standard' || settings.timeTip || ++missed < (campaign.hintsOn ? 1 : 3)) return;
  settings.timeTip = 1; saveSettings(); logLine('Too fast? ⚙ <b>Timing</b> gives you more time, or taps for you.', 'p');
}
async function playerAttack(attackerId, defenderId) {
  const at = U(attackerId), df = U(defenderId), tk = runToken;
  let timing = {};
  // Dev mode: a forced DEV SHOT style plays on EVERY player attack (melee too) so it can be tried with any team.
  const devTry = DEV && SHOT_STYLES[settings.devShot];
  if (at && df && (cfgOf(at).unitClass === 'ranger' || devTry) && canAttack(state, at, df)) {
    busy = true; refreshUI();
    const am = cfgOf(at).aim || { acc: 0.6, miss: 1 };
    // Shot style: the monster's own (shots.js), or the DEV SHOT override in dev mode.
    const ac = cfgOf(at), dc = cfgOf(df);
    const style = DEV && SHOT_STYLES[settings.devShot] ? settings.devShot : shotStyle(ac);
    const plan = shotPlan(style, ac.atk, dc.def, am.acc, dice());
    const sub = (SHOT_STYLES[style].tough ? 'DEF ' + dc.def + ' vs ATK ' + ac.atk + ' · ' : '') + aimSub(ac);
    if (settings.timing === 'auto' && !devTry && !timingForced()) timing = { aim: 'green' };
    else { timing = { aim: await SHOTS[style](plan, sub) }; if (timing.aim === 'miss') tooFast(); }
    if (tk !== runToken) return;
    busy = false;
  }
  coach.note('attack');
  const evs = performAttack(state, at, df, dice(), timing);
  if (!evs) { sfx.error(); return; }
  undoStack = []; target = null; busy = true; refreshUI();
  focusOn([at, df], 0.148);
  for (const ev of evs) {
    await playAttack(ev);
    if (tk !== runToken) return;
    if (!ev.of || ev.last) logLine(attackLine(ev), U(ev.attackerId).team === 'player' ? 'p' : 'e');
    if (ev.slip) rio.slip(ev, fx);
  }
  await playDive(diveIfHurt(state)); if (tk !== runToken) return;
  if (!await playPhase(phaseShift(state))) return;
  focusGoal.set(0, 0, 0);
  if (state.winner) { finishGame(); return; }
  busy = false;
  if (!U(sel) || !U(sel).alive) { sel = null; ringId = null; }
  if (insp && U(insp) && !U(insp).alive) insp = sel;
  refreshUI(); checkAutoEnd();
}

function undo() {
  if (!playerCanAct() || !undoStack.length) return;
  state = undoStack.pop(); if (undoMarks.has(state)) blog.rewind(undoMarks.get(state)); sfx.undo(); cancelAuto(); target = null; aim = aimPick = null;
  syncViews(); if (state.tell) syncGoal();   // an undone step also takes back a purple that moved along
  if (sel && !(U(sel) && U(sel).alive)) sel = null;
  refreshUI();
}

/* ------------------------------ placement + subs ------------------------------ */
// Justin 2026-12-25: choose where your capsules start inside your commander's safe zone, and swap people from the bench there
// during the fight. Rules and numbers: safeZone.js, screens: subsUI.js. Skirmish: on trial, testers only, switches in the menu. Ranked: subs for everybody, no placement.
const homesOk = () => TESTER && settings.mode === 'skirmish' && settings.win !== 'quick' && !window.__e2eNoSubs;
const subCost = () => (homesOk() ? (settings.subs === 0 ? 0 : SAFE.cost) : 0);   // 0 = no subs
const placeOn = () => homesOk() && settings.place !== false;
const zoneWalks = () => settings.homeWalk !== false;   // the zone follows the commander, or stays where the base started
const homeGroup = new THREE.Group(); scene.add(homeGroup);
// The edge of each safe zone as a thin line on the ground, yours blue and theirs red. Without subs only while you place people.
let homeKey = '';
const homeNow = () => (state.home ? ['player', 'enemy'].map((t) => { const c = placing ? state.home[t] : zoneAt(state, t); return c ? c.x + ',' + c.z + ',' + (c.reach || 0) : ''; }).join('|') : '');
// A walking zone: the line is drawn anew once the walk is over (and after an undo). Called from refreshUI.
function syncHomes() { if (homeGroup.children.length && !busy && homeNow() !== homeKey) drawHomes(); }
function drawHomes() {
  homeKey = state ? homeNow() : ''; const inside = placing ? inStartZone : inZoneTile;
  for (const m of homeGroup.children) { m.geometry.dispose(); m.material.dispose(); } homeGroup.clear();
  if (!started || !state.home || !(placing || benchOf(state, 'player').length || benchOf(state, 'enemy').length)) return;
  for (const team of ['player', 'enemy']) {
    const pos = [], h = TS / 2, w = 0.045;
    for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
      if (!inside(state, team, x, z) || terrainAt(state, x, z) === 'Void') continue;
      const p = world(x, z), y = p.y + 0.085;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (inBounds(x + dx, z + dz) && inside(state, team, x + dx, z + dz)) continue;
        const cx = p.x + dx * h, cz = p.z + dz * h, ax = dx ? w : h + w, az = dx ? h + w : w;
        const a = [cx - ax, y, cz - az], b = [cx + ax, y, cz - az], c = [cx + ax, y, cz + az], d = [cx - ax, y, cz + az];
        pos.push(...a, ...c, ...b, ...a, ...d, ...c);
      }
    }
    if (!pos.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: team === 'player' ? 0x54b8ff : 0xff5a4a, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
    m.renderOrder = 2; homeGroup.add(m);
  }
}
const fielding = (s, team) => [...s.units.filter((u) => u.team === team).map((u) => u.type), ...(s.field && s.field[team] ? [s.field[team].advisor] : [])];
// Your bench: whoever you picked last, minus anybody who plays already; empty seats go to the next free character.
function myBench(taken, n) {
  const free = ROSTER.filter((t) => benchable(t, taken) && profile.isUnlocked(t)), out = (settings.bench || []).filter((t) => free.includes(t)).slice(0, n);
  for (const t of free) { if (out.length >= n) break; if (!out.includes(t) && !CONFIG.monsters[t].roster) out.push(t); }
  return out;
}
// Ranked (v2.250, Justin: "implement the sub system for ranked"): subs in every fight, for everybody. The bench is picked on the pre-game
// page and nobody is placed by hand, so the next fight stays one tap away.
const rankBench = () => (window.__e2eNoSubs ? [] : myBench(myTeam(), benchSize(squadN())));
const benchCards = (taken, on) => ROSTER.filter((t) => benchable(t, taken) && profile.isUnlocked(t)).map((t) => { const c = CONFIG.monsters[t]; return { type: t, name: c.name, pic: tilePic(t) || monsterThumb(t, 'player', 128), sub: c.hp + ' HP · ' + c.atk + ' ATK', far: 'range ' + c.range, on: on === t }; });
// Somebody takes seat i; whoever sat elsewhere on the bench changes seats. Returns the new bench.
function seatOn(list, i, type) {
  const j = list.indexOf(type); if (j >= 0) [list[i], list[j]] = [list[j], list[i]]; else list[i] = type;
  settings.bench = [...list, ...(settings.bench || []).filter((t) => !list.includes(t))].slice(0, 3); saveSettings(); sfx.select(); return list;
}
// createState, then once more with the benches (who is on the field decides who can sit there); same seed, same fight.
function withHomes(setup, squad) {
  const n = subCost() ? benchSize(squad) : 0; setup.subs = { cost: subCost(), walk: zoneWalks(), bench: {} };
  if (n) { const s = createState(setup); setup.subs.bench = { player: myBench(fielding(s, 'player'), n), enemy: randomBench(fielding(s, 'enemy'), n) }; }
  const s = createState(setup); if (placeOn()) autoPlace(s, 'enemy');
  return s;
}
function openPlacing(setup, begin) {
  if (!placeOn() && !benchOf(state, 'player').length) { begin(); return; }
  const from = {}; for (const u of state.units) from[u.id] = { x: u.x, z: u.z };
  placing = { move: placeOn(), pick: null, from, note: '', setup, begin };
  myLazyArt(benchOf(state, 'player').map((u) => u.type)).then(() => { if (placing) refreshUI(); });
  placeNews(); drawHomes(); camPts = { list: zoneList(), cap: 1, bias: 0 }; camGo = null; fitCamera(true); refreshUI();
}
const zoneList = () => state.board.flatMap((row, z) => row.map((_, x) => ({ x, z }))).filter((t) => inStartZone(state, 'player', t.x, t.z));
const person = (u) => ({ name: nm(u), pic: tilePic(u.type) || monsterThumb(u.type, u.team, 96) });
function placeNews() {
  subsUI.place(placing && { move: placing.move, note: placing.note, picked: placing.pick ? nm(U(placing.pick)) : null, bench: benchOf(state, 'player').map(person), foe: benchOf(state, 'enemy').map(person) });
}
// Called from refreshUI while you place people: your zone, or the tiles the picked one may start on.
function placeOverlays(map) {
  const u = U(placing.pick);
  if (placing.move && !u) for (const t of zoneList()) if (Number.isFinite(CONFIG.terrain[terrainAt(state, t.x, t.z)].move)) map.set(key(t.x, t.z), 'move');
  if (u) { for (const t of placeTiles(state, u)) for (const q of tilesOf(u, t.x, t.z)) map.set(key(q.x, q.z), 'ability'); for (const q of tilesOf(u)) map.set(key(q.x, q.z), 'abilityPick'); }
  placeNews();
}
function placePick(u) { placing.pick = u ? u.id : null; placing.note = ''; ringId = placing.pick; ringColor = 0xffe08a; (u ? sfx.select : sfx.deselect)(); refreshUI(); }
function placeDrop() { if (placing.pick) placePick(null); }
function placeTap(hit) {
  if (!placing.move || !hit) { if (placing.pick) placePick(null); return; }
  const o = hit.unitId ? U(hit.unitId) : seenAt(hit.x, hit.z), u = U(placing.pick), t = o || hit;
  const mine = o && o.team === 'player' && canPlace(o) ? o : null;
  if (!u || o === u) { if (o === u && u) placePick(null); else if (mine) placePick(mine); else if (o && o.team === 'player') { placing.note = nm(o) + ' stays at the base.'; sfx.error(); refreshUI(); } return; }
  // a two-tile piece lands so that it covers the tapped tile
  const spots = isGiant(u) && !o ? tilesOf(u, 0, 0).map((q) => ({ x: t.x - q.x, z: t.z - q.z })) : [{ x: t.x, z: t.z }];
  if (!spots.some((q) => place(state, u, q.x, q.z))) {
    if (mine) { placePick(mine); return; }
    placing.note = nm(u) + ' can\'t start there. Pick a gold tile.'; sfx.error(); refreshUI(); return;
  }
  sfx.boot(0.7); syncViews(); const p = uPos(u).clone(); p.y += 0.1; fx.ring(p, 0x7fd0ff, { max: 1.1, life: 0.4 }); placePick(null);
}
function placeReset() { if (!placing.move) return; for (const u of state.units) if (u.team === 'player') Object.assign(u, placing.from[u.id]); syncViews(); sfx.undo(); placing.pick = null; placing.note = ''; ringId = null; refreshUI(); }
function placeStart() {
  if (!placing || menuOpen) return;
  unlock(); const go = placing.begin; placing = null; ringId = null; subsUI.place(null); drawHomes();
  camPts = camGo = null; camKey = ''; userMoved = false; fitCamera(true); refreshUI(); go();
}
function openSeat(i) {
  if (!placing || !benchOf(state, 'player').length) return;
  const bench = benchOf(state, 'player').map((u) => u.type), taken = fielding(state, 'player'); sfx.select();
  subsUI.openPicker(i, benchCards(taken, bench[i]));
}
function takeSeat(i, type) {
  if (pre && pre.isOpen) { seatOn(rankBench(), i, type); myLazyArt([type]); pre.paint(); return; }
  if (!placing) return;
  const list = seatOn(benchOf(state, 'player').map((u) => u.type), i, type);
  placing.setup.subs.bench.player = list; state.bench.player = createState(placing.setup).bench.player;
  myLazyArt([type]).then(() => { if (placing) refreshUI(); }); refreshUI();
}
// The SUB button: there while the picked piece stands in your zone and the bench has somebody for it.
const SUB_OFF = { ap: () => 'NEED ' + state.subs.cost, used: () => 'USED' };
function syncSub(u) {
  const why = u ? subBlocked(state, u) : 'off', off = SUB_OFF[why], show = !!u && !aim && !ultMode && (!why || !!off) && (!!off || subOptions(state, u).length > 0);
  if (!show || why || subFor !== u.id) subFor = null;
  subsUI.sub(!show ? null : { cost: state.subs.cost, off: off ? off() : null, open: !!subFor, name: nm(u), share: Math.max(1, Math.round(100 * u.hp / u.maxHp)),
    rows: subFor ? subOptions(state, u).map((b) => { const c = cfgOf(b); return { id: b.id, ...person(b), sub: c.atk + ' ATK · ' + c.def + ' DEF · range ' + c.range, hp: subHp(u, b), max: b.maxHp }; }) : [] });
  subsUI.canSub = () => show && !why;
}
let subFor = null;   // the piece whose sub list is open
function toggleSub() { subFor = subFor ? null : sel; pendMove = null; target = null; if (cu && cu.isOpen()) cu.close(); (subFor ? sfx.select : sfx.deselect)(); refreshUI(); }
async function playerSub(inId) {
  const u = U(sel), snap = cloneState(state), tk = runToken; if (!playerCanAct() || !u) return;
  const ev = performSub(state, u, inId); if (!ev) { sfx.error(); return; }
  undoStack.push(snap); undoMarks.set(snap, blog.mark()); subFor = null; busy = true; sel = insp = target = ringId = null; refreshUI();
  await playSub(ev); if (tk !== runToken) return;
  busy = false; refreshUI(); checkAutoEnd();
}
// The old one goes back into the capsule, the new one comes out on the same tile.
async function playSub(ev) {
  const tk = runToken, u = U(ev.unitId), old = views.get(ev.outId), p = uPos(u), col = ev.team === 'player' ? 0x7fe0ff : 0xff8a7a, mid = p.clone(); mid.y += 0.7;
  logLine((ev.team === 'player' ? 'SUB: <b>' : 'ENEMY SUB: <b>') + CONFIG.monsters[ev.outType].name + '</b> out, <b>' + nm(u) + '</b> in with ' + ev.hp + ' HP. They can act next turn.', ev.team === 'player' ? 'p' : 'e');
  sfx.swoosh(); if (old) { old.hp.sprite.visible = false; await tween(240, (k) => old.root.scale.setScalar(Math.max(0.02, 1 - ease.out(k)))); }
  if (tk !== runToken) return;
  dropView(ev.outId); const v = createView(u); v.facing = initialFacing(u); v.root.rotation.y = v.facing; v.root.position.copy(p); v.frac = v.shown = v.ghost = u.hp / u.maxHp; v.dirty = true;
  sfx.boot(1); fx.ring(p, col, { max: 1.6, life: 0.5 }); fx.burst(mid, col, { count: 18 });
  await tween(260, (k) => v.root.scale.setScalar(Math.max(0.02, ease.out(k)))); if (tk !== runToken) return;
  v.root.scale.setScalar(1); const top = p.clone(); top.y += 1.9; fx.text('SUB IN', top, { color: ev.team === 'player' ? '#9fe8ff' : '#ffb0a4', size: 0.8 });
  await sleep(320);
}
const subsUI = createSubsUI({ sfx, onReset: () => placeReset(), onStart: () => placeStart(), onSeat: openSeat, onPick: takeSeat, onSubBtn: toggleSub, onSub: playerSub });
subsUI.canSub = () => false;

/* ------------------------------ ULT aiming by portrait ------------------------------ */
// v2.209 (Justin: the text box covered the people underneath in the bird's-eye view). While a ULT, a dome or Therma's shield is
// aimed the panel is one slim bar with everybody it can go on: tap a face and it lands on them, the view slides there. The board
// still works too. LB / RB, the arrows and Tab walk through the same list.
let skyFocus = null, aimedAt = null;   // the spot the view moves to / whose face was tapped last
function aimPlan() {
  const seen = (l) => l.filter((u) => u && u.alive && !isProp(u) && !unseen(u)), has = (tiles) => seen(livingUnits(state)).filter((u) => tilesOf(u).some((q) => tiles.some((t) => t.x === q.x && t.z === q.z)));
  const foes = seen(livingUnits(state, 'enemy')), mine = seen(livingUnits(state, 'player')), out = [];
  // The best of several spots for one person: right on them first, then whoever else it catches.
  const best = (u, spots, caught) => { let b = null; for (const [i, t] of spots.entries()) { const c = caught(t); if (c.includes(u) && (!b || (t.even && c.length > b.got.length))) b = { u, at: t, got: c, i }; } if (b) out.push(b); };
  const near = (u, n) => { const l = []; for (let z = u.z - n; z <= u.z + n; z++) for (let x = u.x - n; x <= u.x + n; x++) if (x >= 0 && z >= 0 && x < SIZE && z < SIZE) l.push({ x, z, o: Math.abs(x - u.x) + Math.abs(z - u.z) }); return l.sort((a, b) => a.o - b.o); };
  if (ultMode === 'unit') for (const t of ultTargets(state, 'player')) { const u = U(t.unitId); if (!unseen(u)) out.push({ u, at: { x: u.x, z: u.z }, got: [u] }); }
  if (ultMode === 'row') for (const u of foes) best(u, [{ x: u.x, z: u.z }], (t) => sandsVictims(state, 'player', t.z));
  if (ultMode === 'mtile') {
    const pu = U(cu.unit()), m = pu && monsterUltOf(pu.type), ok = pu ? mUltTargets(state, pu) : [];
    if (m) for (const u of m.play === 'rewrite' ? [...foes, ...mine] : foes) best(u, near(u, m.radius || 1).filter((t) => ok.some((q) => q.x === t.x && q.z === t.z)).map((t) => ({ ...t, even: m.play === 'slam' })), (t) => { if (!atOnce(pu.type)) return has(mUltArea(state, pu, t.x, t.z)).filter((o) => o.team === 'enemy'); const c = heroCaught(state, pu, t.x, t.z); return seen([...c.foes, ...c.own]); });
  }
  if (ultMode === 'area' && ultDef(state, 'player').id !== 'quotaDome') {
    const a = cu.area(), n = ultDef(state, 'player').size || a.size;
    for (const u of [...foes, ...mine]) best(u, n % 2 ? [{ x: u.x, z: u.z }] : near(u, 1).filter((t) => t.x <= u.x && t.z <= u.z).map((t) => ({ ...t, even: true })), (t) => ultAreaVictims(state, 'player', { ...a, x: t.x, z: t.z }));
  } else if (ultMode === 'area' || ultMode === 'dome') {
    const k = ultMode === 'dome' ? cu.dome() : 'quotaDome';
    for (const u of [...foes, ...mine]) best(u, near(u, 1).filter((t) => !domeBlocked(state, 'player', k, t.x, t.z, k === 'quotaDome')), (t) => has(domeTiles(domeSpot(SIZE, t.x, t.z))));
  }
  if (ultMode === 'shield') { const n = shieldSize(cu.shield()).n, ok = (u) => u.team === 'player' && !cfgOf(u).isSymbol && !u.cmd; for (const u of mine.filter(ok)) best(u, near(u, n === 2 ? 1 : 0).map((t) => ({ ...t, even: n === 2 })), (t) => has(shieldTiles(SIZE, n, t.x, t.z)).filter(ok)); }
  return out.sort((a, b) => b.got.length - a.got.length || (a.u.team === 'player') - (b.u.team === 'player') || a.u.hp - b.u.hp);
}
function aimTargets() {
  if (!ultMode || !cu) return [];
  if (deadUlt()) return risingNow(state, deadUlt()).map((r) => U(r.id)).map((f) => ({ id: f.id, name: nm(f), team: 'player', img: unitThumb(f, 96), hp: isBones(f) ? 100 : 50, n: 1, on: true }));   // whoever comes back
  const a = cu.area(), t = cu.tile(), now = ultMode === 'unit' ? cu.unit() : null, spot = ultMode === 'row' ? cu.row() : ultMode === 'mtile' ? t && key(t.x, t.z) : a && a.x != null ? key(a.x, a.z) : null;
  const list = aimPlan(), cur = list.find((p) => p.u.id === aimedAt && (ultMode === 'row' ? p.at.z : key(p.at.x, p.at.z)) === spot);
  return list.map((p) => ({ id: p.u.id, name: nm(p.u), team: p.u.team, img: unitThumb(p.u, 96), hp: Math.max(4, Math.round(100 * p.u.hp / p.u.maxHp)), n: p.got.length, on: ultMode === 'unit' ? p.u.id === now : cur === p }));
}
function aimAt(id) {
  const p = ultMode && playerCanAct() && aimPlan().find((q) => q.u.id === id); if (!p) return false;
  aimedAt = id; skyFocus = { x: p.u.x, z: p.u.z }; skyAt = 0;
  if (sky.on && sky.zoom > 1.02) { const w = world(p.u.x, p.u.z), g = sky.want; sky.slide(w.x - g.x, w.z - g.z); }
  gpCur.x = p.at.x; gpCur.z = p.at.z;
  if (ultMode === 'unit') cu.setUnit(id); else if (ultMode === 'row') cu.setRow(p.at.z); else if (ultMode === 'mtile') cu.setTile({ x: p.at.x, z: p.at.z }); else cu.setArea(p.at.x, p.at.z);
  return true;
}
function stepTarget(step) { const l = aimPlan(), i = l.findIndex((p) => p.u.id === aimedAt); if (!l.length) return false; return aimAt(l[i < 0 ? (step > 0 ? 0 : l.length - 1) : (i + step + l.length) % l.length].u.id); }

/* ------------------------------ TEAM jump menu ------------------------------ */
// v2.28 (Justin: "easiest way to shuffle between your pieces without seeing them, especially in first person";
// a quick pop-up is fine). One round TEAM button (right side, mirrors the ULT button) opens a strip of portraits:
// your monsters (tap = select it, the camera jumps there) and the enemies (tap = lock the camera on it).
// Works in both cameras. Arrow keys (pcControls.js): ◀ ▶ your monsters, ▲ ▼ enemies.
function jumpList(team) { return state.units.filter((u) => u.alive && u.team === team && views.has(u.id) && !isProp(u) && !(team === 'player' && cfgOf(u).isSymbol)); }
function jumpTo(u) {
  if (!u || !u.alive || !started || menuOpen || state.winner) return;
  if (u.team === 'player' && playerCanAct()) select(u.id); else if (u.team === 'player' && busy && state.turn === 'player') { holdTap({ unitId: u.id }); return; }
  else { if (aim) aim = aimPick = null; sel = null; target = null; insp = u.id; ringId = null; sfx.select(); refreshUI(); lockId = u.id; }
  const p = views.get(u.id).root.position; focusGoal.set(p.x * 0.65, 0, p.z * 0.65); if (u.id !== sel) camLook([u]);
}
function jump(team, step) {
  if (!started || menuOpen || state.winner || (ex && ex.active)) return;
  if (ultMode) { stepTarget(step); return; }
  if (aim && quickStep(step)) return;
  let list = jumpList(team); if (!list.length) return;
  if (team === 'player' && playerCanAct()) { const ready = list.filter((u) => u.id === sel || canStillAct(state, u)); if (ready.some((u) => u.id !== sel)) list = ready; }   // v2.158 pieces that are finished are skipped
  const cur = team === 'player' ? (sel || lockId) : (lockId || insp);
  let i = list.findIndex((u) => u.id === cur);
  i = i < 0 ? (step > 0 ? 0 : list.length - 1) : (i + step + list.length) % list.length;
  jumpTo(list[i]);
}
// v2.158 the picked piece has nothing left: who comes next in line? (the hint turns into a button)
function nextReady(s) {
  if (!s || s.team !== 'player' || aim || ultMode || target || pendMove || canStillAct(state, s)) return null;
  const list = jumpList('player'), i = list.findIndex((u) => u.id === s.id);
  for (let k = 1; k <= list.length; k++) { const u = list[(i + k + list.length) % list.length]; if (u.id !== s.id && canStillAct(state, u)) return u; }
  return null;
}
$('hint').addEventListener('click', () => { const u = $('hint').classList.contains('next') && playerCanAct() && nextReady(U(sel)); if (u) jumpTo(u); });
let jumpOpen = false;
(function buildJump() {
  const st = document.createElement('style');
  st.textContent = '#jumpBtn{position:fixed;right:calc(10px + var(--sar,0px));bottom:calc(var(--ultB,96px));z-index:7;width:56px;height:56px;padding:0;border-radius:50%;border:1.5px solid #58baff;background:#0c1626e6;color:#cfe3ff;font:900 11px system-ui,-apple-system,sans-serif;letter-spacing:.08em;touch-action:manipulation;box-shadow:0 4px 14px #0008}' +
    '#jumpBtn.on{background:#1d4f86;color:#fff}' +
    '#jumpBar{position:fixed;left:calc(8px + var(--sal,0px));right:calc(8px + var(--sar,0px));bottom:calc(var(--ultB,96px) + 64px);z-index:8;max-width:520px;margin-left:auto;padding:8px 10px 9px;border-radius:16px;background:#08111df2;border:1px solid #ffffff22;box-shadow:0 8px 28px #000a}' +
    '#jumpBar .jr{display:flex;gap:7px;overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:2px}#jumpBar .jr+.jl{margin-top:7px}' +
    '#jumpBar .jl{font:900 9.5px system-ui,sans-serif;letter-spacing:.12em;color:#8ea3c0;margin:0 0 4px 2px}' +
    '#jumpBar .jc{flex:none;width:62px;padding:4px 3px 5px;border-radius:11px;border:1.5px solid #ffffff1c;background:#122036;color:#e8f1ff;text-align:center;touch-action:manipulation;min-height:0}' +
    '#jumpBar .jb{display:flex;gap:10px;margin-top:7px}#jumpBar .jb>div{flex:1;min-width:0}#jumpBar .jc.wait{width:54px;opacity:.75;padding:2px 3px 3px}#jumpBar .jc.wait img{width:32px;height:32px}' +
    '#jumpBar .jc.e{background:#2a1420}#jumpBar .jc.cur{border-color:#ffe08a;box-shadow:0 0 10px #ffe08a66}' +
    '#jumpBar .jc img{display:block;width:44px;height:44px;margin:0 auto 2px;object-fit:contain;pointer-events:none}' +
    '#jumpBar .jc b{display:block;font-size:9.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none}' +
    '#jumpBar .jc s{display:block;height:4px;margin:3px 2px 0;border-radius:3px;background:#263348;overflow:hidden;text-decoration:none;pointer-events:none}#jumpBar .jc s i{display:block;height:100%;background:#4fd08f}#jumpBar .jc.e s i{background:#ff7f93}' +
    '@media (orientation:landscape) and (max-height:540px){#jumpBar{top:calc(56px + var(--sat,0px));bottom:auto;left:auto;right:calc(76px + var(--sar,0px));width:min(520px,62vw);padding:6px 8px 7px}#jumpBar .jc{width:56px}#jumpBar .jc img{width:38px;height:38px}}' +
    '#jumpBtn.hidden,#jumpBar.hidden,body.tmOn #jumpBtn,body.tmOn #jumpBar,body.exploring #jumpBtn,body.exploring #jumpBar{display:none}';
  document.head.appendChild(st);
  const btn = document.createElement('button'); btn.id = 'jumpBtn'; btn.className = 'hidden'; btn.textContent = 'TEAM'; btn.setAttribute('aria-label', 'Jump to a piece');
  const bar = document.createElement('div'); bar.id = 'jumpBar'; bar.className = 'hidden';
  document.body.append(btn, bar);
  btn.addEventListener('click', () => { unlock(); sfx.select(); setJump(!jumpOpen); });
  bar.addEventListener('click', (e) => { const c = e.target.closest('.jc'); if (!c) return; unlock(); jumpTo(U(c.dataset.id)); setJump(false); });
})();
function paintJump() {
  const cur = sel || lockId || insp, nameOf = (u) => cfgOf(u).name;
  const chip = (u) => '<button class="jc' + (u.team === 'enemy' ? ' e' : '') + (u.id === cur ? ' cur' : '') + '" data-id="' + u.id + '"' + (variantLook(u) ? ' style="border-color:' + VARIANTS[variantLook(u)].color + '"' : '') + '><img alt="" src="' + unitThumb(u, 96) + '"><b>' + (variantLook(u) ? '★ ' : '') + nm(u) + '</b><s><i style="width:' + Math.round(100 * u.hp / u.maxHp) + '%"></i></s></button>';
  const foes = state.units.filter((u) => u.alive && u.team === 'enemy' && views.has(u.id) && !isProp(u) && !cfgOf(u).isSymbol && !unseen(u));
  $('jumpBar').innerHTML = '<div class="jl">YOUR MONSTERS</div><div class="jr">' + jumpList('player').map(chip).join('') + '</div>' +
    (foes.length ? '<div class="jl">ENEMIES</div><div class="jr">' + foes.map(chip).join('') + '</div>' : '') +
    (state.bench ? '<div class="jb">' + ['player', 'enemy'].map((t) => (benchOf(state, t).length ? '<div><div class="jl">' + (t === 'player' ? 'YOUR BENCH' : 'THEIR BENCH') + '</div><div class="jr">' + benchOf(state, t).map((u) => chip(u).replace('class="jc', 'disabled class="jc wait')).join('') + '</div></div>' : '')).join('') + '</div>' : '');
}
function setJump(open) { jumpOpen = !!open; $('jumpBtn').classList.toggle('on', jumpOpen); if (jumpOpen) paintJump(); $('jumpBar').classList.toggle('hidden', !jumpOpen); }
const syncDpad = () => {
  const show = started && !menuOpen && !state.winner && !(ex && ex.active);
  $('jumpBtn').classList.toggle('hidden', !show);
  if (!show && jumpOpen) setJump(false); else if (jumpOpen) paintJump();
};

/* ------------------------------ input ------------------------------ */
const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
// v2.209 what a tap may use right now: the lit tiles (blue / gold), and whether a unit there is worth a tap.
const TAP_MOVE = ['move', 'special', 'movePick'], TAP_GOLD = ['ability', 'abilityPick'], anyTileMode = () => ultMode && ultMode !== 'unit' && ultMode !== 'mtile';
const litNow = () => (aim || ultMode || pracTool || (placing && placing.pick) ? TAP_GOLD : TAP_MOVE);
const litTile = (x, z, modes) => { const m = overlays.get(key(x, z)); return !!m && m.visible && modes.includes(m.userData.mode); };
const scrOf = (p, up = 0) => { tmpV.set(p.x, p.y + up, p.z).project(camera); return { x: (tmpV.x * 0.5 + 0.5) * innerWidth, y: (-tmpV.y * 0.5 + 0.5) * innerHeight }; };
// How far the finger is from a unit's body: from the nearest of its tiles, so a 2-slot character counts on both.
const offUnit = (u, cx, cy) => Math.min(...tilesOf(u).map((t) => { const p = scrOf(cfgOf(u).footprint ? world(t.x, t.z) : views.get(u.id).root.position, 0.6); return Math.hypot(p.x - cx, p.y - cy); }));
function groundAt() {
  const th = raycaster.intersectObjects(board.group.children.filter((o) => o.userData && (o.userData.type || o.userData.at)), false);
  if (th.length && th[0].object.userData.at) { const t = th[0].object.userData.at[th[0].instanceId]; return { x: t.x, z: t.z }; }
  return th.length ? { x: th[0].object.userData.x, z: th[0].object.userData.z } : null;
}
// raw = the piece under the finger whatever could be done there (press and hold, right click).
function pick(cx, cy, raw = false) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const seen = [...new Set(raycaster.intersectObjects(hitboxes, false).map((h) => h.object.userData.unitId))].map(U).filter((u) => u && u.alive && !unseen(u));
  const g = groundAt(), modes = litNow(), all = anyTileMode(), s = U(sel);
  const want = (u) => (all ? true : modes === TAP_GOLD ? tilesOf(u).some((t) => litTile(t.x, t.z, TAP_GOLD)) : !!(s && s.team === 'player' && u.team !== 'player' && tilesOf(u).some((t) => litTile(t.x, t.z, ['attack', 'strike']))));
  const units = seen.map((u) => ({ id: u.id, d: isDome(u) ? 1e4 : offUnit(u, cx, cy), want: want(u), self: u.id === sel && !all && !(aim && aimPick) }));   // a dome only when nobody inside it was meant
  // a 2-slot character's far half has no body part to hit: its tiles count as itself
  const on = g && seenAt(g.x, g.z); if (on && views.has(on.id) && !units.some((q) => q.id === on.id)) units.push({ id: on.id, d: offUnit(on, cx, cy), want: want(on), self: on.id === sel && !all && !(aim && aimPick) });
  if (raw) { units.sort((a, b) => a.d - b.d); return units.length ? { unitId: units[0].id } : g; }
  if (!g && !units.length && !overlays.size) return null;
  const mid = g && scrOf(world(g.x, g.z)), tile = g && { ...g, use: !on && (all || litTile(g.x, g.z, modes)), d: Math.hypot(mid.x - cx, mid.y - cy) };
  let spots = [];
  if (!(tile && tile.use) && !units.length) {
    const half = (x, z) => { const a = scrOf(world(x, z)), b = scrOf(world(x + 1, z)); return { px: a.x, py: a.y, r: Math.hypot(a.x - b.x, a.y - b.y) / 2 }; };
    for (const [k, m] of overlays) if (m.visible && modes.includes(m.userData.mode)) { const [x, z] = k.split(',').map(Number); if (!seenAt(x, z)) spots.push({ tile: { x, z }, ...half(x, z) }); }
    for (const u of livingUnits(state)) if (views.has(u.id) && !unseen(u) && !isDome(u) && (modes === TAP_MOVE || want(u))) for (const t of tilesOf(u)) spots.push({ id: u.id, ...half(t.x, t.z) });
  }
  return chooseTap({ tile, units, spots, x: cx, y: cy });
}

function onTap(cx, cy) {
  if (gaze) { endLook(); return; }
  if (jumpOpen) { setJump(false); return; }   // a tap on the board just closes the TEAM strip
  if (placing && !menuOpen) { placeTap(pick(cx, cy)); return; }
  if (!playerCanAct()) { holdTap(pick(cx, cy)); return; }
  handleHit(pick(cx, cy));
}
// v2.255 a tap on somebody while your own action is still on screen isn't lost: it plays the moment the controls are back (frame()).
// Only picks, never an attack or a step: those always take a tap of their own.
let nextTap = null;
function holdTap(hit) {
  const u = hit && hit.unitId && U(hit.unitId); if (!u || !u.alive || !busy || !started || menuOpen || state.winner || state.turn !== 'player' || autoOn || ultMode || document.body.classList.contains('tmOn')) return;
  nextTap = { id: u.id, st: state, turn: state.turnNumber, t: performance.now() }; sfx.tick(); fx.ring(uPos(u), u.team === 'player' ? 0xffe08a : 0xff8a7a, { max: 1.2, life: 0.35 });
}
function playHeldTap() {
  if (!nextTap) return; const n = nextTap, u = U(n.id); if (n.st !== state || n.turn !== state.turnNumber || !u || !u.alive || performance.now() - n.t > 3000) { nextTap = null; return; }
  if (!playerCanAct()) return; nextTap = null; if (aim) return;
  if (u.team !== 'player') handleHit({ unitId: u.id }); else if (sel !== u.id) select(u.id);
}
// What a tap (or the gamepad cursor's A press) on `hit` = {unitId} | {x, z} | null does in a fight.
function handleHit(hit) {
  if (pracTool) { pracTap(hit); return; }
  if (ultMode === 'mtile') {   // placing a Maelstrom
    const pu = cu && U(cu.unit()); let t = hit && (hit.unitId ? { x: U(hit.unitId).x, z: U(hit.unitId).z } : { x: hit.x, z: hit.z });
    if (t && pu && mUltTargets(state, pu).some((p) => p.x === t.x && p.z === t.z)) cu.setTile(t); else sfx.error();
    return;
  }
  if (ultMode === 'mself' || ultMode === 'aura') return;
  if (ultMode === 'area' || ultMode === 'dome' || ultMode === 'shield') {   // placing Rewrite the Quota's square or a dome: tap any tile (a unit counts as its tile)
    if (hit && cu) { const t = hit.unitId ? U(hit.unitId) : hit; cu.setArea(t.x, t.z); }
    return;
  }
  if (ultMode === 'row') {   // picking a row for Sands of the Dead
    if (hit && cu) { const z = hit.unitId ? U(hit.unitId).z : hit.z; cu.setRow(z); }
    return;
  }
  if (ultMode === 'unit') {   // picking a Life-Break target: tap an enemy (or its tile)
    let id = hit && hit.unitId;
    if (hit && !id) { const o = seenAt(hit.x, hit.z); id = o && o.id; }
    if (id && cu && ultTargets(state, 'player').some((t) => t.unitId === id)) cu.setUnit(id); else sfx.error();
    return;
  }
  if (aim) {
    if (hit && aimTap(hit)) return;
    cancelAim(); return;   // tapping elsewhere cancels the ability
  }
  if (!hit) { deselect(); return; }
  const s = U(sel);
  if (hit.unitId) {
    const u = U(hit.unitId);
    if (s && u.team !== s.team && !strikes.has(u.id) && sealedOff(s, u)) logLine('A dome stands between them: nothing gets in or out.', 'p');
    if (gp.on && u.id === sel && subsUI.canSub()) { toggleSub(); return; }   // pad: A on the picked piece opens its sub list
    if (u.team === 'player') { if (sel === u.id) deselect(); else select(u.id); return; }
    if (s && pendMove && pendMove.hit === u.id && target === u.id) { doStrike(); return; }
    if (s && s.team === 'player' && planStrike(s, u)) { sfx.select(); refreshUI(); return; }
    if (s && canAttack(state, s, u)) {
      pendMove = null;
      if (target === u.id) { playerAttack(s.id, u.id); return; }
      target = u.id; insp = u.id; sfx.select(); refreshUI(); return;
    }
    if (s && state.ap < hitCost(s) && attackTargets(state, s).includes(u)) { sfx.error(); logLine('Attacks cost ' + hitCost(s) + ' AP — you have ' + state.ap + '.'); }
    else if (s && s.alive && attackedOut(state, s) && chebyshev(s, u) <= cfgOf(s).range) { sfx.error(); logLine('<b>' + cfgOf(s).name + '</b> ' + (doneFor(state, s) ? 'has used both actions this turn.' : 'has no attacks left this turn.') + ''); }
    inspectEnemy(u.id); return;
  }
  if (s && s.alive) {
    // A two-tile piece lands so that it covers the tapped tile; tapping either tile of the picked place confirms it.
    const to = landing(tilesOf(s, 0, 0), hit.x, hit.z, (x, z) => moveMap.has(key(x, z)), pendMove && pendMove.id === s.id ? pendMove : null), m = to && moveMap.get(key(to.x, to.z));
    if (m) {
      if (settings.pathPreview && !oneTapMove && !(pendMove && pendMove.id === s.id && pendMove.x === m.x && pendMove.z === m.z)) { pendMove = { id: s.id, x: m.x, z: m.z, cost: s.free && s.free.move ? 0 : m.cost }; target = null; insp = s.id; sfx.tick(); refreshUI(); return; }
      pendMove = target = null; insp = s.id; playerMove(s, m.x, m.z); return;
    }
  }
  const roof = state.domes && domeAt(state, hit.x, hit.z); if (roof && insp !== roof.id) { inspectEnemy(roof.id); return; }   // what is this dome?
  deselect();
}

const dom = renderer.domElement, pts = new Map();
let tapInfo = null;
// Press and hold a piece (any side, any time in a fight) to open its full monster card; the hold is not a tap.
let holdTimer = null, swallowClick = 0;
document.addEventListener('click', (e) => { if (performance.now() < swallowClick) { e.stopPropagation(); e.preventDefault(); } }, true);
const HOLD_MS = 420, slop = (e) => (e.pointerType === 'mouse' ? 10 : 16);   // a thumb wobbles more than a mouse before it counts as a drag
function cancelHold() { if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; } }
dom.addEventListener('pointerdown', (e) => {
  unlock(); pts.set(e.pointerId, 1); skyPts.set(e.pointerId, { x: e.clientX, y: e.clientY }); cancelHold();
  if (pts.size > 1) rushOff('touch');
  if (pts.size === 1) {
    const ti = tapInfo = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, ok: true };
    if (canRush() && !e.button) rushT = setTimeout(() => { rushT = null; if (tapInfo === ti && ti.ok) { ti.ok = false; ti.held = true; rushOn('touch'); } }, 200);   // the card waits for your own turn
    else if (started && !menuOpen && !gaze && pf && !e.button) holdTimer = setTimeout(() => {
      holdTimer = null;
      if (tapInfo !== ti || !ti.ok || (pf.isOpen && pf.isOpen())) return;
      const hit = pick(ti.x, ti.y, true), u = hit && hit.unitId && U(hit.unitId);
      if (!u) return;
      ti.ok = false; ti.held = true; sfx.select(); pf.openMonster(u);
    }, HOLD_MS);
  } else { if (tapInfo) tapInfo.ok = false; cancelHold(); }
});
let lookFrom = null;
// v2.103 sky view: one finger slides (once zoomed in), two fingers pinch around the spot between them, the wheel zooms.
const skyPts = new Map();
const skySpot = () => { const a = [...skyPts.values()], n = a.length; return { x: a.reduce((q, p) => q + p.x, 0) / n, y: a.reduce((q, p) => q + p.y, 0) / n, gap: n > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0 }; };
function skyMove(e) {
  const p = skyPts.get(e.pointerId); if (!p) return;
  const a = skySpot(); p.x = e.clientX; p.y = e.clientY;
  if (gaze) { const g = skySpot().gap; if (a.gap > 20 && g > 20) gazeZ = THREE.MathUtils.clamp(gazeZ * a.gap / g, 0.4, 1.3); return; }
  if (!skyOn() || !tapInfo || tapInfo.ok || tapInfo.held) return;
  const b = skySpot(), w = skyWpp(sky.want.d); sky.slide(-(b.x - a.x) * w, -(b.y - a.y) * w);
  if (a.gap > 20 && b.gap > 20) sky.zoomBy(b.gap / a.gap, ...skyMid(b.x, b.y), skyWpp);
}
dom.addEventListener('pointermove', (e) => {
  if (camLast === 'pov' && pts.size === 1 && pts.has(e.pointerId)) {
    if (lookFrom && lookFrom.id === e.pointerId) {
      lookYaw -= (e.clientX - lookFrom.x) * 0.006;
      lookPitch = THREE.MathUtils.clamp(lookPitch - (e.clientY - lookFrom.y) * 0.005, -1.05, 0.8);
      looking = true;
    }
    lookFrom = { id: e.pointerId, x: e.clientX, y: e.clientY };
  } else lookFrom = null;
  if (pts.has(e.pointerId) && tapInfo && (pts.size > 1 || Math.hypot(e.clientX - tapInfo.x, e.clientY - tapInfo.y) > slop(e))) camUser(pts.size > 1);
  if (tapInfo && tapInfo.ok && e.pointerId === tapInfo.id && Math.hypot(e.clientX - tapInfo.x, e.clientY - tapInfo.y) > slop(e)) { tapInfo.ok = false; cancelHold(); }
  skyMove(e);
});
dom.addEventListener('pointerup', (e) => {
  pts.delete(e.pointerId); skyPts.delete(e.pointerId); lookFrom = null; looking = false; cancelHold();
  if (tapInfo && tapInfo.held) swallowClick = performance.now() + 500;   // the lift after a hold must not close the card it opened
  if (tapInfo && tapInfo.ok && e.pointerId === tapInfo.id && performance.now() - tapInfo.t < 650) { if (e.button === 2) rightClick(e.clientX, e.clientY); else if (!e.button) onTap(e.clientX, e.clientY); }
  if (!pts.size) tapInfo = null;
});
dom.addEventListener('wheel', (e) => { if (gaze) gazeZ = THREE.MathUtils.clamp(gazeZ * Math.exp(THREE.MathUtils.clamp(e.deltaY, -120, 120) * 0.0022), 0.4, 1.3); else if (skyOn()) sky.zoomBy(Math.exp(-THREE.MathUtils.clamp(e.deltaY, -120, 120) * 0.0022), ...skyMid(e.clientX, e.clientY), skyWpp); else requestAnimationFrame(() => camUser(true)); }, { passive: true });
dom.addEventListener('contextmenu', (e) => e.preventDefault());
dom.addEventListener('pointercancel', (e) => { pts.delete(e.pointerId); skyPts.delete(e.pointerId); lookFrom = null; looking = false; cancelHold(); if (tapInfo) tapInfo.ok = false; });

/* ------------------------------ gamepad / Xbox controller (v2.35) ------------------------------ */
// src/gamepad.js reads the pad; this section maps it onto the fight. Battle: a glowing tile cursor (left stick /
// d-pad, snaps onto gold targets while aiming), A = the tap on the cursor tile, B = back / deselect / undo,
// X = ability, Y = ULT, LB/RB = squad, LT = danger zone, RT = camera, ☰ = END TURN (press twice), ⧉ = info / menu,
// right stick = orbit (tactical) or look (shoulder). Menus and modals: stick/d-pad move a highlight ring, A / B.
// Nothing here runs until a pad has been used (gp.poll() returns null without one).
const gp = createGamepad({
  onMode: (on) => { if (on) gpTag(); else if (gpCur.mesh) gpCur.mesh.visible = false; if (state) refreshUI(); },
  onMove: () => sfx.tick()
});
const gpCur = { x: 0, z: 0, mesh: null, st: null, lastSel: null, looking: false };
const GP_TAGS = { btnAttack: 'A', btnUndo: 'B', btnAbility: 'X', ultBtn: 'Y', btnView: 'RT', btnEnd: '☰', btnMenu: '⧉', jumpBtn: 'LB RB', btnDanger: 'LT', btnSpeed: 'L3', subBtn: 'A', xAct: 'A', xCam: 'RT', xMenu: '☰' };
function gpTag() {
  for (const [id, g] of Object.entries(GP_TAGS)) {
    const el = $(id); if (!el || el.dataset.gp) continue;
    el.dataset.gp = g; if (getComputedStyle(el).position === 'static') el.classList.add('gpRel');
  }
}
function gpCursorMesh() {
  if (gpCur.mesh) return gpCur.mesh;
  tileTex = tileTex || tileTexture();
  const g = new THREE.Group(), mk = (s, o) => new THREE.Mesh(new THREE.PlaneGeometry(TS * s, TS * s), new THREE.MeshBasicMaterial({ map: tileTex, color: 0x9ff6ff, transparent: true, opacity: o, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  const a = mk(1.04, 1), b = mk(1.32, 0.35); a.rotation.x = b.rotation.x = -Math.PI / 2;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), new THREE.MeshBasicMaterial({ color: 0x9ff6ff, transparent: true, opacity: 0.95, depthTest: false }));
  cone.rotation.x = Math.PI; cone.position.y = 1.5;
  g.add(a, b, cone); g.userData = { a, b, cone }; g.renderOrder = 20; for (const m of g.children) m.renderOrder = 20;
  g.visible = false; scene.add(g); gpCur.mesh = g;
  return g;
}
const gpScr = (x, z) => { const p = world(x, z); p.y += 0.2; p.project(camera); return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight, back: p.z > 1 }; };
function gpSetCur(x, z, quiet) {
  if (x === gpCur.x && z === gpCur.z) return;
  gpCur.x = x; gpCur.z = z; if (!quiet) sfx.tick();
  // hovering a piece with nothing selected shows its strip (enemies: their orange reach)
  if (playerCanAct() && !sel && !aim && !ultMode) { const o = seenAt(x, z); const id = o && !isProp(o) ? o.id : null; if (id !== insp) { insp = id; lockId = null; refreshUI(); } }
  if (skyOn()) { const p = world(x, z), v = sky.want, w = skyWpp(v.d), f = camFree(), rx = Math.max(0, f.w / 2 * w - TS), rz = Math.max(0, f.h / 2 * w - TS), dx = p.x - v.x, dz = p.z - v.z; sky.slide(Math.sign(dx) * Math.max(0, Math.abs(dx) - rx), Math.sign(dz) * Math.max(0, Math.abs(dz) - rz)); }
  else if (closeOn()) camLook([{ x, z }], { zoom: false });
  else if (camEff() === 'tac') { const s = gpScr(x, z); if (s.x < innerWidth * 0.14 || s.x > innerWidth * 0.86 || s.y < innerHeight * 0.16 || s.y > innerHeight * 0.8) { const p = world(x, z); focusGoal.set(p.x * 0.6, 0, p.z * 0.6); } }
}
// While aiming an ability or a ULT the cursor only visits valid (gold) tiles.
function gpSnapTiles() {
  if (!(aim || ultMode === 'unit' || ultMode === 'mtile')) return null;
  const out = [];
  for (const [k, m] of overlays) if (m.visible && (m.userData.mode === 'ability' || m.userData.mode === 'abilityPick')) { const [x, z] = k.split(',').map(Number); out.push({ x, z }); }
  return out.length ? out : null;
}
function gpMoveCur(dir) {
  const from = gpScr(gpCur.x, gpCur.z), snap = gpSnapTiles();
  if (snap) { const c = pickDir(from, snap.map((t) => ({ ...gpScr(t.x, t.z), t })), dir); if (c) gpSetCur(c.t.x, c.t.z); return; }
  const v = DIRV[dir]; let best = null, bd = 0.3;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const x = gpCur.x + dx, z = gpCur.z + dz; if (x < 0 || z < 0 || x >= SIZE || z >= SIZE) continue;
    const p = gpScr(x, z), ex2 = p.x - from.x, ey = p.y - from.y, l = Math.hypot(ex2, ey) || 1, d = (ex2 * v.x + ey * v.y) / l;
    if (d > bd) { bd = d; best = [x, z]; }
  }
  if (best) gpSetCur(best[0], best[1]);
}
function gpHit() { const o = seenAt(gpCur.x, gpCur.z); return o ? { unitId: o.id } : { x: gpCur.x, z: gpCur.z }; }
function gpBack() {
  if (pracTool) { pracTool = null; sfx.deselect(); refreshUI(); return; }
  if (cu && cu.isOpen()) { const b = $('ultBack') || $('ultCancel'); if (b) b.click(); else cu.close(); refreshUI(); return; }
  if (aim) { cancelAim(); return; }
  if (pendMove) { if (pendMove.hit) { target = null; insp = sel; } pendMove = null; sfx.deselect(); refreshUI(); return; }
  if (target) { target = null; sfx.deselect(); refreshUI(); return; }
  if (sel || insp) { deselect(); return; }
  if (undoStack.length && playerCanAct()) undo();
}
function gpUseUlt() { const b = $('ultUse'); if (b && !b.disabled) { b.click(); return true; } return false; }
function gpBattle(f, dt) {
  if (gpCur.st !== state) {   // new fight: start on your first monster
    gpCur.st = state; gpCur.lastSel = null;
    const u = U(sel) || state.units.find((v) => v.alive && v.team === 'player' && !cfgOf(v).isSymbol && !isProp(v));
    if (u) { gpCur.x = u.x; gpCur.z = u.z; }
    if (gpCur.mesh) { const p = world(gpCur.x, gpCur.z); gpCur.mesh.position.set(p.x, p.y + 0.1, p.z); }
  }
  if (sel && sel !== gpCur.lastSel) { const u = U(sel); if (u) gpSetCur(u.x, u.z, true); }
  gpCur.lastSel = sel;
  // right stick: orbit the tactical camera, or look around in the shoulder view
  const rx = f.rs.x, ry = f.rs.y;
  if (rx || ry) {
    if (camLast === 'pov') { lookYaw -= rx * dt * 2.4; lookPitch = THREE.MathUtils.clamp(lookPitch - ry * dt * 1.5, -1.05, 0.8); looking = gpCur.looking = true; }
    else if (skyOn()) sky.zoomBy(Math.exp(-ry * dt * 1.8));   // sky view: push up = closer, the cursor brings the view along
    else if (controls.enabled) {
      const off = tmpV.copy(camera.position).sub(controls.target), sph = new THREE.Spherical().setFromVector3(off);
      sph.theta -= rx * dt * 2.1; sph.phi = THREE.MathUtils.clamp(sph.phi + ry * dt * 1.3, 0.2, 1.45);
      off.setFromSpherical(sph); camera.position.copy(controls.target).add(off); userMoved = true;
    }
  } else if (gpCur.looking) { looking = gpCur.looking = false; }
  const snap = gpSnapTiles();
  if (snap && !snap.some((t) => t.x === gpCur.x && t.z === gpCur.z)) {   // aiming started: jump onto the nearest valid target
    let b = snap[0], bd = Infinity; for (const t of snap) { const d = Math.hypot(t.x - gpCur.x, t.z - gpCur.z); if (d < bd) { bd = d; b = t; } }
    gpSetCur(b.x, b.z, true);
  }
  const P = f.pressed, act = playerCanAct();
  if (gaze) { if (['A', 'B', 'RT', 'VIEW', 'MENU'].some((k) => P.has(k))) endLook(); return; }
  if (f.dir) gpMoveCur(f.dir);
  if (placing) {
    if (P.has('A')) placeTap(gpHit()); else if (P.has('B')) placeDrop(); else if (P.has('X')) openSeat(0); else if (P.has('Y')) placeReset(); else if (P.has('MENU')) placeStart(); else if (P.has('VIEW')) openMenu();
    return;
  }
  if (canRush()) { if (P.has('RT')) rushOn('pad'); } else if (P.has('RT')) { cycleCam(); }
  if (P.has('VIEW')) {
    const o = seenAt(gpCur.x, gpCur.z) || U(insp);
    if (o && pf && !isProp(o)) { sfx.select(); pf.openMonster(o); } else openMenu();
    return;
  }
  if (P.has('RS') && started) { sfx.select(); openMenu(); return; }   // a second way to pause: Edge on Xbox keeps a held ☰ for itself
  if (P.has('LS') && started) toggleSpeed();
  if (P.has('LT') && started) { const b = $('setDanger'); if (b) { b.click(); gp.toast('Danger zone ' + (settings.danger ? 'ON' : 'OFF')); } }
  if (!act) return;
  if (ultMode === 'shield' && (P.has('LB') || P.has('RB'))) { cu.stepShield(P.has('LB') ? -1 : 1); return; }
  if (P.has('LB') || P.has('RB')) { jump('player', P.has('LB') ? -1 : 1); return; }
  if (P.has('A')) {
    if (ultMode === 'mself') { gpUseUlt(); return; }
    if (ultMode && cu) {   // ULT targeting: A on the already-picked spot fires it
      const o = seenAt(gpCur.x, gpCur.z), t = cu.tile();
      if (((ultMode === 'dome' || ultMode === 'shield') && cu.area().x === gpCur.x && cu.area().z === gpCur.z) || (ultMode === 'row' && cu.row() === gpCur.z) || (ultMode === 'unit' && o && cu.unit() === o.id) || (ultMode === 'mtile' && t && t.x === gpCur.x && t.z === gpCur.z)) { if (gpUseUlt()) return; }
    }
    handleHit(gpHit()); return;
  }
  if (P.has('B')) { gpBack(); return; }
  if (P.has('X') && (ultMode === 'shield' || (sel && aim && !aimPick && cfgOf(U(sel)).shield))) { openShield(); return; }   // X again: from Glasses Off to the dome
  if (P.has('X') && sel && !$('btnTwo').classList.contains('hidden') && canTurn(state, U(sel))) { twoNow(); return; }
  if (P.has('X') && sel && aim && !aimPick && cfgOf(U(sel)).ability2) { const two = !aimTwo; startAim(); startAim(two); if (!aim && two) startAim(); return; }   // X again: their other skill
  if (P.has('X')) { if (sel) startAim(); else sfx.error(); return; }
  if (P.has('Y')) { if (cu && cu.isOpen() && gpUseUlt()) return; const b = $('ultBtn'); if (b && !b.classList.contains('hidden')) b.click(); return; }
  if (P.has('MENU')) { $('btnEnd').click(); }
}
// The menu or modal that currently owns the pad, top-most first, with what B does there.
function gpRoot() {
  const vis = (id) => { const e = $(id); return e && !e.classList.contains('hidden') && e.getClientRects().length ? e : null; };
  const x = (e) => () => { const b = e.querySelector('.pfX'); if (b) b.click(); };
  let e;
  if (galleryOpen()) return { el: $('galOv'), back: leaveGallery };
  if ((e = vis('plOv'))) return { el: e, back: passiveUI.close };
  if ((e = vis('logOv'))) return { el: e, back: () => blog.close() };
  if ((e = vis('pfOv'))) return { el: e, back: x(e) };
  if ((e = $('hpOv'))) return { el: e, back: hold.skip };
  if ((e = $('svOv'))) return { el: e, back: skipVideo };
  if ((e = $('wmOv'))) return { el: e, back: mapTap };
  if ((e = vis('cgOv'))) return { el: e, back: x(e) };
  if ((e = vis('cmOv'))) return { el: e, back: x(e) };
  if ((e = vis('team'))) return { el: e, back: () => $('btnTeamBack').click() };
  if ((e = vis('prefight'))) return { el: e, back: pre.close };
  if ((e = vis('daily'))) return { el: e, back: () => $('dyBack').click() };
  if ((e = vis('flex'))) return { el: e, back: () => col.closeFlex() };
  if ((e = vis('ready'))) return { el: e, back: () => $('rdClose').click() };
  if ((e = vis('team'))) return { el: e, back: () => $('btnTeamBack').click() };
  if ((e = vis('deck'))) return { el: e, back: () => $('btnDeckDone').click() };
  if ((e = vis('result'))) return { el: e, back: null };
  if ((e = vis('menu'))) return { el: e, back: pages.at !== 'main' ? pages.back : started && !state.winner ? () => { sfx.deselect(); closeMenu(); } : null };
  if (prUI && prUI.picking()) return { el: $('prPick'), back: prUI.closePicker };
  if ((e = vis('prPanel'))) return { el: e, back: () => prUI.setOpen(false) };
  if (subsUI.picking()) return { el: $('plPick'), back: () => subsUI.closePicker() };
  if (subsUI.subOpen()) return { el: $('subPanel'), back: toggleSub };
  if (jumpOpen) return { el: $('jumpBar'), back: () => setJump(false) };
  if ((e = vis('setPanel'))) return { el: e, back: () => $('btnGear').click() };
  if (cu && cu.isOpen() && !ultMode) return { el: $('ultPanel'), back: gpBack };
  return null;
}
function gpFrame(raw) {
  const f = gp.poll(); if (rush === 'pad' && !(f && f.held.has('RT'))) rushOff('pad');
  if (!f) return;
  const dt = Math.min(0.05, raw);
  let cursor = false;
  const tm = $('tmOv');
  if (f.on && uf && uf.info.active) { gp.clearFocus(); if (f.pressed.has('A') || f.pressed.has('B')) uf.skip(); }   // v2.37 Ultimate Finish: A skips, nothing else
  else if (f.on && tm && document.body.classList.contains('tmOn') && !tm.classList.contains('hidden')) { gp.clearFocus(); gp.timing(tm, f, dt); }
  else if (f.on) {
    gp.timingOff();
    const sh = ex && ex.active && $('xShop');
    if (knock.phase) { gp.clearFocus(); knock.pad(f); }   // v2.142 walking over to Dad, SIT, LIE DOWN
    else if (fall.on) { gp.clearFocus(); if (f.pressed.has('A') || f.pressed.has('B')) fall.skip(); }
    else if (callOpen()) { gp.clearFocus(); if (f.pressed.has('A')) callNext(); else if (f.pressed.has('B') || f.pressed.has('MENU')) skipCall(); }
    else if (stillsOpen()) { gp.clearFocus(); if (f.pressed.has('A')) stillsTap(); else if (f.pressed.has('B')) stillsSkip(); }
    else if (stepsOpen()) { gp.clearFocus(); if (f.pressed.has('A') || f.pressed.has('B')) skipSteps(); }
    else if (travel.isOpen()) { gp.clearFocus(); travel.pad(f, dt); }
    else if (sh && !sh.classList.contains('hidden')) gp.nav(sh, f, () => $('xShopDone').click());
    else if (ex && ex.active && !$('team').classList.contains('hidden')) gp.nav($('team'), f, () => $('btnTeamBack').click());
    else if (ex && ex.active) { gp.clearFocus(); ex.pad(f, dt); }
    else {
      const r = gpRoot();
      if (r) { gp.nav(r.el, f, r.back); if (f.pressed.has('VIEW') && r.back && !f.pressed.has('B')) r.back(); }
      else { gp.clearFocus(); if (started && !state.winner && !menuOpen) { cursor = true; gpBattle(f, dt); } }
    }
  }
  if (cursor || gpCur.mesh) {
    const m = gpCursorMesh(); m.visible = cursor && !(ex && ex.active);
    if (m.visible) {
      const p = world(gpCur.x, gpCur.z), k = 1 - Math.exp(-dt * 18);
      m.position.x += (p.x - m.position.x) * k; m.position.z += (p.z - m.position.z) * k; m.position.y = p.y + 0.1;
      const t = performance.now() / 1000, u = m.userData, snap = !!(aim || ultMode);
      const c = snap ? 0xffd75a : 0x9ff6ff; u.a.material.color.setHex(c); u.b.material.color.setHex(c); u.cone.material.color.setHex(c);
      u.b.material.opacity = 0.25 + 0.2 * Math.sin(t * 6); u.cone.position.y = 1.45 + Math.sin(t * 4) * 0.12; u.cone.rotation.y = t * 1.5;
    }
  }
}
// Pad-mode hint line: the buttons that matter right now (replaces the touch wording).
function gpHint(h) {
  if (!started || state.winner || state.turn !== 'player' || busy) return h;
  if (ultMode) return 'Ⓐ pick · Ⓐ again or Ⓨ to use · right stick zoom · Ⓑ cancel';
  if (aim) return 'Gold tiles: Ⓐ pick · Ⓐ again to use · Ⓑ cancel';
  if (pendMove && pendMove.hit) return 'Ⓐ again to walk up and hit · Ⓑ cancel';
  if (target) return 'Ⓐ again to attack · Ⓑ cancel';
  if (rainAt(U(sel), pendMove)) return 'Arrows land there (' + rainAt(U(sel), pendMove) + ' damage) · Ⓐ again · ' + pendMove.cost + ' AP · Ⓑ cancel';
  if (steamAt(U(sel), pendMove)) return 'Steam comes up there next round · Ⓐ again to move · ' + pendMove.cost + ' AP · Ⓑ cancel';
  if (tooClose(U(sel), pendMove)) return 'Too close: he turns after you · Ⓐ again to move · ' + pendMove.cost + ' AP · Ⓑ cancel';
  if (inLine(U(sel), pendMove)) return inLine(U(sel), pendMove) + ' · Ⓐ again · ' + pendMove.cost + ' AP · Ⓑ cancel';
  if (outOfCover(U(sel), pendMove)) return outOfCover(U(sel), pendMove) + ' · Ⓐ again · ' + pendMove.cost + ' AP · Ⓑ cancel';
  if (overStop(U(sel), pendMove)) return overStop(U(sel), pendMove) + ' · Ⓐ again · ' + pendMove.cost + ' AP · Ⓑ cancel';
  if (pendMove) return 'Ⓐ again to move here · ' + pendMove.cost + ' AP · Ⓑ cancel';
  if (sel) return 'Ⓐ move / attack · Ⓧ skill · Ⓑ back · LB RB squad · ☰ end turn';
  return 'Ⓐ select · LB RB squad · Ⓨ ULT · RT camera · ☰ end turn · ⧉ info / menu';
}

/* ------------------------------ keyboard + mouse on a PC (v2.125) ------------------------------ */
// pcControls.js holds the key table, the list of controls and the small key badges; this section says what each action does.
const pcCovered = () => videoOpen() || stillsOpen() || stepsOpen() || callOpen() || mapOpen() || travel.isOpen() || (uf && uf.info.active) || glassesShot.info.active || snapScene.info.active;
const pcCanBack = () => !!(pracTool || (cu && cu.isOpen()) || aim || pendMove || target || sel || insp);
// Right click: one step back; with nothing to take back, the full card of the piece under the mouse.
function rightClick(x, y) {
  if (!started || menuOpen || state.winner) return;
  if (gaze) { endLook(); return; }
  if (jumpOpen) { setJump(false); return; }
  const hit = pick(x, y, true), u = hit && hit.unitId && U(hit.unitId);
  if (!playerCanAct() || !(pracTool || (cu && cu.isOpen()) || aim || pendMove || target)) { if (u && pf) { sfx.select(); pf.openMonster(u); return; } }
  if (playerCanAct() && pcCanBack()) gpBack();
}
const pcModal = () => { const root = gpRoot(); return { root, loose: !!root && ['jumpBar', 'setPanel', 'prPanel', 'ultPanel', 'subPanel'].includes(root.el.id) }; };   // loose = a small panel, the board stays usable
function pcConfirm() {
  if (cu && cu.isOpen()) { if (!gpUseUlt()) sfx.error(); return; }
  if (aim) {
    if (!aimPick) { const tg = abilityTargets(state, U(aim)); if (tg.length === 1 || tg.every((t) => t.how && !t.to)) { aimPick = { x: tg[0].x, z: tg[0].z, how: tg[0].how }; sfx.select(); refreshUI(); } else sfx.error(); return; }
    startAim(); return;
  }
  if (pendMove && pendMove.hit) { doStrike(); return; }
  if (sel && target) { playerAttack(sel, target); return; }
  if (pendMove) { const p = pendMove, s = U(sel); pendMove = null; playerMove(s, p.x, p.z); }
}
function pcAct(id, e) {
  const tm = $('tmOv'); if (id === 'confirmUp') rushOff('key');
  if (document.body.classList.contains('tmOn') && tm && !tm.classList.contains('hidden')) {   // timing prompts: Space is the tap (Duck Shoot needs the mouse)
    const fire = (to, type) => to.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: innerWidth / 2, clientY: innerHeight / 2, pointerId: 78, pointerType: 'mouse', isPrimary: true }));
    if (id === 'confirm' && !tm.dataset.duck) fire(tm, 'pointerdown'); else if (id === 'confirmUp' && tm.dataset.hold) fire(window, 'pointerup');
    return true;
  }
  if (id === 'confirmUp') return false;
  if (id === 'back' && videoOpen()) { skipVideo(); return true; }
  if (galleryOpen()) { if (id === 'back') leaveGallery(); else if (id === 'confirm') { const b = document.querySelector('#galBox .primary'); if (b) b.click(); } return true; }
  if (stillsOpen()) { if (id === 'back') stillsSkip(); else stillsTap(); return true; }
  if (pcCovered()) return false;
  if (id === 'help') { unlock(); sfx.select(); pc.open(); return true; }
  if (ex && ex.active) return false;   // the cities have their own keys (explore.js)
  const { root: r, loose } = pcModal();
  if (r && id === 'back') { if (r.back) r.back(); return true; }
  if ((r && !loose) || !started || state.winner || menuOpen) return false;
  unlock();
  if (placing) { if (id === 'confirm') placeStart(); else if (id === 'back') { if (placing.pick) placeDrop(); else openMenu(); } else if (id === 'help') pc.open(); return true; }
  if (gaze) { if (id === 'back' || id === 'confirm' || id === 'cam') endLook(); return true; }
  if (id === 'cam') { cycleCam(); return true; }
  if (id === 'speed') { toggleSpeed(); return true; }
  if (id === 'danger') { $('setDanger').click(); return true; }
  if (id === 'team') { sfx.select(); setJump(!jumpOpen); return true; }
  if (id === 'log') { blog.open(); return true; }
  if (id === 'back') { if (playerCanAct() && pcCanBack()) gpBack(); else openMenu(); return true; }
  if (id === 'prevMine' || id === 'nextMine') { jump('player', id === 'nextMine' ? 1 : -1); return true; }
  if (id === 'prevFoe' || id === 'nextFoe') { jump('enemy', id === 'nextFoe' ? 1 : -1); return true; }
  if (id === 'next') { jump('player', e.shiftKey ? -1 : 1); return true; }
  if (id === 'confirm' && canRush()) { rushOn('key'); return true; }
  if (!playerCanAct()) return true;
  if (id === 'confirm') pcConfirm();
  else if (id === 'skill') { if (sel) startAim(); else sfx.error(); }
  else if (id === 'ult') { if (!(cu && cu.isOpen() && gpUseUlt())) { const b = $('ultBtn'); if (b && !b.classList.contains('hidden')) b.click(); } }
  else if (id === 'sub') { if (subsUI.canSub()) toggleSub(); else sfx.error(); }
  else if (id === 'snap') { const b = ['btnSnap', 'btnShield', 'btnTwo'].map($).find((q) => !q.classList.contains('hidden')); if (b) b.click(); }
  else if (id === 'undo') $('btnUndo').click();
  else if (id === 'end') $('btnEnd').click();
  return true;
}
function pcDigit(n) {
  if (!started || state.winner || menuOpen || (ex && ex.active) || pcCovered() || document.body.classList.contains('tmOn')) return false;
  const { root, loose } = pcModal(); if (root && !loose) return false;
  if (ultMode) { const p = aimPlan()[n - 1]; if (p) aimAt(p.u.id); return true; }
  if (aim) { const p = quickPlan()[n - 1]; if (p) { quickTap(p.id); return true; } }
  const u = jumpList('player')[n - 1]; if (u) jumpTo(u); return true;
}
// nothing of a fight is on: keys show no badges and the camera keys do nothing
const pcQuiet = () => !started || menuOpen || !!(ex && ex.active);
const pc = initPcControls({ on: pcAct, digit: pcDigit, sfx, quiet: pcQuiet });
// W A S D slides the close camera and the sky view, and turns the other two; Q E turns.
function pcCamera(dt) {
  const h = pc.held; if (!h.size) return;
  if (pcQuiet() || cine || pcCovered() || document.body.classList.contains('tmOn')) return;
  const { root, loose } = pcModal(); if (root && !loose) return;
  const x = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0), y = (h.has('down') ? 1 : 0) - (h.has('up') ? 1 : 0), q = (h.has('turnR') ? 1 : 0) - (h.has('turnL') ? 1 : 0);
  if (camLast === 'pov') { lookYaw -= (x || q) * dt * 1.8; lookPitch = THREE.MathUtils.clamp(lookPitch - y * dt * 1.2, -1.05, 0.8); return; }
  if (skyOn()) { const w = innerHeight * 0.8 * skyWpp(sky.want.d) * dt; if (x || y) sky.slide(x * w, y * w); return; }
  if (camLast !== 'tac' || !controls.enabled) return;
  const off = tmpV.copy(camera.position).sub(controls.target), close = closeOn(), turn = q || (close ? 0 : x);
  if (turn || (!close && y)) {
    const sph = new THREE.Spherical().setFromVector3(off); sph.theta += turn * dt * 1.7;
    if (!close) sph.phi = THREE.MathUtils.clamp(sph.phi + y * dt * 1.1, controls.minPolarAngle, controls.maxPolarAngle);
    off.setFromSpherical(sph); camera.position.copy(controls.target).add(off); userMoved = true; camUser(false);
  }
  if (close && (x || y)) {
    const l = Math.hypot(off.x, off.z) || 1, fx0 = -off.x / l, fz0 = -off.z / l, v = off.length() * 0.75 * dt / Math.hypot(x, y), dx = (-fz0 * x - fx0 * y) * v, dz = (fx0 * x - fz0 * y) * v;
    controls.target.x += dx; controls.target.z += dz; camera.position.x += dx; camera.position.z += dz; userMoved = true; camUser(false);
  }
}
// The tile under the mouse lights up softly, and the pointer becomes a hand over anything a click would use.
const hover = { x: 0, y: 0, on: false, at: 0, mesh: null };
dom.addEventListener('pointermove', (e) => { hover.on = e.pointerType === 'mouse' && !e.buttons; hover.x = e.clientX; hover.y = e.clientY; });
dom.addEventListener('pointerleave', () => { hover.on = false; });
dom.addEventListener('pointerdown', () => { hover.on = false; });
function pcHover() {
  const show = hover.on && !gp.on && (playerCanAct() || (placing && placing.move && !menuOpen)) && !cine && !document.body.classList.contains('tmOn');
  if (!show) { if (hover.mesh && hover.mesh.visible) hover.mesh.visible = false; if (dom.style.cursor) dom.style.cursor = ''; return; }
  const now = performance.now(); if (now - hover.at < 60) return; hover.at = now;
  if (!hover.mesh) {
    tileTex = tileTex || tileTexture();
    hover.mesh = new THREE.Mesh(new THREE.PlaneGeometry(TS, TS), new THREE.MeshBasicMaterial({ map: tileTex, color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
    hover.mesh.rotation.x = -Math.PI / 2; hover.mesh.renderOrder = 6; scene.add(hover.mesh);
  }
  const hit = pick(hover.x, hover.y), u = hit && hit.unitId && U(hit.unitId), t = u || hit;
  hover.mesh.visible = !!t;
  if (t) { const p = world(t.x, t.z); hover.mesh.position.set(p.x, p.y + 0.09, p.z); }
  const m = t && overlays.get(key(t.x, t.z));
  dom.style.cursor = u || (m && m.visible && !['danger', 'threat', 'threatMove', 'charge', 'watch'].includes(m.userData.mode)) ? 'pointer' : '';
}
// Once per browser: tell PC players where the list is.
function pcTip() {
  if (settings.keysTip || !pc.mouse || gp.on) return; settings.keysTip = true; saveSettings();
  setTimeout(() => gp.toast('Press H for the mouse and keyboard controls'), 1600);
}

function switchDev(mode = !DEV) { sfx.select(); if (setDevMode(rawStore, mode)) location.reload(); }

/* ------------------------------ buttons & menu ------------------------------ */
$('btnEnd').addEventListener('click', () => {
  unlock();
  if (!playerCanAct()) return;
  const drop = dropping();
  if (!prac() && (hasUsefulAction(state) || drop) && !confirmEnd) {
    $('btnEnd').textContent = gp.on ? 'PRESS ☰ AGAIN TO END' : pc.words('TAP AGAIN TO END TURN'); sfx.select();
    confirmEnd = setTimeout(() => { confirmEnd = null; refreshUI(); }, 2300); if (drop) refreshUI(); return;
  }
  if (confirmEnd) { clearTimeout(confirmEnd); confirmEnd = null; }
  endPlayerTurn();
});
$('btnAttack').addEventListener('click', () => { unlock(); if (playerCanAct() && pendMove && pendMove.hit) doStrike(); else if (playerCanAct() && sel && target) playerAttack(sel, target); });
$('btnAbility').addEventListener('click', () => { unlock(); startAim(); });
$('btnUndo').addEventListener('click', () => { unlock(); if (aim && playerCanAct()) cancelAim(); else undo(); });
{   // tap = close / whole map, hold = a quarter turn (and on, every 0.7 s)
  const b = $('btnView'); let t = null, held = false;
  const stop = () => { clearInterval(t); t = null; };
  b.addEventListener('pointerdown', (e) => { if (e.button) return; held = false; stop(); t = setTimeout(() => { held = true; turnCam(1); t = setInterval(() => turnCam(1), 700); }, 380); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, stop);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('click', () => { if (held) { held = false; return; } unlock(); cycleCam(); });
}
paintCam();
uf = initUltFinish({ sfx, cineSfx, playClip, videoSound });
$('btnLog').addEventListener('click', () => blog.open());
const soundRows = initSoundRows({ settings, onChange: (id, done) => {
  unlock(); applySound();
  if (!done) return;
  saveSettings(); refreshUI();
  if (id === 'voice') voiceSample(); else if (id === 'rain') rain.sample(); else if (id !== 'music') sfx.hit();   // hear how loud it is now
} });
soundRows.add($('soundRows'));
ui2 = initPolish({ soundRows, settings, saveSettings, sfx, onKeys: () => pc.open(), onQuality: () => setQuality(QUALITY_MODES[(QUALITY_MODES.indexOf(qualityMode()) + 1) % QUALITY_MODES.length]), dev: DEV_TOOLS ? { on: DEV, set: () => switchDev(), ask: () => started && !state.winner } : null, onLog: () => blog.open(), auto: DEV ? { on: () => autoOn, ok: () => autoOk(), set: () => setAuto(!autoOn) } : null, onMap: DEV ? () => { unlock(); travel.open(); } : null, onChange: () => { if (fx.brush) { fx.brush.on = settings.juice !== false; if (!fx.brush.on) fx.brush.clear(); } if (aura) { aura.on = settings.juice !== false; if (!aura.on) aura.clear(); } dangerCache.sig = ''; setTiming(settings.timing); if (state) refreshUI(); } });
setTimeout(() => applyQuality());
initWideLayout({ settings });
$('btnMenu').addEventListener('click', () => { unlock(); openMenu(); });
$('btnMusic').addEventListener('click', () => {
  unlock(); const on = !musicEnabled();
  if (on && !levels(settings).all) flip(settings, 'all');   // everything was off: the note button should still bring the music back
  if (on !== levels(settings).music > 0) flip(settings, 'music');
  applySound(); saveSettings(); sfx.select(); soundRows.paint(); refreshUI();
});

const NOTES = {
  easy: 'A forgiving enemy that misses good moves and ignores danger.',
  normal: 'A balanced opponent that focuses fire and protects its Symbol.' + (CARDS_ON ? ' Brings about half as many cards as you.' : ''),
  hard: CARDS_ON ? 'Precise and threat-aware, and brings as many random cards as you equip.' : 'Precise and threat-aware. It punishes every mistake.',
  classic: 'The handcrafted symmetric arena.',
  random: 'A fresh, fair (mirrored) battlefield every match.',
  khemet: ARENAS.khemet.note, ashford: ARENAS.ashford.note, azurea: ARENAS.azurea.note, steamHall: ARENAS.steamHall.note
};
function paintDeckSummary() {
  $('deckGroup').classList.toggle('hidden', !CARDS_ON);
  if (!CARDS_ON) return;
  const eq = profile.equipped();
  $('deckSum').innerHTML = (eq.length ? eq.map((c) => CARDS[c.id].icon + ' ' + CARDS[c.id].name + ' ' + c.level).join(' · ') : 'No cards equipped') + '<br><span style="color:#8ea3c0">' + eq.length + '/' + profile.slots + ' slots · ' + profile.wins + ' win' + (profile.wins === 1 ? '' : 's') + '</span>';
}
function paintDeck() {
  const slots = $('deckSlots'), coll = $('deckColl'); slots.innerHTML = ''; coll.innerHTML = '';
  const eq = profile.deck;
  for (let i = 0; i < profile.slots; i++) {
    if (eq[i]) { const t = cardTile(eq[i], profile.level(eq[i]), { pick: true, on: true }); t.addEventListener('click', () => { profile.toggle(eq[i]); sfx.deselect(); paintDeck(); }); slots.appendChild(t); }
    else { const e = document.createElement('div'); e.className = 'ctile empty'; e.textContent = 'Empty slot — tap a card below'; slots.appendChild(e); }
  }
  const owned = Object.keys(profile.collection).filter((id) => !eq.includes(id));
  if (!owned.length) { const e = document.createElement('div'); e.className = 'note2'; e.textContent = 'Everything you own is equipped. Win matches to find more cards.'; coll.appendChild(e); }
  for (const id of owned) {
    const t = cardTile(id, profile.level(id), { pick: true });
    t.addEventListener('click', () => { if (profile.toggle(id)) sfx.select(); else { sfx.error(); $('deckInfo').textContent = 'Deck is full — remove a card first.'; return; } paintDeck(); });
    coll.appendChild(t);
  }
  const next = profile.slots >= 5 ? '' : ' · next slot at ' + (profile.slots === 3 ? 2 : 5) + ' wins';
  $('deckInfo').textContent = eq.length + '/' + profile.slots + ' slots · ' + profile.wins + ' wins' + next + ' · duplicates level cards up';
  paintDeckSummary();
}
$('btnDeck').addEventListener('click', () => { unlock(); sfx.select(); $('deck').classList.remove('hidden'); paintDeck(); });
$('btnDeckDone').addEventListener('click', () => { sfx.select(); $('deck').classList.add('hidden'); paintMenu(); });
/* ------------------------------ team (monster roster) ------------------------------ */
// Portraits: each monster rendered once into a small render target with the main renderer
// (no extra WebGL context), then cached as data URLs.
const thumbs = {};
// skin: a recolour to show even if it isn't worn (reward previews); left out = whatever that unit wears now.
const unitThumb = (u, N) => u.cmd && !u.adv && !cfgOf(u).rival ? monsterThumb('symbol', u.team, N, u.cmd) : monsterThumb(u.type, u.team, N, null, wornSkin(u.type, u.team), variantLook(u));
// variant: an Ink-Touched look (inkTouched.js) painted over the picture.
function monsterThumb(type, team = 'player', N = 128, cmd = null, skin = wornSkin(cmd || type, team), variant = '') {
  const tk = type + '|' + team + '|' + N + '|' + (cmd || '') + '|' + (skin ? skin.name : '') + (variant ? '|ink:' + variant : '') + (art.ink && (hasSpriteArt(cmd || type) || (!cmd && foeLook(type, team))) ? '' : '|3d');   // lazy art can arrive later
  if (thumbs[tk]) return thumbs[tk];
  if (art.ink && !cmd && !skin && CONFIG.monsters[type].roster && !hasSpriteArt(type)) return 'assets/sprites/' + type + '.png';   // big art that isn't loaded yet: its still picture
  if (art.ink && (hasSpriteArt(cmd || type) || (!cmd && foeLook(type, team)))) { try { thumbs[tk] = inkThumb(type, team, N, cmd, skin, variant); return thumbs[tk]; } catch (e) { /* fall back to the 3D snapshot */ } }
  try {
    const rt = new THREE.WebGLRenderTarget(N, N);
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xcfe3ff, 0x2a3020, 2.6));
    const d = new THREE.DirectionalLight(0xffe9cc, 3.2); d.position.set(2, 4, 3); sc.add(d);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    if (CONFIG.monsters[type].footprint) { cam.position.set(1.6, 2.3, 4.9); cam.lookAt(0, 0.95, 0); } else { cam.position.set(0.9, 1.25, 2.6); cam.lookAt(0, 0.62, 0); }
    if (cmd || CONFIG.monsters[type].cmdBody) { cam.position.set(0.95, 1.45, 3.1); cam.lookAt(0, 0.85, 0); }
    const model = paintModel(createModel3D(type, team, cmd), skin); model.rotation.y = -0.45; sc.add(model);
    if (model.userData.cmdAnim) model.userData.cmdAnim(0.6, 0);
    const prevClear = renderer.getClearAlpha(), prevShadow = renderer.shadowMap.enabled;
    renderer.shadowMap.enabled = false; renderer.setRenderTarget(rt); const prevCol = renderer.getClearColor(new THREE.Color()); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam);
    const px = new Uint8Array(N * N * 4); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px);
    renderer.setRenderTarget(null); renderer.shadowMap.enabled = prevShadow; renderer.setClearColor(prevCol, prevClear);
    rt.dispose();
    const c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) img.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); // flip rows
    if (variant) inkImage(img, variant);
    g.putImageData(img, 0, 0);
    thumbs[tk] = c.toDataURL('image/png');
  } catch (e) { thumbs[tk] = ''; }
  return thumbs[tk];
}
const hexOf = (n) => '#' + n.toString(16).padStart(6, '0');
const MOVE_LABEL = { walk: 'Walks · 1 tile per AP', stride: 'Strides · 2 straight tiles per AP', hop: 'Hops · skips 1 tile, 2 AP per hop', march: 'Marches · any direction, diagonals too · moves once, attacks once per turn' };
const moveLabel = (c) => c.isSymbol ? 'Walks · 1 tile' : c.footprint ? 'Walks · moves its whole 2-tile body, 1 tile per AP' :
  (c.flying ? 'Flies · over trees and low walls, over water for 1 turn at a time · ' : '') + MOVE_LABEL[c.movement || 'walk'] + (c.move > 2 ? ' · max 2 AP a move' : '');
const STAT_MAX = { hp: 125, atk: 30, def: 25, move: 4, range: 3 };
let teamDraft = null, teamSize = TEAM_SIZE;
// v2.47 any-size squads: Skirmish fights use settings.squad slots per side (1-8); a ranked fight brings its own size (3, 5 or 6); the five rivals, story and wild fights stay 5.
const squadN = () => (onRanked() && !inStory() ? KINDS[kindFor(profile.rank)].size : winPick() && WIN_MODES[winPick()].squad ? WIN_MODES[winPick()].squad : settings.mode === 'skirmish' && !inStory() && squadOk(+settings.squad) ? +settings.squad : TEAM_SIZE);
const myTeam = () => profile.teamFor(squadN());
function teamSummaryText(list) { return list.map((t) => CONFIG.monsters[t].name).join(' · '); }
function paintTeamSummary() {
  const all = ROSTER, n = all.filter((t) => profile.isUnlocked(t)).length, locked = all.length - n, sq = squadN();
  $('teamFaces').innerHTML = myTeam().map((t) => '<img alt="' + CONFIG.monsters[t].name + '" src="' + (tilePic(t) || monsterThumb(t, 'player')) + '">').join('');
  $('teamLabel').textContent = 'EDIT TEAM · ' + sq + 'v' + sq;
  $('teamSum').innerHTML = (sq !== TEAM_SIZE ? '<b>' + sq + 'v' + sq + ' squad:</b> ' : '') + teamSummaryText(myTeam()) + '<br><span style="color:#8ea3c0">' + n + ' monsters available' + (locked ? ' · ' + locked + (DEMO_ON ? ' in the full game' : ' still to meet in the story') : '') + ' · tap Edit Team to see stats</span>';
}
// A capsule with big art that isn't loaded yet (nobody on your teams): its tile shows the one still picture.
const tilePic = (type) => portraitOf(type) || (art.ink && CONFIG.monsters[type].roster && !hasSpriteArt(type) ? 'assets/sprites/' + type + '.png' : null);
// Ink-Touched looks you own for a capsule: a tap on the tile's ★ chip goes through Normal and each of them.
const inkLooks = (type) => VARIANT_IDS.filter((v) => profile.variantOpen(type, v));
const inkPic = (type, v) => monsterThumb(type, 'player', 128, null, wornSkin(type, 'player'), v);
// v2.228 the commander can't be on the squad too (Justin).
const leads = (type) => !!personOf(type) && profile.commander === personOf(type);
function monsterTile(type, on) {
  const c = CONFIG.monsters[type], big = c.turnsInto && CONFIG.monsters[c.turnsInto], col = hexOf(CONFIG.elements[c.element].color), locked = !profile.isUnlocked(type), later = profile.demoLocked(type);
  const t = document.createElement('button'); t.dataset.type = type; t.className = 'ctile mtile pick' + (on ? ' on' : '') + (locked ? ' locked' : '') + (later ? ' later' : '') + (c.rare ? ' rare' : '') + (leads(type) ? ' leads' : ''); t.style.setProperty('--rc', col);
  const bar = (lab, k) => '<span>' + lab + '</span><span class="bar"><b style="width:' + Math.min(100, Math.round(100 * c[k] / STAT_MAX[k])) + '%"></b></span><span>' + c[k] + '</span>';
  const perks = [c.human && 'human · no element', HITS[type] && HIT_WORD[HITS[type]].toLowerCase(), c.footprint ? '2 tiles · 2 team slots' : c.squadCost > 1 && c.squadCost + ' team slots', c.waterWalk && 'crosses water', c.lavaImmune && 'lava-proof', c.forestHeal && 'forest heal ' + c.forestHeal, c.crit >= 0.15 && Math.round(c.crit * 100) + '% crit', c.counter && 'counters ' + Math.round(c.counter * 100) + '%', c.aim && 'ACC ' + Math.round(c.aim.acc * 100) + (c.aim.miss < 1 ? ' · miss −' + Math.round((1 - c.aim.miss) * 100) + '%' : ''), c.parries && c.parries + (c.parries > 1 ? ' parries' : ' parry') + '/turn'].filter(Boolean);
  const worn = later ? '' : profile.variantOf(type), pic = later ? monsterThumb(type) : worn ? inkPic(type, worn) : tilePic(type);   // a silhouette needs the cut-out figure, not the framed portrait
  t.innerHTML = (later ? '<span class="pic sil"><img alt="" src="' + pic + '"></span>' : '<img class="pic' + (pic && !worn ? ' art' : '') + '" alt="" src="' + (pic || monsterThumb(type)) + '">') + '<div class="tx"><div class="nm">' + c.name + '<i>' + elemLabel(c.element).toUpperCase() + '</i></div>' +
    (inkLooks(type).length ? '<span class="vchip" data-ink="' + type + '"' + (worn ? ' style="--v:' + VARIANTS[worn].color + '"' : '') + '>★ ' + (worn ? VARIANTS[worn].name : 'Normal') + ' ▸</span>' : '') +
    (later ? '<div class="fullG">' + DEMO_LOCK.toUpperCase() + '</div>' : '') + '<div class="clsrow">' + classBadge(c) + '</div>' +
    '<div class="cl">' + (c.turnsInto ? '✦ Transform · ★ ULT' : c.ability ? '✦ ' + c.ability.name : c.special ? '◆ ' + c.special.name : 'Raw stats') + (monsterUltOf(type) ? ' · ★ ULT' : '') + ' · ' + c.hp + ' HP · ' + c.atk + ' ATK</div>' +
    '<div class="ds">' + c.role + (perks.length ? ' · ' + perks.join(' · ') : '') + '</div>' +
    '<div class="mv">➜ ' + moveLabel(c) + '</div>' +
    '<div class="stats">' + bar('HP', 'hp') + bar('ATK', 'atk') + bar('DEF', 'def') + bar('MOV', 'move') + bar('RNG', 'range') + '</div>' +
    (c.ability ? '<div class="ab">✦ ' + c.ability.name + ' (' + c.ability.cost + ' AP): ' + moreHTML(shortSkill(c.ability), c.ability.desc, true) + '</div>' : '') +
    (big ? '<div class="ab">✦ TRANSFORM (free, from turn 1 on): the beast for the rest of the fight, ' + big.hp + ' HP, ' + big.atk + ' ATK, ' + big.def + ' DEF, Move ' + big.move + '.</div>' + [big.ability, big.ability2].map((a) => '<div class="ab">✦ ' + a.name + ' (' + a.cost + ' AP, as the beast): ' + moreHTML(shortSkill(a), a.desc, true) + '</div>').join('') + '<div class="ab">★ ULT ' + monsterUltOf(c.turnsInto).name + ' (as the beast): ' + moreHTML(monsterUltOf(c.turnsInto).short + '.', monsterUltOf(c.turnsInto).desc, true) + '</div>' : '') +
    (c.shield ? '<div class="ab">✦ ' + c.shield.name + ' (1 to 3 AP): ' + moreHTML(shortSkill(c.shield), c.shield.desc, true) + '</div>' : '') +
    (c.special ? '<div class="sp">◆ ' + c.special.name + ' (' + c.special.cost + ' AP dash): ' + moreHTML(shortSkill(c.special), c.special.desc, true) + '</div>' : '') +
    (monsterUltOf(type) ? '<div class="ab">★ ULT ' + monsterUltOf(type).name + ': ' + moreHTML(monsterUltOf(type).short + '.', monsterUltOf(type).desc, true) + '</div>' : '') +
    (!c.ability && !c.special && !big ? '<div class="na">No ability — strong raw stats instead.</div>' : '') + '</div>' +
    '<span class="badge">' + (locked ? '🔒' : leads(type) ? 'LEADS' : on ? 'IN' : 'ADD') + '</span>';
  return t;
}
// v2.247 once your squad has scrolled off the top: a back arrow next to the search and the squad small next to DONE (`.stuck`)
const teamSheet = document.querySelector('#team .sheet');
function teamScrolled() { teamSheet.classList.toggle('stuck', teamSheet.scrollTop > $('teamSlots').offsetTop + $('teamSlots').offsetHeight / 2); }
teamSheet.addEventListener('scroll', teamScrolled, { passive: true });
let sayT = 0;   // why a tap did nothing, for a moment instead of the small squad
function teamSay(text) { $('teamInfo').textContent = text; teamSheet.classList.add('say'); clearTimeout(sayT); sayT = setTimeout(() => teamSheet.classList.remove('say'), 4000); }
function paintTeam() {
  const slots = $('teamSlots'), list = $('teamRoster'); slots.innerHTML = ''; list.innerHTML = '';
  // A Colossus fills 2 slot boxes.
  teamDraft.forEach((type, i) => {
    const b = document.createElement('button'); b.className = 'tslot full' + (squadCost(type) > 1 ? ' wide' : '');
    b.dataset.type = type; b.style.setProperty('--rc', hexOf(CONFIG.elements[CONFIG.monsters[type].element].color));
    const worn = profile.variantOf(type), pic = worn ? inkPic(type, worn) : tilePic(type);
    b.innerHTML = '<img' + (pic && !worn ? ' class="art"' : '') + ' alt="' + CONFIG.monsters[type].name + '" src="' + (pic || monsterThumb(type)) + '">';
    b.addEventListener('click', () => { teamDraft.splice(i, 1); sfx.deselect(); paintTeam(); });
    slots.appendChild(b);
  });
  slots.className = 'tslots n' + teamSize;
  $('teamKicker').textContent = teamSize === TEAM_SIZE ? (inStory() ? 'STORY TEAM · ' : '') + 'CHOOSE 5 FIGHTERS' : teamSize + 'V' + teamSize + ' SQUAD · CHOOSE ' + teamSize + (teamSize > 1 ? ' FIGHTERS' : ' FIGHTER');
  for (let i = teamSlots(teamDraft); i < teamSize; i++) { const b = document.createElement('button'); b.className = 'tslot'; b.textContent = 'EMPTY'; slots.appendChild(b); }
  list.classList.toggle('compact', settings.teamView !== 'details');
  $('btnTeamView').textContent = settings.teamView === 'details' ? 'COMPACT' : 'DETAILS';
  paintTeamChips(); presetsUI.paintButton(!inStory(), presetNow());
  const q = $('teamSearch').value.trim().toLowerCase(), chip = TEAM_CHIPS.find((c) => c.id === teamChip) || TEAM_CHIPS[0];
  let shown = 0;
  for (const type of DEMO_ON ? demoOrder(ROSTER) : ROSTER) {
    const on = teamDraft.includes(type), t = monsterTile(type, on);
    const hit = chip.test(CONFIG.monsters[type], on) && (!q || q.split(/\s+/).every((w) => (t.textContent + ' ' + type).toLowerCase().includes(w)));
    if (!hit) t.classList.add('hidden'); else shown++;
    t.addEventListener('click', (e) => {
      if (e.target.closest('.vchip')) { const all = ['', ...inkLooks(type)]; profile.setVariant(type, all[(all.indexOf(profile.variantOf(type)) + 1) % all.length]); sfx.select(); paintTeam(); return; }
      if (!profile.isUnlocked(type)) { sfx.error(); teamSay(CONFIG.monsters[type].name + (profile.demoLocked(type) ? ': ' : inStory() ? ' hasn\'t joined your story yet. ' : ' is locked. ') + profile.unlockHint(type)); return; }
      if (leads(type)) { sfx.error(); teamSay(COMMANDERS[personOf(type)].name + ' already leads your team. Pick another commander first, then ' + CONFIG.monsters[type].name + ' can join the squad.'); return; }
      if (on) { teamDraft.splice(teamDraft.indexOf(type), 1); sfx.deselect(); }
      else if (teamSlots(teamDraft) + squadCost(type) <= teamSize) { teamDraft.push(type); sfx.select(); if (CONFIG.monsters[type].roster) myLazyArt([type]).then(() => { idleKey = null; if ($('team').classList.contains('hidden')) { if (menuOpen) refreshIdle(); } else paintTeam(); }); }
      else { sfx.error(); teamSay(squadCost(type) > 1 ? CONFIG.monsters[type].name + ' needs 2 free slots. Tap a fighter of yours to bench them first.' : 'Team is full. Tap a fighter of yours to bench them first.'); return; }
      paintTeam();
    });
    list.appendChild(t);
  }
  $('teamNone').classList.toggle('hidden', shown > 0);
  const n = teamSlots(teamDraft);
  $('teamMini').innerHTML = [...slots.children].map((b) => (b.firstElementChild ? '<span data-type="' + b.dataset.type + '" style="--rc:' + b.style.getPropertyValue('--rc') + '"><img alt="' + b.firstElementChild.alt + '" src="' + b.firstElementChild.src + '"></span>' : '<span class="no"></span>')).join('');
  teamSheet.classList.remove('say'); teamScrolled();
  $('teamInfo').textContent = n === teamSize ? 'Ready: ' + teamSummaryText(teamDraft) : 'Fill ' + (teamSize - n) + ' more slot' + (teamSize - n > 1 ? 's' : '') + ' (' + n + '/' + teamSize + ')';
  $('btnTeamDone').textContent = n === teamSize ? 'DONE' : 'FILL ' + (teamSize - n) + ' MORE';
}
/* team presets (v2.215): presets.js has the ready-made teams, profile.myTeams the player's own, presetsUI.js the page. Free modes only: Story mode has the people you earned. */
const presetGet = (id) => PRESETS[id] || profile.myTeams.find((t) => t.id === id);
const presetSquad = (id, n) => (PRESETS[id] ? presetTeam(id, n) : profile.fitTeam(presetGet(id).squad, n, presetGet(id).cmd));
const presetNow = () => [...PRESET_IDS, ...profile.myTeams.map((t) => t.id)].find((id) => { const p = presetGet(id); return p.cmd === profile.commander && sameTeam(presetSquad(id, teamSize), teamDraft || []); }) || null;
// Sets the squad for this fight size. A ready-made one also for the sizes the game itself brings (3v3, 5v5, 6v6) where you never built one of your own.
function usePreset(id) {
  const p = presetGet(id), was = settings.oldTeam || { teams: {} }, kept = [];
  if (!presetNow()) was.cmd = profile.commander;
  const next = [];   // the leader first: whoever leads can't be on the squad
  for (const n of new Set([teamSize, ...(PRESETS[id] ? [3, 5, 6] : [])])) {
    const mine = profile.ownTeam(n);
    if (n !== teamSize && mine) { kept.push(n + 'v' + n); continue; }
    if (mine || !was.teams[n]) was.teams[n] = profile.teamFor(n);
    next.push(n);
  }
  profile.setCommander(p.cmd); for (const n of next) profile.setTeamFor(n, presetSquad(id, n));
  settings.oldTeam = was; saveSettings(); presetDone(p.name + ' is ready, ' + COMMANDERS[p.cmd].name + ' leads.' + (kept.length ? ' Your own ' + kept.join(' and ') + ' squad stays.' : ''));
}
function presetBack() {
  const was = settings.oldTeam; delete settings.oldTeam;
  if (was.cmd) profile.setCommander(was.cmd);
  for (const [n, t] of Object.entries(was.teams)) profile.setTeamFor(+n, t);
  saveSettings(); presetDone('Your old team is back.');
}
function presetDone(text) {
  teamDraft = profile.teamFor(teamSize); idleKey = null; paintTeam(); $('teamInfo').textContent = text; teamSheet.scrollTop = 0;
  myLazyArt().then(() => { idleKey = null; if (menuOpen) refreshIdle(); });
}
const presetsUI = initPresetsUI({
  sfx, covered: () => pf.isOpen(), size: () => teamSize, on: presetNow, open: (id) => !DEMO_ON || !PRESETS[id] || !!PRESETS[id].demo, get: presetGet, squad: presetSquad, use: usePreset, canGoBack: () => !!settings.oldTeam, goBack: presetBack,
  mine: () => profile.myTeams, full: () => teamSlots(teamDraft) === teamSize, changed: () => paintTeam(),
  save: (name, id) => profile.saveMine(id ? { name } : { name, cmd: profile.commander, squad: teamDraft }, id), drop: (id) => profile.dropMine(id),
  pic: (t, locked) => (locked ? monsterThumb(t) : tilePic(t) || monsterThumb(t)), nameOf: (t) => CONFIG.monsters[t].name, cmdName: (id) => COMMANDERS[id].name,
  face: (id, locked) => { const q = !locked && portraitEntry(id); return q ? q.src : monsterThumb('symbol', 'player', 128, id); }
});
// v2.28 quick filters: one active chip at a time; the search box matches any text on a tile (name, element,
// class, ability, perks), every word must match.
const TEAM_CHIPS = [
  { id: 'all', label: 'ALL', test: () => true },
  { id: 'in', label: 'IN TEAM', test: (c, on) => on },
  ...['Fire', 'Water', 'Wood', 'Light', 'Dark'].map((el) => ({ id: el, label: el.toUpperCase(), color: hexOf(CONFIG.elements[el].color), test: (c) => c.element === el })),
  { id: 'Neutral', label: '⚙ HUMAN', color: hexOf(CONFIG.elements.Neutral.color), test: (c) => c.element === 'Neutral' },
  ...Object.entries(CLASS_INFO).map(([k, v]) => ({ id: k, label: v.icon + ' ' + v.label, color: v.color, test: (c) => c.unitClass === k })),
  { id: 'ability', label: '✦ ABILITY', color: '#ffd36b', test: (c) => !!c.ability || !!c.turnsInto }
];
let teamChip = 'all';
function paintTeamChips() {
  const box = $('teamChips');
  if (!box.childElementCount) {
    for (const c of TEAM_CHIPS) {
      const b = document.createElement('button'); b.className = 'tchip'; b.dataset.chip = c.id; b.textContent = c.label;
      if (c.color) b.style.setProperty('--cc', c.color);
      b.addEventListener('click', () => { teamChip = teamChip === c.id ? 'all' : c.id; sfx.select(); paintTeam(); });
      box.appendChild(b);
    }
  }
  for (const b of box.children) b.classList.toggle('on', b.dataset.chip === teamChip);
}
function openTeam(size) {
  teamSize = size || squadN(); teamDraft = profile.teamFor(teamSize); teamChip = 'all'; $('teamSearch').value = '';
  $('team').classList.remove('hidden'); paintTeam(); $('teamChips').scrollLeft = 0;
  teamSheet.scrollTop = 0; teamScrolled();
}
// Back arrow / double tap / Esc: keeps the team if it is a full 5, otherwise leaves the saved team as it was.
function exitTeam() {
  if ($('team').classList.contains('hidden')) return;
  const changed = JSON.stringify(teamDraft) !== JSON.stringify(profile.teamFor(teamSize)), saved = changed && profile.setTeamFor(teamSize, teamDraft);
  sfx.deselect(); $('teamSearch').blur(); $('team').classList.add('hidden');
  if (ex && ex.active) { ex.paintSquad(); if (saved) ex.toast('Team saved. Your next fight uses it.'); return; }
  paintMenu();
  if (saved && started && !state.winner) logLine('Team saved. It joins the next fight (Restart to use it now).');
}
$('btnTeam').addEventListener('click', () => { unlock(); sfx.select(); openTeam(); });
$('btnTeamBack').addEventListener('click', exitTeam);
$('btnTeamBack2').addEventListener('click', exitTeam);
$('teamMini').addEventListener('click', () => { sfx.select(); teamSheet.scrollTo({ top: 0, behavior: 'smooth' }); });
$('btnTeamView').addEventListener('click', () => { settings.teamView = settings.teamView === 'details' ? 'compact' : 'details'; saveSettings(); sfx.select(); paintTeam(); });
$('teamSearch').addEventListener('input', () => paintTeam());
$('teamSearch').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
{
  let lastUp = null;
  $('team').addEventListener('pointerup', (e) => {
    if (e.target.closest('button, input')) { lastUp = null; return; }
    const now = performance.now();
    if (lastUp && now - lastUp.t < 380 && Math.hypot(e.clientX - lastUp.x, e.clientY - lastUp.y) < 40) { lastUp = null; exitTeam(); return; }
    lastUp = { t: now, x: e.clientX, y: e.clientY };
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('team').classList.contains('hidden') && document.activeElement !== $('teamSearch')) { e.preventDefault(); exitTeam(); } });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && pf.isOpen() && !($('team').classList.contains('hidden') && $('ready').classList.contains('hidden'))) { e.preventDefault(); e.stopImmediatePropagation(); pf.close(); } }, true);
  // v2.247 (Justin) hold somebody's picture here or on the presets page: their full card, like holding a piece in a fight
  let hold = null; const drop = () => { if (hold) clearTimeout(hold.t); hold = null; };
  for (const box of [$('team'), $('ready')]) {
    box.addEventListener('pointerdown', (e) => {
      drop(); const el = e.target.closest('[data-type]'), type = el && el.dataset.type; if (!type || e.button || e.target.closest('.vchip') || profile.demoLocked(type)) return;
      hold = { x: e.clientX, y: e.clientY, id: e.pointerId, t: setTimeout(() => { hold.up = true; const hp = CONFIG.monsters[type].hp; sfx.select(); pf.openMonster({ type, team: 'player', hp, maxHp: hp, alive: true }); }, HOLD_MS) };
    });
    box.addEventListener('contextmenu', (e) => { if (e.target.closest('[data-type]')) e.preventDefault(); });
  }
  addEventListener('pointermove', (e) => { if (hold && !hold.up && e.pointerId === hold.id && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > slop(e)) drop(); }, true);
  addEventListener('pointerup', () => { if (hold && hold.up) swallowClick = performance.now() + 500; drop(); }, true);
  addEventListener('pointercancel', drop, true);
}
$('btnTeamDone').addEventListener('click', () => {
  if (!profile.setTeamFor(teamSize, teamDraft)) { sfx.error(); return; }
  sfx.select(); $('team').classList.add('hidden'); paintMenu();
  if (started && !state.winner) logLine('Team saved. It joins the next fight (Restart to use it now).');
});

pf = initProfiles({
  profile, sfx, CONFIG, cfgOf, STAGES, ROSTER, thumb: monsterThumb, portraitOf, foeLook,
  isReached: (i) => stageOpen(profile.ladderCleared, i),
  inspected: () => U(insp),
  ultInfo: (team) => state.cmd && state.cmd[team] ? { pct: ultPct(state, team), used: ultUsed(state, team), cd: ultCd(state, team), cooldown: ultDef(state, team).cooldown || 0, def: swapped(state, team) ? ultDef(state, team) : null } : null,
  onClose: () => { if (menuOpen) paintMenu(); refreshUI(); }, canLook, look: startLook
});
const paintExtras = initResultExtras();
dailyUI = initDailyUI({
  save: daily, sfx, unlock, dev: DEV, start: startDaily, nameOf: (t) => CONFIG.monsters[t].name, cmdName: (id) => COMMANDERS[id].name,
  pic: (t) => tilePic(t) || monsterThumb(t), face: (id) => { const p = portraitEntry(id); return p ? p.src : monsterThumb('symbol', 'player', 128, id); }, blocked: () => started && !state.winner
});
initSkillText(sfx);
col = initColiseumUI({
  profile, sfx, tester: TESTER, roster: ROSTER, nameOf: (t) => CONFIG.monsters[t].name, thumb: (t, v) => (v ? inkPic(t, v) : tilePic(t) || monsterThumb(t)),
  changed: () => { idleKey = null; paintMenu(); },
  fresh: (on) => { if (on !== undefined && !!settings.flexNew !== on) { settings.flexNew = on; saveSettings(); } return !!settings.flexNew; }
});
// Who one of the four's ULT catches, in one line (the aim bar).
function heroText(u, at = u) {
  const m = monsterUltOf(u.type), c = heroCaught(state, u, at.x, at.z), names = (l) => l.filter((o) => !unseen(o)).map(nm).join(', '), foes = names(c.foes), own = names(c.own);
  if (m.play === 'quake') return foes ? '<b>' + m.dmg + '</b> damage, burning and thrown back: <b>' + foes + '</b>.' : 'Nobody stands there.';
  if (m.play === 'deadeye') return foes ? '<b>' + c.foes.filter((o) => !unseen(o)).map((o) => nm(o) + ' ' + deadEyeDmg(u, o, m)).join(', ') + '</b> damage' + (c.foes.some((o) => o.id === u.contract) ? '.' : '. With a contract on somebody they would take ' + m.marked + '.') : 'Nobody in sight within ' + m.radius + ' tiles.';
  if (m.play === 'slam') return foes ? '<b>' + m.dmg + '</b> damage, no skills or ULTs for a turn: <b>' + foes + '</b>. She lands here and stays.' : 'She lands here, but nobody stands next to it.';
  if (m.play === 'wave') return foes ? '<b>' + crossDamage(u, m) + '</b> damage: <b>' + foes + '</b>.' : 'Nobody stands there.';
  if (m.play === 'burst') return (foes ? '<b>' + m.dmg + '</b> damage: <b>' + foes + '</b>.' : 'No enemy is close enough.') + ' Your people nearby are freed from whatever holds or weakens them.';
  if (m.play === 'ward') return 'A shield for the next ' + m.ward + ' damage: <b>' + own + '</b>.';
  if (m.play === 'break') return foes ? 'Freezes <b>' + foes + '</b> until your next turn.' : 'Nobody there she can freeze.';
  return (own ? 'Stronger: <b>' + own + '</b>. ' : '') + (foes ? 'No skills: <b>' + foes + '</b>.' : '') || 'Nobody stands there.';
}
// v2.230 Valen's ULT in words (Justin: "not explained well"): who comes back, how long there is, and why not.
const turnsLeft = (n) => (n <= 1 ? 'last turn' : '2 turns left'), fallenMates = () => fallenOf(state, 'player').filter((f) => !isBones(f));
function deadLine(v) {   // one line in the ULT list
  const l = fallenMates(), names = l.map(nm).join(', ');
  if (!l.length) return state.units.some((f) => !f.alive && f.team === 'player' && isBones(f) && f.fell) ? 'Only skeletons fell: it waits for a teammate' : 'No teammate has fallen yet';
  return mUltCharged(state, v) ? 'Brings back ' + names + ' · ' + turnsLeft(Math.min(...l.map((f) => f.fell))) : names + (l.length > 1 ? ' wait' : ' waits') + ' until this is full';
}
function deadText(v) {   // his own panel
  const up = risingNow(state, v).map((r) => U(r.id)), who = up.filter((f) => !isBones(f)), n = up.length - who.length, out = fallenMates().filter((f) => !up.includes(f));
  return 'Back next to him: <b>' + who.map((f) => nm(f) + '</b> (' + turnsLeft(f.fell)).join('), <b>') + ')' + (n ? ' and ' + n + ' skeleton' + (n > 1 ? 's' : '') : '') + '. Teammates at half health. They act from your next turn on.' + (out.length ? ' No free tile near him for ' + out.map(nm).join(', ') + '.' : '');
}
const deadUlt = () => { const v = ultMode === 'mself' && cu && U(cu.unit()), m = v && monsterUltOf(v.type); return m && m.play === 'dead' ? v : null; };
cu = initCommanderUI({
  has: (t) => ROSTER.some((r) => r === t || Object.values(CONFIG.monsters[r].forms || {}).includes(t) || CONFIG.monsters[r].turnsInto === t),   // in the game for this player, forms too
  profile, sfx, thumb: monsterThumb,
  status: () => {
    if (!started || menuOpen) return null;
    if (!state.cmd || !state.cmd.player) return null;
    const id = state.cmd.player, c = COMMANDERS[id], def = ultDef(state, 'player'), cool = def.cooldown || 0, turnUsed = ultThisTurn(state, 'player');
    const me = symbolOf(state, 'player'), cd = ultCd(state, 'player'), used = ultUsed(state, 'player'), frozen = !!(me && isFrozen(me)), down = !!(state.field && state.field.player && !fieldLeader(state, 'player'));   // v2.63 fallen field commander = his ULT is gone
    // Everybody on the team who has a ULT, commander first; why = what keeps it from being used right now.
    const options = [{ key: 'cmd', cmd: id, ult: def, name: def.name, who: c.name, short: def.short || '', ready: ultReady(state, 'player'), gone: used || down, why: down ? 'FALLEN' : used ? 'USED' : frozen ? 'FROZEN' : cmdHalted(state, 'player') ? 'STOPPED' : cd ? 'CD ' + cd : turnUsed ? 'NEXT TURN' : ultReady(state, 'player') ? null : ultPct(state, 'player') + '%', pct: cool ? Math.round(100 * (1 - cd / cool)) : ultPct(state, 'player'), uses: cool ? 1 : def.uses || 1, left: ultLeft(state, 'player') }];
    for (const u of state.units) {
      const m = u.team === 'player' && !u.cmd && !isProp(u) && monsterUltOf(u.type); if (!m) continue;
      const dead = m.play === 'dead', spent = mUltSpent(state, u), gone = spent || !u.alive, no = gone ? null : mUltBlocked(state, u), full = mUltCharged(state, u) && !turnUsed;
      options.push({ key: u.id, type: u.type, name: m.name, who: nm(u), short: dead && !gone ? deadLine(u) : m.short, gone, ready: !gone && !no && full, why: spent ? 'USED' : !u.alive ? 'FALLEN' : no ? (justIn(state, u) ? 'NEXT TURN' : dead && no === 'nobody down' ? (mUltCharged(state, u) ? 'FULL' : mUltPct(state, u) + '%') : no === 'halted' ? 'STOPPED' : no.toUpperCase()) : full ? null : turnUsed && mUltCharged(state, u) ? 'NEXT TURN' : mUltPct(state, u) + '%', pct: mUltPct(state, u), uses: m.uses, left: mUltLeft(state, u) });
    }
    const open = options.filter((o) => !o.gone), pct = Math.min(100, Math.max(0, ...open.map((o) => o.pct)));
    return { cmd: id, options, turnUsed, left: options.some((o) => !o.gone), ready: options.some((o) => o.ready), pct, domes: domesNow(), maxSize: ultMaxSize(state, 'player'), pen: def.id === 'crimsonWave' ? waveDamage(state, 'player') : 0, cd: down ? 0 : cd, frozen, down, canAct: playerCanAct() };
  },
  targets: aimTargets, aimAt: (k, id) => aimAt(id),
  heroSelf: (id) => { const u = U(id); return atOnce(u.type) ? heroText(u) : monsterUltOf(u.type).play === 'dead' ? deadText(u) : ''; },
  poolCaught: (id, t) => { if (atOnce(U(id).type)) return heroText(U(id), t); const r = monsterUltOf(U(id).type).radius, who = livingUnits(state, 'enemy').filter((f) => !unseen(f) && tilesOf(f).some((q) => Math.max(Math.abs(q.x - t.x), Math.abs(q.z - t.z)) <= r)); return who.length ? 'Catches <b>' + who.map(nm).join(', ') + '</b>.' : 'Nobody stands there.'; },
  onMode: (m) => { ultMode = m; skyFocus = aimedAt = null; if (m) { sel = insp = target = null; aim = aimPick = null; ringId = null; } refreshUI(); },
  rowVictims: (z) => sandsVictims(state, 'player', z).length,
  areaCaught: (x, z, size, effect) => { const v = ultAreaVictims(state, 'player', { x, z, size, effect }); return { foes: v.filter((u) => u.team === 'enemy').length, mine: v.filter((u) => u.team === 'player').length }; },
  doomed: (under) => livingUnits(state, 'enemy').filter((f) => doomedBy(state, 'player', f, under)).length,
  unitPic: (type) => portraitOf(type) || monsterThumb(type, 'player', 128),
  unitName: (id) => { const u = U(id); return u && u.alive ? nm(u) : null; },
  fallen: () => ultTargets(state, 'player').filter((t) => t.unitId).map((t) => { const u = U(t.unitId); return { id: u.id, type: u.type, name: nm(u) }; }),
  ultWarn: (t) => (ultDodged(state, 'player', t) ? ' <b style="color:#ff9a8a">She will dive away from it. Hurt her first (' + state.goal.dive.hurt + ' HP in one turn), then she can\'t.</b>' : ''),
  use: (target) => playerUlt(target),
  useMonster: (id, t) => playerMUlt(id, t),
  panicCaught: (id) => { const u = U(id), l = panicList(state, u).filter((o) => !unseen(o)), who = (t) => l.filter((o) => (o.team === 'player') === t).map(nm).join(', '); const bit = panicFoes(state, u).filter((o) => !unseen(o)).map(nm).join(', '); return (who(false) ? 'Freezes: <b>' + who(false) + '</b>.' : 'No enemy to freeze.') + (bit ? ' ' + monsterUltOf(u.type).dmg + ' damage: <b>' + bit + '</b>.' : '') + (who(true) ? ' <b style="color:#ff9a8a">Yours too: ' + who(true) + '.</b>' : ''); },
  jetCaught: (id, t) => { const u = U(id), l = jetAt(state, u, monsterUltOf(u.type).reach, t.x, t.z) || [], who = livingUnits(state, 'enemy').filter((f) => !unseen(f) && tilesOf(f).some((q) => l.some((a) => a.x === q.x && a.z === q.z))); return who.length ? 'In the fire: <b>' + who.map(nm).join(', ') + '</b>.' : 'Nobody stands there.'; },
  pick: (id) => select(id), shieldSizes, shieldInfo, useShield: (u, size, x, z) => playerShield(u, size, x, z),
  domeInfo, useDome: (kind, x, z) => playerDome(kind, x, z),
  story: inStory, onSkin: () => myLazyArt().then(() => { if (menuOpen) refreshIdle(); }),
  squad: () => myTeam(),
  monsterName: (t) => CONFIG.monsters[t].name,
  refresh: () => refreshUI(),
  log: (t) => logLine(t),
  onChange: () => { if (menuOpen) paintMenu(); }
});
// Ladder fights open with the rival's profile card; FIGHT! starts the match.
// v2.129 the ranked climb (ranked.js) is the ladder's first tab; the five rivals keep theirs.
function onRanked() { return settings.mode === 'ladder' && (settings.climb || (window.__e2eStages ? 'stages' : 'ranked')) === 'ranked'; }
const fieldName = (f) => (f.stage >= 0 ? (STAGES[f.stage].arena ? ARENAS[STAGES[f.stage].arena].name : STAGES[f.stage].theme) : ARENAS[f.map].name);
function foeCard(f, hide = hidesSquad(profile.rank)) {
  const r = f.rival >= 0 ? rivalOf(f.rival) : null, pic = (t) => ({ name: CONFIG.monsters[t].name, img: tilePic(t) || monsterThumb(t, 'enemy') });
  const p = r ? null : portraitEntry(f.cmd);
  return { name: r ? r.name : COMMANDERS[f.cmd].name, sub: r ? r.title : COMMANDERS[f.cmd].title || 'Challenger', img: r ? r.img : p ? p.src : monsterThumb('symbol', 'enemy', 128, f.cmd), px: !!r, map: fieldName(f), kind: f.kind, style: STYLES[playstyle(f.team || ORIGINAL_TEAM)], team: hide ? null : (f.team || ORIGINAL_TEAM).map(pic), play: f.word };
}
let rankNote = '';   // why points went missing outside of a fight's end
function paintRanked() {
  const rec = profile.rank;
  $('rankCard').innerHTML = rankCardHTML(rec, foeCard(foeFor(rec)), rankNote, profile.rankStop) + (DEV ? '<div class="seg xtra" style="margin-top:9px"><button id="btnDevRank">DEV: NEXT RANK</button><button id="btnDevDoor">DEV: RANK-UP FIGHT</button><button id="btnDevKind">DEV: NEXT KIND</button></div>' : '');
  pages.fold($('rankCard'), 'rank');
  if (!DEV) return;
  const jump = (div, pts, gate) => { profile.setRank({ ...rec, swap: null, div, pts, gate, streak: 0 }); idleKey = null; sfx.select(); paintMenu(); }, i = rankIndex(rec.div);
  $('btnDevRank').addEventListener('click', () => { const n = (i + 1) % RANKS.length; jump(n * DIVS, 0, n); });
  $('btnDevKind').addEventListener('click', () => { profile.setRank({ ...rec, swap: null, n: rec.n + 1 }); idleKey = null; sfx.select(); paintMenu(); });
  $('btnDevDoor').addEventListener('click', () => { const n = Math.min(i, RANKS.length - 2); jump(n * DIVS + DIVS - 1, 100, n); });
}
$('segClimb').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.climb = v.dataset.v; saveSettings(); sfx.select(); paintMenu(); });
// A ranked fight is over (or you walked out of it): exactly once per fight.
function settleRanked(result) { if (!match.foe || match.paid) return null; match.paid = true; const before = profile.rank, s = profile.settleRank(result), gold = result === 'win' ? REROLL.win : 0; if (gold) ex.save.addGold(gold); rankNote = ''; return { before, s, gold, gift: ex.save.rankGift(profile.rank.best) }; }
function paintRankResult(r) {
  let box = $('resultRank'); if (!box) { box = document.createElement('div'); box.id = 'resultRank'; $('resultText').after(box); }
  box.classList.toggle('hidden', !r); if (!r) return;
  box.innerHTML = rankResultHTML(r.before, r.s, foeCard(foeFor(r.s.rec)), profile.rankStop, r.gold) + (r.gift ? '<p class="rkNext"><b>★ STORY LEVEL ' + ex.save.level + '</b> A present for your promotion. Spend the point in Story mode, YOUR PASSIVE.</p>' : ''); blog.add('Ranked: ' + (profile.rankDone ? rankName(r.s.rec.div) + ', the top of the demo.' : (r.s.delta >= 0 ? '+' : '−') + Math.abs(r.s.delta) + ' points. ' + rankName(r.s.rec.div) + '.'), r.s.delta >= 0 ? 'p' : 'e');
}
const ladderStageIdx = () => Math.max(0, Math.min(STAGES.length - 1, !DEV && profile.ladderCleared < settings.stage ? profile.ladderCleared : settings.stage));
function startFight() { wildEnc = null; if (settings.mode === 'story' && ex) { if (newStory()) { beginStory(); return; } sfx.select(); if (started) resetToIdle(); backToHub(); return; } if (settings.mode === 'ladder' && !onRanked() && pf) pf.showRival(ladderStageIdx(), { onFight: newGame }); else if (onRanked() && !window.__e2eNoPre) { sfx.select(); pre.open(); } else newGame(); }
// v2.245 the pre-game page of Ranked (prefightUI.js): from the menu and from NEXT FIGHT on the result screen.
const leftRanked = () => !!waiting && waiting.match.mode === 'ranked' && !waiting.state.winner;
pre = initPrefight({
  sfx, unlock,
  data: () => {
    const rec = profile.rank, me = portraitEntry(profile.commander);
    return { rec, stop: profile.rankStop, foe: foeCard(foeFor(rec)), note: rankNote, gold: ex.save.gold, cost: REROLL.cost, can: canReroll(rec), left: leftRanked(),
      me: { name: COMMANDERS[profile.commander].name, img: me ? me.src : monsterThumb('symbol', 'player', 128, profile.commander) }, team: myTeam().map((t) => ({ name: CONFIG.monsters[t].name, img: tilePic(t) || monsterThumb(t) })), bench: rankBench().map((t) => ({ name: CONFIG.monsters[t].name, img: tilePic(t) || monsterThumb(t) })) };
  },
  picking: () => subsUI.picking(),
  seat: (i) => { const b = rankBench(); sfx.select(); subsUI.openPicker(i, benchCards(myTeam(), b[i])); },
  reroll: () => { if (leftRanked() || !canReroll(profile.rank) || !ex.save.spend(REROLL.cost)) return false; profile.rerollRank(); paintMenu(); return true; },
  team: () => openTeam(), commander: () => $('btnCommander').click(),
  // An unfinished fight counts as lost the moment another one starts. That can change who is waiting, so show it before going in.
  fight: () => { if (leftRanked()) { dropWaiting(true); paintMenu(); return false; } wildEnc = null; newGame(); updateMusic(); return true; }
});

function paintLadder() {
  const bar = $('ladderBar'); bar.innerHTML = '';
  const cl = profile.ladderCleared;
  if (!DEV && settings.stage > cl) settings.stage = cl;
  STAGES.forEach((st, i) => {
    const b = document.createElement('button');
    const un = stageOpen(cl, i), done = i < cl;
    b.className = 'node ' + (done ? 'cleared' : un ? 'open' : 'locked') + (i === settings.stage ? ' sel' : '') + (i === STAGES.length - 1 ? ' boss' : '');
    b.dataset.i = i; b.setAttribute('aria-label', 'Stage ' + st.id + ' ' + st.name + (done ? ' cleared' : un ? '' : ' locked'));
    b.innerHTML = '<span class="dot">' + (done ? '✓' : un ? st.id : '🔒') + '</span><span>' + st.short.toUpperCase() + '</span>';
    b.addEventListener('click', () => { if (!un) { sfx.error(); return; } settings.stage = i; saveSettings(); sfx.select(); paintMenu(); });
    bar.appendChild(b);
  });
  $('ladderCount').textContent = Math.min(cl, STAGES.length) + '/' + STAGES.length + ' CLEARED' + (DEV ? ' · DEV: ALL OPEN' : '');
  const st = STAGES[settings.stage], r = st.reward;
  $('stageInfo').innerHTML = rivalCardHTML(rivalOf(settings.stage)) + '<h3>Stage ' + st.id + ' · ' + st.name + '</h3><div class="th">' + st.theme.toUpperCase() + '</div><p class="xtra">' + st.blurb + '</p><div class="meta xtra">' + st.rules + (settings.stage < cl ? '' : '<br><b>Prize:</b> ' + rivalOf(settings.stage).name + '\'s picture for your profile') + (!CARDS_ON ? '' : '<br><b>Reward:</b> pick 1 of 3 cards' + (r.guaranteeUncommon ? ', at least one uncommon or better' : '') + (r.bonusLevelChance ? ' · ' + Math.round(r.bonusLevelChance * 100) + '% chance of bonus levels' : '') + '<br><b>Enemy deck:</b> ' + st.cards.map((c) => CARDS[c.id].icon + ' ' + CARDS[c.id].name + (CARDS[c.id].max > 1 ? ' ' + c.level : '')).join(' · ')) + '</div>';
  pages.fold($('stageInfo'), 'stage');
}
// v2.50 Story mode in the MODE picker; v2.83 the places are pins on Justin's atlas (travelMap.js). A place is reached
// when an open exit leads there. Picking one sets where EXPLORE drops you; story fights always use the 5-slot team.
const STORY_ZONES = ['square', 'ashford', 'khemet', 'market', 'therma', 'outskirts', 'south', 'tollbridge'].filter((id) => TESTER || !ZONES[id].tester);
const STORY_BLURB = {
  square: 'Ashford\'s old art quarter, where the story begins. Marble, paint and a good market, with the smoke of the slums at the edge.',
  ashford: 'The slums of Ashford. Clear the wild yard to open the Khemet Border Gate, and recruit the street gangs.',
  khemet: 'The Border Necropolis. Beat the packs, then break the Seal: Ankhara waits in the Temple.',
  therma: 'Therma City, the Northeast Territory. Push through the cordon to reach Mayor Therma.',
  outskirts: 'Outside the south gate. People wait in line for a pass, the lights keep going out, and there is a bar with a shooting gallery.',
  market: 'The first way into the main city from the West, and where Quotas are bought and sold. Break the Seal of Khemet to take the viaduct.',
  tollbridge: 'The old stone bridge out of Ashford, and the road that goes on to the northeast. Quota goons charge everybody who wants across.',
  south: 'Smoke, coal and long shifts. Help the families of the South, and keep an eye on the arches.'
};
function storyDone() { return { cleared: (id) => ex.save.cleared(id), cache: (id) => ex.save.cache(id), dev: DEV }; }
const cityOf = (id) => (ROOMS[id] ? ROOMS[id].city : id);   // v2.163 a room (storyRooms.js) hangs on its city's pin
const placeNow = () => (TESTER ? placeAt(ex.save.where) : ZONES[ex.save.where]) || ZONES.ashford;
function storyReached(id) {
  if (ROOMS[id]) return TESTER;
  if (id === 'square' || DEV) return true;
  if (id === 'ashford') return ex.save.slums || campaign.done(PROLOGUE);
  const done = storyDone();
  return STORY_ZONES.some((z) => zoneOf(z, TESTER).exits.some((x) => x.to === id && exitOpen(x, done)));
}
function storyStats(id) {
  const z = ZONES[id], fights = z.encounters.filter((e) => !e.boss), boss = z.encounters.find((e) => e.boss);
  return { won: fights.filter((e) => ex.save.cleared(e.id)).length, fights: fights.length, boss, bossWon: !!boss && ex.save.cleared(boss.id),
    caches: z.caches.filter((c) => ex.save.cache(c.id)).length, cacheN: z.caches.length };
}
const placeLook = (id) => {
  const o = SPOTS[id].origin; if (o) return campaign.done(o) ? 'cleared' : 'open';
  if (!storyReached(id)) return 'locked';
  const st = storyStats(id); if (id === PROLOGUE_AT) return campaign.done(PROLOGUE) ? 'cleared' : 'open';
  return st.bossWon || (!st.boss && st.won === st.fights) ? 'cleared' : 'open';
};
const zoneHTML = (id) => { if (ROOMS[id]) return '<h3>' + ROOMS[id].name + '</h3><p>' + ROOMS[id].blurb + '</p><div class="meta">A room in ' + PLACE_NAMES[ROOMS[id].city] + ' · Testers only</div>'; const z = ZONES[id], st = storyStats(id); return '<h3>' + z.name + '</h3><p class="xtra">' + (STORY_BLURB[id] || '') + '</p><div class="meta">' + (id === PROLOGUE_AT ? 'Prologue ' + (campaign.done(PROLOGUE) ? '✓' : 'open') : 'Fights won ' + st.won + '/' + st.fights) +
  (st.boss ? ' · Boss ' + (st.bossWon ? '✓' : st.boss.name.split(',')[0]) : '') + ' · Caches ' + st.caches + '/' + st.cacheN + ' · ◆ ' + ex.save.gold + ' gold</div>'; };
// The card beside the map. A locked place only says how to get there.
function placeCard(id) {
  const o = SPOTS[id].origin; if (o) { const c = storyCard(o); return { html: '<h3>' + c.name + ' · ' + c.place + '</h3><p>' + c.line + '</p>', go: c.chapter ? 'PLAY THE MISSION' : 'PLAY THE PROLOGUE' }; }
  if (!storyReached(id)) { const x = STORY_ZONES.flatMap((z) => zoneOf(z, TESTER).exits).find((e) => e.to === id); return { html: '<h3>' + PLACE_NAMES[id] + '</h3><p>' + (x ? x.msg : '') + '</p>', go: 'LOCKED', off: true }; }
  if (!DEV && ex.active && ex.zone.id === id) return { html: zoneHTML(id), go: 'YOU ARE HERE', off: true };
  return { html: zoneHTML(id), go: started && !state.winner && !DEV ? 'GO HERE NEXT' : 'EXPLORE ' + ZONES[id].short };
}
const passiveUI = createPassiveUI({ save: () => ex.save, sfx, dev: DEV, ults: ULT_DROPS, own: () => COMMANDERS[profile.commander], grant: grantOwed,
  reached: (id) => { const f = DROPS[id].from; return f.pack ? storyReached({ ash: 'ashford', khe: 'khemet', the: 'therma', mar: 'market', sou: 'south' }[f.pack]) : !f.boss || (f.boss === 'serpent' ? campaign.started('aethelReturn') : f.boss === 'beak' ? campaign.started('beakHunt') : storyReached({ 'khe-boss': 'khemet', 'the-mayor': 'therma', 'mar-boss': 'market' }[f.boss])); },
  onChange: () => { if (ex.active) ex.paintSquad(); if (menuOpen) paintMenu(); passiveUI.repaintResult(); } });
const travel = createTravelMap({
  ids: DEV ? Object.keys(SPOTS).filter((id) => SPOTS[id].origin || STORY_ZONES.includes(id)) : STORY_ZONES, instant: DEV, sfx, look: placeLook, card: placeCard,
  current: () => (mission && ex.mission ? Object.keys(SPOTS).find((id) => SPOTS[id].origin === mission.id) : null) || cityOf(ex.save.where), rooms: TESTER ? ROOM_IDS.map((id) => ({ id, name: PLACE_NAMES[id] })) : [],
  pick: (id) => { if (!DEV && !ex.active) { ex.save.setWhere(id); paintMenu(); } },
  go: travelTo
});
// Go to a place from wherever you are: the menu, another city, a prologue or (dev) the middle of a fight.
function travelTo(id) {
  unlock();
  if (!DEV && started && !state.winner) { paintMenu(); return; }   // a paused fight goes on; the pick counts afterwards
  if (started) resetToIdle();
  const inCity = ex.active; ex.stepOut(); if (mission) closeMission();
  if (SPOTS[id] && SPOTS[id].origin) { startMission(SPOTS[id].origin, campaign.done(SPOTS[id].origin)); return; }
  if (newStory()) { beginStory(); return; }
  ex.save.setWhere(id); { const p = placeAt(id).travel; if (inCity && p) ex.save.setPos(id, p.x, p.z + 0.9, 0); }   // from a city you arrive at the other travel point
  backToHub(); ex.toast('<b>' + placeAt(id).name.toUpperCase() + '</b>', 1800);
}
function paintStory() {
  if (!ex) return;
  if (!storyReached(ex.save.where)) ex.save.setWhere('square');
  travel.preview($('storyBar')); grantOwed();
  $('storyCount').textContent = STORY_ZONES.filter((id) => placeLook(id) === 'cleared').length + '/' + STORY_ZONES.length + ' CLEARED' + (DEV ? ' · DEV: ALL OPEN' : '');
  $('storyInfo').innerHTML = zoneHTML(ex.save.where) + '<div class="twoUp"><button id="btnStoryLv">YOUR PASSIVE · LV ' + ex.save.level + (ex.save.freePoints ? ' · ' + ex.save.freePoints + ' TO SPEND' : '') + '</button>' + (ULT_DROPS ? '<button id="btnStoryUlt">YOUR ULT · ' + (ex.save.ult ? DROPS[ex.save.ult].ult.name.toUpperCase() : 'YOUR OWN') + (ex.save.newUlts.length ? ' · ' + ex.save.newUlts.length + ' NEW' : '') + '</button>' : '') + '</div><div class="meta xtra"><b>Your story team:</b> 5 slots, filled with people who have joined you. Change it with EDIT TEAM, or in the city tap your squad portraits (✎ TEAM). Everyone else is open in Skirmish, Ladder and Practice.</div>';
  $('btnStoryLv').addEventListener('click', () => { unlock(); passiveUI.open(); }); if (ULT_DROPS) $('btnStoryUlt').addEventListener('click', () => { unlock(); passiveUI.open('ult'); }); pages.fold($('storyInfo'), 'story');
}
// v2.72 (Justin: "add the prologue to the regular version"): the prologue button sits at the top of the menu in every mode
// until you have finished the ones you can play, then it stays in Story mode for replays.
const START_ORIGIN = 'seraphina';
function paintOrigins(inGame, story) {
  const b = $('btnOrigins'), open = Object.keys(ORIGINS).filter((id) => originOpen(id, TESTER)), left = open.filter((id) => !campaign.done(id));
  const next = left.includes(campaign.current) ? campaign.current : left.includes(START_ORIGIN) ? START_ORIGIN : left[0];
  b.classList.toggle('hidden', inGame || (!story && campaign.done(START_ORIGIN)));
  b.innerHTML = next ? (campaign.started(next) ? 'CONTINUE' : campaign.originId ? 'PLAY' : 'START WITH') + ' THE PROLOGUE<small>' + (ORIGINS[next].name + ' · ' + ORIGINS[next].place).toUpperCase() + (campaign.originId ? '' : ' · STORY + TUTORIAL') + '</small>' : 'CHARACTER PROLOGUES<small>PLAY AGAIN · MORE COMING SOON</small>';
}
// v2.85 later chapters: one button each in Story mode, for whoever may play them (testers for now). `#btnChapter` = the first.
const chapterBtns = Object.keys(CHAPTERS).map((id, i) => {
  const b = document.createElement('button'); b.id = i ? 'btnChapter-' + id : 'btnChapter'; b.className = 'hidden'; $('chapterList').appendChild(b);
  b.addEventListener('click', () => { if (started && !state.winner) return; unlock(); sfx.select(); startMission(id, campaign.done(id) && storyRun.at() !== id); }); return [id, b];
});
// v2.169 (Justin) straight to the London Beak fight, no clue hunt, all three traps laid where they belong.
const beakBtn = document.createElement('button'); beakBtn.id = 'btnBeakFight'; beakBtn.className = 'hidden'; beakBtn.innerHTML = 'JUST THE FIGHT: LONDON BEAK<small>SKIPS THE HUNT · ALL 3 TRAPS LAID · DOESN\'T CHANGE THE CHAPTER</small>';
chapterBtns.find(([id]) => id === 'beakHunt')[1].after(beakBtn);
beakBtn.addEventListener('click', () => { if (started && !state.winner) return; unlock(); sfx.select(); startSolo('beakHunt', 'beak'); });
// v2.172 the same for Seaperiar.
const valenBtn = document.createElement('button'); valenBtn.id = 'btnValenFight'; valenBtn.className = 'hidden'; valenBtn.innerHTML = 'JUST THE FIGHT: VALEN<small>PROTOTYPE · SKIPS THE WALK · DOESN\'T CHANGE THE CHAPTER</small>';
chapterBtns.find(([id]) => id === 'valenWar')[1].after(valenBtn);
valenBtn.addEventListener('click', () => { if (started && !state.winner) return; unlock(); sfx.select(); startSolo('valenWar', 'valen'); });
const smugBtn = document.createElement('button'); smugBtn.id = 'btnSmugFight'; smugBtn.className = 'hidden'; smugBtn.innerHTML = 'JUST THE FIGHT: THE SMUGGLER<small>ROUGH VERSION · SKIPS THE IRONWORKS · DOESN\'T CHANGE THE CHAPTER</small>';
chapterBtns.find(([id]) => id === 'southJob')[1].after(smugBtn);
smugBtn.addEventListener('click', () => { if (started && !state.winner) return; unlock(); sfx.select(); startSolo('southJob', 'facboss'); });
const seaBtn = document.createElement('button'); seaBtn.id = 'btnSeaFight'; seaBtn.className = 'hidden'; seaBtn.innerHTML = 'JUST THE FIGHT: SEAPERIAR<small>SKIPS THE RUINS · DOESN\'T CHANGE THE CHAPTER</small>';
chapterBtns.find(([id]) => id === 'aethelReturn')[1].after(seaBtn);
seaBtn.addEventListener('click', () => { if (started && !state.winner) return; unlock(); sfx.select(); startSolo('aethelReturn', 'serpent'); });
// All of them on one page of the menu; the front only shows how many there are.
// v2.242 (Justin) Sera's story from start to finish: its own row above them, for whoever may play every part of it.
const runBtn = document.createElement('button'); runBtn.className = 'mRow hidden'; runBtn.id = 'btnStoryRun'; $('storyOpts').appendChild(runBtn);
runBtn.addEventListener('click', openStoryRun);
const chaptersBtn = document.createElement('button'); chaptersBtn.className = 'mRow hidden'; chaptersBtn.id = 'btnChapters'; chaptersBtn.dataset.open = 'chapters'; $('storyOpts').appendChild(chaptersBtn);
function paintChapter(inGame, story) {
  { const open = chapterBtns.filter(([id]) => originOpen(id, TESTER)).length; chaptersBtn.classList.toggle('hidden', inGame || !story || !open); chaptersBtn.innerHTML = '<span><b>TEST CHAPTERS · ' + open + '</b><small>ONLY YOU CAN SEE THESE</small></span><i>›</i>'; }
  { const at = storyRun.at(); runBtn.classList.toggle('hidden', inGame || !story || !storyRun.ready); runBtn.innerHTML = '<span><b>' + storyRun.def.short + (at ? ' · PART ' + storyRun.number(at) + ' OF ' + storyRun.parts.length : ' · START TO FINISH') + '</b><small>' + (at ? 'CONTINUE: ' + storyCard(at).name.toUpperCase() : storyRun.over ? 'FINISHED · PLAY IT AGAIN' : 'THE WHOLE STORY IN ' + storyRun.parts.length + ' PARTS') + '</small></span><i>›</i>'; }
  valenBtn.classList.toggle('hidden', inGame || !story || !originOpen('valenWar', TESTER));
  seaBtn.classList.toggle('hidden', inGame || !story || !originOpen('aethelReturn', TESTER));
  smugBtn.classList.toggle('hidden', inGame || !story || !originOpen('southJob', TESTER));
  beakBtn.classList.toggle('hidden', inGame || !story || !originOpen('beakHunt', TESTER));
  for (const [id, b] of chapterBtns) {
    b.classList.toggle('hidden', inGame || !story || !originOpen(id, TESTER));
    b.innerHTML = (storyRun.at() === id ? 'CONTINUE' : campaign.done(id) ? 'PLAY AGAIN' : campaign.started(id) ? 'CONTINUE' : 'NEW CHAPTER') + ': ' + storyCard(id).name.toUpperCase() + '<small>TEST VERSION · ONLY YOU CAN SEE THIS</small>';
  }
}
// Other ways to win (objectives.js), Skirmish only. The picker stays away while the classic duel is the only one.
function winPick() { return settings.mode === 'skirmish' && readyModes().includes(settings.win) ? settings.win : null; }
// A mode may bring its own maps (only big ones host "Make Your Quota"). The other sizes are tests: testers only.
function winMaps() { const w = winPick() && WIN_MODES[winPick()], m = w && w.maps; return m ? m.filter((id, i) => TESTER || w.shuffle || !i) : null; }
const quickPick = () => winPick() === 'quick';
// Two actions per character is the rule in every mode (ACTIONS in rules.js). Double AP: everybody has it in the circle mode, on trial in
// every other Skirmish: testers have it on until they switch it off, everybody else plays the normal AP there. settings.bigTurns: 'big' = double, 'mid' = 1.5x,
// false = normal, anything else = the recommended mix (bigTurnsFor in rules.js).
const turnPick = () => (!TESTER ? (winPick() === 'quota' ? 'mix' : 'normal') : settings.mode !== 'skirmish' || settings.bigTurns === false || (window.__e2eNormalTurns && !winPick()) ? 'normal' : ['mid', 'big'].includes(settings.bigTurns) ? settings.bigTurns : 'mix');
const bigTurns = () => (winPick() && WIN_MODES[winPick()].turnRule ? WIN_MODES[winPick()].turnRule : turnPick() === 'normal' ? false : turnPick() === 'mix' ? bigTurnsFor(squadN()) : { ap: turnPick() === 'mid' ? 1.5 : BIG_TURNS.ap });
const apNow = (n) => Math.round(SQUAD_AP[n] * (bigTurns() ? bigTurns().ap : 1));
// Overtime with heavy hits: everybody has it, testers can switch it off.
const overtime = () => winPick() === 'quota' && !(TESTER && settings.overtime === false);
const winOpts = () => ({ stay: !!(TESTER && settings.circleStays), overtime: overtime() });
function pickMap() { const m = winMaps(); if (m && WIN_MODES[winPick()].shuffle) return m[shuffled % m.length]; return m ? (m.includes(settings.quotaMap) ? settings.quotaMap : m[0]) : settings.map; }
$('segBig').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.quotaMap = v.dataset.v; saveSettings(); sfx.select(); paintMenu(); });
$('segClock').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.overtime = v.dataset.v === 'on'; saveSettings(); sfx.select(); paintMenu(); });
$('segTurns').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.bigTurns = v.dataset.v !== 'normal' && v.dataset.v; saveSettings(); sfx.select(); paintMenu(); });
$('segSubs').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.subs = v.dataset.v === 'on' ? SAFE.cost : 0; saveSettings(); sfx.select(); paintMenu(); });
$('segZone').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.homeWalk = v.dataset.v === 'walk'; saveSettings(); sfx.select(); paintMenu(); });
$('segPlace').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.place = v.dataset.v === 'on'; saveSettings(); sfx.select(); paintMenu(); });
$('segCircle').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.circleStays = v.dataset.v === 'stay'; saveSettings(); sfx.select(); paintMenu(); });   // testers compare both
function paintWin() {
  const ids = readyModes(), seg = $('segWin'), on = winPick();
  $('winGroup').classList.toggle('hidden', !ids.length); if (!ids.length) return;
  if (seg.children.length !== ids.length + 1) seg.innerHTML = [...ids.map((id) => [id, WIN_MODES[id].short]), ['', 'DUEL']].map(([v, t]) => '<button data-v="' + v + '">' + t + '</button>').join('');
  for (const b of seg.children) b.classList.toggle('on', b.dataset.v === (on || ''));
  $('winNote').textContent = (on ? WIN_MODES[on].note : 'Beat their commander, or every one of their fighters.') + ' Everybody gets two actions a turn, attacks or skills. After the second they are stuck where they stand, so walk first.' + (started && !state.winner ? ' (applies on restart)' : '');
}
$('segWin').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.win = v.dataset.v; saveSettings(); sfx.select(); paintMenu(); });
function paintMenu() {
  refreshIdle();
  paintDeckSummary(); paintTeamSummary(); if (pf) pf.paintMenuChip(); if (cu) cu.paintMenu();
  const lad = settings.mode === 'ladder', story = settings.mode === 'story';
  for (const b of $('segMode').children) b.classList.toggle('on', b.dataset.v === settings.mode);
  $('menu').classList.toggle('tall', lad || story); $('btnSetup').classList.toggle('hidden', lad || story);
  $('skirmishOpts').classList.toggle('hidden', lad || story); $('ladderOpts').classList.toggle('hidden', !lad); $('storyOpts').classList.toggle('hidden', !story);
  if (lad) { const rk = onRanked(); for (const b of $('segClimb').children) b.classList.toggle('on', (b.dataset.v === 'ranked') === rk); $('rankCard').classList.toggle('hidden', !rk); $('stageGroup').classList.toggle('hidden', rk); if (rk) paintRanked(); else paintLadder(); }
  if (story) paintStory();
  for (const b of $('segDiff').children) b.classList.toggle('on', b.dataset.v === settings.difficulty);
  for (const b of $('segMap').children) b.classList.toggle('on', b.dataset.v === settings.map);
  for (const b of $('segSquad').children) b.classList.toggle('on', +b.dataset.v === squadN());
  paintWin();
  { const n = squadN(), small = ['classic', 'random'].includes(pickMap());
    $('squadNote').textContent = (n === TEAM_SIZE ? 'The standard duel: 5 team slots each.' : n + ' team slots each, ' + apNow(n) + ' AP a turn.' + ' Edit Team keeps a separate team for this size.') +
      (n >= 6 && small ? ' Tip: big squads have more room on Khemet, Ashford or Azurea.' : '') + (started && !state.winner ? ' (applies on restart)' : ''); }
  $('diffNote').textContent = NOTES[settings.difficulty];
  { const big = winMaps(); $('segMap').classList.toggle('hidden', !!big); $('segBig').classList.toggle('hidden', !big || big.length < 2 || quickPick());
    if (big) $('segBig').innerHTML = big.map((id) => '<button data-v="' + id + '"' + (id === pickMap() ? ' class="on"' : '') + '>' + ARENAS[id].short + '</button>').join(''); }
  $('squadGroup').classList.toggle('hidden', !!(winPick() && WIN_MODES[winPick()].squad)); $('segSquad').classList.toggle('hidden', !!(winPick() && WIN_MODES[winPick()].squad));
  $('turnGroup').classList.toggle('hidden', !TESTER || quickPick());
  for (const b of $('segTurns').children) b.classList.toggle('on', b.dataset.v === turnPick());
  $('turnNote').textContent = apNow(squadN()) + ' AP a turn' + (bigTurns() && bigTurns().calm ? ' (' + SQUAD_AP[squadN()] + ' in round 1)' : '') + '.';
  $('homeGroup').classList.toggle('hidden', !TESTER || quickPick());
  for (const b of $('segSubs').children) b.classList.toggle('on', (b.dataset.v === 'on') === subCost() > 0); for (const b of $('segZone').children) b.classList.toggle('on', (b.dataset.v === 'walk') === zoneWalks()); $('segZone').classList.toggle('hidden', !subCost()); for (const b of $('segPlace').children) b.classList.toggle('on', (b.dataset.v === 'on') === placeOn());
  { const n = benchSize(squadN()); $('homeNote').textContent = (placeOn() ? 'You choose where your capsules start. ' : '') + (subCost() ? n + ' on the bench at ' + squadN() + 'v' + squadN() + '. One sub a turn for ' + subCost() + ' AP, only inside your safe zone' + (zoneWalks() ? ', which moves along with your commander.' : ', the corner where you start.') : 'No bench, no subs.') + (started && !state.winner ? ' (applies on restart)' : ''); }
  $('segClock').classList.toggle('hidden', !(TESTER && winPick() === 'quota')); for (const b of $('segClock').children) b.classList.toggle('on', (b.dataset.v === 'on') === overtime());
  $('segCircle').classList.toggle('hidden', !(TESTER && winPick() === 'quota')); for (const b of $('segCircle').children) b.classList.toggle('on', (b.dataset.v === 'stay') === !!settings.circleStays);
  $('mapNote').textContent = (winMaps() ? (overtime() ? 'Overtime from turn ' + QUOTA.overtime.from + ': every ' + QUOTA.overtime.every + ' turns everybody outside the circle, except commanders, loses ' + Math.round(QUOTA.overtime.hurt * 100) + '% health. ' : '') + (quickPick() ? 'Another little board and another ⭐ bonus goal every fight.' : ARENAS[pickMap()].note) : NOTES[settings.map]) + (started && !state.winner ? ' (applies on restart)' : '');
  const inGame = started && !state.winner;
  $('menu').classList.toggle('paused', inGame); $('btnNextFight').classList.toggle('hidden', !inGame);
  $('setupName').textContent = (winPick() ? WIN_MODES[winPick()].name : 'Duel') + ' · ' + squadN() + 'v' + squadN();
  $('setupSub').textContent = [quickPick() ? 'Another board every fight' : ARENAS[pickMap()] ? ARENAS[pickMap()].name : pickMap() === 'random' ? 'Random board' : 'Classic board', settings.difficulty[0].toUpperCase() + settings.difficulty.slice(1) + ' computer'].join(' · ') + (inGame ? ' · after a restart' : '');
  $('btnTests').classList.toggle('hidden', !TESTER || quickPick()); $('circleGroup').classList.toggle('hidden', !(TESTER && winPick() === 'quota'));
  if (col) col.paintMenu(settings.mode === 'skirmish' ? (quickPick() ? 'quick' : 'skirmish') : lad ? 'ladder' : null, inGame && !!runKind());
  paintWaiting(); if (dailyUI) dailyUI.paintMenu(inGame); paintOrigins(inGame, story); paintChapter(inGame, story);
  $('btnStart').textContent = inGame ? 'RESUME' : onRanked() ? (atGate(profile.rank) ? 'RANK-UP FIGHT' : 'RANKED FIGHT · ' + squadN() + 'v' + squadN()) : lad ? 'FIGHT: ' + STAGES[settings.stage].name.toUpperCase() : story && newStory() ? (campaign.started(PROLOGUE) ? 'CONTINUE THE STORY' : 'START THE STORY') : story && ex ? 'EXPLORE ' + placeNow().short : quickPick() ? 'QUICK FIGHT' : winPick() ? 'START FIGHT' : 'START DUEL';
  $('btnRestart').classList.toggle('hidden', !inGame || match.mode === 'ranked' || (match.mode === 'daily' && !match.free) || !$('rsAsk').classList.contains('hidden'));
  if (!inGame) $('rsAsk').classList.add('hidden');
  $('resumeHint').classList.toggle('hidden', !inGame);
  $('btnQuit').classList.toggle('hidden', !inGame);
  $('btnExplore').classList.toggle('hidden', inGame || story); $('btnPractice').classList.toggle('hidden', inGame);
  if (ex) $('btnExplore').querySelector('span').textContent = newStory() ? (campaign.started(PROLOGUE) ? 'CONTINUE THE STORY' : 'START THE STORY') : 'EXPLORE ' + placeNow().short;
  if (!confirmQuit) $('btnQuit').textContent = prac() ? 'LEAVE PRACTICE' : inGame && match.mode === 'ranked' && !profile.rankDone ? 'QUIT (COUNTS AS A LOSS)' : inGame && match.mode === 'daily' && !match.free ? 'QUIT (USES UP YOUR TRY)' : 'QUIT FIGHT';
  { const n = document.querySelectorAll('.mTiles>button:not(.hidden)').length; document.querySelector('.mTiles').style.setProperty('--cols', n === 6 || n === 5 ? 3 : 4); }   // no lonely tile in a row
  menuFramed(); if (pre) pre.paint();
}
$('segMode').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.mode = v.dataset.v; saveSettings(); sfx.select(); paintMenu(); });
$('segDiff').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.difficulty = v.dataset.v; saveSettings(); sfx.select(); paintMenu(); });
$('segMap').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.map = v.dataset.v; saveSettings(); sfx.select(); paintMenu(); });
// Picking 6v6 or more on an 8x8 field moves the pick to Khemet (10x10) once; the player can still pick an 8x8 map back.
$('segSquad').addEventListener('click', (e) => {
  const v = e.target.closest('button'); if (!v) return;
  const n = +v.dataset.v, was = squadN();
  settings.squad = n; if (n >= 6 && was < 6 && !winMaps() && ['classic', 'random'].includes(settings.map)) settings.map = 'khemet';
  saveSettings(); sfx.select(); paintMenu();
});
function openMenu() { pages.reset(); $('rsAsk').classList.add('hidden'); menuOpen = true; $('menu').classList.remove('hidden'); paintMenu(); refreshUI(); }
function closeMenu() { pages.reset(); menuOpen = false; $('menu').classList.add('hidden'); refreshUI(); checkAutoEnd(); }

/* ------------------------------ win streak + Ink-Touched (v2.154) ------------------------------ */
// Rules: streak.js, inkTouched.js. Looks: inkGlow.js. Screens: coliseumUI.js.
const isQuick = () => !!(state && state.win && state.win.mode === 'quick');
// What a running fight counts as for the streak; null = nothing (story, practice).
function runKind() { return started && STREAK_MODES.includes(match.mode) ? (isQuick() ? 'quick' : match.mode) : null; }
const inkKind = () => (isQuick() ? 'quick' : match.mode);   // city packs are Quick Quotas too: shinies, but no streak
function endRun(result) {
  if (!runKind() || runPaid || placing) return null;
  runPaid = true; return { s: profile.settleStreak(result) };
}
function rollInk() {
  if (match.mode === 'daily') return;   // the same fight for everybody
  const foes = state.units.filter((u) => u.team === 'enemy' && u.alive && !u.cmd && !u.adv && !isProp(u) && !cfgOf(u).isSymbol && ROSTER.includes(u.type));
  const got = rollVariants(foes, { mode: inkKind(), streak: match.mode === 'wild' ? 0 : profile.streak.current, owned: (t, v) => profile.unlockedVariants.some((e) => e.unitId === t && e.variantId === v), force: DEV && settings.devInk });
  for (const u of foes) if (got[u.id]) u.variant = got[u.id];
}
// The fight opens on them: the watch chimes, an ink ring bursts over the tile, sparks fly. About a second each.
async function revealInk() {
  const them = state.units.filter((u) => u.variant && u.alive && views.has(u.id)); if (!them.length) return;
  const tk = runToken; busy = true; refreshUI();
  for (const u of them) {
    const V = VARIANTS[u.variant], v = views.get(u.id), p = v.root.position.clone();
    await camWait([u]); if (tk !== runToken) return;
    sfx.inkTouched(); banner('★ ' + V.name.toUpperCase(), 'ink', nm(u).toUpperCase() + ' IS INK-TOUCHED');
    $('banner').style.setProperty('--glow', V.color);
    const ring = inkRing(u.variant, p); scene.add(ring.mesh);
    fx.flash(up(p, 0.9), V.glow, { size: 3 }); fx.sparkle(up(p, 0.7), V.glow, 26);
    await tween(1000, (k) => { ring.set(k); v.body.scale.setScalar(1 + 0.16 * Math.sin(Math.min(1, k * 1.6) * Math.PI)); });
    v.body.scale.set(1, 1, 1); ring.done(); if (tk !== runToken) return;
    logLine('★ <b style="color:' + V.color + '">' + V.name + ' ' + nm(u) + '</b> is here. Knock it out and win to keep the look.', 'e');
    await sleep(350); if (tk !== runToken) return;
  }
  busy = false; refreshUI();
}
// A caught one is yours once you win; in a Quick Quota a KO in the turn your ULT went off is enough.
function catchInk(won) {
  for (const u of state.units) {
    if (!u.variant || u.alive || u.team !== 'enemy' || inkGot.some((g) => g.id === u.id)) continue;
    if (!won && !(isQuick() && state.ult && ultThisTurn(state, 'player'))) continue;
    inkGot.push({ id: u.id, unitId: u.type, variantId: u.variant, fresh: profile.unlockVariant(u.type, u.variant) });
    const g = inkGot[inkGot.length - 1]; if (g.fresh) logLine('★ Yours: <b>' + VARIANTS[g.variantId].name + ' ' + CONFIG.monsters[g.unitId].name + '</b>.', 'p');
  }
}
function newGame() {
  unlock(); pcTip(); runToken++; cancelAuto(); if (confirmEnd) { clearTimeout(confirmEnd); confirmEnd = null; }
  if (!state.winner) endRun('loss');   // RESTART in the middle of a fight that counts
  if (match.mode === 'mission' && mission) { missionFight(match.fight, match.squad); return; }   // RESTART inside a story fight
  if (match.mode === 'practice') { startPractice(); return; }
  dropWaiting(true);
  if (match.mode === 'daily') { dailyFightNow(match.day.n); return; }   // again, just for fun
  const wild = wildEnc; setFoeLooks(wild && wild.looks);
  const foe = !wild && onRanked() ? foeFor(profile.rank) : null, ladder = !wild && !foe && settings.mode === 'ladder';
  const stageIdx = Math.max(0, Math.min(STAGES.length - 1, !DEV && profile.ladderCleared < settings.stage ? profile.ladderCleared : settings.stage));
  const stage = ladder ? STAGES[stageIdx] : null;
  let enemyCards, opts, sq = TEAM_SIZE, homes = false, pack = null; placing = null; subsUI.place(null);
  if (wild) {
    match = { mode: 'wild', stage: null, ai: 'normal', style: null, enc: wild.id };
    enemyCards = wild.cards || [];
    pack = isQuickPack(wild) ? packFight(wild, ex.zone) : null;   // the packs in the cities are Quick Quotas, bosses full fights
    if (pack) sq = QUICK.squad;
    opts = pack ? pack.opts : { arena: ex.zone.arena || ex.zone.theme, ...bossOptions(wild.id, wild.symbolHp || 1) };
    { const y = syncOf(wild.id); match.sync = y.info; opts.grown = grownNow(wild.id, y); } opts.ults = foundUlt(wild.id); opts.domes = domesFor();
  } else if (foe) {   // v2.129 ranked: the same AP and health for both, the opponent only plays better
    match = { mode: 'ranked', stage: null, ai: foe.ai, style: foe.style, think: foe.think, foe }; enemyCards = []; opts = fieldOf(foe); sq = foe.size; rankNote = '';
  } else if (ladder) {
    match = { mode: 'ladder', stage: stageIdx, ai: stage.ai, style: stage.style };
    enemyCards = stage.cards;
    opts = { mapRows: stage.map, arena: stage.arena || null, apBy: apFor(stage), symbolHpMult: symbolHpMult(stage) };
  } else {
    match = { mode: 'skirmish', stage: null, ai: settings.difficulty, style: null };
    const nDeck = profile.deck.length, nEnemy = settings.difficulty === 'hard' ? nDeck : settings.difficulty === 'normal' ? Math.ceil(nDeck / 2) : 0;
    enemyCards = randomDeck(nEnemy, Math.random);
    sq = squadN(); homes = subCost() > 0 || placeOn();
    opts = { map: pickMap(), squad: sq, win: winPick(), winOpts: winOpts(), bigTurns: bigTurns() };
  }
  if (!CARDS_ON) enemyCards = [];
  // Commanders: yours from the profile; ladder rivals lead their stage, skirmish foes get a random commander.
  // Ladder (v2.19): the stage's rival leads with its borrowed kit under its own name (ladderRivals.js).
  // Story bosses (v2.22) lead like a ladder rival: their own sprite and names over a borrowed commander kit.
  const rs = foe && foe.rival >= 0 ? rivalSetup(foe.rival) : ladder && !wild ? rivalSetup(stageIdx) : wild && wild.boss ? bossSetup(wild.rival) : null;
  const enemyCmd = wild && !wild.boss ? null : rs ? rs.kit : foe ? foe.cmd : COMMANDER_IDS[Math.floor(Math.random() * COMMANDER_IDS.length)];
  const setup = { ...opts, cpu: { enemy: match.ai }, seed: (Math.random() * 1e9) | 0, cards: { player: CARDS_ON ? profile.equipped() : [], enemy: enemyCards }, teams: { player: pack ? firstSlots(profile.team) : profile.teamFor(sq), enemy: pack ? pack.team : wild ? wild.team : foe ? foe.team : sq !== TEAM_SIZE ? randomTeam(sq) : null }, commanders: { player: profile.commander, enemy: enemyCmd }, rival: rs ? rs.rival : null, field: fieldOpt() };
  if (foe && !window.__e2eNoSubs) { setup.subs = subsOf(foe, rankBench()); myLazyArt(setup.subs.bench.player); }
  if (!wild && opts.win === 'quick') setup.breakCamps = { tries: foe && foe.think.plans < 3 ? 6 : 0, ready: !!settings.camper };   // v2.258 it adapts to a team that sits around its base (campBreaker.js)
  state = homes ? withHomes(setup, sq) : createState(setup);
  if (wild && wild.looks) for (const u of state.units) if (u.team === 'enemy' && wild.looks[u.type]) u.alias = wild.looks[u.type].name;
  if (pack ? pack.theme : wild && ex.zone.arenaTheme) state.theme = pack ? pack.theme : ex.zone.arenaTheme;
  if (wild && ex.dark && DARK_MAPS.includes(themeOf(state))) state.night = true;
  rollInk();
  ultMode = null; ultAnnounced = {}; if (cu) cu.close();
  rewardGiven = false; xpGiven = false; runPaid = false; inkGot = [];
  started = true; busy = false; undoStack = []; sel = insp = target = ringId = null; camPts = camGo = null; camZoom = 0; camTheta = null; camKey = '';
  buildWorld(); syncGoal(); $('result').classList.add('hidden'); $('ticker').innerHTML = ''; blog.clear(); blog.close();
  menuOpen = false; $('menu').classList.add('hidden');
  userMoved = false; syncTitle(); fitCamera(true);
  if (wild && fightLevel(wild.id)) logLine('Level ' + fightLevel(wild.id) + ' fight. Your passive is level ' + ex.save.level + (ex.save.freePoints ? ', with ' + ex.save.freePoints + ' unspent' : '') + '.', 'p');
  saySync(match.sync);
  if (wild && wild.boss) { const b = bossView(wild.rival); logLine('BOSS: <b>' + b.name + '</b>, ' + b.title + ' (' + b.passive.name + ' · ULT ' + b.ult.name + '). Beat the boss or everyone on their side. Protect <b>' + COMMANDERS[profile.commander].name + '</b>.'); }
  else if (wild && wild.human) logLine('The <b>' + wild.name + '</b> jumps you! ' + (pack ? 'Two KOs win it, or smash their capsule nest (Symbol).' : 'Smash their capsule nest (Symbol) or beat every fighter.') + ' Protect <b>' + COMMANDERS[profile.commander].name + '</b>.');
  else if (wild) logLine('A wild <b>' + CONFIG.monsters[wild.type].name + '</b> pack attacks! ' + (pack ? 'Two KOs win it, or smash their capsule nest (Symbol).' : 'Smash their capsule nest (Symbol) or defeat every monster.') + ' Protect <b>' + COMMANDERS[profile.commander].name + '</b>.');
  else logLine('Your commander: <b>' + COMMANDERS[profile.commander].name + '</b>' + (state.field && state.field.player ? ' (on the field)' : '') + ' vs <b>' + leaderOf('enemy').name + '</b>' + (rs ? ' (' + leaderOf('enemy').passive + ' · ULT ' + leaderOf('enemy').ult + ')' : '') + '. ' + (state.field && state.field.player ? 'If your advisor <b>' + ADVISORS[state.field.player.advisor].name + '</b> falls, you lose.' : 'Their fall ends the match.'));
  if (foe) logLine('Ranked, ' + rankName(profile.rank.div) + (foe.gate ? '. <b>Rank-up fight.</b> ' : '. <b>' + foe.size + 'v' + foe.size + ' ' + KINDS[foe.kind].name + ':</b> ' + KINDS[foe.kind].how + ' ') + foe.word + '.');
  else if (!wild) logLine(ladder ? 'Stage ' + stage.id + ': ' + stage.name + '. ' + stage.rules + '.' : 'Duel begins. Protect your ' + (state.field && state.field.player ? 'advisor ' + ADVISORS[state.field.player.advisor].name + ': ' + COMMANDERS[state.field.player.cmd].name + ' leads from the field.' : 'commander.') + (CARDS_ON && profile.deck.length ? ' Deck: ' + profile.deck.length + ' card' + (profile.deck.length > 1 ? 's' : '') + '.' : '') + (enemyCards.length ? ' The enemy brings ' + enemyCards.length + ' cards.' : ''));
  if (opts.bigTurns && opts.bigTurns.first) logLine('You go first, so your fighters start with a shield of ' + opts.bigTurns.first.hp + '. It holds until the end of your turn ' + opts.bigTurns.first.turns + '.', 'p');
  if (setup.subs && foe) logLine('SUBS: pick somebody standing in your blue zone near your commander, then SUB. ' + SAFE.cost + ' AP, one per turn.', 'p');
  if (!wild && !foe && isQuick()) { match.goal = QUICK_GOALS[Math.floor(Math.random() * QUICK_GOALS.length)]; logLine('⭐ Bonus: ' + goalText(match.goal) + '.', 'p'); }
  if (pack) logLine('Quick Quota: your first three go in. Change the order in Edit Team.', 'p');
  if (camMode === 'close' && !settings.camTip) { settings.camTip = 1; saveSettings(); logLine('Drag to slide the map, pinch to zoom. <b>CAM</b> shows the whole board.'); }
  if (!settings.turnTip) { settings.turnTip = 1; saveSettings(); logLine('Hold <b>CAM</b> to turn the map by a quarter.'); }
  if (ladder || (foe && foe.rival >= 0)) { const rv = rivalOf(foe ? foe.rival : stageIdx); if (rv) logLine(rv.name + ', ' + rv.title + ': “' + rv.introDialogue.join(' ') + '”'); }
  blog.turn(1, state.turn);
  refreshUI();
  const begin = () => {
    const tk = runToken;
    banner(wild ? (wild.boss ? 'BOSS FIGHT' : 'WILD ENCOUNTER') : ladder ? 'STAGE ' + stage.id : foe ? (foe.gate ? 'RANK-UP FIGHT' : 'RANKED ' + foe.size + 'v' + foe.size) : 'YOUR TURN', wild || (foe && foe.gate) || (ladder && stage.id === 5) ? 'e' : 'p', wild ? wild.name.toUpperCase() + (pack ? ' · ' + winModeOf(state).banner : '') : ladder ? stage.name.toUpperCase() : state.win ? winModeOf(state).banner : 'DEFEAT ' + leaderOf('enemy').name.toUpperCase(), ladder ? portraitHTML(rivalOf(stageIdx), 96) : rs && foe ? portraitHTML(rivalOf(foe.rival), 96) : wild && wild.boss ? portraitHTML(bossView(wild.rival), 96) : '').then(async () => { if (tk !== runToken) return; await revealInk(); if (tk === runToken) { checkAutoEnd(); sayFor('start'); } });
    sfx.turn();
  };
  if (homes && !autoOn) openPlacing(setup, begin); else begin();
}
/* ------------------------------ the Daily Fight (v2.161, daily.js + dailyUI.js) ------------------------------ */
// The same Quick Quota for everybody that day, squad included. match.day = the fight; match.free = the day's result was in already.
// The dice of a fight. In the Daily Fight the same moves have the same luck for everybody.
function dice() { return match.mode === 'daily' ? dailyDice(match.day.seed, state) : Math.random; }
function settleDaily(r) { return match.mode === 'daily' && !match.free && daily.settle(match.day.n, r); }
// ⭐ the bonus goal of a Quick Quota or a Daily Fight, and the best play of any fight. paid = a goal done here earns a star.
function paintBonus(goal, paid) {
  const met = goalMet(goal, state), got = met && paid ? profile.addStar() : null, b = match.mode === 'mission' ? null : bestPlay(match.tale, state);
  paintExtras(goal && state.winner === 'player' ? { goal, met, paid, stars: profile.stars } : null, b && { ...b, img: sayFace(U(b.unitId)) });
  if (got && got.titles.length) col.line('★ UNLOCKED: ' + got.titles.map((id) => '"' + STREAK_TITLES[id] + '" Title').join(' & '));
  if (b) blog.add('Best play: <b>' + b.name + '</b>. ' + b.text, 'p');
}
async function startDaily(n) {
  if (started && !state.winner) return;
  unlock(); wildEnc = null; const f = dailyFight(n);
  if (art.ink) await loadLazyArt([...f.team, ...f.foeTeam]);
  dailyFightNow(n);
}
function dailyFightNow(n) {
  runToken++; cancelAuto(); dropWaiting(true); placing = null; subsUI.place(null); setFoeLooks(null);
  const day = dailyFight(n), B = BOARDS[day.map];
  match = { mode: 'daily', stage: null, ai: 'normal', style: null, day, free: !!daily.get(n) };
  state = createState({ ...dailySetup(day), cpu: { enemy: match.ai } });
  ultMode = null; ultAnnounced = {}; if (cu) cu.close();
  rewardGiven = xpGiven = match.free; runPaid = false; inkGot = [];
  started = true; busy = false; undoStack = []; sel = insp = target = ringId = null; camPts = camGo = null; camZoom = 0; camTheta = null; camKey = '';
  buildWorld(); syncGoal(); $('result').classList.add('hidden'); $('ticker').innerHTML = ''; blog.clear(); blog.close();
  menuOpen = false; $('menu').classList.add('hidden'); userMoved = false; syncTitle(); fitCamera(true);
  logLine('Daily Fight #' + n + ': <b>' + B.name + '</b>. ' + B.twist);
  logLine('⭐ Bonus: ' + goalText(day.goal) + '.' + (match.free ? ' Your result of the day stays as it is.' : ' This try counts.'), 'p');
  blog.turn(1, state.turn); refreshUI(); updateMusic(); sfx.turn();
  const tk = runToken;
  banner('DAILY FIGHT #' + n, 'p', winModeOf(state).banner).then(() => { if (tk !== runToken) return; checkAutoEnd(); sayFor('start'); });
}
/* ------------------------------ a fight survives a reload (v2.155, battleSave.js) ------------------------------ */
// Kept after every action, at every turn and when the page is hidden. The menu then offers RESUME BATTLE. Not kept: practice,
// placing your people before the start, and the scripted story fights (they start again from their beginning).
const fights = createBattleSave(store, VERSION);
let { fight: waiting = null, old: waitingOld = false } = fights.load(), keepT = null;
const scripted = () => isHold(state) || isDodge(state) || isEscape(state) || !!state.caught || !!state.fallen;
function keepFight() {
  if (keepT) { clearTimeout(keepT); keepT = null; }
  if (!started || placing || !state || !state.units || prac() || scripted() || waiting) return;
  if (state.winner && !$('result').classList.contains('hidden')) return;
  fights.save({
    state, match, log: blog.rows(), runPaid, xpGiven, inkGot,
    wild: match.mode === 'wild' && wildEnc ? { zone: ex.zone.id, id: wildEnc.id } : null, mission: match.mode === 'mission' && mission ? { id: mission.id, squad: match.squad } : null
  });
}
function keepSoon() { if (started && !keepT) keepT = setTimeout(() => { keepT = null; keepFight(); }, 0); }
function forgetFight() { if (keepT) { clearTimeout(keepT); keepT = null; } if (!waiting) fights.clear(); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keepFight(); });
addEventListener('pagehide', () => keepFight());
// The waiting fight is given up (DROP IT, or another fight is started): the same as quitting it.
function dropWaiting(pay) {
  const f = waiting; waiting = null; waitingOld = false; if (!f) return;
  fights.clear(); if (!pay) return;
  if (f.match.mode === 'daily' && !f.match.free && !f.state.winner) daily.settle(f.match.day.n, GAVE_UP);
  const c = dropCost(f, STREAK_MODES);
  if (c.rank) { const s = profile.settleRank('loss'); rankNote = profile.rankDone ? '' : 'You left a fight: ' + (s.delta ? '−' + Math.abs(s.delta) + ' points.' : 'counted as a loss.'); }
  if (c.streak) profile.settleStreak('loss');
}
const waitingName = (f) => {
  const st = f.state;
  if (f.wild) { const e = ((ZONES[f.wild.zone] || {}).encounters || []).find((q) => q.id === f.wild.id); return e ? e.name : 'City fight'; }
  if (f.mission) return (STORY_BATTLES[f.match.fight] || {}).name || 'Story fight';
  if (f.match.mode === 'daily') return 'Daily Fight #' + f.match.day.n;
  if (f.match.mode === 'ranked') return 'Ranked fight' + (f.match.foe ? ' · ' + f.match.foe.size + 'v' + f.match.foe.size : ''); if (f.match.mode === 'ladder') return 'Stage ' + (f.match.stage + 1) + ': ' + STAGES[f.match.stage].name;
  return (st.win && WIN_MODES[st.win.mode] ? WIN_MODES[st.win.mode].name : 'Duel') + (ARENAS[st.arena] ? ' · ' + ARENAS[st.arena].name : '');
};
const waitBox = document.createElement('div'); waitBox.id = 'resumeCard'; waitBox.className = 'hidden'; $('btnOrigins').before(waitBox);
{ const st = document.createElement('style'); st.textContent = '#resumeCard{margin:0 0 12px;padding:12px;border-radius:14px;border:2px solid #5df0a0;background:#0c2a1ccc;text-align:center}#resumeCard p{margin:0 0 8px;font-size:13px;line-height:1.35}#resumeCard p b{display:block;font-size:15px}#resumeCard button{width:100%}#resumeCard .drop{margin-top:8px;min-height:44px;font-size:12px;background:none;border-color:#ffffff44}'; document.head.appendChild(st); }
let dropSure = null;
function paintWaiting() {
  const f = waiting, show = !started && !!(f || waitingOld); waitBox.classList.toggle('hidden', !show); if (!show) return;
  if (!f) { waitBox.innerHTML = '<p>The game was updated, so the fight you left can\'t be continued. It doesn\'t count as a loss.</p><button id="resumeOk" class="drop">OK</button>'; return; }
  const c = dropCost(f, STREAK_MODES), cost = f.state.winner ? '' : f.match.mode === 'daily' && !f.match.free ? ' Leaving it uses up your try of the day.' : c.rank && !profile.rankDone ? ' Leaving it counts as a loss.' : c.streak && profile.streak.current > 0 ? ' Leaving it ends your win streak.' : '';
  waitBox.innerHTML = '<p><b></b><span></span></p><button id="btnResume" class="primary">RESUME BATTLE</button><button id="btnDrop" class="drop">' + (dropSure ? 'TAP AGAIN TO DROP IT' : 'DROP IT') + '</button>';
  waitBox.querySelector('b').textContent = waitingName(f); waitBox.querySelector('span').textContent = 'Turn ' + f.state.turnNumber + '.' + cost;
}
waitBox.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return; unlock();
  if (b.id === 'resumeOk') { waitingOld = false; fights.clear(); sfx.select(); paintMenu(); }
  else if (b.id === 'btnResume') resumeFight();
  else if (!dropSure) { sfx.select(); dropSure = setTimeout(() => { dropSure = null; paintWaiting(); }, 2500); paintWaiting(); }
  else { clearTimeout(dropSure); dropSure = null; sfx.undo(); dropWaiting(true); paintMenu(); }
});
async function resumeFight() {
  const f = waiting; if (!f || started) return;
  const enc = f.wild && ex.goTo(f.wild.zone).encounters.find((e) => e.id === f.wild.id);
  if ((f.wild && !enc) || (f.mission && !(MISSIONS[f.mission.id] && STORY_BATTLES[f.match.fight]))) { dropWaiting(false); sfx.error(); paintMenu(); return; }   // the place is closed to this player now
  waiting = null; waitingOld = false; $('btnResume').disabled = true; sfx.select();
  const looks = enc && enc.looks, want = [...f.state.units.map((u) => u.type), ...(f.state.bench ? Object.values(f.state.bench).flat().map((u) => u.type) : []), ...(looks ? Object.values(looks).map((l) => l.art) : []), ...(enc && enc.rival ? [enc.rival] : [])];
  if (art.ink) await loadLazyArt([...want, ...(f.mission && MISSIONS[f.mission.id].art || [])]);
  if (f.mission) { if (!MISSIONS[f.mission.id].art) await loadLazySprites(); mission = createMission(f.mission.id, campaign); missionSquad = f.mission.squad; setHeroUlt(campaign.hero.ult); setHeroName(heroName()); }
  runToken++; cancelAuto(); const tk = runToken;
  wildEnc = enc || null; setFoeLooks(looks); match = f.match; if (f.match.mode === 'ladder') { settings.stage = f.match.stage; settings.mode = 'ladder'; settings.climb = 'stages'; } else if (f.match.mode === 'ranked') { settings.mode = 'ladder'; settings.climb = 'ranked'; } else if (f.match.mode === 'skirmish') settings.mode = 'skirmish';
  state = f.state; useBoard(state);
  ultMode = null; ultAnnounced = { player: true, enemy: true }; if (cu) cu.close();
  rewardGiven = false; xpGiven = !!f.xpGiven; runPaid = !!f.runPaid; inkGot = f.inkGot || [];
  started = true; busy = state.turn !== 'player' || !!state.winner; undoStack = []; sel = insp = target = ringId = null; camPts = camGo = null; camZoom = 0; camTheta = null; camKey = '';
  songPhase = (state.goal && state.goal.phase) || 0; buildWorld(); if (f.mission && STORY_BATTLES[match.fight].night) nightfall(); syncGoal(); $('result').classList.add('hidden'); $('ticker').innerHTML = ''; blog.restore(f.log); blog.close();
  menuOpen = false; $('menu').classList.add('hidden'); userMoved = false; syncTitle(); fitCamera(true);
  logLine('The fight goes on where you left it.', 'p'); camSquad(); refreshUI(); updateMusic();
  if (state.winner) { finishGame(); return; }
  await banner(state.turn === 'player' ? 'YOUR TURN' : 'ENEMY TURN', state.turn === 'player' ? 'p' : 'e', 'TURN ' + state.turnNumber + ' · THE FIGHT GOES ON'); if (tk !== runToken) return;
  if (state.turn === 'player') checkAutoEnd(); else await runEnemyTurn(tk);
}
$('btnStart').addEventListener('click', () => { unlock(); if (started && !state.winner) closeMenu(); else startFight(); });
// v2.47 (Justin): Restart asks "are you sure?" first, with YES / NO buttons in place of the Restart button.
function askRestart(on) { $('rsAsk').classList.toggle('hidden', !on); paintMenu(); }
$('btnRestart').addEventListener('click', () => { unlock(); sfx.select(); askRestart(true); });
$('rsYes').addEventListener('click', () => { askRestart(false); newGame(); });
$('rsNo').addEventListener('click', () => { sfx.undo(); askRestart(false); });
// v2.47 (Justin): while paused (the ☰ menu over a running fight), a double tap anywhere that isn't a control resumes.
{
  let last = null;
  $('menu').addEventListener('pointerup', (e) => {
    if (!started || state.winner || pages.at !== 'main' || $('menu').classList.contains('hidden') || e.target.closest('button,input,select,textarea,a,label,#ladderBar')) { last = null; return; }
    const now = performance.now();
    if (last && now - last.t < 450 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 40) { last = null; unlock(); askRestart(false); closeMenu(); return; }
    last = { t: now, x: e.clientX, y: e.clientY };
  });
}
// Quit: leave the fight and go back to the menu. No reward, no result recorded. Needs a second tap.
$('btnQuit').addEventListener('click', () => {
  unlock();
  if (!started || state.winner) return;
  if (!confirmQuit) { $('btnQuit').textContent = 'TAP AGAIN TO QUIT'; sfx.select(); confirmQuit = setTimeout(() => { confirmQuit = null; paintMenu(); }, 2500); return; }
  clearTimeout(confirmQuit); confirmQuit = null; quitFight();
});
function quitFight() {
  if (match.mode === 'mission' && mission) { sfx.undo(); backToMission(); return; }
  if (match.mode === 'practice') { match = IDLE_MATCH(); pracTool = null; }
  if (match.mode === 'daily') { if (!state.winner) settleDaily(GAVE_UP); match = IDLE_MATCH(); }
  if (match.mode === 'ranked' && started && !state.winner) { const r = settleRanked('loss'); if (r && !profile.rankDone) rankNote = 'You walked out of a fight: ' + (r.s.delta ? '−' + Math.abs(r.s.delta) + ' points.' : 'counted as a loss.'); }
  const toHub = match.mode === 'wild' && wildEnc;
  if (!state.winner) endRun('loss'); resetToIdle(); sfx.undo();
  if (toHub) backToHub(); else openMenu();
}
// v2.34: the board behind the title menu shows the battlefield you picked (ladder: the stage's arena and rival),
// your own team and commander. Visual only; menuLive.js makes the pieces wander and spar.
function idleSpec() {
  const lad = settings.mode === 'ladder';
  const si = Math.max(0, Math.min(STAGES.length - 1, !DEV && profile.ladderCleared < settings.stage ? profile.ladderCleared : settings.stage));
  const foe = onRanked() ? foeFor(profile.rank) : null;
  return { lad: lad && !foe, si, foe, key: [foe ? 'R' + profile.rank.n + '.' + profile.rank.div + foe.kind : lad ? 'L' + si : idleMap() + squadN() + (winPick() || ''), myTeam().join('.'), profile.commander, (fieldOpt() || {}).player ? fieldOpt().player.advisor : '', profile.skins.join('.'), myTeam().map(profile.variantOf).join('.'), profile.ringOn].join('|') };
}
// v2.41 field commander: { player: { advisor } } when the player's commander fights on the board.
// Story mode: the title board shows the arena of the zone you'll explore.
function idleMap() { if (settings.mode !== 'story' || !ex) return pickMap(); const z = placeNow(); return z.arena || (ARENAS[z.theme] ? z.theme : 'classic'); }
// v2.228 commanders fight on the board as characters of the squad now (heroes.js); the old switch with an advisor is gone from the menu.
// Its rules stay (fieldCommanders.js): the story uses them, and so do the tests of those pieces through this hook.
function fieldOpt() { return window.__e2eField ? { player: { advisor: window.__e2eField } } : null; }
function idleState() {
  const { lad, si, foe, key } = idleSpec(); idleKey = key;
  const st = lad ? STAGES[si] : null, rs = lad ? rivalSetup(si) : foe && foe.rival >= 0 ? rivalSetup(foe.rival) : null;
  const opts = foe ? fieldOf(foe) : lad ? { mapRows: st.map, arena: st.arena || null } : { map: idleMap(), squad: squadN(), win: winPick(), winOpts: winOpts() };
  const enemy = rs ? rs.kit : foe ? foe.cmd : COMMANDER_IDS[Math.floor(Math.random() * COMMANDER_IDS.length)];
  // From Silver up the squad is a secret (hidesSquad): only the commander stands on the board behind the menu.
  const veil = (s) => { if (foe && hidesSquad(profile.rank)) s.units = s.units.filter((u) => u.team === 'player' || cfgOf(u).isSymbol); return s; };
  try { return veil(createState({ ...opts, seed: (Math.random() * 1e9) | 0, teams: { player: myTeam(), enemy: foe ? foe.team : lad || squadN() === TEAM_SIZE ? null : randomTeam(squadN()) }, commanders: { player: profile.commander, enemy }, rival: rs ? rs.rival : null, field: fieldOpt() })); }
  catch (e) { console.warn('idle board', e); return createState({ map: 'classic', seed: 1 }); }
}
function refreshIdle() {
  if (started || (ex && ex.active) || idleSpec().key === idleKey) return;
  state = idleState(); buildWorld(); fitCamera(false);
}
function resetToIdle() {
  forgetFight();
  runToken++; cancelAuto(); if (confirmEnd) { clearTimeout(confirmEnd); confirmEnd = null; }
  placing = null; subsUI.place(null); setFoeLooks(null); state = idleState();
  started = false; busy = false; undoStack = []; sel = insp = target = ringId = null;
  buildWorld(); syncGoal(); $('result').classList.add('hidden'); $('ticker').innerHTML = '';
  userMoved = false; syncTitle(); fitCamera(true);
}
// A story boss shaped like rivalOf(i) for the portrait / quote helpers.
function bossView(id) { const r = rivalById(id); return r ? { ...r, rival: id, img: rivalPortraitURL(id), px: !isDrawn(r) } : null; }
// Exploration: a wild encounter starts a normal battle on the zone's arena; afterwards you are back on the same spot.
function startWild(enc) { wildEnc = enc; newGame(); updateMusic(); }
/* ------------------------------ story campaign (v2.64) ------------------------------ */
// A mission is walked in the hub (explore.js mission mode); its fights are normal battles with their own map and goal.
const IDLE_MATCH = () => ({ mode: 'skirmish', stage: null, ai: settings.difficulty, style: null });
const STORY_ART = ['kaelYoung', 'dockworker', 'stoker', 'watchman', 'fishSeller'];
const heroName = () => campaign.hero.name || 'Commander';
async function openOrigins() {
  unlock(); if (started && !state.winner) return;
  sfx.select(); const go = await cg.origins(); if (!go) { paintMenu(); return; }
  startMission(go.origin, go.restart);
}
// v2.242 Sera's whole story in one run (storyRun.js): the list of its parts, and what happens between two of them.
async function openStoryRun() {
  unlock(); if (started && !state.winner) return;
  sfx.select(); const go = await cg.storyRun(storyRun); if (!go) { paintMenu(); return; }
  if (go.part === PROLOGUE && campaign.played === null && !(await cg.origins(PROLOGUE))) { paintMenu(); return; }   // name, ULT and "have you played before?" once
  storyRun.pick(go.part, go.fresh); startMission(go.part);
}
async function runDone(m, r, first) {
  sfx.win(); if (r.next) loadLazyArt(MISSIONS[r.next].art || []);
  const goOn = await cg.runPart(m.id, r, storyRun, first && ORIGINS[m.id] ? '<b>' + COMMANDERS[m.base].name + '</b> can now lead you in Story mode.' : '');
  closeMission(); if (m.id === PROLOGUE) ex.save.openSlums();
  if (goOn) { filmScreen(true); startMission(r.next); } else { openMenu(); updateMusic(); }   // black until the next place stands
}
async function startMission(id, restart) {
  if (restart) campaign.replay(id);
  if (ORIGINS[id]) campaign.setCurrent(id);
  await (MISSIONS[id].art ? loadLazyArt(MISSIONS[id].art) : loadLazySprites());   // a mission that lists its drawings loads only those
  if (started) resetToIdle();
  mission = createMission(id, campaign); setHeroUlt(campaign.hero.ult); setHeroName(heroName());
  walkMission();
}
function walkMission() {
  wildEnc = null; match = IDLE_MATCH(); filmScreen(!!mission.def.film && mission.zone().id === mission.def.zone); for (const s of mission.def.film ? mission.def.steps : []) if (s.k === 'video') readyMovie(s.src);
  menuOpen = true; $('menu').classList.add('hidden'); $('result').classList.add('hidden');
  ex.enterMission(mission); updateMusic();
}
// v2.169 (Justin) `match.solo` = only this one fight, picked from the menu: the chapter's own progress is never touched.
function soloOver() { closeMission(); match = IDLE_MATCH(); if (started) resetToIdle(); openMenu(); updateMusic(); }
// A movie in the middle of a fight has to start at once: its file is fetched while you play.
const readyMovies = new Map();
function readyMovie(src) { if (!readyMovies.has(src)) { readyMovies.set(src, src); fetch(src).then((r) => (r.ok ? r.blob() : null)).then((b) => b && readyMovies.set(src, URL.createObjectURL(b))).catch(() => readyMovies.delete(src)); } }
async function storyMovie(s) { movieOn = true; applySound(); updateRain(); await playStoryVideo({ src: readyMovies.get(s.src) || s.src, poster: s.poster, fill: !!s.fill, dark: !!s.dark, band: !!s.band }); movieOn = false; applySound(); updateMusic(); }
async function startSolo(id, fight) {
  await (MISSIONS[id].art ? loadLazyArt(MISSIONS[id].art) : loadLazySprites()); if (started) resetToIdle();
  mission = createMission(id, campaign); setHeroUlt(campaign.hero.ult); setHeroName(heroName());
  const s = await cg.squad(fight); if (s && fight === 'serpent') await storyMovie(SEA_INTRO);   // her intro belongs to the fight, so the shortcut shows it too
  if (s) missionFight(fight, s, true); else { mission = null; openMenu(); }
}
function backToMission() { if (match.solo) { soloOver(); return; } if (started) resetToIdle(); walkMission(); }
async function retryMission() { const f = match.fight, solo = !!match.solo; const s = await cg.squad(f); if (s) missionFight(f, s, solo); else backToMission(); }
// v2.191 a story part that is only pictures and movies: black behind them instead of a place to walk in.
function filmScreen(on) {
  let b = $('filmBlack'); if (!on) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'filmBlack'; b.style.cssText = 'position:fixed;inset:0;z-index:31;background:#000'; document.body.appendChild(b); }   // over the city's buttons, under every card
}
function closeMission() { filmScreen(false); mission = null; ex.endMission(); }
async function missionDone(m) {
  const first = campaign.finish(m.id, !m.def.part), origin = campaign.originId === m.id && first;
  const run = storyRun.finished(m.id);
  if (m.def.chapter && run) { await runDone(m, run); return; }
  if (m.def.chapter) { const held = Math.max(0, ...[1, 2, 3, 4, 5, 6].filter((n) => m.has('held:' + n))); if (!held && !m.def.quiet) sfx.win(); await cg.complete(m.id, { first, held }); closeMission(); openMenu(); updateMusic(); return; }   // a later chapter opens nobody and needs no "you are here"
  if (!m.def.part) profile.unlockCommander(m.base); if (MISSIONS[m.id].recruit) profile.recruit(MISSIONS[m.id].recruit);
  if (m.def.after) await ex.arrival.picture(m.def.after.src, m.def.after.text);   // v2.93 the harbor burning, after the video
  await showYouAreHere(m.id, { sfx }); if (run) { await runDone(m, run, first); return; } sfx.win();   // v2.79 (Justin): the world map says where this story happened
  await cg.complete(m.id, { first, origin });
  if (m.def.then) { walkOn(m.def.then, m.def); return; }
  closeMission(); openMenu(); updateMusic();
}
// v2.136 The Square: once its prologue is over the way down to Slum Sector 3 opens and you simply walk on.
function walkOn(id, def = {}) {
  if (def.thenAt) { closeMission(); ex.save.setWhere(id); ex.save.setPos(id, ...def.thenAt); backToHub(); ex.toast(def.thenNote, 3600); return; }   // v2.146
  closeMission(); ex.save.openSlums(); ex.save.setWhere(id); ex.save.setPos(id, 5.8, 21.4, -Math.PI / 2);
  backToHub(); ex.toast('🔓 <b>THE WAY TO SLUM SECTOR 3 IS OPEN</b><br>Through the archway in the west.', 4200);
}
// A new game: nothing explored yet and the prologue not finished. Then the story opens with the prologue, not with a city.
const PROLOGUE = 'seraphina', PROLOGUE_AT = 'square', newStory = () => !!ex && !DEV && !ex.save.slums && !campaign.done(PROLOGUE);
async function beginStory() {
  unlock(); sfx.select(); if (started) resetToIdle();
  if (campaign.started(PROLOGUE)) { startMission(PROLOGUE); return; }
  const go = await cg.origins(PROLOGUE); if (go) startMission(PROLOGUE); else paintMenu();
}
function missionFight(id, squad, solo = false) {
  dropWaiting(true);
  preloadMap();
  unlock(); runToken++; cancelAuto(); if (confirmEnd) { clearTimeout(confirmEnd); confirmEnd = null; }
  const b = STORY_BATTLES[id];
  match = { mode: 'mission', stage: null, ai: 'normal', style: null, fight: id, squad, ...(solo ? { solo: true } : {}) };
  if (b.yell && b.yell.sounds) for (const [src] of b.yell.sounds) loadClip(src);
  if (b.crashOut) readyMovie(b.crashOut.src);
  for (const l of b.scenes || []) for (const q of l || []) if (q.movie) readyMovie(q.movie.src);
  const so = storyBattle(id, squad, (t) => profile.isUnlocked(t));
  if (so.story.goal && so.story.goal.snares && mission) layTraps(so, solo ? () => true : mission.has);   // v2.147 only the traps you laid well
  const y = syncOf(id, (mission && ORIGINS[mission.id]) || null), grown = grownNow(id, y); match.sync = y.info;
  state = createState({ seed: (Math.random() * 1e9) | 0, ...so, cpu: { enemy: match.ai }, grown, ults: foundUlt(id), domes: grown && FIGHTS[id] && id !== 'beak' ? domesFor() : null });
  state.theme = b.crimson ? b.theme + 'Red' : b.theme;
  ultMode = null; ultAnnounced = {}; if (cu) cu.close();
  rewardGiven = false; xpGiven = false;
  started = true; busy = false; undoStack = []; sel = insp = target = ringId = null; camPts = camGo = null; camZoom = 0; camTheta = null; camKey = '';
  songPhase = 0; for (const p of (state.goal && state.goal.phases) || []) if (p.music && p.music !== b.music) setTimeout(() => readyTheme(p.music), 6000);
  buildWorld(); if (b.night) nightfall(); syncGoal(); $('result').classList.add('hidden'); $('ticker').innerHTML = ''; blog.clear(); blog.close();
  menuOpen = false; $('menu').classList.add('hidden');
  userMoved = false; syncTitle(); fitCamera(true);
  logLine('<b>' + b.name + '</b>. ' + b.goalText + (b.fixed ? '' : ' Protect <b>' + heroName() + '</b>.'));
  sayPainting(id); saySync(match.sync);
  blog.turn(1, state.turn); refreshUI(); updateMusic();
  const tk = runToken, boss = b.noSymbol && state.units.find((u) => u.team === 'enemy');
  if (isHold(state) || isDodge(state)) camSquad(); else if (boss) focusOn([boss]);   // look at what you are up against first, then back to your squad
  banner(b.name.toUpperCase(), 'p', b.goalText.toUpperCase()).then(() => { if (tk !== runToken) return; if ((boss || isHold(state)) && state.turn === 'player' && !sel && !camUser) { focusGoal.set(0, 0, 0); camSquad(); } checkAutoEnd(); });
  sfx.turn();
}
// v2.139 the fight with Dad is taught step by step, hints on or off: walk off the purple, then her ability.
function dodgeTip(T) {
  const u = state.units.find((q) => q.team === 'player'), hot = state.tell && state.tell.tiles.some((t) => t.x === u.x && t.z === u.z), glow = (id) => { const e = $(id); if (e) e.classList.add('coachGlow'); };
  if (dodgeReady(state)) { if (sel === u.id) glow('btnAbility'); return T.ready.replace('{ability}', cfgOf(u).ability.name); }
  if (hot) return sel === u.id ? T.dodge : T.pick;
  glow('btnEnd'); return T.safe;
}
// The one hint for this moment, or null (hints off, enemy turn, something animating).
function coachTip() {
  document.querySelectorAll('.coachGlow').forEach((e) => e.classList.remove('coachGlow'));
  if (match.mode !== 'mission' || !started || state.winner || busy || ultMode || state.turn !== 'player' || menuOpen) return null;
  if (aim) return isDodge(state) ? STORY_BATTLES[match.fight].tips.aim : null;
  if (isDodge(state)) return dodgeTip(STORY_BATTLES[match.fight].tips);
  const b = STORY_BATTLES[match.fight], s = sel && U(sel), ab = s && !$('btnAbility').classList.contains('hidden') && !$('btnAbility').disabled ? abilityOf(s) : null;
  const h = coach.current({
    lead: CONFIG.monsters[b.lead].name, goal: b.goalText, protect: heroName(), safe: !!(state.goal && state.goal.noKo), round: state.turnNumber, ap: state.ap, stuck: !hasUsefulAction(state),
    sel: !!s, left: s ? actionsLeft(state, s) : 0, who: s ? cfgOf(s).name : '', canHit: !!s && attackTargets(state, s).some((q) => canAttack(state, s, q.unit || q)) || (!!s && strikes.size > 0), picked: !!target, path: !!pendMove, ability: ab ? ab.name : null, ult: ultReady(state, 'player')
  });
  if (h && h.glow && $(h.glow)) $(h.glow).classList.add('coachGlow');
  return h && h.text;
}

/* ------------------------------ practice mode (v2.69) ------------------------------ */
// Justin: "a practice mode where we could just change settings on the fly, add a character, a free roam, no turns".
// A normal battle board (match.mode 'practice') whose edits live in practice.js and whose controls fold away in
// practiceUI.js. It never ends (finishGame hands over to pracStandUp), so no XP, wins, unlocks or rewards are touched.
// Only the switches are remembered (settings.practice).
const prac = () => started && match.mode === 'practice';
const pracOpts = () => (settings.practice = { ...PR.PRACTICE_DEFAULTS, ...settings.practice });
const pracMaps = () => [...ARENA_ORDER, ...(TESTER ? ['south', 'outskirts', 'facDock', 'facFoundry', ...ROOM_IDS, ...PR.storyMaps()] : [])];   // the prologue battlefields aren't public yet
const pracCmds = () => COMMANDER_IDS.filter((id) => TESTER || profile.isCommanderUnlocked(id));
const pracSeed = () => (Math.random() * 1e9) | 0;
function startPractice() {
  unlock(); runToken++; cancelAuto(); if (confirmEnd) { clearTimeout(confirmEnd); confirmEnd = null; }
  const o = pracOpts(); if (!pracMaps().includes(o.map)) o.map = pracMaps().includes(settings.map) ? settings.map : 'classic';
  wildEnc = null; match = { mode: 'practice', stage: null, ai: o.level, style: null };
  const list = pracCmds(), foe = list.find((id) => id !== profile.commander) || list[0];
  started = true; menuOpen = false; $('menu').classList.add('hidden'); $('result').classList.add('hidden');
  $('ticker').innerHTML = ''; blog.clear(); blog.close();
  pracBoard({ map: o.map, cmds: { player: profile.commander, enemy: foe }, lists: { player: profile.teamFor(TEAM_SIZE), enemy: ORIGINAL_TEAM } });
  logLine('Practice: move and attack as much as you like. <b>🛠 PRACTICE</b> has every setting. Nothing here counts.');
  sfx.turn(); updateMusic();
  if (TESTER) loadLazySprites();
}
// Put a new board on the table (fight start, new map, new commander, reset).
function pracBoard(spec) {
  runToken++; busy = false;
  state = PR.practiceState({ seed: pracSeed(), field: fieldOpt(), ...spec });
  state.cpu = { enemy: match.ai }; if (domesFor()) state.domes = { player: { cd: 0, n: 0 } };
  match.map = spec.map; pracTool = null; ultMode = null; ultAnnounced = { player: true, enemy: true }; if (cu) cu.close();
  undoStack = []; sel = insp = target = ringId = null; camPts = camGo = null; camZoom = 0; camTheta = null; camKey = '';
  buildWorld(); userMoved = false; syncTitle(); fitCamera(true); blog.turn(1, state.turn); refreshUI();
}
const pracLists = () => ({ player: PR.pieces(state, 'player').map((u) => u.type), enemy: PR.pieces(state, 'enemy').map((u) => u.type) });
// Rebuild with something changed. Same map: everyone stays where they are; a new map: back to the start tiles.
function pracRebuild({ map = match.map, cmds = {}, reset = false } = {}) {
  const same = map === match.map && !reset, posts = {}, old = state;
  for (const t of ['player', 'enemy']) { const c = symbolOf(state, t); posts[t] = { x: c.x, z: c.z }; }
  const next = { map, cmds: { ...state.cmd, ...cmds }, lists: pracLists(), ap: { ...state.apBy } };
  if (same) Object.assign(next, { posts, seed: old.seed, at: [...PR.pieces(old, 'player', false), ...PR.pieces(old, 'enemy', false)].map(({ type, team, x, z, hp }) => ({ type, team, x, z, hp })) });
  else if (map === match.map) next.seed = old.seed;
  pracBoard(next);
}
function pracFill() {
  if (!prac() || !state.practice) return;
  for (const id of PR.fillPractice(state, pracOpts())) if (!busy) { const v = views.get(id), u = U(id); if (v) { v.frac = u.hp / u.maxHp; v.dirty = true; } }
  if (!busy) for (const u of state.units) { const v = views.get(u.id); if (v && u.alive && Math.abs(v.frac - u.hp / u.maxHp) > 0.001) { v.frac = u.hp / u.maxHp; v.dirty = true; } }
}
// Throw a piece's model away; syncViews builds a fresh one for whoever is alive.
function dropView(id) {
  const v = views.get(id); if (!v) return;
  unitGroup.remove(v.root); disposeTree(v.root); views.delete(id);
  for (let i = hitboxes.length - 1; i >= 0; i--) if (hitboxes[i].userData.unitId === id) hitboxes.splice(i, 1);
}
function pracViews() {
  const fresh = state.units.filter((u) => u.alive && !views.has(u.id));
  syncViews();
  for (const u of fresh) { const v = views.get(u.id); if (u.face == null) { v.facing = initialFacing(u); v.root.rotation.y = v.facing; } }
}
function pracEdited() { undoStack = []; target = null; pendMove = null; aim = aimPick = null; pracViews(); refreshUI(); }
function pracStandUp() {   // a commander fell: say so, stand them up again and carry on
  const tk = runToken, wasEnemy = state.turn === 'enemy';
  for (const id of PR.undoWin(state)) { logLine('<b>' + nm(U(id)) + '</b> falls. In a real fight that ends it; here they stand up again.'); dropView(id); }
  sel = insp = target = ringId = null; undoStack = [];
  pracViews();
  if (wasEnemy) { busy = true; refreshUI(); beginTurn(endTurn(state), tk); } else { busy = false; refreshUI(); }
}
// A tap on the board while a piece is in hand: { id } = put an existing piece, { type, team } = add copies of a character.
let pracTool = null, prUI = null;
function pracTap(hit) {
  if (!hit) return;
  const tl = pracTool;
  if (tl.id) {
    if (hit.unitId && hit.unitId !== tl.id) { pracTool = { id: hit.unitId }; sfx.select(); refreshUI(); return; }   // pick up another one
    const at = hit.unitId ? null : pracSpot(U(tl.id), hit);
    if (!at || !PR.movePiece(state, tl.id, at.x, at.z)) { sfx.error(); return; }
  } else {
    const at = hit.unitId ? null : pracSpot(PR.makePiece(state, tl.type, tl.team), hit);
    if (!at) { sfx.error(); return; }
    if (!PR.addPiece(state, tl.type, tl.team, at.x, at.z)) { sfx.error(); logLine(PR.MAX_PIECES + ' pieces a side is the limit.'); pracTool = null; refreshUI(); return; }
  }
  sfx.select(); pracEdited();
}
// A two-tile body also fits when its second tile is the one that was tapped.
const pracSpot = (u, t) => tilesOf(u, 0, 0).map((q) => ({ x: t.x - q.x, z: t.z - q.z })).find((p) => PR.canStand(state, u, p.x, p.z)) || null;
const pracPicked = () => { const u = U(sel) || U(insp); return u && u.alive ? u : null; };
function pracAct(name, arg) {
  if (!prac()) return;
  if (name === 'done') { pracTool = null; refreshUI(); return; }
  if (!playerCanAct()) return;
  const p = pracPicked();
  if (name === 'skip') endPlayerTurn();
  else if (name === 'heal') { for (const u of state.units) if (!u.alive) dropView(u.id); PR.restoreAll(state); pracEdited(); }
  else if (name === 'reset') pracRebuild({ reset: true });
  else if (name === 'map') { pracOpts().map = arg; settings.practice.map = arg; saveSettings(); pracRebuild({ map: arg }); }
  else if (name === 'cmdP' || name === 'cmdE') pracRebuild({ cmds: { [name === 'cmdP' ? 'player' : 'enemy']: arg } });
  else if (name === 'add' && personOf(arg.type) && state.cmd[arg.team] === personOf(arg.type)) { sfx.error(); logLine('<b>' + CONFIG.monsters[arg.type].name + '</b> leads that side already. Change the commander first.'); }
  else if (name === 'add') { sel = insp = null; ringId = null; if (CONFIG.monsters[arg.type].roster) myLazyArt([arg.type]); pracTool = arg; refreshUI(); }
  else if (name === 'ultP' || name === 'ultE') { if (name === 'ultP' && pracOpts().ult) pracSet('ult', false); PR.setUltFill(state, name === 'ultP' ? 'player' : 'enemy', arg / 100); refreshUI(); }
  else if (name === 'apP' || name === 'apE') { if (name === 'apP' && pracOpts().free) pracSet('free', false); PR.setAp(state, name === 'apP' ? 'player' : 'enemy', arg); undoStack = []; refreshUI(); }
  else if (!p) return;
  else if (name === 'hp') { PR.setHp(state, p.id, arg); undoStack = []; refreshUI(); }
  else if (name === 'move') { sel = insp = null; ringId = null; pracTool = { id: p.id }; refreshUI(); }
  else if (name === 'remove') { const gone = PR.removePiece(state, p.id); if (!gone.length) { sfx.error(); return; } sel = insp = ringId = null; gone.forEach(dropView); pracEdited(); }
}
function pracSet(k, v) {
  pracOpts()[k] = v; saveSettings(); if (k === 'level') { match.ai = v; if (state) state.cpu = { enemy: v }; }
  if (k === 'free' && playerCanAct()) state.ap = apMaxOf(state, 'player');
  refreshUI();
}
prUI = initPracticeUI({
  onShow: () => { if (!prac()) return; applyViewOffset(); if (camEff() === 'tac') fitCamera(true); },
  sfx, opts: pracOpts, set: pracSet, act: pracAct, thumb: (t) => portraitOf(t) || monsterThumb(t, 'player', 128),
  roster: () => [...new Set([...ROSTER.filter((t) => TESTER || profile.isUnlocked(t)), ...(TESTER ? [...Object.keys(FIELD_UNITS), ...Object.keys(STORY_UNITS)] : [])])].map((type) => ({ type, name: CONFIG.monsters[type].name + (FIELD_UNITS[type] ? ' (field)' : '') })),
  status: () => {
    if (!prac() || menuOpen) return null;
    const p = pracPicked(), baseAp = (t) => (state.apBy && state.apBy[t]) || CONFIG.startingAP;
    return {
      tool: pracTool, busy: !playerCanAct(), map: match.map, maps: pracMaps().map((m) => [m, PR.mapName(m)]), cmds: pracCmds().map((id) => [id, COMMANDERS[id].name]), cmdP: state.cmd.player, cmdE: state.cmd.enemy,
      piece: p && { name: nm(p), team: p.team, hp: p.hp, maxHp: p.maxHp, canRemove: PR.isPiece(p) || isProp(p) },
      ultP: Math.round(PR.ultFill(state, 'player') * 100), ultE: Math.round(PR.ultFill(state, 'enemy') * 100), apP: baseAp('player'), apE: baseAp('enemy')
    };
  }
});
$('btnPractice').addEventListener('click', () => { if (started && !state.winner) return; if (started) resetToIdle(); startPractice(); });

function backToHub() {
  if (mission) closeMission();
  if (started) resetToIdle();
  wildEnc = null; match = { mode: 'skirmish', stage: null, ai: settings.difficulty, style: null };
  menuOpen = true; $('menu').classList.add('hidden'); $('result').classList.add('hidden');
  ex.enter(); updateMusic();
}
$('btnAgain').addEventListener('click', () => { if (match.mode === 'mission' && mission) { const won = state.winner === 'player' && !match.solo; if (won) backToMission(); else { $('result').classList.add('hidden'); retryMission(); } } else if (match.mode === 'wild' && wildEnc) backToHub(); else if (match.mode === 'ranked' && !window.__e2eNoPre) { $('btnToMenu').click(); startFight(); } else newGame(); });
$('btnNext').addEventListener('click', () => { const n = nextStage(match.stage); if (n !== null && stageOpen(profile.ladderCleared, n)) { settings.stage = n; saveSettings(); } startFight(); });
$('btnToMenu').addEventListener('click', () => { $('result').classList.add('hidden'); if (match.mode === 'mission') closeMission(); if (match.mode === 'wild' || match.mode === 'mission' || match.mode === 'daily') { wildEnc = null; match = { mode: 'skirmish', stage: null, ai: settings.difficulty, style: null }; } if (started && state.winner) resetToIdle(); openMenu(); });
$('btnExplore').addEventListener('click', () => { unlock(); if (started && !state.winner) return; if (newStory()) { beginStory(); return; } sfx.select(); if (started) resetToIdle(); backToHub(); });

/* ------------------------------ commanders: fog / burn visuals ------------------------------ */
const commanderGlow = (id) => (COMMANDERS[id] && COMMANDERS[id].colors.glow) || 0xffd36b;
// Who leads a team as the player sees it: a ladder rival (own name, passive, ULT, colours, effects) or a commander.
function leaderOf(team) {
  const id = state && state.cmd && state.cmd[team]; if (!id) return null;
  const c = COMMANDERS[id], r = state.rival && state.rival.team === team ? rivalById(state.rival.id) : null;
  if (!r) return { cmd: id, name: c.name, passive: c.passive.name, ult: ultDef(state, team).name, glow: swapped(state, team) ? DROPS[swapped(state, team)].color : c.colors.glow, fx: {} };
  return { cmd: id, rival: r, name: r.name, passive: r.passive.name, ult: r.ult.name, glow: r.glow, fx: r.fx || {} };
}
const burnColor = (unitId) => { const u = U(unitId); if (u && u.burn && u.burn.color) return u.burn.color; const by = u && u.burn ? u.burn.by : (u && u.team === 'player' ? 'enemy' : 'player'); const L = leaderOf(by); return (L && L.fx.burn) || 0xff7a1a; };
const fxSprite = (color, sx, sy, y) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.set(sx, sy, 1); s.position.y = y; return s; };
// Fogfall wraps the team's units in mist; Sands of the Dead leaves a flame on burning units.
function syncCmdFx(v, T) {
  const u = U(v.id); if (!u || !state.cmd) { if (v.fogFx) v.fogFx.visible = false; if (v.burnFx) v.burnFx.visible = false; if (v.iceFx) v.iceFx.visible = false; return; }
  const fog = u.alive && teamFogged(state, u), burn = u.alive && !!u.burn, ice = u.alive && isFrozen(u);
  if (ice && !v.iceFx) { v.iceFx = fxSprite(0x7ff0c8, 1.25, 1.6, 0.75); v.root.add(v.iceFx); }
  if (v.iceFx) { v.iceFx.visible = ice; if (ice) v.iceFx.material.opacity = 0.5 + 0.12 * Math.sin(T * 2.3 + v.phase); }
  if (fog && !v.fogFx) { const L = leaderOf(u.team); v.fogFx = fxSprite((L && L.fx.fog) || 0xbfdcff, 1.6, 1.3, 0.7); v.root.add(v.fogFx); }
  if (burn && !v.burnFx) { v.burnFx = fxSprite(burnColor(v.id), 0.6, 0.9, 0.45); v.root.add(v.burnFx); }
  if (v.fogFx) { v.fogFx.visible = fog; if (fog) v.fogFx.material.opacity = 0.42 + 0.14 * Math.sin(T * 1.7 + v.phase); }
  if (v.burnFx) { v.burnFx.visible = burn; if (burn) { const k = 0.5 + 0.5 * Math.sin(T * 11 + v.phase); v.burnFx.material.opacity = 0.55 + 0.35 * k; v.burnFx.scale.set(0.55 + 0.1 * k, 0.8 + 0.25 * k, 1); } }
}

// v2.49 Stealth: your hidden pieces wear a dark veil (fainter once an enemy is close enough to see them).
let veilTex = null;
function syncStealthFx(v, T) {
  const u = U(v.id), on = !!(u && u.team === 'player' && inStealth(u));
  if (on && !v.veilFx) {
    if (!veilTex) veilTex = softTexture();
    v.veilFx = new THREE.Sprite(new THREE.SpriteMaterial({ map: veilTex, color: 0x4a2a78, transparent: true, opacity: 0, depthWrite: false }));
    v.veilFx.scale.set(1.5, 1.7, 1); v.veilFx.position.y = 0.8; v.veilFx.renderOrder = 3; v.root.add(v.veilFx);
  }
  if (!v.veilFx) return;
  v.veilFx.visible = on;
  if (on) v.veilFx.material.opacity = (hiddenNow(state, u) ? 0.55 : 0.25) + 0.1 * Math.sin(T * 2.2 + v.phase);
}
async function playStealth(ev) {
  const mine = ev.team === 'player';
  for (const id of ev.hid) {
    const u = U(id); if (!u) continue;
    if (mine) { const p = uPos(u); fx.smoke(p, 0x9a6cff, { layer: 'top' }); fx.burst(up(p, 0.6), 0x3a2060, { count: 16, speed: 1.1, size: 0.35, life: 0.9 }); fx.text('HIDDEN', up(p, 1.1), { color: '#c9a8ff', size: 0.55, life: 1.1 }); }
    logLine(mine ? '<b>' + nm(u) + '</b> slips into the shadows: hidden and healing ' + STEALTH.heal + ' HP a turn.' : 'An enemy ' + nm(u) + ' slipped into the shadows.', mine ? 'p' : 'e');
  }
  for (const h of ev.heals) {
    const u = U(h.unitId), v = views.get(h.unitId); if (!u || !v) continue;
    if (unseen(u)) continue;   // you can't see a hidden enemy heal
    fx.text('+' + h.heal, uPos(u), { color: '#b89cff' }); setFrac(v, h.hpAfter / u.maxHp); v.dirty = true;
  }
  for (const h of ev.heals) { const u = U(h.unitId), v = views.get(h.unitId); if (u && v) { setFrac(v, h.hpAfter / u.maxHp); v.dirty = true; } }
  if (ev.hid.length || ev.heals.length) { if (mine) sfx.swoosh(); await sleep(mine ? 380 : 120); }
}

/* ------------------------------ v2.96 the Quota aura ------------------------------ */
const auraOn = () => !!(aura && aura.on);
const auraId = (u) => (u.type !== 'symbol' ? u.type : (state.rival && state.rival.team === u.team && state.rival.id) || u.cmd || u.type);
const auraTint = (u) => auraColor(auraId(u), u.type === 'symbol' && u.cmd ? leaderOf(u.team).glow : monsterUltOf(u.type) ? monsterUltOf(u.type).color : elemColor(u.type));
const auraSize = (v) => (v.ink ? [v.ink.h, v.ink.w || 1] : v.giant ? [2, 2] : v.cmd ? [1.9, 1] : [1.45, 1.05]);
const auraSeen = (u) => u.alive && (u.team === 'player' || (!unseen(u) && !teamFogged(state, u)));
// How much aura a piece wears while nothing special happens, 0-1: a commander whose ULT is ready, a monster whose ULT is
// running, London Beak berserk, and Kael in "Level 5", where it grows every round.
function auraRest(u) {
  if (!started || !auraSeen(u) || isProp(u)) return 0;
  if (u.type === 'kaelArbiter') return isHold(state) ? Math.min(1, 0.25 + 0.2 * state.turnNumber) : 0.6;
  if (u.type === 'valenBoss') return state.units.some((q) => q.fell && q.team === u.team && callable(state, q)) ? 0.7 : 0;   // somebody is down and he can call them back
  if (u.type === 'thermaFire') return hasSpriteArt('thermaFire') ? 0.35 : 0.85;   // the fire never goes out; her drawings have flames of their own
  if (u.zerk) return views.get(u.id).ink && views.get(u.id).ink.form !== 'zerk' ? 0 : 0.9;
  if (u.status && AURA_ULTS.some((k) => u.status[k])) return 0.8;
  if (u.cmd && state.cmd && ultReady(state, u.team)) { const f = fieldLeader(state, u.team); return !f || f.id === u.id ? 0.75 : 0; }
  if (state.cmd && state.cmd[u.team] && monsterUltOf(u.type) && !mUltSpent(state, u) && !mUltBlocked(state, u) && mUltCharged(state, u)) return 0.6;   // charged up: it lights up on the board too
  return 0;
}
let pressed = [];   // pieces the power pushes back while it builds: they lean away and tremble
function syncAuras(dt) {
  if (!aura || !aura.on) return;
  for (const v of views.values()) {
    const u = U(v.id); if (!u) continue; const rest = v.root.visible ? auraRest(u) : 0;
    if (rest || aura.list.has(v.id)) aura.want(v.id, rest * (camLast === 'pov' && v.id === povId ? 0.55 : 1), v.root.position, auraSize(v), auraTint(u), powerOf(auraId(u), !u.cmd).p);
  }
  aura.update(dt);
  if (aura.tremor > 0.15) fx.kick(Math.min(0.17, 0.05 * aura.tremor));
  for (const q of pressed) { const a = aura.list.get(q.by), k = a ? Math.min(1, a.surge) * q.k : 0; q.now += (k - q.now) * Math.min(1, dt * 9); if (q.v.ink) q.v.ink.lean = q.side * q.now * 0.2 + Math.sin(T * 43 + q.v.phase) * 0.014 * q.now; q.v.body.scale.y = 1 - 0.07 * q.now; }
  if (pressed.length && pressed.every((q) => q.now < 0.01) && !aura.tremor) { for (const q of pressed) { if (q.v.ink) q.v.ink.lean = 0; q.v.body.scale.y = 1; } pressed = []; }
}
const unpress = () => { for (const q of pressed) { if (q.v.ink) q.v.ink.lean = 0; q.v.body.scale.y = 1; } pressed = []; };
// The power gathers: stones rise, the air bends, the ground shakes, weaker enemies nearby can barely stand. Resolves when it is full.
async function powerUp(v, { monster = false } = {}) {
  const u = v && U(v.id); if (!auraOn() || !u || !auraSeen(u) || !v.root.visible) return;
  const P = powerOf(auraId(u), monster || !u.cmd), at = v.root.position;
  aura.charge(v.id, at, auraSize(v), auraTint(u), P); sfx.rumble(); cineSfx.riser(P.ms / 1000);
  unpress(); for (const o of views.values()) {
    const w = U(o.id); if (!w || !w.alive || w.team === u.team || isProp(w) || o === v) continue; const d = o.root.position.distanceTo(at), k = Math.min(1, Math.max(0, 1.25 - d / (3.2 * P.p))) * Math.min(1, P.p * 0.8);
    if (k > 0.05) pressed.push({ v: o, by: v.id, k, now: 0, side: -screenSide(o.root.position.clone().sub(at), o.sign || 1) });
  }
  await sleep(P.ms);
}
function powerRelease(v, { stay = false } = {}) {
  if (!auraOn() || !v || !aura.list.has(v.id)) return; const a = aura.list.get(v.id); if (a.mode === 'rest') return;
  aura.release(v.id, { stay }); fx.kick(0.22 * a.p); if (a.p >= 1.3) cineSfx.impact();
  fx.crack({ x: a.x, y: a.y, z: a.z }, a.color, { size: 3 + a.p, hold: 2.4 });
}

/* ------------------------------ v2.71 London Beak: rage meter + the snap ------------------------------ */
// The meter hangs over his head for both players: pips while it fills, a countdown once it is full, turns left when berserk.
const rageTex = new Map();
function rageTexture(k, n, word) {
  const key0 = k + n; if (rageTex.has(key0)) return rageTex.get(key0);
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (k === 'pips') for (let i = 0; i < RAGE.full; i++) {
    const x = 128 + (i - (RAGE.full - 1) / 2) * 44;
    g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 17, 32); g.lineTo(x, 54); g.lineTo(x - 17, 32); g.closePath();
    g.fillStyle = i < n ? '#e8202c' : '#1a1414cc'; g.fill(); g.strokeStyle = '#0c0808'; g.lineWidth = 8; g.stroke(); g.strokeStyle = i < n ? '#ffd2c8' : '#a89a90'; g.lineWidth = 3; g.stroke();
  } else {
    g.fillStyle = k === 'warn' ? '#e8202c' : '#2a0508'; g.strokeStyle = '#0c0808'; g.lineWidth = 6; g.beginPath(); g.rect(14, 9, 228, 46); g.fill(); g.stroke();
    g.strokeStyle = k === 'warn' ? '#ffe2d6' : '#ff4a4a'; g.lineWidth = 3; g.stroke();
    g.fillStyle = k === 'warn' ? '#fff' : '#ff7a6a'; g.font = '900 34px "HelveticaNeue-CondensedBlack",Impact,sans-serif'; g.fillText(word, 128, 34);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData.shared = true; rageTex.set(key0, t); return t;
}
function syncRageFx(v, T) {
  const u = U(v.id); if (!u || !hasRage(u)) return;
  if (!v.rageFx) {
    v.rageFx = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); v.rageFx.renderOrder = 11; v.root.add(v.rageFx);
    v.zerkFx = fxSprite(0xff2030, 1.9, 2.3, 0.85); v.root.add(v.zerkFx);
  }
  const on = u.alive && started && !titleLive && !state.caught && !state.fallen, f = furyOf(u), zerk = !!u.zerk && v.ink ? v.ink.form === 'zerk' : !!u.zerk;
  v.rageFx.visible = on; v.zerkFx.visible = on && (zerk || rageFull(u)) && !(zerk && auraOn());
  if (!on) return;
  if (!v.snapReady) { v.snapReady = true; snapScene.prefetch(); }   // his card and his sounds, ready before he needs them
  const map = zerk ? rageTexture('zerk', u.zerk > 9 ? 9 : u.zerk, u.zerk > 9 ? 'BERSERK' : 'BERSERK ' + u.zerk) : rageFull(u) ? rageTexture('warn', f.left, 'SNAPS IN ' + f.left) : rageTexture('pips', u.zerk ? RAGE.full : f.n);
  if (v.rageFx.material.map !== map) { v.rageFx.material.map = map; v.rageFx.material.needsUpdate = true; }
  const k = rageFull(u) ? 1 + 0.08 * Math.abs(Math.sin(T * 7)) : 1;
  v.rageFx.scale.set(1.36 * k, 0.34 * k, 1); v.rageFx.position.y = v.hp.sprite.position.y + 0.27;
  if (v.zerkFx.visible) { v.zerkFx.material.opacity = zerk ? 0.34 + 0.16 * Math.sin(T * 9 + v.phase) : 0.12 + 0.1 * Math.abs(Math.sin(T * 5)); }
}
const snapScene = createSnapScene(), glassesShot = createGlassesShot();
const playSnap = steady(playRage);
async function playRage(ev, tk = runToken) {
  const u = U(ev.unitId), v = views.get(ev.unitId); if (!u || !v) return;
  const mine = ev.team === 'player', side = mine ? 'p' : 'e', seen = !hiddenNow(state, u) || mine, turns = (n) => n + ' turn' + (n > 1 ? 's' : '');
  if (ev.phase === 'up') { if (seen) logNote('<b>' + nm(u) + '</b> grows restless (rage ' + ev.n + ' of ' + RAGE.full + ').', side, 'minor'); return; }
  if (ev.phase === 'end') {
    if (v.ink) { v.ink.setForm(''); v.ink.setFrame(restFrame(v)); }
    logLine('<b>' + nm(u) + '</b> picks up his hat. For now.', side); return;
  }
  if (ev.phase !== 'snap') {   // the warning: he shakes, hands at his head, but holds on
    logLine('<b>' + nm(u) + '</b> ' + (ev.phase === 'full' ? 'is out of patience' : 'can barely hold it') + ': he snaps in ' + turns(ev.left) + '.', side);
    if (!seen) return;
    await camWait([u]); if (tk !== runToken) return;
    const p = uPos(u); snapScene.prefetch();
    if (v.ink) v.ink.setFrame(restFrame(v));
    sfx.windup(); beakSound('warn'); fx.text(ev.left > 1 ? 'SNAPS IN ' + ev.left + ' TURNS' : 'SNAPS NEXT TURN', up(p, 1.3), { color: '#ff5a5a', size: 0.8, life: 1.5 }); fx.ring(p, 0xff2a34, { max: 1.6, life: 0.5 });
    await sleep(850); return;
  }
  // the snap: his line over the splash art, then the hat comes off on the board
  ringId = u.id; ringColor = 0xff2a34;
  armFinish(ev.team, { kind: 'mult', unitId: u.id });
  logLine('<b>' + nm(u) + '</b> snaps: berserk ' + (ev.turns > 9 ? 'until he falls' : 'for ' + turns(ev.turns)) + '!', side);
  await camWait([u]); if (tk !== runToken) return;
  const film = match.mode === 'mission' && STORY_BATTLES[match.fight].crashOut, crash = film && !state.crashedOut ? film : null;   // state = once per fight, also after a reload
  if (crash) { state.crashedOut = true; await storyMovie(crash); if (tk !== runToken) return; }
  else if (settings.juice && !fx.reduced) { await snapScene.play(); if (tk !== runToken) return; }
  const p = uPos(u);
  if (!crash) beakSound('roar');   // it swells for about half a second, so its peak meets the hat flying off
  if (v.ink) {
    v.ink.setForm('');
    powerUp(v); const ms = crash ? 0 : v.ink.play('ult');   // the clip has shown it: he is back on the board with the blade in his hands
    if (ms) {   // frame 3 of 11 = the hat flies off
      v.castUntil = gameNow() + ms + 200;
      await sleep(ms * 3 / 11); if (tk !== runToken) return;
      powerRelease(v); sfx.crit(); fx.kick(0.4); fx.flash(up(p, 1.3), 0xffffff, { size: 2.6 }); fx.burst(up(p, 1.5), 0x1a1210, { count: 24, speed: 3 }); fx.burst(up(p, 0.9), 0xff2030, { count: 40, speed: 3.4, size: 0.26 }); fx.ring(p, 0xff2030, { max: 3, life: 0.8 });
      await sleep(ms * 8 / 11 - 60); if (tk !== runToken) return;
      v.castUntil = 0;
    } else { powerRelease(v); sfx.crit(); fx.kick(0.4); fx.burst(up(p, 0.9), 0xff2030, { count: 40, speed: 3.4, size: 0.26 }); }
    // his hands are empty while he changes: the blade comes back in a flash and he slams it into the ground
    v.ink.setForm('zerk'); const land = v.ink.play('land');
    sfx.finishDrop ? sfx.finishDrop() : sfx.hit(); fx.flash(up(p, 0.5), 0xff5a4a, { size: 2.8 }); fx.ring(p, 0xff3a3a, { max: 2.4, life: 0.5 }); fx.kick(0.3); fx.burst(up(p, 0.2), 0xff4a3a, { count: 26, speed: 3, size: 0.2 });
    if (land) await sleep(land + 120); v.ink.setFrame('idle');
  } else { sfx.crit(); fx.kick(0.4); fx.burst(up(p, 0.9), 0xff2030, { count: 50, speed: 3.6, size: 0.26 }); fx.ring(p, 0xff2030, { max: 3, life: 0.8 }); }
  fx.text('BERSERK', up(p, 1.3), { color: '#ff3a3a', size: 1.1, life: 1.4 });
  await sleep(420);
}
/* ---- v2.233 Puffy & Ruffy (sphinxBull.js, pairPlay.js): the button next to ABILITY turns them, later it is their second skill ---- */
const pair = createPairPlay({
  unit: U, views, at: uPos, posAt, world, up, name: nm, unseen, sfx, tween, ease, wait: sleep, faceTo, hit: abilityHitFx, finish: finishHits, rest: restFrame, log: logLine, sync: syncStatus, camWait, scene,
  chat: () => chat, swap: swapView, powerUp, powerRelease, alive: () => { const tk = runToken; return () => tk === runToken; }
});
const rio = createRioPlay({ unit: U, views, at: uPos, world, up, name: nm, unseen, sfx, wait: sleep, faceTo, hit: abilityHitFx, finish: finishHits, rest: restFrame, log: logLine, sync: syncStatus, camWait });
const playTurn = (ev) => (unseen(U(ev.unitId)) ? void swapView(U(ev.unitId)) : pair.turn(ev, fx));
function paintTwo(s) {
  const b = $('btnTwo'), ok = s && s.alive && s.team === 'player' && !aim, turn = ok && canTurn(state, s), ab = ok && !turn && cfgOf(s).ability2; b.classList.toggle('hidden', !turn && !ab); b.classList.toggle('on', turn); if (turn) { b.disabled = false; b.textContent = '✦ TRANSFORM · FREE'; }
  if (!ab) return;
  const why = second(s, () => abilityBlocked(state, s)), none = !why && !second(s, () => abilityTargets(state, s).length); b.disabled = !!why || none;
  b.textContent = '✦ ' + ab.name.toUpperCase() + ' · ' + ab.cost + ' AP' + (why === 'used' ? ' (USED)' : why === 'ap' ? ' (NEED ' + ab.cost + ')' : why === 'stunned' ? ' (STUNNED)' : why === 'jammed' ? ' (JAMMED)' : why === 'halted' ? ' (STOPPED)' : why === 'done' ? ' (DONE)' : why === 'fresh' ? ' (NEXT TURN)' : why === 'calm' ? ' (CALMED)' : why ? ' (NOT NOW)' : none ? ' (NOBODY IN REACH)' : '');
}
async function twoNow() {
  const u = sel && U(sel), tk = runToken; if (!playerCanAct() || !u) return;
  if (!canTurn(state, u)) { startAim(true); return; }
  const ev = performTurn(state, u); if (!ev) { sfx.error(); return; }
  undoStack = []; aim = aimPick = null; target = null; pendMove = null; busy = true; refreshUI();
  await settle(); if (tk !== runToken) return;
  await playTurn(ev); if (tk !== runToken) return;
  busy = false; refreshUI(); checkAutoEnd();
}
async function snapNow() {
  const u = sel && U(sel), tk = runToken; if (!playerCanAct() || !u) return;
  const ev = performSnap(state, u); if (!ev) { sfx.error(); return; }
  undoStack = []; aim = aimPick = null; target = null; pendMove = null; busy = true; refreshUI();
  await settle(); if (tk !== runToken) return;
  await playSnap(ev, tk); if (tk !== runToken) return;
  ringId = null; busy = false; refreshUI(); checkAutoEnd();
}
{
  const b = document.createElement('button'); b.id = 'btnSnap'; b.className = 'hidden'; b.textContent = 'SNAP';
  b.style.cssText = 'flex:.8;min-width:56px;padding-left:0;padding-right:0;white-space:nowrap;font-size:12px;letter-spacing:.04em;background:linear-gradient(#c4121c,#6e0810);border:1.5px solid #ff6a5a;color:#fff';
  $('btnAbility').after(b); b.addEventListener('click', () => { unlock(); snapNow(); });
  const d = document.createElement('button'); d.id = 'btnShield'; d.className = 'hidden'; d.textContent = '✦ DOME';
  $('btnAbility').after(d); d.addEventListener('click', () => { unlock(); openShield(); });
  const w = document.createElement('button'); w.id = 'btnTwo'; w.className = 'hidden'; $('btnAbility').after(w); w.addEventListener('click', () => { unlock(); twoNow(); });
}

/* ------------------------------ main loop ------------------------------ */
const clock = new THREE.Clock(); let T = 0;
// Title screen on/off. v2.35: also called right before a fight frames the board, so the fight camera never keeps
// the closer title-screen framing (it did on big 16:9 screens: the near rows of a 12x12 map were cut off).
function syncTitle() {
  const tl = menuOpen && !started && !$('menu').classList.contains('hidden');
  if (tl !== titleLive) { titleLive = tl; $('menu').classList.toggle('title', tl); document.body.classList.toggle('titleOn', tl); paintHero(); applyViewOffset(); if (!userMoved) fitCamera(true); }
  return tl;
}
const tmpV = new THREE.Vector3();
function frame() {
  requestAnimationFrame(frame);
  const raw = clock.getDelta();
  gpFrame(raw); stepQuality(raw);
  const frozen = performance.now() < freezeUntil, dt = frozen ? 0 : Math.min(0.05, raw) * (cine ? cine.scale : 1); T += dt;
  if (ex && ex.active) { ex.frame(Math.min(0.1, raw)); return; }
  if (glLost) return; lateArt();
  playHeldTap(); noteTurn(); stepAuto(); const dq = dt * pace();   // dq = the fight's own time (2x), dt = everything that just lives (idle, weather)
  const tl = syncTitle();
  menuLive.update(dt, tl);
  for (const v of views.values()) if (v.status) {
    if (v.status.charge) { const k = 0.5 + 0.5 * Math.sin(T * 6); v.status.charge.scale.setScalar(0.9 + 0.35 * k); v.status.charge.rotation.z += dt * 3; }
    if (v.status.aegis) v.status.aegis.rotation.y += dt * 0.8;
    if (v.status.mark) { v.status.mark.material.rotation += dt * 1.6; v.status.mark.scale.setScalar(0.9 + 0.12 * Math.sin(T * 6)); }
    if (v.status.stun) { v.status.stun.material.rotation -= dt * 4; v.status.stun.material.opacity = 0.6 + 0.4 * Math.abs(Math.sin(T * 11)); }
    if (v.status.stim) v.status.stim.scale.setScalar(1 + 0.06 * Math.sin(T * 9));
  }
  quotaUI.frame(T, dt); if (!busy || !started) { ventLook.sync(state); reignLook.sync(rains(state), state.tell ? state.tell.tiles : []); } else reignLook.keep((id) => (U(id) || {}).alive); ventLook.frame(T, dt); reignLook.frame(T);
  for (const q of zoneGroup.children) { q.material.opacity = 0.5 + 0.18 * Math.sin(T * (q.userData.zone === 'maelstrom' ? 5 : 2.2)); }
  for (const m of overlays.values()) if (m.visible && m.userData.mode === 'special') { const k = 0.5 + 0.5 * Math.sin(T * 5); m.material.opacity = 0.55 + 0.45 * k; m.scale.setScalar(1 + 0.07 * k); }
  for (const f of board ? board.anim : []) f(T);
  for (const f of arena.anim) f(T);
  syncRings(T, dt); syncShields(T, dt); syncFallen(T); syncStrings(T, dt);
  for (const o of arena.group.children) if (o.userData.farSide) { const [fx, fz] = o.userData.farSide; o.visible = fx * camera.position.x + fz * camera.position.z < 0; }   // signs that would only show their backs
  for (const v of views.values()) {
    if (!v.root.visible) continue;
    // the active unit floats a little higher with a quicker bob so it reads at a glance
    v.body.position.y = v.id === ringId && !v.giant ? 0.06 + Math.sin(T * 3.4) * 0.05 : Math.sin(T * 2.1 + v.phase) * 0.028;
    { const hu = U(v.id), want = hu && overWater(state, hu) ? 0.24 : 0; if (want || v.lift) { v.lift = (v.lift || 0) + (want - (v.lift || 0)) * Math.min(1, dt * 7); if (!want && v.lift < 0.004) v.lift = 0; v.body.position.y += v.lift + (want ? Math.sin(T * 3.1 + v.phase) * 0.03 : 0); } }   // v2.203 a flyer hovers over the water
    if (v.cmd) {
      v.cmdAnim(T, dt);
      const cu = U(v.id); v.aura.visible = !!(cu && cu.alive && ultReady(state, cu.team)) && !auraOn();
      if (v.flashT > 0) { v.flashT = Math.max(0, v.flashT - dq); v.flash.material.opacity = Math.min(1, v.flashT * 3.2); }
    }
    syncCmdFx(v, T);
    syncStealthFx(v, T);
    if (state.ult) syncMultFx(v, T);
    syncRageFx(v, T); syncMoodFx(v, T);
    for (const s of v.spin) {
      if (s.kind === 'sway') s.o.userData.sway(T + v.phase);
      else if (s.kind === 'spin') s.o.rotation.y += dt * s.speed;
      else if (s.kind === 'glow') s.o.material.emissiveIntensity = 0.8 + 0.5 * Math.sin(T * 4);
      else if (s.kind === 'spark') { s.o.rotation.z += dt * 9; s.o.scale.setScalar(0.05 + 0.035 * Math.abs(Math.sin(T * 13 + v.phase))); }
      else s.o.rotation.x = -0.3 + Math.sin(T * 5 + v.phase) * 0.12 * s.s;
    }
    if (v.cut && !(U(v.id) || {}).cut) { v.cut = 0; v.dirty = true; }   // the health cut ends with the turn
    if (Math.abs(v.shown - v.frac) > 0.002 || Math.abs(v.ghost - v.frac) > 0.002 || v.dirty) {
      v.shown += (v.frac - v.shown) * Math.min(1, dq * 14);
      v.ghost = v.ghost > v.frac ? Math.max(v.frac, v.ghost - dq * 0.45) : v.frac;
      if (v.ghost < v.shown) v.ghost = v.shown;
      v.hp.draw(v.shown, v.ghost, v.cut, v.fore); v.dirty = false;
    }
  }
  const pulse = 0.5 + 0.5 * Math.sin(T * 5);
  for (const m of overlays.values()) if (m.visible) {
    const md = m.userData.mode;
    m.material.opacity = md === 'charge' ? 0.4 + 0.5 * (0.5 + 0.5 * Math.sin(T * 8)) : md === 'abilityPick' || md === 'movePick' ? 0.8 + pulse * 0.2 : md === 'danger' ? 0.48 + pulse * 0.06 : art.ink ? 0.72 + pulse * 0.26 : 0.42 + pulse * 0.28;   // v2.97: stronger on the brush-painted tiles
  }
  pathMat.opacity = 0.75 + 0.25 * pulse;
  const follow = (ring, id, y) => {
    const v = id && views.get(id), u = id && U(id);
    if (v && u && u.alive && v.root.visible && !unseen(u)) { ring.visible = true; ring.position.set(v.root.position.x, world(u.x, u.z).y + y, v.root.position.z); const rs = 1 + pulse * 0.1; if (v.giant) ring.scale.set(rs * 2.2, rs * (v.turns ? 2.2 : 1.1), rs); else ring.scale.setScalar(rs); } else ring.visible = false;
  };
  selRing.material.color.setHex(ringColor); follow(selRing, ringId, 0.2); follow(tgtRing, target, 0.2);
  if (art.ink) tgtRing.rotation.z += dt * 0.7;
  { const kv = koTarget && koTarget === target && views.get(koTarget); koMark.visible = !!(kv && kv.root.visible); if (koMark.visible) { koMark.position.copy(kv.root.position); koMark.position.y += (kv.giant ? 2.9 : kv.cmd ? 3.6 : 2.45) + Math.sin(T * 4) * 0.06; } }
  selGlow.visible = selRing.visible; if (selGlow.visible) { selGlow.position.copy(selRing.position); selGlow.position.y -= 0.12; selGlow.scale.copy(selRing.scale); selGlow.material.color.setHex(ringColor); selGlow.material.opacity = 0.2 + pulse * 0.15; }
  pcCamera(Math.min(0.05, raw)); pcHover();
  if (cine) updateCine(Math.min(0.25, raw));   // real time: slow phones must not stretch the cutscene
  else if (!updateCam(dq)) {
    camGestures();
    if (closeOn()) closeStep(dq); else controls.target.lerp(focusGoal, 1 - Math.exp(-dq * 2.2));
    controls.autoRotate = menuOpen && !started; controls.autoRotateSpeed = 0.9;
    controls.update();
  }
  fx.update(dq);
  const sh = fx.shake;
  if (sh > 0.001) camera.position.add(tmpV.set((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh * 0.6, (Math.random() - 0.5) * sh));
  syncAuras(dt);
  { const pts = []; for (const v of views.values()) if (v.root.visible && !unseen(U(v.id))) pts.push(seePt(v)); seeThru.update(camera, pts, Math.min(0.05, raw)); }
  focusFade(Math.min(0.05, raw));
  if (art.ink) inkBillboards();
  tickInk(T, renderer, camera); for (const v of views.values()) if (v.inked) { v.inked.dots.visible = v.root.visible && v.hp.sprite.visible; if (v.inked.tag) v.inked.tag.visible = v.hp.sprite.visible && camLast !== 'pov'; }
  if (chat) chat.update(Math.min(0.05, raw));
  // shoulder view: HP bars right in front of the lens would fill the screen, so hide them for this render only
  const hidHp = [];
  const hidCine = [];
  if (cine) for (const v of views.values()) {   // HP bars off, and pieces right in front of the lens step aside
    if (v.hp.sprite.visible) { v.hp.sprite.visible = false; hidHp.push(v); }
    if (v.root.visible && v !== cine.tv && v.root.position.distanceToSquared(cine.cp) > 0.05 && v.root.position.distanceToSquared(camera.position) < 9) { v.root.visible = false; hidCine.push(v); }
  }
  else if (camLast === 'pov') for (const v of views.values()) if (v.hp.sprite.visible && v.root.visible && (v.id === povId || v.root.position.distanceToSquared(camera.position) < 20)) { v.hp.sprite.visible = false; hidHp.push(v); }
  const hidSt = [];   // v2.49: hidden enemy assassins are invisible
  if (state && started) for (const u of state.units) if (unseen(u)) { const v = views.get(u.id); if (v && v.root.visible) { v.root.visible = false; hidSt.push(v); } }
  if (!cine) crits.apply(camera);
  renderer.render(scene, camera);
  if (aura) aura.after(renderer, camera);
  crits.restore(camera);
  for (const v of hidSt) v.root.visible = true;
  for (const v of hidHp) v.hp.sprite.visible = true;
  for (const v of hidCine) v.root.visible = true;
  if (sh > 0.001) camera.position.sub(tmpV);
}

// v2.39 UnitBillboards: each sprite turns around Y to face the camera (never tilts), mirrors itself when its unit
// faces screen-left, and breathes (STATE_01 idle: a small squash-and-stretch, offset per unit so armies don't bob
// in unison). HP bars stay faint at full health unless the piece is active, picked or targeted.
// v2.47 focus fade (Justin: less clutter): while you pick a piece, every other piece fades a little (⚙ Focus fade
// slider, Off to Strong). The picked piece and its target stay solid. Any action snaps everyone back at once.
// v2.209 pieces whose picture covers the middle of a tile the picked one could walk to: they turn to ghosts, and taps go through them (tapPick.js).
let frontAt = 0, frontIds = new Set();
function inFront() {
  const now = performance.now(); if (now - frontAt < 160) return frontIds; frontAt = now; frontIds = new Set();
  const lit = []; for (const [k, m] of overlays) if (m.visible && TAP_MOVE.includes(m.userData.mode)) { const [x, z] = k.split(',').map(Number); lit.push(scrOf(world(x, z))); }
  if (!lit.length) return frontIds;
  for (const v of views.values()) {
    if (!v.root.visible) continue;
    const a = scrOf(v.root.position), b = scrOf(v.root.position, v.ink ? v.ink.h * 0.92 : 1.7), w = Math.abs(a.y - b.y) * (v.giant ? 0.7 : 0.36);
    if (lit.some((p) => p.y < a.y - 6 && p.y > b.y && Math.abs(p.x - a.x) < w)) frontIds.add(v.id);
  }
  return frontIds;
}
function focusFade(dt) {
  const f = +settings.focusFade || 0, on = f > 0.001 && started && state && !state.winner && !busy && !cine && !menuOpen && !(ex && ex.active);
  const focus = on && !gaze ? sel || insp : null, front = focus && sel === focus && !aim && !ultMode ? inFront() : null;
  for (const v of views.values()) {
    const keep = !focus || isDodge(state) || v.id === focus || v.id === target || v.id === ringId || v.id === lockId || (!settings.fadeFoes && (U(v.id) || {}).team !== 'player');
    const cover = front && front.has(v.id), want = !keep ? Math.min(1 - 0.75 * f, cover ? 0.3 : 1) : 1;
    const fd = v.fade || (v.fade = { o: v.root, a: 1, mats: null });
    if (v.flashing || v.dying || Math.abs(fd.a - want) < 0.001) continue;
    fd.a = !on ? want : fd.a + Math.sign(want - fd.a) * Math.min(Math.abs(want - fd.a), dt * 4);
    if (fd.a < 0.999 && !fd.mats) matsOn(fd);
    if (fd.mats) { if (fd.a >= 0.999) { fd.a = 1; matsOff(fd); } else setAlpha(fd, fd.a); }
  }
}

// the points a building must not hide: each piece's chest (its head too for tall pieces)
const seePts = new WeakMap();
function seePt(v) {
  let p = seePts.get(v); if (!p) { p = new THREE.Vector3(); seePts.set(v, p); }
  return p.set(v.root.position.x, v.root.position.y + (v.giant ? 0.9 : v.cmd ? 1.1 : 0.6), v.root.position.z);
}

// v2.173 (Justin: her lower body shouldn't show in the water) Seaperiar and her archers stand IN it: the picture sits lower and is
// cut at the waterline, in every pose. How deep = "wade" in the sprite manifest. On the quay she shows her whole tail.
const wakeGeo = new THREE.RingGeometry(0.9, 1, 40); wakeGeo.userData.shared = true;
function wade(v) {
  const u = U(v.id); if (!u) return;
  const e = v.ink.entry, r = v.root, wet = u.alive ? tilesOf(u).every((t) => (state.board[t.z] || [])[t.x] === 'Water') : v.wade > 0.5, home = uPos(u).y, w = v.ink.mat.userData.wade.value;
  if (v.wade === undefined) { v.wade = wet ? 1 : 0; v.hpY = v.hp.sprite.position.y; v.wake = new THREE.Mesh(wakeGeo, new THREE.MeshBasicMaterial({ color: 0xe6f6f8, transparent: true, depthWrite: false })); v.wake.rotation.x = -Math.PI / 2; r.add(v.wake); }
  v.wade += ((wet ? 1 : 0) - v.wade) * 0.12; if (Math.abs((wet ? 1 : 0) - v.wade) < 0.004) v.wade = wet ? 1 : 0;
  const D = e.deep && e.deep[v.ink.state], line = Array.isArray(D) ? D[Math.min(v.ink.li, D.length - 1)] : D == null ? e.wade : D;   // v2.174 "deep" in the manifest: a pose (or each drawing of it) with a waterline of its own
  v.line = v.line === undefined || Array.isArray(D) ? line : v.line + (line - v.line) * 0.14;
  const deep = v.wade * v.line * e.h, sunk = Math.max(0, home - r.position.y);   // sunk: she dives, or an archer goes under
  v.ink.flip.position.y -= deep; v.hp.sprite.position.y = v.hpY - deep; w.set(deep || sunk ? (deep + sunk) / e.h : 0, T);
  const k = (T * 0.45 + v.phase) % 1, s = (r.userData.giant ? 0.75 : 0.36) * (1 + 0.55 * k); v.wake.visible = v.wade > 0.5 && sunk < 0.1; v.wake.scale.set(s, s, 1); v.wake.position.y = 0.12; v.wake.material.opacity = 0.7 * (1 - k);
  for (const o of r.userData.base.children) if (o !== r.userData.rim) o.visible = v.wade < 0.5;
}
function inkBillboards() {
  const cx = camera.position.x, cz = camera.position.z;
  for (const v of views.values()) {
    if (!v.ink) { if ((U(v.id) || {}).type === 'iceWall') v.hp.sprite.material.opacity = v.frac >= 0.999 && v.id !== target && v.id !== insp && !v.fore ? 0 : 1; continue; }   // a ring of 8 blocks: no bars until one is hit
    if (!v.root.visible) continue;
    const r = v.root, yaw = Math.atan2(cx - r.position.x, cz - r.position.z);
    v.body.rotation.y = yaw - r.rotation.y;
    const side = Math.sin(r.rotation.y - yaw);
    if (side > 0.12) v.sign = 1; else if (side < -0.12) v.sign = -1;
    v.ink.setView(Math.cos(r.rotation.y - yaw));
    // steep cameras (bird's-eye aiming view): lean the sprite back toward the lens so it never turns edge-on
    const el = Math.atan2(camera.position.y - r.position.y, Math.hypot(cx - r.position.x, cz - r.position.z));
    v.ink.flip.rotation.x = v.ink.flat ? -1.45 * v.ink.flat : -Math.max(0, el - 0.95) * 0.9;   // flat = lies on the floor (knockPlay.js)
    v.ink.flip.rotation.z = v.ink.lean || 0;
    if (v.ink.setForm) {   // v2.71 berserk look (playRage switches it on itself, after the hat has come off)
      const zu = U(v.id), z = !!(zu && zu.alive && zu.zerk);
      if (z && !busy) v.ink.setForm('zerk'); else if (!z && zu && zu.alive) v.ink.setForm('');
      if (v.ink.state === 'warn') v.ink.flip.rotation.z += Math.sin(T * 34) * 0.035 * Math.max(0, Math.sin(T * 2.6 + v.phase));   // the head shake comes in fits
    }
    if ((v.ink.state === 'idle' || (!busy && (v.ink.state === 'windup' || v.ink.state === 'flare') && v.ink.has('flare')) || v.ink.state === 'warn' || v.ink.state === 'ult' || v.ink.state === 'ready') && !(v.ink.seq && v.ink.seq(v.ink.state))) {  const r0 = restFrame(v); if (r0 !== v.ink.state) v.ink.setFrame(r0); }
    if (v.ink.tick) v.ink.tick(T);   // v2.51 frame loops (Kira's idle)   // v2.50.2 aura ULT form   // v2.46 attack / hit / walk lean (screen-plane tilt)
    const b = v.ink.entry.loops && v.ink.entry.loops.idle && !(state.tell && state.tell.by === v.id) ? 0 : 0.5 + 0.5 * Math.sin(T * 2.1 + v.phase * 1.7);   // drawn idle loops breathe on their own
    v.ink.flip.scale.set(v.sign * (1 + 0.018 * (1 - b)), 1 + 0.026 * b, 1);
    if (v.ink.baseY === undefined) v.ink.baseY = v.ink.flip.position.y;
    v.ink.flip.position.y = v.ink.baseY + 0.035 * b;   // v2.45 gentle idle bob
    if (v.ink.entry.wade) wade(v);
    const hot = v.id === ringId || v.id === sel || v.id === target || v.id === insp || v.id === lockId;
    v.hp.sprite.material.opacity = v.frac >= 0.999 && !hot && !v.fore ? 0 : 1;
  }
}
// v2.50.2 (Justin): while a monster's aura ULT lasts (Inferno Aura, Blood Frenzy, its own Sanctuary Grove) its resting
// pose is its ULT form, if the art has one; otherwise idle.
const AURA_ULTS = ['infernoAura', 'bloodFrenzy'];
const tellPose = (t) => (t.kind === 'ring' || t.kind === 'coil' ? 'flare' : 'windup');
// v2.197 the ULT has burnt out: a drawn 'cool' sequence (fire goes out, smoke, she straightens up), then back to rest
function coolDown(v) { const ms = v.ink.play('cool'); after(ms + 250, () => { if (v.ink.state === 'cool') v.ink.setFrame(restFrame(v)); }); }
function restFrame(v) {
  if (!v.ink) return 'idle';
  const u = state && U(v.id);
  if (!u || !u.alive) return u && u.down > 0 && v.ink.has('ko') ? 'ko' : 'idle';
  if (v.ink.has('ult')) {
    if (v.castUntil && gameNow() < v.castUntil) return v.ink.state;   // commander ULT cast pose
    const on = (u.status && AURA_ULTS.some((k) => u.status[k])) || (state.zones || []).some((z) => z.by === u.id && z.id === 'sanctuary');
    if (on) return 'ult';
  }
  if (state.tell && state.tell.by === u.id && v.ink.has('flare')) return tellPose(state.tell);   // v2.141 Dad stays wound up until the swing lands
  if (v.ink.has('hold') && reignLook.aims(u.id)) return 'hold';   // v2.259 Cassius keeps his arm up until the arrows land
  if (rageFull(u) && v.ink.has('warn')) return 'warn';   // v2.71 London Beak, about to snap
  // v2.51: art with a fighting stance ('ready') takes it while you have the piece selected
  if (v.id === sel && !busy && v.ink.has('ready')) return 'ready';
  return 'idle';
}
// v2.46 screen-space side of a world direction: +1 when it points to the right of the screen, -1 to the left.
const _camR = new THREE.Vector3();
// Straight into / out of the screen (shoulder view) it falls back to the way the sprite faces (`fb`), so a lunge
// always leans somewhere.
function screenSide(dir, fb = 1) {
  _camR.set(1, 0, 0).applyQuaternion(camera.quaternion);
  const l = Math.hypot(dir.x, dir.z) || 1, d = (_camR.x * dir.x + _camR.z * dir.z) / l;
  return Math.abs(d) < 0.2 ? fb : Math.sign(d);
}
function leanTo(v, to, ms) { const from = v.ink.lean || 0; return tween(ms, (k) => { v.ink.lean = from + (to - from) * ease.out(k); }); }
// Motion smear: fading translucent ink-tinted copies of the sprite left behind on a lunge.
function inkSmear(v, team) {
  v.root.updateMatrixWorld(true);
  const g = smearGhost(v.ink, team === 'player' ? 0x5a78ff : 0xff6a44, 0.5); scene.add(g);
  let age = 0;
  fx.add({ update: (dt) => { age += dt; g.material.opacity = 0.5 * Math.max(0, 1 - age / 0.3); return age < 0.3; }, dispose: () => { scene.remove(g); g.material.dispose(); } });
}

/* ------------------------------ exploration hub ------------------------------ */
cg = initCampaignUI({ level: () => ex.save.level, save: campaign, sfx, thumb: monsterThumb, portrait: (t, fight) => portraitOf((CONFIG.monsters[t] && CONFIG.monsters[t].modelAs) || t) || (STORY_ART.includes(t) ? 'assets/sprites/' + (fight && (STORY_BATTLES[fight].outfits || []).includes(t) ? skinOf(t).art : t) + '.png' : t === 'fieldOrphan' ? 'assets/avatars/orphan.webp' : null), owns: (t) => profile.isUnlocked(t), cmdName: (id) => COMMANDERS[id].name, tester: TESTER });
$('btnOrigins').addEventListener('click', openOrigins);
ex = initExplore({
  sky: () => settings.sky, renderer, store, profile, sfx, dev: DEV, tester: TESTER,
  thumb: monsterThumb, portrait: portraitOf,
  onBattle: (enc) => (mission ? missionFight(enc.id, missionSquad) : startWild(enc)),
  heroName: () => heroName(),
  walkTip: () => coach.walkTip(),
  onMissionFight: async (m, e) => {
    if (STORY_BATTLES[e.id].fixed) { missionSquad = fixSquad(STORY_BATTLES[e.id], null, () => false); return true; }   // v2.88 the whole squad is already here
    missionSquad = await cg.squad(e.id); return !!missionSquad;
  },
  onMissionCode: (m, s, u) => cg.lock({ code: u.code, hint: u.hint, title: s.sub }),
  onMissionVideo: storyMovie,
  // v2.88 Kael walks up: Justin's video once levelFive.js FOOTSTEPS has one, until then the boots drawn in footsteps.js. The music dies on the first step.
  onMissionSteps: async (s) => {
    if (s.src) await playStoryVideo({ src: s.src, poster: s.poster, tall: true, cut: s.cut, onCut: () => { quietNow = true; updateMusic(); } });   // the party music stops with the laughing
    else await playFootsteps({ onFirst: () => { quietNow = true; updateMusic(); }, thud: (v) => sfx.boot(v), calm: !settings.juice || fx.reduced });
    quietNow = false;
  },
  onMissionCall: async (s) => {
    callNow = true; updateMusic();
    await playPhoneCall({ lines: s.lines, callers: s.callers, sfx, calm: !settings.juice || fx.reduced, onCut: () => { quietNow = true; updateMusic(); } });   // the line goes dead, the music with it
    callNow = quietNow = false;
  },
  // v2.179 the shooting gallery in Off Hours (galleryUI.js). story = Phattra's try: her name on the board, a win ends it.
  onGallery: async ({ story = false }) => {
    const easy = settings.timing !== 'standard'; unlock(); if (easy) setTiming('relaxed');   // the auto setting would shoot by itself
    const r = await playGallery({ name: story ? 'PHATTRA' : (profile.name || 'YOU').toUpperCase(), best: story ? 0 : ex.save.gallery, story, easy, sfx, dev: DEV,
      onScore: (n) => { if (story) return false; ex.save.setGallery(n); return n > BEAT && profile.winTitle(PRIZE.title); } });
    setTiming(settings.timing); return r.beat;
  },
  onMissionAhead: (shots) => { if (shots.length) loadShots(shots); },
  onMissionStills: async (s) => {
    await playStills({ shots: s.shots, who: CAMPAIGN_SPEAKERS, name: heroName(), calm: !settings.juice || fx.reduced, clip: (u, loop, vol = 1, to = 'voice') => playClip(u, vol, { loop, keep: false, to }), onShot: (q) => { if (q.music !== undefined) { stillsTheme = q.music; updateMusic(); } } });
    stillsTheme = undefined;
  },
  onMissionDone: (m) => missionDone(m),
  // v2.146 the locked Bond Table in the walkable market opens Cleo's prologue once she is `ready` for this player.
  bondOpen: () => originOpen('cleo', TESTER), onBond: () => { ex.stepOut(); startMission('cleo', campaign.done('cleo')); },
  onTalk: () => coach.talked(),
  onExit: () => { filmScreen(false); wildEnc = null; mission = null; openMenu(); updateMusic(); },
  onTeam: () => { unlock(); openTeam(TEAM_SIZE); },   // story fights always use the 5-slot team
  blocked: () => galleryOpen() || !$('team').classList.contains('hidden') || cg.open || videoOpen() || stillsOpen() || stepsOpen() || callOpen() || !!$('hpOv') || mapOpen() || travel.isOpen() || passiveUI.isOpen() || pc.isOpen(),
  passiveChip: (box) => passiveUI.chip(box),
  onTravel: () => { unlock(); travel.open(); },
  onHear: setMusicNear, calm: () => !settings.juice || fx.reduced,
  onActive: (on) => { controls.enabled = !on; },
  onZone: () => { if (mission && mission.def.film) filmScreen(mission.zone().id === mission.def.zone); updateMusic(); paintMenu(); },
  onScene: (id) => { if (id) updateMusic(); else setTimeout(updateMusic, 600); },   // the end waits a moment, so scenes in a row share one song
  getCam: () => settings.hubCam,
  setCam: (m) => { settings.hubCam = m === 'pov' ? 'pov' : 'iso'; saveSettings(); }
});

/* ------------------------------ boot ------------------------------ */
const menuLive = initMenuLive({ THREE, scene, fx, posAt, softTexture, getState: () => state, getViews: () => views });
ex.save.rankGift(profile.rank.best);   // promotions from before v2.207 (or a fight dropped by an update) count too
state = idleState();
buildWorld(); fitCamera(false); layout(); paintMenu(); refreshUI(); frame();
window.__capsuleReady = true;

// Small read-only hook for automated testing (and curious players).
window.__capsule = {
  crits,
  startMission,
  gallery: galleryState, ultRule: ULT_RULE,
  musicNear, travel, stills: stillsState, call: callState, passive: passiveUI,
  fallenMarks: () => fallenGroup.children.filter((s) => s.visible).length, rings: () => [...rings.keys()].map((k) => DROP_IDS.find((id) => k.endsWith(id))), syncViews, setArc: (k) => { setArcShape(k); refreshUI(); }, spriteLoadsLeft, campaign, get mission() { return mission; }, forceEnd: (w, why = 'goal') => { state.winner = w; state.winReason = why; finishGame(); },
  timing: forcedTiming, timingClock, logText: () => logHist.join(' | '), battleLog: blog, ink: { get got() { return inkGot; }, catchInk, revealInk }, coliseum: col, logRows: (f) => blog.visible(f).map((r) => ({ kind: r.kind, side: r.side, text: r.html.replace(/<[^>]+>/g, '') })),
  get arenaKey() { return arenaKey; }, renderInfo: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries }),
  reign: () => ({ ...reignLook.info(), rain: state.rain || [] }),
  vents: () => ({ ...ventLook.info(), chip: ventChip(state), next: state.vents.next, up: state.vents.up }),
  boardInk: () => { const r = { blocked: state.board.flat().filter((t) => t === 'Pillar' || t === 'Crate').length, woods: state.board.flat().filter((t) => t === 'Forest').length, lines: 0, feet: 0, trees: 0, shown: false }; board.group.traverse((o) => { if (o.userData.brushLine) r.lines++; r.feet += o.userData.feet || 0; if (o.userData.trees) { r.trees += o.userData.trees; r.shown = o.visible; } }); return r; },
  seeThru: () => seeThru.stats(), life: () => { const l = arena.group.getObjectByName('inkLife'); return l ? l.userData.life : []; }, scareCrows, moveTiles: () => [...overlays.values()].filter((m) => m.visible && m.userData.mode === 'move').length, tileInk: () => { let turned = 0; scene.traverse((o) => { if (o.userData.type && o.userData.x !== undefined && o.rotation.y) turned++; }); return { ready: inkTilesReady(), turned }; }, scenery: () => { const g = arena.group.getObjectByName('inkScenery'), l = g ? g.children : []; return { on: l.length, back: l.filter((o) => o.userData.backdrop).length }; }, version: VERSION, dev: DEV, finish: () => uf.info, finishSkip: () => uf.skip(), cine: () => !!cine, armFinish: (t) => armFinish(t || 'player', { kind: 'cmd' }), lastFinish: () => lastFinish, galBusy: () => galBusy, rebaseTurn: () => { turnBase = null; noteTurn(); }, explore: () => ex, pf: () => pf, cu: () => cu, ult: (t) => playerUlt(t || {}), 
  get state() { return state; }, get busy() { return busy; }, get started() { return started; }, get views() { return views; },
  settings, profile, get match() { return match; },
  get selected() { return sel; }, get lockId() { return lockId; }, jump: (t, s) => jump(t, s), get insp() { return insp; },
  knock,
  get cam() { return { sky: sky.on ? { zoom: sky.zoom, settled: sky.settled, ...sky.pose } : null, zoom: camZoom, go: !!camGo, target: controls.target.toArray(), dist: camera.position.distanceTo(controls.target), fit: fitDist, bird: birdEye, ring: ringId, mode: camMode, eff: camLast, pov: povId, fov: camera.fov, pos: camera.position.toArray(), dir: camDir.toArray() }; }, cycleCam: () => cycleCam(),
  get rush() { return rush && pace(); }, get gaze() { return gaze; }, look: (id) => startLook(U(id)), endLook, turnCam,
  get aiming() { return aim; }, quick: () => quickPlan().map((p) => ({ id: p.id, n: p.n || 0, on: p.on })), placing: () => placing && { move: placing.move, pick: placing.pick, tap: (x, z) => { const o = unitAt(state, x, z); placeTap(o ? { unitId: o.id } : { x, z }); }, start: placeStart }, homeLines: () => homeGroup.children.length, zonesDrawn: () => homeKey, aimTap: (x, z) => aimTap({ x, z }), endTurn: () => endPlayerTurn(),
  get musicTheme() { return currentTheme(); }, musicTrack: () => trackInfo(), rain: () => rain.state(),
  screenOf(x, z, yOff = 0.3) {
    const p = world(x, z); p.y += yOff; p.project(camera);
    const r = renderer.domElement.getBoundingClientRect();
    return { x: r.left + (p.x * 0.5 + 0.5) * r.width, y: r.top + (-p.y * 0.5 + 0.5) * r.height };
  },
  select: (id) => select(id), attack: (a, d) => playerAttack(a, d), tails: () => tails.size, strikes: () => [...strikes.keys()], pend: () => pendMove, hit: (id) => handleHit({ unitId: id }), holdTap: (id) => holdTap({ unitId: id }),
  chat: () => chat, say: (k, id, f) => sayFor(k, id, f), voices, bark: (id, l, n) => bark(id, l, n),
  thumb: (type, team, n, cmd) => monsterThumb(type, team, n, cmd),
  auto: () => ({ on: autoOn, running: autoRun === runToken, set: setAuto }), quit: () => quitFight(), tester: TESTER, practice: () => ({ on: prac(), tool: pracTool, opts: pracOpts(), act: pracAct, set: pracSet }), tapTile: (x, z) => { const o = unitAt(state, x, z); if (playerCanAct()) handleHit(o ? { unitId: o.id } : { x, z }); },
  playAction: (a, team = 'enemy') => playAiAction(a, team, runToken), ringShown: () => selRing.visible,   // tests: one computer action on screen
  world: (x, z) => world(x, z), refresh: () => refreshUI(), zoneCount: () => zoneGroup.children.length,
  pushSpots: () => pushGroup.userData.at || [], pickAt: (x, y) => pick(x, y),   // what a tap at these pixels means
  overlayModes: () => [...overlays].filter(([, m]) => m.visible).map(([k, m]) => [k, m.userData.mode]),
  // v2.33 polish hooks
  quality: () => ({ mode: qualityMode(), level: qLevel, ratio: renderer.getPixelRatio(), shadow: key1.castShadow, set: setQuality }), pc: () => ({ open: pc.isOpen(), held: [...pc.held], hover: !!(hover.mesh && hover.mesh.visible) }),
  polish: () => ({ pend: pendMove, dots: pathGroup.userData.n || 0, ko: koMark.visible, koTarget, freezeUntil, glLost, flashing: [...views.values()].filter((v) => v.flashing).length, audio: audioState() }),
  renderer: () => renderer, fx, ink: () => fx.brush, aura: () => aura, glasses: glassesShot, useUlt: (t) => playerUlt(t), powerUp: (id) => powerUp(views.get(id)), powerRelease: (id, o) => powerRelease(views.get(id), o),
  // v2.35 gamepad hook
  gp: () => ({ on: gp.on, connected: gp.connected, focus: gp.focus ? (gp.focus.id || gp.focus.textContent.trim().slice(0, 24)) : null, cur: { x: gpCur.x, z: gpCur.z, vis: !!(gpCur.mesh && gpCur.mesh.visible) }, pend: pendMove, aim, ultMode, danger: !!settings.danger })
};
$('segQual').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setQuality(b.dataset.v); });
$('btnKeys').addEventListener('click', () => { sfx.select(); pc.open(); }); paintQuality();
{   // v2.180 day and night in the cities: the clock runs, or it stays at one time
  const seg = $('segSky'), paint = () => { for (const b of seg.querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === (SKY_MODES.includes(settings.sky) ? settings.sky : 'moves')); };
  seg.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; settings.sky = b.dataset.v; saveSettings(); sfx.select(); paint(); }); paint();
}
// v2.39 art style (menu): fixed for the page load, so picking the other style saves it and reloads.
{
  const seg = $('segArt');
  if (seg) {
    for (const b of seg.querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === (art.ink ? 'ink' : 'classic'));
    seg.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || b.dataset.v === (art.ink ? 'ink' : 'classic')) return;
      settings.art = b.dataset.v; saveSettings(); sfx.select();
      const u = new URL(location.href); u.searchParams.delete('art'); location.replace(u.toString());
    });
  }
}
if (DEV || (DEMO_ON && DEV_TOOLS)) { const v = $('ver'); if (v) { v.textContent += DEV ? ' · DEV MODE' : ' · DEMO PREVIEW'; v.style.color = '#ffb347'; } }
if (profile.rankStop) $('howRanked').insertAdjacentHTML('beforeend', ' In the demo the climb ends at ' + rankName(profile.rankStop) + ' and the rank is yours to keep.');
if (DEV_TOOLS) {   // v2.69 the same switch as in ⚙, at the end of the menu's settings
  const g = document.createElement('div'); g.className = 'group'; g.id = 'devGroup';
  g.innerHTML = '<label>DEV MODE</label><div class="seg" id="segDev"><button data-v="on">CHEATS ON</button><button data-v="off">CHEATS OFF</button><button data-v="demo">DEMO</button></div>' +
    '<p>On: everything unlocked, test buttons, its own saves. Off: the real game with your real progress. You keep the unfinished prologues either way. Demo: what a new demo player would see, with its own save. Only you see this. Switching reloads the game.</p>';
  if (DEMO_ON && profile.rankStop) {   // the end of the demo's Ranked without the seven wins before it
    g.insertAdjacentHTML('beforeend', '<div class="seg"><button id="btnDemoRank">DEMO: ONE WIN FROM ' + rankName(profile.rankStop).toUpperCase() + '</button></div>');
    g.querySelector('#btnDemoRank').addEventListener('click', () => { profile.setRank({ ...profile.rank, div: profile.rankStop - 1, pts: 90 }); settings.mode = 'ladder'; settings.climb = 'ranked'; saveSettings(); idleKey = null; sfx.select(); pages.show('main'); paintMenu(); });
  }
  $('devTools').appendChild(g); $('btnDevPage').classList.remove('hidden');
  for (const b of g.querySelectorAll('#segDev button')) { const now = DEV ? 'on' : DEMO_ON ? 'demo' : 'off'; b.classList.toggle('on', b.dataset.v === now); b.addEventListener('click', () => { if (b.dataset.v !== now) switchDev(b.dataset.v); }); }
}
// Dev mode: try any shot style (incl. standby ones) on every player ranger. AUTO = each monster's own style.
if (DEV) {
  const b = document.createElement('button'), ids = ['auto', ...Object.keys(SHOT_STYLES)];
  b.id = 'btnDevShot';
  b.style.cssText = 'border-color:#ffb347;background:#2a1d08;color:#ffd9a0;font-size:12px';
  const paint = () => { const id = SHOT_STYLES[settings.devShot] ? settings.devShot : 'auto'; b.textContent = 'DEV SHOT: ' + (id === 'auto' ? 'AUTO (each monster)' : SHOT_STYLES[id].name + (SHOT_STYLES[id].status === 'standby' ? ' · standby' : '')); };
  b.onclick = (e) => { e.stopPropagation(); const i = ids.indexOf(SHOT_STYLES[settings.devShot] ? settings.devShot : 'auto'); settings.devShot = ids[(i + 1) % ids.length]; saveSettings(); paint(); };
  paint(); $('devTools').prepend(b);
}
// Dev mode (v2.82, Justin: "an instant win button to skim through story runs"): a WIN pill top right in story fights
// (wild packs, bosses, prologues). One tap ends the fight as a normal win, so rewards, scenes and gates follow as usual.
const storyFight = () => started && !state.winner && ((match.mode === 'mission' && !!mission) || (match.mode === 'wild' && !!wildEnc));
function instantWin() {
  if (!DEV || !storyFight()) return;
  runToken++;   // whatever is still playing (an enemy turn, an attack) stops here
  if (confirmEnd) { clearTimeout(confirmEnd); confirmEnd = null; }
  aim = aimPick = ultMode = pendMove = null; undoStack = []; if (cu) cu.close();
  if (isHold(state)) { busy = true; sel = insp = target = ringId = null; refreshUI(); logLine('DEV: straight to the last blow.', 'p'); hold.last(runToken); return; }   // Level 5 always ends the same way
  if (storyEnding(runToken)) { logLine('DEV: straight to the way out.', 'p'); return; }
  state.winner = 'player'; state.winReason = state.goal ? 'goal' : 'wipeout';
  logLine('DEV: instant win.', 'p');
  finishGame();
}
function paintWinBtn() { const b = $('btnDevWin'); if (b) b.classList.toggle('hidden', !storyFight() || menuOpen); }
if (DEV) {
  const css = document.createElement('style');
  css.textContent = `#btnDevWin{position:fixed;right:calc(10px + var(--sar,0px));top:calc(64px + var(--sat,0px));z-index:7;min-height:40px;padding:0 14px;border-radius:20px;border:1.5px solid #5df0a0;background:#0f3a24f0;color:#dfffe9;font:900 12px system-ui,-apple-system,sans-serif;letter-spacing:.08em;box-shadow:0 4px 14px #0008;touch-action:manipulation}
@media (orientation:portrait) and (max-width:700px){body.goalOn #btnDevWin{top:calc(108px + var(--sat,0px))}}
#btnDevWin.hidden,body.tmOn #btnDevWin,body.ufOn #btnDevWin,body.exploring #btnDevWin,body.titleOn #btnDevWin{display:none}
body:has(#setPanel:not(.hidden)) #btnDevWin{visibility:hidden}
@media (orientation:landscape) and (max-height:540px){#btnDevWin{top:calc(52px + var(--sat,0px))}}
@media ${WIDE_MQ}{#btnDevWin{right:var(--sR);top:calc(var(--sT) + 62px)}}`;
  document.head.appendChild(css);
  const b = document.createElement('button'); b.id = 'btnDevWin'; b.className = 'hidden'; b.textContent = '⏩ WIN'; b.setAttribute('aria-label', 'Dev: win this fight now');
  b.addEventListener('click', instantWin); document.body.appendChild(b);
}
// Dev mode (v2.113): the AUTO button, see "auto play" above.
if (DEV) {
  const css = document.createElement('style');
  css.textContent = `#btnAuto{position:fixed;right:calc(10px + var(--sar,0px));bottom:calc(var(--ultB,96px) + 64px);z-index:7;width:56px;height:56px;padding:0;border-radius:50%;border:1.5px solid #5df0a0;background:#0f3a24f0;color:#dfffe9;font:900 10.5px system-ui,-apple-system,sans-serif;letter-spacing:.06em;box-shadow:0 4px 14px #0008;touch-action:manipulation}
#btnAuto i{display:block;font-style:normal;font-size:14px;line-height:1.1;letter-spacing:0}
#btnAuto.on{background:#5df0a0;color:#06301b;box-shadow:0 0 0 3px #5df0a055,0 4px 14px #0008}
#btnAuto.hidden,body.tmOn #btnAuto,body.ufOn #btnAuto,body.exploring #btnAuto,body.titleOn #btnAuto,body.holdEnd #btnAuto{display:none}
body:has(#setPanel:not(.hidden)) #btnAuto,body:has(#jumpBar:not(.hidden)) #btnAuto,body:has(#ultPanel:not(.hidden)) #btnAuto{visibility:hidden}
@media ${WIDE_MQ}{#btnAuto{right:var(--sR);bottom:calc(var(--rowB) + 70px)}}`;
  document.head.appendChild(css);
  const b = document.createElement('button'); b.id = 'btnAuto'; b.className = 'hidden'; b.setAttribute('aria-label', 'Dev: the computer plays your side');
  b.addEventListener('click', () => { unlock(); setAuto(!autoOn); }); document.body.appendChild(b);
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'p' && !e.repeat && !e.ctrlKey && !e.metaKey && !menuOpen && !(ex && ex.active) && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) setAuto(!autoOn); });
}
// Dev mode (v2.32.1, Justin: "a dev version where the ult is always available"): DEV ULT: ALWAYS READY keeps your
// Every ULT charged (commander and monster ULTs; used monster ULTs come back) so ULTs can be practised. Dev saves only.
if (DEV) {
  const b = document.createElement('button'), shotB = $('btnDevShot');
  b.id = 'btnDevUlt'; b.style.cssText = shotB ? shotB.style.cssText : '';
  const paint = () => { b.textContent = 'DEV ULT: ' + (settings.devUlt ? 'ALWAYS READY' : 'NORMAL'); };
  b.onclick = (e) => { e.stopPropagation(); settings.devUlt = !settings.devUlt; saveSettings(); paint(); refreshUI(); };
  paint(); if (shotB && shotB.parentNode) shotB.parentNode.insertBefore(b, shotB.nextSibling);
  // v2.154 DEV INK: one Ink-Touched enemy for sure in every Coliseum fight and city pack, of the look you pick
  const k = document.createElement('button'), all = [null, ...VARIANT_IDS]; k.id = 'btnDevInk'; k.style.cssText = b.style.cssText;
  const say = () => { k.textContent = 'DEV INK-TOUCHED: ' + (settings.devInk ? VARIANTS[settings.devInk].name.toUpperCase() + ' EVERY FIGHT' : 'NORMAL ODDS'); };
  k.onclick = (e) => { e.stopPropagation(); settings.devInk = all[(all.indexOf(settings.devInk || null) + 1) % all.length]; saveSettings(); say(); sfx.select(); }; say(); b.after(k);
}
// Dev mode (v2.37.2, Justin: "a mode where I can watch them all"): DEV: WATCH ULTIMATE FINISHES opens a list of
// every commander and every monster ULT with FULL / LIGHT buttons, plus PLAY ALL. Each one sets up the battlefield
// behind the menu with that leader / monster and plays the finish on the nearest enemy (nobody is actually KO'd).
const galMonsters = () => Object.keys(MONSTER_ULTS).filter(monsterUltOf);
let galBusy = false;
function buildGallery() {
  const st = document.createElement('style');
  st.textContent = '#ufGal{position:fixed;inset:0;z-index:34;display:flex;align-items:center;justify-content:center;background:#05070cd8;padding:max(14px,env(safe-area-inset-top)) 14px max(14px,env(safe-area-inset-bottom))}' +
    '#ufGal.hidden{display:none}#ufGal .box{width:min(520px,100%);max-height:100%;overflow:auto;border-radius:16px;padding:16px;background:#0d1424;border:1px solid #ffb34766;color:#e8f2ff;font-family:system-ui,-apple-system,sans-serif}' +
    '#ufGal h3{margin:0 0 4px;font-size:18px;letter-spacing:.08em;color:#ffd36b}#ufGal p{margin:0 0 12px;font-size:12px;opacity:.75}#ufGal h4{margin:14px 0 6px;font-size:11px;letter-spacing:.22em;opacity:.7}' +
    '#ufGal .row{display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid #ffffff12}#ufGal .row span{flex:1;font-weight:800;font-size:14px}#ufGal .row small{display:block;font-weight:600;font-size:11px;opacity:.6}' +
    '#ufGal button{min-height:40px;padding:0 12px;border-radius:10px;border:1px solid #ffb347;background:#2a1d08;color:#ffd9a0;font:800 12px system-ui,-apple-system,sans-serif;letter-spacing:.06em}#ufGal button.l{border-color:#7fb8ff;background:#0c1c33;color:#cfe4ff}' +
    '#ufGal .top{display:flex;gap:8px;margin-top:6px}#ufGal .top button{flex:1}';
  document.head.appendChild(st);
  const g = document.createElement('div'); g.id = 'ufGal'; g.className = 'hidden';
  const row = (kind, id, name, sub) => '<div class="row"><span>' + name + '<small>' + sub + '</small></span><button data-k="' + kind + '" data-id="' + id + '" data-t="full">FULL</button><button class="l" data-k="' + kind + '" data-id="' + id + '" data-t="light">LIGHT</button></div>';
  g.innerHTML = '<div class="box"><h3>ULTIMATE FINISHES</h3><p>Plays each cutscene on the battlefield behind the menu. Tap or press A to skip one.</p>' +
    '<div class="top"><button id="galAll">▶ PLAY ALL (FULL)</button><button class="l" id="galClose">CLOSE</button></div>' +
    '<h4>COMMANDERS</h4>' + COMMANDER_IDS.map((id) => row('cmd', id, COMMANDERS[id].name, COMMANDERS[id].ult.name + ' · “' + (FINISH_QUOTES[id] || DEFAULT_QUOTE) + '”')).join('') +
    '<h4>MONSTER ULTS</h4>' + galMonsters().map((t) => row('mult', t, CONFIG.monsters[t].name, MONSTER_ULTS[t].name)).join('') + '</div>';
  document.body.appendChild(g);
  g.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || galBusy) return;
    e.stopPropagation(); unlock();
    if (b.id === 'galClose') { g.classList.add('hidden'); return; }
    if (b.id === 'galAll') { galPlay([...COMMANDER_IDS.map((id) => ['cmd', id]), ...galMonsters().map((t) => ['mult', t])], 'full'); return; }
    galPlay([[b.dataset.k, b.dataset.id]], b.dataset.t);
  });
  return g;
}
async function galPlay(list, tier) {
  if (galBusy || started || !uf) return;
  galBusy = true;
  const gal = $('ufGal'); gal.classList.add('hidden'); $('menu').classList.add('hidden'); document.body.classList.add('ufOn'); preloadCine();
  const juice = settings.juice; settings.juice = true;
  try {
    for (const [kind, id] of list) {
      const team = ORIGINAL_TEAM.slice();
      state = createState({ map: settings.map, seed: (Math.random() * 1e9) | 0, teams: { player: team }, commanders: { player: kind === 'cmd' ? id : profile.commander, enemy: COMMANDER_IDS[Math.floor(Math.random() * COMMANDER_IDS.length)] } });
      if (kind === 'mult' && !state.units.some((u) => u.team === 'player' && u.type === id)) { const s = state.units.find((u) => u.team === 'player' && !cfgOf(u).isSymbol); if (s) s.type = id; if (art.ink) await loadLazyArt([id]); }
      buildWorld(); fitCamera(false); refreshUI();
      await sleep(450);
      const caster = kind === 'mult' ? state.units.find((u) => u.team === 'player' && u.type === id) : symbolOf(state, 'player');
      const foes = livingUnits(state, 'enemy').filter((u) => !isProp(u) && !cfgOf(u).isSymbol);
      if (!caster || !foes.length) continue;
      const tgt = foes.sort((p, q) => chebyshev(p, caster) - chebyshev(q, caster))[0];
      const a = kind === 'mult' ? { kind: 'mult', unitId: caster.id } : { kind: 'cmd' };
      lastFinish = { team: 'player', tier, preview: id };
      await playFinish('player', a, views.get(tgt.id), tier); document.body.classList.add('ufOn');
      await sleep(250);
    }
  } finally {
    settings.juice = juice; galBusy = false; document.body.classList.remove('ufOn');
    idleKey = null; state = idleState(); buildWorld(); fitCamera(false);
    openMenu(); gal.classList.remove('hidden');
  }
}
if (DEV) {
  const b = document.createElement('button'), prev = $('btnDevUlt');
  b.id = 'btnDevFinish'; b.style.cssText = prev ? prev.style.cssText : ''; b.textContent = 'DEV: WATCH ULTIMATE FINISHES';
  b.onclick = (e) => { e.stopPropagation(); unlock(); sfx.select(); const g = $('ufGal') || buildGallery(); g.classList.remove('hidden'); };
  if (prev && prev.parentNode) prev.parentNode.insertBefore(b, prev.nextSibling);
}
function devUltFill() {
  if (autoOn && autoUlt === turnKey()) return;   // auto play: one free ULT per turn, or it would never stop
  if (DEV && settings.devUlt && !prac() && started && !state.winner) fillRage(state, 'player');
  if (!DEV || !settings.devUlt || prac() || !started || !state.ult || !state.ult.player || state.winner) return;
  PR.setUltFill(state, 'player', 1);
}
// A friend's link opens the page of today's fight (daily.js shareUrl).
if (new URLSearchParams(location.search).has('daily')) dailyUI.open();
