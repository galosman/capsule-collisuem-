// Recolours (v2.62): cosmetic colour swaps earned by levelling a commander (progress.js). Pure data + maths, no DOM.
//
// A recolour is up to 2 rules. Each rule picks pixels by hue / saturation / brightness and repaints them, so skin, gold
// and glows can stay as drawn. The same maths runs in the sprite shader (SKIN_GLSL, so every pose and loop frame is
// recoloured for free) and here in JS (menu thumbnails, 3D pieces without a sprite).
//   from: { h: [centre, half-width] in degrees (leave out = any hue), s: [min, max], v: [min, max] }   (0..1, sRGB)
//   to:   { h: degrees, s: saturation 0..1, vk: brightness x, va: brightness + }
// Adding one: an entry here keyed by the unit type or commander id, then point a reward at it in progress.js.
export const SKINS = {
  orphan: { name: 'Crimson Coat', rules: [{ from: { v: [0, 0.5], s: [0, 1] }, to: { h: 352, s: 0.62, vk: 1.25, va: 0.02 } }] },
  cleo: { name: 'Obsidian Queen', rules: [{ from: { s: [0, 0.3], v: [0.42, 1] }, to: { h: 262, s: 0.42, vk: 0.42, va: 0 } }] },
  phattra: { name: 'Violet Vessel', rules: [{ from: { h: [165, 45], s: [0.2, 1], v: [0, 1] }, to: { h: 280, s: 0.62, vk: 1.15, va: 0.02 } }] },
  therma: { name: 'Plum Suit', rules: [{ from: { h: [222, 26], s: [0.2, 1], v: [0, 0.62] }, to: { h: 312, s: 0.52, vk: 1.95, va: 0.01 } }] },
  // v2.102 a second recolour for the same character: the key is '<id>:<look>', `of` says whose it is. Only one is worn at a time.
  'therma:blue': { name: 'Blue Suit', of: 'therma', rules: [{ from: { h: [222, 26], s: [0.2, 1], v: [0, 0.62] }, to: { h: 217, s: 0.6, vk: 2.05, va: 0 } }, { from: { h: [292, 42], s: [0.06, 0.4], v: [0, 0.62] }, to: { h: 21, s: 0.5, vk: 1.98, va: 0 } }] },
  kael: { name: 'Crimson Arbiter', rules: [{ from: { s: [0, 0.4], v: [0, 0.6] }, to: { h: 356, s: 0.6, vk: 1.25, va: 0.02 } }] },
  seraphina: { name: 'Violet Sentinel', rules: [{ from: { h: [355, 14], s: [0.5, 1], v: [0, 1] }, to: { h: 275, s: 0.6, vk: 0.95, va: 0.02 } }] },
  kira: { name: 'Crimson Fatigues', rules: [{ from: { s: [0, 0.36], v: [0, 0.62] }, to: { h: 354, s: 0.55, vk: 1.15, va: 0.02 } }] },
  horusBlade: { name: 'Crimson Falcon', rules: [{ from: { h: [155, 45], s: [0.2, 1], v: [0, 1] }, to: { h: 356, s: 0.75, vk: 1.1, va: 0.03 } }] },
  veiledSpy: { name: 'Emerald Veil', rules: [{ from: { s: [0, 0.5], v: [0, 0.5] }, to: { h: 158, s: 0.45, vk: 1.12, va: 0.02 } }] },
  // v2.64 not a reward: how the penalty's shades look (storyUnits.js `skin`).
  crimsonShade: { name: 'The Penalty', rules: [{ from: { s: [0, 1], v: [0, 1] }, to: { h: 354, s: 0.85, vk: 1.5, va: 0.06 } }] },
  // The harbor's collectors: townspeople in the Quota's dark red (storyUnits.js `skin`).
  dutyHauler: { name: 'Quota Red', rules: [{ from: { h: [40, 22], s: [0.08, 0.36], v: [0.5, 1] }, to: { h: 356, s: 0.62, vk: 0.68, va: 0 } }] },
  dutyWatch: { name: 'Quota Red', rules: [{ from: { h: [224, 34], s: [0.2, 1], v: [0, 0.75] }, to: { h: 354, s: 0.68, vk: 1.15, va: 0.02 } }] },
  dutyClerk: { name: 'Quota Red', rules: [{ from: { h: [28, 22], s: [0.3, 0.8], v: [0.12, 0.52] }, to: { h: 354, s: 0.6, vk: 1.1, va: 0.02 } }] },
  // v2.70 an outfit: `art` = another sprite set (manifest id) worn instead of the usual one. The rules only stand in where
  // that art isn't there (Classic 3D). It opens together with the capsule itself (profile.js skinOpen), no level needed.
  kaelYoung: { name: 'Torn Clothes', art: 'kaelTorn', rules: [{ from: { h: [218, 32], s: [0.16, 1], v: [0, 0.7] }, to: { h: 40, s: 0.07, vk: 1, va: 0 } }] },
  // v2.67 story extras that share one drawing (id = 'npc:' + the art id): only the coat changes.
  'npc:kidPip': { name: 'Rust', rules: [{ from: { h: [0, 360], s: [0, 0.12], v: [0.17, 0.55] }, to: { h: 18, s: 0.55, vk: 1.25, va: 0.03 } }] },
  'npc:kidWren': { name: 'Moss', rules: [{ from: { h: [0, 360], s: [0, 0.12], v: [0.17, 0.55] }, to: { h: 110, s: 0.38, vk: 1.15, va: 0.02 } }] },
  'npc:kidMoss': { name: 'Plum', rules: [{ from: { h: [0, 360], s: [0, 0.12], v: [0.17, 0.55] }, to: { h: 315, s: 0.4, vk: 1.15, va: 0.02 } }] },
  'npc:kidFinch': { name: 'Ochre', rules: [{ from: { h: [0, 360], s: [0, 0.12], v: [0.17, 0.55] }, to: { h: 44, s: 0.6, vk: 1.3, va: 0.03 } }] },
  // v2.136 The Square: people from other places in brighter clothes, and the toll men in theirs.
  'npc:sqNews': { name: 'Russet', rules: [{ from: { h: [28, 22], s: [0.3, 0.8], v: [0.12, 0.52] }, to: { h: 24, s: 0.55, vk: 1.35, va: 0.02 } }] },
  'npc:sqErrand': { name: 'Teal', rules: [{ from: { h: [0, 360], s: [0, 0.12], v: [0.17, 0.55] }, to: { h: 178, s: 0.5, vk: 1.3, va: 0.03 } }] },
  'npc:sqLamp': { name: 'Olive', rules: [{ from: { h: [224, 34], s: [0.2, 1], v: [0, 0.75] }, to: { h: 88, s: 0.36, vk: 1.3, va: 0.03 } }] },
  // v2.179 The Outskirts and its bar: Justin's market and slum people in other coats, until this town has its own sheet.
  'npc:outBruiser': { name: 'Oxblood', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 356, s: 0.31, vk: 1.15, va: 0.02 } }] },
  'npc:outTout': { name: 'Petrol', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 192, s: 0.31, vk: 1.15, va: 0.02 } }] },
  'npc:outLookout': { name: 'Slate', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 222, s: 0.2, vk: 1.15, va: 0.02 } }] },
  'npc:outScrapper': { name: 'Rust', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 14, s: 0.34, vk: 1.15, va: 0.02 } }] },
  'npc:outWelder': { name: 'Olive', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 74, s: 0.25, vk: 1.15, va: 0.02 } }] },
  'npc:outRunner': { name: 'Copper', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 20, s: 0.37, vk: 1.15, va: 0.02 } }] },
  'npc:outOldMan': { name: 'Grey Blue', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 208, s: 0.16, vk: 1.15, va: 0.02 } }] },
  'npc:outMother': { name: 'Plum', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 312, s: 0.21, vk: 1.15, va: 0.02 } }] },
  'npc:outGuard': { name: 'Gate Blue', rules: [{ from: { h: [224, 40], s: [0.04, 1], v: [0, 0.6] }, to: { h: 200, s: 0.31, vk: 1.3, va: 0.03 } }] },
  'npc:outSpark': { name: 'Ochre', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 42, s: 0.38, vk: 1.4, va: 0.03 } }] },
  'npc:outCook': { name: 'Brick', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 8, s: 0.26, vk: 1.15, va: 0.02 } }] },
  'npc:outRadio': { name: 'Pine', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 158, s: 0.22, vk: 1.15, va: 0.02 } }] },
  'npc:outLute': { name: 'Indigo', rules: [{ from: { h: [12, 10], s: [0.45, 1], v: [0.1, 0.75] }, to: { h: 236, s: 0.26, vk: 1, va: 0 } }] },
  'npc:outWalker': { name: 'Steel', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 214, s: 0.19, vk: 1.3, va: 0.02 } }] },
  'npc:outBarkeep': { name: 'Bottle Green', rules: [{ from: { h: [32, 16], s: [0.2, 0.75], v: [0.05, 0.44] }, to: { h: 152, s: 0.22, vk: 0.72, va: 0 } }] },
  'npc:outLou': { name: 'Wine', rules: [{ from: { h: [224, 40], s: [0.04, 1], v: [0, 0.6] }, to: { h: 350, s: 0.31, vk: 1.3, va: 0.03 } }] },
  'npc:outPatronA': { name: 'Violet', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 268, s: 0.2, vk: 1.15, va: 0.02 } }] },
  'npc:outPatronB': { name: 'Teal', rules: [{ from: { h: [32, 24], s: [0.1, 0.62], v: [0.05, 0.33] }, to: { h: 178, s: 0.25, vk: 1.25, va: 0.02 } }] },
  // v2.208 Valen's two dead allies, stand-ins until they have their own art (valenFight.js).
  'npc:undeadCassius': { name: 'Grave', rules: [{ from: { s: [0, 1], v: [0, 1] }, to: { h: 178, s: 0.34, vk: 0.8, va: 0.03 } }] },
  'npc:undeadMaiden': { name: 'Grave', rules: [{ from: { s: [0, 1], v: [0, 1] }, to: { h: 186, s: 0.3, vk: 1.05, va: 0.05 } }] },
  enforcerRecruit: { name: 'Crimson Recruit', rules: [{ from: { h: [222, 30], s: [0.35, 1], v: [0, 0.7] }, to: { h: 354, s: 0.7, vk: 1.1, va: 0.02 } }] }
};
export const skinOf = (id) => SKINS[id] || null;
export const skinUnit = (id) => (SKINS[id] && SKINS[id].of) || id;   // whose recolour it is
const LOOKS = {}; for (const id of Object.keys(SKINS)) (LOOKS[skinUnit(id)] ||= []).push(id);
export const looksOf = (unit) => LOOKS[unit] || [];   // every recolour made for a unit
export const isOutfit = (id) => !!(SKINS[id] && SKINS[id].art);

