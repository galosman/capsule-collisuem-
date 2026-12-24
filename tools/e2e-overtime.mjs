// Overtime of "Make Your Quota" on screen, for testers: the timer starts on turn 7, then heavy hits (quotaMode.js QUOTA.overtime).
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-overtime.mjs 390 844 portrait   (URL=live address without a query)
// The enemy is always led by Kael here: Therma's Clear Head would thaw the enemies the test freezes.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], MAP = process.env.MAP || 'court14', dev = MAP !== 'court14' || true || process.env.STAY, SIZE = MAP === 'lane' ? 16 : +MAP.slice(5) || 16;
const browser = await launch(), phone = w < 900;
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: phone });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
page.setDefaultTimeout(8000); process.on('uncaughtException', (e) => { console.log('FAIL ' + e.message.split('\n')[0], logs.filter((l) => /error/i.test(l)).slice(0, 4)); process.exit(1); });
const ev = (f, a) => page.evaluate(f, a), shot = (n) => page.screenshot({ path: `${SCRATCH}/ot-${tag}-${n}.png` });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f)) return true; await page.waitForTimeout(250); } return false; };
await page.goto((process.env.URL || 'http://game.test/index.html') + '?dev', { waitUntil: 'load' }); await until(() => !!window.__capsule);
const put = (n) => ev((n) => { const c = window.__capsule, s = c.state, t = s.win.spots[0].tiles; let i = 0; s.cmd.enemy = 'kael'; for (const u of s.units) if (u.team === 'enemy') u.lead = 'kael'; for (const u of s.units) if (u.type !== 'symbol') { if (u.team === 'enemy') u.frozen = { by: 'x' }; else if (i < n && u.alive) { const q = t[[0, 9, 21][i]]; u.x = q.x; u.z = q.z; i++; } } c.syncViews(); c.refresh && c.refresh(); }, n);
const end = () => ev(() => { const b = document.getElementById('btnEnd'); b.click(); if (window.__capsule.state.turn === 'player') b.click(); });
const chip = () => page.textContent('#goalChip'), C = () => ev(() => window.__capsule.state.win.clock);
const turn = (n) => until(new Function('return window.__capsule.state.turnNumber >= ' + n + ' && window.__capsule.state.turn === "player" && !window.__capsule.busy'));
await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#segWin button[data-v=quota]'); await page.locator('#segClock').scrollIntoViewIfNeeded();
ok(/Overtime from turn 7: every 2 turns/.test(await page.textContent('#mapNote')), 'menu: ' + await page.textContent('#mapNote')); await shot('menu');
await page.tap('#btnStart'); await until(() => !!window.__capsule.state.win && !window.__capsule.busy); await page.waitForTimeout(2500);
ok(!/OVERTIME/.test(await chip()), 'quiet before overtime: ' + await chip());
await ev(() => { const s = window.__capsule.state; s.turnNumber = 6; s.win.clock.left = 3; }); await put(3); ok(/OVERTIME STARTS ON TURN 7/.test(await chip()), 'turn 6: ' + await chip());
await end(); ok(await until(() => /HEAVY HIT IN 2 TURNS/.test(document.body.textContent) && window.__capsule.state.win.clock.over), 'the overtime banner'); await shot('start'); await turn(7); await page.waitForTimeout(800);
ok(/OVERTIME · OUTSIDE LOSES 40% HP IN 2 TURNS/.test(await chip()), 'turn 7: ' + await chip()); await shot('seven');
await put(3); await end(); await turn(8); await page.waitForTimeout(800); ok(/HP AFTER THIS TURN/.test(await chip()), 'turn 8: ' + await chip());
await ev(() => { window.__capsule.state.win.score.player = 10; }); await put(3); const hp = () => ev(() => window.__capsule.state.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol').map((u) => u.hp / u.maxHp)), was = await hp();
await end(); await until(() => window.__capsule.state.win.no === 1); await page.waitForTimeout(2300); await shot('hit'); await turn(9); const now = await hp();
ok(now.every((v, i) => v < was[i] - 0.3) && (await C()).left === 2, 'everybody outside lost health, the timer runs again');
await page.tap('#btnMenu'); await page.tap('#segClock button[data-v=off]'); ok(!/Overtime/.test(await page.textContent('#mapNote')), 'it can be switched off');
const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l)); ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
