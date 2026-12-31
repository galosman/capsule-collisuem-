// Capsule Coliseum — 3D models and board visuals (Three.js).
import * as THREE from '../vendor/three.module.min.js';
import { isDome } from './domes.js';
import { buildDome } from './domeLook.js';
import { CONFIG, SIZE } from './rules.js';
import { NEW_MONSTERS, buildNewMonsterMesh } from './newMonstersData.js';
import { buildEnforcerMesh } from './giantMonstersData.js';
import { PET_BODY, buildPetMesh } from './quotaBeastMesh.js';
import { buildSerpentMesh } from './serpentModel.js';
import { lookOf, buildObstacle } from './arenaLook.js';
import { tileTexture, lavaEmissiveTexture } from './arenaTex.js';
import { buildCommanderBody } from './commanderModels.js';
import { rivalById } from './ladderRivals.js';
import { advisorOf } from './fieldCommanders.js';
import { fullCanvas } from './rivalSprites.js';
import { HUMANS_CONFIG, DEVOTEES, ORPHANS, buildHumanMesh } from './humansData.js';
import { WALL_CONFIG, buildWallMesh } from './wallMonsterData.js';
import { townsperson } from './townsperson.js';
import { kindOf, turnOf } from './inkTiles.js';
import { art } from './artStyle.js';
import { blockerFeet, inkTrees } from './inkObjects.js';
import { skinOf, looksOf, skinUniforms, recolor } from './skins.js';
import { buildBillboard, buildTeamBase, hasSpriteArt } from './inkSprites.js';

export const TS = 1.35;
// Board centre offset; follows the live board size (8 to 12).
export const half = () => (SIZE - 1) / 2;
export const terrainHeight = (x, z) => Math.sin(x * 1.7 + z * 0.6) * 0.055 + Math.cos(z * 1.3 - x * 0.35) * 0.045;
export const world = (x, z) => { const h = half(); return new THREE.Vector3((x - h) * TS, terrainHeight(x, z), (z - h) * TS); };

export const mat = (color, roughness = 0.55, metalness = 0.05, emissive = 0x000000, ei = 0.45) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity: ei });

const shared = {
  gold: mat(0xffd77b, 0.3, 0.65, 0x8a5412),
  dark: mat(0x17243a, 0.4, 0.55),
  white: mat(0xe8f2ff, 0.3, 0.15),
  blue: mat(0x258cff, 0.28, 0.5, 0x064caa),
  red: mat(0xf04458, 0.28, 0.5, 0x8e1020)
};

let softTex = null;
export function softTexture() {
  if (softTex) return softTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.35, 'rgba(255,255,255,.55)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  softTex = new THREE.CanvasTexture(c);
  return softTex;
}

/* ------------------------------ units ------------------------------ */

// Colossus units span several tiles: a wide team base and a wide invisible tap target.
function createGiantModel(type, team) {
  const fp = CONFIG.monsters[type].footprint, w = fp.cols * TS, d = fp.rows * TS;
  const root = new THREE.Group();
  const tall = CONFIG.monsters[type].tall || 1.9, body = type === 'aethelSerpent' ? buildSerpentMesh(THREE) : buildEnforcerMesh(THREE, team, TS).children[0];
  root.add(body);
  const teamMat = team === 'player' ? shared.blue : shared.red;
  const base = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.1, d - 0.2), teamMat); base.position.y = 0.05; base.receiveShadow = true; root.add(base);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, 0.04, d - 0.14), mat(team === 'player' ? 0x7dcaff : 0xffa1ad, 0.3, 0.5, team === 'player' ? 0x2a7fd0 : 0xd0455a, 0.8));
  rim.position.y = 0.02; root.add(rim);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(w - 0.15, Math.min(2.4, tall), d - 0.25), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  hit.position.y = Math.min(2.4, tall) / 2; root.add(hit);
  root.userData = { body, spin: body.userData.sway ? [{ o: body, kind: 'sway' }] : [], hit, rim, base, giant: true };
  return root;
}

