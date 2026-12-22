// v2.4 test: Quit Fight button (two taps, back to menu, nothing recorded) and wipeout win/loss screens.
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w,h,tag]=[Number(process.argv[2]||390),Number(process.argv[3]||844),process.argv[4]||'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const vis = (id) => ev((id) => !document.getElementById(id).classList.contains('hidden'), id);
await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
console.log('version:', await page.textContent('#ver'));
ok(!(await vis('btnQuit')), 'no Quit button before a fight');
await page.tap('#btnStart'); await page.waitForTimeout(2600);
await page.tap('#btnMenu'); await page.waitForTimeout(300);
ok(await vis('btnQuit'), 'Quit button in the fight menu');
await page.screenshot({ path: `${SCRATCH}/v24-${tag}-quit.png` });
await page.tap('#btnQuit'); await page.waitForTimeout(200);
ok(await page.textContent('#btnQuit') === 'TAP AGAIN TO QUIT' && await ev(() => window.__capsule.started), 'first tap asks to confirm');
const before = await ev(() => JSON.stringify(window.__capsule.profile.data || JSON.parse(localStorage.getItem('capsule.profile.v1') || '{}')));
await page.tap('#btnQuit'); await page.waitForTimeout(600);
ok(!(await ev(() => window.__capsule.started)) && await vis('menu') && !(await vis('btnQuit')), 'second tap quits to menu');
ok(await page.textContent('#btnStart') === 'START DUEL', 'menu offers a fresh start');
const after = await ev(() => JSON.stringify(window.__capsule.profile.data || JSON.parse(localStorage.getItem('capsule.profile.v1') || '{}')));
ok(before === after, 'quitting records nothing');
await page.waitForTimeout(3000); // confirm timer expiring after quit must not break anything
// wipeout win
await page.tap('#btnStart'); await page.waitForTimeout(2600);
await ev(async () => {
  const { world } = await import('http://game.test/src/models.js');
  const c = window.__capsule, s = c.state, mv = (id, x, z) => { const u = s.units.find(u => u.id === id); u.x = x; u.z = z; c.views.get(id).root.position.copy(world(x, z)); };
  for (const u of s.units) if (u.team === 'enemy' && u.type !== 'symbol' && u.type !== 'ironKnight') { u.alive = false; u.hp = 0; c.views.get(u.id).root.visible = false; }
  mv('player-flameDragon', 3, 3); mv('enemy-ironKnight', 3, 5); s.units.find(u => u.id === 'enemy-ironKnight').hp = 1;
});
await ev(() => window.__capsule.select('player-flameDragon')); await page.waitForTimeout(300);
let p = await ev(() => window.__capsule.screenOf(3, 5, 0.6)); await page.touchscreen.tap(p.x, p.y); await page.waitForTimeout(300);
await page.tap('#btnAttack'); await page.waitForTimeout(3800);
ok(await ev(() => window.__capsule.state.winner) === 'player' && await ev(() => window.__capsule.state.winReason) === 'wipeout', 'last enemy monster down = win');
ok(await page.textContent('#resultTitle') === 'VICTORY' && /Every enemy monster/.test(await page.textContent('#resultText')), 'win screen: ' + await page.textContent('#resultText'));
ok(await ev(() => window.__capsule.state.units.find(u => u.id === 'enemy-symbol').alive), 'enemy Symbol was still standing');
await page.screenshot({ path: `${SCRATCH}/v24-${tag}-wipeout-win.png` });
ok(await page.evaluate(() => document.getElementById('reward').classList.contains('hidden') && !document.getElementById('resultBtns').classList.contains('hidden')), 'no reward pick (cards off, v2.60)');
// wipeout loss: enemy kills our last monster on its turn
await page.tap('#btnAgain'); await page.waitForTimeout(2600);
await ev(async () => {
  const { world } = await import('http://game.test/src/models.js');
  const c = window.__capsule, s = c.state, mv = (id, x, z) => { const u = s.units.find(u => u.id === id); u.x = x; u.z = z; c.views.get(id).root.position.copy(world(x, z)); };
  for (const u of s.units) if (u.team === 'player' && u.type !== 'symbol' && u.type !== 'forestGolem') { u.alive = false; u.hp = 0; c.views.get(u.id).root.visible = false; }
  const g = s.units.find(u => u.id === 'player-forestGolem'); g.hp = 1; mv('player-forestGolem', 4, 4); mv('enemy-flameDragon', 4, 6);
});
await page.tap('#btnEnd'); await page.waitForTimeout(300); if (await page.textContent('#btnEnd') === 'TAP AGAIN TO END TURN') await page.tap('#btnEnd');
for (let i = 0; i < 30 && !(await ev(() => window.__capsule.state.winner)); i++) await page.waitForTimeout(500);
await page.waitForTimeout(2500);
ok(await ev(() => window.__capsule.state.winner) === 'enemy' && await ev(() => window.__capsule.state.winReason) === 'wipeout', 'AI finishes our last monster = loss (' + await ev(() => window.__capsule.state.winReason) + ')');
await page.waitForFunction(() => document.getElementById('resultTitle').textContent === 'DEFEAT', null, { timeout: 5000 }).catch(() => {});
ok(await page.textContent('#resultTitle') === 'DEFEAT', 'defeat screen: ' + await page.textContent('#resultText'));
await page.screenshot({ path: `${SCRATCH}/v24-${tag}-wipeout-lose.png` });
const errs = logs.filter(l => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
