// "Make Your Quota" (v2.103): menu, 6v6 on the big court, circle + meters, a fill, the watch at zero, the circle moving, the arrow.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-quota.mjs 390 844 portrait   (MAP=court | lane | court24.. or DEV=1 = tester menu, STAY=1 = the circle stays, URL=live address without a query)
// The enemy is always led by Kael here: Therma's Clear Head would thaw the enemies the test freezes.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], MAP = process.env.MAP || 'court14', dev = MAP !== 'court14' || process.env.DEV || process.env.STAY, SIZE = MAP === 'lane' ? 16 : +MAP.slice(5) || 16;
const browser = await launch(), phone = w < 900;
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: phone });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
page.setDefaultTimeout(8000); process.on('uncaughtException', (e) => { console.log('FAIL ' + e.message.split('\n')[0], logs.filter((l) => /error/i.test(l)).slice(0, 4)); process.exit(1); });
const ev = (f, a) => page.evaluate(f, a), shot = (n) => page.screenshot({ path: `${SCRATCH}/quota-${MAP}-${tag}-${n}.png` });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f)) return true; await page.waitForTimeout(250); } return false; };
await page.goto((process.env.URL || 'http://game.test/index.html') + (dev ? '?dev' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule);
await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#segWin button[data-v=quota]');
ok(!(await page.isVisible('#segMap')) && !(await page.isVisible('#segSquad')), 'the mode brings its own map and 6v6');
ok((await page.isVisible('#segCircle')) === !!dev && (await page.isVisible('#segBig')) === !!dev, 'size and circle switches: testers only');
if (dev) { await page.tap(`#segBig button[data-v=${MAP}]`); await page.tap('#segCircle button[data-v=' + (process.env.STAY ? 'stay]' : 'move]')); }
const moves = !process.env.STAY && MAP !== 'lane';
await page.locator('#winGroup').scrollIntoViewIfNeeded(); await shot('menu');
await page.tap('#btnStart'); await until(() => window.__capsule.state.win && !document.querySelector('#goalChip.hidden') && document.getElementById('goalChip'));
ok(/6 ROUNDS.*QUOTA 0\/45.*CIRCLE EMPTY/.test(await page.textContent('#goalChip')), 'chip: ' + await page.textContent('#goalChip'));
ok(await ev((m) => { const s = window.__capsule.state; return s.board.length === m && s.units.filter((u) => u.team === 'player').length >= 6; }, SIZE), 'board size and a full squad');
await page.waitForTimeout(3200); await shot('start');
if (!phone && !(await page.isVisible('#circleArrow'))) console.log('NOTE a wide screen shows the circle from the start');
else { ok(await page.isVisible('#circleArrow'), 'arrow while the circle is off screen'); await page.tap('#circleArrow'); await page.waitForTimeout(2200); } await shot('circle');
ok(!(await page.isVisible('#circleArrow')), 'tap on it shows the circle, the arrow goes');
// three of ours inside, everybody else frozen: +25 at the end of our turn
const put = (n) => ev((n) => { const c = window.__capsule, s = c.state, t = s.win.spots[0].tiles; let i = 0; s.cmd.enemy = 'kael'; for (const u of s.units) if (u.team === 'enemy') u.lead = 'kael'; for (const u of s.units) if (u.type !== 'symbol') { if (u.team === 'enemy') u.frozen = { by: 'x' }; else if (i < n && u.alive) { const q = t[[0, 9, 21][i]]; u.x = q.x; u.z = q.z; i++; } } c.syncViews(); c.refresh && c.refresh(); }, n);
const end = () => ev(() => { const b = document.getElementById('btnEnd'); b.click(); if (window.__capsule.state.turn === 'player') b.click(); });
await put(3); await page.waitForTimeout(400); await end(); ok(await until(() => window.__capsule.state.win.score.player >= 20), 'people in the circle fill the Quota'); await shot('fill');
ok(await until(() => window.__capsule.state.turn === 'player' && window.__capsule.state.turnNumber === 2 && !window.__capsule.busy), 'our turn again');
// the watch runs out: they are short, we are not
await ev(() => { const s = window.__capsule.state; s.win.left = 2; }); await put(3); await end();
await until(() => window.__capsule.state.turnNumber === 3 && window.__capsule.state.turn === 'player'); await page.waitForTimeout(1200);
ok((await ev(() => !!window.__capsule.state.win.next)) === !!moves, moves ? 'the next spot shows before the watch hits zero' : 'the circle stays, so no next spot'); await page.tap('#btnView'); await page.waitForTimeout(1500); await shot('map');
console.log('NOTE draw calls', await ev(() => { const r = window.__capsule.renderInfo(); return r.calls + ' calls, ' + r.tris + ' triangles'; }));
const hp = await ev(() => window.__capsule.state.units.filter((u) => u.team === 'enemy').reduce((a, u) => a + u.hp, 0)); await put(3); await end();
ok(await until(() => window.__capsule.state.win.no === 1), 'the watch hits zero and a new one starts'); await page.waitForTimeout(900); await shot('missed');
ok(await ev((b) => { const s = window.__capsule.state; return s.win.need === 55 && (s.win.spots[0].cx !== (s.board.length - 1) / 2) === b[1] && s.units.filter((u) => u.team === 'enemy').reduce((a, u) => a + u.hp, 0) < b[0]; }, [hp, !!moves]), 'they paid with health, bigger Quota, the circle ' + (moves ? 'moved' : 'stayed'));
ok(await until(() => window.__capsule.state.turnNumber === 4 && window.__capsule.state.turn === 'player'), 'the fight goes on'); await page.waitForTimeout(1500); await shot('moved');
const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l)); ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