// v2.46 ink style: 3D pieces stand on the same brushed ink ring + ink shadow as the sprites (indigo ally, vermilion
// enemy; an oval over both tiles for a Colossus) instead of the glossy team cylinder.
function inkBase(root, type, team, cmd) {
  const ud = root.userData;
  for (const o of [ud.base, ud.rim]) if (o && o.parent === root) root.remove(o);
  const fp = CONFIG.monsters[type] && CONFIG.monsters[type].footprint;
  const b = buildTeamBase(team, fp && (fp.cols > 1 || fp.rows > 1) ? fp : null, cmd ? 1.08 : 1);
  root.add(b.group); ud.base = b.group; ud.rim = b.ring;
}
// v2.62 recolours (skins.js): main.js says which of YOUR units wear theirs; the enemy never does.
let skinWorn = () => false;
export const initSkins = (worn) => { skinWorn = worn; };
// v2.81 a fight can dress its enemies as local people (zone encounter `looks`): { unit type: { art: manifest id, name } }.
let foeLooks = null;
export const setFoeLooks = (looks) => { foeLooks = looks || null; };
export const foeLook = (type, team) => { const l = team === 'enemy' && foeLooks && foeLooks[type]; return l && art.ink && hasSpriteArt(l.art) ? { name: l.name, art: l.art, rules: [] } : null; };
export const wornSkin = (id, team) => foeLook(id, team) || (CONFIG.monsters[id] && CONFIG.monsters[id].skin ? skinOf(CONFIG.monsters[id].skin) : skinOf('npc:' + id) || (team === 'player' ? skinOf(looksOf(id).find(skinWorn)) : null));
// A 3D piece (no sprite): its body materials are swapped for repainted private copies.
export function paintModel(root, skin) {
  if (!skin) return root;
  const U = skinUniforms(skin), made = new Map();
  const paint = (c) => { const h = c.getHex(THREE.SRGBColorSpace); c.setRGB(...recolor(U, (h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255), THREE.SRGBColorSpace); };
  root.userData.body.traverse((o) => {
    if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.material.color) return;
    if (!made.has(o.material)) { const m = o.material.clone(); m.userData = { ...m.userData, shared: false }; paint(m.color); made.set(o.material, m); }
    o.material = made.get(o.material);
  });
  return root;
}
// v2.39: in the ink art style every unit (not props like barricades / ice walls) is a UnitBillboard (inkSprites.js).
export function createModel(type, team, cmd = null, rival = null, adv = null) {
  // v2.41 an advisor holding the back line: the orphan's own piece when it has one, else a portrait standee.
  if (type === 'symbol' && adv && advisorOf(adv) && advisorOf(adv).asCmd) return createModel(type, team, advisorOf(adv).asCmd, rival);   // a commander advising
  if (type === 'symbol' && adv && CONFIG.monsters[adv]) type = adv;
  else if (type === 'symbol' && adv && advisorOf(adv)) return createCommanderModel(null, team, null, adv);
  // v2.45: a unit is a 2D billboard only when it has hand-drawn art (assets/sprites/manifest.json); else its 3D piece
  if (art.ink && (hasSpriteArt(rival || cmd || type) || (!cmd && !rival && foeLook(type, team))) && !(CONFIG.monsters[type] && CONFIG.monsters[type].isProp)) return createInkModel(type, team, cmd, rival);
  const root = createModel3D(type, team, cmd, rival);
  paintModel(root, rival ? null : wornSkin(cmd || type, team));
  if (art.ink && !(CONFIG.monsters[type] && CONFIG.monsters[type].isProp)) inkBase(root, type, team, cmd);
  return root;
}
function inkAura(color) {
  const aura = new THREE.Group(); aura.visible = false;
  const ringM = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.03, 8, 40), ringM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; aura.add(ring);
  const pillar = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color, transparent: true, opacity: 0.35, depthWrite: false }));
  pillar.scale.set(1.4, 2.6, 1); pillar.position.y = 1.1; aura.add(pillar);
  const anim = (T) => { if (!aura.visible) return; const k = 0.5 + 0.5 * Math.sin(T * 4); ring.scale.setScalar(1 + 0.12 * k); ringM.opacity = 0.45 + 0.45 * k; pillar.material.opacity = 0.2 + 0.2 * k; };
  return { aura, anim };
}
function createInkModel(type, team, cmd, rival) {
  const fp = CONFIG.monsters[type] && CONFIG.monsters[type].footprint;
  const root = new THREE.Group(), bb = buildBillboard(type, team, cmd, rival, rival ? null : wornSkin(cmd || type, team));
  root.add(bb.body); if (fp) { bb.plane.position.z = 0.35 * fp.rows; bb.mat.fog = false; }   // a wide body is drawn from its front coil up, so it stands on the front half of its ring; the far haze doesn't grey a boss
  const base = buildTeamBase(team, fp, cmd ? 1.08 : 1); root.add(base.group);
  const hitH = fp ? 1.9 : cmd ? 1.7 : 1.3;   // same tap targets as the 3D pieces (taller ones would swallow tile taps in the shoulder view)
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(fp ? fp.cols * 0.6 : 0.5, fp ? fp.cols * 0.6 : 0.5, hitH, 10), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  if (fp) hit.scale.z = fp.rows / fp.cols;
  hit.position.y = hitH / 2; root.add(hit);
  root.userData = { body: bb.body, spin: [], hit, rim: base.ring, base: base.group, ink: bb, giant: !!fp };
  if (cmd) {
    const r = rival && rivalById(rival), a = inkAura(r ? r.glow : 0xffc23a);
    root.add(a.aura);
    // the white flash sprite is replaced by the sprite's own flash uniform
    const flash = { material: { set opacity(v) { bb.mat.userData.flash.value = v; }, get opacity() { return bb.mat.userData.flash.value; } } };
    Object.assign(root.userData, { cmd, rival, cmdAnim: a.anim, aura: a.aura, flash });
  }
  return root;
}

