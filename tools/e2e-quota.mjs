// "Make Your Quota" (v2.103): menu, 6v6 on the big court, circle + meters, a fill, a Quota made, the circle moving, the win at 100%, the arrow.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-quota.mjs 390 844 portrait   (MAP=court | lane | court24.. or DEV=1 = tester menu, STAY=1 = the circle stays, NORMAL=1 = without double AP, URL=live address without a query)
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
ok((await page.isVisible('#segTurns')) === !!dev, 'double AP switch: testers only'); const big = !dev || !process.env.NORMAL;   // regular players always have it
if (dev) { await page.tap('#segClock button[data-v=off]'); await page.tap(`#segTurns button[data-v=${big ? 'big' : 'normal'}]`); }
if (dev) { await page.tap(`#segBig button[data-v=${MAP}]`); await page.tap('#segCircle button[data-v=' + (process.env.STAY ? 'stay]' : 'move]')); }
const moves = !process.env.STAY && MAP !== 'lane';
await page.locator('#winGroup').scrollIntoViewIfNeeded(); await shot('menu');
await page.tap('#btnStart'); await until(() => window.__capsule.state.win && !document.querySelector('#goalChip.hidden') && document.getElementById('goalChip'));
ok(/YOU 0% · THEM 0% · CIRCLE EMPTY/.test(await page.textContent('#goalChip')), 'chip: ' + await page.textContent('#goalChip'));
ok(await ev((m) => { const s = window.__capsule.state; return s.board.length === m && s.units.filter((u) => u.team === 'player').length >= 6; }, SIZE), 'board size and a full squad');
ok(await ev(([b, d]) => window.__capsule.state.ap === (b && d ? 14 : 7) && !!window.__capsule.state.swings === b, [big, !!dev])   /* the normal mix starts with 7 AP in round 1 */, 'AP: ' + await page.textContent('#apNum') + (big ? ', two attacks each' : ''));
if (big) { await ev(() => { const c = window.__capsule; c.select(c.state.units.find((u) => u.team === 'player' && u.type !== 'symbol').id); }); ok(/ attacks? left/.test(await page.textContent('#hint')), 'hint: ' + await page.textContent('#hint')); await shot('big'); await ev(() => window.__capsule.select(null)).catch(() => {}); }
await page.waitForTimeout(3200); await shot('start');
if (!phone && !(await page.isVisible('#circleArrow'))) console.log('NOTE a wide screen shows the circle from the start');
else { ok(await page.isVisible('#circleArrow'), 'arrow while the circle is off screen'); await page.tap('#circleArrow'); await page.waitForTimeout(2200); } await shot('circle');
ok(!(await page.isVisible('#circleArrow')), 'tap on it shows the circle, the arrow goes');
// three of ours inside, everybody else frozen: a fill once both have gone
const put = (n) => ev((n) => { const c = window.__capsule, s = c.state, t = s.win.spots[0].tiles; let i = 0; s.cmd.enemy = 'kael'; for (const u of s.units) if (u.team === 'enemy') u.lead = 'kael'; for (const u of s.units) if (u.type !== 'symbol') { if (u.team === 'enemy') u.frozen = { by: 'x' }; else if (i < n && u.alive) { const q = t[[0, 9, 21][i]]; u.x = q.x; u.z = q.z; i++; } } c.syncViews(); c.refresh && c.refresh(); }, n);
const end = () => ev(() => { const b = document.getElementById('btnEnd'); b.click(); if (window.__capsule.state.turn === 'player') b.click(); });
await put(3); await page.waitForTimeout(400); await end(); ok(await until(() => window.__capsule.state.win.score.player >= 10), 'people in the circle fill the Quota'); await shot('fill');
ok(await until(() => window.__capsule.state.turn === 'player' && window.__capsule.state.turnNumber === 2 && !window.__capsule.busy), 'our turn again');
// close to a Quota: the next spot shows; then it is made and the circle moves; then the second one wins
await ev(() => { window.__capsule.state.win.score.player = 24; }); await put(3); await end();
await until(() => window.__capsule.state.turnNumber === 3 && window.__capsule.state.turn === 'player'); await page.waitForTimeout(1200);
ok((await ev(() => !!window.__capsule.state.win.next)) === !!moves, moves ? 'the next spot shows before the Quota is made' : 'the circle stays, so no next spot'); await page.tap('#btnView'); await page.waitForTimeout(1500); await shot('map');
console.log('NOTE draw calls', await ev(() => { const r = window.__capsule.renderInfo(); return r.calls + ' calls, ' + r.tris + ' triangles'; }));
await put(3); await end(); ok(await until(() => window.__capsule.state.win.no === 1), 'a Quota made'); await page.waitForTimeout(900); await shot('made');
ok(await ev((m) => { const s = window.__capsule.state; return s.win.score.player === 50 && (s.win.spots[0].cx !== (s.board.length - 1) / 2) === m; }, !!moves), 'we are at 50%, the circle ' + (moves ? 'moved' : 'stayed'));
ok(await until(() => window.__capsule.state.turnNumber === 4 && window.__capsule.state.turn === 'player'), 'the fight goes on'); await page.waitForTimeout(1500); await shot('moved');
await ev(() => { window.__capsule.state.win.score.player = 90; }); await put(3); await end();
ok(await until(() => window.__capsule.state.winner === 'player' && !document.querySelector('#result.hidden')), '100% wins the fight'); await page.waitForTimeout(1200); await shot('won');
ok(/100%/.test(await page.textContent('#resultText')), 'result: ' + await page.textContent('#resultText'));
const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l)); ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
