// Capsule Coliseum — saved progress (collection, deck, win count). Storage is injected so Node tests work.
import { CARDS, starterCollection, slotsForWins } from './cards.js';
import { COMMANDERS } from './commanders.js';
import { ROSTER, ORIGINAL_TEAM, TEAM_SIZE, RARE, squadCost, teamSlots, isGiantType, isValidTeam, squadOk } from './rules.js';
import { personOf } from './heroes.js';
import { presetOf, sameTeam, MINE_MAX, MINE_NAME } from './presets.js';
import { HUMAN_UNLOCK } from './humansData.js';
import { RIVAL_IDS } from './ladderRivals.js';
import { DEMO_LOCK } from './demo.js';
import { XP, LEVEL_XP, FIELD_LEVEL, FIELD_FROM_START, REWARDS, RELATED, levelInfo, levelFor, skinSource, STORY_AVATARS } from './progress.js';
import { isOutfit, skinUnit } from './skins.js';
import { cleanRank, freshRank, settle, atStop, reroll } from './ranked.js';
import { VARIANTS, cleanUnlocked, cleanWorn } from './inkTouched.js';
import { DIALS, STREAK_TITLES, cleanStreak, settleStreak, starTitles } from './streak.js';

const KEY = 'capsule.profile.v1';
const LADDER_STAGES = 5;
export const NAME_MAX = 16;
// Player title from ladder progress (0..5 stages cleared).
export const TITLES = ['Rookie', 'Challenger', 'Contender', 'Gladiator', 'Veteran', 'Champion'];
export const titleFor = (cleared) => TITLES[Math.max(0, Math.min(TITLES.length - 1, Math.floor(cleared) || 0))];
// Keeps printable characters only, trims, and caps the length.
export const cleanName = (n) => String(n == null ? '' : n).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);

