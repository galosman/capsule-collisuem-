// Capsule Coliseum — saved progress (collection, deck, win count). Storage is injected so Node tests work.
import { CARDS, starterCollection, slotsForWins } from './cards.js';

const KEY = 'capsule.profile.v1';

export function createProfile(storage) {
  let data = null;
  const fresh = () => ({ wins: 0, losses: 0, collection: starterCollection(), deck: ['vitality', 'sharpened', 'bulwark'] });
  const read = () => { try { return storage ? JSON.parse(storage.getItem(KEY)) : null; } catch { return null; } };
  const write = () => { try { if (storage) storage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode: stays in memory */ } };
  const sanitize = (d) => {
    const base = fresh();
    if (!d || typeof d !== 'object') return base;
    const collection = {};
    for (const [id, lv] of Object.entries(d.collection || {})) if (CARDS[id] && lv > 0) collection[id] = Math.min(CARDS[id].max, Math.floor(lv));
    const wins = Math.max(0, Math.floor(d.wins) || 0);
    const deck = (Array.isArray(d.deck) ? d.deck : []).filter((id, i, a) => collection[id] && a.indexOf(id) === i).slice(0, slotsForWins(wins));
    return { wins, losses: Math.max(0, Math.floor(d.losses) || 0), collection: Object.keys(collection).length ? collection : base.collection, deck };
  };
  data = sanitize(read());

  const api = {
    get wins() { return data.wins; },
    get losses() { return data.losses; },
    get collection() { return data.collection; },
    get deck() { return data.deck; },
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
    addCard(id) {
      const card = CARDS[id]; if (!card) return null;
      const isNew = !data.collection[id];
      data.collection[id] = Math.min(card.max, (data.collection[id] || 0) + 1);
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
