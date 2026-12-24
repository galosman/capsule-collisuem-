// v2.125 test: mouse + keyboard on a PC (key table, badges, list, right click, hover) and the graphics quality option.
// node tools/e2e-pc.mjs W H tag [MOBILE=1 = a phone: no PC pieces shown] (URL env without a query for live)
import path from 'path'; import fs from 'fs'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 1280), Number(process.argv[3] || 720), process.argv[4] || 'pc'], MOBILE = !!process.env.MOBILE; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: MOBILE ? 3 : 1, hasTouch: MOBILE, isMobile: MOBILE });
const page = await ctx.newPage(), logs = []; watch(page, logs, { pathPreview: true, closeCam: true });
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms), key = async (k, ms = 250) => { await page.keyboard.press(k); await wait(ms); };
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const idle = () => page.waitForFunction(() => !window.__capsule.busy, null, { timeout: 60000 });
await page.goto(process.env.URL || 'http://game.test/'); await page.waitForFunction(() => window.__capsuleReady); await wait(800);
const shot = (n) => page.screenshot({ path: SCRATCH + '/pc-' + tag + '-' + n + '.png' });
const Q = () => ev(() => { const q = window.__capsule.quality(); return { mode: q.mode, level: q.level, ratio: q.ratio, shadow: q.shadow }; });
const vis = (s) => page.locator(s).isVisible();