// v2.86 (Justin): two ways to have a character.
//  - free modes (Skirmish, Ladder, Practice): everybody is available from the start.
//  - Story mode: only who you have EARNED (recruited, ladder stages, prologues), with its own team and commander.
// isUnlocked / isCommanderUnlocked / team / commander answer for whichever of the two you are in (opts.story()).
// opts.unlockAll: dev mode, everything earned. opts.demo: demo.js's list; nobody outside it is available anywhere.
export function createProfile(storage, opts = {}) {
  let data = null;
  const demo = opts.demo || null, story = () => !!(opts.story && opts.story());
  const allowed = (id) => !demo || demo.units.includes(id) || demo.commanders.includes(id);
  // Earned (Story mode). Rare monsters (Solarion): all 5 ladder stages cleared. Quota humans (v2.19): recruited in
  // Explore Ashford (or bought), or ladder stages cleared.
  const earned = (id, d = data) => {
    if (!allowed(id)) return false;
    if (opts.unlockAll) return true;
    const h = HUMAN_UNLOCK[id];
    if (h) return h.stage ? !!(d && d.ladder && d.ladder.cleared >= h.stage) : !!(d && Array.isArray(d.recruits) && d.recruits.includes(id));
    return !RARE.includes(id) || !!(d && d.ladder && d.ladder.cleared >= LADDER_STAGES);
  };
  const isUnlocked = (id) => (story() ? earned(id) : allowed(id));
  const fresh = () => ({ ...cleanColiseum({}), myTeams: [], wins: 0, losses: 0, collection: starterCollection(), deck: ['vitality', 'sharpened', 'bulwark'], ladder: { cleared: 0 }, team: ORIGINAL_TEAM.slice(), player: { name: '', avatar: '' }, used: {}, record: {}, commander: 'cleo', recruits: [], xp: {}, skins: [], fieldKept: [], cmds: [], rank: freshRank(1 + Math.floor(Math.random() * 2e9)) });
  // Keeps known monsters, no repeats, max 5 slots (a Colossus takes 2); tops up from the original team if short.
  // Commanders: unlocked by clearing their ladder stage (unlockAt = stages cleared); Cleo is the default.
  const cmdAllowed = (id) => !!COMMANDERS[id] && !COMMANDERS[id].hidden && allowed(id);
  const cmdEarned = (id, d = data) => cmdAllowed(id) && (!!opts.unlockAll || !!(d && Array.isArray(d.cmds) && d.cmds.includes(id)) || ((d && d.ladder && d.ladder.cleared) || 0) >= COMMANDERS[id].unlockAt);
  const cmdUnlocked = (id) => (story() ? cmdEarned(id) : cmdAllowed(id));
  const firstCmd = (d) => (cmdEarned('cleo', d) ? 'cleo' : Object.keys(COMMANDERS).find((id) => cmdEarned(id, d)) || 'cleo');
  // can: who may be in it (allowed = the free modes, earned = Story). size: team slots
  // (v2.47 squad sizes 1-8; 5 = the main team). Short teams top up from the originals, then any other available one-slot monster.
  const fixTeam = (t, can, size = TEAM_SIZE) => {
    const team = [];
    for (const id of (Array.isArray(t) ? t : [])) {
      if (!ROSTER.includes(id) || !can(id) || team.includes(id) || teamSlots(team) + squadCost(id) > size) continue;
      if (isGiantType(id) && team.some(isGiantType)) continue;   // the same limit as isValidTeam
      team.push(id);
    }
    for (const id of [...ORIGINAL_TEAM, ...ROSTER]) if (teamSlots(team) < size && !team.includes(id) && squadCost(id) === 1 && can(id)) team.push(id);
    // Too few one-slot people for the last slot (a short demo list, a big squad): a two-slot one takes the last one's place.
    const big = teamSlots(team) === size - 1 && !team.some((x) => squadCost(x) > 1) && ROSTER.find((id) => squadCost(id) === 2 && can(id));
    if (big) team.splice(-1, 1, big);
    return team;
  };
  // v2.228 whoever leads can't stand on the squad too (Justin). The saved squad keeps them, so they are back as soon as somebody else leads.
  const leadsIn = (team, c) => team.some((t) => personOf(t) === c);
  const led = (team, can, size = TEAM_SIZE) => { const c = api.commander; return leadsIn(team, c) ? fixTeam(team.filter((t) => personOf(t) !== c), (id) => personOf(id) !== c && can(id), size) : team; };
  // Story mode's own team and commander. Until they are picked there, Story follows the free ones as far as they are earned.
  const storyTeam = () => fixTeam(data.storyTeam || data.team, (id) => earned(id));
  const storyCmd = () => [data.storyCmd, data.commander].find((id) => id && cmdEarned(id)) || firstCmd(data);
  // Commander levels (v2.62): xp per commander; what a level opens is looked up in progress.js, never stored.
  const lvl = (id, d = data) => levelFor((d && d.xp && d.xp[id]) || 0);
  const skinOpen = (id, d = data) => { if (isOutfit(id)) return earned(id, d); const s = skinSource(id); return !!s && (!!opts.unlockAll || lvl(s.cmd, d) >= s.level); };
  const AVATAR_LEVEL = (REWARDS.find((r) => r.kind === 'avatar') || {}).level;
  // A picture is a roster monster, 'cmd:<id>' = a commander's portrait, 'npc:<id>' = someone from the story, or
  // 'rival:<id>' = a ladder rival you have beaten (v2.86, the ladder's prizes).
  const avatarOpen = (a, d = data) => { const rv = /^rival:(\w+)$/.exec(a || ''); if (rv) { const i = RIVAL_IDS.indexOf(rv[1]); return i >= 0 && (!!opts.unlockAll || ((d && d.ladder && d.ladder.cleared) || 0) > i); } const n = /^npc:(\w+)$/.exec(a || ''); if (n) return !!STORY_AVATARS[n[1]] && earned(STORY_AVATARS[n[1]].needs, d); const c = /^cmd:(\w+)$/.exec(a || ''); return c ? RELATED[c[1]] !== undefined && (!!opts.unlockAll || lvl(c[1], d) >= AVATAR_LEVEL) : ROSTER.includes(a) && !personOf(a) && allowed(a); };
  // v2.154 the Coliseum win streak and its looks (streak.js), the Ink-Touched looks you have caught (inkTouched.js).
  const isUnit = (id) => ROSTER.includes(id), has = (list, id) => !!opts.unlockAll || list.includes(id);
  const variantOpen = (unit, v, d = data) => isUnit(unit) && !!VARIANTS[v] && (!!opts.unlockAll || d.unlockedVariants.some((e) => e.unitId === unit && e.variantId === v));
  const cleanColiseum = (d) => {
    const ids = (list, of) => (Array.isArray(list) ? list : []).filter((id, i, a) => of[id] && a.indexOf(id) === i);
    const out = { coliseumStreak: cleanStreak(d.coliseumStreak), unlockedWatchDials: ids(d.unlockedWatchDials, DIALS), unlockedTitles: ids(d.unlockedTitles, STREAK_TITLES), allyRing: !!d.allyRing, stars: Math.max(0, Math.min(9999, Math.floor(d.stars) || 0)), unlockedVariants: cleanUnlocked(d.unlockedVariants, isUnit) };
    out.equippedWatchDial = DIALS[d.equippedWatchDial] && has(out.unlockedWatchDials, d.equippedWatchDial) ? d.equippedWatchDial : '';
    out.equippedTitle = STREAK_TITLES[d.equippedTitle] && has(out.unlockedTitles, d.equippedTitle) ? d.equippedTitle : '';
    out.allyRingOn = !!d.allyRingOn && (out.allyRing || !!opts.unlockAll);
    out.equippedVariants = cleanWorn(d.equippedVariants, (u, v) => variantOpen(u, v, out));
    return out;
  };
  const read = () => { try { return storage ? JSON.parse(storage.getItem(KEY)) : null; } catch { return null; } };
  const write = () => { try { if (storage) storage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode: stays in memory */ } };
  const sanitize = (d) => {
    const base = fresh();
    if (!d || typeof d !== 'object') return base;
    const collection = {};
    for (const [id, lv] of Object.entries(d.collection || {})) if (CARDS[id] && lv > 0) collection[id] = Math.min(CARDS[id].max, Math.floor(lv));
    const wins = Math.max(0, Math.floor(d.wins) || 0);
    const deck = (Array.isArray(d.deck) ? d.deck : []).filter((id, i, a) => collection[id] && a.indexOf(id) === i).slice(0, slotsForWins(wins));
    const ladder = { cleared: Math.max(0, Math.min(LADDER_STAGES, Math.floor(d.ladder && d.ladder.cleared) || 0)) };
    const p = d.player && typeof d.player === 'object' ? d.player : {};
    const xp = {};
    for (const [id, n] of Object.entries(d.xp && typeof d.xp === 'object' ? d.xp : {})) if (RELATED[id] !== undefined && Math.floor(n) > 0) xp[id] = Math.min(LEVEL_XP[LEVEL_XP.length - 1], Math.floor(n));
    const recruits = (Array.isArray(d.recruits) ? d.recruits : []).filter((id, i, a) => HUMAN_UNLOCK[id] && HUMAN_UNLOCK[id].recruit && a.indexOf(id) === i);
    const skins = (Array.isArray(d.skins) ? d.skins : []).filter((id, i, a) => a.indexOf(id) === i && skinOpen(id, { xp, ladder, recruits }));
    const fieldKept = (Array.isArray(d.fieldKept) ? d.fieldKept : []).filter((id, i, a) => RELATED[id] !== undefined && a.indexOf(id) === i);
    const player = { name: cleanName(p.name), avatar: (ROSTER.includes(p.avatar) && !personOf(p.avatar) && allowed(p.avatar)) || (/^(cmd|npc|rival):/.test(p.avatar) && avatarOpen(p.avatar, { xp, ladder, recruits })) ? p.avatar : '' };
    const used = {};
    for (const [id, n] of Object.entries(d.used && typeof d.used === 'object' ? d.used : {})) if (ROSTER.includes(id) && Math.floor(n) > 0) used[id] = Math.floor(n);
    const record = {};   // v2.196 per character: f fights, w wins, k knock-outs, c circles (Quotas made with them inside), counted from v2.196 on
    for (const [id, r] of Object.entries(d.record && typeof d.record === 'object' ? d.record : {})) if (ROSTER.includes(id) && r && Math.floor(r.f) > 0) { const n = (k) => Math.max(0, Math.floor(r[k]) || 0); record[id] = { f: n('f'), w: n('w'), k: n('k'), c: n('c') }; }
    const cmds = (Array.isArray(d.cmds) ? d.cmds : []).filter((id, i, a) => RELATED[id] !== undefined && a.indexOf(id) === i);   // v2.64 opened by finishing their prologue
    const mine = { ladder, cmds, recruits }, commander = cmdAllowed(d.commander) ? d.commander : firstCmd(mine);
    const storyCmd = cmdEarned(d.storyCmd, mine) ? d.storyCmd : null, storyTeam = Array.isArray(d.storyTeam) ? fixTeam(d.storyTeam, (id) => earned(id, mine)) : null;
    const squads = {};
    for (const [k, t] of Object.entries(d.squads && typeof d.squads === 'object' ? d.squads : {})) if (squadOk(+k) && +k !== TEAM_SIZE) squads[k] = fixTeam(t, allowed, +k);
    // Teams the player saved under a name, for the free modes. The squad is kept as it was built; fitTeam makes it fit another size.
    const myTeams = (Array.isArray(d.myTeams) ? d.myTeams : []).filter((t) => t && cmdAllowed(t.cmd) && Array.isArray(t.squad) && t.squad.some((x) => ROSTER.includes(x) && allowed(x))).slice(0, MINE_MAX)
      .map((t, i) => ({ id: 'my' + (i + 1), name: cleanName(t.name).slice(0, MINE_NAME) || 'My team ' + (i + 1), cmd: t.cmd, adv: typeof t.adv === 'string' ? t.adv : null, squad: t.squad.filter((x, k, a) => ROSTER.includes(x) && a.indexOf(x) === k).slice(0, 8) }));
    return { ...cleanColiseum(d), myTeams, rank: cleanRank(d.rank, base.rank.seed), wins, xp, skins, fieldKept, cmds, ladder, player, used, record, commander, storyCmd, storyTeam, recruits, squads, team: fixTeam(d.team, allowed), losses: Math.max(0, Math.floor(d.losses) || 0), collection: Object.keys(collection).length ? collection : base.collection, deck };
  };
  data = sanitize(read());
  if (!cmdAllowed(data.commander)) data.commander = firstCmd(data);   // a brand-new save in the demo
  data.team = fixTeam(data.team, allowed);

  const api = {
    get wins() { return data.wins; },
    get losses() { return data.losses; },
    get collection() { return data.collection; },
    get deck() { return data.deck; },
    get ladderCleared() { return data.ladder.cleared; },
    get name() { return data.player.name; },
    get avatar() { return data.player.avatar; },
    get title() { return STREAK_TITLES[data.equippedTitle] || titleFor(data.ladder.cleared); },
    get ladderTitle() { return titleFor(data.ladder.cleared); },
    // Matches each monster has been taken into (finished fights only).
    get used() { return { ...data.used }; },
    // Nothing shows this yet: the records page is planned for after the demo, counting started early so it isn't empty then.
    get record() { return JSON.parse(JSON.stringify(data.record)); },
    // Most-used monster, or '' before the first finished fight. Ties go to roster order.
    get favorite() { let best = '', n = 0; for (const id of ROSTER) if ((data.used[id] || 0) > n) { best = id; n = data.used[id]; } return best; },
    setName(n) { data.player.name = cleanName(n); write(); return data.player.name; },
    // Avatar is any unlocked roster monster's portrait, or '' for the default.
    setAvatar(id) { if (id !== '' && !avatarOpen(id)) return false; data.player.avatar = id; write(); return true; },
    // The 5 monsters taken into battle, in spawn order.
    get team() { return story() ? led(storyTeam(), earned) : led(data.team.slice(), allowed); },
    // The commander that leads the player's team (replaces the Symbol on the board).
    get storyCommander() { return storyCmd(); },   // who you walk around as in the cities
    get commander() { return story() ? storyCmd() : data.commander; },
    // Story mode only: who you have earned so far, whatever mode you are in.
    earned: (id) => earned(id), isCommanderEarned: (id) => cmdEarned(id),
    // Not part of the demo (always false in the full game).
    demoLocked: (id) => !allowed(id), get demo() { return !!demo; },
    // Every capsule in any of your teams (which art to load at the start).
    get fielded() { return [...new Set([...data.team, ...storyTeam(), ...Object.values(data.squads || {}).flat()])]; },
    isCommanderUnlocked: (id) => cmdUnlocked(id),
    // A finished prologue opens that commander everywhere (the ladder unlocks stay as they are).
    unlockCommander(id) { if (RELATED[id] === undefined || data.cmds.includes(id)) return false; data.cmds.push(id); write(); return true; },
    setCommander(id) { if (!cmdUnlocked(id)) return false; data[story() ? 'storyCmd' : 'commander'] = id; write(); return true; },
    // --- Commander levels (v2.62) ---
    xpOf: (id) => data.xp[id] || 0,
    levelOf: (id) => lvl(id),
    levelInfo: (id) => levelInfo(data.xp[id] || 0),
    // A finished fight led by `id`. Returns { id, gain, from, to, before, after } (levels before / after, XP from / to).
    addXp(id, result) {
      if (RELATED[id] === undefined || !XP[result]) return null;
      const from = data.xp[id] || 0, to = Math.min(LEVEL_XP[LEVEL_XP.length - 1], from + XP[result]);
      data.xp[id] = to; write();
      return { id, gain: to - from, from, to, before: levelFor(from), after: levelFor(to) };
    },
    rewardOpen: (id, r) => !!opts.unlockAll || lvl(id) >= r.level,
    // Field versions: from the start (FIELD_FROM_START), or at level 5. keepField: someone already fielding a commander before levels existed keeps them.
    fieldOpen: (id) => FIELD_FROM_START || !!opts.unlockAll || data.fieldKept.includes(id) || lvl(id) >= FIELD_LEVEL,
    keepField(id) { if (RELATED[id] !== undefined && !data.fieldKept.includes(id)) { data.fieldKept.push(id); write(); } },
    avatarOpen: (a) => avatarOpen(a),
    // Recolours: unit types / commander ids. Worn only while switched on.
    skinOpen: (id) => skinOpen(id),
    skinOn: (id) => data.skins.includes(id),
    get skins() { return data.skins.slice(); },
    setSkin(id, on) {
      if (on && !skinOpen(id)) return false;
      data.skins = data.skins.filter((x) => x !== id && !(on && skinUnit(x) === skinUnit(id)));   // one look at a time
      if (on) data.skins.push(id);
      write(); return true;
    },
    inTeam: (id) => api.team.includes(id),
    isUnlocked: (id) => isUnlocked(id),
    // Humans recruited in Explore Ashford / bought from the trader. Returns true if newly recruited.
    get recruits() { return data.recruits.slice(); },
    recruit(id) {
      if (!HUMAN_UNLOCK[id] || !HUMAN_UNLOCK[id].recruit || !allowed(id) || data.recruits.includes(id)) return false;
      data.recruits.push(id); write(); return true;
    },
    unlockHint: (id) => (!allowed(id) ? DEMO_LOCK + '.' : HUMAN_UNLOCK[id] ? HUMAN_UNLOCK[id].how : RARE.includes(id) ? 'Rare monster — beat all 5 Coliseum Ladder stages to unlock it.' : ''),
    // Replaces the whole team; must fill exactly 5 slots with different roster monsters. Returns true if saved.
    setTeam(list) {
      if (!isValidTeam(list) || !list.every((id) => isUnlocked(id)) || leadsIn(list, api.commander)) return false;
      data[story() ? 'storyTeam' : 'team'] = list.slice(); write(); return true;
    },
    // v2.47 Skirmish squad sizes: the team for n slots (5 = the main team). A size never saved starts from the
    // main team (trimmed, or topped up with other unlocked monsters).
    teamFor(n) {
      if (!squadOk(n) || n === TEAM_SIZE) return api.team;
      return led((data.squads && data.squads[n] ? data.squads[n] : fixTeam(data.team, allowed, n)).slice(), allowed, n);
    },
    // Teams saved under a name (presets.js). saveMine: a new one without `id`, else that one gets a new name. Returns its id, or null (12 at most).
    get myTeams() { return JSON.parse(JSON.stringify(data.myTeams)); },
    saveMine(t, id) {
      const old = data.myTeams.find((x) => x.id === id), name = cleanName(t.name).slice(0, MINE_NAME).trim();
      if (id) { if (!old || !name) return null; old.name = name; write(); return id; }
      if (data.myTeams.length >= MINE_MAX || !cmdAllowed(t.cmd) || !isValidTeam(t.squad, teamSlots(t.squad))) return null;
      let k = 1; while (data.myTeams.some((x) => x.id === 'my' + k)) k++;
      data.myTeams.push({ id: 'my' + k, name: name || 'My team ' + k, cmd: t.cmd, adv: t.adv || null, squad: t.squad.slice() }); write(); return 'my' + k;
    },
    dropMine(id) { data.myTeams = data.myTeams.filter((x) => x.id !== id); write(); },
    fitTeam: (list, n, cmd = null) => fixTeam(list.filter((t) => !cmd || personOf(t) !== cmd), (id) => !(cmd && personOf(id) === cmd) && allowed(id), n),
    // The squad you built for n slots yourself, or null: nothing saved, the original five, or a ready-made team (presets.js).
    ownTeam(n) {
      const t = n === TEAM_SIZE ? data.team : data.squads && data.squads[n]; if (!t || presetOf(t, n)) return null;
      return n === TEAM_SIZE && sameTeam(t, ORIGINAL_TEAM) ? null : t.slice();
    },
    setTeamFor(n, list) {
      if (!squadOk(n) || n === TEAM_SIZE) return api.setTeam(list);
      if (!isValidTeam(list, n) || !list.every(allowed) || leadsIn(list, data.commander)) return false;   // other sizes are Skirmish only
      (data.squads = data.squads || {})[n] = list.slice(); write(); return true;
    },
    // The ranked Coliseum (ranked.js): a finished fight moves the record; returns what happened to it.
    get rank() { return { ...data.rank }; },
    get rankStop() { return demo && demo.rankStop != null ? demo.rankStop : null; }, get rankDone() { return atStop(data.rank, api.rankStop); },   // the demo's climb ends
    settleRank(result) { const s = settle(data.rank, result, api.rankStop); data.rank = s.rec; write(); return s; },
    rerollRank() { data.rank = reroll(data.rank); write(); return api.rank; },   // the caller has been paid for it
    setRank(rec) { data.rank = cleanRank(rec, data.rank.seed); write(); return api.rank; },   // dev mode only
    // --- the Coliseum win streak (v2.154) ---
    get streak() { return { ...data.coliseumStreak }; },
    // A finished fight. Opens what it reached; the first dial / title you ever earn is put on for you.
    // ⭐ bonus goals done. Returns { stars, titles: ids opened by this one }.
    get stars() { return data.stars; },
    addStar() {
      const titles = starTitles(data.stars, ++data.stars).filter((id) => !data.unlockedTitles.includes(id));
      for (const id of titles) { data.unlockedTitles.push(id); if (data.unlockedTitles.length === 1) data.equippedTitle = id; }
      write(); return { stars: data.stars, titles };
    },
    settleStreak(result) {
      const s = settleStreak(data.coliseumStreak, result); data.coliseumStreak = s.rec;
      for (const m of s.reached) {
        if (m.dial && !data.unlockedWatchDials.includes(m.dial)) { data.unlockedWatchDials.push(m.dial); if (data.unlockedWatchDials.length === 1) data.equippedWatchDial = m.dial; }
        if (m.title && !data.unlockedTitles.includes(m.title)) { data.unlockedTitles.push(m.title); if (data.unlockedTitles.length === 1) data.equippedTitle = m.title; }
        if (m.ring && !data.allyRing) data.allyRing = data.allyRingOn = true;
      }
      write(); return s;
    },
    setStreak(rec) { data.coliseumStreak = cleanStreak(rec); write(); },   // dev mode only
    dialOpen: (id) => !!DIALS[id] && has(data.unlockedWatchDials, id), get dial() { return data.equippedWatchDial; },
    setDial(id) { if (id && !api.dialOpen(id)) return false; data.equippedWatchDial = id || ''; write(); return true; },
    // A title won somewhere else (v2.179 the shooting gallery). True if it is new; the first one is worn at once.
    winTitle(id) {
      if (!STREAK_TITLES[id] || data.unlockedTitles.includes(id)) return false;
      data.unlockedTitles.push(id); if (data.unlockedTitles.length === 1) data.equippedTitle = id; write(); return true;
    },
    titleOpen: (id) => !!STREAK_TITLES[id] && has(data.unlockedTitles, id), get wornTitle() { return data.equippedTitle; },
    setTitle(id) { if (id && !api.titleOpen(id)) return false; data.equippedTitle = id || ''; write(); return true; },
    get ringOpen() { return data.allyRing || !!opts.unlockAll; }, get ringOn() { return data.allyRingOn; },
    setRing(on) { if (on && !api.ringOpen) return false; data.allyRingOn = !!on; write(); return true; },
    // --- Ink-Touched looks: caught pairs { unitId, variantId }, and which one each capsule wears ---
    get unlockedVariants() { return data.unlockedVariants.map((e) => ({ ...e })); },
    variantOpen: (unit, v) => variantOpen(unit, v),
    variantOf: (unit) => data.equippedVariants[unit] || '',
    unlockVariant(unitId, variantId) {   // true = new
      if (!isUnit(unitId) || !VARIANTS[variantId] || data.unlockedVariants.some((e) => e.unitId === unitId && e.variantId === variantId)) return false;
      data.unlockedVariants.push({ unitId, variantId }); write(); return true;
    },
    setVariant(unit, v) { if (v && !variantOpen(unit, v)) return false; if (v) data.equippedVariants[unit] = v; else delete data.equippedVariants[unit]; write(); return true; },
    // Beating stage i (0-based) unlocks i+1. Replays never lower progress. Returns true if it was a first clear.
    clearStage(i) {
      const first = i >= data.ladder.cleared && i < LADDER_STAGES;
      if (first) { data.ladder.cleared = i + 1; write(); }
      return first;
    },
    get slots() { return slotsForWins(data.wins); },
    level: (id) => data.collection[id] || 0,
    // Equipped cards as [{id, level}] for createState({cards}).
    equipped: () => data.deck.map((id) => ({ id, level: data.collection[id] })),
    isEquipped: (id) => data.deck.includes(id),
    toggle(id) {
      if (!data.collection[id]) return false;
      const i = data.deck.indexOf(id);
      if (i >= 0) data.deck.splice(i, 1);
      else if (data.deck.length < api.slots) data.deck.push(id);
      else return false;
      write(); return true;
    },
    // Adds a card (or levels it up). Auto-equips if there is a free slot. Returns { level, isNew, equipped }.
    addCard(id, levels = 1) {
      const card = CARDS[id]; if (!card) return null;
      const isNew = !data.collection[id];
      data.collection[id] = Math.min(card.max, (data.collection[id] || 0) + Math.max(1, levels));
      let equipped = data.deck.includes(id);
      if (!equipped && data.deck.length < api.slots) { data.deck.push(id); equipped = true; }
      write(); return { level: data.collection[id], isNew, equipped };
    },
    // team: monster types that fought (counted toward the favorite monster).
    // did: { kos: {type: n}, circles: {type: n} } = what they did in this fight, for the character records.
    recordResult(won, team = [], did = {}) {
      const before = api.slots;
      if (won) data.wins++; else data.losses++;
      for (const id of new Set(team)) if (ROSTER.includes(id)) {
        data.used[id] = (data.used[id] || 0) + 1;
        const r = data.record[id] || (data.record[id] = { f: 0, w: 0, k: 0, c: 0 }); r.f++; if (won) r.w++; r.k += (did.kos && did.kos[id]) || 0; r.c += (did.circles && did.circles[id]) || 0;
      }
      write(); return { slotUnlocked: api.slots > before };
    },
    reset() { data = fresh(); write(); }
  };
  return api;
}
