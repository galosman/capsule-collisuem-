// Cleo's prologue on the walkable map (v2.146): the wagon her brother pulls, the talk over their heads, the carpet on his
// shoulder and the run to the bond office. explore.js calls it each frame; the words and numbers are in wagonStory.js.
// followWagon and hunterStep are pure (tested), the rest draws.
import * as THREE from '../vendor/three.module.min.js';
import { moveCircle, findPath, isSolid } from './hubZones.js';
import { BANTER, BUMPS, SORRY, IDLE, DASH } from './wagonStory.js';

export const ROPE = 1.15;   // from his hands to the middle of the wagon, in cells
// The wagon rolls after him and cuts corners. When something is in the way it hops over it (it must never get stuck):
// that is a bump. w = { x, z, face }, changed in place. Returns true on a bump.
export function followWagon(grid, w, me) {
  let dx = me.x - w.x, dz = me.z - w.z, d = Math.hypot(dx, dz); if (d < 1e-4) return false;
  w.face = Math.atan2(dx, dz); if (d <= ROPE) return false;
  const p = moveCircle(grid, w, dx / d * (d - ROPE), dz / d * (d - ROPE), 0.26); w.x = p.x; w.z = p.z;
  dx = me.x - w.x; dz = me.z - w.z; d = Math.hypot(dx, dz); if (d <= ROPE + 0.4) return false;
  w.x = me.x - dx / d * ROPE; w.z = me.z - dz / d * ROPE; return true;
}
// One of the guards behind them: the shortest way to him, a new look at it every 0.35 s. True = got him.
export function hunterStep(grid, h, me, step, dt) {
  const d = Math.hypot(me.x - h.x, me.z - h.z); if (d < 0.62) return true;
  h.look = (h.look || 0) - dt;
  if (h.look <= 0 || !h.path) { h.look = 0.35; h.path = findPath(grid, { x: Math.floor(h.x), z: Math.floor(h.z) }, { x: Math.floor(me.x), z: Math.floor(me.z) }) || []; }
  if (h.path.length && Math.hypot(h.path[0].x + 0.5 - h.x, h.path[0].z + 0.5 - h.z) < 0.15) { h.path.shift(); return false; }   // a frame per corner, like his own path walking: fair on a slow phone
  const to = h.path.length ? { x: h.path[0].x + 0.5, z: h.path[0].z + 0.5 } : me, dx = to.x - h.x, dz = to.z - h.z, l = Math.hypot(dx, dz) || 1, s = Math.min(l, step);
  h.x += dx / l * s; h.z += dz / l * s; h.face = Math.atan2(dx, dz); return false;
}

