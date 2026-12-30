// Capsule Coliseum v2.39 — Sumi-e / ink-wash HD-2D unit billboards.
//
// Every unit is a UnitBillboard: a vertical camera-facing sprite plane (turns only around Y, so it never tilts in the
// tactical or shoulder camera), standing on an emissive 3D team ring (indigo = yours, vermilion = enemy), with a soft
// ink contact shadow under it. main.js turns the plane to the camera each frame (`faceCamera`) and flips it left/right
// from the unit's facing, and drives the three animation states (idle breathing, attack lunge + smear, hit flash).
//
// ART: hand-inked sprites go in assets/sprites/<id>/ (id = monster type, commander id or rival id) as
//   idle.png + attack.png + hit.png   (list the id in SPRITE_ART below as { frames: true }; add back.png + back: true
//   for a back view, used when a shoulder camera looks at the piece from behind)
//   or sheet.png with 3 equal columns idle | attack | hit   ({ sheet: true })
// Draw the unit facing RIGHT, feet on the bottom edge, transparent background. Optional { h: 1.6 } = height in tiles
// (default: the height of the procedural sprite). Until a file is listed here, the procedural fallback is used: the
// unit's 3D model is rendered once into a small render target and traced into an ink drawing (brush outline, ink-wash
// tones, inner ink lines, paper grain). No image downloads, so nothing can 404.
import { gameNow } from './pace.js';
import * as THREE from '../vendor/three.module.min.js';
import { INK } from './artStyle.js';
import { inkImage } from './inkTouched.js';
import { SKIN_GLSL, skinUniforms, recolorImage } from './skins.js';

export const SPRITE_ART = {
  // flameDragon: { sheet: true },
  // ironKnight: { frames: true, h: 1.5 },
};