export function createModel3D(type, team, cmd = null, rival = null) {
  const town = CONFIG.monsters[type] && CONFIG.monsters[type].coat ? CONFIG.monsters[type] : null;
  { const st = CONFIG.monsters[type]; if (st && (st.modelAs || st.look)) type = st.modelAs || st.look; }   // v2.64 story units borrow a body when they have no sprite
  if (CONFIG.monsters[type] && CONFIG.monsters[type].cmdBody) return createCommanderModel(CONFIG.monsters[type].cmdBody, team);   // v2.88 a commander as a plain enemy piece
  if (isDome({ type })) {   // the commander's domes: no base and no tap target, taps go to whoever is inside
    const root = new THREE.Group(), body = buildDome(type, TS); root.add(body);
    root.userData = { body, spin: [], hit: null, giant: true }; return root;
  }
  if (CONFIG.monsters[type] && CONFIG.monsters[type].footprint) return createGiantModel(type, team);
  if ((type === 'symbol' || (CONFIG.monsters[type] && CONFIG.monsters[type].fieldCmd)) && cmd) return createCommanderModel(cmd, team, rival);
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const cfg = CONFIG.monsters[type], element = CONFIG.elements[cfg.element];
  const primary = mat(element.color, 0.38, 0.22, element.color, 0.2);   // v2.23: less self-glow, more real shading
  const accent = mat(team === 'player' ? 0x7bc7ff : 0xff8995, 0.22, 0.7, team === 'player' ? 0x0c5cbb : 0x790d25);
  const metal = mat(type === 'ironKnight' ? 0x9caebe : 0x34455b, 0.3, 0.8), dark = mat(0x172033, 0.48, 0.4);
  const spin = [];
  const sphere = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; body.add(o); return o; };
  const cone = (r, h, m, x, y, z, rot = 0) => { const o = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), m); o.position.set(x, y, z); o.rotation.z = rot; o.castShadow = true; body.add(o); return o; };
  const cyl = (r1, r2, h, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 10), m); o.position.set(x, y, z); o.castShadow = true; body.add(o); return o; };
  if (town) {
    const p = townsperson(town.coat, town.hat); p.root.scale.setScalar(1.12); p.root.position.y = 0.1; p.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); body.add(p.root);
  } else if (HUMANS_CONFIG[type] || DEVOTEES[type] || ORPHANS[type]) {
    // Quota humans + the Scrapper's barricade (humansData.js): people in gear, no capsule sphere under them.
    const built = buildHumanMesh(THREE, type, team);
    for (const o of [...built.body.children]) body.add(o);
    for (const a of built.anim) spin.push({ o: a.o, kind: a.kind });
  } else if (WALL_CONFIG[type]) {
    // v2.31 Rimeback + its Glacier Wall blocks (wallMonsterData.js).
    const built = buildWallMesh(THREE, type, team);
    for (const o of [...built.body.children]) body.add(o);
    for (const a of built.anim) spin.push({ o: a.o, kind: a.kind });
  } else if (PET_BODY[type]) {   // v2.232 the Quota beast until its art is in
    const pet = buildPetMesh(THREE, type); body.add(pet); spin.push({ o: pet, kind: 'sway' });
  } else if (NEW_MONSTERS[type]) {
    // Newer capsules: shared low-poly parts from newMonstersData.js (it brings its own base sphere).
    const built = buildNewMonsterMesh(THREE, type, team), inner = built.children[0];
    for (const o of [...inner.children]) body.add(o);
    for (const a of built.userData.anim) if (a.kind === 'flap') spin.push({ o: a.o, kind: 'flap', s: a.s }); else if (a.kind === 'spin') spin.push({ o: a.o, kind: 'spin', speed: a.speed });
  } else sphere(0.24, dark, 0, 0.25, 0, 1.15, 0.8, 1);
  switch (type) {
    case 'flameDragon':
      sphere(0.29, primary, 0, 0.64, 0, 1.05, 1.15, 1.25); sphere(0.19, primary, 0, 0.93, 0.16, 1, 1, 0.9);
      cone(0.12, 0.45, accent, -0.18, 1.17, 0.1, -0.45); cone(0.12, 0.45, accent, 0.18, 1.17, 0.1, 0.45);
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.8, 3), primary);
        wing.position.set(s * 0.42, 0.67, -0.08); wing.rotation.z = s * -1.15; wing.rotation.x = -0.3; body.add(wing); spin.push({ o: wing, kind: 'flap', s });
        cone(0.08, 0.27, shared.gold, s * 0.11, 0.91, 0.34);
      }
      sphere(0.055, shared.gold, -0.08, 0.94, 0.32); sphere(0.055, shared.gold, 0.08, 0.94, 0.32); break;
    case 'ironKnight': {
      cyl(0.24, 0.3, 0.58, metal, 0, 0.58, 0); sphere(0.25, metal, 0, 0.99, 0); cone(0.09, 0.35, shared.gold, 0, 1.27, 0);
      for (const s of [-1, 1]) { cyl(0.09, 0.12, 0.4, metal, s * 0.29, 0.59, 0); cyl(0.08, 0.1, 0.38, metal, s * 0.14, 0.23, 0); }
      const sword = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.72, 0.1), shared.white); sword.position.set(0.48, 0.72, 0.08); sword.rotation.z = -0.25; body.add(sword); break;
    }
    case 'seaSerpent':
      sphere(0.24, primary, 0, 0.56, 0, 1.2, 0.75, 1.5); sphere(0.19, primary, 0, 0.9, 0.35, 1, 0.8, 1.1);
      for (let i = 0; i < 3; i++) cone(0.12, 0.42, accent, 0, 0.68, -0.25 - i * 0.19, Math.PI);
      for (const s of [-1, 1]) sphere(0.045, shared.white, s * 0.09, 0.96, 0.51); break;
    case 'shadowFiend': {
      sphere(0.25, primary, 0, 0.66, 0, 0.9, 1.2, 0.8); sphere(0.2, dark, 0, 1.02, 0, 1, 0.9, 0.8);
      for (const s of [-1, 1]) { cone(0.12, 0.48, primary, s * 0.17, 1.28, -0.02, s * 0.28); sphere(0.045, shared.gold, s * 0.09, 1.05, 0.17); }
      const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.65, 7), dark); cloak.position.set(0, 0.37, -0.1); body.add(cloak); break;
    }
    case 'forestGolem':
      sphere(0.32, primary, 0, 0.64, 0, 1.2, 1.1, 0.95); sphere(0.24, primary, 0, 1.04, 0, 1, 1, 1);
      for (const s of [-1, 1]) { cyl(0.12, 0.17, 0.45, mat(0x755536), s * 0.35, 0.6, 0); sphere(0.07, shared.gold, s * 0.1, 1.08, 0.2); cone(0.1, 0.32, mat(0x4c8c4c), s * 0.2, 1.32, -0.02, s * 0.35); }
      break;
    case 'symbol': {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.065, 8, 24), shared.gold); ring.rotation.x = Math.PI / 2; ring.position.y = 0.28; body.add(ring);
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), primary); crystal.position.y = 0.78; crystal.rotation.y = 0.4; crystal.castShadow = true; body.add(crystal); spin.push({ o: crystal, kind: 'spin', speed: 1.1 });
      const shards = new THREE.Group(); shards.position.y = 0.7;
      for (let i = 0; i < 4; i++) { const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), shared.gold); const a = i * Math.PI / 2; shard.position.set(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4); shards.add(shard); }
      body.add(shards); spin.push({ o: shards, kind: 'spin', speed: -1.6 }); break;
    }
  }
  const teamMat = team === 'player' ? shared.blue : shared.red;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.47, 0.11, 32), teamMat); base.position.y = 0.09; base.receiveShadow = true; root.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.025, 8, 32), mat(team === 'player' ? 0x7dcaff : 0xffa1ad, 0.3, 0.5, team === 'player' ? 0x2a7fd0 : 0xd0455a, 0.8));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.15; root.add(rim);
  // Generous invisible tap target (raycastable, never drawn).
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.3, 10), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  hit.position.y = 0.65; root.add(hit);
  root.userData = { body, spin, hit, rim, base };
  return root;
}