const geo = { box: new THREE.BoxGeometry(1, 1, 1), roll: new THREE.CylinderGeometry(1, 1, 1, 14), wheel: new THREE.CylinderGeometry(1, 1, 1, 12), eye: new THREE.SphereGeometry(1, 8, 6) };
const lam = (c) => new THREE.MeshLambertMaterial({ color: c }), glow = (c) => new THREE.MeshBasicMaterial({ color: c });
function part(g, shape, mat, x, y, z, sx, sy, sz, rx = 0, rz = 0) { const m = new THREE.Mesh(geo[shape], mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, 0, rz); g.add(m); return m; }
// A rolled carpet along z, its front end at +z: gold bands, a dark hole, and in Cleo's a pair of eyes.
export function carpetRoll(color, len, r, eyes = false) {
  const g = new THREE.Group(), gold = lam(0xd8a63e);
  part(g, 'roll', lam(color), 0, 0, 0, r, len, r, Math.PI / 2);
  for (const z of [-0.44, -0.36, 0.36, 0.44]) part(g, 'roll', gold, 0, 0, z * len, r * 1.03, len * 0.03, r * 1.03, Math.PI / 2);
  part(g, 'roll', lam(0x140b0c), 0, 0, len / 2, r * 0.62, 0.012, r * 0.62, Math.PI / 2);
  if (eyes) for (const s of [-1, 1]) { part(g, 'eye', glow(0xffffff), s * r * 0.24, r * 0.06, len / 2 + 0.012, r * 0.17, r * 0.13, 0.02); part(g, 'eye', glow(0x14705a), s * r * 0.24, r * 0.06, len / 2 + 0.03, r * 0.07, r * 0.09, 0.015); }
  return g;
}
export function wagonModel(broken = false) {
  const root = new THREE.Group(), body = new THREE.Group(), wood = lam(0x7a5434), dark = lam(0x3a281a), wheels = [];
  part(body, 'box', wood, 0, 0.34, 0, 0.66, 0.08, 1.15); for (const s of [-1, 1]) part(body, 'box', dark, s * 0.33, 0.43, 0, 0.05, 0.14, 1.15); part(body, 'box', dark, 0, 0.43, -0.56, 0.66, 0.14, 0.05);
  for (const [x, z] of [[-0.39, 0.36], [0.39, 0.36], [-0.39, -0.36], [0.39, -0.36]]) { if (broken && x > 0 && z > 0) continue; const w = part(body, 'wheel', dark, x, 0.19, z, 0.19, 0.07, 0.19, 0, Math.PI / 2); part(w, 'box', wood, 0, 0, 0, 1.5, 1.08, 0.24); wheels.push(w); }
  const a = carpetRoll(0x2f5a6a, 1.25, 0.15), b = carpetRoll(0x5a4a2a, 1.2, 0.14); a.position.set(-0.17, 0.52, -0.02); b.position.set(0.18, 0.51, 0.03); body.add(a, b);
  let her = null; if (!broken) { her = carpetRoll(0x8a2436, 1.45, 0.21, true); her.position.set(0.01, 0.8, 0.02); body.add(her); }
  const pole = new THREE.Group(); if (!broken) { part(pole, 'box', dark, 0, 0, 0.3, 0.05, 0.05, 0.62); part(pole, 'box', dark, 0, 0, 0.6, 0.34, 0.05, 0.05); pole.position.set(0, 0.36, 0.55); pole.rotation.x = -0.5; body.add(pole); }
  if (broken) { body.rotation.z = -0.17; body.position.y = -0.04; const w = part(root, 'wheel', dark, 0.85, 0.05, 0.5, 0.19, 0.07, 0.19); part(w, 'box', wood, 0, 0, 0, 1.5, 1.08, 0.24); }
  root.add(body); return { root, body, wheels, her };
}

// The same carpet lying flat, `len` along x.
export function carpetFlat() {
  const root = new THREE.Group(), body = new THREE.Group(); part(body, 'box', lam(0xd8a63e), 0, 0.02, 0, 2.0, 0.03, 1.3); part(body, 'box', lam(0x8a2436), 0, 0.03, 0, 1.86, 0.035, 1.14);
  for (const x of [-0.55, 0, 0.55]) { const m = part(body, 'box', lam(0xd8a63e), x, 0.035, 0, 0.3, 0.036, 0.3); m.rotation.y = Math.PI / 4; const q = part(body, 'box', lam(0x2f5a6a), x, 0.038, 0, 0.2, 0.037, 0.2); q.rotation.y = Math.PI / 4; }
  root.add(body); return { root, body };
}

