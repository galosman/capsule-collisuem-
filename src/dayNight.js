// Capsule Coliseum — day and night in the open-air cities (v2.180, Justin: "we should have a day and night"). Pure data + maths, no DOM.
// One clock for the whole Story world (exploreSave `hour`). It runs while you walk, and every fight or trip takes time too.
// Only light, sky and lamp strength change, nothing is rebuilt, so it costs nothing per frame. Story missions, rooms and the
// Black Market (no sky down there) keep the light their scene was made for.
//
// A NEW CITY: one line in SKIES under its look's name (zone.theme). `base` says which time the look in LOOKS is (none = all three are here).
// Houses that were drawn for daylight: put extra lit windows into a mesh of their own and return it as `evening` (squareLook.js).
// People who are only out by day or by night: `hours: 'day' | 'night'` on the NPC. Other words after dark: `night: [lines]`.
export const CLOCK = {
  perHour: 30,         // real seconds of walking per hour, so a whole day is 12 minutes
  fight: 1, trip: 1,   // hours a city fight / a trip to another city takes
  start: 16.5,         // a new game starts in the late afternoon: the first sunset comes soon
  dawn: [5.5, 7, 8.5], dusk: [17.5, 19, 20.5],   // [starts, colours at their fullest, over]
  noon: 13, midnight: 1
};
// clear = sky, hemi = [from above, from below, how much], amb / sun = [colour, how much], paint = the painted scenery and animals
// (1 = as drawn), lamp = glow of the lamps, lit = everything that shines by itself (windows, signs, fire).
// eve = the extra windows that light up after dark (city.evening), never in a scene with its own light.
const FULL = { paint: [1, 1, 1], lamp: 1, lit: 1, eve: 0 };
export const SKIES = {
  ashford: { base: 'night',
    day: { clear: 0x93a3b6, fog: 0x93a3b6, hemi: [0xe4ecf8, 0x958a84, 3.4], amb: [0xaab4c4, 1.3], sun: [0xfff0da, 3.0], paint: [2.2, 2.1, 1.8], lamp: 0, lit: 0.55 },
    dusk: { clear: 0x574a60, fog: 0x574a60, hemi: [0xccb4c8, 0x5c4a50, 2.0], amb: [0x7c687c, 0.8], sun: [0xffa268, 2.4], paint: [1.25, 1.04, 1.02], lamp: 0.7, lit: 0.95 } },
  khemet: { base: 'dusk', lamp: 0.8,
    day: { clear: 0xd9bf94, fog: 0xd9bf94, hemi: [0xfff2d8, 0x9a7a58, 1.6], amb: [0xa08a70, 0.6], sun: [0xfff0d0, 2.1], paint: [1.1, 1.12, 1.12], lamp: 0.1, lit: 0.9 },
    night: { clear: 0x0d1022, fog: 0x141830, hemi: [0x7486c4, 0x2c2230, 1.05], amb: [0x343a60, 0.6], sun: [0xa4b8f4, 0.95], paint: [0.42, 0.48, 0.78], lamp: 1, lit: 1 } },
  therma: { base: 'night',
    day: { clear: 0x8492a4, fog: 0x8492a4, hemi: [0xdce6f4, 0x908a86, 3.6], amb: [0xa0acbc, 1.4], sun: [0xf6f2ea, 2.8], paint: [4.2, 4, 3.4], lamp: 0, lit: 0.62 },
    dusk: { clear: 0x4c4058, fog: 0x4c4058, hemi: [0xc8aec8, 0x544658, 2.0], amb: [0x74647e, 0.8], sun: [0xff9c74, 2.2], paint: [1.22, 1.02, 1.05], lamp: 0.75, lit: 1 } },
  south: {
    day: { clear: 0x7c7a74, fog: 0x7c7a74, hemi: [0xd8dcdc, 0x8a7c70, 3.1], amb: [0xa09a92, 1.2], sun: [0xf4e6cc, 2.6], paint: [3.6, 3.6, 3.5], lamp: 0.1, lit: 0.7 },   // smoke in front of the sun
    dusk: { clear: 0x3a2a24, fog: 0x42302a, hemi: [0xc49a84, 0x2e2220, 1.15], amb: [0x5a443e, 0.6], sun: [0xff9250, 1.35], paint: [0.98, 0.76, 0.66], lamp: 0.85, lit: 0.95 },
    night: { clear: 0x0d1016, fog: 0x12161f, hemi: [0x6c7eac, 0x201a16, 1.25], amb: [0x2c3450, 0.7], sun: [0x8a9cd4, 0.7], paint: [0.42, 0.48, 0.66], lamp: 1, lit: 1 } },
  square: { base: 'day', lamp: 0.2, lit: 0.85,
    dusk: { clear: 0x7a5058, fog: 0x7a5660, hemi: [0xe0b0a8, 0x6a4c4c, 1.3], amb: [0x8a6a78, 0.65], sun: [0xff8e58, 1.5], paint: [0.95, 0.76, 0.74], lamp: 0.8, lit: 0.95 },
    night: { clear: 0x141a2e, fog: 0x1c2238, hemi: [0x8094cc, 0x322a34, 1.05], amb: [0x3a4268, 0.65], sun: [0xa8bcf4, 0.85], paint: [0.46, 0.52, 0.78], lamp: 1, lit: 1 } },
  tollbridge: { base: 'day', lamp: 0.2, lit: 0.85,
    dusk: { clear: 0x7c5650, fog: 0x7c5a54, hemi: [0xe0b49c, 0x54443c, 1.35], amb: [0x86685e, 0.7], sun: [0xff9054, 1.55], paint: [0.94, 0.76, 0.7], lamp: 0.8, lit: 0.95 },
    night: { clear: 0x0d1220, fog: 0x0f1524, hemi: [0x8a9cc8, 0x2a2c24, 1.05], amb: [0x4c5470, 0.75], sun: [0xa8bcec, 0.85], paint: [0.46, 0.52, 0.76], lamp: 1, lit: 1 } },
  outskirts: { base: 'night',
    day: { clear: 0x8f9aa4, fog: 0x8f9aa4, hemi: [0xe4eaf0, 0x8c8278, 3.2], amb: [0xa4acb4, 1.3], sun: [0xfff0d8, 2.8], paint: [3.6, 3.5, 3], lamp: 0, lit: 0.58 },
    dusk: { clear: 0x54464e, fog: 0x54464e, hemi: [0xd0b4b4, 0x584844, 1.95], amb: [0x7c686a, 0.8], sun: [0xffa066, 2.3], paint: [1.24, 1.04, 0.98], lamp: 0.7, lit: 0.95 } }
};
// Battle maps that go dark when a city fight happens at night (Azurea is a night map already).
export const DARK_MAPS = ['ashford', 'khemet', 'south', 'square', 'tollbridge', 'outskirts'];
export const MODES = ['moves', 'day', 'night'];

