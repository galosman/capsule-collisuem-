// v2.247 Edit Team: the squad scrolls away with the list, a 2-slot fighter is one row tall, presets on the first screen, small squad + DONE pinned.
// node tools/e2e-teamscreen.mjs W H tag (SIZE=1..8, URL env without a query for live)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 660), process.argv[4] || 'portrait'], N = Number(process.env.SIZE || 6);
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(), logs = []; watch(page, logs); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms), shot = (n) => page.screenshot({ path: `${SCRATCH}/teamscreen-${tag}-${n}.png` });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
await page.goto(process.env.URL || 'http://game.test/index.html', { waitUntil: 'load' }); await wait(1500);
await ev((n) => { document.querySelector('#segMode [data-v=skirmish], #segMode [data-mode=skirmish]')?.click(); document.querySelector('#segSquad [data-v="' + n + '"], #segSquad button:nth-child(' + n + ')')?.click(); document.querySelector('#btnTeam').click(); }, N); await wait(500);
const box = (q) => ev((s) => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom, on: r.width > 0 }; }, q);
const add = (name) => ev((n) => { const t = [...document.querySelectorAll('#teamRoster .mtile')].find((x) => x.querySelector('.nm').firstChild.textContent === n); t.click(); }, name);
for (let i = 0; i < 9 && await ev(() => !!document.querySelector('#teamSlots .full')); i++) await ev(() => document.querySelector('#teamSlots .full').click());
if (N > 1) await add('Puffy & Ruffy'); else await add('Flame Dragon'); if (N > 2) await add('Flame Dragon'); await wait(800); await shot('top');
const cells = await ev(() => [...document.querySelectorAll('.tslot')].map((t) => { const r = t.getBoundingClientRect(); return { h: r.height, y: r.y, wide: t.classList.contains('wide') }; })), hs = cells.map((c) => c.h);
ok(Math.max(...hs) - Math.min(...hs) < 5, 'every slot box is equally tall: ' + hs.map(Math.round)); if (N > 1) ok(cells.some((c) => c.wide), 'a 2-slot fighter is in');
const rd = await box('#btnReady'), foot = await box('.tfoot'), done = await box('#btnTeamDone');
ok(rd.on && rd.b <= foot.y + 1, 'TEAM PRESETS is on the first screen (' + Math.round(rd.y) + ')'); ok(done.b <= h && done.h >= 44, 'DONE always on screen');
if (w <= 700) { const s = await box('#team .sheet'); ok(s.w === w && s.h === h, 'the whole phone screen: ' + s.w + 'x' + s.h); }
await ev(() => document.querySelector('#btnTeamView').click());
await ev(() => { document.querySelector('#team .sheet').scrollTop = 900; }); await wait(400); await shot('scrolled');
const pin = await box('.tpin'), sl = await box('#teamSlots'), mini = await box('#teamMini'), f2 = await box('.tfoot'), b2 = await box('#btnTeamBack2'), free = f2.y - pin.b;
ok(sl.b <= 0, 'the squad scrolled away'); ok(Math.abs(pin.y) < 40 && mini.on && b2.on, 'search, back arrow and the small squad stay'); ok(free / h > 0.55, 'room for the list: ' + Math.round(100 * free / h) + '% of the screen');
const top = await ev(() => document.querySelector('#team .sheet').scrollTop); ok((await box('#btnReady2')).on, 'PRESETS stays in reach while scrolled'); await page.tap('#btnReady2'); await wait(300); ok((await box('#ready')).on, 'and opens the page');
// hold a picture = the full card, and the lift neither closes it nor adds anybody
const hold = async (sel, ms) => { await ev((q) => { const p = document.querySelector('#team .tpin').getBoundingClientRect().bottom, e = [...document.querySelectorAll(q)].find((x) => { const r = x.getBoundingClientRect(); return r.width && (!q.includes('mtile') || (r.top > p && r.bottom < document.querySelector('#team .tfoot').getBoundingClientRect().top)); }); window.__h = e; const r = e.getBoundingClientRect(); window.__hp = [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
  const [x, y] = await ev(() => window.__hp), cdp = await ctx.newCDPSession(page); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await wait(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(600); };
const card = () => ev(() => { const o = document.querySelector('#pfOv'); return o && !o.classList.contains('hidden') ? o.querySelector('.pfName').textContent : ''; }), team = () => ev(() => document.querySelectorAll('#teamSlots .full').length);
await hold('#ready .rdF [data-type]', 700); ok(await card(), 'hold on the presets page: ' + await card()); await page.keyboard.press('Escape'); await wait(200); await ev(() => document.querySelector('#rdClose').click());
const had = await team(); await hold('#teamRoster .mtile:not(.hidden) .pic', 700); ok(await card(), 'hold in the list: ' + await card()); ok(await team() === had, 'nobody was added'); await shot('card');
await page.keyboard.press('Escape'); await wait(200); ok(!(await card()) && (await box('#team')).on, 'Esc closes only the card');
await hold('#teamMini [data-type]', 700); ok(await card(), 'hold in the small squad: ' + await card()); await page.keyboard.press('Escape'); await wait(200);
ok(Math.abs(await ev(() => document.querySelector('#team .sheet').scrollTop) - top) < 2, 'still at the same place');
await add('Iron Knight'); await wait(200);
ok(Math.abs(await ev(() => document.querySelector('#team .sheet').scrollTop) - top) < 2, 'adding somebody keeps your place in the list');
for (const n of ['Forest Golem', 'Sea Serpent', 'Shadow Fiend', 'Briarbow', 'Valkyrie', 'Wraith']) await add(n); await wait(200);
ok(/full/.test(await page.textContent('#teamInfo')) && (await box('#teamInfo')).on, 'says why when the team is full'); await shot('full');
await ev(() => { const s = document.querySelector('#team .sheet'); s.scrollTop = s.scrollHeight; }); await wait(300); await shot('end');
const last = await ev(() => [...document.querySelectorAll('#teamRoster .mtile')].pop().getBoundingClientRect().bottom); ok(last <= (await box('.tfoot')).y + 1, 'the last one isn\'t under the bar');
await page.tap('#btnTeamBack2'); await wait(300); ok(await ev(() => document.querySelector('#team').classList.contains('hidden')), 'the small back arrow leaves');
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no errors ' + errs.join('|')); await browser.close();
