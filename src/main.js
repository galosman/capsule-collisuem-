// Capsule Coliseum — game controller: scene, input, UI, animation sequencing.
import { THREE, createModel, makeHpBar, buildBoard, buildArena, world, TS, softTexture } from './models.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import {
  CONFIG, SIZE, apMaxOf, key, createState, cloneState, unitById, cfgOf, terrainAt, chebyshev, livingUnits,
  movableTiles, attackTargets, reachable, previewDamage, performMove, performAttack, endTurn, hasUsefulAction, canAttack,
  ROSTER, TEAM_SIZE
} from './rules.js';
import { planAction } from './ai.js';
import { Fx, tween, sleep, ease } from './fx.js';
import { sfx, unlock, setMuted, isMuted } from './audio.js';
import { playTheme, setMusicEnabled, setMusicVolume, musicEnabled, currentTheme } from './music.js';
import { CARDS, RARITY, rewardChoices, randomDeck, grantLevels } from './cards.js';
import { STAGES, apFor, symbolHpMult, isUnlocked, nextStage } from './ladder.js';
import { createProfile } from './profile.js';
import { rivalOf, portraitHTML, rivalCardHTML, rivalQuoteHTML, preloadRivals, injectRivalStyles } from './rivals.js';

const VERSION = '2.5.0';
const $ = (id) => document.getElementById(id);
injectRivalStyles(); preloadRivals();
// Dev mode (open the game with ?dev in the URL): every ladder stage is open, and progress,
// cards and settings are saved separately ("dev." keys) so the real save is never touched.
const DEV = new URLSearchParams(location.search).has('dev');
const stageOpen = (cleared, i) => DEV ? i >= 0 && i < STAGES.length : isUnlocked(cleared, i);

/* ----------------------------- settings ----------------------------- */
const SKEY = 'capsule.settings.v2' + (DEV ? '.dev' : '');
const settings = { difficulty: 'normal', map: 'classic', muted: false, mode: 'skirmish', stage: 0, music: true, musicVol: 0.6 };
try { Object.assign(settings, JSON.parse(localStorage.getItem(SKEY) || '{}')); } catch (e) { /* private mode */ }
const saveSettings = () => { try { localStorage.setItem(SKEY, JSON.stringify(settings)); } catch (e) { /* ignore */ } };
setMuted(settings.muted);
setMusicEnabled(settings.music); setMusicVolume(settings.musicVol);
// One theme per arena: menu, skirmish arena, or the ladder stage being fought.
function updateMusic() {
  if (!started) { playTheme('menu'); return; }
  if (state && state.winner) { playTheme('menu', 3.5); return; }
  playTheme(match && match.mode === 'ladder' ? 'stage' + (match.stage + 1) : 'arena');
}
// Browsers only allow sound after a tap, so start music on the first touch anywhere.
document.addEventListener('pointerdown', () => { unlock(); updateMusic(); }, { capture: true });
let store = null; try { store = localStorage; } catch (e) { /* private mode */ }
if (DEV && store) { const ls = store; store = { getItem: (k) => ls.getItem('dev.' + k), setItem: (k, v) => ls.setItem('dev.' + k, v) }; }
const profile = createProfile(store);

/* ------------------------------ renderer ------------------------------ */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) {
  const el = $('loadErr'); el.style.display = 'flex';
  el.textContent = 'Your browser could not start 3D graphics (WebGL). Try updating Safari/Chrome or turning off Low Power Mode.';
  throw e;
}
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
$('scene').appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.5, 300);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
controls.minPolarAngle = 0.35; controls.maxPolarAngle = Math.PI / 2.15; controls.rotateSpeed = 0.7;
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
let userMoved = false;
controls.addEventListener('start', () => { userMoved = true; });

scene.add(new THREE.HemisphereLight(0xa9cfff, 0x25301f, 2.0));
const key1 = new THREE.DirectionalLight(0xffe5c2, 3.0);
key1.position.set(-7, 13, 8); key1.castShadow = true;
const lowPower = Math.min(innerWidth, innerHeight) < 520;
key1.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
Object.assign(key1.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 }); key1.shadow.bias = -0.0004;
scene.add(key1);
const fill = new THREE.PointLight(0x398cff, 30, 24); fill.position.set(4, 5, -5); scene.add(fill);

const arena = buildArena(); scene.add(arena.group);
const boardHolder = new THREE.Group(); scene.add(boardHolder);
const overlayGroup = new THREE.Group(); scene.add(overlayGroup);
const unitGroup = new THREE.Group(); scene.add(unitGroup);
const fx = new Fx(scene);

const mkRing = (inner, outer, color) => {
  const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.visible = false; m.renderOrder = 5; scene.add(m); return m;
};
const selRing = mkRing(0.5, 0.6, 0xffe08a);
const tgtRing = mkRing(0.52, 0.64, 0xff4d6a);

/* ------------------------------ game state ------------------------------ */
let state = createState({ map: 'classic', seed: 1 });
let started = false, menuOpen = true, busy = false, runToken = 0;
let sel = null, insp = null, target = null, ringId = null, ringColor = 0xffe08a;
let undoStack = [], autoEnd = null, confirmEnd = null, confirmQuit = null;
const views = new Map(), hitboxes = [];
let board = null, overlays = new Map(), moveMap = new Map();
const focusGoal = new THREE.Vector3();
const U = (id) => (id ? unitById(state, id) : null);
const elemColor = (type) => CONFIG.elements[CONFIG.monsters[type].element].color;
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

