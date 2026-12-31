// v2.28 test: Edit Team quick exit (back arrow, double tap, Esc), sticky header, search, filter chips, compact/details.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
await page.goto(process.env.URL || 'http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1500);
console.log('version:', await page.textContent('#ver'));
const isOpen = () => ev(() => !document.getElementById('team').classList.contains('hidden'));
const visible = () => ev(() => [...document.querySelectorAll('#teamRoster .mtile')].filter((t) => !t.classList.contains('hidden')).map((t) => t.querySelector('.nm').firstChild.textContent));
const before = await ev(() => window.__capsule.profile.team);
await page.tap('#btnTeam'); await page.waitForTimeout(500);
ok(await isOpen(), 'Edit Team opens');
ok(await ev(() => document.getElementById('teamRoster').classList.contains('compact')), 'compact list by default');
const tileH = await ev(() => document.querySelector('#teamRoster .mtile').getBoundingClientRect().height);
ok(tileH < 80, 'compact tile is short (' + Math.round(tileH) + 'px)');
await page.screenshot({ path: `${SCRATCH}/v28-${tag}-compact.png` });
// sticky header: scroll to the bottom, the back arrow and slots stay on screen
await ev(() => { const s = document.querySelector('#team .sheet'); s.scrollTop = s.scrollHeight; }); await page.waitForTimeout(200);
const back = await ev(() => { const r = document.getElementById('btnTeamBack2').getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight; });
ok(back, 'back arrow stays on screen after scrolling');
await page.screenshot({ path: `${SCRATCH}/v28-${tag}-scrolled.png` });
// search
await page.fill('#teamSearch', 'dragon'); await page.waitForTimeout(150);
let v = await visible(); ok(v.length === 1 && v[0] === 'Flame Dragon', 'search "dragon" → ' + v.join(','));
await page.fill('#teamSearch', 'parry'); await page.waitForTimeout(150);
v = await visible(); ok(v.length >= 2 && v.includes('Tidewarden'), 'search "parry" finds parry units → ' + v.join(','));
await page.fill('#teamSearch', 'zzzz'); await page.waitForTimeout(150);
ok((await visible()).length === 0 && await ev(() => !document.getElementById('teamNone').classList.contains('hidden')), 'no match message');
await page.fill('#teamSearch', ''); await page.waitForTimeout(150);
// chips
await page.tap('#teamChips [data-chip="Water"]'); await page.waitForTimeout(150);
v = await visible(); ok(v.length >= 2 && v.includes('Sea Serpent') && !v.includes('Flame Dragon'), 'Water chip → ' + v.join(','));
await page.screenshot({ path: `${SCRATCH}/v28-${tag}-water.png` });
await page.tap('#teamChips [data-chip="Water"]'); await page.waitForTimeout(150);
ok((await visible()).length === 17, 'tapping the chip again shows all');
await page.tap('#teamChips [data-chip="ranger"]'); await page.waitForTimeout(150);
v = await visible(); ok(v.includes('Briarbow') && !v.includes('Iron Knight'), 'Ranger chip → ' + v.join(','));
await page.tap('#teamChips [data-chip="in"]'); await page.waitForTimeout(150);
ok((await visible()).length === 5, 'In Team chip shows the 5 picks');
// adding from a filtered list works
await page.tap('#teamSlots .tslot:nth-child(1)'); await page.waitForTimeout(100);
await page.tap('#teamChips [data-chip="all"]'); await page.fill('#teamSearch', 'valkyrie'); await page.waitForTimeout(150);
await page.tap('#teamRoster .mtile:not(.hidden)'); await page.waitForTimeout(150);
ok(await ev(() => window.__capsule && document.querySelectorAll('#teamSlots .tslot.full').length === 5), 'picked Valkyrie from search');
// details toggle
await page.tap('#btnTeamView'); await page.waitForTimeout(150);
ok(await ev(() => !document.getElementById('teamRoster').classList.contains('compact')), 'DETAILS shows full tiles');
await page.tap('#btnTeamView'); await page.waitForTimeout(150);
// back arrow saves a full team
await page.tap('#btnTeamBack'); await page.waitForTimeout(300);
ok(!(await isOpen()), 'back arrow closes');
const after = await ev(() => window.__capsule.profile.team);
ok(after.includes('valkyrie') && JSON.stringify(after) !== JSON.stringify(before), 'back arrow kept the new team ' + after);
// reopened: filters reset
await page.tap('#btnTeam'); await page.waitForTimeout(400);
ok((await visible()).length === 17 && await ev(() => document.getElementById('teamSearch').value === ''), 'filters reset on reopen');
// incomplete team + back arrow = old team kept
await page.tap('#teamSlots .tslot:nth-child(1)'); await page.waitForTimeout(100);
await page.tap('#btnTeamBack'); await page.waitForTimeout(300);
ok(!(await isOpen()) && JSON.stringify(await ev(() => window.__capsule.profile.team)) === JSON.stringify(after), 'leaving with 4 keeps the saved team');
// double tap on the header text exits
await page.tap('#btnTeam'); await page.waitForTimeout(400);
const box = await ev(() => { const r = document.querySelector('#team .ttl').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
// Playwright taps take ~1 s each on the test machine, so send the two quick pointerups directly.
await ev(({ x, y }) => { const el = document.elementFromPoint(x, y); for (let i = 0; i < 2; i++) el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: x, clientY: y })); }, box); await page.waitForTimeout(300);
ok(!(await isOpen()), 'double tap exits');
// single tap on a tile does not exit, two taps on a tile toggle (not exit)
await page.tap('#btnTeam'); await page.waitForTimeout(400);
await page.tap('#teamRoster .mtile:nth-child(1)'); await page.waitForTimeout(120); await page.tap('#teamRoster .mtile:nth-child(1)'); await page.waitForTimeout(200);
ok(await isOpen(), 'double tap on a monster tile does not exit');
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
ok(!(await isOpen()), 'Esc exits');
const errs = logs.filter((l) => /error/i.test(l));
ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
await browser.close();
