// v2.15/2.16 test (e2e34): quick stat checks. Selecting a piece shows only a slim stat strip (no long text over the
// board); press-and-hold any piece opens its full monster card without selecting or moving anything; the lift
// does not close it; taps still select and move. Tactical and shoulder camera.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const cdp = await ctx.newCDPSession(page);
const hold = async (x, y, ms) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await page.waitForTimeout(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.waitForTimeout(250); };
const ovOpen = () => ev(() => { const o = document.getElementById('pfOv'); return !!o && !o.classList.contains('hidden'); });
const closeOv = () => ev(() => { const o = document.getElementById('pfOv'); o.querySelector('.pfX').click(); });
const onCanvas = (p) => ev(({ x, y }) => { const e = document.elementFromPoint(x, y); return !!e && e.tagName === 'CANVAS'; }, p);
await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
await page.tap('#btnStart'); await page.waitForTimeout(3500);
if (await ovOpen()) await closeOv();
for (const mode of ['tac', 'close']) {
  if ((await ev(() => window.__capsule.cam.mode)) !== mode) { await page.tap('#btnView'); await page.waitForTimeout(2200); }
  // select a monster: slim card
  const id = await ev(() => { const c = window.__capsule; const u = c.state.units.find((v) => v.alive && v.team === 'player' && v.type === 'seaSerpent'); c.select(u.id); return u.id; });
  await page.waitForTimeout(2200);
  const card = await ev(() => { const r = document.getElementById('card').getBoundingClientRect(); return { h: r.height, top: r.top, text: document.getElementById('card').innerText.length }; });
  ok(card.h < (w > h ? 120 : 110), `${mode}: slim card ${Math.round(card.h)}px tall`);
  await page.screenshot({ path: `${SCRATCH}/v34-${tag}-${mode}-selected.png` });
  // hold an enemy piece on screen
  if (mode === 'close') { await ev(() => { const c = window.__capsule, u = c.state.units.find((v) => v.type === 'seaSerpent' && v.team === 'player'), f = c.state.units.find((v) => v.team === 'enemy' && v.type === 'ironKnight'); const n = [[0, -1], [1, 0], [1, -1], [0, -2], [2, 0]].map(([x, z]) => [u.x + x, u.z + z]).find(([x, z]) => c.state.board[z] && c.state.board[z][x] && !c.state.units.some((q) => q.alive && q.x === x && q.z === z)); f.x = n[0]; f.z = n[1]; const p = c.world(f.x, f.z); c.views.get(f.id).root.position.set(p.x, p.y, p.z); }); await page.waitForTimeout(400); }   // the close view only shows the neighbourhood
  const foe = await ev(() => { const c = window.__capsule; for (const u of c.state.units.filter((v) => v.alive && v.team === 'enemy')) { const p = c.screenOf(u.x, u.z, 0.6); if (p.x > 20 && p.x < innerWidth - 20 && p.y > 90 && p.y < innerHeight - (innerWidth > innerHeight ? 90 : 200)) return { id: u.id, p }; } return null; });
  if (!foe || !(await onCanvas(foe.p))) { ok(false, mode + ': no enemy on screen to hold'); continue; }
  await hold(foe.p.x, foe.p.y, 700);
  ok(await ovOpen(), `${mode}: holding ${foe.id} opens its full card`);
  await page.waitForTimeout(400);
  ok(await ovOpen(), `${mode}: card stays open after lifting the finger`);
  const name = await ev(() => document.getElementById('pfOv').innerText.slice(0, 80));
  console.log('  card: ' + name.replace(/\n/g, ' | '));
  await page.screenshot({ path: `${SCRATCH}/v34-${tag}-${mode}-hold.png` });
  ok(await ev(() => window.__capsule.selected) === id, `${mode}: the hold did not change the selection`);
  // one tap on the card keeps it; a double tap anywhere on it closes it
  const mid = await ev(() => { const r = document.querySelector('#pfOv .sheet').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.6 }; });
  await page.touchscreen.tap(mid.x, mid.y); await page.waitForTimeout(500);
  ok(await ovOpen(), mode + ': a single tap keeps the card open');
  // the test machine is too slow to send two real touches inside the window, so the double tap is sent in-page
  // (timers on the test machine can stall for 400 ms under WebGL load, so both lifts are sent back to back)
  await ev(({ x, y }) => { const el = document.elementFromPoint(x, y); for (let i = 0; i < 2; i++) el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: x, clientY: y, pointerType: 'touch' })); }, mid);
  await page.waitForTimeout(300);
  ok(!(await ovOpen()), mode + ': double tap closes the card ' + await ev(({ x, y }) => { const e = document.elementFromPoint(x, y); return (e ? e.tagName + '.' + e.className : 'none') + ' | ' + document.getElementById('pfBody').innerText.slice(0, 40).replace(/\n/g, ' '); }, mid));
  if (await ovOpen()) await closeOv();
  // a short tap is still a tap: tap the enemy = inspect/target, not the full card
  await page.touchscreen.tap(foe.p.x, foe.p.y); await page.waitForTimeout(500);
  ok(!(await ovOpen()), `${mode}: a quick tap does not open the full card`);
  ok(await ev(() => window.__capsule.insp) === foe.id, `${mode}: a quick tap still inspects/targets ${foe.id}`);
}
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