/* ------------------------------ overlays ------------------------------ */
function tileTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  g.fillStyle = 'rgba(255,255,255,.34)'; rr(8, 8, 112, 112, 16); g.fill();
  g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 7; rr(8, 8, 112, 112, 16); g.stroke();
  return new THREE.CanvasTexture(c);
}
const OV_COLOR = { move: 0x2d9bff, attack: 0xff3355, threat: 0xffa21f, threatMove: 0xff7a1a, special: 0xe33dff };
let tileTex = null;
function buildOverlays() {
  overlayGroup.clear(); overlays = new Map();
  tileTex = tileTex || tileTexture();
  for (let z = 0; z < SIZE; z++) for (let x = 0; x < SIZE; x++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(TS - 0.1, TS - 0.1), new THREE.MeshBasicMaterial({ map: tileTex, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
    const p = world(x, z); m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y + 0.07, p.z); m.visible = false; m.renderOrder = 3;
    m.userData = { mode: null }; overlayGroup.add(m); overlays.set(key(x, z), m);
  }
}
function setOverlays(map) {
  for (const [k, m] of overlays) {
    const mode = map.get(k);
    m.visible = !!mode; m.userData.mode = mode || null;
    if (mode) { m.material.color.setHex(OV_COLOR[mode]); m.material.opacity = mode === 'special' ? 0.95 : 0.6; }
  }
}

/* ------------------------------ unit views ------------------------------ */
function createView(u) {
  const root = createModel(u.type, u.team);
  const hp = makeHpBar(u.team, elemColor(u.type));
  root.add(hp.sprite);
  const v = { id: u.id, root, body: root.userData.body, spin: root.userData.spin, hp, phase: Math.random() * 6, frac: 1, shown: 1, ghost: 1, dirty: true, facing: 0 };
  root.userData.hit.userData.unitId = u.id;
  hitboxes.push(root.userData.hit);
  unitGroup.add(root); views.set(u.id, v);
  return v;
}
function initialFacing(u) { return u.team === 'player' ? Math.atan2(1, -1) : Math.atan2(-1, 1); }
function syncViews() {
  for (const u of state.units) {
    const v = views.get(u.id); if (!v) continue;
    const p = world(u.x, u.z);
    v.root.position.copy(p); v.root.visible = u.alive; v.root.scale.setScalar(1); v.body.scale.set(1, 1, 1); v.body.position.set(0, 0, 0);
    v.frac = v.shown = v.ghost = u.hp / u.maxHp; v.hp.sprite.visible = true; v.dirty = true;
  }
}
function buildWorld() {
  boardHolder.clear(); unitGroup.clear(); views.clear(); hitboxes.length = 0;
  board = buildBoard(state.board); boardHolder.add(board.group);
  buildOverlays();
  for (const u of state.units) { const v = createView(u); v.facing = initialFacing(u); v.root.rotation.y = v.facing; }
  syncViews();
}
function faceTo(v, from, to, ms = 130) {
  const a0 = v.root.rotation.y; let a1 = Math.atan2(to.x - from.x, to.z - from.z);
  while (a1 - a0 > Math.PI) a1 -= Math.PI * 2; while (a1 - a0 < -Math.PI) a1 += Math.PI * 2;
  v.facing = a1;
  return tween(ms, (k) => { v.root.rotation.y = a0 + (a1 - a0) * ease.out(k); });
}

/* ------------------------------ camera ------------------------------ */
// Screen space taken by HUD panels, so the board is framed in the free area between them.
function reserves() {
  const W = innerWidth, H = innerHeight, dockH = $('dock').offsetHeight + 8;
  if (W >= 900 && H >= 600) return { L: 0, R: 0, T: 76, B: 0 };
  if (W > H) return { L: 250, R: Math.min(W * 0.34, 280) + 14, T: 52, B: 10 };
  return { L: 0, R: 0, T: 72, B: dockH + 175 };
}
function applyViewOffset() {
  const r = reserves(), W = innerWidth, H = innerHeight;
  const x = Math.round((r.R - r.L) / 2), y = Math.round((r.B - r.T) / 2);
  if (!x && !y) camera.clearViewOffset(); else camera.setViewOffset(W, H, x, y, W, H);
}
function fitCamera(animated) {
  const aspect = innerWidth / innerHeight, portrait = aspect < 1, r = reserves();
  applyViewOffset();
  const az = (portrait ? 16 : 30) * Math.PI / 180, el = (portrait ? 56 : 50) * Math.PI / 180;
  const half = SIZE * TS / 2 + 0.9, span = 2 * half * (Math.abs(Math.cos(az)) + Math.abs(Math.sin(az)));
  const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const freeW = Math.max(160, innerWidth - r.L - r.R), freeH = Math.max(140, innerHeight - r.T - r.B);
  const needW = span, needH = span * Math.sin(el) + 2.0 * Math.cos(el) + 0.6;
  const d = 1.02 * Math.max(needW * innerHeight / (2 * tanH * freeW), needH * innerHeight / (2 * tanH * freeH));
  controls.minDistance = d * 0.5; controls.maxDistance = d * 1.25;
  const goal = new THREE.Vector3(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d);
  focusGoal.set(0, 0, 0);
  if (!animated) { camera.position.copy(goal); controls.target.set(0, 0, 0); controls.update(); return; }
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  tween(520, (k) => { const e = ease.inOut(k); camera.position.lerpVectors(p0, goal, e); controls.target.lerpVectors(t0, new THREE.Vector3(), e); });
}
let wasPortrait = innerWidth < innerHeight;
function onResize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  const portrait = innerWidth < innerHeight;
  if (!userMoved || portrait !== wasPortrait) fitCamera(false);
  wasPortrait = portrait; layout();
}
addEventListener('resize', onResize);
addEventListener('orientationchange', () => setTimeout(onResize, 250));
function layout() {
  const dock = $('dock');
  document.documentElement.style.setProperty('--dockH', (dock.offsetHeight + 8) + 'px');
}

/* ------------------------------ HUD ------------------------------ */
function logLine(html, cls = '') {
  const t = $('ticker'), d = document.createElement('div');
  d.className = 'tick ' + cls; d.innerHTML = html; t.appendChild(d);
  while (t.children.length > 3) t.firstChild.remove();
  setTimeout(() => d.classList.add('old'), 5200); setTimeout(() => d.remove(), 5900);
}
const nm = (u) => cfgOf(u).name;
let bannerTimer = null;
async function banner(text, cls, sub = '', pre = '') {
  const b = $('banner'); b.className = ''; void b.offsetWidth;
  b.innerHTML = pre + text + (sub ? '<small>' + sub + '</small>' : ''); b.className = 'show ' + cls;
  await sleep(900);
}
function terrainNote(u) {
  const t = terrainAt(state, u.x, u.z), c = cfgOf(u);
  let note = 'None';
  if (t === 'Forest') note = c.element === 'Wood' ? '+20% DEF, heals on entry' : '−10% DEF, costs 2 AP to enter';
  else if (t === 'Lava') note = c.element === 'Fire' ? '+20% ATK, immune to burns' : 'Burns 5 HP at turn start';
  else if (t === 'Water') note = c.element === 'Water' ? '+20% DEF' : 'Water';
  else note = 'Open ground';
  return t + ' · ' + note;
}
function updateCard() {
  const u = U(insp), card = $('card');
  if (!u || !u.alive) { card.classList.add('hidden'); document.documentElement.style.setProperty('--cardH', '0px'); return; }
  const c = cfgOf(u);
  $('cName').textContent = c.name;
  const e = $('cElem'); e.textContent = c.element; e.className = 'chip ' + c.element;
  const tm = $('cTeam'); tm.textContent = u.team === 'player' ? 'Yours' : 'Enemy'; tm.className = 'chip ' + (u.team === 'player' ? 'p' : 'e');
  $('cBar').style.width = (u.hp / u.maxHp * 100) + '%'; $('cHp').textContent = u.hp + ' / ' + u.maxHp;
  $('cAtk').textContent = c.atk || '—'; $('cDef').textContent = c.def; $('cMove').textContent = c.move; $('cRange').textContent = c.range || '—';
  $('cTerrain').textContent = terrainNote(u); $('cTrait').textContent = c.role + ' — ' + c.trait;
  const sk = $('cSkill'); sk.textContent = c.special ? '◆ ' + c.special.name + ' (' + c.special.cost + ' AP): ' + c.special.desc : ''; sk.style.display = c.special ? '' : 'none';
  card.classList.remove('hidden');
  document.documentElement.style.setProperty('--cardH', (card.offsetHeight + 10) + 'px');
}
function playerCanAct() { return started && !menuOpen && !busy && !state.winner && state.turn === 'player'; }

