// v2.183 "Seraphina the Great": the press conference at the end of The Night Walk, played by itself from the test chapters.
// Usage: node tools/e2e-press.mjs 390 844 portrait   (ART=classic, URL env var for the live site without a query, IDLE=1 = nobody taps along)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '', IDLE = !!process.env.IDLE;
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/pr-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(80); } return false; };
const click = (sel) => ev((s) => document.querySelector(s).click(), sel);
const ready = () => until(() => !!window.__capsule, null, 40000);
const scene = (id, ms) => until((q) => window.__capsule.explore().scene === q, id, ms);
const text = () => page.textContent('#xText'), name = () => page.textContent('#xName'), next = async () => { await click('#xLine'); await wait(60); await click('#xLine'); await wait(120); };
await page.goto(BASE, { waitUntil: 'load' }); await ready(); await wait(600); await click('#segMode button[data-v=story]'); await wait(200);
ok(!(await page.isVisible('#btnChapter-pressDay')), 'a regular player sees nothing of it');
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(200); ok(await page.isVisible('#btnChapter-pressDay'), 'button: ' + await page.textContent('#btnChapter-pressDay'));
await click('#btnChapter-pressDay'); ok(await scene('pc-arrive', 40000), 'the square'); await wait(5000); await shot('arrive'); await next(); await wait(900); ok(/cleanse Quotas/.test(await text()), 'somebody asks if it is true'); await shot('fan');
for (let i = 0; i < 8 && (await ev(() => window.__capsule.explore().scene)); i++) await next();
await wait(700); await shot('walk'); console.log('render', JSON.stringify(await ev(() => window.__capsule.explore().renderInfo())), await page.textContent('#xGoal b'));
await ev(() => { const m = window.__capsule.explore().me; m.x = 11.5; m.z = 9; }); await wait(700); ok(await page.isVisible('#xAct'), 'GO UP'); await click('#xAct'); ok(await scene('pc-stage', 6000), 'on the stage'); await wait(2500); await shot('stage'); await next(); await wait(1200); await shot('therma');
const said = []; for (let i = 0; i < 40 && (await ev(() => window.__capsule.explore().scene)) === 'pc-stage'; i++) { said.push(await name()); await next(); }
for (const n of ['MAYOR THERMA|THERMA', 'KWAME', 'THE BROTHER', 'LUCIEN', 'SERAPHINA', 'ADRIANA']) ok(said.some((s) => new RegExp('^(' + n + ')$').test(s)), n + ' speaks');
ok(await scene('pc-snatch', 4000), 'Lucien takes the mic'); await wait(150); await shot('snatch'); await wait(900); await shot('mic'); await next(); await wait(800); ok(/SERA THE GREAT/.test(await text()), 'SERA THE GREAT!'); await shot('shout');
for (let i = 0; i < 4 && !(await ev(() => document.body.classList.contains('xChanting'))); i++) await next();
ok(await ev(() => document.body.classList.contains('xChanting')), 'the crowd joins in'); await wait(900); await shot('chant1'); const t0 = Date.now(); let louder = false;
while (Date.now() - t0 < 40000 && (await ev(() => document.body.classList.contains('xChanting')))) { if (!IDLE) await click('#xScene'); await wait(IDLE ? 400 : 260); if (!louder && Number(await ev(() => document.getElementById('xJoin').style.getPropertyValue('--l'))) > 0.85) { louder = true; await shot('chant2'); } }
ok(louder && Date.now() - t0 < 40000, 'it grows and ends by itself after ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s'); await wait(900); ok(/Seraphina the Great/.test(await text()), 'Therma: ' + await text()); await shot('ring');
await next(); await wait(300); ok(/ring to it/.test(await text()), await text());
for (let i = 0; i < 12 && (await ev(() => window.__capsule.explore().scene)); i++) await next();
ok(await until(() => !!document.getElementById('cgDone')), 'CHAPTER COMPLETE: ' + (await page.textContent('#cgDone'))); await wait(300); await shot('done'); await click('#cgGo'); await wait(700);
ok(await ev(() => window.__capsule.campaign.done('pressDay') && !window.__capsule.campaign.done('beakHunt') && !window.__capsule.campaign.originId), 'saved, The Night Walk untouched'); ok(await page.isVisible('#menu'), 'back in the menu');
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l))); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 4)));
await browser.close();
