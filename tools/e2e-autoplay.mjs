// v2.113 test: dev auto play. The computer plays your side; on / off at any moment (your turn, the enemy's, mid action).
// Usage: node tools/e2e-autoplay.mjs W H tag   (URL env = the live site, without a query; QUICK=1 = without the full fight, STORY=1 = also a wild fight)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const base = process.env.URL || 'http://game.test/index.html';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +process.env.DSF || 1, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(); const logs = []; watch(page, logs, { closeCam: true });
if (!process.env.URL) await installRoutes(page, ROOT);
page.on('response', (r) => { if (r.status() >= 400 && !/assets\/(cutscenes|audio)\//.test(r.url())) logs.push('[pageerror] ' + r.status() + ' ' + r.url()); });   // a missing cutscene or recording is normal
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(150); } return false; };
const click = (s) => ev((q) => document.querySelector(q).click(), s), shot = (n) => page.screenshot({ path: `${SCRATCH}/auto-${tag}-${n}.png` });
const go = async (q = '') => { await page.goto(base + q, { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsuleReady && window.__capsule, null, { timeout: 90000 }); await wait(700); };
const fightOn = () => until(() => window.__capsule.started && !window.__capsule.state.winner);
const sum = () => ev(() => { const s = window.__capsule.state; return s.turnNumber + '|' + s.turn + '|' + s.ap + '|' + s.units.map((u) => u.x + ',' + u.z + ',' + u.hp).join(';'); });

await go(); ok(!(await page.locator('#btnAuto').count()) && !(await page.locator('#setAuto').count()), 'a regular player has no auto play');
await go('?dev'); ok(!(await page.isVisible('#btnAuto')), 'hidden in the menu');
await click('#segMode button[data-v=skirmish]'); await click('#btnStart'); await fightOn(); await wait(2500);
ok(await page.isVisible('#btnAuto'), 'AUTO shows in a fight');
const overlap = await ev(() => { const r = (q) => { const e = document.querySelector(q); return e && e.checkVisibility() ? e.getBoundingClientRect() : null; }, a = r('#btnAuto'), z = (e) => parseFloat(getComputedStyle(e).zoom) || 1;
  return ['#jumpBtn', '#btnDanger', '#ultBtn', '#dock', '#card', '#topbar', '#rivalChip', '#hint'].filter((q) => { const b = r(q); return b && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1; }).concat(a.right > innerWidth || a.top < 0 ? ['screen'] : []); });
ok(!overlap.length, 'the button covers nothing ' + overlap); await shot('off');
const s0 = await sum(); await wait(1500); ok(s0 === await sum(), 'off: nothing moves by itself');

await page.tap('#btnAuto'); ok(await ev(() => window.__capsule.auto().on), 'tap: on');
ok(await until((q) => { const s = window.__capsule.state; return s.turnNumber + '|' + s.turn + '|' + s.ap + '|' + s.units.map((u) => u.x + ',' + u.z + ',' + u.hp).join(';') !== q; }, s0), 'the computer acts for you'); await shot('on');
await page.tap('#btnAuto');   // hop in, in the middle of an action
ok(await until(() => { const c = window.__capsule; return !c.auto().on && !c.auto().running && !c.busy && c.state.turn === 'player'; }), 'hop in mid turn: your turn, ' + await ev(() => window.__capsule.state.ap) + ' AP left');
const s1 = await sum(); await wait(700); ok(s1 === await sum(), 'and it stays yours');
const mine = await ev(() => { const c = window.__capsule, u = c.state.units.find((q) => q.alive && q.team === 'player'); c.select(u.id); return c.selected === u.id; }); ok(mine, 'you can pick your own piece');

await ev(() => window.__capsule.endTurn()); ok(await until(() => window.__capsule.state.turn === 'enemy' || window.__capsule.state.turnNumber > 1), 'enemy turn');
await ev(() => window.__capsule.auto().set(true)); ok(await until(() => window.__capsule.auto().running && window.__capsule.state.turn === 'player', null, 120000), 'switched on during the enemy turn: plays your next turn');
await click('#btnMenu'); await wait(6000); const s2 = await sum(); await wait(2500); ok(s2 === await sum(), 'the pause menu pauses it'); ok(!(await page.isVisible('#btnAuto')), 'button hidden while paused');
await ev(() => { const b = [...document.querySelectorAll('#menu button')].find((q) => /RESUME/.test(q.textContent) && q.offsetParent); b.click(); });
ok(await until((q) => { const s = window.__capsule.state; return s.turnNumber + '|' + s.turn + '|' + s.ap + '|' + s.units.map((u) => u.x + ',' + u.z + ',' + u.hp).join(';') !== q; }, s2), 'resume: goes on');
await click('#btnGear'); await wait(200); ok((await page.textContent('#setAuto')) === 'ON', '⚙ row says ON'); await shot('gear'); await click('#btnGear');
await page.keyboard.press('p'); ok(!(await ev(() => window.__capsule.auto().on)), 'key P: off'); await page.keyboard.press('p'); ok(await ev(() => window.__capsule.auto().on), 'key P: on');

if (!process.env.QUICK) {
/* DEV ULT always ready must not loop, and the fight plays itself to the end */
await ev(() => { window.__capsule.settings.devUlt = true; window.__capsule.refresh(); });
let last = '', at = Date.now(), most = 0; const t0 = Date.now();
while (Date.now() - t0 < 900000 && !(await ev(() => !!window.__capsule.state.winner))) {
  await wait(500); const n = await ev(() => window.__capsule.state.turnNumber + window.__capsule.state.turn); if (n !== last) { last = n; at = Date.now(); } most = Math.max(most, Date.now() - at);
}
ok(await until(() => !document.getElementById('result').classList.contains('hidden'), null, 20000), 'the fight ends by itself: ' + await page.textContent('#resultTitle') + ', ' + last + ', longest turn ' + Math.round(most / 1000) + ' s'); await shot('end');
await wait(500); await click('#btnAgain'); await fightOn(); ok(await until(() => window.__capsule.auto().running), 'still on in the next fight');
}
await ev(() => window.__capsule.quit()); await wait(1200); ok(!(await page.isVisible('#btnAuto')) && !(await ev(() => window.__capsule.auto().running && window.__capsule.started)), 'quit: gone');
if (process.env.STORY) {   // a wild pack in Ashford, played by the computer
  await click('#segMode button[data-v=story]'); await wait(200); await ev(() => window.__capsule.explore().save.setWhere('ashford')); await click('#btnStart'); await until(() => window.__capsule.explore().active);
  const skip = async () => { await wait(400); for (let i = 0; i < 12 && await ev(() => !!window.__capsule.explore().scene); i++) { await ev(() => window.__capsule.explore().skipScene()); await wait(350); } };
  await skip(); ok(!(await page.isVisible('#btnAuto')), 'hidden while walking');
  await ev(() => { const e = window.__capsule.explore(), g = e.zone.encounters.find((q) => q.id === 'ash-ember'); for (let a = 0; a < 16; a++) { const x = g.x + Math.cos(a / 16 * 6.28) * 1.2, z = g.z + Math.sin(a / 16 * 6.28) * 1.2; if (e.free(x, z)) { e.stop(); e.me.x = x; e.me.z = z; return; } } });
  await wait(500); if (await ev(() => !window.__capsule.started && !window.__capsule.explore().scene) && await page.isVisible('#xAct')) await click('#xAct'); await skip(); await fightOn();
  await ev(() => window.__capsule.auto().set(true)); ok(await until(() => !document.getElementById('result').classList.contains('hidden'), null, 400000), 'wild fight plays itself: ' + await page.textContent('#resultTitle')); await shot('wild');
}
const errs = logs.filter((l) => l.includes('pageerror') || (l.includes('[error]') && !/status of 404/.test(l))); ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
await browser.close();
