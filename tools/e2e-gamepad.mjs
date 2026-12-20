// v2.35 test (e2e-gamepad): Xbox / standard gamepad support with a fake pad (navigator.getGamepads stub).
// No pad = no polling; pad input switches on pad mode (glyphs, focus ring); menu nav + A starts a fight; battle
// cursor, LB/RB, A move (path preview, A again), B undo, X aim snaps to gold, LT danger, RT camera, ☰ twice ends
// the turn, ⧉ pause menu + B back; aim bar fired with A; a real tap returns to touch; hub walk / RT / ☰.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(); const logs = []; watch(page, logs, { pathPreview: true });
await page.addInitScript(() => {
  const pad = window.__pad = { buttons: new Array(17).fill(0), axes: [0, 0, 0, 0], calls: 0, on: false };
  navigator.getGamepads = () => { pad.calls++; return pad.on ? [{ id: 'Fake Xbox', index: 0, connected: true, mapping: 'standard', axes: pad.axes.slice(), buttons: pad.buttons.map((v) => ({ pressed: v > 0.5, value: v })) }] : [null]; };
  window.__connect = () => { pad.on = true; const e = new Event('gamepadconnected'); e.gamepad = navigator.getGamepads()[0]; dispatchEvent(e); };
});
if (process.env.URL) { await page.goto(process.env.URL, { waitUntil: 'load' }); } else { await installRoutes(page, ROOT); await page.goto('http://game.test/index.html', { waitUntil: 'load' }); }
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const press = async (b, hold = 220) => { await ev((i) => { window.__pad.buttons[i] = 1; }, B[b]); await page.waitForTimeout(hold); await ev((i) => { window.__pad.buttons[i] = 0; }, B[b]); await page.waitForTimeout(110); };
const stick = async (x, y, ms, i = 0) => { await ev(([x, y, i]) => { window.__pad.axes[i] = x; window.__pad.axes[i + 1] = y; }, [x, y, i]); await page.waitForTimeout(ms); await ev((i) => { window.__pad.axes[i] = 0; window.__pad.axes[i + 1] = 0; }, i); await page.waitForTimeout(80); };
const G = () => ev(() => window.__capsule.gp());
await page.waitForFunction(() => window.__capsuleReady); await page.waitForTimeout(1000);
ok(await ev(() => window.__pad.calls) === 0, 'no pad: navigator.getGamepads never polled');
ok(!(await ev(() => document.body.classList.contains('gp'))), 'no pad: touch mode');
// drift inside the deadzone does nothing
await ev(() => window.__connect()); await ev(() => { window.__pad.axes[0] = 0.15; window.__pad.axes[1] = -0.12; }); await page.waitForTimeout(300); await ev(() => { window.__pad.axes[0] = 0; window.__pad.axes[1] = 0; });
ok(!(await G()).on, 'stick drift under the 0.22 deadzone is ignored');
await press('DOWN');
let g = await G();
ok(g.on && await ev(() => document.body.classList.contains('gp')), 'pad input switches on pad mode');
ok(!!g.focus && await ev(() => !!document.querySelector('#menu .gpF')), 'menu has a focus ring: ' + g.focus);
// walk the focus to START DUEL and press A
for (let i = 0; i < 30 && (await G()).focus !== 'btnStart'; i++) await press('UP');
for (let i = 0; i < 30 && (await G()).focus !== 'btnStart'; i++) await press('DOWN');
ok((await G()).focus === 'btnStart', 'd-pad reaches START DUEL');
await page.screenshot({ path: `${SCRATCH}/gp-${tag}-menu.png` });
await press('A'); await page.waitForTimeout(3500);
if (await ev(() => !document.getElementById('pfOv').classList.contains('hidden'))) { await press('A'); await page.waitForTimeout(2500); }
ok(await ev(() => window.__capsule.started && window.__capsule.state.turn === 'player'), 'A started the fight');
await stick(0.1, 0, 100); await press('RB'); await page.waitForTimeout(500);
g = await G();
const sel0 = await ev(() => window.__capsule.selected);
ok(!!sel0 && g.cur.vis, 'RB selects a monster, cursor shown ' + sel0);
ok(await ev(() => { const u = window.__capsule.state.units.find((v) => v.id === window.__capsule.selected); const g = window.__capsule.gp(); return u.x === g.cur.x && u.z === g.cur.z; }), 'cursor jumps onto the selected monster');
await press('RB'); const sel1 = await ev(() => window.__capsule.selected); ok(sel1 && sel1 !== sel0, 'RB cycles to the next monster ' + sel1);
await press('LB'); ok(await ev(() => window.__capsule.selected) === sel0, 'LB cycles back');
ok(await ev(() => document.getElementById('btnAbility').dataset.gp === 'X' && document.getElementById('btnEnd').dataset.gp === '☰'), 'buttons carry Xbox glyphs');
ok(/Ⓐ/.test(await ev(() => document.getElementById('hint').textContent)), 'hint shows pad buttons');
await page.screenshot({ path: `${SCRATCH}/gp-${tag}-battle.png` });
// move: step the cursor onto a blue tile, A previews, A again moves, B (after deselect) undoes
for (let i = 0; i < 6 && !(await ev(() => window.__capsule.overlayModes().some(([, m]) => m === 'move'))); i++) await press('RB');
const sel = await ev(() => window.__capsule.selected);
const before = await ev(() => { const u = window.__capsule.state.units.find((v) => v.id === window.__capsule.selected); return { x: u.x, z: u.z, ap: window.__capsule.state.ap }; });
let moved = false;
for (const d of ['UP', 'RIGHT', 'LEFT', 'DOWN', 'UP', 'RIGHT']) {
  await press(d);
  const blue = await ev(() => { const g = window.__capsule.gp(); return window.__capsule.overlayModes().some(([k, m]) => k === g.cur.x + ',' + g.cur.z && (m === 'move' || m === 'special')); });
  if (blue) { await press('A'); ok(!!(await G()).pend, 'A on a blue tile previews the path'); await press('A'); await page.waitForTimeout(1500); moved = true; break; }
  await press(({ UP: 'DOWN', DOWN: 'UP', LEFT: 'RIGHT', RIGHT: 'LEFT' })[d]);
}
const after = await ev(() => { const u = window.__capsule.state.units.find((v) => v.id === window.__capsule.selected); return { x: u.x, z: u.z, ap: window.__capsule.state.ap }; });
ok(moved && (after.x !== before.x || after.z !== before.z), `A again moves (${before.x},${before.z}) -> (${after.x},${after.z})`);
await press('B'); await press('B'); await page.waitForTimeout(600);
const und = await ev((id) => { const u = window.__capsule.state.units.find((v) => v.id === id); return { x: u.x, z: u.z, ap: window.__capsule.state.ap }; }, sel);
ok(und.x === before.x && und.z === before.z && und.ap === before.ap, 'B deselects, B again undoes the move');
// X: aim snaps onto a gold tile
let aimed = false;
for (let i = 0; i < 6 && !aimed; i++) {
  await press('RB');
  if (await ev(() => !document.getElementById('btnAbility').classList.contains('hidden') && !document.getElementById('btnAbility').disabled)) {
    await press('X'); await page.waitForTimeout(150);
    g = await G();
    aimed = !!g.aim;
    if (aimed) ok(await ev(() => { const g = window.__capsule.gp(); return window.__capsule.overlayModes().some(([k, m]) => k === g.cur.x + ',' + g.cur.z && (m === 'ability' || m === 'abilityPick')); }), 'X aims and the cursor snaps onto a gold tile');
  }
}
ok(aimed, 'found a monster with a usable ability');
await page.screenshot({ path: `${SCRATCH}/gp-${tag}-aim.png` });
await press('B'); ok(!(await G()).aim, 'B cancels the aim');
const d0 = (await G()).danger; await press('LT'); ok((await G()).danger !== d0, 'LT toggles the danger zone'); await press('LT');
const c0 = await ev(() => window.__capsule.cam.mode); await press('RT'); await page.waitForTimeout(400); ok(await ev(() => window.__capsule.cam.mode) !== c0, 'RT cycles the camera');
await stick(0.9, 0, 400, 2); ok(true, 'right stick looks around (no error)');
await press('RT'); await page.waitForTimeout(600);
await stick(0.9, 0, 400, 2);
await press('VIEW'); await page.waitForTimeout(300);
const vw = await ev(() => ({ menu: !document.getElementById('menu').classList.contains('hidden'), card: !document.getElementById('pfOv').classList.contains('hidden') }));
ok(vw.menu || vw.card, '⧉ opens info or the pause menu');
if (vw.card) {   // v2.37.1: the right stick / d-pad scroll a long card
  const top = () => ev(() => { let m = 0; for (const e of document.querySelectorAll('#pfOv, #pfOv *')) m = Math.max(m, e.scrollTop); return m; });
  const t0 = await top(); await stick(0, 1, 700, 2); await press('DOWN'); await page.waitForTimeout(500);
  const t1 = await top(); const can = await ev(() => [...document.querySelectorAll('#pfOv, #pfOv *')].some((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)));
  ok(!can || t1 > t0, 'pad scrolls the monster card (' + t0 + ' -> ' + t1 + (can ? '' : ', card fits') + ')');
}
await press('B'); await page.waitForTimeout(300);
ok(await ev(() => document.getElementById('menu').classList.contains('hidden') && document.getElementById('pfOv').classList.contains('hidden')), 'B closes it again');
// timing prompt: the aim bar is fired with A
const r = await ev(async () => { const t = await import('./src/timing.js'); const p = t.aimBar({ green: [0, 1], gold: [0.47, 0.53] }, ''); setTimeout(() => { window.__pad.buttons[0] = 1; setTimeout(() => { window.__pad.buttons[0] = 0; }, 500); }, 150); return p; });
ok(r === 'green' || r === 'gold', 'A fires the timing bar: ' + r);
await page.waitForTimeout(1000);
// Duck Shoot with a pad: bigger slower targets + aim assist; just pressing A as targets appear should score
const duck = await ev(async () => {
  const t = await import('./src/timing.js'); const plan = { n: 5, life: 500, gap: 260, size: 36, drift: 120 };
  const iv = setInterval(() => { window.__pad.buttons[0] = window.__pad.buttons[0] ? 0 : 1; }, 160);
  const size = new Promise((r) => setTimeout(() => { const e = document.querySelector('#tmOv .tg'); r(e ? parseFloat(e.style.getPropertyValue('--s')) : 0); }, 120));
  const res = await t.duckShoot(plan, (hits, n, strays) => hits - strays >= n ? 'gold' : (hits - strays) / n >= 0.75 ? 'green' : 'miss');
  clearInterval(iv); window.__pad.buttons[0] = 0; return { res, size: await size };
});
ok(duck.size > 45, 'pad mode: duck targets are bigger (' + Math.round(duck.size) + ' px for a 36 px plan)');
ok(duck.res !== 'miss', 'pad mode: aim assist lands Duck Shoot hits: ' + duck.res);
await page.waitForTimeout(1200);
// ☰ twice ends the turn
await press('MENU'); ok(/AGAIN|ENEMY/.test(await ev(() => document.getElementById('btnEnd').textContent + document.getElementById('turnBadge').textContent)), '☰ asks to confirm');
await press('MENU'); await page.waitForTimeout(400);
ok(await ev(() => window.__capsule.state.turn === 'enemy' || window.__capsule.busy), '☰ again ends the turn');
// a real tap hands back to touch
await page.touchscreen.tap(Math.round(w / 2), Math.round(h / 2)); await page.waitForTimeout(200);
ok(!(await G()).on && !(await ev(() => document.body.classList.contains('gp'))), 'a tap switches back to touch mode');
await page.waitForFunction(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, null, { timeout: 60000 });
// hub: quit to the menu, open Explore, walk with the stick
await ev(() => window.__capsule.quit()); await page.waitForTimeout(800);
await ev(() => document.getElementById('btnExplore').click()); await page.waitForTimeout(2500);
const ex = () => ev(() => { const e = window.__capsule.explore(); return { active: e.active, x: e.me.x, z: e.me.z, pov: e.pov, scene: e.scene }; });
for (let i = 0; i < 12 && (await ex()).scene; i++) await press('B');
const p0 = await ex(); ok(p0.active, 'hub open');
await stick(0, -1, 700); await stick(1, 0, 500);
const p1 = await ex(); ok(Math.hypot(p1.x - p0.x, p1.z - p0.z) > 0.8, `left stick walks (${p0.x.toFixed(1)},${p0.z.toFixed(1)}) -> (${p1.x.toFixed(1)},${p1.z.toFixed(1)})`);
ok(await ev(() => getComputedStyle(document.getElementById('xStick')).display === 'none'), 'virtual stick hidden in pad mode');
await press('RT'); await page.waitForTimeout(400); ok((await ex()).pov !== p1.pov, 'RT switches the hub camera');
await stick(0.8, 0, 300, 2);
await page.screenshot({ path: `${SCRATCH}/gp-${tag}-hub.png` });
await press('RT'); await page.waitForTimeout(300);
await press('MENU'); await page.waitForTimeout(800); ok(!(await ex()).active && await ev(() => !document.getElementById('menu').classList.contains('hidden')), '☰ leaves the hub for the menu');
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
