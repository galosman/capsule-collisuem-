// Capsule Coliseum — exploration progress (v2.13): gold, opened caches, cleared wild encounters, the spot you stand on,
// and the trader's current offers. Own storage key, so the main profile save is never touched. Pure (storage injected).
import { CARDS, CARD_IDS } from './cards.js';
import { isDrop, PACK, CITY_NAMES } from './ultDrops.js';
import { CLOCK, wrap } from './dayNight.js';
import { PAINTINGS } from './seraRoad.js';
import { RANK_GIFTS, RANK_GIFT_CAP } from './levelSync.js';
import { FIGHTS, LEVEL_MAX, TRACK_IDS, TRACK_MAX, cleanPoints, levelAt, levelInfo, spent, stepAt } from './storyPassive.js';

const KEY = 'capsule.explore.v1';
export const PRICES = { common: 40, uncommon: 90, rare: 180 };
const SLOTS = ['common', 'uncommon', 'rare'];

export function createExploreSave(storage) {
  const fresh = () => ({ gold: 0, caches: [], cleared: [], pos: {}, offers: {}, seen: [], where: 'square', hour: CLOCK.start, slums: false, xp: 0, pts: cleanPoints(null, 1), ults: [], ult: null, dry: {}, newUlts: [], charm: null, gallery: 0, gifts: 0, storySync: false });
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
    const cleared = strs(d.cleared);
    // Saves from before the leveled passive (v2.114) get the XP of what they have already beaten.
    const xp = Number.isFinite(d.xp) ? Math.max(0, Math.floor(d.xp)) : cleared.reduce((n, id) => n + (FIGHTS[id] ? FIGHTS[id].xp : 0), 0);
    // Found ULTs (ultDrops.js): which ones, the one you carry (null = the commander's own), wins per city without its ULT.
    const ults = [...new Set(strs(d.ults).filter(isDrop))], dry = {};
    for (const c of Object.keys(CITY_NAMES)) { const n = Math.floor(d.dry && d.dry[c]); if (n > 0) dry[c] = Math.min(n, PACK.sure - 1); }
    return { hour: Number.isFinite(d.hour) ? wrap(d.hour) : CLOCK.start, gallery: Math.max(0, Math.floor(d.gallery) || 0), charm: PAINTINGS[d.charm] ? d.charm : null, ults, ult: ults.includes(d.ult) ? d.ult : null, dry, newUlts: strs(d.newUlts).filter((id) => ults.includes(id)), gold: Math.max(0, Math.floor(d.gold) || 0), caches: strs(d.caches), cleared, pos, offers, seen: strs(d.seen), where: typeof d.where === 'string' ? d.where : 'ashford', slums: d.slums !== false, gifts: Math.max(0, Math.min(RANK_GIFTS, Math.floor(d.gifts) || 0)), storySync: d.storySync === true, xp, pts: cleanPoints(d.pts, levelAt(xp)) };
  };
  let data = sanitize(read());

  // A random card of that rarity that is not at max level yet (null if none left).
  const pickCard = (rarity, collection, rng, avoid) => {
    const pool = CARD_IDS.filter((id) => CARDS[id].rarity === rarity && (collection[id] || 0) < CARDS[id].max && !avoid.includes(id));
    return pool.length ? pool[Math.floor(rng() * pool.length)] : null;
  };

  const api = {
    get gold() { return data.gold; },
    // The world's clock (dayNight.js). It moves every moment, so it is only written along with your position.
    get hour() { return data.hour; }, passTime(h) { data.hour = wrap(data.hour + h); }, setHour(h) { data.hour = wrap(h); write(); },
    get gallery() { return data.gallery; }, setGallery(n) { if (n > data.gallery) { data.gallery = Math.floor(n); write(); } },   // best score in the bar's shooting gallery (v2.179)
    addGold(n) { data.gold = Math.max(0, data.gold + Math.floor(n)); write(); return data.gold; },
    spend(n) { if (n > data.gold) return false; data.gold -= n; write(); return true; },
    cache: (id) => data.caches.includes(id),
    openCache(id) { if (data.caches.includes(id)) return false; data.caches.push(id); write(); return true; },
    cleared: (id) => data.cleared.includes(id),
    clear(id) { if (data.cleared.includes(id)) return false; data.cleared.push(id); write(); return true; },
    // The leveled passive (storyPassive.js): XP from story wins, points per track.
    get level() { return levelAt(data.xp); }, get levelInfo() { return levelInfo(data.xp); },
    get points() { return { ...data.pts }; }, get freePoints() { return levelAt(data.xp) - 1 - spent(data.pts); },
    addXp(n) { const before = levelAt(data.xp); data.xp += Math.max(0, Math.floor(n)); write(); return { gain: n, before, after: levelAt(data.xp) }; },
    // Ranked's head start (levelSync.js): `best` = the highest division ever reached. Each promotion counts once, also when it
    // has nothing left to give because you are already level 3. Your progress inside the level stays. Returns the levels gained.
    rankGift(best) {
      const owed = Math.min(RANK_GIFTS, Math.floor(best) || 0) - data.gifts; if (owed <= 0) return 0;
      const from = levelAt(data.xp); for (let i = 0; i < owed && levelAt(data.xp) < RANK_GIFT_CAP; i++) data.xp += stepAt(levelAt(data.xp));
      data.gifts += owed; write(); return levelAt(data.xp) - from;
    },
    // Level Sync in the main story: a fight never counts more than its own level. Off = your full level counts.
    get storySync() { return data.storySync; }, setStorySync(on) { data.storySync = !!on; write(); },
    setLevel(n) { let x = 0; while (levelAt(x) < Math.min(n, LEVEL_MAX)) x += 10; data.xp = x; data.pts = cleanPoints(data.pts, levelAt(x)); write(); },   // dev
    // One point into a track (d = 1) or back out (d = -1). Returns whether anything changed.
    spendPoint(t, d = 1) {
      if (!TRACK_IDS.includes(t) || (d > 0 ? api.freePoints < 1 || data.pts[t] >= TRACK_MAX : data.pts[t] < 1)) return false;
      data.pts[t] += d > 0 ? 1 : -1; write(); return true;
    },
    // Found ULTs. addUlt says whether it was new.
    get ults() { return data.ults.slice(); }, get ult() { return data.ult; }, get newUlts() { return data.newUlts.slice(); },
    addUlt(id) { if (!isDrop(id) || data.ults.includes(id)) return false; data.ults.push(id); data.newUlts.push(id); write(); return true; },
    setUlt(id) { data.ult = data.ults.includes(id) ? id : null; write(); return data.ult; },
    seeUlts() { if (data.newUlts.length) { data.newUlts = []; write(); } },
    dryOf: (city) => data.dry[city] || 0,
    setDry(city, n) { if (n > 0) data.dry[city] = n; else delete data.dry[city]; write(); },
    dropUlts() { data.ults = []; data.newUlts = []; data.ult = null; data.dry = {}; write(); },   // dev
    // Lucien's painting (seraRoad.js): a small boost until you win the next Story fight.
    get charm() { return data.charm; }, setCharm(id) { data.charm = PAINTINGS[id] ? id : null; write(); },
    pos: (zone) => data.pos[zone] || null,
    // Story (v2.22): cut scenes already watched, and the zone you were last in.
    seen: (id) => data.seen.includes(id),
    see(id) { if (data.seen.includes(id)) return false; data.seen.push(id); write(); return true; },
    get where() { return data.where; },
    setWhere(zone) { data.where = zone; write(); },
    // v2.136 a new game starts in The Square; its prologue opens Slum Sector 3. Saves from before that keep it open.
    get slums() { return data.slums; }, openSlums() { data.slums = true; write(); },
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
