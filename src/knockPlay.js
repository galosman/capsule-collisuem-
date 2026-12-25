// The end of the fight with Dad, on screen (v2.139, Justin): Sera throws paint, it knocks him out cold, she stands there
// shocked. Some of the paint hits the lamp, it bursts, and the room turns from warm to cold blue. The rules are dodgeGoal.js, the words are the battle's `last` (squareStory.js): { after: [[name, text], ..], log }.
// main.js hands over what it needs as `d`, the same way as for escapePlay.js. A tap skips the waiting.
import { gameNow } from './pace.js';
import { THREE } from './models.js';
import { dodger, dodgeFoe } from './dodgeGoal.js';
import { stageEl } from './holdPlay.js';
import { splatTexture, NAME_COL } from './escapePlay.js';

const EIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const CSS = `#kpGo,#kpTip{position:fixed;left:50%;bottom:calc(var(--dockH,72px) + 22px + var(--sab,0px));transform:translateX(-50%);font:800 18px/1 system-ui,-apple-system,sans-serif;letter-spacing:.08em}
#kpGo{min-width:190px;padding:18px 30px;border-radius:18px;border:2px solid #bcd2ff;background:#16233df2;color:#fff;cursor:pointer;touch-action:manipulation;box-shadow:0 6px 24px #000a;animation:kpIn .35s ease-out}
#kpTip{padding:11px 18px;border-radius:14px;background:#0b0d15d9;color:#dfe8fb;font-size:15px;letter-spacing:.02em;white-space:nowrap;pointer-events:none;transition:opacity .25s}#kpTip.off{opacity:0}
@keyframes kpIn{from{opacity:0}}@media (orientation:landscape) and (max-height:540px){#kpGo,#kpTip{bottom:calc(16px + var(--sab,0px))}}`;
// One tile further, walking. She is slow and heavy here (Justin): half the pace of the rest of the prologue.
const PACE = 0.95;   // tiles a second
async function stepTo(d, hv, to, show) {
  const a = hv.root.position.clone(), b = d.world(...to).setY(a.y), ms = Math.max(120, 1000 * a.distanceTo(b) / PACE / (d.tile || 1)); d.faceTo(hv, a, b, 110); show('walk'); d.sfx.boot(0.22);
  await d.tween(ms, (k) => hv.root.position.lerpVectors(a, b, k));
}

