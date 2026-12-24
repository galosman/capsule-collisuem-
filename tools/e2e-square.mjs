// v2.136 The Square: a brand new player starts the story here, plays the prologue and walks on into Slum Sector 3.
// Usage: node tools/e2e-square.mjs 390 844 portrait   (URL env without a query for the live site, PART=new|old|hub, ART=classic)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], PART = process.env.PART || 'new';
const URL = (process.env.URL || 'http://game.test/index.html') + (process.env.ART ? '?art=' + process.env.ART : '');
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: true });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true, newGame: true }); page.on("pageerror", (e) => { if (!logs.st) { logs.st = 1; console.log(e.stack); } });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/square-${tag}-${n}.png` });
const until = async (f, a, ms = 25000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(150); } return false; };
const click = (sel) => ev((s) => document.querySelector(s).click(), sel);
const scene = (id) => until((q) => window.__capsule.explore().scene === q, id);
const lines = async (n) => { const out = []; for (let i = 0; i < n; i++) { await ev(() => window.__capsule.explore().advance()); await wait(120); out.push(await ev(() => [document.getElementById('xName').textContent, document.getElementById('xText').textContent].join(': '))); await ev(() => window.__capsule.explore().advance()); await wait(200); } return out; };
const goTo = (x, z) => ev(([a, b]) => { const e = window.__capsule.explore(); e.stop(); e.me.x = a; e.me.z = b; }, [x, z]);
const near = async (x, z, label) => { await goTo(x, z); const t = await until((l) => { const b = document.getElementById('xAct'); return !b.classList.contains('hidden') && b.textContent.includes(l); }, label, 6000); ok(t, label + ' button: ' + (await page.textContent('#xAct')).trim()); };
const calls = () => ev(() => window.__capsule.explore().renderInfo());

await page.goto(URL, { waitUntil: 'load' });
if (PART !== 'new') { await ev(() => localStorage.setItem('capsule.explore.v1', JSON.stringify({ gold: 70, caches: ['ash-c1'], cleared: ['ash-ember'], pos: { ashford: { x: 13.5, z: 9 } }, where: 'ashford' }))); await page.reload({ waitUntil: 'load' }); }
ok(await until(() => !!window.__capsule, null, 60000), 'game loads, version ' + await ev(() => document.querySelector('meta[name=game-version]').content)); await wait(800);

if (PART === 'new') {
  ok(/START THE STORY/.test(await page.textContent('#btnExplore')), 'explore button of a new game: ' + await page.textContent('#btnExplore'));
  await click('#segMode button[data-v=story]'); await wait(400); ok(await page.textContent('#btnStart') === 'START THE STORY', 'start button in Story mode'); await shot('menu');
  ok(await ev(() => window.__capsule.travel.look('ashford') === 'locked' && window.__capsule.travel.look('square') === 'open'), 'travel map: the Square is open, Ashford is locked');
  await click('#btnStart'); await wait(500); ok(await ev(() => document.querySelectorAll('#cgOv .cgO button').length === 1), 'one prologue on the first screen'); await shot('first');
  await ev(() => { document.getElementById('cgName').value = 'Ro'; document.querySelector('#cgOv [data-p="0"]').click(); }); await click('#cgGo');
  ok(await scene('sera-arrive'), 'the story opens in front of the two homes'); await wait(2500); await shot('scene1'); await lines(1); await wait(2200); await shot('scene2'); await lines(2);
  ok(await until(() => !window.__capsule.explore().scene), 'free to walk'); await wait(1500); await shot('start'); console.log('INFO draw calls', JSON.stringify(await calls()));
  ok((await page.textContent('#xGoal')).includes('Lucien'), 'goal: ' + (await page.textContent('#xGoal')).trim());
  await near(3.4, 21.5, 'LOCKED'); await click('#xAct'); await wait(300); ok(/Finish the prologue/.test(await page.textContent('#xToast')), 'the way out is shut: ' + await page.textContent('#xToast')); await shot('gate');
  await near(8.6, 7.3, 'TALK'); await click('#xAct'); ok(await scene('sera-lucien'), 'Lucien talks'); await wait(900);
  const said = await lines(5); ok(said.includes('LUCIEN: From crafting hand paint to Seraphina the great… wow.'), 'her line: ' + said[2]); await wait(1200); await shot('party');
  await near(14.5, 11.9, 'TALK'); await wait(1200); await shot('news'); await click('#xAct'); ok(await scene('sera-news'), 'the newspaper'); await wait(700); await lines(6); await wait(800);
  await near(20.5, 18.2, 'ENGAGE'); await shot('toll'); await click('#xAct'); ok(await until(() => window.__capsule.started && window.__capsule.match.fight === 'square'), 'the first fight starts, no squad to pick'); await wait(3800); await shot('fight');
  ok(await ev(() => /TIP/.test(document.getElementById('hint').textContent)), 'tutorial tip: ' + (await page.textContent('#hint')).trim());
  await ev(() => window.__capsule.forceEnd('player')); ok(await until(() => !document.getElementById('result').classList.contains('hidden')), 'result: ' + await page.textContent('#resultTitle')); await wait(400);
  await ev(() => [...document.querySelectorAll('#result button')].find((b) => /CONTINUE|BACK|ON/.test(b.textContent) && b.offsetParent).click());
  ok(await scene('sera-end'), 'the closing scene'); await wait(800); await lines(4);
  ok(await until(() => { const e = document.getElementById('wmOv'); return e && !e.classList.contains('load'); }), 'YOU ARE HERE'); await wait(600); await click('#wmOv'); await wait(700); await click('#wmOv');
  ok(await until(() => !!document.getElementById('cgDone')), 'prologue complete'); await wait(400); await shot('done'); await click('#cgGo');
}
if (PART === 'old') {
  ok(/THE PROLOGUE/.test(await page.textContent('#btnOrigins')) && await page.isVisible('#btnOrigins'), 'existing save: ' + await page.textContent('#btnOrigins'));
  ok(/EXPLORE ASHFORD/.test(await page.textContent('#btnExplore')), 'the slums stay open: ' + await page.textContent('#btnExplore'));
  await click('#btnOrigins'); await wait(400); ok(await ev(() => document.querySelector('#cgOv .cgO button.on').dataset.o === 'seraphina' && !document.querySelector('#cgOv [data-o=kael]').classList.contains('lock')), 'The Square is picked, the harbor is still there'); await shot('origins'); await click('#cgOv .pfX'); await wait(300);
  await click('#segMode button[data-v=story]'); await wait(300); await shot('story'); ok(await ev(() => ['square', 'ashford'].every((q) => window.__capsule.travel.look(q) !== 'locked')), 'both places open on the travel map');
  await click('#btnStart'); ok(await until(() => window.__capsule.explore().active && window.__capsule.explore().zone.id === 'ashford'), 'Slum Sector 3 as before'); await wait(1200);
  ok(await ev(() => window.__capsule.explore().save.gold === 70), 'gold kept'); await near(31.4, 16.5, 'THE SQUARE'); await shot('steps'); await click('#xAct');
}
if (PART === 'hub') { await ev(() => { const e = JSON.parse(localStorage.getItem('capsule.explore.v1')); e.where = 'square'; localStorage.setItem('capsule.explore.v1', JSON.stringify(e)); }); await page.reload({ waitUntil: 'load' }); await until(() => !!window.__capsule, null, 60000); await wait(500); await click('#btnExplore'); }
ok(await until(() => { const e = window.__capsule.explore(); return e.active && e.zone.id === 'square' && !window.__capsule.mission; }), 'walking in The Square'); await wait(1800); await shot('hub');
if (PART === 'hub') for (const [n, x, z] of [['homes', 7, 7.6], ['gallery', 18, 7], ['market', 27, 8.6], ['plaza', 17, 16], ['walk', 17, 23], ['arch', 4, 21], ['east', 31, 20]]) { await goTo(x, z); await wait(1500); await shot('hub-' + n); console.log('INFO', n, JSON.stringify(await calls())); }
const gold = await ev(() => window.__capsule.explore().save.gold); await near(31.6, 4.4, 'OPEN CACHE'); await click('#xAct'); await wait(300); ok(await ev((g) => window.__capsule.explore().save.gold === g + 40, gold), 'a cache pays 40 gold');
await near(26.5, 16.8, 'TRADE'); await click('#xAct'); await wait(300); ok(await page.isVisible('#xShop'), 'the trader opens'); await click('#xShopDone'); await wait(200);
const spot = () => ev(() => { const n = window.__capsule.explore().zone.npcs.find((q) => q.id === 'sqBasket'); return [n.x, n.z]; }), a = await spot(); await goTo(7, 9); await wait(6000); const b = await spot(); ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.2, 'townspeople walk about');
await near(3.4, 21.5, 'SLUM SECTOR 3'); await click('#xAct'); ok(await until(() => window.__capsule.explore().zone.id === 'ashford'), 'through the archway to Slum Sector 3'); await wait(1500); await shot('slums');
ok(!logs.some((l) => /pageerror|\[error\]/.test(l)), 'no errors ' + logs.filter((l) => /pageerror|\[error\]/.test(l)).slice(0, 4).join(' | '));
await browser.close();
