// v2.83 Story travel map. Usage: node tools/e2e-travel.mjs 390 844 portrait   (URL env var for the live site, no query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL = process.env.URL || 'http://game.test/index.html';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch();
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function start(query, seed) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
  const page = await ctx.newPage(), logs = []; watch(page, logs, { newGame: !!seed });
  if (!process.env.URL) await installRoutes(page, ROOT);
  if (seed) await page.addInitScript((s) => { for (const [k, v] of Object.entries(s)) if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, seed);
  await page.goto(URL + query, { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsuleReady, null, { timeout: 90000 }); await page.waitForTimeout(600);
  const ev = (f, a) => page.evaluate(f, a);
  const pin = async (id) => { await page.waitForFunction(() => !window.__capsule.travel.gliding); const p = await ev((i) => window.__capsule.travel.at(i), id); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(200); await page.waitForFunction(() => !window.__capsule.travel.gliding); };
  page.setDefaultTimeout(8000);
  const shot = (n) => page.screenshot({ path: `${SCRATCH}/travel-${tag}-${n}.png` });
  const openMap = () => ev(() => window.__capsule.travel.isOpen());
  const where = () => ev(() => { const e = window.__capsule.explore(); return { on: e.active, zone: e.zone && e.zone.id, m: e.mission && e.mission.id }; });
  const quiet = async () => { for (let i = 0; i < 8; i++) { await ev(() => { const e = window.__capsule.explore(); if (e.scene) e.skipScene(); }); await page.waitForTimeout(250); } };
  return { ctx, page, logs, ev, pin, shot, openMap, where, quiet };
}
const clean = (t, name) => { const errs = t.logs.filter((l) => /error/i.test(l)); ok(!errs.length, name + ': no console errors ' + errs.slice(0, 3).join(' | ')); };

{ // a regular player, fresh save
  const t = await start(''), { page, ev } = t;
  console.log('version', await ev(() => window.__capsule.version));
  await page.tap('#segMode button[data-v=story]'); await page.waitForTimeout(300);
  ok((await ev(() => document.querySelectorAll('#storyBar [data-z]').length)) === 4, 'four places on the small map'); await t.shot('menu');
  await page.tap('#storyBar'); await page.waitForTimeout(900); ok(await t.openMap(), 'the map opens'); await t.shot('open');
  ok(!(await ev(() => /market|south|storm|factory|azurea/i.test(document.getElementById('atOv').textContent))), 'no tester or secret places');
  await t.pin('khemet'); ok(await ev(() => window.__capsule.travel.sel === 'khemet' && document.getElementById('atGo').disabled), 'Khemet is locked: ' + await page.textContent('#atCard p')); await t.shot('locked');
  ok(await ev(() => window.__capsule.explore().save.where) === 'ashford', 'a locked pick does not move you');
  const x0 = await ev(() => window.__capsule.travel.view.x);
  await page.mouse.move(w * 0.3, h * 0.3); await page.mouse.down(); await page.mouse.move(w * 0.15, h * 0.28, { steps: 5 }); await page.mouse.up();
  const slid = await ev(() => window.__capsule.travel.view.x); ok(w > h ? slid >= x0 : slid > x0, 'sliding works ' + x0.toFixed(3) + ' > ' + slid.toFixed(3));
  await page.tap('#atOut'); await page.waitForTimeout(400); await page.tap('#atOut'); await page.waitForTimeout(500); await t.shot('far');
  await page.tap('#atIn'); await page.waitForTimeout(500);
  await t.pin('ashford'); await page.tap('#atGo'); await page.waitForTimeout(1200);
  ok((await t.where()).zone === 'ashford' && (await t.where()).on && !(await t.openMap()), 'EXPLORE walks into Ashford');
  ok(!(await page.isVisible('#xTravel')), 'no dev map button for players'); clean(t, 'player'); await t.ctx.close();
}
{ // progress: the yard is cleared, Khemet opens
  const t = await start('', { 'capsule.explore.v1': JSON.stringify({ cleared: ['ash-ember', 'ash-tide', 'ash-enforcer'] }) }), { page } = t;
  await page.tap('#segMode button[data-v=story]'); await page.waitForTimeout(300); await page.tap('#storyBar'); await page.waitForTimeout(500);
  await t.pin('khemet'); await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  ok(!(await t.openMap()) && (await page.textContent('#btnStart')).includes('EXPLORE KHEMET'), 'picking an open place sets the start button');
  await page.tap('#btnStart'); await page.waitForTimeout(900); await t.quiet(); const stand = () => t.ev(() => { const e = window.__capsule.explore(), z = e.zone.travel; e.me.x = z.x; e.me.z = z.z + 0.9; });
  await stand(); await page.waitForTimeout(500); ok((await page.textContent('#xAct')).includes('TRAVEL MAP'), 'travel point: ' + await page.textContent('#xAct')); await t.shot('point');
  await page.tap('#xAct'); await page.waitForTimeout(500); ok(await t.openMap() && await t.ev(() => document.getElementById('atGo').disabled), 'it opens the map: ' + await page.textContent('#atGo'));
  await t.pin('therma'); ok(await t.ev(() => document.getElementById('atGo').disabled), 'Therma City still locked');
  await t.pin('ashford'); ok((await t.where()).zone === 'khemet', 'a pick alone does not move you'); await page.tap('#atGo'); await page.waitForTimeout(900); await t.quiet();
  ok((await t.where()).zone === 'ashford' && (await page.textContent('#xAct')).includes('TRAVEL MAP'), 'arrived at the travel point in Ashford'); await t.shot('point2'); clean(t, 'travel points');
  await t.ctx.close();
}
{ // dev: anywhere, at once
  const t = await start('?dev', { 'capsule.explore.v1': JSON.stringify({ where: 'ashford', gold: 77 }) }), { page, ev } = t;
  const real = () => ev(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => !k.startsWith('dev.') && !k.endsWith('.dev') && k !== 'capsule.tester').sort())), before = await real();
  await page.tap('#segMode button[data-v=story]'); await page.waitForTimeout(300); await page.tap('#storyBar'); await page.waitForTimeout(900); await t.shot('dev');
  ok((await ev(() => document.querySelectorAll('#atStage [data-z]').length)) === 12, 'twelve places in dev');
  await t.pin('therma'); await page.waitForTimeout(800); await t.quiet(); ok((await t.where()).zone === 'therma', 'one tap: Therma City'); await t.shot('hub');
  for (const id of ['market', 'south', 'khemet', 'ashford']) { await page.tap('#xTravel'); await page.waitForTimeout(300); await t.pin(id); await page.waitForTimeout(700); await t.quiet(); const p = await t.where(); ok(p.zone === id && p.on, 'from the city: ' + id + ' ' + JSON.stringify(p)); }
  for (const [id, m] of [['aethel', 'kael'], ['docks', 'orphan']]) { await page.tap('#xTravel'); await page.waitForTimeout(300); await t.pin(id); await page.waitForFunction((q) => { const e = window.__capsule.explore(); return e.active && e.mission && e.mission.id === q; }, m, { timeout: 60000 }).catch(() => {}); await t.quiet(); ok((await t.where()).m === m, 'prologue: ' + m); await t.shot(m); }
  await page.tap('#xTravel'); await page.waitForTimeout(300); ok(await ev(() => window.__capsule.travel.sel) === 'docks', 'the map knows you are in the Cellar');
  await t.pin('ashford'); await page.waitForTimeout(700); await t.quiet(); { const p = await t.where(); ok(p.zone === 'ashford' && !p.m, 'out of a prologue into a city ' + JSON.stringify(p)); }
  await ev(() => window.__capsule.explore().exit()); await page.waitForTimeout(400);
  await ev(() => { document.querySelector('#segMode button[data-v=skirmish]').click(); document.getElementById('btnStart').click(); }); await page.waitForTimeout(1500);
  await page.tap('#btnGear'); await ev(() => document.getElementById('setMap').scrollIntoView()); await page.tap('#setMap'); await page.waitForTimeout(400);
  await t.pin('south'); await page.waitForTimeout(900); await t.quiet(); ok((await t.where()).zone === 'south' && !(await page.isVisible('#dock')), 'out of a fight, straight to the South'); await t.shot('from-fight');
  ok(before === await real(), 'the real save is untouched'); clean(t, 'dev'); await t.ctx.close();
}
{ // controller: the stick jumps between places, A goes
  const t = await start('?dev'), { page, ev } = t;
  await ev(() => { const pad = window.__pad = { id: 'x', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [pad]; const e = new Event('gamepadconnected'); e.gamepad = pad; window.dispatchEvent(e); });
  const press = async (i) => { await ev((n) => { window.__pad.buttons[n] = { pressed: true, value: 1 }; }, i); await page.waitForTimeout(170); await ev((n) => { window.__pad.buttons[n] = { pressed: false, value: 0 }; }, i); await page.waitForTimeout(350); };
  await page.tap('#segMode button[data-v=story]'); await page.waitForTimeout(300); await page.tap('#storyBar'); await page.waitForTimeout(400);
  await press(12); const a = await ev(() => window.__capsule.travel.sel); ok(a !== 'ashford', 'pad: up moves from Ashford to ' + a);
  await press(1); ok(!(await t.openMap()), 'pad: B closes');
  await page.tap('#storyBar'); await page.waitForTimeout(400); await press(14); const b = await ev(() => window.__capsule.travel.sel); await press(0); await page.waitForTimeout(900); await t.quiet();
  ok((await t.where()).on && ((await t.where()).zone === b), 'pad: A goes to ' + b);
  await press(6); ok(await t.openMap(), 'pad: LT opens the map in the city'); clean(t, 'pad'); await t.ctx.close();
}
await browser.close();