export function createKnockPlay(d) {
  let hurry = null, phase = '', act = null;   // phase = what the player is asked to do: 'walk' or 'sit'; act = the button and the steering of that moment
  const beat = (ms) => new Promise((res) => { const t = setTimeout(go, ms); function go() { clearTimeout(t); if (hurry === go) hurry = null; res(); } hurry = go; });
  const skip = () => { if (hurry) hurry(); };

  async function play(tk) {
    const s = d.state(), T = d.battle().last, ok = () => d.alive(tk), her = dodger(s), him = dodgeFoe(s), hv = d.view(her.id), v = d.view(him.id);
    s.winner = 'player'; s.winReason = 'story';
    const ov = stageEl('hpOv'), box = stageEl('hpSay'); ov.className = 'dim'; ov.replaceChildren(); ov.style.pointerEvents = ''; ov.onclick = skip; document.body.classList.add('holdEnd');
    const drop = new THREE.Sprite(new THREE.SpriteMaterial({ map: splatTexture(), color: 0x2fb8c6, transparent: true, depthTest: false, depthWrite: false })); drop.renderOrder = 9; drop.scale.setScalar(0.4); drop.visible = false; d.scene.add(drop);
    const stop = () => { d.scene.remove(drop); drop.material.dispose(); box.classList.remove('on'); document.body.classList.remove('holdEnd'); ov.remove(); };
    const fade = (how) => { ov.style.transition = 'none'; ov.style.opacity = '0'; ov.style.background = '#030406'; ov.classList.remove('dim'); void ov.offsetWidth; ov.style.transition = 'opacity ' + how; ov.style.opacity = '1'; };
    const say = async ([who, text]) => {
      box.style.setProperty('--c', NAME_COL[who] || '#ffd0a0'); const b = document.createElement('b'); b.textContent = who.toUpperCase(); box.replaceChildren(b, '“' + text + '”');
      d.logNote('<b>' + who + '</b>: “' + text + '”', 'p', 'say'); box.classList.add('on'); await beat(1500 + text.length * 45);
    };
    for (const u of s.units) { const q = d.view(u.id); if (q) q.hp.sprite.visible = false; }
    // 1. The throw.
    await d.camWait([her, him], 80); if (!ok()) return stop();
    const a0 = d.posOf(her), b0 = d.posOf(him); await d.faceTo(hv, a0, b0, 160);
    if (hv.ink && hv.ink.seq && hv.ink.seq('attack')) { hv.castUntil = gameNow() + 1100; hv.ink.play('attack'); await d.sleep(430); } else await d.sleep(200);
    if (!ok()) return stop(); d.sfx.swoosh();
    const head = () => { const p = v.root.position.clone(); p.y += Math.max(0.9, v.hp.sprite.position.y - 0.8); return p; };
    const a = d.up(hv.root.position, 1.1), b = head(), mid = a.clone().lerp(b, 0.5); mid.y += 1.1; drop.visible = true;
    await d.tween(420, (k) => { drop.position.set(0, 0, 0).addScaledVector(a, (1 - k) ** 2).addScaledVector(mid, 2 * k * (1 - k)).addScaledVector(b, k * k); drop.material.rotation = k * 7; });
    if (!ok()) return stop();
    drop.material.rotation = -0.3; d.sfx.crit(); { const y = d.battle().yell; if (y) d.voice(y.hurt, y.vol); } d.flash(v); d.fx.burst(b, 0x2fb8c6, { count: 34, speed: 3, size: 0.22, life: 0.8 }); d.fx.splash(b, 0x2fb8c6, { tier: 2 }); if (d.juice()) d.fx.kick(0.3); d.logLine(T.log, 'p');
    // 2. He stumbles back, sways, and goes down. He stays there.
    const art = v.ink && v.ink.has('down'), pose = (k) => { if (art && v.ink.state !== k) v.ink.setFrame(k); };   // v2.141 Justin's drawings: hit, on his knees, out cold
    const away = b0.clone().sub(a0).setY(0); if (away.length() < 0.01) away.set(1, 0, 0); away.normalize();
    const from = v.root.position.clone(), tilt = (r) => { if (v.ink) v.ink.lean = r; else v.body.rotation.z = r; }, side = d.side(from.clone().setY(0).lengthSq() > 0.5 ? from.clone().setY(0).negate() : away), grow = (k) => drop.scale.setScalar(0.62 * (1 + 0.3 * Math.sin(k * Math.PI)));
    const put = (k) => v.root.position.copy(from).addScaledVector(away, 0.28 * d.tile * k);
    // Drunk as he is he staggers on for a few tiles, so there is a way to walk over to him afterwards.
    const n = s.board.length, open = (x, z) => x >= 0 && z >= 0 && x < n && z < n && !['Crate', 'Pillar'].includes(s.board[z][x]), h0x = him.x, h0z = him.z;
    const ways = EIGHT.map(([x, z]) => { let k = 0; while (k < 3 && open(h0x + x * (k + 1), h0z + z * (k + 1)) && !(h0x + x * (k + 1) === her.x && h0z + z * (k + 1) === her.z)) k++; return { x, z, dot: (x * away.x + z * away.z) / Math.hypot(x, z), far: Math.max(Math.abs(h0x + x * k - her.x), Math.abs(h0z + z * k - her.z)), k }; }).filter((w) => w.k && w.dot > 0.35).sort((p, q) => Math.min(3, q.far) - Math.min(3, p.far) || q.dot - p.dot);
    const w0 = ways[0], falls = w0 && w0.far > Math.max(Math.abs(h0x - her.x), Math.abs(h0z - her.z)) ? d.world(h0x + w0.x * w0.k, h0z + w0.z * w0.k).setY(from.y) : null, mid0 = from.clone().addScaledVector(away, 0.28 * d.tile);
    if (falls) { him.x = h0x + w0.x * w0.k; him.z = h0z + w0.z * w0.k; }
    await d.tween(300, (k) => { pose('hit'); put(k); tilt(-side * 0.22 * k); grow(k); drop.position.copy(head()); });
    const lamp = d.lampAt(), bit = drop.clone(), h0 = head(); bit.material = drop.material.clone(); if (lamp) d.scene.add(bit);
    let hit = false; const crack = () => { if (hit) return; hit = true; d.scene.remove(bit); bit.material.dispose(); d.sfx.shatter(); if (lamp) d.fx.burst(lamp, 0xffd890, { count: 26, speed: 2.6, size: 0.14, life: 0.9 }); };
    await d.tween(950, (k) => {
      if (falls) v.root.position.lerpVectors(mid0, falls, k * (2 - k));
      pose('hit'); tilt(-side * (0.22 * (1 - k) + 0.1 * Math.sin(k * 9))); drop.position.copy(head());
      if (k < 0.34 && lamp) { const q = k / 0.34; bit.scale.setScalar(0.3); bit.position.lerpVectors(h0, lamp, q); bit.position.y += Math.sin(q * Math.PI) * 0.5; bit.material.rotation = q * 6; }
      else { crack(); d.lampTo(k < 0.46 ? 1 : k < 0.54 ? 0.25 : k < 0.66 ? 0.9 : k < 0.72 ? 0.35 : 1); }   // it flickers twice, then it's gone
    });
    crack(); d.lampTo(1);
    if (!ok()) return stop();
    await d.camWait([her, him, { x: him.x + 1, z: him.z }, { x: him.x, z: him.z + 1 }, { x: him.x - 1, z: him.z }, { x: him.x, z: him.z - 1 }], 0); if (!ok()) return stop();
    if (v.root.userData.base) v.root.userData.base.visible = false;
    v.castUntil = gameNow() + 60000; const down = -side * 1.5;
    if (art) {   // his knees give way first, then he drops onto his side
      pose('knees'); drop.visible = false; d.sfx.boot(0.6); await d.tween(620, (k) => tilt(0.1 * Math.sin(k * 5) * side)); if (!ok()) return stop();
      pose('down'); await d.tween(200, (k) => { v.ink.lean = 0; v.root.position.y = from.y + 0.12 * (1 - k); });
    } else await d.tween(520, (k) => { tilt(down * k * k); if (v.ink) v.ink.flat = k * k; drop.material.opacity = Math.max(0, 1 - k * 1.6); });
    drop.visible = false; if (!ok()) return stop();
    d.sfx.boot(0.9); if (d.juice()) d.fx.kick(0.22); d.fx.burst(d.up(v.root.position, 0.1), 0xb8c4cc, { count: 12, speed: 1.2, size: 0.2, life: 0.6 }); d.hush();
    if (hv.ink && hv.ink.has('sad')) { hv.castUntil = gameNow() + 1e9; hv.ink.setFrame('sad'); }   // from here on she stands and walks the way Justin drew her for this moment
    // 3. Quiet. She only looks at him.
    await beat(1300); for (const l of T.after) { if (!ok()) return stop(); await say(l); }
    if (!ok()) return stop();
    box.classList.remove('on');
    // 4. The player walks her over to him and taps SIT, then LIE DOWN whenever they are ready (Justin). The drawings are
    // Justin's: she sits down, sighs, and later lets herself drop. The picture fades while she falls.
    hv.castUntil = v.castUntil = gameNow() + 1e9;
    const SAD = { idle: 'sad', walk: 'sadwalk' }, show = (k) => { if (hv.ink) { if (SAD[k] && hv.ink.has(SAD[k])) k = SAD[k]; if (hv.ink.state !== k && (k === 'idle' || hv.ink.has(k))) hv.ink.setFrame(k); } else if (k === 'sit') hv.body.scale.y = 0.72; else if (k === 'lie') { hv.body.scale.y = 1; hv.body.rotation.z = 1.5; } };
    if (!await walkOver({ s, T, d, ok, ov, her, him, hv, show, open })) return stop();
    const cam = d.toCam(d.world(him.x, him.z)), dad = d.world(him.x, him.z), infront = (x, z) => d.world(x, z).sub(dad).setY(0).normalize().dot(cam);
    if (infront(her.x, her.z) < 0.35) {   // he lies across the picture, so she sits down in front of him
      const b1 = EIGHT.map(([x, z]) => [him.x + x, him.z + z]).filter(([x, z]) => open(x, z)).sort((p, q) => infront(...q) - infront(...p))[0]; if (b1) { await stepTo(d, hv, b1, show); her.x = b1[0]; her.z = b1[1]; if (!ok()) return stop(); }
    }
    d.push(hv.root.position.clone().lerp(v.root.position, 0.45).setY(0.3), 0.6, 2600); show('bend'); await d.sleep(420); if (!ok()) return stop(); show('kneel'); d.sfx.boot(0.3); await d.sleep(900); if (!ok()) return stop();
    show('sit'); await d.sleep(800); if (!ok()) return stop(); const y = hv.body.scale.y;
    const breath = (ms, deep) => d.tween(ms, (k) => { hv.body.scale.y = y * (1 + deep * Math.sin(k * Math.PI)); });
    breath(1500, 0.035); if (T.sigh) await say(T.sigh); if (!ok()) return stop(); box.classList.remove('on');
    phase = 'sit'; const lie = button(ov, T.lie || 'LIE DOWN', d); if (d.auto()) setTimeout(lie.press, 1200);   // she stays there as long as you like
    while (!lie.done) { await d.sleep(60); if (!ok()) return stop(); if (!lie.breathing) { lie.breathing = true; breath(3200, 0.014).then(() => { lie.breathing = false; }); } }
    phase = ''; lie.el.remove(); show('lean'); await d.sleep(360); if (!ok()) return stop(); if (hv.root.userData.base) hv.root.userData.base.visible = false; show('lie'); d.sfx.boot(0.7); d.fx.burst(d.up(hv.root.position, 0.1), 0xb8c4cc, { count: 8, speed: 1, size: 0.18, life: 0.6 });
    fade('1.9s ease-in'); await d.sleep(1150);
    await d.sleep(860); if (!ok()) return stop();
    d.scene.remove(drop); drop.material.dispose(); d.finished();   // the still pictures come up by themselves (squareStory.js, step `sera-floor`)
    await d.sleep(500); document.body.classList.remove('holdEnd'); ov.style.pointerEvents = 'none'; ov.style.opacity = '0'; await d.sleep(720); ov.remove();
  }
  // One big button at the bottom. Taps, Space / Enter / E and A on a pad all press it.
  function button(ov, text) {
    const b = document.createElement('button'); b.id = 'kpGo'; b.dataset.gp = 'A'; b.type = 'button'; b.textContent = text; const o = { el: b, done: false, press: () => { if (o.done || !b.isConnected) return; o.done = true; d.sfx.select(); } };
    b.onclick = (e) => { e.stopPropagation(); o.press(); }; ov.append(b); act = { ...act, button: o }; return o;
  }
  async function walkOver({ s, T, ok, ov, her, him, hv, show, open }) {
    if (!document.getElementById('kpCss')) { const c = document.createElement('style'); c.id = 'kpCss'; c.textContent = CSS; document.head.append(c); }
    const free = (x, z) => open(x, z) && !(x === him.x && z === him.z), next = (x, z) => Math.max(Math.abs(x - him.x), Math.abs(z - him.z)) <= 1, held = new Set(); let path = [];
    const route = (tx, tz) => {   // shortest way over the free tiles, diagonals allowed but not between two things
      const key = (x, z) => x + ',' + z, seen = new Map([[key(her.x, her.z), null]]), q = [[her.x, her.z]];
      while (q.length) { const [x, z] = q.shift(); if (x === tx && z === tz) { const out = []; for (let k = [x, z]; k; k = seen.get(key(...k))) out.unshift(k); return out.slice(1); } for (const [a, b] of EIGHT) { const m = x + a, o = z + b; if (seen.has(key(m, o)) || !free(m, o) || (a && b && (!open(x + a, z) || !open(x, z + b)))) continue; seen.set(key(m, o), [x, z]); q.push([m, o]); } }
      return null;
    };
    const beside = () => EIGHT.map(([a, b]) => route(him.x + a, him.z + b)).filter(Boolean).sort((a, b) => a.length - b.length)[0];
    const steer = (dx, dy) => {   // a direction on the screen: the free tile that lies that way
      const c = d.toCam(d.world(her.x, her.z)), want = [c.z * dx - c.x * dy, -c.x * dx - c.z * dy];
      const t = EIGHT.map(([a, b]) => ({ a, b, dot: (a * want[0] + b * want[1]) / Math.hypot(a, b) / (Math.hypot(...want) || 1) })).filter((q) => q.dot > 0.6 && free(her.x + q.a, her.z + q.b)).sort((p, q) => q.dot - p.dot)[0]; return t ? [her.x + t.a, her.z + t.b] : null;
    };
    const tip = document.createElement('div'); tip.id = 'kpTip'; tip.textContent = T.go || 'Walk over to him'; ov.append(tip); let but = null, way = null;
    const go = (x, z) => { const p = x === him.x && z === him.z ? beside() : route(x, z); if (p) path = p; return !!p; };
    act = { go, pad: (f) => { way = f.dir || null; if (f.pressed.has('A') && but) but.press(); } }; phase = 'walk';
    ov.onclick = (e) => { const t = d.tileAt(e.clientX, e.clientY); if (t && go(t.x, t.z)) { d.sfx.select(); const p = path[path.length - 1]; if (p) d.fx.ring(d.world(...p), 0xffd890, { max: 0.9, life: 0.5 }); } };
    const KEY = { w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0] }, GP = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };
    keys = (e) => {
      const k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (KEY[k]) { if (e.type === 'keydown' && phase === 'walk') { held.add(k); if (!e.repeat) way = k; } else held.delete(k); } else if (![' ', 'enter', 'e'].includes(k)) return; else if (e.type === 'keydown' && !e.repeat && act && act.button) act.button.press();
      e.preventDefault(); e.stopImmediatePropagation();
    };
    addEventListener('keydown', keys, true); addEventListener('keyup', keys, true);
    if (d.auto()) path = beside() || [];
    while (ok()) {
      const near = next(her.x, her.z); tip.classList.toggle('off', near);
      if (near && !but) { but = button(ov, T.sit || 'SIT'); if (d.auto()) setTimeout(but.press, 700); } else if (!near && but) { but.el.remove(); but = null; act.button = null; }
      if (but && but.done) break;
      let dir = null; if (way) { dir = KEY[way] || GP[way]; way = null; } else if (held.size) { dir = [0, 0]; for (const k of held) { dir[0] += KEY[k][0]; dir[1] += KEY[k][1]; } if (!dir[0] && !dir[1]) dir = null; }
      if (dir) path = []; const to = dir ? steer(...dir) : path.shift();
      if (!to) { show('idle'); await d.sleep(30); continue; }
      her.x = to[0]; her.z = to[1]; d.focus([{ x: her.x, z: her.z }, { x: him.x, z: him.z }]); await stepTo(d, hv, to, show);
    }
    phase = ''; tip.remove(); if (but) but.el.remove(); if (act) act.button = null; held.clear(); ov.onclick = skip; return ok();
  }
  let keys = null; const done = () => { phase = ''; act = null; if (keys) { removeEventListener('keydown', keys, true); removeEventListener('keyup', keys, true); keys = null; } };
  return {
    play: async (tk) => { try { await play(tk); } finally { done(); } }, skip,
    get phase() { return phase; }, pad: (f) => { if (phase === 'walk') act.pad(f); else if (phase && act.button && f.pressed.has('A')) act.button.press(); },
    go: (x, z) => phase === 'walk' && act.go(x, z)   // for the tests
  };
}
