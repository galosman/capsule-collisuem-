// v2.77 the Quota Black Market: Khemet's viaduct (after the Seal is broken) -> arrival scene -> the air blocks, decks and
// stage are walkable -> Bond Table -> sealed Auctioneer -> a fight in the market's own look -> boss -> ending -> back down.
// Regular players must not see any of it. Usage: node tools/e2e-market.mjs 390 844 portrait   (URL env var to test the live site)
import path from 'path'; const ROOT = path.resolve(import.meta.dirname, '..');
import fs from 'fs';
import { launch, installRoutes, watch, SCRATCH } from './lib.mjs';
const [w, h, tag] = [Number(process.argv[2] || 390), Number(process.argv[3] || 844), process.argv[4] || 'portrait'];
const URL = process.env.URL || 'http://game.test/index.html';
fs.mkdirSync(SCRATCH, { recursive: true });
const browser = await launch(); const logs = [];
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const PACKS = ['mar-guards', 'mar-debt', 'mar-cargo'];
async function open(tester) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage(); watch(page, logs);
  if (!process.env.URL) await installRoutes(page, ROOT);
  await page.addInitScript((tester) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (tester) localStorage.setItem('capsule.tester', '1');   // cheats off: the story gates count
    localStorage.setItem('capsule.explore.v1', JSON.stringify({ gold: 200, caches: [], cleared: ['ash-ember', 'ash-tide', 'ash-enforcer', 'khe-boss'], pos: { khemet: { x: 29.5, z: 16.4, face: 0 } }, offers: {}, seen: ['ashford-gate', 'khemet-arrive', 'khemet-ward', 'khemet-won', 'therma-arrive'], where: tester ? 'khemet' : 'market' }));
  }, tester);
  await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(1500);
  return page;
}
// A regular player, even with the market in the save, lands in Ashford and the ways in are not there.
{
  const p = await open(false);
  ok(await p.evaluate(() => !document.querySelector('#storyBar [data-z="market"]')), 'regular player: no market in Story mode');
  await p.tap('#btnExplore'); await p.waitForTimeout(1200);
  ok(await p.evaluate(() => { const e = window.__capsule.explore(); return e.zone.id === 'ashford' && !e.zone.exits.some((x) => x.to === 'market'); }), 'regular player: put back in Ashford');
  await p.context().close();
}
const page = await open(true), ev = (f, a) => page.evaluate(f, a);
const shot = (n) => page.screenshot({ path: `${SCRATCH}/bm-${tag}-${n}.png` });
const tp = async (x, z) => { await ev(([x, z]) => { const e = window.__capsule.explore(); e.stop(); e.me.x = x; e.me.z = z; }, [x, z]); await page.waitForTimeout(600); };
const until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(f)) return true; await page.waitForTimeout(150); } return false; };
const act = () => page.textContent('#xAct'), sceneId = () => ev(() => window.__capsule.explore().scene);
const tapThrough = async () => { let n = 0; while (await sceneId() && n < 40) { await page.touchscreen.tap(w / 2, h * 0.4); await page.waitForTimeout(200); n++; } };
console.log('version', await ev(() => window.__capsule.version));
await page.tap('#btnExplore'); await page.waitForTimeout(1200);
ok((await act()).includes('TRAVEL') && (await act()).includes('MAIN CITY'), 'Khemet viaduct: ' + await act()); await shot('viaduct');
await page.tap('#xAct');
ok(await until(() => window.__capsule.explore().zone.id === 'market', 5000), 'took the viaduct in');
ok(await until(() => window.__capsule.explore().scene === 'market-arrive', 5000), 'arrival scene');
ok(await ev(() => window.__capsule.musicTheme) === 'exploreMarket', 'music theme ' + await ev(() => window.__capsule.musicTheme));
ok((await page.textContent('#xName')) === '' , 'narrator first');
for (let i = 0; i < 2; i++) { await page.touchscreen.tap(w / 2, h * 0.4); await page.waitForTimeout(250); }
ok((await page.textContent('#xName')).includes('THE HOST'), 'the host greets you'); await page.waitForTimeout(1200); await shot('host');
for (let i = 0; i < 12 && !(await page.textContent('#xName')).includes('AUCTIONEER'); i++) { await page.touchscreen.tap(w / 2, h * 0.4); await page.waitForTimeout(250); }
ok((await page.textContent('#xName')).includes('AUCTIONEER') && (await ev(() => document.getElementById('xWho').src)).includes('auctioneer.webp'), 'the Auctioneer speaks with a portrait'); await page.waitForTimeout(1500); await shot('scene');
await tapThrough();
ok(await ev(() => ['noble', 'redcloak', 'dealer', 'caseman', 'vial', 'pleader', 'lookout', 'brute'].every((i) => window.__capsule.explore().pose(i).startsWith('idle'))), 'the eight drawn people are in');
await tp(19.5, 19); await shot('buyers'); await tp(4.5, 13); await shot('walkway');
const ri = await ev(() => window.__capsule.explore().renderInfo()); console.log('render', JSON.stringify(ri)); ok(ri.calls < 160, 'draw calls ' + ri.calls);
ok((await page.textContent('#xCount')).includes('CACHES 0/4 · WILD 3 · BOSS'), 'counter: ' + await page.textContent('#xCount'));
await tp(6.5, 10); await page.keyboard.down('d'); await page.waitForTimeout(500); await page.keyboard.up('d');
ok(await ev(() => { const e = window.__capsule.explore(); return e.free(e.me.x, e.me.z) && !e.free(9, 8) && !e.free(20, 10.5); }), 'the open air is not walkable');
await tp(20, 17.5); await ev(() => window.__capsule.explore().tapGround(19.5, 14.5));
ok(await until(() => { const m = window.__capsule.explore().me; return Math.hypot(m.x - 19.5, m.z - 14.5) < 0.6; }, 15000), 'walked up onto the stage');
ok((await act()).includes('SEALED'), 'Auctioneer is SEALED: ' + await act()); await shot('stage');
await page.tap('#xAct'); await page.waitForTimeout(300); ok(!(await ev(() => window.__capsule.started)) && (await page.textContent('#xToast')).includes('bidding is closed'), 'no fight while sealed');
await tp(28.4, 23.4); ok((await act()).includes('PROLOGUE'), 'Bond Table (testers): ' + await act()); await shot('bond');
await tp(5.5, 4.6); ok((await act()).includes('TRADE'), 'trader: ' + await act()); await page.tap('#xAct'); await page.waitForTimeout(300); ok((await page.textContent('#xShopName')).includes('SECOND-HAND HOURS'), 'the stall opens'); await page.tap('#xShopDone');
await tp(10, 10.4); await page.tap('#xCam'); await page.waitForTimeout(1200); ok(await ev(() => window.__capsule.explore().pov), 'BEHIND view'); await shot('behind'); await page.tap('#xCam'); await page.waitForTimeout(300);
const winWild = async () => {
  await ev(() => { const s = window.__capsule.state; for (const u of s.units) if (u.team === 'enemy' && u.type !== 'symbol') { u.alive = false; u.hp = 0; } window.__capsule.forceEnd('player', 'wipeout'); });
  ok(await until(() => !document.getElementById('result').classList.contains('hidden'), 9000), 'result screen'); await page.waitForTimeout(600);
};
await tp(22.6, 21.5);
await ev(() => window.__capsule.explore().tapGround(21.2, 21.5)); await page.waitForTimeout(1500); ok(!(await page.evaluate(() => window.__capsule.started)), 'walking into them starts nothing'); await page.tap('#xAct');
ok(await until(() => window.__capsule.started && window.__capsule.match.mode === 'wild', 8000), 'the Debt Collectors fight');
ok(await ev(() => window.__capsule.state.theme === 'market' && window.__capsule.state.arena === 'quickAzurea'), 'fight in the market look'); await page.waitForTimeout(2500); await shot('fight');
await winWild(); ok((await page.textContent('#btnAgain')) === 'BACK TO BLACK MARKET', 'button: ' + await page.textContent('#btnAgain')); await page.tap('#btnAgain'); await page.waitForTimeout(900);
ok((await page.textContent('#xCount')).includes('WILD 2') && await ev(() => window.__capsule.explore().zone.id === 'market'), 'back in the market: ' + await page.textContent('#xCount'));
await ev((ids) => ids.forEach((i) => window.__capsule.explore().save.clear(i)), PACKS);
await page.tap('#xMenu'); await page.waitForTimeout(400); ok((await page.textContent('#btnExplore')).includes('BLACK MARKET'), 'menu button: ' + await page.textContent('#btnExplore'));
await ev(() => document.querySelector('#segMode [data-v="story"], #segMode button:last-child').click()); await page.waitForTimeout(500);
ok(await ev(() => !!document.querySelector('#storyBar [data-z="market"].sel')) && (await page.textContent('#storyInfo')).includes('Quota Black Market'), 'Story mode lists the market'); await shot('menu');
await page.tap('#btnStart'); await page.waitForTimeout(1000); ok(await sceneId() === 'market-open', 'scene once the trouble is settled'); await tapThrough();
await tp(20, 14.6); ok((await act()).includes('CHALLENGE'), 'Auctioneer: ' + await act()); await page.tap('#xAct');
ok(await until(() => window.__capsule.explore().scene === 'market-boss', 4000), 'boss scene'); await tapThrough();
ok(await until(() => window.__capsule.started, 8000), 'boss fight');
ok(await ev(() => { const s = window.__capsule.state; return s.rival && s.rival.id === 'auctioneer' && s.theme === 'market'; }), 'the Auctioneer leads'); ok(await ev(() => ['thug', 'bountyHunter', 'enforcerRecruit'].every((t) => window.__capsule.state.units.find((u) => u.team === 'enemy' && u.type === t).alias)), 'his guards are dressed as market people'); await page.waitForTimeout(1500);
ok(await ev(() => { const s = window.__capsule.state, v = window.__capsule.views.get(s.units.find((u) => u.team === 'enemy' && u.type === 'symbol').id); return !!(v.ink && v.ink.entry.loops.idle && ['ult', 'hit', 'ko'].every((k) => v.ink.has(k))); }), 'the Auctioneer is his drawing, with idle, ULT, hit and fall'); ok((await ev(() => window.__capsule.logText())).includes('The Auctioneer'), 'named in the log'); await page.waitForTimeout(2500); await shot('boss');
await winWild(); ok((await page.textContent('#resultText')).includes('+400 GOLD'), 'result: ' + await page.textContent('#resultText')); await page.tap('#btnAgain'); await page.waitForTimeout(1000);
ok(await sceneId() === 'market-won', 'ending scene'); await tapThrough(); ok((await page.textContent('#xCount')).includes('BOSS ✓'), 'counter: ' + await page.textContent('#xCount'));
await tp(31, 3.6); ok((await act()).includes('THERMA'), 'stairs: ' + await act()); await shot('stairs'); await page.tap('#xAct');
ok(await until(() => window.__capsule.explore().zone.id === 'therma', 5000), 'up in Therma City'); await page.waitForTimeout(700);
ok((await act()).includes('BLACK MARKET'), 'subway: ' + await act()); await shot('subway'); await page.tap('#xAct');
ok(await until(() => window.__capsule.explore().zone.id === 'market', 5000), 'back down to the market'); await page.waitForTimeout(700);
await tp(5.5, 20.2); ok((await act()).includes('TRAVEL'), 'lift west: ' + await act()); await page.tap('#xAct');
ok(await until(() => window.__capsule.explore().zone.id === 'khemet', 5000), 'back in Khemet');
const errs = logs.filter((l) => l.includes('pageerror') || l.includes('[error]')); ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
await browser.close();
