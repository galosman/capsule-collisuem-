// "Make Your Quota" on screen (rules: quotaMode.js): the glowing circle, the two meters under the turn counter, a small arrow
// that points to the circle while it is off screen (tap = the camera goes there), and what happens as a turn ends.
import * as THREE from '../vendor/three.module.min.js';
import { QUOTA, inCircle, fillNow, paid } from './quotaMode.js';

const COLOR = { player: 0x2f7dff, enemy: 0xe8281c, both: 0xffffff, none: 0xffc83a };
const leads = (s) => { const a = inCircle(s, 'player'), b = inCircle(s, 'enemy'); return a > b ? 'player' : b > a ? 'enemy' : a ? 'both' : 'none'; };

// d = { TS, world, heightAt, camera, state(), started(), free(), look(tiles), text(str, pos, opts), sfx, kick, hurt(hits), log, banner }
export function createQuotaUI(d) {
  const css = document.createElement('style');
  css.textContent = `
#goalChip.quota{width:min(300px,calc(100vw - 32px));box-sizing:border-box;padding:5px 10px 7px;text-align:center}
#goalChip.quota.late{border-color:#ff5a4a;color:#ffc4b4}
#goalChip.quota i{display:block;position:relative;height:5px;margin-top:4px;border-radius:3px;background:#0008;overflow:hidden}
#goalChip.quota i b{position:absolute;inset:0 auto 0 0;width:var(--v);background:var(--c);transition:width .5s}
#goalChip.quota i u{position:absolute;top:0;bottom:0;left:var(--v);width:var(--n);background:var(--c);opacity:.4}
body.quotaOn #ticker{margin-top:44px!important}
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
    soon = w.next ? disc(w.next, R - 0.16, R, 0.07, 0.4, 2) : null; if (soon) { soon.material.color.setHex(0xf0e4c8); group.add(soon); }   // where it goes next
    col.setHex(COLOR[leads(d.state())]);
  }
  const v = new THREE.Vector3(), mid = new THREE.Vector3(); let shown = null;
  function frame(T, dt) {
    const on = active(); document.body.classList.toggle('quotaOn', on);
    if (!on || !glow) return;
    want.setHex(COLOR[leads(d.state())]); col.lerp(want, Math.min(1, dt * 6));
    glow.material.color.copy(col); rim.material.color.copy(col);
    const k = 0.5 + 0.5 * Math.sin(T * 2.4); glow.material.opacity = 0.2 + 0.12 * k; rim.material.opacity = 0.75 + 0.25 * k; if (soon) soon.material.opacity = 0.45 + 0.3 * k;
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
    const s = d.state(), w = s.win, pct = (n) => Math.round(100 * n / w.need) + '%', mine = paid(s, 'player'), add = fillNow(s, 'player'), foe = fillNow(s, 'enemy'), a = inCircle(s, 'player'), b = inCircle(s, 'enemy');
    el.classList.toggle('late', w.left <= 2 && !mine);
    el.innerHTML = '⌚ ' + (w.left === 1 ? 'LAST ROUND' : w.left + ' ROUNDS') + ' · ' + (mine ? 'QUOTA MADE' : 'QUOTA ' + w.score.player + '/' + w.need) + ' · ' + (a || b ? (a && a === b ? a + ' v ' + b + ' TIED' : a + ' v ' + b + (add ? ' +' + add : '')) : 'CIRCLE EMPTY') +
      [['player', '#4aa8ff', add], ['enemy', '#ff5a4a', foe]].map(([t, c, n]) => '<i style="--v:' + pct(w.score[t]) + ';--n:' + pct(n) + ';--c:' + c + '"><b></b><u></u></i>').join('');
  }

  /* what the end of a turn brought */
  async function play(ev) {
    const us = ev.team === 'player';
    if (ev.type === 'fill') {
      d.log((us ? 'Your' : 'Their') + ' <b>' + ev.n + '</b> in the circle fill <b>+' + ev.add + '</b>' + (ev.paid ? (us ? '. <b>Quota made!</b>' : '. They made their Quota.') : ' (' + ev.total + '/' + ev.need + ').'), us ? 'p' : 'e');
      text3(ev.paid ? 'QUOTA MADE' : '+' + ev.add, { color: us ? '#8fd0ff' : '#ff9a8a', size: 1.2, life: 1.3 }); (us ? d.sfx.select : d.sfx.tick)();
      return;
    }
    const moved = ev.moved ? ' The circle moves.' : '';
    if (!ev.late.length) { d.log('The watch hits zero. Both sides made their Quota. Next one: <b>' + ev.next + '</b> in ' + ev.rounds + ' rounds.' + moved, ''); d.sfx.turn(); await d.banner('QUOTA PAID', 'p', 'THE NEXT ONE IS ' + ev.next); return; }
    const me = ev.late.includes('player'), all = ev.late.length > 1, lost = Math.round(ev.share * 100) + '%';
    d.log('The watch hits zero. <b>' + (all ? 'Both sides' : me ? 'You' : 'They') + '</b> missed the Quota: everybody ' + (all ? '' : me ? 'on your side ' : 'on their side ') + 'loses ' + lost + ' health. Next Quota: <b>' + ev.next + '</b>.' + moved, me ? 'e' : 'p');
    d.sfx.rumble(); d.kick(0.6);
    await d.banner(all ? 'NOBODY MADE IT' : me ? 'QUOTA MISSED' : 'THEY MISSED IT', me ? 'e' : 'p', (all ? 'EVERYBODY PAYS ' : me ? 'YOUR WHOLE TEAM PAYS ' : 'THEIR WHOLE TEAM PAYS ') + lost);
    await d.hurt(ev.hits);
  }
  return { build, frame, paint, play };
}
