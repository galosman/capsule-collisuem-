// v2.159: hold the screen / Space / RT during the enemy turn = 4x, back to normal on release and before a parry prompt.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-rush.mjs 390 844 portrait   URL=https://... (live, no query)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch(), logs = [], ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 }), page = await ctx.newPage();
watch(page, logs, { closeCam: true }); if (!process.env.URL) await installRoutes(page, ROOT);
await page.addInitScript(() => { const pad = { id: 'pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.__pad = pad; let on = false; navigator.getGamepads = () => (on ? [pad] : []); window.__padOn = () => { on = true; const e = new Event('gamepadconnected'); e.gamepad = pad; dispatchEvent(e); };
  if (!localStorage.getItem('capsule.profile.v1')) localStorage.setItem('capsule.profile.v1', JSON.stringify({ team: ['tidewarden', 'flameDragon', 'forestGolem', 'briarbow', 'ironKnight'] })); });
await page.goto(process.env.URL || 'http://game.test/index.html', { waitUntil: 'load' });
const ev = (f, a) => page.evaluate(f, a), until = async (f, ms = 25000, a) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await page.waitForTimeout(50); } return false; };
const calm = () => { const c = window.__capsule; return c.started && c.state.turn === 'player' && !document.getElementById('btnEnd').disabled; }, enemy = () => window.__capsule.state.turn === 'enemy' && !document.querySelector('#banner.show'), rush = () => ev(() => window.__capsule.rush);
await until(() => window.__capsuleReady); await ev(() => document.getElementById('btnStart').click()); await until(calm);
const cdp = await ctx.newCDPSession(page), X = Math.round(w / 2), Y = Math.round(h * 0.45);
const touch = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: X, y: Y }] });
const turn = async () => { await ev(() => { window.__capsule.endTurn(); }); return until(() => window.__capsule.state.turn === 'enemy', 5000); };
await touch('touchStart'); await page.waitForTimeout(350); ok(!(await rush()), 'your own turn: a hold is not speed'); await touch('touchEnd'); await ev(() => document.querySelector('#pfOv:not(.hidden) button')?.click()); await page.waitForTimeout(600);
await turn(); await page.waitForTimeout(300); ok(/hold/.test(await page.textContent('#hint')), 'the hint says it: ' + await page.textContent('#hint'));
await touch('touchStart'); await page.waitForTimeout(420); ok(await rush() === 4 && /4/.test(await page.textContent('#btnSpeed')), 'held: 4x'); await page.screenshot({ path: `${SCRATCH}/rush-${tag}.png` });
await touch('touchEnd'); await page.waitForTimeout(60); ok(!(await rush()) && /1/.test(await page.textContent('#btnSpeed')) && !(await page.isVisible('#pfOv')), 'let go: normal, and no card opened');
ok(await until(calm, 40000), 'the turn ends normally');
await turn(); await page.waitForTimeout(300); await page.keyboard.down(' '); await page.waitForTimeout(150); ok(await rush() === 4, 'Space'); await page.keyboard.up(' '); await page.waitForTimeout(60); ok(!(await rush()), 'Space up'); await until(calm, 40000);
await ev(() => window.__padOn()); await turn(); await ev(() => { window.__pad.buttons[7] = { pressed: true, value: 1 }; }); ok(await until(() => window.__capsule.rush === 4, 3000), 'RT'); const cam = await ev(() => window.__capsule.settings.cam); await ev(() => { window.__pad.buttons[7] = { pressed: false, value: 0 }; }); await page.waitForTimeout(200); ok(!(await rush()) && cam === 'close', 'RT up, the camera did not change'); await until(calm, 40000);
// a parry prompt: the speed drops before it opens
await ev(() => { const C = window.__capsule, s = C.state, m = s.units.find((u) => u.type === 'tidewarden' && u.team === 'player'), f = s.units.find((u) => u.team === 'enemy' && u.type !== 'symbol' && u.alive); m.alive = true; m.hp = m.maxHp; for (let z = 3; z < 5; z++) for (let x = 2; x < 5; x++) s.board[z][x] = 'Plains'; for (const u of s.units) if (u !== m && u !== f && u.x > 1 && u.x < 5 && u.z > 2 && u.z < 5) u.alive = false; m.x = 3; m.z = 4; f.x = 3; f.z = 3; s.turn = 'enemy'; s.ap = 6; window.__ids = [f.id, m.id]; C.refresh(); });
await page.keyboard.down(' '); await page.waitForTimeout(120); const on = await rush(); ev(() => { window.__capsule.playAction({ type: 'attack', attackerId: window.__ids[0], defenderId: window.__ids[1] }); }).catch(() => {}); ok(on === 4 && await until(() => document.querySelector('#tmOv .pr') && !window.__capsule.rush, 5000), 'a parry prompt opens at normal speed'); await page.keyboard.up(' ');
const bad = logs.filter((l) => /pageerror|\[error\]/.test(l) && !/404/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 2).join('|')); await browser.close();