ok((await Q()).mode === 'auto', 'quality starts on AUTO');
ok(await vis('#btnKeys') === !MOBILE, 'menu: controls button only with a mouse');
await page.locator('#segQual [data-v=low]').scrollIntoViewIfNeeded(); await shot('menu');
await page.locator('#segQual [data-v=low]').click(); await wait(300); let q = await Q();
ok(q.mode === 'low' && Math.abs(q.ratio - (MOBILE ? 1.2 : 0.6)) < 0.01 && !q.shadow, 'LOW: ' + JSON.stringify(q));
await ev(() => document.getElementById('btnStart').click()); await wait(1500);
ok(await ev(() => window.__capsule.started), 'fight started'); await shot('low');
await page.click('#btnGear'); await wait(250); ok(await vis('#setKeys') === !MOBILE, '⚙ controls row only with a mouse');
await page.locator('#setQual').scrollIntoViewIfNeeded(); await shot('gear');
await page.click('#setQual'); await wait(200); ok((await Q()).mode === 'auto', '⚙ button cycles on to AUTO'); await page.click('#setQual'); await wait(400);
q = await Q(); ok(q.mode === 'high' ? q.level === 0 && q.shadow && q.ratio === (MOBILE ? 2 : 1) : false, 'HIGH = the full picture ' + JSON.stringify(q));
ok(await ev(() => JSON.parse(localStorage.getItem('capsule.settings.v2')).quality) === 'high', 'saved');
await page.click('#btnGear'); await wait(200); await shot('high');
if (!MOBILE) {
  ok(!(await ev(() => document.body.classList.contains('keys'))), 'no key badges before a key is used');
  await key('h'); ok(await vis('#kcOv'), 'H opens the list'); await shot('list'); await key('Escape'); ok(!(await vis('#kcOv')) && !(await ev(() => document.getElementById('menu').checkVisibility())), 'Esc closes only the list');
  await ev(() => window.__capsule.quality().set('low'));   // the software renderer here is slow
  const S = () => ev(() => { const c = window.__capsule, u = c.state.units.find((x) => x.id === c.selected); return { sel: c.selected, u: u && { x: u.x, z: u.z }, ap: c.state.ap, turn: c.state.turnNumber, side: c.state.turn, pend: c.polish().pend, aim: c.aiming, t: c.cam.target, cam: c.cam.mode, ult: c.gp().ultMode }; });
  await key('Tab'); let s = await S(); const first = s.sel; ok(!!first, 'Tab picks a character'); await key('Tab'); ok((await S()).sel !== first, 'Tab again: the next'); await key('Shift+Tab'); ok((await S()).sel === first, 'Shift + Tab: back');
  await key('1'); ok(!!(await S()).sel, '1 picks the first one'); await shot('badges');
  ok(await ev(() => document.body.classList.contains('keys') && document.getElementById('btnEnd').dataset.key === 'N'), 'buttons show their keys');
  await wait(1200); const t0 = (await S()).t; await page.keyboard.down('d'); await wait(500); await page.keyboard.up('d'); const t1 = (await S()).t; ok(Math.hypot(t1[0] - t0[0], t1[2] - t0[2]) > 0.2, 'D slides the camera'); ok((await ev(() => window.__capsule.pc().held)).length === 0, 'letting go stops it');
  // a blue tile: click = path, Space = walk, Z = undo
  let done = false;
  for (let i = 1; i < 7 && !done; i++) {
    await key('' + i, 900); s = await S();
    const tiles = await ev(() => window.__capsule.overlayModes().filter(([, m]) => m === 'move').map(([k]) => { const [x, z] = k.split(',').map(Number); return { x, z }; }));
    for (const t of tiles.slice(0, 5)) {
      const p = await ev(([x, z]) => window.__capsule.screenOf(x, z, 0.1), [t.x, t.z]);
      if (!(await ev(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', [p.x, p.y]))) continue;
      await page.mouse.move(p.x, p.y); await wait(250);
      if (!done) { ok(await ev(() => window.__capsule.pc().hover), 'the tile under the mouse lights up'); }
      await page.mouse.click(p.x, p.y); await wait(300); if (!(await S()).pend) { await key('' + i, 600); continue; }
      ok(true, 'click shows the path'); await shot('path');
      await page.mouse.click(p.x, p.y, { button: 'right' }); await wait(250); ok(!(await S()).pend && (await S()).sel === s.sel, 'right click takes it back, still picked');
      await wait(900); const p2 = await ev(([x, z]) => window.__capsule.screenOf(x, z, 0.1), [t.x, t.z]); await page.mouse.click(p2.x, p2.y); await wait(300);
      await key('Space', 300); await idle(); const n = await S(); ok(n.ap < s.ap, 'Space walks there: AP ' + s.ap + ' to ' + n.ap);
      await key('z', 500); ok((await S()).ap === s.ap, 'Z undoes it'); done = true; break;
    }
  }
  ok(done, 'found a tile to walk to');
  await key('c'); ok((await S()).cam === 'tac', 'C changes the camera'); await key('c'); await key('c');
  await key('x'); ok(await ev(() => window.__capsule.settings.danger), 'X danger zone'); await key('x');
  await key('t'); ok(await vis('#jumpBar'), 'T team list'); await key('Escape'); ok(!(await vis('#jumpBar')), 'Esc closes it');
  await key('l'); ok(await vis('#logOv'), 'L battle log'); await key('Escape'); ok(!(await vis('#logOv')), 'Esc closes it');
  for (let i = 0; i < 5; i++) if (!(await ev(() => document.getElementById('menu').checkVisibility()))) await key('Escape'); ok(await vis('#menu'), 'Esc with nothing open: the menu'); await key('Escape', 400); ok(!(await vis('#menu')), 'Esc again: back to the fight');
  // ULT panel
  await ev(() => { const c = window.__capsule; c.state.ult.player.meter = 999; c.state.ult.player.cd = 0; c.refresh(); }); await key('r', 500); ok(await ev(() => window.__capsule.cu().isOpen()), 'R opens the ULT'); await key('Escape', 400); ok(!(await ev(() => window.__capsule.cu().isOpen())), 'Esc puts it away');
  // aim bar with Space
  const id = await ev(() => window.__capsule.state.units.find((u) => u.team === 'player' && u.alive && !u.cmd).id);
  await page.focus('#btnEnd'); const before = (await S()).turn; await key('Space'); await key('Enter'); ok((await S()).turn === before && (await S()).side === 'player' && !/AGAIN/.test(await page.textContent('#btnEnd')), 'Space and Enter never press a button by accident');
  await key('n'); ok(/CLICK AGAIN/.test(await page.textContent('#btnEnd')) || (await S()).side === 'enemy', 'N asks once more'); await key('n', 600); ok(await ev((b) => window.__capsule.state.turn === 'enemy' || window.__capsule.state.turnNumber > b, before), 'N again ends the turn');
}
const errs = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/Failed to load resource|ERR_/.test(l)); ok(!errs.length, 'no errors ' + errs.slice(0, 3).join(' | '));
await browser.close();
