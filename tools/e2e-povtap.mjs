// v2.30 test (e2e-povtap): shoulder view taps. Justin: "in first person sometimes I can't click or do anything".
// The followed unit used to be skipped by every tap, so once it was unselected it could never be tapped again.
// Checks: tap the followed (unselected) unit = select it; then a tile tap moves it.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (process.env.URL) await page.goto(process.env.URL, { waitUntil: 'load' }); else { await installRoutes(page, ROOT); await page.goto('http://game.test/index.html', { waitUntil: 'load' }); }
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
await page.waitForTimeout(1200);
await page.tap('#btnStart'); await page.waitForTimeout(3500);
const ovOpen = () => ev(() => { const o = document.getElementById('pfOv'); return !!o && !o.classList.contains('hidden'); });
if (await ovOpen()) await ev(() => document.querySelector('#pfOv .pfX').click());
if ((await ev(() => window.__capsule.cam.mode)) !== 'pov') { await page.tap('#btnView'); await page.waitForTimeout(1500); }
const id = 'player-seaSerpent';
await ev((i) => window.__capsule.select(i), id); await page.waitForTimeout(2500);
await ev(() => window.__capsule.select(null)); await page.waitForTimeout(1500);
const c0 = await ev(() => window.__capsule.cam);
ok(c0.pov === id && !(await ev(() => window.__capsule.selected)), 'camera still behind the unselected ' + c0.pov);
const p = await ev((i) => { const c = window.__capsule, u = c.state.units.find((v) => v.id === i); return c.screenOf(u.x, u.z, 0.7); }, id);
const onCanvas = await ev(({ x, y }) => { const e = document.elementFromPoint(x, y); return !!e && e.tagName === 'CANVAS'; }, p);
ok(onCanvas, 'followed unit is visible to tap at ' + Math.round(p.x) + ',' + Math.round(p.y));
await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(600);
ok(await ev(() => window.__capsule.selected) === id, 'tapping the followed unit selects it');
const tile = await ev(() => { const c = window.__capsule; const m = c.overlayModes().filter(([, md]) => md === 'move').map(([k]) => k.split(',').map(Number));
  for (const [x, z] of m) { const q = c.screenOf(x, z, 0); const e = document.elementFromPoint(q.x, q.y); if (e && e.tagName === 'CANVAS' && q.y > 90) return { x, z, q }; } return null; });
if (tile) {
  const before = await ev((i) => { const u = window.__capsule.state.units.find((v) => v.id === i); return [u.x, u.z]; }, id);
  await page.touchscreen.tap(tile.q.x, tile.q.y); await page.waitForTimeout(1800);
  const after = await ev((i) => { const u = window.__capsule.state.units.find((v) => v.id === i); return [u.x, u.z]; }, id);
  ok(after.join() !== before.join(), 'then a tile tap moves it ' + before + ' → ' + after);
} else ok(false, 'no move tile on screen');
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