// gear: Neutral humans show a cog instead of the element dot.
export function makeHpBar(team, elementColor, gear = false) {
  const c = document.createElement('canvas'); c.width = 160; c.height = 32;
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.scale.set(1.0, 0.2, 1); sprite.position.y = 1.7; sprite.renderOrder = 10;
  const hex = '#' + elementColor.toString(16).padStart(6, '0');
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  // cut (0-1): the bottom of the bar that no longer counts this turn (London Beak): blacked out, with a red line
  const drawCut = (x, w, cut) => {
    const e = x + w * cut; g.fillStyle = '#140a0c'; g.fillRect(x, 10, w * cut, 12);
    g.strokeStyle = '#8a1a24'; g.lineWidth = 2; g.save(); g.beginPath(); g.rect(x, 10, w * cut, 12); g.clip(); g.beginPath(); for (let i = x - 10; i < e; i += 8) { g.moveTo(i, 24); g.lineTo(i + 12, 8); } g.stroke(); g.restore();
    g.fillStyle = '#ff2030'; g.fillRect(e - 2, 4, 4.5, 24);
  };
  // v2.156 fore = { to (0-1), ko }: what the picked action takes off (hatched red on white) or adds (green); a skull = a sure KO
  const drawFore = (x, w, frac, f) => {
    const a = x + w * Math.min(frac, f.to), b = x + w * Math.max(frac, f.to), heal = f.to > frac; if (b - a > 0.5) {
      g.save(); g.beginPath(); g.rect(a, 10, b - a, 12); g.clip(); g.fillStyle = heal ? '#43d17a' : '#fff3ee'; g.fillRect(a, 10, b - a, 12);
      if (!heal) { g.strokeStyle = '#e8213f'; g.lineWidth = 4; g.beginPath(); for (let i = a - 14; i < b + 2; i += 9) { g.moveTo(i, 24); g.lineTo(i + 14, 8); } g.stroke(); }
      g.restore(); g.fillStyle = '#fff'; g.fillRect((heal ? b : a) - 1.5, 7, 3, 18);
    }
    if (!f.ko) return;
    g.fillStyle = '#c4122e'; g.beginPath(); g.arc(16, 16, 15.5, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 13.5, 9, 0, 7); g.fill(); g.fillRect(11.5, 19, 9, 7);
    g.fillStyle = '#c4122e'; for (const s of [-1, 1]) { g.beginPath(); g.arc(16 + s * 3.8, 13.5, 2.7, 0, 7); g.fill(); } g.fillRect(15.3, 17, 1.5, 3); for (const q of [13.6, 17.1]) g.fillRect(q, 22, 1.3, 4);
  };
  const draw = (frac, ghost, cut, fore) => {
    g.clearRect(0, 0, 160, 32);
    if (art.ink) {   // v2.39 parchment bar, black ink frame, indigo / vermilion fill
      g.fillStyle = '#f3ead8'; rr(17, 7, 138, 18, 4); g.fill();
      if (ghost > frac) { g.fillStyle = '#1b181455'; g.fillRect(21, 11, 130 * Math.max(0.02, ghost), 10); }
      g.fillStyle = frac > 0.3 ? (team === 'player' ? '#3556e8' : '#e2401c') : '#b0170c'; g.fillRect(21, 11, 130 * Math.max(0.02, frac), 10);
      g.strokeStyle = '#1b1814'; g.lineWidth = 3.2; rr(17, 7, 138, 18, 4); g.stroke();
      g.lineWidth = 1.2; g.beginPath(); g.moveTo(20, 27.5); g.lineTo(150, 28.5); g.stroke();   // a brush underline
      if (gear) { g.fillStyle = '#1b1814'; g.beginPath(); g.arc(14, 16, 11, 0, 7); g.fill(); g.fillStyle = '#f3ead8'; g.font = '900 15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⚙', 14, 17); }
      else { g.fillStyle = hex; g.beginPath(); g.arc(14, 16, 10, 0, 7); g.fill(); g.strokeStyle = '#1b1814'; g.lineWidth = 3; g.stroke(); }
      if (cut) drawCut(21, 130, cut);
      if (fore) drawFore(21, 130, frac, fore);
      tex.needsUpdate = true; return;
    }
    g.fillStyle = '#0b1220e6'; rr(16, 6, 140, 20, 8); g.fill();
    if (ghost > frac) { g.fillStyle = '#ffffffcc'; rr(20, 10, 132 * Math.max(0.02, ghost), 12, 5); g.fill(); }
    const col = frac > 0.5 ? (team === 'player' ? '#3fb0ff' : '#ff5a72') : frac > 0.25 ? '#ffc247' : '#ff4040';
    g.fillStyle = col; rr(20, 10, 132 * Math.max(0.02, frac), 12, 5); g.fill();
    g.strokeStyle = '#dbeafe'; g.lineWidth = 2; rr(16, 6, 140, 20, 8); g.stroke();
    if (gear) {   // cog: 8 teeth around a ring
      g.fillStyle = '#0b1220'; g.beginPath(); g.arc(14, 16, 13, 0, 7); g.fill();
      g.fillStyle = hex; g.save(); g.translate(14, 16);
      for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillRect(-2.5, -12.5, 5, 6); }
      g.restore(); g.beginPath(); g.arc(14, 16, 8.5, 0, 7); g.fill();
      g.fillStyle = '#0b1220'; g.beginPath(); g.arc(14, 16, 3.5, 0, 7); g.fill();
    } else { g.fillStyle = hex; g.beginPath(); g.arc(14, 16, 11, 0, 7); g.fill(); g.strokeStyle = '#0b1220'; g.lineWidth = 3; g.stroke(); }
    if (cut) drawCut(20, 132, cut);
    if (fore) drawFore(20, 132, frac, fore);
    tex.needsUpdate = true;
  };
  return { sprite, draw, tex };
}