// ctx (from explore.js): me, built(), zone(), grid(), mission(), X, Z, sfx, bubble, quake(n), puff, toast, person(n), blob(r), face(v), caught(back)
export function createWagonPlay(ctx) {
  const { me, sfx } = ctx, w = { x: 0, z: 0, face: 0 };
  let T = 0, bumps = 0, wait = 0, hop = 0, still = 0, idle = 0, roll = 0, squeak = 0, sweat = 0, talk = null, last = null;
  const played = new Set(), jolted = new Set(), drops = [];
  let dash = null, un = null;   // un = she is rolling out
  const say = (lines, gap = 2.3) => { talk = { lines, i: 0, until: T + gap, gap }; };
  const count = () => { const m = ctx.mission(); if (!m) return 0; let n = 0; while (n < 40 && m.has('bump:' + (n + 1))) n++; return n; };
  function bump() {
    if (T < wait) return; wait = T + 2.2; hop = 1; ctx.quake(0.45); sfx.thud(); ctx.puff(w.x, w.z, 0xb8a890, 0.8);
    const m = ctx.mission(); bumps = count() + 1; if (m && bumps <= 40) m.set('bump:' + bumps);
    if (talk && talk.lines.length > 2) return;   // a longer exchange is not cut off, it still counts
    const i = bumps <= BUMPS.length ? bumps - 1 : 2 + (bumps - 3) % (BUMPS.length - 2);
    say(bumps % 2 ? [['carpet', BUMPS[i]], ['bro', SORRY[(bumps >> 1) % SORRY.length]]] : [['carpet', BUMPS[i]]], 1.7);
  }
  function drip(near) {   // he is very calm
    const b = ctx.built(); let d = drops.find((q) => q.t >= 1); if (!d) { if (drops.length > 7) return; d = { m: new THREE.Mesh(geo.eye, new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true })) }; drops.push(d); }
    d.t = 0; d.x = me.x; d.z = me.z; d.side = Math.random() < 0.5 ? -1 : 1; if (d.m.parent !== b.scene) b.scene.add(d.m); sweat = T + (near ? 0.35 : 1.3);
  }
  function endDash() { if (!dash) return; for (const h of dash.hunters) dash.scene.remove(h.v.root); dash = null; }
  // Justin: the scene at the table starts with her rolling out of the carpet. Off his shoulder, over the floor, open, and there she is.
  function stepUnroll(dt) {
    const u = un, k = (a, b) => Math.max(0, Math.min(1, (u.t - a) / (b - a))), to = u.to, dx = to[0] - u.x, dz = to[1] - u.z, yaw = Math.atan2(-dz, dx); u.t += dt;
    const fall = k(0, 0.3), go = k(0.25, 1.15), open = k(1.1, 1.65), up = k(1.35, 1.8), e = 1 - (1 - go) ** 2;
    u.turn.position.set(ctx.X(u.x + dx * e), 1.5 - 1.3 * fall * fall + Math.sin(go * Math.PI * 2) * 0.05, ctx.Z(u.z + dz * e)); u.turn.rotation.y = yaw; u.roll.rotation.set(0, 0, -e * Math.hypot(dx, dz) / 0.2); u.turn.scale.setScalar(Math.max(0.01, 1 - open)); u.turn.visible = open < 1;
    if (go > 0 && !u.hit) { u.hit = true; sfx.thud(); ctx.quake(0.3); ctx.puff(u.x, u.z, 0xb8a890, 1); }
    u.rug.root.visible = open > 0; u.rug.body.scale.set(Math.max(0.01, open), 1, 1);
    if (up > 0 && !u.out) { u.out = true; sfx.swoosh ? sfx.swoosh() : sfx.move(); ctx.puff(to[0], to[1], 0xd8a63e, 1.4); }
    u.her.root.visible = up > 0; u.her.root.scale.setScalar(0.3 + 0.7 * up); u.her.root.position.y = Math.sin(up * Math.PI) * 0.35; ctx.face(u.her);
    if (u.t > 0.1 && ctx.built().scene !== u.scene) un = null;   // the place was built anew: rug and Cleo belong to it now
  }
  return {
    get busy() { return !!un; },
    unroll() {
      const b = ctx.built(), m = ctx.mission(); if (!b.roll || !m) return; const to = m.def.rug;
      const turn = new THREE.Group(), roll = b.roll, rug = carpetFlat(), her = ctx.person({ art: 'cleoHood', coat: 0xf0ece0, hat: 0xf0ece0 }); roll.removeFromParent(); roll.position.set(0, 0, 0); turn.add(roll); b.roll = null;
      rug.root.position.set(ctx.X(to[0]), 0, ctx.Z(to[1])); her.root.add(ctx.blob(0.26)); her.root.position.set(ctx.X(to[0]), 0, ctx.Z(to[1] - 0.1)); rug.root.visible = her.root.visible = false; b.scene.add(turn, rug.root, her.root);
      un = { t: 0, x: me.x, z: me.z, to, turn, roll, rug, her, scene: b.scene };
    },
    get dash() { return dash && { hunters: dash.hunters.map((h) => [h.x, h.z]), t: dash.t }; }, get at() { return ctx.zone().wagon ? { ...w } : null; }, bumps: count, bump,
    get speed() { return dash ? dash.s.pace : 1; },
    reset() { endDash(); un = null; const z = ctx.zone(); talk = null; still = idle = 0; w.x = me.x - Math.sin(me.face) * ROPE; w.z = me.z - Math.cos(me.face) * ROPE; if (isSolid(ctx.grid(), w.x, w.z)) { w.x = me.x; w.z = me.z; } if (last !== z.id) { played.clear(); jolted.clear(); last = z.id; } },
    build(zone, player) {   // pieces of a freshly built place
      const out = {};
      if (zone.wagon) { out.wagon = wagonModel(); out.wagon.root.add(ctx.blob(0.5)); }
      if (zone.carry) { out.roll = carpetRoll(0x8a2436, 1.5, 0.2, true); out.roll.position.set(0, 1.5, 0); player.root.add(out.roll); out.wreck = wagonModel(true); out.wreck.root.position.set(ctx.X(zone.carry.wreck[0]), 0, ctx.Z(zone.carry.wreck[1])); out.wreck.root.rotation.y = 0.5; }
      if (zone.rug) { out.rug = carpetFlat(); out.rug.root.position.set(ctx.X(zone.rug.at[0]), 0, ctx.Z(zone.rug.at[1])); }
      return out;
    },
    start(s) {
      const b = ctx.built(); endDash();
      dash = { s, t: 0, said: 0, scene: b.scene, hunters: s.hunters.map(([art, x, z, wait]) => { const v = ctx.person({ art, coat: 0x6a2430, hat: 0x2a1418 }); v.root.add(ctx.blob(0.3)); b.scene.add(v.root); return { v, x, z, wait, face: 0 }; }) };
      sfx.windup(); ctx.toast('<b>RUN!</b><br>Don\'t let them look inside.', 1700); talk = null;
    },
    end: endDash,
    // moved = he took a step this frame; blockedHard = he walked straight into something
    step(dt, blockedHard, quiet) {
      T += dt; const z = ctx.zone(), b = ctx.built(), g = ctx.grid();
      if (un) stepUnroll(dt);
      if (b.wagon) {
        const x0 = w.x, z0 = w.z, hit = followWagon(g, w, me), went = Math.hypot(w.x - x0, w.z - z0), v = b.wagon;
        if (!quiet) {
          if (hit || blockedHard) bump();
          for (const [i, j] of z.wagon.jolts.entries()) if (!jolted.has(i) && went && Math.hypot(w.x - j[0], w.z - j[1]) < 0.9) { jolted.add(i); wait = 0; bump(); }
          if (went > 0.0005) { still = 0; if ((squeak += went) > 1.5) { squeak = 0; sfx.squeak(); } } else still += dt;
          if (!talk) { const q = BANTER.find((e, i) => !played.has(i) && Math.hypot(me.x - e.at[0], me.z - e.at[1]) < e.r); if (q) { played.add(BANTER.indexOf(q)); say(q.lines); } else if (still > 6) { say([IDLE[idle++ % IDLE.length]], 2.6); still = 1; } }
        }
        hop = Math.max(0, hop - dt * 3.2); roll += went / 0.19;
        v.root.position.set(ctx.X(w.x), 0, ctx.Z(w.z)); v.root.rotation.y = w.face; v.body.position.y = Math.sin(hop * Math.PI) * 0.3 + (went ? Math.abs(Math.sin(roll * 1.5)) * 0.015 : 0); v.body.rotation.z = Math.sin(hop * 9) * 0.1 * hop + Math.sin(roll) * 0.012;
        for (const o of v.wheels) o.rotation.x = roll;
        if (v.her) { v.her.rotation.y = Math.sin(hop * 12) * 0.16 * hop; v.her.position.y = 0.8 + Math.sin(hop * Math.PI) * 0.16; }
      }
      if (z.whispers && !quiet && !talk) { const q = z.whispers.find((e) => !played.has(e) && Math.hypot(me.x - e.at[0], me.z - e.at[1]) < e.r); if (q) { played.add(q); say(q.lines, 2.2); } }   // v2.148 quiet words in passing (coldStory.js)
      if (b.roll) { b.roll.rotation.set(0, 0.35, 0); b.roll.position.y = 1.5 + (me.moving ? Math.abs(Math.sin(T * 12)) * 0.09 : 0); }
      if ((b.wagon || b.roll) && !quiet && T > sweat) drip(dash || z.npcs.some((n) => n.art && /RedCloak|Lookout|Brute/.test(n.art) && Math.hypot(me.x - n.x, me.z - n.z) < 4));
      for (const d of drops) if (d.t < 1) { d.t += dt * 1.6; const k = Math.min(1, d.t); d.m.position.set(ctx.X(d.x) + d.side * (0.25 + k * 0.35), 1.75 + k * 0.5 - k * k * 1.1, ctx.Z(d.z)); d.m.scale.set(0.035, 0.055, 0.035); d.m.material.opacity = 1 - k * k; d.m.visible = k < 1; }
      if (talk && T > talk.until) { if (++talk.i >= talk.lines.length) talk = null; else talk.until = T + talk.gap; }
      if (dash && !quiet) {
        dash.t += dt; if (!talk && dash.t > 0.7 + dash.said * 1.5) say([DASH[dash.said++ % DASH.length]], 1.35);
        for (const h of dash.hunters) {
          if (dash.t < h.wait) h.face = Math.atan2(me.x - h.x, me.z - h.z);
          else if (hunterStep(g, h, me, ctx.speed * dash.s.hunt * dt, dt)) { const s = dash.s; endDash(); talk = null; ctx.caught(s); return; }
        }
        const t = dash.s; if (Math.hypot(me.x - t.to[0], me.z - t.to[1]) < t.r) { endDash(); talk = null; ctx.arrived(t); return; }
      }
      if (dash) for (const h of dash.hunters) { h.v.root.position.set(ctx.X(h.x), 0, ctx.Z(h.z)); h.v.root.rotation.y = h.face; h.v.body.position.y = dash.t > h.wait ? Math.abs(Math.sin(T * 13 + h.x)) * 0.08 : 0; ctx.face(h.v); }
    },
    bubbles() {
      const b = ctx.built(), hush = ctx.zone().whispers; if (!talk || (!b.wagon && !b.roll && !hush)) return false;
      const [who, text] = talk.lines[talk.i], her = who === 'carpet', at = who === 'bro' && hush && b.mates[0] ? b.mates[0] : me;
      if (hush) { ctx.bubble('wagon', text, ctx.X(at.x), 2.3, ctx.Z(at.z), ''); return true; }
      if (her && b.wagon) ctx.bubble('wagon', text, ctx.X(w.x), 1.35, ctx.Z(w.z), 'her'); else ctx.bubble('wagon', text, ctx.X(me.x), her ? 2.2 : 2.3, ctx.Z(me.z), her ? 'her' : '');
      return true;
    }
  };
}
