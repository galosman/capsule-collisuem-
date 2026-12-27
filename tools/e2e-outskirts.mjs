// v2.179 the Outskirts and the bar Off Hours: the gate, both jobs, a fight, the shooting gallery, Phattra's high score mission.
// Usage: node tools/e2e-outskirts.mjs 390 844 portrait   (ART=classic, PART=town|bar|mission|player, URL env without a query for live)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], PART = process.env.PART, part = (p) => !PART || PART === p;
const URL = process.env.URL || 'http://game.test/index.html', ART = process.env.ART ? '&art=' + process.env.ART : '';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), logs = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function open(query, where, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: w < 1000 }), page = await ctx.newPage(); watch(page, logs, { newGame: true });   // it brings its own save
 
  if (!process.env.URL) await installRoutes(page, ROOT);
  const save = JSON.stringify({ gold: 0, caches: [], cleared: [], pos: {}, offers: {}, seen: ['therma-arrive'], where, ...extra });
  await page.addInitScript((s) => { for (const k of ['', 'dev.']) if (!localStorage.getItem(k + 'capsule.explore.v1')) localStorage.setItem(k + 'capsule.explore.v1', s); }, save);
  await page.goto(URL + query, { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsule, null, { timeout: 45000 }); await page.waitForTimeout(900);
  const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), until = async (f, a, ms = 12000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(80); } return false; };
  const click = async (sel) => { await page.waitForSelector(sel, { state: 'visible', timeout: 12000 }); await ev((s) => document.querySelector(s).click(), sel); };
  const walk = async () => { await click('#btnExplore'); await until(() => window.__capsule.explore().active, null, 20000); await wait(1500); };
  const go = async (x, z, spot = true) => { await ev(([x, z]) => { const e = window.__capsule.explore(); e.stop(); e.me.x = x; e.me.z = z; }, [x, z]); await wait(400); if (spot) await page.waitForSelector('#xAct', { state: 'visible', timeout: 9000 }).catch(() => 0); };
  const scene = async (id) => { const y = await until((q) => window.__capsule.explore().scene === q, id); ok(y, 'scene ' + id); await ev(() => window.__capsule.explore().skipScene()); await wait(500); };
  const act = async () => { await click('#xAct'); await wait(450); };
  // One run of the gallery with every shot forced to the same result.
  const run = async (result, first) => { await ev((r) => { window.__capsule.timing.aim = r; window.__capsule.timing.delay = 120; }, result); await click('#galGo'); for (let i = 0; i < 3; i++) { await until((i) => { const g = window.__capsule.gallery(); return g.phase === 'card' && g.round === i; }, i); if (first && !i) await first(); await click('#galNext'); } return until(() => window.__capsule.gallery().phase === 'end'); };
  return { ctx, page, walk, ev, wait, until, click, go, scene, act, run, shot: (n) => page.screenshot({ path: `${SCRATCH}/ou-${tag}-${n}.png` }) };
}
const fits = (ev, sel) => ev((s) => { const b = document.querySelector(s); if (!b) return false; const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; }, sel);

