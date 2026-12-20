// v2.19 ladder rivals: pixel-sprite rivals (not commanders) on the Rivals page, rival cards, the board,
// the log, and each rival's own ULT fired by the enemy AI. Usage: node tools/e2e-rivals.mjs 390 844 portrait
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/vr-${tag}-${n}.png` });
const RIV = [['BRAKKA', 'Shield Wall'], ['NERISSA', 'Riptide'], ['SEKHAR', 'Firestorm'], ['OLD THORNE', 'Regrowth'], ['VALEN SKYREIGN', 'Final Bout']];

await page.goto('http://game.test/index.html?dev', { waitUntil: 'load' }); await page.waitForTimeout(1200);
await page.tap('#btnRivals'); await page.waitForTimeout(300);
const list = await page.textContent('#pfBody');
ok(RIV.every(([n]) => list.includes(n)) && !/THERMA|CLEO|KAEL|SERAPHINA|ORPHAN/.test(list), 'Rivals page lists the 5 new rivals, no commanders');
ok(await ev(() => [...document.querySelectorAll('#pfBody .rvImg')].every((i) => i.src.startsWith('data:image/png') && i.naturalWidth > 0)), 'every rival has a sprite portrait');
await shot('list');
await page.tap('#pfOv .pfX'); await page.waitForTimeout(200);
await page.tap('#segMode button[data-v=ladder]'); await page.waitForTimeout(200);

for (let i = 0; i < 5; i++) {
  const [name, ult] = RIV[i];
  await page.tap('#ladderBar .node >> nth=' + i); await page.waitForTimeout(200);
  await page.tap('#btnStart'); await page.waitForTimeout(400);
  ok((await page.textContent('#pfBody')).includes(name) && (await page.textContent('#pfBody')).includes(ult), `stage ${i + 1} card: ${name} with ${ult}`);
  await page.tap('#pfFight'); await page.waitForTimeout(2600);
  ok(await ev(() => !!window.__capsule.views.get('enemy-symbol').root.userData.rival), `stage ${i + 1}: rival sprite on the board`);
  ok((await ev(() => window.__capsule.logText())).includes(name.split(' ')[0].charAt(0) + name.split(' ')[0].slice(1).toLowerCase()), `stage ${i + 1}: log names the rival`);
  // Fill the enemy meter (and give Regrowth a fallen monster), end the turn, let the AI fire its ULT.
  await ev(() => { const s = window.__capsule.state; s.ult.enemy.meter = 999; const d = s.units.find((u) => u.team === 'enemy' && u.type === 'flameDragon'); if (s.cmd.enemy === 'seraphina' && d) { d.hp = 0; d.alive = false; window.__capsule.views.get(d.id).root.visible = false; } });
  await page.tap('#btnEnd'); await page.waitForTimeout(400); if (await page.isVisible('#btnEnd')) await page.tap('#btnEnd').catch(() => {});
  let used = false;
  for (let k = 0; k < 50 && !used; k++) { await page.waitForTimeout(300); used = await ev(() => window.__capsule.state.ult.enemy.used); if (used && k > 0) { await page.waitForTimeout(250); await shot('ult' + (i + 1)); } }
  for (let k = 0; k < 50 && await ev(() => window.__capsule.state.turn === 'enemy' && !window.__capsule.state.winner); k++) await page.waitForTimeout(400);
  const tick = await ev(() => window.__capsule.logText());
  if (used) ok(tick.includes(ult), `stage ${i + 1}: enemy fired ${ult} (log uses the rival's ULT name)`);
  else console.log(`NOTE stage ${i + 1}: AI chose not to fire ${ult} this turn`);
  const leak = tick.split(' | ').filter((l) => !l.startsWith('Your commander') && !/^★|^Cleo|unleashes/.test(l) || /Enemy|enemy/.test(l)).filter((l) => /Therma|Cleo|Kael|Seraphina|Orphan|Fogfall|Sands of the Dead|Overclock|Resurrection|Last March/.test(l));
  ok(!leak.length, `stage ${i + 1}: no commander names leak into enemy log lines` + (leak.length ? ': ' + leak.join(' / ') : ''));
  await ev(() => window.__capsule.logText && 0);
  await ev(() => window.__capsule.quit()); await page.waitForTimeout(500);
}
console.log('errors:', logs.filter((l) => /error/i.test(l)).join(' | ') || 'none');
await browser.close();