function refreshUI() {
  const act = playerCanAct(), s = U(sel);
  const map = new Map(); moveMap = new Map();
  if (act && s && s.alive) {
    const sp = reachable(state, s).special;
    for (const m of movableTiles(state, s)) { map.set(key(m.x, m.z), sp.has(key(m.x, m.z)) ? 'special' : 'move'); moveMap.set(key(m.x, m.z), m); }
    if (state.ap >= CONFIG.attackCost) for (const t of attackTargets(state, s)) map.set(key(t.x, t.z), 'attack');
  } else if (act && U(insp) && U(insp).team === 'enemy' && U(insp).alive) {
    const e = U(insp), c = cfgOf(e);
    const r = reachable(state, e);
    for (const k of r.dist.keys()) {
      const [x, z] = k.split(',').map(Number);
      if (r.dist.get(k) > 0) map.set(k, 'threatMove');
      for (let ax = Math.max(0, x - c.range); ax <= Math.min(SIZE - 1, x + c.range); ax++) for (let az = Math.max(0, z - c.range); az <= Math.min(SIZE - 1, z + c.range); az++) {
        const kk = key(ax, az); if (!map.has(kk) && c.atk > 0) map.set(kk, 'threat');
      }
    }
  }
  setOverlays(map);
  updateCard();

  // action bar
  const t = U(target);
  const btnA = $('btnAttack'), prev = $('preview');
  if (act && s && t && t.alive && canAttack(state, s, t)) {
    const p = previewDamage(state, s, t), tc = cfgOf(t);
    let txt = '<b>' + p.normal + '–' + p.crit + '</b> damage';
    if (p.normal >= t.hp) txt = '<b style="color:#ff6b81">LETHAL</b> · ' + txt;
    if (p.mult > 1) txt += ' · <span class="adv">SUPER EFFECTIVE ×' + p.mult + '</span>'; else if (p.mult < 1) txt += ' · <span class="res">RESISTED ×' + p.mult + '</span>';
    if (p.normal < t.hp && !tc.isSymbol && tc.atk > 0 && chebyshev(t, s) <= tc.range) txt += ' · counter ≈' + previewDamage(state, t, s, { counter: true }).normal;
    prev.innerHTML = txt; prev.classList.remove('hidden');
    btnA.textContent = 'ATTACK · 2 AP'; btnA.classList.remove('hidden');
  } else { prev.classList.add('hidden'); btnA.classList.add('hidden'); target = null; }

  // top bar
  const mine = state.turn === 'player';
  $('turnBadge').textContent = mine ? 'YOUR TURN' : 'ENEMY TURN'; $('turnBadge').className = mine ? '' : 'enemy';
  $('turnNo').textContent = 'TURN ' + state.turnNumber; $('apNum').textContent = state.ap + ' AP';
  const dots = $('apDots'); dots.innerHTML = '';
  for (let i = 0, n = apMaxOf(state, state.turn); i < n; i++) { const d = document.createElement('i'); d.className = 'apdot' + (i < state.ap ? ' on' : ''); dots.appendChild(d); }
  const stuck = act && !hasUsefulAction(state);
  $('btnEnd').disabled = !act; $('btnEnd').classList.toggle('glow', act && (stuck || state.ap === 0));
  if (!confirmEnd) $('btnEnd').textContent = 'END TURN';
  $('btnUndo').disabled = !act || !undoStack.length; $('btnSound').textContent = isMuted() ? '🔇' : '🔊';
  $('btnMusic').classList.toggle('off', !musicEnabled()); $('btnMusic').setAttribute('aria-pressed', String(musicEnabled()));
  updateMusic();

  // hint
  let h;
  if (!started) h = 'Choose a difficulty and start the duel';
  else if (state.winner) h = 'Match over';
  else if (state.turn === 'enemy' || busy) h = 'Enemy turn…';
  else if (stuck) h = 'No actions left — end your turn';
  else if (t && !btnA.classList.contains('hidden')) h = 'Tap the enemy again or press Attack to confirm';
  else if (s && s.alive) h = state.ap < CONFIG.attackCost ? 'Only ' + state.ap + ' AP left — attacks cost 2' : 'Blue walk · Purple special move · Red attack';
  else if (insp && U(insp) && U(insp).team === 'enemy') h = 'Orange tiles show where this enemy can reach and hit';
  else h = 'Tap one of your blue capsules to select it';
  $('hint').textContent = h;
  layout();
}

/* ------------------------------ selection ------------------------------ */
function select(id) { sel = id; insp = id; target = null; ringId = id; ringColor = 0xffe08a; sfx.select(); refreshUI(); }
function inspectEnemy(id) { sel = null; target = null; insp = id; ringId = null; sfx.select(); refreshUI(); }
function deselect() { if (sel || insp) sfx.deselect(); sel = insp = target = null; ringId = null; refreshUI(); }

/* ------------------------------ animation of events ------------------------------ */
const up = (v, y) => { const c = v.clone(); c.y += y; return c; };

async function animateMove(ev) {
  const v = views.get(ev.unitId); if (!v) return;
  const dest = world(ev.to.x, ev.to.z);
  let prev = world(ev.from.x, ev.from.z);
  const color = elemColor(U(ev.unitId).type);
  if (ev.style === 'leap' || ev.style === 'fly') {
    const from = prev.clone(), high = ev.style === 'fly' ? 1.5 : 1.15;
    await faceTo(v, from, dest, 90);
    sfx.windup(); fx.ring(from, color, { max: 1.4, life: 0.4 });
    await tween(110, (k) => v.body.scale.set(1 + 0.12 * k, 1 - 0.22 * k, 1 + 0.12 * k));
    fx.burst(up(from, 0.1), color, { count: 14, speed: 1.6, size: 0.18, life: 0.5 });
    const dur = 300 + from.distanceTo(dest) * 70;
    await tween(dur, (k) => {
      v.root.position.lerpVectors(from, dest, ease.out(k) * 0.6 + k * 0.4);
      v.root.position.y += Math.sin(k * Math.PI) * high;
      const s = 1 - 0.22 * Math.min(k * 6, 1) * (1 - k); v.body.scale.set(1 - 0.12 * (1 - s), 1 + 0.1 * Math.sin(k * Math.PI), 1 - 0.12 * (1 - s));
    });
    v.root.position.copy(dest); sfx.hit();
    fx.ring(dest, color, { max: 1.9, life: 0.5 }); fx.burst(up(dest, 0.1), color, { count: 22, speed: 2.2, size: 0.2, life: 0.55 }); fx.kick(0.1);
    await tween(150, (k) => v.body.scale.set(1 + 0.15 * (1 - k), 1 - 0.2 * (1 - k), 1 + 0.15 * (1 - k)));
    v.body.scale.set(1, 1, 1);
    prev = dest;
  } else if (ev.style === 'slide') {
    sfx.move();
    for (const step of ev.path) {
      const to = world(step.x, step.z), from = prev.clone();
      faceTo(v, from, to, 60);
      await tween(95, (k) => { v.root.position.lerpVectors(from, to, k); });
      fx.burst(up(to, 0.08), color, { count: 6, speed: 0.9, size: 0.16, life: 0.45, gravity: 0.2 }); prev = to;
    }
    fx.ring(dest, color, { max: 1.3, life: 0.4 });
  } else {
    for (const step of ev.path) {
      const to = world(step.x, step.z), from = prev.clone();
      faceTo(v, from, to, 100); sfx.move();
      await tween(170, (k) => { v.root.position.lerpVectors(from, to, k); v.root.position.y += Math.sin(k * Math.PI) * 0.2; });
      prev = to; fx.burst(up(to, 0.08), 0xcfe3ff, { count: 4, speed: 0.6, size: 0.14, life: 0.4, gravity: 0.5 });
    }
  }
  v.root.position.copy(prev);
  if (ev.skill) fx.text(ev.skill.toUpperCase(), up(prev, 0.35), { color: '#d9b8ff', size: 0.6, life: 1.0 });
  if (ev.heal) { sfx.heal(); fx.text('+' + ev.heal, prev, { color: '#8df0a7' }); fx.burst(up(prev, 0.5), 0x8df0a7, { count: 14, speed: 1.4 }); }
}

function setFrac(v, frac) { v.frac = Math.max(0, frac); }

async function deathAnim(v, color) {
  v.hp.sprite.visible = false; sfx.death();
  const p = v.root.position.clone();
  fx.burst(up(p, 0.7), color, { count: 44, speed: 3.6, size: 0.26, life: 0.95 }); fx.ring(p, color, { max: 2.6, life: 0.6 }); fx.kick(0.22);
  const s0 = v.root.rotation.y;
  await tween(560, (k) => { v.root.scale.setScalar(Math.max(0.001, 1 - ease.out(k))); v.root.rotation.y = s0 + k * 6; v.root.position.y = p.y + k * 0.9; });
  v.root.visible = false; v.root.position.copy(p);
}

