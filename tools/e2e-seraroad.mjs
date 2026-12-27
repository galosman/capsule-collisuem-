// v2.177 Sera's road to the northeast: the queue, the toll (pay or fight), Art Cleanse, the road north, wood, the fire, a painting, and the bridge as a place.
// Usage: node tools/e2e-seraroad.mjs 390 844 portrait   (PAY=1 = pays the toll instead of fighting, URL env var for the live site without a query, ART=classic, DSF=2)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: true });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/road-${tag}-${n}.png` });
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(120); } return false; };
const click = (sel) => ev((s) => document.querySelector(s).click(), sel);
const missing = new Set(); page.on('response', (r) => { if (r.status() === 404) missing.add(r.url()); });
const goalAt = (i = 0) => ev((n) => { const g = window.__capsule.explore().goal.at[n]; return [g.x, g.z]; }, i);
const ready = () => until(() => !!window.__capsule, null, 40000);
const skip = async () => { await wait(300); for (let i = 0; i < 12; i++) { if (!(await ev(() => window.__capsule.explore().scene))) break; await ev(() => window.__capsule.explore().skipScene()); await wait(350); } };
const scene = (id) => until((q) => window.__capsule.explore().scene === q, id);
// stand next to a place and press the button
const use = async (x, z) => { await until(() => !window.__capsule.explore().scene); await ev(([gx, gz]) => { const e = window.__capsule.explore(), c = []; for (const r of [0.9, 1.15, 1.4]) for (let a = 0; a < 16; a++) c.push([gx + Math.cos(a / 16 * 6.28) * r, gz + Math.sin(a / 16 * 6.28) * r]); const q = c.find(([i, j]) => e.free(i, j)) || c[0]; e.me.x = q[0]; e.me.z = q[1]; }, [x, z]); await wait(600); const t = await page.textContent('#xAct'); await click('#xAct'); return t; };
const say = async (re) => { for (let i = 0; i < 40 && !(await ev((r) => new RegExp(r).test(document.getElementById('xText').textContent), re)); i++) { await click('#xLine'); await wait(200); } };
const picks = () => ev(() => [...document.querySelectorAll('#xPick button')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent, h: Math.round(r.height), in: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, off: b.disabled }; }));
const PAY = !!process.env.PAY;

