// Capsule Coliseum: how fast a fight plays on screen (v2.154, Justin: a 1x / 2x button). Pure, no DOM.
// Everything a fight waits for goes through `sleep` / `tween` (fx.js), `after` and `gameNow` here, so ONE number speeds up all of it:
// steps, lunges, damage numbers, banners, the computer's pauses. What must keep its own time doesn't use them: parry and aim
// prompts (timing.js), or asks for normal speed while it runs (`steady`): ULT casts, finishes, scripted scenes.
let paceOf = () => 1, held = 0, vt = 0, last = 0;
const real = () => performance.now();
export function setPace(fn) { paceOf = fn; last = real(); }
export const pace = () => (held ? 1 : paceOf() || 1);
// The fight's own clock in ms: runs twice as fast at 2x. Compare it only with itself.
export function gameNow() { const n = real(); vt += (n - last) * pace(); last = n; return vt; }
export const wait = (ms) => new Promise((r) => setTimeout(r, ms / pace()));
export const after = (ms, fn) => setTimeout(fn, ms / pace());
// fn, always at normal speed, also when it is called inside itself.
export const steady = (fn) => async (...a) => { gameNow(); held++; try { return await fn(...a); } finally { gameNow(); held--; } };