if (part('player')) {
  const { ctx, ev, click, page } = await open('?x=1', 'outskirts');
  await click('#segMode button[data-v=story]'); ok(!(await page.isVisible('#btnChapter-highScore')) && !(await ev(() => /outskirts/i.test(document.getElementById('storyOpts').innerText))), 'a regular player sees nothing of it');
  await ctx.close();
}
if (part('town')) {
  const { ctx, page, walk, ev, wait, until, click, go, scene, act, shot } = await open('?dev' + ART, 'therma');
  await walk(); await go(25, 21.9); ok(/OUTSKIRTS/i.test(await page.textContent('#xAct')), 'the south gate: ' + await page.textContent('#xAct')); await act();
  ok(await until(() => window.__capsule.explore().zone.id === 'outskirts'), 'through the gate'); await wait(900); await scene('out-arrive'); await wait(400); await shot('gate');
  await go(17, 23.6); ok(/ROAD SOUTH/.test(await page.textContent('#xAct')), 'the road south is open');
  // Lights Out: three boxes, back to the electrician, 120 gold.
  await go(13.3, 18.4); await act(); await scene('out-lights'); ok(/FUSE BOXES|fuse boxes/i.test(await page.textContent('#xGoal')), await page.textContent('#xGoal')); ok(await ev(() => window.__capsule.explore().goal.at.length === 3), 'three beacons');
  ok(await ev(() => { const a = document.getElementById('xGoal').getBoundingClientRect(); return ['xSquad', 'xRadar', 'xMenu', 'xCam', 'xZone'].every((id) => { const e = document.getElementById(id); if (!e) return true; const b = e.getBoundingClientRect(); return !b.width || a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top; }); }), 'the job line covers nothing'); await shot('job');
  for (const [i, p] of [[3.2, 8.7], [25.4, 15.9], [29.6, 22]].entries()) { await go(...p); ok(/RESET/.test(await page.textContent('#xAct')), 'box ' + (i + 1)); await act(); }
  ok(/Tell the electrician/.test(await page.textContent('#xGoal')), 'back to him'); await go(13.3, 18.4); await act(); await scene('out-lights-done');
  ok(await ev(() => window.__capsule.explore().save.gold === 120), 'paid'); ok(!(await page.isVisible('#xGoal')), 'the line is gone'); await go(16.8, 13, false); await wait(700); await shot('lights');
  // Number 412: soup, kettle, soup, old man.
  await go(10.5, 6.5); await act(); await scene('out-queue'); await go(20.4, 14.6); await act(); await scene('out-queue-cook'); await go(29.4, 12.6); ok(/LOOK/.test(await page.textContent('#xAct')), 'the scrap heap'); await act();
  await go(20.4, 14.6); await act(); await scene('out-queue-kettle'); await go(10.5, 6.5); await act(); await scene('out-queue-done'); ok(await ev(() => window.__capsule.explore().save.gold === 220), 'paid again');
  // A fight, won with the dev button, back to the same street.
  await go(28.5, 13); await act(); ok(await until(() => window.__capsule.match.mode === 'wild' && !window.__capsule.explore().active), 'the wire strippers'); await wait(1500); await shot('fight');
  await click('#btnDevWin'); ok(await until(() => document.getElementById('result').getClientRects().length > 0, null, 20000), 'won'); await wait(900); await shot('won');
  await ev(() => [...document.querySelectorAll('#result button')].find((b) => /BACK TO/.test(b.textContent)).click()); ok(await until(() => window.__capsule.explore().active && window.__capsule.explore().zone.id === 'outskirts'), 'back in the Outskirts');
  ok(await ev(() => window.__capsule.explore().save.gold === 350), 'gold ' + await ev(() => window.__capsule.explore().save.gold)); const r = await ev(() => window.__capsule.explore().renderInfo()); ok(r.calls < 220, 'draw calls ' + r.calls);
  await ctx.close();
}
if (part('bar')) {
  const { ctx, page, walk, ev, wait, until, click, go, act, run, shot } = await open('?dev' + ART, 'outskirts', { seen: ['out-arrive'] });
  await walk(); await go(24.5, 8.3); await act(); ok(await until(() => window.__capsule.explore().zone.id === 'bar'), 'into the bar'); await wait(1300); await shot('bar');
  await go(14.5, 5.8); ok(/PLAY/.test(await page.textContent('#xAct')), 'the gallery'); await act(); ok(await until(() => window.__capsule.gallery()?.phase === 'intro'), 'the wall'); await wait(300); await shot('wall'); ok(await fits(ev, '#galGo') && await fits(ev, '#galOut'), 'both buttons on the screen');
  ok(await run('gold'), 'a clean run'); ok(await ev(() => window.__capsule.gallery().score > 1000), 'score ' + await ev(() => window.__capsule.gallery().score)); await wait(300); await shot('beat'); ok(/Dead Eye/.test(await page.textContent('#galBox')), 'the title');
  await click('#galGo'); await until(() => window.__capsule.gallery().phase === 'card'); ok(true, 'again at once'); await ev(() => { delete window.__capsule.timing.aim; delete window.__capsule.timing.delay; }); await click('#galNext'); await wait(900); await shot('ducks');
  // the real thing: ducks tapped by hand
  await ev(() => { window.__hits = 0; window.__bot = setInterval(() => { const t = document.querySelector('#tmOv .tg:not(.hit):not(.gone)'); if (!t) return; const r = t.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; (document.elementFromPoint(x, y) || t).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: x, clientY: y })); window.__hits++; }, 60); }); await wait(500); await shot('ducks');
  ok(await until(() => window.__capsule.gallery().phase === 'card' && window.__capsule.gallery().round === 1, null, 20000), 'the ducks by hand'); await ev(() => clearInterval(window.__bot)); const hits = await ev(() => window.__hits), pts = await ev(() => window.__capsule.gallery().score); ok(pts >= 200, 'ducks score');
  console.log('ducks tapped', hits, 'score', pts);
  await page.reload(); await page.waitForFunction(() => window.__capsule, null, { timeout: 45000 }); ok(await ev(() => window.__capsule.explore().save.gallery > 1000 && window.__capsule.profile.titleOpen('dead_eye')), 'score and title are saved');
  await ctx.close();
}
if (part('mission')) {
  const { ctx, page, walk, ev, wait, until, click, go, scene, act, run, shot } = await open('?dev' + ART, 'ashford');
  await click('#segMode button[data-v=story]'); await wait(300); ok(await page.evaluate(() => !document.getElementById('btnChapter-highScore').classList.contains('hidden')), 'the chapter button'); await ev(() => document.getElementById('btnChapter-highScore').click());
  ok(await until(() => window.__capsule.explore().active && window.__capsule.explore().zone.id === 'barNight', null, 20000), 'Phattra walks in'); await wait(1500); await shot('phattra'); await scene('hs-arrive');
  await go(14.5, 5.8); await act(); ok(await ev(() => !window.__capsule.gallery()), 'first a drink'); await go(8.5, 5.2); await act(); await scene('hs-keep'); ok(/1000/.test(await page.textContent('#xGoal')), await page.textContent('#xGoal b'));
  await go(14.5, 5.8); await act(); ok(await run('miss'), 'she misses everything'); await wait(200); await shot('missed'); ok(/NOT YET/.test(await page.textContent('#galBox')) && await fits(ev, '#galGo'), 'TRY AGAIN is right there');
  await click('#galOut'); await wait(400); ok(await ev(() => window.__capsule.explore().active && !window.__capsule.gallery()), 'she can walk away'); await act();
  ok(await run('gold'), 'and tries again'); await wait(200); await shot('high'); ok(/HIGH SCORE/.test(await page.textContent('#galBox')) && !(await page.isVisible('#galGo')), 'NEW HIGH SCORE'); await click('#galOut'); await wait(700); await shot('after'); await scene('hs-win');
  ok(await until(() => !!document.getElementById('cgDone')), 'the end'); await wait(400); await shot('done'); console.log((await page.textContent('#cgDone')).slice(0, 160)); await click('#cgGo'); await wait(500); ok(await ev(() => window.__capsule.campaign.done('highScore') && !window.__capsule.campaign.originId), 'saved');
  await ctx.close();
}
const errs = logs.filter((l) => l.includes('pageerror') || l.includes('[error]')); ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 4).join(' | ') : ''));
await browser.close();
