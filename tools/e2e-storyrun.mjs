// v2.242 Sera's story from start to finish: plays every part through the real screens (scenes skipped, fights with the dev WIN
// button), leaves and reloads once per part in the middle, and checks that each part leads into the next one.
// Usage: node tools/e2e-storyrun.mjs 390 844 portrait   (FROM=4 = starts at part 4, TO=5 = stops there: run a few of them side by side, URL env without a query for live, ART=classic)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'], FROM = +(process.env.FROM || 1), TO = +(process.env.TO || 99);
const URL = (process.env.URL || 'http://game.test/index.html') + '?dev' + (process.env.ART ? '&art=' + process.env.ART : '');
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, menuPages: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), shot = (n) => page.screenshot({ path: `${SCRATCH}/run-${tag}-${n}.png` });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(150); } return false; };
const load = async () => { await page.goto(URL, { waitUntil: 'load' }); await until(() => !!window.__capsule && document.body.classList.contains('titleOn'), null, 60000); await wait(700); };
const openList = async () => { await ev(() => document.querySelector('#segMode [data-v=story]').click()); await wait(300); await ev(() => document.getElementById('btnStoryRun').click()); await until(() => !!document.querySelector('#cgOv .cgR')); };
const go = () => ev(() => document.getElementById('cgGo').click());

// One look at the screen, one move. Returns what it did.
const act = () => ev(() => {
  const c = window.__capsule, e = c.explore(), $ = (s) => document.querySelector(s), vis = (x) => x && x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden';
  if ($('#cgDone')) return 'card';
  if ($('#svSkip')) { $('#svSkip').click(); return 'movie'; }
  if (c.stills()) { const s = $('#ssOv button') || $('#ssOv'); if (s.tagName === 'BUTTON') s.click(); else s.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return 'pictures'; }
  if (vis($('#wmOv')) || vis($('#yhOv'))) { ($('#wmOv') || $('#yhOv')).click(); return 'map'; }
  if (vis($('#result'))) { $('#btnAgain').click(); return 'result'; }
  if ($('#cgOv .cgS')) { $('#cgGo').click(); return 'squad'; }
  if (c.knock && c.knock.phase) { const d = c.state.units[1]; if (vis($('#kpGo'))) { $('#kpGo').click(); return 'button'; } for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.knock.go(d.x + x, d.z + z); return 'walks over'; }
  if (c.started && !c.state.winner) { if (vis($('#btnDevWin'))) { const f = c.match.fight; $('#btnDevWin').click(); return 'WIN ' + f; } return 'fight'; }
  if (e.scene) { const s = e.scene, p = $('#xPick button'); if (vis(p)) { p.click(); return 'choice'; } e.skipScene(); return 'scene ' + s; }
  if (!e.active || e.busy) return '';
  const g = e.goal && e.goal.at && e.goal.at[0]; if (!g) return '';
  const st = c.mission && c.mission.step(); if (!st) return '';
  if (st.k === 'walk') { e.stop(); e.me.x = g.x; e.me.z = g.z; return 'walk ' + st.id; }
  const b = $('#xAct'); if (vis(b) && !b.classList.contains('hidden') && e.near && Math.hypot(e.me.x - g.x, e.me.z - g.z) < 2) { b.click(); return 'use'; }
  for (const r of [0.7, 1, 1.3, 1.6]) for (let a = 0; a < 16; a++) { const x = g.x + Math.cos(a / 16 * 6.283) * r, z = g.z + Math.sin(a / 16 * 6.283) * r; if (e.free(x, z)) { e.stop(); e.me.x = x; e.me.z = z; return 'goto'; } }
  return '';
});
const tapMap = () => page.mouse.click(w / 2, h * 0.6);

