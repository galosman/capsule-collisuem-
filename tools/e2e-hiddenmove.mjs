// v2.126 test (e2e-hiddenmove): a hidden enemy that walks gives nothing away (piece, ring, dust, sound, log, camera, shoulder view),
// and one that ends its walk within 2 tiles of yours only shows up for the last steps.
// Usage: node tools/e2e-hiddenmove.mjs 390 844 portrait   (URL=https://galosman.github.io/capsule-collisuem-/ for the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html';
const browser = await launch();
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
await page.goto(BASE + (BASE.includes('?') ? '&dev' : '?dev'), { waitUntil: 'load' }); await page.waitForTimeout(1500);
const ev = (f, a) => page.evaluate(f, a);
console.log('version', await ev(() => window.__capsule.version));
await ev(() => { const c = window.__capsule; c.profile.setTeam(['wraith', 'shadowFiend', 'flameDragon', 'ironKnight', 'forestGolem']); c.profile.setCommander('cleo'); c.settings.mode = 'skirmish'; c.settings.map = 'classic'; c.settings.ultSource = 'commander'; });
await page.tap('#btnStart'); await page.waitForTimeout(3500);
// Stage the board, let the computer do one thing with its Shadow Fiend, and write down what the screen showed meanwhile.
const play = ({ from, to, others, hidden = true, act = null, cam = 'tac' }) => ev(async ({ from, to, others, hidden, act, cam }) => {
  const c = window.__capsule, s = c.state, spots = { 'enemy-shadowFiend': from, ...others };
  s.board = s.board.map((r) => r.map(() => 'Plains')); s.turn = 'enemy'; s.ap = 9;
  let k = 0; for (const u of s.units) { const p = spots[u.id] || (u.team === 'player' ? [k++ % 5, 7] : null); if (p) { [u.x, u.z] = p; } else { u.x = 7; u.z = 7; u.alive = false; } }
  for (const u of s.units) if (spots[u.id]) u.alive = true;
  const f = s.units.find((u) => u.id === 'enemy-shadowFiend'); f.stealth = hidden; f.movedAt = f.abilityUsed = null;
  for (const u of s.units) { const v = c.views.get(u.id), p = c.world(u.x, u.z); v.root.position.set(p.x, p.y, p.z); v.root.visible = u.alive; }
  while (c.cam && window.__cam !== cam) { document.getElementById('btnView').click(); window.__cam = cam === 'pov' ? (document.querySelector('#btnView small').textContent === 'BEHIND' ? 'pov' : null) : 'tac'; }
  c.refresh(); await new Promise((r) => setTimeout(r, 900));
  const v = c.views.get(f.id), seen = [], fxAt = [], bodies = [];
  v.root.traverse((o) => { if (o.isMesh) { bodies.push([o, o.onBeforeRender]); o.onBeforeRender = () => { const p = v.root.position, q = c.world(0, 0), t = c.world(1, 0).x - q.x; seen.push(+(((p.x - q.x) / t)).toFixed(2)); }; } });
  const kit = c.fx, keep = {}; for (const n of ['burst', 'ring', 'text', 'flash', 'smoke', 'streak']) { keep[n] = kit[n]; kit[n] = function (p, ...a) { fxAt.push(n); return keep[n].call(this, p, ...a); }; }
  let ring = 0, on = true; const look = () => { if (c.ringShown()) ring++; if (on) requestAnimationFrame(look); }; look();
  const cam0 = JSON.stringify(c.cam.target), rows = c.logRows('all').length;
  const did = await c.playAction(act || { type: 'move', unitId: f.id, x: to[0], z: to[1] });
  on = false; for (const [o, b] of bodies) o.onBeforeRender = b; for (const n in keep) delete kit[n];
  const log = c.logRows('all').slice(rows).map((r) => r.text || r.html || JSON.stringify(r)).join(' | ');
  return { did, at: [f.x, f.z], drawn: seen.length, first: seen[0], fx: fxAt, ring, moved: JSON.stringify(c.cam.target) !== cam0, log };
}, { from, to, others, hidden, act, cam });
const far = { 'player-ironKnight': [0, 6], 'player-wraith': [1, 6], 'player-symbol': [0, 7], 'enemy-symbol': [7, 0] };
let r = await play({ from: [6, 2], to: [4, 2], others: far, hidden: false });
console.log('  not hidden', JSON.stringify(r)); ok(r.did && r.drawn > 0 && r.ring > 0 && r.fx.length > 0, 'check of the test itself: a normal enemy walk IS seen');
r = await play({ from: [6, 2], to: [4, 2], others: far });
console.log('  hidden', JSON.stringify(r));
ok(r.did && r.at[0] === 4 && r.drawn === 0, 'a hidden enemy walking far away is never drawn');
ok(r.ring === 0, 'no ring or glow on the ground under it'); ok(r.fx.length === 0, 'no dust or other effects'); ok(!r.moved, 'the camera does not follow it'); ok(!/tile/.test(r.log), 'the log does not say how far it went');
await page.screenshot({ path: `${SCRATCH}/hiddenmove-${tag}.png` });
r = await play({ from: [7, 2], to: [4, 2], others: { ...far, 'player-ironKnight': [2, 2] } });
if (!r.did) r = await play({ from: [6, 2], to: [4, 2], others: { ...far, 'player-ironKnight': [2, 2] } });
console.log('  ends next to you', JSON.stringify(r));
ok(r.did && r.drawn > 0 && r.first <= 4.5, 'ending within 2 tiles: appears only for the last steps (first seen at column ' + r.first + ')');
r = await play({ from: [4, 2], to: [6, 2], others: { ...far, 'player-ironKnight': [2, 2] } });
console.log('  walks away', JSON.stringify(r)); ok(r.did && r.drawn > 0, 'walking out of sight: seen until it is out of reach');
r = await play({ from: [6, 2], to: [4, 2], others: far, cam: 'pov' });
console.log('  shoulder view', JSON.stringify(r)); ok(r.did && r.drawn === 0 && await ev(() => window.__capsule.cam.pov !== 'enemy-shadowFiend'), 'shoulder view: not drawn, not followed');
const errs = logs.filter((l) => /pageerror|Error/.test(l));
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