export const wrap = (h) => ((h % 24) + 24) % 24;
const ramp = (h, [a, m, b]) => (h <= a ? [1, 0, 0] : h < m ? [1 - (h - a) / (m - a), (h - a) / (m - a), 0] : h < b ? [0, 1 - (h - m) / (b - m), (h - m) / (b - m)] : [0, 0, 1]);
// How much of each look an hour is made of; the three always add up to 1.
export function shares(hour) {
  const h = wrap(hour), am = h < 13, [from, mid, to] = ramp(h, am ? CLOCK.dawn : CLOCK.dusk);
  return am ? { night: from, dusk: mid, day: to } : { day: from, dusk: mid, night: to };
}
// After dark = the lamps are lit: people go home, others come out, fights are fought in the dark.
export const isNight = (hour) => shares(hour).night >= 0.5;
export const phaseName = (hour) => { const s = shares(hour); return s.night >= 0.6 ? 'NIGHT' : s.day >= 0.6 ? 'DAY' : wrap(hour) < 13 ? 'SUNRISE' : 'SUNSET'; };
export const hourFor = (mode, hour) => (mode === 'day' ? CLOCK.noon : mode === 'night' ? CLOCK.midnight : hour);
export const isOut = (npc, night) => !npc.hours || (npc.hours === 'night') === !!night;

const part = (c, s) => (c >> s) & 255;
const hex = (list) => { const m = (s) => Math.round(list.reduce((n, [c, k]) => n + part(c, s) * k, 0)); return (m(16) << 16) | (m(8) << 8) | m(0); };
const num = (list) => list.reduce((n, [v, k]) => n + v * k, 0);
// The light of a place as it was built (also what missions and rooms get).
export const plainSky = (look) => ({ ...FULL, clear: look.clear, fog: look.fog, hemi: look.hemi, amb: look.amb, sun: look.sun });
export function skyAt(look, theme, hour) {
  const S = SKIES[theme], own = plainSky(look); if (!S) return own;
  const w = shares(hour), at = (k) => (k === S.base ? { ...own, lamp: S.lamp === undefined ? 1 : S.lamp, lit: S.lit === undefined ? 1 : S.lit } : S[k]);
  const list = ['day', 'dusk', 'night'].filter((k) => w[k] > 0).map((k) => [at(k), w[k]]), of = (f) => list.map(([s, k]) => [f(s), k]);
  return {
    clear: hex(of((s) => s.clear)), fog: hex(of((s) => s.fog)),
    hemi: [hex(of((s) => s.hemi[0])), hex(of((s) => s.hemi[1])), num(of((s) => s.hemi[2]))],
    amb: [hex(of((s) => s.amb[0])), num(of((s) => s.amb[1]))], sun: [hex(of((s) => s.sun[0])), num(of((s) => s.sun[1]))],
    paint: [0, 1, 2].map((i) => num(of((s) => s.paint[i]))), lamp: num(of((s) => s.lamp)), lit: num(of((s) => s.lit)), eve: Math.min(1, w.night + w.dusk * 0.7)
  };
}
