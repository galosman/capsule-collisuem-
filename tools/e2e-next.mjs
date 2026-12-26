// v2.158: a finished piece turns the hint into NEXT; LB / RB, arrows and Tab skip finished pieces.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-next.mjs 390 844 portrait   ART=classic   URL=https://... (live, no query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch(), logs = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage();
watch(page, logs, { circle: true, closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
await page.goto((process.env.URL || 'http://game.test/index.html') + (process.env.ART ? '?art=' + process.env.ART : ''), { waitUntil: 'load' });
const ev = (f, a) => page.evaluate(f, a), until = async (f, ms = 25000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await page.waitForTimeout(80); } return false; };
const calm = () => { const c = window.__capsule; return c.started && c.state.turn === 'player' && !document.getElementById('btnEnd').disabled; };
await until(() => window.__capsuleReady); await ev(() => document.getElementById('btnStart').click()); await until(calm);
const ids = await ev(() => window.__capsule.state.units.filter((u) => u.team === 'player' && u.type !== 'symbol').map((u) => u.id));
await ev((q) => window.__capsule.select(q), ids[0]); ok(!(await ev(() => document.getElementById('hint').classList.contains('next'))), 'fresh piece: the normal hint');
// the first two have used both actions
await ev(([a, b]) => { const C = window.__capsule, s = C.state; for (const u of s.units) if (u.id === a || u.id === b) u.acted = { at: s.turnNumber + ':' + s.turn, n: 2 }; C.refresh(); }, ids); await page.waitForTimeout(700);
await until(() => document.getElementById('hint').classList.contains('next'), 6000);   // a start animation may still be running
const t = await page.textContent('#hint'), r = await page.locator('#hint').boundingBox(); ok(/is done.*NEXT: /.test(t) && r.height >= 44 && r.x >= 0 && r.x + r.width <= w, 'NEXT: ' + t + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); await page.screenshot({ path: `${SCRATCH}/next-${tag}.png` });
await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await page.waitForTimeout(300); ok(await ev(() => window.__capsule.selected) === ids[2], 'a tap picks the third, the finished second is skipped');
await ev(() => window.__capsule.jump('player', -1)); ok(await ev(() => window.__capsule.selected) === ids[ids.length - 1], 'LB goes past both finished ones');
await ev(() => window.__capsule.jump('player', 1)); ok(await ev(() => window.__capsule.selected) === ids[2], 'RB too');
await ev((l) => { const C = window.__capsule, s = C.state; for (const u of s.units) if (l.includes(u.id)) u.acted = { at: s.turnNumber + ':' + s.turn, n: 2 }; C.refresh(); }, ids); ok(!(await ev(() => document.getElementById('hint').classList.contains('next'))), 'nobody left: no NEXT');
const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 2).join('|')); await browser.close();
