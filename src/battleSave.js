// Capsule Coliseum: the running fight, kept so a page reload can't wipe it (v2.155, Justin approved 2026-12-25). Pure, no DOM.
// One slot of its own ('capsule.battle.v1', next to the profile, never inside it). The rules change a state in one go, so
// any moment between two actions is safe to keep; what was still being animated is simply already done after a reload.
// A fight only comes back in the same game version: an update may have changed the rules it was played by.
export const BATTLE_KEY = 'capsule.battle.v1';
const LOG_ROWS = 160;

export function createBattleSave(store, version) {
  let last = '';
  const put = (s) => { if (s === last) return true; try { if (store) store.setItem(BATTLE_KEY, s); last = s; return !!store; } catch (e) { return false; } };
  return {
    // f = { state, match, wild: {zone, id} | null, mission: {id, squad} | null, log: [], ... } — plain data only
    save(f) { return put(JSON.stringify({ v: version, ...f, log: (f.log || []).slice(-LOG_ROWS) })); },
    clear() { last = 'gone'; put(''); },
    // { fight } | { old: true } (there was one, from another version) | {}
    load() {
      let raw = ''; try { raw = (store && store.getItem(BATTLE_KEY)) || ''; } catch (e) { /* private mode */ }
      if (!raw) return {};
      let f = null; try { f = JSON.parse(raw); } catch (e) { /* cut off or edited: gone */ }
      if (!f || typeof f !== 'object') return {};
      if (f.v !== version) return { old: true };
      return f.state && Array.isArray(f.state.units) && Array.isArray(f.state.board) && f.match && f.match.mode ? { fight: f } : {};
    }
  };
}

// What dropping it costs: the same as QUIT FIGHT would have.
export const dropCost = (f, streakModes) => ({ rank: f.match.mode === 'ranked' && !f.match.paid && !f.state.winner, streak: streakModes.includes(f.match.mode) && !f.runPaid && !f.state.winner });
