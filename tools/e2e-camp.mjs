// v2.258 the computer adapts to camps: prepared against a shooter squad, says so once, plays its turn, remembers a camper.
// node tools/e2e-camp.mjs 390 844 portrait   (URL env without a query for live, ART=classic)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const BASE = process.env.URL || 'http://game.test/index.html'; fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 1000 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: true, pathPreview: true, circle: true }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), wait = (n) => page.waitForTimeout(n), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const click = (s) => ev((q) => document.querySelector(q).click(), s);
const until = async (f, a, ms = 60000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(f, a)) return true; await wait(100); } return false; };
const fight = async (team, win, camper) => {
  await page.goto(BASE + (process.env.ART === 'classic' ? '?art=classic' : ''), { waitUntil: 'load' }); await until(() => !!window.__capsule); await wait(500);
  await ev(([t, m, c]) => { const k = window.__capsule; k.settings.mode = 'skirmish'; k.settings.win = m; k.settings.difficulty = 'normal'; k.settings.camper = c; k.profile.setCommander('orphan'); k.profile.setTeamFor(3, t); }, [team, win, camper]);
  await click('#btnStart'); await until(() => window.__capsule.started); await wait(2500);
};
const say = () => ev(() => { const r = window.__capsule.logRows('all'); return JSON.stringify(r); });
const endTurn = async () => { await until(() => !window.__capsule.busy); await click('#btnEnd'); await wait(200); if (await ev(() => window.__capsule.state.turn === 'player')) await click('#btnEnd'); };
await fight(['rio', 'flameDragon'], 'quick', false); console.log('version', await ev(() => window.__capsule.version));
ok(await ev(() => window.__capsule.state.camp.player === 3), 'a shooter squad: it is prepared'); await endTurn();
ok(await until(() => /expect a camp/.test(JSON.stringify(window.__capsule.logRows('all'))), null, 20000), 'it says so in the log'); await wait(700); await page.screenshot({ path: `${SCRATCH}/camp-${tag}-1.png` });
ok(await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, null, 120000), 'its turn plays to the end'); await endTurn(); await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, null, 120000);
ok((await say()).split('expect a camp').length === 2, 'said only once');
await fight(['shadowFiend', 'talia', 'wraith'], 'quick', false); ok(await ev(() => window.__capsule.state.camp.player === 0), 'an ordinary squad: nothing changes');
await fight(['shadowFiend', 'talia', 'wraith'], 'quick', true); ok(await ev(() => window.__capsule.state.camp.player === 3), 'you camped last time: prepared'); await endTurn(); ok(await until(() => /camped in your last fight/.test(JSON.stringify(window.__capsule.logRows('all'))), null, 20000), 'and it says why');
await ev(() => { window.__capsule.state.camp.all.player = 5; window.__capsule.state.camp.n.player = 0; }); await until(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy, null, 120000);
await ev(() => window.__capsule.forceEnd('player', 'wipeout')); ok(await until(() => window.__capsule.settings.camper === false, null, 20000), 'a fight without camping: forgotten');
await fight(['rio', 'flameDragon'], 'quota', true); ok(await ev(() => !window.__capsule.state.breakCamps), 'the circle mode is left alone');
const bad = logs.filter((l) => /error|exception/i.test(typeof l === 'string' ? l : JSON.stringify(l)) && !/status of 404/.test(l)); ok(!bad.length, 'no errors ' + JSON.stringify(bad.slice(0, 3))); await browser.close();
