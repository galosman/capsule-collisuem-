// v2.37.2 dev cutscene viewer: ?dev menu button opens the list, FULL / LIGHT play one, PLAY ALL runs every one.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-finish-gallery.mjs 390 844 portrait   (URL=... for the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL0 = (process.env.URL || 'http://game.test/index.html') + '?dev';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const info = () => ev(() => { const i = window.__capsule.finish(); return { active: i.active, phase: i.phase, played: i.played, last: i.last && { ...i.last } }; });
async function waitFor(fn, ms = 8000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await page.waitForTimeout(80); } return false; }
await page.goto(URL0, { waitUntil: 'load' }); await page.waitForTimeout(1500);
console.log('version', await page.textContent('#ver'));
await ev(() => { window.__capsule.ultRule.slots = 1; });   // one-slot ULTs are off in the game (v2.211)
ok(await page.isVisible('#btnDevFinish'), 'dev menu has WATCH ULTIMATE FINISHES');
await page.locator('#btnDevFinish').scrollIntoViewIfNeeded(); await page.tap('#btnDevFinish'); await page.waitForTimeout(300);
ok(await page.isVisible('#ufGal'), 'viewer opens');
const rows = await ev(() => document.querySelectorAll('#ufGal .row').length);
ok(rows >= 10, rows + ' rows (commanders + monster ULTs)');
await page.screenshot({ path: `${SCRATCH}/vgal-${tag}-list.png` });
await page.tap('#ufGal button[data-id=cleo][data-t=full]');
ok(await waitFor(async () => (await info()).phase === 'cine', 5000), 'Cleo FULL plays the cinematic');
ok(await waitFor(async () => (await info()).phase === 'splash', 6000), 'then her splash card');
ok((await info()).last.art, 'with her art');
await page.screenshot({ path: `${SCRATCH}/vgal-${tag}-cleo.png` });
ok(await waitFor(() => ev(() => !window.__capsule.galBusy() && !document.getElementById('ufGal').classList.contains('hidden')), 8000), 'back to the list');
await page.tap('#ufGal button[data-id=flameDragon][data-t=light]');
ok(await waitFor(async () => (await info()).active && (await info()).last.tier === 'light' && (await info()).last.id === 'flameDragon', 5000), 'Flame Dragon LIGHT plays');
await waitFor(() => ev(() => !window.__capsule.galBusy()), 8000);
// v2.226: Therma's two forms have their own finish pictures, a tall one on an upright screen
for (const id of ['thermaFire', 'thermaIce']) {
  await page.locator(`#ufGal button[data-id=${id}][data-t=full]`).scrollIntoViewIfNeeded(); await page.tap(`#ufGal button[data-id=${id}][data-t=full]`);
  ok(await waitFor(async () => (await info()).phase === 'splash', 9000), id + ' FULL reaches her picture');
  ok((await info()).last.art && (await info()).last.id === id, id + ' art is used');
  const src = await ev(() => document.querySelector('#ufOv .half.a .frame img').getAttribute('src'));
  ok(src.endsWith(id + (h > w ? '_finish_tall.jpg' : '_finish.jpg')), 'the right shape: ' + src);
  await page.waitForTimeout(1300); await page.screenshot({ path: `${SCRATCH}/vgal-${tag}-${id}.png` });
  await waitFor(() => ev(() => !window.__capsule.galBusy()), 10000);
}
const p0 = (await info()).played;
await page.tap('#galAll');
for (let i = 0; i < rows; i++) { if (!(await waitFor(async () => (await info()).active, 5000))) break; await page.waitForTimeout(250); await page.touchscreen.tap(w / 2, h / 2); await waitFor(async () => !(await info()).active, 2000); }
ok(await waitFor(() => ev(() => !window.__capsule.galBusy()), 10000), 'PLAY ALL finishes (skipping each)');
const n = (await info()).played - p0;
ok(n === rows, 'PLAY ALL played all ' + n + '/' + rows);
ok(await ev(() => !window.__capsule.started), 'no fight was started');
const errs = logs.filter((l) => l.startsWith('[pageerror]'));
ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