// v2.45 (Justin's spec): the simplest way to give a unit real 2D art is ONE transparent PNG,
// assets/sprites/<unitId>.png (facing right, feet on the bottom edge), plus its id in assets/sprites/manifest.json:
//   ["flameDragon", "ironKnight"]   or   {"flameDragon": {"h": 1.8}}   (h = height in world units, default 1.6)
// Units with a sprite stand as camera-facing billboards on their glowing team ring; every other unit keeps its
// 3D piece. The manifest is read once at load (one request, so missing art never shows as 404s) and the listed
// PNGs are preloaded with crisp nearest filtering.
const FLAT_IMG = {}, FRAME_IMG = {}, LOOP_IMG = {};
export const hasFrame = (id, n) => !!(FRAME_IMG[id] && FRAME_IMG[id][n]);
// v2.56 background loading: the game only waits for the manifest + each id's main <id>.png (that decides sprite vs 3D
// piece). Pose frames and loops then stream in behind the menu, a few at a time; an id that gets drawn (inkSprite) jumps
// the queue. Until a pose arrives the piece just shows its main picture; a loop only plays once ALL its frames are in.
const ALIAS = {};            // alias id -> source id ("as")
const LIVE = {};             // source id -> sprite cache entries to fill as frames arrive
const PEND = new Map();      // source id -> [file, slot] jobs still to fetch (Map keeps the queue order)
let busyLoads = 0, front = [];   // front: ids drawn on screen, newest first
const MAX_LOADS = 4;
export const spriteLoadsLeft = () => { let n = busyLoads; for (const j of PEND.values()) n += j.length; return n; };
function nextJob() {
  // most recently promoted id first, then manifest order
  for (const id of [...front, ...PEND.keys()]) { const j = PEND.get(id); if (j && j.length) return [id, j.shift()]; }
  return null;
}
function pump() {
  while (busyLoads < MAX_LOADS) {
    const nj = nextJob(); if (!nj) return;
    const [id, [file, slot]] = nj; busyLoads++;
    const f = new Image();
    const fin = (ok) => { busyLoads--; gotFrame(id, slot, ok ? f : false); pump(); };
    f.onload = () => fin(true); f.onerror = () => fin(false);
    f.src = 'assets/sprites/' + id + '/' + file + '.png';
  }
}
function gotFrame(id, slot, f) {
  const a = SPRITE_ART[id]; if (!a) return;
  if (typeof slot === 'string') {
    if (!f) return;   // a pose that failed to load: the main picture stands in
    FRAME_IMG[id][slot] = f;
    for (const e of LIVE[id] || []) e.frames[slot] = texOf(f, a.pixel);
  } else {
    const l = LOOP_IMG[id][slot[0]]; l.imgs[slot[1]] = f;   // false = failed, skipped
    if (l.imgs.every((x) => x !== null)) for (const e of LIVE[id] || []) addLoop(e, slot[0], l, a.pixel);
  }
}
function addLoop(e, n, l, pixel) { const ok = l.imgs.filter(Boolean); if (!e.loops[n] && ok.length > 1) e.loops[n] = { fps: l.fps, once: l.once, hit: l.hit, tex: inOrder(ok.map((f) => texOf(f, pixel)), l.i) }; reuseLoops(e, n); }
const inOrder = (tex, i) => (i ? i.map((k) => tex[k]).filter(Boolean) : tex);   // v2.174 "i": [0, 1, 2, 1] = a drawing that comes back in a loop is one file
// v2.71 "reuse": {"warn": {"from": "ult", "i": [1, 2, 2, 1], "fps": 5}} = a state made of frames another loop already
// loaded (no extra files or textures). One frame = a pose.
function reuseLoops(e, src) {
  const made = e.loops[src]; if (!made) return;
  for (const [n, r] of Object.entries(e.reuse || {})) {
    if (!r || r.from !== src || e.loops[n] || !/^[a-z]+$/.test(n)) continue;
    const tex = (r.i || []).map((i) => made.tex[i]).filter(Boolean);
    if (tex.length) e.loops[n] = { fps: Math.min(30, Math.max(1, +r.fps || 8)), once: !!r.once, hit: +r.hit || 0, tex };
  }
}
export async function loadSpriteManifest() {
  let list = null;
  try {
    const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tm = setTimeout(() => ctl && ctl.abort(), 2500);
    const r = await fetch('assets/sprites/manifest.json', { cache: 'no-cache', signal: ctl && ctl.signal });
    clearTimeout(tm);
    if (r.ok) list = await r.json();
  } catch (e) { list = null; }
  if (!list) return;
  const entries = Array.isArray(list) ? list.map((id) => [id, {}]) : Object.entries(list);
  await Promise.all(entries.filter(([, o]) => !(o && o.lazy)).map(loadEntry));
  LAZY.push(...entries.filter(([, o]) => o && o.lazy));
  // v2.55 "as": another id's art (e.g. the boss Mayor Therma uses Therma's sprite)
  ENTRIES = entries; aliases();
  setTimeout(pump, 0);   // frames stream in after the game has started
}
let ENTRIES = [];
function aliases() {
  for (const [id, o] of ENTRIES) {
    const src = o && o.as;
    if (typeof src !== 'string' || !SPRITE_ART[src]) continue;
    ALIAS[id] = src; { const a = SPRITE_ART[src], k = +o.scale; SPRITE_ART[id] = k ? { ...a, h: a.h * k, y0: a.y0 * k } : a; }   // v2.233 "scale" next to "as": the same drawings, another size
    FLAT_IMG[id] = FLAT_IMG[src];
    if (FRAME_IMG[src]) FRAME_IMG[id] = FRAME_IMG[src];
    if (LOOP_IMG[src]) LOOP_IMG[id] = LOOP_IMG[src];
  }
}
// v2.64 "lazy": true = story characters, loaded when a mission opens (loadLazySprites) instead of at startup.
const LAZY = [];
let lazyP = null;
const lazyOne = {};          // id -> its load, so an entry never loads twice
const loadOnce = (en) => lazyOne[en[0]] || (lazyOne[en[0]] = loadEntry(en));
export function loadLazySprites() {
  if (!lazyP) lazyP = Promise.all(LAZY.map(loadOnce)).then(() => { aliases(); setTimeout(pump, 0); });   // an alias of lazy art resolves now
  return lazyP;
}
// v2.70: only these ids (a capsule you own whose art is lazy, an outfit you wear).
export function loadLazyArt(ids) {
  const want = new Set(ids); for (const [id, o] of ENTRIES) if (want.has(id) && o && o.as) want.add(o.as);   // an alias brings the drawing it borrows
  return Promise.all(LAZY.filter(([id]) => want.has(id)).map(loadOnce)).then(() => { aliases(); setTimeout(pump, 0); });
}
// v2.70 an outfit (skins.js `art`) is drawn from its own sprite set, so it needs no repainting on top.
const outfitArt = (skin) => (skin && skin.art && hasSpriteArt(skin.art) ? skin.art : null);
function loadEntry([id, o]) {
  return new Promise((ok) => {
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]+$/.test(id) || (o && o.as)) return ok();
    const im = new Image(); const t = setTimeout(ok, 4000);
    im.onload = () => {
      clearTimeout(t); FLAT_IMG[id] = im; SPRITE_ART[id] = { flat: true, pixel: (o && o.smooth) ? false : true, h: ((o && o.h) || 1.6) * ((o && +o.scale) || 1), y0: ((o && +o.y0) || 0) * ((o && +o.scale) || 1), flip: !!(o && o.flip), reuse: (o && o.reuse) || null, wade: (o && +o.wade) || 0, deep: (o && o.deep) || null };   // y0 < 0: room under the feet for ground effects
      // v2.50.1 pose frames: "frames": ["attack", "hit", ...] = assets/sprites/<id>/<name>.png, drawn on the same canvas
      // as <id>.png (feet on the same line), swapped in by bb.setFrame. A frame that fails to load falls back to idle.
      const names = (o && Array.isArray(o.frames) ? o.frames : []).filter((n) => /^[a-z]+$/.test(n));
      // v2.51 frame loops: "loops": {"idle": {"n": 12, "fps": 8}} = assets/sprites/<id>/idle_00.png ... idle_11.png,
      // played on repeat while the billboard is in that state (same canvas as the other frames). Idle first.
      const loops = Object.entries((o && o.loops) || {}).filter(([n, l]) => /^[a-z]+$/.test(n) && l && +l.n > 1 && +l.n <= 48)
        .sort((x, y) => (x[0] === 'idle' ? -1 : 0) - (y[0] === 'idle' ? -1 : 0));
      const files = [];
      for (const [n, l] of loops) {
        LOOP_IMG[id] = LOOP_IMG[id] || {}; LOOP_IMG[id][n] = { fps: Math.min(30, Math.max(1, +l.fps || 8)), once: !!l.once, hit: +l.hit || 0, i: Array.isArray(l.i) ? l.i : null, imgs: new Array(+l.n).fill(null) };
        for (let i = 0; i < +l.n; i++) files.push([n + '_' + String(i).padStart(2, '0'), [n, i]]);
      }
      for (const n of names) files.push([n, n]);
      FRAME_IMG[id] = {};
      if (files.length) PEND.set(id, files);
      ok();
    };
    im.onerror = () => { clearTimeout(t); ok(); };   // listed but missing: that unit keeps its 3D piece
    im.src = 'assets/sprites/' + id + '.png';
  });
}
export const hasSpriteArt = (id) => !!SPRITE_ART[id];

