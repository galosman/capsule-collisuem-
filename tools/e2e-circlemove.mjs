// "Make Your Quota": which circle counts now, which one is next, what is safe (v2.246). Tags, dashed next circle, red stripes before the hit, the move.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-circlemove.mjs 390 844 portrait   (SUBS=1 = tester with the sub zones, URL=live address without a query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, circle: true, subs: !!process.env.SUBS }); if (!process.env.URL) await installRoutes(page, ROOT);
page.setDefaultTimeout(8000); process.on('uncaughtException', (e) => { console.log('FAIL ' + e.message.split('\n')[0], logs.filter((l) => /error/i.test(l)).slice(0, 4)); process.exit(1); });
const ev = (f, a) => page.evaluate(f, a), shot = (n) => page.screenshot({ path: `${SCRATCH}/cm-${tag}-${n}.png` });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f)) return true; await page.waitForTimeout(100); } return false; };
const text = (id) => ev((id) => { const e = document.getElementById(id); return getComputedStyle(e).display === 'none' ? '' : e.innerHTML.replace('<small>', ' / ').replace('</small>', ''); }, id);
await page.goto((process.env.URL || 'http://game.test/index.html') + (process.env.SUBS ? '?dev' : '?q'), { waitUntil: 'load' }); await until(() => !!window.__capsule);
await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#btnStart'); if (process.env.SUBS) { await page.waitForTimeout(2500); await page.tap('#plStart'); } await until(() => !!window.__capsule.state.win && !window.__capsule.busy); await page.waitForTimeout(1800);
const put = (n) => ev((n) => { const c = window.__capsule, s = c.state, t = s.win.spots[0].tiles; let i = 0; s.cmd.enemy = 'kael'; for (const u of s.units) if (u.team === 'enemy') u.lead = 'kael'; for (const u of s.units) if (u.type !== 'symbol') { if (u.team === 'enemy') u.frozen = { by: 'x' }; else if (i < n && u.alive) { const q = t[[0, 9, 21][i]]; u.x = q.x; u.z = q.z; i++; } } c.syncViews(); c.refresh && c.refresh(); }, n);
const end = () => ev(() => { const b = document.getElementById('btnEnd'); b.click(); if (window.__capsule.state.turn === 'player') b.click(); });
const turn = (n) => until(new Function('return window.__capsule.state.turnNumber >= ' + n + ' && window.__capsule.state.turn === "player" && !window.__capsule.busy'));
const map = async () => { while (!/MAP/i.test(await page.textContent('#btnView'))) { await page.tap('#btnView'); await page.waitForTimeout(150); } await page.waitForTimeout(1300); };
ok(!await text('nowTag') && !await text('nextTag'), 'no tags while only one circle matters');
await map();
// a Quota is close: the next one shows, as not open yet
await ev(() => { window.__capsule.state.win.score.player = 24; }); await put(3); await end(); await turn(2); await page.waitForTimeout(1300);
ok(/COUNTS NOW \/ MOVES AFTER THIS TURN/.test(await text('nowTag')) && /NEXT \/ OPENS AFTER/.test(await text('nextTag')), 'before a Quota: ' + await text('nowTag') + ' | ' + await text('nextTag')); await shot('quota-close');
// overtime
await ev(() => { const s = window.__capsule.state; s.turnNumber = 6; s.win.clock.left = 3; s.win.score.player = 0; s.win.score.enemy = 0; }); await put(2); await end(); await turn(7); await page.waitForTimeout(1300);
ok(/SAFE NOW \/ HEAVY HIT IN 2 TURNS/.test(await text('nowTag')) && /NEXT \/ OPENS IN 2 TURNS/.test(await text('nextTag')), 'turn 7: ' + await text('nowTag') + ' | ' + await text('nextTag')); await shot('two'); await page.tap('#btnView'); await page.waitForTimeout(1300); await shot('two-close'); await map();
await end(); await turn(8); await ev(() => { window.__capsule.state.win.score.player = 5; window.__capsule.refresh && window.__capsule.refresh(); }); await page.waitForTimeout(1300);
ok(/STAY IN HERE \/ HEAVY HIT AFTER THIS TURN/.test(await text('nowTag')) && /NOT SAFE YET/.test(await text('nextTag')), 'turn 8: ' + await text('nowTag') + ' | ' + await text('nextTag')); await shot('last');
const boxes = await ev(() => ['nowTag', 'nextTag'].map((i) => { const r = document.getElementById(i).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })), [a, b] = boxes;
ok(boxes.every((r) => r[0] >= 0 && r[2] <= w && r[1] >= 0 && r[3] <= h) && (a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1]), 'both tags on screen, not on top of each other');
await page.tap('#btnView'); await page.waitForTimeout(1500); await shot('last-close'); await ev(() => { const c = window.__capsule; c.select(c.state.units.find((u) => u.team === 'player' && u.alive && u.type !== 'symbol' && !c.state.win.spots[0].tiles.some((t) => t.x === u.x && t.z === u.z)).id); }); await page.waitForTimeout(1500); await shot('pick'); await ev(() => window.__capsule.select(null)).catch(() => {}); await map();
const no = await ev(() => window.__capsule.state.win.no); await end();
ok(await until(() => /THE HIT LANDS NOW/i.test(document.getElementById('nowTag').textContent)), 'the old circle is still there while the hit lands'); await shot('hit');
ok(await until(() => /SAFE NOW/.test(document.getElementById('nowTag').textContent)), 'then the next one lights up'); await shot('opened'); await turn(9); await page.waitForTimeout(1300);
ok(await ev((no) => window.__capsule.state.win.no === no + 1, no) && /IN 2 TURNS/.test(await text('nowTag')), 'turn 9: ' + await text('nowTag') + ' | ' + await text('nextTag')); await shot('after');
console.log('NOTE draw calls', await ev(() => window.__capsule.renderInfo().calls));
const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l)); ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
