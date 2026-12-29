// v2.13 / v2.209 test (e2e33): LOOK AROUND, the view from behind a piece. Dragging looks around (clamped), a tap ends it,
// it never plays: nobody moves, the enemy turn and the next fight use the normal camera.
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
const pick = await ev(() => { const c = window.__capsule, u = c.state.units.find((v) => v.alive && v.team === 'player' && v.type !== 'symbol'); c.select(u.id); c.look(u.id); return u.id; });
await page.waitForTimeout(3000);
c = await cam(); ok(c.mode === 'tac' && c.eff === 'pov' && c.pov === pick, 'looking from behind ' + pick);
const near = await ev(() => { const c = window.__capsule, u = c.state.units.find((v) => v.id === c.cam.pov), v = c.views.get(u.id).root.position, p = c.cam.pos, d = c.cam.dir;
  const s = c.screenOf(u.x, u.z, 0.6); return { d: Math.hypot(p[0] - v.x, p[2] - v.z), y: p[1] - v.y, behind: ((v.x - p[0]) * d[0] + (v.z - p[2]) * d[2]) / Math.hypot(d[0], d[2]), s }; });
ok(near.d > 2.5 && near.d < 9 && near.y > 2 && near.behind > 1, 'camera behind the unit ' + JSON.stringify(near));
ok(near.s.x > 0 && near.s.x < w && near.s.y > 60 && near.s.y < h - 60, 'the unit itself is on screen');
await page.screenshot({ path: `${SCRATCH}/v33-${tag}-pov.png` });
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
// looking only: a tap on the board ends it and does nothing else
const at = () => ev(() => window.__capsule.state.ap + '|' + window.__capsule.state.units.map((u) => u.x + ',' + u.z)), was = await at();
await page.touchscreen.tap(w / 2, h * 0.5); await page.waitForTimeout(1500);
c = await cam(); ok(c.eff === 'tac' && c.mode === 'tac' && was === await at(), 'a tap goes back to the map, nobody moved');
// it ends by itself when the turn does, and is never remembered
await ev((id) => { window.__capsule.look(id); }, pick); await page.waitForTimeout(800); await ev(() => window.__capsule.endTurn()); await page.waitForTimeout(1500);
ok((await cam()).eff === 'tac' && !(await ev(() => document.body.classList.contains('looking'))), 'the enemy turn is played from the normal camera');
ok(await waitIdle(), 'enemy turn finished');
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200); ok((await cam()).mode === 'tac', 'no fight starts in it');
const ri = await ev(() => window.__capsule.renderInfo()); console.log('  render', JSON.stringify(ri));
const errs = logs.filter((l) => /error/i.test(l) && !/Failed to load/.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