const EDGE = { h: 12, s: 0.06, v: 0.06 };   // soft borders, so shading never shows a hard seam
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ramp = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

// A rule as three vec4s: (hue centre, hue half-width, sat min, sat max) (val min, val max, to hue, to sat) (val x, val +, 0, 0)
export function skinUniforms(skin) {
  const out = [];
  for (let i = 0; i < 2; i++) {
    const r = skin && skin.rules[i];
    if (!r) { out.push([0, -1, 0, 0], [0, 0, 0, 0], [1, 0, 0, 0]); continue; }
    const f = r.from, h = f.h || [0, 360], s = f.s || [0, 1], v = f.v || [0, 1];
    // a limit at the very end of the scale is open (no soft border there)
    out.push([h[0], h[1], s[0] <= 0 ? -1 : s[0], s[1] >= 1 ? 2 : s[1]], [v[0] <= 0 ? -1 : v[0], v[1] >= 1 ? 2 : v[1], r.to.h, r.to.s], [r.to.vk, r.to.va, 0, 0]);
  }
  return out;
}

function toHsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d > 1e-5) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, mx > 1e-5 ? d / mx : 0, mx];
}
function toRgb(h, s, v) {
  const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * clamp01(Math.min(k, 4 - k)); };
  return [f(5), f(3), f(1)];
}
// sRGB 0..1 in, sRGB 0..1 out.
export function recolor(U, r, g, b) {
  const [h, s, v] = toHsv(r, g, b), out = [r, g, b];
  for (let i = 0; i < 6; i += 3) {
    const A = U[i], B = U[i + 1], C = U[i + 2];
    if (A[1] < 0) continue;
    const dh = Math.abs(((h - A[0] + 540) % 360) - 180);
    const w = ramp((A[1] - dh) / EDGE.h + 1) * ramp((s - A[2]) / EDGE.s) * ramp((A[3] - s) / EDGE.s) * ramp((v - B[0]) / EDGE.v) * ramp((B[1] - v) / EDGE.v);
    if (w <= 0) continue;
    const c = toRgb(B[2], B[3], clamp01(v * C[0] + C[1]));
    for (let k = 0; k < 3; k++) out[k] += (c[k] - out[k]) * w;
  }
  return out;
}
// Repaints canvas ImageData in place.
export function recolorImage(img, skin) {
  const U = skinUniforms(skin), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const c = recolor(U, d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
    d[i] = c[0] * 255; d[i + 1] = c[1] * 255; d[i + 2] = c[2] * 255;
  }
  return img;
}

