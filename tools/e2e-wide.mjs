// v2.35 test: widescreen TV / desktop HUD (src/wideLayout.js). `node tools/e2e-wide.mjs W H tag` (URL env for live).
// Wide (>= 900x600): safe-zone corners, clear centre, action cluster, DANGER mirror, board fits for 8x8 and 12x12,
// hub corners, keyboard hides the stick, 2-column Commander cards. Phone sizes: the wide layer stays off.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 1920), Number(process.argv[3] || 1080), process.argv[4] || 'tv'];
const wide = w >= 900 && h >= 600, phone = !wide;
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: phone && h > w });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const box = (sel) => ev((s) => { const e = document.querySelector(s); if (!e || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null; const r = e.getBoundingClientRect(); return r.width ? { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height } : null; }, sel);
const hit = (a, b) => a && b && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
await page.goto(process.env.URL || 'http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(2500);
console.log('version:', await page.textContent('#ver'), w + 'x' + h);
// Big screens zoom the HUD 1.2x (offsets too), so the safe margin reads 1.2x larger there.
const S = Math.min(36, Math.max(16, w * 0.025)) * (w >= 1600 && h >= 900 ? 1.2 : 1);
async function fight(map) {
  if (map) await page.tap('#segMap [data-v="' + map + '"]');
  await page.tap('#btnStart'); await page.waitForTimeout(2800);
  const id = await ev(() => window.__capsule.state.units.find((u) => u.team === 'player' && u.type !== 'symbol').id);
  await ev((i) => window.__capsule.select(i), id); await page.waitForTimeout(600);
}
// Board corners on screen (tile centres of the 4 corners, a little up for unit height).
const corners = () => ev(() => { const c = window.__capsule, n = c.state.board.length; return [[0, 0], [n - 1, 0], [0, n - 1], [n - 1, n - 1]].map(([x, z]) => c.screenOf(x, z, 0.3)); });
await fight();
const card = await box('#card'), dock = await box('#dock'), chip = await box('#turnChip'), menu = await box('#btnMenu'), gear = await box('#btnGear');
if (wide) {
  ok(card && Math.abs(card.l - S) < 3 && Math.abs(h - card.b - S) < 3 && card.w <= 460, 'unit card bottom-left in the safe zone (' + JSON.stringify(card) + ')');
  ok(dock && Math.abs(w - dock.r - S) < 3 && Math.abs(h - dock.b - S) < 3, 'action dock bottom-right in the safe zone');
  ok(menu && Math.abs(menu.l - S) < 3 && Math.abs(menu.t - S) < 3, '☰ top-left corner');
  ok(gear && Math.abs(w - gear.r - S) < 3, '⚙ top-right corner');
  ok(chip && Math.abs((chip.l + chip.r) / 2 - w / 2) < 3, 'turn + AP chip centred at the top');
  const mid = { l: w * 0.3, r: w * 0.7, t: h * 0.25, b: h * 0.72 };
  const pinned = ['#card', '#dock', '#topbar', '#ultBtn', '#jumpBtn', '#btnDanger', '#ticker'];
  const blocked = []; for (const s of pinned) if (hit(await box(s), mid)) blocked.push(s);
  ok(!blocked.length, 'centre of the screen clear of HUD ' + blocked.join(' '));
  const ult = await box('#ultBtn'), dz = await box('#btnDanger'), team = await box('#jumpBtn');
  ok(ult && dz && team && !hit(ult, dz) && !hit(dz, team) && !hit(ult, dock) && !hit(team, dock) && !hit(dz, dock), 'ULT · DANGER · TEAM row sits over the dock without overlaps');
  ok(ult.l > w / 2 && team.r <= w - S + 2, 'the row is in the bottom-right cluster');
  ok(!hit(card, dock) && !hit(await box('#hint'), card) && !hit(await box('#hint'), dock), 'hint pill clear of card and dock');
  // DANGER mirrors the ⚙ switch both ways
  const d0 = await ev(() => window.__capsule.settings.danger);
  await page.tap('#btnDanger'); await page.waitForTimeout(250);
  ok(await ev(() => window.__capsule.settings.danger) === !d0 && await ev(() => document.getElementById('btnDanger').classList.contains('on')) === !d0, 'DANGER button toggles the danger zone');
  ok(await ev(() => document.getElementById('setDanger').textContent) === (!d0 ? 'ON' : 'OFF'), '⚙ panel switch follows');
  await ev(() => document.getElementById('setDanger').click()); await page.waitForTimeout(250);
  ok(await ev(() => document.getElementById('btnDanger').classList.contains('on')) === d0, 'DANGER button follows the ⚙ switch');
  await page.tap('#jumpBtn'); await page.waitForTimeout(250);
  const jb = await box('#jumpBar');
  ok(jb && jb.r <= w - S + 2 && !hit(jb, dock) && !hit(jb, team), 'TEAM strip opens above the cluster');
  await page.tap('#jumpBtn'); await page.waitForTimeout(200);
} else {
  ok(!(await box('#btnDanger')), 'no DANGER button on phones (it stays in ⚙)');
  ok(dock && (h > w ? dock.l <= 11 && dock.w > w - 30 : dock.r >= w - 12 && dock.w <= w * 0.36), 'phone dock layout unchanged (' + (h > w ? 'full width' : 'right column') + ')');
}
const cs = await corners(), inView = (p) => p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h;
ok(cs.every(inView), 'all 4 board corners on screen (8x8) ' + cs.map((p) => p.x.toFixed(0) + ',' + p.y.toFixed(0)).join(' '));
await page.screenshot({ path: `${SCRATCH}/wide-${tag}-battle.png` });
// Back from the shoulder view the board is framed the same as at the start (fov used to still be easing).
const d1 = await ev(() => Math.hypot(...window.__capsule.cam.pos));
await ev(() => window.__capsule.cycleCam()); await page.waitForTimeout(1200); await ev(() => window.__capsule.cycleCam()); await page.waitForTimeout(600); await ev(() => window.__capsule.cycleCam()); await page.waitForTimeout(1500);
const d2 = await ev(() => Math.hypot(...window.__capsule.cam.pos));
ok(Math.abs(d1 - d2) / d1 < 0.04, 'tactical framing after CAM round trip matches the start (' + d1.toFixed(1) + ' vs ' + d2.toFixed(1) + ')');
await ev(() => window.__capsule.quit()); await page.waitForTimeout(1200);
if (wide) {
  await fight('azurea');
  const c12 = await corners();
  ok(c12.every(inView), 'all 4 board corners on screen (12x12 Azurea) ' + c12.map((p) => p.x.toFixed(0) + ',' + p.y.toFixed(0)).join(' '));
  await page.screenshot({ path: `${SCRATCH}/wide-${tag}-azurea.png` });
  await ev(() => window.__capsule.quit()); await page.waitForTimeout(1200);
  await page.tap('#btnCommander'); await page.waitForTimeout(500);
  const cards = await ev(() => [...document.querySelectorAll('#cmOv .cmCard')].map((c) => Math.round(c.getBoundingClientRect().left)));
  ok(new Set(cards).size === 2, 'Commander cards in 2 columns');
  const sh = await box('#cmOv .sheet'); ok(sh.w <= 962 && Math.abs((sh.l + sh.r) / 2 - w / 2) < 3, 'Commander sheet capped and centred (' + Math.round(sh.w) + ' px)');
  await ev(() => document.querySelector('#cmOv .pfX').click()); await page.waitForTimeout(300);
}
// Hub
await page.tap('#btnExplore'); await page.waitForTimeout(2000);
const zone = await box('#xZone'), map = await box('#xMap'), squad = await box('#xSquad');
if (wide) {
  ok(zone && zone.l < w * 0.1 && zone.t < h * 0.1, 'hub: zone banner top-left');
  ok(map && map.r > w * 0.9 && map.t < h * 0.1, 'hub: radar top-right');
  ok(squad && squad.l < w * 0.1 && squad.b > h * 0.9, 'hub: squad bottom-left');
  const cam = await box('#xCam'); ok(cam && cam.r > w * 0.85 && cam.b > h * 0.75, 'hub: CAM / MENU bottom-right');
  const cnt = await box('#xCount'); ok(cnt && cnt.l < w * 0.1 && cnt.t < h * 0.2, 'hub: cache counter top-left');
}
ok(await page.isVisible('#xStick'), 'thumbstick shown');
await page.keyboard.down('d'); await page.waitForTimeout(250); await page.keyboard.up('d'); await page.waitForTimeout(400);
ok(await ev(() => getComputedStyle(document.getElementById('xStick')).opacity) === '0', 'walking with the keyboard hides the thumbstick');
await page.touchscreen.tap(w / 2, h / 2); await page.waitForTimeout(250);
await page.waitForTimeout(300); ok(await ev(() => getComputedStyle(document.getElementById('xStick')).opacity) === '1', 'a touch brings it back');
await page.screenshot({ path: `${SCRATCH}/wide-${tag}-hub.png` });
const errs = logs.filter((l) => /error/i.test(l) && !/GL Driver/.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
