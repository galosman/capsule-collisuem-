// The computer thinks ahead with double AP (foresight.js) while the picture keeps moving: a few enemy turns on the real page.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-foresight.mjs 390 844 portrait   (LEVEL=normal, URL=live address without a query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], LEVEL = process.env.LEVEL || 'hard';
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
page.setDefaultTimeout(8000); process.on('uncaughtException', (e) => { console.log('FAIL ' + e.message.split('\n')[0]); process.exit(1); });
const ev = (f, a) => page.evaluate(f, a), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 90000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f)) return true; await page.waitForTimeout(250); } return false; };
await page.goto((process.env.URL || 'http://game.test/index.html') + '?dev', { waitUntil: 'load' }); await until(() => !!window.__capsule);
await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#segWin button[data-v=quota]'); await page.locator('#segDiff').scrollIntoViewIfNeeded(); await page.tap(`#segDiff button[data-v=${LEVEL}]`);
await page.tap('#btnStart'); await until(() => !!window.__capsule.state.win && !window.__capsule.busy); await page.waitForTimeout(1500);
ok(await ev(() => window.__capsule.state.swings === 2), 'double AP is on'); ok(await ev((l) => window.__capsule.match.ai === l, LEVEL), 'the computer plays on ' + LEVEL);
// The longest stretch the page is stuck in one piece of work.
await ev(() => { window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (window.__capsule.state.turn === 'enemy') window.__long.push(Math.round(e.duration)); }).observe({ entryTypes: ['longtask'] }); });
for (let n = 2; n <= 3; n++) {
  const at = () => ev(() => window.__capsule.state.units.filter((u) => u.team === 'enemy').map((u) => u.x + ',' + u.z).join(' ')), was = await at();
  await ev(() => { const b = document.getElementById('btnEnd'); b.click(); if (window.__capsule.state.turn === 'player') b.click(); }); await until(() => window.__capsule.state.turn === 'enemy', 5000);
  const back = await until(new Function('const c = window.__capsule; return c.state.winner || (c.state.turn === "player" && c.state.turnNumber >= ' + n + ' && !c.busy)'));
  ok(back && was !== await at(), 'round ' + (n - 1) + ': the enemy team moved and gave the turn back');
}
const long = await ev(() => window.__long.sort((a, b) => b - a).slice(0, 5)); console.log('NOTE longest stretches in enemy turns (ms, slow test machine without a graphics card): ' + long.join(', '));
await page.screenshot({ path: `${SCRATCH}/fs-${tag}.png` });
await ev(() => window.__capsule.quit && 0); const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l)); ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
