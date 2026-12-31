// Story campaign save (v2.65). Its own storage key, so the profile, settings and city saves are never touched.
// Pure (storage injected). Shape:
//   { v, originId, era: 'prologue' | 'episode_replay', hero: { id, name, ult, ults }, played: null | bool, hints: [ids],
//     current, prologues: { kael: { flags: [...], done } }, episodes: {}, rapport: {} }
// A prologue's flags: 'seen:<scene>', 'won:<fight>', 'talk:<npc>', 'code:<spot>', 'trap:<spot>'.
import { HERO_ULTS } from './commanders.js';

export const CAMPAIGN_KEY = 'capsule.campaign.v1';
export const ORIGIN_IDS = ['kael', 'orphan', 'cleo', 'therma', 'seraphina', 'phattra'];
export const CHAPTER_IDS = ['aethelReturn', 'level5', 'kaelWalk', 'seraRoad', 'rafiRoad', 'southJob', 'southCheer', 'beakHunt', 'pressDay', 'valenWar', 'cleoCarpet', 'highScore'];   // story missions after the prologues (v2.85): same flags, never your origin
const SAVED = [...ORIGIN_IDS, ...CHAPTER_IDS];
export const cleanHeroName = (n) => String(n == null ? '' : n).replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);

export function createCampaignSave(storage) {
  const fresh = () => ({ v: 1, originId: null, era: 'prologue', hero: { id: 'hero', name: '', ult: 'maelstrom', ults: Object.keys(HERO_ULTS) }, played: null, hints: [], current: null, prologues: {}, episodes: {}, rapport: {}, full: [], run: { at: null, over: false } });
  const strs = (a) => (Array.isArray(a) ? [...new Set(a.filter((s) => typeof s === 'string'))].slice(0, 300) : []);
  const obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
  const read = () => { try { return storage ? JSON.parse(storage.getItem(CAMPAIGN_KEY)) : null; } catch { return null; } };
  const sanitize = (d) => {
    const b = fresh(); if (!d || typeof d !== 'object') return b;
    const h = obj(d.hero), prologues = {}, rapport = {};
    for (const id of SAVED) if (obj(d.prologues)[id]) prologues[id] = { flags: strs(d.prologues[id].flags), done: d.prologues[id].done === true, pos: null };
    for (const [k, n] of Object.entries(obj(d.rapport))) if (Number.isFinite(n)) rapport[k] = Math.floor(n);
    return {
      v: 1, originId: ORIGIN_IDS.includes(d.originId) ? d.originId : null, era: d.era === 'episode_replay' ? 'episode_replay' : 'prologue',
      hero: { id: 'hero', name: cleanHeroName(h.name), ult: HERO_ULTS[h.ult] ? h.ult : b.hero.ult, ults: Object.keys(HERO_ULTS) },
      played: typeof d.played === 'boolean' ? d.played : null, hints: strs(d.hints), current: SAVED.includes(d.current) ? d.current : null,
      prologues, episodes: obj(d.episodes), rapport, full: strs(d.full).filter((id) => ORIGIN_IDS.includes(id)), run: { at: typeof obj(d.run).at === 'string' ? d.run.at : null, over: obj(d.run).over === true }
    };
  };
  let data = sanitize(read());
  const write = () => { try { if (storage) storage.setItem(CAMPAIGN_KEY, JSON.stringify({ ...data, prologues: Object.fromEntries(Object.entries(data.prologues).map(([k, p]) => [k, { flags: p.flags, done: p.done }])) })); } catch { /* private mode */ } };
  const pro = (id) => (data.prologues[id] = data.prologues[id] || { flags: [], done: false, pos: null });

  const api = {
    get data() { return data; },
    get hero() { return data.hero; },
    get originId() { return data.originId; },
    get era() { return data.era; },
    get current() { return data.current; },
    get played() { return data.played; },
    setHero({ name, ult }) { if (name !== undefined) data.hero.name = cleanHeroName(name); if (HERO_ULTS[ult]) data.hero.ult = ult; write(); return data.hero; },
    // "Have you played before?" true = no hints.
    setPlayed(v) { data.played = !!v; if (!v) data.hints = []; write(); },
    get hintsOn() { return data.played === false; },
    hintDone: (id) => data.hints.includes(id),
    finishHint(id) { if (!data.hints.includes(id)) { data.hints.push(id); write(); } },
    // USE FULL LEVEL (levelSync.js), one switch per prologue: turning it on in one never touches another.
    fullLevel: (id) => data.full.includes(id),
    setFullLevel(id, on) { if (!ORIGIN_IDS.includes(id)) return; data.full = data.full.filter((q) => q !== id); if (on) data.full.push(id); write(); },
    get run() { return data.run; },   // the whole story in one go (storyRun.js)
    setRun(r) { data.run = { at: r.at || null, over: !!r.over }; write(); },
    setCurrent(id) { data.current = id; write(); },
    has: (id, flag) => !!(data.prologues[id] && data.prologues[id].flags.includes(flag)),
    set(id, flag) { const p = pro(id); if (p.flags.includes(flag)) return false; p.flags.push(flag); write(); return true; },
    unset(id, flag) { const p = pro(id), i = p.flags.indexOf(flag); if (i < 0) return false; p.flags.splice(i, 1); write(); return true; },   // a trap picked up again
    started: (id) => !!(data.prologues[id] && data.prologues[id].flags.length),
    done: (id) => !!(data.prologues[id] && data.prologues[id].done),
    // The first finished prologue is your origin; the others can still be played afterwards.
    // `whole` false = only a part of a prologue so far (`part` in campaign.js): it never becomes your origin.
    finish(id, whole = true) { const p = pro(id), first = !p.done; p.done = true; if (whole && !data.originId && ORIGIN_IDS.includes(id)) data.originId = id; write(); return first; },
    replay(id) { const d = pro(id).done; data.prologues[id] = { flags: [], done: d, pos: null }; write(); },
    // What explore.js needs from a save while a mission runs (same calls as exploreSave.js; no gold, caches or trader here).
    adapter(id, zoneNow) {
      const p = () => pro(id);
      return {
        gold: 0, addGold: () => 0, spend: () => false, cache: () => false, openCache: () => false,
        cleared: (e) => p().flags.includes('won:' + e), clear(e) { return api.set(id, 'won:' + e); },
        seen: (s) => p().flags.includes('seen:' + s), see(s) { return api.set(id, 'seen:' + s); },
        get where() { return zoneNow(); }, setWhere() {}, pos: (zone) => { const q = p().pos; return q && (!q.zone || q.zone === zone) ? q : null; }, setPos(zone, x, z, face = 0) { p().pos = { zone, x, z, face }; },
        offers: () => [], buy: () => null, reset() {}
      };
    },
    reset() { data = fresh(); write(); }
  };
  return api;
}
