// v2.28 test (e2e-jump): the TEAM jump menu. Round TEAM button opens a portrait strip; tapping one of your
// monsters selects it (shoulder camera follows), tapping an enemy locks the camera on it; tactical + shoulder;
// arrow keys step through pieces; a board tap closes the strip; hidden on the menu; no console errors.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (process.env.URL) { await page.goto(process.env.URL, { waitUntil: 'load' }); } else { await installRoutes(page, ROOT); await page.goto('http://game.test/index.html', { waitUntil: 'load' }); }
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const hidden = (id) => ev((i) => document.getElementById(i).classList.contains('hidden'), id);
await page.waitForTimeout(1200);
ok(await hidden('jumpBtn'), 'TEAM button hidden on the menu');
await page.tap('#btnStart'); await page.waitForTimeout(3500);
const ovOpen = () => ev(() => { const o = document.getElementById('pfOv'); return !!o && !o.classList.contains('hidden'); });
if (await ovOpen()) await ev(() => document.querySelector('#pfOv .pfX').click());
ok(!(await hidden('jumpBtn')), 'TEAM button shown in a fight');
const box = await ev(() => { const r = document.getElementById('jumpBtn').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
ok(box[0] >= 0 && box[2] <= w && box[1] > 60 && box[3] <= h, 'TEAM button on screen ' + box.map(Math.round));
for (const mode of ['tac', 'pov']) {
  if ((await ev(() => window.__capsule.cam.mode)) !== mode) { await page.tap('#btnView'); await page.waitForTimeout(1500); }
  await page.tap('#jumpBtn'); await page.waitForTimeout(300);
  ok(!(await hidden('jumpBar')), mode + ': strip opens');
  const chips = await ev(() => [...document.querySelectorAll('#jumpBar .jc')].map((b) => b.dataset.id));
  const mine = chips.filter((id) => id.startsWith('player-')), foes = chips.filter((id) => id.startsWith('enemy-'));
  ok(mine.length === 5 && foes.length >= 5, `${mode}: ${mine.length} of yours, ${foes.length} enemies`);
  const bb = await ev(() => { const r = document.getElementById('jumpBar').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
  ok(bb[0] >= 0 && bb[2] <= w + 1 && bb[1] > 50, mode + ': strip fits on screen ' + bb.map(Math.round));
  await page.screenshot({ path: `${SCRATCH}/vjump-${tag}-${mode}-open.png` });
  const pick = mine[mode === 'tac' ? 2 : 3];
  await page.tap(`#jumpBar .jc[data-id="${pick}"]`); await page.waitForTimeout(1800);
  ok(await hidden('jumpBar'), mode + ': strip closes after a pick');
  ok(await ev(() => window.__capsule.selected) === pick, `${mode}: tapping ${pick} selects it`);
  if (mode === 'pov') ok(await ev(() => window.__capsule.cam.pov) === pick, 'pov: camera jumps to it');
  await page.screenshot({ path: `${SCRATCH}/vjump-${tag}-${mode}-picked.png` });
  await page.tap('#jumpBtn'); await page.waitForTimeout(300);
  await page.tap(`#jumpBar .jc[data-id="${foes[1]}"]`); await page.waitForTimeout(1800);
  const lk = await ev(() => ({ lock: window.__capsule.lockId, insp: window.__capsule.insp, sel: window.__capsule.selected, pov: window.__capsule.cam.pov }));
  ok(lk.lock === foes[1] && lk.insp === foes[1] && !lk.sel, `${mode}: tapping enemy ${foes[1]} locks on it`);
  if (mode === 'pov') ok(lk.pov === foes[1], 'pov: camera follows the enemy');
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(200);
  ok((await ev(() => window.__capsule.selected) || '').startsWith('player-'), mode + ': arrow key steps to one of yours');
  // the strip closes on a board tap without doing anything else
  await page.tap('#jumpBtn'); await page.waitForTimeout(300);
  const s0 = await ev(() => window.__capsule.selected);
  const spot = await ev(() => { for (let y = 120; y < innerHeight - 60; y += 20) for (let x = 40; x < innerWidth - 40; x += 40) { const e = document.elementFromPoint(x, y); if (e && e.tagName === 'CANVAS') return { x, y }; } return { x: 10, y: 10 }; });
  await page.touchscreen.tap(spot.x, spot.y); await page.waitForTimeout(300);
  ok(await hidden('jumpBar') && await ev(() => window.__capsule.selected) === s0, mode + ': board tap only closes the strip');
}
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
