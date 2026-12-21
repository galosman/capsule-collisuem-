// v2.47 any-size squads: Skirmish SQUAD SIZE picker, 6v6+ moves an 8x8 pick to Khemet, Edit Team shows N slots and
// saves a separate team per size, a 3v3 and an 8v8 fight start with the right pieces and AP, enemy turn runs, the
// ladder stays 5v5. Usage: SCRATCH=/tmp/capsule-scratch node tools/e2e-squad.mjs 390 844 portrait
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL0 = (process.env.URL || 'http://game.test/index.html') + '?dev';
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const shot = (n) => page.screenshot({ path: `${SCRATCH}/squad-${tag}-${n}.png` });
const side = (t) => ev((t) => window.__capsule.state.units.filter((u) => u.team === t && u.type !== 'symbol').length, t);

await page.goto(URL0, { waitUntil: 'load' }); await page.waitForTimeout(1500);
await page.tap('#segMode button[data-v=skirmish]'); await page.waitForTimeout(200);
await page.tap('#segMap button[data-v=classic]');
ok(await page.isVisible('#segSquad'), 'SQUAD SIZE picker in Skirmish');
ok(await ev(() => document.querySelector('#segSquad button.on').dataset.v === '5'), '5v5 is the default');
await page.tap('#segSquad button[data-v="3"]'); await page.waitForTimeout(400);
ok(/3 team slots each, 4 AP/.test(await page.textContent('#squadNote')), 'note: 3 slots, 4 AP');
ok(/3v3 squad/.test(await page.textContent('#teamSum')), 'team line shows the 3v3 squad');
ok(await side('player') === 3, 'title board shows 3 of yours');
await page.locator('#segSquad').scrollIntoViewIfNeeded(); await shot('menu');

// Edit Team for 3v3
await page.tap('#btnTeam'); await page.waitForTimeout(500);
ok(/3V3 SQUAD/.test(await page.textContent('#teamKicker')), 'Edit Team header says 3V3');
ok((await page.$$('#teamSlots .tslot')).length === 3, '3 slot boxes');
await page.tap('#teamSlots .tslot.full'); await page.waitForTimeout(200);   // bench the first
ok(/Fill 1 more slot \(2\/3\)/.test(await page.textContent('#teamInfo')), 'fill 1 more (2/3)');
const pick = await ev(() => { const t = [...document.querySelectorAll('#teamRoster .mtile')].find((b) => !b.classList.contains('on') && !b.classList.contains('locked') && !/2 team slots/.test(b.textContent)); t.click(); return t.querySelector('.nm').firstChild.textContent; });
await page.waitForTimeout(200);
await shot('team');
await page.tap('#btnTeamDone'); await page.waitForTimeout(400);
ok((await page.textContent('#teamSum')).includes(pick), '3v3 team saved with ' + pick);
const main5 = await ev(() => window.__capsule.profile.team.length);
ok(main5 === 5, 'main 5-team untouched');

await page.tap('#btnStart'); await page.waitForTimeout(2800);
let st = await ev(() => { const s = window.__capsule.state; return { squad: s.squad, ap: s.ap, n: s.board.length }; });
ok(st.squad === 3 && st.ap === 4, '3v3 fight: squad 3, 4 AP');
ok(await side('player') === 3 && (await side('enemy')) >= 2, '3 of yours vs a 3-slot enemy');
await shot('fight3');
await ev(() => window.__capsule.quit && window.__capsule.quit());
await page.waitForTimeout(800);
if (!(await page.isVisible('#menu'))) { await page.tap('#btnMenu').catch(() => {}); await page.waitForTimeout(400); }

// 8v8: classic pick moves to Khemet
await page.tap('#segSquad button[data-v="8"]'); await page.waitForTimeout(400);
ok(await ev(() => document.querySelector('#segMap button.on').dataset.v === 'khemet'), '8v8 moved the 8x8 pick to Khemet');
await page.tap('#btnStart'); await page.waitForTimeout(3000);
st = await ev(() => { const s = window.__capsule.state; return { squad: s.squad, ap: s.ap, n: s.board.length }; });
ok(st.squad === 8 && st.ap === 9 && st.n === 10, '8v8 on Khemet 10x10 with 9 AP');
ok(await side('player') >= 7 && (await side('enemy')) >= 7, '8-slot squads on both sides');
await shot('fight8');
// end the turn and let the enemy play
const before = await ev(() => window.__capsule.state.turnNumber);
await ev(() => { const b = document.getElementById('btnEnd'); b.click(); b.click(); });
for (let i = 0; i < 60 && (await ev(() => window.__capsule.state.turn)) !== 'player' || i === 0; i++) await page.waitForTimeout(500);
ok(await ev((b) => window.__capsule.state.turnNumber > b && window.__capsule.state.turn === 'player', before), 'enemy 8v8 turn finished');
await ev(() => window.__capsule.quit && window.__capsule.quit()); await page.waitForTimeout(800);

// the ladder stays 5v5
await page.tap('#segMode button[data-v=ladder]'); await page.waitForTimeout(300);
ok(!(await page.isVisible('#segSquad')), 'no squad picker on the ladder');
ok(!/squad/.test(await page.textContent('#teamSum')), 'ladder uses the main team');
const errs = logs.filter((l) => /error/i.test(l) && !/404/.test(l));   // 404 = optional art/video probes
ok(!errs.length, 'no console errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
