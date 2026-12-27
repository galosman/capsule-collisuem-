// v2.192 Therma's first rescue: after the movie she runs into the street, meets Kwame and Sora, four people get dug out.
// Usage: node tools/e2e-thermarescue.mjs 390 844 portrait   (URL env var for the live site without a query, ART=classic, DSF=2)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : ''; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/tr-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(100); } return false; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), ready = () => until(() => !!window.__capsule, null, 40000);
const scene = (id) => until((q) => window.__capsule.explore().scene === q, id);
const read = async (re) => { for (let i = 0; i < 80 && !(await ev((r) => new RegExp(r).test(document.getElementById('xText').textContent), re)); i++) { await click('#xLine'); await wait(150); } return ev((r) => new RegExp(r).test(document.getElementById('xText').textContent), re); };
const skip = async () => { await wait(300); for (let i = 0; i < 12 && await ev(() => window.__capsule.explore().scene); i++) { await ev(() => window.__capsule.explore().skipScene()); await wait(350); } };
const missing = new Set(); page.on('response', (r) => { if (r.status() === 404) missing.add(r.url()); });
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(700); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(200); await click('#btnOrigins'); await wait(400); await click('.cgO [data-o=therma]'); await click('.cgP [data-p="1"]'); await wait(150); await click('#cgGo');
await until(() => !!window.__capsule.stills()); for (let i = 0; i < 60 && !(await ev(() => !!document.querySelector('#svSkip'))); i++) { if (await ev(() => !!window.__capsule.stills())) await page.mouse.click(w / 2, h / 2); await wait(300); } await click('#svSkip');
ok(await scene('th-run'), 'right after the movie she runs'); await wait(600); ok(await ev(() => !document.querySelector('#filmBlack')), 'the picture is not black any more'); await wait(1600); await shot('0-run');
ok(await read('back to back'), 'two people are already fighting'); await wait(2500); await shot('1-fighting'); await skip(); await wait(1200); await shot('2-street'); console.log(await page.textContent('#xGoal'), JSON.stringify(await ev(() => window.__capsule.renderInfo())));
await ev(() => { const e = window.__capsule.explore(); e.me.x = 9.5; e.me.z = 8; }); await wait(900); await shot('3-ahead'); await ev(() => { const e = window.__capsule.explore(); e.me.x = 14.4; e.me.z = 8; });
ok(await scene('th-meet'), 'Kwame and Sora'); await wait(2200); await shot('4-meet'); ok(await read('own foot'), 'Sora and the bag'); await wait(500); await shot('5-sora'); await skip();
ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'rescue'), 'the fight starts'); await wait(4500); await shot('6-fight'); console.log('chip', await page.textContent('#goalChip'), JSON.stringify(await ev(() => window.__capsule.renderInfo())));
ok(await ev(() => { const g = document.getElementById('goalChip').getBoundingClientRect(); return g.left >= 0 && g.right <= innerWidth; }), 'the chip fits');
const at = (t) => ev((q) => { const s = window.__capsule.state, f = s.units.find((u) => u.type === q); return { ...window.__capsule.screenOf(f.x, f.z), x0: f.x, z0: f.z }; }, t);
// Kwame plants himself, Therma walks up and calms somebody
await ev(() => { const s = window.__capsule.state, t = s.units.find((u) => u.type === 'rescueTherma'); window.__capsule.select(t.id); }); await wait(700); await shot('7-therma'); 
await ev(() => { const s = window.__capsule.state, t = s.units.find((u) => u.type === 'rescueTherma'); t.x = 6; t.z = 6; window.__capsule.select(t.id); }); await wait(700); await click('#btnAbility'); await wait(1200); const p = await at('panicCourier'); await page.touchscreen.tap(p.x, p.y); await wait(500); console.log('aim', await page.textContent('#preview')); await shot('8-aim'); await click('#btnAbility'); await wait(1000); await shot('9-glasses');
ok(await until(() => window.__capsule.state.units.some((u) => u.status && u.status.calm), null, 8000), 'one of them calms down'); await wait(1300); await shot('10-calm'); await until(() => !window.__capsule.busy);
ok(await ev(() => window.__capsule.state.units.every((u) => !u.fume)), 'nobody gets angrier');
// auto play finishes it
await ev(() => { window.__sv = []; const s0 = window.__capsule; window.__iv = setInterval(() => { const g = s0.state && s0.state.goal; if (g && g.saved) window.__sv = g.saved.slice(); }, 100); }); await click('#btnAuto');
ok(await until(() => window.__sv.length > 0, null, 180000), 'somebody is out'); await wait(700); await shot('11-out'); await wait(700); await shot('12-runs');
if (await until(() => window.__capsule.state.turnNumber >= 3 && window.__capsule.state.turn === 'player', null, 180000)) { await wait(1500); await shot('13-fire'); }
ok(await until(() => !document.getElementById('result').classList.contains('hidden'), null, 400000), 'over'); await wait(900); await shot('14-result'); console.log(await page.textContent('#resultTitle'), await page.textContent('#resultText'), await ev(() => window.__capsule.logRows('all').length)); 
if (!/EVERYBODY/.test(await page.textContent('#resultTitle'))) console.log('NOTE lost with auto play'); else { await click('#btnAgain');
  ok(await scene('th-after'), 'afterwards'); await wait(2200); await shot('15-after'); ok(await read('Kwame. And my radio'), 'Kwame has a name'); ok(await read('Are you hiring'), 'hiring?'); ok(await read('side gig'), 'side gig'); await wait(1500); await shot('16-hiring'); await skip();
  for (let i = 0; i < 30 && !(await ev(() => !!document.querySelector('#cgDone'))); i++) { await page.mouse.click(w / 2, h * 0.3); await wait(350); } ok(/TO BE CONTINUED/.test(await page.textContent('#cgDone')), await page.textContent('#cgDone')); await wait(300); await shot('17-done'); }
ok(!missing.size, 'no missing files ' + [...missing].join()); const bad = logs.filter((l) => /error/i.test(String(l))); ok(!bad.length, 'no errors ' + bad.slice(0, 4).join(' | '));
await browser.close();