await page.goto(BASE, { waitUntil: 'load' }); await ready(); await wait(600); await click('#segMode button[data-v=story]'); await wait(200);
ok(!(await page.isVisible('#btnChapter-seraRoad')), 'a regular player does not see it');
await page.goto(BASE + '?dev' + ART, { waitUntil: 'load' }); await ready(); await wait(800); console.log('version', await ev(() => window.__capsule.version));
await click('#segMode button[data-v=story]'); await wait(200); ok(await page.isVisible('#btnChapter-seraRoad'), 'button: ' + await page.textContent('#btnChapter-seraRoad'));
await click('#btnChapter-seraRoad'); ok(await scene('tr-arrive'), 'arrival'); await wait(1800); await shot('arrive'); await skip(); await wait(1200); await shot('bridge'); console.log(await page.textContent('#xGoal'), JSON.stringify(await ev(() => window.__capsule.renderInfo())));
for (let i = 0; i < 3; i++) { await use(...await goalAt()); ok(await until(() => /^tr-(gran|carter|lute)$/.test(window.__capsule.explore().scene || '')), 'queue ' + (i + 1)); if (!i) { await wait(1500); await shot('queue'); } await skip(); await wait(500); }
await ev((g) => { const s = window.__capsule.explore().save; if (s.gold < 60 && g) s.addGold(100); if (!g && s.gold) s.spend(s.gold); }, PAY); const gold = await ev(() => window.__capsule.explore().save.gold);
await use(...await goalAt()); ok(await scene('tr-boss'), 'the captain'); await wait(1200); await shot('captain'); await click('#xSkip'); ok(await until(() => !!document.querySelector('#xPick button')), 'SKIP stops at the choice'); await wait(400);
const p = await picks(); console.log(JSON.stringify(p)); await shot('choice'); ok(p.length === 2 && p.every((q) => q.h >= 44 && q.in), 'two buttons a thumb can hit'); ok(p[1].off === !PAY, PAY ? 'enough gold' : 'no gold, no paying');
await click('#xLine'); await wait(300); ok((await picks()).length === 2 && await ev(() => window.__capsule.explore().scene === 'tr-boss'), 'a tap beside the buttons does nothing');
await click('#xPick button:nth-child(' + (PAY ? 2 : 1) + ')'); await wait(1200); console.log('answer:', await page.textContent('#xText')); if (PAY) await ev(() => window.__capsule.explore().skipScene()); else await skip();
if (PAY) { ok((await ev(() => window.__capsule.explore().save.gold)) === gold - 60, 'sixty gold paid'); }
else {
  ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'toll'), 'the fight starts'); await wait(2600); await shot('fight'); console.log('chip', await page.textContent('#goalChip'), JSON.stringify(await ev(() => window.__capsule.renderInfo())));
  const near = await ev(() => { const s = window.__capsule.state, u = s.units.find((q) => q.type === 'roadSera'), f = s.units.find((q) => q.type === 'bridgeRunner'); f.x = u.x; f.z = u.z - 1; f.hp = Math.floor(f.maxHp / 2); { const V = window.__capsule.views, a = V.get(u.id).root.position, h = s.units.find((q) => q.team === 'player' && q.z !== u.z), b = V.get(h.id).root.position, t = (b.z - a.z) / (h.z - u.z), p = V.get(f.id).root.position; p.x = a.x; p.z = a.z - t; } for (const q of s.units) if (q.team === 'enemy' && q !== f && q.type !== 'bridgeCaptain') { q.hp = 0; q.alive = false; } window.__capsule.select(u.id); return [u.id, f.id]; });
  await wait(500); await click('#btnAbility'); await wait(900); await shot('aim'); console.log('aim', await page.textContent('#preview'));
  if (await ev((id) => window.__capsule.state.units.find((u) => u.id === id).alive, near[1])) { const at = await ev((id) => { const f = window.__capsule.state.units.find((u) => u.id === id); return window.__capsule.screenOf(f.x, f.z); }, near[1]); await page.touchscreen.tap(at.x, at.y); await wait(500); await shot('aim2'); console.log('aim', await page.textContent('#preview')); await click('#btnAbility'); }
  await wait(420); await shot('paint'); ok(await until((id) => window.__capsule.state.units.find((u) => u.id === id).freed, near[1], 6000), 'cleansed'); await wait(1300); await shot('freed'); console.log((await ev(() => window.__capsule.logRows('all').slice(-3).map((r) => r.html || r.text || JSON.stringify(r)))).join(' | '));
  await until(() => !window.__capsule.busy); await ev(() => window.__capsule.forceEnd('player', 'wipeout')); ok(await until(() => !document.getElementById('result').classList.contains('hidden')), 'won'); await wait(900); await shot('result'); console.log(await page.textContent('#resultTitle'), await page.textContent('#resultText')); await click('#btnAgain');
}
ok(await scene('tr-after'), 'after the toll'); await wait(1500); console.log(await page.textContent('#xText')); await shot('after'); await skip(); await wait(900); ok(await ev(() => window.__capsule.explore().free(18.5, 12.5)), 'the barrier is open'); await shot('open');
await ev(() => { const e = window.__capsule.explore(); e.me.x = 27.5; e.me.z = 6; }); await wait(900); await shot('northroad'); await ev(() => { const e = window.__capsule.explore(); e.me.x = 27.5; e.me.z = 3.5; });
ok(await scene('cp-arrive'), 'the night camp'); await wait(2000); await shot('camp'); await skip(); await wait(900); console.log(await page.textContent('#xGoal'));
for (let i = 0; i < 3; i++) { await use(...await goalAt()); ok(await until(() => /^cp-wood/.test(window.__capsule.explore().scene || '')), 'wood ' + (i + 1)); await skip(); await wait(500); }
await wait(700); await shot('fire'); await use(...await goalAt()); ok(await scene('cp-fire'), 'they sit down'); await wait(1800); await shot('sit'); await click('#xSkip'); ok(await until(() => document.querySelectorAll('#xPick button').length === 3), 'three paintings'); await wait(400); const q = await picks(); console.log(JSON.stringify(q)); ok(q.every((b) => b.h >= 44 && b.in), 'they fit'); await shot('paintings');
await click('#xPick button:nth-child(1)'); await wait(1500); await shot('painted'); console.log(await page.textContent('#xText')); ok((await ev(() => window.__capsule.explore().save.charm)) === 'lantern', 'the painting comes along'); await skip(); await wait(2500); await shot('end');
console.log(await ev(() => (document.querySelector('#ogOv, .ogDone, #coda') || document.body).textContent.slice(0, 160)));
// the bridge as a place on the map
await page.reload({ waitUntil: 'load' }); await ready(); await wait(800); await ev(() => window.__capsule.explore().enter ? 0 : 0); await ev(() => { window.__capsule.explore().save.setWhere('tollbridge'); }); await click('#segMode button[data-v=story]'); await wait(300); console.log(await page.textContent('#btnStart')); await click('#btnStart');
ok(await until(() => window.__capsule.explore().active && window.__capsule.explore().zone.id === 'tollbridge'), 'you can walk around the bridge'); await skip(); await wait(1200); await shot('hub'); console.log(JSON.stringify(await ev(() => window.__capsule.renderInfo())));
if (await ev(() => !!document.querySelector('#xCam'))) { await click('#xCam'); await wait(1500); await shot('behind'); }
ok(!missing.size, 'no missing files ' + [...missing].join()); ok(!logs.filter((l) => /error/i.test(l)).length, 'no errors ' + logs.filter((l) => /error/i.test(l)).slice(0, 4).join(' | '));
await browser.close();
