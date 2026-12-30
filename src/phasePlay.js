// The scenes between the phases of a boss fight (v2.208, first for Therma vs. Valen). Data-driven: the battle has `scenes` [null, steps, steps]
// (one list per phase, played when goal.phases moves on, rules.js phaseShift) and, for the end, `last` { kind: 'phases', steps, log }.
// What a step can be:
//   { say: [name, text] }  { wait: ms }  { focus: 'her' | 'boss' | 'both' | 'all' }  { turn: ['her', 'boss'] }  { pose: ['boss', 'ko'] }
//   { ring: [who, color, size] }  { blast: [who, color] } = a shock wave, everybody leans away  { fade: 'white' | 'black' | 'clear' }
//   { movie: { src, poster, band } }  { music: null | 'phase' } = silence / the music of the phase that begins (until then the old one plays on)
//   { become: true } = the boss turns into what the phase says (ev.became)  { form: true } = Therma changes  { strike: true } = the boss cuts down the people in ev.hits  { raise: true } = the dead stand up (his ULT)
//   { gone: true } = they are gone again  { card: [title, line, color] }
// The rules have already changed when a scene starts: it only shows it. A tap hurries the next line, SKIP goes straight to how it ends
// (form, strike, raise and music still happen, just quickly), because people lose this fight and see the scenes again.
// main.js hands over what it needs as `d`, the same way as for caughtPlay.js.
import { gameNow } from './pace.js';
import { stageEl } from './holdPlay.js';
import { NAME_COL } from './escapePlay.js';

const COL = { ...NAME_COL, Therma: '#6ec8ff', Kwame: '#ffc46a', Sora: '#9fe8d8', Nadia: '#b8a8ff', Valen: '#ff7a7a', Seraphina: '#8fd8ff', Lucien: '#ffd0e0', Puffy: '#c890ff', Roofy: '#ffb070' };

// Valen's ULT (Justin's 12 drawings, loop `ult`): sword up, into the ground, the cold fire, the screams, then the blade points forward.
// Resolves just after he points: that is when the dead stand up; the drawings run on by themselves. Also used when he calls them back later (playWave).
const COLD = 0x66f0e6, CALL = 1000 / 6;   // one drawing (fps 6 in the manifest)
export async function callTheDead(d, v, beat, ok = () => true) {
  const p = v.root.position; if (d.power) d.power(v);   // the aura builds while he drives the sword down, and bursts as he points
  if (v.ink && v.ink.seq && v.ink.seq('ult')) v.ink.play('ult');
  d.sfx.windup(); await beat(CALL * 2); if (!ok()) return;
  d.sfx.ultDrop(); if (d.juice()) d.fx.kick(0.35); d.fx.ring(p, COLD, { max: 2.2, life: 0.7 }); await beat(CALL); if (!ok()) return;
  for (let i = 0; i < 3; i++) { d.fx.ring(p, COLD, { max: 2 + i, life: 0.7 }); await beat(CALL); if (!ok()) return; }
  await beat(CALL); if (!ok()) return; if (d.release) d.release(v); d.sfx.swoosh(); await beat(CALL * 2.5);   // long enough to see the skeletons climb out
}

