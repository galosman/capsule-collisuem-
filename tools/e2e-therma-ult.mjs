// v2.100: Therma in colour + the close-up of her taking off her glasses. Usage: node tools/e2e-therma-ult.mjs W H tag   (URL env = live, without a query)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'); fs.mkdirSync(SCRATCH, { recursive: true });
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const base = process.env.URL || 'http://game.test/index.html', browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 900, deviceScaleFactor: 2 });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
await page.goto(base + '?dev&art=ink', { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsuleReady && window.__capsule, null, { timeout: 60000 });
const ev = (f, a) => page.evaluate(f, a), until = (f, a, ms = 30000) => page.waitForFunction(f, a, { timeout: ms }).then(() => true, () => false);
const shoot = (n) => page.screenshot({ path: `${SCRATCH}/therma-${tag}-${n}.png` });
ok(await ev(async () => { const i = new Image(); i.src = 'assets/sprites/therma.png'; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let col = 0, all = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 200) { all++; if (Math.max(d[k], d[k + 1], d[k + 2]) - Math.min(d[k], d[k + 1], d[k + 2]) > 24) col++; } return col / all > 0.6; }), 'her drawing is in colour');
await ev(() => { const c = window.__capsule; c.settings.map = 'classic'; c.settings.chatter = false; c.settings.devUlt = false; c.profile.setCommander('therma'); document.querySelector('#btnStart').click(); });
await until(() => !window.__capsule.busy && window.__capsule.state.turn === 'player' && window.__capsule.started, null, 60000);
await until(() => window.__capsule.spriteLoadsLeft() === 0, null, 40000); await page.waitForTimeout(1200); await shoot('board');
// slow this one down so every shot can be photographed on a slow test machine
const ult = (effect) => ev((e) => { const c = window.__capsule, s = c.state, me = s.units.find((u) => u.team === 'player' && u.cmd), foe = s.units.find((u) => u.team === 'enemy' && !u.cmd && u.alive); s.ult.player.used = false; s.ult.player.meter = 9999; c.refresh(); const at = e === 'hype' ? me : foe; c.useUlt({ x: at.x, z: at.z, effect: e }); }, effect);
const idle = () => until(() => !window.__capsule.busy && !window.__capsule.glasses.info.active, null, 60000);
await ev(() => { window.__capsule.glasses.info.slow = 4; }); await ult('calm');
ok(await until(() => window.__capsule.glasses.info.active), 'the ULT opens the close-up'); await until(() => window.__capsule.glasses.info.shot === 0); await page.waitForTimeout(250); await shoot('1');
await until(() => window.__capsule.glasses.info.shot === 1); await page.waitForTimeout(250); await shoot('2'); await until(() => window.__capsule.glasses.info.shot === 2); await page.waitForTimeout(900); await shoot('3');
await until(() => !window.__capsule.glasses.info.active); ok(await ev(() => window.__capsule.glasses.info.seen.join() === '0,1,2' && !window.__capsule.glasses.info.skipped), 'glasses on, off, eyes lit');
ok(await ev(() => getComputedStyle(document.getElementById('glOv')).display === 'none' && !document.getElementById('cutIn').classList.contains('show')), 'it closes and the usual cut-in does not play on top');
await page.waitForTimeout(300); await shoot('after'); await idle();
ok(await ev(() => window.__capsule.state.units.some((u) => u.team === 'enemy' && u.calm)) || await ev(() => window.__capsule.state.ult.player.used || window.__capsule.state.ult.player.meter < 9999), 'the ULT itself still lands');
// recolour + skip
await ev(async () => { window.__capsule.profile.setSkin('therma', true); const { SKINS } = await import('./src/skins.js'); await window.__capsule.glasses.prefetch(SKINS.therma); }); await ult('hype');
ok(await until(() => window.__capsule.glasses.info.active && document.querySelector('#glOv canvas')), 'the Plum Suit shows in the close-up too'); await page.waitForTimeout(150); await shoot('plum');
await page.mouse.click(w / 2, h / 2); ok(await until(() => !window.__capsule.glasses.info.active, null, 3000), 'a tap skips it'); await idle();
await ev(() => document.querySelector('#setJuice').click()); const n = await ev(() => window.__capsule.glasses.info.played); await ult('calm'); await page.waitForTimeout(1500); ok(await ev((k) => window.__capsule.glasses.info.played === k, n), 'Impact effects off = no close-up'); await idle();
const bad = logs.filter((l) => /pageerror|\[error\]|WebGL|shader/i.test(l) && !/404|Failed to load resource|GPU stall|ReadPixels/i.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | '));
await browser.close();