async function playAttack(ev) {
  const A = views.get(ev.attackerId), D = views.get(ev.defenderId); if (!A || !D) return;
  const a = U(ev.attackerId), color = elemColor(a.type);
  const pa = world(ev.from.x, ev.from.z), pd = world(ev.to.x, ev.to.z);
  ringId = ev.attackerId; ringColor = ev.counter ? 0xffb347 : (a.team === 'player' ? 0xffe08a : 0xff5a72);
  if (ev.counter) { fx.text('COUNTER', pd, { color: '#ffb347', size: 0.8, life: 0.8 }); await sleep(220); }
  await faceTo(A, pa, pd, 140);
  sfx.windup();
  await tween(130, (k) => A.body.scale.set(1 + 0.1 * k, 1 - 0.15 * k, 1 + 0.1 * k));
  const impact = () => {
    sfx[ev.crit ? 'crit' : 'hit']();
    const mid = up(pd, 0.8);
    fx.burst(mid, color, { count: ev.crit ? 42 : 24, speed: ev.crit ? 3.8 : 2.7, size: ev.crit ? 0.3 : 0.22 });
    fx.burst(mid, 0xffffff, { count: 8, speed: 1.8, size: 0.14, life: 0.4 });
    fx.ring(pd, color, { max: ev.crit ? 2.7 : 1.9 }); fx.flash(mid, 0xffffff, { size: ev.crit ? 3.2 : 2.1 });
    fx.kick(ev.crit ? 0.3 : 0.12);
    fx.text((ev.crit ? 'CRIT  ' : '') + '-' + ev.damage, pd, { color: ev.crit ? '#ffd75a' : '#ffffff', size: ev.crit ? 1.3 : 1.0 });
    if (ev.mult > 1) fx.text('SUPER EFFECTIVE', up(pd, -0.55), { color: '#ffb347', size: 0.62, life: 1.1 });
    else if (ev.mult < 1) fx.text('RESISTED', up(pd, -0.55), { color: '#9db8d8', size: 0.62, life: 1.1 });
    setFrac(D, ev.hpAfter / U(ev.defenderId).maxHp); D.dirty = true;
  };
  if (ev.ranged) {
    sfx.shoot(); fx.flash(up(pa, 0.9), color, { size: 1.6 });
    await tween(90, (k) => A.body.scale.set(1.1 - 0.1 * k, 0.85 + 0.15 * k, 1.1 - 0.1 * k));
    await fx.projectile(up(pa, 0.9), up(pd, 0.85), color, 330);
    impact();
  } else {
    const end = pa.clone().lerp(pd, 0.55);
    await tween(120, (k) => { A.root.position.lerpVectors(pa, end, ease.out(k)); A.body.scale.set(1.1 - 0.1 * k, 0.85 + 0.15 * k, 1.1 - 0.1 * k); });
    impact();
    tween(170, (k) => A.root.position.lerpVectors(end, pa, ease.out(k)));
  }
  A.body.scale.set(1, 1, 1);
  // reaction
  const base = pd.clone();
  await tween(260, (k) => {
    const s = Math.sin(k * 30) * 0.07 * (1 - k);
    D.root.position.set(base.x + s, base.y, base.z + s * 0.6);
    const sq = Math.sin(k * Math.PI); D.body.scale.set(1 + 0.12 * sq, 1 - 0.2 * sq, 1 + 0.12 * sq);
  });
  D.body.scale.set(1, 1, 1); D.root.position.copy(base);
  if (ev.killed) await deathAnim(D, color);
  A.root.position.copy(pa);
  await sleep(120);
}

async function playLava(ev) {
  const v = views.get(ev.unitId); if (!v) return;
  const p = world(U(ev.unitId).x, U(ev.unitId).z);
  sfx.lava(); fx.text('-' + ev.damage, p, { color: '#ff8a4a' }); fx.burst(up(p, 0.3), 0xff6a20, { count: 18, speed: 2 });
  setFrac(v, ev.hpAfter / U(ev.unitId).maxHp); v.dirty = true;
  await sleep(380);
  if (ev.killed) await deathAnim(v, 0xff6a20);
}

/* ------------------------------ turn flow ------------------------------ */
function cancelAuto() { if (autoEnd) { clearTimeout(autoEnd); autoEnd = null; } }
function checkAutoEnd() {
  cancelAuto();
  if (!playerCanAct() || hasUsefulAction(state)) return;
  const tk = runToken;
  autoEnd = setTimeout(() => {
    autoEnd = null;
    if (tk !== runToken || !playerCanAct() || hasUsefulAction(state)) return;
    logLine('No actions left — ending turn.');
    endPlayerTurn();
  }, 900);
}

async function beginTurn(events, tk) {
  for (const ev of events) {
    if (tk !== runToken) return;
    if (ev.type === 'lava') await playLava(ev);
  }
  if (tk !== runToken) return;
  if (state.winner) { finishGame(); return; }
  focusGoal.set(0, 0, 0);
  if (state.turn === 'enemy') {
    sfx.enemyTurn(); refreshUI(); await banner('ENEMY TURN', 'e', 'THEY ARE PLANNING');
    await runEnemyTurn(tk);
  } else {
    sfx.turn(); busy = false; ringId = null; refreshUI();
    await banner('YOUR TURN', 'p', 'TURN ' + state.turnNumber + ' · ' + apMaxOf(state, 'player') + ' AP');
    refreshUI(); checkAutoEnd();
  }
}

async function endPlayerTurn() {
  if (!playerCanAct()) return;
  cancelAuto(); confirmEnd = null; undoStack = []; busy = true; sel = insp = target = null; ringId = null;
  const tk = runToken;
  refreshUI();
  await beginTurn(endTurn(state), tk);
}

async function runEnemyTurn(tk) {
  busy = true; let guard = 0;
  while (tk === runToken && !state.winner && state.turn === 'enemy' && guard++ < 40) {
    await sleep(320);
    if (tk !== runToken) return;
    const a = planAction(state, 'enemy', match.ai, Math.random, match.style);
    if (a.type === 'end') break;
    if (a.type === 'move') {
      const u = U(a.unitId), ev = performMove(state, u, a.x, a.z);
      if (!ev) break;
      ringId = u.id; ringColor = 0xff5a72; focusGoal.set(u.x * 0.2 - 0.7, 0, u.z * 0.2 - 0.7);
      refreshUI(); await animateMove(ev);
      logLine('<b>' + nm(u) + '</b> advances.', 'e');
    } else if (a.type === 'attack') {
      const at = U(a.attackerId), df = U(a.defenderId);
      const evs = performAttack(state, at, df, Math.random);
      if (!evs) break;
      ringId = at.id; ringColor = 0xff5a72; focusGoal.set((at.x + df.x) * 0.1 - 0.7, 0, (at.z + df.z) * 0.1 - 0.7);
      refreshUI();
      for (const ev of evs) {
        await playAttack(ev);
        if (tk !== runToken) return;
        logLine('<b>' + nm(U(ev.attackerId)) + '</b> ' + (ev.counter ? 'counters' : 'hits') + ' ' + nm(U(ev.defenderId)) + ' for ' + ev.damage + (ev.crit ? ' (crit!)' : '') + '.', U(ev.attackerId).team === 'enemy' ? 'e' : 'p');
      }
    }
    refreshUI();
  }
  if (tk !== runToken) return;
  ringId = null;
  if (state.winner) { finishGame(); return; }
  await beginTurn(endTurn(state), tk);
}

