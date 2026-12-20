// Capsule Coliseum — exploration progress (v2.13): gold, opened caches, cleared wild encounters, the spot you stand on,
// and the trader's current offers. Own storage key, so the main profile save is never touched. Pure (storage injected).
import { CARDS, CARD_IDS } from './cards.js';

const KEY = 'capsule.explore.v1';
export const PRICES = { common: 40, uncommon: 90, rare: 180 };
const SLOTS = ['common', 'uncommon', 'rare'];

export function createExploreSave(storage) {
  const fresh = () => ({ gold: 0, caches: [], cleared: [], pos: {}, offers: {}, seen: [], where: 'ashford' });
  const read = () => { try { return storage ? JSON.parse(storage.getItem(KEY)) : null; } catch { return null; } };
  const write = () => { try { if (storage) storage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode */ } };
  const strs = (a) => (Array.isArray(a) ? a.filter((s) => typeof s === 'string').slice(0, 200) : []);
  const sanitize = (d) => {
    const b = fresh();
    if (!d || typeof d !== 'object') return b;
    const pos = {};
    for (const [z, p] of Object.entries(d.pos && typeof d.pos === 'object' ? d.pos : {}))
      if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) pos[z] = { x: p.x, z: p.z, face: Number.isFinite(p.face) ? p.face : 0 };
    const offers = {};
    for (const [z, list] of Object.entries(d.offers && typeof d.offers === 'object' ? d.offers : {}))
      if (Array.isArray(list)) offers[z] = list.map((id) => (CARDS[id] ? id : null)).slice(0, SLOTS.length);
    return { gold: Math.max(0, Math.floor(d.gold) || 0), caches: strs(d.caches), cleared: strs(d.cleared), pos, offers, seen: strs(d.seen), where: typeof d.where === 'string' ? d.where : 'ashford' };
  };
  let data = sanitize(read());

  // A random card of that rarity that is not at max level yet (null if none left).
  const pickCard = (rarity, collection, rng, avoid) => {
    const pool = CARD_IDS.filter((id) => CARDS[id].rarity === rarity && (collection[id] || 0) < CARDS[id].max && !avoid.includes(id));
    return pool.length ? pool[Math.floor(rng() * pool.length)] : null;
  };

  const api = {
    get gold() { return data.gold; },
    addGold(n) { data.gold = Math.max(0, data.gold + Math.floor(n)); write(); return data.gold; },
    spend(n) { if (n > data.gold) return false; data.gold -= n; write(); return true; },
    cache: (id) => data.caches.includes(id),
    openCache(id) { if (data.caches.includes(id)) return false; data.caches.push(id); write(); return true; },
    cleared: (id) => data.cleared.includes(id),
    clear(id) { if (data.cleared.includes(id)) return false; data.cleared.push(id); write(); return true; },
    pos: (zone) => data.pos[zone] || null,
    // Story (v2.22): cut scenes already watched, and the zone you were last in.
    seen: (id) => data.seen.includes(id),
    see(id) { if (data.seen.includes(id)) return false; data.seen.push(id); write(); return true; },
    get where() { return data.where; },
    setWhere(zone) { data.where = zone; write(); },
    setPos(zone, x, z, face = 0) { data.pos[zone] = { x, z, face }; write(); },
    // Trader: one common, one uncommon and one rare card. Offers stay until bought (or maxed out).
    offers(zone, collection, rng = Math.random) {
      const list = (data.offers[zone] || []).slice();
      let changed = false;
      SLOTS.forEach((r, i) => {
        const id = list[i];
        if (id && CARDS[id] && CARDS[id].rarity === r && (collection[id] || 0) < CARDS[id].max) return;
        list[i] = pickCard(r, collection, rng, list.filter(Boolean)); changed = true;
      });
      if (changed) { data.offers[zone] = list; write(); }
      return list.map((id) => (id ? { id, price: PRICES[CARDS[id].rarity] } : null));
    },
    // Pays for slot i and clears it (it restocks on the next look). Returns the card id or null.
    buy(zone, i, collection) {
      const list = data.offers[zone] || [], id = list[i];
      if (!id || !CARDS[id] || (collection[id] || 0) >= CARDS[id].max) return null;
      if (!api.spend(PRICES[CARDS[id].rarity])) return null;
      list[i] = null; data.offers[zone] = list; write();
      return id;
    },
    reset() { data = fresh(); write(); }
  };
  return api;
}
