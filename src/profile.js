// Capsule Coliseum — saved progress (collection, deck, win count). Storage is injected so Node tests work.
import { CARDS, starterCollection, slotsForWins } from './cards.js';
import { ROSTER, ORIGINAL_TEAM, TEAM_SIZE, RARE } from './rules.js';

const KEY = 'capsule.profile.v1';
const LADDER_STAGES = 5;

// opts.unlockAll: dev mode, every monster available.
export function createProfile(storage, opts = {}) {
  let data = null;
  // Rare monsters (Solarion) unlock when all 5 ladder stages are cleared.
  const isUnlocked = (id, d = data) => !RARE.includes(id) || !!opts.unlockAll || (d && d.ladder && d.ladder.cleared >= LADDER_STAGES);
  const fresh = () => ({ wins: 0, losses: 0, collection: starterCollection(), deck: ['vitality', 'sharpened', 'bulwark'], ladder: { cleared: 0 }, team: ORIGINAL_TEAM.slice() });
  // Keeps known monsters, no repeats, max 5; tops up from the original team if short.
  const fixTeam = (t, d) => {
    const team = (Array.isArray(t) ? t : []).filter((id, i, a) => ROSTER.includes(id) && isUnlocked(id, d) && a.indexOf(id) === i).slice(0, TEAM_SIZE);
    for (const id of ORIGINAL_TEAM) if (team.length < TEAM_SIZE && !team.includes(id)) team.push(id);
    return team;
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
    return { wins, ladder, team: fixTeam(d.team, { ladder }), losses: Math.max(0, Math.floor(d.losses) || 0), collection: Object.keys(collection).length ? collection : base.collection, deck };
  };
  data = sanitize(read());

  const api = {
    get wins() { return data.wins; },
    get losses() { return data.losses; },
    get collection() { return data.collection; },
    get deck() { return data.deck; },
    get ladderCleared() { return data.ladder.cleared; },
    // The 5 monsters taken into battle, in spawn order.
    get team() { return data.team.slice(); },
    inTeam: (id) => data.team.includes(id),
    isUnlocked: (id) => isUnlocked(id),
    // Replaces the whole team; must be 5 different roster monsters. Returns true if saved.
    setTeam(list) {
      if (!Array.isArray(list) || list.length !== TEAM_SIZE || new Set(list).size !== TEAM_SIZE || !list.every((id) => ROSTER.includes(id) && isUnlocked(id))) return false;
      data.team = list.slice(); write(); return true;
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
    recordResult(won) {
      const before = api.slots;
      if (won) data.wins++; else data.losses++;
      write(); return { slotUnlocked: api.slots > before };
    },
    reset() { data = fresh(); write(); }
  };
  return api;
}
