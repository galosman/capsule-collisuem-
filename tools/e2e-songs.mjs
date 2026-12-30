// v2.235 which song plays in which fight: the free modes, Seaperiar, London Beak. Usage: node tools/e2e-songs.mjs 390 844   (URL env without a query for live)
import path from 'path';
import { launch, installRoutes, watch } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844)], BASE = process.env.URL || 'http://game.test/index.html';
const browser = await launch(), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function fight(name, song, start, dev = true) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), page = await ctx.newPage(), logs = []; watch(page, logs, { ranked: true }); if (!process.env.URL) await installRoutes(page, ROOT);
  const ev = (f, a) => page.evaluate(f, a), until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await page.waitForTimeout(100); } return false; };
  await page.goto(BASE + (dev ? '?dev' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await page.waitForTimeout(600); await page.touchscreen.tap(5, 5); await page.waitForTimeout(300);
  await ev(start);
  for (let i = 0; i < 60 && !(await ev(() => window.__capsule.started)); i++) { await ev(() => { const b = [...document.querySelectorAll('button')].find((q) => /^(FIGHT!|SKIP)/.test(q.textContent.trim()) && q.offsetParent); if (b) b.click(); }); await page.waitForTimeout(500); }
  const got = await until((s) => { const c = window.__capsule, t = c.musicTrack(); return c.started && t && String(t.src || JSON.stringify(t)).includes(s); }, song, 30000);
  ok(got, `${name} -> ${song} (${await ev(() => window.__capsule.musicTheme + ' ' + JSON.stringify(window.__capsule.musicTrack()))}) v${await ev(() => window.__capsule.version)}`);
  const errs = logs.filter((l) => /pageerror/.test(l)); ok(!errs.length, 'no errors ' + errs.slice(0, 2).join(' | ')); await ctx.close();
}
const mode = (m) => new Function(`document.querySelector('#segMode button[data-v=${m}]').click(); document.getElementById('btnStart').click();`);
await fight('skirmish', 'twelve-iron-ticks', mode('skirmish'), false);
await fight('ranked', 'twelve-iron-ticks', mode('ladder'), false);
await fight('the five rivals', 'twelve-iron-ticks', () => { document.querySelector('#segMode button[data-v=ladder]').click(); window.__capsule.settings.climb = 'stages'; document.getElementById('btnStart').click(); }, false);
await fight('Seaperiar', 'iron-tally', () => document.getElementById('btnSeaFight').click());
await fight('London Beak', 'last-toll', () => document.getElementById('btnBeakFight').click());
await browser.close();