/* ------------------------------ board ------------------------------ */

let spillGeo = null;
const lavaSpillGeo = () => spillGeo || (spillGeo = Object.assign(new THREE.PlaneGeometry(TS * 1.9, TS * 1.9), { userData: { shared: true } }));
function seeded(n) { let a = n; return () => { a = (a * 1664525 + 1013904223) | 0; return ((a >>> 0) / 4294967296); }; }

// theme: 'coliseum' | 'khemet' | 'ashford' | 'azurea' (arenaLook.js). Tiles share geometry and materials
// (only animated lava/water tiles get their own), and all tile outlines are one line mesh, so a 12x12 board
// costs about the same number of draw calls as the old 8x8 one.
export function buildBoard(board, theme = 'coliseum') {
  const look = lookOf(theme), n = board.length, HALF = (n - 1) / 2;
  const group = new THREE.Group();
  const anim = [];            // per-frame animators: (t) => void
  const tileMeshes = [];
  const depth = look.tileDepth || 0.18;
  let gone = 0; while (gone < n / 2 && board.every((row) => row[gone] === 'Void' && row[n - 1 - gone] === 'Void')) gone++;   // a narrow map: nothing at its sides
  if (look.frame) {
    const base = new THREE.Mesh(new THREE.BoxGeometry((n - 2 * gone) * TS + 0.55, 0.42, n * TS + 0.55), mat(look.baseColor || 0x17243a, 0.65, 0.3));
    base.position.y = -0.28; base.receiveShadow = true; group.add(base);
    // Gold frame around the edge (four bars, so it never pokes through the tiles).
    const S = n * TS + 0.55, W = S - 2 * gone * TS, fm = look.frameColor ? mat(look.frameColor, 0.6, 0.5) : mat(0xb8934d, 0.35, 0.7, 0x3a280a, 0.5);
    for (const [w, d, px, pz] of [[W + 0.2, 0.2, 0, S / 2], [W + 0.2, 0.2, 0, -S / 2], [0.2, S + 0.2, W / 2, 0], [0.2, S + 0.2, -W / 2, 0]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), fm); bar.position.set(px, -0.12, pz); bar.castShadow = true; group.add(bar);
    }
  }
  const rnd = seeded(7 + n);
  const stones = [], feet = [], woods = [];
  const tileGeo = new THREE.BoxGeometry(TS - 0.045, depth, TS - 0.045);
  const mats = new Map();
  const baseOf = (type) => (look.tiles[type] !== undefined ? look.tiles[type] : CONFIG.terrain[type].color);
  const tileMat = (type, odd) => {
    const k = type + odd;
    if (!mats.has(k)) {
      // v2.23: procedural texture (grain, cracks, cobbles, seams + grout/bevel) carries the colour; odd tiles a touch lighter.
      // v2.64: look.wet = roughness of rain-soaked ground (Azurea): the neon rim / fill lights streak across it.
      const ice = type === 'Ice', wet = look.wet && type === 'Plains';
      const m = mat(odd ? 0xffffff : 0xe6e6e6, ice ? 0.2 : wet ? look.wet : 0.86, ice ? 0.15 : wet ? 0.15 : 0.02, ice ? 0x2a5a7a : 0x000000, ice ? 0.35 : 0.4);
      m.map = tileTexture(theme, type, baseOf(type), odd);
      mats.set(k, m);
    }
    return mats.get(k);
  };
  const edgePts = [], big = n > 12, floor = new Map();   // big maps: the plain tiles of one kind are one instanced mesh, or 24x24 would be 500+ draw calls
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      const type = board[z][x], h = terrainHeight(x, z);
      if (type === 'Void') continue;            // a gap: no tile at all (Azurea shows the clouds below)
      const groundType = type === 'Pillar' || type === 'Crate' || type === 'Steam' ? 'Plains' : type;   // steam is drawn on top (ventLook.js)
      const animated = groundType === 'Lava' || groundType === 'Water';
      let m;
      if (animated) {   // own material (pulses), shared textures
        const lava = groundType === 'Lava', v = (x + z) % 2;
        m = mat(0xffffff, lava ? 0.7 : 0.35, lava ? 0.05 : 0.2, lava ? (look.lavaEmissive || 0xff5a1a) : 0x0b3c66, lava ? 1.0 : 0.4);
        m.map = tileTexture(theme, groundType, baseOf(groundType), v);
        if (lava) { m.emissive.setHex(0xff6a2a); m.emissiveMap = lavaEmissiveTexture(theme, v); }
      } else m = tileMat(groundType, (x + z) % 2);
      const turn = art.ink ? turnOf(kindOf(theme, groundType), x, z) : 0;
      if (big && !animated) { if (!floor.has(m)) floor.set(m, []); floor.get(m).push({ x, z, type, turn, y: h + 0.03 - depth / 2 }); }
      else {
      const mesh = new THREE.Mesh(tileGeo, m);
      mesh.position.set((x - HALF) * TS, h + 0.03 - depth / 2, (z - HALF) * TS);
      mesh.rotation.y = turn;
      mesh.receiveShadow = true; mesh.userData = { x, z, type };   // flat tiles don't cast: saves a shadow draw per tile
      group.add(mesh); tileMeshes.push(mesh);
      }
      const cx = (x - HALF) * TS, cz = (z - HALF) * TS, y = h + 0.035, e = (TS - 0.045) / 2;
      edgePts.push(cx - e, y, cz - e, cx + e, y, cz - e, cx + e, y, cz - e, cx + e, y, cz + e, cx + e, y, cz + e, cx - e, y, cz + e, cx - e, y, cz + e, cx - e, y, cz - e);
      if (art.ink) {   // v2.39 ink blocks: the four vertical corners too, still one line mesh for the whole board
        const yb = h + 0.03 - depth;
        for (const [ax, az] of [[-e, -e], [e, -e], [e, e], [-e, e]]) edgePts.push(cx + ax, y, cz + az, cx + ax, yb, cz + az);
      }
      const p = world(x, z);
      if (type === 'Pillar' || type === 'Crate') {
        const o = buildObstacle(type, theme, x, z);
        o.obj.position.set(p.x, h + 0.03, p.z); o.obj.userData.occ = true; group.add(o.obj); feet.push({ x: p.x, y: h + 0.036, z: p.z });
        if (o.anim) anim.push(o.anim);
      } else if (type === 'Forest' && art.ink) { woods.push({ x: p.x, y: h + 0.03, z: p.z, tx: x, tz: z });   // v2.98 painted trees, one draw call
      } else if (type === 'Forest') {
        for (let i = 0; i < 3; i++) {
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.32, 5), mat(0x64452c));
          const crown = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 6), mat(0x286b43));
          trunk.position.set(p.x - 0.25 + i * 0.22, h + 0.15, p.z - 0.18 + (i % 2) * 0.3);
          crown.position.set(trunk.position.x, h + 0.48, trunk.position.z);
          trunk.castShadow = crown.castShadow = true; group.add(trunk, crown);
          const ph = rnd() * 6; anim.push((t) => { crown.rotation.z = Math.sin(t * 1.3 + ph) * 0.05; });
        }
      } else if (type === 'Lava') {
        const glowColor = theme === 'khemet' || theme.startsWith('aethel') ? 0xff2a4a : 0xff6a20;
        // additive heat haze over the rift + a soft red underglow that spills onto neighbouring tiles
        const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: glowColor, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
        glow.position.set(p.x, h + 0.35, p.z); glow.scale.set(1.3, 0.9, 1); group.add(glow);
        const spill = new THREE.Mesh(lavaSpillGeo(), new THREE.MeshBasicMaterial({ map: softTexture(), color: glowColor, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
        spill.rotation.x = -Math.PI / 2; spill.position.set(p.x, h + 0.045, p.z); group.add(spill);
        const ph = rnd() * 6;
        anim.push((t) => { const k = 0.5 + 0.5 * Math.sin(t * 1.8 + ph); m.emissiveIntensity = 0.7 + k * 0.9; glow.material.opacity = 0.18 + k * 0.25; spill.material.opacity = 0.22 + k * 0.2; glow.position.y = h + 0.3 + k * 0.12; });
      } else if (type === 'Water') {
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 24), new THREE.MeshBasicMaterial({ color: 0x8fd6ff, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
        ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, h + 0.045, p.z); group.add(ring);
        const ph = rnd() * 6;
        anim.push((t) => { const k = ((t * 0.45 + ph) % 1); ring.scale.setScalar(0.7 + k * 2.2); ring.material.opacity = 0.32 * (1 - k); m.emissiveIntensity = 0.35 + Math.sin(t * 1.4 + ph) * 0.12; });
      } else if (type === 'Ice') {
        // two pale streaks so ice reads as slippery even in screenshots
        for (let i = 0; i < 2; i++) {
          const st = new THREE.Mesh(new THREE.PlaneGeometry(0.75 - i * 0.3, 0.07), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }));
          st.rotation.x = -Math.PI / 2; st.rotation.z = 0.6; st.position.set(p.x - 0.1 + i * 0.25, h + 0.04, p.z - 0.15 + i * 0.3); group.add(st);
        }
      } else {
        for (let i = 0; i < 2; i++) stones.push({ x: p.x + (rnd() - 0.5) * 1.0, y: h + 0.03, z: p.z + (rnd() - 0.5) * 1.0, s: 0.04 + rnd() * 0.05, r: rnd() * 6 });
      }
    }
  }
  for (const [m, at] of floor) {
    const inst = new THREE.InstancedMesh(tileGeo, m, at.length), o = new THREE.Object3D();
    at.forEach((t, i) => { o.position.set((t.x - HALF) * TS, t.y, (t.z - HALF) * TS); o.rotation.y = t.turn; o.updateMatrix(); inst.setMatrixAt(i, o.matrix); });
    inst.receiveShadow = true; inst.userData.at = at; group.add(inst); tileMeshes.push(inst);
  }
  const eg = new THREE.BufferGeometry(); eg.setAttribute('position', new THREE.Float32BufferAttribute(edgePts, 3));
  group.add(new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color: look.edge, transparent: true, opacity: look.edgeOpacity || 0.13 })));
  if (stones.length) {
    const inst = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), mat(look.stone, 0.95, 0), stones.length);
    const d = new THREE.Object3D();
    stones.forEach((s, i) => { d.position.set(s.x, s.y, s.z); d.rotation.set(s.r, s.r * 2, 0); d.scale.set(s.s, s.s * 0.6, s.s); d.updateMatrix(); inst.setMatrixAt(i, d.matrix); });
    inst.receiveShadow = true; group.add(inst);
  }
  if (art.ink && feet.length) group.add(blockerFeet(feet, TS * 1.02));
  if (woods.length) group.add(inkTrees(theme, woods, TS));
  return { group, tileMeshes, anim };
}

