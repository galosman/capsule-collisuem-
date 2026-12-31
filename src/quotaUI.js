// "Make Your Quota" on screen (rules: quotaMode.js): the glowing circle, the two meters under the turn counter, a small arrow
// that points to the circle while it is off screen (tap = the camera goes there), and what happens as a turn ends.
// v2.246 (Justin: no clue which circle goes away, which one is next, what is safe): the circle that counts NOW is filled, the NEXT one
// is a dashed mint ring with arrows leading to it, both carry a name tag; in the turn before a heavy hit every tile that is not safe is
// striped red; and the old circle stays until the hit has landed, then it closes and the next one lights up (`travel`).
import * as THREE from '../vendor/three.module.min.js';
import { QUOTA, inCircle, fillNow, circlePlan } from './quotaMode.js';

const COLOR = { player: 0x2f7dff, enemy: 0xe8281c, both: 0xffffff, none: 0xffc83a }, NEXT = 0x6dffc8;
const leads = (s) => { const a = inCircle(s, 'player'), b = inCircle(s, 'enemy'); return a > b ? 'player' : b > a ? 'enemy' : a ? 'both' : 'none'; };

// d = { TS, tween, rebuild(), picking(), world, heightAt, camera, state(), started(), free(), look(tiles), text(str, pos, opts), sfx, kick, log, banner }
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
.circleArrow{position:fixed;z-index:6;width:44px;height:44px;margin:-22px 0 0 -22px;padding:0;min-height:0;border-radius:50%;border:2px solid #ffc83a;background:#1a0c10d9;color:#ffd76a;font-size:19px;line-height:1;display:none}
.circleArrow span{display:block}.circleArrow em{position:absolute;left:50%;top:100%;transform:translate(-50%,-5px);padding:1px 5px;border-radius:5px;background:#1a0c10;color:inherit;font:800 9px/1.3 system-ui,sans-serif;letter-spacing:.05em;white-space:nowrap}
#nextArrow{border:2px dashed #6dffc8;color:#8fffd6}
.circleTag{position:fixed;left:0;top:0;z-index:4;display:none;pointer-events:none;padding:3px 9px 4px;border-radius:9px;border:2px solid #ffc83a;background:#1a0c10e6;color:#ffe6b0;font:800 12px/1.15 system-ui,sans-serif;letter-spacing:.05em;text-align:center;white-space:nowrap}
.circleTag small{display:block;font-size:9.5px;font-weight:700;opacity:.9}
.circleTag.last{border-color:#ff5a4a;color:#fff;background:#8e1a14f0;animation:ctLast .8s infinite alternate}@keyframes ctLast{to{box-shadow:0 0 0 5px #ff5a4a55}}
#nextTag{border:2px dashed #6dffc8;color:#a9ffe0}
body.quotaOn :is(.circleArrow,.circleTag).on{display:block}
:is(body.tmOn,body.titleOn,body.looking,body:has(#setPanel:not(.hidden))) :is(.circleArrow,.circleTag){display:none!important}`;
  document.head.appendChild(css);
  const add = (tag, id, cls, html) => { const e = document.createElement(tag); e.id = id; e.className = cls; e.innerHTML = html; document.body.appendChild(e); return e; };
  const arrow = add('button', 'circleArrow', 'circleArrow', '<span>➤</span><em></em>'), arrow2 = add('button', 'nextArrow', 'circleArrow', '<span>➤</span><em>NEXT</em>');
  arrow.setAttribute('aria-label', 'Show the circle'); arrow2.setAttribute('aria-label', 'Show the next circle');
  const tag = add('div', 'nowTag', 'circleTag', ''), tag2 = add('div', 'nextTag', 'circleTag', '');
  const active = () => { const s = d.state(); return !!(d.started() && s && s.win && s.win.mode === 'quota' && !s.winner); };
  arrow.addEventListener('click', (e) => { e.stopPropagation(); if (!active()) return; d.sfx.select(); d.look(cur().tiles); });
  arrow2.addEventListener('click', (e) => { e.stopPropagation(); const n = active() && nxt(); if (!n) return; d.sfx.select(); d.look(n.tiles); });

  /* Which circles are drawn. The rules move the circle the moment a round ends; on screen the old one stays (`held`) until the end of
     the turn has been played, or a heavy hit would seem to miss the circle everybody stood in. */
  let held = null, drawn = null;
  const holding = () => (held && held.s === d.state() ? held : null);
  const cur = () => (holding() || { spot: d.state().win.spots[0] }).spot, nxt = () => (holding() ? d.state().win.spots[0] : d.state().win.next);
  function begin(events) { const go = events.find((e) => (e.type === 'fill' && e.moved) || (e.type === 'clock' && e.hits)); held = go && active() && drawn && !d.state().win.stay ? { s: d.state(), spot: drawn, hit: !!go.hits } : null; }

  const text3 = (t, o) => d.text(t, new THREE.Vector3(mid.x, 1.4, mid.z), o);
  let glow = null, rim = null, soon = null, road = null, bad = null, col = new THREE.Color(), want = new THREE.Color();
  const place = (sp, out) => { const o = (d.state().board.length - 1) / 2; return out.set((sp.cx - o) * d.TS, 0, (sp.cz - o) * d.TS); };
  const flat = (color, opacity, map = null) => new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide });
  function drape(g, lift, mat, order) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, d.heightAt(p.getX(i), p.getZ(i)) + lift); const m = new THREE.Mesh(g, mat); m.renderOrder = order; return m; }
  function disc(spot, r0, r1, lift, opacity, order) {
    const c = place(spot, new THREE.Vector3()), g = new THREE.RingGeometry(r0, r1, 72, r0 ? 1 : 10); g.rotateX(-Math.PI / 2); g.translate(c.x, 0, c.z);
    return drape(g, lift, flat(COLOR.none, opacity), order);
  }
  function shape(pts, lift, mat, order) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([x, z]) => [x, 0, z]), 3)); return drape(g, lift, mat, order); }
  function dashes(spot, r0, r1) {   // the next circle: a broken line
    const c = place(spot, new THREE.Vector3()), pts = [], N = 18, at = (a, r) => [c.x + Math.cos(a) * r, c.z + Math.sin(a) * r];
    for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = (i + k * 0.15) / N * Math.PI * 2, b = (i + (k + 1) * 0.15) / N * Math.PI * 2; pts.push(at(a, r0), at(a, r1), at(b, r1), at(a, r0), at(b, r1), at(b, r0)); }
    return shape(pts, 0.09, flat(NEXT, 0.95), 3);
  }
  const GAP = 1.15;
  function arrows(from, to) {   // chevrons on the floor from this circle to the next
    const a = place(from, new THREE.Vector3()), b = place(to, new THREE.Vector3()), dir = b.clone().sub(a), len = dir.length(); dir.normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x), pts = [], P = (f, s) => [a.x + dir.x * f + side.x * s, a.z + dir.z * f + side.z * s], w = 0.6, t = 0.34;
    for (let f = len * 0.28; f < len * 0.66; f += GAP) for (const s of [1, -1]) { const q = [P(f, 0), P(f + t, 0), P(f + t - w, s * w), P(f - w, s * w)]; pts.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    const m = shape(pts, 0.1, flat(NEXT, 0.9), 3); m.userData.dir = dir; return m;
  }
  let stripes = null;
  function unsafe(spot) {   // the turn before the hit: every tile outside is striped red, so the safe ones are exact
    if (!stripes) {
      const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64; g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 11;
      for (let i = -64; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 72); g.lineTo(i + 80, -8); g.stroke(); } stripes = new THREE.CanvasTexture(c);
    }
    const B = d.state().board, n = B.length, o = (n - 1) / 2, safe = new Set(spot.tiles.map((t) => t.x + ',' + t.z)), list = [];
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) if (B[z][x] !== 'Void' && !safe.has(x + ',' + z)) list.push([(x - o) * d.TS, (z - o) * d.TS]);
    const g = new THREE.PlaneGeometry(d.TS, d.TS); g.rotateX(-Math.PI / 2);
    const m = new THREE.InstancedMesh(g, flat(0xa8001c, 0.6, stripes), list.length), M = new THREE.Matrix4(); m.frustumCulled = false; m.renderOrder = 1;
    list.forEach(([x, z], i) => m.setMatrixAt(i, M.makeTranslation(x, d.heightAt(x, z) + 0.05, z))); return m;
  }
  function build(group) {   // called by syncGoal, which clears the group first
    const R = (QUOTA.radius + 0.2) * d.TS, sp = cur(), n = nxt(), h = holding(), p = circlePlan(d.state()); drawn = sp; place(sp, mid); if (n) place(n, mid2);
    glow = disc(sp, 0, R, 0.055, 0.2, 1); rim = disc(sp, R - 0.2, R + 0.08, 0.08, 0.95, 2); group.add(glow, rim);
    soon = n ? dashes(n, R - 0.36, R) : null; road = n ? arrows(sp, n) : null; if (n) group.add(soon, road);
    bad = (h ? h.hit : p.last) ? unsafe(sp) : null; if (bad) group.add(bad);
    if (!h) col.setHex(COLOR[leads(d.state())]);
  }
  const v = new THREE.Vector3(), mid = new THREE.Vector3(), mid2 = new THREE.Vector3(), away = new THREE.Vector3(); let said = '', loud = false, top = 0, topAt = -1;   // loud = a big banner is up, the tags wait
  function words() {
    const s = d.state(), n = nxt(), h = holding(), p = circlePlan(s); let a = '', b = '';
    if (h) { a = h.hit ? 'SAFE|the hit lands now' : 'QUOTA MADE|this circle closes'; b = 'NEXT|opens now'; } else if (p.clock) {
      a = p.last ? 'STAY IN HERE|heavy hit after this turn' : p.moves ? 'SAFE NOW|moves after this turn' : 'SAFE NOW|heavy hit in ' + p.left + ' turns';
      b = p.last ? 'NEXT|not safe yet, go after the hit' : p.moves ? 'NEXT|opens after this turn' : 'NEXT|opens in ' + p.left + ' turns';
    } else if (n) { a = 'COUNTS NOW|' + (p.moves ? 'moves after this turn' : 'moves with the next Quota'); b = 'NEXT|' + (p.moves ? 'opens after this turn' : 'not open yet'); }
    const k = a + b; if (k === said) return; said = k;
    for (const [el, t] of [[tag, a], [tag2, n ? b : '']]) { const [x, y] = t.split('|'); el.dataset.has = t ? '1' : ''; el.innerHTML = t ? x + '<small>' + y.toUpperCase() + '</small>' : ''; }
    tag.classList.toggle('last', !h && p.last); arrow.lastChild.textContent = p.clock || h ? 'SAFE' : 'NOW';
  }
  // A name tag stands at the rim that looks away from the other circle, or an arrow at the edge of the screen points to it.
  function point(c, tagEl, arr, f, busyAt, other) {
    const W = innerWidth, H = innerHeight; v.copy(c).applyMatrix4(d.camera.matrixWorldInverse); const behind = v.z > 0;
    v.copy(c).project(d.camera); let x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H; if (behind) { x = W - x; y = H * 2; }
    const off = behind || x < f.l || x > f.l + f.w || y < f.t || y > f.t + f.h; arr.classList.toggle('on', off); tagEl.classList.toggle('on', !off && !loud && !!tagEl.dataset.has);
    if (!off) {
      if (!tagEl.dataset.has) return null;
      away.set(c.x - other.x, 0, c.z - other.z).normalize().multiplyScalar(QUOTA.radius * d.TS).add(c).project(d.camera);
      const w = tagEl.offsetWidth, h = tagEl.offsetHeight, X = Math.max(f.l, Math.min(f.l + f.w - w, (away.x * 0.5 + 0.5) * W - w / 2)); let Y = Math.max(top, Math.min(f.t + f.h - h, (-away.y * 0.5 + 0.5) * H - h / 2));
      if (busyAt && Math.abs(X + w / 2 - busyAt.x) < (w + busyAt.w) / 2 + 4 && Math.abs(Y + h / 2 - busyAt.y) < (h + busyAt.h) / 2 + 4) Y = busyAt.y + (Y + h / 2 < busyAt.y ? -1 : 1) * ((h + busyAt.h) / 2 + 5) - h / 2;
      tagEl.style.transform = 'translate(' + X.toFixed(1) + 'px,' + Y.toFixed(1) + 'px)'; return { x: X + w / 2, y: Y + h / 2, w, h };
    }
    const cx = f.l + f.w / 2, cy = f.t + f.h / 2, dx = x - cx, dy = y - cy, s = Math.min((f.w / 2 - 26) / Math.max(1, Math.abs(dx)), (f.h / 2 - 34) / Math.max(1, Math.abs(dy)));
    let ax = cx + dx * s, ay = cy + dy * s; if (busyAt && Math.hypot(ax - busyAt.x, ay - busyAt.y) < 62) { if (Math.abs(ax - cx) > f.w / 2 - 40) ay = busyAt.y + (busyAt.y > cy ? -62 : 62); else ax = busyAt.x + (busyAt.x > cx ? -58 : 58); }
    ay = Math.max(ay, top + 24); arr.style.left = ax + 'px'; arr.style.top = ay + 'px'; arr.firstChild.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)'; return { x: ax, y: ay, w: 44, h: 56 };
  }
  function frame(T, dt) {
    const on = active(); document.body.classList.toggle('quotaOn', on); document.body.classList.toggle('quotaClock', on && !!clockLine(d.state().win.clock));
    if (!on || !glow) return;
    if (!holding()) want.setHex(COLOR[leads(d.state())]); col.lerp(want, Math.min(1, dt * 6));
    glow.material.color.copy(col); rim.material.color.copy(col); words();
    const k = 0.5 + 0.5 * Math.sin(T * 2.4), fast = 0.5 + 0.5 * Math.sin(T * 5); glow.material.opacity = 0.24 + 0.12 * k; rim.material.opacity = 0.75 + 0.25 * k;
    if (soon) { soon.material.opacity = 0.7 + 0.3 * k; const go = (T * 0.7) % 1 * GAP * 0.5; road.position.copy(road.userData.dir).multiplyScalar(go); road.material.opacity = 0.25 + 0.7 * Math.sin((T * 0.7) % 1 * Math.PI); }
    if (bad) bad.material.opacity = d.picking() ? 0.24 : 0.55 + 0.25 * fast;   // quieter under the blue and red tiles of a picked piece
    const f = d.free(); if (Math.abs(T - topAt) > 0.4) { topAt = T; const c = document.getElementById('goalChip'); top = Math.max(f.t, c ? c.getBoundingClientRect().bottom + 4 : 0); }
    const a = point(mid, tag, arrow, f, null, soon ? mid2 : d.camera.position);
    if (soon) point(mid2, tag2, arrow2, f, a, mid); else { arrow2.classList.remove('on'); tag2.classList.remove('on'); }
  }
  // The old circle closes, the next one lights up. The rules moved it long ago, this is where the player sees it.
  async function travel() {
    const h = holding(); if (!h) return; const st = h.s, to = st.win.spots[0], mine = () => d.state() === st;
    await d.wait([...h.spot.tiles, ...to.tiles]); if (!mine()) return; d.sfx.swoosh(); const g = glow, r = rim, c = mid.clone();
    await d.tween(480, (k) => { for (const m of [g, r]) { m.scale.set(1 - k * 0.98, 1, 1 - k * 0.98); m.position.set(c.x * k * 0.98, 0, c.z * k * 0.98); } });
    if (!mine()) return; held = null; d.rebuild(); d.sfx.turn(); text3('HERE NOW', { color: '#ffe6b0', size: 1.2, life: 1.3 }); const g2 = glow, r2 = rim, c2 = mid.clone();
    await d.tween(420, (k) => { const q = 0.3 + 0.7 * k; for (const m of [g2, r2]) { m.scale.set(q, 1, q); m.position.set(c2.x * (1 - q), 0, c2.z * (1 - q)); } });
  }

  async function shout(...a) { loud = true; try { await d.banner(...a); } finally { loud = false; } }

  /* the chip */
  function paint(el) {
    const s = d.state(), w = s.win, add = fillNow(s, 'player'), foe = fillNow(s, 'enemy'), a = inCircle(s, 'player'), b = inCircle(s, 'enemy');
    const marks = Array.from({ length: QUOTA.quotas - 1 }, (_, i) => '<s style="--m:' + 100 * (i + 1) / QUOTA.quotas + '%"></s>').join('');   // one line per Quota
    el.classList.toggle('late', w.score.enemy + foe >= 100 || 100 - w.score.enemy <= QUOTA.warn);
    el.innerHTML = 'YOU ' + w.score.player + '% · THEM ' + w.score.enemy + '% · ' + (holding() ? (holding().hit ? 'HEAVY HIT' : 'QUOTA MADE') : a || b ? a + ' v ' + b + (a === b ? ' TIED' : ' +' + (add || foe) + '%') : 'CIRCLE EMPTY') +
      [['player', '#4aa8ff', add], ['enemy', '#ff5a4a', foe]].map(([t, c, n]) => '<i style="--v:' + w.score[t] + '%;--n:' + n + '%;--c:' + c + '"><b></b><u></u>' + marks + '</i>').join('') + (holding() ? (w.clock && w.clock.over ? '<small class="now">THE CIRCLE MOVES</small>' : '') : clockLine(w.clock));
  }

  // overtime: quiet until it is close, then when the next heavy hit lands
  function clockLine(c) {
    if (!c || (!c.over && c.left > QUOTA.overtime.every + 2)) return '';
    const hurt = 'OUTSIDE LOSES ' + Math.round(QUOTA.overtime.hurt * 100) + '% HP', at = c.left === 1 ? 'AFTER THIS TURN' : 'IN ' + c.left + ' TURNS';
    return '<small' + (c.left === 1 ? ' class="now"' : '') + '>' + (c.over ? (c.left === 1 ? '' : 'OVERTIME · ') + hurt + ' ' + at : 'OVERTIME STARTS ON TURN ' + QUOTA.overtime.from) + '</small>';
  }
  async function playClock(ev) {
    if (ev.hits) {
      const s = d.state(), at = ev.hits.map((h) => s.units.find((u) => u.id === h.unitId));
      await shout('HEAVY HIT', 'e', at.length ? 'OUTSIDE THE CIRCLE PAYS' : 'EVERYBODY MADE IT IN');
      if (at.length) { await d.wait(at); d.kick(0.4); d.sfx.crit(); for (const h of ev.hits) d.hurt(h.unitId, h.dmg, h.hpAfter); }
      const mine = at.filter((u) => u.team === 'player').length;
      d.log('Heavy hit: <b>' + mine + '</b> of yours and <b>' + (at.length - mine) + '</b> of theirs were outside the circle and lose health.' + (s.win.stay ? '' : ' The circle moves.'), ''); await travel();
    }
    if (!ev.start) return;
    d.sfx.turn(); d.log('<b>Overtime.</b> The timer runs: be in the circle in ' + QUOTA.overtime.every + ' turns, or lose ' + Math.round(QUOTA.overtime.hurt * 100) + '% health. Only after the hit does the dashed one open.', 'e');
    await shout('OVERTIME', 'e', 'HEAVY HIT IN ' + QUOTA.overtime.every + ' TURNS');
  }

  /* what the end of a turn brought */
  async function play(ev) {
    const us = ev.team === 'player', side = us ? 'p' : 'e';
    d.log((us ? 'Your' : 'Their') + ' <b>' + ev.n + '</b> in the circle add <b>+' + ev.add + '%</b> (' + ev.total + '%).' + (ev.made ? (us ? ' <b>You made a Quota!</b>' : ' They made a Quota.') + (ev.moved ? ' The circle moves.' : '') : ''), side);
    text3('+' + ev.add + '%', { color: us ? '#8fd0ff' : '#ff9a8a', size: 1.2, life: 1.3 }); (us ? d.sfx.select : d.sfx.tick)();
    if (!ev.made) return;
    d.sfx.turn(); d.kick(0.4);
    await shout(ev.won ? '100%' : us ? 'QUOTA MADE' : 'THEY MADE A QUOTA', side, ev.won ? (us ? 'YOU MADE YOUR QUOTA' : 'THEY MADE THEIR QUOTA') : (us ? 'YOU ARE' : 'THEY ARE') + ' AT ' + ev.total + '%' + (ev.moved ? ' · THE CIRCLE MOVES' : '')); await travel();
  }
  return { build, begin, frame, paint, play, playClock };
}
