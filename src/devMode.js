// Who may see the dev tools, and whether the cheats are on (pure, tested in tests/practice.test.mjs).
//  - tester: this browser has opened the game with ?dev at least once. Testers see the dev switch and the story
//    prologues that aren't public yet (campaign.js `preview`). Regular players never do.
//  - dev: the cheats (everything unlocked, DEV buttons, the separate "dev." saves).
// The switch's choice is remembered and beats the address, so an old ?dev bookmark doesn't turn the cheats back on.
// Until the switch has been used, ?dev alone decides, as it always did.
export const TESTER_KEY = 'capsule.tester', CHOICE_KEY = 'capsule.devChoice';

export function readDevMode(search, store) {
  const asked = new URLSearchParams(search || '').has('dev');
  const get = (k) => { try { return store ? store.getItem(k) : null; } catch (e) { return null; } };
  if (asked) { try { if (store) store.setItem(TESTER_KEY, '1'); } catch (e) { /* private mode */ } }
  const tester = asked || get(TESTER_KEY) === '1', choice = tester ? get(CHOICE_KEY) : null;
  return { tester, dev: choice === 'on' || (choice !== 'off' && asked) };
}
export function setDevMode(store, on) { try { store.setItem(CHOICE_KEY, on ? 'on' : 'off'); return true; } catch (e) { return false; } }