// Coliseum dressing: pillars with braziers, a glowing floor ring, drifting embers.
export function buildArena(size = 8) {
  const group = new THREE.Group(), anim = [], k8 = (size * TS / 2 + 4.4) / 9.8;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 48), mat(0x0b1322, 0.9, 0.1));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.52; floor.receiveShadow = true; group.add(floor);
  for (const [r, c, o] of [[9.2, 0x2b6cb0, 0.35], [10.2, 0xc9a35a, 0.25], [14, 0x1b3a63, 0.18]]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.08, 64), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = -0.5; group.add(ring);
  }
  const stone = mat(0x26364f, 0.8, 0.2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12, R = 9.8 * k8;
    const pil = new THREE.Group(); pil.position.set(Math.cos(a) * R, -0.5, Math.sin(a) * R);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.4, 10), stone); col.position.y = 1.2; col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.2, 10), stone); cap.position.y = 2.5;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.16, 0.2, 10), mat(0x3b2a1a, 0.6, 0.5)); bowl.position.y = 2.72;
    const flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: i % 2 ? 0xff9a3c : 0xffb347, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    flame.position.y = 3.0; flame.scale.set(1.0, 1.3, 1);
    pil.add(col, cap, bowl, flame); pil.userData.occ = true; group.add(pil);
    const ph = i * 1.7; anim.push((t) => { const k = 1 + Math.sin(t * 7 + ph) * 0.08 + Math.sin(t * 13 + ph) * 0.05; flame.scale.set(1.0 * k, 1.3 * k, 1); });
  }
  // embers
  const n = 90, pos = new Float32Array(n * 3), seed = [];
  const rnd = seeded(99);
  for (let i = 0; i < n; i++) { const a = rnd() * 6.28, r = 3 + rnd() * 9; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = rnd() * 6; pos[i * 3 + 2] = Math.sin(a) * r; seed.push(rnd() * 6); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: softTexture(), color: 0xffc98a, size: 0.16, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(pts);
  anim.push((t) => { const p = geo.attributes.position; for (let i = 0; i < n; i++) { let y = p.array[i * 3 + 1] + 0.004 + Math.sin(t + seed[i]) * 0.0015; if (y > 6) y = 0; p.array[i * 3 + 1] = y; p.array[i * 3] += Math.sin(t * 0.6 + seed[i]) * 0.0015; } p.needsUpdate = true; });
  return { group, anim };
}