let rewardGiven = false;
let match = { mode: 'skirmish', stage: null, ai: 'normal', style: null };
function cardTile(id, level, o = {}) {
  const c = CARDS[id], r = RARITY[c.rarity], el = document.createElement(o.tag || 'button');
  el.className = 'ctile' + (o.pick ? ' pick' : '') + (o.on ? ' on' : '') + (o.isNew ? ' new' : '');
  el.style.setProperty('--rc', r.color);
  let pips = ''; for (let i = 1; i <= c.max; i++) pips += '<b class="' + (i <= level ? 'on' : '') + '"></b>';
  el.innerHTML = '<span class="ico">' + c.icon + '</span><span class="tx"><span class="nm">' + c.name + '<i>' + c.rarity.toUpperCase() + '</i></span><span class="ds" style="display:block">' + c.text(level) + '</span></span>' + (c.max > 1 ? '<span class="lv">' + pips + '</span>' : '');
  return el;
}
function showReward(w) {
  const box = $('reward'), list = $('rewardList'), btns = $('resultBtns');
  list.innerHTML = ''; $('rewardNote').textContent = '';
  if (w === 'draw' || rewardGiven) { box.classList.add('hidden'); btns.classList.remove('hidden'); return false; }
  rewardGiven = true;
  const ladder = match.mode === 'ladder' ? STAGES[match.stage] : null;
  const won = w === 'player';
  const firstClear = ladder && won ? profile.clearStage(match.stage) : false;
  const { slotUnlocked } = profile.recordResult(won);
  const rw = ladder && won ? ladder.reward : null;
  const picks = rewardChoices(won ? 3 : 2, Math.random, profile.collection, rw ? { boost: rw.boost, guaranteeUncommon: rw.guaranteeUncommon } : {});
  const offers = picks.map((id) => ({ id, levels: rw ? grantLevels(Math.random, rw.bonusLevelChance) : 1 }));
  $('rewardTitle').textContent = ladder && won ? 'STAGE REWARD — CHOOSE 1' : won ? 'VICTORY REWARD — CHOOSE 1' : 'CONSOLATION CARD — CHOOSE 1';
  if (!offers.length) { box.classList.add('hidden'); btns.classList.remove('hidden'); $('rewardNote').textContent = ''; return firstClear; }
  box.classList.remove('hidden'); btns.classList.add('hidden');
  for (const { id, levels } of offers) {
    const have = profile.level(id), after = Math.min(CARDS[id].max, have + levels), gain = after - have;
    const t = cardTile(id, after, { pick: true });
    const tag = have ? ' · LEVEL UP' + (gain > 1 ? ' +' + gain : '') : (after > 1 ? ' · NEW AT LV ' + after : '');
    if (tag) t.querySelector('.nm').insertAdjacentHTML('beforeend', '<i style="color:#7be0a2">' + tag + '</i>');
    t.addEventListener('click', () => {
      sfx.select(); const res = profile.addCard(id, levels);
      list.innerHTML = ''; list.appendChild(cardTile(id, res.level, { tag: 'div', isNew: true, on: true }));
      $('rewardTitle').textContent = res.isNew ? 'NEW CARD!' : 'CARD LEVELED UP!';
      $('rewardNote').textContent = (res.equipped ? 'Equipped in your deck.' : 'Added to your collection — your deck is full, swap it in from the Deck screen.') + (slotUnlocked ? ' New deck slot unlocked!' : '');
      btns.classList.remove('hidden');
    });
    list.appendChild(t);
  }
  return firstClear;
}
function finishGame() {
  busy = true; cancelAuto(); sel = insp = target = null; ringId = null; refreshUI();
  const w = state.winner, tk = runToken;
  setTimeout(() => {
    if (tk !== runToken) return;
    const res = $('result'); res.classList.remove('hidden', 'win', 'lose');
    const mine = livingUnits(state, 'player').length;
    const stage = match.mode === 'ladder' ? STAGES[match.stage] : null;
    const firstClear = showReward(w);
    let rvBox = $('resultRival');
    if (!rvBox) { rvBox = document.createElement('div'); rvBox.id = 'resultRival'; $('resultTitle').after(rvBox); }
    const rv = stage ? rivalOf(match.stage) : null;
    rvBox.innerHTML = rv && w === 'player' ? rivalQuoteHTML(rv, rv.defeatLine) : rv && w === 'enemy' ? rivalQuoteHTML(rv, rv.victoryLine) : '';
    const nxt = stage && w === 'player' ? nextStage(match.stage) : null;
    if (w === 'player') {
      res.classList.add('win'); sfx.win();
      if (stage) {
        const last = nxt === null;
        $('resultTitle').textContent = last ? 'LADDER CHAMPION' : 'STAGE CLEARED';
        $('resultText').textContent = (state.winReason === 'wipeout' ? 'Every enemy monster has fallen. ' : '') + (last ? 'The Coliseum Champion has fallen. You rule the ladder — replay any stage for more cards.' : stage.name + ' falls.' + (firstClear ? ' Stage ' + (match.stage + 2) + ' unlocked: ' + STAGES[nxt].name + '.' : ''));
      } else {
        $('resultTitle').textContent = 'VICTORY';
        $('resultText').textContent = state.winReason === 'limit' ? 'Turn limit reached — you held the stronger position.' : state.winReason === 'wipeout' ? 'Every enemy monster has fallen. The coliseum is yours.' : 'The enemy Symbol has been destroyed. The coliseum is yours.';
      }
    } else if (w === 'enemy') {
      res.classList.add('lose'); sfx.lose();
      $('resultTitle').textContent = 'DEFEAT';
      $('resultText').textContent = state.winReason === 'limit' ? 'Turn limit reached — the enemy held the stronger position.' : state.winReason === 'wipeout' ? 'All of your monsters have fallen. Regroup and try again.' : stage ? stage.name + ' holds the coliseum. Adjust your deck and try again.' : 'Your Symbol has fallen. Regroup and challenge the coliseum again.';
    } else { $('resultTitle').textContent = 'DRAW'; $('resultText').textContent = 'Neither side could break through.'; }
    $('btnNext').classList.toggle('hidden', nxt === null);
    $('btnAgain').textContent = stage ? 'REPLAY STAGE ' + (match.stage + 1) : 'PLAY AGAIN';
    $('resultStats').textContent = stage
      ? 'Stage ' + stage.id + ' · ' + stage.name + ' · Turn ' + state.turnNumber + ' · ' + mine + ' of 6 units standing'
      : 'Turn ' + state.turnNumber + ' · ' + mine + ' of 6 units standing · ' + settings.difficulty.toUpperCase() + ' · ' + (settings.map === 'random' ? 'RANDOM MAP' : 'CLASSIC MAP');
  }, 1100);
}

/* ------------------------------ player actions ------------------------------ */
async function playerMove(unit, x, z) {
  const snap = cloneState(state), tk = runToken;
  const ev = performMove(state, unit, x, z);
  if (!ev) { sfx.error(); return; }
  undoStack.push(snap); busy = true; refreshUI();
  await animateMove(ev);
  if (tk !== runToken) return;
  busy = false; refreshUI(); checkAutoEnd();
}

async function playerAttack(attackerId, defenderId) {
  const at = U(attackerId), df = U(defenderId), tk = runToken;
  const evs = performAttack(state, at, df, Math.random);
  if (!evs) { sfx.error(); return; }
  undoStack = []; target = null; busy = true; refreshUI();
  focusGoal.set((at.x + df.x) * 0.1 - 0.7, 0, (at.z + df.z) * 0.1 - 0.7);
  for (const ev of evs) {
    await playAttack(ev);
    if (tk !== runToken) return;
    logLine('<b>' + nm(U(ev.attackerId)) + '</b> ' + (ev.counter ? 'counters' : 'hits') + ' ' + nm(U(ev.defenderId)) + ' for ' + ev.damage + (ev.crit ? ' (crit!)' : '') + '.', U(ev.attackerId).team === 'player' ? 'p' : 'e');
  }
  focusGoal.set(0, 0, 0);
  if (state.winner) { finishGame(); return; }
  busy = false;
  if (!U(sel) || !U(sel).alive) { sel = null; ringId = null; }
  if (insp && U(insp) && !U(insp).alive) insp = sel;
  refreshUI(); checkAutoEnd();
}

function undo() {
  if (!playerCanAct() || !undoStack.length) return;
  state = undoStack.pop(); sfx.undo(); cancelAuto(); target = null;
  syncViews();
  if (sel && !(U(sel) && U(sel).alive)) sel = null;
  refreshUI();
}

/* ------------------------------ input ------------------------------ */
const raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(cx, cy) {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  // Capsules overlap on screen, so among everything under the finger pick the unit whose centre is nearest to it.
  const hits = raycaster.intersectObjects(hitboxes, false).filter((h) => { const u = U(h.object.userData.unitId); return u && u.alive; });
  if (hits.length) {
    let best = hits[0], bd = Infinity;
    for (const h of hits) {
      const v = views.get(h.object.userData.unitId);
      tmpV.copy(v.root.position); tmpV.y += 0.6; tmpV.project(camera);
      const d = Math.hypot((tmpV.x * 0.5 + 0.5) * r.width + r.left - cx, (-tmpV.y * 0.5 + 0.5) * r.height + r.top - cy);
      if (d < bd) { bd = d; best = h; }
    }
    return { unitId: best.object.userData.unitId };
  }
  const th = raycaster.intersectObjects(board.group.children.filter((o) => o.userData && o.userData.type), false);
  if (th.length) return { x: th[0].object.userData.x, z: th[0].object.userData.z };
  return null;
}

