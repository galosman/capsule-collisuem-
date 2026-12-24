// "Make Your Quota" on screen (rules: quotaMode.js): the glowing circle, the two meters under the turn counter, a small arrow
// that points to the circle while it is off screen (tap = the camera goes there), and what happens as a turn ends.
import * as THREE from '../vendor/three.module.min.js';
import { QUOTA, inCircle, fillNow } from './quotaMode.js';

const COLOR = { player: 0x2f7dff, enemy: 0xe8281c, both: 0xffffff, none: 0xffc83a };
const leads = (s) => { const a = inCircle(s, 'player'), b = inCircle(s, 'enemy'); return a > b ? 'player' : b > a ? 'enemy' : a ? 'both' : 'none'; };

// d = { TS, world, heightAt, camera, state(), started(), free(), look(tiles), text(str, pos, opts), sfx, kick, log, banner }
export function createQuotaUI(d) {
  const css = document.createElement('style');
  css.textContent = `
#goalChip.quota{width:min(300px,calc(100vw - 32px));box-sizing:border-box;padding:5px 10px 7px;text-align:center}
#goalChip.quota.late{border-color:#ff5a4a;color:#ffc4b4}
#goalChip.quota i{display:block;position:relative;height:5px;margin-top:4px;border-radius:3px;background:#0008;overflow:hidden}
#goalChip.quota i b{position:absolute;inset:0 auto 0 0;width:var(--v);background:var(--c);transition:width .5s}
#goalChip.quota i s{position:absolute;top:0;bottom:0;left:var(--m);width:2px;margin-left:-1px;background:#ffe6b0}
#goalChip.quota i u{position:absolute;top:0;bottom:0;left:var(--v);width:var(--n);background:var(--c);opacity:.4}
#goalChip.quota small{display:block;margin-top:5px;font-size:10px;letter-spacing:.04em;color:#ffe6b0}#goalChip.quota small.now{color:#ff9a8a}
body.quotaOn #ticker{margin-top:44px!important}body.quotaOn.quotaClock #ticker{margin-top:60px!important}
#circleArrow{position:fixed;z-index:6;width:44px;height:44px;margin:-22px 0 0 -22px;padding:0;min-height:0;border-radius:50%;border:2px solid #ffc83a;background:#1a0c10d9;color:#ffd76a;font-size:19px;line-height:1;display:none}
#circleArrow span{display:block}
body.quotaOn #circleArrow.on{display:block}body.tmOn #circleArrow,body.titleOn #circleArrow{display:none!important}`;
  document.head.appendChild(css);
  const arrow = document.createElement('button'); arrow.id = 'circleArrow'; arrow.setAttribute('aria-label', 'Show the circle'); arrow.innerHTML = '<span>➤</span>';
  document.body.appendChild(arrow);
  const active = () => { const s = d.state(); return !!(d.started() && s && s.win && s.win.mode === 'quota' && !s.winner); };
  arrow.addEventListener('click', (e) => { e.stopPropagation(); if (!active()) return; d.sfx.select(); d.look(d.state().win.spots[0].tiles); });

  /* the circle: a soft floor glow and a bright rim that follow the uneven tiles, two draw calls */
  const text3 = (t, o) => d.text(t, new THREE.Vector3(mid.x, 1.4, mid.z), o);
  let glow = null, rim = null, soon = null, col = new THREE.Color(), want = new THREE.Color();
  function disc(spot, r0, r1, lift, opacity, order) {
    const o = (d.state().board.length - 1) / 2, g = new THREE.RingGeometry(r0, r1, 72, r0 ? 1 : 10); g.rotateX(-Math.PI / 2); g.translate((spot.cx - o) * d.TS, 0, (spot.cz - o) * d.TS);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, d.heightAt(p.getX(i), p.getZ(i)) + lift);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: COLOR.none, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = order; return m;
  }
  function build(group) {   // called by syncGoal, which clears the group first
    const R = (QUOTA.radius + 0.2) * d.TS, w = d.state().win, sp = w.spots[0], h = (d.state().board.length - 1) / 2; mid.set((sp.cx - h) * d.TS, 0, (sp.cz - h) * d.TS);
    glow = disc(sp, 0, R, 0.055, 0.2, 1); rim = disc(sp, R - 0.13, R + 0.05, 0.075, 0.95, 2); group.add(glow, rim);
    soon = w.next ? disc(w.next, R - 0.26, R, 0.07, 0.4, 2) : null; if (soon) { soon.material.color.setHex(0xf0e4c8); group.add(soon); }   // where it goes next
    col.setHex(COLOR[leads(d.state())]);
  }
  const v = new THREE.Vector3(), mid = new THREE.Vector3(); let shown = null;
  function frame(T, dt) {
    const on = active(); document.body.classList.toggle('quotaOn', on); document.body.classList.toggle('quotaClock', on && !!d.state().win.clock);
    if (!on || !glow) return;
    want.setHex(COLOR[leads(d.state())]); col.lerp(want, Math.min(1, dt * 6));
    glow.material.color.copy(col); rim.material.color.copy(col);
    const k = 0.5 + 0.5 * Math.sin(T * 2.4); glow.material.opacity = 0.2 + 0.12 * k; rim.material.opacity = 0.75 + 0.25 * k; if (soon) soon.material.opacity = 0.6 + 0.3 * k;
    // the arrow: only while the middle of the circle is outside the part of the screen the HUD leaves free
    const f = d.free(), W = innerWidth, H = innerHeight; v.copy(mid).applyMatrix4(d.camera.matrixWorldInverse); const behind = v.z > 0;
    v.copy(mid).project(d.camera); let x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H; if (behind) { x = W - x; y = H * 2; }
    const off = behind || x < f.l || x > f.l + f.w || y < f.t || y > f.t + f.h;
    if (off !== shown) { shown = off; arrow.classList.toggle('on', off); }
    if (!off) return;
    const cx = f.l + f.w / 2, cy = f.t + f.h / 2, dx = x - cx, dy = y - cy, s = Math.min((f.w / 2 - 26) / Math.max(1, Math.abs(dx)), (f.h / 2 - 30) / Math.max(1, Math.abs(dy)));
    arrow.style.left = cx + dx * s + 'px'; arrow.style.top = cy + dy * s + 'px'; arrow.firstChild.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
  }

  /* the chip */
  function paint(el) {
    const s = d.state(), w = s.win, add = fillNow(s, 'player'), foe = fillNow(s, 'enemy'), a = inCircle(s, 'player'), b = inCircle(s, 'enemy');
    const marks = Array.from({ length: QUOTA.quotas - 1 }, (_, i) => '<s style="--m:' + 100 * (i + 1) / QUOTA.quotas + '%"></s>').join('');   // one line per Quota
    el.classList.toggle('late', w.score.enemy + foe >= 100 || 100 - w.score.enemy <= QUOTA.warn);
    el.innerHTML = 'YOU ' + w.score.player + '% · THEM ' + w.score.enemy + '% · ' + (a || b ? a + ' v ' + b + (a === b ? ' TIED' : ' +' + (add || foe) + '%') : 'CIRCLE EMPTY') +
      [['player', '#4aa8ff', add], ['enemy', '#ff5a4a', foe]].map(([t, c, n]) => '<i style="--v:' + w.score[t] + '%;--n:' + n + '%;--c:' + c + '"><b></b><u></u>' + (w.clock && w.clock.chaser === t ? '<s style="--m:' + w.clock.beat + '%"></s>' : marks) + '</i>').join('') + clockLine(w.clock);
  }

  // the clock: turns left and what happens then
  function clockLine(c) {
    if (!c) return '';
    const n = c.left + ' TURN' + (c.left === 1 ? '' : 'S') + ' LEFT', last = c.left === 1 && !c.sudden;
    const t = c.sudden ? 'LEVEL · THE NEXT % WINS' : c.kind === 'hit' ? n + ' · THEN OUTSIDE LOSES ' + Math.round(QUOTA.clock.hit.hurt * 100) + '% HP' : c.kind === 'most' ? n + ' · HIGHER % WINS'
      : c.chaser ? 'ROUND TWO · ' + (c.chaser === 'player' ? 'YOU NEED OVER ' : 'THEY NEED OVER ') + c.beat + '% · ' + n : 'ROUND ONE · ' + n;
    return '<small' + (last || c.sudden ? ' class="now"' : '') + '>' + t + '</small>';
  }
  async function playClock(ev) {
    if (ev.left > 0) { if (ev.left === 1) { d.sfx.tick(); d.log('<b>Last turn</b> on the clock.', ''); } return; }
    if (ev.won) { const us = ev.won === 'player'; d.log('Time is up.', us ? 'p' : 'e'); await d.banner('TIME IS UP', us ? 'p' : 'e', us ? 'THE FIGHT IS YOURS' : 'THE FIGHT IS THEIRS'); return; }
    d.sfx.turn(); d.kick(0.4);
    if (ev.kind === 'hit') {
      const s = d.state(), at = ev.hits.map((h) => s.units.find((u) => u.id === h.unitId));
      await d.banner('TIME IS UP', 'e', ev.hits.length ? 'EVERYBODY OUTSIDE THE CIRCLE PAYS' : 'EVERYBODY MADE IT INTO THE CIRCLE');
      if (at.length) { await d.wait(at); d.sfx.crit(); for (const h of ev.hits) d.hurt(h.unitId, h.dmg, h.hpAfter); }
      const mine = at.filter((u) => u.team === 'player').length;
      d.log('Time is up: <b>' + mine + '</b> of yours and <b>' + (at.length - mine) + '</b> of theirs were outside the circle and lose health. The circle moves.', ''); return;
    }
    if (ev.sudden) { d.log('Time is up and it is level: the next percentage wins.', ''); await d.banner('LEVEL', 'p', 'THE NEXT % WINS'); return; }
    if (ev.again) { d.log('Time is up and it is level: round one goes again.', ''); await d.banner('LEVEL', 'p', 'ROUND ONE GOES AGAIN'); return; }
    const us = ev.chaser === 'player';
    d.log('<b>Round two.</b> ' + (us ? 'You start again at 0% and need more than their <b>' : 'They start again at 0% and need more than your <b>') + ev.beat + '%</b>. The circle moves.', us ? 'e' : 'p');
    await d.banner('ROUND TWO', us ? 'e' : 'p', (us ? 'YOU HAVE ' : 'THEY HAVE ') + ev.beat + '% TO BEAT');
  }

  /* what the end of a turn brought */
  async function play(ev) {
    const us = ev.team === 'player', side = us ? 'p' : 'e';
    d.log((us ? 'Your' : 'Their') + ' <b>' + ev.n + '</b> in the circle add <b>+' + ev.add + '%</b> (' + ev.total + '%).' + (ev.made ? (us ? ' <b>You made a Quota!</b>' : ' They made a Quota.') + (ev.moved ? ' The circle moves.' : '') : ''), side);
    text3('+' + ev.add + '%', { color: us ? '#8fd0ff' : '#ff9a8a', size: 1.2, life: 1.3 }); (us ? d.sfx.select : d.sfx.tick)();
    if (!ev.made) return;
    d.sfx.turn(); d.kick(0.4);
    await d.banner(ev.won ? '100%' : us ? 'QUOTA MADE' : 'THEY MADE A QUOTA', side, ev.won ? (us ? 'YOU MADE YOUR QUOTA' : 'THEY MADE THEIR QUOTA') : (us ? 'YOU ARE' : 'THEY ARE') + ' AT ' + ev.total + '%' + (ev.moved ? ' · THE CIRCLE MOVES' : ''));
  }
  return { build, frame, paint, play, playClock };
}
