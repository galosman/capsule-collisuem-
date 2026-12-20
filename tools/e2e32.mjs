// v2.12 test (e2e32): WATCH AI vs AI, AUTO (AI plays your turns, tap again to take over), 2x speed (persists).
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const page = await ctx.newPage(); const logs = []; watch(page, logs);
await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a);
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f)) return true; await page.waitForTimeout(200); } return false; };
await page.goto('http://game.test/index.html', { waitUntil: 'load' }); await page.waitForTimeout(1200);
ok((await page.textContent('#ver')).includes('2.12.0'), 'version 2.12.0');
ok(await page.isVisible('#btnWatch'), 'menu has WATCH AI vs AI');
const rec0 = await ev(() => JSON.stringify([window.__capsule.profile.wins, window.__capsule.profile.losses]));

// WATCH: both sides AI, at 2x
await page.tap('#btnWatch'); await page.waitForTimeout(2500);
ok(await ev(() => window.__capsule.started && window.__capsule.autoPlay && window.__capsule.match.spectate), 'watch mode started with AI on both sides');
ok(await page.isVisible('#btnAuto') && await page.isVisible('#btnSpeed'), 'AUTO and speed buttons in the fight');
ok((await page.textContent('#btnAuto')) === 'WATCH', 'button reads WATCH');
await page.tap('#btnSpeed'); await page.waitForTimeout(200);
ok(await ev(() => window.__capsule.speed === 2) && (await page.textContent('#btnSpeed')) === '2×', 'speed 2×');
await page.screenshot({ path: `${SCRATCH}/v32-${tag}-watch.png` });
ok(await until(() => window.__capsule.state.turnNumber >= 3, 90000), 'AI vs AI plays on by itself (turn ' + await ev(() => window.__capsule.state.turnNumber) + ')');
const pLines = await ev(() => window.__capsule.logText());
ok(/Briarbow|Flame Dragon|Iron Knight|Sea Serpent|Shadow Fiend|Forest Golem/.test(pLines), 'player-side units acted');
ok(await until(() => !!window.__capsule.state.winner, 240000), 'the match finished: ' + await ev(() => window.__capsule.state.winner));
await until(() => !document.getElementById('result').classList.contains('hidden'), 15000); await page.waitForTimeout(500);
ok((await page.textContent('#resultText')).includes('not counted'), 'result says not counted: ' + await page.textContent('#resultTitle'));
ok(await ev(() => JSON.stringify([window.__capsule.profile.wins, window.__capsule.profile.losses])) === rec0, 'no win/loss recorded');
await page.screenshot({ path: `${SCRATCH}/v32-${tag}-watch-end.png` });

// speed persists after a reload
await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(1200);
ok(await ev(() => window.__capsule.speed === 2), 'speed setting saved');

// AUTO in a normal fight: AI ends my turn; switching it off hands control back on my next turn
await page.tap('#btnStart'); await page.waitForTimeout(2800);
ok(await ev(() => !window.__capsule.autoPlay && !window.__capsule.match.spectate), 'normal fight: AUTO off');
await page.tap('#btnAuto');
ok(await ev(() => window.__capsule.autoPlay), 'AUTO on');
ok(await until(() => window.__capsule.state.turn === 'enemy', 30000), 'AUTO played my turn and ended it');
await page.tap('#btnAuto');
ok(await ev(() => !window.__capsule.autoPlay), 'AUTO off again');
ok(await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, 60000), 'back on my turn, and it is mine to play');
await page.waitForTimeout(1500);
ok(await ev(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy), 'the AI did not take my turn');
ok((await page.textContent('#hint')).length > 5, 'hint: ' + await page.textContent('#hint'));
await page.screenshot({ path: `${SCRATCH}/v32-${tag}-auto.png` });
const errs = logs.filter((l) => /error/i.test(l)); ok(!errs.length, 'no console errors ' + errs.join(' | '));
await browser.close();
