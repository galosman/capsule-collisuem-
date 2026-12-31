// Puffy & Ruffy on screen (v2.233, numbers and words: sphinxBull.js): how they turn into the beast, Ruffy's charge, the leash, the ULT,
// and people being thrown back (`pushed`, also used by the Enforcer's slam).   const pair = createPairPlay({...}) in main.js
import * as THREE from '../vendor/three.module.min.js';
import { PAIR_WORDS } from './sphinxBull.js';

const VIOLET = 0x9a4aff, DARK = 0x4a2478, FIRE = 0xff7a3a;
export function createPairPlay(k) {
  const { unit, views, at, posAt, world, up, name, unseen, sfx, tween, ease, wait, faceTo, hit, finish, rest, log, sync, camWait, chat, alive } = k;
  const side = (u) => (u.team === 'player' ? 'p' : 'e'), said = new Set();
  // Puffy shouts, Ruffy barks. The change and the ULT always, the two skills once per fight.
  function say(u, what) {
    const c = chat(); if (!c || unseen(u) || (said.has(u.id + what) && what !== 'ult')) return; said.add(u.id + what);
    c.stop(); c.tell(PAIR_WORDS[what].map((text) => ({ id: u.id, text })));
  }
  const list = (hits) => hits.map((h) => name(unit(h.unitId)) + ' ' + h.damage + (h.crashed ? ' (crash)' : '') + (h.killed ? ' (KO)' : '')).join(', ');
  const crash = (fx, h) => { if (h.crashed) fx.text('CRASH +' + h.crash, up(posAt(unit(h.unitId).type, h.at.x, h.at.z), -0.5), { color: '#ff9b6b', size: 0.62, life: 1.1 }); };
  // Everybody in the list flies one tile back; over an edge (Azurea) they go down into the clouds.
  function pushed(pushes, fx) {
    return Promise.all((pushes || []).map((pu) => {
      const w = views.get(pu.unitId), t = unit(pu.unitId); if (!w) return null;
      const a = posAt(t.type, pu.from.x, pu.from.z), b = posAt(t.type, pu.to.x, pu.to.z);
      if (pu.fell) {
        return tween(240, (q) => { w.root.position.lerpVectors(a, b, ease.out(q)); }).then(() => {
          fx.text('FELL!', up(b, 0.6), { color: '#c9b8ff', size: 0.9, life: 1.1 });
          return tween(520, (q) => { w.root.position.set(b.x, b.y - 7 * q * q, b.z); w.root.rotation.z = q * 1.4; });
        }).then(() => { w.root.visible = false; w.root.rotation.z = 0; w.hp.sprite.visible = false; });
      }
      return tween(240, (q) => { w.root.position.lerpVectors(a, b, ease.out(q)); w.root.position.y += Math.sin(q * Math.PI) * 0.35; }).then(() => w.root.position.copy(b));
    }));
  }
  // "Who's Gonna Stop Us?!": the watches crack and the beast stands there.
  async function turn(ev, fx) {
    const u = unit(ev.unitId), p = at(u), v0 = views.get(u.id), go = alive(); if (!v0) return;
    log('<b>' + name(u) + '</b>: “Who\'s gonna stop us?!” They are the beast now, for the rest of the fight.', side(u));
    await camWait([u], 200); if (!go()) return;
    fx.text('WHO\'S GONNA STOP US?!', up(p, 1.1), { color: '#d8b0ff', size: 0.85, life: 1.6 });
    await k.powerUp(v0, { monster: true }); if (!go()) return;
    sfx.ultDrop(); sfx.rumble(); fx.kick(0.4); fx.flash(up(p, 0.9), 0xd8b0ff, { size: 4.4 }); const v = k.swap(u); sync(); k.powerRelease(v);
    fx.burst(up(p, 0.9), DARK, { count: 50, speed: 3.2, size: 0.32 }); fx.burst(up(p, 0.6), VIOLET, { count: 26, speed: 2.2, size: 0.2 });
    tween(260, (q) => v.body.scale.setScalar(0.6 + 0.4 * ease.out(q)));
    for (let i = 0; i < 2; i++) { fx.ring(p, VIOLET, { max: 2 + i, life: 0.7 }); await wait(120); }
    say(u, 'transform'); await wait(420);
  }
  // Fetch This!: Ruffy lowers his head and charges into the three tiles in front.
  async function fetch(ev, u, v, fx) {
    const p = at(u), c = ev.lane.reduce((a, t) => a.add(world(t.x, t.z)), new THREE.Vector3()).multiplyScalar(1 / ev.lane.length).setY(p.y), run = c.clone().sub(p).multiplyScalar(0.6), I = v.ink;
    say(u, 'fetch'); await faceTo(v, p, c, 120); sfx.windup();
    if (I && I.seq('windup')) { I.play('windup'); await wait(330); } else if (I) I.setFrame(I.has('windup') ? 'windup' : 'idle');
    await tween(150, (q) => v.body.position.set(-run.x * 0.25 * q, 0, -run.z * 0.25 * q));
    if (I) { if (I.seq('attack')) I.play('attack'); else I.setFrame('attack'); } sfx.swoosh();
    await tween(150, (q) => v.body.position.set(run.x * (1.25 * q * q - 0.25), Math.sin(q * Math.PI) * 0.15, run.z * (1.25 * q * q - 0.25)));
    sfx.crit(); fx.kick(0.4); fx.crack(c, VIOLET, { size: 3.6, hold: 1.8 });
    for (const t of ev.lane) { const w = world(t.x, t.z); fx.ring(w, VIOLET, { max: 1.3, life: 0.45 }); fx.burst(up(w, 0.25), 0xb88aff, { count: 16, speed: 2.4, size: 0.24 }); }
    for (const h of ev.hits) { await hit(h, VIOLET, true); crash(fx, h); }
    await Promise.all([pushed(ev.pushes, fx), tween(260, (q) => v.body.position.set(run.x * (1 - q), 0, run.z * (1 - q)))]);
    v.body.position.set(0, 0, 0); if (I) I.setFrame(rest(v)); await finish(ev.hits, VIOLET);
    log('<b>' + name(u) + '</b>: Fetch This! ' + list(ev.hits) + (ev.pushes.length ? '. Thrown back: ' + ev.pushes.map((q) => name(unit(q.unitId)) + (q.fell ? ' (fell)' : '')).join(', ') : '') + '.', side(u));
  }
  // Two-Legs' Leash: a dark line snaps across, wraps around them and is pulled tight.
  async function leash(ev, u, v, fx) {
    const t = unit(ev.targetId), p = at(u), q = at(t), I = v.ink; say(u, 'leash'); await faceTo(v, p, q, 120); sfx.windup();
    if (I) { if (I.seq('windup')) I.play('windup'); else if (I.has('windup')) I.setFrame('windup'); } await wait(240); sfx.shoot(); await fx.projectile(up(p, 1.2), up(q, 0.8), VIOLET, 240);
    const n = 18, geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 3), 3)), rope = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xc890ff, transparent: true, depthWrite: false })), a = up(p, 1.2), b = up(q, 0.8);
    rope.frustumCulled = false; if (!unseen(u) && !unseen(t)) k.scene.add(rope); sfx.block();
    for (const h of ev.hits) await hit(h, VIOLET);
    await tween(420, (s) => { const P = geo.attributes.position; for (let i = 0; i <= n; i++) { const f = i / n; P.setXYZ(i, a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f + Math.sin(f * Math.PI * 3 + s * 14) * 0.16 * (1 - s), a.z + (b.z - a.z) * f); } P.needsUpdate = true; rope.material.opacity = 1 - s * s; });
    k.scene.remove(rope); geo.dispose(); rope.material.dispose();
    if (ev.leashed) { fx.ring(q, VIOLET, { max: 1.3, life: 0.5 }); fx.text('LEASHED −1 MOVE', up(q, -0.4), { color: '#d0a0ff', size: 0.7, life: 1.2 }); } sync();
    if (I) I.setFrame(rest(v)); await finish(ev.hits, VIOLET);
    log('<b>' + name(u) + '</b> leashes ' + name(t) + ': ' + ev.hits.map((h) => h.damage + (h.killed ? ' (KO)' : '')).join('') + (ev.leashed ? ', 1 less move next turn' : '') + '.', side(u));
  }
  // -00:01:14 Overdrive: Puffy lights the watch, the beams hit the ground on her third drawing, everybody flies.
  async function quake(ev, u, v, fx) {
    const c = world(ev.at.x, ev.at.z), p = at(u), I = v && v.ink, S = I && I.seq('ult'); say(u, 'ult');
    if (v && (ev.at.x !== u.x || ev.at.z !== u.z)) await faceTo(v, p, c, 110);
    if (S) { I.play('ult'); await wait(2000 / S.fps); } else if (v) await tween(260, (q) => v.body.scale.set(1 + 0.1 * q, 1 - 0.16 * q, 1 + 0.1 * q));
    if (v) v.body.scale.set(1, 1, 1);
    sfx.lava(); sfx.rumble(); fx.kick(0.6); fx.flash(up(c, 0.6), 0xe0b8ff, { size: 5 }); fx.crack(c, VIOLET, { size: 5, hold: 2.4 });
    for (const t of ev.area) { const w = world(t.x, t.z); fx.burst(up(w, 0.2), VIOLET, { count: 14, speed: 2.8, size: 0.3, life: 0.7 }); fx.burst(up(w, 0.1), FIRE, { count: 12, speed: 1.9, size: 0.24, life: 0.8 }); }
    for (let i = 0; i < 2; i++) { fx.ring(c, i ? FIRE : VIOLET, { max: 2.6 + i, life: 0.7 }); await wait(90); }
    const hits = ev.hits.filter((h) => !h.fogged); await Promise.all([pushed(ev.pushes, fx), ...hits.map(async (h, i) => { await wait(i * 60); await hit(h, VIOLET, true); crash(fx, h); })]);
    await finish(hits, VIOLET); if (S) await wait(350);
  }
  return { turn, fetch, leash, quake, pushed, list, reset: () => said.clear() };
}