let R = null, make3D = null, rivalCanvas = null;
export function initInkSprites({ renderer, createModel3D, rivalFullCanvas }) { R = renderer; make3D = createModel3D; rivalCanvas = rivalFullCanvas; }

const PPU = 170;
export const BASE_TOP = 0.1;           // the sprite's feet stand on the pedestal top
export const SPRITE_SCALE = 1.32;      // sprites read a little larger than the old 3D models                         // sprite pixels per world unit (a tile is 1.35 units)
const VIEW = -0.62, ELEV = 0.2;          // the 3/4 view the procedural sprite is drawn from (unit faces screen-right)
const cache = new Map();

/* ------------------------------ procedural ink drawing ------------------------------ */
function inkFilter(img, w, h, { tones = true, seed = 1 } = {}) {
  const d = img.data, N = w * h, A = new Uint8Array(N), L = new Float32Array(N);
  const pr = 241 / 255, pg = 232 / 255, pb = 214 / 255;   // paper
  for (let i = 0; i < N; i++) {
    const a = d[i * 4 + 3]; A[i] = a >= 110 ? 1 : 0;
    L[i] = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) / 255;
  }
  // inner ink lines: Sobel on luminance inside the silhouette
  const line = new Float32Array(N);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; if (!A[i]) continue;
    const gx = -L[i - w - 1] - 2 * L[i - 1] - L[i + w - 1] + L[i - w + 1] + 2 * L[i + 1] + L[i + w + 1];
    const gy = -L[i - w - 1] - 2 * L[i - w] - L[i - w + 1] + L[i + w - 1] + 2 * L[i + w] + L[i + w + 1];
    const m = Math.sqrt(gx * gx + gy * gy); line[i] = m > 0.42 ? Math.min(1, (m - 0.42) * 2.4) * 0.8 : 0;
  }
  // distance (chamfer 1 / 1.4) from each outside pixel to the silhouette, for the brush outline
  const D = new Float32Array(N);
  for (let i = 0; i < N; i++) D[i] = A[i] ? 0 : 99;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (!D[i]) continue; let v = D[i];
    if (x > 0) v = Math.min(v, D[i - 1] + 1); if (y > 0) { v = Math.min(v, D[i - w] + 1); if (x > 0) v = Math.min(v, D[i - w - 1] + 1.414); if (x < w - 1) v = Math.min(v, D[i - w + 1] + 1.414); }
    D[i] = v;
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x; if (!D[i]) continue; let v = D[i];
    if (x < w - 1) v = Math.min(v, D[i + 1] + 1); if (y < h - 1) { v = Math.min(v, D[i + w] + 1); if (x < w - 1) v = Math.min(v, D[i + w + 1] + 1.414); if (x > 0) v = Math.min(v, D[i + w - 1] + 1.414); }
    D[i] = v;
  }
  let s = seed * 9301 + 49297; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const ir = 27 / 255, ig = 24 / 255, ib = 20 / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, o = i * 4;
    // brush pressure: the outline swells and thins along the contour
    const r = 1.7 + 1.5 * (0.5 + 0.5 * Math.sin(x * 0.09 + y * 0.045 + Math.sin(y * 0.06 + seed) * 2.2));
    if (!A[i]) {
      const a = Math.max(0, Math.min(1, r - D[i] + 0.5));
      d[o] = 27; d[o + 1] = 24; d[o + 2] = 20; d[o + 3] = Math.round(a * 255); continue;
    }
    let cr = d[o] / 255, cg = d[o + 1] / 255, cb = d[o + 2] / 255;
    const edge = (x > 0 && !A[i - 1]) || (x < w - 1 && !A[i + 1]) || (y > 0 && !A[i - w]) || (y < h - 1 && !A[i + w]);
    if (tones) {
      const l = L[i];
      // ink-wash: softer saturation, tones gathered into a few washes, a little paper showing through
      cr = l + (cr - l) * 0.8; cg = l + (cg - l) * 0.8; cb = l + (cb - l) * 0.8;
      const q = l < 0.16 ? 0.2 : l < 0.36 ? 0.42 : l < 0.6 ? 0.7 : 0.95, t = (l * 0.4 + q * 0.6) / Math.max(0.05, l);
      cr = Math.min(1, cr * t); cg = Math.min(1, cg * t); cb = Math.min(1, cb * t);
      cr += (pr - cr) * 0.1; cg += (pg - cg) * 0.1; cb += (pb - cb) * 0.1;
      if (l < 0.14) { cr += (ir - cr) * 0.55; cg += (ig - cg) * 0.55; cb += (ib - cb) * 0.55; }
    }
    const k = edge ? 1 : line[i];
    cr += (ir - cr) * k; cg += (ig - cg) * k; cb += (ib - cb) * k;
    const gr = 0.95 + rnd() * 0.06;
    d[o] = Math.min(255, cr * gr * 255); d[o + 1] = Math.min(255, cg * gr * 255); d[o + 2] = Math.min(255, cb * gr * 255); d[o + 3] = 255;
  }
  return img;
}