function onTap(cx, cy) {
  if (!playerCanAct()) return;
  const hit = pick(cx, cy);
  if (!hit) { deselect(); return; }
  const s = U(sel);
  if (hit.unitId) {
    const u = U(hit.unitId);
    if (u.team === 'player') { if (sel === u.id) deselect(); else select(u.id); return; }
    if (s && canAttack(state, s, u)) {
      if (target === u.id) { playerAttack(s.id, u.id); return; }
      target = u.id; insp = u.id; sfx.select(); refreshUI(); return;
    }
    if (s && state.ap < CONFIG.attackCost && attackTargets(state, s).includes(u)) { sfx.error(); logLine('Attacks cost 2 AP — you have ' + state.ap + '.'); }
    inspectEnemy(u.id); return;
  }
  if (s && s.alive) {
    const m = moveMap.get(key(hit.x, hit.z));
    if (m) { playerMove(s, hit.x, hit.z); return; }
  }
  deselect();
}

const dom = renderer.domElement, pts = new Map();
let tapInfo = null;
dom.addEventListener('pointerdown', (e) => {
  unlock(); pts.set(e.pointerId, 1);
  if (pts.size === 1) tapInfo = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, ok: true };
  else if (tapInfo) tapInfo.ok = false;
});
dom.addEventListener('pointermove', (e) => {
  if (tapInfo && tapInfo.ok && e.pointerId === tapInfo.id && Math.hypot(e.clientX - tapInfo.x, e.clientY - tapInfo.y) > 10) tapInfo.ok = false;
});
dom.addEventListener('pointerup', (e) => {
  pts.delete(e.pointerId);
  if (tapInfo && tapInfo.ok && e.pointerId === tapInfo.id && performance.now() - tapInfo.t < 650) onTap(e.clientX, e.clientY);
  if (!pts.size) tapInfo = null;
});
dom.addEventListener('pointercancel', (e) => { pts.delete(e.pointerId); if (tapInfo) tapInfo.ok = false; });

/* ------------------------------ buttons & menu ------------------------------ */
$('btnEnd').addEventListener('click', () => {
  unlock();
  if (!playerCanAct()) return;
  if (state.ap >= CONFIG.attackCost && hasUsefulAction(state) && !confirmEnd) {
    $('btnEnd').textContent = 'TAP AGAIN TO END TURN'; sfx.select();
    confirmEnd = setTimeout(() => { confirmEnd = null; refreshUI(); }, 2300); return;
  }
  if (confirmEnd) { clearTimeout(confirmEnd); confirmEnd = null; }
  endPlayerTurn();
});
$('btnAttack').addEventListener('click', () => { unlock(); if (playerCanAct() && sel && target) playerAttack(sel, target); });
$('btnUndo').addEventListener('click', () => { unlock(); undo(); });
$('btnView').addEventListener('click', () => { unlock(); userMoved = false; fitCamera(true); });
$('btnSound').addEventListener('click', () => { unlock(); settings.muted = !isMuted(); setMuted(settings.muted);
setMusicEnabled(settings.music); setMusicVolume(settings.musicVol);
// One theme per arena: menu, skirmish arena, or the ladder stage being fought.
function updateMusic() {
  if (!started) { playTheme('menu'); return; }
  if (state && state.winner) { playTheme('menu', 3.5); return; }
  playTheme(match && match.mode === 'ladder' ? 'stage' + (match.stage + 1) : 'arena');
}
// Browsers only allow sound after a tap, so start music on the first touch anywhere.
document.addEventListener('pointerdown', () => { unlock(); updateMusic(); }, { capture: true }); saveSettings(); sfx.select(); refreshUI(); });
$('btnMenu').addEventListener('click', () => { unlock(); openMenu(); });
function setMusic(on) { unlock(); settings.music = !!on; setMusicEnabled(on); saveSettings(); sfx.select(); paintMusic(); refreshUI(); }
$('btnMusic').addEventListener('click', () => setMusic(!musicEnabled()));
$('segMusic').addEventListener('click', (e) => { const v = e.target.closest('button'); if (v) setMusic(v.dataset.v === 'on'); });
$('musicVol').addEventListener('input', (e) => { unlock(); settings.musicVol = (+e.target.value) / 100; setMusicVolume(settings.musicVol); saveSettings(); paintMusic(); });
function paintMusic() {
  for (const b of $('segMusic').children) b.classList.toggle('on', (b.dataset.v === 'on') === musicEnabled());
  $('musicVol').value = Math.round(settings.musicVol * 100); $('musicVolNum').textContent = Math.round(settings.musicVol * 100) + '%';
}
paintMusic();
$('btnHow').addEventListener('click', () => $('how').classList.toggle('hidden'));