// The same maths for the sprite shader. diffuseColor is linear there, so it goes to sRGB and back.
export const SKIN_GLSL = `
uniform vec4 uSkin[6];
vec3 skinHsv(vec3 c){ float mx=max(c.r,max(c.g,c.b)), mn=min(c.r,min(c.g,c.b)), d=mx-mn, h=0.0;
  if(d>1e-5) h = mx==c.r ? mod((c.g-c.b)/d+6.0,6.0) : mx==c.g ? (c.b-c.r)/d+2.0 : (c.r-c.g)/d+4.0;
  return vec3(h*60.0, mx>1e-5 ? d/mx : 0.0, mx); }
vec3 skinRgb(vec3 c){ vec3 k=mod(vec3(5.0,3.0,1.0)+c.x/60.0,6.0); return c.z-c.z*c.y*clamp(min(k,4.0-k),0.0,1.0); }
vec3 skinPaint(vec3 lin){
  if(uSkin[0].y<0.0 && uSkin[3].y<0.0) return lin;
  vec3 c=mix(lin*12.92, 1.055*pow(max(lin,vec3(1e-5)),vec3(1.0/2.4))-0.055, step(vec3(0.0031308),lin)), q=skinHsv(c), o=c;
  for(int i=0;i<2;i++){ vec4 A=uSkin[i*3], B=uSkin[i*3+1], C=uSkin[i*3+2];
    if(A.y<0.0) continue;
    float dh=abs(mod(q.x-A.x+540.0,360.0)-180.0);
    float w=smoothstep(0.0,1.0,(A.y-dh)/${EDGE.h.toFixed(1)}+1.0)*smoothstep(0.0,1.0,(q.y-A.z)/${EDGE.s})*smoothstep(0.0,1.0,(A.w-q.y)/${EDGE.s})*smoothstep(0.0,1.0,(q.z-B.x)/${EDGE.v})*smoothstep(0.0,1.0,(B.y-q.z)/${EDGE.v});
    o=mix(o, skinRgb(vec3(B.z,B.w,clamp(q.z*C.x+C.y,0.0,1.0))), w); }
  return mix(o/12.92, pow((max(o,vec3(0.0))+0.055)/1.055,vec3(2.4)), step(vec3(0.04045),o));
}
`;
