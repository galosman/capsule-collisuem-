// The commander's domes (Justin 2026-12-26): Wood, Steel and Ice Dome cost 1, 2 and 3 AP and share one cooldown, Quota Dome is an ULT.
// A dome covers 3x3 tiles wherever you put it. Nobody walks in or out, nothing hits through it, friend or foe: it traps who is under it
// and keeps them safe. The other side has to break it (Quota Dome can't be broken) or wait: it stands for two of their turns, Quota Dome for one.
// A test: only for whoever leads your side in Story fights, testers only (main.js domesFor), and in Practice.
// ALL numbers are here. The rules that use them live in rules.js (performDome, sealed), the looks in domeLook.js, the buttons in commanderUI.js.
export const DOME = {
  size: 3,
  life: 2,        // enemy turns it stands (Quota Dome has its own `life` below)
  cooldown: 4,    // your turns until the next Wood / Steel / Ice Dome (one clock for all three)
  rest: 1,        // whoever sat under one of your domes in the last round can't be locked in again right away
  // While it stands, every one of your people inside gains a stack at the start of your turn. The clock starts once the dome is gone.
  stacks: true, cap: 3, keep: 2, def: 0.12, atk: 0.12,
  drain: 9,       // Quota Dome: health everybody inside loses each round it stands (your own people never their last point)
  chill: 2        // Ice Dome broken: moving costs this many times the AP for enemies next to it or inside
};
const dome = (o) => ({ element: 'Neutral', def: 0, atk: 0, move: 0, range: 0, crit: 0, isProp: true, dome: true, lavaImmune: true, footprint: { rows: DOME.size, cols: DOME.size }, tall: 2.3, ...o });
export const DOMES_CONFIG = {
  woodDome: dome({ name: 'Wood Dome', cost: 1, hp: 20, stack: 'def', meltBy: 'Fire', meltMult: 1.5, model: 'dome', role: 'Dome', color: 0xc98a4a, short: 'Breaks after about 1 hit', trait: 'Nobody gets in or out and nothing hits through it. Fire hits it harder.' }),
  steelDome: dome({ name: 'Steel Dome', cost: 2, hp: 45, stack: 'def', model: 'dome', role: 'Dome', color: 0x9fb8d6, short: 'Holds about 2 hits', trait: 'Nobody gets in or out and nothing hits through it.' }),
  iceDome: dome({ name: 'Ice Dome', cost: 3, hp: 70, stack: 'atk', meltBy: 'Fire', meltMult: 1.5, model: 'dome', role: 'Dome', color: 0x8fe0ff, short: 'Holds about 3 hits, chills who breaks it', trait: 'Nobody gets in or out and nothing hits through it. Broken, it chills the enemies next to it: moving costs double. Fire hits it harder.' }),
  quotaDome: dome({ name: 'Quota Dome', cost: 0, life: 1, hp: 999, stack: 'both', solid: true, model: 'dome', role: 'Dome', color: 0xffc23a, short: 'Can\'t be broken', trait: 'Can\'t be broken. Everybody inside loses health once, your own people gain attack and defense for it.' })
};
export const DOME_KINDS = ['woodDome', 'steelDome', 'iceDome'];
export const isDome = (u) => !!(u && DOMES_CONFIG[u.type]);
const NONE = [];
export const domesOf = (s) => (s.domes ? s.units.filter((u) => u.alive && DOMES_CONFIG[u.type]) : NONE);
const over = (d, x, z) => x >= d.x && z >= d.z && x < d.x + DOME.size && z < d.z + DOME.size;
export const domeIn = (list, x, z) => list.find((d) => over(d, x, z)) || null;
export const domeAt = (s, x, z) => domeIn(domesOf(s), x, z);
// The dome standing between two tiles / units: null = same side, nothing in between. (A dome in the middle of a line of sight is clearLine's job.)
export function domeBetween(s, a, b) {
  const list = domesOf(s); if (!list.length) return null;
  const p = domeIn(list, a.x, a.z), q = domeIn(list, b.x, b.z);
  return p === q ? null : q || p;
}
export const sealed = (s, a, b) => !!domeBetween(s, a, b);
export const underDome = (s, d) => s.units.filter((u) => u.alive && !DOMES_CONFIG[u.type] && over(d, u.x, u.z));
// The dome's top left tile when you point at (x, z): that tile is the middle, pushed in from the edge of the board.
export function domeSpot(n, x, z) {
  const c = (v) => Math.max(0, Math.min(n - DOME.size, v - 1));
  return { x: c(x), z: c(z) };
}
export const domeTiles = (at) => Array.from({ length: DOME.size * DOME.size }, (_, i) => ({ x: at.x + i % DOME.size, z: at.z + Math.floor(i / DOME.size) }));
// What a person's stacks are worth right now: { atk, def } as fractions.
export const stackBonus = (u) => (u.stack ? { atk: u.stack.atk * DOME.atk, def: u.stack.def * DOME.def } : { atk: 0, def: 0 });
export function addStack(u, kind) {
  const k = u.stack || (u.stack = { atk: 0, def: 0, turns: 0 });
  if (kind !== 'def') k.atk = Math.min(DOME.cap, k.atk + 1);
  if (kind !== 'atk') k.def = Math.min(DOME.cap, k.def + 1);
  k.turns = 0;   // 0 = the dome still stands, the clock hasn't started
}