await page.goto(URL.split('?')[0], { waitUntil: 'load' }); await until(() => !!window.__capsule, null, 60000); await wait(500); await ev(() => document.querySelector('#segMode [data-v=story]').click()); await wait(200);
ok(!(await page.isVisible('#btnStoryRun')), 'a regular player does not see it');
await load(); console.log('version', await ev(() => window.__capsule.version)); await ev(() => document.querySelector('#segMode [data-v=story]').click()); await wait(500); await shot('menu');
ok(await page.isVisible('#btnStoryRun') && /START TO FINISH/.test(await page.textContent('#btnStoryRun')), await page.textContent('#btnStoryRun'));
await openList(); await wait(300); await shot('list'); const names = await page.$$eval('#cgOv .cgR b', (l) => l.map((x) => x.textContent)); console.log(names.join(' > ')); const N = names.length; ok(N >= 5, N + ' parts');
if (FROM > 1) await ev((i) => document.querySelectorAll('#cgOv .cgR button')[i].click(), FROM - 1);
ok(new RegExp(FROM > 1 ? 'START FROM PART ' + FROM : 'START FROM THE BEGINNING').test(await page.textContent('#cgGo')), await page.textContent('#cgGo')); await go();
if (FROM === 1) { ok(await until(() => !!document.querySelector('#cgOv [data-p="1"]')), 'name + "have you played before?" first'); await ev(() => document.querySelector('#cgOv [data-p="1"]').click()); await go(); }
for (let part = FROM; part <= N; part++) {
  const t0 = Date.now(); let did = '', last = Date.now(), lastDid = '', reloaded = false, n = 0, path = [];
  while (did !== 'card' && Date.now() - last < 40000) {
    did = await act(); if (did && did !== 'fight' && did !== lastDid) { last = Date.now(); if (!/^goto|^use|^result|^squad/.test(did)) path.push(did); } if (did) lastDid = did;
    if (!did) await ev(() => { const o = document.elementFromPoint(innerWidth / 2, innerHeight * 0.55); if (o && !o.closest('canvas,#menu,#xHud')) o.click(); });
    await wait(did ? 450 : 300); if (/^WIN/.test(did)) await wait(900);
    if (!reloaded && ++n > 9 && /^scene/.test(did)) {   // leave in the middle, close the page, come back
      await wait(1200); if (await ev(() => window.__capsule.explore().scene || !window.__capsule.mission || !window.__capsule.mission.step() || window.__capsule.started)) continue; reloaded = true;
      const was = await ev(() => [window.__capsule.mission.id, window.__capsule.mission.zone().id, JSON.stringify(window.__capsule.mission.step())]); await load(); await openList();
      const btn = await page.textContent('#cgGo'); if (part === 3 || part === FROM) await shot('continue'); await go(); await until(() => window.__capsule.explore().active, null, 40000);
      const now = await ev(() => [window.__capsule.mission.id, window.__capsule.mission.zone().id, JSON.stringify(window.__capsule.mission.step())]); ok(btn === 'CONTINUE PART ' + part && was.join() === now.join(), 'left and came back: ' + btn + ', ' + now[0] + ' in ' + now[1]);
    }
  }
  console.log('  ' + path.join(' · ')); const card = did === 'card' ? (await page.textContent('#cgOv .sheet')).trim() : ''; ok(card, 'part ' + part + ' ends (' + Math.round((Date.now() - t0) / 1000) + ' s): ' + card); if (!card) { await shot('stuck' + part); break; }
  await wait(500); await shot('card' + part); ok(part === N ? /THE END/.test(card) : new RegExp('PART ' + part + ' OF ' + N).test(card) && /NEXT: /.test(card), 'the card of part ' + part);
  if (part === N || part === TO) break;
  if (part === 2) {   // stop here, then on from the menu
    await ev(() => document.getElementById('cgRe').click()); ok(await until(() => document.body.classList.contains('titleOn')), 'STOP HERE = the menu'); await wait(500); console.log(await page.textContent('#btnStoryRun')); await openList(); ok(/CONTINUE PART 3/.test(await page.textContent('#cgGo')), await page.textContent('#cgGo')); }
  await go(); ok(await until(() => window.__capsule.explore().active && !!window.__capsule.mission && !document.getElementById('filmBlack'), null, 40000), 'on to ' + await ev(() => window.__capsule.mission && window.__capsule.mission.name)); await wait(2600); await shot('start' + (part + 1)); if (part === N - 1) console.log('  first line:', await page.textContent('#xText'));
}
if (TO > N && process.exitCode !== 1) { await go(); await until(() => document.body.classList.contains('titleOn')); await wait(500); ok(/FINISHED/.test(await page.textContent('#btnStoryRun')), 'the menu says so: ' + await page.textContent('#btnStoryRun')); await shot('after'); }
const bad = logs.filter((l) => /\[(error|pageerror)\]/.test(l) && !/GPU stall|ReadPixels/.test(l)); ok(!bad.length, 'no errors ' + [...new Set(bad)].slice(0, 4).join(' | '));
await browser.close();
