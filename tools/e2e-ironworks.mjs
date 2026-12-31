// v2.238 "S Class": the briefing, the South with Kwame, the five places of the old ironworks, three fights, the vault door and the rough boss.
// Usage: node tools/e2e-ironworks.mjs 390 844 portrait   (URL env var for the live site without a query, ART=classic, DSF=2)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/iron-${tag}-${n}.png` });
const until = async (f, a, ms = 25000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(120); } return false; };
const click = (sel) => ev((s) => { const e = document.querySelector(s); if (e) e.click(); }, sel);
const missing = new Set(); page.on('response', (r) => { if (r.status() === 404) missing.add(r.url()); });
const ready = () => until(() => !!window.__capsule, null, 40000);
const scene = async (id, pic) => { const y = await until((q) => window.__capsule.explore().scene === q, id); ok(y, 'scene ' + id); if (pic) { await wait(1700); await shot(pic); } await ev(() => window.__capsule.explore().skipScene()); await wait(500); };
const go = (x, z) => ev(([x, z]) => { const e = window.__capsule.explore(); e.stop && e.stop(); e.me.x = x; e.me.z = z; }, [x, z]);
const act = async () => { await wait(500); await click('#xAct'); };
const battle = async (id) => { ok(await until((q) => window.__capsule.started && window.__capsule.match.fight === q, id), 'fight ' + id); await wait(2600); await shot(id);
  const chip = await ev(() => { const g = document.getElementById('goalChip'), r = g.getBoundingClientRect(); return [g.textContent, r.left >= 0 && r.right <= innerWidth, document.body.innerText.includes('undefined')]; }); ok(chip[1] && !chip[2], 'chip: ' + chip[0]);
  await ev(() => window.__capsule.forceEnd('player', 'goal')); ok(await until(() => !document.getElementById('result').classList.contains('hidden')), 'won ' + id); await wait(900); if (id === 'facyard') await shot('result'); await click('#btnAgain'); };

await page.goto(BASE, { waitUntil: 'load' }); await ready(); await wait(500); await click('#segMode button[data-v=story]'); await wait(200);
ok(!(await page.isVisible('#btnChapter-southJob')), 'a regular player does not see it');
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(700); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(200); ok(await page.isVisible('#btnChapter-southJob'), 'the button'); await click('#btnChapter-southJob');
await scene('sj-brief', 'brief'); await scene('sj-south', 'south'); await go(14.5, 16.4); await act(); await scene('sj-coalman'); await go(16.5, 23.4);
await scene('sj-yard', 'yard'); await battle('facyard'); await scene('sj-hatch'); await shot('hatch'); await go(21.5, 9.2);
await scene('sj-dock', 'dock'); for (const [x, z, id] of [[4, 4.6, 'sj-bench'], [12.4, 3.6, 'sj-crate'], [17.5, 12.4, 'sj-book']]) { await go(x, z); await act(); await scene(id, id === 'sj-bench' ? 'bench' : null); }
await scene('sj-up'); await go(19.5, 3); await scene('sj-roofs', 'roofs'); await battle('facroofs'); await scene('sj-down'); await go(21.5, 5);
await scene('sj-hall', 'hall'); await battle('fachall'); await scene('sj-quiet'); await go(17.5, 3); await scene('sj-foundry', 'foundry'); await go(8.5, 3.6); await act();
ok(await until(() => window.__capsule.explore().scene === 'sj-vault'), 'the vault door'); await wait(2200); await shot('vault'); await ev(() => window.__capsule.explore().skipScene());
await battle('facboss'); await scene('sj-after');
ok(await until(() => /CHAPTER COMPLETE/.test((document.getElementById('cgDone') || {}).textContent || ''), null, 12000), 'chapter complete'); await wait(900); await shot('end');
ok(!missing.size, 'no missing files ' + [...missing].join()); ok(!logs.filter((l) => /error/i.test(l)).length, 'no errors ' + logs.filter((l) => /error/i.test(l)).slice(0, 4).join(' | '));
await browser.close();