const NOTES = {
  easy: 'A forgiving enemy that misses good moves and ignores danger.',
  normal: 'A balanced opponent that focuses fire and protects its Symbol. Brings about half as many cards as you.',
  hard: 'Precise and threat-aware, and brings as many random cards as you equip.',
  classic: 'The handcrafted symmetric arena.',
  random: 'A fresh, fair (mirrored) battlefield every match.'
};
function paintDeckSummary() {
  const eq = profile.equipped();
  $('deckSum').innerHTML = (eq.length ? eq.map((c) => CARDS[c.id].icon + ' ' + CARDS[c.id].name + ' ' + c.level).join(' · ') : 'No cards equipped') + '<br><span style="color:#8ea3c0">' + eq.length + '/' + profile.slots + ' slots · ' + profile.wins + ' win' + (profile.wins === 1 ? '' : 's') + '</span>';
}
function paintDeck() {
  const slots = $('deckSlots'), coll = $('deckColl'); slots.innerHTML = ''; coll.innerHTML = '';
  const eq = profile.deck;
  for (let i = 0; i < profile.slots; i++) {
    if (eq[i]) { const t = cardTile(eq[i], profile.level(eq[i]), { pick: true, on: true }); t.addEventListener('click', () => { profile.toggle(eq[i]); sfx.deselect(); paintDeck(); }); slots.appendChild(t); }
    else { const e = document.createElement('div'); e.className = 'ctile empty'; e.textContent = 'Empty slot — tap a card below'; slots.appendChild(e); }
  }
  const owned = Object.keys(profile.collection).filter((id) => !eq.includes(id));
  if (!owned.length) { const e = document.createElement('div'); e.className = 'note2'; e.textContent = 'Everything you own is equipped. Win matches to find more cards.'; coll.appendChild(e); }
  for (const id of owned) {
    const t = cardTile(id, profile.level(id), { pick: true });
    t.addEventListener('click', () => { if (profile.toggle(id)) sfx.select(); else { sfx.error(); $('deckInfo').textContent = 'Deck is full — remove a card first.'; return; } paintDeck(); });
    coll.appendChild(t);
  }
  const next = profile.slots >= 5 ? '' : ' · next slot at ' + (profile.slots === 3 ? 2 : 5) + ' wins';
  $('deckInfo').textContent = eq.length + '/' + profile.slots + ' slots · ' + profile.wins + ' wins' + next + ' · duplicates level cards up';
  paintDeckSummary();
}
$('btnDeck').addEventListener('click', () => { unlock(); sfx.select(); $('deck').classList.remove('hidden'); paintDeck(); });
$('btnDeckDone').addEventListener('click', () => { sfx.select(); $('deck').classList.add('hidden'); paintMenu(); });
/* ------------------------------ team (monster roster) ------------------------------ */
// Portraits: each monster rendered once into a small render target with the main renderer
// (no extra WebGL context), then cached as data URLs.
const thumbs = {};
function monsterThumb(type) {
  if (thumbs[type]) return thumbs[type];
  try {
    const N = 128, rt = new THREE.WebGLRenderTarget(N, N);
    rt.texture.colorSpace = THREE.SRGBColorSpace;
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xcfe3ff, 0x2a3020, 2.6));
    const d = new THREE.DirectionalLight(0xffe9cc, 3.2); d.position.set(2, 4, 3); sc.add(d);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20); cam.position.set(0.9, 1.25, 2.6); cam.lookAt(0, 0.62, 0);
    const model = createModel(type, 'player'); model.rotation.y = -0.45; sc.add(model);
    const prevClear = renderer.getClearAlpha(), prevShadow = renderer.shadowMap.enabled;
    renderer.shadowMap.enabled = false; renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(sc, cam);
    const px = new Uint8Array(N * N * 4); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px);
    renderer.setRenderTarget(null); renderer.shadowMap.enabled = prevShadow; renderer.setClearColor(0x000000, prevClear);
    rt.dispose();
    const c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) img.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4); // flip rows
    g.putImageData(img, 0, 0);
    thumbs[type] = c.toDataURL('image/png');
  } catch (e) { thumbs[type] = ''; }
  return thumbs[type];
}
const hexOf = (n) => '#' + n.toString(16).padStart(6, '0');
const STAT_MAX = { hp: 125, atk: 30, def: 25, move: 4, range: 3 };
let teamDraft = null;
function teamSummaryText(list) { return list.map((t) => CONFIG.monsters[t].name).join(' · '); }
function paintTeamSummary() { $('teamSum').innerHTML = teamSummaryText(profile.team) + '<br><span style="color:#8ea3c0">10 monsters available · tap Edit Team to see stats</span>'; }
function monsterTile(type, on) {
  const c = CONFIG.monsters[type], col = hexOf(CONFIG.elements[c.element].color);
  const t = document.createElement('button'); t.className = 'ctile mtile pick' + (on ? ' on' : ''); t.style.setProperty('--rc', col);
  const bar = (lab, k) => '<span>' + lab + '</span><span class="bar"><b style="width:' + Math.round(100 * c[k] / STAT_MAX[k]) + '%"></b></span><span>' + c[k] + '</span>';
  const perks = [c.waterWalk && 'crosses water', c.lavaImmune && 'lava-proof', c.forestHeal && 'forest heal ' + c.forestHeal, c.crit >= 0.15 && Math.round(c.crit * 100) + '% crit', c.counter && 'counter +' + Math.round((c.counter - 1) * 100) + '%'].filter(Boolean);
  t.innerHTML = '<img class="pic" alt="" src="' + monsterThumb(type) + '"><div class="tx"><div class="nm">' + c.name + '<i>' + c.element.toUpperCase() + '</i></div>' +
    '<div class="ds">' + c.role + (perks.length ? ' · ' + perks.join(' · ') : '') + '</div>' +
    '<div class="stats">' + bar('HP', 'hp') + bar('ATK', 'atk') + bar('DEF', 'def') + bar('MOV', 'move') + bar('RNG', 'range') + '</div>' +
    (c.special ? '<div class="sp">◆ ' + c.special.name + ' (2 AP): ' + c.special.desc + '</div>' : '') + '</div>' +
    '<span class="badge">' + (on ? 'IN' : 'ADD') + '</span>';
  return t;
}
function paintTeam() {
  const slots = $('teamSlots'), list = $('teamRoster'); slots.innerHTML = ''; list.innerHTML = '';
  for (let i = 0; i < TEAM_SIZE; i++) {
    const type = teamDraft[i], b = document.createElement('button'); b.className = 'tslot' + (type ? ' full' : '');
    if (type) {
      b.style.setProperty('--rc', hexOf(CONFIG.elements[CONFIG.monsters[type].element].color));
      b.innerHTML = '<img alt="' + CONFIG.monsters[type].name + '" src="' + monsterThumb(type) + '">';
      b.addEventListener('click', () => { teamDraft.splice(i, 1); sfx.deselect(); paintTeam(); });
    } else b.textContent = 'EMPTY';
    slots.appendChild(b);
  }
  for (const type of ROSTER) {
    const on = teamDraft.includes(type), t = monsterTile(type, on);
    t.addEventListener('click', () => {
      if (on) { teamDraft.splice(teamDraft.indexOf(type), 1); sfx.deselect(); }
      else if (teamDraft.length < TEAM_SIZE) { teamDraft.push(type); sfx.select(); }
      else { sfx.error(); $('teamInfo').textContent = 'Team is full — tap a fighter above to bench it first.'; return; }
      paintTeam();
    });
    list.appendChild(t);
  }
  const n = teamDraft.length;
  $('teamInfo').textContent = n === TEAM_SIZE ? 'Ready: ' + teamSummaryText(teamDraft) : 'Pick ' + (TEAM_SIZE - n) + ' more (' + n + '/' + TEAM_SIZE + ')';
  $('btnTeamDone').textContent = n === TEAM_SIZE ? 'DONE' : 'PICK ' + (TEAM_SIZE - n) + ' MORE';
}
$('btnTeam').addEventListener('click', () => { unlock(); sfx.select(); teamDraft = profile.team; $('team').classList.remove('hidden'); paintTeam(); });
$('btnTeamDone').addEventListener('click', () => {
  if (!profile.setTeam(teamDraft)) { sfx.error(); return; }
  sfx.select(); $('team').classList.add('hidden'); paintMenu();
  if (started && !state.winner) logLine('Team saved. It joins the next fight (Restart to use it now).');
});

function paintLadder() {
  const bar = $('ladderBar'); bar.innerHTML = '';
  const cl = profile.ladderCleared;
  if (!DEV && settings.stage > cl) settings.stage = cl;
  STAGES.forEach((st, i) => {
    const b = document.createElement('button');
    const un = stageOpen(cl, i), done = i < cl;
    b.className = 'node ' + (done ? 'cleared' : un ? 'open' : 'locked') + (i === settings.stage ? ' sel' : '') + (i === STAGES.length - 1 ? ' boss' : '');
    b.dataset.i = i; b.setAttribute('aria-label', 'Stage ' + st.id + ' ' + st.name + (done ? ' cleared' : un ? '' : ' locked'));
    b.innerHTML = '<span class="dot">' + (done ? '✓' : un ? st.id : '🔒') + '</span><span>' + st.short.toUpperCase() + '</span>';
    b.addEventListener('click', () => { if (!un) { sfx.error(); return; } settings.stage = i; saveSettings(); sfx.select(); paintMenu(); });
    bar.appendChild(b);
  });
  $('ladderCount').textContent = Math.min(cl, STAGES.length) + '/' + STAGES.length + ' CLEARED' + (DEV ? ' · DEV: ALL OPEN' : '');
  const st = STAGES[settings.stage], r = st.reward;
  $('stageInfo').innerHTML = rivalCardHTML(rivalOf(settings.stage)) + '<h3>Stage ' + st.id + ' · ' + st.name + '</h3><div class="th">' + st.theme.toUpperCase() + '</div><p>' + st.blurb + '</p><div class="meta">' + st.rules + '<br><b>Reward:</b> pick 1 of 3 cards' + (r.guaranteeUncommon ? ', at least one uncommon or better' : '') + (r.bonusLevelChance ? ' · ' + Math.round(r.bonusLevelChance * 100) + '% chance of bonus levels' : '') + '<br><b>Enemy deck:</b> ' + st.cards.map((c) => CARDS[c.id].icon + ' ' + CARDS[c.id].name + (CARDS[c.id].max > 1 ? ' ' + c.level : '')).join(' · ') + '</div>';
}
function paintMenu() {
  paintDeckSummary(); paintTeamSummary();
  const lad = settings.mode === 'ladder';
  for (const b of $('segMode').children) b.classList.toggle('on', b.dataset.v === settings.mode);
  $('skirmishOpts').classList.toggle('hidden', lad); $('ladderOpts').classList.toggle('hidden', !lad);
  if (lad) paintLadder();
  for (const b of $('segDiff').children) b.classList.toggle('on', b.dataset.v === settings.difficulty);
  for (const b of $('segMap').children) b.classList.toggle('on', b.dataset.v === settings.map);
  $('diffNote').textContent = NOTES[settings.difficulty];
  $('mapNote').textContent = NOTES[settings.map] + (started && !state.winner ? ' (applies on restart)' : '');
  const inGame = started && !state.winner;
  $('btnStart').textContent = inGame ? 'RESUME' : lad ? 'FIGHT: ' + STAGES[settings.stage].name.toUpperCase() : 'START DUEL';
  $('btnRestart').classList.toggle('hidden', !inGame);
  $('btnQuit').classList.toggle('hidden', !inGame);
  if (!confirmQuit) $('btnQuit').textContent = 'QUIT FIGHT';
}
$('segMode').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.mode = v.dataset.v; saveSettings(); sfx.select(); paintMenu(); });
$('segDiff').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.difficulty = v.dataset.v; saveSettings(); sfx.select(); paintMenu(); });
$('segMap').addEventListener('click', (e) => { const v = e.target.closest('button'); if (!v) return; settings.map = v.dataset.v; saveSettings(); sfx.select(); paintMenu(); });
function openMenu() { menuOpen = true; $('menu').classList.remove('hidden'); paintMenu(); refreshUI(); }
function closeMenu() { menuOpen = false; $('menu').classList.add('hidden'); refreshUI(); checkAutoEnd(); }