// Renders the unit's 3D model once from the sprite view and traces it in ink. Returns { canvas, w, h, y0 } where
// w/h are world sizes and y0 is where the plane's bottom edge sits (slightly below the feet).
function procedural(type, team, cmd, rival, back = false) {
  let src = null;
  try { src = rival && rivalCanvas && !back ? rivalCanvas(rival, 6) : null; } catch (e) { src = null; }
  if (src) {   // ladder rivals already have hand-pixelled full-body art: outline it in ink, keep the pixels (photo bosses use their 3D model)
    const pad = 8, c = document.createElement('canvas');
    c.width = src.width + pad * 2; c.height = src.height + pad;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(src, pad, 0);
    const img = g.getImageData(0, 0, c.width, c.height); g.putImageData(inkFilter(img, c.width, c.height, { tones: false, seed: 7 }), 0, 0);
    const hh = 1.75; return { canvas: c, h: hh, w: hh * c.width / c.height, y0: 0.08, pixel: true };
  }
  const model = make3D(type, team, cmd, rival), u = model.userData;
  for (const k of ['base', 'rim', 'hit', 'aura', 'flash']) if (u[k]) u[k].visible = false;
  if (u.cmdAnim) u.cmdAnim(0.6, 0);
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xfff6ea, 0x8a8070, 2.3));
  const dl = new THREE.DirectionalLight(0xfff0dc, 2.6); dl.position.set(-3, 5, 4); sc.add(dl);
  sc.add(model); model.updateMatrixWorld(true);
  // the dark capsule sphere the old 3D pieces sat in: the team ring replaces it on a sprite
  const tb = new THREE.Box3();
  u.body.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.color || o.geometry.type !== 'SphereGeometry') return;
    o.geometry.computeBoundingBox(); tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    const c = o.material.color, lum = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
    if (lum < 0.12 && tb.max.y < 0.52 && Math.abs((tb.min.x + tb.max.x) / 2) < 0.08 && Math.abs((tb.min.z + tb.max.z) / 2) < 0.08) o.visible = false;
  });
  const box = new THREE.Box3();
  u.body.traverse((o) => { if (o.isMesh && o.visible && o.material && o.material.colorWrite !== false) { o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
  if (box.isEmpty()) box.set(new THREE.Vector3(-0.4, 0, -0.4), new THREE.Vector3(0.4, 1.2, 0.4));
  const az = back ? Math.PI - VIEW : VIEW, ctr = box.getCenter(new THREE.Vector3()), dir = new THREE.Vector3(Math.sin(az), Math.sin(ELEV), Math.cos(az)).normalize();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
  cam.position.copy(ctr).addScaledVector(dir, 12); cam.lookAt(ctr); cam.updateMatrixWorld(true);
  const inv = cam.matrixWorldInverse, p = new THREE.Vector3();
  let x0 = 1e9, x1 = -1e9, yb = 1e9, yt = -1e9;
  for (let i = 0; i < 8; i++) {
    p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(inv);
    x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); yb = Math.min(yb, p.y); yt = Math.max(yt, p.y);
  }
  const foot = p.set(ctr.x, 0, ctr.z).applyMatrix4(inv).y, m = 0.07;
  x0 -= m; x1 += m; yt += m; yb = Math.min(yb, foot) - m * 0.6;
  Object.assign(cam, { left: x0, right: x1, top: yt, bottom: yb }); cam.updateProjectionMatrix();
  const W = Math.max(16, Math.round((x1 - x0) * PPU)), H = Math.max(16, Math.round((yt - yb) * PPU)), W2 = W * 2, H2 = H * 2;
  const rt = new THREE.WebGLRenderTarget(W2, H2); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const prevClear = R.getClearAlpha(), prevCol = R.getClearColor(new THREE.Color()), prevShadow = R.shadowMap.enabled, prevTM = R.toneMapping, prevRT = R.getRenderTarget();
  R.shadowMap.enabled = false; R.toneMapping = THREE.NoToneMapping;
  R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(sc, cam);
  const px = new Uint8Array(W2 * H2 * 4); R.readRenderTargetPixels(rt, 0, 0, W2, H2, px);
  R.setRenderTarget(prevRT); R.shadowMap.enabled = prevShadow; R.toneMapping = prevTM; R.setClearColor(prevCol, prevClear);
  rt.dispose();
  sc.traverse((o) => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); });
  const big = document.createElement('canvas'); big.width = W2; big.height = H2;
  const bg = big.getContext('2d'), im = bg.createImageData(W2, H2);
  for (let y = 0; y < H2; y++) im.data.set(px.subarray((H2 - 1 - y) * W2 * 4, (H2 - y) * W2 * 4), y * W2 * 4);
  bg.putImageData(im, 0, 0);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, W, H);
  g.putImageData(inkFilter(g.getImageData(0, 0, W, H), W, H, { seed: type.length * 13 + (team === 'enemy' ? 5 : 0) }), 0, 0);
  // the plane is vertical, the view looks down a little: stretch back to the true height
  const k = SPRITE_SCALE / Math.cos(ELEV);
  return { canvas: c, w: (x1 - x0) * SPRITE_SCALE, h: (yt - yb) * k, y0: (yb - foot) * k };
}

