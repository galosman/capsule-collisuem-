// v2.57 character dialog: connected characters open the fight, one small bubble, clear of the HUD, tap-through, silent
// while aiming, ⚙ switch, KO / hurt / fall / help lines.
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-chatter.mjs 390 844 portrait   (URL env for the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1), hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const talking = (ms = 9000) => page.waitForFunction(() => window.__capsule.chat().talking && +getComputedStyle(document.querySelector('#say')).opacity > 0.95, null, { timeout: ms }).then(() => true, () => false);
const quiet = () => page.waitForFunction(() => !window.__capsule.chat().talking && getComputedStyle(document.querySelector('#say')).visibility === 'hidden', null, { timeout: 15000 }).then(() => true, () => false);
const info = () => ev(() => {
  const e = document.querySelector('#say'), r = e.getBoundingClientRect(), hit = [];
  for (const id of ['topbar', 'ticker', 'card', 'hint', 'preview', 'dock', 'ultBtn', 'jumpBtn', 'rivalChip', 'btnDanger']) { const x = document.getElementById(id), q = x && x.getBoundingClientRect(); if (q && q.width && q.height && getComputedStyle(x).visibility !== 'hidden' && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top) hit.push(id); }
  return { hit, w: r.width, h: r.height, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, text: e.textContent, pe: getComputedStyle(e).pointerEvents, img: [...e.querySelectorAll('img')].every((i) => i.naturalWidth > 0) };
});
// Fresh match state for the director, every chance succeeds, then report an event the way the battle does.
const say = (k, id, f) => ev(([k, id, f]) => { const c = window.__capsule; c.chat().reset(); const r = Math.random; Math.random = () => 0; try { c.say(k, id, f); } finally { Math.random = r; } }, [k, id, f]);

await page.goto((process.env.URL || 'http://game.test/index.html') + '?dev', { waitUntil: 'load' });
await page.waitForFunction(() => window.__capsuleReady);
await ev(() => { const c = window.__capsule; c.profile.setCommander('cleo'); c.profile.setTeam(['horusBlade', 'compassScout', 'veiledSpy', 'trayServant', 'flameDragon']); c.settings.map = 'khemet'; c.settings.squad = 5; c.settings.cam = 'tac'; });
await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#btnStart');
ok(await talking(), 'the fight opens with a line');
let i = await info();
ok(i.inside && !i.hit.length, 'bubble on screen and clear of the HUD ' + JSON.stringify(i.hit));
ok(i.w <= 332 && i.h <= 74, 'bubble is small (' + Math.round(i.w) + 'x' + Math.round(i.h) + ')');
ok(i.pe === 'none', 'taps go through it'); ok(i.img, 'face loaded');
await page.screenshot({ path: `${SCRATCH}/chat-${tag}-start.png` });
ok((await page.$$('#say')).length === 1, 'only ever one bubble');
ok(await quiet(), 'it goes away by itself: ' + (await ev(() => window.__capsule.chat().history.join(' / '))));
const id = (t) => ev((t) => window.__capsule.state.units.find((u) => u.team === 'player' && u.type === t).id, t);
const spy = await id('veiledSpy'), tray = await id('trayServant'), dragon = await id('flameDragon'), sym = await id('symbol');
for (const [k, a, f] of [['ko', spy], ['hurt', spy], ['fall', spy], ['help', tray, spy], ['ult', sym], ['ko', dragon]]) {
  await say(k, a, f); const t = await talking(4000); i = t ? await info() : null;
  ok(t && i.inside && !i.hit.length, k + ' line' + (i ? ': ' + i.text + ' ' + i.hit : ''));
}
await page.screenshot({ path: `${SCRATCH}/chat-${tag}-line.png` });
await quiet();
// A real KO by a real attack leads to a line.
await ev(() => { const c = window.__capsule, s = c.state, a = s.units.find((u) => u.team === 'player' && u.type === 'horusBlade'), d = s.units.find((u) => u.team === 'enemy' && u.type !== 'symbol'); c.chat().reset(); a.x = 4; a.z = 4; d.x = 4; d.z = 5; d.hp = 1; s.board[4][4] = s.board[5][4] = 'Plains'; window.__r = Math.random; Math.random = () => 0.2; c.attack(a.id, d.id); });
ok(await talking(12000), 'a real KO gets a line: ' + (await ev(() => window.__capsule.chat().history.slice(-1)[0])));
await ev(() => { Math.random = window.__r; });
await page.screenshot({ path: `${SCRATCH}/chat-${tag}-ko.png` });
await quiet();
// Shoulder camera: still inside the screen.
await ev(() => window.__capsule.cycleCam()); await page.waitForTimeout(1500);
await say('hurt', spy); ok(await talking(4000), 'shoulder camera line'); i = await info(); ok(i.inside && !i.hit.length, 'shoulder camera: on screen, clear of the HUD ' + i.hit);
await page.screenshot({ path: `${SCRATCH}/chat-${tag}-pov.png` });
// Opening the menu cuts it off; the ⚙ switch turns it off for good.
await page.tap('#btnMenu'); await page.waitForTimeout(400); ok(await quiet(), 'the menu silences it');
await page.tap('#btnStart'); await page.waitForTimeout(400);
await page.tap('#btnGear'); await page.locator('#setChat').scrollIntoViewIfNeeded(); await page.screenshot({ path: `${SCRATCH}/chat-${tag}-gear.png` });
const pr = await page.locator('#setPanel').boundingBox(); ok(pr.y + pr.height <= h, 'settings panel fits the screen');
await page.tap('#setChat'); await say('hurt', spy); await page.waitForTimeout(1200);
ok(!(await ev(() => window.__capsule.chat().talking)), 'switched off = silent');
ok(await ev(() => JSON.parse(localStorage.getItem('capsule.settings.v2.dev')).chatter === false), 'the switch is saved');
const errs = logs.filter((l) => !/^\[(warning|log|info|debug)\]/.test(l) && !/404|Failed to load resource/.test(l));
ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
await browser.close();
