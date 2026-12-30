// v2.239 The town celebrates outside the ironworks, then the mother and child clip.
// Usage: node tools/e2e-cheer.mjs 390 844 portrait   (URL env var for the live site without a query, ART=classic, DSF=2, WATCH=1 = lets the movie run to its end)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(), logs = [], asked = [], missing = new Set(); watch(page, logs, { closeCam: true });
page.on('request', (r) => { if (/south_mother/.test(r.url())) asked.push(r.url()); }); page.on('response', (r) => { if (r.status() === 404) missing.add(r.url()); });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/cheer-${tag}-${n}.png` });
const until = async (f, a, ms = 25000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(120); } return false; };
const click = (sel) => ev((s) => { const e = document.querySelector(s); if (e) e.click(); }, sel);
const ready = () => until(() => !!window.__capsule, null, 40000), text = () => ev(() => document.getElementById('xText').textContent);
const scene = (id) => until((q) => window.__capsule.explore().scene === q, id);
const next = async () => { await click('#xLine'); await wait(120); await click('#xLine'); };

await page.goto(BASE, { waitUntil: 'load' }); await ready(); await wait(500); await click('#segMode button[data-v=story]'); await wait(200);
ok(!(await page.isVisible('#btnChapter-southCheer')), 'a regular player does not see it');
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(700); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(200); ok(await page.isVisible('#btnChapter-southCheer'), 'the button'); ok(!asked.length, 'the movie is not loaded in the menu'); await click('#btnChapter-southCheer');
ok(await scene('sc-out'), 'they come out'); await wait(3500); await shot('out');
if (!ART) ok(await until(() => { const c = window.__capsule.explore().crowd; return c && c.ready && c.list.length > 45; }), 'the whole town is there');
for (let i = 0; i < 3; i++) { await next(); await wait(500); } await wait(2200); await shot('town'); await ev(() => window.__capsule.explore().skipScene()); await wait(900); await shot('yard'); console.log(await page.textContent('#xGoal'));
for (let i = 0; i < 3; i++) {
  await until(() => !window.__capsule.explore().scene); await wait(400);
  const [x, z] = await ev(() => { const g = window.__capsule.explore().goal.at[0]; return [g.x, g.z]; });
  await ev(([gx, gz]) => { const e = window.__capsule.explore(); let q = null; for (const r of [0.9, 1.15, 1.4]) for (let a = 0; a < 16 && !q; a++) { const p = [gx + Math.cos(a / 16 * 6.28) * r, gz + Math.sin(a / 16 * 6.28) * r]; if (e.free(...p)) q = p; } e.me.x = q[0]; e.me.z = q[1]; }, [x, z]); await wait(600);
  await click('#xAct'); ok(await until(() => /^sc-(constable|washer|sweep)$/.test(window.__capsule.explore().scene || '')), 'thanked ' + (i + 1)); await wait(1200); await shot('talk' + i); await ev(() => window.__capsule.explore().skipScene());
}
ok(await scene('sc-cheer'), 'the coalman gets up'); await wait(1500); await shot('speech');
for (let i = 0; i < 12 && !(await ev(() => document.body.classList.contains('xChanting'))); i++) { await next(); await wait(300); }
ok(await ev(() => document.body.classList.contains('xChanting')), 'the town shouts'); await wait(7000); await shot('chant');
ok(await until(() => !document.body.classList.contains('xChanting'), null, 25000), 'the shouting ends by itself'); 
for (let i = 0; i < 6 && !/Almost/.test(await text()); i++) { await next(); await wait(500); } await wait(2200); ok(/Almost everybody/.test(await text()), await text()); await shot('almost'); await click('#xLine');
ok(await until(() => !!document.querySelector('#svOv #svSkip')), 'the mother and child cut in');
const film = await until(() => { const v = document.querySelector('#svOv video'); return v && v.currentTime > 2.8; }, null, 14000); console.log(film ? 'the movie runs' : 'NOTE this browser shows the still picture'); await shot('mother');
ok(await ev(() => { const r = document.querySelector('#svSkip').getBoundingClientRect(); return r.height >= 40 && r.right <= innerWidth && r.top >= 0; }), 'SKIP is on screen');
if (process.env.WATCH) ok(await until(() => !document.querySelector('#svOv'), null, 60000), 'it ends by itself'); else await click('#svSkip');
ok(await until(() => { const e = document.getElementById('cgDone'); return e && /Whole Town/i.test(e.textContent); }, null, 12000), 'the end card'); await wait(900); await shot('end');
ok(await ev(() => window.__capsule.campaign.done('southCheer')), 'saved'); ok(!missing.size, 'no missing files ' + [...missing].join()); const bad = logs.filter((l) => /error/i.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 4).join(' | '));
await browser.close();