function texOf(canvas, pixel) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace; t.userData.shared = true;
  if (pixel) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  else t.anisotropy = 2;
  return t;
}

// One entry per sprite id + team: { w, h, y0, frames: {idle, attack, hit} (textures), canvas, ready: Promise|null }
export function inkSprite(type, team = 'player', cmd = null, rival = null) {
  const id = rival || cmd || type, key = id + '|' + team;
  if (cache.has(key)) return cache.get(key);
  let e;
  const flat = SPRITE_ART[id] && SPRITE_ART[id].flat && FLAT_IMG[id];
  if (flat) {   // v2.45: one hand-drawn PNG for every state (the animations are tweens + the white flash)
    const im = FLAT_IMG[id], a = SPRITE_ART[id], h = a.h, t = texOf(im, a.pixel);
    const frames = { idle: t, attack: t, hit: t };
    for (const [n, f] of Object.entries(FRAME_IMG[id] || {})) frames[n] = texOf(f, a.pixel);
    const loops = {};   // v2.51: { state: { fps, tex: [..] } }; v2.56: a loop joins once all its frames have loaded
    e = { w: h * im.width / im.height, h, y0: a.y0 || 0, canvas: im, frames, loops, reuse: a.reuse, wade: a.wade || 0, deep: a.deep, listeners: [], pixel: a.pixel, back: null, flip: a.flip };
    for (const [n, l] of Object.entries(LOOP_IMG[id] || {})) if (l.imgs.every((x) => x !== null)) addLoop(e, n, l, a.pixel);
    const src = ALIAS[id] || id; (LIVE[src] = LIVE[src] || []).push(e);
    if (PEND.has(src)) { front = [src, ...front.filter((x) => x !== src)]; pump(); }
    cache.set(key, e); return e;
  }
  try {
    const p = procedural(type, team, cmd, rival), t = texOf(p.canvas, p.pixel);
    e = { w: p.w, h: p.h, y0: p.y0, canvas: p.canvas, frames: { idle: t, attack: t, hit: t }, listeners: [], src: [type, team, cmd, rival], pixel: !!p.pixel };
  } catch (err) {
    const c = document.createElement('canvas'); c.width = c.height = 4;
    const t = texOf(c); e = { w: 1, h: 1.2, y0: 0, canvas: c, frames: { idle: t, attack: t, hit: t }, listeners: [] };
  }
  cache.set(key, e);
  const art = SPRITE_ART[id];
  if (art) loadArt(id, art, e);
  return e;
}

// The back view (shoulder cameras look at a piece from behind): drawn lazily the first time it is needed.
export function backOf(e) {
  if (e.back !== undefined) return e.back;
  e.back = null;
  if (e.pixel || !e.src) return null;
  try { const p = procedural(...e.src, true); e.back = { w: p.w, h: p.h, y0: p.y0, tex: texOf(p.canvas) }; } catch (err) { e.back = null; }
  return e.back;
}

