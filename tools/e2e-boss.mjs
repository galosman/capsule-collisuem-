// v2.112 hard story bosses: what they wind up is drawn + named, it lands as you end the turn, fight again / help after two losses, ⚙ setting.
// node tools/e2e-boss.mjs 390 844 portrait   (URL env without a query for live; BOSS=khemet|therma)
import path from 'path'; import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), [w, h, tag] = [+process.argv[2] || 390, +process.argv[3] || 844, process.argv[4] || 'portrait'];
const URL = process.env.URL || 'http://game.test/index.html', th = process.env.BOSS === 'therma', B = th ? { zone: 'therma', id: 'the-mayor', at: [8.5, 10.6], first: 'Spotlights', chip: 'SPOTLIGHTS' } : { zone: 'khemet', id: 'khe-boss', at: [15.5, 9.2], first: 'Sand Grave', chip: 'SAND GRAVE' };
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true, isMobile: w < 900 });
const page = await ctx.newPage(), logs = []; watch(page, logs, { closeCam: false }); if (!process.env.URL) await installRoutes(page, ROOT);
const ev = (f, a) => page.evaluate(f, a), ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const until = (f, ms = 60000) => page.waitForFunction(f, null, { timeout: ms, polling: 200 }).then(() => true, () => false), shot = (n) => page.screenshot({ path: `${SCRATCH}/boss-${tag}-${n}.png` });
await page.addInitScript(({ zone, at }) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('capsule.explore.v1', JSON.stringify({ gold: 0, caches: [], cleared: ['ash-ember', 'ash-tide', 'ash-enforcer', 'khe-dune', 'khe-pyre', 'khe-tomb', 'the-riot', 'the-rail', 'the-hq', ...(zone === 'therma' ? ['khe-boss'] : [])], pos: { [zone]: { x: at[0], z: at[1], face: 0 } }, offers: {}, seen: ['khemet-arrive', 'khemet-ward', 'khemet-boss', 'therma-arrive', 'therma-cordon', 'therma-boss', 'ashford-gate'], where: zone }));
}, B);
await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(1500); console.log('version', await ev(() => window.__capsule.version));
await page.tap('#btnExplore'); await page.waitForTimeout(1500);
ok((await page.textContent('#xAct')).includes('CHALLENGE'), 'boss can be challenged'); await page.tap('#xAct');
ok(await until(() => window.__capsule.started && window.__capsule.state.boss), 'the boss fight carries its attacks'); await page.waitForTimeout(2500);
ok((await page.textContent('#goalChip')).startsWith('BEAT'), 'chip: ' + await page.textContent('#goalChip'));
const ap = await ev(() => window.__capsule.state.ap);
// skip ahead: round 2, enemy pieces too weak to matter
await ev(() => { const s = window.__capsule.state; s.turnNumber = 2; for (const u of s.units) { if (u.team === 'player') u.hp = u.maxHp = 900; else if (u.type !== 'symbol') u.frozen = { by: 'none' }; } });
const end = async () => { for (let i = 0; i < 4 && await ev(() => window.__capsule.state.turn === 'player' && !window.__capsule.busy); i++) { await ev(() => document.getElementById('btnEnd').click()); await page.waitForTimeout(400); } };
await end();
ok(await until(() => window.__capsule.state.tell && window.__capsule.state.turn === 'player'), 'round 3: an attack is shown'); await page.waitForTimeout(3500);
ok(await ev(() => window.__capsule.state.tell.name) === B.first && (await page.textContent('#goalChip')).startsWith(B.chip), 'named: ' + await page.textContent('#goalChip'));
ok((await ev(() => window.__capsule.logText())).includes(B.first), 'the log explains it');
const box = await ev(() => { const a = document.getElementById('goalChip').getBoundingClientRect(); return { l: a.left, r: a.right, t: a.top }; }); ok(box.l >= 0 && box.r <= w && box.t >= 0, 'chip on screen ' + JSON.stringify(box)); await shot('tell');
const hit = await ev(() => { const s = window.__capsule.state, on = s.units.filter((u) => u.alive && u.team === 'player' && s.tell.tiles.some((t) => t.x === u.x && t.z === u.z)); return on.map((u) => [u.id, u.hp]); });
await end(); ok(await until(() => !window.__capsule.state.tell), 'it lands when the turn ends'); await page.waitForTimeout(1500);
const after = await ev((l) => l.map(([id]) => window.__capsule.state.units.find((u) => u.id === id).hp), hit); ok(hit.length && hit.every(([, hp], i) => after[i] < hp), 'whoever stayed is hit: ' + hit.length);
// losing
const lose = async () => { await until(() => window.__capsule.state.turn === 'player'); await page.waitForTimeout(600); await ev(() => window.__capsule.forceEnd('enemy', 'symbol')); await until(() => !document.getElementById('result').classList.contains('hidden')); await page.waitForTimeout(500); };
await lose(); ok(await page.isVisible('#btnRetry') && !(await page.isVisible('#btnHelp')), 'first loss: FIGHT AGAIN, no help yet');
await page.tap('#btnRetry'); await until(() => window.__capsule.started && !window.__capsule.state.winner); await page.waitForTimeout(2000);
ok(await ev(() => window.__capsule.state.ap) === ap && await ev(() => !window.__capsule.state.tell), 'same fight again, same AP');
await lose(); ok(await page.isVisible('#btnHelp') && await page.isVisible('#helpNote'), 'second loss offers help: ' + await page.textContent('#helpNote')); await shot('help');
await page.tap('#btnHelp'); await until(() => window.__capsule.started && !window.__capsule.state.winner); await page.waitForTimeout(2000);
ok(await ev(() => window.__capsule.state.ap) === ap + 1, 'with help: +1 AP');
await page.tap('#btnGear'); await page.waitForTimeout(300); await ev(() => document.getElementById('setEasy').scrollIntoView({ block: 'center' })); await shot('gear'); await page.tap('#setEasy'); ok(await page.textContent('#setEasy') === 'ON', '⚙ Easier story bosses ON'); await page.tap('#btnGear');
await lose(); ok((await page.textContent('#btnRetry')).includes('HELP IS ON') && !(await page.isVisible('#btnHelp')), 'setting on: the button says so');
await page.tap('#btnRetry'); await until(() => window.__capsule.started && !window.__capsule.state.winner); await page.waitForTimeout(1500); await ev(() => window.__capsule.forceEnd('player', 'symbol')); await until(() => !document.getElementById('result').classList.contains('hidden')); await page.waitForTimeout(400);
ok(!(await page.isVisible('#btnRetry')) && !(await page.isVisible('#btnHelp')) && await page.textContent('#resultTitle') === 'BOSS DEFEATED', 'win: no retry buttons');
await page.tap('#btnAgain'); await page.waitForTimeout(1200); ok(await ev(() => window.__capsule.explore().active), 'back in the city');
const bad = logs.filter((l) => /pageerror|^\[error\]/.test(l) && !/404|ERR_/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | ')); await browser.close();
