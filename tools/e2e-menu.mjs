// The menu in pages (v2.162): the front page fits the screen, every option is reachable, back / double tap, the pause menu.
// node tools/e2e-menu.mjs 390 844 portrait     DEV=1 = with ?dev     URL=https://galosman.github.io/capsule-collisuem-/ for the live site
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [+(process.argv[2] || 390), +(process.argv[3] || 844), process.argv[4] || 'portrait'], DEV = !!process.env.DEV;
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { menuPages: true, circle: true, ranked: true, subs: true, bigTurns: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), tap = async (s) => { await page.locator(s).scrollIntoViewIfNeeded(); await page.tap(s); await page.waitForTimeout(350); };
const vis = (s) => page.isVisible(s), shot = (n) => page.screenshot({ path: `${SCRATCH}/menu-${tag}-${n}.png` });
const box = () => ev(() => { const s = document.querySelector('#menu .sheet'); return { over: s.scrollHeight - s.clientHeight, wide: s.scrollWidth - s.clientWidth }; });
const back = '.mpg:not(.hidden) .mBack';
await page.goto((process.env.URL || 'http://game.test/index.html') + (DEV ? '?dev' : ''), { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsule && document.body.classList.contains('titleOn'), null, { timeout: 60000 }); await page.waitForTimeout(800);
console.log(await page.textContent('#ver'));
let b = await box(); if (h > 540) ok(b.over <= 60, 'Skirmish: the front page fits the screen, over by ' + b.over);
const bottom = () => ev(() => { document.querySelector('#menu .sheet').scrollTop = 0; return document.getElementById('btnStart').getBoundingClientRect().bottom; });
for (const m of ['skirmish', 'ladder', 'story']) { await tap(`#segMode [data-v=${m}]`); const y = await bottom(); b = await box(); if (h > 540) ok(y <= h, m + ': the big button is on screen, ' + Math.round(y) + ' of ' + h); ok(b.wide <= 0, m + ': nothing sticks out sideways'); await shot(m); }
await tap('#segMode [data-v=skirmish]');
await tap('#btnSetup'); for (const id of ['segWin', 'segDiff']) ok(await vis('#' + id), 'setup page: ' + id); ok(!(await vis('#segMode')), 'the front page is gone meanwhile');
await tap('#segWin [data-v=""]'); for (const id of ['segMap', 'segSquad']) ok(await vis('#' + id), 'duel setup: ' + id);
await tap('#segMap [data-v=khemet]'); await tap('#segSquad [data-v="4"]'); await tap('#segDiff [data-v=hard]');
if (DEV) { ok(!(await vis('#segTurns')), 'test options are folded'); await tap('#btnTests'); ok(await vis('#segTurns') && await vis('#segSubs'), 'and open with a tap'); } else ok(!(await vis('#btnTests')), 'no test options for players');
await shot('setup'); await tap(back); ok(/Duel · 4v4/.test(await page.textContent('#setupName')) && /Khemet.*Hard/.test(await page.textContent('#setupSub')), 'the front page says it: ' + await page.textContent('#setupName') + ' / ' + await page.textContent('#setupSub'));
ok(await ev(() => document.querySelectorAll('#teamFaces img').length >= 3), 'team faces'); 
await tap('#btnSettings'); for (const id of ['soundRows', 'segArt', 'segQual']) ok(await vis('#' + id), 'settings: ' + id); await shot('settings');
if (h > 540) { const g = await ev(() => { const r = document.querySelector('.mpg:not(.hidden) .mBack').getBoundingClientRect(), s = document.querySelector('#menu .sheet').getBoundingClientRect(); return { x: s.left + 8, y: r.bottom + 30 }; }); await page.touchscreen.tap(g.x, g.y); await page.touchscreen.tap(g.x, g.y); await page.waitForTimeout(400); ok(await vis('#segMode'), 'a double tap on an empty spot goes back'); } else await tap(back);
await tap('#btnHow'); ok(await vis('#how li'), 'how to play'); await tap(back);
if (DEV) { await tap('#btnDevPage'); for (const id of ['btnDevShot', 'btnDevUlt', 'btnDevInk', 'btnDevFinish', 'segDev']) ok(await vis('#' + id), 'test tools: ' + id); await tap(back); await tap('#segMode [data-v=story]'); await tap('#btnChapters'); ok(await vis('#btnChapter'), 'test chapters'); await tap(back); await tap('#segMode [data-v=skirmish]'); }
await tap('#btnProfile'); ok(await vis('#pfOv'), 'profile'); await ev(() => document.querySelector('#pfOv .pfX').click()); await page.waitForTimeout(200);
await tap('#btnRivals'); ok(await vis('#pfOv'), 'rivals'); await ev(() => document.querySelector('#pfOv .pfX').click());
await tap('#btnFlex'); ok(await vis('#flex') && /1 in 50/.test(await page.textContent('#fxIn')), 'customize, with the odds'); await ev(() => document.getElementById('btnFlexDone').click());
await tap('#btnCommander'); ok(await vis('#cmOv'), 'commander'); await ev(() => document.querySelector('#cmOv .pfX').click());
await tap('#btnTeam'); ok(await vis('#team'), 'edit team'); await ev(() => document.getElementById('btnTeamBack').click()); await page.waitForTimeout(300);
await tap('#segMode [data-v=ladder]'); ok(!(await vis('.rkTeam')), 'rank card is short'); await tap('#rankCard .mMore'); ok(await vis('.rkTeam') && await vis('.rkRoad'), 'MORE shows everything'); await tap('#segMode [data-v=skirmish]');
if (!DEV) {
  await tap('#btnStart'); await page.waitForFunction(() => window.__capsule.started && !window.__capsule.busy, null, { timeout: 60000 });
  await ev(() => document.getElementById('btnMenu').click()); await page.waitForTimeout(400);
  ok(await vis('#btnRestart') && await vis('#btnQuit') && !(await vis('#segMode')) && !(await vis('#btnPractice')), 'pause: resume, restart, quit first'); b = await box(); if (h > 540) ok(b.over <= 0, 'pause fits the screen'); await shot('pause');
  await tap('#btnNextFight'); ok(await vis('#segMode') && await vis('#btnTeam'), 'the next fight can be changed'); await tap('#btnSettings'); ok(await vis('#soundRows'), 'settings while paused'); await tap(back);
  await ev(() => document.getElementById('btnStart').click()); await page.waitForTimeout(300); ok(!(await vis('#menu')), 'resume');
}
const errs = logs.filter((l) => /\[(error|pageerror)\]/.test(l) && !/GPU stall|ReadPixels|404/.test(l)); ok(!errs.length, 'no errors ' + errs.slice(0, 3).join(' | '));
await browser.close(); console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
