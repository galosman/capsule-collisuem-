// v2.13 test (e2e33): camera modes. CAM button toggles Tactical ↔ Shoulder (Valkyria-style, behind the
// selected / acting unit, which stays on screen), drag looks around (clamped),
// taps still select and move, enemy turn follows the acting unit, choice persists. Screenshots per mode.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const cam = () => ev(() => window.__capsule.cam);
const waitIdle = async (ms = 40000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(() => !window.__capsule.busy && window.__capsule.state.turn === 'player')) return true; await page.waitForTimeout(150); } return false; };
await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
await page.tap('#btnStart'); await page.waitForTimeout(3200);
ok((await page.textContent('#btnView')).includes('CAM'), 'CAM button in the dock: ' + (await page.textContent('#btnView')));
let c = await cam(); ok(c.mode === 'tac' && c.eff === 'tac', 'starts in tactical');
await page.screenshot({ path: `${SCRATCH}/v33-${tag}-tac.png` });
// 1st person with nothing selected = a player monster
await page.tap('#btnView'); await page.waitForTimeout(2500);
c = await cam(); ok(c.mode === 'pov' && c.eff === 'pov' && c.pov && c.pov.startsWith('player-'), 'shoulder view on ' + c.pov);
ok(Math.abs(c.fov - 54) < 2, 'wider fov ' + c.fov.toFixed(1));
const near = await ev(() => { const c = window.__capsule, u = c.state.units.find((v) => v.id === c.cam.pov), v = c.views.get(u.id).root.position, p = c.cam.pos, d = c.cam.dir;
  const s = c.screenOf(u.x, u.z, 0.6); return { d: Math.hypot(p[0] - v.x, p[2] - v.z), y: p[1] - v.y, behind: ((v.x - p[0]) * d[0] + (v.z - p[2]) * d[2]) / Math.hypot(d[0], d[2]), s }; });
ok(near.d > 2.5 && near.d < 9 && near.y > 2 && near.behind > 1, 'camera behind the unit ' + JSON.stringify(near));
ok(near.s.x > 0 && near.s.x < w && near.s.y > 60 && near.s.y < h - 60, 'the unit itself is on screen');
ok((await page.textContent('#btnView')).includes('BEHIND'), 'label BEHIND');
await page.screenshot({ path: `${SCRATCH}/v33-${tag}-pov.png` });
// select a unit: camera moves to it
const pick = await ev(() => { const c = window.__capsule; const u = c.state.units.find((v) => v.alive && v.team === 'player' && v.id !== c.cam.pov && !v.type.includes('symbol')); c.select(u.id); return u.id; });
await page.waitForTimeout(1500);
c = await cam(); ok(c.pov === pick, 'selecting switches eyes to ' + pick);
// drag looks around and is clamped
const d0 = c.dir;
await page.mouse.move(w / 2, h / 2); // touch drag via CDP
const cdp = await ctx.newCDPSession(page);
const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
await touch('touchStart', w / 2, h * 0.4);
for (let i = 1; i <= 12; i++) { await touch('touchMove', w / 2 + i * 12, h * 0.4 + i * 60); await page.waitForTimeout(16); }
await touch('touchEnd'); await page.waitForTimeout(400);
c = await cam(); const turned = Math.abs(c.dir[0] - d0[0]) + Math.abs(c.dir[2] - d0[2]);
ok(turned > 0.15, 'drag turns the view (' + turned.toFixed(2) + ')');
ok(c.dir[1] > -0.97 && c.dir[1] < 0.75, 'pitch clamped, dir.y ' + c.dir[1].toFixed(2));
ok(await ev(() => window.__capsule.selected) === pick, 'drag did not count as a tap');
// select each monster in turn (new subject = look offsets reset) until a highlighted move tile is on screen
let pick2 = null, tile = null;
for (const id of await ev(() => window.__capsule.state.units.filter((u) => u.alive && u.team === 'player' && u.type !== 'symbol').map((u) => u.id))) {
  await ev((i) => window.__capsule.select(i), id); await page.waitForTimeout(2200);
  tile = await ev(() => { const c = window.__capsule; const m = c.overlayModes().filter(([, md]) => md === 'move').map(([k]) => k.split(',').map(Number));
    for (const [x, z] of m) { const p = c.screenOf(x, z, 0); if (p.x > 30 && p.x < innerWidth - 30 && p.y > 90 && p.y < innerHeight - 90 && document.elementFromPoint(p.x, p.y) && document.elementFromPoint(p.x, p.y).tagName === 'CANVAS') { const h = c.pick ? null : null; return { x, z, p }; } } return null; });
  if (tile) { pick2 = id; break; }
}
const before = await ev((id) => { const u = window.__capsule.state.units.find((v) => v.id === id); return [u.x, u.z]; }, pick2);
if (tile) {
  await page.touchscreen.tap(tile.p.x, tile.p.y); await page.waitForTimeout(1800);
  const after = await ev((id) => { const u = window.__capsule.state.units.find((v) => v.id === id); return [u.x, u.z]; }, pick2);
  ok(after[0] !== before[0] || after[1] !== before[1], 'tap on a tile moves in shoulder view ' + JSON.stringify(before) + '→' + JSON.stringify(after) + ' ' + JSON.stringify(tile) + ' sel=' + await ev(() => window.__capsule.selected) + ' busy=' + await ev(() => window.__capsule.busy));
  await page.screenshot({ path: `${SCRATCH}/v33-${tag}-pov-moved.png` });
} else ok(false, 'no move tile visible on screen in shoulder view');
// enemy turn: eyes follow the acting enemy
await ev(() => { window.__capsule.endTurn(); });
let sawEnemy = false; const t0 = Date.now(); const seen = new Set();
while (Date.now() - t0 < 30000) { const k = await cam(); seen.add(k.pov + '|' + k.eff + '|' + k.ring); if (k.pov && k.pov.startsWith('enemy-')) { sawEnemy = true; break; } await page.waitForTimeout(100); }
ok(sawEnemy, 'enemy turn: camera follows the acting enemy ' + [...seen].join(','));
await page.screenshot({ path: `${SCRATCH}/v33-${tag}-pov-enemy.png` });
ok(await waitIdle(), 'enemy turn finished');
await page.waitForTimeout(1500);
c = await cam(); ok(c.pov && c.pov.startsWith('player-'), 'back on a player unit at your turn: ' + c.pov);
// back to tactical
await page.tap('#btnView'); await page.waitForTimeout(800); ok((await cam()).mode === 'close', 'then the close view'); await page.tap('#btnView'); await page.waitForTimeout(3500);
c = await cam(); ok(c.mode === 'tac' && Math.abs(c.fov - 38) < 1, 'back to tactical ' + c.mode + ' fov ' + c.fov.toFixed(1));
// persistence
await page.tap('#btnView'); await page.waitForTimeout(300);
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200);
c = await cam(); ok(c.mode === 'pov' && c.eff === 'tac', 'mode remembered, menu still uses the orbit view');
const ri = await ev(() => window.__capsule.renderInfo()); console.log('  render', JSON.stringify(ri));
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
