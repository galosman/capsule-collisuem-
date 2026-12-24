// The clock of "Make Your Quota" on screen, for testers: round two, higher % wins, heavy hit (quotaMode.js QUOTA.clock).
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-clock.mjs 390 844 portrait   (URL=live address without a query)
// The enemy is always led by Kael here: Therma's Clear Head would thaw the enemies the test freezes.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], MAP = process.env.MAP || 'court14', dev = MAP !== 'court14' || true || process.env.STAY, SIZE = MAP === 'lane' ? 16 : +MAP.slice(5) || 16;
const browser = await launch(), phone = w < 900;
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: phone });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
page.setDefaultTimeout(8000); process.on('uncaughtException', (e) => { console.log('FAIL ' + e.message.split('\n')[0], logs.filter((l) => /error/i.test(l)).slice(0, 4)); process.exit(1); });
const ev = (f, a) => page.evaluate(f, a), shot = (n) => page.screenshot({ path: `${SCRATCH}/clock-${tag}-${n}.png` });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms = 40000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f)) return true; await page.waitForTimeout(250); } return false; };
await page.goto((process.env.URL || 'http://game.test/index.html') + '?dev', { waitUntil: 'load' }); await until(() => !!window.__capsule);
const put = (n) => ev((n) => { const c = window.__capsule, s = c.state, t = s.win.spots[0].tiles; let i = 0; s.cmd.enemy = 'kael'; for (const u of s.units) if (u.team === 'enemy') u.lead = 'kael'; for (const u of s.units) if (u.type !== 'symbol') { if (u.team === 'enemy') u.frozen = { by: 'x' }; else if (i < n && u.alive) { const q = t[[0, 9, 21][i]]; u.x = q.x; u.z = q.z; i++; } } c.syncViews(); c.refresh && c.refresh(); }, n);
const end = () => ev(() => { const b = document.getElementById('btnEnd'); b.click(); if (window.__capsule.state.turn === 'player') b.click(); });
const chip = () => page.textContent('#goalChip'), C = () => ev(() => window.__capsule.state.win.clock);
const turn = (n) => until(new Function('return window.__capsule.state.turnNumber >= ' + n + ' && window.__capsule.state.turn === "player" && !window.__capsule.busy'));
async function fight(kind) {
  if (!(await page.isVisible('#menu'))) await page.tap('#btnMenu');
  if (await page.isVisible('#btnQuit')) { await page.tap('#btnQuit'); await page.tap('#btnQuit'); await page.waitForTimeout(500); if (!(await page.isVisible('#menu'))) await page.tap('#btnMenu'); }
  await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#segWin button[data-v=quota]'); await page.tap(`#segClock button[data-v="${kind}"]`); if (kind === 'beat') { await page.locator('#segClock').scrollIntoViewIfNeeded(); await shot('menu'); }
  await page.tap('#btnStart'); await until(() => !!window.__capsule.state.win && !window.__capsule.busy); await page.waitForTimeout(2500);
}
await fight('beat'); ok(/ROUND ONE · 5 TURNS LEFT/.test(await chip()), 'round one: ' + await chip()); await shot('one');
await ev(() => { const w = window.__capsule.state.win; w.clock.left = 1; w.score.player = 12; w.score.enemy = 24; }); await put(3); await ev(() => { window.__capsule.state.win.score.player = 0; });
await end(); await turn(2); await page.waitForTimeout(1500); let c = await C();
ok(c.chaser === 'player' && c.beat === 24 && /ROUND TWO · YOU NEED OVER 24%/.test(await chip()), 'round two: ' + await chip()); await shot('two');
await ev(() => { window.__capsule.state.win.score.player = 20; }); await put(3); await end();
ok(await until(() => window.__capsule.state.winner === 'player' && !document.querySelector('#result.hidden')), 'past it = the win'); ok(/24% to beat/.test(await page.textContent('#resultText')), 'result: ' + await page.textContent('#resultText')); await page.waitForTimeout(800); await shot('won');
await page.tap('#btnToMenu').catch(() => {}); await page.waitForTimeout(600);
await fight('hit'); ok(/4 TURNS LEFT · THEN OUTSIDE LOSES 40% HP/.test(await chip()), 'heavy hit: ' + await chip());
await ev(() => { window.__capsule.state.win.clock.left = 1; }); await put(3); const hp = () => ev(() => window.__capsule.state.units.filter((u) => u.team === 'enemy' && u.type !== 'symbol').map((u) => u.hp / u.maxHp)), was = await hp();
await end(); await until(() => window.__capsule.state.win.no === 1); await page.waitForTimeout(2300); await shot('hit'); await turn(2); const now = await hp();
ok(now.every((v, i) => v < was[i] - 0.3) && (await C()).left === 4, 'everybody outside lost health, the clock starts again');
await fight('most'); ok(/8 TURNS LEFT · HIGHER % WINS/.test(await chip()), 'higher wins: ' + await chip());
await ev(() => { const w = window.__capsule.state.win; w.clock.left = 1; w.score.enemy = 40; }); await put(3); await end();
ok(await until(() => window.__capsule.state.winner === 'enemy' && !document.querySelector('#result.hidden')), 'time is up, they had more'); ok(/Time is up: they have 40%/.test(await page.textContent('#resultText')), 'result: ' + await page.textContent('#resultText'));
const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l)); ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