function loadImg(src) { return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; }); }
function loadArt(id, art, e) {
  const dir = 'assets/sprites/' + id + '/';
  const done = (imgs) => {
    const h = art.h || e.h, first = imgs[0], w = h * first.width / first.height;
    e.w = w; e.h = h; e.y0 = 0; e.back = imgs[3] ? { w: h * imgs[3].width / imgs[3].height, h, y0: 0, tex: texOf(imgs[3], art.pixel) } : null;
    const fr = {};
    ['idle', 'attack', 'hit'].forEach((k, i) => { fr[k] = texOf(imgs[i] || first, art.pixel); });
    e.frames = fr; e.canvas = imgs[0];
    for (const f of e.listeners) f(e);
  };
  if (art.sheet) {
    loadImg(dir + 'sheet.png').then((im) => {
      const cw = Math.floor(im.width / 3), out = [];
      for (let i = 0; i < 3; i++) { const c = document.createElement('canvas'); c.width = cw; c.height = im.height; c.getContext('2d').drawImage(im, i * cw, 0, cw, im.height, 0, 0, cw, im.height); out.push(c); }
      done(out);
    }).catch(() => {});
  } else Promise.all(['idle', 'attack', 'hit', 'back'].map((k) => (k === 'back' && !art.back ? Promise.resolve(null) : loadImg(dir + k + '.png').catch(() => null)))).then((imgs) => { if (imgs[0]) done(imgs); });
}

// A square portrait of the ink sprite (menus, TEAM strip, cut-ins), as a data URL.
export function inkThumb(type, team, N, cmd = null, skin = null, variant = '') {
  const fit = outfitArt(skin); if (fit) { type = fit; cmd = skin = null; }
  const e = inkSprite(type, team, cmd), src = e.canvas, c = document.createElement('canvas'); c.width = c.height = N;
  const wide = src.width > src.height * 1.4;   // v2.71 a canvas made wide by its sword swings: frame the figure in the middle, not the room around it
  const g = c.getContext('2d'), k = Math.min((N * 0.94) / src.height, wide ? 9 : (N * 0.94) / src.width), w = src.width * k, h = src.height * k;
  g.imageSmoothingQuality = 'high'; g.drawImage(src, (N - w) / 2, N - h - N * 0.02, w, h);
  if (skin) g.putImageData(recolorImage(g.getImageData(0, 0, N, N), skin), 0, 0);
  if (variant) g.putImageData(inkImage(g.getImageData(0, 0, N, N), variant), 0, 0);
  return c.toDataURL('image/png');
}

/* ------------------------------ billboard + base ------------------------------ */
const geoCache = new Map();
function planeGeo(e) {
  const k = e.w.toFixed(3) + '|' + e.h.toFixed(3) + '|' + e.y0.toFixed(3);
  if (!geoCache.has(k)) { const g = new THREE.PlaneGeometry(e.w, e.h); g.translate(0, e.h / 2 + e.y0, 0); g.userData.shared = true; geoCache.set(k, g); }
  return geoCache.get(k);
}
// Unlit sprite material with a white hit-flash uniform (shares one shader program across every unit).
// v2.62: plus the unit's recolour (skins.js), as uniforms, so every pose and loop frame is repainted on the GPU.
// v2.173 whoever stands in the water ("wade" in the manifest) is cut off at a waterline that laps up and down, with a foam edge.
const WADE_GLSL = `	if (uWade.x > 0.0) {
		float wl = uWade.x + 0.006 * sin(vMapUv.x * 21.0 + uWade.y * 2.3) + 0.004 * sin(vMapUv.x * 47.0 - uWade.y * 3.1), up = vMapUv.y - wl;
		if (up < 0.0) discard;
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.36, 0.42), 0.55 * (1.0 - smoothstep(0.0, 0.085, up)));
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.96, 0.97), 1.0 - smoothstep(0.007, 0.012, up));
	}`;
export function spriteMaterial(tex, skin = null) {
  const m = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, toneMapped: false });
  m.userData.flash = { value: 0 }; m.userData.wade = { value: new THREE.Vector2(0, 0) };   // wade: x = waterline (share of the picture under water, 0 = none), y = time m.userData.skin = skin ? skin.name : '';
  const uSkin = { value: skinUniforms(skin).map((a) => new THREE.Vector4(...a)) };
  m.onBeforeCompile = (s) => {
    s.uniforms.uFlash = m.userData.flash; s.uniforms.uWade = m.userData.wade; s.uniforms.uSkin = uSkin;
    s.fragmentShader = 'uniform float uFlash;\nuniform vec2 uWade;\n' + SKIN_GLSL + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n\tdiffuseColor.rgb = mix(skinPaint(diffuseColor.rgb), vec3(1.0), uFlash);\n' + WADE_GLSL);
  };
  m.customProgramCacheKey = () => 'inkSpriteWade';
  return m;
}

