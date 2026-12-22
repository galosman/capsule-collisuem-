// Capsule Coliseum — saved progress (collection, deck, win count). Storage is injected so Node tests work.
import { CARDS, starterCollection, slotsForWins } from './cards.js';
import { COMMANDERS } from './commanders.js';
import { ROSTER, ORIGINAL_TEAM, TEAM_SIZE, RARE, squadCost, teamSlots, isValidTeam, squadOk } from './rules.js';
import { HUMAN_UNLOCK } from './humansData.js';
import { XP, LEVEL_XP, FIELD_LEVEL, REWARDS, RELATED, levelInfo, levelFor, skinSource, STORY_AVATARS } from './progress.js';
import { isOutfit } from './skins.js';

const KEY = 'capsule.profile.v1';
const LADDER_STAGES = 5;
export const NAME_MAX = 16;
// Player title from ladder progress (0..5 stages cleared).
export const TITLES = ['Rookie', 'Challenger', 'Contender', 'Gladiator', 'Veteran', 'Champion'];
export const titleFor = (cleared) => TITLES[Math.max(0, Math.min(TITLES.length - 1, Math.floor(cleared) || 0))];
// Keeps printable characters only, trims, and caps the length.
export const cleanName = (n) => String(n == null ? '' : n).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);

// opts.unlockAll: dev mode, every monster available.
export function createProfile(storage, opts = {}) {
  let data = null;
  // Rare monsters (Solarion) unlock when all 5 ladder stages are cleared.
  // Quota humans (v2.19): recruited in Explore Ashford (or bought), or unlocked by ladder stages cleared.
  const isUnlocked = (id, d = data) => {
    if (opts.unlockAll) return true;
    const h = HUMAN_UNLOCK[id];
    if (h) return h.stage ? !!(d && d.ladder && d.ladder.cleared >= h.stage) : !!(d && Array.isArray(d.recruits) && d.recruits.includes(id));
    return !RARE.includes(id) || !!(d && d.ladder && d.ladder.cleared >= LADDER_STAGES);
  };
  const fresh = () => ({ wins: 0, losses: 0, collection: starterCollection(), deck: ['vitality', 'sharpened', 'bulwark'], ladder: { cleared: 0 }, team: ORIGINAL_TEAM.slice(), player: { name: '', avatar: '' }, used: {}, commander: 'cleo', recruits: [], xp: {}, skins: [], fieldKept: [], cmds: [] });
  // Keeps known monsters, no repeats, max 5 slots (a Colossus takes 2); tops up from the original team if short.
  // Commanders: unlocked by clearing their ladder stage (unlockAt = stages cleared); Cleo is the default.
  const cmdUnlocked = (id, d = data) => !!COMMANDERS[id] && !COMMANDERS[id].hidden && (!!opts.unlockAll || !!(d && Array.isArray(d.cmds) && d.cmds.includes(id)) || ((d && d.ladder && d.ladder.cleared) || 0) >= COMMANDERS[id].unlockAt);
  // size: team slots (v2.47 squad sizes 1-8; 5 = the main team). Short teams top up from the originals, then any
  // other unlocked one-slot monster.
  const fixTeam = (t, d, size = TEAM_SIZE) => {
    const team = [];
    for (const id of (Array.isArray(t) ? t : [])) {
      if (!ROSTER.includes(id) || !isUnlocked(id, d) || team.includes(id) || teamSlots(team) + squadCost(id) > size) continue;
      if (squadCost(id) > 1 && team.some((x) => squadCost(x) > 1)) continue;
      team.push(id);
    }
    for (const id of [...ORIGINAL_TEAM, ...ROSTER]) if (teamSlots(team) < size && !team.includes(id) && squadCost(id) === 1 && isUnlocked(id, d)) team.push(id);
    return team;
  };
  // Commander levels (v2.62): xp per commander; what a level opens is looked up in progress.js, never stored.
  const lvl = (id, d = data) => levelFor((d && d.xp && d.xp[id]) || 0);
  const skinOpen = (id, d = data) => { if (isOutfit(id)) return isUnlocked(id, d); const s = skinSource(id); return !!s && (!!opts.unlockAll || lvl(s.cmd, d) >= s.level); };
  const AVATAR_LEVEL = (REWARDS.find((r) => r.kind === 'avatar') || {}).level;
  // A picture is a roster monster, 'cmd:<id>' = a commander's portrait, or 'npc:<id>' = someone from the story.
  const avatarOpen = (a, d = data) => { const n = /^npc:(\w+)$/.exec(a || ''); if (n) return !!STORY_AVATARS[n[1]] && isUnlocked(STORY_AVATARS[n[1]].needs, d); const c = /^cmd:(\w+)$/.exec(a || ''); return c ? RELATED[c[1]] !== undefined && (!!opts.unlockAll || lvl(c[1], d) >= AVATAR_LEVEL) : ROSTER.includes(a) && isUnlocked(a, d); };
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
    const player = { name: cleanName(p.name), avatar: ROSTER.includes(p.avatar) || (/^(cmd|npc):/.test(p.avatar) && avatarOpen(p.avatar, { xp, ladder, recruits })) ? p.avatar : '' };
    const used = {};
    for (const [id, n] of Object.entries(d.used && typeof d.used === 'object' ? d.used : {})) if (ROSTER.includes(id) && Math.floor(n) > 0) used[id] = Math.floor(n);
    const cmds = (Array.isArray(d.cmds) ? d.cmds : []).filter((id, i, a) => RELATED[id] !== undefined && a.indexOf(id) === i);   // v2.64 opened by finishing their prologue
    const commander = cmdUnlocked(d.commander, { ladder, cmds }) ? d.commander : 'cleo';
    const squads = {};
    for (const [k, t] of Object.entries(d.squads && typeof d.squads === 'object' ? d.squads : {})) if (squadOk(+k) && +k !== TEAM_SIZE) squads[k] = fixTeam(t, { ladder, recruits }, +k);
    return { wins, xp, skins, fieldKept, cmds, ladder, player, used, commander, recruits, squads, team: fixTeam(d.team, { ladder, recruits }), losses: Math.max(0, Math.floor(d.losses) || 0), collection: Object.keys(collection).length ? collection : base.collection, deck };
  };
  data = sanitize(read());

  const api = {
    get wins() { return data.wins; },
    get losses() { return data.losses; },
    get collection() { return data.collection; },
    get deck() { return data.deck; },
    get ladderCleared() { return data.ladder.cleared; },
    get name() { return data.player.name; },
    get avatar() { return data.player.avatar; },
    get title() { return titleFor(data.ladder.cleared); },
    // Matches each monster has been taken into (finished fights only).
    get used() { return { ...data.used }; },
    // Most-used monster, or '' before the first finished fight. Ties go to roster order.
    get favorite() { let best = '', n = 0; for (const id of ROSTER) if ((data.used[id] || 0) > n) { best = id; n = data.used[id]; } return best; },
    setName(n) { data.player.name = cleanName(n); write(); return data.player.name; },
    // Avatar is any unlocked roster monster's portrait, or '' for the default.
    setAvatar(id) { if (id !== '' && !avatarOpen(id)) return false; data.player.avatar = id; write(); return true; },
    // The 5 monsters taken into battle, in spawn order.
    get team() { return data.team.slice(); },
    // The commander that leads the player's team (replaces the Symbol on the board).
    get commander() { return data.commander; },
    isCommanderUnlocked: (id) => cmdUnlocked(id),
    // A finished prologue opens that commander everywhere (the ladder unlocks stay as they are).
    unlockCommander(id) { if (RELATED[id] === undefined || data.cmds.includes(id)) return false; data.cmds.push(id); write(); return true; },
    setCommander(id) { if (!cmdUnlocked(id)) return false; data.commander = id; write(); return true; },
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
    // Field versions open at level 5. keepField: someone already fielding a commander before levels existed keeps them.
    fieldOpen: (id) => !!opts.unlockAll || data.fieldKept.includes(id) || lvl(id) >= FIELD_LEVEL,
    keepField(id) { if (RELATED[id] !== undefined && !data.fieldKept.includes(id)) { data.fieldKept.push(id); write(); } },
    avatarOpen: (a) => avatarOpen(a),
    // Recolours: unit types / commander ids. Worn only while switched on.
    skinOpen: (id) => skinOpen(id),
    skinOn: (id) => data.skins.includes(id),
    get skins() { return data.skins.slice(); },
    setSkin(id, on) {
      if (on && !skinOpen(id)) return false;
      data.skins = data.skins.filter((x) => x !== id); if (on) data.skins.push(id);
      write(); return true;
    },
    inTeam: (id) => data.team.includes(id),
    isUnlocked: (id) => isUnlocked(id),
    // Humans recruited in Explore Ashford / bought from the trader. Returns true if newly recruited.
    get recruits() { return data.recruits.slice(); },
    recruit(id) {
      if (!HUMAN_UNLOCK[id] || !HUMAN_UNLOCK[id].recruit || data.recruits.includes(id)) return false;
      data.recruits.push(id); write(); return true;
    },
    unlockHint: (id) => (HUMAN_UNLOCK[id] ? HUMAN_UNLOCK[id].how : RARE.includes(id) ? 'Rare monster — beat all 5 Coliseum Ladder stages to unlock it.' : ''),
    // Replaces the whole team; must fill exactly 5 slots with different roster monsters. Returns true if saved.
    setTeam(list) {
      if (!isValidTeam(list) || !list.every((id) => isUnlocked(id))) return false;
      data.team = list.slice(); write(); return true;
    },
    // v2.47 Skirmish squad sizes: the team for n slots (5 = the main team). A size never saved starts from the
    // main team (trimmed, or topped up with other unlocked monsters).
    teamFor(n) {
      if (!squadOk(n) || n === TEAM_SIZE) return data.team.slice();
      return (data.squads && data.squads[n] ? data.squads[n] : fixTeam(data.team, data, n)).slice();
    },
    setTeamFor(n, list) {
      if (!squadOk(n) || n === TEAM_SIZE) return api.setTeam(list);
      if (!isValidTeam(list, n) || !list.every((id) => isUnlocked(id))) return false;
      (data.squads = data.squads || {})[n] = list.slice(); write(); return true;
    },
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
    recordResult(won, team = []) {
      const before = api.slots;
      if (won) data.wins++; else data.losses++;
      for (const id of new Set(team)) if (ROSTER.includes(id)) data.used[id] = (data.used[id] || 0) + 1;
      write(); return { slotUnlocked: api.slots > before };
    },
    reset() { data = fresh(); write(); }
  };
  return api;
}
