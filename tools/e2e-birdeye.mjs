// v2.39 test (e2e-birdeye): aiming a ULT switches the battle camera to a straight-down bird's-eye view
// (Justin: Cleo's ULT was too cluttered to aim, impossible in first person); cancelling returns to the camera
// you had. Run from tactical and from the shoulder view.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (process.env.URL) await page.goto(process.env.URL, { waitUntil: 'load' }); else { await installRoutes(page, ROOT); await page.goto('http://game.test/index.html', { waitUntil: 'load' }); }
const ev = (f, a) => page.evaluate(f, a);
const pickCmd = () => ev(() => { const b = document.querySelector('#ultPanel .ultRow[data-key=cmd]'); if (b) b.click(); });   // v2.130 the panel lists the whole team first
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const cam = () => ev(() => window.__capsule.cam);
await page.waitForTimeout(1200);
await page.tap('#btnStart'); await page.waitForTimeout(3500);
const ovOpen = () => ev(() => { const o = document.getElementById('pfOv'); return !!o && !o.classList.contains('hidden'); });
if (await ovOpen()) await ev(() => document.querySelector('#pfOv .pfX').click());
for (const mode of ['tac', 'close']) {
  while ((await cam()).mode !== mode) { await page.tap('#btnView'); await page.waitForTimeout(1500); }
  await ev(() => { const s = window.__capsule.state; s.ult.player.meter = 100; s.ult.player.used = 0; s.ult.player.from = {}; delete s.ult.player.at; window.__capsule.refresh(); });
  await page.waitForTimeout(300);
  await ev(() => document.getElementById('ultBtn').click()); await pickCmd(); await page.waitForTimeout(2500);
  let c = await cam();
  ok(c.bird && c.eff === 'top', `${mode}: aiming the ULT switches to bird's-eye (bird ${c.bird}, eff ${c.eff})`);
  ok(c.dir[1] < -0.97, `${mode}: looking straight down (dir.y ${c.dir[1].toFixed(3)})`);
  const off = await ev(() => { const c = window.__capsule; return c.state.units.filter((u) => u.alive).map((u) => c.screenOf(u.x, u.z, 0.3)).filter((p) => p.x < 0 || p.y < 40 || p.x > innerWidth || p.y > innerHeight).length; });
  ok(off === 0, `${mode}: whole board on screen (${off} pieces off)`);
  await page.screenshot({ path: `${SCRATCH}/vbird-${tag}-${mode}.png` });
  await ev(() => window.__capsule.cu().close());
  await page.waitForTimeout(2500);
  c = await cam();
  ok(!c.bird && c.eff === 'tac' && c.mode === mode, `${mode}: cancel returns to ${mode} (eff ${c.eff})`);
}
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