let shadowTex = null;
function inkShadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  // a soft ink blot with a few irregular lobes (wash, not a perfect disc)
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, r = 34 + (i % 3) * 6, x = 64 + Math.cos(a) * 7, y = 64 + Math.sin(a) * 5;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(20,16,12,.32)'); gr.addColorStop(0.6, 'rgba(20,16,12,.16)'); gr.addColorStop(1, 'rgba(20,16,12,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }
  shadowTex = new THREE.CanvasTexture(c); shadowTex.userData.shared = true; return shadowTex;
}
// v2.46 a hand-brushed ensō-style ring (white, tinted by the team colour): three loose passes with uneven width and a
// tapered dry-brush gap, so the glowing team ring reads as one stroke of ink rather than a perfect torus.
let brushTex = null;
function brushRingTexture() {
  if (brushTex) return brushTex;
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  let sd = 41; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  g.lineCap = 'round';
  const R = N * 0.4;
  for (const [w, a, off] of [[N * 0.07, 0.95, 0.15], [N * 0.04, 0.8, 0.9], [N * 0.022, 0.65, 2.1]]) {
    const span = Math.PI * 2 * (0.9 + rnd() * 0.06), steps = 64;
    for (let i = 0; i < steps; i++) {   // short segments: the width swells and tapers like a loaded brush
      const t0 = i / steps, t1 = (i + 1) / steps, th0 = off + span * t0, th1 = off + span * t1;
      const taper = Math.min(1, t0 * 6, (1 - t0) * 3.5), r = R + Math.sin(t0 * 9 + off) * N * 0.008;
      g.strokeStyle = `rgba(255,255,255,${a * (0.55 + 0.45 * taper)})`; g.lineWidth = Math.max(1, w * (0.35 + 0.65 * taper) * (0.85 + rnd() * 0.3));
      g.beginPath(); g.arc(N / 2, N / 2, r, th0, th1 + 0.01); g.stroke();
    }
  }
  for (let i = 0; i < 14; i++) {   // flecks thrown off the stroke
    const th = rnd() * 7, r = R + (rnd() - 0.5) * N * 0.1;
    g.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.4})`; g.beginPath(); g.arc(N / 2 + Math.cos(th) * r, N / 2 + Math.sin(th) * r, 1 + rnd() * 2.2, 0, 7); g.fill();
  }
  brushTex = new THREE.CanvasTexture(c); brushTex.colorSpace = THREE.SRGBColorSpace; brushTex.userData.shared = true; return brushTex;
}
const SH = { geo: null, mat: null, disc: null, discMat: null, ring: null, halo: null };
function sharedBase() {
  if (SH.geo) return SH;
  SH.geo = new THREE.PlaneGeometry(1, 1); SH.geo.rotateX(-Math.PI / 2); SH.geo.userData.shared = true;
  SH.mat = new THREE.MeshBasicMaterial({ map: inkShadowTexture(), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.9 }); SH.mat.userData.shared = true;
  SH.disc = new THREE.CylinderGeometry(0.4, 0.45, 0.07, 40); SH.disc.userData.shared = true;
  SH.discMat = new THREE.MeshStandardMaterial({ color: 0x5a5248, roughness: 0.7, metalness: 0.1 }); SH.discMat.userData.shared = true;
  SH.ring = new THREE.PlaneGeometry(1.12, 1.12); SH.ring.rotateX(-Math.PI / 2); SH.ring.userData.shared = true;   // brushed ring decal
  SH.halo = new THREE.RingGeometry(0.45, 0.66, 48); SH.halo.rotateX(-Math.PI / 2); SH.halo.userData.shared = true;
  return SH;
}
const ringMats = {};
function ringMat(team, kind) {
  const k = team + kind;
  if (!ringMats[k]) {
    const col = team === 'player' ? INK.ally : INK.enemy;
    ringMats[k] = kind === 'ring' ? new THREE.MeshBasicMaterial({ color: col, map: brushRingTexture(), transparent: true, depthWrite: false, toneMapped: false })
      : new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false });
    ringMats[k].userData.shared = true;
  }
  return ringMats[k];
}
// Emissive team ring on a dark lacquer pedestal; fp = footprint {cols, rows} for 2-tile units (an oval base).
export function buildTeamBase(team, fp = null, scale = 1) {
  const S = sharedBase(), g = new THREE.Group();
  const shadow = new THREE.Mesh(S.geo, S.mat); shadow.scale.set(1.55, 1, 1.25); shadow.position.y = 0.02; shadow.renderOrder = 1; g.add(shadow);
  const disc = new THREE.Mesh(S.disc, S.discMat); disc.position.y = 0.065; disc.receiveShadow = true; g.add(disc);
  const ring = new THREE.Mesh(S.ring, ringMat(team, 'ring')); ring.position.y = 0.106; ring.renderOrder = 2; g.add(ring);
  const halo = new THREE.Mesh(S.halo, ringMat(team, 'halo')); halo.position.y = 0.035; halo.renderOrder = 2; g.add(halo);
  if (fp) g.scale.set(fp.cols * 1.15, 1, fp.rows * 1.05);
  else g.scale.set(scale, 1, scale);
  return { group: g, ring, halo, shadow };
}

/* ------------------------------ the UnitBillboard ------------------------------ */
// body (the group main.js squashes, bobs and turns to the camera) > flip (mirrors left/right) > plane.
export function buildBillboard(type, team, cmd = null, rival = null, skin = null) {
  const fit = outfitArt(skin); if (fit) { type = fit; cmd = skin = null; }
  const e = inkSprite(type, team, cmd, rival);
  const body = new THREE.Group(), flip = new THREE.Group(); body.add(flip); flip.position.y = BASE_TOP;
  const mat = spriteMaterial(e.frames.idle, skin);
  const plane = new THREE.Mesh(planeGeo(e), mat); plane.renderOrder = 2; flip.add(plane);
  if (e.flip) plane.scale.x = -1;   // manifest "flip": art drawn facing left is mirrored to face right
  const bb = { body, flip, plane, mat, entry: e, state: 'idle', h: e.h, w: e.w, sign: 1, view: 'front' };
  // v2.71 forms (London Beak without his hat): in form "zerk" the state "walk" shows "zerkwalk"; a state the form has
  // no art for shows the form's own idle, never the normal look.
  const has0 = (k) => !!((e.loops && e.loops[k]) || (e.frames[k] && (k === 'idle' || e.frames[k] !== e.frames.idle)));
  const res = (k) => (!bb.form ? k : has0(bb.form + k) ? bb.form + k : has0(bb.form + 'idle') ? bb.form + 'idle' : 'idle');
  bb.form = '';
  bb.setForm = (f) => { if (bb.form !== f) { bb.form = f; bb.t0 = null; bb.li = 0; apply(); } };
  const apply = () => {
    const st = res(bb.state);
    const b = bb.view === 'back' && backOf(bb.entry);
    const lp = !b && bb.entry.loops && bb.entry.loops[st];
    const t = b ? b.tex : lp ? lp.tex[bb.li % lp.tex.length] : bb.entry.frames[st] || bb.entry.frames.idle, g = planeGeo(b || bb.entry);
    if (mat.map !== t) mat.map = t;
    if (plane.geometry !== g) plane.geometry = g;
  };
  bb.setFrame = (k) => { if (bb.state !== k) { bb.t0 = null; const l = e.loops && e.loops[res(k)]; if (l && l.once) bb.li = 0; } bb.state = k; apply(); };
  bb.has = (k) => (bb.form) ? has0(bb.form + k) : (!!e.frames[k] && e.frames[k] !== e.frames.idle) || !!(e.loops && e.loops[k] && k !== 'idle');   // a real pose for k (not the idle fallback)
  // v2.51 loops: main.js calls tick(seconds) every frame; a looping state steps through its frames at its fps.
  // `phase` desyncs pieces sharing the same art. `once` (attack sequences) is not needed yet: loops repeat.
  bb.li = 0; bb.phase = Math.random() * 10;
  bb.tick = (sec) => {
    const lp = e.loops && e.loops[res(bb.state)]; if (!lp) return;
    let i;
    if (lp.once) { const now = gameNow() / 1000; if (bb.t0 == null) bb.t0 = now; i = Math.min(lp.tex.length - 1, Math.floor((now - bb.t0) * lp.fps)); }   // real time, so it stays in step with the effects
    else i = Math.floor((sec + bb.phase) * lp.fps) % lp.tex.length;
    if (i !== bb.li) { bb.li = i; apply(); }
  };
  // v2.52 play-once sequences ("once": true, e.g. Kira's ULT): starts at frame 0, holds the last frame; returns ms
  bb.seq = (k) => { const l = e.loops && e.loops[bb.form + k]; return l && l.once ? l : null; };
  bb.play = (k, from = 0) => { const lp = bb.seq(k); if (!lp) return 0; bb.t0 = from ? gameNow() / 1000 - from / lp.fps : null; bb.li = from; bb.state = k; apply(); return 1000 * (lp.tex.length - from) / lp.fps; };
  // front / back from the angle between the unit's facing and the camera (hysteresis so it never flickers)
  bb.setView = (dot) => { const v = dot < -0.3 ? 'back' : dot > -0.1 ? 'front' : bb.view; if (v !== bb.view) { bb.view = v; apply(); } };
  e.listeners.push((ent) => { bb.h = ent.h; bb.w = ent.w; apply(); });
  return bb;
}

// Motion-smear afterimage: a translucent ink-tinted copy of the sprite at the billboard's current pose.
export function smearGhost(bb, tint, opacity = 0.42) {
  const m = new THREE.MeshBasicMaterial({ map: bb.mat.map, color: tint, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const g = new THREE.Mesh(bb.plane.geometry, m);
  bb.plane.updateMatrixWorld(true); g.matrixAutoUpdate = false; g.matrix.copy(bb.plane.matrixWorld); g.renderOrder = 1;
  return g;
}
