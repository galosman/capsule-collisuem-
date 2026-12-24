// Skirmish opens with Make Your Quota (6v6), old saves move over once, DUEL stays one tap away and is remembered.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-default.mjs 390 844 portrait   (URL=live address without a query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], base = process.env.URL || 'http://game.test/index.html';
const browser = await launch(), logs = [];
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function open(old) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage();
  watch(page, logs, { closeCam: true, circle: true, bigTurns: true }); if (!process.env.URL) await installRoutes(page, ROOT);
  if (old) await page.addInitScript((o) => { if (!localStorage.getItem('capsule.settings.v2')) localStorage.setItem('capsule.settings.v2', JSON.stringify(o)); }, old);
  await page.goto(base, { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsule && window.__capsule.state); await page.waitForTimeout(1500); return page;
}
const picked = (p) => p.evaluate(() => document.querySelector('#segWin .on').dataset.v);
let page = await open();
ok(await picked(page) === 'quota' && await page.textContent('#btnStart') === 'START FIGHT', 'a new player gets the circle mode'); await page.screenshot({ path: `${SCRATCH}/def-${tag}-menu.png` });
ok(!(await page.isVisible('#turnGroup')) && !(await page.isVisible('#segClock')) && /Overtime from turn 7/.test(await page.textContent('#mapNote')) && /up to twice a turn/.test(await page.textContent('#winNote')), 'the rules are explained, no test switches');
await page.tap('#btnStart'); await page.waitForFunction(() => window.__capsule.state.win && !window.__capsule.busy); await page.waitForTimeout(2500);
const s = await page.evaluate(() => { const s = window.__capsule.state; return { n: s.board.length, mode: s.win.mode, men: s.units.filter((u) => u.team === 'player' && u.type !== 'symbol').length }; });
ok(s.mode === 'quota' && s.n === 14 && s.men >= 5, 'one tap starts it: ' + JSON.stringify(s)); const on = await page.evaluate(() => { const s = window.__capsule.state; return { swings: s.swings, stuck: !!s.done, clock: s.win.clock }; });
ok(on.swings === 2 && on.stuck && on.clock && on.clock.left === 8, 'two attacks, stuck after the second, overtime: ' + JSON.stringify(on)); await page.screenshot({ path: `${SCRATCH}/def-${tag}-fight.png` }); await page.context().close();
page = await open({ mode: 'skirmish', map: 'khemet', squad: 5, win: '', camV: 2 }); ok(await picked(page) === 'quota', 'an old save moves over');
await page.locator('#segWin').scrollIntoViewIfNeeded(); await page.tap('#segWin button[data-v=""]'); ok(await page.textContent('#btnStart') === 'START DUEL', 'the duel is one tap away');
await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__capsule && window.__capsule.state); await page.waitForTimeout(1000); ok(await picked(page) === '', 'and it is remembered');
const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l)); ok(!errs.length, 'no console errors ' + errs.slice(0, 3).join(' | '));
await browser.close();
