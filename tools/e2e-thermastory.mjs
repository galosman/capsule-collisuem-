// v2.191 the opening of Therma's prologue: 8 YEARS PRIOR, two pictures, "next patient", the movie, out into the street.
// Usage: node tools/e2e-thermastory.mjs 390 844 portrait   (URL env var for the live site without a query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, {}); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/th-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(80); } return false; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), ready = () => until(() => !!window.__capsule, null, 40000);
const open = async () => { await click('#segMode button[data-v=story]'); await wait(200); await click('#btnOrigins'); await wait(400); };
await page.goto(BASE, { waitUntil: 'load' }); await ready(); await wait(500); await open(); ok(/COMING SOON/.test(await page.textContent('.cgO [data-o=therma]')), 'a regular player sees COMING SOON');
await page.goto(BASE + '?dev', { waitUntil: 'load' }); await ready(); await wait(600); console.log('version', await ev(() => window.__capsule.version));
await open(); await click('.cgO [data-o=therma]'); await click('.cgP [data-p="1"]'); await wait(150); await click('#cgGo');
ok(await until(() => (window.__capsule.stills() || {}).shot === 0), 'title card'); await wait(1300); await shot('0-title');
ok(await ev(() => { const t = document.querySelector('#ssPush .t.on'), r = t && t.getBoundingClientRect(); return !!t && t.textContent === '8 YEARS PRIOR' && t.scrollWidth <= r.width + 1; }), '8 YEARS PRIOR, on one screen');
const said = [];
for (let shotNo = 1; shotNo <= 2; shotNo++) {
  ok(await until((n) => { const s = window.__capsule.stills(); return s && s.shot === n && s.line === 0; }, shotNo, 15000), 'picture ' + shotNo + ' comes by itself');
  for (let i = 0; i < 3; i++) { await until((k) => (window.__capsule.stills() || {}).line === k, i); await wait(500); said.push(await page.textContent('#ssSay'));
    ok(await ev(() => { const r = document.querySelector('#ssSay').getBoundingClientRect(); return r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth; }), said.at(-1)); if (i !== 1) await shot(shotNo + '-line' + i);
    await page.mouse.click(w / 2, h / 2); }
}
ok(await until(() => !!document.querySelector('#svOv video')), 'the movie follows');
if (await until(() => { const v = document.querySelector('#svOv video'); return v && v.currentTime > 0.3; }, null, 7000)) {
  ok(true, 'it plays: ' + JSON.stringify(await ev(() => { const v = document.querySelector('#svOv video'); return [v.videoWidth, v.videoHeight, +v.duration.toFixed(1), v.currentTime]; }))); await wait(700); await shot('3-video');
} else console.log('NOTE this browser cannot play H.264, the still stands in');
await click('#svSkip'); ok(await until(() => window.__capsule.explore().scene === 'th-run'), 'then the street (the rest: e2e-thermarescue.mjs)'); await wait(600); ok(!(await ev(() => !!document.querySelector('#filmBlack'))), 'no black left');
await page.goto(BASE + '?dev', { waitUntil: 'load' }); await ready(); await wait(600);
await open(); await click('.cgO [data-o=therma]'); await click('#cgGo'); ok(await until(() => window.__capsule.explore().zone === 'blastStreet' || (window.__capsule.explore().scene || '').startsWith('th-')), 'CONTINUE goes on in the street, not at the pictures');
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l))); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 4)));
await browser.close();
