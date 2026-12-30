// v2.112 hard story bosses: what they wind up is drawn + named, it lands as you end the turn, FIGHT AGAIN, and the leveled passive: points, chip, beaten packs again for XP.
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
await page.addInitScript(({ zone, at, top }) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
  localStorage.setItem('capsule.explore.v1', JSON.stringify({ ...(top ? { xp: 11600, pts: { protector: 10, striker: 10, tactician: 9 } } : {}), gold: 0, caches: [], cleared: ['ash-ember', 'ash-tide', 'ash-enforcer', 'khe-dune', 'khe-pyre', 'khe-tomb', 'the-riot', 'the-rail', 'the-hq', ...(zone === 'therma' ? ['khe-boss'] : [])], pos: { [zone]: { x: at[0], z: at[1], face: 0 } }, offers: {}, seen: ['khemet-arrive', 'khemet-ward', 'khemet-boss', 'therma-arrive', 'therma-cordon', 'therma-boss', 'ashford-gate'], where: zone }));
}, { ...B, top: !!process.env.TOP });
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
await lose(); ok(await page.isVisible('#btnRetry') && !(await page.$('#btnHelp')), 'loss: FIGHT AGAIN, no help'); ok(/level \d fight/.test(await page.textContent('#resultLv')), 'it says how to get stronger: ' + await page.textContent('#resultLv')); await shot('lost');
if (process.env.TOP) {   // TOP=1: an old level 30 save at the top level 10, up to the first loss
  const t = await page.textContent('#resultLv'), m = await ev(() => window.__capsule.explore().save.points); ok(/LV 10/.test(t) && /highest level/.test(t) && /top level/.test(t) && !/level up and/.test(t), 'top level: ' + t);
  ok(m.protector === 3 && m.striker === 3 && m.tactician === 3, 'the old mix, scaled down'); await page.tap('#btnPassive'); await page.waitForTimeout(400); await shot('top'); ok(!logs.some((l) => l.startsWith('[pageerror]')), 'no errors'); await browser.close(); process.exit();
}
await page.tap('#btnPassive'); await page.waitForTimeout(400); const free = await ev(() => window.__capsule.explore().save.freePoints); ok(free >= 3, 'points from an old save: ' + free); await shot('passive');
const sb = await ev(() => { const b = document.querySelector('#plOv .sheet').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight; }); ok(sb, 'passive screen fits');
for (const t of ['striker', 'tactician', 'tactician', 'tactician'].slice(0, free)) await page.tap(`#plOv [data-t=${t}][data-d="1"]`);
const got = await ev(() => window.__capsule.explore().save.points); ok(got.striker === 1 && got.tactician === Math.min(3, free - 1), 'points spent ' + JSON.stringify(got)); await shot('spent');
await page.tap('#plOv .done'); await page.tap('#btnRetry'); await until(() => window.__capsule.started && !window.__capsule.state.winner); await page.waitForTimeout(2000);
ok(await ev(() => window.__capsule.state.ap) === ap + Math.floor(got.tactician / 3) && await ev(() => !!window.__capsule.state.grown), 'the fight uses them, AP ' + await ev(() => window.__capsule.state.ap));
await page.tap('#btnGear'); await page.waitForTimeout(300); ok(!(await page.$('#setEasy')), 'no easier setting'); await page.tap('#btnGear');
await ev(() => window.__capsule.forceEnd('player', 'symbol')); await until(() => !document.getElementById('result').classList.contains('hidden')); await page.waitForTimeout(500);
ok(!(await page.isVisible('#btnRetry')) && await page.textContent('#resultTitle') === 'BOSS DEFEATED' && /\+\d+ XP/.test(await page.textContent('#resultLv')), 'win: ' + await page.textContent('#resultLv')); await shot('won');
await page.tap('#btnAgain'); await page.waitForTimeout(1200); ok(await ev(() => window.__capsule.explore().active), 'back in the city');
for (let i = 0; i < 40 && await ev(() => window.__capsule.explore().scene); i++) { await ev(() => window.__capsule.explore().skipScene()); await page.waitForTimeout(400); }
await page.waitForTimeout(800); ok(/LV \d/.test(await page.textContent('#xSquad .lv')), 'chip: ' + await page.textContent('#xSquad .lv')); await shot('city');
await page.tap('#xSquad .lv'); await page.waitForTimeout(300); ok(await page.isVisible('#plOv') && !(await page.isVisible('#team')), 'chip opens the passive, not the team'); await page.tap('#plOv .pfX');
const P = th ? [27, 18.5] : [25.5, 18.5]; await ev(([x, z]) => { const m = window.__capsule.explore().me; m.x = x; m.z = z + 1; }, P); await page.waitForTimeout(700);
ok((await page.textContent('#xAct')).includes('SPAR AGAIN'), 'a beaten pack: ' + await page.textContent('#xAct')); await shot('pack');
ok(!(await ev(() => window.__capsule.started)), 'it does not jump you'); await page.tap('#xAct'); await until(() => window.__capsule.started && !window.__capsule.state.winner); await page.waitForTimeout(1500);
const gold = await ev(() => window.__capsule.explore().save.gold); await ev(() => window.__capsule.forceEnd('player', 'symbol')); await until(() => !document.getElementById('result').classList.contains('hidden')); await page.waitForTimeout(500);
ok(/\+\d+ XP/.test(await page.textContent('#resultLv')) && await ev(() => window.__capsule.explore().save.gold) === gold && await page.isVisible('#btnRetry'), 'XP again, no gold twice, FIGHT AGAIN: ' + await page.textContent('#resultLv')); await shot('grind');
await page.tap('#btnToMenu'); await page.waitForTimeout(600); await ev(() => document.querySelector('#segMode [data-v=story], #segMode button:nth-child(3)').click()); await page.waitForTimeout(400); ok(/PASSIVE/.test(await page.textContent('#btnStoryLv')), 'story menu: ' + await page.textContent('#btnStoryLv'));
const bad = logs.filter((l) => /pageerror|^\[error\]/.test(l) && !/404|ERR_/.test(l)); ok(!bad.length, 'no errors ' + bad.slice(0, 3).join(' | ')); await browser.close();