export function createPhasePlay(d) {
  let hurry = null, fast = false, on = false;
  const beat = (ms) => (fast ? Promise.resolve() : new Promise((res) => { const t = setTimeout(go, ms); function go() { clearTimeout(t); if (hurry === go) hurry = null; res(); } hurry = go; }));
  const tap = () => { if (hurry) hurry(); }, skip = () => { fast = true; tap(); };

  async function play(steps, ev, tk) {
    const s = d.state(), ok = () => d.alive(tk), g = s.goal, boss = s.units.find((u) => u.type === g.who && u.team === 'enemy'), her = s.units.find((u) => (u.base || u.type) === (g.keep || g.hero) && u.alive && u.team === 'player') || boss;
    const who = (k) => (k === 'boss' ? boss : her), V = (k) => d.view(who(k).id), held = new Set();
    fast = false; on = true;
    const ov = stageEl('hpOv'), box = stageEl('hpSay'), btn = document.createElement('button'); btn.id = 'ppSkip'; btn.textContent = 'SKIP ▸▸';
    btn.style.cssText = 'position:absolute;right:calc(14px + var(--sar,0px));top:calc(14px + var(--sat,0px));min-width:88px;min-height:44px;font:800 14px system-ui,-apple-system,sans-serif;letter-spacing:.06em;color:#fff;background:#000b;border:1px solid #fff5;border-radius:12px;cursor:pointer';
    btn.onclick = (e) => { e.stopPropagation(); skip(); };
    ov.className = 'dim'; ov.replaceChildren(btn); ov.style.cssText = ''; ov.onclick = tap; box.style.zIndex = 61; document.body.classList.add('holdEnd');
    const keys = (e) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.key === 'Escape') skip(); else tap(); }; addEventListener('keydown', keys, true);
    const hold = (v) => { v.castUntil = gameNow() + 1e9; held.add(v); }, pose = (v, k) => { hold(v); if (!v.ink) return 0; if (v.ink.seq && v.ink.seq(k)) return v.ink.play(k); if (v.ink.has(k)) v.ink.setFrame(k); return 0; };
    const lean = (v, r) => { if (v.ink) v.ink.lean = r; else v.body.rotation.z = r; }, dirTo = (a, b) => b.clone().sub(a).setY(0).normalize();

    async function strike() {   // one after the other: he is suddenly next to them, one heavy blow each
      const bv = V('boss'), home = bv.root.position.clone();
      for (const h of ev.hits) {
        const u = s.units.find((q) => q.id === h.unitId), v = d.view(h.unitId), p = v.root.position.clone(), dir = dirTo(home, p), near = p.clone().addScaledVector(dir, -0.85).setY(home.y), from = bv.root.position.clone();
        if (!fast) {
          await d.camWait([u, boss], 60); d.faceTo(bv, from, p, 60); d.sfx.swoosh(); await d.tween(170, (k) => bv.root.position.lerpVectors(from, near, k * k)); if (!ok()) return;
          const ms = pose(bv, 'attack'); d.sfx.windup(); await d.sleep(ms ? ms * 0.6 : 240); if (!ok()) return;
        }
        d.sfx.crit(); if (d.juice()) d.fx.kick(0.5); d.flash(v); d.setFrac(v, h.hpAfter / u.maxHp); d.fx.splash(d.up(p, 0.9), 0xff3040, { tier: 3 }); d.fx.text('-' + h.damage, d.up(p, 1.2), { color: '#ff8a7a', size: 1.5 });
        d.logLine('<b>Valen</b> cuts down <b>' + d.name(u) + '</b> for <b>' + h.damage + '</b>.', 'e'); hold(v);
        if (!fast) { const a = d.side(dir) * 0.9; await d.tween(240, (k) => { lean(v, a * k); v.root.position.copy(p).addScaledVector(dir, 0.35 * k); }); await beat(420); } if (!ok()) return;
        d.after(fast ? 0 : 2600, () => { if (ok()) { v.root.position.copy(p); lean(v, 0); } });
      }
      const at = bv.root.position.clone(); if (!fast) await d.tween(260, (k) => bv.root.position.lerpVectors(at, home, k)); bv.root.position.copy(home);
    }
    async function raise() {   // canon: sword into the ground, dark aura, then the blade points forward
      const ids = ev.raised || []; if (!ids.length) return;
      if (!fast) {
        const v = V('boss'); await d.camWait([boss], 80); if (!ok()) return; hold(v); await callTheDead(d, v, beat, ok); if (!ok()) return;
      }
      await d.wave({ type: 'wave', ids, called: true });
    }
    async function step(q) {
      if (q.say && !fast) {
        const [n, text] = q.say; box.style.setProperty('--c', COL[n] || '#ffd0a0'); const b = document.createElement('b'); b.textContent = n.toUpperCase(); box.replaceChildren(b, '“' + text + '”');
        d.logNote('<b>' + n + '</b>: “' + text + '”', n === 'Valen' ? 'e' : 'p', 'say'); box.classList.add('on'); await beat(1200 + text.length * 48); box.classList.remove('on');
      } else if (q.wait) await beat(q.wait);
      else if (q.focus && !fast) await d.camWait(q.focus === 'both' ? [boss, her] : q.focus === 'all' ? s.units.filter((u) => u.alive) : [who(q.focus)], 60);
      else if (q.turn && !fast) { const v = V(q.turn[0]); await d.faceTo(v, v.root.position, V(q.turn[1]).root.position, 160); }
      else if (q.pose) pose(V(q.pose[0]), q.pose[1]);
      else if (q.ring && !fast) { for (let i = 0; i < 3; i++) { d.fx.ring(V(q.ring[0]).root.position, q.ring[1], { max: q.ring[2], life: 0.9 }); await d.sleep(130); } }
      else if (q.blast && !fast) {
        const p = V(q.blast[0]).root.position; d.sfx.ultDrop(); if (d.juice()) d.fx.kick(0.45); d.fx.flash(d.up(p, 1), q.blast[1], { size: 5 });
        const all = s.units.filter((u) => u.alive && u !== who(q.blast[0])).map((u) => d.view(u.id)).filter(Boolean).map((v) => [v, d.side(dirTo(p, v.root.position))]);
        for (let i = 0; i < 3; i++) d.fx.ring(p, q.blast[1], { max: 3 + i * 2, life: 0.8 });
        await d.tween(620, (k) => { for (const [v, a] of all) lean(v, a * 0.5 * Math.sin(Math.PI * k)); }); for (const [v] of all) lean(v, 0);
      } else if (q.fade) { ov.className = q.fade === 'clear' ? 'dim' : q.fade; if (q.fade !== 'clear') await beat(260); }
      else if (q.movie && !fast) await d.movie(q.movie);
      else if ('music' in q) d.quiet(q.music === null);
      else if (q.form && ev.to) { if (fast) d.swap(her); else await d.mood(her, ev.from, ev.to); if (ev.hpAfter) { const v = d.view(her.id); if (v) d.setFrac(v, ev.hpAfter / her.maxHp); } }
      else if (q.become && ev.became) { if (fast) d.swap(boss); else await d.grow(boss); }
      else if (q.strike) await strike();
      else if (q.raise) await raise();
      else if (q.gone) for (const u of s.units) { const v = d.view(u.id); if (u.team === 'enemy' && u !== boss && u.alive && v) { d.fx.burst(d.up(v.root.position, 0.6), 0x3a1030, { count: 26, speed: 1.8, size: 0.3 }); v.root.visible = false; } }
      else if (q.card && !fast) {
        const [t, l, c] = q.card, p = document.createElement('p'), m = document.createElement('small'); p.textContent = t; p.style.cssText = 'color:' + c + ';text-shadow:0 2px 14px #000,0 0 3px #000;letter-spacing:.08em'; m.textContent = l;
        m.style.cssText = 'display:block;margin-top:8px;font:800 14px/1.35 system-ui,-apple-system,sans-serif;letter-spacing:.06em;color:#fff'; p.append(m); ov.append(p); requestAnimationFrame(() => p.classList.add('on')); d.sfx.ultDrop(); await beat(1700); p.remove();
      }
    }
    try {
      for (const q of steps) { await step(q); if (!ok()) return false; }
      return true;
    } finally {
      on = false; hurry = null; removeEventListener('keydown', keys, true); box.classList.remove('on'); box.style.zIndex = ''; document.body.classList.remove('holdEnd'); ov.onclick = null; ov.style.cssText = ''; ov.remove();
      if (ok()) { d.quiet(false); if (!s.winner) for (const v of held) { v.castUntil = 0; d.rest(v); } }
    }
  }
  return { play, skip, tap, get on() { return on; } };
}
