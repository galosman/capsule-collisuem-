// v2.7 profiles: player profile (name, picture, stats, persistence), Rivals page, rival card before
// ladder fights + in-fight chip, monster card from the unit info card. Usage: node tools/e2e28.mjs 390 844 portrait
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ovOpen = () => ev(() => !document.getElementById('pfOv').classList.contains('hidden'));
const body = () => page.textContent('#pfBody');
const shot = (n) => page.screenshot({ path: `${SCRATCH}/v28-${tag}-${n}.png` });

await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
ok(await page.isVisible('#btnProfile') && await page.isVisible('#btnRivals'), 'PROFILE + RIVALS in the menu');
ok((await page.textContent('#pfMenuName')) === 'Challenger' && (await page.textContent('#pfMenuTitle')).startsWith('Rookie'), 'default name + Rookie title');

// Player profile
await page.tap('#btnProfile'); await page.waitForTimeout(300);
ok(await ovOpen() && (await body()).includes('FAVORITE MONSTER'), 'profile opens');
ok(await ev(() => document.querySelectorAll('#pfBody .pfGrid button').length) >= 25, 'every monster (all open since v2.86) + default picture');
await page.fill('#pfNameIn', 'Justin'); await page.tap('#pfBody .pfGrid button[data-a=valkyrie]'); await page.waitForTimeout(300);
ok((await body()).includes('JUSTIN'), 'name saved when picking a picture');
ok(await ev(() => document.querySelector('#pfBody .pfGrid button.on').dataset.a) === 'valkyrie', 'picture selected');
await shot('profile');
await page.tap('#pfDone'); await page.waitForTimeout(300);
ok(!(await ovOpen()) && (await page.textContent('#pfMenuName')) === 'Justin', 'menu shows name after DONE');
ok((await ev(() => document.getElementById('pfMenuPic').src)).startsWith('data:image/png'), 'menu shows picture');
await shot('menu');

// Rivals page
await page.tap('#btnRivals'); await page.waitForTimeout(300);
ok(await ev(() => document.querySelectorAll('#pfBody .pfList button').length) === 5, '5 rivals listed');
ok(await ev(() => document.querySelectorAll('#pfBody .pfList button.lk').length) === 4, 'stages 2-5 locked');
await page.tap('#pfBody .pfList button.lk >> nth=0'); await page.waitForTimeout(200);
ok((await body()).includes('RIVALS'), 'locked rival does not open');
await shot('rivals');
await page.tap('#pfBody .pfList button >> nth=0'); await page.waitForTimeout(300);
ok((await body()).includes('BRAKKA') && !(await page.$('#pfFight')), 'Brakka card from list (no fight button)');
await page.tap('#pfOv .pfX'); await page.waitForTimeout(200);
ok((await body()).includes('RIVALS'), 'X goes back to the list');
await page.tap('#pfOv .pfX'); await page.waitForTimeout(200);
ok(!(await ovOpen()), 'X again closes');

// Ladder: rival card before the fight
await page.tap('#segMode button[data-v=ladder]'); await page.waitForTimeout(300);
await page.tap('#btnStart'); await page.waitForTimeout(400);
ok(await ovOpen() && await page.isVisible('#pfFight'), 'rival card with FIGHT before stage 1');
ok(!(await ev(() => window.__capsule.started)), 'match not started yet');
await shot('rival-intro');
await page.tap('#pfBack'); await page.waitForTimeout(200);
ok(!(await ovOpen()) && !(await ev(() => window.__capsule.started)), 'BACK cancels');
await page.tap('#btnStart'); await page.waitForTimeout(300); await page.tap('#pfFight'); await page.waitForTimeout(2800);
ok(await ev(() => window.__capsule.started && window.__capsule.match.stage === 0), 'FIGHT starts stage 1');
ok(await page.isVisible('#rivalChip') && (await page.textContent('#rivalChip')).includes('BRAKKA'), 'rival chip in fight');
await page.tap('#rivalChip'); await page.waitForTimeout(300);
ok((await body()).includes('BRAKKA') && !(await page.$('#pfFight')), 'chip opens rival card');
await page.tap('#pfOv .pfX'); await page.waitForTimeout(200);

// Monster card
const pid = await ev(() => window.__capsule.state.units.find((u) => u.team === 'player' && u.type === 'flameDragon').id);
await ev((id) => window.__capsule.select(id), pid); await page.waitForTimeout(400);
ok((await ev(() => document.getElementById('cPic').src)).startsWith('data:image/png'), 'unit card has a picture');
await shot('unit-card');
await page.tap('#card'); await page.waitForTimeout(400);
ok(await ovOpen() && (await body()).includes('FLAME DRAGON') && (await body()).includes('caldera'), 'monster card with bio');
ok(await ev(async () => { const i = document.querySelector('#pfBody .pfMon'); await i.decode().catch(() => {}); return i.getAttribute('src').includes('portraits/flameDragon') && i.naturalWidth === 512; }), 'monster card shows the Flame Dragon portrait');
await shot('monster');
await page.tap('#pfOv .pfX'); await page.waitForTimeout(200);
const eid = await ev(() => window.__capsule.state.units.find((u) => u.team === 'enemy' && u.type === 'ironKnight').id);
await ev((id) => { const c = window.__capsule; c.select(id); }, eid); await page.waitForTimeout(300);
await page.tap('#card'); await page.waitForTimeout(300);
ok((await body()).includes('ENEMY') && (await body()).includes('Fortify'), 'enemy monster card shows ability');
await page.tap('#pfOv .pfX'); await page.waitForTimeout(200);

// Persistence
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200);
ok((await page.textContent('#pfMenuName')) === 'Justin', 'name persists after reload');
ok(await ev(() => window.__capsule.profile.avatar) === 'valkyrie', 'picture persists');
ok(!(await page.isVisible('#rivalChip')), 'no chip on the menu');
console.log('errors:', logs.filter((l) => /error/i.test(l)).join(' | ') || 'none');
await browser.close();