function newGame() {
  unlock(); runToken++; cancelAuto(); if (confirmEnd) { clearTimeout(confirmEnd); confirmEnd = null; }
  const ladder = settings.mode === 'ladder';
  const stageIdx = Math.max(0, Math.min(STAGES.length - 1, !DEV && profile.ladderCleared < settings.stage ? profile.ladderCleared : settings.stage));
  const stage = ladder ? STAGES[stageIdx] : null;
  let enemyCards, opts;
  if (ladder) {
    match = { mode: 'ladder', stage: stageIdx, ai: stage.ai, style: stage.style };
    enemyCards = stage.cards;
    opts = { mapRows: stage.map, apBy: apFor(stage), symbolHpMult: symbolHpMult(stage) };
  } else {
    match = { mode: 'skirmish', stage: null, ai: settings.difficulty, style: null };
    const nDeck = profile.deck.length, nEnemy = settings.difficulty === 'hard' ? nDeck : settings.difficulty === 'normal' ? Math.ceil(nDeck / 2) : 0;
    enemyCards = randomDeck(nEnemy, Math.random);
    opts = { map: settings.map };
  }
  state = createState({ ...opts, seed: (Math.random() * 1e9) | 0, cards: { player: profile.equipped(), enemy: enemyCards }, teams: { player: profile.team } });
  rewardGiven = false;
  started = true; busy = false; undoStack = []; sel = insp = target = ringId = null;
  buildWorld(); $('result').classList.add('hidden'); $('ticker').innerHTML = '';
  menuOpen = false; $('menu').classList.add('hidden');
  userMoved = false; fitCamera(true);
  logLine(ladder ? 'Stage ' + stage.id + ': ' + stage.name + '. ' + stage.rules + '.' : 'Duel begins. Protect your Symbol.' + (profile.deck.length ? ' Deck: ' + profile.deck.length + ' card' + (profile.deck.length > 1 ? 's' : '') + '.' : '') + (enemyCards.length ? ' The enemy brings ' + enemyCards.length + ' cards.' : ''));
  if (ladder) { const rv = rivalOf(stageIdx); if (rv) logLine(rv.name + ', ' + rv.title + ': “' + rv.introDialogue.join(' ') + '”'); }
  refreshUI();
  const tk = runToken;
  banner(ladder ? 'STAGE ' + stage.id : 'YOUR TURN', ladder && stage.id === 5 ? 'e' : 'p', ladder ? stage.name.toUpperCase() : 'DESTROY THE ENEMY SYMBOL', ladder ? portraitHTML(rivalOf(stageIdx), 96) : '').then(() => { if (tk === runToken) checkAutoEnd(); });
  sfx.turn();
}
$('btnStart').addEventListener('click', () => { unlock(); if (started && !state.winner) closeMenu(); else newGame(); });
$('btnRestart').addEventListener('click', newGame);
// Quit: leave the fight and go back to the menu. No reward, no result recorded. Needs a second tap.
$('btnQuit').addEventListener('click', () => {
  unlock();
  if (!started || state.winner) return;
  if (!confirmQuit) { $('btnQuit').textContent = 'TAP AGAIN TO QUIT'; sfx.select(); confirmQuit = setTimeout(() => { confirmQuit = null; paintMenu(); }, 2500); return; }
  clearTimeout(confirmQuit); confirmQuit = null; quitFight();
});
function quitFight() {
  runToken++; cancelAuto(); if (confirmEnd) { clearTimeout(confirmEnd); confirmEnd = null; }
  state = createState({ map: 'classic', seed: 1 });
  started = false; busy = false; undoStack = []; sel = insp = target = ringId = null;
  buildWorld(); $('result').classList.add('hidden'); $('ticker').innerHTML = '';
  userMoved = false; fitCamera(true); sfx.undo();
  openMenu();
}
$('btnAgain').addEventListener('click', newGame);
$('btnNext').addEventListener('click', () => { const n = nextStage(match.stage); if (n !== null && stageOpen(profile.ladderCleared, n)) { settings.stage = n; saveSettings(); } newGame(); });
$('btnToMenu').addEventListener('click', () => { $('result').classList.add('hidden'); openMenu(); });

/* ------------------------------ main loop ------------------------------ */
const clock = new THREE.Clock(); let T = 0;
const tmpV = new THREE.Vector3();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta()); T += dt;
  for (const m of overlays.values()) if (m.visible && m.userData.mode === 'special') { const k = 0.5 + 0.5 * Math.sin(T * 5); m.material.opacity = 0.55 + 0.45 * k; m.scale.setScalar(1 + 0.07 * k); }
  for (const f of board ? board.anim : []) f(T);
  for (const f of arena.anim) f(T);
  for (const v of views.values()) {
    if (!v.root.visible) continue;
    v.body.position.y = Math.sin(T * 2.1 + v.phase) * 0.028;
    for (const s of v.spin) {
      if (s.kind === 'spin') s.o.rotation.y += dt * s.speed;
      else s.o.rotation.x = -0.3 + Math.sin(T * 5 + v.phase) * 0.12 * s.s;
    }
    if (Math.abs(v.shown - v.frac) > 0.002 || Math.abs(v.ghost - v.frac) > 0.002 || v.dirty) {
      v.shown += (v.frac - v.shown) * Math.min(1, dt * 14);
      v.ghost = v.ghost > v.frac ? Math.max(v.frac, v.ghost - dt * 0.45) : v.frac;
      if (v.ghost < v.shown) v.ghost = v.shown;
      v.hp.draw(v.shown, v.ghost); v.dirty = false;
    }
  }
  const pulse = 0.5 + 0.5 * Math.sin(T * 5);
  for (const m of overlays.values()) if (m.visible) m.material.opacity = 0.42 + pulse * 0.28;
  const follow = (ring, id, y) => {
    const v = id && views.get(id), u = id && U(id);
    if (v && u && u.alive && v.root.visible) { ring.visible = true; ring.position.set(v.root.position.x, world(u.x, u.z).y + y, v.root.position.z); ring.scale.setScalar(1 + pulse * 0.1); } else ring.visible = false;
  };
  selRing.material.color.setHex(ringColor); follow(selRing, ringId, 0.2); follow(tgtRing, target, 0.2);
  controls.target.lerp(focusGoal, 1 - Math.exp(-dt * 2.2));
  controls.autoRotate = menuOpen && !started; controls.autoRotateSpeed = 0.9;
  controls.update(); fx.update(dt);
  const sh = fx.shake;
  if (sh > 0.001) camera.position.add(tmpV.set((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh * 0.6, (Math.random() - 0.5) * sh));
  renderer.render(scene, camera);
  if (sh > 0.001) camera.position.sub(tmpV);
}

/* ------------------------------ boot ------------------------------ */
buildWorld(); fitCamera(false); layout(); paintMenu(); refreshUI(); frame();
window.__capsuleReady = true;

// Small read-only hook for automated testing (and curious players).
window.__capsule = {
  version: VERSION, dev: DEV,
  get state() { return state; }, get busy() { return busy; }, get started() { return started; }, get views() { return views; },
  settings, profile, get match() { return match; },
  get selected() { return sel; },
  get musicTheme() { return currentTheme(); },
  screenOf(x, z, yOff = 0.3) {
    const p = world(x, z); p.y += yOff; p.project(camera);
    const r = renderer.domElement.getBoundingClientRect();
    return { x: r.left + (p.x * 0.5 + 0.5) * r.width, y: r.top + (-p.y * 0.5 + 0.5) * r.height };
  },
  select: (id) => select(id),
  quit: () => quitFight()
};
if (DEV) { const v = $('ver'); if (v) { v.textContent += ' · DEV MODE'; v.style.color = '#ffb347'; } }
