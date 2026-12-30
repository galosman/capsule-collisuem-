// Rio on screen (v2.240, numbers and words: rio.js): the contract, the watched line and the shot out of it, Dead-Eye.
//   const rio = createRioPlay({...}) in main.js, the same kit as pairPlay.js
import { RIO } from './rio.js';

const AMBER = 0xffb03a, EMBER = 0xff7a2a, MARK = '#ffd07a';
// The small WANTED poster that hangs next to whoever has a contract on them (statusSprite in main.js).
export function paintPoster(g) {
  g.save(); g.translate(64, 64); g.rotate(-0.1); g.shadowColor = '#000'; g.shadowBlur = 8; g.fillStyle = '#ead3a0'; g.fillRect(-38, -52, 76, 104); g.shadowBlur = 0;
  g.strokeStyle = '#4a2c12'; g.lineWidth = 5; g.strokeRect(-38, -52, 76, 104); g.fillStyle = '#4a2c12'; g.fillRect(-26, -40, 52, 9); g.fillRect(-20, 34, 40, 8);
  g.strokeStyle = '#c0281a'; g.lineWidth = 7; g.beginPath(); g.arc(0, 1, 19, 0, 7); g.moveTo(0, -27); g.lineTo(0, 29); g.moveTo(-28, 1); g.lineTo(28, 1); g.stroke(); g.restore();
}
export function createRioPlay(k) {
  const { unit, views, at, world, up, name, unseen, sfx, wait, faceTo, hit, finish, rest, log, sync, camWait } = k;
  const side = (u) => (u.team === 'player' ? 'p' : 'e'), done = (h) => (h.killed ? ' (KO)' : '');
  const draw = (v) => { if (v && v.ink && v.ink.seq && v.ink.seq('attack')) v.ink.play('attack'); }, calm = (v) => { if (v && v.ink) v.ink.setFrame(rest(v)); };
  const flash = (p, fx) => { fx.flash(up(p, 1), 0xffe0a0, { size: 1.7 }); fx.burst(up(p, 1), AMBER, { count: 10, speed: 2, size: 0.18, life: 0.4 }); };
  async function bounty(ev, u, v, fx) {
    const t = unit(ev.targetId), p = at(u), q = at(t); await faceTo(v, p, q, 120); sfx.select(); await fx.projectile(up(p, 1.1), up(q, 1), AMBER, 220);
    sfx.block(); fx.ring(q, AMBER, { max: 1.6, life: 0.6 }); if (!unseen(t)) fx.text('WANTED', up(q, 0.9), { color: MARK, size: 0.85, life: 1.3 }); sync(); await wait(280);
    log('<b>' + name(u) + '</b> takes the contract on ' + name(t) + '.', side(u));
  }
  async function quickDraw(ev, u, v, fx) {
    const p = at(u), end = ev.lane[ev.lane.length - 1]; await faceTo(v, p, world(end.x, end.z), 120); sfx.windup();
    for (const t of ev.lane) { fx.ring(world(t.x, t.z), AMBER, { max: 1.1, life: 0.5 }); sfx.tick(); await wait(55); }
    fx.text('QUICK-DRAW', up(p, 1), { color: MARK, size: 0.75, life: 1.2 }); await wait(220);
    log('<b>' + name(u) + '</b> watches the line. The first one who walks onto it gets shot.', side(u));
  }
  // Somebody walked onto the line: he is faster. The walk stops for as long as it takes.
  async function reaction(ev, fx) {
    const r = ev.react, u = unit(r.by), t = unit(ev.unitId), v = views.get(u.id), p = at(u), q = world(r.at.x, r.at.z);
    await camWait([u, r.at], 160); if (!unseen(u)) fx.text('QUICK-DRAW', up(p, 1), { color: MARK, size: 0.8, life: 1 });
    if (v) await faceTo(v, p, q, 70); draw(v); flash(p, fx); sfx.shoot(); await fx.projectile(up(p, 1), up(q, 0.8), AMBER, 120);
    await hit(r.hit, AMBER, true); await finish([r.hit], AMBER); calm(v); sync();
    log('<b>' + name(u) + '</b> draws first: ' + name(t) + ' ' + r.hit.damage + done(r.hit) + '.', side(u));
  }
  function slip(ev, fx) {
    const u = unit(ev.attackerId); if (!u || !u.alive || unseen(u)) return;
    fx.text('WALK ' + RIO.slip + ' FREE', up(at(u), 0.9), { color: '#9ff0c0', size: 0.72, life: 1.4 }); sfx.bright();
  }
  // Dead-Eye: a sight on everybody he found, then one shot each, the contract last and loudest.
  async function deadEye(ev, u, fx) {
    const v = views.get(u.id), p = at(u), hits = ev.hits.filter((h) => !h.fogged).sort((a, b) => !!a.big - !!b.big);
    for (const h of hits) { const q = world(h.at.x, h.at.z); fx.ring(q, h.big ? 0xff3020 : EMBER, { max: h.big ? 1.9 : 1.2, life: 0.9 }); fx.text(h.big ? 'CONTRACT' : '✕', up(q, 0.9), { color: h.big ? '#ff8a5a' : MARK, size: 0.75, life: 0.9 }); sfx.tick(); await wait(110); }
    await wait(260);
    for (const h of hits) {
      const q = world(h.at.x, h.at.z); if (v) await faceTo(v, p, q, 60); draw(v); flash(p, fx); if (h.big) { sfx.windup(); await wait(240); fx.kick(0.4); }
      sfx.shoot(); await fx.projectile(up(p, 1), up(q, 0.8), h.big ? 0xff4a20 : AMBER, h.big ? 170 : 120); await hit(h, h.big ? 0xff4a20 : EMBER, !!h.big); await wait(80);
    }
    await finish(hits, EMBER); calm(v);
  }
  const list = (hits) => hits.map((h) => name(unit(h.unitId)) + ' ' + h.damage + done(h)).join(', ');
  return { bounty, quickDraw, reaction, slip, deadEye, list };
}
