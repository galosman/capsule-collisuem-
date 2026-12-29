// v2.32.1 dev ULT switch: with ?dev, DEV ULT: ALWAYS READY keeps the ULT ready (commander + monster ULTs, repeatable).
// Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-devult.mjs 390 844 portrait   (URL=<site>/?dev for live)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL0 = process.env.URL || 'http://game.test/index.html?dev';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const pickCmd = () => ev(() => { const b = document.querySelector('#ultPanel .ultRow[data-key=cmd]'); if (b) b.click(); });   // v2.130 the panel lists the whole team first
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
await page.goto(URL0, { waitUntil: 'load' }); await page.waitForTimeout(1500);
console.log('version', await page.textContent('#ver'));
await ev(() => { window.__capsule.ultRule.slots = 1; });   // one-slot ULTs are off in the game (v2.211)
ok(await page.isVisible('#btnDevUlt'), 'DEV ULT button on the menu');
await page.tap('#btnDevUlt'); await page.waitForTimeout(200);
ok((await page.textContent('#btnDevUlt')).includes('ALWAYS READY'), 'switched to ALWAYS READY');
await page.screenshot({ path: `${SCRATCH}/vdevult-${tag}-menu.png` });
// commander ULT (Kael Overclock in dev = all unlocked)
await ev(() => { window.__capsule.profile.setCommander('orphan'); });
await page.tap('#segMode button[data-v=skirmish]'); await page.tap('#btnStart'); await page.waitForTimeout(2800);
ok((await page.textContent('#ultBtn')).includes('READY'), 'commander ULT ready on turn 1');
await page.tap('#ultBtn'); await page.waitForTimeout(200); await pickCmd(); await page.waitForTimeout(300); await page.tap('#ultUse'); await page.waitForTimeout(2200);
ok((await page.textContent('#ultBtn')).includes('READY'), 'ready again right after using it');
await ev(() => window.__capsule.quit()); await page.waitForTimeout(800);
// monster ULTs repeat
await page.tap('#btnStart'); await page.waitForTimeout(2800);
ok((await page.textContent('#ultBtn')).includes('READY'), 'monster ULT ready on turn 1');
for (const who of ['shadowFiend', 'flameDragon']) { // two different ones in one turn, the running one waits
  await page.tap('#ultBtn'); await page.waitForTimeout(300);
  if (who === 'flameDragon') ok(await ev(() => { const r = document.querySelector('#ultPanel .ultRow[data-key="player-shadowFiend"]'); return r.disabled && /ACTIVE/.test(r.textContent); }), 'the running Blood Frenzy reads ACTIVE');
  await page.tap(`#ultPanel .ultRow[data-key="player-${who}"]`); await page.waitForTimeout(250);
  await page.tap('#ultUse'); await page.waitForTimeout(2400);
}
ok((await page.textContent('#ultBtn')).includes('READY'), 'still ready after two ULTs in one turn');
ok(await ev(() => !!window.__capsule.state.units.find((u) => u.id === 'player-shadowFiend').status.bloodFrenzy), 'Blood Frenzy on');
console.log('errors:', logs.filter((l) => /error/i.test(l)).join(' | ') || 'none');
await browser.close();