export { THREE };

// Commanders (v2.12) take the Symbol's place: a low-poly leader on the team base, with an idle animation
// (userData.cmdAnim), a ULT-ready aura and a white hit-flash sprite (opacity driven by main.js).
// Ladder rival (v2.19): a pixel-art billboard sprite (always faces the camera, crisp pixels, unlit) on the
// same team base as a commander, with the same ULT aura / hit flash hooks. One quad, one texture: cheap on phones.
function buildRivalBody(id) {
  const r = rivalById(id), body = new THREE.Group(), anims = [];
  const tex = new THREE.CanvasTexture(fullCanvas(id, 4));
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.5, toneMapped: false }));
  spr.center.set(0.5, 0); spr.scale.set(1.2, 1.68, 1); spr.position.y = 0.15; body.add(spr);
  // Idle: a two-frame pixel bob (steps, not smooth) like an old-school sprite.
  anims.push((T) => { spr.position.y = 0.15 + (Math.sin(T * 3.2) > 0 ? 0.03 : 0); });
  const auraColor = r ? r.glow : 0xffd36b;
  const aura = new THREE.Group(); aura.visible = false;
  const ringM = new THREE.MeshBasicMaterial({ color: auraColor, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.035, 8, 40), ringM); ring.rotation.x = Math.PI / 2; ring.position.y = 0.2; aura.add(ring);
  const pillar = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: auraColor, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
  pillar.scale.set(1.5, 2.4, 1); pillar.position.y = 1.0; aura.add(pillar);
  anims.push((T) => { if (!aura.visible) return; const k = 0.5 + 0.5 * Math.sin(T * 4); ring.scale.setScalar(1 + 0.12 * k); ringM.opacity = 0.45 + 0.45 * k; pillar.material.opacity = 0.25 + 0.25 * k; });
  return { body, aura, anim: (T, dt) => { for (const f of anims) f(T, dt); } };
}
// v2.41 advisor: their portrait as a framed standee billboard (one quad, one texture), same hooks as a commander.
function buildAdvisorBody(id) {
  const a = advisorOf(id), body = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 176;
  const g = cv.getContext('2d');
  const paint = (img) => {
    g.clearRect(0, 0, 128, 176);
    g.fillStyle = '#1a1a1f'; g.beginPath(); g.roundRect(2, 2, 124, 172, 14); g.fill();
    if (img) { g.save(); g.beginPath(); g.roundRect(8, 8, 112, 140, 10); g.clip(); const r = Math.max(112 / img.width, 140 / img.height), w = img.width * r, h = img.height * r; g.drawImage(img, 8 + (112 - w) / 2, 8 + (140 - h) * 0.15, w, h); g.restore(); }
    g.strokeStyle = '#9fd8ff'; g.lineWidth = 3; g.beginPath(); g.roundRect(8, 8, 112, 140, 10); g.stroke();
    g.fillStyle = '#eef4ff'; g.font = 'bold 18px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(a.name.toUpperCase(), 64, 168);
  };
  paint(null);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  if (typeof Image !== 'undefined') { const img = new Image(); img.onload = () => { paint(img); tex.needsUpdate = true; }; img.src = a.img; }
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, toneMapped: false }));
  spr.center.set(0.5, 0); spr.scale.set(0.95, 1.31, 1); spr.position.y = 0.2; body.add(spr);
  const aura = new THREE.Group(); aura.visible = false;
  return { body, aura, anim: (T) => { spr.position.y = 0.2 + Math.sin(T * 2) * 0.025; } };
}
function createCommanderModel(cmd, team, rival = null, adv = null) {
  const root = new THREE.Group();
  const built = adv ? buildAdvisorBody(adv) : rival && rivalById(rival) && !rivalById(rival).photo ? buildRivalBody(rival) : buildCommanderBody(THREE, cmd, { mat, softTexture });
  const body = built.body; root.add(body);
  root.add(built.aura);
  const teamMat = team === 'player' ? shared.blue : shared.red;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.11, 32), teamMat); base.position.y = 0.09; base.receiveShadow = true; root.add(base);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.025, 8, 32), mat(team === 'player' ? 0x7dcaff : 0xffa1ad, 0.3, 0.5, team === 'player' ? 0x2a7fd0 : 0xd0455a, 0.8));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.15; root.add(rim);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTexture(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  flash.scale.set(1.3, 2.0, 1); flash.position.y = 0.95; root.add(flash);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.7, 10), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  hit.position.y = 0.85; root.add(hit);
  root.userData = { body, spin: [], hit, rim, base, cmd, rival, cmdAnim: built.anim, aura: built.aura, flash };
  return root;
}
