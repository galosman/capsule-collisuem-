// v2.78 the South: Ashford's second train -> arrival scene -> the drawn townspeople -> the man in the top hat is gone when you
// come close -> a fight on the coal wharf -> quiet scene once all three are settled -> the train back. Regular players see none
// of it. Usage: node tools/e2e-south.mjs 390 844 portrait   (URL env var to test the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL = process.env.URL || 'http://game.test/index.html';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(); const logs = [];
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
async function open(tester) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); watch(page, logs);
  if (!process.env.URL) await installRoutes(page, ROOT);
  await page.addInitScript((tester) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (tester) localStorage.setItem('capsule.tester', '1');   // cheats off: the real save
    localStorage.setItem('capsule.explore.v1', JSON.stringify({ gold: 200, caches: [], cleared: [], pos: { ashford: { x: 31, z: 24, face: 0 } }, offers: {}, seen: [], where: tester ? 'ashford' : 'south' }));
  }, tester);
  await page.goto(URL, { waitUntil: 'load' }); await page.waitForFunction(() => window.__capsule, null, { timeout: 45000 }); await page.waitForTimeout(1500);
  return page;
}
{
  const p = await open(false);
  ok(await p.evaluate(() => !document.querySelector('#storyBar [data-z="south"]')), 'regular player: no South in Story mode');
  await p.tap('#btnExplore'); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => { const e = window.__capsule.explore(); return e.zone.id === 'ashford' && !e.zone.exits.some((x) => x.to === 'south'); }), 'regular player: Ashford without the second train');
  await p.context().close();
}
const page = await open(true), ev = (f, a) => page.evaluate(f, a);
const shot = (n) => page.screenshot({ path: `${SCRATCH}/so-${tag}-${n}.png` });
const tp = async (x, z, ms = 600) => { await ev(([x, z]) => { const e = window.__capsule.explore(); e.stop(); e.me.x = x; e.me.z = z; }, [x, z]); await page.waitForTimeout(ms); };
const until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f)) return true; await page.waitForTimeout(150); } return false; };
const act = () => page.textContent('#xAct'), sceneId = () => ev(() => window.__capsule.explore().scene);
const tapThrough = async () => { let n = 0; while (await sceneId() && n < 40) { await page.touchscreen.tap(w / 2, h * 0.4); await page.waitForTimeout(200); n++; } };
console.log('version', await ev(() => window.__capsule.version));
await page.tap('#btnExplore'); await page.waitForTimeout(1200);
ok((await act()).includes('TRAVEL') && (await act()).includes('SOUTH'), 'Ashford train: ' + await act()); await shot('ashford');
await page.tap('#xAct');
ok(await until(() => window.__capsule.explore().zone.id === 'south', 6000), 'arrived in the South');
ok(await until(() => window.__capsule.explore().scene === 'south-arrive', 6000), 'arrival scene');
ok(await ev(() => window.__capsule.musicTheme) === 'exploreSouth', 'music theme ' + await ev(() => window.__capsule.musicTheme));
await page.waitForTimeout(1500); await tapThrough(); await page.waitForTimeout(800);
ok(await until(() => window.__capsule.explore().zone.npcs.every((n) => String(window.__capsule.explore().pose(n.id)).startsWith('idle')), 8000), 'the drawn townspeople are in');
await shot('station');
for (const [n, x, z] of [['market', 11, 13], ['room', 12.5, 9.6], ['canal', 22.6, 19], ['mill', 23, 9]]) { await tp(x, z, 1600); await shot(n); }
const ri = await ev(() => window.__capsule.explore().renderInfo()); console.log('render', JSON.stringify(ri)); ok(ri.calls < 160, 'draw calls ' + ri.calls);
await page.tap('#xAct').catch(() => {});
// The man in the hat: there from afar, gone up close.
await ev(() => window.__capsule.explore().setHour(1));   // v2.180: only after dark
await tp(8.5, 15, 200); ok(await until(() => { const v = window.__capsule.explore().watcher; return v && v.a > 0.9; }, 20000), 'someone in a top hat is watching'); await shot('watcher');
await ev(() => { const e = window.__capsule.explore(), s = e.zone.watcher.spots[e.watcher.i % e.zone.watcher.spots.length]; e.stop(); e.me.x = s[0] + 1.5; e.me.z = s[1] + 1; });
ok(await until(() => { const v = window.__capsule.explore().watcher; return v.a < 0.05; }, 9000), 'gone when you come close');
await tp(9, 14); await page.tap('#xCam'); await page.waitForTimeout(1500); ok(await ev(() => window.__capsule.explore().pov), 'BEHIND view'); await shot('behind'); await page.tap('#xCam'); await page.waitForTimeout(300);
await tp(22.6, 21.5); await page.keyboard.down('d'); await page.waitForTimeout(100); await page.keyboard.up('d');
ok(await ev(() => { const e = window.__capsule.explore(); return !e.free(19.5, 17) && e.free(19.5, 21.9); }), 'the canal blocks, the bridge does not');
await tp(25.6, 11.4); await ev(() => window.__capsule.explore().tapGround(28, 10.8));
await page.waitForTimeout(1500); ok(!(await page.evaluate(() => window.__capsule.started)), 'walking into them starts nothing'); await page.tap('#xAct');
ok(await until(() => window.__capsule.started && window.__capsule.match.mode === 'wild', 9000), 'the Coal Yard Crew fight');
ok(await ev(() => window.__capsule.state.theme === 'south' && window.__capsule.state.arena === 'quickAshford'), 'fight in the look of the South');
ok(await ev(() => { const s = window.__capsule.state, v = window.__capsule.views; const u = s.units.find((x) => x.team === 'enemy' && x.type === 'thug'); return u.alias === 'Yard Docker' && !!v.get(u.id).ink; }), 'the thug is drawn as the Yard Docker'); await page.waitForTimeout(3000); await shot('fight');
await page.tap('#btnView'); await page.waitForTimeout(1500); await shot('fight-map');
await ev(() => { const s = window.__capsule.state; for (const u of s.units) if (u.team === 'enemy' && u.type !== 'symbol') { u.alive = false; u.hp = 0; } window.__capsule.forceEnd('player', 'wipeout'); });
ok(await until(() => !document.getElementById('result').classList.contains('hidden'), 9000), 'result screen'); await page.waitForTimeout(600);
ok((await page.textContent('#btnAgain')) === 'BACK TO THE SOUTH', 'button: ' + await page.textContent('#btnAgain')); await page.tap('#btnAgain'); await page.waitForTimeout(900);
ok((await page.textContent('#xCount')).includes('WILD 2'), 'counter: ' + await page.textContent('#xCount'));
await ev(() => ['sou-goons', 'sou-yard', 'sou-canal'].forEach((i) => window.__capsule.explore().save.clear(i)));
await page.tap('#xMenu'); await page.waitForTimeout(400);
await ev(() => document.querySelector('#segMode [data-v="story"], #segMode button:last-child').click()); await page.waitForTimeout(500);
ok(await ev(() => !!document.querySelector('#storyBar [data-z="south"].sel')) && (await page.textContent('#storyInfo')).includes('The South'), 'Story mode lists the South'); await shot('menu');
await page.tap('#btnStart'); await page.waitForTimeout(1000); ok(await sceneId() === 'south-quiet', 'scene once the streets are quiet'); await tapThrough();
await tp(31.2, 21.5); ok((await act()).includes('TRAVEL'), 'train back: ' + await act()); await page.tap('#xAct');
ok(await until(() => window.__capsule.explore().zone.id === 'ashford', 5000), 'back in Ashford');
const errs = logs.filter((l) => l.includes('pageerror') || l.includes('[error]')); ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
await browser.close();
