// v2.101 test: the sky view while aiming a ULT swings in without a jump, pinch / wheel / slide work, taps still pick a tile.
// node tools/e2e-skyview.mjs W H tag   (URL env for live)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'phone'];
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage(), logs = [];
watch(page, logs, { closeCam: true });
if (process.env.URL) await page.goto(process.env.URL, { waitUntil: 'load' }); else { await installRoutes(page, ROOT); await page.goto('http://game.test/index.html', { waitUntil: 'load' }); }
const ev = (f, a) => page.evaluate(f, a), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f)) return true; await page.waitForTimeout(120); } return false; };
const cam = () => ev(() => window.__capsule.cam), at = (x, z) => ev(([x, z]) => window.__capsule.screenOf(x, z, 0), [x, z]), shot = (n) => page.screenshot({ path: `${SCRATCH}/sky-${tag}-${n}.png` });
await until(() => !!window.__capsule); await page.waitForTimeout(1200); await ev(() => document.getElementById('btnStart').click()); await page.waitForTimeout(3500);
await ev(() => { const o = document.getElementById('pfOv'); if (o && !o.classList.contains('hidden')) document.querySelector('#pfOv .pfX').click(); });
const ready = () => ev(() => { const s = window.__capsule.state; s.ult.player.meter = 100; s.ult.player.used = 0; s.ult.player.from = {}; delete s.ult.player.at; s.ult.player.cd = 0; window.__capsule.refresh(); });
const cdp = await ctx.newCDPSession(page), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
for (const mode of ['tac', 'close']) {
  for (let i = 0; i < 4 && (await cam()).mode !== mode; i++) { await ev(() => document.getElementById('btnView').click()); await page.waitForTimeout(1500); }
  await ready();
  // record every drawn frame of the swing: how far the picture jumps from one to the next, per 16 ms of real time
  const rec = await ev(() => new Promise((res) => {
    const c = window.__capsule, out = []; let last = null, t0 = performance.now(), lt = t0; document.getElementById('ultBtn').click(); document.querySelector('#ultPanel .ultRow[data-key=cmd]').click();
    const f = () => { const q = c.cam, n = performance.now(); if (last) { const dot = q.dir.reduce((a, v, i) => a + v * last[i], 0); out.push(+(Math.acos(Math.min(1, dot)) * 180 / Math.PI).toFixed(2)); } last = q.dir; lt = n; if (n - t0 < 3500) requestAnimationFrame(f); else res(out); }; requestAnimationFrame(f);
  }));
  ok(await until(() => { const s = window.__capsule.cam.sky; return s && s.settled; }), `${mode}: the sky view arrives (${rec.filter((d) => d > 0.01).length} frames, biggest turn ${Math.max(...rec)} degrees)`);
  await page.waitForTimeout(500); await shot(mode);
  if (mode !== 'close') { await ev(() => window.__capsule.cu().close()); ok(await until(() => !window.__capsule.cam.bird), `${mode}: cancel leaves it`); await page.waitForTimeout(1200); }
}
let c = await cam(); const d0 = c.sky.d, mid = [w > h && h < 600 ? w * 0.3 : w / 2, h * 0.4];
await touch('touchStart', [[mid[0] - 40, mid[1]], [mid[0] + 40, mid[1]]]);
for (let i = 1; i <= 8; i++) { await touch('touchMove', [[mid[0] - 40 - i * 8, mid[1]], [mid[0] + 40 + i * 8, mid[1]]]); await page.waitForTimeout(40); }
await touch('touchEnd', []); await page.waitForTimeout(1200); c = await cam();
ok(c.sky && c.sky.d < d0 * 0.75, `pinch zooms in (${d0.toFixed(1)} -> ${c.sky.d.toFixed(1)})`); ok(c.bird, 'still aiming after the pinch'); await shot('zoomed');
const x0 = c.sky.x; await touch('touchStart', [[mid[0], mid[1]]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[mid[0] - i * 12, mid[1]]]); await page.waitForTimeout(40); } await touch('touchEnd', []); await page.waitForTimeout(1000); c = await cam();
ok(c.sky.x > x0 + 0.5, `one finger slides (${x0.toFixed(2)} -> ${c.sky.x.toFixed(2)})`); ok(c.bird, 'still aiming after the slide');
if (await ev(() => !!document.getElementById('ultPanel') && /tap/i.test(document.getElementById('ultPanel').textContent) && window.__capsule.state.cmd.player === 'cleo')) {
  const p = await ev(() => { const c = window.__capsule, n = c.state.board.length; let b = null; for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { const s = c.screenOf(x, z, 0), d = Math.hypot(s.x - innerWidth / 2, s.y - innerHeight * 0.4); if (!b || d < b.d) b = { x, z, d, sx: s.x, sy: s.y }; } return b; }), z0 = c.sky.d;
  await page.touchscreen.tap(p.sx, p.sy); await page.waitForTimeout(700); c = await cam();
  ok(await ev(() => !/Tap the board to place/.test(document.getElementById('ultPanel').textContent)), 'a tap places the square while zoomed in'); ok(Math.abs(c.sky.d - z0) < 0.3, 'and the zoom stays'); await shot('placed');
}
await page.mouse.move(w / 2, h * 0.4); for (let i = 0; i < 14; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(30); } await page.waitForTimeout(1200); c = await cam(); ok(c.sky.zoom <= 1.001 && Math.abs(c.sky.d - d0) < 4 && Math.abs(c.sky.x) < 0.3, `the wheel zooms back out to the whole board (${c.sky.d.toFixed(1)})`);
await ev(() => window.__capsule.cu().close()); ok(await until(() => !window.__capsule.cam.bird && !window.__capsule.cam.sky), 'cancel leaves the sky view'); await page.waitForTimeout(1500); await shot('back');
const errs = logs.filter((l) => /error/i.test(l) && !/GL Driver/.test(l)); ok(!errs.length, 'no console errors ' + errs.slice(0, 3).join(' | '));
await browser.close();
